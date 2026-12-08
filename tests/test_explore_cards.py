"""Cross-reference checks for explore scenes and collectible cards (iteration 3).

Role: CI-friendly, stdlib-only checks that the iteration-3 data files agree with each other
    and with the scene modules, without a browser:
    - every explore in content/explore/cXX.json has a parent that exists in the chapter
      narration, the id grammar parent + 'x<n>', unique ids and beat ids b1..bn;
    - when an explore module scenes/cXX/sYYxN.js exists, its beat ids equal the JSON beats;
    - every `explore: [...]` target entry in a parent scene (JS text parsed with a regex)
      names an existing explore of that parent, with a from/to window inside the parent's
      beats and `at` on the 1920x1080 stage;
    - cards.json: unique ids, required fields, unlock scene + beat exist (main narration or
      explore JSON), image visuals exist in assets/img/<dir>/meta.json with the file on disk,
      scene visuals name an existing scene + beat; explore `cards` lists name real cards.
Inputs: the project tree. Real content files are written by other agents in parallel, so
    checks on content/explore/*.json and content/cards/cards.json are skipped (not failed)
    while those files do not exist. The engine fixtures under scenes/_demo/ (explore.json,
    cards.json, s01.js, s01x*.js) are always checked, so the validators themselves are tested.
Outputs: unittest results. Failure behaviour: assertion messages list every problem found.
"""
import glob
import json
import os
import re
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXPLORE_ID = re.compile(r"^(c\d\ds\d\d|_demo)x(\d+)$")
ENTRY_RE = re.compile(
    r"\{\s*id:\s*'([^']+)'\s*,\s*from:\s*(-?\d+)\s*(?:,\s*to:\s*(-?\d+)\s*)?,\s*"
    r"at:\s*\{\s*x:\s*(-?\d+(?:\.\d+)?)\s*,\s*y:\s*(-?\d+(?:\.\d+)?)\s*,\s*r:\s*(\d+(?:\.\d+)?)\s*\}\s*,?\s*\}")
BEAT_ID_RE = re.compile(r"\{\s*id:\s*'(b\d+)'")
CARD_FIELDS = ("id", "chapter", "name", "visual", "unlock", "facts")


def load_json(rel):
    p = os.path.join(ROOT, rel)
    if not os.path.isfile(p):
        return None
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def module_path(scene_id):
    m = re.match(r"^_demox(\d+)$", scene_id)
    if m:
        return "scenes/_demo/s01x%s.js" % m.group(1)
    if scene_id == "_demo":
        return "scenes/_demo/s01.js"
    m = re.match(r"^(c\d\d)(s\d\d(?:x\d+)?)$", scene_id)
    return "scenes/%s/%s.js" % (m.group(1), m.group(2)) if m else None


def explore_block(text):
    """The text inside `explore: [ ... ]` of a scene module, or None."""
    m = re.search(r"\bexplore\s*:\s*\[", text)
    if not m:
        return None
    i, depth = m.end(), 1
    while i < len(text) and depth:
        depth += {"[": 1, "]": -1}.get(text[i], 0)
        i += 1
    return text[m.end():i - 1]


def parse_targets(text):
    block = explore_block(text)
    if block is None:
        return []
    out = []
    for mm in ENTRY_RE.finditer(block):
        out.append({"id": mm.group(1), "from": int(mm.group(2)),
                    "to": int(mm.group(3)) if mm.group(3) is not None else None,
                    "at": {"x": float(mm.group(4)), "y": float(mm.group(5)), "r": float(mm.group(6))}})
    n_open = block.count("{ id:") + block.count("{id:")
    return out if len(out) == n_open else out + [None] * (n_open - len(out))


def module_beat_ids(text):
    """Beat ids of a module, read from its `beats: [` section (ids like 'b1')."""
    m = re.search(r"\bbeats\s*:\s*\[", text)
    return BEAT_ID_RE.findall(text[m.end():]) if m else []


class Ctx:
    """Scene universe: main scenes (beats from narration / demo module) + explores."""

    def __init__(self, chapters, explore_files, demo=False):
        self.beats = {}      # scene id -> [beat ids]
        self.explores = {}   # explore id -> entry
        for ch in chapters:
            narr = load_json("content/narration/%s.json" % ch)
            for sc in (narr or {}).get("scenes", []):
                self.beats[sc["id"]] = [b["id"] for b in sc.get("beats", [])]
        if demo:
            self.beats["_demo"] = module_beat_ids(read("scenes/_demo/s01.js"))
        for data in explore_files:
            for sc in data.get("scenes", []):
                self.explores[sc.get("id")] = sc
                self.beats[sc.get("id")] = [b.get("id") for b in sc.get("beats", [])]


