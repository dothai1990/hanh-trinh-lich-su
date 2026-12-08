#!/usr/bin/env python3
"""Smoke check: run the app's built-in `?check=` page in headless Edge.

Role:
    Starts `serve.py --tool` on a free port, loads /?check=<all|sceneId> in headless
    Edge (`--dump-dom`, fresh `--user-data-dir`, `--virtual-time-budget`), parses the
    JSON inside <pre id="check-result"> (spec 3.9), prints a readable report.
Usage:
    python tools/smoke.py [--check all|<sceneId>[,<id>…]|_demo|cards] [--edge PATH] [--budget-ms 30000]
                          [--root DIR]      # --root: serve another folder (stub pages)
                          [--quality high|medium|low]   # &quality= (js/core/quality.js)
                          [--query k=v[&k=v]]           # extra URL params, e.g. cardsfix=1
    `all` also covers the explore scenes of enabled chapters and content/cards/cards.json;
    `_demo` adds the demo explore fixtures; `cards` validates cards only (iteration 3).
Inputs: running Edge (auto-detected), the project folder (or --root).
Outputs: report on stdout; exit code 0 only when the page reports CHECK PASS,
    1 on CHECK FAIL / missing or unparsable result, 2 on tool problems (no Edge,
    server did not start).
    Headless Edge gets WEBGL_FLAGS (SwiftShader WebGL) so mode:'3d' scenes render in check,
    still and screenshot runs (iteration 5).
Invariants: the server process is always terminated and the temp Edge profile is
    always removed (finally blocks; remove_profile retries because Edge helper processes
    hold files for a moment after the tree is killed, review m14); no other process is
    ever touched. A profile that still cannot be removed is reported on stderr.
Failure behaviour: every failure is printed with a reason; never raises to the shell.
Shared helpers (find_edge, start_server, run_edge) are imported by tools/shots.py.
"""
import argparse
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

PROJECT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SERVE = os.path.join(PROJECT, "serve.py")
EDGE_CANDIDATES = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]
# WebGL in headless Edge (iteration 5, 3D scenes): no real GPU, but ANGLE on SwiftShader
# (CPU Vulkan) is a deterministic, machine-independent WebGL2 implementation. Since Chromium
# ~M137 SwiftShader is only used as a fallback with --enable-unsafe-swiftshader (fine for our
# own local pages). Without these flags Windows falls back to the WARP driver, which also
# works but may differ between machines.
WEBGL_FLAGS = ("--disable-gpu", "--use-angle=swiftshader", "--enable-unsafe-swiftshader")
RESULT_RE = re.compile(r'<pre[^>]*\bid="check-result"[^>]*>(.*?)</pre>', re.S)
TITLE_RE = re.compile(r"<title[^>]*>(.*?)</title>", re.S | re.I)


class ToolError(Exception):
    """Environment problem (no Edge, server not starting) as opposed to a CHECK FAIL."""


def find_edge(explicit=None):
    for p in ([explicit] if explicit else []) + EDGE_CANDIDATES:
        if p and os.path.isfile(p):
            return p
    raise ToolError("Không tìm thấy msedge.exe (dùng --edge PATH)")


def start_server(root=None, serve=SERVE, timeout=15):
    """Start serve.py in tool mode. Returns (Popen, base_url). Caller must stop it."""
    cmd = [sys.executable, serve, "--tool", "--no-browser", "--port", "0"]
    if root:
        cmd += ["--root", root]
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                            text=True, encoding="utf-8", errors="replace")
    try:
        line = proc.stdout.readline().strip()  # blocks until SERVING (or EOF if it died)
    except Exception:
        line = ""
    m = re.match(r"SERVING (http://127\.0\.0\.1:\d+/)$", line)
    if not m:
        stop_server(proc)
        raise ToolError("serve.py --tool không in 'SERVING <url>' (nhận: %r)" % line)
    return proc, m.group(1)


def stop_server(proc):
    """Terminate exactly the process we started."""
    if proc is None or proc.poll() is not None:
        return
    proc.terminate()
    try:
        proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait(timeout=5)


def kill_tree(proc):
    """Kill proc AND its children (headless Edge spawns renderer/GPU helpers that survive
    a plain kill and keep the stdout pipe open)."""
    try:
        if os.name == "nt":
            subprocess.run(["taskkill", "/F", "/T", "/PID", str(proc.pid)],
                           capture_output=True, timeout=15)
        else:
            proc.kill()
    except Exception:
        pass
    try:
        proc.kill()
    except Exception:
        pass


def run_tree(cmd, capture_output=True, text=True, encoding=None, errors=None, timeout=None):
    """subprocess.run look-alike that kills the whole process tree on timeout, then raises
    subprocess.TimeoutExpired (so callers see the same exception as with subprocess.run)."""
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE if capture_output else None,
                            stderr=subprocess.PIPE if capture_output else None,
                            text=text, encoding=encoding, errors=errors)
    try:
        out, err = proc.communicate(timeout=timeout)
    except subprocess.TimeoutExpired:
        kill_tree(proc)
        try:
            proc.communicate(timeout=10)
        except Exception:
            pass
        raise subprocess.TimeoutExpired(cmd, timeout)
    except BaseException:
        kill_tree(proc)
        raise
    return subprocess.CompletedProcess(cmd, proc.returncode, out, err)


