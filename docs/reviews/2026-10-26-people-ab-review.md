# Review: people A+B in c06, c07, c10, c11 (2026-10-26)

Step 5 of [the RESUME plan](../plans/2026-10-26-people-ab-RESUME.md). This was a fresh, read-only review of the people conversion done by the four builders: `scenes/c06/_people.js`, `scenes/c07/_people.js`, `scenes/c10/_lib_a.js`, `scenes/c11/_lib_a.js` and the scenes that use them. The rules checked were AGENTS rule 43, MAINTAINERS §10, and the child-safety war rules in `superpowers/specs/2026-10-13-iter4-c06-c10-c11-design.md`.

**Result: 0 blockers, 9 majors (one of them only "plausible"), 12 minors.**

## 1. Health

- `python -m unittest discover -s tests`: **343 tests OK**.
- `python tools/smoke.py --check all --budget-ms 400000`: **CHECK PASS**, 87 scenes, 0 errors, 0 warnings.

## 2. What was looked at

- **Mid-beat stills:** every beat of c06s01, c06s03, c07s01–s05, c10s01–s05 and c11s01–s04, taken with `tools/shots.py --times mid --subs --workers 1`.
- **Extra times:** c06s03 b1/b4 (t = 3, 7, 15, 19); c10s02 b2 (t = 4, 8, hold).
- **Child safety, c10s02 b4:** t = 3, 5, 8, 14, 17, 20.
- **Child safety, c11s02:** b1–b5 at t = 2, 5, 8, 11, 14, 17, 20, 23, which is 40 frames.
- **Draw calls:** measured on a scratch copy of the app, with `renderer.info.render` drawn as an overlay. The copy is outside the project and the project was not touched.

Overall, the conversion works. There are no boxy or peg people near the camera any more. The rounded B people carry the close-ups (c07s03 fire circle, c07s04 shelter, c07s02 sunset knappers, c11s02 room and train). The A people are mostly seen from behind at mid distance (c06s03 ridge, c10s03 islanders, c10s01 caravan). The look matches c08 and c09.

## 3. Child safety

- **c10s02 b4 (tournament):** clean at t = 3, 5, 8, 14, 17, 20. The lance stays level along the lane, and the crowd stands high on the bank, well above the lance line. The herald stays on the far side.
- **c11s02, all beats:** clean in all 40 frames. There are no weapons, no helmets, no flags, no red, no fire except the single candle, no aircraft and no flashes.
- **Faces on the UN table (M1):** these are not a safety violation, but in this chapter they read as crying people. See M1.
- **No blockers.**

## 4. Draw calls (budget ~150)

| Scene / beat | high | low | Verdict |
|---|---|---|---|
| c11s02 b4, 1945 square (t 14) | **278** (115k tris) | **278** | major M3 |
| c10s02 b4, tournament (t 11) | **219** (162k tris) | **219** | major M4 (was 150 before the people change) |
| c10s02 b2, courtyard (t 11) | **202** | **203** | major M5 |
| c07s04 b5, sapiens camp (t 10) | **170** | **170** | major M6 |
| c10s02 b3, armour | 148 | – | at the limit |
| c10s02 b6 recap capture | 131 | – | ok |
| c11s02 b5, UN table | 111 | 111 | ok |
| c10s03 b3 | 93 | – | ok |
| c10s02 b5 | 82 | – | ok |
| every other measured beat (c06s01, c06s03, c07s01, c07s04 b3, c10s03, c11s01) | 3–72 | – | ok |

c07s02, c07s03, c07s05, c10s01, c10s04, c10s05, c11s03 and c11s04 were not measured: the measuring run was stopped for time. Their stills show few people. Low quality does not lower the draw calls anywhere, because only geometry is thinned. Each B person costs about 30 calls, and every `groundBlob` is its own mesh.

## 5. Majors

- **M1 — `scenes/c11/s02.js` b5 (UN round table) + `scenes/c11/_lib_a.js`.**
  - **Issue:** the near half of the table ring is A (Quaternius) people facing the lens at mid-close range. Their white brow marks read as tears, which goes against rule 43. Only their heads show above the table rim, so they look like a row of heads sitting on the table.
  - **Fix:** use B people for the seats that face the camera, or turn the near A people toward the globe so their backs face the lens. Lower the camera, or raise the seats, so the shoulders show.