def explore_problems(ctx, data, label):
    probs, seen = [], set()
    for sc in data.get("scenes", []):
        sid, parent = sc.get("id"), sc.get("parent")
        m = EXPLORE_ID.match(str(sid))
        if not m:
            probs.append("%s: bad explore id %r" % (label, sid))
            continue
        if sid in seen:
            probs.append("%s: duplicate id %s" % (label, sid))
        seen.add(sid)
        if parent != m.group(1):
            probs.append("%s: %s parent %r should be %r" % (label, sid, parent, m.group(1)))
        if parent not in ctx.beats or EXPLORE_ID.match(str(parent)):
            probs.append("%s: %s parent %r does not exist" % (label, sid, parent))
        if not sc.get("title"):
            probs.append("%s: %s has no title" % (label, sid))
        ids = [b.get("id") for b in sc.get("beats", [])]
        if not ids or ids != ["b%d" % (i + 1) for i in range(len(ids))]:
            probs.append("%s: %s beat ids %s are not b1..bn" % (label, sid, ids))
        mp = module_path(sid)
        if mp and os.path.isfile(os.path.join(ROOT, mp)):
            mids = module_beat_ids(read(mp))
            if mids and mids != ids:
                probs.append("%s: %s module beats %s != JSON beats %s" % (label, sid, mids, ids))
        for b in sc.get("beats", []):
            if not str(b.get("text", "")).strip():
                probs.append("%s: %s %s has empty text" % (label, sid, b.get("id")))
    return probs


def target_problems(ctx, parent_ids):
    probs = []
    for pid in parent_ids:
        mp = module_path(pid)
        if not mp or not os.path.isfile(os.path.join(ROOT, mp)):
            continue
        text = read(mp)
        n = len(ctx.beats.get(pid) or module_beat_ids(text))
        for i, e in enumerate(parse_targets(text)):
            tag = "%s explore[%d]" % (pid, i)
            if e is None:
                probs.append("%s: entry not in the form {id, from, to?, at:{x, y, r}}" % tag)
                continue
            x = ctx.explores.get(e["id"])
            if x is None:
                probs.append("%s: unknown explore %s" % (tag, e["id"]))
            elif x.get("parent") != pid:
                probs.append("%s: %s belongs to %s" % (tag, e["id"], x.get("parent")))
            to = e["to"] if e["to"] is not None else n - 1
            if not (-1 <= e["from"] <= n - 1) or not (e["from"] <= to <= n - 1):
                probs.append("%s: window from=%s to=%s outside beats 0..%d" % (tag, e["from"], e["to"], n - 1))
            a = e["at"]
            if not (0 <= a["x"] <= 1920 and 0 <= a["y"] <= 1080 and a["r"] > 0):
                probs.append("%s: at %s not on the stage" % (tag, a))
    return probs


def asset_exists(asset):
    m = re.match(r"^([^/]+)/(.+)$", str(asset or ""))
    if not m:
        return False
    meta = load_json("assets/img/%s/meta.json" % m.group(1)) or {}
    entry = meta.get(m.group(2))
    if not entry:
        return False
    return os.path.isfile(os.path.join(ROOT, "assets", "img", m.group(1), entry.get("file") or m.group(2) + ".png"))


def card_problems(ctx, cards_doc, explore_files):
    probs, seen = [], set()
    cards = cards_doc.get("cards", [])
    for c in cards:
        cid = c.get("id")
        if cid in seen:
            probs.append("card %s: duplicate id" % cid)
        seen.add(cid)
        for f in CARD_FIELDS:
            if not c.get(f):
                probs.append("card %s: missing %s" % (cid, f))
        if len(c.get("facts") or []) != 3:
            probs.append("card %s: needs exactly 3 facts" % cid)
        u = c.get("unlock") or {}
        if u.get("scene") not in ctx.beats:
            probs.append("card %s: unlock scene %r does not exist" % (cid, u.get("scene")))
        elif u.get("beat") not in ctx.beats[u.get("scene")]:
            probs.append("card %s: unlock beat %r not in %s" % (cid, u.get("beat"), u.get("scene")))
        v = c.get("visual") or {}
        if v.get("type") == "image":
            if not asset_exists(v.get("asset")):
                probs.append("card %s: image asset %r not in meta.json / on disk" % (cid, v.get("asset")))
        elif v.get("type") == "scene":
            if v.get("scene") not in ctx.beats:
                probs.append("card %s: visual scene %r does not exist" % (cid, v.get("scene")))
            elif v.get("beat") not in ctx.beats[v.get("scene")]:
                probs.append("card %s: visual beat %r not in %s" % (cid, v.get("beat"), v.get("scene")))
            if not isinstance(v.get("t"), (int, float)) or v.get("t") < 0:
                probs.append("card %s: visual t must be a number >= 0" % cid)
        else:
            probs.append("card %s: visual.type must be image|scene" % cid)
        for k, val in (c.get("size") or {}).items():
            if k not in ("lengthM", "heightM", "massKg", "wingspanM"):
                probs.append("card %s: unknown size key %s" % (cid, k))
            elif not isinstance(val, (int, float)) or val <= 0:
                probs.append("card %s: size.%s must be > 0" % (cid, k))
    for data in explore_files:
        for sc in data.get("scenes", []):
            for cid in sc.get("cards", []) or []:
                if cid not in seen:
                    probs.append("explore %s: card %r not in cards.json" % (sc.get("id"), cid))
    return probs


