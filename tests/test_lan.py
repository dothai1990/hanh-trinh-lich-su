"""Tests for the single server of play.bat (PC + tablet; simplified 2026-10-16, ADR-0004).

Role: pin the contract of `serve.py`: no access key (a remote client just gets the app),
    app-only allow-list (404s) in both modes, no directory listings, GET/HEAD only,
    /api/lan-info loopback-only, address selection (IPv4 default route, IPv6 global > ULA, never
    link-local), URL formatting with brackets, dual-stack socket option + IPv4 fallback,
    close-first, one launcher / no mode split, CLI flags, launcher file.
Inputs: a temp folder shaped like the app, real servers bound to 127.0.0.1 (or ::1) only. "Remote"
    clients are simulated by setting server.trust_loopback = False (the server then treats
    127.0.0.1 like any other address). Nothing ever binds 0.0.0.0, :: or a LAN IP (that would
    pop a Windows Firewall dialog), and no real address lookup or process kill happens.
Outputs: unittest results. Invariants: no network beyond loopback, temp folders only.
Failure behaviour: plain unittest failures.
"""
import http.client
import json
import os
import sys
import tempfile
import threading
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import serve  # noqa: E402

APP_FILES = {
    "index.html": b"<p>app</p>",
    "manifest.webmanifest": b'{"name": "x", "start_url": "./"}',
    "css/app.css": b"body{}",
    "js/main.js": b"export {}",
    "vendor/qr/qrcode.mjs": b"export {}",
    "vendor/qr/LICENSE": b"MIT",
    "scenes/c01/s01.js": b"export default {}",
    "scenes/_demo/selftest.html": b"<p>self</p>",
    "content/narration/c01.json": b"{}",
    "assets/credits.json": b"[]",
    "assets/img/c01/a.png": b"\x89PNG",
    "assets/icons/icon-192.png": b"\x89PNG",
    "assets/img/_src/secret.jpg": b"\xff\xd8",
    "assets/img/_src/secret.jpg.json": b"{}",
    "assets/audio/narration/x.mp3": b"\xff\xfb",
    "docs/HANDOFF.md": b"# docs",
    "tools/smoke.py": b"print()",
    "tests/test_x.py": b"",
    ".run/lan-token": b"old-key-from-before-2026-10-16",
    ".run/server.json": b"{}",
    "serve.py": b"# server",
    "README.md": b"# readme",
    "play.bat": b"@echo off",
    "js/.hidden.js": b"",
}


def make_app_dir():
    d = tempfile.mkdtemp(prefix="htls-lan-")
    for name, data in APP_FILES.items():
        p = os.path.join(d, *name.split("/"))
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "wb") as f:
            f.write(data)
    return d


class ServerCase(unittest.TestCase):
    lan = True
    remote = True
    fake = {"ipv4": "192.168.1.20", "ipv6": "2001:db8::1"}

    @classmethod
    def setUpClass(cls):
        cls.dir = make_app_dir()
        cls.server = serve.make_server(0, cls.dir, "127.0.0.1")
        if cls.lan:
            serve.configure_lan(cls.server, "127.0.0.1", fake=cls.fake)
        cls.server.trust_loopback = not cls.remote
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def req(self, path, method="GET", headers=None):
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        try:
            c.request(method, path, headers=headers or {})
            r = c.getresponse()
            return r.status, {k.lower(): v for k, v in r.getheaders()}, r.read()
        finally:
            c.close()


