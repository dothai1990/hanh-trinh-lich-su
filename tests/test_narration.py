# -*- coding: utf-8 -*-
"""Schema/content tests for content/narration/c01..c05.json, c06, c10, c11.json (iteration 4), c09.json (iteration 5 pilot) and c07.json (iteration 6).

Role: pin the contract between narration and the scene modules (spec 3.3 + storyboard 6).
Inputs: the real narration files. Invariants: scene ids, titles, beat ids b1..bn with the
storyboard counts (c01 = 4,4,4,4,5; c02 = 4,4,4,4,4; c03 = 4,4,4,4,5; c04 = 4,4,4,5;
c05 = 4,4,4,5,4,5; chapters 6+ carry a final recap beat (iteration 5, rule B): c06 = 6,6,6; c08 = 6,6,6,6,6; c09 = 6,6,6,6,6,6;
c10 = 5,6,6,5,6; c11 = 6,6,6,6), non-empty text, `say` present
whenever text has digits, sentence/length limits, one "Em có biết không?" per scene, and the
fact guard-rails (no myths), consistent TTS respellings across all chapters. When the mp3 manifest exists, every beat must be in it with a
sensible duration and an up-to-date hash.

Iteration 7 (classes Iter7*, at the very end): chapter 8 "Văn minh cổ đại" (5 scenes, 30 beats) and the four new c09 scenes
(c09s02, c09s04, c09s05, c09s06; 24 beats) plus the two rewritten recap teasers: wow beats, hedges, guard-rails, banned words,
spoken numbers, mp3 freshness (storyboards 2026-10-16-c08-storyboard.md and 2026-10-16-c09-rest-storyboard.md).

Iteration 6 (class Iter6Chapter7, near the end): chapter 7 "Tổ tiên loài người" (5 scenes, 30 beats = 25 story beats + 5 recaps;
storyboard docs/superpowers/specs/2026-10-15-iter6-c07-storyboard.md): wow-fact beat ids, hedged dates, the ancestor /
"họ hàng" wording, the evolution-myth and child-safety word lists, the iteration-6 respelling table and the mp3 durations.

Iteration 5 (class Iter5*): rule B (the last beat of every c06+/c09 scene is the "Tóm tắt" recap with the teaser, the beat
before it has none), the c09 pilot (2 scenes, 12 beats; storyboard 2026-10-15-iter5-c09-storyboard.md), its child-safety
word list and fact guard-rails. The audience is "một em nhỏ": no test, name or comment may assume a viewer age.

Iteration 4 (class Iter4*, near the end): chapters 6, 10, 11 (12 scenes, 58 story beats + 12 recap beats; storyboard
docs/superpowers/specs/2026-10-13-iter4-storyboard.md section 4/5/7): wow-fact beat ids, per-scene fact guard-rails,
the iteration-4 respelling table, the war/castle child-safety word list (c10s02, c11s02) and the c11s02 tone rules.

Iteration 3 (bottom of the file): content/explore/c01.json + c05.json (33 explore scenes, 93 beats, ids/parents/
cards, reveal-beat wording, one wow-fact each, respellings, fact guard-rails) and content/cards/cards.json (30
cards: fields, say without digits, unlock/visual references, visual assets on disk) plus the explore/card rows of the
mp3 manifest. test_card_visual_assets_exist needs the Q3 images and is red until they exist.
"""
import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import make_voice as mv  # noqa: E402

NARR = ROOT / "content" / "narration"
MANIFEST = ROOT / "assets" / "audio" / "narration" / "manifest.json"

EXPECT = {
    "c01": ("Vũ trụ ra đời", ["c01s01", "c01s02", "c01s03", "c01s04", "c01s05"], [4, 4, 4, 4, 5]),
    "c02": ("Mặt Trời & Trái Đất", ["c02s01", "c02s02", "c02s03", "c02s04", "c02s05"], [4, 4, 4, 4, 4]),
    "c03": ("Sự sống đầu tiên", ["c03s01", "c03s02", "c03s03", "c03s04", "c03s05"], [4, 4, 4, 4, 5]),
    "c04": ("Lên đất liền", ["c04s01", "c04s02", "c04s03", "c04s04"], [4, 4, 4, 5]),
    "c05": ("Thời khủng long", ["c05s01", "c05s02", "c05s03", "c05s04", "c05s05", "c05s06"], [4, 4, 4, 5, 4, 5]),
    # iteration 4 (storyboard section 4): 12 scenes, 58 beats
    # iteration 5 (rule B): every scene of c06+ ends with one extra "Tóm tắt" recap beat
    "c06": ("Thú có vú lên ngôi", ["c06s01", "c06s02", "c06s03"], [6, 6, 6]),
    "c07": ("Tổ tiên loài người", ["c07s01", "c07s02", "c07s03", "c07s04", "c07s05"], [6, 6, 6, 6, 6]),   # iteration 6 (3D)
    "c08": ("Văn minh cổ đại", ["c08s01", "c08s02", "c08s03", "c08s04", "c08s05"], [6, 6, 6, 6, 6]),   # iteration 7 (3D, A+B people)
    "c09": ("Việt Nam dựng nước & giữ nước", ["c09s01", "c09s02", "c09s03", "c09s04", "c09s05", "c09s06"], [6, 6, 6, 6, 6, 6]),   # s02/s04-s06 added in iteration 7
    "c10": ("Thế giới trung – cận đại", ["c10s01", "c10s02", "c10s03", "c10s04", "c10s05"], [5, 6, 6, 5, 6]),
    "c11": ("Thế giới hiện đại", ["c11s01", "c11s02", "c11s03", "c11s04"], [6, 6, 6, 6]),
}
TITLES = {
    "c01s01": "Vụ nổ lớn", "c01s02": "Hạt và nguyên tử đầu tiên", "c01s03": "Ngôi sao đầu tiên",
    "c01s04": "Thiên hà", "c01s05": "Bụi sao làm nên chúng ta",
    "c02s01": "Mặt Trời ra đời", "c02s02": "Các hành tinh ra đời", "c02s03": "Va chạm tạo Mặt Trăng",
    "c02s04": "Trái Đất lửa", "c02s05": "Mưa thành đại dương",
    "c03s01": "Miệng phun dưới đáy biển", "c03s02": "Vi khuẩn lam tạo ra oxy", "c03s03": "Trái Đất quả cầu tuyết",
    "c03s04": "Sinh vật đa bào", "c03s05": "Bùng nổ kỷ Cambri",
    "c04s01": "Cá có hàm", "c04s02": "Cá bò lên bờ", "c04s03": "Rừng than đá", "c04s04": "Đại tuyệt chủng kỷ Permi",
    "c05s01": "Những con khủng long đầu tiên", "c05s02": "Những người khổng lồ kỷ Jura",
    "c05s03": "Bầu trời và biển cả", "c05s04": "Bạo chúa T-rex", "c05s05": "Khủng long hóa thành chim",
    "c05s06": "Thiên thạch và cuộc đại tuyệt chủng",
    "c06s01": "Sau thảm họa", "c06s02": "Cá voi trở về biển", "c06s03": "Kỷ băng hà và voi ma mút",
    "c10s01": "Con đường tơ lụa", "c10s02": "Lâu đài và hiệp sĩ", "c10s03": "Vượt đại dương",
    "c10s04": "Máy hơi nước", "c10s05": "Điện",
    "c11s01": "Máy bay", "c11s02": "Hai cuộc thế chiến", "c11s03": "Lên Mặt Trăng", "c11s04": "Máy tính & Internet",
    "c09s01": "Văn Lang – trống đồng Đông Sơn", "c09s03": "Bạch Đằng năm 938",
    "c08s01": "Nông nghiệp", "c08s02": "Chữ viết Lưỡng Hà", "c08s03": "Kim tự tháp Ai Cập", "c08s04": "Hy Lạp – La Mã",
    "c08s05": "Vạn Lý Trường Thành",
    "c09s02": "Hai Bà Trưng", "c09s04": "Sông Như Nguyệt", "c09s05": "Ba lần thắng Nguyên Mông", "c09s06": "Đống Đa – Tết Kỷ Dậu",
    "c07s01": "Lucy đứng thẳng", "c07s02": "Công cụ đá", "c07s03": "Chinh phục lửa",
    "c07s04": "Homo sapiens và tranh hang động", "c07s05": "Rời châu Phi",
}


def load(cid):
    return json.loads((NARR / f"{cid}.json").read_text(encoding="utf-8"))


def all_beats():
    for cid in EXPECT:
        for s in load(cid)["scenes"]:
            for b in s["beats"]:
                yield cid, s, b


class NarrationSchema(unittest.TestCase):
    def test_chapter_header_and_scene_ids(self):
        for cid, (title, ids, _counts) in EXPECT.items():
            d = load(cid)
            self.assertEqual(d["chapter"], cid)
            self.assertEqual(d["title"], title)
            self.assertTrue(d["era"])
            self.assertEqual(d["voice"], "vi-VN-HoaiMyNeural")
            self.assertRegex(d["rate"], r"^[+-]\d+%$")
            self.assertEqual([s["id"] for s in d["scenes"]], ids)

    def test_beat_counts_and_ids_match_storyboard(self):
        for cid, (_t, _ids, counts) in EXPECT.items():
            d = load(cid)
            self.assertEqual([len(s["beats"]) for s in d["scenes"]], counts)
            for s in d["scenes"]:
                self.assertEqual([b["id"] for b in s["beats"]],
                                 [f"b{i}" for i in range(1, len(s["beats"]) + 1)])
        self.assertEqual(sum(1 for _ in all_beats()), 271)   # 105 (c01-c05) + 70 (c06, c10, c11 incl. 12 recaps) + 36 (c09) + 30 (c07) + 30 (c08)

    def test_scene_titles_and_eras(self):
        for cid in EXPECT:
            for s in load(cid)["scenes"]:
                self.assertEqual(s["title"], TITLES[s["id"]])
                self.assertTrue(s["era"].strip())

    def test_text_non_empty_and_say_when_digits(self):
        for cid, s, b in all_beats():
            key = f"{s['id']}-{b['id']}"
            self.assertTrue(b["text"].strip(), key)
            if re.search(r"\d", b["text"]):
                self.assertTrue(b.get("say", "").strip(), f"{key}: text has digits but no 'say'")
            if "say" in b:
                self.assertFalse(re.search(r"\d", b["say"]), f"{key}: 'say' still has digits")
                self.assertTrue(b["say"].strip(), key)

    def test_kid_friendly_length_and_sentences(self):
        for _cid, s, b in all_beats():
            key = f"{s['id']}-{b['id']}"
            words = len(b["text"].split())
            # c11s03-b5 carries the Phạm Tuân addition the user asked for (decided 2026-10-16): 79 words in two short sentences
            self.assertTrue(25 <= words <= (80 if key == "c11s03-b5" else 62), f"{key}: {words} words")
            for sent in re.split(r"(?<=[.!?…])\s+", b["text"]):
                self.assertLessEqual(len(sent.split()), 22, f"{key}: long sentence: {sent}")

    def test_one_wow_fact_per_scene(self):
        for cid in EXPECT:
            for s in load(cid)["scenes"]:
                n = sum(b["text"].count("Em có biết không?") for b in s["beats"])
                self.assertEqual(n, 1, f"{s['id']}: {n} wow-facts")

    def test_no_ascii_quotes_or_markup_in_text(self):
        for _cid, _s, b in all_beats():
            self.assertNotIn('"', b["text"])
            self.assertNotRegex(b["text"], r"[<>*_#]")

    def test_valid_utf8_with_diacritics(self):
        for cid in EXPECT:
            raw = (NARR / f"{cid}.json").read_bytes().decode("utf-8")
            self.assertRegex(raw, "[ạảãàáâậầấẩẫăặằắẳẵ]")
            self.assertNotIn("�", raw)


# Foreign names respelled for the voice. Same respelling in EVERY chapter (family approved c01/c05).
RESPELL = {
    "T-rex": "Ti-réc", "Triceratops": "Tờ-rai-xe-ra-tóp", "Pangea": "Pan-gê-a", "Jura": "Giu-ra",
    "Coelophysis": "Xê-lô-phi-xít", "Archaeopteryx": "A-kê-óp-tê-rích", "Hubble": "Háp-bồ",
    "Mexico": "Mê-hi-cô", "Yucatán": "Du-ca-tan", "Ichthyosaurus": "Ích-ti-ô-sau-rớt",
    "Mosasaurus": "Mô-za-sau-rớt", "Pteranodon": "Tê-ra-nô-đôn",
    "Theia": "Thê-i-a", "Dickinsonia": "Đi-kin-xô-ni-a", "Charnia": "Sác-ni-a", "Spriggina": "Xpri-gi-na",
    "Trilobite": "Tri-lô-bai", "Anomalocaris": "A-nô-mô-ca-ris", "Hallucigenia": "Ha-lu-xi-giê-ni-a",
    "Opabinia": "Ô-pa-bi-ni-a", "Pikaia": "Pi-kai-a", "stromatolite": "xtrô-ma-tô-lít", "Shark Bay": "Sác Bây",
    "Arandaspis": "A-ran-đát-xpis", "Dunkleosteus": "Đan-kli-ô-xtê-ớt", "Tiktaalik": "Tíc-ta-a-lích",
    "Acanthostega": "A-can-thô-xtê-ga", "Ichthyostega": "Ích-ti-ô-xtê-ga", "Lepidodendron": "Lê-pi-đô-đen-đrôn",
    "Meganeura": "Mê-ga-nê-u-ra", "Arthropleura": "Ác-trô-plê-u-ra", "Dimetrodon": "Đi-mê-trô-đôn",
    "Lystrosaurus": "Lít-xtrô-sau-rớt", "Siberia": "Xi-bê-ri-a", "Cambri": "Cam-bri", "Permi": "Péc-mi",
    "ozon": "ô-dôn",
}
UNIT_WORDS = {"cm": "xăng-ti-mét", "km": "ki-lô-mét", "%": "phần trăm", "kg": "ki-lô-gam"}

# Iteration 4 (chapters 6, 10, 11): names respelled for the voice (storyboard section 5 hints). Pinned for the main
# narration of every chapter; Cô-lôm-bô, Ma-gien-lăng, En-ca-nô, Trịnh Hòa and Vran-ghen are already Vietnamese forms.
ITER4_RESPELL = {
    "Eohippus": "Ê-ô-híp-pút", "Gastornis": "Ga-xtoóc-nít", "Pakicetus": "Pa-ki-xê-tút", "Pakistan": "Pa-ki-xtan",
    "Ambulocetus": "Am-bu-lô-xê-tút", "Basilosaurus": "Ba-xi-lô-sau-rớt",
    "Marco Polo": "Mác-cô Pô-lô", "Victoria": "Vích-to-ri-a", "James Watt": "Giêm Oát", "Watt": "Oát",
    "George": "Gioóc", "Stephenson": "Xti-phen-xơn", "Rocket": "Rốc-kít",
    "Benjamin": "Ben-gia-min", "Franklin": "Phranh-klin", "Alessandro": "A-lét-xan-đrô", "Volta": "Vôn-ta",
    "Edison": "Ê-đi-xơn", "Swan": "Xoan", "Davy": "Đê-vi",
    "Alexander Graham Bell": "A-lếch-xan-đơ Gra-ham Ben", "Watson": "Oát-xơn",
    "Leonardo da Vinci": "Lê-ô-na-đô đa Vin-xi", "Wright": "Rai-tơ", "Orville": "O-vin", "Wilbur": "Uyn-bơ",
    "Kitty Hawk": "Ki-ti Hóc", "Flyer": "Phờ-lai-ơ", "Sputnik": "Xpút-ních", "Yuri": "Du-ri", "Gagarin": "Ga-ga-rin",
    "Saturn V": "Xa-tơn Năm", "Apollo": "A-pô-lô", "Soyuz": "Xô-yút", "Neil Armstrong": "Niu Am-xtơ-rông", "Armstrong": "Am-xtơ-rông",
    "Buzz Aldrin": "Bơ-dơ An-đrin", "Aldrin": "An-đrin", "Michael Collins": "Mai-cơn Cô-lin", "Collins": "Cô-lin",
    "ENIAC": "Ê-ni-ác", "Tim Berners-Lee": "Tim Bơ-nơ-Li", "Internet": "In-tơ-nét", "web": "oép",
}

# Iteration 6 (chapter 7): names respelled for the voice (storyboard c07 "Pronunciation hints"). Pinned for every chapter.
# Ê-ti-ô-pi-a, Nê-an-đéc-tan, Ma-rốc and In-đô-nê-xi-a are already Vietnamese forms in `text`.
ITER6_RESPELL = {
    "Lucy": "Lu-xi", "Dinkinesh": "Đin-ki-nết", "Laetoli": "La-ê-tô-li", "Tanzania": "Tan-da-ni-a", "Kenya": "Kê-ni-a",
    "Turkana": "Tuốc-ca-na", "Homo habilis": "Hô-mô ha-bi-lít", "Homo erectus": "Hô-mô ê-réc-tút",
    "Homo sapiens": "Hô-mô xa-pi-en", "Chauvet": "Sô-vê", "Lascaux": "Lát-xcô", "Argentina": "Ác-hen-ti-na",
    "Bering": "Bê-rinh",
}

