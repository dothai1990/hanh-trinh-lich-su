# Review P7: iteration 2 — tablet over LAN + chapters 2, 3, 4 (2026-10-12)

Reviewer: P7 (fresh context, read-only). Contract: base spec `2026-10-12-hanh-trinh-lich-su-design.md` + `2026-10-12-iter2-tablet-c02-c04-design.md`; plan `docs/plans/2026-10-12-iter2-tablet-c02-c04.md`.
Severity as in the first review: **blocker** = broken, crash, wrong fact, licence or security hole · **major** = clearly visible problem or contract violation · **minor** = polish.

**Verdict:** 1 blocker (one image licence), 5 major, 17 minor. The platform work holds up well: tests and smoke pass, the LAN gate is solid, and the tablet UI fits both orientations. The three chapters look rich and stay on-message. Most findings are local fixes in a scene file or the image table.

---

## 1. What I ran (evidence)

| Check | Command / method | Result |
|---|---|---|
| Unit tests | `python -m unittest discover -s tests` | **137 tests OK** (10.2 s) |
| Smoke | `python tools/smoke.py --check all` | **CHECK PASS**: 25 scenes, 0 errors, 0 warnings (44 s) |
| Mid-beat stills | `tools/shots.py <id> --beats all --times mid --subs` for all 14 new scenes | 72/72 frames, run one scene after another with no timeouts; all viewed |
| End stills | `--beats 0..n --times end --subs` for all 14 | 58/58 frames, all viewed |
| Narration-end stills | c04 frames at t = mp3 length (c04 beats are 12 s, mp3 13–19.5 s) | 11 frames viewed |
| Quality low | c02s04 b1, c03s05 b1, c04s03 b1 at `--quality low` | same picture, thinner particles, no grain: OK |
| Old chapters | c01s02 b4, c05s04 b5, c05s06 b3 | no regressions; c01s02 b4 bat-wing filaments still open (P9 carry-over) |
| Tablet UI | headless Edge at 1180×820 and 820×1180: home, `#/tablet` (local and `--tool --lan --bind 127.0.0.1`), `#/c/c03`, `#/c/c04`, `#/s/c04s02`, `#/s/c03s05`, `#/s/c01s01` | no overflow; controls 58 px (portrait wraps to 2 rows, fine); rotate hint shows; QR decodes with OpenCV to the panel URL |
| LAN security | read `serve.py` + `tests/test_lan.py`; nothing ever bound to 0.0.0.0 | see §3 |
| Layer memory / render cost | scratch copy of the app plus a measurement page in headless Edge (GPU), `--root` to the scratch copy | see §4 |
| Licences | `assets/credits.json` against the live Commons API (`extmetadata`) plus wikitext of the PD files | 29/29 `LicenseShortName` match, **but** one PD tag is wrong at the source (B1) |

Every server and Edge process I started was stopped by PID. One stuck measurement run was killed with `taskkill /T` and its own temp profile removed. The user's own `play.bat` server (PID 41688) was left alone.

---

## 2. Findings

### Blocker

**B1. `c02/mars` is credited as Public domain / Omarius257, but it is an ESA image (CC BY-SA 3.0 IGO plus third-party processing)** (`assets/credits.json`, `tools/fetch_images.py` CHOSEN `c02/mars`)
- On `File:OSIRIS_Mars_in_true_color.png` the uploader added `{{PD-USGov-NASA}}`, but the file's own description says: *"taken by the OSIRIS instrument on the ESA Rosetta spacecraft … Credit: ESA & MPS for OSIRIS Team …, CC BY-SA 3.0 IGO, Gordan Ugarković, Extremadura207"*. The source is a Flickr post by ugordan.
- A NASA PD tag cannot apply to an ESA mission image. Our record therefore has the wrong licence and the wrong attribution, and the processing credit leaves the status unclear (AGENTS rule 6: "never … unknown").
- **Where it is used:** c02s02 b4 planet portrait (Sao Hỏa), c02s03 b1 "Theia to cỡ sao Hỏa", c02s05 b4 planet row.
- *Fix:* replace it with an unambiguous NASA PD Mars image through `CHOSEN` + `fetch_images.py --only c02/mars --force --cutout` (for example a Viking global mosaic such as `File:Mars_Valles_Marineris.jpeg`, NASA/JPL-Caltech/USGS, PD). Do not hand-edit the credit. Re-shoot c02s02/s03/s05.

