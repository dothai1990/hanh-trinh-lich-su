#!/usr/bin/env python3
"""Launcher + static server for "Hành Trình Lịch Sử". Standard library only.

Role:
    ES modules refuse file://, so the app is served from this folder with correct MIME
    types and no caching. ONE server serves the PC and the tablet (ADR-0004, single launcher
    chosen 2026-10-16): it listens on every interface, IPv4 and IPv6, so a tablet on the home
    Wi-Fi can open the app from one of two QR codes shown on the PC home screen. No access
    key, no cookie, no redirect.
Modes:
    launcher (default, play.bat): FIRST closes this project's own old servers (user standing
        rule), then listens dual-stack: an IPv6 socket on "::" with IPV6_V6ONLY=0, which also
        accepts IPv4, on 8735 (fallback: OS-chosen port). If the machine has no IPv6 the
        server falls back to IPv4-only 0.0.0.0 (and the panel shows no IPv6 QR). Writes
        .run/server.json ({pid, port, script}), prints both tablet URLs and opens the browser
        at http://127.0.0.1:<port>/.
    --tool: for tools/smoke.py, tools/shots.py and tests. Listens on 127.0.0.1 only, no
        close-first, no state file, no browser; first stdout line is
        "SERVING http://<host>:<port>/". A --tool server is never closed by a launcher.
Flags: --no-browser, --port N (0 = OS chooses), --tool, --root DIR (serve another
    folder; close-first still keys on THIS serve.py path), --bind HOST (test-only: listen on
    HOST instead of the mode default; agents must use --bind 127.0.0.1, never a LAN address).
    The old --lan and --new-key are accepted and ignored (one mode, no key).
    Env HTLS_TEST_LAN="<ipv4>|<ipv6>" (honoured ONLY with --tool): pretend these are the
    host's addresses (either side may be empty) so the tablet panel can be screenshotted.
App allow-list (anyone who can connect): only "/", index.html,
    manifest.webmanifest and files under css/ js/ vendor/ scenes/ content/ assets/ (never
    assets/img/_src/), with an allowed extension, are served. Everything else -> 404 (docs,
    tools, tests, .run, serve.py, dot-files, directories: no listings). Only GET and HEAD;
    other methods -> 405.
GET /api/lan-info (loopback clients with a loopback Host header only, else 404):
    {"lan": bool, "port": int, "ipv4": "http://192.168.x.y:8735/" | null,
     "ipv6": "http://[2001:db8::1]:8735/" | null, "urls": [the non-null ones]}.
Address discovery (launcher, once at start):
    IPv4: the adapter holding the default route (UDP connect, no packet is sent); on Windows
        only addresses of physical adapters that are up count (Get-NetAdapter -Physical), so
        VPN / Hyper-V / WSL / VirtualBox addresses are skipped; loopback and 169.254 never.
    IPv6: global unicast (2000::/3, not 6to4/Teredo) first, then unique-local (fc00::/7).
        NEVER link-local fe80:: (a browser cannot use a zone id). None -> "ipv6": null.
Close-first safety: only processes whose command line contains this file's absolute
    path (word-boundary match) and that are not --tool servers are ever terminated; the PID
    in server.json is only a hint and never adds a process by itself (guards against PID reuse). Graceful `taskkill /PID` first, then /F.
Failure behaviour: a failed process listing or kill is reported on stderr and skipped,
    never fatal; a failed address lookup gives null addresses (the panel explains); no IPv6
    socket -> IPv4-only; if no port can be bound the program exits with a message.
"""
import http.server
import ipaddress
import json
import os
import posixpath
import re
import socket
import socketserver
import subprocess
import sys
import threading
import time
import urllib.parse
import webbrowser
from functools import partial

SELF = os.path.abspath(__file__)
ROOT = os.path.dirname(SELF)
RUN_DIR = os.path.join(ROOT, ".run")
STATE_FILE = os.path.join(RUN_DIR, "server.json")
HOST = "127.0.0.1"
LAN_HOST = "::"            # dual-stack wildcard (falls back to LAN_HOST_V4)
LAN_HOST_V4 = "0.0.0.0"
WILDCARDS = ("::", "0.0.0.0", "")
PREFERRED_PORT = 8735

MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".mp3": "audio/mpeg",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
    ".glb": "model/gltf-binary",   # glTF characters (assets/models/, js/fx3d/characters.js)
}

# ------------------------------------------------------------------ allow-list
ALLOWED_FILES = {"/index.html", "/manifest.webmanifest"}
ALLOWED_DIRS = ("css", "js", "vendor", "scenes", "content", "assets")
DENIED_PREFIXES = ("/assets/img/_src/",)
ALLOWED_EXT = set(MIME_TYPES)


def _clean_segment(seg):
    # Windows ignores trailing dots/spaces in names ("_src." == "_src") and is case-blind
    return seg.rstrip(". ").lower()


def normalize_url_path(path):
    """URL path (no query) -> canonical lower-case '/a/b' form for policy checks, or None
    when it is unsafe (.., NUL, backslash, drive letters, ADS colons)."""
    try:
        p = urllib.parse.unquote(path, errors="strict")
    except UnicodeDecodeError:
        return None
    if "\x00" in p or "\\" in p or ":" in p:
        return None
    segs = [s for s in p.split("/") if s not in ("", ".")]
    if any(s == ".." for s in segs):
        return None
    clean = [_clean_segment(s) for s in segs]
    if any(s == "" for s in clean):
        return None
    out = "/" + "/".join(clean)
    if p.endswith("/") and segs:
        out += "/"
    return out


def is_allowed_path(path):
    """True when the app may serve this URL path (both modes). '/' means index.html."""
    n = normalize_url_path(path)
    if n is None:
        return False
    if n == "/" or n in ALLOWED_FILES:
        return True
    if n.endswith("/"):
        return False  # directories: never listed
    segs = n.strip("/").split("/")
    if len(segs) < 2 or segs[0] not in ALLOWED_DIRS:
        return False
    if any(s.startswith(".") for s in segs):
        return False
    if any((n + "/").startswith(d) or n.startswith(d) for d in DENIED_PREFIXES):
        return False
    return os.path.splitext(n)[1] in ALLOWED_EXT


# ------------------------------------------------------------------ address helpers
def _parse_ip(text):
    """ipaddress object for `text` (zone id and brackets dropped), or None."""
    try:
        return ipaddress.ip_address(str(text).strip().strip("[]").split("%")[0])
    except (ValueError, TypeError):
        return None


def is_loopback(addr):
    """True for 127.0.0.0/8, ::1 and the IPv4-mapped form (::ffff:127.0.0.1) that a
    dual-stack socket reports for an IPv4 client."""
    a = _parse_ip(addr)
    if a is None:
        return False
    if a.version == 6 and a.ipv4_mapped is not None:
        a = a.ipv4_mapped
    return a.is_loopback


def usable_ipv4(ip):
    """A LAN-usable IPv4 string, or None: not loopback / 169.254 / 0.0.0.0 / multicast / broadcast."""
    a = _parse_ip(ip)
    if a is None or a.version != 4:
        return None
    if (a.is_loopback or a.is_link_local or a.is_unspecified or a.is_multicast
            or str(a) == "255.255.255.255"):
        return None
    return str(a)


# Defaults of well-known virtual adapters (VirtualBox host-only, docker-machine, Docker bridge):
# only used to demote such an address when the adapter type is not known.
_VIRTUAL_V4 = tuple(ipaddress.ip_network(n) for n in ("192.168.56.0/24", "192.168.99.0/24", "172.17.0.0/16"))


def _looks_virtual(ip):
    a = _parse_ip(ip)
    return a is not None and any(a in n for n in _VIRTUAL_V4)


def filter_lan_ips(ips, primary=None):
    """Usable IPv4 addresses, de-duplicated, `primary` (default-route IP) first when valid,
    well-known virtual ranges last."""
    out = []
    for ip in ([primary] if primary else []) + list(ips):
        u = usable_ipv4(ip)
        if u and u not in out:
            out.append(u)
    return [x for x in out if not _looks_virtual(x)] + [x for x in out if _looks_virtual(x)]