class RemoteClientTest(ServerCase):
    """A remote client in tablet mode: no key, no cookie, no redirect; allow-list only."""

    def test_app_is_served_without_any_key(self):
        st, _, body = self.req("/")
        self.assertEqual((st, body), (200, b"<p>app</p>"))
        for p in ("/index.html", "/js/main.js", "/assets/img/c01/a.png", "/assets/icons/icon-192.png",
                  "/manifest.webmanifest", "/vendor/qr/qrcode.mjs", "/scenes/c01/s01.js"):
            self.assertEqual(self.req(p)[0], 200, p)
        self.assertEqual(self.req("/js/main.js", "HEAD")[0], 200)

    def test_no_redirect_cookie_or_403_machinery(self):
        for p in ("/?k=anything", "/?k=", "/?scene=c01s01&k=x"):
            st, h, _ = self.req(p)
            self.assertEqual(st, 200, p)
            self.assertNotIn("set-cookie", h)
            self.assertNotIn("location", h)
        self.assertEqual(self.req("/", headers={"Cookie": "htls_k=bad"})[0], 200)
        self.assertFalse(hasattr(serve, "FORBIDDEN_PAGE"))
        self.assertFalse(hasattr(serve, "load_token"))

    def test_manifest_is_not_rewritten(self):
        st, h, body = self.req("/manifest.webmanifest")
        self.assertEqual(st, 200)
        self.assertIn("application/manifest+json", h["content-type"])
        self.assertEqual(json.loads(body)["start_url"], "./")

    def test_allow_list_still_enforced_for_remote_clients(self):
        for p in ("/docs/HANDOFF.md", "/tools/smoke.py", "/tests/test_x.py", "/serve.py",
                  "/.run/lan-token", "/.run/server.json", "/README.md", "/play.bat",
                  "/assets/img/_src/secret.jpg", "/assets/img/_src/secret.jpg.json",
                  "/ASSETS/IMG/_SRC/secret.jpg", "/js/../serve.py", "/js/%2e%2e/serve.py",
                  "/js/..%5cserve.py", "/vendor/qr/LICENSE", "/js/.hidden.js"):
            self.assertEqual(self.req(p)[0], 404, p)

    def test_no_directory_listings(self):
        for p in ("/js/", "/js", "/assets/", "/vendor/qr/", "/docs/", "/.run/"):
            st, _, body = self.req(p)
            self.assertEqual(st, 404, p)
            self.assertNotIn(b"Directory listing", body)

    def test_only_get_and_head(self):
        for m in ("POST", "PUT", "DELETE", "OPTIONS", "PATCH"):
            self.assertEqual(self.req("/", m)[0], 405, m)

    def test_lan_info_is_404_for_remote_clients(self):
        self.assertEqual(self.req("/api/lan-info")[0], 404)
        self.assertEqual(self.req("/api/lan-info?k=x")[0], 404)


class LoopbackLanInfoTest(ServerCase):
    """Tablet mode seen from the PC itself (the home screen asks lan-info)."""
    remote = False

    def test_lan_info_shape_and_urls(self):
        st, h, body = self.req("/api/lan-info")
        self.assertEqual(st, 200)
        self.assertIn("application/json", h["content-type"])
        v4 = "http://192.168.1.20:%d/" % self.port
        v6 = "http://[2001:db8::1]:%d/" % self.port
        self.assertEqual(json.loads(body), {"lan": True, "port": self.port, "ipv4": v4, "ipv6": v6,
                                            "urls": [v4, v6]})

    def test_lan_info_accepts_loopback_host_headers(self):
        for host in ("127.0.0.1:%d" % self.port, "localhost:%d" % self.port, "[::1]:%d" % self.port,
                     "[::1]", "localhost"):
            self.assertEqual(self.req("/api/lan-info", headers={"Host": host})[0], 200, host)

    def test_lan_info_rejects_foreign_host_header(self):
        # DNS-rebinding guard: a page on evil.example resolving to 127.0.0.1 gets nothing
        for host in ("evil.example:%d" % self.port, "192.168.1.20:%d" % self.port,
                     "[2001:db8::1]:%d" % self.port):
            self.assertEqual(self.req("/api/lan-info", headers={"Host": host})[0], 404, host)

    def test_app_needs_no_key_here_either(self):
        self.assertEqual(self.req("/")[0], 200)
        self.assertEqual(self.req("/js/main.js")[0], 200)


