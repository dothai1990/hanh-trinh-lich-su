# -*- coding: utf-8 -*-
"""Tests for tools/make_voice.py - role: pin hash-skip, --force, manifest, retry, dry-run.

Inputs: none external. A fake async TTS function is injected, so there is NO network and no
edge-tts call. Temp dirs only. Invariants pinned: unchanged beats are skipped, changed
text/voice/rate regenerates, --force regenerates all, manifest rows of other chapters survive,
dry-run writes nothing, transient errors are retried, exhausted retries give a clear error.
Iteration 3 (class ExploreAndCardsTests): explore beats (keys "<exploreId>-<beatId>", mp3 beside the narration)
and cards (key "card-<id>", mp3 in a sibling "cards" folder, manifest row file "../cards/<id>.mp3"); the
--main/--explore/--cards flags select kinds and combine, no flag = everything that exists; --chapter filters
explores and cards; pruning only touches the processed kinds; missing sources are an error only when asked for.
"""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import make_voice as mv  # noqa: E402


def fake_mp3(seconds: float = 2.4) -> bytes:
    """Valid MPEG-2 Layer III 24 kHz 48 kbit/s frames (144 bytes, 24 ms each)."""
    frame = bytes([0xFF, 0xF3, 0x64, 0xC4]) + b"\x00" * 140
    return frame * int(round(seconds / 0.024))


class FakeTTS:
    def __init__(self, fail_first=0, exc=None, empty=False):
        self.calls = []
        self.fail_first = fail_first
        self.exc = exc or ConnectionError("boom")
        self.empty = empty

    async def __call__(self, text, voice, rate, out_path):
        self.calls.append((text, voice, rate))
        if len(self.calls) <= self.fail_first:
            raise self.exc
        Path(out_path).write_bytes(b"" if self.empty else fake_mp3())


async def no_sleep(_s):
    return None


def chapter(cid="c99", text="Xin chào em", say=None, voice="vi-VN-HoaiMyNeural", rate="-8%"):
    beat = {"id": "b1", "text": text}
    if say:
        beat["say"] = say
    return {"chapter": cid, "title": "T", "era": "E", "voice": voice, "rate": rate,
            "scenes": [{"id": f"{cid}s01", "title": "S", "era": "E",
                        "beats": [beat, {"id": "b2", "text": "Beat hai"}]}]}


