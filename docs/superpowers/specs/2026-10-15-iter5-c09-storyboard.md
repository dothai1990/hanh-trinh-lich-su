# Iteration 5 — Storyboard: chapter 9 three.js pilot (c09s01, c09s03) (2026-10-15)

Contract for the **narration writer** (`content/narration/c09.json` + `tests/test_narration.py`), the
**3D engine owner** (`mode: '3d'`, `init3d`, `render3d`, recap montage), the **two scene builders**
(`scenes/c09/s01.js`, `scenes/c09/s03.js`, shared `scenes/c09/_lib.js`) and the **reviewer**.
Design: [2026-10-15-iter5-recap-hints-3d-design.md](2026-10-15-iter5-recap-hints-3d-design.md) (rules A, B, C,
three.js pilot). Format follows [2026-10-13-iter4-storyboard.md](2026-10-13-iter4-storyboard.md); base
contract/style: base spec §3, §5, §6; child-safety war rules: [iteration-4 design](2026-10-13-iter4-c06-c10-c11-design.md).

Counts: **2 scenes · 12 beats** (c09s01 = 5 story + 1 recap, c09s03 = 5 story + 1 recap) · **2 wow-facts**
(one per scene) · **0 required images** (everything is modelled in code), up to 5 optional ★ images (§6).

Audience: a young child (rule C — never write an age anywhere).

---

## 0. Conventions used below

**Ids are fixed.** Scene ids, beat ids (`b1..b6`) and beat counts in §4 are the contract. Titles are the UI
titles; eras are the scene era labels (the narration writer may polish wording, not the dates).

**Beats.** "(N s)" is the target animation length; the builder sets `duration` = mp3 length rounded up
(iteration-4 beats came out 16–26 s), times cues to sentence starts (≈ 0,27 s per word) and keeps the scene
idling correctly for any `t` beyond `duration` (AGENTS rule 2 holds for `render3d` too: pure function of
`(b, t)`, no `Math.random`/`Date`; deterministic noise from `T.rng(seed)` in `init3d` only).
Narration per base §6 + tests: talk to "em", 25–62 words per beat, sentences ≤ 20 words, digits in `text`,
words in `say`, exactly one `Em có biết không?` per scene (marked **★WOW**), never in the recap beat.
"Narration intent" is NOT final text.

**Rule A — hints.** The `hint` listed on each beat is shown BEFORE that beat starts (b1's hint is shown on
the intro frame `b = -1`) and says what the child will see after tapping (≤ 7 words, "Xem …" / "Bấm để
thấy …"). The hotspot ring sits on a neutral spot that is visible in the frame before the tap (or where the
next action will happen, if that place is already on screen). Hotspot coordinates are logical 1920×1080
on the 2D overlay and must stay at y ≤ ~800.

**Rule B — recap.** b6 of each scene is `recap: { title: 'Tóm tắt' }` (engine montage, default) with hint
"Xem lại cả chương nhỏ". Its narration = 2–3 summary sentences + 1 comment/conclusion ("Vậy là…",
"Điều tuyệt vời là…") + the teaser (ends with `?` or `!`). The old last story beat (b5) must NOT end on the
teaser. The storyboard names, per recap, which held frame of each earlier beat becomes a card and its
caption; the engine renders those frames through `render3d` + `render` at the held `t`.

**SFX** — engine names only: `boom rumble whoosh sparkle chime pop hum thud roar screech chirp splash water
wind fire impact` (opts `vol`, `pitch`, `dur`, `size: small|big` for `thud`/`roar`). Drum beats = `thud`
size big, pitch 0.6–0.8 (+ an optional `hum` tail). Times are suggestions.

**3D look ("documentary at night" in three.js r180, vendored, no CDN).**
- Renderer: tone mapping ACES, sRGB output; `scene.fog = FogExp2` in the sky colour (haze is the main
  depth cue); sky = large inverted sphere with a vertical-gradient `CanvasTexture` (no skybox images).
- Lights: dim cool `HemisphereLight` fill + one warm `DirectionalLight` key (shadow map only at quality 1,
  1024² max; off at 0.75/0.5) + local `PointLight`s for fire/lanterns (flicker = sum of two sines of `t`).
- Glow: additive `Sprite`s with a radial canvas texture (sun, lanterns, furnace, star on the drum, bronze
  sparks); no post-processing passes (tablet budget, no EffectComposer in the vendored build).
- Materials: `MeshStandardMaterial`, `flatShading: true` for terrain/boats/houses (low-poly-but-lit);
  bronze = metalness ~0.85, roughness ~0.38, colour `#b0803e` with a patina tint in the roughness/colour
  canvas map; water = semi-transparent standard material (opacity 0.75–0.85), colour lerped per beat, gentle
  vertex-free motion (scroll a canvas normal/colour map offset by `t`, no per-frame geometry rebuild).
- Motion: camera and light/tide/fog are smooth; figures, rowers, hammers, hatching eggs, cracks and mould
  opening are **stop-motion**: `ts = Math.floor(t * 12) / 12` (10–12 fps) for those transforms only.
- Figures: flat silhouette cut-outs (`PlaneGeometry` + canvas-drawn silhouette, `alphaTest`, always
  facing the camera on Y) or very simple lathe/box people — no faces, no recognisable uniforms, no real flags.
- Instancing: rice-paddy tiles, stakes, eggs, reeds, oars = `InstancedMesh` (matrices set per frame from
  `(b, t)`); total draw calls ≤ ~150, triangles ≤ ~150 k at quality 1; quality 0.5 halves instance counts
  and turns shadows and antialias off (pixel ratio from the engine).
- 2D overlay (`render(g, b, t, S)`): era plate, chips, labels, fact cards, grain/vignette, light dust
  particles. Labels tied to 3D points use a pure `camPose(b, t)` helper shared by both renders (or fixed
  screen positions while the camera holds); never read the WebGL camera from `render`.
- Palette per scene: **c09s01** morning mist green-gold over the Red River delta, then warm firelight
  (casting), then a dark museum plinth with a cool rim light for the drum. **c09s03** night-blue estuary with
  lantern amber, cold grey-green mist at low tide, ending in a pink-gold dawn; ochre/yellow pennants (keep
  red small), NO fire on ships, no flashes on people.

