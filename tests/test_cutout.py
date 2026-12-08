"""test_cutout.py - unit tests for tools/cutout.py and the licence filter in tools/fetch_images.py.

Role:      pin the image-pipeline invariants without network or real downloads.
Inputs:    synthetic Pillow images built in memory.
Outputs:   unittest results (python -m unittest discover -s tests).
Invariants pinned: white border-connected background becomes transparent; white pixels
           enclosed by the subject are kept; trim crops to the subject; an already
           transparent PNG passes through unchanged (only trimmed/resized); long side
           limits (1400 cutout / 2400 photo) hold and nothing is upscaled; crop/erase pre-step removes captions and crops by fractions; circle cut
           makes a transparent corner and opaque centre; licence filter accepts
           PD/CC0/CC BY/CC BY-SA and rejects NC/ND/GFDL/fair use/unknown.
Failure:   a failing assertion names the broken invariant.
"""
import sys
import unittest
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import cutout  # noqa: E402
import fetch_images  # noqa: E402


def white_bg_with_ring(w=200, h=120):
    """White background, a red ellipse with a white 'eye' disc inside it."""
    im = Image.new("RGB", (w, h), (255, 255, 255))
    d = ImageDraw.Draw(im)
    d.ellipse((40, 30, 160, 90), fill=(200, 30, 30))
    d.ellipse((90, 50, 110, 70), fill=(255, 255, 255))
    return im