# Iteration 7 (chapter 8, new c09 scenes): foreign names that stay in their usual spelling in `text` (they are on screen as chips)
# and are respelled for the voice. Pinned for every chapter. Giê-ri-cô, Cha-tan Hơ-yúc, U-rúc, Rô-ma, Ô-lim-píc, A-ten ...
# are already written in their Vietnamese form in `text`.
ITER7_RESPELL = {
    "Khufu": "Khu-phu", "Colosseum": "Cô-lô-xê-um", "Parthenon": "Pác-tê-nông", "Rosetta": "Rô-dét-ta", "UNESCO": "U-nét-xcô",
}


class SpokenForm(unittest.TestCase):
    def test_respellings_are_consistent_across_chapters(self):
        for _cid, s, b in all_beats():
            key = f"{s['id']}-{b['id']}"
            spoken = b.get("say", b["text"])
            for term, resp in {**RESPELL, **ITER4_RESPELL, **ITER6_RESPELL, **ITER7_RESPELL}.items():
                pat = r"(?<![\w-])" + re.escape(term) + r"(?![\w-])"
                if re.search(pat, b["text"]):
                    self.assertIn(resp, spoken, f"{key}: '{term}' must be spoken as '{resp}'")
                    self.assertNotRegex(spoken, pat, f"{key}: raw '{term}' left in 'say'")

    def test_units_and_symbols_are_spoken_out(self):
        for _cid, s, b in all_beats():
            key = f"{s['id']}-{b['id']}"
            spoken = b.get("say", b["text"])
            for sym, word in UNIT_WORDS.items():
                pat = r"\d\s?" + re.escape(sym) + r"(?!\w)"
                if re.search(pat, b["text"]):
                    self.assertNotRegex(spoken, pat, key)
                    self.assertIn(word, spoken, key)

    def test_say_keeps_the_same_story_as_text(self):
        # 'say' may respell, but must not drop or invent sentences.
        for _cid, s, b in all_beats():
            if "say" in b:
                n1 = len(re.split(r"(?<=[.!?…])\s+", b["text"]))
                n2 = len(re.split(r"(?<=[.!?…])\s+", b["say"]))
                self.assertEqual(n1, n2, f"{s['id']}-{b['id']}: sentence count differs between text and say")

    def test_c01s02_b1_matches_on_screen_label(self):
        # m10: the scene labels 'Hạt nhân hydro: 1 proton' / 'Hạt nhân heli: 2 proton + 2 neutron'.
        b1 = load("c01")["scenes"][1]["beats"][0]["text"]
        self.assertIn("Một hạt proton đứng một mình đã là hạt nhân hydro", b1)
        self.assertIn("hai proton nắm tay hai neutron", b1)

    def test_minors_m9_m11(self):
        s = {x["id"]: x for x in load("c05")["scenes"]}
        self.assertIn("Tờ-rai-xe-ra-tóp ngừng ăn", s["c05s04"]["beats"][1]["say"])
        self.assertIn("có lẽ", s["c05s01"]["beats"][2]["text"])


class FactGuardRails(unittest.TestCase):
    def text(self, sid):
        s = next(x for x in load(sid[:3])["scenes"] if x["id"] == sid)
        return " ".join(b["text"] for b in s["beats"])

    def test_big_bang_is_expansion_of_space_not_explosion_in_space(self):
        t = self.text("c01s01")
        self.assertIn("không phải là một quả bom nổ trong không gian", t)
        self.assertIn("không gian đã giãn ra", t)
        self.assertIn("13,8 tỷ năm", t)

    def test_galaxy_count_hedged(self):
        self.assertIn("hàng trăm tỷ thiên hà, có thể còn nhiều hơn", self.text("c01s04"))

    def test_heavy_elements_and_gold(self):
        t = self.text("c01s05")
        self.assertIn("siêu tân tinh", t)
        self.assertRegex(t, r"vàng đến từ những vụ va chạm giữa các sao neutron")

    def test_pterosaurs_and_marine_reptiles_not_dinosaurs(self):
        t = self.text("c05s03")
        self.assertGreaterEqual(t.count("không phải khủng long") + t.count("cũng không phải khủng long"), 2)
        self.assertIn("Pteranodon", t)
        self.assertIn("Mosasaurus", t)

    def test_birds_are_dinosaurs_and_velociraptor_feathered(self):
        t = self.text("c05s05")
        self.assertIn("chim chính là khủng long còn sống", t)
        self.assertIn("gà tây", t)
        self.assertIn("lông vũ", t)

    def test_trex_numbers(self):
        t = self.text("c05s04")
        self.assertIn("12 mét", t)
        self.assertIn("8 đến 9 tấn", t)

    def test_extinction_numbers(self):
        t = self.text("c05s06")
        for needle in ("66 triệu năm", "10 km", "Yucatán", "ba phần tư", "không biết bay"):
            self.assertIn(needle, t)

    # ---- iteration 2: chapters 2, 3, 4 (storyboard section 3 guard-rails) ----
    def test_c02_sun_and_solar_system(self):
        t = self.text("c02s01")
        self.assertIn("4,6 tỷ năm", t)
        self.assertIn("99,8%", t)
        self.assertIn("có thể là sóng của một ngôi sao nổ", t)  # supernova trigger is a hypothesis
        t = self.text("c02s02")
        self.assertIn("tám hành tinh", t)
        for p in ("sao Thủy", "sao Kim", "Trái Đất", "sao Hỏa", "sao Mộc", "sao Thổ", "sao Thiên Vương", "sao Hải Vương"):
            self.assertIn(p, t)
        self.assertIn("1.300 Trái Đất", t)

    def test_c02_moon_origin_hedged_and_receding(self):
        t = self.text("c02s03")
        self.assertIn("Theia", t)
        self.assertIn("ý tưởng được nhiều nhà khoa học tin nhất", t)  # leading hypothesis, not certainty
        self.assertIn("3,8 cm", t)
        self.assertIn("móng tay", t)

    def test_c02_early_earth_and_oceans(self):
        self.assertIn("chưa có oxy", self.text("c02s04"))
        self.assertIn("ba lớp", self.text("c02s04"))
        t = self.text("c02s05")
        self.assertIn("71%", t)
        self.assertIn("Các nhà khoa học cho rằng một phần nước còn đến từ vũ trụ", t)  # comets: hedged

    def test_c03_origin_of_life_is_a_hypothesis(self):
        t = self.text("c03s01")
        self.assertIn("giả thuyết", t)
        self.assertIn("có thể đã ra đời", t)
        self.assertIn("chưa biết chắc sự sống bắt đầu thế nào", t)

    def test_c03_oxygen_snowball_and_cambrian(self):
        t = self.text("c03s02")
        self.assertIn("vi khuẩn lam", t)
        self.assertIn("2,4 tỷ năm", t)
        self.assertIn("vẫn còn sống đến hôm nay", t)
        t = self.text("c03s03")
        self.assertIn("700 triệu năm", t)
        self.assertIn("Các nhà khoa học cho rằng", t)
        self.assertIn("Nhưng sự sống vẫn bám trụ", t)
        self.assertIn("có thể không có mắt", self.text("c03s04"))  # Ediacarans: hedged
        t = self.text("c03s05")
        self.assertIn("538 triệu năm", t)
        self.assertIn("khoảng nửa mét", t)
        self.assertIn("nhầm gai thành chân", t)
        self.assertIn("Các nhà khoa học cho rằng Pikaia", t)  # early chordate relative: hedged

    def test_c04_fish_land_and_coal(self):
        self.assertIn("Cá mập xuất hiện trước cả cây cối", self.text("c04s01"))
        self.assertIn("Các nhà khoa học cho rằng", self.text("c04s01"))
        t = self.text("c04s02")
        self.assertIn("Tiktaalik", t)
        self.assertIn("bốn chân", t)
        t = self.text("c04s03")
        self.assertIn("30 mét", t)
        self.assertIn("70 cm", t)
        self.assertIn("chim bồ câu", t)
        self.assertIn("than đá", t)

    def test_c04_permian_extinction_and_dimetrodon_not_a_dinosaur(self):
        t = self.text("c04s04")
        self.assertIn("nhưng không phải đâu", t)  # Dimetrodon is NOT a dinosaur
        self.assertNotRegex(t, r"Dimetrodon là (một )?(con )?khủng long")
        self.assertIn("Siberia", t)
        self.assertIn("9 trong 10 loài sống dưới biển", t)
        self.assertIn("Lystrosaurus", t)
        self.assertIn("khủng long đầu tiên sẽ xuất hiện", t)

    def test_scene_ends_hand_off_to_the_next(self):
        # every scene of chapters 2-4 ends its last beat on a teaser / hand-off (question or exclamation), never a dead end
        for cid in ("c02", "c03", "c04"):
            for s in load(cid)["scenes"]:
                last = s["beats"][-1]["text"].strip()
                self.assertRegex(last, r"[?!]$", f"{s['id']}: last beat should end with a teaser")

    def test_no_gore_words(self):
        for _cid, s, b in all_beats():
            self.assertNotRegex(b["text"].lower(), r"máu me|xé xác|chảy máu|giết|thịt sống|đẫm máu",
                                f"{s['id']}-{b['id']}")


class ManifestMatchesNarration(unittest.TestCase):
    @unittest.skipUnless(MANIFEST.exists(), "chua tao audio (chay tools/make_voice.py)")
    def test_every_beat_has_fresh_mp3(self):
        m = json.loads(MANIFEST.read_text(encoding="utf-8"))
        for cid in EXPECT:
            for it in mv.plan_chapter(load(cid), cid):
                row = m.get(it["key"])
                self.assertIsNotNone(row, f"{it['key']} missing from manifest")
                self.assertEqual(row["hash"], it["hash"], f"{it['key']}: narration changed, rerun make_voice")
                self.assertTrue((MANIFEST.parent / row["file"]).exists(), it["key"])
                self.assertTrue(4 <= row["duration"] <= 45, f"{it['key']}: {row['duration']}s")


# =====================================================================================
# Iteration 3: explore scenes (content/explore/c01.json, c05.json) and cards (content/cards/cards.json)
# Contract: docs/superpowers/specs/2026-10-12-iter3-storyboard.md (section 1 beats, 2 guard-rails, 4 cards).
# =====================================================================================
EXPLORE_DIR = ROOT / "content" / "explore"
CARDS_FILE = ROOT / "content" / "cards" / "cards.json"
IMG_DIR = ROOT / "assets" / "img"

# explore id -> beat count (storyboard section 1: 33 explores, 93 beats; x1, x2, x3 per parent scene)
EXPLORE_BEATS = {
    "c01s01x1": 3, "c01s01x2": 3, "c01s01x3": 3,
    "c01s02x1": 3, "c01s02x2": 3, "c01s02x3": 2,
    "c01s03x1": 3, "c01s03x2": 2, "c01s03x3": 3,
    "c01s04x1": 3, "c01s04x2": 2, "c01s04x3": 3,
    "c01s05x1": 3, "c01s05x2": 3, "c01s05x3": 3,
    "c05s01x1": 3, "c05s01x2": 3, "c05s01x3": 3,
    "c05s02x1": 3, "c05s02x2": 3, "c05s02x3": 2,
    "c05s03x1": 3, "c05s03x2": 3, "c05s03x3": 2,
    "c05s04x1": 3, "c05s04x2": 2, "c05s04x3": 3,
    "c05s05x1": 3, "c05s05x2": 3, "c05s05x3": 3,
    "c05s06x1": 3, "c05s06x2": 3, "c05s06x3": 3,
}
# explore id -> cards it must award (storyboard headings; explore-only cards are the starred ones)
EXPLORE_CARDS = {
    "c01s01x1": ["big_bang"], "c01s01x2": ["big_bang"], "c01s01x3": ["big_bang"],
    "c01s02x1": ["first_atoms"], "c01s02x2": ["cmb"], "c01s02x3": ["first_atoms"],
    "c01s03x1": ["first_star"], "c01s03x2": ["first_star"], "c01s03x3": ["first_star", "jwst"],
    "c01s04x1": ["milky_way"], "c01s04x2": ["milky_way"], "c01s04x3": ["deep_field"],
    "c01s05x1": ["supernova"], "c01s05x2": ["neutron_star"], "c01s05x3": ["stardust"],
    "c05s01x1": ["herrerasaurus"], "c05s01x2": ["coelophysis"], "c05s01x3": ["pangea"],
    "c05s02x1": ["brachiosaurus"], "c05s02x2": ["stegosaurus"], "c05s02x3": ["allosaurus"],
    "c05s03x1": ["pteranodon"], "c05s03x2": ["ichthyosaurus", "elasmosaurus"], "c05s03x3": ["mosasaurus"],
    "c05s04x1": ["trex"], "c05s04x2": ["trex"], "c05s04x3": ["triceratops"],
    "c05s05x1": ["velociraptor", "sinosauropteryx"], "c05s05x2": ["archaeopteryx"],
    "c05s05x3": ["chicken", "oviraptor"],
    "c05s06x1": ["chicxulub"], "c05s06x2": ["small_mammal"], "c05s06x3": ["chicxulub"],
}
REVEAL_BEATS = [("c01s02x2", "b1"), ("c01s03x3", "b2"), ("c05s03x2", "b1"),
                ("c05s04x1", "b1"), ("c05s05x2", "b1"), ("c05s06x1", "b1")]
EXPLORE_ONLY_CARDS = {"jwst": "c01s03x3", "sinosauropteryx": "c05s05x1", "oviraptor": "c05s05x3"}


def load_explore(cid):
    return json.loads((EXPLORE_DIR / f"{cid}.json").read_text(encoding="utf-8"))


def all_explores():
    for cid in ("c01", "c05"):
        for s in load_explore(cid)["scenes"]:
            yield cid, s


def all_explore_beats():
    for cid, s in all_explores():
        for b in s["beats"]:
            yield cid, s, b


def load_cards():
    return json.loads(CARDS_FILE.read_text(encoding="utf-8"))


def main_scene_beats():
    """{sceneId: [beatId, ...]} of the five main chapters."""
    out = {}
    for cid in EXPECT:
        for s in load(cid)["scenes"]:
            out[s["id"]] = [b["id"] for b in s["beats"]]
    return out


# New names (iteration 3) respelled for the voice; same respelling everywhere, pinned like RESPELL.
EXPLORE_RESPELL = {
    "James Webb": "Giêm Ốp", "Andromeda": "An-đrô-mê-đa", "Betelgeuse": "Bê-tên-giơ", "Helios": "Hê-li-ốt",
    "Georges Lemaître": "Gioóc Lơ-me-trơ", "Edwin": "Ét-uyn", "Penzias": "Pen-di-át", "Wilson": "Uyn-xân",
    "Nobel": "Nô-ben", "COBE": "Cô-bê", "Planck": "Plăng", "New Jersey": "Niu Giơ-di",
    "Hydro": "Hi-đrô", "hydro": "hi-đrô", "neutron": "nơ-tron",
    "Herrerasaurus": "Hê-rê-ra-xô-rớt", "Eoraptor": "Ê-ô-ráp-tơ", "Ischigualasto": "Ít-chi-goa-lát-tô",
    "Argentina": "Ác-hen-ti-na", "Victorino Herrera": "Vích-tô-ri-nô Ê-rê-ra",
    "New Mexico": "Niu Mê-hi-cô", "Endeavour": "En-đe-vơ", "Wegener": "Vê-ghê-nơ", "Mesosaurus": "Mê-dô-sau-rớt",
    "Brazil": "Bra-xin", "Brachiosaurus": "Bra-ki-ô-sau-rớt", "Stegosaurus": "Stê-gô-sau-rớt",
    "Allosaurus": "A-lô-sau-rớt", "thagomizer": "tha-gô-mai-dơ", "Utah": "Diu-ta",
    "Quetzalcoatlus": "Két-xan-cô-át-lớt", "Mary Anning": "Me-ri A-ninh", "Lyme Regis": "Lai Ri-dịt",
    "Maastricht": "Ma-xtríc", "Meuse": "Mơ-dơ", "Elasmosaurus": "E-lát-mô-sau-rớt",
    "Sue": "Su", "Hendrickson": "Hen-đríc-xơn", "Chicago": "Si-ca-gô", "Nam Dakota": "Nam Đa-cô-ta",
    "Velociraptor": "Ve-lô-xi-rap-tơ", "Microraptor": "Mai-crô-rap-tơ", "Sinosauropteryx": "Xi-nô-xau-róp-tê-rích",
    "Yutyrannus": "Diu-ti-ran-nớt", "Solnhofen": "Dôn-hô-phen", "Darwin": "Đa-uyn",
    "Oviraptor": "Ô-vi-ráp-tơ", "Citipati": "Xi-ti-pa-ti", "Mei long": "Mây Long", "Gobi": "Gô-bi",
    "Chicxulub": "Chích-xu-lúp", "Alvarez": "An-va-rết", "Gubbio": "Gu-bi-ô", "iridi": "i-ri-đi",
    "Everest": "Ê-vơ-rét", "DART": "Đát",
}


