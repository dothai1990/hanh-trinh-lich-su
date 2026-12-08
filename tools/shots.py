#!/usr/bin/env python3
"""Screenshot frames of one scene via headless Edge, for visual review.

Role:
    For a scene id, renders still frames at chosen beats/times and saves PNGs.
Usage:
    python tools/shots.py <sceneId> [--beats=all|0,2]  (use --beats=-1,0 form for negative values) [--times start,mid,end,hold]
        [--out .shots] [--size 1280x720] [--subs] [--edge PATH] [--root DIR]
        [--workers 3] [--allow-dark] [--quality high|medium|low]
        [--targets] [--reveal] [--query k=v[&k=v]]
    python tools/shots.py --page '<hash route>' [--name NAME] [--query k=v] [--size WxH] [--budget-ms 6000]
    Iteration 5: _demo3d is the 3D + recap fixture (scenes/_demo/s02.js); 3D scenes render
    through SwiftShader WebGL (smoke.WEBGL_FLAGS).
    Iteration 3: <sceneId> may be an explore id (c05s02x1, _demox1); --targets adds &targets=1
    (explore targets of that beat, with ids), --reveal adds &reveal=1 (untouched reveal cover);
    --page screenshots any UI route, e.g. --page cards or --page cards/trex (in Git Bash write
    routes without the leading '#/': MSYS rewrites '#/cards' into a Windows path; shots.py undoes it)
    (--query 'unlockall=1' shows every card collected; 'cardsfix=1' uses the demo cards).
Inputs: scene id like c05s04; beats: "all" (intro -1 plus every beat) or a comma list
    (-1 = intro); times: start=0.3, mid=d/2, end=d, hold=d+2 (d = beat duration;
    the intro uses d=4) or plain numbers of seconds.
    Beat durations come from the `?check=<sceneId>` JSON (scenes[].beats[].duration
    or scenes[].durations); if absent, from "duration:" in scenes/cXX/sYY.js.
Outputs: <out>/<scene>_b<k>_t<sec>.png (1280x720 default); prints the file list.
    URL per frame: /?scene=..&beat=..&t=..&still=1&ui=0[&subs=1][&quality=..]
    (--quality pins js/core/quality.js: low = 1x/1280 px, thinned particles, no grain).
Invariants: ONE server for the whole batch, stopped at the end; every Edge run uses
    its own temp profile (removed); duplicate (beat,t) pairs are rendered once.
    A frame is accepted only if the PNG exists and is not uniformly dark or a flat dark
    page (headless --screenshot fires when the virtual-time budget ends, even if the page has
    not drawn yet, which gives an all-black or flat #05060a PNG; under parallel load this
    happens to 3D scenes, so use --workers 1 for them).
Failure behaviour: per frame, a timeout / missing file / black PNG is retried once with
    a 4x virtual-time budget (and the whole Edge process tree is killed on timeout); a
    frame that still fails is reported (THIẾU / TỐI / HẾT GIỜ) and makes the exit code 1,
    the other frames of the scene are still reported. A legitimately black frame can be
    accepted with --allow-dark. Environment problems exit 2.
"""
import argparse
import os
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import smoke  # noqa: E402  (shared helpers)

INTRO_DURATION = 4.0
TIME_NAMES = ("start", "mid", "end", "hold")


def fmt_t(x):
    return ("%.2f" % x).rstrip("0").rstrip(".")


def parse_beats(spec, n_beats):
    if spec == "all":
        return list(range(-1, n_beats))
    beats = [int(x) for x in spec.split(",") if x.strip() != ""]
    bad = [b for b in beats if b < -1 or b >= n_beats]
    if bad:
        raise ValueError("beat ngoài phạm vi (-1..%d): %s" % (n_beats - 1, bad))
    return beats


def time_values(spec, d):
    """Resolve names/numbers in `spec` (comma list) to seconds for duration d."""
    out = []
    for item in spec.split(","):
        item = item.strip()
        if item == "start":
            v = 0.3
        elif item == "mid":
            v = d / 2
        elif item == "end":
            v = d
        elif item == "hold":
            v = d + 2
        else:
            v = float(item)
        v = round(v, 2)
        if v not in out:
            out.append(v)
    return out


def extra_params(targets=False, reveal=False, query=None):
    """URL tail for the iteration-3 still-mode switches and free extra params."""
    out = ""
    if targets:
        out += "&targets=1"
    if reveal:
        out += "&reveal=1"
    if query:
        out += "&" + query.lstrip("&?")
    return out


MSYS_MANGLED = re.compile(r"^#?[A-Za-z]:/.*?/Git(/.*)$")


def clean_route(route):
    """Undo Git Bash (MSYS) path conversion: '#/cards' arrives as '#C:/Program Files/Git/cards'.
    Writing the route without the leading slash ('cards/trex') avoids it altogether."""
    r = route.strip()
    m = MSYS_MANGLED.match(r)
    return "#" + m.group(1) if m else r


