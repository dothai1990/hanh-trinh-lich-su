# Iteration 6 review: three.js for c06, c07, c10, c11, the shared kit `js/fx3d/`, and c09 on the kit (2026-10-16)

Reviewer: fresh, read-only. Scope:
- [iteration-6 design](../superpowers/specs/2026-10-15-iter6-threejs-c06-c07-c10-c11-design.md);
- [c07 storyboard](../superpowers/specs/2026-10-15-iter6-c07-storyboard.md): guard-rails §3, child-safety checklist §4, images §5;
- rules A, B, C and D of the [iteration-5 design](../superpowers/specs/2026-10-15-iter5-recap-hints-3d-design.md);
- the war rules of the [iteration-4 design](../superpowers/specs/2026-10-13-iter4-c06-c10-c11-design.md);
- MAINTAINERS §10 (3D contract and kit).

This report is the only file the review wrote. Every still, probe page and contact sheet was rendered into the session scratchpad.

**Verdict: 1 blocker, 5 majors, 19 minors. Not ready to show the family until B1 is fixed. The majors should be fixed in the same pass.**

The engine side is healthy:
- tests and full smoke are green;
- every 3D scene is deterministic across beats and at far-future times;
- draw calls are within budget;
- rule D images are all kept;
- the recap montage works in every scene;
- c11s02 passes the war checklist beat by beat.

The blocker brings back the iteration-4 blocker, this time in 3D: in the c10s02 tournament the lance is seen running across, and rising into, the crowd. The majors are:
- a regressed ice-cap fix (c06s03);
- a camera blocked by a dark slab (c07s04 b5);
- raft riders that do not sit on their rafts (c07s05 b3);
- a hidden family in the c11s02 "waiting at home" room;
- iteration-6 docs that were never written (HANDOFF, ADR-0006, AGENTS).

---

## 1. Verification run (real output, 2026-10-16)

| Command | Result |
|---|---|
| `python -m unittest discover -s tests` | `Ran 295 tests in 109.976s` / `OK` |
| `python tools/smoke.py --check all --budget-ms 400000` | `Tổng: {"scenes": 78, "errors": 0, "warnings": 0}`, `KẾT QUẢ: CHECK PASS`, exit 0. This covers 44 main scenes (c06 ×3, c07 ×5, c09 ×2, c10 ×5 and c11 ×4 among them), 33 explores and the card book. |
| `tools/shots.py <id> --beats all --times mid --subs` for all 17 scenes of c06, c07, c10 and c11 | 113 stills. Every one was viewed on 2×2 contact sheets, and single frames were opened whenever something looked wrong. |
| Extra times (`--times 2..20`, 3–6 per beat) | c06s01 b4, c06s03 b1/b4, c07s01 b1/b3, c07s04 b4/b5, c07s05 b3/b5, c10s01 b3, c10s02 b3/b4/b5 (6 times each), c11s02 b1–b5 (4 times each), c11s03 b5, c11s04 b1/b3/b5. All viewed. |
| `--quality low` | c06s02 b5, c07s04 b4, c10s02 b4, c11s02 b2. Viewed; same picture with lower detail. |
| c09 on the kit | Probe (below) plus smoke PASS. The refactor's byte-identical before/after stills are documented in MAINTAINERS §10 and were not redone. |
| 3D health probe | A scratch page served by a loopback-only static server (127.0.0.1, port 0, stopped afterwards) ran every scene's real `loadScene` → `createThree` → `drawFrame` path in headless Edge with SwiftShader. Per non-recap beat it rendered t = 0.3, ¼, ½, ¾ and the end, read `renderer.info.render.calls/triangles`, ran a determinism check (digest at 0.6·d, then another beat, then 0.1·d, then 0.6·d again) and rendered a frame at d + 60 s. Results in §6. |

Git: the folder is not a git repository, so there is no diff. The review read the files changed on 2026-10-15.