class ExploreSchema(unittest.TestCase):
    def test_files_header_and_scene_order(self):
        for cid, n in (("c01", 15), ("c05", 18)):
            d = load_explore(cid)
            self.assertEqual(d["chapter"], cid)
            self.assertEqual(d["voice"], "vi-VN-HoaiMyNeural")
            self.assertRegex(d["rate"], r"^[+-]\d+%$")
            ids = [s["id"] for s in d["scenes"]]
            self.assertEqual(len(ids), n)
            self.assertEqual(ids, [i for i in EXPLORE_BEATS if i.startswith(cid)])  # file order = x1, x2, x3 per parent

    def test_33_scenes_93_beats_with_storyboard_counts(self):
        scenes = list(all_explores())
        self.assertEqual(len(scenes), 33)
        for _cid, s in scenes:
            self.assertEqual(len(s["beats"]), EXPLORE_BEATS[s["id"]], s["id"])
            self.assertEqual([b["id"] for b in s["beats"]], [f"b{i}" for i in range(1, len(s["beats"]) + 1)], s["id"])
        self.assertEqual(sum(1 for _ in all_explore_beats()), 93)

    def test_parents_exist_and_ids_follow_parent(self):
        parents = main_scene_beats()
        seen = {}
        for cid, s in all_explores():
            self.assertIn(s["parent"], parents, f"{s['id']}: parent scene does not exist")
            self.assertTrue(s["parent"].startswith(cid), s["id"])
            self.assertRegex(s["id"], r"^c\d\ds\d\dx[123]$")
            self.assertTrue(s["id"].startswith(s["parent"] + "x"), f"{s['id']} must be <parent>x<n>")
            seen.setdefault(s["parent"], []).append(s["id"])
        self.assertEqual(set(seen), set(p for p in parents if p[:3] in ("c01", "c05")))  # all 11 parents
        for p, kids in seen.items():
            self.assertEqual(kids, [f"{p}x{i}" for i in (1, 2, 3)], p)

    def test_title_icon_target_and_cards_fields(self):
        cards = {c["id"] for c in load_cards()["cards"]}
        for _cid, s in all_explores():
            self.assertTrue(s["title"].strip() and not s["title"].endswith("."), s["id"])
            self.assertTrue(s["icon"].strip(), s["id"])
            self.assertRegex(s["target"], r"^[a-z][a-z0-9_]*$", s["id"])
            self.assertEqual(s["cards"], EXPLORE_CARDS[s["id"]], s["id"])
            for c in s["cards"]:
                self.assertIn(c, cards, f"{s['id']}: unknown card {c}")

    def test_explore_only_cards_are_awarded_by_their_explore(self):
        by_id = {c["id"]: c for c in load_cards()["cards"]}
        for card, scene in EXPLORE_ONLY_CARDS.items():
            self.assertEqual(by_id[card]["unlock"]["scene"], scene)
            self.assertIn(card, next(s for _c, s in all_explores() if s["id"] == scene)["cards"])

    def test_text_say_and_digits(self):
        for _cid, s, b in all_explore_beats():
            key = f"{s['id']}-{b['id']}"
            self.assertTrue(b["text"].strip(), key)
            if re.search(r"\d", b["text"]):
                self.assertTrue(b.get("say", "").strip(), f"{key}: text has digits but no 'say'")
            if "say" in b:
                self.assertFalse(re.search(r"\d", b["say"]), f"{key}: 'say' still has digits")
                n1 = len(re.split(r"(?<=[.!?…])\s+", b["text"]))
                n2 = len(re.split(r"(?<=[.!?…])\s+", b["say"]))
                self.assertEqual(n1, n2, f"{key}: sentence count differs between text and say")

    def test_kid_friendly_length_and_sentences(self):
        for _cid, s, b in all_explore_beats():
            key = f"{s['id']}-{b['id']}"
            words = len(b["text"].split())
            self.assertTrue(25 <= words <= 62, f"{key}: {words} words")
            for sent in re.split(r"(?<=[.!?…])\s+", b["text"]):
                self.assertLessEqual(len(sent.split()), 22, f"{key}: long sentence: {sent}")

    def test_exactly_one_wow_fact_per_explore(self):
        for _cid, s in all_explores():
            n = sum(b["text"].count("Em có biết không?") for b in s["beats"])
            self.assertEqual(n, 1, f"{s['id']}: {n} wow-facts")

    def test_reveal_beats_invite_the_action_first(self):
        for sid, bid in REVEAL_BEATS:
            s = next(x for _c, x in all_explores() if x["id"] == sid)
            first = re.split(r"(?<=[.!?…])\s+", next(b for b in s["beats"] if b["id"] == bid)["text"])[0]
            self.assertRegex(first, r"^Em hãy .+ nào!$", f"{sid}-{bid}: first sentence must invite the action")

    def test_no_ascii_quotes_markup_or_gore(self):
        for _cid, s, b in all_explore_beats():
            key = f"{s['id']}-{b['id']}"
            self.assertNotIn('"', b["text"], key)
            self.assertNotRegex(b["text"], r"[<>*_#]", key)
            self.assertNotRegex(b["text"].lower(),
                                r"máu me|chảy máu|đẫm máu|xé xác|giết|thịt sống|vết thương|xác chết|\bchết\b|đau đớn|bị thương", key)

    def test_valid_utf8_with_diacritics(self):
        for cid in ("c01", "c05"):
            raw = (EXPLORE_DIR / f"{cid}.json").read_bytes().decode("utf-8")
            self.assertRegex(raw, "[ạảãàáâậầấẩẫăặằắẳẵ]")
            self.assertNotIn("�", raw)

    def test_respellings_are_consistent_with_the_main_chapters(self):
        table = {**RESPELL, **EXPLORE_RESPELL}
        for _cid, s, b in all_explore_beats():
            key = f"{s['id']}-{b['id']}"
            spoken = b.get("say", b["text"])
            for term, resp in table.items():
                pat = r"(?<![\w-])" + re.escape(term) + r"(?![\w-])"
                if re.search(pat, b["text"]):
                    self.assertIn(resp, spoken, f"{key}: '{term}' must be spoken as '{resp}'")
                    self.assertNotRegex(spoken, pat, f"{key}: raw '{term}' left in 'say'")

    def test_units_and_symbols_are_spoken_out(self):
        for _cid, s, b in all_explore_beats():
            key = f"{s['id']}-{b['id']}"
            spoken = b.get("say", b["text"])
            for sym, word in UNIT_WORDS.items():
                pat = r"\d\s?" + re.escape(sym) + r"(?!\w)"
                if re.search(pat, b["text"]):
                    self.assertNotRegex(spoken, pat, key)
                    self.assertIn(word, spoken, key)


class ExploreFactGuardRails(unittest.TestCase):
    """Storyboard section 2: hedged science, no myths, nothing the parent narration contradicts."""

    def text(self, eid):
        s = next(x for _c, x in all_explores() if x["id"] == eid)
        return " ".join(b["text"] for b in s["beats"])

    def test_big_bang_has_no_centre_and_is_not_an_explosion_in_space(self):
        t = self.text("c01s01x1")
        self.assertIn("Vụ Nổ Lớn xảy ra ở khắp mọi nơi cùng một lúc", t)
        self.assertIn("không có tâm", t)
        self.assertNotRegex(t, r"nổ (tung )?(trong|giữa) (không gian|vũ trụ)")
        self.assertIn("1929", t)

    def test_temperatures_and_calendar(self):
        t = self.text("c01s01x2")
        for needle in ("100 độ C", "250 độ C", "1.100 độ C", "5.500 độ C", "15 triệu độ C", "10 tỷ độ C", "âm 270 độ C"):
            self.assertIn(needle, t)
        t = self.text("c01s01x3")
        for needle in ("38 triệu năm", "tháng 9", "25 tháng 12", "30 tháng 12", "23 giờ 48 phút", "6 giây", "1/4 giây"):
            self.assertIn(needle, t)

    def test_helium_is_not_said_to_come_from_the_big_bang_balloon(self):
        t = self.text("c01s02x3")
        self.assertIn("1868", t)
        self.assertIn("1895", t)
        self.assertNotIn("Vụ Nổ Lớn", t)

    def test_cmb_story_details(self):
        t = self.text("c01s02x2")
        self.assertIn("bồ câu", t)
        self.assertIn("Nobel năm 1978", t)
        self.assertIn("COBE", t)
        self.assertIn("Planck", t)

    def test_webb_has_not_photographed_the_first_stars(self):
        t = self.text("c01s03x3")
        self.assertIn("vẫn đang tìm", t)
        self.assertIn("25 tháng 12 năm 2021", t)
        self.assertIn("6,5 mét", t)
        self.assertNotRegex(t, r"(đã|vừa) (chụp|thấy) được những ngôi sao đầu tiên")

    def test_sun_and_star_numbers(self):
        t = self.text("c01s03x1")
        for needle in ("109 lần", "1,3 triệu", "3.000 độ C", "5.500 độ C", "10.000 độ C", "10 tỷ năm", "hàng nghìn tỷ năm"):
            self.assertIn(needle, t)
        t = self.text("c01s03x2")
        for needle in ("600 triệu tấn", "8 phút 20 giây", "4,6 tỷ", "5 tỷ năm", "ước tính"):
            self.assertIn(needle, t)

    def test_milky_way_andromeda_hubble(self):
        t = self.text("c01s04x1")
        for needle in ("100.000 năm", "230 triệu năm", "4 triệu Mặt Trời", "Chức Nữ", "Ngưu Lang", "ngâu", "Theo truyện xưa"):
            self.assertIn(needle, t)
        t = self.text("c01s04x2")
        self.assertIn("2,5 triệu năm ánh sáng", t)
        self.assertIn("các nhà khoa học vẫn đang tính lại", t)   # no sure collision date
        self.assertIn("vài tỷ năm", t)
        t = self.text("c01s04x3")
        for needle in ("1990", "95 phút", "1993", "1995", "10 ngày", "10.000 thiên hà", "có thể còn nhiều hơn"):
            self.assertIn(needle, t)

    def test_supernova_neutron_star_and_body(self):
        t = self.text("c01s05x1")
        for needle in ("1054", "23 ngày", "30 vòng", "100.000 năm", "an toàn"):
            self.assertIn(needle, t)
        t = self.text("c01s05x2")
        self.assertIn("20 km", t)
        self.assertIn("2017", t)
        self.assertIn("có thể tạo ra lượng vàng nặng hơn cả Trái Đất", t)   # hedged
        t = self.text("c01s05x3")
        for needle in ("65%", "18%", "10%", "3%", "1,5%", "4 gam sắt", "13,8 tỷ năm", "già hơn cả Trái Đất"):
            self.assertIn(needle, t)

    def test_herrerasaurus_and_eoraptor(self):
        t = self.text("c05s01x1")
        for needle in ("1959", "231 triệu năm", "4 mét", "1991", "Victorino Herrera"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"Herrerasaurus (là|cũng là) Eoraptor|cỡ (con )?chó")

    def test_coelophysis_hedged_and_not_cannibal(self):
        t = self.text("c05s01x2")
        self.assertIn("1947", t)
        self.assertIn("có thể một trận lũ", t)
        self.assertIn("1998", t)
        self.assertNotRegex(t, r"đồng loại|ăn thịt nhau")

    def test_pangea_evidence_and_future_is_a_maybe(self):
        t = self.text("c05s01x3")
        for needle in ("1912", "Wegener", "Mesosaurus", "2 đến 3 cm", "móng tay", "Biết đâu"):
            self.assertIn(needle, t)

    def test_jurassic_giants(self):
        t = self.text("c05s02x1")
        self.assertIn("13 mét", t)
        self.assertIn("5,5 mét", t)
        self.assertIn("họ hàng của nó", t)          # the 13-vertebra neck belongs to relatives
        self.assertNotRegex(t, r"bơi|dưới nước|to nhất")
        t = self.text("c05s02x2")
        for needle in ("17 tấm xương", "60 cm", "thagomizer", "1982", "có lẽ", "Allosaurus"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"bộ não thứ hai|não thứ hai")
        t = self.text("c05s02x3")
        for needle in ("Utah", "12.000", "46", "8,5 mét", "2 tấn", "răng cưa"):
            self.assertIn(needle, t)

    def test_sky_and_sea(self):
        t = self.text("c05s03x1")
        for needle in ("cánh không răng", "10 đến 11 mét", "không phải khủng long", "không phải tổ tiên của loài chim"):
            self.assertIn(needle, t)
        t = self.text("c05s03x2")
        for needle in ("Mary Anning", "1811", "12 tuổi", "cùng anh trai", "đĩa ăn cơm", "số loài họ hàng", "1823"):
            self.assertIn(needle, t)
        t = self.text("c05s03x3")
        for needle in ("Maastricht", "Mosasaurus", "không phải khủng long", "có lẽ có vây"):
            self.assertIn(needle, t)

    def test_trex_sue_arms_and_triceratops(self):
        t = self.text("c05s04x1")
        for needle in ("1990", "90%", "12,3 mét", "28 năm", "Chicago"):
            self.assertIn(needle, t)
        t = self.text("c05s04x2")
        for needle in ("chưa ai biết chắc", "200 kg", "2 kg", "có thể có lớp lông tơ"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"vô dụng|đứng yên|không nhìn thấy")
        t = self.text("c05s04x3")
        for needle in ("1887", "800 chiếc răng", "có thể", "T-rex"):
            self.assertIn(needle, t)

    def test_feathers_archaeopteryx_oviraptor(self):
        t = self.text("c05s05x1")
        for needle in ("1996", "nâu cam", "đuôi sọc", "Microraptor", "Yutyrannus", "có lẽ"):
            self.assertIn(needle, t)
        t = self.text("c05s05x2")
        for needle in ("1861", "một trong những loài giống chim cổ nhất", "một chục bộ xương", "Người ta kể"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"tổ tiên (trực tiếp )?của (mọi|tất cả) (loài )?chim")
        t = self.text("c05s05x3")
        for needle in ("1923", "1924", "Citipati", "họ hàng của Oviraptor", "kẻ trộm trứng"):
            self.assertIn(needle, t)

    def test_extinction_detective_survivors_and_reassurance(self):
        t = self.text("c05s06x1")
        for needle in ("Gubbio", "1980", "iridi", "180 km", "2016", "Alvarez"):
            self.assertIn(needle, t)
        t = self.text("c05s06x2")
        self.assertIn("Hầu như không con vật nào trên cạn to hơn một con chó", t)
        self.assertIn("cá sấu", t)
        t = self.text("c05s06x3")
        for needle in ("10 km", "8,8 km", "20 km mỗi giây", "1 phút", "2022", "DART"):
            self.assertIn(needle, t)
        self.assertIn("Hiện chưa thấy thiên thạch lớn nào sắp đâm vào Trái Đất", t)
        self.assertNotRegex(t, r"phá (hủy|tan)|nổ tung")      # DART nudged the moonlet, it did not destroy it


