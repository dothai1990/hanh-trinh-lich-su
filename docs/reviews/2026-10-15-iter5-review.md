# Iteration 5 review — recap beat, "what you'll see next" hints, no viewer age, three.js pilot (2026-10-15)

Reviewer: R1 (fresh, read-only). Scope: rules A, B, C and the three.js pilot of
[the iteration-5 design](../superpowers/specs/2026-10-15-iter5-recap-hints-3d-design.md), the
[c09 storyboard](../superpowers/specs/2026-10-15-iter5-c09-storyboard.md) guard-rails and child-safety
checklist, plus regressions in chapters 1–5. The only file written by this review is this report;
every still was rendered into the session scratchpad, not into the project.

**Verdict: 0 blockers, 3 majors, 14 minors.** The engine (recap montage, 3D host, disposal, fallback,
quality, check-mode determinism) is solid. The c09s03 war scene passes the child-safety checklist
beat by beat. The majors are:
- the voice of c01s01x3 still names the viewer's age and contradicts the new chip;
- rule D ("real images first") was not applied in c09;
- one bad camera framing at the start of c09s03 b5.

---

## 1. Verification run (real output)

| Command | Result |
|---|---|
| `python -m unittest discover -s tests` | `Ran 272 tests … OK` |
| `python tools/smoke.py --check all --budget-ms 180000` | `{"scenes": 73, "errors": 0, "warnings": 0}`, CHECK PASS (3 min 05 s) |
| `python tools/smoke.py --check c09s01 --quality low` / `--check c09s03 --quality low` | CHECK PASS, 0 errors, 0 warnings each |
| `tools/shots.py <scene> --beats all --times hold --subs` for the 14 scenes (c06 ×3, c09 ×2, c10 ×5, c11 ×4) | 96 stills. The next beat's hotspot ring and hint were drawn on each hold still with PIL, and every contact sheet was viewed. |
| `tools/shots.py c09s03 --beats 0..4 --times 3,7,11,15,19 --subs` + recap beats of c09s01/c09s03 at 5–6 times | Viewed. Two frames (b4 t7/t11) were not produced under load; b4 was covered by t3/t15/t19 and the builder's set. |
| `tools/shots.py c09s03 --beats 2,3,4 --times 8,15 --quality low` + c09s01 b2/b5 low | Viewed. Fine. |
| CDP live-player run (scratch script, `serve.py --tool`, headless Edge + SwiftShader): 4 rounds of `#/c/c09 → #/s/c09s03 → #/s/c09s01 → #/s/c06s01 → #/` | See §4.2. |
| CDP live-player run with `--disable-3d-apis --disable-webgl` | See §4.4. |

Git: the project folder is **not a git repository**, so regressions were checked by modification
time (every file changed since 2026-10-14 was listed) plus the smoke run.

---

## 2. Rule A — hints say what the next tap shows

Every hint of the 14 scenes was extracted from the modules and matched against the opening of the
narration of the beat it introduces. Every hold still was then viewed with the next hotspot ring drawn on it.

- **Wording:** all 80 hints are "Xem …", "Cùng xem …", "Bấm để …" teasers of the next beat. None names
  something that is not about to appear, and every recap hint is "Xem lại cả chương nhỏ". The old
  "Bấm vào X" pills are gone.
- **Ring placement:** rings sit on visible sky, water, ground or the object about to act. They are
  never on an object that is absent.
- **Exceptions (minors):**
  - two hints are 8 words (m2);
  - two rings fall inside the subtitle band (m1);
  - one ring sits on a figure that is not the next subject (m4).

## 3. Rule B — recap beat at the end of every scene

- **Structure:**
  - all 14 scenes end with a `recap: { title: 'Tóm tắt' }` beat with narration;
  - the narration has 2–3 summary sentences, one conclusion ("Vậy là…", "Điều tuyệt vời là…",
    "Điều quan trọng là…") and then the teaser;
  - none of the old last beats ends on a teaser any more;
  - c11s04 keeps its finale in b5 and moves the thanks into the recap, with a plate override
    "Chương của riêng em!".