Environment note: plain `python` started normally, so the certifi repair was not needed. Under parallel headless load, 4 frames came back blank or as the "Phần này đang được xây dựng … Failed to fetch dynamically imported module" page. Every one rendered correctly when re-shot alone, so these are not scene bugs; see minor m18.

---

## 2. Blocker

### B1 — c10s02 b4 (tournament): the lance is seen across the crowd and rises into it (regression of iteration-4 B1)
- **File:** `scenes/c10/s02.js`:
  - `buildField`: stands at z −8…−12.4 directly behind the lanes; lanes at z −1 and 2.5; herald at (−1, 0.4, 8);
  - `camFor` for b === 3: a low camera behind the near barrier;
  - render3d `lanceUp = sseg(t, 16.4, 17.6) * 0.5`.
- **Issue:** the code only aims the lance along the lane, at the quintain board or the ring. The child sees the picture, which is what the rule protects:
  - t ≈ 5: the lance is horizontal at the height of the bottom rows of spectators and points at the quintain board that stands right in front of the stands;
  - t = 17 and t = 20: after the catch the lance is raised and its tip and red pennant sit inside the crowd;
  - t = 14: the herald, a big blank silhouette, stands in the foreground while the rider charges behind him.

  This is the same visual failure that was a blocker in the iteration-4 review ("the lance runs straight across the crowd"). The R8 fix (stands up on a bank, lance always below the bottom row) was lost in the rebuild. It breaks the design rule "no weapons aimed at people".
- **Fix:**
  - Put the stands where the lance line cannot reach them in screen space: high on a bank or to the far left and right ends, with the camera looking along the lane from the crowd side or from above.
  - Drop `lanceUp`, or raise the lance only to vertical (pointing at the sky).
  - Move the herald off the camera's side of the lane.
  - Re-shoot b4 at t = 3, 5, 8, 14, 17, 20 (high and low) and check that no frame shows the lance or its tip over, or aimed into, a person or the stands.

The siege part of the same scene passes: b5 at t = 2, 5, 8 and 14 shows no people, only the trebuchet, the stone, dust and the wall. Tourists appear only after 15.8.

---

## 3. Majors

### M1 — c06s03 b1: the ice cap covers North Africa and Arabia again (regression of an R8 fix)
- **File:** `scenes/c06/s03.js`, `CAP_THETA = [0, 0.45, 0.65, 0.85, 1.05, 1.25]` and `capLevel(t)`.
- **Issue:** the cap is a white 3D dome on the top of the Blue Marble billboard, whose top edge is already around 30–40°N. Each step's coverage, against the iteration-4 limit:

  | Frame | Cap on the globe | Ice-age reality / iteration-4 limit |
  |---|---|---|
  | b1, t = 11 (steps 4–5) | A thick bowl that hides the Arabian Peninsula and the top of the Sahara | Ice sheets never reached Africa or Arabia |
  | b1, t = 3 (step 1) | Already on the Mediterranean edge | Thin sliver, ≤ ~8 % of the globe diameter |

  The iteration-4 R8 fix in the 2D version was exactly "North and Central Africa stay clear".
- **Fix:**
  - Cap the angle so that, on this photo, the edge stays at its top rim: a sliver with a thin rim, ≤ ~8 % of the diameter, like the 2D version.
  - Or use a globe with the pole visible (a tilted view or a texture with Europe) and keep the ice above ~50°N.
  - Re-check b1 at t = 3, 7, 11, 16 and the intro.