- **M2 — `scenes/c11/_lib_a.js` `personA('robe')` / `hatA`, seen in c11s02 b4 (1945 square).**
  - **Issue:** Kimono_Male has no Hair material, and its Band is hidden. Seen from behind, a pale bald strip shows between the dome cap and the collar. In the homecoming scene it reads like a head bandage on a returning man, which conflicts with the "no wounded people" rule.
  - **Fix:** make the dome cover down to the nape: a larger Y scale, a lower position, or a hair-coloured skull cap under the hat. Re-check the b4 stills.
- **M3 — `scenes/c11/s02.js` b4 square: 278 draw calls on both high and low.**
  - **Fix:** fewer returners and dancers on low (`T.quality`). Merge or instance the per-person `groundBlob`s, and hide sets that are not on screen.
- **M4 — `scenes/c10/s02.js` b4 tournament: 219 / 219 draw calls.**
  - **Fix:** thin `crowdA` on low. Make sure the far rounded crowd is one instanced draw per part. Instance the blobs.
- **M5 — `scenes/c10/s02.js` b2 courtyard: 202 / 203 draw calls.**
  - **Fix:** same approach as M4. Hide the castle exterior while the cutaway is on screen.
- **M6 — `scenes/c07/s04.js` b5 camp: 170 / 170 draw calls.**
  - **Fix:** there are 4 B people at about 30 calls each, plus the 2 followers and the herd. Hide the followers on low, or use A for the far walkers.
- **M7 — `scenes/c07/s04.js` b5 (lines 360–361), t ≈ 10.**
  - **Issue:** the dancing child `S.sap[2]` at (-0.2, 1.1) stands directly behind the campfire as seen from the camera. The flame covers her body, so she reads as a child standing in the fire. This is the scene that says "Lửa rất nguy hiểm".
  - **Fix:** move her sideways, about x -1.4, so there is a clear gap between the fire and every child on screen.
- **M8 — `scenes/c10/s05.js` b5 (lines 349–352).**
  - **Issue:** Bell and Watson are B people of height 2.7 standing at desks whose tops are at 2.6 m. Their heads are level with the desk top, so they read as small children or dolls.
  - **Fix:** height about 4.3 (or desks about 1.6 m). Keep the hand-to-ear pose.
- **M9 (plausible) — `scenes/c07/s02.js` b2 (Homo habilis, t 10.5) + `scenes/c07/_people.js` `knap`/`sitGround`.**
  - **Issue:** the two seated knappers right of the work rock show no knees or legs. They look sunk waist-deep in the sand.
  - **Fix:** check the seat y against `hf(x, z)` at their spots, and take a still from a lower camera to confirm.

## 6. Minors (12)

1. **c11s04 b4:** the child's shins are inside the sofa front and the shoes are left on the floor, so they look detached. The tablet screen faces the camera, away from the child.
2. **c11s02 b2, t ≈ 11 ("Em có biết không?"):** both truce groups sit at the very frame edges, half cut off.
3. **c11s02 b4, t 11–14:** a near head is cut by the bottom edge, behind the subtitle.
4. **c11s02 b2:** the two truce groups wear matching coloured long coats with peaked caps. At a distance this reads close to "uniforms". Consider soft beanies or mixed colours inside each group.
5. **c07 2D overlays still use the old `C.drawBody` pictograms:** c07s01 overlays and the c07s05 b5 people ring. This is known and is 2D, not 3D.
6. **c10s02 b2 hold frame (recap card 2):** the camera ends on a wall or moat close-up. Use `recap.at`.
7. **c11s03 b5:** the chip "máy tính Apollo" overlaps the astronaut row.
8. **c07s01 b5:** the "đào củ" and "đập hạt" pins sit a little off their people. The baby reads as on the mother's side, not her back.
9. **c10s04 b4:** the chip "chỉ làm được một cuộn nhỏ" floats over empty floor.
10. **c10s05 b5:** the chip "tiếng nói → sóng điện → dây" covers Watson's legs.
11. **c06s03 b4:** the robed B child on the ridge has a cone robe that reads as a pawn or bottle (taste).
12. **c10s02 b4:** the far crowd shows as clear coloured pegs at the top of the frame. This is allowed by the distance rule but stands out (taste).

## 7. Builder open points, re-checked

- **c11s02 close-up A faces:** confirmed, and the worst case is at the UN table, not at 7 m (M1).
- **c11s02 draw calls:** confirmed at 278 on both high and low (M3).
- **c07 2D pictograms:** confirmed (minor 5).