class OneSidedInfoTest(unittest.TestCase):
    def info(self, fake):
        class S(serve.Server):
            def __init__(self):               # no socket: only the policy object
                self.server_address = ("127.0.0.1", 8735)
        s = S()
        serve.configure_lan(s, "127.0.0.1", fake=fake)
        return s.info()

    def test_missing_ipv6_is_null(self):
        i = self.info({"ipv4": "192.168.1.20", "ipv6": None})
        self.assertEqual((i["ipv4"], i["ipv6"], i["urls"]),
                         ("http://192.168.1.20:8735/", None, ["http://192.168.1.20:8735/"]))

    def test_nothing_found(self):
        i = self.info({})
        self.assertEqual((i["lan"], i["ipv4"], i["ipv6"], i["urls"]), (True, None, None, []))


class UnconfiguredServerTest(ServerCase):
    """A server nobody configured addresses on (plain make_server): same allow-list, empty lan-info."""
    lan = False
    remote = False

    def test_app_files_served(self):
        for p in ("/", "/index.html", "/manifest.webmanifest", "/css/app.css", "/js/main.js",
                  "/vendor/qr/qrcode.mjs", "/scenes/c01/s01.js", "/scenes/_demo/selftest.html",
                  "/content/narration/c01.json", "/assets/credits.json", "/assets/img/c01/a.png",
                  "/assets/audio/narration/x.mp3", "/?check=all", "/index.html?scene=c01s01"):
            self.assertEqual(self.req(p)[0], 200, p)

    def test_non_app_paths_are_404(self):
        for p in ("/docs/HANDOFF.md", "/tools/smoke.py", "/tests/test_x.py", "/.run/lan-token",
                  "/.run/server.json", "/serve.py", "/README.md", "/assets/img/_src/secret.jpg",
                  "/assets/img/_src/secret.jpg.json", "/ASSETS/IMG/_SRC/secret.jpg",
                  "/assets/img/_SRC/secret.jpg", "/assets/img/_src./secret.jpg",
                  "/assets/img/%5fsrc/secret.jpg", "/js/../serve.py", "/js/%2e%2e/serve.py",
                  "/js/..%5cserve.py", "/vendor/qr/LICENSE", "/js/.hidden.js",
                  "/favicon.ico", "/nope.js"):
            self.assertEqual(self.req(p)[0], 404, p)

    def test_no_directory_listings(self):
        for p in ("/js/", "/js", "/assets/", "/assets/img/c01/", "/scenes/c01", "/vendor/qr/",
                  "/docs/", "/.run/"):
            st, _, body = self.req(p)
            self.assertEqual(st, 404, p)
            self.assertNotIn(b"Directory listing", body)

    def test_lan_info_without_addresses(self):
        st, _, body = self.req("/api/lan-info")
        self.assertEqual(st, 200)
        self.assertEqual(json.loads(body), {"lan": False, "port": self.port, "ipv4": None,
                                            "ipv6": None, "urls": []})

    def test_head_and_405(self):
        self.assertEqual(self.req("/js/main.js", "HEAD")[0], 200)
        self.assertEqual(self.req("/js/main.js", "POST")[0], 405)

    def test_security_headers(self):
        _, h, _ = self.req("/js/main.js")
        self.assertEqual(h["cache-control"], "no-store")
        self.assertEqual(h["x-content-type-options"], "nosniff")


class PathPolicyTest(unittest.TestCase):
    def test_is_allowed_path(self):
        ok = ["/", "/index.html", "/manifest.webmanifest", "/js/a.js", "/assets/icons/icon-192.png",
              "/assets/models/quaternius-uac/Kimono_Male.glb"]
        bad = ["/js/", "/js", "/docs/a.md", "/assets/img/_src/a.png", "/a/../js/a.js",
               "/js/a.py", "/assets/icons/make_icons.py", "/assets/models/quaternius-uac/LICENSE.txt", "/js/a.js:stream", "/js/a\x00.js"]
        for p in ok:
            self.assertTrue(serve.is_allowed_path(p), p)
        for p in bad:
            self.assertFalse(serve.is_allowed_path(p), p)