class CardSchema(unittest.TestCase):
    KINDS = {"concept", "object", "event", "place", "dinosaur", "pterosaur", "marine", "bird", "mammal"}

    def cards(self):
        return load_cards()["cards"]

    def test_header_counts_and_unique_ids(self):
        d = load_cards()
        self.assertEqual(d["voice"], "vi-VN-HoaiMyNeural")
        self.assertRegex(d["rate"], r"^[+-]\d+%$")
        cards = d["cards"]
        self.assertEqual(len(cards), 30)
        self.assertEqual(len({c["id"] for c in cards}), 30)
        self.assertEqual(sum(1 for c in cards if c["chapter"] == "c01"), 10)
        self.assertEqual(sum(1 for c in cards if c["chapter"] == "c05"), 19)
        self.assertEqual(sum(1 for c in cards if c["chapter"] == "c11"), 1)      # pham_tuan, unlocked at c11s03-b5 (2026-10-16)
        self.assertEqual([c["chapter"] for c in cards], sorted(c["chapter"] for c in cards))  # c01 cards first

    def test_required_fields_and_values(self):
        for c in self.cards():
            self.assertRegex(c["id"], r"^[a-z][a-z0-9_]*$")
            self.assertIn(c["kind"], self.KINDS, c["id"])
            for f in ("name", "nick", "era", "where"):
                self.assertTrue(isinstance(c[f], str) and c[f].strip(), f"{c['id']}.{f}")
            self.assertEqual(len(c["facts"]), 3, c["id"])
            for f in c["facts"]:
                self.assertTrue(f.strip() and len(f.split()) <= 30, f"{c['id']}: {f}")
                self.assertNotIn('"', f)
            if c["kind"] in ("dinosaur", "pterosaur", "marine", "bird", "mammal"):
                self.assertTrue(c.get("diet", "").strip(), f"{c['id']}: living things need a diet")
                self.assertIn("size", c, c["id"])
            for k, v in c.get("size", {}).items():
                self.assertIn(k, {"lengthM", "heightM", "massKg", "wingspanM"}, c["id"])
                self.assertTrue(isinstance(v, (int, float)) and v > 0, f"{c['id']}.size.{k}")
        self.assertEqual(next(c for c in self.cards() if c["id"] == "pteranodon")["size"], {"wingspanM": 6})

    def test_say_is_read_aloud_text_without_digits(self):
        for c in self.cards():
            say = c["say"]
            self.assertTrue(say.strip(), c["id"])
            self.assertFalse(re.search(r"\d", say), f"{c['id']}: 'say' still has digits")
            self.assertTrue(25 <= len(say.split()) <= 95, f"{c['id']}: {len(say.split())} words")
            for term, resp in {**RESPELL, **EXPLORE_RESPELL}.items():
                pat = r"(?<![\w-])" + re.escape(term) + r"(?![\w-])"
                self.assertNotRegex(say, pat, f"{c['id']}: raw '{term}' left in 'say'")
            blob = " ".join([c["name"], c["nick"], c["era"], *c["facts"]])
            for term, resp in {**RESPELL, **EXPLORE_RESPELL}.items():
                if re.search(r"(?<![\w-])" + re.escape(term) + r"(?![\w-])", blob):
                    self.assertIn(resp, say, f"{c['id']}: '{term}' must be spoken as '{resp}'")

    def test_visuals(self):
        beats = main_scene_beats()
        for c in self.cards():
            v = c["visual"]
            self.assertIn(v["type"], ("image", "scene"), c["id"])
            if v["type"] == "image":
                self.assertRegex(v["asset"], r"^c(0[15]|11)/[a-z0-9_]+$", c["id"])
            else:
                self.assertIn(v["scene"], beats, c["id"])
                self.assertIn(v["beat"], beats[v["scene"]], f"{c['id']}: visual beat missing")
                self.assertTrue(isinstance(v["t"], (int, float)) and v["t"] >= 0, c["id"])

    def test_card_visual_assets_exist(self):
        # Needs Q3's new images (c01/jwst, c05/sinosauropteryx, c05/oviraptor, ...): red until they are delivered.
        for c in self.cards():
            v = c["visual"]
            if v["type"] == "image":
                hits = [p for ext in ("png", "jpg", "jpeg", "webp") if (p := IMG_DIR / f"{v['asset']}.{ext}").exists()]
                self.assertTrue(hits, f"{c['id']}: missing image assets/img/{v['asset']}.(png|jpg)")

    def test_unlock_points_at_a_real_scene_and_beat(self):
        beats = main_scene_beats()
        explore = {s["id"]: [b["id"] for b in s["beats"]] for _c, s in all_explores()}
        for c in self.cards():
            u = c["unlock"]
            table = beats if u["scene"] in beats else explore
            self.assertIn(u["scene"], table, f"{c['id']}: unlock scene does not exist")
            self.assertIn(u["beat"], table[u["scene"]], f"{c['id']}: unlock beat does not exist")
            self.assertTrue(u["scene"].startswith(c["chapter"]), c["id"])
        for card, scene in EXPLORE_ONLY_CARDS.items():
            self.assertEqual(next(c for c in self.cards() if c["id"] == card)["unlock"]["scene"], scene)

    def test_every_card_can_be_collected_from_a_main_beat_or_an_explore(self):
        awarded = {c for _cid, s in all_explores() for c in s["cards"]}
        for c in self.cards():
            self.assertTrue(c["unlock"]["scene"] in main_scene_beats() or c["id"] in awarded, c["id"])
            if c["unlock"]["scene"] not in main_scene_beats():
                self.assertIn(c["id"], next(s for _x, s in all_explores() if s["id"] == c["unlock"]["scene"])["cards"])

    def test_fact_pins(self):
        by = {c["id"]: c for c in self.cards()}
        self.assertIn("không phải khủng long", " ".join(by["pteranodon"]["facts"]))
        self.assertIn("không phải khủng long", " ".join(by["mosasaurus"]["facts"]))
        self.assertEqual(by["trex"]["size"]["lengthM"], 12)
        self.assertEqual(by["herrerasaurus"]["name"], "Herrerasaurus")
        self.assertIn("Khoảng 3/4", " ".join(by["first_atoms"]["facts"]))
        self.assertIn("giãn nở", " ".join(by["big_bang"]["facts"]))
        self.assertIn("Không phải quả bom nổ", by["big_bang"]["facts"][0])
        self.assertNotRegex(" ".join(by["stegosaurus"]["facts"]), r"thủng|đâm|thương")
        self.assertNotRegex(" ".join(" ".join(c["facts"]) for c in self.cards()).lower(),
                            r"máu me|chảy máu|đẫm máu|xé xác|giết|vết thương|xác chết|\bchết\b")


class ManifestMatchesExploreAndCards(unittest.TestCase):
    @unittest.skipUnless(MANIFEST.exists(), "chua tao audio (chay tools/make_voice.py)")
    def test_every_explore_beat_and_card_has_a_fresh_mp3(self):
        m = json.loads(MANIFEST.read_text(encoding="utf-8"))
        for cid in ("c01", "c05"):
            for it in mv.plan_chapter(load_explore(cid), cid, "explore"):
                row = m.get(it["key"])
                self.assertIsNotNone(row, f"{it['key']} missing from manifest")
                self.assertEqual(row["hash"], it["hash"], f"{it['key']}: explore text changed, rerun make_voice")
                self.assertTrue((MANIFEST.parent / row["file"]).exists(), it["key"])
                self.assertTrue(4 <= row["duration"] <= 45, f"{it['key']}: {row['duration']}s")
        cards_dir = ROOT / "assets" / "audio" / "cards"
        for it in mv.plan_cards(load_cards(), str(CARDS_FILE), cards_dir, MANIFEST.parent):
            row = m.get(it["key"])
            self.assertIsNotNone(row, f"{it['key']} missing from manifest")
            self.assertEqual(row["hash"], it["hash"], f"{it['key']}: card text changed, rerun make_voice")
            self.assertEqual(row["file"], f"../cards/{it['file']}")
            self.assertTrue((MANIFEST.parent / row["file"]).resolve().exists(), it["key"])
            self.assertTrue((cards_dir / it["file"]).exists(), it["key"])
            self.assertTrue(8 <= row["duration"] <= 60, f"{it['key']}: {row['duration']}s")


def split_sentences_py(text):
    """Python mirror of js/core/narrator.js splitSentences (same mask trick, same regex)."""
    mask = ""
    s = re.sub(r"(\d)\.(?=\d)", lambda m: m.group(1) + mask, str(text or "").strip())
    if not s:
        return []
    parts = re.findall(r"[^.!?…]+(?:[.!?…]+[\"”»')\]]*|$)\s*", s) or [s]
    return [p.replace(mask, ".").strip() for p in parts if p.strip()]


class SubtitleSplitter(unittest.TestCase):
    """Subtitle sentence splitter must never cut a number at its thousands dot (review iter3 M1)."""

    def test_thousands_dot_is_kept(self):
        self.assertEqual(split_sentences_py("Mặt Trời nóng khoảng 5.500 độ C. Rất nóng!"),
                         ["Mặt Trời nóng khoảng 5.500 độ C.", "Rất nóng!"])
        self.assertEqual(split_sentences_py("Hơn 380.000 năm. Rồi nữa."), ["Hơn 380.000 năm.", "Rồi nữa."])

    def test_no_piece_starts_with_a_digit_in_any_beat(self):
        texts = [b["text"] for _, _, b in all_beats()]
        texts += [b["text"] for _, _, b in all_explore_beats()]
        for t in texts:
            for piece in split_sentences_py(t)[1:]:
                self.assertFalse(piece[0].isdigit(), f"split piece starts with a digit: {piece!r} in {t!r}")
            self.assertEqual(" ".join(split_sentences_py(t)).replace("  ", " "), " ".join(t.split()))

    def test_js_source_masks_digit_dots(self):
        src = (ROOT / "js" / "core" / "narrator.js").read_text(encoding="utf-8")
        self.assertIn("(\d)\.(?=\d)", src)
        self.assertNotIn("(?<=", src, "no regex lookbehind (Safari < 16.4)")


# =====================================================================================
# Iteration 4: chapters 6, 10, 11 (main scenes). Contract: docs/superpowers/specs/2026-10-13-iter4-storyboard.md
# (section 4 wow beats, section 5 fact guard-rails, section 7 child-safety word list) and the iteration-4 design
# (war rules). Generic schema/length/say/respelling/manifest tests above already cover these chapters via EXPECT.
# =====================================================================================
ITER4_CHAPTERS = ("c06", "c10", "c11")
# the one beat per scene that carries "Em có biết không?" (storyboard section 4)
ITER4_WOW_BEATS = {
    "c06s01": "b4", "c06s02": "b4", "c06s03": "b5",
    "c10s01": "b2", "c10s02": "b3", "c10s03": "b2", "c10s04": "b2", "c10s05": "b4",
    "c11s01": "b4", "c11s02": "b2", "c11s03": "b4", "c11s04": "b4",
}
# storyboard section 7: banned in the narration of the two child-sensitive scenes (whole words / phrases)
SENSITIVE_BANNED = [
    "chết", "giết", "máu", "bị thương", "xác", "bom", "súng", "bắn", "xe tăng", "nguyên tử", "tử trận", "chém",
    "đâm", "thương vong", "phát xít", "Hitler", "diệt chủng", "triệu người", "hy sinh", "thảm sát",
    "xác chết", "đạn", "pháo", "tù binh", "đẫm máu", "máu me",
]
C11S02_ALLOWED_SENTENCE = "Rất, rất nhiều người đã mất và nhiều gia đình phải xa nhau."


def scene_of(sid):
    return next(x for x in load(sid[:3])["scenes"] if x["id"] == sid)


def scene_text(sid):
    return " ".join(b["text"] for b in scene_of(sid)["beats"])


def has_word(pattern, text):
    """Whole-word search that works for Vietnamese (letters with diacritics are \\w)."""
    return re.search(r"(?<![\w-])" + pattern + r"(?![\w-])", text, flags=re.IGNORECASE)


class Iter4Structure(unittest.TestCase):
    def test_70_beats_in_12_scenes(self):
        scenes = [s for cid in ITER4_CHAPTERS for s in load(cid)["scenes"]]
        self.assertEqual(len(scenes), 12)
        self.assertEqual(sum(len(s["beats"]) for s in scenes), 70)   # 58 story beats + 12 recap beats (rule B)
        self.assertEqual(sorted(ITER4_WOW_BEATS), sorted(s["id"] for s in scenes))

    def test_wow_fact_sits_in_the_storyboard_beat(self):
        for sid, bid in ITER4_WOW_BEATS.items():
            beat = next(b for b in scene_of(sid)["beats"] if b["id"] == bid)
            self.assertEqual(beat["text"].count("Em có biết không?"), 1, f"{sid}-{bid}")
            others = [b["id"] for b in scene_of(sid)["beats"] if b["id"] != bid and "Em có biết không?" in b["text"]]
            self.assertEqual(others, [], f"{sid}: wow-fact must only be in {bid}")

    def test_every_scene_ends_on_a_teaser_or_closing_cheer(self):
        for cid in ITER4_CHAPTERS:
            for s in load(cid)["scenes"]:
                last = s["beats"][-1]["text"].strip()
                self.assertRegex(last, r"[?!]$", f"{s['id']}: the recap beat should end with a teaser (? or !)")

    def test_chapter_headers_match_the_registry(self):
        reg = (ROOT / "js" / "content" / "chapters.js").read_text(encoding="utf-8")
        for cid in ITER4_CHAPTERS:
            d = load(cid)
            self.assertIn(f"title: '{d['title']}', era: '{d['era']}'", reg, cid)

    def test_say_numbers_are_spoken_as_years_in_words(self):
        # the user rule: years in words ("năm một nghìn chín trăm linh ba")
        self.assertIn("năm một nghìn chín trăm linh ba", scene_of("c11s01")["beats"][2]["say"])
        self.assertIn("Năm một nghìn bốn trăm chín mươi hai", scene_of("c10s03")["beats"][2]["say"])
        self.assertIn("mười ba phẩy tám tỷ năm", scene_of("c11s04")["beats"][4]["say"])
        self.assertIn("Chữ vê kép", scene_of("c10s04")["beats"][1]["say"])   # the letter W on the bulb


class Iter4ChildSafety(unittest.TestCase):
    """War rules of the iteration-4 design + storyboard section 7. Hard rules."""

    def test_sensitive_scenes_have_none_of_the_banned_words(self):
        for sid in ("c10s02", "c11s02"):
            for b in scene_of(sid)["beats"]:
                for w in SENSITIVE_BANNED:
                    self.assertFalse(has_word(re.escape(w), b["text"]), f"{sid}-{b['id']}: banned word '{w}'")
                    self.assertFalse(has_word(re.escape(w), b.get("say", "")), f"{sid}-{b['id']}: banned word '{w}' in say")

    def test_c11s02_title_and_era_are_clean(self):
        s = scene_of("c11s02")
        for w in SENSITIVE_BANNED:
            self.assertFalse(has_word(re.escape(w), s["title"] + " " + s["era"]), w)

    def test_c11s02_is_calm_no_graphic_verbs_no_sides_named(self):
        t = scene_text("c11s02")
        self.assertNotRegex(t.lower(), r"gầm|nổ|ầm|rầm|lửa|cháy|khói|máy bay|tấn công|tiêu diệt|kẻ xấu|phe ác|ác độc")
        self.assertNotRegex(t, r"\b(Đức|Nhật|Mỹ|Anh|Pháp|Nga|Liên Xô|Đồng Minh)\b")   # no side, no country names
        self.assertLessEqual(t.count("!"), 2, "c11s02 should be calm: at most two exclamation marks")

    def test_c11s02_loss_is_stated_once_with_the_allowed_sentence_only(self):
        t = scene_text("c11s02")
        self.assertEqual(t.count(C11S02_ALLOWED_SENTENCE), 1)
        self.assertEqual(len(re.findall(r"(?<![\w-])mất(?![\w-])", t)), 1)
        b3 = scene_of("c11s02")["beats"][2]["text"]
        self.assertIn(C11S02_ALLOWED_SENTENCE, b3)
        self.assertIn("Thế chiến thứ hai", b3)

    def test_c11s02_numbers_are_dates_and_193_only_no_casualty_figures(self):
        allowed = {"100", "1914", "1918", "1939", "1945", "20", "193"}
        nums = set(re.findall(r"\d+(?:[.,]\d+)*", scene_text("c11s02")))
        self.assertEqual(nums - allowed, set(), "c11s02 may only carry years, '100 năm', '20 năm' and '193 nước'")
        self.assertNotRegex(scene_text("c11s02").lower(), r"hàng (triệu|nghìn|trăm nghìn)")

    def test_c11s02_hopeful_ending_and_christmas_truce_is_hedged(self):
        t = scene_text("c11s02")
        for needle in ("bồ câu", "Liên Hợp Quốc", "hòa bình", "nói chuyện", "193 nước", "chuông"):
            self.assertIn(needle, t)
        self.assertIn("Đêm Giáng sinh năm 1914, ở nhiều nơi", t)      # hedged "ở nhiều nơi"
        self.assertNotRegex(t, r"bóng đá|đá bóng")                      # football match is not stated as fact
        b1 = scene_of("c11s02")["beats"][0]["text"]
        self.assertIn("hai phe", b1)
        self.assertNotRegex(b1, r"phe (xấu|ác)|kẻ (xấu|thù)|địch")      # neither side is bad
        self.assertRegex(scene_of("c11s02")["beats"][4]["text"], r"nói chuyện")

    def test_c11s02_does_not_touch_modern_vietnamese_history(self):
        self.assertNotRegex(scene_text("c11s02"), r"Việt Nam|Hà Nội|Sài Gòn|Điện Biên|1858")

    def test_c10s02_is_castle_life_and_sport_never_a_fight(self):
        t = scene_text("c10s02")
        self.assertNotRegex(t.lower(), r"đánh nhau|giao chiến|cung tên|dầu sôi|ngục|trận đánh|kẻ thù|chiến thắng|chiến bại|thua cuộc")
        self.assertNotRegex(t, r"mất|đau|ngã|rơi ngựa")                  # no falls, nothing lost
        b4 = scene_of("c10s02")["beats"][3]["text"]
        self.assertIn("chiếc vòng", b4)                                   # ring-tilting, not a joust
        self.assertNotRegex(b4, r"đối đầu|húc|lao vào nhau|hai hiệp sĩ")
        b5 = scene_of("c10s02")["beats"][4]["text"]
        self.assertIn("máy ném đá", b5)
        self.assertIn("tường vẫn vững", b5)
        self.assertNotRegex(b5, r"người (chết|ngã|chạy)|lính|quân|cháy|lửa")  # siege shows a machine and a wall only
        self.assertIn("bình yên", b5)                                     # ends peaceful today

    def test_no_war_or_weapon_talk_in_other_new_scenes(self):
        for sid in ITER4_WOW_BEATS:
            if sid in ("c10s02", "c11s02"):
                continue
            self.assertNotRegex(scene_text(sid).lower(), r"giết|máu|chém|súng|\bbom\b|đạn|xe tăng|tử trận|thương vong|chiến tranh", sid)

    def test_c11s03_has_no_rocket_origin_or_hoax_talk(self):
        t = scene_text("c11s03")
        self.assertNotRegex(t.lower(), r"chiến tranh lạnh|giả mạo|dàn dựng|lá cờ (bay|tung)|laika|chú chó")