def run_edge(edge, args, timeout, runner=None):
    """Run headless Edge with a fresh profile; returns CompletedProcess. Profile removed.
    On timeout the whole Edge process tree is killed and TimeoutExpired is raised."""
    runner = runner or run_tree
    profile = tempfile.mkdtemp(prefix="htls-edge-")
    cmd = [edge, "--headless"] + list(WEBGL_FLAGS) + ["--no-first-run", "--no-default-browser-check",
           "--hide-scrollbars", "--mute-audio", "--user-data-dir=" + profile] + list(args)
    try:
        return runner(cmd, capture_output=True, text=True, encoding="utf-8",
                      errors="replace", timeout=timeout)
    finally:
        remove_profile(profile)


def remove_profile(path, tries=8, delay=0.25, sleep=None, rmtree=shutil.rmtree):
    """Delete a temp Edge profile, retrying while files are still locked. Returns True when
    the folder is gone; otherwise warns on stderr (never raises)."""
    import time
    sleep = sleep or time.sleep
    for i in range(tries):
        try:
            rmtree(path)
        except FileNotFoundError:
            return True
        except OSError:
            pass
        if not os.path.exists(path):
            return True
        sleep(delay * (i + 1))
    print("Cảnh báo: không xoá được hồ sơ Edge tạm %s" % path, file=sys.stderr)
    return False


def parse_dom(dom):
    """Return (title, result_dict_or_None, problem_or_None) from a dumped DOM."""
    tm = TITLE_RE.search(dom or "")
    title = html.unescape(tm.group(1)).strip() if tm else ""
    rm = RESULT_RE.search(dom or "")
    if not rm:
        return title, None, "không có <pre id=\"check-result\"> trong DOM (trang chưa chạy xong?)"
    try:
        return title, json.loads(html.unescape(rm.group(1))), None
    except ValueError as e:
        return title, None, "JSON kết quả không hợp lệ: %s" % e


def verdict(title, result):
    """True only for a clean CHECK PASS."""
    if result is None or not result.get("ok"):
        return False
    return title != "CHECK FAIL" and (title == "CHECK PASS" or title == "")


def format_report(title, result, problem):
    if result is None:
        return "KHÔNG ĐỌC ĐƯỢC KẾT QUẢ: %s\nTiêu đề trang: %r" % (problem, title)
    lines = []
    for s in result.get("scenes", []):
        errs, warns = s.get("errors", []), s.get("warnings", [])
        lines.append("[%s] %s" % ("LOI" if errs else ("CANH BAO" if warns else "OK"), s.get("id")))
        lines += ["    ERROR: %s" % e for e in errs]
        lines += ["    warn:  %s" % w for w in warns]
    t = result.get("totals", {})
    lines.append("Tổng: %s" % json.dumps(t, ensure_ascii=False))
    lines.append("Tiêu đề trang: %s  |  ok=%s" % (title, result.get("ok")))
    lines.append("KẾT QUẢ: " + ("CHECK PASS" if verdict(title, result) else "CHECK FAIL"))
    return "\n".join(lines)


def check_url(base, which, quality=None, query=None):
    return "%s?check=%s%s%s" % (base, which, "&quality=" + quality if quality else "",
                                "&" + query.lstrip("&?") if query else "")


def run_smoke(which, edge, budget_ms, root=None, out=print, start=start_server,
              stop=stop_server, edge_runner=run_edge, quality=None, query=None):
    """Returns the process exit code (0 pass, 1 fail, 2 tool problem)."""
    proc = None
    try:
        try:
            proc, base = start(root)
            cp = edge_runner(edge, ["--virtual-time-budget=%d" % budget_ms, "--dump-dom",
                                    check_url(base, which, quality, query)], timeout=budget_ms / 1000 * 3 + 60)
        except ToolError as e:
            out("LỖI CÔNG CỤ: %s" % e)
            return 2
        except subprocess.TimeoutExpired:
            out("LỖI CÔNG CỤ: Edge không kết thúc kịp (timeout)")
            return 2
        title, result, problem = parse_dom(cp.stdout)
        out(format_report(title, result, problem))
        return 0 if verdict(title, result) else 1
    finally:
        stop(proc)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--check", default="all", help="all | <sceneId>")
    ap.add_argument("--edge", default=None)
    ap.add_argument("--budget-ms", type=int, default=30000)
    ap.add_argument("--root", default=None, help="serve this folder instead of the project")
    ap.add_argument("--quality", choices=("high", "medium", "low"), default=None)
    ap.add_argument("--query", default=None, help="extra URL params, e.g. cardsfix=1")
    a = ap.parse_args(argv)
    try:
        edge = find_edge(a.edge)
    except ToolError as e:
        print("LỖI CÔNG CỤ: %s" % e)
        return 2
    return run_smoke(a.check, edge, a.budget_ms, a.root, quality=a.quality, query=a.query)


if __name__ == "__main__":
    for _s in (sys.stdout, sys.stderr):
        try:
            _s.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    sys.exit(main())