class MakeVoiceTests(unittest.TestCase):
    def setUp(self):
        self._td = tempfile.TemporaryDirectory()
        self.root = Path(self._td.name)
        self.content = self.root / "content"
        self.out = self.root / "out"
        self.content.mkdir()
        self.write("c99", chapter("c99"))

    def tearDown(self):
        self._td.cleanup()

    def write(self, cid, data):
        (self.content / f"{cid}.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")

    def go(self, *extra, tts=None):
        tts = tts or FakeTTS()
        stats = mv.run(["--content-dir", str(self.content), "--out-dir", str(self.out), *extra],
                       tts=tts, sleep=no_sleep, log=lambda *_: None)
        return stats, tts

    def manifest(self):
        return json.loads((self.out / "manifest.json").read_text(encoding="utf-8"))

    def test_first_run_generates_all_and_writes_manifest(self):
        stats, tts = self.go()
        self.assertEqual(stats["generated"], 2)
        self.assertEqual(len(tts.calls), 2)
        m = self.manifest()
        self.assertEqual(set(m), {"c99s01-b1", "c99s01-b2"})
        row = m["c99s01-b1"]
        self.assertEqual(row["file"], "c99s01-b1.mp3")
        self.assertAlmostEqual(row["duration"], 2.4, places=1)
        self.assertEqual(len(row["hash"]), 40)
        self.assertTrue((self.out / "c99s01-b1.mp3").exists())

    def test_second_run_skips_unchanged(self):
        self.go()
        stats, tts = self.go()
        self.assertEqual(stats["generated"], 0)
        self.assertEqual(stats["skipped"], 2)
        self.assertEqual(tts.calls, [])

    def test_force_regenerates_everything(self):
        self.go()
        stats, tts = self.go("--force")
        self.assertEqual(stats["generated"], 2)
        self.assertEqual(len(tts.calls), 2)

    def test_changed_text_only_regenerates_that_beat(self):
        self.go()
        self.write("c99", chapter("c99", text="Xin chào bạn nhỏ"))
        stats, tts = self.go()
        self.assertEqual(stats["generated"], 1)
        self.assertEqual(tts.calls[0][0], "Xin chào bạn nhỏ")

    def test_say_is_spoken_instead_of_text(self):
        self.write("c99", chapter("c99", text="Cao 12 m", say="Cao mười hai mét"))
        _, tts = self.go()
        spoken = [c[0] for c in tts.calls]
        self.assertIn("Cao mười hai mét", spoken)
        self.assertNotIn("Cao 12 m", spoken)

    def test_changed_rate_regenerates(self):
        self.go()
        self.write("c99", chapter("c99", rate="-20%"))
        stats, tts = self.go()
        self.assertEqual(stats["generated"], 2)
        self.assertEqual(tts.calls[0][2], "-20%")

    def test_missing_mp3_is_regenerated_even_if_hash_matches(self):
        self.go()
        (self.out / "c99s01-b2.mp3").unlink()
        stats, _ = self.go()
        self.assertEqual(stats["generated"], 1)

    def test_other_chapter_rows_survive(self):
        self.go()
        self.write("c98", chapter("c98"))
        self.go("--chapter", "c98")
        m = self.manifest()
        self.assertIn("c99s01-b1", m)
        self.assertIn("c98s01-b1", m)
        self.go("--chapter", "c99")
        self.assertIn("c98s01-b1", self.manifest())

    def test_removed_beat_row_is_pruned_for_processed_chapter(self):
        self.go()
        data = chapter("c99")
        data["scenes"][0]["beats"].pop()
        self.write("c99", data)
        self.go()
        self.assertNotIn("c99s01-b2", self.manifest())

    def test_dry_run_writes_nothing_and_calls_nothing(self):
        stats, tts = self.go("--dry-run")
        self.assertEqual(stats["generated"], 0)
        self.assertEqual(stats["planned"], 2)
        self.assertEqual(tts.calls, [])
        self.assertFalse(self.out.exists())

    def test_transient_error_is_retried(self):
        tts = FakeTTS(fail_first=2)
        stats, _ = self.go("--chapter", "c99", tts=tts)
        self.assertEqual(stats["generated"], 2)
        self.assertGreaterEqual(len(tts.calls), 4)

    def test_exhausted_retries_give_clear_error_and_keep_good_files(self):
        self.go()
        self.write("c99", chapter("c99", text="đổi chữ"))
        tts = FakeTTS(fail_first=99)
        with self.assertRaises(mv.VoiceError) as cm:
            self.go("--retries", "1", tts=tts)
        self.assertIn("offline", str(cm.exception).lower())
        self.assertTrue((self.out / "c99s01-b2.mp3").exists())
        self.assertFalse(list(self.out.glob("*.part")))

    def test_empty_audio_is_an_error_and_not_saved(self):
        with self.assertRaises(mv.VoiceError):
            self.go("--retries", "0", tts=FakeTTS(empty=True))
        self.assertFalse((self.out / "c99s01-b1.mp3").exists())

    def test_main_exit_codes(self):
        base = ["--content-dir", str(self.content), "--out-dir", str(self.out), "--dry-run"]
        self.assertEqual(mv.main([*base, "--chapter", "c00"]), 1)
        self.assertEqual(mv.main(base), 0)

    def test_duplicate_beat_ids_rejected(self):
        data = chapter("c99")
        data["scenes"][0]["beats"].append({"id": "b1", "text": "trùng"})
        self.write("c99", data)
        with self.assertRaises(mv.InputError):
            self.go("--dry-run")

    def test_mp3_duration_walks_frames_and_falls_back(self):
        self.assertAlmostEqual(mv.mp3_duration(fake_mp3(3.0)), 3.0, places=2)
        self.assertAlmostEqual(mv.mp3_duration(b"\x01" * 6000), 1.0, places=2)  # bytes*8/48000

    def test_hash_depends_on_voice_rate_spoken(self):
        h = mv.beat_hash("v", "-8%", "a")
        self.assertNotEqual(h, mv.beat_hash("v2", "-8%", "a"))
        self.assertNotEqual(h, mv.beat_hash("v", "-9%", "a"))
        self.assertNotEqual(h, mv.beat_hash("v", "-8%", "b"))
        self.assertEqual(h, mv.beat_hash("v", "-8%", "a"))