class Iter4FactGuardRails(unittest.TestCase):
    """Storyboard section 5, chapter by chapter. Hedged science, no myths, nothing a parent could correct."""

    def text(self, sid):
        return scene_text(sid)

    # ---- chapter 6 ----
    def test_c06s01_mammals_lived_beside_dinosaurs_and_eohippus_is_fox_sized(self):
        t = self.text("c06s01")
        self.assertIn("66 triệu năm", t)
        self.assertIn("Chúng đã sống cạnh khủng long từ lâu", t)
        self.assertNotRegex(t, r"thú (xuất hiện|ra đời) sau")
        self.assertIn("Các nhà khoa học cho rằng chúng lớn lên khá nhanh", t)           # size growth: hedged
        for needle in ("to cỡ con mèo", "to cỡ con chó lớn", "to cỡ con bò", "ngựa bình minh", "to cỡ con cáo", "4 ngón"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"Hyracotherium|đồng cỏ|thảo nguyên")                    # no grasslands yet
        self.assertIn("họ hàng rất xa", t)                                              # primates: distant relatives
        self.assertIn("Các nhà khoa học cho rằng rừng xanh", t)                         # warm forests: hedged

    def test_c06s01_gastornis_is_flightless_about_2_m_and_not_shown_hunting(self):
        b5 = scene_of("c06s01")["beats"][4]["text"]
        self.assertIn("cao khoảng 2 mét", b5)
        self.assertIn("không biết bay", b5)
        self.assertIn("nhiều nhà khoa học cho rằng nó ăn hạt và quả", b5)               # diet hedged both ways
        self.assertIn("Người ta từng nghĩ nó đi săn", b5)
        self.assertNotRegex(b5, r"chim khủng bố|đuổi|ăn thịt|bắt (được )?(con )?ngựa|Eohippus")

    def test_c06s02_whale_story_and_whales_are_not_fish(self):
        t = self.text("c06s02")
        for needle in ("Pakistan", "50 triệu năm", "xương tai", "49 triệu năm", "cá voi biết đi", "15 đến 18 mét",
                       "40 triệu năm", "chân sau", "Lỗ mũi", "đỉnh đầu", "hà mã", "30 mét"):
            self.assertIn(needle, t)
        self.assertIn("Họ hàng gần nhất còn sống của cá voi là con hà mã", t)           # relative, not ancestor
        self.assertNotRegex(t, r"hà mã (là )?(tổ tiên|ông bà)|tổ tiên (của )?(loài )?hà mã")
        self.assertIn("Cá voi không phải là cá", t)
        self.assertIn("cho con bú sữa", t)
        self.assertNotRegex(t, r"phun nước|vòi nước")                                   # a spout is breath, never "phun nước"
        self.assertIn("lớn nhất mà người ta từng biết", t)                              # hedged superlative
        self.assertNotRegex(t, r"chắc chắn|Pakicetus là cá voi")
        self.assertIn("Chuyện gì sẽ đến nhỉ?", scene_of("c06s02")["beats"][5]["text"])   # the teaser lives in the recap beat

    def test_c06s03_ice_age_mammoths_smilodon_and_the_pyramid(self):
        t = self.text("c06s03")
        for needle in ("kỷ băng hà", "3 km", "nhiều lần", "biển hạ thấp", "11.700 năm", "Vran-ghen", "4.000 năm",
                       "kim tự tháp Ai Cập", "bút chì", "không phải hổ thật", "lông xoăn", "tê giác lông dày", "châu Mỹ"):
            self.assertIn(needle, t)
        self.assertIn("các nhà khoa học còn tìm hiểu vì sao", t)                        # extinction cause: still studied
        self.assertNotRegex(t, r"cả Trái Đất (bị )?(đóng|hóa) băng|Trái Đất (đóng|hóa) băng")
        self.assertNotRegex(t, r"tổ tiên (của )?(loài )?voi|mastodon|vì con người")
        b3 = scene_of("c06s03")["beats"][2]["text"]
        self.assertNotRegex(b3, r"săn|đuổi|rình|vồ|cắn|ăn thịt")                        # Smilodon yawns, never stalks
        self.assertIn("ngáp", b3)
        b4 = scene_of("c06s03")["beats"][3]["text"]
        self.assertIn("Có nơi", b4)                                                    # mammoth-bone huts: hedged
        self.assertNotRegex(b4, r"săn|giáo|giết|mũi tên|máu")                           # people never hunt on screen
        self.assertNotRegex(scene_of("c06s03")["beats"][1]["text"], r"hổ|Smilodon|lười")  # never on the same steppe

    # ---- chapter 10 ----
    def test_c10s01_silk_road_is_a_network_and_camel_humps_are_fat(self):
        t = self.text("c10s01")
        for needle in ("2.000 năm", "mạng lưới", "6.000 km", "150 năm", "Con đường tơ lụa", "mỡ", "Marco Polo", "24 năm",
                       "Theo cuốn sách kể lại", "tằm", "lá dâu", "hàng trăm mét", "giữ bí mật"):
            self.assertIn(needle, t)
        self.assertIn("không chứa nước đâu, mà chứa mỡ", t)
        self.assertNotRegex(t, r"bướu (chứa|đựng|trữ) nước|(trữ|chứa) nước trong bướu")
        self.assertNotRegex(t, r"Hốt Tất Liệt|Kublai|Mông Cổ|thuốc súng|mì ống|người châu Âu đầu tiên")
        self.assertIn("chuyền tay", t)                                                  # goods passed hand to hand

    def test_c10s02_castle_facts(self):
        t = self.text("c10s02")
        for needle in ("1.000 năm", "hào nước", "cầu", "20 kg", "gần bằng em", "tự leo lên ngựa", "7 tuổi", "thường", "máy ném đá",
                       "vẫn còn đến hôm nay"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"tuổi em|bằng em đấy")                                 # rule C: the story never states the viewer's age
        self.assertNotRegex(t, r"cần cẩu|ròng rọc|Arthur|Trái Đất (phẳng|bẹt)")        # crane / Arthur / flat-Earth myths
        self.assertNotRegex(t, r"thuốc súng|đại bác|hỏa pháo")                          # no gunpowder
        self.assertNotRegex(t, r"[Tt]rebuchet")                                         # foreign name left out on purpose

    def test_c10s03_voyages_are_hedged_and_not_discoveries_of_empty_land(self):
        t = self.text("c10s03")
        for needle in ("Trịnh Hòa", "1405", "bảy chuyến", "hàng trăm thuyền", "các nhà sử học còn tranh luận", "hươu cao cổ",
                       "kỳ lân", "Cô-lôm-bô", "1492", "ba con tàu", "người ta đã sống từ rất lâu", "tưởng mình đã tới châu Á",
                       "Ma-gien-lăng", "1519", "năm chiếc tàu", "Thái Bình Dương", "mất dọc đường", "En-ca-nô", "Victoria",
                       "1522", "vòng quanh Trái Đất"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"tìm ra (châu Mỹ|Tân Thế Giới)|khám phá ra châu Mỹ|vùng đất (hoang|trống)")
        self.assertNotRegex(t, r"chứng minh (rằng )?Trái Đất (hình )?(tròn|cầu)|Trái Đất không (còn )?phẳng")
        self.assertNotRegex(t, r"Champa|Đại Việt|thuộc địa|chinh phục|chiếm")
        b5 = scene_of("c10s03")["beats"][4]["text"]
        self.assertNotRegex(b5, r"chết|bị giết|thương|máu")                             # Magellan: no details
        self.assertNotRegex(t, r"chết|bị giết|thương|máu")
        self.assertRegex(scene_of("c10s03")["beats"][5]["text"], r"hơi nước!$")         # teaser sits in the recap beat

    def test_c10s04_watt_improved_not_invented_and_rocket_not_first(self):
        t = self.text("c10s04")
        self.assertIn("Ông James Watt không phát minh ra máy hơi nước, nhưng ông làm nó tốt hơn nhiều", t)
        for needle in ("bình ngưng", "ít than hơn", "oát", "300 năm", "pít-tông", "hầm mỏ", "Cách mạng công nghiệp",
                       "nước Anh", "1829", "gần 50 km/giờ", "nổi tiếng", "tia chớp"):
            self.assertIn(needle, t)
        b4 = scene_of("c10s04")["beats"][3]["text"]
        self.assertNotRegex(b4, r"đầu tiên")
        self.assertNotRegex(t, r"trẻ em|lao động trẻ|bóc lột")                          # no child-labour content

    def test_c10s05_electricity_stories_hedged_and_safety_warning(self):
        t = self.text("c10s05")
        self.assertIn("Người ta kể rằng, năm 1752", t)                                  # Franklin: hedged
        self.assertIn("Em đừng bao giờ thả diều khi trời giông hay gần dây điện", t)    # do-not-try warning
        for needle in ("nóng hơn cả bề mặt Mặt Trời", "cột thu lôi", "1800", "pin", "vôn", "Davy", "Swan", "1879",
                       "hàng nghìn thứ", "sợi tre", "1876", "một trong những người làm ra điện thoại", "Watson"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"(Edison|Ê-đi-xơn) (đã )?phát minh (ra )?(điện|bóng đèn)")
        self.assertNotRegex(t, r"Franklin (đã )?(tìm ra|phát minh ra) điện|sét đánh (trúng )?(vào )?(con )?diều")
        self.assertIn("bay như chim!", scene_of("c10s05")["beats"][5]["text"])           # hand-off to chapter 11 (recap beat)

    # ---- chapter 11 ----
    def test_c11s01_first_flight_numbers_and_no_icarus(self):
        t = self.text("c11s01")
        for needle in ("500 năm", "cừu", "vịt", "gà trống", "Cả ba đều trở lại mặt đất", "1783", "Wright", "Wilbur", "Orville",
                       "17 tháng 12 năm 1903", "Kitty Hawk", "12 giây", "37 mét", "60 mét", "gần một phút",
                       "có động cơ đầu tiên mà người ta điều khiển được", "1919", "2 giờ", "hơn một tháng"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"Icarus|Ic-a-rút|rơi xuống|ngã|tai nạn")
        self.assertNotRegex(t, r"Boeing|Airbus|Vietnam Airlines|[Jj]umbo")             # no airline / brand names
        self.assertIn("Chuyến bay đầu tiên còn ngắn hơn cả sải cánh", scene_of("c11s01")["beats"][3]["text"])

    def test_c11s03_space_and_moon_facts(self):
        t = self.text("c11s03")
        for needle in ("1957", "quả bóng bãi biển", "vệ tinh nhân tạo đầu tiên", "96 phút", "1961", "Gagarin",
                       "16 tháng 7 năm 1969", "Saturn V", "110 mét", "30 tầng", "Armstrong", "Aldrin", "Collins",
                       "20 tháng 7 năm 1969", "Đại Bàng", "một bước nhỏ của một người, một bước nhảy vọt của nhân loại",
                       "Collins ở lại trên quỹ đạo", "không có gió, cũng không có mưa", "chiếc gương", "laser", "1968",
                       "Apollo 8", "12 người"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"Laika|chú chó|con chó")                                # the dog did not come back
        self.assertNotRegex(t, r"Artemis")                                              # open questions stay out
        # decided 2026-10-16: Phạm Tuân (23/7/1980, Soyuz 37, Interkosmos) is in b5 (after Apollo) and in the recap
        b5t = scene_of("c11s03")["beats"][4]
        for needle in ("Năm 1980", "chú Phạm Tuân", "tàu Soyuz 37", "người Việt Nam và người châu Á đầu tiên bay vào vũ trụ"):
            self.assertIn(needle, b5t["text"])
        self.assertIn("Xô-yút ba mươi bảy", b5t["say"])
        self.assertIn("một nghìn chín trăm tám mươi", b5t["say"])
        self.assertTrue(b5t["text"].index("Apollo 8") < b5t["text"].index("Phạm Tuân"))   # Apollo first, then 1980
        self.assertIn("Phạm Tuân", scene_of("c11s03")["beats"][5]["text"])
        b5 = scene_of("c11s03")["beats"][4]["text"]
        self.assertIn("Apollo 8", b5)                                                   # Earthrise is Apollo 8, not 11
        self.assertNotIn("Apollo 11", t)
        self.assertNotRegex(b5, r"nhỉ\?$")                                              # the teaser moved to the recap
        self.assertRegex(scene_of("c11s03")["beats"][5]["text"], r"nhỉ\?$")
        # landing date only for the landing, launch date only for the launch
        b2, b3 = (scene_of("c11s03")["beats"][i]["text"] for i in (1, 2))
        self.assertIn("16 tháng 7", b2)
        self.assertIn("20 tháng 7", b3)
        self.assertNotIn("21 tháng 7", t)

    def test_c11s04_computers_internet_and_the_closing_recap(self):
        t = self.text("c11s04")
        for needle in ("ENIAC", "một trong những máy tính điện tử đầu tiên", "27 tấn", "5 con voi", "Sáu người phụ nữ",
                       "bóng bán dẫn", "1947", "Internet", "Hầu hết", "cáp", "1989", "Tim Berners-Lee", "miễn phí",
                       "hàng triệu lần", "bố mẹ"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"ENIAC là (chiếc )?máy tính (điện tử )?đầu tiên")
        self.assertNotRegex(t, r"Google|Facebook|YouTube|Apple|Microsoft|Windows|iPad|Samsung")   # no brands
        b5 = scene_of("c11s04")["beats"][4]["text"]
        for needle in ("13,8 tỷ năm", "Vụ Nổ Lớn", "Không gian giãn ra", "voi ma mút"):
            self.assertIn(needle, b5)
        self.assertNotIn("Chương tiếp theo", b5)                                        # the goodbye belongs to the recap beat
        b6 = scene_of("c11s04")["beats"][5]["text"]
        for needle in ("Cảm ơn em đã đi cùng ta", "Chương tiếp theo là của em!"):
            self.assertIn(needle, b6)
        self.assertNotRegex(b5, r"nổ tung|quả bom")                                     # Big Bang wording stays as in chapter 1


class Iter4Voices(unittest.TestCase):
    """The mp3 for every new beat exists, is fresh and has a sensible length (a much longer narration is a style bug)."""

    @unittest.skipUnless(MANIFEST.exists(), "chua tao audio (chay tools/make_voice.py --main)")
    def test_durations_are_in_the_style_range(self):
        m = json.loads(MANIFEST.read_text(encoding="utf-8"))
        for cid in ITER4_CHAPTERS:
            for it in mv.plan_chapter(load(cid), cid):
                row = m.get(it["key"])
                self.assertIsNotNone(row, it["key"])
                self.assertEqual(row["hash"], it["hash"], f"{it['key']}: narration changed, rerun make_voice --main")
                self.assertTrue(12 <= row["duration"] <= 30, f"{it['key']}: {row['duration']}s")


# =====================================================================================
# Iteration 5: rule B (recap beat) for chapter 6+ and the chapter 9 three.js pilot (c09s01, c09s03).
# Design: docs/superpowers/specs/2026-10-15-iter5-recap-hints-3d-design.md; storyboard: ...-iter5-c09-storyboard.md.
# The audience is "một em nhỏ": nothing in these tests (or in the narration) may assume a viewer age.
# =====================================================================================
RECAP_CHAPTERS = ("c06", "c07", "c08", "c09", "c10", "c11")                 # chapters 1-5 keep their old endings
C09_WOW_BEATS = {"c09s01": "b5", "c09s02": "b5", "c09s03": "b2", "c09s04": "b4", "c09s05": "b5", "c09s06": "b4"}
# a sentence of comment / conclusion that the recap must carry before the teaser
CONCLUSION = r"Vậy là|Điều tuyệt vời là|Điều quan trọng là|Thật kỳ diệu|Điều thú vị là"
# phrases that announce the next scene/chapter: they live ONLY in the recap beat
TEASER = (r"sắp (làm|ra|có)|Chuyện gì|nhỉ\?|Còn ở |Ngoài đại dương|Cùng ra |Chương tiếp theo|Ai sẽ|Ở phương tây|"
          r"Nhiều thế kỷ sau|Rồi người ta ngước|Nhưng (một sức mạnh|loài người)|Còn con người đầu tiên|"
          r"Họ còn biết vẽ nữa|Rồi họ lên đường|Chuyện gì sẽ đến|Thứ gì sẽ mang")
# storyboard section 4.2: banned in the narration of c09s03 (whole words / phrases) on top of the global gore list
C09S03_BANNED = [
    "chết", "giết", "máu", "bị thương", "xác", "bắn", "chém", "đâm", "thương vong", "tử trận", "tiêu diệt", "bắt sống",
    "chìm", "đắm", "chết đuối", "lửa", "đốt", "vạn quân", "nghìn quân", "giặc",
]


def recap_scenes():
    for cid in RECAP_CHAPTERS:
        for s in load(cid)["scenes"]:
            yield s


