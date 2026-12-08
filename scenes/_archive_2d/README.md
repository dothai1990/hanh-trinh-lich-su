# scenes/_archive_2d — archived 2D versions of chapters 6, 10, 11

**What:** byte-for-byte copies (made 2026-10-15, iteration 6, task K1) of the Canvas-2D scene modules of
`scenes/c06/`, `scenes/c10/` and `scenes/c11/` as they shipped in iteration 4/5 (`_lib.js` + `sNN.js`).

**Why:** the user decided on 2026-10-15 ("làm bằng three.js có vẻ ổn") to rebuild chapters 6, 10 and 11 as
three.js scenes (`mode: '3d'`, design `docs/superpowers/specs/2026-10-15-iter6-threejs-c06-c07-c10-c11-design.md`).
The narration JSON, mp3 files, beat ids and durations are kept; only the pictures change. These copies keep
the old pictures available for comparison and as a fallback.

**Never loaded:** the loader maps scene ids only to `scenes/cXX/sYY.js` (`js/core/loader.js scenePath`), the
registry (`js/content/chapters.js`) lists ids, and `tools/smoke.py` / `tools/shots.py` go through the app's
routes, so nothing here is reached by the app, the check mode or the stills. Do not add routes to it.
The files keep their original relative imports (`../../js/core/...`), so they only work again at their
original location.

**How to restore a chapter's 2D version** (e.g. c06):
1. Move the current 3D files away first (do not delete them without asking): e.g. copy `scenes/c06/` to a
   scratch folder.
2. Copy back: `cp scenes/_archive_2d/c06/* scenes/c06/` (Git Bash) — same file names, same beat ids.
3. Remove any 3D-only files that remain in `scenes/c06/` (e.g. a new `_lib3d.js`) only after listing them.
4. Verify: `python -m unittest discover -s tests`, `python tools/smoke.py --check c06`, stills with
   `python tools/shots.py c06s01 --beats=all`.
Narration and mp3 are shared by both versions, so no re-voicing is needed.
