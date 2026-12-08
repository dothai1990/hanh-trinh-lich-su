"""Tests for tools/smoke.py and tools/shots.py with fakes (no real Edge, no network).

Role: pin DOM-result parsing, exit codes, cleanup guarantees and frame planning.
"""
import html
import json
import os
import subprocess
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
import shots  # noqa: E402
import smoke  # noqa: E402


def dom(title, result, raw=None):
    body = raw if raw is not None else html.escape(json.dumps(result, ensure_ascii=False))
    return '<html><head><title>%s</title></head><body><pre id="check-result">%s</pre></body></html>' % (
        title, body)


PASS = {"ok": True, "scenes": [{"id": "c01s01", "errors": [], "warnings": ["mp3 thiếu"]}],
        "totals": {"scenes": 1, "errors": 0, "warnings": 1}}
FAIL = {"ok": False, "scenes": [{"id": "c05s04", "errors": ["boom"], "warnings": []}],
        "totals": {"scenes": 1, "errors": 1, "warnings": 0}}


class FakeProc:
    def __init__(self):
        self.stopped = False


class ParseTest(unittest.TestCase):
    def test_pass(self):
        title, res, prob = smoke.parse_dom(dom("CHECK PASS", PASS))
        self.assertEqual((title, prob), ("CHECK PASS", None))
        self.assertTrue(smoke.verdict(title, res))

    def test_fail_and_title_mismatch(self):
        title, res, _ = smoke.parse_dom(dom("CHECK FAIL", FAIL))
        self.assertFalse(smoke.verdict(title, res))
        self.assertFalse(smoke.verdict("CHECK FAIL", PASS))  # ok=true but page says FAIL

    def test_missing_and_bad_json(self):
        self.assertIsNotNone(smoke.parse_dom("<html></html>")[2])
        t, r, p = smoke.parse_dom(dom("CHECK PASS", None, raw="{not json"))
        self.assertIsNone(r)
        self.assertIn("JSON", p)
        self.assertFalse(smoke.verdict(t, r))

    def test_report_mentions_errors(self):
        rep = smoke.format_report("CHECK FAIL", FAIL, None)
        self.assertIn("boom", rep)
        self.assertIn("CHECK FAIL", rep.splitlines()[-1])


class RunSmokeTest(unittest.TestCase):
    def go(self, stdout, **kw):
        stopped, lines, urls = [], [], []

        def runner(edge, args, timeout):
            urls.append(args[-1])
            return subprocess.CompletedProcess(args, 0, stdout, "")

        code = smoke.run_smoke("all", "edge.exe", 1000, out=lines.append,
                               start=lambda root: (FakeProc(), "http://127.0.0.1:9/"),
                               stop=lambda p: stopped.append(p), edge_runner=kw.get("runner", runner))
        return code, stopped, lines, urls

    def test_exit_codes_and_url(self):
        code, stopped, _, urls = self.go(dom("CHECK PASS", PASS))
        self.assertEqual(code, 0)
        self.assertEqual(urls, ["http://127.0.0.1:9/?check=all"])
        self.assertEqual(len(stopped), 1)
        self.assertEqual(self.go(dom("CHECK FAIL", FAIL))[0], 1)
        self.assertEqual(self.go("")[0], 1)

    def test_server_always_stopped_even_on_edge_crash(self):
        def boom(edge, args, timeout):
            raise subprocess.TimeoutExpired(args, timeout)

        code, stopped, lines, _ = self.go("", runner=boom)
        self.assertEqual(code, 2)
        self.assertEqual(len(stopped), 1)

    def test_server_start_failure_is_tool_error(self):
        def bad(root):
            raise smoke.ToolError("no server")

        lines = []
        code = smoke.run_smoke("all", "e", 1000, out=lines.append, start=bad,
                               stop=lambda p: None, edge_runner=None)
        self.assertEqual(code, 2)