class Iter5RecapBeat(unittest.TestCase):
    """Rule B: the last beat of every scene of c06+ and c09 is the recap; the teaser lives there and nowhere else."""

    def test_recap_is_the_last_beat_with_summary_conclusion_and_teaser(self):
        n = 0
        for s in recap_scenes():
            n += 1
            last = s["beats"][-1]["text"].strip()
            sents = re.split(r"(?<=[.!?…])\s+", last)
            self.assertGreaterEqual(len(sents), 4, f"{s['id']}: recap needs 2-3 summary sentences, a conclusion and a teaser")
            self.assertRegex(last, CONCLUSION, f"{s['id']}: recap has no conclusion / comment sentence")
            self.assertRegex(last, r"[?!]$", f"{s['id']}: recap must end on the teaser (? or !)")
            self.assertNotIn("Em có biết không?", last, f"{s['id']}: no wow-fact in the recap")
        self.assertEqual(n, 28)       # 12 (c06, c10, c11) + 6 (c09) + 5 (c07) + 5 (c08)

    def test_recap_plan_mirror_every_recap_has_summary_conclusion_teaser(self):
        """js/core/recap.js recapPlan(): the conclusion sentence (CONCLUSION marker at the START of a sentence) must have
        >= 1 summary sentence before it and >= 1 teaser sentence after it, so cards light per sentence and the plate
        starts at the teaser (review iter5 m3)."""
        starts = re.compile(r"^(" + CONCLUSION + ")")
        for s in recap_scenes():
            sents = split_sentences_py(s["beats"][-1]["text"])
            idx = [i for i, x in enumerate(sents) if starts.match(x)]
            self.assertEqual(len(idx), 1, f"{s['id']}: exactly one sentence must START with a conclusion marker: {sents}")
            self.assertGreaterEqual(idx[0], 1, f"{s['id']}: no summary sentence before the conclusion")
            self.assertLessEqual(idx[0], 3, f"{s['id']}: more than 3 summary sentences")
            self.assertGreaterEqual(len(sents) - idx[0] - 1, 1, f"{s['id']}: no teaser sentence after the conclusion")
            self.assertLessEqual(len(sents) - idx[0] - 1, 3, f"{s['id']}: teaser longer than 3 sentences")
        js = (ROOT / "js" / "core" / "recap.js").read_text(encoding="utf-8")
        for needle in ("export function recapPlan", "export function litCard", "Vậy là|Điều tuyệt vời là|Điều quan trọng là|Thật kỳ diệu|Điều thú vị là"):
            self.assertIn(needle, js)

    def test_the_beat_before_the_recap_has_no_teaser(self):
        for s in recap_scenes():
            prev = s["beats"][-2]
            self.assertNotRegex(prev["text"], TEASER, f"{s['id']}-{prev['id']}: teaser must move to the recap beat")
            self.assertNotRegex(prev["text"].strip(), r"\?$", f"{s['id']}-{prev['id']}: must not end on a question")
            self.assertNotRegex(prev.get("say", ""), TEASER, f"{s['id']}-{prev['id']}")

    def test_recap_length_and_say_covers_digits(self):
        for s in recap_scenes():
            b = s["beats"][-1]
            self.assertLessEqual(len(b["text"].split()), 62, s["id"])
            if re.search(r"\d", b["text"]):
                self.assertTrue(b.get("say"), f"{s['id']}: recap has digits but no 'say'")

    def test_chapter_nine_pilot_teases_the_next_stop(self):
        d = load("c09")
        last = {s["id"]: s["beats"][-1]["text"] for s in d["scenes"]}
        self.assertRegex(last["c09s01"], r"hai chị em.*cưỡi voi.*Hai bà là ai nhỉ\?$")      # storyboard 2026-10-16-c09-rest section 5
        self.assertRegex(last["c09s02"], r"thủy triều.*Cùng ra sông Bạch Đằng nhé!$")
        self.assertRegex(last["c09s03"], r"bài thơ vang lên giữa đêm.*Bài thơ nói gì nhỉ\?$")
        self.assertRegex(last["c09s04"], r"200 năm sau.*ngựa.*làm thế nào nhỉ\?$")
        self.assertRegex(last["c09s05"], r"Tết.*nhanh như gió.*Họ đi đâu nhỉ\?$")
        self.assertRegex(last["c09s06"], r"lạc đà.*Đó là đường gì nhỉ\?$")                   # the Silk Road (c10s01)


class Iter5NoViewerAge(unittest.TestCase):
    def test_no_viewer_age_in_the_recap_chapters(self):
        for s in recap_scenes():
            for b in s["beats"]:
                for key in ("text", "say"):
                    self.assertNotRegex(b.get(key, ""), r"tuổi em|bằng tuổi|em \d+ tuổi|em (sáu|bảy|tám) tuổi",
                                        f"{s['id']}-{b['id']}: the story must not state the viewer's age")

    def test_historical_age_in_the_castle_scene_is_kept(self):
        b3 = next(b for b in scene_of("c10s02")["beats"] if b["id"] == "b3")
        self.assertIn("khoảng 7 tuổi", b3["text"])        # a fact about squires, not about the viewer
        self.assertIn("khoảng bảy tuổi", b3["say"])


class Iter5Chapter9(unittest.TestCase):
    """Chapter 9 pilot content (storyboard sections 1, 3, 4)."""

    def test_header_matches_the_registry_and_counts(self):
        d = load("c09")
        reg = (ROOT / "js" / "content" / "chapters.js").read_text(encoding="utf-8")
        self.assertIn(f"title: '{d['title']}', era: '{d['era']}'", reg)
        self.assertEqual({s["id"]: len(s["beats"]) for s in d["scenes"]}, {f"c09s0{i}": 6 for i in range(1, 7)})
        self.assertEqual(sum(len(s["beats"]) for s in d["scenes"]), 36)

    def test_wow_fact_is_in_the_storyboard_beat_and_never_in_the_recap(self):
        for sid, bid in C09_WOW_BEATS.items():
            beats = scene_of(sid)["beats"]
            self.assertEqual([b["id"] for b in beats if "Em có biết không?" in b["text"]], [bid], sid)

    def test_s01_legend_is_told_as_legend_and_history_is_hedged(self):
        t = scene_text("c09s01")
        b = {x["id"]: x["text"] for x in scene_of("c09s01")["beats"]}
        self.assertTrue(b["b2"].startswith("Truyền thuyết kể rằng"))
        for needle in ("Lạc Long Quân", "Âu Cơ", "100 trứng", "đồng bào", "Sách xưa kể rằng", "Văn Lang",
                       "Nhiều nhà sử học cho rằng", "2.700 năm", "mùng 10 tháng 3", "nhà sàn", "văn hóa Đông Sơn", "Thanh Hóa",
                       "đồng pha thiếc", "Các nhà khảo cổ cho rằng", "Ngọc Lũ", "Hà Nam", "hơn 100 năm", "gần 80 cm",
                       "14 cánh", "Có lẽ"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"đồng thau")                                        # brass is copper + zinc
        self.assertNotRegex(t, r"Ngư Tinh|Hồ Tinh|18 đời|4\.900|2879|2\.879")       # out of scope / unverified traditions
        self.assertNotRegex(t, r"ếch|cóc")                                            # no frog statuettes on Ngọc Lũ
        self.assertNotRegex(t, r"\d+ ?kg|nặng")                                       # the weight is not confirmed by the museum
        self.assertNotRegex(t, r"TCN|\bCN\b")

    def test_s01_has_no_war_or_weapons(self):
        self.assertNotRegex(scene_text("c09s01").lower(), r"giết|máu|chiến|vũ khí|giáo|kiếm|cung tên|giặc|tấn công|đánh nhau")

    def test_s03_story_and_fact_guard_rails(self):
        t = scene_text("c09s03")
        for needle in ("1.000 năm", "phương Bắc", "tự do", "Năm 938", "Nam Hán", "Lưu Hoằng Tháo", "Bạch Đằng", "Ngô Quyền",
                       "thủy triều", "khoảng 3 mét", "có ngày", "tầng nhà", "Sử cũ chép rằng", "cọc", "sắt nhọn", "mắc cọc",
                       "kẹt", "vỡ", "giả vờ thua", "Năm 939", "xưng vương", "Cổ Loa", "Nhiều nhà sử học coi"):
            self.assertIn(needle, t)
        self.assertEqual(t.count("Lưu Hoằng Tháo"), 1)                                # named once, no fate
        self.assertNotRegex(t, r"Dương Đình Nghệ|Kiều Công Tiễn|Hai Bà Trưng|Bà Triệu|Lý Bí")   # other events stay out
        self.assertNotRegex(t, r"1288|Trần Hưng Đạo|937")                             # the excavated stake fields belong to 1288
        self.assertNotRegex(t, r"\d+ (chiếc|con) thuyền|\d+ (cây )?cọc|\d+ (quân|lính|người)")  # no invented numbers
        self.assertNotRegex(t, r"kẻ thù|độc ác|xấu xa|bọn ")                          # neither side is evil
        self.assertNotRegex(t, r"TCN|\bCN\b")

    def test_s03_plan_is_the_tide_and_ships_are_stuck_never_pierced(self):
        b = {x["id"]: x["text"] for x in scene_of("c09s03")["beats"]}
        self.assertIn("lúc nước rút", b["b3"])                                          # stakes are driven at low tide
        self.assertIn("phủ kín tất cả cọc", b["b3"])
        self.assertRegex(b["b4"], r"mắc cọc")
        self.assertNotRegex(b["b4"], r"đâm|thủng|chìm|đắm|người|lính|quân")             # empty ships, nobody in the water
        self.assertNotRegex(b["b5"], r"bắt|tù|quỳ|hả hê")                               # no captives, no gloating
        self.assertTrue(b["b5"].rstrip().endswith("Bắc thuộc."))                         # calm ending, the teaser is in the recap

    def test_s03_child_safety_word_list(self):
        for b in scene_of("c09s03")["beats"]:
            for w in C09S03_BANNED + ["bom", "súng", "đạn", "pháo", "tù binh", "máu me"]:
                self.assertFalse(has_word(re.escape(w), b["text"]), f"c09s03-{b['id']}: banned word '{w}'")
                self.assertFalse(has_word(re.escape(w), b.get("say", "")), f"c09s03-{b['id']}: banned word '{w}' in say")
        t = scene_text("c09s03")
        self.assertLessEqual(t.count("!"), 2, "c09s03 should stay calm: at most two exclamation marks")
        self.assertNotRegex(t.lower(), r"thương vong|hy sinh|nạn nhân|thịt")

    def test_chapter_nine_stops_at_938_939(self):
        self.assertNotRegex(scene_text("c09s01") + scene_text("c09s03"), r"1789|Tây Sơn|Nguyễn Huệ|Pháp|thuộc địa")

    def test_chapter_nine_numbers_are_spoken_out(self):
        s1, s3 = scene_of("c09s01"), scene_of("c09s03")
        self.assertIn("hai nghìn bảy trăm năm", s1["beats"][0]["say"])
        self.assertIn("một trăm trứng", s1["beats"][1]["say"])
        self.assertIn("mùng mười tháng ba", s1["beats"][2]["say"])
        self.assertIn("tám mươi xăng-ti-mét", s1["beats"][4]["say"])
        self.assertIn("mười bốn cánh", s1["beats"][4]["say"])
        self.assertIn("Năm chín trăm ba mươi tám", s3["beats"][0]["say"])
        self.assertIn("khoảng ba mét", s3["beats"][1]["say"])
        self.assertIn("Năm chín trăm ba mươi chín", s3["beats"][4]["say"])


class Iter5Voices(unittest.TestCase):
    """New and changed beats have fresh mp3 files with a sensible length."""

    @unittest.skipUnless(MANIFEST.exists(), "chua tao audio (chay tools/make_voice.py --main)")
    def test_durations_of_the_recap_chapters(self):
        m = json.loads(MANIFEST.read_text(encoding="utf-8"))
        for cid in RECAP_CHAPTERS:
            for it in mv.plan_chapter(load(cid), cid):
                row = m.get(it["key"])
                self.assertIsNotNone(row, it["key"])
                self.assertEqual(row["hash"], it["hash"], f"{it['key']}: narration changed, rerun make_voice --main")
                self.assertTrue(10 <= row["duration"] <= 30, f"{it['key']}: {row['duration']}s")


# =====================================================================================
# Iteration 6: chapter 7 "Tổ tiên loài người" (c07s01-c07s05, three.js).
# Storyboard: docs/superpowers/specs/2026-10-15-iter6-c07-storyboard.md (sections 1-4). Rule B (recap) and rule C (no viewer age)
# are also pinned for c07 by Iter5RecapBeat / Iter5NoViewerAge through RECAP_CHAPTERS.
# =====================================================================================
C07_SCENES = ["c07s01", "c07s02", "c07s03", "c07s04", "c07s05"]
C07_WOW_BEATS = {"c07s01": "b4", "c07s02": "b4", "c07s03": "b4", "c07s04": "b4", "c07s05": "b3"}
# storyboard section 4: banned in every c07 beat (whole words / phrases), `text` and `say`
C07_BANNED = [
    "máu", "giết", "xác", "bị thương", "đâm", "chém", "chết", "xẻ thịt", "lóc thịt", "con mồi", "ngọn giáo", "mũi giáo",
    "vũ khí", "tiêu diệt", "ăn thịt người", "bom", "súng", "đạn", "gươm", "kiếm",
]
# evolution myths (storyboard section 3): never said, not even in the negative
C07_MYTHS = [
    "tiến hóa từ khỉ", "khỉ biến thành người", "vượn biến thành người", "từ khỉ thành người", "mắt xích còn thiếu",
    "người vượn", "vượn người", "người tối cổ", "bà tổ", "người phụ nữ đầu tiên", "đứng thẳng đầu tiên",
]