def pick_ipv4(addrs, primary=None):
    """The one IPv4 address to put in the QR code, or None."""
    ips = filter_lan_ips(addrs, primary)
    return ips[0] if ips else None


_TUNNEL_V6 = (ipaddress.ip_network("2002::/16"),      # 6to4
              ipaddress.ip_network("2001::/32"))      # Teredo
_GLOBAL_V6 = ipaddress.ip_network("2000::/3")
_ULA_V6 = ipaddress.ip_network("fc00::/7")


def classify_ipv6(ip):
    """'global' (2000::/3), 'ula' (fc00::/7) or None for everything a tablet browser cannot
    use: link-local fe80::/10 (needs a zone id), loopback, unspecified, multicast, IPv4-mapped,
    site-local, 6to4/Teredo tunnels, garbage and IPv4."""
    a = _parse_ip(ip)
    if a is None or a.version != 6 or a.ipv4_mapped is not None:
        return None
    if a.is_loopback or a.is_unspecified or a.is_multicast or a.is_link_local or a.is_site_local:
        return None
    if a in _GLOBAL_V6:
        return None if any(a in n for n in _TUNNEL_V6) else "global"
    if a in _ULA_V6:
        return "ula"
    return None


def pick_ipv6(addrs):
    """Best IPv6 address for the QR code: first global unicast, else first unique-local
    (input order is kept inside a class). None when there is no usable one."""
    best = {}
    for ip in addrs:
        c = classify_ipv6(ip)
        if c and c not in best:
            best[c] = str(_parse_ip(ip))
    return best.get("global") or best.get("ula")


def format_url(ip, port):
    """http://192.168.1.20:8735/ or http://[2001:db8::1]:8735/ (brackets for IPv6)."""
    a = _parse_ip(ip)
    host = ("[%s]" % a) if a is not None and a.version == 6 else str(ip)
    return "http://%s:%d/" % (host, port)


def default_route_ip(family=socket.AF_INET):
    """Source address the OS would use to reach the Internet (UDP connect sends no packet)."""
    targets = (("10.255.255.255", "192.168.255.255", "8.8.8.8") if family == socket.AF_INET
               else ("2001:4860:4860::8888",))
    for target in targets:
        s = None
        try:
            s = socket.socket(family, socket.SOCK_DGRAM)
            s.connect((target, 1))
            ip = s.getsockname()[0]
            if ip and not ip.startswith("0.") and ip != "::":
                return ip
        except OSError:
            pass
        finally:
            if s is not None:
                s.close()
    return None


def socket_addresses():
    """Addresses of this host according to the resolver (both families). Never raises."""
    out = []
    for fam in (socket.AF_INET, socket.AF_INET6):
        try:
            out += [i[4][0] for i in socket.getaddrinfo(socket.gethostname(), None, fam)]
        except OSError:
            pass
    return out


def physical_addresses(timeout=25):
    """Addresses of physical adapters that are up (Windows: PowerShell). Returns a list of
    strings, privacy ("Random" suffix) IPv6 addresses last, or None when the lookup is
    unavailable (non-Windows, PowerShell missing/failed) so the caller falls back."""
    if os.name != "nt":
        return None
    ps = ("Get-NetAdapter -Physical | Where-Object { $_.Status -eq 'Up' } | ForEach-Object { "
          "Get-NetIPAddress -InterfaceIndex $_.ifIndex -ErrorAction SilentlyContinue } | "
          "Where-Object { $_.AddressState -eq 'Preferred' } | "
          "Select-Object IPAddress,SuffixOrigin | ConvertTo-Json -Compress")
    try:
        out = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", ps],
                             capture_output=True, text=True, timeout=timeout,
                             encoding="utf-8", errors="replace").stdout.strip()
        data = json.loads(out) if out else []
    except (OSError, subprocess.SubprocessError, ValueError):
        return None
    if isinstance(data, dict):
        data = [data]
    rows = [(str(d.get("IPAddress") or ""), d.get("SuffixOrigin")) for d in data if isinstance(d, dict)]
    stable = [ip for ip, so in rows if so not in (5, "Random")]
    random_ = [ip for ip, so in rows if so in (5, "Random")]
    return stable + random_