### M2 — c07s04 b5: the first ~11 s are a dark slab
- **File:** `scenes/c07/s04.js`: `camFor` b === 4 (a dolly at `off(ICE, −2.6, 2.4, −3.3)` → `(1.4, 0.2, 8)`) and the ICE set built in `init3d` (shelter, hide frame, sprites).
- **Issue:** each frame of the beat:

  | t | What fills the screen |
  |---|---|
  | 3, 7 | Solid dark-blue faceted surfaces. Only the 2D bone-needle and bone-flute cards are readable. |
  | 10 | Same slab, with a diagonal edge cutting through it |
  | 12 onwards | The evening camp becomes visible |

  The `đàn tuần lộc ở xa` pin points into the dark. Half of "Họ khâu áo ấm… làm sáo xương… cùng nhau đi săn" therefore plays over an unreadable frame. Rule 37 says: "a camera inside a hill fills the frame with a dark slab".
- **Fix:** move the camera out of, or in front of, whatever geometry sits between it and the camp. Probably the shelter overhang or the hide-frame plane: check which object is within ~1 m of the b5 camera. Re-shoot b5 at t = 1, 3, 7, 10, 12 and 18.

### M3 — c07s05 b3: the people are not on the rafts
- **File:** `scenes/c07/s05.js` 344–355 (`mkRaft`: riders added at `(x, 0.12, z)` in the raft group) and 527–531 (raft transforms).
- **Issue:**
  - t = 3 and t = 7: the near raft is empty.
  - The family and paddlers stand detached beside or behind it, at the waterline, with wavy "ghost" bottoms. They read as people standing in the sea.
  - The storyboard §4 row "s05 b3 rafts: calm water, nobody in the water" fails visually.
  - The second raft's two paddlers are not visible at all.
- **Fix:**
  - Check the sprite anchor (bottom vs centre) and parent-local coordinates. MAINTAINERS §10 warns: "a cut-out … inside a positioned Group takes LOCAL coordinates".
  - Seat every rider on top of the logs (y ≈ log top + sprite half-height if the sprite is centre-anchored) and make sure both rafts carry their riders.
  - Re-shoot b3 at t = 1, 3, 7, 9.

### M4 — c11s02 b2: "mẹ và các em chờ, đọc thư dưới ánh đèn" shows almost nobody
- **File:** `scenes/c11/s02.js` 202–205: mother and kids at y 0.02 behind or below the table, in a sitting pose.
- **Issue:**
  - t = 7 (high and low quality): only the mother's head peeks over the table top, and the two children are dark shapes under the table.
  - This is the key "families waiting" image the war rules ask for, and the label names people who cannot be seen.
- **Fix:** sit them on chairs or a bench in front of the table (or raise them to seat height), turned towards the lamp. Keep the letter flying out of the window. Re-shoot at t = 5, 7 and 9.

### M5 — Docs for iteration 6 are missing (AGENTS rule 11)
- **Files:** `docs/HANDOFF.md`, `docs/decisions/ADR-0006-threejs-pilot.md`, `AGENTS.md`.
- **Issue:**
  - HANDOFF's top entry is still iteration 5. It has no RESUME HERE for iteration 6, no list of what was built (kit, c07, rebuilt c06/c10/c11, `_archive_2d`), no verification block and no open issues.
  - ADR-0006 is still "proposed / pending the user's comparison" and says "ADR-0001 (Canvas 2D route) still holds for chapters 1-6, 10, 11". Both are wrong after the user's 2026-10-15 decision.
  - AGENTS' reading list does not mention the iteration-6 spec, the c07 storyboard or the kit rules. The `js/fx3d` rules exist only in MAINTAINERS §10.
- **Fix:**
  - Record decision A (with date and scope) in ADR-0006 and mark ADR-0001 as superseded for c06, c07, c09, c10 and c11.
  - Add a dated iteration-6 HANDOFF entry with this review's findings as open items.
  - Add the iteration-6 links and a short kit rule to AGENTS (import `js/fx3d/index.js`, `bindImages` in `init`, local coordinates in groups, ≤ ~150 draw calls).

---

## 4. Child safety, beat by beat

### c10s02 (castle and knights): ❌ B1

