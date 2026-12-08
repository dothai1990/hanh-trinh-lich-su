#!/usr/bin/env python3
"""cutout.py - turn downloaded originals (assets/img/_src) into app-ready images.

Role:      Build-time image processing (Pillow + numpy only, never at runtime).
Inputs:    assets/img/_src/<chapter>-<name>.<ext> + sidecar <file>.json written by
           fetch_images.py; PLAN (below) says how each id is processed.
Outputs:   assets/img/<chapter>/<name>.png (transparent cut-out, trimmed, long side
           <= 1400 px) or .jpg (photo mode, long side <= 2400 px), and
           assets/credits.json (one record per shipped image).
Modes:     cutout  - if the source already has real transparency: pass-through (trim
                     + resize only). Otherwise the flat background colour is
                     estimated from the image border and flood-filled from the
                     borders into alpha (interior pixels of the same colour, e.g.
                     white feathers, are kept because they are not border-connected),
                     eroded 1 px against halos and feathered ~1.2 px.
           grabcut - for subjects on a textured background (the rooster photo): OpenCV
                     GrabCut inside a rectangle given in PLAN (`rect` as fractions
                     x0,y0,x1,y1), stray specks dropped (build-time optional dependency
                     opencv-python-headless; not needed for any other mode or the tests).
           photo   - whole picture, RGB .jpg, long side <= 2400.
           circle  - bright disc on dark space (the Earth): found by threshold,
                     cropped square, circular alpha with a 1.5 px feather -> .png.
Invariants: never upscales; output alpha is 0..255 with a fully transparent
           border-connected background; the input file is never modified.
           PLAN "force": True skips the pass-through test (source has a fake opaque
           background although it carries an alpha channel).
           PLAN "crop": (x0,y0,x1,y1) fractions keeps only that part of the source;
           PLAN "erase": [(x0,y0,x1,y1), ...] fractions are painted with the border
           colour before background removal (removes captions / scale bars / signatures
           that sit on the flat background; never use it over the subject).
           PLAN "everywhere": True removes background-coloured pixels anywhere (gaps
           between legs), not only border-connected ones; PLAN "erode": N px (default 1)
           trims halo fringes; PLAN "hints": {"bg": [rects], "fg": [rects]} (grabcut only,
           fractions of the cropped image) marks sure background / sure subject; "min_part": f drops detached pieces smaller than
           f x the main piece (default 0.01).
           PLAN "seeds": [(x, y), ...] fractions of extra flood-fill start points, so a patch
           of background enclosed by the subject (arm gap, triangle between two struts) goes too.
           Crop/erase are applied first, on the original pixels, and the original file stays
           untouched.
Failure:   a missing/unreadable source raises (build_all reports it and goes on);
           an image whose background removal would delete > 85 % of the pixels is
           reported as suspicious and returned untouched in alpha (so the caller
           notices instead of shipping garbage).
Usage:     python tools/cutout.py            # all sidecars in _src
           python tools/cutout.py c05/trex   # one id
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "assets" / "img" / "_src"
IMG_DIR = ROOT / "assets" / "img"
CREDITS = ROOT / "assets" / "credits.json"

MAX_CUTOUT = 1400
MAX_PHOTO = 2400

# per-id processing; default is mode "cutout" with tolerance 28
PLAN = {
    "c01/hubble_udf": {"mode": "photo"},
    "c01/crab_nebula": {"mode": "photo"},
    "c01/earth": {"mode": "circle"},
    "c05/ichthyosaurus": {"mode": "cutout", "tol": 22, "force": True},
    # ---- iteration 2 (chapters 2-4) ----
    "c02/sun": {"mode": "photo"},
    "c02/hl_tauri": {"mode": "photo"},
    "c02/jupiter": {"mode": "circle"},
    "c02/moon": {"mode": "circle"},
    "c02/mars": {"mode": "circle"},
    "c02/saturn": {"mode": "cutout", "tol": 30},
    "c03/black_smoker": {"mode": "photo"},
    "c03/vent_life": {"mode": "photo"},
    "c03/stromatolites": {"mode": "photo"},
    "c03/banded_iron": {"mode": "photo"},
    "c03/dickinsonia_fossil": {"mode": "photo"},
    "c03/charnia_fossil": {"mode": "photo"},
    "c03/dickinsonia": {"mode": "cutout", "tol": 30, "force": True},
    "c03/trilobite": {"mode": "cutout", "tol": 30, "erase": [(0.78, 0.1, 0.96, 0.32)]},
    "c03/anomalocaris": {"mode": "cutout", "tol": 30, "erase": [(0.8, 0.88, 1.0, 1.0)]},
    "c03/opabinia": {"mode": "cutout", "tol": 30, "erase": [(0.8, 0.85, 1.0, 1.0)]},
    "c03/hallucigenia": {"mode": "cutout", "tol": 30, "everywhere": True},
    "c03/pikaia": {"mode": "cutout", "tol": 30, "force": True},
    "c04/meganeura": {"mode": "cutout", "tol": 14, "erase": [(0.0, 0.66, 0.40, 1.0), (0.54, 0.64, 1.0, 1.0)]},
    "c04/acanthostega": {"mode": "cutout", "tol": 30, "force": True},
    "c04/dimetrodon": {"mode": "cutout", "tol": 30, "force": True},
    "c04/tiktaalik": {"mode": "cutout", "tol": 12, "force": True, "erode": 0},
    "c04/lepidodendron": {"mode": "cutout", "tol": 30, "force": True},
    "c04/lystrosaurus": {"mode": "cutout", "tol": 24},
    # ---- iteration 3 (explore scenes + cards) ----
    "c01/horn_antenna": {"mode": "photo"},
    "c01/jwst": {"mode": "cutout"},
    "c01/webb_deep_field": {"mode": "photo"},
    "c01/hubble_telescope": {"mode": "cutout"},
    "c01/andromeda": {"mode": "photo"},
    "c05/sinosauropteryx": {"mode": "cutout"},
    "c05/oviraptor": {"mode": "cutout"},
    "c05/citipati_nest": {"mode": "photo"},
    "c05/mary_anning": {"mode": "photo"},
    "c05/archaeopteryx_fossil": {"mode": "photo"},
    "c05/sue_skeleton": {"mode": "photo"},
    "c05/kpg_boundary": {"mode": "photo", "crop": (0.12, 0.08, 0.93, 0.90)},
    "c05/endeavour_launch": {"mode": "photo"},
    "c05/chicken": {"mode": "grabcut", "rect": (0.22, 0.12, 0.97, 0.80), "work": 1000},
    # ---- iteration 4 (chapters 6, 10, 11) ----
    "c06/eohippus": {"mode": "grabcut", "rect": (0.10, 0.17, 0.90, 0.81), "work": 1200, "hints": {"bg": [(0.54, 0.62, 0.65, 0.76)]}},
    "c06/gastornis": {"mode": "cutout", "tol": 24, "erase": [(0.66, 0.78, 1.0, 0.92)]},
    "c06/early_primate": {"mode": "cutout", "tol": 24, "seeds": [(0.402, 0.758)]},
    "c06/pakicetus": {"mode": "grabcut", "rect": (0.04, 0.08, 0.97, 0.88), "work": 1400, "hints": {"bg": [(0.0, 0.86, 1.0, 1.0), (0.04, 0.79, 0.34, 0.86), (0.56, 0.82, 0.64, 0.88), (0.78, 0.80, 0.97, 0.88)], "min_part": 0.1}},
    "c06/ambulocetus": {"mode": "cutout", "tol": 24},
    "c06/rodhocetus": {"mode": "grabcut", "rect": (0.02, 0.1, 0.98, 0.95), "work": 1000},
    "c06/basilosaurus": {"mode": "cutout"},
    "c06/blue_whale": {"mode": "cutout", "tol": 24},
    "c06/woolly_mammoth": {"mode": "grabcut", "rect": (0.2, 0.05, 0.97, 0.87), "work": 1200, "hints": {"bg": [(0.50, 0.68, 0.60, 0.80), (0.72, 0.70, 0.78, 0.80), (0.62, 0.04, 0.97, 0.10), (0.70, 0.10, 0.97, 0.22), (0.80, 0.22, 0.97, 0.32), (0.88, 0.32, 0.99, 0.42), (0.93, 0.42, 0.99, 0.52), (0.50, 0.05, 0.70, 0.095), (0.87, 0.66, 0.99, 0.90)], "min_part": 0.1}},
    "c06/woolly_rhino": {"mode": "cutout", "tol": 22, "seeds": [(0.823, 0.707)]},
    "c06/smilodon": {"mode": "cutout", "tol": 24},
    "c06/megatherium": {"mode": "cutout", "tol": 24},
    "c10/catalan_atlas": {"mode": "photo"},
    "c10/bactrian_camel": {"mode": "grabcut", "rect": (0.1, 0.08, 0.68, 0.9), "work": 1200, "hints": {"min_part": 0.1}},
    "c10/silkworm": {"mode": "photo", "crop": (0.0, 0.22, 1.0, 0.58)},
    "c10/marco_polo": {"mode": "cutout", "tol": 24},
    "c10/castle_photo": {"mode": "photo"},
    "c10/armour": {"mode": "cutout", "tol": 14, "seeds": [(0.335, 0.392), (0.656, 0.395), (0.717, 0.402)]},
    "c10/tribute_giraffe": {"mode": "photo", "max": 1280},
    "c10/victoria_ship": {"mode": "photo"},
    "c10/watt_engine": {"mode": "photo", "crop": (0.06, 0.14, 0.96, 0.93)},
    "c10/rocket": {"mode": "cutout", "tol": 24, "seeds": [(0.269, 0.343), (0.407, 0.753), (0.862, 0.763), (0.57, 0.416), (0.676, 0.76), (0.579, 0.767), (0.189, 0.638), (0.136, 0.742), (0.459, 0.712), (0.563, 0.563), (0.269, 0.78), (0.546, 0.521), (0.851, 0.682), (0.367, 0.547)]},
    "c10/factory_engraving": {"mode": "photo", "crop": (0.03, 0.05, 0.97, 0.93)},
    "c10/volta_pile": {"mode": "cutout", "tol": 24},
    "c10/edison_bulb": {"mode": "photo", "max": 1280},
    "c10/bell_telephone": {"mode": "grabcut", "rect": (0.08, 0.08, 0.92, 0.95), "work": 1200, "hints": {"fg": [(0.78, 0.54, 0.86, 0.62)]}},
    "c11/leonardo_sketch": {"mode": "photo", "crop": (0.0, 0.0, 1.0, 0.72)},
    "c11/montgolfier": {"mode": "grabcut", "crop": (0.2, 0.085, 0.8, 0.62), "rect": (0.02, 0.02, 0.98, 0.98), "work": 1200},
    "c11/wright_flyer": {"mode": "photo"},
    "c11/sputnik": {"mode": "photo"},
    "c11/saturn_v_launch": {"mode": "photo", "max": 1280},   # card-only photos: 1280 px keeps tablet memory low
    "c11/aldrin_moon": {"mode": "photo", "max": 1280},
    "c11/bootprint": {"mode": "photo", "max": 1280},
    "c11/earthrise": {"mode": "photo"},
    "c11/eniac": {"mode": "photo"},
    "c11/first_web_server": {"mode": "photo"},
    "c11/pham_tuan": {"mode": "photo", "crop": (0.06, 0.07, 0.94, 0.70), "max": 1000},   # head-and-shoulders crop of a tall portrait; card-only photo
    "c09/ngoc_lu_drum": {"mode": "photo"},
    # ---- iteration 7 (chapter 8 + chapter 9 rest; card photos 1280 px, textures 2400 px) ----
    "c08/flint_sickle": {"mode": "photo", "max": 1280, "crop": (0.0, 0.2, 1.0, 1.0)},
    "c08/einkorn_wheat": {"mode": "photo", "max": 1280, "erase": [(0.0, 0.84, 0.14, 0.95)]},
    "c08/saddle_quern": {"mode": "photo", "max": 1280},
    "c08/catalhoyuk_reconstruction": {"mode": "photo", "max": 1280},
    "c08/jericho_tower": {"mode": "photo", "max": 1280},
    "c08/hemudu_rice_bowl": {"mode": "photo", "max": 1280},
    "c08/proto_cuneiform": {"mode": "photo", "max": 1280},
    "c08/school_tablet": {"mode": "photo", "max": 1280},
    "c08/ljubljana_wheel": {"mode": "photo", "max": 1280},
    "c08/giza_pyramids": {"mode": "photo", "max": 1280, "crop": (0.0, 0.0, 1.0, 0.85)},
    "c08/rosetta_stone": {"mode": "photo", "max": 1280},
    "c08/olympia_stadium": {"mode": "photo", "max": 1280},
    "c08/epidaurus_theatre": {"mode": "photo", "max": 1280},
    "c08/parthenon": {"mode": "photo", "max": 1280},
    "c08/via_appia": {"mode": "photo", "max": 1280, "crop": (0.0, 0.1, 1.0, 1.0)},
    "c08/pont_du_gard": {"mode": "photo", "max": 1280},
    "c08/colosseum": {"mode": "photo", "max": 1280},
    "c08/beacon_tower": {"mode": "photo", "max": 1280},
    "c08/great_wall": {"mode": "photo", "max": 1280},
    "c08/gobekli_tepe": {"mode": "photo", "max": 1280},
    "c08/ziggurat_ur": {"mode": "photo", "max": 1280},
    "c08/nile_today": {"mode": "photo", "max": 1280},
    "c08/olive_wreath": {"mode": "photo", "max": 1280},
    "c08/pantheon_dome": {"mode": "photo", "max": 1280},
    "c08/great_wall_1907": {"mode": "photo", "max": 1280},
    "c08/han_wall_ruins": {"mode": "photo", "max": 1280},
    "c08/standard_ur_peace": {"mode": "photo", "max": 1280},
    "c08/hieroglyphs": {"mode": "photo", "max": 2048},
    "c08/wild_goat": {"mode": "grabcut", "rect": (0.12, 0.06, 0.78, 0.98), "work": 1400, "erode": 0, "hints": {"min_part": 0.05, "bg": [(0.5, 0.58, 0.62, 0.8), (0.12, 0.62, 0.36, 0.97), (0.12, 0.06, 0.205, 0.19), (0.12, 0.06, 0.22, 0.09), (0.31, 0.06, 0.56, 0.18), (0.5, 0.82, 0.62, 0.98), (0.0, 0.0, 1.0, 0.06), (0.243, 0.07, 0.282, 0.17), (0.43, 0.08, 0.5, 0.19), (0.5, 0.08, 0.56, 0.155), (0.37, 0.17, 0.43, 0.255), (0.12, 0.16, 0.2, 0.215), (0.12, 0.25, 0.2, 0.3), (0.36, 0.6, 0.388, 0.93), (0.46, 0.84, 0.52, 0.93), (0.36, 0.89, 0.43, 0.94)], "fg": [(0.45, 0.15, 0.7, 0.42), (0.23, 0.3, 0.3, 0.5), (0.4, 0.62, 0.43, 0.8), (0.69, 0.5, 0.72, 0.72), (0.4, 0.82, 0.42, 0.9), (0.222, 0.1, 0.238, 0.19), (0.28, 0.09, 0.3, 0.18), (0.17, 0.225, 0.2, 0.245), (0.235, 0.22, 0.3, 0.285), (0.32, 0.2, 0.34, 0.25)]}},
    "c08/domestic_goat": {"mode": "grabcut", "rect": (0.05, 0.08, 0.89, 0.8), "work": 1400, "hints": {"min_part": 0.02, "bg": [(0.43, 0.6, 0.505, 0.76), (0.0, 0.0, 0.04, 1.0), (0.2, 0.7, 0.24, 0.78), (0.64, 0.5, 0.8, 0.77)], "fg": [(0.3, 0.3, 0.6, 0.5), (0.78, 0.15, 0.84, 0.28), (0.54, 0.55, 0.56, 0.7), (0.6, 0.55, 0.62, 0.7), (0.26, 0.55, 0.29, 0.7)]}},
    "c09/hat_mon_temple": {"mode": "photo", "max": 1280},
    "c09/linh_xung_stele": {"mode": "photo", "max": 1280, "crop": (0.0, 0.0, 1.0, 0.85)},
    "c09/bach_dang_stakes": {"mode": "photo", "max": 1280, "crop": (0.0, 0.0, 1.0, 0.955)},
    "c09/kiep_bac_temple": {"mode": "photo", "max": 1280, "crop": (0.0, 0.2, 1.0, 0.69)},
    "c09/tay_son_drum": {"mode": "photo", "max": 1280, "crop": (0.0, 0.25, 0.92, 1.0)},
    "c09/peach_blossom": {"mode": "photo", "max": 1280},
    "c09/nqsh_1924_page": {"mode": "photo", "max": 1280, "crop": (0.02, 0.07, 0.98, 0.55)},
    "c09/song_cau": {"mode": "photo", "max": 1280},
    "c09/bach_dang_replica": {"mode": "photo", "max": 1280},
    "c09/pho_minh_tower": {"mode": "photo", "max": 1280},
    "c09/elephant": {"mode": "cutout"},
    # ---- iteration 6 (chapter 7; reconstructions are cropped to head and shoulders) ----
    "c07/lucy_cast": {"mode": "photo"},
    "c07/lucy_reconstruction": {"mode": "grabcut", "crop": (0.12, 0.03, 0.88, 0.29), "rect": (0.02, 0.02, 0.98, 0.99), "work": 1200},
    "c07/laetoli_footprints": {"mode": "photo"},
    "c07/oldowan_chopper": {"mode": "photo"},
    "c07/hand_axe": {"mode": "photo"},
    "c07/turkana_boy": {"mode": "photo", "crop": (0.0, 0.0, 1.0, 0.62)},
    "c07/jebel_irhoud": {"mode": "photo", "crop": (0.1, 0.0, 0.9, 0.33)},
    "c07/neanderthal": {"mode": "photo", "crop": (0.08, 0.0, 0.95, 0.60)},
    "c07/hand_stencils": {"mode": "photo"},
    "c07/chauvet_horses": {"mode": "photo"},
    "c07/lascaux_painting": {"mode": "photo"},
    "c07/chimpanzee": {"mode": "photo"},
    "c07/lascaux_megaloceros": {"mode": "photo"},
    "c07/jebel_irhoud_skull": {"mode": "photo"},
    "c07/bone_needle": {"mode": "photo"},
    "c07/bone_flute": {"mode": "photo", "crop": (0.0, 0.15, 0.82, 0.95)},
    "c07/homo_habilis": {"mode": "photo"},
}

CHANGE_TEXT = {
    "photo": "resized, JPEG recompressed",
    "circle": "cropped to the globe and background removed (circular cut), resized",
    "cutout": "background removed, trimmed, resized",
    "grabcut": "background removed (GrabCut), trimmed, resized",
    "passthrough": "trimmed, resized (source already transparent)",
}


# ---------------------------------------------------------------- core functions
def has_transparency(im, min_fraction=0.02):
    """True if the image already carries a meaningful alpha channel."""
    if im.mode not in ("RGBA", "LA", "P"):
        return False
    a = np.asarray(im.convert("RGBA"))[:, :, 3]
    return float((a < 250).mean()) >= min_fraction


def border_color(rgb):
    """Median colour of the 1-px image border (the assumed flat background)."""
    h, w = rgb.shape[:2]
    ring = np.concatenate([rgb[0, :], rgb[h - 1, :], rgb[:, 0], rgb[:, w - 1]])
    return np.median(ring.reshape(-1, 3), axis=0)


def background_mask(rgb, tol=28, everywhere=False, seeds=None):
    """Boolean mask of pixels within `tol` of the border colour: border-connected ones
    only, or (everywhere=True) every such pixel, so background seen through gaps in the
    subject (between legs) goes too. everywhere=True also removes interior pixels of
    the same colour, so use it only when the subject has none."""
    h, w = rgb.shape[:2]
    bg = border_color(rgb)
    dist = np.sqrt(((rgb.astype(np.float32) - bg) ** 2).sum(axis=2))
    return (dist <= tol) if everywhere else flood_from_border(dist <= tol, seeds)


def flood_from_border(cand, seeds=None):
    """4-connected flood fill of True pixels reachable from the image border (pure Python,
    iterative; ~1-2 s for a 1400x600 image). `seeds` = extra start points as fractions
    (x, y): an enclosed patch of background (the gap between an arm and a body) is removed
    too when a seed lies inside it."""
    h, w = cand.shape
    free = bytearray(cand.astype(np.uint8).tobytes())  # 1 = candidate, not yet visited
    seen = bytearray(h * w)
    stack = []
    for x in range(w):
        stack += [x, (h - 1) * w + x]
    for y in range(h):
        stack += [y * w, y * w + w - 1]
    for sx, sy in (seeds or []):
        stack.append(min(h - 1, int(sy * h)) * w + min(w - 1, int(sx * w)))
    while stack:
        i = stack.pop()
        if not free[i] or seen[i]:
            continue
        seen[i] = 1
        x = i % w
        if x > 0:
            stack.append(i - 1)
        if x < w - 1:
            stack.append(i + 1)
        if i >= w:
            stack.append(i - w)
        if i < (h - 1) * w:
            stack.append(i + w)
    return np.frombuffer(bytes(seen), dtype=np.uint8).reshape(h, w).astype(bool)


def remove_background(im, tol=28, feather=1.2, erode=1, everywhere=False, seeds=None):
    """RGBA image whose border-connected flat background is transparent."""
    rgba = im.convert("RGBA")
    arr = np.asarray(rgba).copy()
    bgm = background_mask(arr[:, :, :3], tol, everywhere, seeds)
    fg = Image.fromarray((~bgm).astype(np.uint8) * 255, "L")
    for _ in range(erode):
        fg = fg.filter(ImageFilter.MinFilter(3))
    if feather > 0:
        fg = fg.filter(ImageFilter.GaussianBlur(feather))
    arr[:, :, 3] = np.asarray(fg)
    return Image.fromarray(arr, "RGBA")


def trim(im, thresh=8, pad=2):
    """Crop to the bounding box of alpha > thresh (plus `pad` px)."""
    a = np.asarray(im.convert("RGBA"))[:, :, 3]
    ys, xs = np.where(a > thresh)
    if len(xs) == 0:
        return im
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + 1 + pad, im.width)
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + 1 + pad, im.height)
    return im.crop((int(x0), int(y0), int(x1), int(y1)))


def fit(im, max_side):
    """Downscale so the long side <= max_side (never upscales)."""
    s = max_side / max(im.size)
    if s >= 1:
        return im
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)


def grabcut_alpha(im, rect, work=1000, iters=6, feather=1.0, erode=1, hints=None):
    """RGBA via OpenCV GrabCut on a textured background. `rect` = fractions (x0,y0,x1,y1).
    `hints` (optional) = {"bg": [rect, ...], "fg": [rect, ...]} fraction rects marked as sure
    background / sure subject before the run (floor, grass, signature, a gap between legs);
    hints["min_part"] (default 0.01) drops detached specks smaller than that share of the main piece."""
    import cv2  # optional build-time dependency
    rgb = np.asarray(im.convert("RGB"))
    h, w = rgb.shape[:2]
    s = min(1.0, work / max(h, w))
    sm = cv2.resize(rgb, None, fx=s, fy=s, interpolation=cv2.INTER_AREA) if s < 1 else rgb.copy()
    sh, sw = sm.shape[:2]
    r = (int(sw * rect[0]), int(sh * rect[1]), int(sw * (rect[2] - rect[0])), int(sh * (rect[3] - rect[1])))
    mask = np.zeros((sh, sw), np.uint8)
    hints = hints or {}
    if hints.get("bg") or hints.get("fg"):
        mask[:] = cv2.GC_BGD
        mask[r[1]:r[1] + r[3], r[0]:r[0] + r[2]] = cv2.GC_PR_FGD
        for key, val in (("bg", cv2.GC_BGD), ("fg", cv2.GC_FGD)):
            for q in hints.get(key, []):
                mask[int(sh * q[1]):int(sh * q[3]), int(sw * q[0]):int(sw * q[2])] = val
        cv2.grabCut(cv2.cvtColor(sm, cv2.COLOR_RGB2BGR), mask, None,
                    np.zeros((1, 65)), np.zeros((1, 65)), iters, cv2.GC_INIT_WITH_MASK)
    else:
        cv2.grabCut(cv2.cvtColor(sm, cv2.COLOR_RGB2BGR), mask, r,
                    np.zeros((1, 65)), np.zeros((1, 65)), iters, cv2.GC_INIT_WITH_RECT)
    fgm = np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(fgm, connectivity=8)
    if n > 1:  # keep the main body and any sizeable part, drop specks
        big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        keep = [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] >= hints.get("min_part", 0.01) * stats[big, cv2.CC_STAT_AREA]]
        fgm = np.where(np.isin(lab, keep), 255, 0).astype(np.uint8)
    a = Image.fromarray(fgm, "L").resize((w, h), Image.LANCZOS)
    for _ in range(erode):
        a = a.filter(ImageFilter.MinFilter(3))
    if feather > 0:
        a = a.filter(ImageFilter.GaussianBlur(feather))
    out = im.convert("RGBA")
    out.putalpha(a)
    return out


def circle_cut(im, luma_thresh=45, feather=1.5, inset=2):
    """Find a bright disc on a dark background, crop it square, make the rest transparent."""
    rgb = np.asarray(im.convert("RGB")).astype(np.float32)
    luma = rgb @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    ys, xs = np.where(luma > luma_thresh)
    # robust extent: ignore stray bright stars outside the disc
    x0, x1 = np.percentile(xs, [0.5, 99.5])
    y0, y1 = np.percentile(ys, [0.5, 99.5])
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    r = min(x1 - x0, y1 - y0) / 2 - inset
    s = int(2 * r)
    box = (int(cx - r), int(cy - r), int(cx - r) + s, int(cy - r) + s)
    sq = im.convert("RGB").crop(box)
    k = 4  # supersample the mask for a smooth rim
    m = Image.new("L", (s * k, s * k), 0)
    ImageDraw.Draw(m).ellipse((0, 0, s * k - 1, s * k - 1), fill=255)
    m = m.resize((s, s), Image.LANCZOS)
    if feather > 0:
        m = m.filter(ImageFilter.GaussianBlur(feather / 2))
    out = sq.convert("RGBA")
    out.putalpha(m)
    return out


def crop_erase(im, crop=None, erase=None):
    """Optional PLAN pre-step: crop to a fraction rect, then paint fraction rects with
    the border colour (text/scale-bar removal). Returns a new RGBA/RGB image."""
    if crop:
        w, h = im.size
        im = im.crop((round(crop[0] * w), round(crop[1] * h), round(crop[2] * w), round(crop[3] * h)))
    if erase:
        im = im.convert("RGB")
        fill = tuple(int(v) for v in border_color(np.asarray(im)))
        d = ImageDraw.Draw(im)
        w, h = im.size
        for r in erase:
            d.rectangle((round(r[0] * w), round(r[1] * h), round(r[2] * w), round(r[3] * h)), fill=fill)
    return im


def process_image(im, mode="cutout", tol=28, rect=None, work=1000, force=False,
                  crop=None, erase=None, everywhere=False, erode=1, hints=None, seeds=None, maxside=None):
    """Apply one mode to a PIL image; returns (image, kind-of-change, ext).
    `maxside` (PLAN key "max") caps the longest side of a "photo" (default MAX_PHOTO): card-only photos
    that are shown small do not need 2400 px (each decoded 1920x2400 image is ~18 MB on a tablet)."""
    im = crop_erase(im, crop, erase)
    if mode == "photo":
        return fit(im.convert("RGB"), maxside or MAX_PHOTO), "photo", "jpg"
    if mode == "circle":
        return fit(circle_cut(im), MAX_CUTOUT), "circle", "png"
    if mode == "grabcut":
        return fit(trim(grabcut_alpha(im, rect, work, hints=hints)), MAX_CUTOUT), "grabcut", "png"
    if has_transparency(im) and not force:
        out, kind = im.convert("RGBA"), "passthrough"
    else:
        out, kind = remove_background(im, tol, erode=erode, everywhere=everywhere, seeds=seeds), "cutout"
        a = np.asarray(out)[:, :, 3]
        if (a < 8).mean() > 0.85 and kind == "cutout":
            print("  WARNING: >85 % of pixels removed - check this image by eye", file=sys.stderr)
    return fit(trim(out), MAX_CUTOUT), kind, "png"


# ---------------------------------------------------------------- batch driver
def _sidecars():
    return sorted(SRC_DIR.glob("*.json"))


def build_one(sidecar_path, only=None):
    """Process the original described by one sidecar; returns its credit record."""
    rec = json.loads(Path(sidecar_path).read_text(encoding="utf-8"))
    asset_id = rec["id"]
    if only and asset_id not in only:
        return None
    plan = PLAN.get(asset_id, {})
    src = SRC_DIR / rec["src_file"]
    im = Image.open(src)
    im.load()
    out, kind, ext = process_image(im, plan.get("mode", "cutout"), plan.get("tol", 28),
                                   plan.get("rect"), plan.get("work", 1000), plan.get("force", False),
                                   plan.get("crop"), plan.get("erase"),
                                   plan.get("everywhere", False), plan.get("erode", 1),
                                   plan.get("hints"), plan.get("seeds"), plan.get("max"))
    chapter, name = asset_id.split("/")
    dest = IMG_DIR / chapter / f"{name}.{ext}"
    dest.parent.mkdir(parents=True, exist_ok=True)
    if ext == "jpg":
        out.save(dest, "JPEG", quality=88, optimize=True, progressive=True)
    else:
        out.save(dest, "PNG", optimize=True)
    print(f"[{asset_id}] {kind}: {src.name} -> {dest.relative_to(ROOT)} {out.size}")
    credit = {k: rec[k] for k in ("id", "title", "author", "license", "licenseUrl", "source")}
    credit["changes"] = CHANGE_TEXT[kind]
    credit["file"] = f"{chapter}/{name}.{ext}"
    credit["w"], credit["h"] = out.size
    return credit


def sync_meta(credits):
    """Keep w/h/file in assets/img/<chapter>/meta.json equal to the files just written.
    The other fields (facing, ranges, ...) are hand-inspected and never touched here."""
    for c in credits:
        chapter, name = c["id"].split("/")
        mp = IMG_DIR / chapter / "meta.json"
        if not mp.exists():
            continue
        meta = json.loads(mp.read_text(encoding="utf-8"))
        if name in meta:
            meta[name].update({"file": Path(c["file"]).name, "w": c["w"], "h": c["h"]})
            mp.write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")


def build_all(only=None):
    """Process every sidecar (or just `only` ids) and rewrite assets/credits.json."""
    existing = {}
    if CREDITS.exists():
        try:
            existing = {c["id"]: c for c in json.loads(CREDITS.read_text(encoding="utf-8"))}
        except Exception:  # noqa: BLE001 - corrupt file: rebuild from sidecars
            existing = {}
    failed = 0
    for sc in _sidecars():
        try:
            c = build_one(sc, only)
            if c:
                existing[c["id"]] = c
        except Exception as e:  # noqa: BLE001
            print(f"ERROR {sc.name}: {e}", file=sys.stderr)
            failed += 1
    sync_meta(existing.values())
    CREDITS.parent.mkdir(parents=True, exist_ok=True)
    CREDITS.write_text(
        json.dumps(sorted(existing.values(), key=lambda c: c["id"]), ensure_ascii=False, indent=2),
        encoding="utf-8")
    return failed


if __name__ == "__main__":
    sys.exit(1 if build_all(set(sys.argv[1:]) or None) else 0)