def discover_addresses(physical_fn=physical_addresses, sockets_fn=socket_addresses,
                       route_fn=default_route_ip):
    """{"ipv4": ip|None, "ipv6": ip|None}: the two addresses the tablet panel shows.

    IPv4 prefers the default-route address when it is on a physical adapter (or when no
    adapter list is available); IPv6 never returns link-local. Never raises."""
    try:
        phys = physical_fn()
    except Exception:  # noqa: BLE001 - discovery must never kill the server
        phys = None
    try:
        route4 = route_fn(socket.AF_INET)
    except Exception:  # noqa: BLE001
        route4 = None
    try:
        route6 = route_fn(socket.AF_INET6)
    except Exception:  # noqa: BLE001
        route6 = None
    if phys is not None:      # only physical adapters that are up
        v4 = pick_ipv4(phys, route4 if route4 in phys else None)
        v6 = pick_ipv6(phys)
    else:                     # no adapter info: resolver list, default route as the hint
        try:
            others = list(sockets_fn())
        except Exception:  # noqa: BLE001
            others = []
        v4 = pick_ipv4(others, route4)
        v6 = pick_ipv6(([route6] if route6 else []) + others)
    return {"ipv4": v4, "ipv6": v6}


# ------------------------------------------------------------------ HTTP handler
class Handler(http.server.SimpleHTTPRequestHandler):
    """App-only static files, explicit MIME types, never cached, quiet unless an error.

    Policy lives in the server object (`srv.lan`, `srv.trust_loopback`, `srv.info`), so
    tests can flip it without subclassing."""

    server_version = "htls"
    sys_version = ""

    def guess_type(self, path):
        ext = os.path.splitext(path)[1].lower()
        return MIME_TYPES.get(ext) or super().guess_type(path)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()

    def log_request(self, code="-", size="-"):
        try:
            status = int(code)
        except (TypeError, ValueError):
            status = 0
        if status >= 400 and status not in (403, 404):
            super().log_request(code, size)

    # ---- policy helpers -------------------------------------------------
    def _client_is_local(self):
        return getattr(self.server, "trust_loopback", True) and is_loopback(self.client_address[0])

    def _send_simple(self, code, body=b"", ctype="text/plain; charset=utf-8", extra=()):
        self.send_response(code)
        for k, v in extra:
            self.send_header(k, v)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD" and body:
            self.wfile.write(body)

    def _host_header_name(self):
        """Host header without port and brackets, lower-case ('' when missing)."""
        raw = (self.headers.get("Host") or "").strip().lower()
        if raw.startswith("["):
            return raw[1:].split("]", 1)[0]
        return raw.rsplit(":", 1)[0] if raw.count(":") == 1 else raw

    def _lan_info(self):
        # loopback client AND loopback Host header (a DNS-rebinding page gets nothing)
        if not self._client_is_local() or self._host_header_name() not in ("127.0.0.1", "localhost", "::1"):
            self._send_simple(404, b"Not found")
            return
        info = self.server.info() if callable(getattr(self.server, "info", None)) else {}
        body = json.dumps(info).encode("utf-8")
        self._send_simple(200, body, "application/json; charset=utf-8")

    def _handle(self):
        parsed = urllib.parse.urlsplit(self.path)
        if parsed.path == "/api/lan-info":
            self._lan_info()
            return
        if not is_allowed_path(parsed.path):
            self._send_simple(404, b"Not found")
            return
        if parsed.path == "/" or parsed.path == "":
            self.path = "/index.html" + ("?" + parsed.query if parsed.query else "")
        elif os.path.isdir(self.translate_path(parsed.path)):
            self._send_simple(404, b"Not found")
            return
        if self.command == "HEAD":
            super().do_HEAD()
        else:
            super().do_GET()

    def do_GET(self):
        self._handle()

    def do_HEAD(self):
        self._handle()

    def list_directory(self, path):  # never list (defence in depth)
        self._send_simple(404, b"Not found")
        return None

    def _not_allowed(self):
        self._send_simple(405, b"Method not allowed", extra=(("Allow", "GET, HEAD"),))

    do_POST = do_PUT = do_DELETE = do_PATCH = do_OPTIONS = do_TRACE = do_CONNECT = _not_allowed