class CutoutTests(unittest.TestCase):
    def test_white_background_removed(self):
        out = cutout.remove_background(white_bg_with_ring())
        a = np.asarray(out)[:, :, 3]
        self.assertEqual(a[2, 2], 0)
        self.assertEqual(a[117, 197], 0)
        self.assertEqual(a[60, 60], 255)

    def test_interior_white_kept(self):
        out = cutout.remove_background(white_bg_with_ring())
        a = np.asarray(out)[:, :, 3]
        self.assertEqual(a[60, 100], 255, "enclosed white (eye) must stay opaque")

    def test_edge_is_feathered(self):
        a = np.asarray(cutout.remove_background(white_bg_with_ring()))[:, :, 3]
        mid = a[(a > 0) & (a < 255)]
        self.assertGreater(mid.size, 20, "expected a soft 1-2 px edge")

    def test_trim_crops_to_subject(self):
        out = cutout.trim(cutout.remove_background(white_bg_with_ring()), pad=0)
        self.assertLessEqual(out.width, 125)
        self.assertLessEqual(out.height, 65)
        self.assertGreaterEqual(out.width, 115)

    def test_transparent_png_passthrough(self):
        im = Image.new("RGBA", (300, 100), (0, 0, 0, 0))
        ImageDraw.Draw(im).rectangle((100, 20, 199, 79), fill=(10, 200, 30, 255))
        self.assertTrue(cutout.has_transparency(im))
        out, kind, ext = cutout.process_image(im)
        self.assertEqual((kind, ext), ("passthrough", "png"))
        self.assertEqual(out.size, (100 + 4, 60 + 4))  # trimmed + 2 px pad each side
        px = np.asarray(out)
        self.assertEqual(tuple(px[30, 50]), (10, 200, 30, 255))  # colours untouched

    def test_opaque_image_is_not_passthrough(self):
        self.assertFalse(cutout.has_transparency(white_bg_with_ring()))

    def test_black_background_with_force(self):
        im = Image.new("RGBA", (100, 60), (0, 0, 0, 255))
        ImageDraw.Draw(im).rectangle((30, 20, 70, 40), fill=(200, 200, 200, 255))
        out, kind, _ = cutout.process_image(im, "cutout", 22, force=True)
        self.assertEqual(kind, "cutout")
        self.assertLessEqual(out.width, 50)

    def test_long_side_limit_and_no_upscale(self):
        big = Image.new("RGBA", (3000, 400), (0, 0, 0, 0))
        ImageDraw.Draw(big).rectangle((100, 10, 2899, 389), fill=(1, 2, 3, 255))
        out, _, _ = cutout.process_image(big)
        self.assertEqual(max(out.size), cutout.MAX_CUTOUT)
        small = cutout.fit(Image.new("RGB", (100, 50)), 1400)
        self.assertEqual(small.size, (100, 50))

    def test_photo_mode_limit(self):
        out, kind, ext = cutout.process_image(Image.new("RGB", (4000, 3000), (9, 9, 9)), "photo")
        self.assertEqual((kind, ext), ("photo", "jpg"))
        self.assertEqual(max(out.size), cutout.MAX_PHOTO)
        self.assertEqual(out.mode, "RGB")

    def test_crop_and_erase(self):
        im = white_bg_with_ring()
        ImageDraw.Draw(im).rectangle((10, 100, 50, 115), fill=(0, 0, 0))  # fake caption on the background
        out, kind, ext = cutout.process_image(im, "cutout", erase=[(0.0, 0.8, 0.3, 1.0)])
        a = np.asarray(out)[:, :, 3]
        self.assertEqual(out.size[1] < 100, True, "caption must not survive in the trimmed bbox")
        self.assertEqual(kind, "cutout")
        c = cutout.crop_erase(im, crop=(0.2, 0.25, 0.8, 0.75))
        self.assertEqual(c.size, (120, 60))
        self.assertEqual(a.max(), 255)

    def test_everywhere_removes_enclosed_background(self):
        im = Image.new("RGB", (100, 100), (255, 255, 255))
        d = ImageDraw.Draw(im)
        d.rectangle((10, 10, 90, 90), fill=(200, 30, 30))
        d.rectangle((40, 40, 60, 60), fill=(255, 255, 255))  # hole through the subject
        keep = np.asarray(cutout.remove_background(im))[:, :, 3]
        gone = np.asarray(cutout.remove_background(im, everywhere=True))[:, :, 3]
        self.assertEqual(keep[50, 50], 255, "default keeps enclosed white")
        self.assertEqual(gone[50, 50], 0, "everywhere=True removes it")

    def test_circle_cut(self):
        im = Image.new("RGB", (400, 400), (0, 0, 0))
        ImageDraw.Draw(im).ellipse((100, 100, 300, 300), fill=(40, 90, 200))
        out = cutout.circle_cut(im)
        a = np.asarray(out)[:, :, 3]
        self.assertEqual(a[0, 0], 0, "square corner must be transparent")
        self.assertEqual(a[a.shape[0] // 2, a.shape[1] // 2], 255)
        self.assertAlmostEqual(out.width, 196, delta=14)

    def test_flood_from_border_ignores_enclosed(self):
        cand = np.ones((9, 9), bool)
        cand[2:7, 2:7] = False
        cand[4, 4] = True  # enclosed island
        m = cutout.flood_from_border(cand)
        self.assertTrue(m[0, 0])
        self.assertFalse(m[4, 4])


class LicenceTests(unittest.TestCase):
    OK = ["Public domain", "CC0", "CC BY 4.0", "CC BY-SA 3.0", "CC BY-SA 4.0", "CC BY 2.0",
          "CC BY-SA 3.0 de", "CC BY 2.5", "PD-old-100", "Public Domain Mark"]
    BAD = ["CC BY-NC 4.0", "CC BY-NC-SA 3.0", "CC BY-ND 2.0", "CC BY-NC-ND 4.0", "GFDL",
           "Fair use", "", None, "No restrictions", "All rights reserved", "Copyrighted free use",
           "Unknown"]

    def test_accepts(self):
        for s in self.OK:
            self.assertTrue(fetch_images.is_allowed_license(s), s)

    def test_rejects(self):
        for s in self.BAD:
            self.assertFalse(fetch_images.is_allowed_license(s), s)

    def test_strip_html_author(self):
        h = '<a href="//x.org/u">Nobu Tamura</a> email:nobu@y.com (<a href="http://z">blog</a>)'
        self.assertNotIn("<", fetch_images.strip_html(h))
        self.assertNotIn("email", fetch_images.strip_html(h))
        self.assertTrue(fetch_images.strip_html(h).startswith("Nobu Tamura"))


class Iter3ImageTests(unittest.TestCase):
    """The 13 iteration-3 extra images: sourced, licensed, credited, files and meta in sync."""
    IDS = ["c01/horn_antenna", "c01/jwst", "c01/webb_deep_field", "c01/hubble_telescope", "c01/andromeda",
           "c05/sinosauropteryx", "c05/oviraptor", "c05/citipati_nest", "c05/mary_anning",
           "c05/archaeopteryx_fossil", "c05/sue_skeleton", "c05/kpg_boundary", "c05/endeavour_launch"]

    def test_chosen_plan_credits_meta_files(self):
        import json
        root = cutout.ROOT
        credits = {c["id"]: c for c in json.loads(cutout.CREDITS.read_text(encoding="utf-8"))}
        for i in self.IDS:
            ch, name = i.split("/")
            self.assertIn(i, fetch_images.CHOSEN, i)
            self.assertIn(i, cutout.PLAN, i)
            self.assertIn(i, credits, i)
            self.assertTrue(fetch_images.is_allowed_license(credits[i]["license"]), i)
            self.assertTrue(credits[i]["author"] and credits[i]["source"].startswith("https://commons.wikimedia.org/"), i)
            f = root / "assets" / "img" / credits[i]["file"]
            self.assertTrue(f.exists(), i)
            meta = json.loads((root / "assets" / "img" / ch / "meta.json").read_text(encoding="utf-8"))[name]
            self.assertEqual((meta["w"], meta["h"]), (credits[i]["w"], credits[i]["h"]), i)
            self.assertEqual(meta["file"], f.name, i)


class Iter4ImageTests(unittest.TestCase):
    """Iteration-4 images (chapters 6, 10, 11): every CHOSEN id is planned, credited, licensed, on disk and in meta.json."""

    def test_chosen_plan_credits_meta_files(self):
        import json
        root = cutout.ROOT
        credits = {c["id"]: c for c in json.loads(cutout.CREDITS.read_text(encoding="utf-8"))}
        ids = [i for i in fetch_images.CHOSEN if i.split("/")[0] in ("c06", "c10", "c11")]
        self.assertGreaterEqual(len(ids), 30)
        for i in ids:
            ch, name = i.split("/")
            self.assertIn(i, cutout.PLAN, i)
            self.assertIn(i, credits, i)
            self.assertTrue(fetch_images.is_allowed_license(credits[i]["license"]), i)
            self.assertNotIn("Email", credits[i]["author"], i)
            self.assertTrue(credits[i]["source"].startswith("https://commons.wikimedia.org/"), i)
            f = root / "assets" / "img" / credits[i]["file"]
            self.assertTrue(f.exists(), i)
            self.assertTrue(list((root / "assets" / "img" / "_src").glob(i.replace("/", "-") + ".*")), i)  # original + sidecar kept
            meta = json.loads((root / "assets" / "img" / ch / "meta.json").read_text(encoding="utf-8"))[name]
            self.assertEqual((meta["w"], meta["h"]), (credits[i]["w"], credits[i]["h"]), i)
            self.assertEqual(meta["file"], f.name, i)
            self.assertEqual(meta["credit"], i)

    def test_c11_war_and_unwanted_images_absent(self):
        """c11s02 (world wars) uses no images at all; nothing from that scene may be shipped."""
        import json
        names = json.loads((cutout.ROOT / "assets" / "img" / "c11" / "meta.json").read_text(encoding="utf-8"))
        for n in names:
            for bad in ("war", "poster", "trench", "flag", "soldier"):
                self.assertNotIn(bad, n)

    def test_seeds_remove_enclosed_background(self):
        """PLAN 'seeds': a white patch fully enclosed by the subject is removed only when seeded."""
        import numpy as np
        from PIL import Image
        arr = np.full((60, 60, 3), 255, np.uint8)
        arr[10:50, 10:50] = (30, 30, 30)       # dark ring
        arr[25:35, 25:35] = 255                # enclosed white hole
        im = Image.fromarray(arr, "RGB")
        plain, _, _ = cutout.process_image(im, "cutout", 20, erode=0)
        seeded, _, _ = cutout.process_image(im, "cutout", 20, erode=0, seeds=[(0.5, 0.5)])
        # the hole is opaque without a seed, transparent with one (sample the centre of each output)
        c = lambda o: np.asarray(o)[o.height // 2, o.width // 2, 3]  # noqa: E731
        self.assertGreater(c(plain), 200)
        self.assertLess(c(seeded), 40)


class Iter6ImageTests(unittest.TestCase):
    """Iteration-6 chapter 7 images: every c07 CHOSEN id is planned, licensed, credited, on disk, in meta.json."""
    REQUIRED = ["lucy_cast", "lucy_reconstruction", "laetoli_footprints", "oldowan_chopper", "hand_axe",
                "turkana_boy", "jebel_irhoud", "neanderthal", "hand_stencils", "chauvet_horses", "lascaux_painting"]

    def test_c07_required_present(self):
        for n in self.REQUIRED:
            self.assertIn("c07/" + n, fetch_images.CHOSEN, n)

    def test_chosen_plan_credits_meta_files(self):
        import json
        root = cutout.ROOT
        credits = {c["id"]: c for c in json.loads(cutout.CREDITS.read_text(encoding="utf-8"))}
        meta_all = json.loads((root / "assets" / "img" / "c07" / "meta.json").read_text(encoding="utf-8"))
        ids = [i for i in fetch_images.CHOSEN if i.startswith("c07/")]
        self.assertGreaterEqual(len(ids), 11)
        for i in ids:
            name = i.split("/")[1]
            self.assertIn(i, cutout.PLAN, i)
            self.assertIn(i, credits, i)
            self.assertTrue(fetch_images.is_allowed_license(credits[i]["license"]), i)
            self.assertTrue(credits[i]["author"] and credits[i]["source"].startswith("https://commons.wikimedia.org/"), i)
            f = root / "assets" / "img" / credits[i]["file"]
            self.assertTrue(f.exists(), i)
            self.assertTrue(list((root / "assets" / "img" / "_src").glob(i.replace("/", "-") + ".*")), i)
            meta = meta_all[name]
            self.assertEqual((meta["w"], meta["h"]), (credits[i]["w"], credits[i]["h"]), i)
            self.assertEqual(meta["file"], f.name, i)
            self.assertEqual(meta["credit"], i)

    def test_c07_unwanted_images_absent(self):
        """No fighting, hunter, shaft-scene or child-in-photo files may be chosen for chapter 7."""
        for i, (title, _) in fetch_images.CHOSEN.items():
            if i.startswith("c07/"):
                for bad in ("fighting", "Jäger", "mit Mädchen", "girl", "shaft"):
                    self.assertNotIn(bad.lower(), title.lower(), i)


class Iter7ImageTests(unittest.TestCase):
    """Iteration-7 chapter 8 and chapter 9 images: every c08/c09 CHOSEN id is planned, licensed, credited, on disk, in meta.json,
    and the banned war / fear subjects stay out."""
    REQUIRED_C08 = ["flint_sickle", "einkorn_wheat", "saddle_quern", "catalhoyuk_reconstruction", "jericho_tower",
                    "hemudu_rice_bowl", "proto_cuneiform", "school_tablet", "ljubljana_wheel", "giza_pyramids",
                    "hieroglyphs", "rosetta_stone", "olympia_stadium", "epidaurus_theatre", "parthenon", "via_appia",
                    "pont_du_gard", "colosseum", "beacon_tower", "great_wall"]
    REQUIRED_C09 = ["hat_mon_temple", "elephant", "linh_xung_stele", "bach_dang_stakes", "kiep_bac_temple", "tay_son_drum"]

    def test_required_present(self):
        for n in self.REQUIRED_C08:
            self.assertIn("c08/" + n, fetch_images.CHOSEN, n)
        for n in self.REQUIRED_C09:
            self.assertIn("c09/" + n, fetch_images.CHOSEN, n)

    def test_chosen_plan_credits_meta_files(self):
        import json
        root = cutout.ROOT
        credits = {c["id"]: c for c in json.loads(cutout.CREDITS.read_text(encoding="utf-8"))}
        for ch in ("c08", "c09"):
            meta_all = json.loads((root / "assets" / "img" / ch / "meta.json").read_text(encoding="utf-8"))
            for i in [i for i in fetch_images.CHOSEN if i.startswith(ch + "/")]:
                name = i.split("/")[1]
                self.assertIn(i, cutout.PLAN, i)
                self.assertIn(i, credits, i)
                self.assertTrue(fetch_images.is_allowed_license(credits[i]["license"]), i)
                self.assertTrue(credits[i]["author"] and credits[i]["source"].startswith("https://commons.wikimedia.org/"), i)
                f = root / "assets" / "img" / credits[i]["file"]
                self.assertTrue(f.exists(), i)
                self.assertTrue(list((root / "assets" / "img" / "_src").glob(i.replace("/", "-") + ".*")), i)
                meta = meta_all[name]
                self.assertEqual((meta["w"], meta["h"]), (credits[i]["w"], credits[i]["h"]), i)
                self.assertEqual(meta["file"], f.name, i)
                self.assertEqual(meta["credit"], i)

    def test_banned_subjects_absent(self):
        """No war side of the Standard of Ur, gladiator / Medinet-Habu battle / terracotta army / modern-statue files."""
        for i, (title, _) in fetch_images.CHOSEN.items():
            if i.startswith(("c08/", "c09/")):
                for bad in ("war", "gladiator", "battle", "terracotta", "statue", "statue of", "Seti"):
                    self.assertNotIn(bad.lower(), title.lower().replace("warm", ""), i)

    def test_wikitext_template_filter(self):
        """A file whose wikitext carries an NC / ND / fair-use template is refused even if the API short name looks free."""
        bad = fetch_images._TPL_BAD
        for t in ("cc-by-nc-3.0", "Cc-by-nd-2.0", "Fair use", "Copyrighted free use", "cc-by-nc-sa-4.0"):
            self.assertTrue(bad.search(t), t)
        for t in ("cc-by-sa-4.0", "self|cc-by-4.0", "PD-self", "cc-zero", "PD-user|Bình Giang"):
            self.assertFalse(bad.search(t), t)


if __name__ == "__main__":
    unittest.main()