class Ipv4SelectionTest(unittest.TestCase):
    def test_filter_drops_loopback_linklocal_and_dupes(self):
        ips = ["127.0.0.1", "169.254.3.4", "0.0.0.0", "192.168.1.20", "10.50.1.7",
               "192.168.1.20", "::1", "fe80::1", "garbage", "224.0.0.1", "255.255.255.255"]
        self.assertEqual(serve.filter_lan_ips(ips), ["192.168.1.20", "10.50.1.7"])

    def test_default_route_address_first(self):
        self.assertEqual(serve.pick_ipv4(["192.168.1.20", "10.50.1.7"], "10.50.1.7"), "10.50.1.7")
        self.assertEqual(serve.pick_ipv4(["192.168.1.20"], "127.0.0.1"), "192.168.1.20")
        self.assertEqual(serve.pick_ipv4(["192.168.1.20"], "169.254.9.9"), "192.168.1.20")

    def test_virtual_default_ranges_go_last(self):
        self.assertEqual(serve.pick_ipv4(["192.168.56.1", "172.17.0.1", "192.168.1.20"]), "192.168.1.20")
        self.assertEqual(serve.pick_ipv4(["192.168.56.1"]), "192.168.56.1")   # better than nothing

    def test_nothing_usable_is_none(self):
        self.assertIsNone(serve.pick_ipv4(["127.0.0.1", "169.254.1.1", "fe80::1", "2001:db8::1"]))
        self.assertIsNone(serve.pick_ipv4([]))

    def test_default_route_never_raises(self):
        for fam in (serve.socket.AF_INET, serve.socket.AF_INET6):
            ip = serve.default_route_ip(fam)
            self.assertTrue(ip is None or isinstance(ip, str))


class Ipv6SelectionTest(unittest.TestCase):
    def test_classify(self):
        self.assertEqual(serve.classify_ipv6("2001:db8::1"), "global")
        self.assertEqual(serve.classify_ipv6("2405:4800:1234::5"), "global")
        self.assertEqual(serve.classify_ipv6("fd12:3456:789a::1"), "ula")
        self.assertEqual(serve.classify_ipv6("fc00::1"), "ula")
        for bad in ("fe80::1", "fe80::3c06:71d4:b1c1:dd65%36", "febf::1", "::1", "::", "ff02::1",
                    "::ffff:192.168.1.5", "fec0::1", "2002:c000:204::1", "2001:0:4136:e378::1",
                    "192.168.1.5", "garbage", "", None):
            self.assertIsNone(serve.classify_ipv6(bad), bad)

    def test_global_beats_ula_beats_nothing(self):
        self.assertEqual(serve.pick_ipv6(["fe80::1", "fd00::5", "2001:db8::1", "2405::7"]), "2001:db8::1")
        self.assertEqual(serve.pick_ipv6(["fe80::1", "fd00::5", "fdaa::6"]), "fd00::5")

    def test_never_link_local(self):
        self.assertIsNone(serve.pick_ipv6(["fe80::1", "fe80::3c06:71d4:b1c1:dd65%36", "::1"]))
        self.assertIsNone(serve.pick_ipv6([]))

    def test_zone_id_is_stripped_from_the_result(self):
        self.assertEqual(serve.pick_ipv6(["2001:db8::1%12"]), "2001:db8::1")


class DiscoverAddressesTest(unittest.TestCase):
    def test_physical_adapters_only_when_known(self):
        phys = ["fe80::1%3", "192.168.1.20", "2001:db8::1"]       # what the Wi-Fi adapter holds
        got = serve.discover_addresses(
            physical_fn=lambda: phys,
            sockets_fn=lambda: self.fail("resolver must not be used when adapters are known"),
            route_fn=lambda fam: "10.9.9.9" if fam == serve.socket.AF_INET else None)  # VPN: not physical
        self.assertEqual(got, {"ipv4": "192.168.1.20", "ipv6": "2001:db8::1"})

    def test_default_route_wins_among_physical(self):
        got = serve.discover_addresses(
            physical_fn=lambda: ["10.50.2.39", "192.168.1.20"], sockets_fn=lambda: [],
            route_fn=lambda fam: "192.168.1.20" if fam == serve.socket.AF_INET else None)
        self.assertEqual(got["ipv4"], "192.168.1.20")

    def test_fallback_to_resolver_with_route_hint(self):
        got = serve.discover_addresses(
            physical_fn=lambda: None,
            sockets_fn=lambda: ["127.0.0.1", "169.254.3.4", "192.168.0.5", "fe80::9", "fd00::2"],
            route_fn=lambda fam: "192.168.0.9" if fam == serve.socket.AF_INET else "2405::77")
        self.assertEqual(got, {"ipv4": "192.168.0.9", "ipv6": "2405::77"})

    def test_no_ipv6_gives_none_and_never_raises(self):
        got = serve.discover_addresses(physical_fn=lambda: ["fe80::1", "192.168.1.2"],
                                       route_fn=lambda fam: None)
        self.assertEqual(got, {"ipv4": "192.168.1.2", "ipv6": None})
        boom = serve.discover_addresses(physical_fn=lambda: 1 / 0, sockets_fn=lambda: 1 / 0,
                                        route_fn=lambda fam: 1 / 0)
        self.assertEqual(boom, {"ipv4": None, "ipv6": None})