class RunEdgeCleanupTest(unittest.TestCase):
    def test_profile_removed_and_fresh_each_time(self):
        seen = []

        def runner(cmd, **kw):
            prof = [a for a in cmd if a.startswith("--user-data-dir=")][0].split("=", 1)[1]
            self.assertTrue(os.path.isdir(prof))
            seen.append(prof)
            return subprocess.CompletedProcess(cmd, 0, "", "")

        smoke.run_edge("e.exe", ["--x"], 5, runner=runner)
        smoke.run_edge("e.exe", ["--x"], 5, runner=runner)
        self.assertNotEqual(seen[0], seen[1])
        self.assertFalse(any(os.path.exists(p) for p in seen))

    def test_profile_removed_on_exception(self):
        seen = []

        def runner(cmd, **kw):
            seen.append([a for a in cmd if a.startswith("--user-data-dir=")][0].split("=", 1)[1])
            raise subprocess.TimeoutExpired(cmd, 1)

        with self.assertRaises(subprocess.TimeoutExpired):
            smoke.run_edge("e.exe", [], 1, runner=runner)
        self.assertFalse(os.path.exists(seen[0]))


class QualityParamTest(unittest.TestCase):
    def test_check_url_and_plan_carry_quality(self):
        self.assertEqual(smoke.check_url("http://h/", "c01s01", "low"), "http://h/?check=c01s01&quality=low")
        self.assertEqual(smoke.check_url("http://h/", "all"), "http://h/?check=all")
        f = shots.plan_frames("c05s04", [0], [8], "1", "http://h/", "o", quality="low")
        self.assertTrue(f[0][2].endswith("&quality=low"))
        self.assertTrue(f[0][3].endswith("c05s04_b0_t1_qlow.png"))


class RemoveProfileTest(unittest.TestCase):
    def test_retries_until_gone(self):
        import tempfile
        d = tempfile.mkdtemp()
        calls = []

        def flaky(path):
            calls.append(path)
            if len(calls) < 3:
                raise PermissionError("locked")
            import shutil
            shutil.rmtree(path)

        self.assertTrue(smoke.remove_profile(d, sleep=lambda s: None, rmtree=flaky))
        self.assertEqual(len(calls), 3)
        self.assertFalse(os.path.exists(d))

    def test_gives_up_quietly(self):
        import tempfile
        d = tempfile.mkdtemp()

        def stuck(path):
            raise PermissionError("locked")

        self.assertFalse(smoke.remove_profile(d, tries=2, sleep=lambda s: None, rmtree=stuck))
        os.rmdir(d)

    def test_missing_folder_is_fine(self):
        self.assertTrue(smoke.remove_profile(os.path.join(ROOT, "no-such-profile-dir")))