**People and history.** Legend is told as legend ("Truyền thuyết kể rằng…"); uncertain history is hedged
("sử cũ chép rằng…", "nhiều nhà sử học cho rằng…", "khoảng…"). Ngô Quyền is a silhouette (no authentic
likeness exists); nobody on screen holds a weapon (poles, oars, mallets, flags, drums only).

**Subtitle band.** Every label, chip and prop that must be read sits at y ≤ ~850 (AGENTS rule 29).

---

## 1. Chapter 9 — Việt Nam dựng nước & giữ nước (c09), pilot scenes

Chapter era (registry): "2.700 năm trước". The registry lists `['c09s01', 'c09s03']`, so in the pilot
c09s01's recap teases c09s03 directly (see Q3), and c09s03's recap teases c10s01 "Con đường tơ lụa"
(the next chapter, which already exists).

### c09s01 — Văn Lang – trống đồng Đông Sơn · era "Khoảng 2.700 đến 2.000 năm trước" · ambient `wind` (vol 0.15)

**Set (built once in `init3d`):** low-poly delta terrain (rounded "đồi" hills to the north-west like Phú Thọ,
flat plain to the south-east), a wide river ribbon (sông Hồng, ochre-red silt colour `#9a5a3a` → mixes
into the plain), rice-paddy grid (InstancedMesh tiles, water-mirror material that turns green as the rice
grows), a village of 6–8 stilt houses (nhà sàn) with curved boat-shaped roofs (as on the drum), bamboo
clumps (instanced cones), a buffalo (box/lathe low-poly), a legend stage (see b2), a casting workshop
(see b4), a museum plinth with the drum (see b5). Only the props of the current beat are `visible`.

**The drum model (c09s01 only):** `LatheGeometry` profile of a Heger I drum:
flat tympanum slightly overhanging, bulging upper mantle, straight middle, flared foot; 2 pairs of handles
(half-`TorusGeometry`) between mantle and middle. Diameter : height ≈ 79 : 63. Top-face texture (canvas
1024² at quality 1, 512² at 0.5) drawn in code, centre → rim: a **14-ray star** (glow sprite on top),
hatched triangles between rays, rings of small circles with tangent lines, a **scene band** (stylised
dancers in feather headdresses, rice-pounders, stilt houses with bird roofs, a drummer), a band of deer
and birds, an outer band of **18 long-beaked flying birds all heading the same way**. Mantle band: 6
long boats with **rowers only** (no weapons, see §7.1). The same canvas feeds `map` + `bumpMap`
(engraved look) + a darker `roughnessMap`. NO frog statuettes on the top (Ngọc Lũ has none). A small 2D
chip says "hình phỏng theo trống Ngọc Lũ" (it is a simplified reconstruction, not a copy).

- **Intro (b = -1):** pre-dawn mist; camera high above the clouds (y ≈ 120), looking down through fog
  gaps at a faint river line; a single sun sprite below the horizon tints the haze. 2D: era plate.
  Hint for b1 **"Bấm để bay về sông Hồng"**, hotspot (960, 560) on the glowing gap in the clouds.
- **b1 (16 s) — Đồng bằng sông Hồng.** Camera dives smoothly through the fog (fog density 0.035 → 0.012)
  and swings low along the river (dolly from (0, 120, 60) to (−20, 14, 30), FOV 45 → 38); the sun rises
  (key light angle 2° → 18°, colour orange → gold). Rice tiles catch the light one row after another
  (stop-motion: rows switch from mirror-blue to young-green, 12 fps, sweeping outward). Two egrets
  (white flat sprites) glide over the paddies. 2D chips: "sông Hồng" on the river, "Khoảng 2.700 năm
  trước" top-left. Narration intent: now our journey comes home to Việt Nam; long, long ago people lived
  along the big rivers of the north, where the water brings rich red silt; they grew rice in flooded fields.
  SFX `wind` 0.15 (dur 4) 0.3, `chirp` (vol 0.3) 3.0, `whoosh` (soft, camera dive) 1.0, `chirp` 9.0,
  `sparkle` (vol 0.25) 12.0. **Hint (shown before b2): "Xem chuyện Rồng và Tiên"**, hotspot (960, 420) on
  the bright sky above the hills (where the legend stage will rise).
- **b2 (18 s) — Truyền thuyết Rồng – Tiên.** The light dims to warm sepia; a "paper theatre" stage made of
  layered cut-out planes rises out of the mist (stepped, 4 frames): left = sea waves (3 planes bobbing,
  smooth), right = mountain silhouettes. A gold 2D chip **"Truyền thuyết"** stays on screen the whole beat.
  A long dragon cut-out (Lạc Long Quân, segmented planes moving in a stop-motion wave) rises from the sea;
  a fairy cut-out with long sleeves and bird-like wings (Âu Cơ) glides down from the mountains; they meet
  in the middle (soft glow, no kiss/romance detail). A glowing **bọc** (pearly sphere) appears; it opens
  into **100 small eggs** (InstancedMesh, 10×10 spiral), which hatch in stop-motion bursts into 100 tiny
  child sprites; they split into two streams: 50 walk left with the father down to the sea, 50 walk right
  with the mother up to the mountains (2D labels "50 xuống biển", "50 lên núi"). Camera slow push-in,
  slight orbit (±6°). Narration intent: the old story (truyền thuyết) says Lạc Long Quân, of the dragon
  family from the sea, and Âu Cơ, of the fairy family from the mountains, had a sac of one hundred eggs
  that hatched into one hundred children; half went to the sea, half to the mountains. That is why
  Vietnamese people call each other "đồng bào" — born from the same sac (hedge: "Người Việt hay nói…").
  Do NOT include Lạc Long Quân fighting monsters (Ngư Tinh, Hồ Tinh) — out of scope.
  SFX `chime` 0.5 (stage rises), `water` (dur 3, vol 0.15) 2.5, `whoosh` 4.0 (dragon), `sparkle` 7.0 (fairy),
  `pop` ×5 (vol 0.3, pitch 1.2→1.6) 10.0–11.6 (hatching), `chirp` 13.0. **Hint (before b3): "Xem làng
  Văn Lang thức dậy"**, hotspot (1180, 520) on the mountain side of the stage (the eldest son's path leads there).