class UrlFormatTest(unittest.TestCase):
    def test_ipv4_and_ipv6_urls(self):
        self.assertEqual(serve.format_url("192.168.1.20", 8735), "http://192.168.1.20:8735/")
        self.assertEqual(serve.format_url("2001:db8::1", 8735), "http://[2001:db8::1]:8735/")
        self.assertEqual(serve.format_url("fd12::5%7", 9000), "http://[fd12::5]:9000/")

    def test_configure_lan_wildcard_uses_discovery_only_when_dual_stack(self):
        class S:
            server_address = ("::", 8735, 0, 0)
        found = lambda: {"ipv4": "192.168.0.9", "ipv6": "2001:db8::1"}  # noqa: E731
        s = S()
        s.dual_stack = True
        self.assertEqual(serve.configure_lan(s, "::", found),
                         ["http://192.168.0.9:8735/", "http://[2001:db8::1]:8735/"])
        self.assertTrue(s.lan)
        s.dual_stack = False        # IPv4-only fallback: the server does not answer on IPv6
        self.assertEqual(serve.configure_lan(s, "0.0.0.0", found), ["http://192.168.0.9:8735/"])
        self.assertIsNone(s.addresses["ipv6"])

    def test_configure_lan_specific_bind_shows_that_host(self):
        class S:
            server_address = ("127.0.0.1", 5555)
        self.assertEqual(serve.configure_lan(S(), "127.0.0.1", lambda: self.fail("no discovery")),
                         ["http://127.0.0.1:5555/"])

    def test_parse_fake_addresses(self):
        self.assertEqual(serve.parse_fake_addresses("192.168.1.20|2001:db8::1"),
                         {"ipv4": "192.168.1.20", "ipv6": "2001:db8::1"})
        self.assertEqual(serve.parse_fake_addresses("|"), {"ipv4": None, "ipv6": None})
        self.assertEqual(serve.parse_fake_addresses("10.0.0.2"), {"ipv4": "10.0.0.2", "ipv6": None})


class LoopbackDetectionTest(unittest.TestCase):
    def test_is_loopback_incl_dual_stack_mapped_form(self):
        for ok in ("127.0.0.1", "127.5.5.5", "::1", "::ffff:127.0.0.1", "[::1]"):
            self.assertTrue(serve.is_loopback(ok), ok)
        for bad in ("192.168.1.20", "2001:db8::1", "::ffff:192.168.1.20", "fe80::1", "", "x"):
            self.assertFalse(serve.is_loopback(bad), bad)


