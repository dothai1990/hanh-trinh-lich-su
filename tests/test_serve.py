"""Tests for serve.py: close-first ordering, process selection, tool mode, MIME.
(Dual-stack tablet access, allow-list and address discovery: tests/test_lan.py.)

Role: pin the launcher invariants (spec 8). Stdlib only, no network beyond loopback,
no real process is ever killed (all process access is faked).
"""
import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import serve  # noqa: E402

ME = serve.SELF
OTHER_SERVE = r"D:\Users\thaidv\PycharmProjects\fun-3d-game\serve.py"


def proc(pid, cmd):
    return {"pid": pid, "cmdline": cmd}


class SelectPidsTest(unittest.TestCase):
    def test_only_this_projects_serve_py(self):
        procs = [
            proc(10, '"C:\Python310\python.exe" "%s"' % ME),
            proc(11, 'python.exe "%s" --no-browser' % ME),
            proc(20, "python.exe " + OTHER_SERVE),                      # other project's serve.py
            proc(21, "python.exe C:\\work\\serve.py"),                  # unrelated serve.py
            proc(22, "python.exe -m http.server 8735"),                # unrelated python
            proc(23, "python.exe " + ME + ".bak"),                      # lookalike path
            proc(25, 'bash.exe -c "python %s"' % ME),                   # shell merely mentioning it
            proc(26, 'powershell.exe -Command "notepad %s"' % ME),
            proc(24, "python.exe " + ME.replace("serve.py", "myserve.py")),
        ]
        self.assertEqual(serve.select_pids_to_kill(procs, own_pid=1), [10, 11])

    def test_slash_and_case_insensitive_match(self):
        cmd = "python " + ME.replace("\\", "/").upper()
        self.assertEqual(serve.select_pids_to_kill([proc(5, cmd)], own_pid=1), [5])

    def test_excludes_own_pid_and_tool_servers(self):
        procs = [proc(1, "python " + ME), proc(2, "python %s --tool --port 0" % ME),
                 proc(3, "python " + ME)]
        self.assertEqual(serve.select_pids_to_kill(procs, own_pid=1), [3])

    def test_state_pid_never_added_without_matching_process(self):
        # PID reuse: server.json names pid 99 but pid 99 is now something else.
        procs = [proc(99, "chrome.exe"), proc(7, "python " + ME)]
        self.assertEqual(serve.select_pids_to_kill(procs, {"pid": 99}, own_pid=1), [7])
        self.assertEqual(serve.select_pids_to_kill([], {"pid": 99}, own_pid=1), [])

    def test_state_pid_goes_first_when_valid(self):
        procs = [proc(7, "python " + ME), proc(8, "python " + ME)]
        self.assertEqual(serve.select_pids_to_kill(procs, {"pid": 8}, own_pid=1), [8, 7])

    def test_bad_rows_ignored(self):
        procs = [{"pid": None, "cmdline": ME}, {"pid": "x", "cmdline": ME}, {"cmdline": ME}]
        self.assertEqual(serve.select_pids_to_kill(procs, own_pid=1), [])


class CloseOldServersTest(unittest.TestCase):
    def test_graceful_then_force_only_for_survivors(self):
        calls, alive = [], {10: True, 11: True}
        tmp = tempfile.mkdtemp()
        state = os.path.join(tmp, "server.json")
        with open(state, "w") as f:
            json.dump({"pid": 10}, f)

        def kill(pid, force):
            calls.append((pid, force))
            if not force and pid == 10:
                alive[10] = False  # 10 exits gracefully, 11 hangs

        closed = serve.close_old_servers(
            list_fn=lambda: [proc(10, "python " + ME), proc(11, "python " + ME),
                             proc(30, "python " + OTHER_SERVE)],
            kill_fn=kill, alive_fn=lambda p: alive.get(p, False), state_path=state,
            wait=0.05, sleep=lambda s: None)
        self.assertEqual(closed, [10, 11])
        self.assertEqual(calls, [(10, False), (11, False), (11, True)])
        self.assertNotIn(30, [c[0] for c in calls])
        self.assertFalse(os.path.exists(state), "stale state file must be removed")

    def test_nothing_to_close(self):
        calls = []
        self.assertEqual(serve.close_old_servers(
            list_fn=lambda: [proc(20, "python " + OTHER_SERVE)],
            kill_fn=lambda p, f: calls.append(p), alive_fn=lambda p: False,
            state_path=os.path.join(tempfile.mkdtemp(), "x.json"), wait=0.01), [])
        self.assertEqual(calls, [])


