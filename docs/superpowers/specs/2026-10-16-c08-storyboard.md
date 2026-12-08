# Storyboard: chapter 8 "Văn minh cổ đại" in three.js with the new people (c08s01–c08s05) (2026-10-16)

Contract for the **narration writer** (`content/narration/c08.json` + `tests/test_narration.py`), the
**image fetcher** (`tools/fetch_images.py` / `tools/cutout.py` PLAN rows → `assets/img/c08/`, `assets/credits.json`),
the **scene builders** (`scenes/c08/s01.js` … `s05.js`, chapter helpers `scenes/c08/_lib.js` on top of the
`js/fx3d/` kit incl. `characters.js`) and the **reviewer**.
Format and 3D look follow the [c09 storyboard](2026-10-15-iter5-c09-storyboard.md) and the
[c07 storyboard](2026-10-15-iter6-c07-storyboard.md) · rules A, B, C, D: [iteration-5 design](2026-10-15-iter5-recap-hints-3d-design.md)
· kit and recipe: MAINTAINERS §10 · child-safety war rules: [iteration-4 design](2026-10-13-iter4-c06-c10-c11-design.md)
+ AGENTS rules 14, 35–38, 42 · people: user decision 2026-10-16 "A+B" (§0.1 below).

Counts: **5 scenes · 30 beats** (each scene = 5 story beats + 1 recap) · **5 wow-facts** (one per scene) ·
**21 required images** + 1 reused cut-out (`c10/bactrian_camel`) + up to 12 optional ★ (§5). Registry (`js/content/chapters.js`) already lists
`c08: ['c08s01' … 'c08s05']`, era "12.000 năm trước", **and is already `enabled: true`** although no scene module
or narration exists yet (see §8 Q7).

Audience: a young child (rule C — never write an age anywhere).

One continuous idea for the child: **when the ice melted, people learnt to grow food and live in villages;
villages became cities, and people invented writing, the wheel, huge buildings, games, theatres, roads and
walls — many of them still stand today.**

Neighbours: **c07s05** recap ends "Khoảng 12.000 năm trước băng tan, người ta bắt đầu trồng cây, dựng làng.
Chuyện gì sẽ đến nhỉ?" → c08s01 b1 answers it. **c09s01** b1 opens "Bây giờ hành trình của ta trở về đất Việt.
Khoảng 2.700 năm trước…" → c08s05's recap teaser points there (§7).

---

## 0. Conventions used below

Everything in c09 §0 and c07 §0 holds (fixed ids `b1..b6`; "(N s)" = target length, builder sets `duration` =
mp3 length rounded up and cues to sentence starts ≈ 0,27 s per word; `render3d` pure in `(b, t)`; narration
talks to "em", 25–62 words per beat, sentences ≤ 20 words, digits in `text`, words in `say`, exactly one
`Em có biết không?` per scene (**★WOW**), never in the recap; "Narration intent" is NOT final text; rule A
hints ≤ 7 words, shown BEFORE the beat, hotspot y ≤ ~800; rule B recap b6 = `recap: { title: 'Tóm tắt' }`,
hint "Xem lại cả chương nhỏ", hotspot (960, 420), 2–3 summary sentences + 1 conclusion + teaser ending `?`/`!`,
b5 never ends on a question or teaser; every readable label/chip/prop at y ≤ ~850; SFX engine names only:
`boom rumble whoosh sparkle chime pop hum thud roar screech chirp splash water wind fire impact`).
No `boom`, `roar`, `screech` in this chapter; `rumble` only for a flood or a rolling cart (vol ≤ 0.2);
`impact` only on stone/wood work (vol ≤ 0.25).

**3D look.** Same "documentary at night" grammar (kit `atmosphere`/`applyAtmosphere` presets, FogExp2 haze,
warm key + cool hemi, glow sprites, flat-shaded low-poly terrain/buildings, canvas textures). Stop-motion
(`K.step(t, 12)`) for crafts: wedges appearing in clay, seeds dropping, bricks/blocks placed, beacon smoke
puffs, sleds advancing; camera, light, water, fog, crowd walking (glTF clips) are smooth.

### 0.1 People rule "A+B" (user decision 2026-10-16) — applies to EVERY beat below

No boxy figures, no flat stick/silhouette people (`K.personSprite`, `K.figureSprite`, c07 `BODY` silhouettes)
anywhere in c08. Two sources, both from `js/fx3d/characters.js` (sample: `scenes/_demo/c08_people.js`,
picture `docs/samples/2026-10-16-c08-people-compare.png`):