- **b3 (18 s) — Nước Văn Lang.** The stage folds down (stepped) and the camera rises over the real
  landscape again: morning village on the river bend. Stop-motion daily life: a buffalo pulls a plough
  through a muddy paddy (12 fps steps, a small glint on the bronze ploughshare + 2D chip "lưỡi cày đồng"),
  2 people transplant rice (bending silhouettes, rows of seedlings appear one by one), smoke curls from a
  stilt house (sprite puffs, smooth), a child silhouette pounds rice with a pestle (stepped). On a hill
  above the village a larger stilt house with a feather-roof ridge and a 2D chip "vua Hùng (theo truyền
  thuyết và sử cũ)". 2D chips: "nhà sàn", "lúa nước", "Văn Lang". Camera slow orbit 20° around the village
  (radius 38, height 16). Narration intent: the old books say the eldest son became the first king Hùng
  and named the country Văn Lang; many historians think a country like that existed about 2.700 years ago
  (hedge); people lived in stilt houses to stay dry and safe from floods and wild animals, grew wet rice,
  used buffalo and bronze ploughs. Today, every year on the 10th day of the 3rd lunar month, people
  remember the Hùng kings (Giỗ Tổ Hùng Vương, đền Hùng, Phú Thọ).
  SFX `chirp` 0.5, `thud` small (vol 0.3) ×3 at 3.0/3.5/4.0 (buffalo steps), `water` (dur 2, vol 0.2) 6.0,
  `thud` small (vol 0.25) ×4 at 9.0–10.5 (rice pounding), `chime` 14.0 (Giỗ Tổ chip). **Hint (before b4):
  "Bấm để thấy đúc trống đồng"**, hotspot (1450, 600) on the smoke rising from the far house (the
  workshop is behind it).
- **b4 (16 s) — Đúc trống đồng.** Cut to night: a thatched workshop interior, a clay furnace with an orange
  `PointLight` (flicker from two sines) and ember sprites (≤ 300). A two-part clay mould (two half-shells
  around a core) stands on the ground. Stop-motion: a crucible lifts on two poles (held by two silhouettes,
  standing well back), tilts, a glowing stream (emissive cylinder, length grows smoothly) pours into the
  mould; steam sprites; the mould glows red-orange and cools (emissive intensity 2 → 0 over 4 s, colour
  orange → dark); then the mould halves swing open in 3 stepped frames and the new drum stands there,
  shiny gold (bronze material, specular sweep from a moving key light). 2D chips: "đồng pha thiếc" (NOT
  "đồng thau"), "khuôn đất sét", "rất nóng — chỉ thợ giỏi mới làm" (small safety chip). Camera: slow dolly
  from the furnace to the mould, then a 30° arc around the new drum. Narration intent: the Đông Sơn people
  were great bronze workers; they melted copper with tin into bronze — very, very hot, only skilled
  craftsmen did it; they poured it into clay moulds; archaeologists think a big drum needed lots of
  bronze and great skill (hedge on the method). Name the culture: "văn hóa Đông Sơn", named after a
  village in Thanh Hóa where many objects were found.
  SFX `fire` (dur 6, vol 0.2) 0.2, `hum` (vol 0.2) 3.0 (pour), `sparkle` (vol 0.2) 5.0, `whoosh` (soft,
  steam) 8.0, `pop` ×3 (vol 0.35, pitch 0.9) 11.0/11.4/11.8 (mould opens), `chime` 12.5. **Hint (before b5):
  "Xem trống đồng xoay tròn"**, hotspot (960, 520) on the new drum.
- **b5 (18 s) — Trống đồng Ngọc Lũ.** The workshop fades to black; the drum now stands on a dark museum
  plinth with a cool rim light and a warm key. Camera orbits a full 360° at mid-height (radius 3.2,
  smooth, 8 s), then cranes up to a top-down view of the tympanum. The face lights up band by band from
  the centre (stepped, one band per 1,2 s): the **14-ray star** (glow sprite pulses), the dancers and
  stilt houses, the deer, then the **18 flying birds**, which seem to fly as the drum turns slowly
  (rotate the drum, not the texture). Camera then dips to the side: the **boats band** on the mantle
  lights up. 2D labels appear next to each band (fixed screen positions while the camera holds):
  "ngôi sao 14 cánh", "người múa", "nhà sàn", "chim bay", "thuyền". End: a gentle drum strike —
  a ring ripple sprite spreads on the face, `thud` big. 2D chip bottom-left: "Trống đồng Ngọc Lũ — Bảo tàng
  Lịch sử Quốc gia, Hà Nội". Optional ★ `c09/ngoc_lu_drum` photo fades in as a framed "ảnh thật" card at
  the right (x ≈ 1500, y ≈ 380) for 4 s. Narration intent: this famous drum was found at Ngọc Lũ (Hà Nam)
  more than 100 years ago; on its face, like a picture book, the people of Đông Sơn engraved the sun-star,
  dancers, houses, birds and boats — their whole life; drums were probably beaten at festivals (hedge
  "có lẽ"). **★WOW**: "Em có biết không? Trống đồng Ngọc Lũ rộng gần 80 cm và nặng khoảng 86 kg, nặng hơn
  cả một người lớn!" (verify the numbers in §5; fallback wow: "ngôi sao giữa mặt trống có 14 cánh").
  b5 ends on a calm image, NOT on the teaser.
  SFX `hum` (vol 0.15, dur 4) 0.5, `sparkle` 4.5 (star), `chime` ×4 (vol 0.3, pitch 1.0→1.6) 6.0–9.6 (bands),
  `chirp` (vol 0.2) 10.5 (birds), `chime` 12.5 (wow), `thud` big (pitch 0.7, vol 0.5) 15.5 + `hum` 15.6
  (strike). **Hint (before b6): "Xem lại cả chương nhỏ"**, hotspot (960, 420) on the drum face.