def enable_dual_stack(sock):
    """Let an AF_INET6 socket accept IPv4 clients too (IPV6_V6ONLY=0). Raises OSError."""
    sock.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)


class Server(http.server.ThreadingHTTPServer):
    """IPv4 server. `lan`/`addresses`/`urls` are filled by configure_lan()."""
    # Windows SO_REUSEADDR would let two servers share a port; keep binding strict.
    allow_reuse_address = False
    daemon_threads = True
    lan = False
    trust_loopback = True
    dual_stack = False        # True only for an IPv6 wildcard socket that also takes IPv4
    addresses = None          # {"ipv4": ip|None, "ipv6": ip|None}
    urls = ()

    def server_bind(self):
        # skip HTTPServer's reverse-DNS getfqdn() (slow on a wildcard address)
        socketserver.TCPServer.server_bind(self)
        host, port = self.server_address[:2]
        self.server_name = host
        self.server_port = port

    def info(self):
        a = self.addresses or {}
        port = self.server_address[1]
        v4 = format_url(a["ipv4"], port) if a.get("ipv4") else None
        v6 = format_url(a["ipv6"], port) if a.get("ipv6") else None
        return {"lan": bool(self.lan), "port": port, "ipv4": v4, "ipv6": v6,
                "urls": [u for u in (v4, v6) if u]}


class Server6(Server):
    """IPv6 server; on the wildcard "::" it is made dual-stack (also accepts IPv4)."""
    address_family = socket.AF_INET6

    def server_bind(self):
        if self.server_address[0] in ("::", ""):
            enable_dual_stack(self.socket)     # OSError -> make_server falls back to IPv4
            self.dual_stack = True
        super().server_bind()


def bind_candidates(host):
    """(server class, host) pairs make_server tries in order for `host`."""
    if host in ("::", ""):
        return [(Server6, "::"), (Server, LAN_HOST_V4)]   # dual-stack, else IPv4-only
    ip = _parse_ip(host)
    if ip is not None and ip.version == 6:
        return [(Server6, str(ip))]
    return [(Server, host)]


def make_server(port, root=ROOT, host=HOST):
    """Bind `port` if free (and non-zero), otherwise let the OS pick one. For the wildcard
    "::" the first choice is a dual-stack IPv6 socket, the second plain IPv4 0.0.0.0."""
    handler = partial(Handler, directory=root)
    for p in ([port, 0] if port else [0]):
        for cls, h in bind_candidates(host):
            try:
                return cls((h, p), handler)
            except OSError:
                continue
    raise SystemExit("Không mở được cổng mạng cho máy chủ.")


def configure_lan(server, bind_host, discover=discover_addresses, fake=None):
    """Compute the two tablet URLs on a bound server and compute the two tablet URLs.

    Wildcard bind: addresses come from `discover()`; the IPv6 one is dropped when the
    socket is not dual-stack (the server would not answer on it). A specific bind host
    (tests) just shows that host. `fake` ({"ipv4","ipv6"}) replaces discovery (test hook)."""
    server.lan = True
    if fake is not None:
        addrs = {"ipv4": fake.get("ipv4") or None, "ipv6": fake.get("ipv6") or None}
    elif bind_host in WILDCARDS:
        addrs = discover()
        if not getattr(server, "dual_stack", False):
            addrs = {"ipv4": addrs.get("ipv4"), "ipv6": None}
    else:
        ip = _parse_ip(bind_host)
        addrs = {"ipv4": str(ip) if ip is not None and ip.version == 4 else None,
                 "ipv6": str(ip) if ip is not None and ip.version == 6 else None}
    server.addresses = addrs
    port = server.server_address[1]
    server.urls = [format_url(addrs[k], port) for k in ("ipv4", "ipv6") if addrs.get(k)]
    return server.urls


