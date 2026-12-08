# Iteration 4 review — chapters 6, 10, 11 (main scenes) — R6, 2026-10-13

Fresh, read-only review of the iteration-4 build: narration (R1), images (R2), and scenes c06 (R3), c10 (R4), c11 (R5).
Contract: [design](../superpowers/specs/2026-10-13-iter4-c06-c10-c11-design.md), [storyboard](../superpowers/specs/2026-10-13-iter4-storyboard.md),
[plan](../plans/2026-10-13-iter4-c06-c10-c11.md), AGENTS.md rules 1–31.

**Result: 1 blocker, 6 majors, 15 minors.** The blocker is a child-safety picture problem in c10s02 b4: the lance runs straight across the crowd. Everything else in the two war-adjacent scenes passes, beat by beat (section 3).

## 1. Verification run (real output)

| Command | Result |
|---|---|
| `python -m unittest discover -s tests` | `Ran 246 tests` — **OK** (one harmless "could not delete temp Edge profile" warning) |
| `python tools/smoke.py --check all` | **CHECK PASS** — 71 entries (37 main, 33 explore, cards), 0 errors, 0 warnings |
| `tools/shots.py <scene> --beats all --times mid --subs` (all 12 new scenes) | 70 PNGs, all viewed |
| `tools/shots.py <scene> --beats all --times end` (all 12 new scenes, 960×540) | 58 PNGs, viewed as contact sheets |
| c11s02, every beat at t = 3, 7, 15, 19, 23; c10s02 b4 + b5 at t = 3, 6, 9, 14, 17, 21 (+ full size at 5.5, 12.5, 14, 15) | viewed beat by beat (section 3) |
| `--quality low`: c06s03 b2, c10s04 b4, c11s03 b2 (launch, t 14), c11s04 b5 | all fine: thinner smoke and snow, nothing missing |
| Older chapters: c01s01 b1, c04s03 b3, c05s06 b5 end | unchanged; c05s06 b5 → c06s01 b1 composition matches |
| Beat `duration` vs mp3 length (manifest), all 58 beats | every duration ≥ its mp3 (margin 0.1–0.9 s) |
| Purity grep (`Math.random`, `Date`, `performance.now`, DOM, `ctx.filter`, cross-chapter imports, writes to `S` outside `init`) | clean (the `S` writes are in `init` only) |
| On-screen strings of c10s02 and c11s02 vs the §7 banned list (+ "chiếm", "địch", "kẻ thù", "kẻ xấu") | clean (the tests only cover narration, so this was checked by hand) |
| Commons licences of all 36 new images: wikitext licence template + extmetadata, fetched live | all PD / CC0 / CC BY / CC BY-SA (section 5) |

## 2. Findings

### Blocker

**B1 — c10s02 b4 (tournament): the lance points across the spectator stands and its tip lands on the herald** — `scenes/c10/s02.js` (b4 block ~lines 840–915, `bakeFestival`, `lanceRider`, `RING`/quintain positions).
- Seen at t ≈ 5.5 (young rider) and t ≈ 12.5–15 (knight).
- The lance is horizontal at the height of the crowd's rows. The quintain board stands directly in front of the stands, and at t = 14 the lance tip overlaps the yellow herald.
- The code aims at the ring or the board, but a 7-year-old sees a knight charging with a lance at a crowd. The storyboard §7.1 tick ("lance pointed at a person … every lance points at a ring or a target board") and the design's hard rule ("no weapons aimed at people") fail visually.
- **Fix:** keep the tilting lane clear of people.
  - Move both stands and the herald out of the lance line: smaller and higher, further back with the lance passing below the bottom row, or to the far left and right edges.
  - Put the ring post and the quintain on open grass with sky or tents behind them.
  - Re-shoot b4 at t = 3, 6, 9, 14, 17, 21 and confirm that no frame shows a lance tip over, or aimed into, a person or the stands.

### Majors

**M1 — c06s03 b1: the ice-age ice covers North and Central Africa** — `scenes/c06/s03.js` (globe over `c01/earth`).
- The globe image faces Africa. At maximum (t ≈ 16) the "northern" ice cap is drawn over the top ~25 % of the disk, which hides the Sahara and the top half of Africa.
- Ice sheets reached ~40° N in Europe and North America, never Africa. A child would learn a wrong picture of the ice age, and the narration says "Ở phương bắc".
- **Fix:** cap the ice at a thin top sliver (≤ ~6–8 % of the diameter), or draw a code globe centred on the North Atlantic/Arctic so the ice spreads over Canada and northern Europe. Keep the southern cap thin.