- **b6 (20 s) — Tóm tắt** · `recap: { title: 'Tóm tắt' }`. Engine montage, 5 cards (3×2 grid, the 6th
  slot becomes the "Tiếp theo: Bạch Đằng năm 938" plate in the last 2 s). Cards = held frames +
  captions: b1 t ≈ 12 "Sông Hồng, lúa nước" · b2 t ≈ 14 "Rồng và Tiên, trăm trứng" · b3 t ≈ 12 "Nước
  Văn Lang, nhà sàn" · b4 t ≈ 13 "Đúc trống đồng" · b5 t ≈ 11 (top-down face) "Trống Ngọc Lũ". Cards light
  up in time with the summary sentences (b1+b3 → sentence 1, b2 → sentence 2, b4+b5 → sentence 3).
  Narration intent: (1) Beside the Red River, our ancestors grew wet rice and lived in stilt houses in the
  country of Văn Lang. (2) The legend of the Dragon and the Fairy says we all come from one sac of eggs.
  (3) They cast beautiful bronze drums that tell us about their life. Comment: "Vậy là từ rất xưa, ông cha
  ta đã khéo tay và biết sống cùng nhau." Teaser: many centuries later, on a river near the sea, our
  ancestors will use the tide itself to protect the country — "Cùng ra sông Bạch Đằng nhé!"
  SFX `chime` (vol 0.3) at each card (5×), `whoosh` (soft) at the "Tiếp theo" cross-fade, `thud` big
  (pitch 0.7, vol 0.3) on the last word (drum callback).

### c09s03 — Bạch Đằng năm 938 · era "Năm 938, khoảng 1.100 năm trước" · ambient `water` (vol 0.15)

**Set (built once in `init3d`):** a wide estuary diorama: two low-poly banks with a few karst-like rocky
hills toward the sea (Quảng Ninh/Hải Phòng look, hedged as "cửa sông Bạch Đằng"), reeds and mangroves
(instanced), a muddy riverbed mesh (visible when the water is low), a **water plane whose height `wy(b, t)`
is THE tide** (one pure function used for water, boats, stake visibility, mud wetness and fog colour), a
**stake field**: ~70 at quality 1 / 36 at 0.5, InstancedMesh wooden cylinders with a darker iron cone tip
(only the tip is metallic), in 4 staggered rows across the channel; Ngô Quyền's light boats (6–8 small
dugout-style boats with 4 stepped rowers each), the Nam Hán fleet (5–6 large junk-style ships: tall hull,
2 batten sails, stern lantern, oars as instanced sticks, **no crew drawn on deck**), a few smaller Nam Hán
boats (far, tiny rowers) for the retreat, banners (plain ochre/yellow pennants, cloth = stepped 3-frame
wave), a hilltop with a silhouette of Ngô Quyền (cloak, topknot, one arm that can point), a few drum
silhouettes on the banks. A 3D relief map tile for b1 (separate group).

Tide levels (world units; stake tip top = 0): high tide `wy = +1.6` (stakes hidden, ships float over them),
mid `wy = +0.4`, low tide `wy = −1.4` (stakes stand out of the mud). A ship's hull bottom sits at
`wy − 0.9`; when that would go below the stake tips under it, the ship is **held** by the stakes
(`y = max(wy − 0.9, 0.05)`) and tilts — this is the visual logic of the whole battle.

- **Intro (b = -1):** night, mist over a wide dark river mouth; one lantern sprite on a small boat drifts;
  stars faint through the fog. 2D: era plate "Năm 938". Hint for b1 **"Bấm để thấy đoàn thuyền lớn"**,
  hotspot (1300, 470) on the far sea horizon (where the fleet will appear).
- **b1 (18 s) — Hơn 1.000 năm chờ đợi.** Camera pulls up into a high view over the 3D relief map tile
  (green land, blue gulf, parchment edges via a canvas texture; 2D labels "phương Bắc", "Nam Hán",
  "cửa sông Bạch Đằng", a small dot for "Cổ Loa"). A soft time ribbon in 2D at the top: "khoảng 1.000 năm"
  bar filling left → right (smooth). Then 6 ship tokens (tiny 3D junks) slide in stepped hops from the
  north-east along the coast toward the Bạch Đằng mouth (12 fps). Camera then dives to the hilltop at
  dusk: Ngô Quyền's silhouette stands looking at the river, cloak moving in 3 stepped frames. 2D chip
  "Ngô Quyền". Narration intent: for about one thousand years the kingdoms of the north ruled our land;
  people always wanted to be free; in 938 a big fleet from the kingdom of Nam Hán, led by Lưu Hoằng
  Tháo, sailed to the sea mouth; Ngô Quyền, a brave and clever leader, made a plan (do NOT tell the
  937 background: Dương Đình Nghệ, Kiều Công Tiễn).
  SFX `wind` (dur 3, vol 0.2) 0.3, `chime` (vol 0.3) 2.5 (map), `whoosh` (soft) ×3 at 6.0/7.0/8.0 (ships hop),
  `water` (dur 3, vol 0.2) 11.0, `thud` big (pitch 0.7, vol 0.3) 14.0 (one distant drum). **Hint (before
  b2): "Xem nước sông lên xuống"**, hotspot (960, 600) on the river surface below the hill.
- **b2 (18 s) — Thủy triều.** Clean "diorama" view: the camera orbits slowly to a side cut-away of the
  river (a cross-section box: water as a translucent slab, riverbed mud below). The tide is shown twice,
  fast and smooth: `wy` from +1.6 down to −1.4 and back up (period ~7 s); a 2D tide gauge (vertical
  ruler at x ≈ 1650) tracks it with a moving marker and chips "nước lên" / "nước rút"; a child-height
  figure outline (1,2 m) and a door outline (2 m) stand on the bank for scale. Ngô Quyền's silhouette
  points at the water (stepped arm). Narration intent: near the sea, the river water rises and falls
  every day with the tide (thủy triều); Ngô Quyền knew this river very well and watched the water closely.
  **★WOW**: "Em có biết không? Ở cửa sông Bạch Đằng, có ngày nước lên và nước rút chênh nhau khoảng 3 m,
  cao hơn cả một tầng nhà!" (hedge "có ngày… khoảng"; see §5).
  SFX `water` (dur 6, vol 0.25) 0.5, `whoosh` (soft) 2.0 (falling), `whoosh` (soft, pitch 1.2) 5.5 (rising),
  `chime` 9.5 (wow), `splash` (small, vol 0.2) 12.0. **Hint (before b3): "Xem cắm cọc dưới lòng sông"**,
  hotspot (960, 640) on the riverbed mud.