### Major

**M1. The PWA manifest is fetched without cookies, so on the tablet it gets 403** (`index.html` l.21, `serve.py _gate/_manifest_for_remote`)
- Browsers fetch `<link rel="manifest">` with credentials mode *omit* unless `crossorigin="use-credentials"` is set. This applies even on the same origin (spec + MDN).
- A remote client therefore sends neither the `htls_k` cookie nor `?k=`, and `_gate` answers 403. That has three effects on a real tablet:
  - the `display: fullscreen` / landscape / icons from the manifest never apply;
  - `_manifest_for_remote()` (start_url carrying the key) is dead code;
  - a home-screen app that starts at `/` with its own cookie jar lands on the 403 page.
- `test_remote_manifest_carries_key_in_start_url` passes only because the test sends the cookie by hand.
- *Fix:*
  1. Add `crossorigin="use-credentials"` to the manifest link.
  2. Exempt `/assets/icons/*` from the gate. The icons are harmless, and iOS fetches `apple-touch-icon` outside the page's cookie context.
  3. Add a test that parses `index.html` for the attribute.
  4. Verify on a real iPad/Android once.

**M2. c03s03 b3 (index 2): a 100-px black band on the right edge from t ≈ 10.4 s through the whole hold** (`scenes/c03/s03.js` l.561–566)
- `camX = 1060 * pan`, but the `s03-world` layer is only `WW = 2880` wide. The visible window becomes 1060…2980, which leaves x 2880–2980 unpainted.
- Measured: the right 65 px of `c03s03_b2_t14.5.png` (1280 px wide) are pure `(0,0,0)` top to bottom. The narration for this beat runs about 16 s, so the band is on screen for about 6 s.
- *Fix:* cap `camX` at `WW - 1920` (960), or widen `WW` to ≥ 2980 (and the floor and rock loops with it).

**M3. c02s05 b3 (index 2): the "first oceans" fill entirely under the subtitle band** (`scenes/c02/s05.js` terrain/water)
- The water rises only within logical y ≈ 895–1080, which is the bottom 18 % that the subtitle box covers when subtitles are on (the default).
- In `c02s05_b2_t7/t14` the subject of the beat ("Nước mưa chảy xuống những chỗ trũng … đại dương đầu tiên") shows only as thin blue slivers beside the subtitle box. A child will not see the oceans form.
- *Fix:* lift the basins and terrain (water surface around y 700–820), or let the water level rise well above y 860.

**M4. c03s04 b3 (index 2): the label "Màng vi khuẩn mềm" sits on the subtitle text** (`scenes/c03/s04.js` b2 pointer at y ≈ 1060)
- Visible in `c03s04_b2_t8.25.png`: the chip overlaps "Chúng nằm yên trên lớp màng vi khuẩn…". This is the same rule as the first review's M4 (text collisions).
- *Fix:* place the chip around y 820–860 with the leader line pointing down to the mat.

**M5. c04s01 b1: the picture is *Arandaspis* but the pointer and the narration call it *Cephalaspis*** (`scenes/c04/s01.js` pointer "Cephalaspis · thân bọc giáp xương"; `content/narration/c04.json` c04s01 b1)
- `credits.json` says `Arandaspis_NT.jpg` (Nobu Tamura). The two are different animals about 70 Myr apart (Ordovician vs Devonian), and Cephalaspis has the distinctive horseshoe head shield. This is the same class of problem as the first review's M5 (wrong species shown under a name).
- Also, the "miệng chỉ là một lỗ tròn" magnifier draws a lamprey-like toothed sucker, which neither animal had.
- *Fix (pick one):*
  - (a) Name it Arandaspis on screen and in the narration (say "A-ran-đát-xpis"), then run `make_voice.py --chapter c04` and draw the mouth as a plain toothless opening.
  - (b) Source a Cephalaspis cut-out.