def parse_fake_addresses(text):
    """'192.168.1.20|2001:db8::1' -> {"ipv4": ..., "ipv6": ...} (either side may be empty)."""
    left, _, right = (text or "").partition("|")
    return {"ipv4": left.strip() or None, "ipv6": right.strip() or None}


# ---------------------------------------------------------------- close-first

def _norm(s):
    return (s or "").replace("/", "\\").lower()


def _exe_is_python(cmdline):
    m = re.match(r'\s*(?:"([^"]+)"|(\S+))', cmdline or "")
    exe = os.path.basename((m.group(1) or m.group(2)).replace("\\", "/")).lower() if m else ""
    return exe.startswith("python") or exe in ("py.exe", "py")


def cmdline_runs_script(cmdline, script=SELF):
    """True if a python process runs exactly `script` (absolute path, word-boundary).

    Shells/editors that merely mention the path in their arguments do not count."""
    if not _exe_is_python(cmdline):
        return False
    pat = re.escape(_norm(script)) + r"(?![\w.\-])"
    return re.search(pat, _norm(cmdline)) is not None


def select_pids_to_kill(processes, state=None, script=SELF, own_pid=None):
    """Pick the PIDs that are this project's own launcher servers.

    processes: [{"pid": int, "cmdline": str}, ...]; state: parsed server.json or None.
    Excluded: our own pid, --tool servers, anything not running this exact serve.py.
    `state` only reorders (its pid first); it can never add a pid (PID-reuse guard).
    """
    own_pid = os.getpid() if own_pid is None else own_pid
    picked = []
    for p in processes:
        try:
            pid = int(p.get("pid"))
        except (TypeError, ValueError):
            continue
        cmd = p.get("cmdline") or ""
        if pid == own_pid or not cmdline_runs_script(cmd, script):
            continue
        if re.search(r"(^|\s)--tool(\s|$)", cmd):
            continue
        if pid not in picked:
            picked.append(pid)
    if state and isinstance(state.get("pid"), int) and state["pid"] in picked:
        picked.remove(state["pid"])
        picked.insert(0, state["pid"])
    return picked


def list_processes():
    """Processes whose command line mentions serve.py, via PowerShell CIM."""
    ps = ("Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*serve.py*' } "
          "| Select-Object ProcessId,CommandLine | ConvertTo-Json -Compress")
    try:
        out = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", ps],
                             capture_output=True, text=True, timeout=30,
                             encoding="utf-8", errors="replace").stdout.strip()
    except (OSError, subprocess.SubprocessError) as e:
        print("Cảnh báo: không liệt kê được tiến trình (%s)" % e, file=sys.stderr)
        return []
    if not out:
        return []
    try:
        data = json.loads(out)
    except ValueError:
        return []
    if isinstance(data, dict):
        data = [data]
    return [{"pid": d.get("ProcessId"), "cmdline": d.get("CommandLine") or ""} for d in data]


def pid_alive(pid):
    try:
        out = subprocess.run(["tasklist", "/FI", "PID eq %d" % pid, "/NH"],
                             capture_output=True, text=True, timeout=15).stdout
    except (OSError, subprocess.SubprocessError):
        return False
    return re.search(r"\b%d\b" % pid, out) is not None


def taskkill(pid, force):
    cmd = ["taskkill", "/PID", str(pid)] + (["/F"] if force else [])
    try:
        subprocess.run(cmd, capture_output=True, timeout=15)
    except (OSError, subprocess.SubprocessError) as e:
        print("Cảnh báo: taskkill %d thất bại (%s)" % (pid, e), file=sys.stderr)


def read_state(path=STATE_FILE):
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        return data if isinstance(data, dict) else None
    except (OSError, ValueError):
        return None


def close_old_servers(list_fn=list_processes, kill_fn=taskkill, alive_fn=pid_alive,
                      state_path=STATE_FILE, script=SELF, wait=2.0, sleep=time.sleep):
    """Terminate this project's own previous servers. Returns the pids it targeted."""
    pids = select_pids_to_kill(list_fn(), read_state(state_path), script)
    for pid in pids:
        kill_fn(pid, False)
    deadline = time.time() + wait
    while pids and time.time() < deadline and any(alive_fn(p) for p in pids):
        sleep(0.2)
    for pid in pids:
        if alive_fn(pid):
            kill_fn(pid, True)
    try:
        os.remove(state_path)
    except OSError:
        pass
    return pids