- **b3 (18 s) — Cắm cọc rồi giấu dưới nước.** Low tide, grey-green morning mist. On the mud, rows of
  stakes appear in stop-motion: teams of 3 silhouettes carry a log (stepped walk), stand it upright, a
  fourth swings a big wooden mallet (3 frames per strike, `thud` per strike, a small mud-puff sprite);
  the tip shows a dark iron cap (2D chip "cọc gỗ, đầu bịt sắt nhọn"). Rows fill across the channel
  (instance count grows 0 → N, stepped). Then the tide comes in (smooth `wy` −1.4 → +1.6 over ~6 s): the
  water covers the stakes until **not one tip is visible**; fog thickens slightly; the surface looks like
  an ordinary calm river with a lantern boat on it. Camera: starts low beside a stake row, rises to a
  3/4 view, holds while the water rises. 2D chip at the end: "Cọc đã ẩn dưới nước". Narration intent:
  Ngô Quyền had people drive big wooden stakes with sharp iron tips into the riverbed at low tide; when the
  tide came in, the water covered them completely, nobody could see them — a secret trap for ships.
  SFX `thud` small (vol 0.35) ×5 at 3.0–6.2 (mallet), `water` (dur 6, vol 0.25) 9.0 (tide in),
  `splash` (small, vol 0.2) 12.0, `hum` (vol 0.12) 14.0 (calm mystery). **Hint (before b4): "Xem nước
  rút, thuyền mắc cọc"**, hotspot (900, 560) on the calm water above the hidden stakes.
- **b4 (20 s) — Dụ thuyền lớn vào, rồi nước rút.** High tide, night-blue turning to grey dawn. Ngô Quyền's
  light boats row out (stepped rowers) toward the big Nam Hán ships, then turn and row back upstream as if
  running away (2D chip "giả vờ thua chạy"). The big ships follow, sails full, over the stake field;
  the camera drops to water level and **dips under the surface** for 3 s (fog colour → deep green, water
  plane seen from below): the hulls glide just above the hidden stake tips (tension, no contact yet).
  Back above: the light boats are safely past; the tide turns (smooth `wy` +1.6 → −0.6 over ~6 s, 2D tide
  gauge returns small at the right). The ships sink lower until their hulls **settle on the stakes**:
  each ship stops, tilts 8–15° (stepped 3 frames), planks crack (hull split into two halves that open
  slightly, 3 stepped frames, splinter sprites, `impact` small), a mast leans; ships behind bump into
  them and stop too. No people on the big ships; nobody falls into the water. Narration intent: when the
  water was high, Ngô Quyền's small boats came out, then pretended to lose and rowed away; the big ships
  chased them right over the hidden stakes; then the tide fell, the stakes appeared, and the big ships
  got stuck and broke — they could not move any more. Use "mắc cọc", "vỡ", "kẹt" — never "đâm".
  SFX `water` (dur 4, vol 0.2) 0.3, `whoosh` 2.5 (boats turn), `whoosh` (low, pitch 0.7) 5.0 (big sails),
  `hum` (vol 0.2) 7.0 (under water), `water` (dur 5, vol 0.25) 10.5 (tide out), `thud` big (vol 0.4) 14.0,
  `impact` (vol 0.35) 14.6 and 16.0 (wood cracking, ships only), `rumble` (vol 0.2, dur 1.5) 16.2.
  **Hint (before b5): "Xem cờ tiến, mặt trời lên"**, hotspot (1100, 380) on the brightening sky above
  the banks.
- **b5 (20 s) — Chiến thắng, mở ra thời độc lập.** Dawn breaks pink-gold (sky gradient + key light
  sweep, fog thins 0.02 → 0.008). From both banks Ngô Quyền's boats and ochre/yellow pennants advance in
  stop-motion, drums beating (drum silhouettes on the bank with stepped sticks; drums are struck, never
  people). The stuck big ships stay tilted and empty; the remaining Nam Hán boats (far, tiny rowers)
  turn round and row back out to sea (smooth fade into the fog) — "rút về". The light boats stop in a
  line, pennants waving. Then a cross-fade (smooth 1,5 s) to a calm new scene: next year, a palace roof on
  a hill by Cổ Loa's circular walls (low-poly rings) in morning light, a pennant raised; 2D chips
  "Năm 939: Ngô Quyền xưng vương", "đóng đô ở Cổ Loa". Narration intent: the Nam Hán fleet lost and had
  to go home; it was one of the most famous victories in our history; the next year, 939, Ngô Quyền
  became king and set his capital at Cổ Loa, ending about one thousand years of northern rule (hedge:
  "nhiều nhà sử học coi đây là…"). b5 ends on the calm Cổ Loa image, NOT on the teaser.
  SFX `thud` big (pitch 0.8, vol 0.4) ×4 at 1.0–3.0 (drums), `chirp` 5.0 (dawn), `whoosh` (soft) 7.0
  (pennants), `water` (dur 3, vol 0.2) 9.0 (retreat), `chime` 13.0 (939), `sparkle` (vol 0.3) 15.0.
  **Hint (before b6): "Xem lại cả chương nhỏ"**, hotspot (960, 420) on the Cổ Loa hill.
- **b6 (20 s) — Tóm tắt** · `recap: { title: 'Tóm tắt' }`. 5 cards + "Tiếp theo: Con đường tơ lụa" plate.
  Cards: b1 t ≈ 9 (map with ship tokens) "Đoàn thuyền Nam Hán kéo đến" · b2 t ≈ 4 (low tide, gauge at
  bottom) "Thủy triều lên xuống" · b3 t ≈ 6 (stake rows at low tide) "Cắm cọc dưới lòng sông" · b4 t ≈ 16
  (ships stuck and tilted, empty) "Nước rút, thuyền mắc cọc" · b5 t ≈ 17 (Cổ Loa, 939) "Năm 939, Ngô Quyền
  xưng vương". Card lighting: b1+b3 → sentence 1, b2+b4 → sentence 2, b5 → sentence 3.
  Narration intent: (1) Ngô Quyền had stakes driven into the bed of the Bạch Đằng river. (2) The high tide
  hid them, small boats lured the big ships in, then the tide fell and the ships got stuck, so the Nam Hán
  fleet went home. (3) In 939 Ngô Quyền became king. Comment: "Điều tuyệt vời là ông thắng nhờ hiểu dòng
  sông và biết chờ đúng lúc." Teaser: at the same time, far to the west, camel caravans were walking a
  very long road — "Đó là con đường gì nhỉ?"
  SFX `chime` ×5 (vol 0.3), `water` (dur 2, vol 0.15) under card 2, `whoosh` (soft) at the plate,
  `chirp` (vol 0.2) on the last word.