class DualStackTest(unittest.TestCase):
    """Sockets are created but never bound to a wildcard or LAN address."""

    def test_option_clears_v6only(self):
        try:
            s = serve.socket.socket(serve.socket.AF_INET6, serve.socket.SOCK_STREAM)
        except OSError:
            self.skipTest("no IPv6 sockets on this machine")
        try:
            serve.enable_dual_stack(s)
            self.assertEqual(s.getsockopt(serve.socket.IPPROTO_IPV6, serve.socket.IPV6_V6ONLY), 0)
        finally:
            s.close()

    def test_lan_host_is_dual_stack_wildcard_with_ipv4_fallback(self):
        self.assertEqual(serve.bind_candidates("::"), [(serve.Server6, "::"), (serve.Server, "0.0.0.0")])
        self.assertEqual(serve.bind_candidates("127.0.0.1"), [(serve.Server, "127.0.0.1")])
        self.assertEqual(serve.bind_candidates("::1"), [(serve.Server6, "::1")])
        self.assertEqual(serve.bind_candidates("0.0.0.0"), [(serve.Server, "0.0.0.0")])
        self.assertEqual(serve.Server6.address_family, serve.socket.AF_INET6)
        self.assertEqual(serve.bind_host_for(serve.parse_args(["--lan"])), "::")
        self.assertEqual(serve.PREFERRED_PORT, 8735)

    def test_make_server_falls_back_when_ipv6_is_unavailable(self):
        class NoIpv6(serve.Server):
            def __init__(self, *a, **k):
                raise OSError("address family not supported")
        real = serve.bind_candidates
        # same shape as bind_candidates("::"), but the IPv4 fallback is loopback: tests never bind a LAN address
        serve.bind_candidates = lambda h: [(NoIpv6, "::"), (serve.Server, "127.0.0.1")]
        try:
            srv = serve.make_server(0, tempfile.mkdtemp(), "::")
        finally:
            serve.bind_candidates = real
        try:
            self.assertIs(type(srv), serve.Server)
            self.assertFalse(srv.dual_stack)
            self.assertEqual(srv.server_address[0], "127.0.0.1")
        finally:
            srv.server_close()

    def test_ipv6_loopback_server_answers_when_machine_has_ipv6(self):
        try:
            srv = serve.make_server(0, make_app_dir(), "::1")
        except SystemExit:
            self.skipTest("no IPv6 loopback")
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        try:
            port = srv.server_address[1]
            c = http.client.HTTPConnection("::1", port, timeout=10)
            c.request("GET", "/api/lan-info", headers={"Host": "[::1]:%d" % port})
            r = c.getresponse()
            self.assertEqual(r.status, 200)       # a loopback client over IPv6 is "local"
            r.read()
            c.close()
        finally:
            srv.shutdown()
            srv.server_close()


ME = serve.SELF


def proc(pid, cmd):
    return {"pid": pid, "cmdline": cmd}