class Iter6Chapter7(unittest.TestCase):
    """Chapter 7 content: structure, fact guard-rails, hedged dates, child safety, spoken numbers."""

    def beats(self, sid):
        return {b["id"]: b for b in scene_of(sid)["beats"]}

    def t(self, sid, bid):
        return self.beats(sid)[bid]["text"]

    # ---- structure -------------------------------------------------------------------------------------------------
    def test_header_matches_the_registry_and_counts(self):
        d = load("c07")
        reg = (ROOT / "js" / "content" / "chapters.js").read_text(encoding="utf-8")
        self.assertIn(f"title: '{d['title']}', era: '{d['era']}'", reg)
        self.assertEqual({s["id"]: len(s["beats"]) for s in d["scenes"]}, {sid: 6 for sid in C07_SCENES})
        self.assertEqual(sum(len(s["beats"]) for s in d["scenes"]), 30)     # 25 story beats + 5 recap beats (rule B)
        for s in d["scenes"]:
            self.assertEqual([b["id"] for b in s["beats"]], [f"b{i}" for i in range(1, 7)])

    def test_wow_fact_is_in_the_storyboard_beat_and_never_in_the_recap(self):
        for sid, bid in C07_WOW_BEATS.items():
            ids = [b["id"] for b in scene_of(sid)["beats"] if "Em có biết không?" in b["text"]]
            self.assertEqual(ids, [bid], sid)
            self.assertNotIn("Em có biết không?", self.t(sid, "b6"))

    def test_recap_and_the_beat_before_it(self):
        for sid in C07_SCENES:
            last, prev = self.t(sid, "b6"), self.t(sid, "b5")
            self.assertRegex(last, CONCLUSION, sid)
            self.assertRegex(last, r"[?!]$", sid)
            self.assertNotRegex(prev.strip(), r"[?]$", sid)            # the calm story beat ends on a statement
        # each recap's teaser points at the next scene / chapter (storyboard section 1)
        self.assertRegex(self.t("c07s01", "b6"), r"hòn đá.*Đó là gì nhỉ\?$")
        self.assertRegex(self.t("c07s02", "b6"), r"ánh sáng và hơi ấm.*nhỉ\?$")
        self.assertTrue(self.t("c07s03", "b6").endswith("Họ còn biết vẽ nữa đấy!"))
        self.assertRegex(self.t("c07s04", "b6"), r"Họ sẽ đi đâu nhỉ\?$")
        self.assertRegex(self.t("c07s05", "b6"), r"12\.000 năm trước.*trồng cây.*Chuyện gì sẽ đến nhỉ\?$")

    def test_chapter_starts_by_answering_the_chapter_6_question(self):
        self.assertIn("con người đầu tiên là ai", self.t("c07s01", "b1"))      # c06s03 recap ends "Còn con người đầu tiên là ai?"

    def test_no_viewer_age_and_no_bc_dates(self):
        t = " ".join(scene_text(sid) for sid in C07_SCENES)
        self.assertNotRegex(t, r"(?<![\w-])tuổi(?![\w-])")                # no age at all: Lucy and the rulers use "một em nhỏ"
        self.assertNotRegex(t, r"TCN|\bCN\b")
        self.assertIn("cỡ một em nhỏ", self.t("c07s01", "b3"))

    # ---- guard-rails ------------------------------------------------------------------------------------------------
    def test_ancestor_wording_a_bush_not_a_ladder(self):
        b1 = self.t("c07s01", "b1")
        for needle in ("Các nhà khoa học cho rằng", "6 đến 7 triệu năm", "tinh tinh", "anh em họ", "không phải ông bà"):
            self.assertIn(needle, b1)
        self.assertNotRegex(b1, r"khỉ|vượn")                                # people did not come from monkeys or today's apes
        t = " ".join(scene_text(sid) for sid in C07_SCENES)
        self.assertNotRegex(t, r"(?<![\w-])tổ tiên(?![\w-])")               # only "họ hàng" and "ông bà" (storyboard section 3)
        for w in C07_MYTHS:
            self.assertFalse(has_word(re.escape(w), t), f"evolution myth: '{w}'")

    def test_c07s01_lucy_and_laetoli(self):
        t = scene_text("c07s01")
        for needle in ("Năm 1974", "Ê-ti-ô-pi-a", "3,2 triệu năm", "bài hát tên là Lucy", "Dinkinesh", "em thật tuyệt vời",
                       "1,1 mét", "hai chân", "xương hông", "xương đầu gối", "Có lẽ bà vẫn trèo cây", "Tanzania",
                       "Năm 1978", "Laetoli", "có lẽ hai họ hàng của Lucy", "3,6 triệu năm", "cổ hơn Lucy"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"Lucy in the Sky|Diamonds|Beatles")        # the English song title is dropped (storyboard Q2)
        self.assertNotRegex(t, r"\d+ ?cm|\d+ ?kg")

    def test_c07s02_tools_and_homo_names(self):
        t = scene_text("c07s02")
        for needle in ("3,3 triệu năm", "Kenya", "Chưa ai biết chắc", "em chỉ xem thôi", "2,6 triệu năm", "Homo habilis",
                       "người khéo léo", "Các nhà khoa học cho rằng", "Homo erectus", "Turkana", "1,5 triệu năm", "1,6 mét",
                       "rìu tay", "hơn 1 triệu năm", "Có lẽ các em nhỏ"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"đứng thẳng|đầu tiên đi|người đứng")      # Homo erectus is NOT "the first upright"
        self.assertNotRegex(t, r"thịt|giết")                               # tools cut reeds and wood, never animals
        self.assertNotRegex(self.t("c07s02", "b3"), r"\d+ tuổi")           # the Turkana boy's age is not stated

    def test_c07s03_fire_is_hedged_and_never_a_how_to(self):
        t = scene_text("c07s03")
        for needle in ("sét đánh", "Các nhà khoa học đoán rằng", "Nam Phi", "1 triệu năm", "một trong những dấu vết cổ nhất",
                       "Có lẽ họ xoay nhanh", "một số loại đá", "chỉ người lớn mới được nhóm lửa", "400.000 năm",
                       "các nhà khảo cổ tìm thấy", "Một số nhà khoa học cho rằng nhờ vậy"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"hãy thử|em hãy|các bước|bước một|bước hai")  # no instructions a child could copy
        self.assertNotRegex(t, r"hai hòn đá bất kỳ")
        self.assertIn("thú dữ", self.t("c07s03", "b3").lower())                    # allowed only here (storyboard section 4)
        self.assertNotRegex(self.t("c07s03", "b1"), r"cháy (người|thú)|bị cháy|bỏng")

    def test_c07s04_sapiens_neanderthals_and_cave_art(self):
        t = scene_text("c07s04")
        for needle in ("300.000 năm", "Homo sapiens", "người tinh khôn", "Ma-rốc", "cổ nhất mà ta biết hiện nay",
                       "người Nê-an-đéc-tan", "họ hàng gần", "có lẽ chăm sóc lẫn nhau", "40.000 năm", "dần biến mất",
                       "Nhiều người ngày nay còn mang một chút gen của họ", "đất son", "than củi", "có lẽ như lời nhắn",
                       "Chauvet", "36.000 năm", "Lascaux", "17.000 năm", "In-đô-nê-xi-a", "gần Việt Nam", "hơn 45.000 năm",
                       "kim xương", "sáo xương"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"bị người|đánh bại|xóa sổ|ngu|thua")      # Neanderthals were not wiped out, not "dumb"
        self.assertNotRegex(t, r"ma mút|voi")                              # c06s03 already shows the mammoth painting
        self.assertNotRegex(t, r"ngọn giáo|chạy theo|đuổi")
        self.assertIn("Hô-mô xa-pi-en", self.beats("c07s04")["b1"]["say"])

    def test_c07s05_routes_dates_and_one_family(self):
        t = scene_text("c07s05")
        for needle in ("Các nhà khoa học cho rằng khoảng 60.000 đến 70.000 năm", "Homo erectus", "Có lẽ", "kỷ băng hà",
                       "Đông Nam Á", "Việt Nam", "Các nhà khảo cổ tìm thấy dấu vết", "Chắc hẳn",
                       "50.000 năm trước, có thể còn sớm hơn", "45.000 năm", "cầu đất Bering",
                       "15.000 năm trước, có thể sớm hơn", "một loài", "Homo sapiens",
                       "ông bà rất xa ở châu Phi", "một gia đình lớn"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"chủng tộc|giống người|người da (trắng|đen|vàng)|tiên tiến|văn minh hơn|lá cờ")
        self.assertNotRegex(self.t("c07s05", "b2"), r"Hòa Bình|Sơn Vi|Tràng An|\d{3,}")   # Việt Nam: no site names, no dates
        self.assertIn("Việt Nam", self.t("c07s05", "b2"))
        self.assertNotRegex(self.t("c07s05", "b3"), r"bão|chìm|đắm|ngã xuống nước|đuối")  # calm sea, nobody in the water

    # ---- child safety ----------------------------------------------------------------------------------------------
    def test_child_safety_word_list(self):
        for sid in C07_SCENES:
            for b in scene_of(sid)["beats"]:
                for w in C07_BANNED:
                    self.assertFalse(has_word(re.escape(w), b["text"]), f"{sid}-{b['id']}: banned word '{w}'")
                    self.assertFalse(has_word(re.escape(w), b.get("say", "")), f"{sid}-{b['id']}: banned word '{w}' in say")

    def test_hunting_is_named_once_and_wild_animals_once(self):
        t = " ".join(scene_text(sid) for sid in C07_SCENES)
        self.assertEqual(len(re.findall(r"đi săn", t)), 1)
        self.assertIn("đi săn", self.t("c07s04", "b5"))
        self.assertEqual(len(re.findall(r"thú dữ", t.lower())), 1)
        self.assertNotRegex(t, r"săn bắt|bắt thú|ăn thịt|thịt")
        self.assertLessEqual(t.count("!"), 11, "the chapter stays warm and calm: few exclamation marks")

    # ---- spoken form -----------------------------------------------------------------------------------------------
    def test_numbers_are_spoken_out(self):
        s = {sid: self.beats(sid) for sid in C07_SCENES}
        self.assertIn("sáu đến bảy triệu năm", s["c07s01"]["b1"]["say"])
        self.assertIn("Năm một nghìn chín trăm bảy mươi tư", s["c07s01"]["b2"]["say"])
        self.assertIn("ba phẩy hai triệu năm", s["c07s01"]["b2"]["say"])
        self.assertIn("một mét mốt", s["c07s01"]["b3"]["say"])
        self.assertIn("Năm một nghìn chín trăm bảy mươi tám", s["c07s01"]["b4"]["say"])
        self.assertIn("ba phẩy sáu triệu năm", s["c07s01"]["b4"]["say"])
        self.assertIn("ba phẩy ba triệu năm", s["c07s02"]["b1"]["say"])
        self.assertIn("một phẩy năm triệu năm", s["c07s02"]["b3"]["say"])
        self.assertIn("một mét sáu", s["c07s02"]["b3"]["say"])
        self.assertIn("hơn một triệu năm", s["c07s02"]["b4"]["say"])
        self.assertIn("bốn trăm nghìn năm", s["c07s03"]["b5"]["say"])
        self.assertIn("ba trăm nghìn năm", s["c07s04"]["b1"]["say"])
        self.assertIn("bốn mươi lăm nghìn năm", s["c07s04"]["b4"]["say"])
        self.assertIn("sáu mươi nghìn đến bảy mươi nghìn", s["c07s05"]["b1"]["say"])
        self.assertIn("năm mươi nghìn năm", s["c07s05"]["b3"]["say"])
        self.assertIn("mười hai nghìn năm", s["c07s05"]["b6"]["say"])

    def test_every_beat_with_a_foreign_name_has_say(self):
        for sid in C07_SCENES:
            for b in scene_of(sid)["beats"]:
                if re.search(r"Lucy|Dinkinesh|Laetoli|Tanzania|Kenya|Turkana|Homo|Chauvet|Lascaux|Argentina|Bering", b["text"]):
                    self.assertTrue(b.get("say"), f"{sid}-{b['id']}")


class Iter6Voices(unittest.TestCase):
    """The 30 new mp3 exist, are fresh and have a sensible length."""

    @unittest.skipUnless(MANIFEST.exists(), "chua tao audio (chay tools/make_voice.py --main --chapter c07)")
    def test_c07_durations_and_hashes(self):
        m = json.loads(MANIFEST.read_text(encoding="utf-8"))
        items = mv.plan_chapter(load("c07"), "c07")
        self.assertEqual(len(items), 30)
        total = 0.0
        for it in items:
            row = m.get(it["key"])
            self.assertIsNotNone(row, it["key"])
            self.assertEqual(row["hash"], it["hash"], f"{it['key']}: narration changed, rerun make_voice --main --chapter c07")
            self.assertTrue(12 <= row["duration"] <= 30, f"{it['key']}: {row['duration']}s")
            self.assertTrue((ROOT / "assets" / "audio" / "narration" / row["file"]).exists(), it["key"])
            total += row["duration"]
        self.assertTrue(400 <= total <= 800, f"c07 total voice {total:.0f}s")



# =====================================================================================
# Iteration 7: chapter 8 "Văn minh cổ đại" (c08s01-c08s05) and the four new chapter 9 scenes (c09s02, c09s04, c09s05, c09s06),
# three.js with the A+B people (user decision 2026-10-16). Storyboards: docs/superpowers/specs/2026-10-16-c08-storyboard.md and
# 2026-10-16-c09-rest-storyboard.md. Recap (rule B), no viewer age (rule C) and the respellings are already pinned for these
# chapters by Iter5RecapBeat / Iter5NoViewerAge / SpokenForm through RECAP_CHAPTERS and EXPECT; this section adds what is specific.
# =====================================================================================
C08_SCENES = ["c08s01", "c08s02", "c08s03", "c08s04", "c08s05"]
C08_WOW_BEATS = {"c08s01": "b4", "c08s02": "b5", "c08s03": "b2", "c08s04": "b4", "c08s05": "b4"}
C09_REST = ["c09s02", "c09s04", "c09s05", "c09s06"]
# storyboard c08 section 4: banned in every c08 beat (whole words / phrases), `text` and `say`. "nô lệ" is allowed once (c08s03 b3, negated).
C08_BANNED = [
    "chết", "giết", "máu", "bị thương", "xác", "xác ướp", "chôn", "đánh nhau", "chiến tranh", "chém", "đâm", "bắn", "vũ khí",
    "gươm", "giáo", "đấu sĩ", "giác đấu", "thú dữ", "xẻ thịt", "làm thịt", "hiến tế", "roi", "trừng phạt", "giặc", "rợ",
    "man di", "xâm lược", "tiêu diệt", "đấu trường", "Đấu trường",
]
# storyboard c09-rest section 8: the c09s03 list plus the new words, for c09s02 / s04 / s05 / s06
C09_REST_BANNED = C09S03_BANNED + [
    "tơi bời", "Sát Thát", "tự vẫn", "treo cổ", "tù binh", "chặt", "nỏ thần", "Thi Sách", "Mã Viện", "Ô Mã Nhi", "Sầm Nghi Đống",
    "xâm lược", "kẻ thù", "vũ khí", "gươm", "kiếm", "giáo", "cung tên", "súng", "đạn", "pháo", "bom", "thần công", "máu me",
]


class Iter7Chapter8(unittest.TestCase):
    """Chapter 8: structure, hedged dates, guard-rails, child safety, spoken numbers (storyboard c08 sections 1-4)."""

    def beats(self, sid):
        return {b["id"]: b for b in scene_of(sid)["beats"]}

    def t(self, sid, bid):
        return self.beats(sid)[bid]["text"]

    def test_header_matches_the_registry_and_counts(self):
        d = load("c08")
        reg = (ROOT / "js" / "content" / "chapters.js").read_text(encoding="utf-8")
        self.assertIn(f"title: '{d['title']}', era: '{d['era']}'", reg)
        self.assertEqual({s["id"]: len(s["beats"]) for s in d["scenes"]}, {sid: 6 for sid in C08_SCENES})
        self.assertEqual(sum(len(s["beats"]) for s in d["scenes"]), 30)      # 25 story beats + 5 recaps
        eras = {s["id"]: s["era"] for s in d["scenes"]}
        self.assertEqual(eras["c08s01"], "Khoảng 12.000 đến 9.000 năm trước")
        self.assertEqual(eras["c08s05"], "Từ khoảng 2.700 năm trước đến 400 năm trước")

    def test_wow_fact_is_in_the_storyboard_beat_and_never_in_the_recap(self):
        for sid, bid in C08_WOW_BEATS.items():
            self.assertEqual([b["id"] for b in scene_of(sid)["beats"] if "Em có biết không?" in b["text"]], [bid], sid)
            self.assertNotIn("Em có biết không?", self.t(sid, "b6"))

    def test_chapter_starts_by_answering_the_chapter_7_question(self):
        self.assertTrue(self.t("c08s01", "b1").startswith("Băng tan rồi, Trái Đất ấm dần lên."))   # c07s05 ends "Chuyện gì sẽ đến nhỉ?"
        self.assertIn("12.000 năm trước", self.t("c08s01", "b1"))

    def test_recap_teasers_point_at_the_next_scene(self):
        self.assertRegex(self.t("c08s01", "b6"), r"nhớ.*Họ làm cách nào để nhớ hết nhỉ\?$")
        self.assertRegex(self.t("c08s02", "b6"), r"dòng sông khác.*ngọn núi bằng đá.*Đó là gì nhỉ\?$")
        self.assertRegex(self.t("c08s03", "b6"), r"Hy Lạp.*ngày hội thể thao.*Em đoán đó là gì\?$")
        self.assertRegex(self.t("c08s04", "b6"), r"phía đông.*bức tường thật dài.*Nó dài bao nhiêu nhỉ\?$")
        self.assertRegex(self.t("c08s05", "b6"), r"bên sông Hồng, ông cha ta dựng nước.*Cùng về đất Việt nhé!$")  # c09s01 opens "trở về đất Việt"
        self.assertNotIn("sau đó", self.t("c08s05", "b6"))          # Văn Lang is older than Qin: the teaser must not say "afterwards"

    def test_no_viewer_age_no_bc_marker_no_forward_reference(self):
        t = " ".join(scene_text(sid) for sid in C08_SCENES)
        self.assertNotRegex(t, r"TCN|\bCN\b|trước Công nguyên")
        self.assertEqual(len(re.findall(r"(?<![\w-])tuổi(?![\w-])", t)), 1)          # only the age of the Appian Way (a road, not the viewer)
        self.assertIn("hơn 2.300 năm tuổi", self.t("c08s04", "b4"))
        self.assertNotRegex(t, r"Phạm Tuân|Apollo|chương 11")                            # c08s05 never refers forward to c11

    # ---- guard-rails -----------------------------------------------------------------------------------------------
    def test_c08s01_farming_in_several_places_hedged_and_no_meat(self):
        t = scene_text("c08s01")
        for needle in ("Khoảng 12.000 năm trước", "Lưỡi liềm Màu mỡ", "liềm đá", "Các nhà khảo cổ cho rằng", "Khoảng 10.000 năm trước",
                       "Có lẽ bò rừng", "từ trước đó nữa", "Giê-ri-cô", "Cha-tan Hơ-yúc", "khoảng 9.000 năm trước", "không có cửa",
                       "trèo lên mái", "Ở nhiều nơi", "Dương Tử", "cây lúa cũng có mặt trên đất Việt"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"(?<![\w-])(thịt|săn|mổ|chôn|mộ)(?![\w-])")
        self.assertNotRegex(t, r"người phương Tây")
        self.assertNotRegex(self.t("c08s01", "b5").split("Về sau")[-1], r"\d")        # no date for the rice in Việt Nam (c09 owns it)

    def test_c08s02_writing_began_with_counting_and_is_hedged(self):
        t = scene_text("c08s02")
        for needle in ("Lưỡng Hà", "Ti-gơ-rơ", "Ơ-phơ-rát", "I-rắc", "Khoảng 6.000 năm trước", "một trong những thành phố đầu tiên",
                       "U-rúc", "Các nhà khảo cổ cho rằng", "thẻ đất sét", "chữ hình nêm", "Khoảng 5.500 năm trước", "Có lẽ",
                       "Xlô-ven-ni-a", "khoảng 5.000 năm trước", "hàng trăm nghìn tấm", "nhóm 60", "bắt nguồn từ đó", "1 giờ có 60 phút",
                       "1 phút có 60 giây"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"phát minh ra đồng hồ|bảng chữ cái|nô lệ|chiến xa")

    def test_c08s03_pyramid_numbers_workers_and_rosetta(self):
        t = scene_text("c08s03")
        for needle in ("Kê-mét", "đất đen", "Khoảng 4.500 năm trước", "Khufu", "hơn 2 triệu khối đá", "Có lẽ", "khoảng 146 m",
                       "Suốt gần 4.000 năm", "Các nhà khảo cổ tìm thấy làng của những người thợ", "không phải nô lệ như nhiều người từng nghĩ",
                       "trả công", "chăm sóc khi ốm", "khoảng 5.000 năm trước", "pa-pi-rút", "khung tròn", "Năm 1799", "Rosetta",
                       "ba loại chữ", "chữ Hy Lạp", "Săm-pô-li-ông", "năm 1822", "Luân Đôn"):
            self.assertIn(needle, t)
        self.assertEqual(len(re.findall(r"nô lệ", t)), 1)                             # the only mention, negated, in b3
        self.assertIn("nô lệ", self.t("c08s03", "b3"))
        self.assertNotRegex(t, r"xác ướp|lời nguyền|Nhân sư|Champollion|lăng mộ")
        self.assertNotRegex(self.t("c08s03", "b5"), r"lính|chiến|quân|Na-pô-lê-ông")  # who found the stone and why is not told

    def test_c08s04_greece_and_rome_hedged_and_never_the_arena(self):
        t = scene_text("c08s04")
        for needle in ("Ô-lim-pi-a", "cứ 4 năm", "Theo truyền thống", "khoảng 2.800 năm trước", "vòng lá ô-liu", "Ô-lim-píc",
                       "Ê-pi-đau-rốt", "Người ta nói rằng", "A-ten", "Parthenon", "khoảng 2.450 năm trước", "A-tê-na",
                       "Người Hy Lạp xưa tin rằng", "Áp-pi-a", "hơn 2.300 năm tuổi", "người lính", "cầu dẫn nước", "Rô-ma",
                       "Colosseum", "Khoảng 1.950 năm trước", "Khoảng 50.000 người", "những buổi biểu diễn lớn", "đánh số"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"(?<![\w-])(đấu|Đấu|võ|quyền|con thú|thú dữ|sư tử|nô lệ|hy sinh|khỏa thân)(?![\w-])")
        self.assertNotRegex(self.t("c08s04", "b5"), r"bên trong|sàn")                  # the arena is never described
        self.assertEqual(self.t("c08s04", "b1").count("Ô-lim-píc"), 1)

    def test_c08s05_wall_is_many_walls_and_the_moon_myth_is_corrected(self):
        t = scene_text("c08s05")
        for needle in ("không phải một bức tường duy nhất", "nhiều đoạn tường", "khoảng 2.000 năm", "để canh giữ vùng đất phía bắc",
                       "vạn dặm", "Khoảng 2.200 năm trước", "Tần Thủy Hoàng", "chữ viết, tiền và cách đo", "Người ta kể rằng",
                       "tháp canh", "Ban ngày là khói, ban đêm là lửa", "20.000 km", "theo một cuộc đo đạc", "vài mét",
                       "Mặt Trăng", "không phải đâu", "quỹ đạo", "rất khó thấy", "Mộ Điền Dụ", "UNESCO", "1987"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"Mạnh Khương|đốt sách|binh mã|đất nung|du mục|Bách Việt|nô lệ|phạt|bị bắt")
        self.assertNotRegex(t, r"người chết|nhuốm")                                    # no deaths in the wall
        b4 = self.t("c08s05", "b4")
        self.assertRegex(b4, r"Nhiều người tưởng .* từ Mặt Trăng, nhưng không phải đâu!")  # the myth is told only as a myth

    # ---- child safety ----------------------------------------------------------------------------------------------
    def test_child_safety_word_list(self):
        for sid in C08_SCENES:
            for b in scene_of(sid)["beats"]:
                for w in C08_BANNED:
                    self.assertFalse(has_word(re.escape(w), b["text"]), f"{sid}-{b['id']}: banned word '{w}'")
                    self.assertFalse(has_word(re.escape(w), b.get("say", "")), f"{sid}-{b['id']}: banned word '{w}' in say")

    def test_calm_tone(self):
        t = " ".join(scene_text(sid) for sid in C08_SCENES)
        self.assertLessEqual(t.count("!"), 9, "the chapter stays warm and calm: few exclamation marks")

    # ---- spoken form -----------------------------------------------------------------------------------------------
    def test_numbers_and_names_are_spoken_out(self):
        s = {sid: self.beats(sid) for sid in C08_SCENES}
        self.assertIn("mười hai nghìn năm", s["c08s01"]["b1"]["say"])
        self.assertIn("chín nghìn năm", s["c08s01"]["b4"]["say"])
        self.assertIn("sáu nghìn năm", s["c08s02"]["b1"]["say"])
        self.assertIn("năm nghìn năm trăm năm", s["c08s02"]["b4"]["say"])
        self.assertIn("sáu mươi phút", s["c08s02"]["b5"]["say"])
        self.assertIn("bốn nghìn năm trăm năm", s["c08s03"]["b2"]["say"])
        self.assertIn("Khu-phu", s["c08s03"]["b2"]["say"])
        self.assertIn("hai triệu khối đá", s["c08s03"]["b2"]["say"])
        self.assertIn("một trăm bốn mươi sáu mét", s["c08s03"]["b2"]["say"])
        self.assertIn("Năm một nghìn bảy trăm chín mươi chín", s["c08s03"]["b5"]["say"])
        self.assertIn("một nghìn tám trăm hai mươi hai", s["c08s03"]["b5"]["say"])
        self.assertIn("Rô-dét-ta", s["c08s03"]["b5"]["say"])
        self.assertIn("Pác-tê-nông", s["c08s04"]["b3"]["say"])
        self.assertIn("hai nghìn bốn trăm năm mươi năm", s["c08s04"]["b3"]["say"])
        self.assertIn("Cô-lô-xê-um", s["c08s04"]["b5"]["say"])
        self.assertIn("một nghìn chín trăm năm mươi năm", s["c08s04"]["b5"]["say"])
        self.assertIn("năm mươi nghìn người", s["c08s04"]["b5"]["say"])
        self.assertIn("hai mươi nghìn ki-lô-mét", s["c08s05"]["b4"]["say"])
        self.assertIn("U-nét-xcô", s["c08s05"]["b5"]["say"])
        self.assertIn("một nghìn chín trăm tám mươi bảy", s["c08s05"]["b5"]["say"])

    def test_every_beat_with_a_foreign_name_has_say(self):
        for sid in C08_SCENES:
            for b in scene_of(sid)["beats"]:
                if re.search(r"Khufu|Colosseum|Parthenon|Rosetta|UNESCO", b["text"]):
                    self.assertTrue(b.get("say"), f"{sid}-{b['id']}")