---

## 2. Beat-count table (contract)

| Chapter | Scenes (ids · titles) | Beats per scene (story + recap) | Total |
|---|---|---|---|
| c09 Việt Nam dựng nước & giữ nước (pilot) | c09s01 Văn Lang – trống đồng Đông Sơn · c09s03 Bạch Đằng năm 938 | [6, 6] (5 + 1, 5 + 1) | 12 |

`tests/test_narration.py`: add `c09` to `EXPECT` = `{'c09s01': 6, 'c09s03': 6}` and the two titles to
`TITLES`; the global main total moves by +12 (plus whatever the recap beats of c06/c10/c11 add in the same
iteration — that number belongs to the narration owner). Wow-fact beats: c09s01 b5, c09s03 b2. Recap
beats: c09s01 b6, c09s03 b6 (no "Em có biết không?" there; each ends with `?` or `!`). Scene modules:
`mode: '3d'`, `beats.length === 6`, b6 has `recap: { title: 'Tóm tắt' }` and hint "Xem lại cả chương nhỏ".

Hints at a glance (rule A, ≤ 7 words, each names what the NEXT beat shows):

| Before | c09s01 | c09s03 |
|---|---|---|
| b1 (intro) | Bấm để bay về sông Hồng | Bấm để thấy đoàn thuyền lớn |
| b2 | Xem chuyện Rồng và Tiên | Xem nước sông lên xuống |
| b3 | Xem làng Văn Lang thức dậy | Xem cắm cọc dưới lòng sông |
| b4 | Bấm để thấy đúc trống đồng | Xem nước rút, thuyền mắc cọc |
| b5 | Xem trống đồng xoay tròn | Xem cờ tiến, mặt trời lên |
| b6 | Xem lại cả chương nhỏ | Xem lại cả chương nhỏ |

---

## 3. Fact guard-rails (narration owner pins them in tests; reviewer checks them)

