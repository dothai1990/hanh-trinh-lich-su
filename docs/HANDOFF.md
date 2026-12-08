# HANDOFF

Newest entry first. Add a dated entry at the top whenever you stop work.

## 2026-10-26 — people A+B converted in c06/c07/c10/c11: review and fixes

**State:** every 3D person of c06, c07, c10 and c11 is now A (CC0 glTF) or B (rounded code people); no boxy / peg figure near the camera. Helpers: `scenes/c06/_people.js`, `scenes/c07/_people.js`, `scenes/c10/_lib_a.js`, `scenes/c11/_lib_a.js` (MAINTAINERS section 10). A read-only Opus review ([docs/reviews/2026-10-26-people-ab-review.md](reviews/2026-10-26-people-ab-review.md): 0 blockers, 9 majors, 12 minors) was followed by this fix round. `python -m unittest discover -s tests` = 343 OK; `python tools/smoke.py --check all --budget-ms 400000` = CHECK PASS (87 scenes, 0 errors, 0 warnings). Stills of every beat of c06s03, c07s01-s05, c10s01-s05, c11s01-s04 were looked at; child safety re-checked (c10s02 b4 at t = 3, 5, 8, 14, 17, 20: lance level, crowd on the bank; c11s02 every beat at t = 3, 8, 13, 18: no weapons, helmets, flags, red, fire, aircraft).
- **Draw calls (new kit helpers `K.mergeRound`, `K.mergeStatic`, `K.terrainSurface` in `js/fx3d/`):** B people are merged per joint (24-30 -> 10-14 calls, same look; applied in all four chapter helpers), static set boxes merge per material. high / low after (before): c11s02 b4 square 206 / 140 (278 / 278); c10s02 b4 tournament 200 / 146 (219 / 219); c10s02 b2 courtyard 131 / 105 (202 / 203); c07s04 b5 camp 112 / 112 (170 / 170); c11s02 b5 UN table 145 / 145 (111 before, it now has 4 more B people). Low quality additionally thins: c11s02 square (1/3 of the bulbs, 4 dancers, 3 hug pairs), c10s02 b4 (every other glTF spectator), c10s02 b2 (one horse, no dog). High quality keeps the full look; c11s02 b4 and c10s02 b4 stay ~200 on high (not below 150).
- **M1 (c11s02 b5 UN table):** the two side arcs seen in profile at 8-13 m are rounded B people, the near arc keeps A with backs to the lens, the far arc (17-21 m) A; ring radius 6.9, camera higher (y 6.6 -> 5.8) so shoulders show over the table rim.
- **M2 (c11 `personA('robe')`):** a hair-coloured "nape" ellipsoid under the cap, so no bare pale strip shows from behind.
- **M3-M6:** see the draw-call line above.
- **M7 (c07s04 b5):** both dancing children stand well off to the sides of the flames (the camera looks +z, so +x is screen-left and the fire at x 0 is screen-centre).
- **M8 (c10s05 b5):** Bell and Watson are 4.3 m (the 2.6 m desks reach their waist); name pins raised (dy 310).
- **M9 (c07s02 b2):** seated knappers are placed on the terrain MESH (`K.terrainSurface`; hf alone differed by up to ~0.2 m on the 4.4 m grid) plus 7 cm for the seated pose; knees and feet show.
- **Not fixed (minors 1-12 of the review):** card/pin overlaps, half-cut figures at frame edges, c07 2D pictogram overlays, c10s02 b2 hold frame, c10s05 chip over Watson's legs, taste items. Known limit: the A faces of the far UN-table arc and of the c10 crowds are tiny but still glTF faces.
- **Docs:** AGENTS rule 43 (A only at mid/far distance or backs to camera; merge B people), MAINTAINERS section 10 (per-chapter people helpers + draw-call budget tips), RESUME plan marked DONE.

**RESUME HERE:**
1. User feedback on the converted chapters (c06-c11 are now all A+B; watch them in the app, the family decides what is next).
2. Explores and cards for later chapters (c02-c04, c06-c11; MAINTAINERS section 9 recipe).
3. Remaining review minors above if wanted; optionally bring c11s02 b4 and c10s02 b4 below 150 on high too (pool the per-person blobs into one InstancedMesh, thin the glTF crowd).
4. **Python environment issue, waiting for the user:** edge-tts 7.2.8 gets 403 and the TLS-inspecting network breaks its certifi bundle; a plain `python` can die at startup with the `certifi_win32` `NotImplementedError` (repair one-liner in OPERATIONS and in the entry below).

## 2026-10-26 — chapters 8 and 9 complete (3D, A+B people): review result and fixes

**State:** c08 (s01-s05) and c09 (s01-s06) are built, enabled and playable (3D, A = CC0 glTF, B = rounded code people). A fresh read-only review ([docs/reviews/2026-10-16-c08-c09-review.md](reviews/2026-10-16-c08-c09-review.md)) found 0 blockers, 5 majors, 20 minors, no child-safety issue. This round fixed M1-M5 and three minors. `python -m unittest discover -s tests` = 343 OK; `python tools/smoke.py --check all --budget-ms 400000` = 87 scenes, 0 errors, CHECK PASS (4 min 18 s). Stills of every touched beat were rendered with `tools/shots.py --subs --workers 1` and looked at. No `js/fx3d` change, so `D:/output/threejs-kit` was not refreshed.
- **M1 fact (c09s04 b1):** "Khi ấy nước ta tên là Đại Việt" -> "Từ năm 1054, nước ta mang tên Đại Việt" (`say`: "năm một nghìn không trăm năm mươi tư"); pinned in `tests/test_narration.py::test_c09s04_nhu_nguyet_and_the_poem`; re-voiced (1 mp3) with the OPERATIONS edge-tts 7.3.1 + `python -S` wrapper.
- **M2 (c08s05 b5 camera):** the chase camera ran into the blank gate-tower wall at t ~ 11.5. Now: chase 8 m behind the family, a high side shot (z +17, y +10) well clear of the tower while they pass it, then in behind them beyond the tower. Checked at t = 5..22.
- **M3 (pegs near the camera):** c08s05 b5 gets 4 more A visitors (two climbing, one coming down the other lane, one cheering at the landing; `S.vis`); the instanced peg crowd now starts at x 47 (beyond tower 2, 20+ m from every camera). c08s04 b1: pegs near the finish line moved to 15-20 m (the near spectators are the existing A people). c08s04 b5 (Colosseum) keeps its seated peg rows: they are mid/far, as the review accepted; revisit if the family objects.
- **M4 (c08s03 b4):** the A "pupilB" with the white-brow face now stands at mid distance seen 3/4 from behind (-2.8, 0, -0.9); his shadow blob moved with him.
- **M5 (c09s04 river):** both water planes use the c09s03 recipe (blue-grey `#7aa6bc`, dark-blue emissive, ripple map), darker `#2a4660` at night (intro and b4); the silt is only the wet bank tint.
- **Minors:** c09s06 b3 lamps are now short bamboo poles with a crossbar and a hanging red paper lantern with an orange glow (not street lights); c08s02 b3 the "light bulb" (glow on a cord) is now a clay oil lamp on a stand against the back wall; c09s06 b2 `hammockProp` (`scenes/c09/_lib_b.js`) is a real hammock (terracotta cloth gathered at both ends, sagging, U-shaped), same lowest point as before so the rider still lies in it.
- **Not fixed (left as listed in the review):** minors 1-4, 6-16 (card/pin overlaps, a half-cut figure at a frame edge, disembodied arms at the edge in c08s04 b2, the marching column facing a road worker, the Moon ellipse in c08s05 b4, elephant style mix, ...), 19 (old `%TEMP%\htls-edge-*` folders, rule 17: not deleted) and 20 (c08s04 b6 recap bake time on tablets).