- **A = glTF** (`K.preloadCharacters` at module top level → `K.gltfCharacter`): the 4 CC0 Quaternius models in
  `assets/models/quaternius-uac/` (`Kimono_Male`, `Worker_Male`, `Casual_Male`, `Casual2_Female`), recoloured per
  era through `colors` (material names seen in the demo: `Clothes`, `Band`, `Skin`, `Hat`, `Shirt`, `Pants`,
  `Belt`, `Hair`) and `hide` (`Hat` always hidden before c08s05 b5). Used for **crowds and stock motions**
  with the pack's own clips: `Idle` (stand, watch), `Walk`, `Run`, `Victory` (cheer/wave, arms up), `PickUp`
  (gather, lift a tablet/seed), `Walk_Carry` / `Run_Carry` (carry a basket, sack, brick, jar), `SitDown` held
  at its end (audience, pupils), `StandUp`, `Jump` (a child's happy hop). Pass the clip with `o.clip` when the
  pose table maps differently (e.g. `PickUp`). **Never** `Punch`, `SwordSlash`, `Shoot_OneHanded`, `Death`,
  `RecieveHit`, `Defeat`, `Roll` (rule 42 + kit header).
- **B = rounded procedural** (`K.makeRoundPerson`): for **era-specific actions the clips lack** and for every
  close-up where a hand tool matters. Kit poses: `hoe`, `pull` (rope), `sit` (`seat` = seat height), `carry`
  (basket on head), `wave`, `walk`, `stand`. **New chapter-private poses** (in `scenes/c08/_lib.js`, built on
  `C.userData.J` = `{body, hips, waist, head, legs[{hip, knee}], arms[{sh, el, hand}], P, s}`; call
  `K.poseCharacter(C, 'stand', t)` first so every joint is reset, then set the extra rotations — pure in `t`):
  `reap` (bend, sickle hand sweeps low through stalks), `sow` (walk + throwing arm arc), `grind` (kneel at a
  saddle quern, both hands push-pull), `write` (seated, stylus/brush hand taps or strokes), `read` (holds a
  tablet/scroll at chest, head tilts), `row` (seated, both arms draw an oar), `ride` (astride: hips at saddle
  height, legs out-and-down, hands forward on reins), `pole` (yoke across shoulders, two baskets, walking),
  `tamp` (both hands raise a vertical wooden rammer and drop it on earth), `pour` (tilt a jar in front),
  `chisel` (mallet hand taps a chisel held on stone), `lift` (= `pull` with arms raised, for crane ropes),
  `act` (big friendly arm gestures for actors). Promote to the kit only with the engine owner (rule 40:
  header + `Fx3dKitTest` + MAINTAINERS + `D:/output/threejs-kit/` together).
- **Everyone stands or sits ON a surface:** feet y = the same pure height function the terrain/floor uses
  (`hf(x, z)` in `_lib.js`, or the deck/step/roof height); seated people use `seat` = real seat height (stone
  tier, bench, cart board, saddle). Riders and people on moving supports (boats, carts, sleds) are children of
  the SET group and placed each frame in `render3d` (MAINTAINERS "Seating and supports").
- **Budget:** glTF person ≈ 4–6 draw calls, rounded person ≈ 30. Per shot: **≤ 4 rounded (B) people** in
  frame, **≤ 16 glTF (A)** people; anything farther than ~60 m from the camera is a "far crowd" = one
  instanced rounded crowd helper in `_lib.js` (2 `InstancedMesh`: capsule body in era colour + sphere head,
  gentle stepped bob) — rounded, never boxy, never a flat sprite. Total ≤ ~150 draw calls.
- **Era recolour (A and B share the palette of their scene):** s01 undyed hide/wool browns `#8a6a48`
  `#b49a72`, skin `#b07a50`; s02 fleecy wool skirts cream `#e8dcc0` + brown `#8a6038`, bare shaven heads or dark
  hair, skin `#a8714a`; s03 white linen kilts `#eee4cc`/`#e2d4b0`, head cloths, ochre band `#c8902a`, skin
  `#9a6038`/`#b5774a` (as the demo); s04 Greek tunics white/ochre/teal `#f0ead8` `#c89a4a` `#5a8a8a`, Roman
  tunics `#b0583a` with brown cloaks; s05 Qin dark robes `#2e2a2a`/`#4a3a2a`, Ming blue-grey `#4a5a6a`, b5 tourists
  = the models' ORIGINAL modern colours (the only place modern clothes are correct).
- **Faces:** A models keep their friendly chibi faces (approved sample); B people have the kit's simple eyes.
  No real person is portrayed (no Khufu, Tần Thủy Hoàng, Champollion faces): kings/famous people are only
  NAMED, or shown as a real artefact photo (§5), or as a small rounded figure seen from behind/afar.
- **Hands hold tools only:** sickle, digging stick, hoe, basket, seed bag, quern stone, stylus, reed brush,
  tablet, scroll, rope, oar, water jar, mallet + chisel, rammer, yoke, flag, lantern, mask, olive wreath,
  torch for a beacon (beacon keepers only, fire never near a person's body). No weapon of any kind (rule 42).

### 0.2 Animals (rule D)

Real licence-safe cut-outs as billboards (`K.cutout` + `K.poseCutout`, `bindImages` in `init`) where §5 has one:
wild goat (s01), Bactrian camel (s05, REUSE `c10/bactrian_camel`, read-only). Everything else is simple
**rounded 3D** in `_lib.js` (capsule body, sphere head, cone horns/ears, four capsule legs, stepped walk):
domestic goats and sheep, a dog, oxen/cattle, donkeys/onagers, horses. No animal is hurt, butchered, hunted,
chased, or shown dead; herding is calm walking.

---

## 1. Chapter 8 — Văn minh cổ đại (c08)

Chapter era (registry): "12.000 năm trước".

### c08s01 — Nông nghiệp · era "Khoảng 12.000 đến 9.000 năm trước" · ambient `wind` (vol 0.12)

**Sets (each a Group at a far anchor, one visible per beat):** (1) **Fertile Crescent hills** at a soft spring
morning: rolling green-gold terrain (`hillsHF`), park woodland of oaks and pistachio trees (instanced `forest`,
round crowns), a stream (kit water), stands of **wild wheat** (instanced stalks, 3 heights; ears gold), a
small seasonal camp of round huts (low stone ring + brush dome); (2) the same hillside a few "years" later: a
small tilled plot beside the huts, a saddle quern by a door, a flat hearth stone; (3) **goat valley**: rocky
slope with wild goats (cut-out) → a stone-walled pen near the huts with rounded domestic goats/sheep and a dog;
(4) **early town** at warm late light: a dense honeycomb of flat-roofed mud-brick houses with **no doors in the
walls**, square roof hatches with wooden ladders, roofs as walkways (Çatalhöyük look; hedge "theo các nhà khảo
cổ"), plus a far round stone tower on a small mound (Jericho look) on the horizon; (5) **relief globe/map tile**
(copy the c09s03 b1 relief-map idea or the c07s05 globe into `_lib.js`, rule 22) with glowing "farming hearths";
(6) **Yangtze rice marsh** at dawn: flooded fields with rice tiles (copy the c09s01 paddy instancing into
`_lib.js` with a "copied from scenes/c09/s01.js" comment) and reed huts on low stilts.

- **Intro (b = -1):** the last snow patches melt on a hilltop in pre-dawn blue; drips sparkle (glow sprites);
  camera high, drifting. 2D: era plate. Hint for b1 **"Xem băng tan, đồi cỏ xanh"**, hotspot (960, 520) on the
  melting hilltop.
- **b1 (18 s) — Băng tan, đất ấm lên.** Time-lapse in one smooth move: snow patches shrink, the hills green up,
  the sky warms from blue to gold (palette `ice-age` → `golden`, fog thins). Camera glides down to the wild-wheat
  slope by the stream. **People:** A — a family of 5 walks in from the woodland (`Walk`, two carrying baskets
  `Walk_Carry`, the `Casual2_Female` child scaled to 1,12 m skipping with `Jump` twice); A — two gather ears
  (`PickUp`, looping, phase-shifted); B — one adult close to camera `reap`s with a **flint sickle** (wooden
  handle, row of small grey flint teeth), ears falling into a basket (stepped). Real image: `c08/flint_sickle`
  framed "ảnh thật" card (x ≈ 1500, y ≈ 360) from t ≈ 10 for 4 s, caption "liềm đá lửa (bảo tàng)"; 2D map chip
  top-left "vùng Lưỡi liềm Màu mỡ (Tây Á)" (small inset map of the crescent glowing, drawn in code).
  Narration intent: answer c07 — about 12.000 years ago the long ice age ended and the Earth grew warmer; in the
  hills of West Asia, in a curved band of land people call the "Fertile Crescent", wild wheat and barley grew
  everywhere; people gathered the grains with stone sickles.
  SFX `wind` (dur 3, vol 0.12) 0.3, `water` (dur 2, vol 0.1) 3.0 (melt), `chirp` (vol 0.25) 6.0, `sparkle` (vol
  0.2) 9.5 (card), `pop` ×3 (vol 0.2, pitch 1.3) 12.0–13.0 (ears in basket). **Hint (before b2): "Bấm để thấy gieo
  hạt lúa mì"** (7 words), hotspot (760, 600) on the bare earth beside the huts.
- **b2 (18 s) — Gieo hạt, chờ mùa.** Set 2. **People:** B — one adult `sow`s along a furrow (seeds = tiny
  instanced dots arcing and landing, stepped); B — a second turns the soil with a digging stick (`hoe` pose,
  stick prop); A — the child stands at the edge of the plot (`Idle`) and cheers (`Victory`, small amount) when
  the sprouts appear. Time-lapse (smooth sun arcs ×3, stepped growth):
  sprouts → green field → golden field. Then close-up: B — a woman kneels at a **saddle quern** (`grind`), flour
  piles up (stepped), and flat bread bakes on a hot flat stone by the hearth (small fire sprites, nobody's hand
  in the fire). Real images: `c08/einkorn_wheat` (ear close-up) as card at t ≈ 5 with caption "lúa mì một hạt
  (einkorn) — một trong những cây trồng đầu tiên"; `c08/saddle_quern` at t ≈ 13 "cối đá mài hạt".
  Narration intent: people noticed that seeds dropped near home grew again; they kept the best seeds, sowed
  them, waited for the season, and harvested; then they ground the grain into flour and baked flat bread.
  Farming means you can stay in one place (hedge "các nhà khảo cổ cho rằng" for "first").
  SFX `wind` (dur 2, vol 0.1) 0.3, `pop` ×4 (vol 0.15, pitch 1.5) 2.0–3.5 (seeds), `sparkle` (vol 0.2) 7.0
  (sprouts), `chirp` 9.0, `thud` small (vol 0.15, pitch 1.3) ×4 at 12.0–14.0 (grinding), `fire` (dur 3, vol
  0.1) 15.0. **Hint (before b3): "Xem dê rừng thành dê nhà"** (6), hotspot (1300, 420) on the rocky slope above
  the field.
- **b3 (18 s) — Dê, cừu và bò.** Set 3. Wild goats (`c08/wild_goat` cut-out, 3–4 billboards, stepped walk) on
  the rocks; camera pans down: over three stepped "generations" (2D chip "nhiều, nhiều năm…") the goats near
  the huts become calmer rounded domestic goats and sheep inside a stone pen; a rounded dog trots beside a
  child. **People:** A — the child (`Walk`) leads two goats with a short rope (rope = thin tube between hand
  and goat collar, no tension); B — an adult `carry`s a basket of fodder on the head into the pen; A — two
  adults stand chatting at the pen (`Idle`). Callback chip "nhớ bò rừng trong tranh hang động không?" next to a
  rounded aurochs-shaped ox that walks in last, calm (cattle came from wild aurochs; hedge).
  Narration intent: people also tamed animals: wild goats and sheep became farm animals that gave milk and
  wool; later wild oxen (the aurochs of the cave paintings) became cattle; the dog had already been people's
  friend for a long time (hedge "từ trước đó nữa"). Never meat, never slaughter.
  SFX `chirp` (vol 0.2) 0.5, `thud` small (vol 0.12, pitch 1.5) ×4 at 2.0–3.5 (hooves), `chime` (vol 0.25) 7.0
  (generations chip), `pop` (vol 0.2) 10.5 (dog), `hum` (vol 0.1, dur 2) 14.0. **Hint (before b4): "Xem ngôi
  làng có cửa trên mái"** (7), hotspot (1450, 380) on the warm glow of roofs far down the valley.
- **b4 (20 s) — Những ngôi làng đầu tiên.** Set 4, late afternoon. Camera flies over the honeycomb town, then
  lands on a roof. **People:** A — 6–10 people walk ON the roofs (`Walk`, feet on the roof height), two sit on
  a roof edge (`SitDown` held, seat = parapet), one carries a jar (`Walk_Carry`); B — a person climbs DOWN a
  ladder through a roof hatch (chapter pose: `walk` legs with hands on rungs, stepped 3 frames per rung, body
  moves down the ladder; never floating); B — a woman shapes a clay pot on a roof (seated, `grind`-like hands).
  The far tower (Jericho look) gets a pin "tháp đá Giê-ri-cô · khoảng 10.000 năm". Real images:
  `c08/catalhoyuk_reconstruction` (outdoor reconstruction of the houses) card at t ≈ 4 with caption "nhà dựng
  lại theo Cha-tan Hơ-yúc (Thổ Nhĩ Kỳ)"; `c08/jericho_tower` card at t ≈ 15. **★WOW**: "Em có biết không? Ở làng
  Cha-tan Hơ-yúc, khoảng 9.000 năm trước, nhà sát vách nhau và không có cửa. Người ta trèo lên mái rồi leo thang
  xuống nhà!" Narration intent: with fields and animals, people built houses that stayed; villages grew into
  the first towns; Giê-ri-cô had a stone tower about 10.000 years ago (hedge "một trong những…").
  SFX `wind` (dur 2, vol 0.1) 0.3, `whoosh` (soft) 2.0 (fly-over), `thud` small (vol 0.12) ×3 at 7.0–8.0
  (ladder), `chime` 11.0 (wow), `sparkle` (vol 0.2) 15.0 (tower card), `chirp` (vol 0.15) 17.0. **Hint (before b5):
  "Xem cây lúa ở châu Á"** (6), hotspot (960, 300) on the sunset sky (the globe will rise there).
- **b5 (18 s) — Nhiều nơi cùng biết trồng trọt.** Set 5: the globe/map tile turns; small warm glows bloom one
  by one with an icon chip each (stepped, 1 per 1,5 s): West Asia "lúa mì, lúa mạch", China north "kê",
  **Yangtze "lúa gạo"** (bigger glow), Mexico "ngô", Andes "khoai tây", New Guinea "khoai môn, chuối". Then a
  smooth dive into set 6 at dawn: flooded rice fields, mist. **People:** B — two people bend to plant rice
  seedlings in rows (chapter pose: `reap` variant with a seedling bundle, stepped rows appear); A — a child walks
  along the dyke carrying a basket (`Walk_Carry`). Real image: `c08/hemudu_rice_bowl` card at t ≈ 12, caption
  "bát gốm có hạt lúa · Hà Mỗ Độ (Trung Quốc) · khoảng 7.000 năm". Narration intent: farming did not start in
  one place only — people in many lands learnt it on their own; in East Asia, along a great river in China,
  people grew rice about 9.000 years ago (hedge); much later rice also came to the land of Việt Nam, and we
  will meet the rice fields again in chapter 9. Calm ending on the misty paddy, NOT the teaser.
  SFX `hum` (vol 0.1, dur 3) 0.5, `sparkle` (vol 0.18) ×6 at 2.0–9.5 (glows), `whoosh` (soft) 10.0 (dive),
  `water` (dur 3, vol 0.12) 11.0, `chirp` (vol 0.2) 14.0. **Hint (before b6): "Xem lại cả chương nhỏ"**,
  hotspot (960, 420).
- **b6 (20 s) — Tóm tắt** · `recap: { title: 'Tóm tắt' }`, `recap.at: { 0: 13, 1: 9, 2: 12, 3: 8, 4: 15 }`.
  5 cards + "Tiếp theo: Chữ viết Lưỡng Hà". Cards: b1 (gatherers with sickle) "Băng tan, lúa mì dại" · b2
  (golden field + quern) "Gieo hạt, gặt lúa" · b3 (pen with goats, child, dog) "Nuôi dê, cừu, bò" · b4 (roof
  ladders) "Làng đầu tiên" · b5 (rice paddy) "Cây lúa ở châu Á". Lighting: b1+b2 → sentence 1, b3+b4 → sentence
  2, b5 → sentence 3. Narration intent: (1) When the ice melted, people learnt to sow seeds and harvest. (2) They
  tamed goats, sheep and cattle and built the first villages. (3) In many places, rice too, people grew their
  own food. Comment: "Vậy là con người không phải đi mãi để tìm thức ăn nữa." Teaser: villages grew into big
  cities, and people had so many things to remember — "Họ làm cách nào để nhớ hết nhỉ?"
  SFX `chime` ×5 (vol 0.3), `whoosh` (soft) at the plate.

### c08s02 — Chữ viết Lưỡng Hà · era "Khoảng 6.000 đến 5.000 năm trước" · ambient `water` (vol 0.1)

**Sets:** (1) **Two-rivers map → plain**: a relief tile of today's Iraq region with two shining rivers
(Ti-gơ-rơ, Ơ-phơ-rát) flowing to the gulf, then a low plain with green canal-fed fields, date palms
(instanced, kit `tree` palm variant or a chapter palm), reed houses with arched roofs, and a walled mud-brick
city on a mound with a **temple on a high stepped platform** (Uruk/Ur look; hedge "đền trên nền cao"); (2)
**storeroom / counting room**: mud-brick room, sacks of barley, a sheep pen outside the door, clay tokens on a
mat; (3) **scribe school** ("nhà tấm bảng"): benches along a wall, a lamp (point light), wet-clay tub, close-up
rig for one tablet (canvas texture drawn in steps); (4) **potter's yard + street**: a slow potter's wheel, then
a solid three-plank cart wheel, a cart pulled by two rounded donkeys/onagers on a dusty street; (5) **tablet
archive at evening**: shelves/jars of tablets, a window with the sunset over the ziggurat.

- **Intro (b = -1):** high above a dusty haze; two thin silver river lines glint far below. 2D: era plate.
  Hint for b1 **"Bấm để bay tới hai dòng sông"** (7), hotspot (960, 560) on the river glint.
- **b1 (18 s) — Giữa hai dòng sông.** Camera descends over the relief tile (2D labels "sông Ti-gơ-rơ",
  "sông Ơ-phơ-rát", "Lưỡng Hà" = big chip "vùng đất giữa hai dòng sông", small "nay thuộc I-rắc") into the plain
  (smooth). Water flows along canals (scrolling texture) into fields. **People:** B — two farmers dig a canal
  bank with hoes (`hoe`); A — a line of 8 people walks into the city gate carrying baskets and jars
  (`Walk_Carry`, `Walk`); A — 4 far people on the temple stairs (`Walk`); far crowd (instanced) in the streets.
  Camera ends on the city with the high temple. Optional ★ `c08/ziggurat_ur` card at t ≈ 13 "đền tháp ở Ua (đã
  được tu sửa)". Narration intent: between two big rivers people dug canals to bring water to their fields;
  farms fed many people and villages grew into the first big cities, like U-rúc, with tall temples; this land
  is called Lưỡng Hà (hedge "một trong những thành phố đầu tiên").
  SFX `water` (dur 3, vol 0.12) 0.5, `whoosh` (soft) 2.0 (descent), `thud` small (vol 0.12) ×3 at 6.0–7.0
  (hoes), `chirp` (vol 0.2) 9.0, `chime` (vol 0.25) 13.0. **Hint (before b2): "Xem người xưa đếm bằng đất sét"**
  (7), hotspot (1100, 560) on the city gate (the storeroom is inside).
- **b2 (18 s) — Đếm bằng đất sét.** Set 2. **People:** A — a herder brings 5 rounded sheep to the door
  (`Walk`); A — two workers carry barley sacks in (`Walk_Carry`), set them down (`PickUp` reversed by clip time);
  B — the storekeeper sits on a low stool (`sit`, seat 0.35) and for each sack drops a little clay **token**
  into a bowl (stepped), then presses marks into a flat clay pad with a stick (`write`): a picture of an ear of
  barley + round dents for numbers (canvas texture, mark by mark at 12 fps). 2D chips: "thẻ đếm bằng đất sét",
  "hình bông lúa = lúa mạch", "dấu tròn = số lượng". Real image (required) `c08/proto_cuneiform`: card at
  t ≈ 12, caption "tấm đất sét ghi số, U-rúc · khoảng 5.000 năm". Narration intent: in the big city the
  storehouse got lots of barley and sheep; to remember how many, people first used small clay tokens, then
  pressed little pictures and number marks into soft clay (hedge "các nhà khảo cổ cho rằng chữ viết bắt đầu từ
  việc đếm").
  SFX `chirp` (vol 0.15) 0.3, `thud` small (vol 0.12) ×2 at 3.0/4.0 (sacks), `pop` ×5 (vol 0.15, pitch 1.4)
  6.0–8.0 (tokens), `pop` ×4 (vol 0.12, pitch 1.1) 9.0–10.5 (marks), `chime` 12.0 (card). **Hint (before b3):
  "Xem cây bút sậy viết chữ"** (6), hotspot (960, 520) on the clay pad.
- **b3 (20 s) — Chữ hình nêm.** Set 3 (lamp-lit school). Close-up rig: a hand-sized **reed stylus** (cut
  triangular tip) presses into wet clay: each press leaves a **wedge** (stepped); the barley picture morphs in 3
  stepped frames into a cluster of wedges (2D chips "hình vẽ" → "nét hình nêm"). Camera pulls back to the school.
  **People:** B — the teacher `read`s a tablet aloud, then shows a stylus (`write` in the air, small amount);
  A — 4 pupils sit on benches (`SitDown` held, seat 0.45) with tablets on their knees; one A pupil stands up
  (`StandUp`) and shows a tablet (B-made tablet prop attached to the hand) — the teacher nods (head rotation).
  Real image (required) `c08/school_tablet` (school exercise tablet, The Met, CC0): card at t ≈ 14, caption
  "bài tập của học trò trên đất sét (bảo tàng)" (no date on the card; see §3). Narration intent: people wrote
  with a sharp reed on wet clay; each mark looks like a little wedge, so we call it chữ hình nêm (cuneiform);
  children went to scribe schools and copied signs again and again, like em practising letters; the clay was
  dried hard in the sun.
  SFX `hum` (vol 0.1, dur 3) 0.3, `pop` ×6 (vol 0.12, pitch 1.2→1.5) 1.5–4.5 (wedges), `whoosh` (soft) 7.0
  (pull back), `chirp` (vol 0.12) 10.0, `chime` (vol 0.25) 14.0 (card). **Hint (before b4): "Bấm để thấy bánh
  xe lăn"** (6), hotspot (1500, 620) on the doorway (the street is outside).
- **b4 (18 s) — Bánh xe.** Set 4. **People:** B — a potter sits (`sit`, seat 0.3) at a slow turning wheel and
  shapes a pot (`grind`-like hands, pot grows stepped); then a smooth cut to the street: B — a carter sits on
  the cart board (`sit`, seat = board height, placed each frame with the cart) holding reins; two rounded
  donkeys pull a cart on **solid three-plank wheels** (wheels rotate with distance = pure function of t);
  A — three people walk beside (`Walk`), a child runs alongside and waves (`Run`, then `Victory`). 2D chip
  "bánh xe làm gốm" → "bánh xe kéo hàng". Real image (required) `c08/ljubljana_wheel`: card at t ≈ 12, caption
  "bánh xe gỗ cổ nhất từng tìm thấy · Xlô-ven-ni-a (châu Âu) · khoảng 5.000 năm". Narration intent: around the
  same time people learnt to use the wheel: maybe first to make pots, then for carts pulled by animals; carts
  could carry much more than a person (hedge "có lẽ"; "ở Lưỡng Hà và vài nơi khác gần như cùng lúc").
  SFX `hum` (vol 0.12, dur 2) 0.5 (wheel spin), `whoosh` (soft) 5.0 (cut), `rumble` (vol 0.12, dur 2) 6.0 (cart),
  `thud` small (vol 0.12, pitch 1.4) ×4 at 7.0–9.0 (hooves), `chime` 12.0 (card), `chirp` (vol 0.15) 15.0.
  **Hint (before b5): "Xem thư viện bằng đất sét"** (6), hotspot (900, 400) on the temple top glowing at sunset.
- **b5 (18 s) — Đất sét giữ chữ rất lâu.** Set 5 at evening: shelves of tablets in baskets, the ziggurat in the
  window. Camera dollies along the shelves; tablets light up one row at a time (stepped). Then a time-lapse
  dip (2D "dip" fade): the room becomes a museum vitrine with the same tablets under cool light (preset
  `museum`). **People:** B — an old scribe `read`s by a lamp (seated); A — a child pupil `PickUp`s a tablet
  from the basket and carries it to him (`Walk_Carry`). Then a 2D clock-face overlay with 60 marks: the hand
  goes round once (smooth). **★WOW**: "Em có biết không? Người Lưỡng Hà xưa thích đếm theo nhóm 60.
  Vì thế ngày nay, 1 giờ có 60 phút và 1 phút có 60 giây!" (hedge in the next sentence: "cách chia ấy bắt nguồn
  từ đó"). Narration intent: clay lasts a very long time; archaeologists have found hundreds of thousands of
  tablets: lists, letters, stories, school lessons; writing let people remember and share ideas for thousands
  of years; other peoples (Egypt, China, the Americas) invented their own writing too. Calm ending in the
  museum, NOT the teaser.
  SFX `hum` (vol 0.1, dur 3) 0.3, `sparkle` (vol 0.15) ×3 at 2.0–4.0 (rows light), `whoosh` (soft) 7.0 (dip),
  `chime` 10.0 (wow), `pop` (vol 0.12) ×4 at 12.0–13.5 (clock ticks), `chime` (pitch 1.3, vol 0.2) 15.5.
  **Hint (before b6): "Xem lại cả chương nhỏ"**, hotspot (960, 420).
- **b6 (20 s) — Tóm tắt** · `recap: { title: 'Tóm tắt' }`, `recap.at: { 0: 14, 1: 11, 2: 6, 3: 12, 4: 9 }`.
  5 cards + "Tiếp theo: Kim tự tháp Ai Cập". Cards: b1 (city and temple between the rivers) "Thành phố giữa
  hai dòng sông" · b2 (storekeeper, tokens, clay pad) "Đếm bằng đất sét" · b3 (stylus and wedges) "Chữ hình
  nêm" · b4 (donkey cart) "Bánh xe" · b5 (shelves of tablets) "Thư viện đất sét". Lighting: b1+b2 → sentence 1,
  b3 → sentence 2, b4+b5 → sentence 3. Narration intent: (1) Between two rivers, people built big cities and
  began to count with clay. (2) Their pictures became wedge-shaped writing. (3) They also used the wheel, and
  their clay tablets have lasted until today. Comment: "Điều tuyệt vời là nhờ chữ viết, người xưa vẫn kể chuyện
  được cho chúng ta." Teaser: at the same time, beside another big river, people were about to build mountains
  of stone — "Đó là gì nhỉ?"
  SFX `chime` ×5 (vol 0.3), `whoosh` (soft) at the plate.

### c08s03 — Kim tự tháp Ai Cập · era "Khoảng 4.500 năm trước" · ambient `wind` (vol 0.12)

**Sets:** (1) **Nile valley**: a long green ribbon between two pale deserts, the river (kit water plane with a
pure level `nileY(b, t)` like the c09 tide), flood basins, mud-brick villages on mounds, palms; (2) **building
site at Giza**: limestone plateau, a pyramid half-built as stepped courses with a long mud-brick ramp (hedge
on ramp shape), a quarry, a canal harbour with barges carrying blocks, sleds; the finished pyramids with smooth
pale casing in the distance (golden-hour preset); (3) **workers' town**: long houses, a bakery with clay bread
moulds and ovens (fire sprites inside the ovens only), a big shared table; (4) **scribe court + temple wall**:
a wall with a painted/carved hieroglyph frieze (photo texture `c08/hieroglyphs` on a wall plane), papyrus
plants by the water; (5) **museum vitrine**: dark plinth, cool rim light, the Rosetta Stone as a 3D framed photo
card (`K.photoCard3d`) the camera moves around.

- **Intro (b = -1):** dawn over a calm brown river, the Nile at its lowest; a few palms. 2D: era plate.
  Hint for b1 **"Xem sông Nin dâng nước"** (5), hotspot (960, 600) on the river surface.
- **b1 (18 s) — Món quà của sông Nin.** Time-lapse: `nileY` rises smoothly (summer), the water spreads over the
  basins (village mounds stay dry), then falls and leaves **dark wet silt** (ground colour lerps to near-black
  brown); then green fields sprout (stepped). **People:** B — a farmer ploughs behind two rounded oxen (hand on
  a wooden plough, `walk` legs + forward arms); B — a farmer `sow`s behind him; A — a family stands on the
  village mound watching the flood (`Idle`), the child points then waves (`Victory`, small); A — two carry
  water jars (`Walk_Carry`). 2D chips: "lũ hằng năm", "đất đen màu mỡ", "Kê-mét = đất đen". Optional ★
  `c08/nile_today` card at t ≈ 14 "sông Nin ngày nay". Narration intent: Egypt is mostly desert, but every
  summer the river Nile flooded and left rich black mud; farmers grew wheat and flax there; the Egyptians called
  their land Kemet, the black land; the river was also their road (boats).
  SFX `water` (dur 4, vol 0.15) 0.5, `rumble` (vol 0.12, dur 2) 2.0 (flood), `chirp` (vol 0.2) 7.0, `thud` small
  (vol 0.12) ×3 at 9.0–10.0 (oxen), `sparkle` (vol 0.15) 12.0 (sprouts). **Hint (before b2): "Bấm để thấy kéo
  khối đá"** (6), hotspot (1450, 380) on the pale plateau above the valley (Giza edge).
- **b2 (20 s) — Xây núi bằng đá.** Set 2, golden hour. Camera: wide establishing over the building site, then a
  close dolly along the sled. **People:** B — **4 pullers** on two ropes in front of a sled with one big block
  (`pull`, lean 0.12, phase-shifted; sled position = pure function of t, moves only while they pull); B — one
  worker walks ahead of the sled and `pour`s water on the sand from a jar (wet sand chip, hedge); A — crowds:
  10–12 workers walk up the ramp carrying baskets (`Walk_Carry`), 3 rest in the shade (`Idle`, one `SitDown`);
  far crowd (instanced) on the upper courses; a barge with a block glides on the canal with 2 B rowers
  (`row`, seated on the deck, placed per frame). Courses of the pyramid rise in stepped time-lapse (layers
  appear 1 per 1,2 s) until the cap stone; then the finished white-cased pyramid shines (casing material swap +
  sparkle). Real image (required) `c08/giza_pyramids` framed card at t ≈ 16, caption "kim tự tháp Gi-da ngày
  nay (lớp đá trắng bên ngoài đã mất)". **★WOW**: "Em có biết không? Kim tự tháp lớn nhất cao khoảng 146 m. Suốt
  gần 4.000 năm, không công trình nào do con người xây cao hơn nó!" Narration intent: about 4.500 years ago, for
  king Khufu, the Egyptians built a huge pyramid at Giza from more than 2 million stone blocks (hedge
  "khoảng"); they cut stone in quarries, brought blocks by boat on the Nile, and pulled them on sleds,
  probably wetting the sand so the sleds slid more easily (hedge "các nhà khảo cổ cho rằng"). It was a resting
  place for the king ("nơi yên nghỉ của nhà vua") — one short clause, no more.
  SFX `wind` (dur 2, vol 0.1) 0.3, `thud` small (vol 0.15, pitch 0.9) ×4 at 2.0–5.0 (pull steps), `water` (dur
  1.5, vol 0.1) 4.0 (pour), `impact` (vol 0.15) ×3 at 8.0–10.4 (blocks set), `sparkle` (vol 0.25) 12.5 (casing),
  `chime` 15.0 (wow). **Hint (before b3): "Xem làng của những người thợ"** (6), hotspot (560, 560) on the long
  roofs beside the site (visible at the end of b2).
- **b3 (18 s) — Ai đã xây kim tự tháp?** Set 3, warm evening. **People:** B — a baker kneels at a quern
  (`grind`) and slides bread moulds into an oven (hands stay outside the oven mouth); A — 8–10 workers sit at a
  long table (`SitDown` held, seat = bench) and eat bread together; A — a team walks home from the site
  waving to the cooks (`Walk` → `Victory`, small); B — a healer gently wraps a worker's arm with a linen strip
  (calm, no wound shown: just a cloth around a forearm, 2D chip "có cả người chăm sóc người ốm"). 2D chips:
  team name banner "Những người bạn của vua Khufu" (hedge chip "tên một đội thợ, theo chữ khắc"), "bánh mì,
  rau, cá". Real image (optional ★) `c08/workers_tombs` card. Narration intent: for a long time people thought
  slaves built the pyramids; archaeologists found the workers' town and believe most builders were skilled
  craftsmen and farmers who were paid with food, worked in teams with proud names, and were cared for when
  ill (hedge "các nhà khảo cổ cho rằng"; "nô lệ" only in this negated sentence); farmers could help during the
  flood months, when fields were under water (hedge "có lẽ").
  SFX `fire` (dur 3, vol 0.1) 0.5 (ovens), `thud` small (vol 0.12, pitch 1.3) ×3 at 2.5–3.5 (grinding),
  `chirp` (vol 0.15) 7.0, `chime` (vol 0.25) 10.0 (team banner), `hum` (vol 0.1, dur 3) 13.0. **Hint (before
  b4): "Xem chữ hình chim, hình mắt"** (6), hotspot (1250, 360) on a painted wall behind the table.
- **b4 (18 s) — Chữ tượng hình.** Set 4, bright day. Camera tracks along the hieroglyph wall (photo texture,
  gentle side light); single signs light up with 2D labels (stepped): "chim cú", "nước", "miệng", "con mắt" —
  using signs that are really on the chosen photo (builder picks the 4 from the actual image; generic labels if
  unsure: "hình chim", "hình nước"). Cut to the scribe court: B — a scribe sits cross-legged (`write`, seat
  0.05, papyrus on his kilt) and writes with a reed brush; B — a papyrus maker lays strips crosswise (stepped,
  `reap`-like reach); A — two pupils sit and watch (`SitDown`), one `PickUp`s a palette. 2D chip "giấy
  pa-pi-rút làm từ cây cói". A **name cartouche** (oval ring) draws itself around 3 signs (stepped), chip
  "tên vua được viết trong khung tròn dài". Real image (required) `c08/hieroglyphs` = the wall texture (and a
  small card caption "chữ tượng hình khắc trên đền"). Narration intent: the Egyptians also invented writing,
  with hundreds of little pictures — birds, eyes, water, people; some pictures mean things, some mean sounds;
  scribes wrote on papyrus made from a river plant; kings' names were written inside an oval frame.
  SFX `hum` (vol 0.1, dur 2) 0.3, `chime` ×4 (vol 0.2, pitch 1.0→1.4) 2.0–5.6 (signs), `whoosh` (soft) 7.5
  (cut), `pop` ×3 (vol 0.12) 10.0–11.0 (strips), `sparkle` (vol 0.2) 13.5 (cartouche). **Hint (before b5): "Bấm
  để thấy phiến đá Rosetta"** (6), hotspot (960, 520) on the cartouche.
- **b5 (20 s) — Phiến đá Rosetta.** Set 5. The camera circles the Rosetta Stone card in the vitrine (cool rim
  light). Its three bands light one after another (emissive overlay quads on the card, stepped) with 2D labels:
  "chữ tượng hình", "chữ bình dân Ai Cập", "chữ Hy Lạp cổ". Then a 2D "matching" animation: a cartouche on the
  top band and a Greek name on the bottom band glow together and a line links them (smooth), chip "cùng một tên!".
  **People:** B — one small rounded scholar (seen from behind, at a desk beside the vitrine, `read` then `write`)
  — no likeness of Champollion; 2D chip "năm 1822: đọc được chữ tượng hình". Real image (required)
  `c08/rosetta_stone` (front face, black background). Narration intent: for a very long time nobody could read
  hieroglyphs; in 1799 people found a stone near the town of Rô-dét-ta with the SAME message written three ways;
  because scholars could read the Greek, a French scholar, Săm-pô-li-ông, used it like a key and in 1822 read the
  hieroglyphs again; the stone is now in a museum in London. Calm ending on the glowing stone, NOT the teaser.
  SFX `hum` (vol 0.12, dur 4) 0.5, `chime` ×3 (vol 0.25, pitch 1.0→1.3) 4.0–6.4 (bands), `sparkle` (vol 0.25)
  9.0 (match), `chime` (pitch 1.4, vol 0.3) 12.5 (1822), `hum` (vol 0.1, dur 2) 16.0. **Hint (before b6): "Xem
  lại cả chương nhỏ"**, hotspot (960, 420).
- **b6 (20 s) — Tóm tắt** · `recap: { title: 'Tóm tắt' }`, `recap.at: { 0: 14, 1: 12, 2: 9, 3: 12, 4: 10 }`.
  5 cards + "Tiếp theo: Hy Lạp – La Mã". Cards: b1 (flooded valley, black soil) "Lũ sông Nin" · b2 (sled
  pullers, rising courses) "Kéo đá xây kim tự tháp" · b3 (workers eating together) "Những người thợ được trả
  công" · b4 (scribe and wall) "Chữ tượng hình" · b5 (Rosetta Stone) "Phiến đá Rosetta". Lighting: b1+b2 →
  sentence 1, b3 → sentence 2, b4+b5 → sentence 3. Narration intent: (1) Thanks to the Nile floods, Egypt was
  rich enough to build the pyramids from millions of stones. (2) Teams of paid workers did it together. (3)
  Their picture writing was read again thanks to the Rosetta Stone. Comment: "Thật kỳ diệu, những khối đá ấy
  đã đứng đó hơn 4.000 năm." Teaser: across the sea, the Greeks were about to hold a very big sports festival —
  "Em đoán đó là gì?"
  SFX `chime` ×5 (vol 0.3), `whoosh` (soft) at the plate.

### c08s04 — Hy Lạp – La Mã · era "Khoảng 2.800 đến 1.900 năm trước" · ambient `wind` (vol 0.1)

**Sets:** (1) **Olympia**: a long earth-bank stadium with a straight track (stone start line), olive trees
(instanced), a temple roof beyond the trees (generic Doric, not a named building), spectators on the grassy
banks; (2) **open-air theatre** (Epidaurus look): a semicircle of stone tiers (`LatheGeometry` steps or
instanced bench arcs), a round dance floor, a low stage building, hills behind, late-afternoon light;
(3) **Acropolis building site**: a rocky hill, the Parthenon half-built (instanced Doric columns made of
column drums, a wooden lifting crane with pulley and rope, scaffolding), marble blocks; (4) **Roman road +
aqueduct**: a road cross-section diorama (layers stacked in stepped time: big stones, gravel, sand, paving
slabs with a curved top and side kerbs), milestone, then a long three-tier arch aqueduct across a valley
(Pont du Gard look, instanced arches) with a water channel on top (scrolling water); (5) **Colosseum**: an
elliptical ring of instanced arches on four storeys, the awning (velarium) as triangular cloth panels on masts,
a plaza with people walking to numbered entrances; the inside is shown ONLY from the top rim as a sea of
seated spectators (the arena floor is covered by a plain sand-coloured disc and never shown in close-up).

- **Intro (b = -1):** morning mist over the olive grove; the empty track glows faintly. 2D: era plate. Hint for
  b1 **"Xem các vận động viên chạy"** (6), hotspot (960, 560) on the track.
- **b1 (18 s) — Hội Ô-lim-píc.** Set 1. Camera low at the start line, then a tracking shot along the track.
  **People:** A — **5 runners** (`Run`, short white tunics via `colors`, feet on the track) race the length of
  the stadium; A — spectators on both banks (12 A + far crowd instanced) stand (`Idle`) and cheer (`Victory`) as
  the runners pass (cheer window = pure function of runner x); B — a judge in a long robe stands at the finish
  (`stand`, robe colour) and places an **olive wreath** on the winner's head (wreath prop: green torus with
  instanced leaves; stepped 3 frames: lift, hold, place). 2D chips: "Ô-lim-pi-a, Hy Lạp", "khoảng 2.800 năm
  trước", "cứ 4 năm một lần", "giải thưởng: vòng lá ô-liu". Real images (required) `c08/olympia_stadium` card at
  t ≈ 4 "sân chạy Ô-lim-pi-a ngày nay"; optional ★ `c08/olive_wreath` small card at t ≈ 14. Narration intent:
  in ancient Greece, at Olympia, people held great games every four years, beginning about 2.800 years ago (by
  tradition, hedge "theo truyền thống"); athletes ran, jumped and threw the discus; the winner got a simple
  crown of olive leaves; today's Olympic Games took their name from there (hedge on details; no wrestling or
  boxing named).
  SFX `wind` (dur 2, vol 0.1) 0.3, `thud` small (vol 0.1, pitch 1.6) ×8 at 3.0–7.0 (running feet),
  `whoosh` (soft) 4.0 (tracking), `chime` 9.0 (finish), `sparkle` (vol 0.25) 11.0 (wreath), `chirp` (vol 0.15)
  14.0. **Hint (before b2): "Xem nhà hát ngoài trời"** (5), hotspot (1400, 360) on the hillside beyond the
  temple roof.
- **b2 (18 s) — Nhà hát ngoài trời.** Set 2, late afternoon. Camera starts at the top tier looking down (feel
  the size), then descends to the front row. **People:** A — audience: 14 A (`SitDown` held, seat = tier height
  of THEIR row, a few `Victory` for applause at the end) + far crowd instanced on the upper tiers; B — **3 actors**
  on the round floor with big **masks** (friendly smiling masks only, prop on the head: an enlarged face disc
  with a painted smile; one sad mask is allowed only if it reads as funny-sad, never scary) doing `act`; B — a
  musician sits playing a double pipe (`sit` + hands at the mouth). A small 2D "sound ring" animation travels
  from the stage up to the top row (smooth), chip "đứng ở trên cùng vẫn nghe rõ". Real images (required)
  `c08/epidaurus_theatre` card at t ≈ 12 "nhà hát Ê-pi-đau-rốt ngày nay"; optional ★ `c08/theatre_masks`
  (mosaic). Narration intent: the Greeks loved plays; in open-air theatres built into hillsides, thousands of
  people watched actors wearing big masks, funny or sad; the theatre at Ê-pi-đau-rốt is so well made that
  people say even a soft sound on the stage can be heard at the top (hedge "người ta nói rằng"); it is still
  used for plays today.
  SFX `wind` (dur 2, vol 0.08) 0.3, `whoosh` (soft) 2.0 (descent), `chime` (vol 0.2) ×2 at 6.0/6.6 (pipe-like),
  `pop` (vol 0.15) ×5 at 9.0–10.0 (applause taps), `sparkle` (vol 0.2) 11.0 (sound ring), `chime` 13.0 (card).
  **Hint (before b3): "Bấm để thấy dựng đền Parthenon"** (6), hotspot (960, 380) on the bright sky above the
  stage (the Acropolis rises behind).
- **b3 (18 s) — Đền Parthenon.** Set 3, clear morning. Camera orbits the rock slowly. **People:** B — **4
  workers** haul the crane rope (`lift`), a column drum rises (y = pure function of rope travel) and settles on
  the column (stepped 3 frames); B — a mason `chisel`s fluting on a drum on the ground; A — 6 workers carry small
  blocks and baskets up the path (`Walk_Carry`), 2 stand checking a plan (`Idle`). Time-lapse (stepped) completes
  the temple: columns all up, roof beams, pediment; then cross-fade (1 s) to the real photo. Real image
  (required) `c08/parthenon` card at t ≈ 14 "đền Parthenon ngày nay, Athens". 2D chips: "đá cẩm thạch",
  "khoảng 2.450 năm trước". Narration intent: in the city of A-ten, the Greeks built a beautiful marble temple
  on a high rock, for the goddess A-tê-na, whom they believed protected their city (beliefs told as beliefs:
  "người Hy Lạp xưa tin rằng"); workers lifted stones with ropes and wooden cranes; people in A-ten also tried a
  new idea: many citizens voted together on the city's decisions (hedge; optional sentence, "nhiều người dân").
  SFX `wind` (dur 2, vol 0.08) 0.3, `hum` (vol 0.12, dur 2) 2.0 (rope creak), `impact` (vol 0.15) 5.0 (drum
  settles), `pop` ×4 (vol 0.12, pitch 1.3) 7.0–8.5 (chisel), `sparkle` (vol 0.2) 11.0 (complete), `chime`
  14.0 (card). **Hint (before b4): "Xem con đường La Mã"** (5), hotspot (1500, 620) on the road at the foot of
  the hill (drawn at the edge of the set).
- **b4 (20 s) — Đường La Mã và cầu dẫn nước.** Set 4. Cross-section diorama first: layers appear (stepped) with
  chips "đá to", "sỏi", "cát", "đá lát"; the road surface curves so rain runs off (2D arrows). **People:** B —
  **3 road builders** (soldier-builders: short red tunic, a rounded helmet, NO weapon, no shield in the hand):
  one `tamp`s the gravel, one `hoe`s the trench, one lays a paving slab (`PickUp`-like bend with B joints); then
  A — a column of **8 marching Roman soldiers** walks along the finished road (`Walk`, helmets via `Band`/`Hat`
  colour, a pack on a pole over the shoulder (`pole` prop attached to `back`), rectangular shields slung on their
  backs, nothing in the hands, never towards a person, always moving away from the camera along the road); A —
  a trader with a donkey cart (rounded donkey) passes the other way. Camera then flies to the aqueduct: water
  shimmers along the top channel to a far town; B — 2 workers on the middle tier `lift` a block with a rope.
  Real images (required) `c08/via_appia` card at t ≈ 9 "đường Áp-pi-a ngày nay"; `c08/pont_du_gard` card at
  t ≈ 16 "cầu dẫn nước Pông-đuy-Ga (Pháp)". **★WOW**: "Em có biết không? Con đường Áp-pi-a đã hơn 2.300 năm
  tuổi, vậy mà ngày nay người ta vẫn đi bộ trên đó!" Narration intent: the Romans built long stone roads in
  many layers so carts and travellers could go far, even in the rain — tens of thousands of km of them (hedge
  "hàng chục nghìn km"); many roads were built by soldiers themselves; they also built bridges that carried
  water, sloping very gently, to bring clean water to towns.
  SFX `wind` (dur 2, vol 0.08) 0.3, `thud` small (vol 0.15) ×4 at 2.0–4.5 (tamping), `impact` (vol 0.12) 5.5
  (slab), `thud` small (vol 0.1, pitch 1.2) ×6 at 7.0–9.5 (marching steps, soft), `whoosh` (soft) 11.0 (fly),
  `water` (dur 3, vol 0.12) 12.0, `chime` 15.5 (wow). **Hint (before b5): "Xem công trình Colosseum khổng lồ"**
  (5), hotspot (960, 420) on the sky above the far town.
- **b5 (20 s) — Colosseum.** Set 5. Camera flies in from far (the ring looks like a giant crown), circles it,
  then rises to the top rim. **People:** A — 12–16 people walk to the numbered arches (`Walk`, a child `Run`s
  holding a parent's hand → two A walking side by side, the child slightly ahead); 2D chips on arches with
  Roman numbers ("XXVIII", "XXIX") + chip "lối vào có đánh số, như vé xem ngày nay"; B — **3 sailors** pull
  ropes to spread the awning (`pull`, panels slide out stepped), chip "mái che nắng bằng vải"; from the rim: a
  sea of seated spectators (instanced crowd + 8 A `SitDown` in the front of the shot). The arena floor is never
  shown up close and NOTHING happens on it (no performers, no animals). Real image (required) `c08/colosseum`
  card at t ≈ 15 "Colosseum ngày nay, Rô-ma"; optional ★ `c08/pantheon_dome`. Narration intent: about 1.950
  years ago the Romans built a huge round building in Rô-ma, the Colosseum, where around 50.000 people could
  come to watch big shows (hedge "khoảng"); it had numbered entrances so crowds could find their seats, and a
  giant cloth roof against the sun (hedge "có lẽ do thủy thủ kéo"); Roman concrete and arches helped such big
  buildings stand for a very long time. Calm ending on the building at sunset, NOT the teaser.
  SFX `whoosh` (soft) 0.5 (fly-in), `wind` (dur 2, vol 0.1) 3.0, `chirp` (vol 0.15) 6.0, `hum` (vol 0.12, dur 2)
  9.0 (ropes), `sparkle` (vol 0.2) 11.5 (awning open), `chime` 15.0 (card). **Hint (before b6): "Xem lại cả
  chương nhỏ"**, hotspot (960, 420).
- **b6 (20 s) — Tóm tắt** · `recap: { title: 'Tóm tắt' }`, `recap.at: { 0: 12, 1: 9, 2: 13, 3: 9, 4: 12 }`.
  5 cards + "Tiếp theo: Vạn Lý Trường Thành". Cards: b1 (winner with olive wreath) "Hội Ô-lim-píc" · b2 (masks
  and audience) "Nhà hát ngoài trời" · b3 (crane and columns) "Đền Parthenon" · b4 (road layers + marching
  column far) "Đường La Mã" · b5 (awning on the ring) "Colosseum". Lighting: b1+b2 → sentence 1, b3 → sentence 2,
  b4+b5 → sentence 3. Narration intent: (1) The Greeks gave us the Olympic Games and open-air theatres. (2) They
  built the Parthenon of marble. (3) The Romans built roads, water bridges and the giant Colosseum. Comment:
  "Điều thú vị là nhiều thứ người xưa nghĩ ra, ngày nay ta vẫn dùng." Teaser: far to the east, people were
  building a very, very long wall — "Bức tường ấy dài bao nhiêu nhỉ?"
  SFX `chime` ×5 (vol 0.3), `whoosh` (soft) at the plate.

### c08s05 — Vạn Lý Trường Thành · era "Từ khoảng 2.700 năm trước đến 400 năm trước" · ambient `wind` (vol 0.15)

**Sets:** (1) **map of the north of China** (relief tile; 3 coloured wall lines that light up by period:
early walls of many kingdoms (thin, broken), the Qin line, the Ming line; 2D legend); (2) **rammed-earth
building site** on a loess ridge (yellow earth, wooden plank frames, baskets, rammers), dry autumn light;
(3) **mountain wall** (Ming look): the wall as a ribbon following a ridge spline (`CatmullRomCurve3`; wall
segments + crenels instanced along it, steps on steep parts), **watchtowers** every ~N metres (instanced box +
kit `castle` merlons), a chain of beacon towers on far peaks; (4) **orbit view**: the Earth from low orbit
(kit `space` preset, Earth sphere with a canvas texture where the wall is a 1-pixel faint line, or invisible),
then the Moon's grey horizon with a tiny Earth; (5) **today** on a restored section (Mutianyu look) in autumn
colours with steps and towers.

- **Intro (b = -1):** a long dark ridge in morning mist; one tower roof catches the sun. 2D: era plate. Hint
  for b1 **"Bấm để bay dọc bức tường"** (6), hotspot (1300, 420) on the lit tower.
- **b1 (18 s) — Không phải một bức tường.** Camera flies along a wall on the ridge (smooth flyover), rising to
  the map tile. On the map, wall lines light up by period (stepped): "nhiều nước thời xưa · khoảng 2.700 năm
  trước" (thin pieces), "nhà Tần · khoảng 2.200 năm trước" (joined line), "nhà Minh · khoảng 600 đến 400 năm
  trước" (the brick wall we visit today). **People:** none on the map; on the flyover A — 3 far walkers on the
  wall top (`Walk`, Ming blue-grey). 2D chip "Vạn Lý Trường Thành = bức tường dài vạn dặm (nghĩa là rất, rất
  dài)". Narration intent: the Great Wall is not one single wall but many walls built over about 2.000 years by
  many kingdoms and dynasties of China; people built them across the north to guard the land and watch the
  roads (no enemy described; "để canh giữ vùng đất phía bắc").
  SFX `wind` (dur 3, vol 0.15) 0.3, `whoosh` (soft) 2.0 (flyover), `chime` ×3 (vol 0.25, pitch 1.0→1.3) at
  7.0/9.5/12.0 (periods), `hum` (vol 0.1, dur 2) 14.0. **Hint (before b2): "Xem người xưa nện đất đắp tường"**
  (7), hotspot (700, 560) on the Qin line on the map (where the camera will dive).
- **b2 (18 s) — Nhà Tần đắp tường đất.** Set 2. 2D chip: "năm 221 trước Công nguyên · Tần Thủy Hoàng thống nhất
  đất nước". **People:** B — **3 workers** `tamp` earth inside a plank frame (rammers go straight down into the
  earth between the planks, each worker in his own spot, never facing another worker within reach); B — one
  carries earth with a `pole` (two baskets on a yoke); A — 6 workers bring baskets (`Walk_Carry`), 2 tip baskets
  into the frame (`PickUp` clip, reversed); the layer rises (stepped), planks move up (stepped), the finished
  stripes of earth layers show on the wall face (canvas texture "lớp đất nện"). Real image (optional ★)
  `c08/han_wall_ruins` card "tường đất cổ còn lại ở vùng sa mạc (nhà Hán)" — only if a CC file is found (search
  failed on 2026-10-16, §5). Narration intent: about 2.200 years ago the king of Qin made all the kingdoms into
  one country and called himself Tần Thủy Hoàng; he ordered the old walls to be joined and made longer; workers
  pressed earth layer by layer between wooden boards until it was hard as stone; it was very hard work, far from
  home, for many people (hedge, no deaths, no numbers). He also made everyone use the same writing, coins and
  measures (hedge "đã cho").
  SFX `wind` (dur 2, vol 0.12) 0.3, `thud` small (vol 0.18, pitch 0.9) ×8 at 2.0–7.0 (rammers, alternating),
  `pop` (vol 0.12) ×2 at 9.0/9.5 (baskets), `whoosh` (soft) 11.0 (planks up), `chime` (vol 0.25) 13.0.
  **Hint (before b3): "Xem khói báo tin trên tháp"** (6), hotspot (1450, 320) on the far ridge above the site.