General: never present a legend as fact; hedge dates and methods ("khoảng", "sử cũ chép rằng",
"nhiều nhà sử học cho rằng", "có lẽ"); round numbers; no abbreviations "TCN"/"CN" in `text` (write "trước
Công nguyên" in full or avoid). Chapter 9 covers Việt Nam only up to 1789; nothing later.

### c09s01 — Văn Lang, Đông Sơn
- **Lạc Long Quân & Âu Cơ, bọc trăm trứng, 50 xuống biển / 50 lên núi, the eldest son becomes the first
  vua Hùng** = LEGEND. Always "Truyền thuyết kể rằng…"; the gold "Truyền thuyết" chip is on screen for all
  of b2. "Con Rồng cháu Tiên" and "đồng bào" (cùng một bọc) are fine as what people say.
- **Hùng kings / Văn Lang:** the traditional count "18 đời vua Hùng" and the traditional founding date
  (~2879 trước Công nguyên, i.e. ~4.900 năm) are legend/tradition — do not state them as fact (if
  mentioned at all: "truyền thuyết kể có 18 đời vua Hùng"). Historical framing: "Nhiều nhà sử học cho rằng
  nước Văn Lang ra đời khoảng 2.700 năm trước" (≈ 7th century BCE; matches the registry era). Capital
  Phong Châu (Phú Thọ) = "theo sử cũ".
- **Giỗ Tổ Hùng Vương:** mùng 10 tháng 3 âm lịch; Đền Hùng is in Phú Thọ. (Fine as present-day fact.)
- **Đông Sơn culture:** named after Đông Sơn village (Thanh Hóa), where finds were dug up from the 1920s;
  flourished roughly **2.700–2.000 năm trước** (design: drums **~2.500–2.000 năm trước**). Say "khoảng".
  Wet-rice farming, stilt houses, bronze ploughshares, buffalo — all fine (hedge "có lẽ" on details).
- **Bronze = đồng pha thiếc** (copper + tin). Never "đồng thau" (that is brass, copper + zinc). Casting:
  "đổ đồng nóng chảy vào khuôn" — the exact technique (piece moulds vs lost wax) is debated: hedge
  ("các nhà khảo cổ cho rằng…").
- **Ngọc Lũ drum:** found at Ngọc Lũ (Bình Lục, Hà Nam) in the 1890s while people were digging earth
  for a dyke (say "hơn 100 năm trước"); now in Bảo tàng Lịch sử Quốc gia, Hà Nội; recognised as a national
  treasure (bảo vật quốc gia). Size commonly given as **mặt ~79 cm, cao ~63 cm, nặng ~86 kg** — narration
  says "gần 80 cm", "khoảng 86 kg"; the narration owner verifies against a museum/encyclopaedia source;
  if the weight cannot be confirmed, drop it and use the 14-ray-star wow. Tympanum: **star with 14 rays**,
  scene band (people in feather headdresses dancing/playing, rice pounding, stilt houses), animals
  (deer, birds), outer flying birds; boats on the mantle. **No frog statuettes** on Ngọc Lũ (frogs belong
  to later drums). The animals on Đông Sơn drums usually move anticlockwise — optional detail, hedge.
- Purpose of drums: "có lẽ dùng trong lễ hội, cầu mưa, và là vật quý của người đứng đầu" (hedge).
- Do not claim the 3D model is the exact drum: chip "hình phỏng theo trống Ngọc Lũ".

### c09s03 — Bạch Đằng 938
- **Bắc thuộc:** "khoảng 1.000 năm" / "hơn 1.000 năm" (from the fall of Âu Lạc ~179/111 trước Công
  nguyên to 938) — always hedged, no exact start year in narration. Child wording: "các triều đại phương
  Bắc sang cai trị đất nước ta". Earlier uprisings (Hai Bà Trưng, Bà Triệu, Lý Bí…) are NOT told here
  (future c09s02); at most "ông cha ta nhiều lần đứng lên".
- **Year:** the battle = **cuối năm 938** (winter 938; sources differ on the exact month) → "năm 938".
  Place: the Bạch Đằng estuary (between today's Quảng Ninh and Hải Phòng) — "cửa sông Bạch Đằng".
- **Sides:** Ngô Quyền vs the fleet of **Nam Hán** (a kingdom in today's southern China), commanded by
  **Lưu Hoằng Tháo**, son of the Nam Hán king. Name him once at most (b1). **Never** mention what happened
  to him or to anyone on the ships; never name the 937 events (Dương Đình Nghệ, Kiều Công Tiễn).
- **The plan (sử cũ):** big wooden stakes with sharpened iron-capped tips driven into the riverbed;
  at high tide small boats lure the enemy fleet in by pretending to lose; when the tide falls the ships are
  caught and broken on the stakes. Do not invent the wood species, the number of stakes or of ships/soldiers.
- **Archaeology hedge:** the stake fields dug up along the Bạch Đằng (Yên Giang, Đồng Má Ngựa, Đồng Vạn
  Muối…) are dated to the **1288** battle (Trần Hưng Đạo), not to 938; the 938 stakes have not been
  clearly identified. So: no "real stakes of 938" photo or claim. (1288 belongs to a later c09 scene.)
- **Tide wow:** the Gulf of Tonkin has mostly one high and one low tide per day at this coast, with a range
  that can reach about 3–4 m on big-tide days → "có ngày… chênh nhau khoảng 3 m" (hedged). "Cao hơn một
  tầng nhà" (~3 m) is the comparison.
- **939:** Ngô Quyền xưng vương and set the capital at **Cổ Loa** — standard in the old chronicles; fine.
  "Mở đầu thời kỳ độc lập lâu dài" / "khép lại khoảng 1.000 năm Bắc thuộc" = "nhiều nhà sử học coi
  đây là…" (hedge). Ngô Quyền's later life and death are out of scope.

### Pronunciation hints for `say` (vi-VN voice; Vietnamese names read fine, numbers and units do not)
Numbers: 938 → "chín trăm ba mươi tám"; 939 → "chín trăm ba mươi chín"; 1.000 → "một nghìn"; 1.100 →
"một nghìn một trăm"; 2.700 → "hai nghìn bảy trăm"; 2.000 → "hai nghìn"; 2.500 → "hai nghìn năm trăm";
100 → "một trăm"; 50 → "năm mươi"; 14 → "mười bốn"; 18 → "mười tám"; 80 → "tám mươi"; 86 → "tám mươi sáu";
"mùng 10 tháng 3" → "mùng mười tháng ba". Units: `cm` → "xăng-ti-mét", `kg` → "ki-lô-gam", `m` → "mét".
Names (no respelling needed, but check by ear): Lạc Long Quân, Âu Cơ, Văn Lang, Phong Châu, Đông Sơn,
Ngọc Lũ, Ngô Quyền, Lưu Hoằng Tháo, Nam Hán, Bạch Đằng, Cổ Loa. If the voice stumbles on "Hoằng", try
"Hoằng" → "Hoàng" ONLY in `say` (listen first). No foreign names in these two scenes.

---

## 4. Child-safety checklists (reviewer ticks every row)

Global for c09s01 and c09s03: no blood, wounds, bodies, death, weapons in anyone's hand, weapons aimed at
anyone, fire on boats or houses, explosions, screaming, casualty or army numbers, hate words. Characters
carry poles, oars, mallets, flags, drums, rice pestles, crucible poles only.

### 4.1 c09s01 — Văn Lang – trống đồng Đông Sơn

| Beat | Show (allowed) | Must NOT show / say | Reviewer tick |
|---|---|---|---|
| b2 legend | dragon & fairy cut-outs meeting, egg sac, hatching, two groups walking away calmly | the monster-slaying legends, sad parting tears, the "Truyền thuyết" chip missing | chip visible all beat |
| b4 casting | glowing metal in mould, workers standing well back, safety chip | anyone touching hot metal, burns, sparks hitting people | people ≥ 1 body-length from the pour |
| b5 drum | dancers, houses, birds, rowers on boats | the warrior figures with axes/spears/bows that exist on real drum boats (draw rowers only) | no weapon shapes in the canvas texture |

### 4.2 c09s03 — Bạch Đằng năm 938 (war scene: beat by beat)

Narration word list to pin in `tests/test_narration.py` for c09s03 (in addition to the existing gore list
and the iteration-4 war list): `chết`, `giết`, `máu`, `bị thương`, `xác`, `bắn`, `chém`, `đâm`, `thương
vong`, `tử trận`, `tiêu diệt`, `bắt sống`, `chìm`, `đắm`, `chết đuối`, `lửa`, `đốt`, `vạn quân`, `nghìn
quân`, `giặc` (default, see Q1). Allowed: `trận`, `đánh thắng`, `thắng`, `thua`, `rút về`, `quân Nam Hán`,
`thuyền chiến`, `mắc cọc`, `vỡ`, `kẹt`, `tràn lên` (only for boats/flags advancing).

| Beat | Show (allowed) | Must NOT show / say | SFX check | Reviewer tick |
|---|---|---|---|---|
| intro | night estuary, one lantern boat | soldiers, weapons | `water` only | calm, not scary |
| b1 map & fleet | relief map, ship tokens, Ngô Quyền silhouette on a hill, "khoảng 1.000 năm" bar | 937 murder background, maps with attack arrows in red, "kẻ thù độc ác", numbers of soldiers | `wind`, `chime`, soft `whoosh`, one distant `thud` | no side shown as evil; Lưu Hoằng Tháo named at most once, no fate |
| b2 tide | cross-section, gauge, scale figures, pointing arm | anyone in the water, drowning hints | `water`, `whoosh`, `chime` | wow hedged "có ngày… khoảng 3 m" |
| b3 stakes | teams carrying logs, mallet strikes on wood, iron tips, water hiding stakes | stakes aimed at people, anyone near a tip when it is struck, "để giết quân…" | `thud` small only on wood | people never stand in front of a tip |
| b4 lure & stuck | light boats turn back, big ships (no crew drawn) settle, tilt, crack, mast leans | crew on deck, anyone falling into water, fire, burning arrows, arrows at all, ships fully sinking, "đâm thủng" | `impact`/`rumble` only on wood, ≤ 0.35 vol, no `boom`/`roar`/`screech` | frame count of people on the big ships = 0 |
| b5 victory & 939 | dawn, pennants and boats advancing, drums struck, far boats rowing home, Cổ Loa, palace roof | captives, kneeling enemies, celebrations over anyone, weapons raised, trophies | drums `thud`, `chirp`, `chime`, `sparkle` | joy is about freedom, not about the other side's loss |
| b6 recap | the five cards, "Tiếp theo" plate | any new war detail | `chime` ×5 | summary repeats only allowed words |

---

## 5. Optional licence-safe reference images (★ all optional; the pilot must work without them)

Licences: PD / CC0 / CC BY / CC BY-SA only; verify the licence TEMPLATE in each file's wikitext on Commons
(not the uploader's claim); fetch through `tools/fetch_images.py` so `assets/credits.json` gets the row.
Source ideas are search hints, not verified file names. Photos `.jpg` ≤ 2400 px.

| Asset id | What | Source idea (licence) | Use |
|---|---|---|---|
| `c09/ngoc_lu_drum` ★ | Photo of the Ngọc Lũ drum (side or 3/4 view) in the National Museum of Vietnamese History | Commons category "Ngọc Lũ drum" / "Trống đồng Ngọc Lũ" — user photos usually CC BY-SA 3.0/4.0; check each | c09s01 b5 framed "ảnh thật" card; recap card 5 alternative |
| `c09/ngoc_lu_tympanum` ★ | Drawing/rubbing of the Ngọc Lũ tympanum | Early-20th-c. drawings in BEFEO (H. Parmentier 1918, V. Goloubew 1929; authors died 1949/1945 → PD-old-70 — confirm the file's template) or a modern CC BY-SA vector on Commons | **reference only** for drawing the canvas texture by hand (do not ship; if a CC BY-SA drawing is traced closely, ship it as a credited asset instead) |
| `c09/dong_son_drum_2` ★ | Another Đông Sơn drum (e.g. Hoàng Hạ, Sông Đà, or a museum drum abroad) | Commons museum photos (CC BY / BY-SA; PD-Art for old plates) | b4 end or b5 comparison inset |
| `c09/bronze_plough` ★ | Đông Sơn bronze ploughshare (lưỡi cày đồng) | Commons museum photos (CC BY-SA) | c09s01 b3 small inset next to the chip |
| `c09/bach_dang_today` ★ | Today's Bạch Đằng estuary / river landscape | Commons landscape photos (CC BY / BY-SA) | c09s03 b5 or recap: "dòng sông ngày nay" |

Do NOT use: photos of the Bạch Đằng stake fields as "938" (they are from 1288); any portrait or modern
statue of Ngô Quyền (no authentic likeness; Vietnamese freedom-of-panorama for statues is unclear);
stamps, banknotes, film stills, NC/ND files, or tympanum drawings with unknown authors.

Drawn in code: delta terrain, river, paddies, stilt houses, buffalo, egrets, legend stage and cut-outs,
eggs and children, workshop, furnace, mould, the 3D drum and its engraved canvas textures, museum plinth,
estuary banks, karst hills, relief map, tide cross-section and gauge, stakes, mallets, light boats, junk
ships, pennants, drums, Ngô Quyền silhouette, Cổ Loa rings and palace roof.

---

## 6. Notes for the 3D builders and the engine owner

- **One tide function.** `wy(b, t)` in `scenes/c09/_lib.js` (pure) drives water height, ship heights,
  mud wetness (roughness), fog colour and the 2D gauge. Ships use `y = max(wy − 0.9, stakeTop + 0.05)` over
  the stake field so the "stuck" moment is a consequence, not a separate animation; tilt/crack are stepped.
- **Under-water shot (c09s03 b4).** Render the water plane double-sided; when the camera y < `wy`, switch
  fog colour/density (deep green, denser) and add slow light-shaft sprites. Keep ≤ 3 s.
- **Drum texture.** Draw once in `init3d` into one canvas (1024² at quality 1, 512² at 0.5) with
  deterministic geometry (no rng needed); reuse it as `map`, `bumpMap` (bumpScale small) and to derive the
  roughness map. Band highlights in b5 = an emissive overlay texture with one band lit, swapped by step.
- **Recap frames.** The montage needs the WebGL frame for each held `t`; cameras and visibility are pure
  functions of `(b, t)`, so rendering `render3d(T, k, heldT, S)` then reading the canvas into a cached
  layer must reproduce the beat exactly (no state carried between frames — reset every transform you touch).
- **Tablet.** Heavy beats: c09s01 b2 (100 eggs + 100 sprites), b4 (embers), c09s03 b3/b4 (stakes + water +
  fog + under-water). Check them with `--quality low`. Fallback without WebGL: the engine's friendly 2D
  frame; the 2D overlay must not crash when `T` is absent.
- **Continuity flag (not this iteration's files):** c10s01 b1 opens with "Ta nhảy một bước thật xa, tới
  lúc con người đã xây thành phố" (written to follow c06); after c09 it reads a little oddly. Report to the
  narration owner; no change unless the user asks.

---

## 7. Open questions for the user (defaults chosen; builders follow the default unless told otherwise)

- **Q1 (c09s03 words):** default says "quân Nam Hán" / "đoàn thuyền Nam Hán" and bans "giặc" to keep the
  tone calm. Allow "giặc" (the usual word in Vietnamese school books)?
- **Q2 (c09s03 b1):** name Lưu Hoằng Tháo once (default) or only "con trai vua Nam Hán"?
- **Q3 (c09s01 b6 teaser):** in the pilot c09s01 jumps straight to Bạch Đằng ("nhiều thế kỷ sau"). When
  c09s02 (Âu Lạc / Bắc thuộc and the uprisings) is built, the teaser line is rewritten and re-voiced.
  Checked 2026-10-16: the line is right for the pilot (it names the next BUILT scene, the plate reads "Bạch Đằng năm 938",
  and it promises nothing about c09s02); keep it until c09s02 exists.
- **Q4 (c09s01 b5 wow):** drum size + weight (default, numbers to verify) or "ngôi sao 14 cánh"?
- **Q5 (c09s03 b4):** default draws no crew on the big ships at all. Alternative: tiny far crew climbing
  into small boats and rowing away (shows "rút về" but puts people near breaking ships). Default kept.