**RESUME HERE:**
1. User feedback on c08 + c09 (watch them in the app; the family decides what is next).
2. Convert c06, c07, c10, c11 people to A+B (they still use `K.personSprite` silhouettes; rule 43 in AGENTS).
3. Explores and cards for later chapters (c02-c04, c06-c11; MAINTAINERS section 9 recipe).
4. Remaining review minors above if wanted.
5. **Python environment issue, waiting for the user:** edge-tts 7.2.8 gets 403 and the TLS-inspecting network breaks its certifi bundle; a plain `python` once died at startup with the `certifi_win32` `NotImplementedError` (repair one-liner: `python -S -c "import sys; sys.path.insert(0, r'D:\Users\thaidv\AppData\Local\Programs\Python\Python310\lib\site-packages'); import certifi, certifi_win32.wincerts as w; w.CERTIFI_PEM=certifi.where(); w.verify_combined_pem() or w.generate_pem()"`). Permanent fix = `pip install -U edge-tts` (the user's call; agents never pip install). Until then re-voice through the OPERATIONS wrapper (edge-tts 7.3.1 unpacked in a scratch folder, run with `python -S`).

## 2026-10-16 (sample) — chapter 8 people: CC0 glTF characters vs rounded code people vs current silhouettes

User feedback: the people in the 3D scenes look like boxy blocks "inside a square". Decision: keep three.js and change the character source (1: CC0 rigged glTF, 2: rounded procedural people like hero-quiz `chars3d.js`, 3: real images only as accents). This change is a SAMPLE to compare, not chapter 8.
- **Open it:** `#/s/_democ08` (not on home), `python tools/shots.py _democ08 --beats=all --times 2,mid --workers 1`. Comparison picture: [docs/samples/2026-10-16-c08-people-compare.png](samples/2026-10-16-c08-people-compare.png). Egypt by the Nile at golden hour; three groups with the same roles (farmer with a hoe, four workers pulling a stone sled on rollers, a running child): A (x -12) glTF, B (x 0) rounded, C (x 12) current `K.personSprite` silhouettes; b1 wide, b2-b4 close-ups, b5 pan.
- **Downloaded:** Quaternius "Ultimate Animated Character Pack" (CC0), 4 characters (Kimono_Male, Worker_Male, Casual_Male, Casual2_Female; 4.4 MB) into `assets/models/quaternius-uac/` with the pack's LICENSE.txt and a README (source URLs, hashes). quaternius.com / Google Drive / Kenney / OpenGameArt answered 503 from this machine, so the files come from a GitHub mirror of the same pack (commit pinned in the README). three r180 add-ons (GLTFLoader, BufferGeometryUtils, SkeletonUtils) from `three@0.180.0` into `vendor/three/addons/` (import specifier rewritten, `SOURCE.txt`).
- **New/changed files:** `js/fx3d/characters.js` (+ re-export in `index.js`), `scenes/_demo/c08_people.js`, route id `_democ08` in `js/core/loader.js`, `js/main.js`, `tools/shots.py`; `serve.py` MIME `.glb`; tests: `FX3D_MODULES`, `VendorThreeTest.test_addons_hashes_and_local_imports`, `.glb` cases in `test_serve.py` / `test_lan.py`; MAINTAINERS section 10 (table row + "People in 3D"), OPERATIONS (fixture line); `D:/output/threejs-kit/` copy refreshed (characters.js, index.js, addons, README row).
- **Verified:** `python -m unittest discover -s tests` OK; `smoke.py --check _democ08` PASS (also `--quality low`), `--check _demo` PASS, `--check c09s03,c10s02` PASS; stills of every beat looked at (3 rounds: skin material fix, front light, hoe orientation, face-covering ninja model swapped out, cameras).
- **Verdict for the user to decide:** A looks the most finished and moves naturally (real clips: walk, run, pick-up), cheap to render, but the pack's chibi faces and modern clothes need recolouring/hiding per era and there is no "pull" or "hoe" clip (Walk_Carry + lean, PickUp stand in). B fits the documentary look, every pose is ours (hoe swing, rope pull, sit, wave), no download, but it reads as "wooden dolls" up close and costs ~30 draw calls per person. Next step after the choice: build the chosen route into chapter 8 and later replace `personSprite` people in c06/c07/c09-c11 one scene at a time.

## 2026-10-16 (decisions) — storyboard questions answered: Phạm Tuân added to c11s03, ring game and Christmas truce kept, forward teasers checked

User decisions (2026-10-16) on the open questions of [iter4 storyboard §8](superpowers/specs/2026-10-13-iter4-storyboard.md) (the section now records them):
1. **c10s02 b4: keep the ring-tilting game.** Verified in stills at 5, 11, 17 s: a rider threads a ring on a post, no knight charges another, no lance points at a person or the crowd. No change.
2. **c11s02 b2: keep the 1914 Christmas truce.** Verified: hedged "ở nhiều nơi", calm silhouettes singing and swapping gifts, no football match. No change.
3. **Phạm Tuân added to c11s03 b5** (end of the beat, after Apollo 8 / the 12 walkers / the computer-vs-phone moment, before the recap). Narration: "Năm 1980, chú Phạm Tuân bay vào vũ trụ trên tàu Soyuz 37. Chú là người Việt Nam và người châu Á đầu tiên bay vào vũ trụ." (`say`: "Năm một nghìn chín trăm tám mươi … tàu Xô-yút ba mươi bảy …"). Facts checked: launched 23/7/1980, Soyuz 37 with Viktor Gorbatko, Interkosmos programme, about 8 days, first Vietnamese and first Asian in space. Picture: after the computer-vs-phone moment a dip cuts to Earth orbit (`setOf` returns `'space'` for b5 at `t >= CUT5`), a code-built Soyuz (`buildSoyuz`: orbital sphere, descent module, gold service module, two blue panels) circles the Earth disc, the camera follows it (`soyPos`/`soyCam`), pin "tàu Soyuz 37", chip "1980 · Phạm Tuân · người Việt Nam đầu tiên bay vào vũ trụ", then the framed real portrait. Image: Commons `File:Phạm Tuân .JPG`, CC BY 3.0, author Duyphuong, 2012, own work, licence template `{{Self|cc-by-3.0}}` verified through the API (stamps of the 1980 flight exist as PD-RU-exempt but the CC BY portrait is the unambiguous one); recorded as `c11/pham_tuan` in `tools/fetch_images.py` CHOSEN and `tools/cutout.py` PLAN (crop to head and shoulders, 1000 px) so `credits.json` and `assets/img/c11/meta.json` have the row. b5 is now **79 words / mp3 29.6 s / beat duration 31** (the only beat over the 62-word kid-friendly cap; `test_kid_friendly_length_and_sentences` allows 80 for `c11s03-b5` on purpose; if you want it shorter, cut the "máy tính Apollo" sentence, whose beat visuals then need a new cue). Cue table `CUE5 = [0.3, 6.5, 11.5, 14.6, 19.6, 24.5]` (char-weighted sentence starts, same formula as before), `CUT5 = CUE5[4] - 0.2`. Recap b6 text now: "Chỉ hơn mười năm sau vệ tinh đầu tiên, con người đã lên Mặt Trăng. Họ để lại dấu chân và một chiếc gương. Năm 1980, chú Phạm Tuân trở thành người Việt Nam đầu tiên bay vào vũ trụ. Điều tuyệt vời là con người cùng nhau đi thật xa. Máy tính đã nhỏ lại và mạnh lên thế nào nhỉ?" (62 words; the card for b5 in the montage shows the Soyuz and the portrait). Beat ids and counts unchanged; hints unchanged (rule A still true: "Xem Trái Đất mọc trên Mặt Trăng" is what b5 starts with). The old "no modern Vietnamese history" rule gets one explicit exception (design doc note).
   **Card:** the card infrastructure needs nothing chapter-specific (JS is data-driven; the book groups by chapter), so a `pham_tuan` card was added (chapter c11, kind `event`, image `c11/pham_tuan`, 3 facts, `unlock: c11s03 / b5`, voice `assets/audio/cards/pham_tuan.mp3`). Only the pins changed: `CardSchema` counts (30 cards, 1 in c11), the visual-asset regex (`c(0[15]|11)`), README "n/30", MAINTAINERS section 9, OPERATIONS. It is the first card outside c01/c05: the book now has a "Chương 11" group with one card.
4. **Teasers checked (no wording change needed):** c06s03 -> plate "Tổ tiên loài người · Chương 7" (c07 is built); c07s05 -> "Văn minh cổ đại · Chương 8 · sắp ra mắt", teaser "trồng cây, dựng làng" matches the registry era of c08; c09s01 -> "Bạch Đằng năm 938" (the next BUILT c09 scene, c09s02 is not built; the line promises nothing about it; rewrite it when c09s02 exists); c09s03 -> chapter 10; c10s01-s04 -> next scene; c10s05 -> c11 (flying); c11s01-s03 -> next scene; c11s04 -> "Chương của riêng em!". The c11s04 finale shows 11 icons and an empty 12th bead, no icons of chapters 7-9 (the old "footprint, pyramid, drum" idea was dropped in the 3D rebuild), so nothing there promises unbuilt content. Stills of the plates looked at: c06s03, c07s05, c09s01, c11s03, c11s04.
- **Voice:** `make_voice.py` fails again here with 403 on edge-tts 7.2.8. Workaround used (OPERATIONS): `pip download edge-tts==7.3.1 --no-deps` into a scratch folder, unzip, then `python -S wrapper.py --main --chapter c11` / `--cards`, where the wrapper puts that folder first on `sys.path`, appends the system site-packages, calls `pip._vendor.truststore.inject_into_ssl()` and `runpy`s `tools/make_voice.py`. Nothing was installed; plain `python` still starts fine. Re-voiced: c11s03-b5, c11s03-b6, card-pham_tuan (3 mp3).
- **Verified:** `python -m unittest discover -s tests` (312 OK), `python tools/smoke.py --check c11s03,c11s04,c10s02,c11s02,c06s03,c07s05,c09s01` (see the report), stills of c11s03 b5 at 14, 18.8, 19.6, 22, 27, 31 s and the recap at 4, 12, hold (full quality, `--workers 1`; the Soyuz camera was tuned with `--quality low` stills).
- **Left:** the Soyuz is a plain code model (no real photo of the craft was used; a PD NASA/Soyuz photo exists on Commons but is a modern Soyuz TMA, not the 1980 vehicle). The portrait is a 2012 photo of him in uniform at an event (banner letters behind him); the 1980 flight photo on Commons is a CC BY 2.0 Flickr scan of a signed crew picture, not used.

## 2026-10-16 (sweep) — "sửa các lỗi còn sót": every finding the reviews left open, verified against the code, then fixed

User request: fix the remaining open findings. Method: read the iteration 2-6 reviews and every "Not done / minors left open" list, checked each item against the CURRENT code or a fresh still (many had been fixed later or were about the archived 2D chapters), fixed the rest, looked at stills of every touched beat (3-6 times per beat, `--workers 1` for 3D, `--quality low` for c10s02 b4). Tablet / LAN / QR files were not touched (another agent's work). Review files stay as history.

### Fixed now (about 49 items)
- **Tools:** `tools/shots.py` also rejects a FLAT dark page (luma std dev < 1.5 and mean < 40: the empty `#05060a` stage of a 3D scene under load; test added) and reads the `?check=` durations twice (iter6 m18, iter5 m12, iter3 m20). `tools/cutout.py` PLAN key `max`; `tools/fetch_images.py` `LICENSE_FIX`, `AUTHOR_FIX`.
- **Engine:** `loader.js` retries a failed scene `import()` once (the "Phần này đang được xây dựng" page on a flaky fetch); `recap.js` lights the cards per summary sentence and starts the plate at the teaser (everything after the conclusion sentence), new beat fields `recap.at` / `recap.teaser` (iter5 m3, m14; c09s03 uses `at`); plate kicker "Chương N · sắp ra mắt" for an unbuilt chapter (iter5 m8); registry flag `explores: true` so chapters without explores request no missing JSON (iter5 m11; a test pins flag <-> file); reveal meter contrast; magnified inset for animals under 0,3 m in the card size panel (`small_mammal`); explore "seen" on any beat start and no stale return path (iter3 m17, m18, m21); the quality governor ignores a rock-steady 30 fps cap (iter2 m3); `K.pin` draws nothing when its target is off-screen (the kit header already promised it; `D:/output/threejs-kit/js/fx3d/labels.js` refreshed).
- **3D scenes:** c09s03 stake tips sit on the leaning posts (iter5 m5), diorama labels and reference figures moved in (m6), recap card moments; c06s02 b4 whale no longer cut (camera); c06s03 b3 labels no longer overlap; c07s01 b1 chips apart; c07s02 b5 camera further back; c07s05 b3 the family stays on the rafts while "cả gia đình ngồi trên bè" is said (iter6 m21); c10s02 b2 closer camera on cook, smith and child, b3 armour labels end before the real armour pops (no label on an empty pedestal), b4 fence posts instanced (draw calls); c10s01 b1 "Núi cao" no longer under the mountains; c10s05 b4 "đêm bừng sáng!" waits for the lights; hotspots out of the subtitle band (c06s01 b4, c06s03 b2, c10s03 b2), two hints cut to 7 words, c09s01 b2->b3 ring off Âu Cơ.
- **2D scenes (chapters 1-5, small, no story change):** c01s01x2 chip, c01s01x3 chip (it said "6 giây" while the clock read 23:59:59), c01s03x1 no "khoảng 0 Trái Đất", c01s04x3 bus labels apart, c01s03x3 chip off the edge, c05s01x3 chip wording, c05s05x3 chip, panel title and hen label, c05s06x1 photo caption says the clay layer is in the USA, c05s04 b5 child appears when the narration asks for it, c03s05 b3 ruler "khoảng nửa mét" and no ghost chips in b5, c04s02 millipede above the subtitle band, hint and ring on the pond, coloured push-up child, c04s03 b3 feet above the band, c04s04 era sub "kỷ Permi · khoảng 299 đến 252 triệu năm trước", c02s02 era wording, c02s03 and c02s04 label and crater placement.
- **Narration re-voiced (11 beats; mp3 and manifest regenerated, durations checked):** c01s01x2 b2 (atoms: "nếu có nguyên tử ở đó…"), c01s05x1 b2 ("Nhiều trăm năm sau"), c05s01x1 b3 ("Hai trong những…"), c05s04x1 b3 (sọ bản sao, "dựng đứng"), c05s05x3 b2 and b3 (no X-ray claim; Mei long no longer an oviraptor relative), c03s05 b3 (Anomalocaris "khoảng nửa mét"), c04s03 b2 (oxygen is "các nhà khoa học cho rằng", two sentences), c07s03 b2 ("tro và xương cháy", not "tro bếp"), c10s01 b4 (Marco Polo "từ thành Venice, nay thuộc nước Ý"), c10s04 b4 ("của cha con ông Stephenson"). Beat durations raised where the mp3 grew (c03s05 b3, c10s01 b4). Tests: needle "khoảng nửa mét", plus a mirror test of the recap structure.
- **Images and credits (rule 6, through the tools):** `c03/vent_life` recorded as CC BY 2.0 (Commons carries `cc-by-2.0` + `PD-USGov-NOAA`), `c05/mary_anning` author shortened, `c11/wright_flyer` swapped to the Library of Congress scan `File:First flight2.jpg` (the IWM scan carried an NC notice), five card-only photos downscaled to 1280 px (`c11/saturn_v_launch`, `aldrin_moon`, `bootprint`, `c10/edison_bulb`, `tribute_giraffe`; about 18 MB less each when decoded). Only those ids were re-processed (`tools/cutout.py <id>`).
- **Docs:** AGENTS rule 24 (flag), MAINTAINERS sections 7, 8, 9, 10 (recap timing and fields, flag, kit `pin`, image tools, scene notes), OPERATIONS (`shots.py` flat frame, the edge-tts / certifi workaround), this entry.

### Already fixed or no longer applicable (verified and skipped; about 42)
iter6 m2 m6 m11 m12 m14 m15 m16; iter5 m7; iter4 m1 m2 m5 m8 m13 m14 (the 3D rebuild fixed them) and m4 m6 m7 m10 m12 (they concern the archived 2D modules only); iter3 m7 m19; iter2 m1 m4 m5 m6 m7 m14 m16; most of the first review's list (router race, mute, stale subtitle, c05 `softBlob`, `brachiosaurus.head`, shots retries ...).

### Left open, and why (about 13)
- **Needs the user (content or taste):** (1) look consistency: c06 and c10s02-s04 are brighter and flatter than c07, c09 and c11 (iter6 m1); (2) c05 explore and chip "ngang một bạn 6 tuổi" compare with a generic 6-year-old (iter5 m10; chapter 5 is frozen; a possible wording is "một bạn nhỏ"); (3) c10s01 b1 opens "Khoảng 2.000 năm trước" after c09s03 (938), a step back in time (iter5 m13): reorder or reword; (4) c01s02 b1 hydrogen / helium sentence (first review m10): changes approved chapter-1 narration; (5) the iteration-4 storyboard questions were ANSWERED 2026-10-16 (see the top entry); (6) c09s01 b4 clay moulds are blocky slabs and c09s03 b1-b4 are dark (iter5 m9, art direction); (7) the Elasmosaurus card awarded with the Mary Anning explore (iter3 m10) is benign: kept.
- **Polish not done (not wrong, costly):** c07s05 globe coastlines are rough (iter6 m8); c10s04 b3 stays at ~113 draw calls, inside the ~150 budget (iter6 m17); nearly empty explore intros (iter3 m11), boxy Quetzalcoatlus (m14), parent rings reaching into the subtitle band (m16: each ring must sit on its object), the 🔍 badge touching a c01s04 label (m13), c03s03 b4 melt pools are flat ellipses and c04s04 b5 Lystrosaurus look washed (iter2 m8, m12), c02s03 b4 Moon uses today's cratered photo (iter2 m13).
- **Unverified:** the 11 new voices by ear, a real tablet (3D cost, touch), the family's reaction.

### Verification (real output, 2026-10-16)
`python -m unittest discover -s tests` -> `Ran 312 tests ... OK`. `python tools/smoke.py --check all --budget-ms 400000` -> `Tổng: {"scenes": 78, "errors": 0, "warnings": 0}` / `KẾT QUẢ: CHECK PASS`; `--check c10s02 --quality low` -> CHECK PASS. Stills of every touched beat were looked at (c09s03 b2, b3 and the recap at 5 times, c06s01 recap, c06s02 b4, c06s03 b3, c07s01 b1, c07s02 b5, c07s03 b2, c07s05 b3, c10s01 b1, c10s02 b2, b3 and b4 at high and low quality: no lance over or into a person, c10s05 b4, c11s01 b3 with the new Wright photo, c11s03, c04s02, c04s03, c04s04, c03s03, c03s05, c02s03, c02s04, the c01 and c05 explores, the card page of `small_mammal`).

### Environment notes (this session)
- Plain `python` died once with the `certifi_win32` `NotImplementedError` after the scratch `edge-tts` folder was put on `PYTHONPATH` of a plain `python`; the `python -S -c ...` one-liner of the iteration-6 entry repaired it. For `make_voice.py` use `python -S` and a wrapper (OPERATIONS table). `pip install -U edge-tts` is still the user's permanent fix (7.2.8 gets 403).
- Scratch stills of this pass are in `.shots/f0..f4`, `.shots/fix`, `.shots/v1..v3` and `.shots/batch*.log` (git-ignored, about 800 MB together with older folders); delete by hand when wanted.

---

## 2026-10-16 (later) — tablet access simplified: one launcher, two QR codes, no key

**Why:** the user said the tablet QR did not work and asked for it to be simple. The old key/cookie/redirect/403 flow passed its tests, so the likely causes were environmental
(PC on the office Ethernet 10.50.x vs tablet on home Wi-Fi, Windows Firewall on a Public profile, a virtual adapter chosen as "primary", one address only). Then the user chose **one launcher**.

**Now:** `play.bat` is the only launcher. `serve.py` (no modes except `--tool`) closes this project's old server, listens dual-stack on 8735 (`::` with `IPV6_V6ONLY=0`, IPv4-only fallback), prints both URLs
in ASCII and opens the browser. `play-tablet.bat` is deleted; `--lan` / `--new-key` are accepted and ignored. No access key, cookie, redirect, manifest rewrite or 403 page; kept: close-first,
app allow-list (404 for docs/tools/tests/.run/serve.py/_src), GET/HEAD only, no listings, `/api/lan-info` loopback-only (`{lan, port, ipv4, ipv6, urls}`, URLs or null).
Addresses (`serve.discover_addresses`): IPv4 = default-route address on a physical adapter that is up (PowerShell `Get-NetAdapter -Physical`, resolver fallback), never loopback/169.254/VPN/WSL;
IPv6 = global unicast > ULA, never `fe80::`, none -> "Máy chưa có IPv6 dùng được". Home panel (`js/ui/tablet.js`, css `.tp-*`): two QR codes "Mạng LAN (IPv4)" and "IPv6" with URL text and 3 steps.
`is_loopback` unwraps `::ffff:127.0.0.1` (a dual-stack socket reports IPv4 clients that way).

**Docs updated:** README (Vietnamese, firewall: allow Private, same Wi-Fi), OPERATIONS, AGENTS rules 8/18/19/20/23, MAINTAINERS, ADR-0004 (dated notes). **Tests:** `tests/test_lan.py` rewritten (address selection with fake lists,
bracketed URLs, dual-stack option and IPv4 fallback, allow-list for remote clients, loopback-only lan-info, close-first, single launcher), `tests/test_serve.py` adjusted.

**RESUME HERE / not verified:** a real dual-stack bind on `::` and a real tablet were NOT tried (a wildcard bind pops the Windows Firewall dialog; agent rule 18). The user tests at home: `play.bat`,
allow Python on Private networks, open the panel, scan the IPv4 QR, else the IPv6 QR. The old `.run/lan-token` is unused and can be deleted by hand. Panel stills were checked with env `HTLS_TEST_LAN`
(`tools/shots.py --page tablet`) and both QR images decode to the URLs shown (OpenCV).

## 2026-10-16 — iteration 6: three.js for c06, c07, c10, c11, shared kit `js/fx3d/`, c09 on the kit + review fixes + docs

**RESUME HERE:** (1) the user watches c06, c07, c10, c11 (and the c09 pilot) and gives feedback on the 3D look: [ADR-0006](decisions/ADR-0006-threejs-pilot.md) is ACCEPTED (2026-10-15: three.js for c06, c07, c09, c10, c11; ch1-5 stay 2D; real images first), so feedback is about taste and tablet speed, not about the route; (2) the rest of c09 in 3D (s02, s04-s06, [storyboard](superpowers/specs/2026-10-15-iter5-c09-storyboard.md)); (3) c08 (Văn minh cổ đại, still `enabled: false`); (4) explores + cards for the later chapters (c02-c04, c06, c07, c09, c10, c11; recipe in MAINTAINERS section 9); (5) **Python cert issue awaiting the user:** plain `python` can die at startup with a `certifi_win32` `NotImplementedError` (the Windows cert-store plugin). A repair that works, run once: `python -S -c "import sys; sys.path.insert(0, r'D:\Users\thaidv\AppData\Local\Programs\Python\Python310\lib\site-packages'); import certifi, certifi_win32.wincerts as w; w.CERTIFI_PEM=certifi.where(); w.verify_combined_pem() or w.generate_pem()"`. It was not needed on 2026-10-16 (python started normally) but it has happened before; the permanent fix (reinstall or remove `certifi_win32`) is the user's call. Still unmeasured: nobody has listened to the new voices by ear or run 3D on a real tablet (SwiftShader stills only); c10s02 b4 (~150 draw calls) and c09s03 are the heaviest.

User decision (2026-10-15): "làm bằng three.js có vẻ ổn" -> rebuild c06, c10, c11 in three.js, build the new chapter c07 in three.js, put the c09 helpers into a shared kit. Design: [iteration-6 design](superpowers/specs/2026-10-15-iter6-threejs-c06-c07-c10-c11-design.md), c07 [storyboard](superpowers/specs/2026-10-15-iter6-c07-storyboard.md), review [docs/reviews/2026-10-15-iter6-review.md](reviews/2026-10-15-iter6-review.md).

### What was built
- **Shared kit `js/fx3d/`** (12 modules: util, camera, sky, terrain, water, figures, cutout, photo, bind, props, labels, dispose; one import `js/fx3d/index.js`). c09 now sits on it (`scenes/c09/_lib.js` re-exports under the old names and keeps the tide `wy`); stills before/after were byte-identical. Catalogue and fixture: `scenes/_demo/s02.js` (`#/s/_demo3d`). Manual: MAINTAINERS section 10 ("Shared 3D kit"), `tests/test_engine_3d.py::Fx3dKitTest`. A copy of the kit lives in `D:/output/threejs-kit/` (for reuse in other projects).
- **c06 (3 scenes), c10 (5), c11 (4) rebuilt in 3D** on the unchanged narration JSON, mp3 and beat ids; the iteration-4/5 Canvas-2D modules are archived byte-for-byte in `scenes/_archive_2d/` (never loaded; restore recipe in its README).
- **c07 "Tổ tiên loài người" (new, 5 scenes, 30 beats, `content/narration/c07.json`):** Lucy đứng thẳng, công cụ đá, chinh phục lửa, Homo sapiens và tranh hang động, rời châu Phi. Chapter helpers in `scenes/c07/_lib.js` (body silhouettes, cave panels, fire). 18 real images (`assets/img/c07/`, credits rows PD / CC BY / CC BY-SA; licences not re-verified online). The registry enables c07.
- **Totals now:** 44 main scenes (c01-c07, c09 x2, c10, c11), 217 narration beats; 33 explores and 29 cards (explores and cards exist only for c01 and c05).

### Review result (fresh reviewer, 2026-10-16)
1 blocker, 5 majors, 19 minors. The engine side was healthy (295 tests OK, smoke 78 scenes PASS, every 3D scene deterministic, draw calls within budget except c10s02 b4 at 150). Findings and their fate:
- **B1 c10s02 b4, lance across / into the crowd: FIXED.** The stands are now a grassy bank far behind the far barrier (crowd feet at y >= 4.2, lance line <= ~2.5 from every camera), the lance never rises (`lanceUp = 0`), the herald stands on the far side of the lanes (shown only t 6.4-9.4, while the rider is already past him), tents moved behind and beside the bank, pins re-aimed. Stills at t = 3, 5, 8, 14, 17, 20 at high and low quality were looked at: no frame shows the lance over, level with or pointing into a person.
- **M1 c06s03 b1, ice cap over Africa / Arabia: FIXED.** `CAP_THETA` is a thin rim (0.22 ... 0.49 rad, <= ~8 % of the diameter); Africa and Arabia stay clear at t = 3, 7, 11, 16 and in the intro.
- **M2 c07s04 b5, dark slab: FIXED.** The camera sat ON the ceiling of the half-dome shelter (y 2.4, z -3.3). It now stands in the shelter mouth (y 1.45-1.5, z -3.7...-3.3); camp, fire, children and the far herd are readable from t = 1 (the ceiling is only a warm band in the top corners).
- **M3 c07s05 b3, riders not on the rafts: FIXED.** Cause: seated poses are drawn at standing hip height, so the cut-outs floated ~0.6 m above the logs. Riders are now placed every frame on the logs (children of the sea group, y = log top - hem offset); both rafts carry their riders.
- **M4 c11s02 b2, family hidden: FIXED.** Mother and two children sit on stools at the two ends of a smaller table, in side view, lit by the lamp; the letter still flies out of the window. Same hip-height lesson as M3.
- **M5 docs: DONE** (this entry, ADR-0006 accepted and ADR-0001 marked superseded for c06/c07/c09/c10/c11, AGENTS rules 39-42, MAINTAINERS section 10 additions, README).
- **Minors fixed:** m2 c06s03 b4 caption "bản sao tranh hang: bò rừng, ngựa" (the Lascaux card has no mammoth; narration untouched, no re-voice); m6 c07 walking sticks are short blunt crooked staffs (`hold: 'staff'` in `scenes/c07/_lib.js`, used by every `stickA/stickB` walker); m15 c11s04 b5 camera keys retimed so each finale icon is centred when named (the T. rex is no longer half off-screen); m16 hotspots of c11s04 b1/b2 and c10s03 b5 moved to y 800 (out of the subtitle band).
- **Minors left open (not trivial, or a taste call):** m1 look consistency (c06 and c10s02-s04 are brighter and flatter than c07/c09/c11); m3/m4 label overlap and cut-offs in c06s03 b3 / c06s02 b4; m5 c07s02 b5 close-up silhouettes with holes; m7 c07s01 b1 chips touching; m8 rough globe coastlines; m9/m10 c10s02 b2/b3 tiny or hidden figures and pins; m12 c10s03 b5 blank globe; m13 c10s05 b4 chip over a dark street; m14 c11s01 b5 pin/globe; m17 draw calls on low (instance the fences and rails of c10s02, merge the boxes of c10s04); m18 `tools/shots.py` accepts blank frames under parallel load (use `--workers 1` for 3D scenes); m19 c07s03 b2 "tro bếp" overclaims what Wonderwerk shows (chip AND narration say it, so it needs a narration edit + re-voice).

### Verification (2026-10-16, after the fixes)
`python -m unittest discover -s tests` -> 295 tests OK. `python tools/smoke.py --check all --budget-ms 400000` -> CHECK PASS. Stills of every touched beat were looked at (c10s02 b4 x6 at high and low quality, c06s03 b1 and b4, c07s04 b5, c07s05 b3 and b4, c11s02 b2, c11s04 b5). `js/fx3d` was NOT changed in this pass, so the kit copy in `D:/output/threejs-kit/` was not refreshed.
Smoke result (real): `Tổng: {"scenes": 78, "errors": 0, "warnings": 0}` / `KẾT QUẢ: CHECK PASS` (exit 0).

### Lessons worth keeping
- **Seated silhouettes float:** `K.POSES.sit`-style poses draw the hips at standing hip height; place the sprite so its thighs / hem rest on the seat (c07s05 `riders`, c11s02 `seatY`), never on the floor.
- **A camera at ceiling height inside a dome is a dark slab** (second time after c09s03): check every camera pose against the nearest mesh, not only against terrain.
- **Weapons and crowds:** keep a crowd on a bank above the weapon's screen line, not behind it at the same height; verify with stills of every camera segment, not just the middle of the beat.
- **3D stills in batches:** `tools/shots.py ... --workers 1` for 3D scenes (parallel runs produced blank frames and one "Phần này đang được xây dựng" page, m18).

## 2026-10-15 — iteration 5: hints, recap beat, no viewer age, three.js pilot (c09s01, c09s03) + fixes + docs

**RESUME HERE:** (1) the user compares the 3D pilot (c09s01 Văn Lang / trống đồng, c09s03 Bạch Đằng 938) with the 2D style and decides in [ADR-0006](decisions/ADR-0006-threejs-pilot.md) (A adopt 3D, B 3D only where it wins, C drop it); (2) then the rest of c09 (s02, s04-s06) in the chosen mode; (3) then c07, c08; (4) then explores + cards for c02-c04, c06, c09, c10, c11 (recipe in MAINTAINERS section 9). Nobody has listened to the new voices by ear or run a real tablet on 3D (SwiftShader stills only; tablet WebGL cost unmeasured).

User request (2026-10-15): chapters 1-5 are not redone; from chapter 6 on (A) hint buttons describe what the tap will show next, (B) every sub-chapter ends with a recap + comment before the teaser, (C) drop the viewer's age, (D) try c09 in three.js, real images first.

### What exists now
- **Rules A/B/C/D:** [design](superpowers/specs/2026-10-15-iter5-recap-hints-3d-design.md), documented for maintainers in MAINTAINERS section 10 and AGENTS rules 32-38. c06, c10, c11 and c09 have a `b<last>` recap beat (engine montage `js/core/recap.js`); hints rewritten; chapters 1-5 untouched except the c01s01x3 chip + narration (see below).
- **3D engine:** `js/core/three3d.js`, vendored three.js r180 in `vendor/three/`, `stage.js`/`loader.js`/`check.js`/`ui/scene.js` wiring, SwiftShader flags in `tools/smoke.py` (`WEBGL_FLAGS`), fixture `scenes/_demo/s02.js` + `selftest3d.html`, `tests/test_engine_3d.py`. How to add a 3D scene: MAINTAINERS section 10; headless flags: OPERATIONS "3D scenes and headless WebGL".
- **c09 pilot:** `scenes/c09/{_lib,s01,s03}.js`, `content/narration/c09.json` (2 scenes, 12 beats), registry lists only c09s01 + c09s03.

### Fixes in the F1 pass (after the iteration-5 review)
- **c01s01x3 b3 narration:** "Cả 7 năm tuổi của em chưa tới 1/50 giây" contradicted the new chip and stated the viewer's age -> "Cả 100 năm cũng chưa tới 1/4 giây trên tờ lịch này thôi." (`say`: một trăm năm … một phần tư giây); test needle -> "1/4 giây"; mp3 regenerated (19.3 s, scene beat is 12 s long as before). This is the second and last chapter 1-5 change of iteration 5 (done without asking, because rule C is the user's explicit request).
- **c09s03 b5 camera:** the old spot (-40, 10, -30) sat on Ngô Quyền's hill flank (dark slab, tiny boats). Now upstream over the channel looking down-river at the sun (-47, 7.5, 5) -> (-45, 9, 8); hill is out of frame. Stills at t = 0.5, 2, 4, 6, 10 looked at: boats, flags, stakes, stuck ships and sunrise all readable. Known: the Nam Hán boats rowing home (t 8-13) are small in the haze.
- **c09s01 b5 real image (rule D):** `c09/ngoc_lu_drum` (Commons "File:Ngoc Lu.jpg", public domain, VuThiAnh) fetched with `tools/fetch_images.py` (CHOSEN + cutout PLAN entry), `assets/img/c09/meta.json` written by hand, shown as a framed "ảnh thật" card beside the 3D drum (`L.photoCard`, t 1.4-12.8). `c09/bach_dang_today` NOT added (optional).
- **Side effect to know:** `fetch_images.py --cutout` rebuilds EVERY chapter's images and credits. Result: bytes of most files unchanged in content, but three cut-outs came out a few pixels different (c06/pakicetus h 242->240, c06/rodhocetus h 284->290, c11/montgolfier h 1273->1336); `credits.json` has 97 rows (+ ngoc_lu_drum). Stills of c06s02 b0/b1 and c11s01 b0 were looked at and are fine. Next time run `cutout.py` for the one id instead (`--only` with `--cutout` still rebuilds all).

### Verification (real output, 2026-10-15)
`python -m unittest discover -s tests` -> 272 OK; `python tools/smoke.py --check all` -> CHECK PASS, 73 entries, 0 errors, 0 warnings (before the c09s01 image: re-run `--check c09s01` -> PASS); `--check c09s03 --quality low` -> PASS.

### Environment gotchas met in this pass
- Plain `python` stopped starting (`NotImplementedError` from `certifi_win32` / `truststore.get_ca_certs`, cert cache `%LOCALAPPDATA%\.certifi\cacert.pem` regenerated at every start); `python -S` works for stdlib, and tools were run through small wrappers (site-packages appended by hand, pip's truststore injected for HTTPS). Fix on the user's side: restore `%LOCALAPPDATA%\.certifi\cacert.pem` from `cacert.pem.bak-20261015` (certifi + Windows certs) or reinstall `pip-system-certs`/`python-certifi-win32`.
- `edge-tts` 7.2.8 answered 403; 7.3.1 works (used from a scratch folder; `pip install -U edge-tts` is the permanent fix).

---

## 2026-10-15 — rule C (viewer age) sweep

Viewer-age wording ("7 tuổi", "age 7", "7-year-old") replaced by "một em nhỏ" / "a young child" in AGENTS/README/docs/specs/plans/skill; c01s01x3 chip is now "100 năm = chưa tới 1/4 giây!". docs/reviews left as history.

---

## 2026-10-13 — iteration 4: main scenes of chapters 6, 10, 11 (parallel team) + docs

**RESUME HERE:** next = (1) user feedback on c06, c10, c11 (the family has not seen them; nobody has listened to the new voices; no real-tablet test), then (2) explores + cards for chapters 2-4, 6, 10, 11 (PENDING THE USER'S GO; their storyboard must read the finished main-scene code for target positions; recipe in MAINTAINERS section 9), then (3) the remaining main chapters **7, 8, 9** (registry still `enabled: false`). Layer 4 (AI questions) is not built and not planned.

User request: "xây dựng chương 6, 10, 11". Specs: [design](superpowers/specs/2026-10-13-iter4-c06-c10-c11-design.md) (incl. the child-safety rules for war), [storyboard](superpowers/specs/2026-10-13-iter4-storyboard.md), [plan](plans/2026-10-13-iter4-c06-c10-c11.md).

### What was built
- **Content:** `content/narration/c06.json` (3 scenes, 15 beats), `c10.json` (5 scenes, 23 beats), `c11.json` (4 scenes, 20 beats) = 12 scenes, 58 beats; 58 new mp3 (`make_voice.py --main --chapter c06 --chapter c10 --chapter c11`). Main total is now **37 scenes, 163 beats** (about 50 min of voice; the new beats average ~21 s, the old ~17 s). Scene totals (s): c06 107/104/107, c10 83/110/107/77/107, c11 106/114/111/105.
- **Scenes:** `scenes/c06/`, `scenes/c10/`, `scenes/c11/` (each `_lib.js` + `sNN.js`); beat `duration` = mp3 length rounded up, sfx and captions cued to sentence starts.
- **Images:** 36 new licensed images in `assets/img/c06|c10|c11/`; `credits.json` now 96 rows. `c06/hippo` and `c11/jumbo_jet` were not sourced (drawn in code). New `PLAN` keys `hints`, `seeds`, `min_part` and the `AUTHOR_FIX` table in `tools/fetch_images.py` (see MAINTAINERS section 7).
- **Tests:** `tests/test_narration.py` (3 chapters, 12 titles, 163 beats, wow-fact per scene, banned-word list for c10s02 and c11s02, c11s02 tone rules, respelling table for ~40 new names, mp3 freshness); `tests/test_cutout.py::Iter4ImageTests`.

### Child-safety (hard rules, pinned by tests where possible)
c11s02 (two world wars) is told gently: no images, no red, no flashes or shake, only calm sfx; one allowed "mất" sentence; only years and "193" as numbers; no country names, no Việt Nam. c10s02 (castle, knights): no weapon aimed at a person; the tournament is catching a ring on a lance and a quintain board, the siege has no people, "bắn" is banned, so a trebuchet is "máy ném đá". c06: people carry walking sticks, not spears. Keep all of this when editing.

### Deviations from the design / storyboard
Columbus/Magellan told as "the first trip all the way round" (people already knew the Earth was round); no Icarus, Laika or Kublai Khan; c11s01 b5 has no 1927 crossing; c11s02 draws its own Moon (image-free on purpose); the c11s04 finale also reads `c05/tyrannosaurus`, `c06/woolly_mammoth`, `c01/earth`; c10 does not use `rocket` and `factory_engraving` (black ink vanishes on dark; locomotive drawn in code). `c10/bactrian_camel` is a calf, `c06/early_primate` is Plesiadapis (labelled "linh trưởng nhỏ"), `c11/leonardo_sketch` is only 508 px wide.

### Verification (real output, 2026-10-13)
`python -m unittest discover -s tests` -> 246 OK; `python tools/smoke.py --check all` -> CHECK PASS, 71 entries (37 main, 33 explore, cards), 0 errors, 0 warnings. Builders also ran smoke at `--quality low` per chapter and viewed stills of every beat (2-3 rounds per scene).

### R8 fixes after the iteration-4 review (2026-10-13)
- **Blocker, c10s02 b4 (tournament):** stands, crowd and herald moved UP onto a grassy bank (seats y 440-580, herald on the bank at x 735); the riding lane is lower (`GY = 890`: lances run at y ~630-690), so no lance is ever level with a spectator or the herald. Quintain, ring post and ring follow `GY`; hotspot y 630. Rule kept: lance line always below the stands.
- **c06s03 b1:** ice cap is a thin sliver (<= ~8 % of the globe diameter; depth keys 0.03-0.12, wobble cut) so North and Central Africa stay clear.
- **c10s04 b4:** the horse carriage rides a new back road (y 752-784, drawn in `railLandscape`), scaled 0.6, left of the Rocket (x 640 -> 130); it never overlaps the train.
- **c11s01 b5:** the two time chips and the Hồ Chí Minh chip now sit inside the Việt Nam inset (x 1520).
- **c10s03 b3:** islanders and paddlers have no hat and no robe (no conical hat). c10s02 peaceful-castle villager's 'straw' hat became a 'hood' (same reason).
- **c10s01 b3:** '← sang phía tây' top row, 'sang phía đông →' bottom row (y 775).
- **Captions/credit:** c10s05 caption 'tranh khắc' (the full 'tranh khắc pin Volta' was clipped by the narrow card), c11s01 caption 'tranh khắc năm 1786'; `fetch_images.py` label and AUTHOR_FIX for c11/montgolfier say 1786, sidecar re-fetched with the tool and the credit row refreshed from it (image NOT re-cut, GrabCut untouched). No narration changed, so no re-voice.

### Open issues / known
1. **Not verified:** the new voices by ear (respellings), a real tablet, the family's reaction. c06s01 bakes about 50 MB of layers (more than c04s03's ~45 MB, not measured on a tablet): if a tablet struggles, start there.
2. Beats are long (15.7-25.8 s) against 10-12 s animations, so scenes idle until the voice ends; watch for boredom.
3. Visual polish: c06s01 b1 peeking mammals look like dark lumps, cow and dog silhouettes are crude; the c06s01 b2 size ladder is not to scale (a chip says so); riders and giraffe in c10 are stylised silhouettes; c11s01 b5 continents are rough low-poly and the glider in b2 reads like a ladder.
4. Parent `explore:` rings are not written for c06/c10/c11 (belongs to the explore iteration); hotspots are listed in each scene's `beats`.
5. GrabCut edges differ per run: do not re-run the c06/c10/c11 cut-out ids needlessly.
6. Scratch stills the builders could not delete: `.shots/c06`, `.shots/c10`, and in `.shots/` the folders `c11*`, `s1b`, `s3*`, `s4*`, `fin*`, `low_*`. `.shots/` is git-ignored; delete by hand.
7. The narration generator script lives in a session scratchpad, not the project; the JSON is the source of truth.
8. Open questions to the user (from the storyboard): keep the ring game in the tournament, or allow a blunt-lance joust? Is the 1914 Christmas truce right as the war scene's wow-fact (alternative: "193 countries talk together today")? Add Phạm Tuân (1980, first Vietnamese in space; left out under the rule against modern Vietnamese history)? Keep a chapter 7-9 teaser in the final montage while those chapters are not built (as built: c10 closes with a bird and a waving child, no icons from other chapters; c11s04 ends on a timeline of 11 icons plus an empty 12th bead and "Chương tiếp theo: của em!")?
9. Carried over: iteration-3 minors (entry below, MAINTAINERS section 8).

---

## 2026-10-12 (night) — iteration 3: "Khám phá thêm" explores + "Sổ sưu tập" cards for chapters 1 and 5 (parallel team) + Q10 fixes and docs

**RESUME HERE:** next = (1) user feedback on the explores and cards (the family has not seen them yet; nobody has listened to the new voices; no real-tablet test of touch or the reveal rubbing), then (2) explores + cards for chapters 2-4 (same recipe, MAINTAINERS section 9 "How to add explores and cards for another chapter"), then (3) chapters 6-11 (main chapters first). Layer 4 (AI questions) is NOT built and not planned.

User decision that drove this iteration: build layer 3 (cards) and layer 2 (deep-dive explore scenes) for the small chapters of chapters 1 and 5. Specs: [design](superpowers/specs/2026-10-12-iter3-explore-cards-design.md),
[storyboard](superpowers/specs/2026-10-12-iter3-storyboard.md) (content contract), [plan](plans/2026-10-12-iter3-explore-cards.md), [ADR-0005](decisions/ADR-0005-explore-and-cards.md). Review: [iteration-3 review](reviews/2026-10-12-iter3-review.md).

### What was built (Q1-Q8)
- **Engine/UI (Q1):** `js/core/explore.js`, `targets.js`, `cards.js`; `js/ui/reveal.js`, `cards.js`, `cardart.js`, `toast.js`; player `startAt:{beat, held:true}`, `onBeatFinished`, `onReveal`, targets; scene breadcrumb, explore end card, chapter-page chips, home "📖 Sổ sưu tập (n/29)"; smoke covers explores + cards; shots `--targets --reveal --page`.
- **Content (Q2/Q3):** `content/explore/c01.json` (15 scenes, 42 beats) + `c05.json` (18 scenes, 51 beats); `content/cards/cards.json` (29 cards); mp3 for every explore beat and card (`assets/audio/cards/`, 29 files; manifest rows `card-<id>`); 13 new licensed images (Webb, Horn antenna, Hubble, Andromeda, Sinosauropteryx, Oviraptor, Citipati nest, Mary Anning, Archaeopteryx fossil, Sue, K-Pg boundary, Endeavour, ...).
- **Scenes (Q4-Q7):** 33 explore modules (`scenes/c01/s0Yx*.js`, `scenes/c05/s0Yx*.js`) + `_explore_wp1..4.js`; 6 reveal beats (c01s02x2, c01s03x3, c05s03x2, c05s04x1, c05s05x2, c05s06x1). **Integration (Q8):** the `explore: [...]` ring lists of the 11 parent scenes.
- **Review (Q9):** 0 blockers, 3 majors, 22 minors; the engine worked end to end in a live player run (targets, held return, reveal by mouse and touch, toast once, saved progress).

### Q10: fixes (the 3 majors) and docs
- **M1 subtitle splitter:** `splitSentences` masks a dot between digits (thousands separator) before splitting; no regex lookbehind (Safari < 16.4 would throw a SyntaxError and break the whole module, so the review's lookbehind suggestion was NOT used). `tests/test_narration.py::SubtitleSplitter` mirrors it in Python and checks every main and explore beat (3 tests).
- **M2 labels under the subtitle box (9 places moved to y <= ~850):** c01s01x3 b3 (child + "100 năm" chip, Văn Lang group raised), c01s02x3 b1, c01s05x2 b2 (Earth + detector) and b3 (Earth and gold labels), c05s01x1 b3 (ruler now under the actors, whole line-up raised ~70 px; dimension and child rungs moved up), c05s01x2 b3 (porthole + label), c05s02x3 b2 (Allosaurus group raised), c05s04x1 b3 (case chip), c05s04x3 b2 (chip), c05s03x1 b3 (Quetzalcoatlus + giraffe raised). Re-shot at t = 17 with `--subs` and viewed.
- **M3 domestic rooster as survivor:** new code-drawn `groundbird` silhouette in `scenes/c05/_explore_wp4.js` (`critter`), used in c05s06x2 b1 (parade) and b2 (size scale); the `c05/chicken` image is no longer loaded there.
- Minor m19 (toast header said `clearToasts()` is called on unmount; it is not): header corrected.
- **Docs:** README (parents: what 🔍 and 📖 are, rubbing to reveal), AGENTS rules 24-31, MAINTAINERS section 9 + map/tests/invariants updates, OPERATIONS (smoke/shots/make_voice flags, explore+cards section), ADR-0005, this entry; skill `canvas-doc-animation` references (engine-kit, build-recipe, pitfalls).

### Verification
`python -m unittest discover -s tests` -> 215 OK (was 212; +3 SubtitleSplitter); `python tools/smoke.py --check all` -> CHECK PASS, 59 entries (25 main, 33 explore, cards), 0 errors, 0 warnings; stills viewed for every touched scene (list above, plus c05s06x2 b1 and b2).

### Not done (minor, from the iteration-3 review; details in MAINTAINERS section 8)
m1-m10 wording/fact tweaks in `content/explore/*.json` (each needs `make_voice.py --explore`; m1 atoms at 1 s, m2 "gần 1.000 năm" Crab Nebula, m3 "Hai khủng long đầu tiên", m4 Sue "treo", m5 Mei long vs Oviraptor, m6 X-ray egg, m7 "gà mẹ", m8 Gubbio vs Colorado photo, m9 S. lingyuanensis note, m10 Elasmosaurus vs Plesiosaurus); m11-m18 visual polish (empty explore intros, c01s03x1 "0 Trái Đất", c01s01x3 "6 giây" vs 23:59:59, overlaps, boxy Quetzalcoatlus, "Đẩy Nam Mỹ..." wording, parent rings reaching into the subtitle band, reveal meter contrast, magnified inset for `small_mammal`); m20 `shots.py` duration read can fail under load; m21 `seen` only at beat 1 start + stale `htls.return.v1`; m22 `mary_anning` credit author string (generated).

### Not verified
Real tablet (iPad or Android) touch and reveal rubbing; narration audio by ear (new explore and card voices, respellings such as "Háp-bồ", "Ti-réc"); primitive counts per frame in the explore scenes.

---

## 2026-10-12 (evening) — P9 fixes after the iteration-2 review

Review: [docs/reviews/2026-10-12-iter2-review.md](reviews/2026-10-12-iter2-review.md). Every blocker and major is fixed; scene minors m2, m4, m12, m16, the c05s04 b5 label and the c01s02 b4 wisps are done.

### What changed
- **B1 licence:** `c02/mars` is now Viking 1 global mosaic `File:Mars Valles Marineris.jpeg` (NASA/USGS, `{{PD-USGov-NASA}}` verified in the wikitext), via `CHOSEN` + `fetch_images.py --only c02/mars --force --cutout`; credit regenerated, not hand-edited. `strip_html` now drops a dangling "(" stump (the author came out as "NASA / USGS (see PIA04304 catalog page"). The old OSIRIS source pair moved out of `assets/img/_src/`. c02s02/s03/s05 re-shot and viewed.
- **M1 tablet manifest:** `index.html` `<link rel=manifest crossorigin="use-credentials">`; `/assets/icons/*` is public (`is_public_asset` in `serve.py`); the 302 after a valid key can no longer go to `//host` (review m1). New tests in `tests/test_lan.py` (icons public, redirect never off-site, index.html attribute). **Still not verified on a real tablet.**
- **M2 c03s03:** `camX = (WW - 1920) * pan` (no black band); the vent pointer chip moved up (m8). **M3 c02s05:** terrain rebuilt with shallow basins (floors y 850-880), water 890 -> 850 -> 760, ripples only over water; the three oceans now sit above the subtitle band. **M4 c03s04:** the mat pointer chip is at y 800.
- **M5 c04s01 b1:** renamed to Arandaspis on screen and in the narration (`say` "A-ran-đát-xpis"); also reworded to "Từ rất lâu trước đó, những con cá đầu tiên chưa có hàm" (review m15, no more 420 Myr claim for jawless fish); mouth inset is now a plain toothless opening; CUE1 and sfx retimed to the new 16.4 s mp3 (`make_voice.py --chapter c04` regenerated one beat). `tests/test_narration.py` RESPELL has Arandaspis instead of Cephalaspis.
- **Carried scene minors:** m2 (c01s05 child step 10 + fewer stars, c01s04 b3 tails 300 dots each; primitive counts not re-measured, estimate), m4 (brachiosaurus `head` in `meta.json`, c05s02 override and `init` removed), m12 (c05s02 b4 flyers are a code-drawn generic pterosaur, the `pter` image is no longer loaded there), m16 (puddle tinted water-blue with ripples, Archaeopteryx log is a real log with a cut end and grass, chapter thumbnails no longer draw the era plate), c05s04 b5 label moved above the child, c01s02 b4 filaments are soft S-shaped glow strokes. Also done: c05 and c04 `softBlob` quantised + LRU; chapter thumbnails free their baked layers (iteration-2 review m4/m5).

### Verification
`python -m unittest discover -s tests` -> 140 OK; `python tools/smoke.py --check all` -> CHECK PASS, 25 scenes, 0 errors, 0 warnings; stills of every touched scene viewed (c01s02, c01s04, c01s05, c02s02, c02s03, c02s05, c03s03, c03s04, c04s01, c05s02, c05s04, c05s05, c04 chapter page).

### Not done (minor, from the iteration-2 review)
m2 (vent_life should be recorded as CC BY 2.0; Meganeura derivative note), m3 (governor measures rAF interval, persists "low"), m6, m7, m9, m10, m11, m13, m14, m15 except c04s01 b1 (Anomalocaris length, c04s03 "các nhà khoa học cho rằng", c04s04 era plate, c02s02 era), m16 duration note is in MAINTAINERS. Optional hardening: refuse `--lan` on a Windows "Public" network profile.

---

## 2026-10-12 (afternoon) — iteration 2: tablet over LAN + chapters 2, 3, 4 (parallel team) + reusable animation skill

User answers that drove this iteration: the child is **7**; the family uses **PC and tablet** (iPad or Android not stated); the PC version looks fine;
the animation style is liked and must be saved for other projects; the chapter 1 and 5 stories are approved, so build 2, 3, 4; and "what if the child wants
to go deeper into one small chapter, e.g. the Jurassic?" (see "Deep-dive question" below). Specs: [iteration-2 spec](superpowers/specs/2026-10-12-iter2-tablet-c02-c04-design.md),
[plan](plans/2026-10-12-iter2-tablet-c02-c04.md), [ADR-0004](decisions/ADR-0004-lan-tablet.md).

### What was built
- **Tablet over LAN (opt-in).** `play-tablet.bat` -> `serve.py --lan` (0.0.0.0, access key in `.run/lan-token`, `?k=` -> cookie + redirect, 403 page, app-only allow-list, `/api/lan-info`),
  PC home button "📱 Mở trên máy tính bảng" with an offline QR (`vendor/qrcode-generator-2.0.4/`, `js/ui/tablet.js`, route `#/tablet`), `manifest.webmanifest` + `assets/icons/`
  (fullscreen, landscape; in LAN mode the served manifest's `start_url` carries the key), fullscreen button, portrait hint, shared `<audio>` unlocked on the first tap, Safari fallbacks (`js/core/compat.js`).
  `play.bat` is unchanged and stays loopback-only. Both launchers close this project's old server of either mode.
- **Adaptive quality** (`js/core/quality.js`): high / medium / low, auto step-down after ~2 s of frames above 22 ms, home setting "Chất lượng hình: Tự động / Cao / Tiết kiệm", `?quality=` override, `--quality` on `tools/smoke.py` and `tools/shots.py`.
- **Review minors folded in** (platform task): m1 (pre-bake first frames under "Đang tải…"), m3 (engine sprite cache LRU + quantised colours), m5, m6, m8, m13, m14, m15; m7 was already fixed in T9.
  Narration task: m9, m10 done (m11 was already fixed). Scene-level minors (m2, m4, m12, m16, c05s04 b5 label, c01s02 b4 wisps, c05 `softBlob`) belong to the fix task P9: check its report.
- **Chapters 2, 3, 4**: 14 scenes, 58 beats (c02 5x4, c03 4x4 + 5, c04 3x4 + 5), narration JSON + 58 new mp3 (manifest now 105 beats, about 30 min), 29 new licensed images (credits.json 47 entries), scenes in `scenes/c02..c04/`.
- **Docs**: README (parents: chapters 2-4, tablet, firewall, quality), AGENTS rules 18-23, MAINTAINERS, OPERATIONS (LAN mode, key rotation, firewall, tablet troubleshooting), ADR-0004, this entry.
- **Skill** `D:/Users/thaidv/.claude/skills/canvas-doc-animation/` (SKILL.md + references/): the documentary stop-motion style, beat model, engine kit, build recipe, QA loop and pitfalls, for reuse in other projects.

### Verification at the time of writing (real output)
- `python -m unittest discover -s tests` -> **137 tests OK** (test_lan 34, test_qa_tools 26, test_narration 30, test_make_voice 17, test_cutout 16, test_serve 14).
- `python tools/smoke.py` -> **CHECK PASS: 25 scenes, 0 errors, 0 warnings** (c01 5, c02 5, c03 5, c04 4, c05 6).
- Builders' reports: each of c02/c03/c04 passes smoke at default and `--quality low`; stills of every beat were looked at (a few late edits not re-viewed, see Known issues); QR decodes with OpenCV;
  home and QR panel checked at 1280x720, 1180x820, 820x1180; LAN flow exercised on `--bind 127.0.0.1` only (never 0.0.0.0).
- Not verified: the independent iteration-2 review (task P7, `docs/reviews/2026-10-12-iter2-review.md`) and the P9 fixes were not available when this entry was written. If that review file exists, fix its blockers and majors first.

### State of each chapter
| Chapter | Scenes | Narration per scene (s) | State |
|---|---|---|---|
| c01 Vũ trụ ra đời | s01-s05 | c01s02 now 82.2 | Built, approved by the family |
| c02 Mặt Trời & Trái Đất | s01-s05 (20 beats) | 75 / 69 / 64 / 67 / 61 | Built, smoke PASS, stills viewed; not yet seen by the family |
| c03 Sự sống đầu tiên | s01-s05 (21 beats) | 61 / 66 / 61 / 74 / 93 | Built, smoke PASS, stills viewed |
| c04 Lên đất liền | s01-s04 (17 beats) | 65 / 65 / 70 / 83 | Built, smoke PASS, stills viewed |
| c05 Thời khủng long | s01-s06 | | Built, approved by the family |
| c06-c11 | none | | "Sắp ra mắt" |

### Known issues (new in this iteration)
1. **Nobody has listened to c02-c04.** Check the respellings by ear: "Đan-kli-ô-xtê-ớt" (Dunkleosteus), "Tíc-ta-a-lích" (Tiktaalik), "A-ran-đát-xpis" (Arandaspis; was Cephalaspis before P9), planet names and units spoken out. `edge-tts` sometimes returns `NoAudioReceived`: re-run `make_voice.py`.
2. **No real tablet test yet.** Frame rate on a tablet GPU was never measured. c04s03 bakes 3 forest layers of about 15 MB each; c02 `magmaTex` bakes in ~200 ms (texture height cut to 384, 256 on low, not re-timed). iPad Safari behaviour (audio unlock, `ctx.filter`, fullscreen, Add to Home Screen) is implemented from the spec, not observed.
3. **Beat `duration` equals the mp3 length** in c02-c04 (13-23 s), not the 6-12 s of the spec, so choreography spans the whole narration. Fine for pacing, but beats are long for a young child: watch whether the family gets bored (this feeds the "deep-dive" question).
4. Scene details: the 99.8 % bar text and a few ellipses in c02s01, c02s03, c02s04 were only checked at 1280x720; c03s04 b1, c03s02 b3 (ozone cone clip) and c03s05 b5 were not re-viewed after their last small edits; c03s03 b4 melt pools are flat ellipses; the Pikaia spine rod in c03s05 b5 is hand-placed (`pts`, retune if the image changes); c04's pigeon is a stylised top view.
5. Images: Charnia and Spriggina are drawn in code (no clean cut-out exists; a Charnia fossil photo is included); the `shark` looks modern, use it as an "ancient shark" icon, not a true Cladoselache; `black_smoker` is only 600x800; Pikaia is bent in a U (treat as rigid); Hallucigenia is *H. fortis*; Dickinsonia is a painted restoration (DBCLS); trilobite and Meganeura are dorsal views (`"view": "dorsal"`). c03s05 b5 borrows the c05 T. rex for the family reveal.
6. Facts on screen that go beyond the narration (c04): shark about 400 million years vs first trees about 385; 90 % of sea species vs 75 % of all species for the dinosaur extinction. Keep them consistent if either changes.
7. The user's old server (a `play.bat` started before this iteration) still runs the old code. Close its window and start again; this is expected, close-first also does it.
8. Carried from iteration 1 unless P9 closed them: c05 `softBlob` cache unbounded; `c05s02` runtime `g.meta('brach').head` override (and `meta.json` value); the `c05/eoraptor` image still depicts Herrerasaurus; `shots.py` can time out under load (smaller batches help).

### Deep-dive question ("Khám phá thêm")
The user asked what to do when a child wants to go deeper into one small chapter, for example the Jurassic. Layer model (from the iteration-3 spec): (1) the main story, short and linear, as built; (2) **explore scenes** ("Khám phá thêm"): 2-3 beat mini-films reached from a glowing target inside the scene, the end card or the chapter page; (3) **collectible cards** ("Sổ sưu tập") with size comparison and read-aloud; (4) an optional "ask a question" layer using AI, which is **not** in scope (offline app, child safety, no runtime network).
Status per [iteration-3 spec](superpowers/specs/2026-10-12-iter3-explore-cards-design.md) and [storyboard](superpowers/specs/2026-10-12-iter3-storyboard.md) (written later the same day): the user chose layers 2 and 3 for chapters 1 and 5; default 3 explore scenes per sub-chapter (33 scenes, 93 beats), 29 cards, adjustable; the plan is [iteration-3 plan](plans/2026-10-12-iter3-explore-cards.md) and it starts only after iteration 2 is verified. Nothing of iteration 3 is built yet. If the user wants a different size or wants chapters 2-4 deepened too, ask before building.

### RESUME HERE
1. `cd D:/Users/thaidv/PycharmProjects/hanh-trinh-lich-su`; read [AGENTS.md](../AGENTS.md), [MAINTAINERS.md](MAINTAINERS.md), [ADR-0004](decisions/ADR-0004-lan-tablet.md).
2. Run `python -m unittest discover -s tests` (137 OK) and `python tools/smoke.py` (25 scenes PASS). Never bind 0.0.0.0 in an agent run.
3. **Next, in order:** (a) the user's feedback on c02-c04 (look, pacing, voice, length) and the tablet test at home with `play-tablet.bat` (steps in the README); fix what they report. (b) Resolve the open design question above (confirm layers 2 and 3 and their size), then run the iteration-3 plan. (c) Then chapters **6, 7, 8, 9, 10, 11** with the procedure in [MAINTAINERS.md](MAINTAINERS.md) section 6 (storyboard -> narration + tests -> `make_voice.py` -> images -> scenes in parallel -> smoke (also `--quality low`) -> shots -> docs).
4. When the independent review of iteration 2 and the P9 fixes exist, read `docs/reviews/` first.
5. For any new project that needs this look, start from the skill `canvas-doc-animation` (`D:/Users/thaidv/.claude/skills/canvas-doc-animation/SKILL.md`).
6. Update the README table and add a new dated entry above this one when you stop.

---


## 2026-10-12 — template + chapters 1 and 5 built (first build, parallel team)

### T9 review fixes (2026-10-12, later the same day)
Router race fixed (`js/main.js` generation counter + `stale()` passed to mount functions); c05s06 fires moved behind the herd + ash veil; c05s04 b5 child now light + outlined + 3x inset; c01s04 era plate fades before the label; c05s01 b2 renamed Herrerasaurus (~4 m; narration + chips, `make_voice.py --chapter c05` regenerated 3 mp3); `tools/shots.py` retries per frame, rejects black PNGs, kills the Edge tree (`smoke.run_tree`). Also: c05s04 b2 `say` respells Triceratops, c05s01 b3 "có lẽ ... săn thành đàn", scene toggles ignore clicks while loading. Still open: the real Eoraptor cut-out (image file/key is still `c05/eoraptor` but depicts Herrerasaurus), minors m1-m6, m8, m10, m12+ of the review.

### Main-session verification (2026-10-12, after T9)
- `python -m unittest discover -s tests` -> 84 tests OK; `python tools/smoke.py --check all` -> CHECK PASS (11 scenes, 0 errors, 4 flaky mp3 HEAD warnings, review m13).
- Looked at stills: c01s01 b2 (BANG), c05s04 b2/b5 (bus + child + 3x inset now visible), c05s06 b3 (fires behind the herd). All 6 review majors are fixed; the remaining open items are the minors in `docs/reviews/2026-10-12-review.md` (m1-m4, m6, m12-m17 not all done) plus: the c05s04 b5 label "bạn nhỏ ≈ 1,2 m" sits under the subtitle band, and the c01s02 b4 gas-filament lines look like angular "bat wings" (polish).
- Step 4 of RESUME HERE (fix review majors) is DONE; start from the minors.

### What exists
- **Engine and UI** (`index.html`, `css/`, `js/`): router, home, chapter, scene, credits, player state machine, narrator with fallbacks, 16 synthesised sfx,
  deterministic render API `g`, FX modules, still-frame and smoke modes. Engine self-test scene `scenes/_demo` (SELFTEST PASS, CHECK PASS).
- **Launcher and QA**: `play.bat`, `serve.py` (close-first, port 8735), `tools/smoke.py`, `tools/shots.py`.
- **Content**: `content/narration/c01.json` (5 scenes, 21 beats) and `c05.json` (6 scenes, 26 beats), 47 mp3 + manifest (about 13.9 min), voice HoaiMyNeural -8%.
- **Images**: 18 credited files (3 NASA/ESA public domain for c01; 15 Commons creatures/photos for c05), cut-outs and `meta.json`.
- **Scenes**: `scenes/c01/s01..s05`, `scenes/c05/s01..s06` with `_lib.js` each.
- **Tests**: 76 unit tests pass (`python -m unittest discover -s tests`). Docs: this folder, README, AGENTS.

### State of each chapter
| Chapter | Scenes | State |
|---|---|---|
| c01 Vũ trụ ra đời | s01 Vụ nổ lớn, s02 Hạt và nguyên tử, s03 Ngôi sao đầu tiên, s04 Thiên hà, s05 Bụi sao | Built; shots reviewed per beat; smoke passed per scene. A few frames checked only once (c01s04 b3 t=11, c01s05 b4 t=5/7/11). |
| c05 Thời khủng long | s01..s06 | Built; shots reviewed with 2-3 improvement rounds each; `--check all` passed (11 scenes, 0 errors). |
| c02-c04, c06-c11 | none | Locked on home as "Sắp ra mắt". |

Not independently verified at the time of writing (check before relying): the independent review report (`docs/reviews/2026-10-12-review.md`, task T7) and fixes (T9) were not available to the docs author; frame rate on a real GPU browser was never measured; no human has listened to the audio.

### Known issues
1. Narration (11-23 s per beat) outlasts animation (7-12 s); beats are held while idle loops run. Check that no scene looks frozen late in a beat.
2. Pronunciation of `say` respellings (Ti-réc, Xê-lô-phi-xít, Pan-gê-a) unchecked by ear.
3. `c05` has its own `puppet()` in `scenes/c05/_lib.js` because `js/fx/creature.js` strips (~30 px, rotate about the image centre) show slats on long necks and roaring heads. Engine fix is a candidate.
4. `c05s02` overrides `g.meta('brach').head` at runtime; `assets/img/c05/meta.json` still says `[0.62, 1]`. Fix the meta and drop the override.
5. Image flaws: rooster toes lost in grass (may look floating), ichthyosaur plain grey, `small_mammal` faint dark outline, pteranodon wings-up pose (flap squash acceptable). `ground` is 0.98-0.99 for land animals, 0.5 for flyers/marine.
6. `opencv-python-headless` was installed on the system Python for the chicken GrabCut; it is needed only to rebuild that one image.
7. Heavy frames can make `tools/shots.py` time out under load (retry in smaller batches); smoke may show transient "mp3 listed but not reachable" warnings while other processes load the server.
8. `play.bat` close-first finds only servers started with the absolute `serve.py` path.
9. c01s04 b4 claims the Hubble picture is a real photo (it is); keep the two in sync.
10. `.run/` (server state) exists from test runs; it is git-ignored.

### Open user questions
- Child's age (assumed 6-10) and the device (assumed PC/laptop in Edge/Chrome, tablet touch also supported). Answers may change narration length and difficulty, and touch targets.
- Does the family want all 11 chapters at the same depth (about 53 scenes) or fewer scenes per later chapter?
- Which real-people images are acceptable for chapters 7-11 (portraits, historical photos): same licence rules apply.

### RESUME HERE (iteration 1, superseded by the entry above)
1. `cd D:/Users/thaidv/PycharmProjects/hanh-trinh-lich-su`; read [AGENTS.md](../AGENTS.md) and [MAINTAINERS.md](MAINTAINERS.md).
2. Run `python -m unittest discover -s tests` and `python tools/smoke.py`; both should pass. Run `play.bat` and watch c01s01 and c05s04 end to end with sound.
3. Get the user's feedback on look and pacing of the two built chapters, and answers to the open questions above. Adjust the template before scaling.
4. If a review file exists in `docs/reviews/`, fix its blocker and major items first (issues 3 and 4 above are cheap).
5. Build the next chapters in order **2, 3, 4, 6, 7, 8, 9, 10, 11**, one at a time, with the procedure in [MAINTAINERS.md](MAINTAINERS.md) section 6: storyboard (user approval) -> narration JSON + tests -> `make_voice.py` -> images -> scenes in parallel -> smoke -> shots -> docs. Chapter 2 (Mặt Trời & Trái Đất) reuses the c01 backdrop helpers and the Earth photo; chapters 3-4 need few creatures; chapter 6 reuses `small_mammal` and the c05 puppet.
6. Update the README table and add a new HANDOFF entry above this one when done.