- **b3 (20 s) — Tháp canh và khói báo tin.** Set 3, golden hour → dusk. **People:** A — 2 guards walk the wall
  top (`Walk`, plain Ming blue-grey coats, hats hidden, empty hands or a lantern); B — a keeper on a tower roof
  lights a beacon with a long torch held at arm's length, standing back (`pour`-like reach, the torch tip
  touches the stack only); smoke column rises (smooth, sprite puffs); then the next tower's beacon smokes
  (stepped relay, 4 towers into the distance, each puff 1,5 s after the last); B — a rider (`ride`, seated on a
  rounded horse, placed per frame) gallops along the road below the wall carrying a message tube (calm); A — a
  small caravan with **2 Bactrian camels** (REUSE `c10/bactrian_camel` cut-out) and a trader (`Walk`) passes
  through a gate in the wall (link to the Silk Road chapter, no chip needed). 2D chips: "ban ngày: khói",
  "ban đêm: lửa", "tin truyền từ tháp này sang tháp khác". Real image (required) `c08/beacon_tower` card at
  t ≈ 15 "tháp canh trên Trường Thành". Narration intent: along the wall stood watchtowers; when the guards saw
  something important far away, they lit a beacon on the tower — smoke by day, fire by night — and the next
  tower did the same, so news travelled very fast without phones (hedge); gates in the wall also let traders
  and camels pass. Child-safety: no raiders shown, no armies, no arrows; the beacon is about "sending news".
  SFX `wind` (dur 2, vol 0.12) 0.3, `fire` (dur 2, vol 0.12) 4.0 (beacon), `whoosh` (soft) ×4 at 5.5/7.0/8.5/10.0
  (relay), `thud` small (vol 0.12, pitch 1.4) ×6 at 11.0–13.0 (hooves), `chime` 15.0 (card), `chirp` (vol 0.12)
  17.0. **Hint (before b4): "Bấm để bay lên thật cao"** (6), hotspot (960, 300) on the darkening sky.