**M2 — c10s04 b4: the horse looks as if it is pulling the Rocket** — `scenes/c10/s04.js` b4.
- At t ≈ 3 the horse silhouette stands in front of the locomotive on the same rail line.
- At t ≈ 7 the carriage, its horse, the tender and the locomotive overlap in one row.
- The beat's point (the Rocket outruns horses) reads backwards.
- **Fix:** put the carriage on its own road lane, in front of or below the rails and slightly smaller. Start it level or ahead, then let it fall clearly behind, with no overlap with the train.

**M3 — c11s01 b5: "bay khoảng 2 giờ" sits on the Atlantic route** — `scenes/c11/s01.js:767-768`.
- The chips `bay khoảng 2 giờ` (640, 330) and `đi bộ hơn một tháng` (640, 460) are drawn on the world map: the first sits on the Atlantic route, the second below it next to the "Đại Tây Dương" label.
- They are not in the Việt Nam inset, so the picture says the Atlantic takes 2 hours to fly.
- **Fix:** move both chips into the inset (x ≈ 1450–1750) beside the Hà Nội – TP. Hồ Chí Minh line.

**M4 — c10s03 b3: Caribbean islanders wear conical "straw" hats (nón lá look)** — `scenes/c10/s03.js:249` (canoe paddlers) and `:287` (`hat: i % 2 ? 'straw' : 'none'`, plus `robe`).
- To a Vietnamese 7-year-old they read as Vietnamese or East-Asian people standing on an American beach.
- **Fix:** `hat: 'none'` (or a simple headband or feather shape) and no long robe, for both groups.

**M5 — c10s01 b3: the goods-direction labels contradict the narration** — `scenes/c10/s01.js:550-551`.
- Both chips sit on the top row. `sang phía đông →` is at x 420, directly above **giấy**, but paper, silk and porcelain went **west**.
- **Fix:** one label per row, at the row's start: `← sang phía tây` on the top row (giấy, lụa, đồ sứ) and `sang phía đông →` on the bottom row (len, thủy tinh, ngựa).

**M6 — wrong dates in picture captions (facts on screen)**:
- `scenes/c10/s05.js:544` — the caption says `bản khắc năm 1800`, but the Commons file (`Voltaic pile battery.png`, Ganot) is dated **1893**. Use `tranh khắc pin Volta` (the year 1800 belongs to the pile, not the engraving).
- `scenes/c11/s01.js:203` — the caption says `tranh vẽ năm 1783`, but the print (`1783 balloonj.jpg`) is a **1786** engraving of the 1783 flight. Use `tranh khắc năm 1786`.
- The same error is in the credit: `tools/fetch_images.py` `AUTHOR_FIX["c11/montgolfier"] = "Không rõ (tranh khắc năm 1783)"` should be `1786`. Regenerate the credit row with the tool rather than hand-editing it (AGENTS rule 6).

### Minors

- **m1 c06s01 b1 + intro:** the narration says "Bụi đã lắng xuống… mặt đất xám xịt… dương xỉ mọc lại trước tiên… cả thế giới đang chờ", but a full forest of flowering trees and conifers already stands (copied from c05s06 b5 for continuity). Suggest bare or dim trunks in b1 that leaf out in b2–b3, keeping the burrow composition.
- **m2 c10s05 b5:** the speech chip shows the TTS respelling `“Ông Oát-xơn, mời ông sang đây!”` (`s05.js:639`), while the label and subtitles say "Watson". Use "Watson".
- **m3 Wright Flyer photo source:** the photo comes from the IWM scan (`…HU98267.jpg`). Commons tags it `{{PD-Scan|PD-1923}}`, which is valid, but the same page also cites the "IWM Non Commercial Licence". For a clean record, swap `CHOSEN["c11/wright_flyer"]` to the Library of Congress restored scan `File:First flight2.jpg` (PD), which is also sharper. Re-fetch with `fetch_images.py --only c11/wright_flyer --force`.
- **m4 cross-fade mush:**
  - c11s02 b2 at t ≈ 10–11: the letters room and the truce scene are double-exposed, and a giant ghost figure stands on the table.
  - c11s02 b5 at t ≈ 12–13: the round-table people are translucent over the globe and the 193-dot ring.
  - c10s03 b3 at t ≈ 10.5: a dark band shows at the right edge while the map panel leaves.
  - Fix: shorten these fades, or cut on the sentence start.