| Beat | Seen (stills) | Verdict |
|---|---|---|
| b1 castle | Castle on a hill, moat, drawbridge lowers, portcullis rises, real castle photo card | ✅ |
| b2 inside | Hall, kitchen, smithy, well, stable, dog; no conflict | ✅ (figures tiny, m9) |
| b3 armour | Squire dresses the knight, real armour cut-out, scale "nặng gần bằng một em nhỏ", knight mounts | ✅ |
| b4 tournament | Tents, crowd, quintain, ring caught | ❌ **B1**: the lance is seen across and into the crowd at t ≈ 5, 17, 20 |
| b5 siege | Trebuchet vs empty wall, dust, "tường vẫn vững", then tourists at sunset | ✅ (no people before 15.8) |
| b6 recap | Engine montage | ✅ |

### c11s02 (two world wars): ✅ passes

| Beat | Seen (t = 3, 7, 15, 19 + mid) | Verdict |
|---|---|---|
| b1 | Candle, classroom globe; blue-grey and amber patches (not countries, no borders, no names, no red) | ✅ |
| b2 | Faceless walkers with bags far down a misty road, a family waving; lamp-lit room (M4 readability); Christmas 1914: two lantern groups meet, gift boxes, music notes; no helmets, rifles or uniforms | ✅ safety (M4 is readability only) |
| b3 | Bell tower 1918, hugs; the globe dims, "Thế chiến thứ hai · 1939–1945"; child waves from a train to a parent; "Rất, rất nhiều người đã mất" over the train, no numbers | ✅ |
| b4 | Bells 1945, people come home, child on shoulders, pale confetti, white dove | ✅ |
| b5 | Round table, globe and olive branch (no UN emblem), memorial stone with candle and flower, two children talk | ✅ |

Allowed facts only. No country names, Việt Nam events, flashes, shake, aircraft or bombs. One candle flame.

### c07 hunting and fire (storyboard §4)

| Row | Verdict |
|---|---|
| s01 b1 bush | ✅ Y-shaped bush; the chimp photo sits at a sibling tip ("anh em họ, không phải ông bà"); no ladder |
| s01 b2–b3 Lucy | ✅ Cast photo "bản đúc · ảnh thật"; reconstruction cropped to head and shoulders; ruler labelled "một em nhỏ" |
| s01 b4 Laetoli | ✅ Volcano far and calm, ash plain, replica photo |
| s02 tools | ✅ Plants, nuts and wood only; chip "đá sắc — chỉ xem, không tự làm"; the child knaps beside an adult |
| s03 b1 storm | ✅ One soft flash (code: `flash(t)` 3.0–4.3 s only), grass fire far, the figure watches from a distance |
| s03 b3 gifts of fire | ✅ Roasting roots; glints only (code) |
| s03 b4 fire-making | ✅ Safety chip for the whole beat (`alpha: g.p(t, 0.2, 0.8)`), no "em hãy thử" |
| s04 b2 Neanderthals | ✅ Hide on a frame, Gibraltar bust card, "dần biến mất" |
| s04 b4 paintings | ✅ Chauvet horses replica, Lascaux II Hall of Bulls, Lascaux Megaloceros; no shaft scene, no hunt scenes |
| s04 b5 daily life | ✅ "đi săn" said once; the reindeer herd is far away (picture blocked for 11 s, M2) |
| s05 b3 rafts | ⚠️ Calm sea, but riders look like they are in the water: **M3** |
| s05 b4 Beringia | ✅ Mammoths far and calm (walking sticks look spear-like, m6) |
| s05 b5 one family | ✅ Ring of varied silhouettes, "một loài: Homo sapiens", no flags or ranking |

---

## 5. Facts