class CloseFirstTest(unittest.TestCase):
    def test_old_servers_closed_tool_servers_never(self):
        procs = [
            proc(10, 'python.exe "%s"' % ME),                              # play.bat
            proc(11, 'python.exe "%s" --lan' % ME),                        # an old play-tablet shortcut
            proc(12, 'python.exe "%s" --lan --new-key' % ME),              # old habit
            proc(13, 'python.exe "%s" --tool --bind 127.0.0.1 --port 0' % ME),
            proc(14, 'python.exe "%s" --tool --no-browser --port 0' % ME),
            proc(15, 'python.exe D:\\other\\serve.py'),
        ]
        self.assertEqual(serve.select_pids_to_kill(procs, own_pid=1), [10, 11, 12])

    def test_launcher_runs_close_first_then_binds_dual_stack_and_writes_state(self):
        order = []
        tmp = tempfile.mkdtemp()
        state = os.path.join(tmp, ".run", "server.json")

        class Fake:
            server_address = ("::", 8735, 0, 0)
            dual_stack = True
            lan = False
            urls = ()

        def bind(port, root, host):
            order.append(("bind", host))
            return Fake()

        srv = serve.run(serve.parse_args(["--no-browser"]), close_fn=lambda: order.append("close") or [],
                        bind_fn=bind, state_path=state, serve=False, environ={},
                        discover=lambda: {"ipv4": "192.168.1.2", "ipv6": "2001:db8::1"})
        self.assertEqual(order, ["close", ("bind", "::")])
        with open(state, encoding="utf-8") as f:
            st = json.load(f)
        self.assertEqual(set(st), {"pid", "port", "script"})
        self.assertEqual(srv.urls, ["http://192.168.1.2:8735/", "http://[2001:db8::1]:8735/"])
        self.assertTrue(srv.lan)

    def _launch_output(self, dual_stack):
        import contextlib
        import io

        class Fake:
            server_address = ("::" if dual_stack else "0.0.0.0", 8735)

        Fake.dual_stack = dual_stack
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            serve.run(serve.parse_args(["--no-browser"]), close_fn=lambda: [],
                      bind_fn=lambda p, r, h: Fake(), state_path=os.path.join(tempfile.mkdtemp(), "s.json"),
                      serve=False, environ={},
                      discover=lambda: {"ipv4": "192.168.1.2", "ipv6": "2001:db8::1"})
        return buf.getvalue()

    def test_launcher_output_shows_both_urls_in_ascii(self):
        out = self._launch_output(True)
        self.assertIn("IPv4: http://192.168.1.2:8735/", out)
        self.assertIn("IPv6: http://[2001:db8::1]:8735/", out)
        out.encode("ascii")  # cmd.exe-safe

    def test_launcher_output_without_ipv6_socket(self):
        self.assertIn("may chua co IPv6 dung duoc", self._launch_output(False))

    def test_tool_mode_is_loopback_no_close_no_state(self):
        order = []
        tmp = tempfile.mkdtemp()
        state = os.path.join(tmp, "st", "server.json")

        class Fake:
            server_address = ("127.0.0.1", 5555)

        srv = serve.run(serve.parse_args(["--tool", "--port", "0"]), close_fn=lambda: order.append("close") or [],
                        bind_fn=lambda p, r, h: order.append(("bind", h)) or Fake(),
                        state_path=state, serve=False, environ={})
        self.assertEqual(order, [("bind", "127.0.0.1")])
        self.assertFalse(os.path.exists(state))
        self.assertEqual(srv.urls, ["http://127.0.0.1:5555/"])

    def test_test_hook_fakes_addresses_in_tool_mode_only(self):
        class Fake:
            server_address = ("127.0.0.1", 5555)

        class Fake2:
            server_address = ("::", 5555, 0, 0)
            dual_stack = True

        env = {"HTLS_TEST_LAN": "192.168.1.20|2001:db8::1"}
        tool = serve.run(serve.parse_args(["--tool", "--no-browser"]), bind_fn=lambda p, r, h: Fake(),
                         serve=False, environ=env)
        self.assertEqual(tool.urls, ["http://192.168.1.20:5555/", "http://[2001:db8::1]:5555/"])
        tmp = tempfile.mkdtemp()
        launcher = serve.run(serve.parse_args(["--no-browser"]), close_fn=lambda: [],
                             bind_fn=lambda p, r, h: Fake2(), state_path=os.path.join(tmp, "s.json"),
                             serve=False, environ=env, discover=lambda: {"ipv4": "10.1.1.1", "ipv6": None})
        self.assertEqual(launcher.urls, ["http://10.1.1.1:5555/"])   # a real launcher ignores the hook


class ArgsTest(unittest.TestCase):
    def test_one_mode_hosts(self):
        self.assertEqual(serve.bind_host_for(serve.parse_args([])), "::")                 # play.bat
        self.assertEqual(serve.bind_host_for(serve.parse_args(["--tool"])), "127.0.0.1")   # smoke/shots
        self.assertEqual(serve.bind_host_for(serve.parse_args(["--tool", "--bind", "127.0.0.1"])), "127.0.0.1")
        self.assertEqual(serve.bind_host_for(serve.parse_args(["--bind", "127.0.0.1"])), "127.0.0.1")

    def test_old_flags_are_accepted_and_ignored(self):
        o = serve.parse_args(["--lan", "--new-key"])
        self.assertNotIn("lan", o)
        self.assertNotIn("new_key", o)
        self.assertEqual(serve.bind_host_for(o), "::")

    def test_single_launcher_file(self):
        self.assertFalse(os.path.exists(os.path.join(ROOT, "play-tablet.bat")))
        with open(os.path.join(ROOT, "play.bat"), "rb") as f:
            b = f.read()
        b.decode("ascii")
        self.assertEqual(b.count(b"\n"), b.count(b"\r\n"))
        self.assertIn(b'serve.py"', b)
        self.assertNotIn(b"--lan", b)
        self.assertIn(b"Private networks", b)


if __name__ == "__main__":
    unittest.main()