def page_url(base_url, route, query=None):
    """URL of a UI route ('#/cards', '/cards/trex' or 'cards') with optional query params."""
    r = clean_route(route)
    if not r.startswith("#"):
        r = "#" + (r if r.startswith("/") else "/" + r)
    q = ("?" + query.lstrip("&?")) if query else ""
    return "%sindex.html%s%s" % (base_url, q, r)


def page_file(out_dir, route, name=None):
    slug = name or re.sub(r"[^A-Za-z0-9_-]+", "_", clean_route(route).strip("#/ ")) or "home"
    return os.path.join(out_dir, "page_%s.png" % slug)


def plan_frames(scene, beats, durations, times_spec, base_url, out_dir, subs=False, quality=None, extra=""):
    """List of (beat, t, url, path); durations[k] for beat k, intro uses INTRO_DURATION.
    With `quality` the URL gets &quality=<level> and the file name a _q<level> suffix.
    `extra` (from extra_params) is appended to the URL; targets/reveal add _tg/_rv to names."""
    frames, seen = [], set()
    for b in beats:
        d = INTRO_DURATION if b < 0 else float(durations[b])
        for t in time_values(times_spec, d):
            if (b, t) in seen:
                continue
            seen.add((b, t))
            url = "%s?scene=%s&beat=%d&t=%s&still=1&ui=0%s%s%s" % (
                base_url, scene, b, fmt_t(t), "&subs=1" if subs else "",
                "&quality=" + quality if quality else "", extra)
            tag = ("_tg" if "targets=1" in extra else "") + ("_rv" if "reveal=1" in extra else "")
            path = os.path.join(out_dir, "%s_b%d_t%s%s%s.png" % (
                scene, b, fmt_t(t), "_q" + quality if quality else "", tag))
            frames.append((b, t, url, path))
    return frames


def durations_from_check(result, scene):
    """Durations from a check JSON, or None when it carries none."""
    for s in (result or {}).get("scenes", []):
        if s.get("id") != scene:
            continue
        if isinstance(s.get("durations"), list) and s["durations"]:
            return [float(x) for x in s["durations"]]
        beats = s.get("beats")
        if isinstance(beats, list) and beats and all(isinstance(x, dict) and "duration" in x for x in beats):
            return [float(x["duration"]) for x in beats]
    return None


DEMO_FILES = {"_demo": "s01.js", "_demo3d": "s02.js", "_democ08": "c08_people.js"}  # engine fixtures (iteration 5: 3D + recap)


def scene_file(root, scene):
    if scene in DEMO_FILES:
        return os.path.join(root, "scenes", "_demo", DEMO_FILES[scene])
    m = re.match(r"^_demox(\d+)$", scene)
    if m:
        return os.path.join(root, "scenes", "_demo", "s01x%s.js" % m.group(1))
    m = re.match(r"^(c\d+)(s\d+(?:x\d+)?)$", scene)
    if not m:
        return None
    return os.path.join(root, "scenes", m.group(1), m.group(2) + ".js")


def durations_from_source(text):
    return [float(x) for x in re.findall(r"\bduration\s*:\s*([0-9]+(?:\.[0-9]+)?)", text)]


def get_durations(scene, root, fetch_check):
    """check JSON first, scene source as fallback. fetch_check() -> result dict or None."""
    try:
        d = durations_from_check(fetch_check(), scene)
    except Exception:
        d = None
    if d:
        return d, "check"
    path = scene_file(root, scene)
    if path and os.path.isfile(path):
        with open(path, encoding="utf-8") as f:
            d = durations_from_source(f.read())
        if d:
            return d, "source"
    raise smoke.ToolError("không xác định được thời lượng các nhịp của %s" % scene)


DARK_MAX = 10          # a frame whose brightest pixel is <= this is "uniformly dark"
FLAT_STD = 1.5         # ... or a dark frame this flat (luma std dev) is an undrawn page, not a scene:
FLAT_MEAN_MAX = 40     #     a drawn frame always has vignette, grain, stars or a gradient
RETRY_BUDGET_X = 4     # virtual-time budget multiplier for the retry


def is_dark_png(path, dark_max=DARK_MAX):
    """True when the PNG is (nearly) uniformly black, or a flat dark page (the empty stage colour
    #05060a that a screenshot taken before the first draw shows under load). False when it cannot be judged."""
    try:
        from PIL import Image, ImageStat
        with Image.open(path) as im:
            lum = im.convert("L")
            if lum.getextrema()[1] <= dark_max:
                return True
            st = ImageStat.Stat(lum)
            return st.stddev[0] < FLAT_STD and st.mean[0] < FLAT_MEAN_MAX
    except Exception:
        return False


def shoot_once(edge, url, path, size, budget_ms, edge_runner=smoke.run_edge, timeout=90):
    """One capture attempt -> 'ok' | 'timeout' | 'missing' | 'dark'. Never raises for Edge trouble."""
    w, h = size
    if os.path.isfile(path):
        try:
            os.remove(path)
        except OSError:
            pass
    try:
        edge_runner(edge, ["--virtual-time-budget=%d" % budget_ms, "--window-size=%d,%d" % (w, h),
                           "--screenshot=" + path, url], timeout=timeout)
    except subprocess.TimeoutExpired:
        return "timeout"
    if not (os.path.isfile(path) and os.path.getsize(path) > 0):
        return "missing"
    return "dark" if is_dark_png(path) else "ok"