**c07 narration vs storyboard guard-rails §3.** All pass:
- Dates are hedged: 6–7 Ma split, 1974, ~3,2 Ma, ~1,1 m, Laetoli ~3,6 Ma / 1978, Lomekwi ~3,3 Ma, 2,6 Ma, Turkana ~1,5 Ma / ~1,6 m, hand axes > 1 Ma, Wonderwerk ~1 Ma, hearths ~400.000, Homo sapiens ~300.000 (Morocco), Neanderthals gone ~40.000, Chauvet ~36.000, Lascaux ~17.000, Sulawesi > 45.000, out of Africa 60–70.000, Australia ~50.000 or earlier, Europe ~45.000, Americas ≥ ~15.000.
- Wording: "tinh tinh là anh em họ, không phải ông bà"; Lucy is "một họ hàng rất xa"; "người tinh khôn"; no banned ladder words (also pinned by `test_narration.py`).

Small wording notes (counted as minors):
- c07s03 b2 / chip "tro bếp cổ": Wonderwerk has burnt bone and plant ash, not a hearth ("bếp"). Prefer "tro của lửa cổ" (m19).
- s04 b4 "In-đô-nê-xi-a, gần Việt Nam" is loose but acceptable.

**c06 / c10 / c11 pictures vs their (unchanged) narration.** All match except:
- M1: the ice cap is too big.
- m2: c06s03 b4 says "vẽ voi ma mút lên vách hang", but the new real card is the Lascaux II Hall of Bulls (horses and aurochs, no mammoth), captioned only "ảnh thật · bản sao". A child reads it as the mammoth painting.
- m13: the "đêm bừng sáng!" chip sits over a mostly dark street.
- m14: c11s01 b5 talks about Hà Nội → TP HCM while the globe still shows the Atlantic.
- m21: c07s05 b3 says "hãy tưởng tượng … cả gia đình ngồi trên bè" while the picture has already cut back to the globe (t ≈ 10).

**Rule D.** Every image id the archived 2D modules used is still declared and shown in the 3D version (checked by grep and on stills/recaps). New ones were added: c05/kpg_boundary and c05/brachiosaurus in c06, c07/lascaux_painting in c06s03, and c10/rocket plus c10/factory_engraving in c10s04. All 18 c07 images have credits rows: PD, CC BY 2.0 / 3.0, or CC BY-SA 3.0 / 3.0 fr / 4.0. The licences were not re-verified online.

**Rule A.** All hints are ≤ 7 words and name what the next beat shows. The c07 hints match the storyboard table.

**Rule B.** Every one of the 17 scenes ends on the engine recap montage, with cards lit per sentence and the "Tiếp theo" plate. All were viewed.

**Rule C.** A grep of the iteration-6 scenes, kit, specs and MAINTAINERS found no viewer age. The c10s02 squires "khoảng 7 tuổi" is historical and allowed.

---

## 6. 3D health

**Determinism.** The probe's cross-beat check found every non-recap beat of all 19 3D scenes (c06, c07, c09, c10, c11) deterministic. Frames at d + 60 s rendered without errors. Smoke's own 3D determinism check also passed. A grep of `scenes/c0[679]`, `scenes/c1[01]` and `js/fx3d` found no `Math.random`, `Date` or `performance.now`.

**Draw calls.** Maximum per scene, at `quality=high` (beats b1…b5/b6 = index 0…). Every scene with no value in the second row is 0–79:

| | c06s01 | c06s02 | c06s03 | c07s01 | c07s02 | c07s03 | c07s04 | c07s05 | c09s01 | c09s03 |
|---|---|---|---|---|---|---|---|---|---|---|
| calls | 55 | 38 | 41 | 36 | 33 | 29 | 42 | 28 | 37 | 118 |

| | c10s01 | c10s02 | c10s03 | c10s04 | c10s05 | c11s01 | c11s02 | c11s03 | c11s04 |
|---|---|---|---|---|---|---|---|---|---|
| calls | 64 | **150** (b4) | 39 | 113 (b3) | 52 | 79 | 63 | 70 | 60 |

Triangles peak at ~41k (c10s02).