### Minor

**m1. Key-holding open redirect.** In `_gate`, the 302 `Location` is built from the raw `parsed.path`. A request for `/\evil.example/?k=<KEY>` therefore redirects to `/\evil.example/`, which browsers treat as `//evil.example/`. Only someone who already has the key can trigger it, so the risk is low. *Fix:* redirect to the normalized path (`normalize_url_path`), or 404 any path that `is_allowed_path` rejects before issuing the redirect.

**m2. Two licence records are weaker than the source allows.**
- `c03/vent_life` is dual-tagged on Commons: `{{cc-by-2.0}}` (Flickr review passed) and `PD-USGov-NOAA`. The author is "University of Washington; NOAA/OAR/OER", and UW is not a federal body. Record it as CC BY 2.0, the safe reading; the attribution is already right.
- `c04/meganeura` is CC0 / "PD-ineligible", but it is a drawing after a museum sculpture (a possible derivative). The risk is low; note it in `changes`, or swap it if a cleaner restoration turns up.

**m3. The quality governor measures rAF intervals, not render cost** (`js/core/quality.js`).
- An iPad in Low Power Mode, or any 30 Hz-capped display, gives a steady ~33 ms interval even when frames cost 2 ms.
- The governor then steps high → medium → low and **persists** "low" in `htls.quality.v1` for good.
- *Fix:* sample the time spent inside `drawFrame`, or ignore a stable vsync-locked interval (variance ≈ 0); and/or do not persist the learned level across sessions.

**m4. Chapter thumbnails bake full-size layers for 480-px cards** (`js/ui/chapter.js`).
- Each card runs `init` + `render(-1, 1)` on its own bundle and keeps it alive while the chapter screen is open. Measured layer memory (logical size, at any quality level):
  - c04s03: 52 MB (3 × 2220×1700)
  - c04s04: 29 MB
  - c04s01: 17 MB
  - c04s02: 17 MB
  - c02s04: 22.6 MB
- The c04 chapter screen alone holds about 115 MB of canvases before the scene loads its own copy, which is a lot for older iPads' canvas budget.
- *Fix:* `bundle.layers.clear()` after the static thumbnail draw (and skip the hover loop when `CAPS.touch`). Longer term, let `g.layer` size layers by the quality level.

**m5. Per-frame mixed colours thrash the `softBlob` cache in c04** (`scenes/c04/_lib.js`).
- c04s04 b2–b4 pass `g.mix(...)` colours (sky haze, mist, fish) to `softBlob`. The cache is bounded (48), but every frame of a transition allocates new 128-px canvases, which is GC churn on tablets.
- *Fix:* quantise the colour key with `quantizeRgb` from `js/core/canvas.js`, as the engine now does. (`scenes/c05/_lib.js softBlob` is still unbounded; that one belongs to P9.)

**m6. `CAPS.filter` is probed but never used.** The spec says "feature-detect and degrade". Only `fx/creature.js` uses `ctx.filter`, and a missing blur just looks sharper, so nothing breaks. Either use the flag there or say in the compat header that no degrade path is needed.

**m7. c03s02 b4 (index 3): the ozone "light cone"** is a flat translucent grey wedge with hard edges (`c03s02_b3_t9`). It reads as a drawing glitch until the purple shield band appears. Soften it into a gradient, or clip it to the rays.

**m8. c03s03 polish.**
- b4: the melt pools are flat cyan ellipses that read like polka dots; the builder acknowledged this.
- b3: the pointer "Miệng phun dưới biển · còn hơi ấm" (y 840) touches the subtitle band.
- Intro: a small white bird-like ice shape sits on the north pole.