class ShotsPlanTest(unittest.TestCase):
    def test_times(self):
        self.assertEqual(shots.time_values("start,mid,end,hold", 8), [0.3, 4.0, 8.0, 10.0])
        self.assertEqual(shots.time_values("mid,3.5", 7), [3.5])  # dedupe 7/2 == 3.5
        self.assertEqual(shots.time_values("end", 9.5), [9.5])

    def test_beats(self):
        self.assertEqual(shots.parse_beats("all", 3), [-1, 0, 1, 2])
        self.assertEqual(shots.parse_beats("0,2", 3), [0, 2])
        self.assertEqual(shots.parse_beats("-1", 3), [-1])
        with self.assertRaises(ValueError):
            shots.parse_beats("3", 3)

    def test_plan_urls_and_names(self):
        fr = shots.plan_frames("c05s04", [-1, 1], [8, 8.5], "start,end", "http://h:1/", "out", subs=True)
        self.assertEqual([(b, t) for b, t, _, _ in fr], [(-1, 0.3), (-1, 4.0), (1, 0.3), (1, 8.5)])
        self.assertEqual(fr[3][2], "http://h:1/?scene=c05s04&beat=1&t=8.5&still=1&ui=0&subs=1")
        self.assertEqual(os.path.basename(fr[3][3]), "c05s04_b1_t8.5.png")
        self.assertEqual(os.path.basename(fr[0][3]), "c05s04_b-1_t0.3.png")
        self.assertNotIn("subs=1", shots.plan_frames("s", [0], [5], "mid", "u/", "o")[0][2])

    def test_durations_sources(self):
        chk = {"scenes": [{"id": "x", "beats": [{"id": "b1", "duration": 7}, {"id": "b2", "duration": 8}]}]}
        self.assertEqual(shots.durations_from_check(chk, "x"), [7.0, 8.0])
        self.assertEqual(shots.durations_from_check({"scenes": [{"id": "x", "durations": [1, 2]}]}, "x"), [1.0, 2.0])
        self.assertIsNone(shots.durations_from_check({"scenes": [{"id": "x"}]}, "x"))
        self.assertEqual(shots.durations_from_source("{ id:'b1', duration: 7, hint:'' }, { duration:8.5 }"), [7.0, 8.5])

    def test_get_durations_fallback_to_source(self):
        import tempfile
        root = tempfile.mkdtemp()
        os.makedirs(os.path.join(root, "scenes", "c05"))
        with open(os.path.join(root, "scenes", "c05", "s04.js"), "w", encoding="utf-8") as f:
            f.write("beats:[{id:'b1', duration: 8},{id:'b2', duration: 9}]")
        d, src = shots.get_durations("c05s04", root, lambda: {"scenes": [{"id": "c05s04"}]})
        self.assertEqual((d, src), ([8.0, 9.0], "source"))
        d, src = shots.get_durations("c05s04", root, lambda: {"scenes": [{"id": "c05s04", "durations": [3]}]})
        self.assertEqual((d, src), ([3.0], "check"))
        with self.assertRaises(smoke.ToolError):
            shots.get_durations("c09s09", root, lambda: None)


class ShootRetryTest(unittest.TestCase):
    """shoot(): per-frame timeout / black PNG are retried once with a bigger budget."""

    def setUp(self):
        import tempfile
        self.dir = tempfile.mkdtemp()
        self.path = os.path.join(self.dir, "f.png")

    def png(self, value):
        from PIL import Image
        Image.new("RGB", (8, 8), (value, value, value)).save(self.path)

    def runner(self, script):
        calls = []

        def run(edge, args, timeout):
            calls.append(args[0])
            act = script[len(calls) - 1]
            if act == "timeout":
                raise subprocess.TimeoutExpired(args, timeout)
            if act == "dark":
                self.png(0)
            elif act == "ok":
                self.png(200)
            return subprocess.CompletedProcess(args, 0, "", "")

        return run, calls

    def test_timeout_then_ok(self):
        run, calls = self.runner(["timeout", "ok"])
        self.assertEqual(shots.shoot("e", "u", self.path, (8, 8), edge_runner=run, budget_ms=1000), "ok")
        self.assertEqual(calls, ["--virtual-time-budget=1000", "--virtual-time-budget=4000"])

    def test_black_frame_is_retried_then_reported(self):
        run, calls = self.runner(["dark", "dark"])
        self.assertEqual(shots.shoot("e", "u", self.path, (8, 8), edge_runner=run), "dark")
        self.assertEqual(len(calls), 2)

    def test_flat_dark_page_counts_as_dark(self):
        # the empty stage colour (#05060a) is not uniformly black but is just as undrawn
        from PIL import Image
        Image.new("RGB", (16, 16), (5, 6, 20)).save(self.path)
        self.assertTrue(shots.is_dark_png(self.path))
        Image.new("RGB", (16, 16), (12, 14, 22)).save(self.path)  # flat, brightest pixel 22 > DARK_MAX
        self.assertTrue(shots.is_dark_png(self.path))
        im = Image.new("RGB", (16, 16), (12, 14, 22))
        for x in range(16):
            im.putpixel((x, 3), (90, 80, 70))  # a drawn frame has detail
        im.save(self.path)
        self.assertFalse(shots.is_dark_png(self.path))

    def test_black_frame_then_real_frame(self):
        run, _ = self.runner(["dark", "ok"])
        self.assertEqual(shots.shoot("e", "u", self.path, (8, 8), edge_runner=run), "ok")

    def test_allow_dark_accepts_first_black_frame(self):
        run, calls = self.runner(["dark"])
        self.assertEqual(shots.shoot("e", "u", self.path, (8, 8), edge_runner=run, allow_dark=True), "ok")
        self.assertEqual(len(calls), 1)

    def test_two_timeouts_do_not_raise(self):
        run, _ = self.runner(["timeout", "timeout"])
        self.assertEqual(shots.shoot("e", "u", self.path, (8, 8), edge_runner=run), "timeout")

    def test_missing_file(self):
        run, _ = self.runner(["none", "none"])
        self.assertEqual(shots.shoot("e", "u", self.path, (8, 8), edge_runner=run), "missing")