**Quality low.** c10s02 is still 150 calls on low; its triangles drop from 41k to 18k. c10s04 is still 113 calls (11k → 7.5k triangles). Low thins geometry but not draw calls. c10s02 b4 sits exactly at the ~150 budget, with 422 geometries: each fence post and rail is its own `BoxGeometry` mesh (m17).

---

## 7. Minors (19)

1. Look consistency: c06 (all three scenes) and c10s02 to c10s04 use a bright, flat, grey-sky "toy" look. c07, c09 and c11 keep the documentary-at-night palette of MAINTAINERS §10 (warm key, haze, darker sky).
2. c06s03 b4: the Lascaux card (no mammoth) is shown under "vẽ voi ma mút" (see §5). Caption it "tranh hang thật: ngựa, bò rừng (bản sao)" or use a mammoth cave image.
3. c06s03 b3: the "hái lá" label overlaps "lười đất khổng lồ"; Smilodon is cut at the right edge at mid-beat.
4. c06s02 b4: the blue whale and its label "cá voi xanh (ngày nay)" are cut at the right edge at mid-beat.
5. c07s02 b5: big close-up silhouettes with rectangular see-through holes in their torsos, half off the left edge.
6. c07s05 b4: the walkers' "walking sticks" are taller than the walkers, thin and pointed, and the walkers head towards mammoths, so they read like spears. Use shorter, crooked, blunt staffs.
7. c07s01 b1: the chips "tổ tiên chung · khoảng 6–7 triệu năm trước" and "nhiều họ hàng đã biến mất" touch each other.
8. c07s05: the globe coastlines are very rough (Europe and South-East Asia hard to recognise). Acceptable, but polish if time allows.
9. c10s02 b2: the cook, the smith and the child are tiny or hidden behind cut-away walls, so their labels point at almost nothing.
10. c10s02 b3: around t = 5 the knight is hidden (`dress = t < 5.0`) while "mũ sắt" and "giáp tay và chân" still point at the empty pedestal.
11. c10s02 b4: at t ≈ 14 the herald is a large blank silhouette in the lower centre of the frame (also part of B1).
12. c10s03 b5: the round-the-world globe is nearly blank (one green patch), so the route has no continents to read against.
13. c10s05 b4: the "đêm bừng sáng!" chip appears over a dark street with few lights (t = 12).
14. c11s01 b5: the "Đại Tây Dương" pin is half hidden behind the globe, and the Hà Nội → TP HCM sentence plays over the Atlantic view.
15. c11s04 b5 (app finale): the icons enter at the frame edges. The T. rex is half off-screen at t = 14, the mammoth shows only its label at t = 16, and the star is half off the left at mid-beat.
16. Hotspots inside the subtitle band (rule 29 asks for y ≤ ~850): c11s04 b1 (y 880), c11s04 b2 (y 900), c10s03 b5 (y 920).
17. Draw calls on low (see §6): c10s02 stays at 150 and c10s04 at 113. Instance the fences and rails, and merge static boxes.
18. Tools: under parallel load `tools/shots.py` accepted 3 blank frames (#05060a, no subtitles) and 1 error page. The error page also shows that one failed `import()` makes the loader say "Phần này đang được xây dựng". On a flaky LAN that message is misleading; one retry of the scene import is cheap.
19. c07s03 b2: "tro bếp" overclaims what Wonderwerk shows (see §5).

(Also seen and not counted: m21 in §5, c07s05 b3 narration and picture out of step, which goes away when M3 is reworked.)

---

## 8. What to do next (order)

1. **B1**, c10s02 b4: re-shoot six times at high and low quality.
2. **M1–M4**: picture fixes, each with the listed re-shoots.
3. **M5**: HANDOFF entry, ADR-0006 decision, AGENTS links and kit rule.
4. Minors when convenient. m2, m6 and m15 matter most to a child.
5. Then the iteration-5 open items: listen to the voices by ear and test on a real tablet. 3D cost on a tablet is still unmeasured; c10s02 and c09s03 are the heaviest.