def explore_doc(cid="c99", n_beats=2, say=None):
    beats = [{"id": f"b{i}", "text": f"Kham pha beat {i}"} for i in range(1, n_beats + 1)]
    if say:
        beats[0]["say"] = say
    return {"chapter": cid, "title": "T", "voice": "vi-VN-HoaiMyNeural", "rate": "-8%",
            "scenes": [{"id": f"{cid}s01x1", "parent": f"{cid}s01", "title": "X", "icon": "?", "target": "t",
                        "cards": ["alpha"], "beats": beats}]}


def cards_doc(cards=None, voice="vi-VN-HoaiMyNeural", rate="-8%"):
    cards = cards if cards is not None else [
        {"id": "alpha", "chapter": "c99", "name": "Alpha", "nick": "Dau tien", "facts": ["Mot.", "Hai.", "Ba"],
         "say": "Alpha doc to"},
        {"id": "beta", "chapter": "c98", "name": "Beta", "nick": "Thu hai", "facts": ["Bon.", "Nam.", "Sau."]},
    ]
    return {"voice": voice, "rate": rate, "cards": cards}


class ExploreAndCardsTests(unittest.TestCase):
    def setUp(self):
        self._td = tempfile.TemporaryDirectory()
        self.root = Path(self._td.name)
        self.content = self.root / "content"          # main narration folder (like content/narration)
        self.explore = self.root / "explore"
        self.cards_dir = self.root / "cardsrc"
        self.cards_file = self.cards_dir / "cards.json"
        self.out = self.root / "audio" / "narration"
        self.cards_out = self.root / "audio" / "cards"   # default: sibling of the narration out dir
        for d in (self.content, self.explore, self.cards_dir):
            d.mkdir(parents=True)
        self.write(self.content / "c99.json", chapter("c99"))
        self.write(self.explore / "c99.json", explore_doc("c99"))
        self.write(self.cards_file, cards_doc())

    def tearDown(self):
        self._td.cleanup()

    @staticmethod
    def write(path, data):
        Path(path).write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")

    def go(self, *extra, tts=None):
        tts = tts or FakeTTS()
        stats = mv.run(["--content-dir", str(self.content), "--out-dir", str(self.out),
                        "--explore-dir", str(self.explore), "--cards-file", str(self.cards_file), *extra],
                       tts=tts, sleep=no_sleep, log=lambda *_: None)
        return stats, tts

    def manifest(self):
        return json.loads((self.out / "manifest.json").read_text(encoding="utf-8"))

    def test_everything_by_default(self):
        stats, tts = self.go()
        self.assertEqual(stats["generated"], 2 + 2 + 2)
        m = self.manifest()
        self.assertEqual(set(m), {"c99s01-b1", "c99s01-b2", "c99s01x1-b1", "c99s01x1-b2", "card-alpha", "card-beta"})
        self.assertEqual(m["c99s01x1-b1"]["file"], "c99s01x1-b1.mp3")
        self.assertTrue((self.out / "c99s01x1-b1.mp3").exists())
        self.assertEqual(m["card-alpha"]["file"], "../cards/alpha.mp3")
        self.assertTrue((self.cards_out / "alpha.mp3").exists())
        self.assertTrue((self.out / m["card-alpha"]["file"]).resolve().exists())
        self.assertFalse((self.out / "alpha.mp3").exists())
        self.assertEqual(len(m["card-alpha"]["hash"]), 40)

    def test_default_cards_folder_is_sibling_of_out_dir_and_overridable(self):
        self.go("--cards")
        self.assertTrue((self.root / "audio" / "cards" / "beta.mp3").exists())
        other = self.root / "elsewhere"
        self.go("--cards", "--force", "--cards-out-dir", str(other))
        self.assertTrue((other / "beta.mp3").exists())
        self.assertEqual(self.manifest()["card-beta"]["file"], "../../elsewhere/beta.mp3")

    def test_explore_flag_only_touches_explore_rows(self):
        self.go()
        self.write(self.content / "c99.json", chapter("c99", text="doi chu chinh"))   # would regenerate under --main
        stats, tts = self.go("--explore")
        self.assertEqual(stats["generated"], 0)
        self.assertEqual(tts.calls, [])
        self.write(self.explore / "c99.json", explore_doc("c99", say="Noi khac"))
        stats, tts = self.go("--explore")
        self.assertEqual(stats["generated"], 1)
        self.assertEqual(tts.calls[0][0], "Noi khac")

    def test_cards_flag_only_and_card_text_fallback(self):
        stats, tts = self.go("--cards")
        self.assertEqual(stats["generated"], 2)
        spoken = sorted(c[0] for c in tts.calls)
        self.assertIn("Alpha doc to", spoken)                                  # `say` wins
        self.assertIn("Beta. Thu hai. Bon. Nam. Sau.", spoken)                 # fallback: name, nick, facts
        self.assertEqual(set(self.manifest()), {"card-alpha", "card-beta"})

    def test_main_flag_skips_explore_and_cards(self):
        stats, _ = self.go("--main")
        self.assertEqual(stats["generated"], 2)
        self.assertEqual(set(self.manifest()), {"c99s01-b1", "c99s01-b2"})

    def test_flags_combine(self):
        stats, _ = self.go("--explore", "--cards")
        self.assertEqual(stats["generated"], 4)
        self.assertEqual(set(self.manifest()), {"c99s01x1-b1", "c99s01x1-b2", "card-alpha", "card-beta"})

    def test_second_run_skips_and_changed_card_regenerates_only_that_card(self):
        self.go()
        stats, tts = self.go()
        self.assertEqual((stats["generated"], stats["skipped"]), (0, 6))
        self.assertEqual(tts.calls, [])
        doc = cards_doc()
        doc["cards"][0]["say"] = "Alpha doc moi"
        self.write(self.cards_file, doc)
        stats, tts = self.go()
        self.assertEqual(stats["generated"], 1)
        self.assertEqual(tts.calls[0][0], "Alpha doc moi")

    def test_missing_card_mp3_is_regenerated(self):
        self.go()
        (self.cards_out / "beta.mp3").unlink()
        stats, _ = self.go()
        self.assertEqual(stats["generated"], 1)

    def test_chapter_filter_applies_to_explore_and_cards(self):
        stats, _ = self.go("--chapter", "c99")
        self.assertEqual(set(self.manifest()), {"c99s01-b1", "c99s01-b2", "c99s01x1-b1", "c99s01x1-b2", "card-alpha"})
        self.assertEqual(stats["generated"], 5)

    def test_main_run_does_not_prune_explore_or_card_rows(self):
        self.go()
        self.go("--main", "--chapter", "c99")
        self.assertEqual(len(self.manifest()), 6)
        data = chapter("c99")
        data["scenes"][0]["beats"].pop()
        self.write(self.content / "c99.json", data)
        self.go("--main")
        m = self.manifest()
        self.assertNotIn("c99s01-b2", m)
        self.assertIn("c99s01x1-b2", m)
        self.assertIn("card-beta", m)

    def test_explore_run_prunes_only_removed_explore_beats(self):
        self.go()
        self.write(self.explore / "c99.json", explore_doc("c99", n_beats=1))
        self.go("--explore")
        m = self.manifest()
        self.assertNotIn("c99s01x1-b2", m)
        self.assertIn("c99s01x1-b1", m)
        self.assertIn("c99s01-b2", m)                  # main rows with the same chapter prefix survive

    def test_card_pruning_only_on_unfiltered_cards_run(self):
        self.go()
        self.write(self.cards_file, cards_doc([cards_doc()["cards"][0]]))     # beta removed from the source
        self.go("--cards", "--chapter", "c99")
        self.assertIn("card-beta", self.manifest())     # filtered run cannot know card chapters: keeps it
        self.go("--cards")
        self.assertNotIn("card-beta", self.manifest())

    def test_explicit_flag_with_missing_source_is_an_input_error(self):
        base = ["--content-dir", str(self.content), "--out-dir", str(self.out), "--dry-run"]
        with self.assertRaises(mv.InputError):
            mv.run([*base, "--explore-dir", str(self.root / "nope"), "--explore"],
                   tts=FakeTTS(), sleep=no_sleep, log=lambda *_: None)
        with self.assertRaises(mv.InputError):
            mv.run([*base, "--cards-file", str(self.root / "nope.json"), "--cards"],
                   tts=FakeTTS(), sleep=no_sleep, log=lambda *_: None)
        with self.assertRaises(mv.InputError):
            self.go("--explore", "--chapter", "c00", "--dry-run")

    def test_without_flags_missing_explore_and_cards_are_skipped(self):
        stats = mv.run(["--content-dir", str(self.content), "--out-dir", str(self.out),
                        "--explore-dir", str(self.root / "nope"), "--cards-file", str(self.root / "nope.json")],
                       tts=FakeTTS(), sleep=no_sleep, log=lambda *_: None)
        self.assertEqual(stats["generated"], 2)

    def test_bad_cards_and_duplicate_ids_are_rejected_before_any_call(self):
        for bad in ({"cards": "x"},
                    cards_doc([{"id": "a", "name": "A", "facts": ["x."]}, {"id": "a", "name": "B", "facts": ["y."]}]),
                    cards_doc([{"id": "", "name": "A", "facts": ["x."]}]),
                    cards_doc([{"id": "z", "name": "", "nick": "", "facts": []}])):
            self.write(self.cards_file, bad)
            tts = FakeTTS()
            with self.assertRaises(mv.InputError):
                self.go("--cards", tts=tts)
            self.assertEqual(tts.calls, [])

    def test_dry_run_plans_all_kinds_and_writes_nothing(self):
        stats, tts = self.go("--dry-run")
        self.assertEqual((stats["generated"], stats["planned"]), (0, 6))
        self.assertEqual(tts.calls, [])
        self.assertFalse(self.out.exists())
        self.assertFalse(self.cards_out.exists())

    def test_transient_error_is_retried_for_cards(self):
        tts = FakeTTS(fail_first=2)
        stats, _ = self.go("--cards", tts=tts)
        self.assertEqual(stats["generated"], 2)
        self.assertGreaterEqual(len(tts.calls), 4)
        self.assertFalse(list(self.cards_out.glob("*.part")))

    def test_failure_keeps_finished_items_and_leaves_no_part_files(self):
        self.go("--explore")
        with self.assertRaises(mv.VoiceError):
            self.go("--cards", "--retries", "0", tts=FakeTTS(fail_first=99))
        self.assertIn("c99s01x1-b1", self.manifest())
        self.assertFalse(list(self.cards_out.glob("*.part")))

    def test_duration_report_is_split_by_kind(self):
        stats, _ = self.go()
        self.assertEqual(set(stats["seconds_by_kind"]), {"narration", "explore", "card"})
        self.assertAlmostEqual(stats["seconds"], 6 * 2.4, places=0)

    def test_key_kind(self):
        self.assertEqual(mv.key_kind("card-trex"), "card")
        self.assertEqual(mv.key_kind("c05s02x1-b1"), "explore")
        self.assertEqual(mv.key_kind("c05s02-b1"), "narration")
        self.assertEqual(mv.key_kind("c99s01x12-b3"), "explore")

    def test_card_spoken_fallback(self):
        self.assertEqual(mv.card_spoken({"name": "A", "nick": "B.", "facts": ["x", "y!"]}), "A. B. x. y!")
        self.assertEqual(mv.card_spoken({"name": "A", "say": " ok "}), "ok")


if __name__ == "__main__":
    unittest.main()