class Iter7Chapter9Rest(unittest.TestCase):
    """The four new chapter 9 scenes c09s02, c09s04, c09s05, c09s06 (storyboard c09-rest sections 1-8)."""

    def beats(self, sid):
        return {b["id"]: b for b in scene_of(sid)["beats"]}

    def t(self, sid, bid):
        return self.beats(sid)[bid]["text"]

    def test_eras_and_order(self):
        eras = {s["id"]: s["era"] for s in load("c09")["scenes"]}
        self.assertEqual(eras["c09s02"], "Năm 40, gần 2.000 năm trước")
        self.assertEqual(eras["c09s04"], "Năm 1077, gần 950 năm trước")
        self.assertEqual(eras["c09s05"], "Thế kỷ 13, khoảng 750 năm trước")
        self.assertEqual(eras["c09s06"], "Năm 1789, gần 240 năm trước")

    def test_old_scenes_keep_their_story_beats_untouched(self):
        # only the two recap teasers changed in c09s01 / c09s03 (storyboard c09-rest section 5)
        b = {x["id"]: x["text"] for x in scene_of("c09s03")["beats"]}
        self.assertTrue(b["b6"].startswith("Ngô Quyền cho đóng cọc dưới sông, nước lên giấu chúng đi."))
        self.assertNotIn("lạc đà", b["b6"])                 # the Silk Road teaser moved to the end of c09s06
        self.assertIn("Điều tuyệt vời là ông thắng nhờ hiểu dòng sông và chờ đúng lúc.", b["b6"])
        s1 = {x["id"]: x["text"] for x in scene_of("c09s01")["beats"]}
        self.assertTrue(s1["b6"].startswith("Bên sông Hồng, người xưa trồng lúa nước"))
        self.assertIn("Vậy là ông cha ta khéo tay, biết sống cùng nhau.", s1["b6"])
        self.assertNotIn("Bạch Đằng", s1["b6"])             # the pilot's jump to Bạch Đằng now goes through Hai Bà Trưng

    def test_no_viewer_age_and_no_bc_marker(self):
        t = " ".join(scene_text(sid) for sid in C09_REST)
        self.assertNotRegex(t, r"(?<![\w-])tuổi(?![\w-])")
        self.assertNotRegex(t, r"TCN|\bCN\b")

    def test_chapter_nine_ends_in_1789(self):
        t = " ".join(scene_text(sid) for sid in C09_REST)
        self.assertNotRegex(t, r"Gia Long|Pháp|thuộc địa|1802|1858")

    # ---- guard-rails -----------------------------------------------------------------------------------------------
    def test_c09s02_hai_ba_trung(self):
        t = scene_text("c09s02")
        for needle in ("Sử cũ chép", "Âu Lạc", "Cổ Loa", "nhà Hán", "phương Bắc", "Người ta kể rằng", "Mê Linh", "Trưng Trắc", "Trưng Nhị",
                       "thủ lĩnh người Lạc", "Mùa xuân năm 40", "Theo truyền thống", "Hát Môn", "trống đồng", "Truyện xưa và tranh dân gian kể rằng",
                       "cưỡi voi", "Nhiều câu chuyện kể rằng", "nữ tướng", "Tô Định bỏ chạy về nước", "Trưng Vương", "nay thuộc Hà Nội",
                       "con đường mang tên Hai Bà Trưng"):
            self.assertIn(needle, t)
        self.assertEqual(t.count("Tô Định"), 1)
        self.assertNotRegex(t, r"Thi Sách|Mã Viện|Hát Giang|năm 43|65 thành|nỏ thần|Mỵ Châu|nước thù|quận Hai Bà|Triệu Đà")
        self.assertNotRegex(t, r"gươm|kiếm|giáo|đánh nhau|trận")                       # nobody fights; the governor just leaves
        self.assertTrue(self.t("c09s02", "b5").endswith("mang tên Hai Bà Trưng!"))

    def test_c09s04_nhu_nguyet_and_the_poem(self):
        t = scene_text("c09s04")
        for needle in ("Năm 1010", "Lý Thái Tổ", "Thăng Long", "rồng bay lên", "Truyền thuyết kể rằng", "Đại Việt", "Lý Thường Kiệt",
                       "bia", "Năm 1077", "quân Tống", "Sử cũ chép rằng", "lũy đất", "rào tre", "bờ nam", "Như Nguyệt", "sông Cầu",
                       "nay ở Bắc Ninh", "nhiều tuần", "Chuyện kể rằng", "thần sông", "Chưa ai biết chắc", "tuyên ngôn độc lập đầu tiên",
                       "đề nghị hòa bình", "Đại Việt vẫn tự do"):
            self.assertIn(needle, t)
        b1 = self.t("c09s04", "b1")
        self.assertIn("Từ năm 1054, nước ta mang tên Đại Việt", b1)                  # review M1: in 1010 the name was Đại Cồ Việt
        self.assertNotIn("Khi ấy nước ta tên là Đại Việt", b1)
        b4 = self.t("c09s04", "b4")
        self.assertIn("Nam quốc sơn hà Nam đế cư, Tiệt nhiên định phận tại thiên thư", b4)      # only the first two lines, "tại" (not "tự")
        self.assertIn("Nghĩa là sông núi nước Nam của người Nam", b4)
        self.assertNotIn("tự thiên thư", t)
        self.assertNotRegex(t, r"nghịch lỗ|xâm phạm|nhữ đẳng|thủ bại hư|Quách Quỳ|981|1075|1076|tơi bời")  # lines 3-4, the war of 1075-76
        self.assertNotRegex(t, r"vượt sông|bơi qua|tấn công")                          # no crossing, no night raid
        self.assertEqual(t.count("Em có biết không?"), 1)
        self.assertIn("Nam quốc sơn hà, Nam đế cư", self.beats("c09s04")["b4"]["say"])        # commas slow the voice down

    def test_c09s05_three_times_and_the_real_stakes(self):
        t = scene_text("c09s05")
        for needle in ("Khoảng 750 năm trước", "người Mông Cổ", "nhà Nguyên", "Ba lần", "năm 1258", "năm 1285", "năm 1288", "nhà Trần",
                       "Sử cũ chép rằng", "cuối năm 1284", "Thượng hoàng", "Diên Hồng", "nên hòa hay nên đánh", "Đánh!", "Trần Hưng Đạo",
                       "vườn không nhà trống", "Người ta gọi", "kế xưa của Ngô Quyền", "Bạch Đằng", "mắc cọc", "kẹt lại", "thủy triều rút",
                       "lần thứ ba", "các nhà khảo cổ", "Họ cho rằng cọc có từ năm 1288", "dài hơn 2 mét", "Chí Linh", "Kiếp Bạc"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"Ô Mã Nhi|Thoát Hoan|Hịch|Sát Thát|Bình Than|chìm|đắm|đâm|cháy|\d+ (chiếc|con) thuyền")
        self.assertNotRegex(t, r"Quang Trung|Tây Sơn|Hà Nội")
        words = [b["id"] for b in scene_of("c09s05")["beats"] if "Đánh!" in b["text"]]
        self.assertEqual(words, ["b2", "b6"])                # the one quoted answer, and its echo in the recap
        self.assertEqual(self.t("c09s05", "b2").count("Đánh!"), 1)

    def test_c09s06_dong_da_the_march_and_the_peach_branch(self):
        t = scene_text("c09s06")
        for needle in ("Cuối năm 1788", "quân nhà Thanh", "Thăng Long", "Phú Xuân", "Nguyễn Huệ", "Quang Trung",
                       "Người ta gọi ông là người anh hùng áo vải", "Người ta kể rằng", "Hai người khiêng võng, một người nằm nghỉ",
                       "hàng trăm ki-lô-mét", "Tam Điệp", "Sách xưa kể rằng", "mùng 7 Tết", "Mùng 5 Tết năm Kỷ Dậu", "năm 1789",
                       "cành đào nở rộ", "sớm hơn 2 ngày", "Chuyện kể rằng", "cành đào", "Ngọc Hân", "lễ hội Gò Đống Đa", "mùng 5 Tết"):
            self.assertIn(needle, t)
        self.assertNotRegex(t, r"Sầm Nghi Đống|Tôn Sĩ Nghị|Lê Chiêu Thống|Ngọc Hồi|rơm|thần công|voi chiến|xác|Hoàng Lê|bánh chưng")
        self.assertNotRegex(t, r"\d+ (cây số|ngày đêm)|\d+ ki-lô-mét")                  # no precise distance or day count
        self.assertTrue(self.t("c09s06", "b4").endswith("sớm hơn 2 ngày!"))
        self.assertIn("lạc đà", self.t("c09s06", "b6"))

    # ---- child safety ----------------------------------------------------------------------------------------------
    def test_child_safety_word_list(self):
        for sid in C09_REST:
            for b in scene_of(sid)["beats"]:
                for w in C09_REST_BANNED:
                    self.assertFalse(has_word(re.escape(w), b["text"]), f"{sid}-{b['id']}: banned word '{w}'")
                    self.assertFalse(has_word(re.escape(w), b.get("say", "")), f"{sid}-{b['id']}: banned word '{w}' in say")
        for sid in ("c09s01", "c09s03"):
            self.assertFalse(has_word("giặc", scene_text(sid)))

    def test_calm_tone(self):
        for sid in C09_REST:
            self.assertLessEqual(scene_text(sid).count("!"), 4, f"{sid}: calm tone, few exclamation marks")

    # ---- spoken form -----------------------------------------------------------------------------------------------
    def test_numbers_are_spoken_out(self):
        s = {sid: self.beats(sid) for sid in C09_REST}
        self.assertIn("năm bốn mươi", s["c09s02"]["b2"]["say"])
        self.assertIn("Gần chín trăm năm sau", s["c09s02"]["b6"]["say"])
        self.assertIn("Năm một nghìn không trăm mười", s["c09s04"]["b1"]["say"])
        self.assertIn("Năm một nghìn không trăm bảy mươi bảy", s["c09s04"]["b2"]["say"])
        self.assertIn("Khoảng hai trăm năm sau", s["c09s04"]["b6"]["say"])
        self.assertIn("bảy trăm năm mươi năm", s["c09s05"]["b1"]["say"])
        self.assertIn("một nghìn hai trăm năm mươi tám", s["c09s05"]["b1"]["say"])
        self.assertIn("một nghìn hai trăm tám mươi lăm", s["c09s05"]["b1"]["say"])
        self.assertIn("một nghìn hai trăm tám mươi tư", s["c09s05"]["b2"]["say"])
        self.assertIn("một nghìn hai trăm tám mươi tám", s["c09s05"]["b4"]["say"])
        self.assertIn("hơn hai mét", s["c09s05"]["b5"]["say"])
        self.assertIn("một nghìn bảy trăm tám mươi tám", s["c09s06"]["b1"]["say"])
        self.assertIn("mùng bảy", s["c09s06"]["b3"]["say"])
        self.assertIn("Mùng năm Tết năm Kỷ Dậu", s["c09s06"]["b4"]["say"])
        self.assertIn("một nghìn bảy trăm tám mươi chín", s["c09s06"]["b4"]["say"])
        self.assertIn("sớm hơn hai ngày", s["c09s06"]["b4"]["say"])
        self.assertIn("Hơn một trăm năm sau", self.beats("c09s03")["b6"]["say"])


class Iter7Voices(unittest.TestCase):
    """New and changed beats have fresh mp3 files with a sensible length."""

    @unittest.skipUnless(MANIFEST.exists(), "chua tao audio (chay tools/make_voice.py --main)")
    def test_c08_and_c09_durations_and_hashes(self):
        m = json.loads(MANIFEST.read_text(encoding="utf-8"))
        for cid, n_items, lo, hi in (("c08", 30, 450, 800), ("c09", 36, 650, 1100)):
            items = mv.plan_chapter(load(cid), cid)
            self.assertEqual(len(items), n_items)
            total = 0.0
            for it in items:
                row = m.get(it["key"])
                self.assertIsNotNone(row, it["key"])
                self.assertEqual(row["hash"], it["hash"], f"{it['key']}: narration changed, rerun make_voice --main --chapter {cid}")
                self.assertTrue(10 <= row["duration"] <= 32, f"{it['key']}: {row['duration']}s")
                self.assertTrue((ROOT / "assets" / "audio" / "narration" / row["file"]).exists(), it["key"])
                total += row["duration"]
            self.assertTrue(lo <= total <= hi, f"{cid} total voice {total:.0f}s")


if __name__ == "__main__":
    unittest.main()