class RunTreeTest(unittest.TestCase):
    def test_captures_output(self):
        cp = smoke.run_tree([sys.executable, "-c", "print('hi')"], timeout=30)
        self.assertEqual(cp.returncode, 0)
        self.assertIn("hi", cp.stdout)

    def test_timeout_kills_tree_and_raises(self):
        import time
        t0 = time.time()
        with self.assertRaises(subprocess.TimeoutExpired):
            smoke.run_tree([sys.executable, "-c", "import time; time.sleep(60)"], timeout=1)
        self.assertLess(time.time() - t0, 30)


class Iter3PlumbingTest(unittest.TestCase):
    """Iteration 3: explore ids, --targets/--reveal/--query, --page routes, smoke --query."""

    def test_check_url_query(self):
        self.assertEqual(smoke.check_url("http://h/", "cards", None, "cardsfix=1"), "http://h/?check=cards&cardsfix=1")
        self.assertEqual(smoke.check_url("http://h/", "all", "low", "&a=1"), "http://h/?check=all&quality=low&a=1")

    def test_extra_params_and_plan_names(self):
        ex = shots.extra_params(True, True, "cardsfix=1")
        self.assertEqual(ex, "&targets=1&reveal=1&cardsfix=1")
        fr = shots.plan_frames("c05s02", [1], [8.0, 10.0], "hold", "http://h/", "/o", extra=ex)
        self.assertTrue(fr[0][2].endswith("&targets=1&reveal=1&cardsfix=1"))
        self.assertTrue(fr[0][3].endswith("c05s02_b1_t12_tg_rv.png"))
        self.assertEqual(shots.extra_params(), "")

    def test_page_url_and_file(self):
        self.assertEqual(shots.page_url("http://h/", "#/cards"), "http://h/index.html#/cards")
        self.assertEqual(shots.page_url("http://h/", "cards/trex", "unlockall=1"), "http://h/index.html?unlockall=1#/cards/trex")
        self.assertEqual(shots.page_url("http://h/", "/s/c05s02?at=2"), "http://h/index.html#/s/c05s02?at=2")
        self.assertTrue(shots.page_file("/o", "#/cards/trex").endswith("page_cards_trex.png"))
        self.assertTrue(shots.page_file("/o", "#/", "home").endswith("page_home.png"))

    def test_msys_mangled_route_is_restored(self):
        self.assertEqual(shots.clean_route("#D:/Users/x/AppData/Local/Programs/Git/cards/trex"), "#/cards/trex")
        self.assertEqual(shots.clean_route("#C:/Program Files/Git/c/c01"), "#/c/c01")
        self.assertEqual(shots.clean_route("#/cards"), "#/cards")

    def test_scene_file_for_explores(self):
        self.assertTrue(shots.scene_file("R", "c05s02x1").replace("\\", "/").endswith("scenes/c05/s02x1.js"))
        self.assertTrue(shots.scene_file("R", "_demox2").replace("\\", "/").endswith("scenes/_demo/s01x2.js"))
        self.assertTrue(shots.scene_file("R", "c01s03").replace("\\", "/").endswith("scenes/c01/s03.js"))


if __name__ == "__main__":
    unittest.main()