- **b4 (18 s) — Dài bao nhiêu? Nhìn thấy từ vũ trụ?** Camera rises smoothly from the tower into the sky,
  through clouds, to low orbit (set 4); the Earth below; a 2D magnifier ring hunts along northern China and
  finds nothing at normal size; chip "tường chỉ rộng vài mét, cùng màu với đất đá". Then cut to the Moon's
  horizon with the small Earth: chip "từ Mặt Trăng: không thể thấy". Before the rise, a 2D ruler bar at the top:
  "đoạn nhà Minh: khoảng 8.800 km" and "cộng tất cả các đoạn: hơn 20.000 km (theo một cuộc đo đạc)". **People:**
  none in orbit; at the start A — a child on the tower looks up (`Idle` → `Victory`). No callback to Phạm Tuân
  or the Moon landing (c11 comes later in the journey; never refer forward). **★WOW**: "Em có biết không? Nhiều người tưởng có thể nhìn thấy Vạn Lý Trường Thành từ Mặt Trăng,
  nhưng không phải đâu! Ngay cả từ trên quỹ đạo, các nhà du hành cũng rất khó thấy nó." Narration intent: the
  wall is so long that, with all its pieces, it may be more than 20.000 km (hedge "theo một cuộc đo đạc");
  but it is narrow, only a few metres wide, so the story that you can see it from the Moon is not true.
  SFX `whoosh` (soft, dur 2) 1.0 (rise), `wind` (dur 2, vol 0.1) 2.5, `hum` (vol 0.12, dur 4) 5.0 (orbit),
  `chime` 9.0 (wow), `sparkle` (vol 0.15) 12.0 (Moon), `hum` (vol 0.1, dur 2) 15.0. **Hint (before b5): "Xem
  bức tường ngày nay"** (5), hotspot (960, 520) on the Earth's limb.