- **m5 c10s04 b4 railway map** (t ≈ 11.5, also at `--quality low`): the dashed lines end in empty parchment (only 3 town icons), so it does not read as "nối các thành phố". The end hold shows a train stub cut off at the right edge of the viaduct.
- **m6 c06s03 b3–b4:** the Smilodon stands on a flat grey slab that reads as a bench or a plank (use a rock outcrop). In b4 the painting arm is a huge black pole that runs into the subtitle band.
- **m7 props in the subtitle band:** these are not labels, but they crowd the band (AGENTS rule 29 spirit): the c06s01 b4 child silhouette (feet ≈ y 900), the c10s03 b1 sailor, the c11s04 b4 parents, and the c06s03 b4 arm.
- **m8 unused shipped images:** `c10/rocket` and `c10/factory_engraving` are in `assets/` and `credits.json` but no scene loads them. Keep them for future explores or remove them (R2's area: list the files and confirm before deleting).
- **m9 tablet image memory:** card-sized photos are stored at 1920–2400 px: `c11/saturn_v_launch` 1920×2400, `aldrin_moon`, `bootprint`, `c10/edison_bulb` 1600×2400, `tribute_giraffe` 1920×2353. c11s03 decodes about 75 MB of images. Downscale card-only photos to ~1200 px and keep `earthrise` (full frame) at 1920.
- **m10 c06s01 baked layers ≈ 50 MB** (cre-* + eo-* + shore, `scenes/c06/_lib.js` `bake`), above the 45 MB c04s03 reference. This has not been measured on a tablet. Consider baking `eo-trunks`/`eo-midb` at the drawn height only.
- **m11 narration precision** (each change needs `make_voice.py`):
  - c10s04 b4 "Rocket của ông George Stephenson": the Rocket was built by George **and his son Robert** (Robert led the design), so "của cha con ông Stephenson" is better.
  - c10s01 b4 "Marco Polo từ nước Ý": Italy did not exist yet, so use "từ thành Venice, nay thuộc nước Ý".
- **m12 dead code:** `scenes/c11/s03.js:439` draws the chip `Neil Armstrong` with `alpha * 0.0`. Remove it.
- **m13 c11s01 b5 Việt Nam inset:** the outline is crude, and Vietnamese official maps always show Hoàng Sa and Trường Sa, so a partial outline can upset Vietnamese adults. Simplest fix: two labelled dots (Hà Nội, TP. Hồ Chí Minh) joined by the flight line, with no country outline.
- **m14 c06s01 b2:** the chip "Hình vẽ không đúng tỉ lệ" undercuts a beat whose whole point is "they grew bigger". Draw the four steps to a rough scale (the mouse can be magnified in an inset) and drop the chip.
- **m15 c10s01 b1 map:** the mountain icons overlap the "Núi cao" and "Sa mạc" labels, so they read "…i cao".

## 3. Child safety (age 7) — beat by beat

### c10s02 — Lâu đài và hiệp sĩ (storyboard §7.1)

| Beat | Shown | Forbidden items | SFX | Tick |
|---|---|---|---|---|
| b1 castle | castle, moat, drawbridge, plain pennants, Bodiam photo card | none: no archers or defenders, no coats of arms | `thud` (bridge), `chime` | ✅ castle empty of fighters |
| b2 castle life | hall, kitchen, stable, smithy, well, chapel, toilet chute "tõm!" | none: no dungeon, prisoners or carcasses | `fire` (hearth), `pop` + `splash`, `chirp` | ✅ gentle humour |
| b3 armour | squire dresses the knight piece by piece, Met armour, scale vs child, knight mounts alone | none: no drawn swords, no dents | `pop` ×5, `chime`, `whoosh`, `thud`, `sparkle`; no `impact` | ✅ wow hedged "thường … khoảng 7 tuổi" |
| b4 tournament | festival, tents, crowd, ring-tilting, quintain, confetti | **lance line crosses the crowd; tip over the herald at t ≈ 14** | `chime`, small `thud` hooves | ❌ **B1** |
| b5 trebuchet | machine, stone hits an empty wall, blocks tumble, "tường vẫn vững!", then tourists and a waving child | none: 0 people in the siege part at t = 3, 6, 9, 14; no fire, no broken houses | `whoosh`, `impact` + `rumble` on the wall only, `wind`, `chirp` | ✅ |

### c11s02 — Hai cuộc thế chiến (storyboard §7.2) — **passes every row**

| Beat | Shown | Forbidden items | SFX | Tick |
|---|---|---|---|---|
| b1 two sides | neutral sand and slate blocks, thin links, title card "Thế chiến thứ nhất 1914 – 1918", candle | none: no names, flags, leaders, red, arrows | `wind`, soft `chime` | ✅ no side good or bad (mixed `SIDE` pattern) |
| b2 leaving & truce | steam train, distant capped silhouettes walking away (no weapons, no helmets), waving mother and child, letter across a block map, lamp-lit reading, Christmas trees and lanterns, two groups meet, music notes | none: no rifles, trenches, wire, wounded; no football claim | `wind`, soft `whoosh`, `chime`, `sparkle` | ✅ wow hedged "ở nhiều nơi" |
| b3 1918 → WWII | bell tower and hugs, "khoảng 20 năm sau", map darkens with the WWII card, child on a train waving, dark city with one candle | none: no bombs, planes, searchlights, ruins, numbers | `chime` bells, `wind` | ✅ allowed sentence exactly once (test-pinned) |
| b4 peace 1945 | bells, light string, returning silhouettes hugging, child on a shoulder, cheering, pastel confetti, white dove | none: no flags, parades with weapons, defeated people | `chime` ×3, `sparkle`, `chirp` | ✅ joyful, not triumphant |
| b5 why remember | plain globe + olive branch (no UN emblem), round table of many colours with "…" bubbles, "1945: Liên Hợp Quốc", "ngày nay: 193 nước", flower and candle on a plain stone with the dove, two children talking, Moon teaser | none: no emblem, names, graves, poppies | `chime`, `sparkle`, `chirp` | ✅ ends on "talk instead of fight" plus a hopeful teaser |

The code's palette has no red (`#a86a7a` muted rose is the warmest clothing colour), no `g.shake`, no flash, `images: {}`, and only the SFX names `chime`, `wind`, `whoosh`, `sparkle` and `chirp` (`scenes/c11/s02.js` 672–686).

Other war or conflict content in c06, c10 and c11:
- c06s03 shows no hunting (walking sticks only).
- c10s03 b5 says "Ma-gien-lăng đã mất dọc đường" with no detail.
- There is no modern Vietnamese political history anywhere; Hà Nội and TP. HCM appear only as flight endpoints.

## 4. Content review

**Facts vs storyboard §5 guard-rails: all pinned facts hold.** Checked:
- **Chapter 6:** mammals lived beside dinosaurs ("sống cạnh khủng long từ lâu"); size growth hedged; Eohippus 4 toes front, fox-sized, soft leaves; Gastornis ~2 m with the diet hedged.
- **Whales:** Pakicetus ~50 Myr and dog-sized; Ambulocetus ~49 Myr, 3 m; Basilosaurus 15–18 m with tiny legs; hippo = closest living relative; whales are not fish; no "phun nước".
- **Ice age:** 3 km ice; sea level drop; mammoth 3 m, tusks ~4 m, hedged; ground sloth and Smilodon in the Americas only, after a map change; Smilodon "không phải hổ thật"; Wrangel ~4.000 years ago, after the pyramids.
- **Silk Road and voyages:** Silk Road ~2.000 years ago, a network, > 6.000 km, named ~150 years ago; humps store fat; Marco Polo hedged, no Kublai; Trịnh Hòa hedged; Columbus thought he was in Asia, and people already lived there; no "chứng minh Trái Đất tròn"; Elcano 1522.
- **Inventions:** Watt "không phát minh ra"; the Rocket "nổi tiếng" (not "first"); Franklin "người ta kể rằng" plus the do-not-try warning; Volta 1800; Edison "cùng đội", with Davy and Swan named; Bell "một trong những người".
- **Chapter 11:** Wright 17/12/1903, 12 s, ~37 m, Wilbur "gần một phút"; 1919 Atlantic; Sputnik 1957, 96 min; Gagarin 1961, no Laika; Saturn V ~110 m, 16/7; landing 20/7; the Collins role; Earthrise = Apollo 8, 1968.
- **Computers and closing:** ENIAC "một trong những", 27 t, six women; WWW 1989 free for everyone; "hàng triệu lần"; online-safety line; the c11s04 b5 recap repeats "13,8 tỷ năm … Không gian giãn ra" (no "nổ tung").

Only m11 (Stephenson, Venice) and the caption dates (M6) are off.

**Text ↔ visuals:** good in most beats. The mismatches are M1, M2, M3, M5, M6, m1, m2 and m5.

**Respellings:** all `say` forms follow the storyboard §5 list, and the subtitles use the Vietnamese forms (Cô-lôm-bô, Ma-gien-lăng, En-ca-nô) as specified. The only on-screen slip is m2 (Oát-xơn). Nobody has listened to the audio yet.

**Continuity:**
- c05s06 b5 → c06s01 b1 has the same burrow and forest composition.
- c06s03 b5 → chapter 7 teaser ("Chương 7 · Tổ tiên loài người", chapter not built; the end card offers "Về chương"; this is storyboard Q4's default).
- c10s01 b1 opens with a bridge line and does not say "như em đã thấy".
- c10s05 b5 "bay như chim!" → c11s01 b1 birds and dreamers.
- c11s01 → s02 → s03 → s04 teasers chain correctly.
- c11s04 b5 closes the app on "Chương tiếp theo: của em!".
- The player has no cross-chapter "next" button (`nextSceneId` stays inside a chapter), which is unchanged behaviour.

**Storyboard deviations reported by the builders:** all acceptable. The hippo, the jumbo jet and the Rocket are drawn in code; the knights hold walking sticks, not spears; the ring-tilting game is kept; the 1927 crossing is omitted.

## 5. Licences (verified live on Commons wikitext, not only `credits.json`)

All 36 new files carry an allowed template, and the `credits.json` licence matches the Commons LicenseShortName for every file.

| Licence | Files |
|---|---|
| `{{self\|GFDL\|cc-by-3.0}}` (credited as CC BY 3.0) | c06/ambulocetus, c06/pakicetus, c06/rodhocetus |
| `cc-by-sa-3.0` | c06/basilosaurus, c06/smilodon |
| `cc-by-sa-4.0` | c06/early_primate, c06/eohippus, c06/woolly_rhino, c10/bactrian_camel, c10/castle_photo |
| `cc-by-4.0` | c06/gastornis, c10/silkworm |
| `cc-by-2.0` + `FlickreviewR passed` | c06/woolly_mammoth (photo of a museum model; Canadian freedom of panorama noted on the page) |
| `Cc-by-sa-2.0-fr` (`self\|CeCILL\|…`) | c11/first_web_server |
| CC0 (`cc-zero` / `Cc-zero`) | c10/armour (Met), c10/bell_telephone, c10/edison_bulb (Daderot) |
| PD-USGov-NOAA / -NASA / -Military-Army / -Military-Air Force | c06/blue_whale; c11/aldrin_moon, bootprint, earthrise, saturn_v_launch; c11/eniac; c11/sputnik |
| PD-old-100 / PD-old / PD-Art / PD-1923 / PD-US / PD-UK-unknown | c10/catalan_atlas, rocket, tribute_giraffe, victoria_ship, volta_pile, watt_engine, factory_engraving, marco_polo; c11/leonardo_sketch, montgolfier |
| `PD-user\|ДиБгд\|ru` | c06/megatherium |
| `PD-Scan\|PD-1923` | c11/wright_flyer (IWM scan; see m3) |

Two credit-text notes:
- c11/montgolfier is dated 1786, not 1783 (M6).
- c06/eohippus is "Sifrhippus grangeri / Hyracotherium grangeri" by Juandertal: a dawn-horse of the Eohippus group, so the label "ngựa bình minh" is fine.

## 6. Code and contract

- Scene contract holds: ids, beat ids and counts equal the narration (smoke checks them). Every new module has a header docstring. There is no cross-chapter import; the c11 `_lib.js` helpers copied from c05 are marked as copies.
- `render` is pure: no `Math.random`, `Date` or DOM access. `S` is written only in `init`; c11s04 uses `getImageData` on its own layer, in `init` only, which is fine.
- Labels: a grep for chips and labels anchored at a y of 860 or more found only computed positions that resolve to y ≤ ~840. The stills with `--subs` confirm it: no key label sits under the subtitle box. Props in the band are listed under m7.
- Perf: the heavy beats look right at `--quality low`. The memory notes are m9 and m10.

## 7. Problems in other agents' areas (for R7 / R8)

- **R2** (`tools/fetch_images.py`): fix the M6 credit (`AUTHOR_FIX` montgolfier 1786), optionally do the m3 swap, and decide m8 (unused `rocket` and `factory_engraving`).
- **R2** (MAINTAINERS): R2 asked for MAINTAINERS §5 to document the new `cutout.py` PLAN keys `hints`, `seeds`, `min_part` and `AUTHOR_FIX`. That is R7's doc task.
- **R1:** the m11 wording needs `make_voice.py --chapter c10`.
- **Housekeeping:** stale stills that the builders could not delete remain in `.shots/` (c10, c11, `s1b`, `s3*`, `s4*`, `fin*`, `low_*`). This review wrote no stills into the project; all of its stills are in the session scratchpad.

## 8. Not verified

- Audio by ear (58 new mp3 files and their respellings).
- A real tablet: memory, touch, and the frame rate in c06s01, c11s03 and c11s04 b5.
- Explore rings for these scenes, which are a later iteration.