def shoot(edge, url, path, size, edge_runner=smoke.run_edge, budget_ms=4000, allow_dark=False, timeout=90):
    """Capture with one retry (bigger budget). Returns the final status string:
    'ok' | 'dark' | 'missing' | 'timeout' ('dark' counts as ok when allow_dark)."""
    status = shoot_once(edge, url, path, size, budget_ms, edge_runner, timeout)
    if status != "ok" and not (status == "dark" and allow_dark):
        status = shoot_once(edge, url, path, size, budget_ms * RETRY_BUDGET_X, edge_runner, timeout)
    if status == "dark" and allow_dark:
        status = "ok"
    return status


STATUS_LABEL = {"ok": "  ", "dark": "  TỐI (khung đen, chưa vẽ?) ", "missing": "  THIẾU ", "timeout": "  HẾT GIỜ "}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("scene", nargs="?", default=None)
    ap.add_argument("--page", default=None, help="screenshot a UI route instead, e.g. '#/cards'")
    ap.add_argument("--name", default=None, help="file name slug for --page")
    ap.add_argument("--budget-ms", type=int, default=6000, help="virtual-time budget for --page")
    ap.add_argument("--targets", action="store_true", help="still mode: draw explore targets (&targets=1)")
    ap.add_argument("--reveal", action="store_true", help="still mode: untouched reveal cover (&reveal=1)")
    ap.add_argument("--query", default=None, help="extra URL params, e.g. unlockall=1 or cardsfix=1")
    ap.add_argument("--beats", default="all")
    ap.add_argument("--times", default="start,mid,end,hold")
    ap.add_argument("--out", default=".shots")
    ap.add_argument("--size", default="1280x720")
    ap.add_argument("--subs", action="store_true")
    ap.add_argument("--edge", default=None)
    ap.add_argument("--root", default=None)
    ap.add_argument("--workers", type=int, default=3)
    ap.add_argument("--allow-dark", action="store_true", help="accept uniformly black frames")
    ap.add_argument("--quality", choices=("high", "medium", "low"), default=None,
                    help="pin the render quality level (URL &quality=)")
    a = ap.parse_args(argv)
    if not a.scene and not a.page:
        ap.error("cần <sceneId> hoặc --page '<route>'")
    root = os.path.abspath(a.root) if a.root else smoke.PROJECT
    proc = None
    try:
        edge = smoke.find_edge(a.edge)
        w, h = (int(x) for x in a.size.lower().split("x"))
        proc, base = smoke.start_server(a.root)
        if a.page:
            out_dir = os.path.abspath(a.out)
            os.makedirs(out_dir, exist_ok=True)
            path = page_file(out_dir, a.page, a.name)
            st = shoot(edge, page_url(base, a.page, a.query), path, (w, h), budget_ms=a.budget_ms,
                       allow_dark=a.allow_dark)
            print(STATUS_LABEL.get(st, "  ? ") + path)
            return 0 if st == "ok" else 1

        def fetch_check():
            err = None
            for _attempt in range(2):  # a loaded machine can fail one read; the source regex is only a fallback
                try:
                    cp = smoke.run_edge(edge, ["--virtual-time-budget=30000", "--dump-dom",
                                               smoke.check_url(base, a.scene)], timeout=150)
                    res = smoke.parse_dom(cp.stdout)[1]
                    if durations_from_check(res, a.scene):
                        return res
                except Exception as e:  # noqa: BLE001
                    err = e
            if err:
                raise err
            return None

        durations, src = get_durations(a.scene, root, fetch_check)
        beats = parse_beats(a.beats, len(durations))
        out_dir = os.path.abspath(a.out)
        os.makedirs(out_dir, exist_ok=True)
        frames = plan_frames(a.scene, beats, durations, a.times, base, out_dir, a.subs, a.quality,
                             extra_params(a.targets, a.reveal, a.query))
        print("%s: %d nhịp (thời lượng từ %s), %d khung hình" % (a.scene, len(durations), src, len(frames)))
        def one(f):
            try:
                return shoot(edge, f[2], f[3], (w, h), allow_dark=a.allow_dark)
            except Exception as e:  # a bug in one frame must not lose the others
                return "missing" if not isinstance(e, subprocess.TimeoutExpired) else "timeout"

        with ThreadPoolExecutor(max_workers=max(1, a.workers)) as ex:
            results = list(ex.map(one, frames))
        failed = 0
        for (b, t, _u, path), st in zip(frames, results):
            print(STATUS_LABEL.get(st, "  ? ") + path)
            failed += 0 if st == "ok" else 1
        return 1 if failed else 0
    except (smoke.ToolError, ValueError, subprocess.TimeoutExpired) as e:
        print("LỖI: %s" % e)
        return 2
    finally:
        smoke.stop_server(proc)


if __name__ == "__main__":
    for _s in (sys.stdout, sys.stderr):
        try:
            _s.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    sys.exit(main())