- **b5 (18 s) — Trường Thành ngày nay.** Set 5, bright autumn morning, the camera dives back down onto the
  restored wall. **People:** A — **modern visitors** in the models' ORIGINAL colours (`Casual_Male`,
  `Casual2_Female`, `Worker_Male` with hat): a family climbs the steps (`Walk` on each step height, phase-shifted;
  the child `Run`s ahead a few steps and stops, `Jump`, waits), two take a rest on a bench (`SitDown`), one waves
  from a tower (`Victory`); far crowd instanced. 2D chips: "Di sản thế giới (UNESCO, năm 1987)", "nhiều đoạn đã
  được sửa lại". Real image (required) `c08/great_wall` card at t ≈ 10 "Vạn Lý Trường Thành ở Mộ Điền Dụ, gần
  Bắc Kinh". Narration intent: today millions of visitors from all over the world walk on the Great Wall; it is
  a World Heritage site that everyone helps protect; standing there, you can imagine all the people who built
  it, stone by stone, over many centuries. Calm ending on the family looking at the ridges, NOT the teaser.
  SFX `whoosh` (soft) 0.5 (dive), `chirp` (vol 0.2) 3.0, `thud` small (vol 0.1, pitch 1.5) ×6 at 4.0–7.0
  (steps), `chime` 10.0 (card), `sparkle` (vol 0.15) 13.0 (UNESCO), `wind` (dur 3, vol 0.1) 15.0. **Hint
  (before b6): "Xem lại cả chương nhỏ"**, hotspot (960, 420).