- **Montage:**
  - cards drop in at 8 fps with a slight rotation, in a 2×2 or 3×2 grid;
  - one card is lit at a time;
  - the "Tiếp theo ▶" plate fades in and keeps idling;
  - plates were verified for c09s01 ("Bạch Đằng năm 938 · Chương 9 · Phần 2") and c09s03 ("Thế giới
    trung – cận đại · Chương 10");
  - the montage works in 3D scenes because cards are composited WebGL frames.
- **Sync:** see m3. Cards are lit in even slices of the summary, not per sentence, and the plate waits for the
  *last* sentence, so two-sentence teasers start over the montage.

## 4. three.js pilot (c09s01, c09s03)

### 4.1 Look
- **What works:** real camera moves, richer light, fog and dusk, and the engraved bronze drum (14-ray star
  readable, chips "hình phỏng theo trống Ngọc Lũ" + museum). The tide gauge cross-section and the
  stuck ships on the stakes (b4) read well. The underwater shot of the stakes (b4) is atmospheric.
- **Weaker:**
  - the look is "low-poly toy" next to the painted collage of chapters 5 and 11;
  - c09s03 b1–b4 are dark grey/blue;
  - the Cổ Loa palace is a blob with a flag;
  - recap cards of c09s03 are dim (m14);
  - see also M3, m5 and m6.

### 4.2 Disposal / WebGL contexts (CDP, 4 round trips)
At every step there is **at most 1 live WebGL context**. Leaving a 3D scene for a 2D scene, the chapter
page or home loses the context (counted `webglcontextlost` events = contexts created, 16/16 by the
end). The chapter page creates and frees one context per 3D thumbnail. There are no "too many WebGL
contexts" warnings and no exceptions. The JS heap stays at 10–36 MB and ends at 10 MB after GC, with
no growth across rounds. Scene ready times after warm-up: c09s03 ~2.3 s, c09s01 ~4.5 s.

### 4.3 Determinism and quality
- **Determinism:** check mode makes a 3D determinism digest mismatch an error (`check.js`: (b,t) → another beat →
  (b,t)), and both scenes pass at high and low quality. The c09 modules create objects only in `init3d`.
  `render3d` uses no `Math.random`, `Date` or `performance.now`.
- **Low quality:** stills of the heavy beats (c09s01 b2/b5, c09s03 b3/b4/b5) look the same apart from
  softer edges; no shadows; labels intact.

### 4.4 No-WebGL fallback
With WebGL disabled:
- the chapter page shows both thumbnails as the friendly frame ("Máy này chưa vẽ được hình 3D. Em vẫn
  nghe kể chuyện và bấm Tiếp ▶ được nhé!");
- the scene opens, plays b1 with subtitles and controls, and switches to c09s01, all without exceptions;
- only `THREE.WebGLRenderer` errors and the engine's warning appear in the console.

Check mode reports a missing WebGL as an error (by design).

### 4.5 Child safety, c09s03 beat by beat (storyboard §4.2) — **no violations**
| Beat | Checked | Result |
|---|---|---|
| intro | night estuary, one lantern boat; `water` | ✔ |
| b1 | relief map: ship tokens, ribbon "khoảng 1.000 năm", no attack arrows; dusk hilltop silhouette; Lưu Hoằng Tháo named once, no fate | ✔ |
| b2 | cross-section, gauge, scale figures; nobody in the water; wow hedged "có ngày… khoảng 3 mét" | ✔ |
| b3 | carriers and mallet figure beside the stakes (tips point up, nobody in front of a tip); the tide hides the tips | ✔ |
| b4 | small boats lure, big ships with **no crew drawn**, settle/tilt/crack on the stakes; underwater shot of the stakes; no fire (small deck lanterns only), no arrows | ✔ |
| b5 | dawn, pennants (ochre) and boats advance, drummers, far ships rowing home, Cổ Loa 939; no captives or raised weapons | ✔ (see M3 for framing) |
| b6 recap | five cards + plate; only allowed words | ✔ |

- **Narration:** a scan for the storyboard word list (chết, giết, máu, bị thương, xác, bắn, chém, đâm,
  thương vong, tử trận, tiêu diệt, bắt sống, chìm, đắm, lửa, đốt, vạn/nghìn quân, giặc, kẻ thù, độc ác)
  found **0 hits** in c09 text and `say`.
- **Sound:** c09s03 sounds are calm. The only impacts are `impact` 0.30/0.35 and `rumble` 0.20, with no
  boom, roar, screech, flash or shake. `test_narration.py` pins the word list (Iter5 classes).
- **c09s01:** the "Truyền thuyết" chip is visible through b2. The furnace beat keeps people away from
  the pour, and the drum texture has dancers, houses, birds and rowers with no weapons.

### 4.6 Facts vs storyboard guard-rails — all respected
- **c09s01:**
  - legend framed "Truyền thuyết kể rằng" / "Sách xưa kể rằng";
  - Văn Lang hedged "Nhiều nhà sử học cho rằng … khoảng 2.700 năm trước";
  - "đồng pha thiếc" (never "đồng thau");
  - casting hedged "Các nhà khảo cổ cho rằng";
  - Ngọc Lũ "tìm thấy ở Hà Nam hơn 100 năm trước", "gần 80 cm", 14-ray star;
  - the unverified 86 kg was dropped (the narration owner verified 79.3 cm at the museum);
  - Giỗ Tổ mùng 10 tháng 3 âm lịch.
- **c09s03:**
  - "Khoảng 1.000 năm" Bắc thuộc;
  - "Năm 938", Nam Hán, Lưu Hoằng Tháo once;
  - "Sử cũ chép rằng" for the stakes, with no species or counts;
  - no 1288 stake-field claim or photo;
  - 939 Cổ Loa, with "khép lại … Bắc thuộc" hedged "Nhiều nhà sử học coi";
  - era "khoảng 1.100 năm trước" (2026 − 938 = 1.088, fine).
- **Pronunciation:** `say` spells out every number and unit.

## 5. Regressions (chapters 1–5)
- **Changed files:** among `scenes/c01..c05`, `content/explore/*` and `content/cards/*`, only
  `scenes/c01/s01x3.js` changed (the rule-C chip, now "100 năm = chưa tới 1/4 giây!" with ⏳;
  13,8 tỷ năm / 31.536.000 s ≈ 437 năm/giây, so 100 năm ≈ 0,23 s ✔).
- **Engine edits:** the engine edits (stage, loader, player comment, scene, chapter, cardart, css)
  are shared. The full smoke still passes all 25 older main scenes, 33 explores and the card book
  with 0 errors and 0 warnings.

---

## 6. Findings

### Blockers
None.

### Majors
**M1 — Rule C: the c01s01x3 voice still says the viewer's age and contradicts the new chip.**
`content/explore/c01.json` scene c01s01x3, b3 (`scenes[2].beats[2]`):
- **What it says:** `text` "…Cả 7 năm tuổi của em chưa tới 1/50 giây trên tờ lịch này thôi." and `say`
  "…Cả bảy năm tuổi của em chưa tới một phần năm mươi giây…".
- **Conflict:** the same sentence plays at 14.8 s, when the chip "100 năm = chưa tới 1/4 giây!" appears,
  so voice, subtitle and picture disagree.
- **Test pin:** `tests/test_narration.py:583` pins the needle "1/50 giây".
- **Fix:**
  - rewrite the sentence to "Cả 100 năm cũng chưa tới 1/4 giây trên tờ lịch này thôi." (`say`: "một trăm
    năm … một phần tư giây");
  - change the test needle to "1/4 giây";
  - run `python tools/make_voice.py --explore`.

  This touches chapter-1 content beyond the chip. Rule C's intent (on-screen text and the viewer's
  age) covers it, but ask the user first because chapters 1–5 are frozen.

**M2 — Rule D (real images first) not applied in chapter 9.** The pilot ships no images. The design's
rule D (user, 2026-10-15) asks for licence-safe photos wherever one exists. Examples: the Ngọc Lũ /
Đông Sơn drum and a Bạch Đằng landscape (storyboard §5: `c09/ngoc_lu_drum`, `c09/bach_dang_today`,
`c09/bronze_plough`). The 3D drum is a fine reconstruction, but the child never sees the real object.
**Fix:**
- fetch `c09/ngoc_lu_drum` (and optionally `bach_dang_today`) with `tools/fetch_images.py` so
  `credits.json` gets the row;
- show it as a framed "Ảnh thật" card in c09s01 b5 (2D overlay), and optionally in c09s03 b5;
- leave the stake fields of 1288 out (storyboard "do not use").

**M3 — c09s03 b5 opens with the camera inside or against the hillside.** At t ≈ 0–5 s a dark diagonal
slab (the near bank or hill) covers about 40 % of the frame. The advancing boats and pennants are
tiny at the right and the label "cờ và thuyền tiến ra" points into haze (stills `c09s03_b4_t3`,
default and low quality; by t ≈ 8 s the shot is clear). **Fix:** start the b5 camera higher or farther
from `HILL`, or aim it so the bank stays below about y 900, and re-check t = 0.5, 2, 4, 6.

### Minors
- **m1 — Rings in the subtitle band.** The previous beat's last sentence stays on screen while the
  hint shows (the player clears subtitles only on the next beat or at the end).
  - Rings on the subtitle text: c10s03 b5 hotspot (960, 920) and c11s04 b2 (960, 900).
  - Borderline: c06s01 b4 (1150, 830) and c10s03 b2 (600, 830).
  - Fix: move to y ≤ ~800 (AGENTS rules 26/29).
- **m2 — Hints over 7 words.**
  - c10s03 b3 "Xem ba con tàu đi về phía tây" (8) → "Xem ba tàu đi về phía tây".
  - c11s04 b5 "Xem cả lịch sử từ Vụ Nổ Lớn" (8) → "Xem lại từ Vụ Nổ Lớn".
- **m3 — Recap sync.**
  - Cards are lit in equal slices of the summary part, not on sentence starts, so the conclusion
    sentence also lights a card.
  - The plate starts at the **last** sentence, so the first half of a two-sentence teaser plays
    over a lit card: c06s02, c09s01, c09s03, c11s01, c11s02, c11s04 ("Cảm ơn em…").
  - Fix: in `js/core/recap.js`, map card k to sentence k (cards = min(cards, summary sentences)).
  - Then either let a beat declare `recap.teaser: 2` (sentences), or keep teasers to one sentence
    in the JSON.
- **m4 — c09s01 b2 → b3 ring sits on Âu Cơ.** The ring at (1180, 520) sits on the Âu Cơ cut-out
  while the hint is "Xem làng Văn Lang thức dậy". Fix: move it to neutral sky or ground
  (e.g. 1180, 330).
- **m5 — c09s03 stake tips are offset.** In the low-tide shots (b3) the iron tip cone sits beside the
  post top, which gives a "Γ"/hook silhouette. Fix: align the tip instance matrix with the post axis.
- **m6 — c09s03 b2 diorama labels.** "nước lên" is drawn almost invisible over the dark bank. The
  "cửa 2 m" leader line and the door reference are clipped at the right edge, and "cửa 2 m" and
  "em bé 1,2 m" crowd each other. Fix: move the scale figures left by about 150 px and lift the
  label contrast.
- **m7 — c06s03 b5 label clipped.** At the hold the label "đảo Vran-ghen" is cut by the top edge
  (y ≈ 0). Fix: keep it at y ≥ 60.
- **m8 — c06s03 recap plate points to an unbuilt chapter.** It shows "Tiếp theo ▶ Tổ tiên loài
  người · Chương 7", but c07 is `enabled: false` and the next playable chapter is 9. The teaser
  ("Còn con người đầu tiên là ai?") is consistent, so this is acceptable for now. Fix: decide
  whether `nextInfo` should skip disabled chapters or label them "sắp có".
- **m9 — Known pilot polish (confirmed).** The opened clay mould halves in c09s01 b4 look like
  blocky red and black slabs. c09s03 b1–b4 are very dark, especially the b4 night start.
- **m10 — Age comparison in chapter 5.** `content/explore/c05.json:51` ("ngang một bạn 6 tuổi") and
  the chip `scenes/c05/s01x2.js:210` ("một bạn 6 tuổi") compare to a generic 6-year-old, not to the
  viewer, so this is outside rule C's letter and chapter 5 is frozen. Flag it to the user (a
  possible wording is "một bạn nhỏ").
- **m11 — Missing explore files produce a 404.** Every chapter-9 page load requests
  `content/explore/c09.json` and gets a 404 (the same happens for chapters without explores). It
  is harmless but noisy. Fix: have the loader skip chapters without explores (a registry flag).
- **m12 — `tools/shots.py` accepted a flat frame under heavy load.** The c11s03 intro hold had mean
  luma 6.0, a blank page; a re-render was correct (12.8, Earth and stars). The "uniformly dark"
  test misses a flat dark-grey page. Fix: also reject frames whose luma variance is about 0.
- **m13 — c10s01 b1 continuity.** b1 opens "Ta nhảy một bước thật xa, tới lúc con người đã xây thành
  phố… Khoảng 2.000 năm trước". After c09s03 (938) this reads as a step back in time (already
  flagged by the storyboard). The user decides.
- **m14 — c09s03 recap cards are hard to recognise.** Cards 1 (dark hill silhouette) and 3 (grey fog
  with hidden stakes) are the engine's default "end of beat" frames. Fix: add a per-card time to
  the recap API (`recap.cards: [{ beat, t }]`, as the storyboard wanted) and pick the readable
  moments (map with ship tokens, stakes at low tide).

## 7. Notes
- **Temp folders:** this review left three empty temporary Edge profile folders that could not be
  removed while Edge was closing. They are in `%LOCALAPPDATA%\Temp`: `htls-edge-fl8x7fl7`,
  `htls-edge-xeq6mjm3` (from `tools/shots.py`) and `r1edge_rrfgf54e` (the review's CDP script).
  Remove them by hand if wanted:
  `Remove-Item "$env:TEMP\htls-edge-fl8x7fl7","$env:TEMP\htls-edge-xeq6mjm3","$env:TEMP\r1edge_rrfgf54e" -Recurse -Force`.
  No server or Edge process from the review is left running.
- **Not tested:** a real tablet (frame time, memory, touch on 3D scenes); listening to the new voices;
  the resize path of the 3D canvas in a live window.