**m9. c03s05 b5: the family chain fades to 15 % at 18.4 s and leaves ghost chips** ("cá", "khủng long", "chúng ta!") that cannot be read, under the teaser fish and arrow (`c03s05_b4_t22/t25`). Fade them fully (0), or keep them readable and move the teaser.

**m10. c04s02 hotspot and subtitle coverage.**
- The intro/b1 hint "Bấm vào chú cuốn chiếu!" puts its ring at (1050, 880), while the millipede crawls at x ≈ 100–300.
- In b1 the subtitle box covers the millipede.
- *Fix:* move the hotspot onto the animal, or bring the animal to the ring and lift it above y 860.

**m11. c04s02 b3: the push-up child** is a flat black horizontal silhouette on the bank (`c04s02_b2_t18.5`). It can read as a figure lying face down. Draw it light and outlined like the c05s04 child, with the arms clearly propping it up.

**m12. Other composition notes.**
- c04s03 b3 (index 2): Arthropleura's body and the adult's feet sit in the subtitle band at mid-beat.
- c04s04 b5: both Lystrosaurus are tinted a washed-out pale grey (`tint '#c8b8b0'`) and look like pencil ghosts next to the cartoon pig.
- c02s04 b2: the impact craters land behind the subtitle box.

**m13. c02s03 label polish.**
- b2: the "Một tia sáng chói lòa bùng lên!" label is almost invisible against the flash.
- b3: "Một vòng đai lửa sáng rực!" sits on the planet.
- b4: the fingernail inset text overlaps the fingernail icon.
- b4: the newborn Moon uses today's cratered photo (it would have been molten). That is acceptable for age 7, but a warm glow tint would match the story.

**m14. c03s01 b1: the drawn smoker plumes are white-grey**, while the narration (and the real photo) say "nước nóng đen kịt". Darken the plume colour.

**m15. Fact wording (all hedged or spec-sanctioned; tighten when next editing the JSON).**
- c03s05 b3, "Anomalocaris … có thể dài gần một mét", plus the on-screen "gần 1 mét" bar: current estimates for *A. canadensis* are about 40–50 cm. Suggest "dài khoảng nửa mét, bằng cánh tay em" (the spec storyboard said "nearly 1 m").
- c04s01 b1/b2, "khoảng 420 triệu năm trước. Những con cá đầu tiên chưa có hàm … Rồi … hàm": this implies jaws appeared after 420 Ma, but jawed fish date to ≥ 440 Ma. Rephrase b1 as "Từ rất lâu trước đó, những con cá đầu tiên chưa có hàm".
- c04s03 b2, "nhiều oxy hơn … nên côn trùng lớn lên thật to": this is a leading hypothesis stated as fact. Add "các nhà khoa học cho rằng".
- c04s04 intro: Dimetrodon stands under the era plate "252 triệu năm trước", but it died out around 270 Ma. The narration is fine. Show the plate "kỷ Permi" for the intro/b1 and keep 252 for b2 onward.
- c02s02 era "Hàng chục triệu năm sau khi Mặt Trời ra đời": the giants formed within a few million years. Suggest "Trong vài chục triệu năm sau".

**m16. c04 beats have a fixed `duration` of 12 s, while the mp3s run 13–19.5 s.** The cues are timed to sentences, so playback is fine. But `tools/shots.py --times end` (t = 12) misses the key moments of c04 (push-up, pigeon, Tiktaalik silhouette), and that will mislead the next reviewer. Either set `duration` to the mp3 lengths as c02/c03 do, or note it in MAINTAINERS.

**m17. Carry-over (P9, already planned):**
- c01s02 b4 angular "bat-wing" filaments are still present.
- c05 `softBlob` is still unbounded.
- c05s04 b5: the child appears only from about 15.6 s, while "Em hãy so với … bạn nhỏ này nhé!" is already being said at t ≈ 14 (minor timing).

---

## 3. Tablet / LAN security review (`serve.py --lan`)

Verified by reading the code and the 137 tests (`tests/test_lan.py` simulates remote clients with `trust_loopback = False`; nothing binds 0.0.0.0):