- **b6 (20 s) — Tóm tắt** · `recap: { title: 'Tóm tắt' }`, `recap.at: { 0: 13, 1: 12, 2: 11, 3: 14, 4: 9 }`.
  5 cards + plate (last scene of the chapter → the engine names the next chapter: "Việt Nam dựng nước & giữ
  nước · Chương 9", built). Cards: b1 (map with three lines) "Nhiều bức tường, nhiều thời" · b2 (rammed earth)
  "Nện đất đắp tường" · b3 (beacon relay) "Khói báo tin" · b4 (Earth from orbit) "Không thấy từ Mặt Trăng" · b5
  (visitors) "Trường Thành ngày nay". Lighting: b1+b2 → sentence 1, b3 → sentence 2, b4+b5 → sentence 3.
  Narration intent: (1) The Great Wall was built by many dynasties over about 2.000 years, from rammed earth to
  brick. (2) Watchtowers sent news with smoke. (3) It is very long, but you cannot see it from the Moon. Comment:
  "Vậy là nhiều thế hệ đã cùng nhau làm nên một công trình kỳ vĩ." Teaser (→ c09s01, which opens "Bây giờ hành
  trình của ta trở về đất Việt"): in those same ancient times, far to the south, beside the Red River, our own
  ancestors were building a country too — "Cùng về đất Việt nhé!"
  SFX `chime` ×5 (vol 0.3), `whoosh` (soft) at the plate, `thud` big (pitch 0.7, vol 0.25) on the last word (a
  drum foretaste of c09s01's bronze drum).

---

## 2. Beat-count table (contract)

| Chapter | Scenes (ids · titles) | Beats per scene (story + recap) | Total |
|---|---|---|---|
| c08 Văn minh cổ đại | c08s01 Nông nghiệp · c08s02 Chữ viết Lưỡng Hà · c08s03 Kim tự tháp Ai Cập · c08s04 Hy Lạp – La Mã · c08s05 Vạn Lý Trường Thành | [6, 6, 6, 6, 6] (5 + 1 each) | 30 |

`tests/test_narration.py`: add `c08` to `EXPECT` (five titles, counts `[6, 6, 6, 6, 6]`), add `c08` to
`RECAP_CHAPTERS` (bump `n`), global main total +30 (plus whatever other chapters add in the same run — that
number belongs to the narration owner). Wow beats: c08s01 b4, c08s02 b5, c08s03 b2, c08s04 b4, c08s05 b4.
Recap beats: b6 of every scene (no "Em có biết không?", each ends with `?` or `!`). Scene modules: `mode: '3d'`,
`beats.length === 6`, b6 has `recap: { title: 'Tóm tắt', at: {...} }`, hint "Xem lại cả chương nhỏ", hotspot
(960, 420). Target total voice ≈ 5 × ~110 s.

Hints at a glance (rule A, ≤ 7 words, each names what the NEXT beat shows):

| Before | c08s01 | c08s02 | c08s03 | c08s04 | c08s05 |
|---|---|---|---|---|---|
| b1 (intro) | Xem băng tan, đồi cỏ xanh | Bấm để bay tới hai dòng sông | Xem sông Nin dâng nước | Xem các vận động viên chạy | Bấm để bay dọc bức tường |
| b2 | Bấm để thấy gieo hạt lúa mì | Xem người xưa đếm bằng đất sét | Bấm để thấy kéo khối đá | Xem nhà hát ngoài trời | Xem người xưa nện đất đắp tường |
| b3 | Xem dê rừng thành dê nhà | Xem cây bút sậy viết chữ | Xem làng của những người thợ | Bấm để thấy dựng đền Parthenon | Xem khói báo tin trên tháp |
| b4 | Xem ngôi làng có cửa trên mái | Bấm để thấy bánh xe lăn | Xem chữ hình chim, hình mắt | Xem con đường La Mã | Bấm để bay lên thật cao |
| b5 | Xem cây lúa ở châu Á | Xem thư viện bằng đất sét | Bấm để thấy phiến đá Rosetta | Xem công trình Colosseum khổng lồ | Xem bức tường ngày nay |
| b6 | Xem lại cả chương nhỏ | (same) | (same) | (same) | (same) |

(Word counts checked: max 7 — "Bấm để thấy gieo hạt lúa mì", "Xem ngôi làng có cửa trên mái", "Bấm để bay tới
hai dòng sông", "Xem người xưa đếm bằng đất sét", "Xem người xưa nện đất đắp tường".)

People at a glance (A = glTF clips, B = rounded; † = new chapter-private pose in `_lib.js`):

| Scene | A (crowds, stock motion) | B (era action, close-ups) |
|---|---|---|
| s01 | family walking, gatherers `PickUp`, child `Jump`/`Victory`, roof walkers, roof sitters | sickle `reap`†, `sow`†, digging-stick `hoe`, quern `grind`†, ladder climb†, potter, rice planters |
| s02 | people entering the city, sack carriers, herder, pupils `SitDown`/`StandUp`, cart walkers, child runner | canal `hoe`, storekeeper `sit`+`write`†, teacher `read`†, potter, carter `sit` on cart, old scribe |
| s03 | ramp carriers, resting workers, diners `SitDown`, team waving, flood watchers, pupils | sled `pull`, water `pour`†, barge `row`†, plough, baker `grind`†, healer, scribe `write`†, papyrus maker, scholar `read`† |
| s04 | runners `Run`, cheering banks, audience `SitDown`, block carriers, marching column `Walk` (no weapons), trader, Colosseum visitors | judge with wreath, masked actors `act`†, piper `sit`, crane `lift`†, mason `chisel`†, road builders `tamp`†/`hoe`, awning `pull` |
| s05 | wall walkers, guards, basket carriers, trader with camels, modern visitors (original colours) | earth `tamp`†, `pole`† carrier, beacon keeper, rider `ride`† |

---

## 3. Fact guard-rails (narration owner pins what it can in tests; reviewer checks the rest)

General: hedge every date and method ("khoảng", "các nhà khảo cổ cho rằng", "theo truyền thống", "có lẽ",
"một trong những … cổ nhất mà ta biết"); round numbers; digits in `text` with Vietnamese separators (12.000;
2,3 triệu); **never "TCN"/"CN"** in `text` or chips — write "trước Công nguyên" or "khoảng … năm trước". Beliefs
(gods) are told as beliefs. No slavery, war, conquest, sacrifice, burial or death detail (one negated "không
phải nô lệ" in c08s03 b3 is the only exception). Farming and writing were invented in **several places
independently** — never "người phương Tây/Tây Á phát minh ra tất cả".

**c08s01.** Ice age end ≈ 11.700 years ago → narration "khoảng 12.000 năm trước" (as the c07 teaser).
Fertile Crescent = "vùng Lưỡi liềm Màu mỡ" (Tây Á: nay thuộc I-rắc, Xy-ri, Thổ Nhĩ Kỳ…; no list needed). First
cultivation there **khoảng 11.500–10.000 năm trước** → say "hơn 10.000 năm trước" or "khoảng 11.000 năm trước"
(hedge). Founder crops: einkorn and emmer wheat, barley, lentils, peas, flax. Flint-bladed sickles were used to
harvest wild grain even before farming (fine as shown). Goats and sheep tamed **khoảng 10.500 năm trước**
(hedge "khoảng 10.000"), cattle from the wild aurochs about the same time (hedge), dogs much earlier (hedge
"từ trước đó nữa", no number). Jericho stone tower **khoảng 10.000 năm** (≈ 8.000 trước Công nguyên, "một trong
những công trình bằng đá cổ nhất"); Çatalhöyük **khoảng 9.000 năm trước** (≈ 7.100–5.900 trước Công nguyên),
houses packed together, entered through the roof by ladders (wow; safe). Do NOT mention burials under floors.
Rice: domesticated in the **Yangtze valley (sông Dương Tử / Trường Giang), China, khoảng 9.000 năm trước**
(cultivation may be older; hedge "khoảng", "có lẽ"); millet in the north of China; maize Mexico (~9.000),
potato Andes, New Guinea (taro, bananas) — glows only, no dates required. Hemudu (Hà Mỗ Độ) rice bowl ≈ **7.000
năm**. Việt Nam: only "sau này cây lúa cũng có mặt trên đất Việt" — no date (c09 owns it). Göbekli Tepe is
optional and, if used, "khoảng 11.600 năm, xây trước cả khi biết trồng trọt" (hedge).

**c08s02.** Lưỡng Hà (Mesopotamia) = between the Tigris and Euphrates, mostly today's Iraq. Sumer cities (Uruk
/ U-rúc, Ur / Ua) — "một trong những thành phố đầu tiên". Writing: proto-cuneiform at Uruk **khoảng 5.200 năm
trước**, cuneiform proper ~5.000 → narration "khoảng 5.000 năm trước" or "hơn 5.000 năm trước". The token →
tablet story is a scholarly theory: hedge "các nhà khảo cổ cho rằng". It began with accounting (barley, sheep)
— fine with the hedge. "Chữ hình nêm" = cuneiform (from Latin cuneus, wedge). Stylus = cut reed. Tablets dried in
the sun (some baked; do not say fire). "Hàng trăm nghìn tấm bảng" found (hedge). The Met school tablets on
Commons are late (≈ 2.500–2.300 years old, Babylon): **no date on that card**, caption by type. Base 60: the
hour's 60 minutes / 60 seconds go back to the Mesopotamian base-60 counting (passed on by later astronomers)
→ "bắt nguồn từ"; never "người Lưỡng Hà phát minh ra đồng hồ". Wheel: earliest wheeled vehicles **khoảng
5.500 năm trước**, appearing in Mesopotamia, Europe and the steppes at about the same time (hedge); potter's
wheel possibly earlier ("có lẽ"). Ljubljana Marshes Wheel (Slovenia) ≈ **5.150 năm** → "khoảng 5.000 năm",
"bánh xe gỗ cổ nhất từng tìm thấy". Writing was invented independently in Egypt, China and Mesoamerica too.
Do NOT derive our alphabet from cuneiform (it is not its ancestor).

**c08s03.** Great Pyramid (Khufu / Kê-ốp in many Vietnamese books; pick "Khufu" in `text`) **khoảng 4.500 năm
trước** (≈ 2.560 trước Công nguyên); height **khoảng 146 m** when new (≈ 139 m today); **hơn 2 triệu khối đá**
(estimate ~2,3 million; hedge); tallest human-made structure for **gần 4.000 năm** (until ~1311). Built in
**khoảng 20 năm** (tradition; optional, hedged). Workers: the excavated workers' town and tombs at Giza show
organised, fed, cared-for teams; most scholars think they were paid labourers and rotating farmers, not
slaves (hedge "các nhà khảo cổ cho rằng"); team names such as "Những người bạn của vua Khufu" come from
builders' marks (hedge). Wet sand in front of sleds: supported by an Egyptian tomb painting and experiments
(hedge "có lẽ"). Ramps: debated — draw one, say nothing specific. Nile: yearly flood in summer, black silt,
"Kemet" = black land. Pyramid = "nơi yên nghỉ của nhà vua" (one clause), no mummies, no curses. Hieroglyphs
**khoảng 5.000 năm trước**, "hàng trăm ký hiệu", some for sounds, some for ideas; cartouche around royal names.
Papyrus from the papyrus reed (cây cói giấy). **Rosetta Stone**: decree of 196 trước Công nguyên, found **1799**
near Rashid/Rosetta, three scripts (hieroglyphic, Demotic, ancient Greek), **1822** Jean-François Champollion
(say "nhà nghiên cứu người Pháp Săm-pô-li-ông"), now in the **British Museum, London**. Do not say who found it
(soldiers of a war). No pharaoh face; no Sphinx nose stories.

**c08s04.** Olympic Games: by tradition from **776 trước Công nguyên → khoảng 2.800 năm trước**, at Olympia,
every 4 years, in honour of Zeus (optional), prize = wreath of wild olive (kotinos); the stadion race ≈ 192 m
(optional). Modern Games from 1896 (optional). Do not mention that athletes competed naked; draw tunics without
claiming clothing. Do not name combat sports. Theatre of Epidaurus ≈ **2.300 năm** (4th century trước Công
nguyên), seats **khoảng 14.000** (optional, hedged), acoustics "người ta nói rằng". Masks: comedy and tragedy;
show friendly masks. Parthenon **447–432 trước Công nguyên → khoảng 2.450 năm trước**, marble, temple of
Athena (A-tê-na) in Athens (A-ten). Greek cranes with pulleys existed from ~2.500 years ago (hedge "có lẽ").
Athenian democracy (optional, hedged "nhiều người dân", not "mọi người"). Rome: Via Appia from **312 trước Công
nguyên → hơn 2.300 năm**, still walkable (wow, safe); Roman roads in layers; network "hàng chục nghìn km" (hedge;
no exact number); legions often built roads (true). Pont du Gard ≈ **khoảng 2.000 năm** (mid-1st century),
≈ 49 m high, part of a ~50 km aqueduct to Nîmes; gentle slope (optional, hedged "rất thoai thoải").
Colosseum: built **khoảng năm 70–80 → khoảng 1.950 năm trước**, **khoảng 50.000 chỗ** (hedge), numbered
entrances (true), velarium awning (true; sailors operating it = hedge "có lẽ"). **Never say or show what
happened in the arena**: no gladiators, no animals, no executions, no "đấu sĩ" — the narration may say "các buổi
biểu diễn lớn" only (§8 Q3 on the name "Đấu trường La Mã"). Pantheon dome ≈ 1.900 năm (optional ★).

**c08s05.** Walls by many states from **khoảng thế kỷ 7 trước Công nguyên → khoảng 2.700 năm trước**; Qin
unification **221 trước Công nguyên** (~2.200 years ago) under Tần Thủy Hoàng, who had walls joined and extended
(rammed earth); the Han extended them west (optional); the brick-and-stone wall visitors see (Badaling,
Mutianyu / Mộ Điền Dụ, Jinshanling) is mostly **Ming (1368–1644) → khoảng 600 đến 400 năm trước**. Length:
Ming wall **khoảng 8.800 km** (2009 survey), all walls of all periods **hơn 20.000 km** (2012 survey: ~21.196 km)
→ always "theo một cuộc đo đạc", never "chính xác". "Vạn lý" = 10.000 lý; say it simply means "rất, rất dài".
**Space myth**: not visible from the Moon with the naked eye; from low orbit very hard to see (narrow, earth-
coloured; Chinese astronaut Dương Lợi Vĩ said in 2003 he could not see it — optional, hedged). Beacon towers:
smoke by day, fire by night (hedge "người ta kể rằng" on the exact signals). Qin also standardised writing,
coins and measures (fine, hedged). UNESCO World Heritage **1987**. **Do NOT tell**: the workers-died / bodies-in-
the-wall stories, the legend of Mạnh Khương Nữ, the book burning, Qin's wars (including Qin campaigns to the
south against the Bách Việt — that is c09 territory, and political), the terracotta army (optional ★ only if
the user wants it; default no). Nomads are never "giặc", "rợ", "man di": wording "những người du mục cưỡi ngựa ở
phương bắc" at most, and only if needed.

### Pronunciation hints for `say` (vi-VN voice; add new entries to a respelling table pinned like ITER4_RESPELL)

Places/peoples: Çatalhöyük → write "Cha-tan Hơ-yúc" in `text` too; Jericho → "Giê-ri-cô"; Göbekli Tepe → "Gơ-bếch-li
Tê-pê"; Mexico → "Mê-xi-cô"; Andes → "An-đét"; New Guinea → "Niu Ghi-nê"; Sumer → "Xu-me"; Uruk → "U-rúc"; Ur →
"Ua"; Tigris → "Ti-gơ-rơ"; Euphrates → "Ơ-phơ-rát"; Iraq → "I-rắc"; Slovenia → "Xlô-ven-ni-a"; Giza → "Gi-da";
Khufu → "Khu-phu"; Kemet → "Kê-mét"; papyrus → "pa-pi-rút"; Rosetta → "Rô-dét-ta"; Champollion → "Săm-pô-li-ông";
London → "Luân Đôn" (Vietnamese; use in `text` too); Olympia → "Ô-lim-pi-a"; Olympic → "Ô-lim-píc"; Epidaurus →
"Ê-pi-đau-rốt"; Athens → "A-ten"; Athena → "A-tê-na"; Parthenon → "Pác-tê-nông"; Rome → "Rô-ma" (use in `text`);
Via Appia → "Áp-pi-a"; Pont du Gard → "Pông đuy Ga"; Colosseum → "Cô-lô-xê-um"; Pantheon → "Pan-tê-ông"; Mutianyu →
"Mộ Điền Dụ" (Sino-Vietnamese; use in `text`); UNESCO → "U-nét-xcô". Vietnamese already: Lưỡng Hà, Ai Cập, sông
Nin, Hy Lạp, La Mã, Tần Thủy Hoàng, nhà Tần, nhà Hán, nhà Minh, Vạn Lý Trường Thành, Dương Tử, Hà Mỗ Độ.
Numbers: 12.000 → "mười hai nghìn"; 11.000 → "mười một nghìn"; 10.000 → "mười nghìn"; 9.000 → "chín nghìn";
7.000 → "bảy nghìn"; 6.000 → "sáu nghìn"; 5.500 → "năm nghìn năm trăm"; 5.000 → "năm nghìn"; 4.500 → "bốn nghìn
năm trăm"; 4.000 → "bốn nghìn"; 2.800 → "hai nghìn tám trăm"; 2.700 → "hai nghìn bảy trăm"; 2.450 → "hai nghìn bốn
trăm năm mươi"; 2.300 → "hai nghìn ba trăm"; 2.200 → "hai nghìn hai trăm"; 2.000 → "hai nghìn"; 1.950 → "một nghìn
chín trăm năm mươi"; 221 → "hai trăm hai mươi mốt"; 146 m → "một trăm bốn mươi sáu mét"; 2 triệu → "hai triệu";
1799 → "một nghìn bảy trăm chín mươi chín"; 1822 → "một nghìn tám trăm hai mươi hai"; 1987 → "một nghìn chín trăm
tám mươi bảy"; 60 → "sáu mươi"; 50.000 → "năm mươi nghìn"; 8.800 km → "tám nghìn tám trăm ki-lô-mét"; 20.000 km →
"hai mươi nghìn ki-lô-mét"; "4 năm" → "bốn năm"; `m` → "mét", `km` → "ki-lô-mét".

---

## 4. Child-safety checklist (reviewer ticks every row)

Global for c08: no blood, wounds, bodies, death, burials, mummies, slaughter or meat, hunting, animals hurt or
chased, weapons in anyone's hand, anything pointed at a person or animal, fights, battles, armies attacking,
captives, punishment, whipping overseers, accidents (nobody under or downhill of a moving block, sled, column
drum or cart), fire near people (ovens and beacons only, people at arm's length), nudity (photos and figures),
scary masks, modern flags or political symbols. People are A (glTF) or B (rounded) only — no flat or boxy
figures (user rule 2026-10-16). Glitch checks: nobody floats or sinks (feet on the surface), seated people
touch their seat, riders sit on the saddle.

Proposed narration word list to pin for c08 (in addition to the existing gore list): `chết`, `giết`, `máu`,
`bị thương`, `xác`, `xác ướp`, `chôn`, `đánh nhau`, `chiến tranh`, `chém`, `đâm`, `bắn`, `vũ khí`, `gươm`, `giáo`,
`đấu sĩ`, `giác đấu`, `thú dữ`, `xẻ thịt`, `làm thịt`, `hiến tế`, `roi`, `trừng phạt`, `giặc`, `rợ`, `man di`,
`xâm lược`, `tiêu diệt`. Allowed (only where listed): `nô lệ` (c08s03 b3, negated sentence only), `binh lính` /
`người lính` (c08s04 b4 road builders only), `lăng mộ` / `yên nghỉ` (c08s03 b2, one clause).

| Scene · beat | Show (allowed) | Must NOT show / say | Reviewer tick |
|---|---|---|---|
| s01 b1–b2 farming | sickles in wheat, sowing, quern, flat bread on a stone | sickle near a person, hands in the fire | sickle only in the stalks |
| s01 b3 animals | goats/sheep/oxen calm, dog with child | hunting, meat, slaughter, a goat pulled hard | rope slack |
| s01 b4 town | roof walkers, ladders, potter | burials under floors, anyone falling from a roof | feet on roofs, climber on the ladder |
| s02 b1–b5 Sumer | canals, city, counting, school, cart, tablets | Standard of Ur war side, chariots, slaves, temple sacrifices | photos per §5 only |
| s03 b2 building | pullers in front of the sled, ramp, rising courses | anyone behind/under the sled or a block, whips, overseers with sticks | nobody downhill of a block |
| s03 b3 workers | bread, shared meal, a linen bandage on a forearm | wounds, injuries, "nhiều người chết" | bandage = clean cloth only |
| s03 b5 Rosetta | stone, three bands, a scholar from behind | soldiers who found it, war of 1799 | no uniforms |
| s04 b1 Olympia | runners in tunics, cheering, olive wreath | nudity, wrestling/boxing, Athena with spear (vase photos) | photos per §5 |
| s04 b2 theatre | friendly masks, audience, pipe | scary masks, tragic deaths in plays | masks friendly in stills |
| s04 b4 roads | builders, marching column with packs, shields slung on backs, trader | spears, swords, javelins in hand, a column facing/approaching people | stills of every camera segment (rule 42) |
| s04 b5 Colosseum | the building, numbered gates, awning, seated crowd from the rim | gladiators, animals, arena floor close-up, "đấu sĩ", blood-red sand | arena floor never in close-up |
| s05 b2 rammed earth | rammers into the frame, baskets, yokes | rammers raised near a head, worker deaths, overseers | ≥ 1 body length between rammers |
| s05 b3 beacons | smoke relay, torch at arm's length, rider with a message, camels | raiders, arrows, battles at the wall, fire on people | flame never touches a body |
| s05 b4–b5 space, today | orbit, Moon, modern visitors | — | no forward reference to c11 |

---

## 5. Images (licence-safe; fetch through `tools/fetch_images.py` so `credits.json` gets the rows)

Licences: PD / CC0 / CC BY / CC BY-SA only; verify the licence TEMPLATE in each file's wikitext (rule 6). The file
names below were seen in a Commons API search on **2026-10-16** with the licence shown by the API
(`LicenseShortName`; search-hint level — the fetcher re-verifies). Photos `.jpg` ≤ 2400 px (resize the big
ones), card-only photos 1280 px. Captions are Vietnamese and say what the thing IS (museum object, today's
ruin, reconstruction, replica). "Card" = framed "ảnh thật" card (2D `photoCard` by default; `K.photoCard3d`
only where the camera moves around it: c08s03 b5); "cut-out" = `tools/cutout.py` for that ONE id; "texture" =
mapped on a 3D surface.

| Asset id | What | Source seen (licence via API) | Use | Need |
|---|---|---|---|---|
| `c08/flint_sickle` | Neolithic sickle with flint blades | "File:Dagon Museum, Neolithic Sickle.JPG" (Hanay, CC BY-SA 3.0; Haifa, Levant) | s01 b1 card | **required** |
| `c08/einkorn_wheat` | Einkorn wheat ear | "File:Triticum monococcum - Botanischer Garten München-Nymphenburg - DSC07813.JPG" (Daderot, PD) or "File:Triticum monococcum IMG 3029.jpg" (Michael Wolf, CC BY-SA 3.0) | s01 b2 card | **required** |
| `c08/saddle_quern` | Saddle quern + rubbing stone | "File:Saddle Quern and Milling Stone.jpg" (CC BY 4.0) or "File:Saddle Quern and Rubbing Stone.jpg" (Claire H., CC BY-SA 2.0); caption by type, no date | s01 b2 card | **required** |
| `c08/wild_goat` | Wild goat (bezoar ibex), ancestor of domestic goats | "File:Bezoar ibex are a subspecies of the wild goat, and native to Armenia.jpg" (gailhampshire, CC BY 2.0) | s01 b3 cut-out billboards | **required** |
| `c08/catalhoyuk_reconstruction` | Reconstructed Çatalhöyük houses (outdoors, roofs + ladders) | "File:Reconstruction of Neolithic buildings in Çatalhöyük.jpg" (Radosław Botev, CC BY 3.0 pl); alt the museum room "File:Museum of Anatolian Civilizations Çatalhöyük reconstructed room in 2011 04.jpg" (Dosseman, CC BY-SA 4.0) | s01 b4 card | **required** |
| `c08/jericho_tower` | Neolithic tower of Jericho | "File:Tower of Jericho.jpg" (Reinhard Dietrich, PD) or "File:Jericho Neolitic Tower P1190752.JPG" (Deror_avi, CC BY-SA 3.0) | s01 b4 card | **required** |
| `c08/hemudu_rice_bowl` | Pottery bowl with rice grains, Hemudu | "File:Pottery bowl with rice grain, unearthed at Hemudu Site.jpg" (Siyuwj, CC BY-SA 4.0) | s01 b5 card | **required** |
| `c08/proto_cuneiform` | Early numerical/proto-cuneiform tablets | "File:Numerical and proto cuneiforms tablets - Oriental Institute.jpg" (CC0); alt "File:Clay tablet. Counting board, the archaic cuneiform sign "DUG" (vessel) appears. From Uruk, Iraq…" (Osama Shukir Muhammed Amin, CC BY-SA 4.0) | s02 b2 card | **required** |
| `c08/school_tablet` | Cuneiform school exercise tablet | "File:Cuneiform tablet- school exercise tablet, Urra=hubullu, tablet 1 MET vs86 11 435.jpg" (The Met, CC0, 2048 px) | s02 b3 card (no date) | **required** |
| `c08/ljubljana_wheel` | Ljubljana Marshes Wheel with axle | "File:Ljubljana Marshes Wheel with axle (oldest wooden wheel yet discovered).jpg" (Petar Milošević, CC BY-SA 4.0) | s02 b4 card | **required** |
| `c08/giza_pyramids` | Pyramids of Giza | "File:Giza Great Pyramid of Khufu (9793885004).jpg" (Gary Todd, CC0) or "File:All Gizah Pyramids.jpg" (Ricardo Liberato, CC BY-SA 2.0) — no people/camels close-up in frame preferred | s03 b2 card + recap | **required** |
| `c08/hieroglyphs` | Carved hieroglyph wall | "File:Thebes, Medinet Habu, Egypt, Temple of Ramesses III, Egyptian hieroglyphs, Ancient Egypt.jpg" (Vyacheslav Argenberg, CC BY 4.0); check the crop shows no battle relief (Medinet Habu has war scenes elsewhere) | s03 b4 wall texture + card | **required** |
| `c08/rosetta_stone` | Rosetta Stone, front face | "File:Rosetta Stone.JPG" (Hans Hillewaert, CC BY-SA 4.0) | s03 b5 3D framed card | **required** |
| `c08/olympia_stadium` | Ancient stadium of Olympia | "File:OlympicRaceTrackOlympia.JPG" (PD) or "File:Olympia Stadium 01.jpg" (Ronny Siegel, CC BY 3.0) | s04 b1 card | **required** |
| `c08/epidaurus_theatre` | Theatre of Epidaurus | "File:Theatre of Epidaurus OLC.jpg" (Olecorre, CC BY-SA 3.0) or "File:Epidauros BW 2017-10-10 16-38-16.jpg" (Berthold Werner, CC BY-SA 3.0) | s04 b2 card | **required** |
| `c08/parthenon` | Parthenon today | "File:Parthenon east Acropolis, Athens, Greece.jpg" (Jebulon, CC0) or "File:Acropolis Parthenon Athens Greece.jpg" (Jebulon, CC0) | s04 b3 card + recap | **required** |
| `c08/via_appia` | Via Appia Antica paving | "File:Rome Lazio Via Appia Antica.jpg" (Nicholas Hartmann, CC BY-SA 4.0) or "File:Via Appia antica - empedrado.jpg" (CC BY-SA 4.0) | s04 b4 card | **required** |
| `c08/pont_du_gard` | Pont du Gard aqueduct | "File:Pont du Gard BLS.jpg" (Benh LIEU SONG, CC BY-SA 3.0) or "File:Pont du Gard (02).jpg" (Krzysztof Golik, CC BY-SA 4.0) | s04 b4 card | **required** |
| `c08/colosseum` | Colosseum exterior | "File:Colosseum of Rome and Roman forum.jpg" (Wilfredor, CC0) or "File:Rome Colosseum exterior 1.jpg" (Nicholas Hartmann, CC BY-SA 4.0) | s04 b5 card + recap | **required** |
| `c08/beacon_tower` | Great Wall watchtower/beacon | "File:Beacon tower, JinShan Ridge Great Wall.jpg" (Ray Cheung, CC BY-SA 4.0) | s05 b3 card | **required** |
| `c08/great_wall` | Great Wall at Mutianyu | "File:The Mutianyu section of the Great Wall of China.jpg" (Lloyd Tudor, CC BY-SA 4.0) or "File:Great Wall of China July 2006.JPG" (Velatrix, CC0) or "File:20090529 Great Wall 8185.jpg" (Jakub Hałun, CC BY-SA 3.0) | s05 b5 card + recap | **required** |
| `c10/bactrian_camel` | (exists) camel cut-out | reuse, read-only | s05 b3 billboards | reuse |
| `c08/gobekli_tepe` ★ | Göbekli Tepe pillars | "File:Gobekli Tepe 2.jpg" (Teomancimit, CC BY-SA 3.0) | s01 b4 alt inset | optional |
| `c08/ziggurat_ur` ★ | Restored Ziggurat of Ur | "File:Ziggurat of Ur Site in Nasiriyah 13.jpg" (Alli Khalil, CC BY-SA 4.0) | s02 b1 card | optional |
| `c08/standard_ur_peace` ★ | Standard of Ur, PEACE side only | "File:Standard of Ur - peace side.jpg" (PD) — never the "War" file | s02 b1 alt | optional |
| `c08/nile_today` ★ | Nile with feluccas | "File:Nile River, Felucca boats, Aswan, Egypt.jpg" (Vyacheslav Argenberg, CC BY 4.0) | s03 b1 card | optional |
| `c08/great_sphinx` ★ | Great Sphinx with pyramids | "File:Sphinx and the Great Pyramid of Giza panorama.jpg" (kallerna, CC BY-SA 3.0) | s03 b2 alt | optional |
| `c08/workers_tombs` ★ | Giza workers' cemetery / village | search Commons "Giza workers' tombs" (CC BY-SA; not searched yet) | s03 b3 card | optional |
| `c08/olive_wreath` ★ | Olive wreath (kotinos) | "File:Kotinos dark background.jpg" (FocalPoint, CC BY-SA 4.0) | s04 b1 small card | optional |
| `c08/theatre_masks` ★ | Mosaic of theatre masks | "File:Sousse mosaic theatre masks.JPG" (Ad Meskens, CC BY-SA 3.0) — reviewer checks the masks are not frightening | s04 b2 card | optional |
| `c08/pantheon_dome` ★ | Pantheon dome / oculus | "File:Interior oculus of the Rome Pantheon.jpg" (T. Le Berre, CC BY-SA 4.0) | s04 b5 alt | optional |
| `c08/han_wall_ruins` ★ | Han rammed-earth wall in the desert | search failed 2026-10-16 ("Han dynasty Great Wall Dunhuang Yumen"); search again ("Yumenguan wall", "Han Great Wall Gansu") | s05 b2 card | optional |
| `c08/great_wall_1907` ★ | Old photo of the wall (1907, Ponting) | "File:Greatwall China (1907) Herbert G. Ponting (RESTORED) (4071712625).jpg" (CC BY 2.0) | s05 b5 "ngày xưa / ngày nay" pair | optional |
| `c08/domestic_goat` ★ | A domestic goat (cut-out) | search Commons "Capra hircus" (CC BY / BY-SA) | s01 b3 pen (else rounded 3D) | optional |

**Do NOT use:** the Standard of Ur WAR side; Panathenaic amphorae or any vase/statue with Athena's raised
spear, nude athletes or combat sports; gladiator mosaics, Colosseum hypogeum/arena-floor photos framed as
"where fights happened"; Medinet Habu war reliefs (battle of the Sea Peoples); the terracotta army (default,
§8 Q5); "Hieroglyphs from the tomb of Seti I.jpg" ("Copyrighted free use" is not in the licence list); any
mummy, tomb interior with bodies or skeletons; photos with recognisable tourists' faces in the foreground;
modern statues of Qin Shi Huang; stamps, banknotes, film stills, NC/ND files, unknown authors.

**Drawn in code (three.js / canvas):** all terrains (hills, plains, Nile valley, Giza plateau, Acropolis, loess
ridge, mountain ridges), rivers/canals/flood water, wild and domestic wheat, oaks, palms, olive trees, rice
paddies, huts, honeycomb town, ladders, pens, rounded animals, maps/globe, Sumer city, temple platform,
storeroom, tokens, clay tablets and wedge marks, school, potter's wheel, carts and solid wheels, archive
shelves, museum vitrines, pyramid courses, ramp, sleds, barges, workers' town, ovens, hieroglyph cartouche,
papyrus strips, stadium, theatre tiers, crane, columns, road layers, aqueduct arches, Colosseum and awning,
rammed-earth frames, the wall ribbon, towers, beacon smoke, Earth in orbit, Moon horizon, and all people
(A glTF / B rounded, §0.1).

---

## 6. Notes for the 3D builders

- **Chapter helpers (`scenes/c08/_lib.js`):** the new B poses (§0.1) as `poseC8(C, name, t, o)` (calls
  `K.poseCharacter(C, 'stand', t)` first, then sets joints; for an A character it falls back to the nearest clip
  table entry); `people(T, spec)` builder that returns A or B by role with the scene palette; `crowd(T, n, {colors})`
  instanced rounded far crowd + pure `setCrowd(C, t, {bob, cheer})`; rounded animals `goat`, `sheep`, `dog`,
  `ox`, `donkey`, `horse` with stepped 4-frame walk; `reliefMap(T, spec)` (copied idea from c09s03 b1, rule 22);
  `paddies(T)` (copied from c09s01 with a comment); `ribbonWall(T, curve, {towers})` (s05); pure per-frame
  `camFor(b, t)`, `paletteFor(b, t)`, `nileY(b, t)` (s03), `sledX(b, t)`, `courses(b, t)`, `drumY(b, t)`,
  `layerH(b, t)`, `beaconOn(b, t, i)` — the 2D overlay uses the same functions so labels never drift.
- **glTF preload:** one top-level `await K.preloadCharacters({...})` per scene module with only the models the
  scene uses; every `gltfCharacter` gets a `fallback` rounded spec in the same palette (a failed model must still
  give a correct-looking person). glTF poses through `K.poseCharacter` / `o.clip` only (the PropertyMixer
  determinism gotcha in MAINTAINERS §10 applies).
- **Feet and seats:** write one `groundY(set, x, z)` per set and use it for terrain, people, animals, sleds and
  carts; a still check at 3 times per beat looks for floating/sunken feet (rule 41).
- **Heavy beats (check with `--quality low`):** s01 b4 (town + many A), s03 b2 (site + crowds + barge), s04 b2
  (theatre audience), s04 b5 (Colosseum arches + crowd), s05 b3 (wall ribbon + towers + smoke). At quality 0.5
  halve instanced crowd counts and arch/column instances; A people in frame ≤ 10.
- **Recap frames:** everything pure in `(b, t)` (reset every transform you touch); the `recap.at` moments above
  are chosen where the beat's key picture is complete — re-check them on stills and adjust.
- **Photo cards:** default 2D overlay `photoCard` (x ≈ 1480, y ≈ 360, w ≈ 520, above the subtitle band); the
  Rosetta Stone is the only 3D framed card. Call `K.bindImages(S, g)` in `init` of every scene that uses cards or
  cut-outs.

---

## 7. Continuity with neighbours

- **c07s05 → c08s01:** c07's recap ends on ice melting, planting and villages; c08s01 b1's first sentence picks
  it up ("Băng tan rồi, Trái Đất ấm dần lên…"). c08s01 b3 may call back the aurochs of the c07s04 cave paintings.
- **c08s05 → c09s01:** the teaser says "những thời xa xưa ấy … phía nam … sông Hồng" — c09s01 b1 opens "Bây giờ
  hành trình của ta trở về đất Việt. Khoảng 2.700 năm trước…". Note: Văn Lang (~2.700 years) is OLDER than Qin
  (~2.200), so the teaser must not say "sau đó" (it says "cũng trong những thời xa xưa ấy"). c08s01 b5 ("sau này
  cây lúa cũng có mặt trên đất Việt") and the drum `thud` at the end of c08s05 b6 foreshadow c09s01.
- **c08 → c10s01:** c10s01 b1 still opens "Ta nhảy một bước thật xa, tới lúc con người đã xây thành phố"
  (written to follow c06); after c08 it reads slightly oddly (iter5 m13). Report only; no change here. c08s05 b3's
  camels at a wall gate are a quiet bridge to the Silk Road.
- **c11:** c08s05 b4 must not refer forward to Phạm Tuân or the Moon landing (c11 comes later in the journey).

---

## 8. Open questions for the user (defaults chosen; builders follow the default unless told otherwise)

- **Q1 (scene titles):** keep the framework titles "Nông nghiệp", "Chữ viết Lưỡng Hà", "Kim tự tháp Ai Cập",
  "Hy Lạp – La Mã", "Vạn Lý Trường Thành" (default) or softer "Những cánh đồng đầu tiên" for s01?
- **Q2 (c08s03 b3):** mention slavery at all? Default: one negated hedged sentence ("không phải nô lệ như nhiều
  người từng nghĩ"). Alternative: leave the word out and just say "những người thợ được trả công".
- **Q3 (c08s04 b5 name):** the usual Vietnamese name is "Đấu trường La Mã" ("đấu" = fight). Default: chip and
  narration say "Colosseum" (with "công trình khổng lồ ở Rô-ma") and never explain the shows. Alternative: use
  "Đấu trường La Mã" once as the known name, still without describing the fights.
- **Q4 (c08s04 b4):** show Roman soldiers at all? Default: a marching column of road-builders with packs and
  slung shields, nothing in their hands (the "legions only marching" brief). Alternative: civilians only.
- **Q5 (c08s05):** add the terracotta army (Tần Thủy Hoàng's clay soldiers) as an optional card? Default: no
  (it is a burial and an army; the chapter stays peaceful).
- **Q6 (c08s05 b2):** say Qin also unified writing, coins and measures? Default yes (one hedged sentence).
- **Q7 (registry):** `js/content/chapters.js` already has `c08` `enabled: true` with five scene ids, but
  `content/narration/c08.json` and `scenes/c08/*.js` do not exist yet, so until the build lands the home page
  offers a chapter whose scenes show "Phần này đang được xây dựng". Default: leave it to the integration step
  of this build (not a storyboard file); flag in the HANDOFF entry.
- **Q8 (glTF chibi look in close-ups):** the A models have big friendly heads; in c08s03 b3 / c08s04 b1 they are
  seen close. Default: keep (approved sample); B rounded people take the closest close-ups where hands matter.