class FakeServer:
    server_address = ("127.0.0.1", 4321)

    def serve_forever(self):
        pass

    def server_close(self):
        pass


class RunOrderTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.state = os.path.join(self.tmp, ".run", "server.json")

    def opts(self, **kw):
        o = {"port": 8735, "browser": False, "tool": False, "root": ROOT}
        o.update(kw)
        return o

    def test_close_first_runs_before_bind(self):
        order = []
        serve.run(self.opts(),
                  close_fn=lambda: order.append("close") or [],
                  bind_fn=lambda p, r, h: order.append("bind") or FakeServer(),
                  state_path=self.state, serve=False, discover=lambda: {})
        self.assertEqual(order, ["close", "bind"])

    def test_launcher_writes_state_file(self):
        serve.run(self.opts(), close_fn=lambda: [], bind_fn=lambda p, r, h: FakeServer(),
                  state_path=self.state, serve=False, discover=lambda: {})
        with open(self.state, encoding="utf-8") as f:
            st = json.load(f)
        self.assertEqual(st, {"pid": os.getpid(), "port": 4321, "script": serve.SELF})

    def test_tool_mode_no_close_no_state(self):
        order = []
        serve.run(self.opts(tool=True),
                  close_fn=lambda: order.append("close") or [],
                  bind_fn=lambda p, r, h: order.append("bind") or FakeServer(),
                  state_path=self.state, serve=False, discover=lambda: {})
        self.assertEqual(order, ["bind"])
        self.assertFalse(os.path.exists(self.state))
        self.assertFalse(os.path.exists(os.path.dirname(self.state)))

    def test_tool_mode_first_stdout_line(self):
        import contextlib
        import io
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            serve.run(self.opts(tool=True), bind_fn=lambda p, r, h: FakeServer(),
                      state_path=self.state, serve=False, discover=lambda: {})
        self.assertEqual(buf.getvalue().splitlines()[0], "SERVING http://127.0.0.1:4321/")


class ArgsTest(unittest.TestCase):
    def test_defaults_and_flags(self):
        o = serve.parse_args([])
        self.assertEqual((o["port"], o["browser"], o["tool"]), (8735, True, False))
        o = serve.parse_args(["--no-browser", "--port", "0", "--tool"])
        self.assertEqual((o["port"], o["browser"], o["tool"]), (0, False, True))


class HttpTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dir = tempfile.mkdtemp()
        # files live where the app allow-list permits them (serve.is_allowed_path)
        for name, data in {"js/a.js": b"export {}", "assets/a.mp3": b"\xff\xfb",
                           "assets/a.webp": b"RIFF", "content/a.json": b"{}",
                           "assets/a.png": b"\x89PNG", "assets/a.jpg": b"\xff\xd8",
                           "assets/a.svg": b"<svg/>", "index.html": b"<p>x</p>",
                           "manifest.webmanifest": b"{}", "vendor/q/q.mjs": b"export {}",
                           "assets/models/a.glb": b"glTF"}.items():
            os.makedirs(os.path.dirname(os.path.join(cls.dir, name)), exist_ok=True)
            with open(os.path.join(cls.dir, name), "wb") as f:
                f.write(data)
        cls.server = serve.make_server(0, cls.dir)
        cls.base = "http://127.0.0.1:%d/" % cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def test_mime_and_no_store(self):
        want = {"js/a.js": "text/javascript", "assets/a.mp3": "audio/mpeg",
                "assets/a.webp": "image/webp", "content/a.json": "application/json",
                "assets/a.png": "image/png", "assets/a.jpg": "image/jpeg",
                "assets/a.svg": "image/svg+xml", "": "text/html",
                "manifest.webmanifest": "application/manifest+json",
                "vendor/q/q.mjs": "text/javascript", "assets/models/a.glb": "model/gltf-binary"}
        for name, mime in want.items():
            with urllib.request.urlopen(self.base + name) as r:
                self.assertTrue(r.headers["Content-Type"].startswith(mime), name)
                self.assertEqual(r.headers["Cache-Control"], "no-store")


if __name__ == "__main__":
    unittest.main()