# ---------------------------------------------------------------------- main

def parse_args(argv):
    o = {"port": PREFERRED_PORT, "browser": True, "tool": False, "root": ROOT, "bind": None}
    args = list(argv)
    while args:
        a = args.pop(0)
        if a == "--no-browser":
            o["browser"] = False
        elif a == "--tool":
            o["tool"] = True
        elif a in ("--lan", "--new-key"):
            pass  # removed (one mode, no key); accepted so old habits and old shortcuts do not crash
        elif a == "--port" and args:
            o["port"] = int(args.pop(0))
        elif a == "--root" and args:
            o["root"] = os.path.abspath(args.pop(0))
        elif a == "--bind" and args:
            o["bind"] = args.pop(0)
        elif a in ("-h", "--help"):
            print(__doc__)
            raise SystemExit(0)
    return o


def bind_host_for(o):
    """--bind wins (tests); tool mode is loopback; the launcher is the dual-stack wildcard."""
    if o.get("bind"):
        return o["bind"]
    return HOST if o.get("tool") else LAN_HOST


def run(o, close_fn=close_old_servers, bind_fn=make_server, state_path=STATE_FILE,
        open_fn=webbrowser.open, serve=True, discover=discover_addresses, environ=None):
    """Execute one launch. Order is a tested invariant: close old -> bind -> state."""
    for stream in (sys.stdout, sys.stderr):  # Vietnamese output must not crash on cp1252
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    if not o["tool"]:
        closed = close_fn()
        if closed:
            print("Closed old server(s): %s" % ", ".join(map(str, closed)), flush=True)
    host = bind_host_for(o)
    server = bind_fn(o["port"], o["root"], host)
    port = server.server_address[1]
    shown_host = HOST if host in WILDCARDS else host
    url = "http://%s:%d/" % (shown_host if ":" not in shown_host else "[%s]" % shown_host, port)
    print("SERVING " + url, flush=True)
    env = os.environ if environ is None else environ
    fake = parse_fake_addresses(env["HTLS_TEST_LAN"]) if o["tool"] and env.get("HTLS_TEST_LAN") is not None else None
    if not o["tool"] and host in WILDCARDS:
        print("Dang tim dia chi mang (vai giay)...", flush=True)
    urls = configure_lan(server, host, discover, fake=fake)
    if not o["tool"]:
        os.makedirs(os.path.dirname(state_path), exist_ok=True)
        with open(state_path, "w", encoding="utf-8") as f:
            json.dump({"pid": os.getpid(), "port": port, "script": SELF}, f)
        addrs = getattr(server, "addresses", None) or {}
        print("", flush=True)
        print("=== HANH TRINH LICH SU ===", flush=True)
        print("Tren may tinh nay: " + url, flush=True)
        print("Tren may tinh bang (cung Wi-Fi): quet ma QR o trang chu (nut 'Mo tren may tinh bang'),", flush=True)
        print("hoac go mot trong cac dia chi:", flush=True)
        if addrs.get("ipv4"):
            print("   IPv4: " + format_url(addrs["ipv4"], port), flush=True)
        else:
            print("   IPv4: (khong tim thay mang Wi-Fi/LAN)", flush=True)
        if addrs.get("ipv6"):
            print("   IPv6: " + format_url(addrs["ipv6"], port), flush=True)
        else:
            print("   IPv6: (may chua co IPv6 dung duoc)", flush=True)
        print("Chi dung o mang Wi-Fi gia dinh. Giu cua so nay mo khi choi; dong cua so de tat.", flush=True)
        print("", flush=True)
        if o["browser"]:
            threading.Timer(0.4, open_fn, args=(url,)).start()
    if not serve:
        return server
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        server.server_close()
        if not o["tool"]:
            st = read_state(state_path)
            if st and st.get("pid") == os.getpid():
                try:
                    os.remove(state_path)
                except OSError:
                    pass


if __name__ == "__main__":
    run(parse_args(sys.argv[1:]))