class DemoFixtureTest(unittest.TestCase):
    """The engine fixtures are always present: they also prove the validators work."""

    def setUp(self):
        self.data = load_json("scenes/_demo/explore.json")
        self.cards = load_json("scenes/_demo/cards.json")
        self.ctx = Ctx([], [self.data], demo=True)

    def test_explores(self):
        self.assertEqual(explore_problems(self.ctx, self.data, "_demo"), [])

    def test_targets(self):
        targets = parse_targets(read("scenes/_demo/s01.js"))
        self.assertEqual(len(targets), 3)
        self.assertEqual([t["id"] for t in targets], ["_demox1", "_demox1", "_demox2"])  # duplicate ids allowed
        self.assertEqual(target_problems(self.ctx, ["_demo"]), [])

    def test_cards(self):
        self.assertEqual(card_problems(self.ctx, self.cards, [self.data]), [])

    def test_validators_catch_mistakes(self):
        bad = json.loads(json.dumps(self.cards))
        bad["cards"].append(dict(bad["cards"][0]))                       # duplicate id
        bad["cards"][1]["unlock"] = {"scene": "_demox1", "beat": "b9"}   # missing beat
        bad["cards"][2]["visual"] = {"type": "image", "asset": "_test/nope"}
        probs = card_problems(self.ctx, bad, [self.data])
        self.assertTrue(any("duplicate" in p for p in probs))
        self.assertTrue(any("b9" in p for p in probs))
        self.assertTrue(any("_test/nope" in p for p in probs))
        self.assertEqual(len(parse_targets("explore: [ { id: 'x', from: 1 } ],")), 1)
        self.assertIsNone(parse_targets("explore: [ { id: 'x', from: 1 } ],")[0])


class RealContentTest(unittest.TestCase):
    """content/explore/*.json + content/cards/cards.json (skipped until they exist)."""

    def setUp(self):
        files = sorted(glob.glob(os.path.join(ROOT, "content", "explore", "c*.json")))
        self.explore_files = []
        for f in files:
            with open(f, encoding="utf-8") as fh:
                self.explore_files.append(json.load(fh))
        chapters = sorted(os.path.basename(p)[:3] for p in glob.glob(os.path.join(ROOT, "content", "narration", "c*.json")))
        self.ctx = Ctx(chapters, self.explore_files)
        self.cards = load_json("content/cards/cards.json")

    def test_explore_files(self):
        if not self.explore_files:
            self.skipTest("content/explore/*.json not written yet")
        probs = []
        for d in self.explore_files:
            probs += explore_problems(self.ctx, d, d.get("chapter", "?"))
        self.assertEqual(probs, [], "\n".join(probs))

    def test_registry_flag_matches_explore_files(self):
        """`explores: true` in js/content/chapters.js <-> content/explore/cNN.json (no 404 for the others)."""
        src = read("js/content/chapters.js")
        flagged = set(re.findall(r"id: '(c\d\d)'[^\n]*?explores: true", src))
        files = {os.path.basename(f)[:3] for f in glob.glob(os.path.join(ROOT, "content", "explore", "c*.json"))}
        self.assertEqual(flagged, files, "chapters.js `explores: true` and content/explore/*.json disagree")

    def test_parent_targets(self):
        parents = sorted({p for p in self.ctx.beats if not EXPLORE_ID.match(p)})
        with_targets = [p for p in parents if module_path(p) and os.path.isfile(os.path.join(ROOT, module_path(p)))
                        and explore_block(read(module_path(p))) is not None]
        if not with_targets:
            self.skipTest("no parent scene declares explore targets yet")
        probs = target_problems(self.ctx, with_targets)
        self.assertEqual(probs, [], "\n".join(probs))

    def test_cards(self):
        if self.cards is None:
            self.skipTest("content/cards/cards.json not written yet")
        probs = card_problems(self.ctx, self.cards, self.explore_files)
        self.assertEqual(probs, [], "\n".join(probs))


if __name__ == "__main__":
    unittest.main()