- **Key:** 72-bit `secrets.token_urlsafe` stored in `.run/lan-token`; stable across runs; `--new-key` rotates it; a corrupt or unwritable file falls back safely.
- **Key comparison:** `hmac.compare_digest` for both `?k=` and the cookie. A wrong `k` gives 403 with no cookie.
- **Valid `?k=`:** 302 to the same URL without `k`, plus cookie `htls_k=…; Path=/; Max-Age=1y; SameSite=Strict; HttpOnly`. `Referrer-Policy: no-referrer` stops the key leaking out through Referer. (Open-redirect nit: m1.)
- **Loopback trust:** based on the real `client_address` only. Remote clients cannot spoof it.
- **`/api/lan-info`:** loopback client **and** a loopback `Host` header (DNS-rebinding guard); no CORS headers, so a foreign page cannot read the key. 404 for remote clients, even with a cookie.
- **Allow-list:** enforced in both modes, after the gate. Normalisation lower-cases, strips trailing dots and spaces, and rejects `..`, `%2e%2e`, `\`, `:` (ADS), NUL and dot-segments. `assets/img/_src/` is denied in every case-folded or encoded form tested. Directories always give 404 (no listing, plus a `list_directory` override). Only GET and HEAD are allowed (others 405). `nosniff` and `no-store` are set.
- **Bind:** `play.bat` stays on 127.0.0.1. `play-tablet.bat` is ASCII + CRLF and prints the Vietnamese warning without diacritics. Close-first covers both modes and never touches `--tool` servers (tested).
- **Gaps:**
  - The manifest credentials problem (M1).
  - The launcher does not check the Windows network profile. On the office "Public" network, `play-tablet.bat` still binds 0.0.0.0; the corporate firewall is the only guard. Optional hardening: refuse `--lan` (or ask) when the default-route adapter's profile is Public, via `Get-NetConnectionProfile`.
- **UI:**
  - QR panel: works in local mode (the explanation) and LAN mode (QR + URL + 3 steps + tip), at 1180×820 and 820×1180. The ✕ button is ≥ 48 px. The QR decodes.
  - Scene controls: 58 px targets; `touch-action: manipulation` on the stage and buttons; no hover-only affordances.
  - Portrait: the controls wrap to 2 rows and the rotate hint is closable.
- **Audio unlock path:**
  - One shared `<audio>` is unlocked by a muted silent WAV inside `touchend`/`click`/`keydown`; the listeners stay until both narration and WebAudio report ready.
  - The `AudioContext` is created and resumed inside the gesture.
  - Reading the code, this follows WebKit's gesture rules. It is unverified on a device.
  - Not handled: an iOS `AudioContext` that becomes `interrupted` after the tablet sleeps. It is re-unlocked only by the next "Tiếp ▶" or stage tap, which do call `unlockAudio`, so this is acceptable.
- **Safari fallbacks:** `roundRect` polyfill for both ctx and Path2D; no OffscreenCanvas dependency; prefixed Fullscreen API; `ctx.filter` probe (m6).

## 4. Performance (headless Edge, GPU, logical 1920×1080 at scale 1)

| Scene | init+first frame | layer memory | steady / worst ms per beat |
|---|---|---|---|
| c02s01 | 90 | 6.4 MB | 2/4 · 2/3 · 2/4 · 3/5 |
| c02s02 | 63 | 10.2 MB | 0/2 · 0/2 · 1/26 · 1/96 |
| c02s03 | 134 | 7.7 MB | ≤ 2/4 |
| c02s04 | 29 | 22.6 MB | 0/99 (magma bake) · ≤ 2/7 |
| c02s05 | 46 | 18.8 MB | ≤ 1/3 · 1/85 |
| c03s01–s05 | 3–9 | 2.5–11.9 MB | ≤ 2 steady; worst 137 (c03s04 b4 first frame) |
| c04s01 | 15 | 17.1 MB | ≤ 3/20 |
| c04s02 | 20 | 17.1 MB | ≤ 2/7 |
| c04s03 | 53 | **52.0 MB** | ≤ 2/10 |
| c04s04 | 7 | 29.1 MB | ≤ 3/15 |
| (ref) c01s02 | 246 | 23.5 MB | 1/467 worst |

Steady-state cost is tiny on a desktop GPU. The worst cases are first-frame bakes, which the new prebake (m1 of the first review) now hides behind "Đang tải…". Memory is the tablet risk (m4). Nobody has yet measured frame rate on a real tablet GPU.

## 5. Content and facts

**Guard-rails, checked one by one (all hold):**
- Sun 4,6 tỷ năm and 99,8 % of the mass (shown as a bar with 0,2 % for everything else).
- Moon impact as "ý tưởng được nhiều nhà khoa học tin nhất"; receding 3,8 cm/yr, compared with fingernails.
- Oceans 71 %.
- Origin of life presented as a hypothesis ("Theo một giả thuyết", "có thể đã ra đời", "vẫn chưa biết chắc").
- Great Oxidation 2,4 tỷ năm.
- Snowball Earth "khoảng 700 triệu năm" plus "hơn một lần".
- Cambrian 538.
- Sharks before trees.
- Tiktaalik 375.
- Meganeura 70 cm, compared with a pigeon (≈ 65 cm drawn side by side).
- Dimetrodon not a dinosaur, closer to mammals.
- Permian 252, about 9 in 10 marine species (90 % vs 75 % bar).

**Narration:**
- Each scene has exactly one "Em có biết không?".
- Every scene ends on a teaser that links to the next one.
- Sentences are short and concrete for a 7-year-old (ghế xoay, bát canh nguội, chống đẩy, bánh nhiều tầng).
- Child safety: Dunkleosteus snaps and the shoal scatters; the Anomalocaris prey hides in a crack. No contact, no injury.

**Respellings:**
- Consistent between `text` and `say` and across chapters: Tíc-ta-a-lích, Đi-kin-xô-ni-a, Cam-bri.
- The era plates even teach them ("đọc là Lê-pi-đô-đen-đrôn").
- Not yet checked by ear: Đan-kli-ô-xtê-ớt, Xê-pha-lát-xpis, Tri-lô-bai. A parent should listen to c04s01 once.

**Text ↔ visuals:** they match beat by beat apart from M3 (oceans hidden), M5 (wrong species), m10 (hotspot) and m14 (plume colour).

## 6. Licences (29 new images)

`LicenseShortName` on Commons matches `credits.json` for all 29:
- 6 PD (NASA / NOAA / Maisrimer)
- 1 CC0
- 7 CC BY (2.5 / 3.0 / 4.0)
- 15 CC BY-SA (3.0 / 4.0)

There is no NC, ND or unknown licence tag. However:
- **B1:** the Mars PD tag is wrong at the source.
- **m2:** vent_life should be recorded as CC BY 2.0; Meganeura carries a derivative risk.

The cut-outs keep BY-SA, as noted in `changes`.

## 7. Contract and code conformance

**Contracts:**
- Module headers are present on every new JS/Python module.
- Scenes c02–c04 use no `Math.random`, `Date`, `performance.now` or DOM. The one exception is `c02/_lib.js` creating a tile canvas through `ownerDocument` inside a `g.layer` bake, which is acceptable.
- Beats and ids match the narration (smoke).
- The new `_lib.js` files copy helpers from c05 with origin comments and import nothing across chapters.
- c03s05 and c04s02/s04 read c05 images read-only; that is allowed.

**Engine:**
- The router generation counter, the prebake (stale-checked) and the governor `hold()` around beat start and resize all look correct.
- `fitCanvas` honours the level caps.
- The `glowSprite` LRU and quantisation fix the first review's m3 in the engine.
- No player regressions: the selftest flow is unchanged, and stills and smoke are green.

**Tools:**
- `shots.py` retries, rejects black frames and kills the process tree.
- 72 + 58 + 11 frames with no failure when run sequentially.
- `smoke.py --quality` works.
