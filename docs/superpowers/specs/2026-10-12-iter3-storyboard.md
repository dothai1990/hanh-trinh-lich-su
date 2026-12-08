# Iteration 3 — Storyboard: explore scenes + cards for chapters 1 & 5 (2026-10-12)

Contract for the **narration writer** (`content/explore/c01.json`, `content/explore/c05.json`,
`content/cards/cards.json`), the **image sourcer** (§3), the **4 explore builders** (§5) and the
**engine/integration agent** (`explore: [...]` lists, §5.2). Design: `2026-10-12-iter3-explore-cards-design.md`.
Base rules (narration style, fact guard-rails, child safety, Canvas style) come from the base spec §5–§6.

Counts: **33 explore scenes · 93 beats · 6 reveal beats · 29 cards (10 ch.1 + 19 ch.5; 3 explore-only) · 13 extra images (9 required + 4 optional)**.

---

## 0. Conventions used below

**Ids/files.** `c05s02x1` → `scenes/c05/s02x1.js`; beats `b1..b3`. 8–12 s animation per beat
(`duration` below); narration 10–20 s per beat (≈ 35–60 words, base §6 style: "em", short
sentences, one "Em có biết không?" per explore scene, numbers as digits in `text`, words in `say`).

**Target entries** (for the parent module's `explore: [...]`, added only in the integration step):
`{ id, from, to?, at: {x, y, r} }` — logical 1920×1080 px, `from`/`to` = **0-based** parent beat
indices whose *held end frame* shows the object.
- ⚠️ **`to` is a contract addition** (inclusive last beat index; default = last beat). The design
  says only "available once beat `from` is done", but in many parent scenes the object leaves the
  stage a beat later (c05s01 map → plain → map, c05s03 sky → underwater, c05s04 meadow → measuring
  stage …). Without `to` the ring would float over the wrong picture. Some explores have **two
  entries** (same `id`, different beats/positions) — the engine must allow duplicate ids.
- Every `at` was read from the parent code at the *held* frame (t ≥ duration) and kept clear of the
  **next beat's hotspot** (a tap inside an explore ring opens the explore instead of advancing, so
  rings must never cover the next hotspot). Integration must still eyeball each one with
  `python tools/shots.py <scene> --beats <k> --times hold`.

**Reveal** (`reveal: {cover, need: 0.6, hint}`) is used in exactly **6 beats** (marked 🧽). The frame
at t = 0 of that beat must already show the hidden object (the cover lies on top of it); the
animation starts after the scratch.

**SFX names** — only: `boom rumble whoosh sparkle chime pop hum thud roar screech chirp splash water
wind fire impact` (opts `vol`, `pitch`, `dur`, `size: small|big` for `thud`/`roar`).

**Look.** Same as the parent chapter: c01 = cosmic dark + additive glow (`glowAt`, `backdrop`,
`blazingStar`, `drawGalaxy` from `scenes/c01/_lib.js`); c05 = hazy golden light, puppets via
`L.animal` (`scenes/c05/_lib.js`: `child`, `bus`, `banana`, `tooth`, `feather`, `microraptor`,
`asteroid`, `burrow`, `dimension`, `chip`, `env*`, `fern`, `conifer`, `kelp`, `bird` …).
Builders **import** existing helpers read-only; anything new or modified goes into their own
`scenes/cXX/_explore_<wp>.js` (never edit `_lib.js`). Stop-motion (`g.stepped(t, 10–12)`) for
creatures, morphs, page flips, "building up" sequences; smooth for cosmic glow. Size comparisons
always use things a young child knows: the 1,2 m child (`L.child`), school bus (12 m), giraffe
(5,5 m), 4-storey house (≈ 13 m), banana, dinner plate, rice bag, a phone.

**Cards awarded by an explore** (`cards: [...]` in the explore JSON): each explore also re-awards
its related *main* card (idempotent) so a child who opens an explore from the chapter-page chip
still collects it. Explore-only cards are marked ★.

**Child safety.** No blood, wounds, death scenes. Predators threaten/chase/roar only. "Bone with a
hole" facts are told as puzzle evidence ("khớp nhau!"), never as injury. Extinction = silhouettes
fading. Asteroid explores end reassuring (§c05s06x3 b3).

---

## 1. Explore scenes (33)

### Chapter 1 — Vũ trụ ra đời

#### c01s01 — Vụ nổ lớn (parent beats: 0 dot, 1 bang, 2 soup, 3 cooling; hotspots after each beat: (960,540) → (1100,600) → (880,520) → end)

**c01s01x1 — "Vũ trụ nở như ổ bánh nho"** 🍞 · cards `big_bang`
- Targets: `{from:1, to:1, at:{x:960, y:175, r:120}}` (label "Không gian giãn ra!" + arrows) and
  `{from:3, at:{x:960, y:185, r:120}}` (label "Vũ trụ vẫn đang giãn ra...").
- b1 (10 s) A loaf of raisin bread (code-drawn, warm oven glow) with 6 raisins; one is tagged "Em".
  Stop-motion "oven" steps (10 fps): the loaf doubles in size over 6 s; dashed lines from "Em" to a
  near raisin and a far raisin stretch, chips show "+1 cm" (near) vs "+3 cm" (far). sfx `hum` (dur 8,
  low), `pop` at each size step (vol 0.3). Narration: imagine bread with raisins rising; every raisin
  moves away from every other; the far ones move away faster. Galaxies = raisins, space = the dough.
- b2 (11 s) Silhouette observatory dome under stars; a telescope swings; a panel of 4 small galaxies
  at increasing distance, each with a light-wave squiggle that stretches and shifts blue → red the
  farther it is, plus "đang lùi xa" arrows of growing length. sfx `whoosh` 0.5, `chime` 6.0.
  Narration: about 100 years ago (1929) astronomer Edwin Hubble (after Georges Lemaître's idea)
  found almost every galaxy moving away, farther ones faster; their light is stretched → redder,
  like a stretched spring.
- b3 (10 s) A balloon with painted dots inflates in 4 stepped puffs; a magnifier jumps from dot to
  dot, each time arrows point *away* from that dot; big "?" over "Tâm ở đâu?". sfx `whoosh` small per
  puff, `sparkle` 8. Narration: from any galaxy, all others seem to move away, so there is no
  middle; the Big Bang happened everywhere at once. (Balloon must NOT pop.)

**c01s01x2 — "Nóng ơi là nóng!"** 🌡️ · cards `big_bang`
- Targets: `{from:2, to:2, at:{x:1540, y:250, r:150}}` (the "Độ nóng" comparison card) and
  `{from:3, at:{x:1790, y:500, r:110}}` (the NÓNG/NGUỘI thermometer bar).
- b1 (11 s) A tall glass thermometer on the left; rungs light one by one as the red column climbs
  (stepped): nồi nước sôi 100 °C (steaming pot) → lò nướng bánh ~250 °C → dung nham núi lửa
  ~1.100 °C (glowing lava drip) → bề mặt Mặt Trời ~5.500 °C (sun disc). sfx `pop` per rung,
  `fire` (dur 3) at the lava rung.
- b2 (12 s) Camera pans up an absurdly long thermometer (zig-zag "scale break" marks): tâm Mặt Trời
  ~15 triệu °C; the column keeps going off the top → white flash label "Vũ trụ lúc 1 giây tuổi:
  khoảng 10 tỷ °C!"; atoms drawn as little circles shatter into loose dots ("quá nóng, nguyên tử
  không đứng yên được"). sfx `rumble` (dur 5), `boom` (vol 0.5) at the top.
- b3 (11 s) The column slides all the way down: passes "≈ 3.000 °C — 380.000 năm" (link to next
  scene) and ends at a frosty bulb "Hôm nay: khoảng −270 °C"; frost crystals grow on the glass;
  a freezer icon "tủ đá −18 °C" for comparison. sfx `wind` (dur 4), `chime` 8.

**c01s01x3 — "Lịch vũ trụ: cả lịch sử trong một năm"** 📅 · cards `big_bang`
- Target: `{from:0, to:0, at:{x:1300, y:560, r:100}}` (the sand grain "một hạt cát"; the dot itself
  is the next hotspot, so it is not used).
- b1 (11 s) A big wall calendar (12 month tiles). "1 tháng 1, 0 giờ" flashes = Vụ Nổ Lớn. A chip:
  "mỗi ngày ≈ 38 triệu năm". Pages flip (stop-motion); on 3–6 tháng 1 tiny blue stars switch on.
  sfx `boom` (vol 0.4) at 0.5, `whoosh` per flip.
- b2 (11 s) Pages race to **đầu tháng 9**: Sun glow + small blue Earth dot ("Mặt Trời và Trái Đất
  ra đời"); **cuối tháng 9**: green specks "sự sống tí hon đầu tiên"; flip to December: **25/12**
  Brachiosaurus silhouette walks across the tile ("khủng long xuất hiện"), **30/12** a tiny streak
  hits the tile (asteroid) and dinosaur silhouettes fade. sfx `whoosh`, `thud` 6.5, `impact`
  (vol 0.3) 9.
- b3 (12 s) Close-up of **31/12** as a clock face; minute hand creeps to **23 giờ 48 phút** —
  human silhouettes appear ("con người hiện đại"); last 6 seconds before midnight: a bronze-drum
  icon "Văn Lang — khoảng 2.700 năm trước" (teases chapter 9); final chip: "100 năm = chưa tới
  1/4 giây!". sfx `chime` at midnight. Narration: everything humans ever did fits in the last
  seconds of the cosmic year.

#### c01s02 — Hạt và nguyên tử đầu tiên (beats: 0 nuclei, 1 atoms/fog, 2 CMB map + TV, 3 Dark Ages; next hotspots (1290,560) → (960,480) → (1090,440) → end)

**c01s02x1 — "Bên trong một nguyên tử"** ⚛️ · cards `first_atoms`
- Target: `{from:1, to:1, at:{x:1380, y:560, r:170}}` (the big featured atom "Nguyên tử đầu tiên!").
- b1 (10 s) Top-down football stadium at night (code-drawn: pitch stripes, stands). A tiny glowing
  bead at the centre spot = hạt nhân; a buzzing blue haze moves around the far stands = electron.
  Zoom-out by steps to show how empty it is. sfx `whoosh` 0.4, `hum` (dur 6, low).
- b2 (10 s) "Nhỏ cỡ nào?": a ruler, a 1 mm tick; a row of atoms counts up on a ticker to
  "10 triệu nguyên tử ≈ 1 mm"; a grain of sand and an ant drawn huge beside it for scale.
  sfx `pop` at counter jumps.
- b3 (10 s) A glass of water; zoom to an H₂O molecule (big O, two small H, labels "oxy", "hydro");
  the H nuclei glow gold with a chip "có từ thời Vụ Nổ Lớn!"; pie chip "≈ 3/4 chất thường trong vũ
  trụ là hydro". sfx `splash` (vol 0.3), `chime` 6.

**c01s02x2 — "Tiếng rè bí ẩn và lũ bồ câu"** 📡 · cards `cmb`
- Target: `{from:2, to:2, at:{x:270, y:625, r:150}}` (the old TV; the map centre is the next hotspot).
- b1 (11 s) 🧽 `reveal: {cover:'dust', need:0.6, hint:'Lau sạch ăng-ten nào!'}`. Under the cover: a
  huge sideways horn antenna on a grassy hill (photo `c01/horn_antenna` or code-drawn funnel), 1964,
  New Jersey (Mỹ); after the scratch, two scientist silhouettes with headphones; a waveform line
  "rè rè rè" that never goes flat. sfx `hum` (dur 6), `chirp` (pigeons) 3, 5.
- b2 (11 s) Pigeons flutter out; the scientists scrub the horn (stepped brush strokes) — the
  waveform still hisses; then hiss arrows arrive from every direction of a sky dome → light-bulb
  flash: "Ánh sáng đầu tiên của vũ trụ!"; a gold medal glints "Giải Nobel 1978". sfx `chirp`,
  `sparkle` 6, `chime` 9. Narration: they even cleaned out pigeon droppings; the hiss stayed, day
  and night, from all over the sky — it was the cooled first light (Arno Penzias, Robert Wilson).
- b3 (10 s) Three satellite icons fly past (COBE 1989 → WMAP 2001 → Planck 2009); the oval map
  sharpens in 3 stop-motion steps from blurry blobs to the detailed speckles (copy/blur the parent
  `cmbLayer`). sfx `whoosh` per satellite, `pop` per step.

**c01s02x3 — "Heli: tìm thấy trên Mặt Trời trước"** 🎈 · cards `first_atoms` · 2 beats
- Target: `{from:0, to:0, at:{x:600, y:480, r:100}}` (first helium nucleus; the second one at
  (1290,560) is the next hotspot).
- b1 (11 s) 1868 total solar eclipse: Moon slides over the Sun, pearly corona; a prism splits the
  light into a rainbow strip; one unexpected yellow line blinks with "?" → label "Heli — theo tên
  thần Mặt Trời Helios". sfx `hum`, `chime` 7.
- b2 (11 s) "27 năm sau" (1895): a rock under a magnifier releases a puff → same yellow line on
  Earth; then colourful balloons rise (helium is lighter than air); chip "heli là chất nhiều thứ
  hai trong vũ trụ (≈ 1/4)". sfx `pop` ×3, `sparkle`. Narration must not claim balloon helium comes
  from the Big Bang (see §2).

#### c01s03 — Ngôi sao đầu tiên (beats: 0 swirl, 1 heating core, 2 ignition, 3 cosmic dawn; the star sits at (800,520); next hotspot after beats 0–2 is (800,520)/(800,540))

**c01s03x1 — "Sao to, sao nhỏ, sao nhiều màu"** ⭐ · cards `first_star`
- Targets: `{from:2, to:2, at:{x:1480, y:340, r:140}}` (the "Em có biết không?" card: first stars
  much heavier than the Sun) and `{from:3, at:{x:800, y:520, r:150}}` (the star itself, last beat).
- b1 (11 s) Size ladder, stepped zoom-out: Earth (blue dot) → Sun ("rộng gấp 109 lần Trái Đất;
  khoảng 1,3 triệu Trái Đất mới lấp đầy") → orbit rings of Mercury…Mars drawn around the Sun → a red
  supergiant (Betelgeuse) swells past the Mars ring. sfx `whoosh` per step, `hum`.
- b2 (10 s) Three stars side by side: red (~3.000 °C), yellow-white Sun (~5.500 °C), blue
  (>10.000 °C); inset: a gas-stove flame, blue base vs orange tip "xanh nóng hơn cam!". sfx `pop`
  per star, `fire` (dur 2, low) at the stove.
- b3 (10 s) Three hourglasses: blue giant's sand pours fast ("vài triệu năm"), the Sun's halfway
  ("tổng cộng khoảng 10 tỷ năm — mới dùng một nửa"), a red dwarf barely trickles ("hàng nghìn tỷ
  năm"). Narration ties back: the huge first stars lived short lives and exploded early, spreading
  new elements. sfx `chime` 8.

**c01s03x2 — "Bí mật trong lò Mặt Trời"** ☀️ · cards `first_star` · 2 beats
- Target: `{from:2, to:2, at:{x:305, y:735, r:150}}` (the "Phản ứng nhiệt hạch" inset).
- b1 (11 s) Cut-away Sun (onion layers); in the core 4 hydrogen nuclei squeeze → helium + a flash of
  light (loop ×3, stepped); counter "mỗi giây: khoảng 600 triệu tấn hydro" with a pile of tiny
  truck icons growing. sfx `pop` per fusion flash, `rumble` (dur 4, low).
- b2 (12 s) A single light-dot zig-zags (random walk) through the dense inner Sun, a clock spins
  "hàng chục nghìn năm"; it pops out of the surface and flies straight to Earth with a timer
  "8 phút 20 giây". End chips: "Mặt Trời 4,6 tỷ tuổi · còn khoảng 5 tỷ năm nữa". sfx `whoosh`,
  `chime` at arrival.

**c01s03x3 — "Kính James Webb đi săn sao đầu tiên"** 🔭 · cards `first_star`, ★`jwst`
- Target: `{from:3, at:{x:1450, y:330, r:150}}` (dawn sky, upper right).
- b1 (11 s) A rocket on a launch pad with a "25/12/2021" chip (Christmas!) lifts off; in space the
  telescope unfolds like origami (stop-motion): 5-layer sunshield (chip "to bằng sân quần vợt"),
  then 18 gold hexagon mirrors open into a 6,5 m honeycomb. Image `c01/jwst` for the final pose,
  code-drawn for the unfolding. sfx `rumble` (dur 3), `boom` (vol 0.4), `whoosh`, `sparkle` 9.
- b2 (11 s) 🧽 `reveal: {cover:'fog', need:0.6, hint:'Lau kính cho sạch nào!'}`. Under the fog: a
  deep-field view (photo `c01/webb_deep_field`, else procedural tiny red/orange smudges). After the
  wipe, one faint red smudge gets a ring + chip "ánh sáng đã bay hơn 13 tỷ năm". sfx `chime` 1,
  `hum`. Narration: looking far = looking back in time; Webb sees infrared light our eyes can't.
- b3 (10 s) Webb parked far away ("1,5 triệu km — gấp khoảng 4 lần đường tới Mặt Trăng") behind its
  shield, icy blue glow "lạnh hơn −220 °C"; a big "?" over the dark: "những ngôi sao đầu tiên —
  vẫn đang được tìm kiếm". sfx `hum`, `sparkle`.

#### c01s04 — Thiên hà (beats: 0 groups, 1 spiral, 2 merger, 3 Hubble UDF photo; next hotspot after beats 0–2 is (960,520))

**c01s04x1 — "Ngân Hà – dòng sông bạc trên trời"** 🌌 · cards `milky_way`
- Target: `{from:1, to:1, at:{x:1500, y:260, r:120}}` (label "Cánh tay xoắn" — our Sun lives in an arm).
- b1 (11 s) Top-down spiral (reuse `drawGalaxy`) with a pulsing marker "Mặt Trời ở đây" two-thirds
  out on an arm; a light-dot crawls across the disc with a counter "100.000 năm"; chip "100–400 tỷ
  ngôi sao". sfx `sparkle` 2, `hum`.
- b2 (11 s) The marker orbits the centre (one lap, stepped); chip "một vòng ≈ 230 triệu năm"; when it
  returns to the start a Herrerasaurus silhouette pops up: "Lần trước Mặt Trời ở đây, khủng long đầu
  tiên vừa xuất hiện!". Zoom into the core: a dark circle with a glowing orange ring (hố đen,
  "nặng khoảng 4 triệu Mặt Trời"). sfx `whoosh`, `pop` 6, `hum` (dur 4, low).
- b3 (10 s) Night sky over a Vietnamese countryside silhouette (rice field, bamboo, a stilt roof);
  the Milky Way band glows; two bright stars on either side labelled "Chức Nữ" (Vega) and
  "Ngưu Lang" (Altair); a dotted bridge of tiny bird silhouettes forms between them. sfx `wind`
  (dur 6, low), `chirp` 6. Narration: the Vietnamese name "sông Ngân", the folk tale and "mưa ngâu".

**c01s04x2 — "Andromeda – thiên hà hàng xóm"** 🌀 · cards `milky_way` · 2 beats
- Target: `{from:2, to:2, at:{x:1480, y:800, r:130}}` (label "Những dải sao dài lấp lánh").
- b1 (11 s) Andromeda as a tilted spiral (photo `c01/andromeda` or `drawGalaxy`); distance bar
  "2,5 triệu năm ánh sáng"; a small inset of a dark-sky meadow where a faint smudge is visible to
  the naked eye ("xa nhất mà mắt em có thể thấy"). sfx `hum`, `sparkle` 7.
- b2 (12 s) Arrows: the two galaxies drift toward each other; a stop-motion "future" strip (reuse the
  parent merger look) ending in one big round galaxy labelled "Milkomeda?"; chip "có thể sau vài tỷ
  năm — các nhà khoa học vẫn đang tính". Stars pass between each other without bumping. sfx
  `whoosh`, `rumble` (dur 3, vol 0.3).

**c01s04x3 — "Hubble và mảnh trời trống rỗng"** 🛰️ · cards `deep_field`
- Target: `{from:3, at:{x:960, y:470, r:170}}` (the UDF photo, last beat).
- b1 (11 s) Hubble (image `c01/hubble_telescope`) orbits a small Earth (95-minute lap, stepped);
  side by side with a school bus outline "dài cỡ một chiếc xe buýt"; 1993: two astronaut
  silhouettes fit it with "kính đeo" (glasses) — the blurry star sharpens. sfx `whoosh`, `pop` 7.
- b2 (11 s) "Năm 1995 — một ý tưởng liều lĩnh": the Big Dipper (Đại Hùng) drawn; a tiny dark square
  next to it zooms in — nothing visible; a hand at arm's length holds a sand grain that covers the
  square; a camera counter ticks "10 ngày liền". sfx `hum`, `pop` on counter.
- b3 (10 s) Galaxies bloom one by one in the square (stop-motion, hundreds → thousands), then fade to
  the UDF photo; chips "khoảng 10.000 thiên hà trong một mảnh trời bé xíu" → "cả bầu trời: hàng trăm
  tỷ, có thể còn nhiều hơn". sfx `sparkle` repeating.

#### c01s05 — Bụi sao làm nên chúng ta (beats: 0 onion, 1 red giant, 2 supernova + Crab, 3 element streams + neutron inset, 4 Sun/Earth/child; next hotspots (700,540) ×3 → (960,540) → end)

**c01s05x1 — "Ngôi sao khách năm 1054"** 📜 · cards `supernova`
- Target: `{from:2, to:2, at:{x:1500, y:505, r:120}}` (label "Tinh vân Con Cua").
- b1 (11 s) Night: an ancient observatory tower (curved roof silhouette, lantern), two robed
  astronomers; a new star flares near the "horns" of a bull constellation; a scroll unrolls with
  brush strokes; day/night cycles stepped: the star stays visible even in daytime "23 ngày".
  sfx `chime` 1.5, `wind` (dur 6, low).
- b2 (11 s) "Gần 1.000 năm sau": the same spot through a telescope ring → Crab Nebula photo
  (`c01/crab_nebula`, existing); zoom to its heart: a tiny star with two lighthouse beams sweeping
  (≈ 30 vòng mỗi giây — draw a slowed pulse with a chip). sfx `hum`, rhythmic `pop` (soft).
- b3 (10 s) Orion (chòm Lạp Hộ) drawn; its red shoulder star Betelgeuse pulses; chips "một ngày nào
  đó sẽ nổ — có thể trong 100.000 năm tới" and "ở rất xa, an toàn cho Trái Đất"; fantasy frame: two
  bright dots in a daytime sky. sfx `sparkle`.

**c01s05x2 — "Sao neutron và cơn mưa vàng"** 💍 · cards `neutron_star`
- Target: `{from:3, to:3, at:{x:1570, y:710, r:150}}` (the "Hai sao neutron va vào nhau" inset).
- b1 (10 s) A neutron star (white-blue ball) laid over a city-map silhouette "rộng khoảng 20 km —
  cỡ một thành phố"; a seesaw scale: one teaspoon of neutron-star stuff vs a whole mountain — the
  spoon side slams down. sfx `thud` (size big) at the slam.
- b2 (11 s) Two neutron stars spiral faster (stepped), merge in a flash; ripples spread across a
  stretched space-grid; on a small Earth an L-shaped detector "nghe" a rising "chirp" line;
  "năm 2017". sfx `whoosh`, `boom` (vol 0.5), `chime` 7.
- b3 (10 s) Golden particles rain outward; a hand with a gold ring fades in, chip "vàng trong nhẫn
  của mẹ cũng ra đời như thế"; chip "vụ va chạm ấy có thể tạo ra lượng vàng nặng hơn cả Trái Đất".
  sfx `sparkle` ×3.

**c01s05x3 — "Em được làm từ những gì?"** 🧒 · cards `stardust`
- Target: `{from:4, at:{x:700, y:560, r:170}}` (the star-dust child, last beat).
- b1 (11 s) A child silhouette fills from the feet up with coloured bands like a recipe jar: Oxy
  ~65 %, Cacbon ~18 %, Hydro ~10 %, Nitơ ~3 %, Canxi ~1,5 %, còn lại ít ít. sfx `pop` per band.
- b2 (10 s) Zoom into a blood stream: round red cells tumble; chip "người lớn có khoảng 4 g sắt —
  đủ làm một chiếc đinh nhỏ" with a nail drawn; then bones/teeth glow white "canxi" next to a glass of
  milk. sfx `chime`.
- b3 (11 s) Atoms leave the silhouette as tiny tagged sparks flying back to their birthplaces: H →
  a Big Bang flash ("13,8 tỷ năm"), C/O → a big star, Fe/Ca → a supernova, Au → a neutron-star
  merger; then they fly back into the child. Final chip "Gần như mọi nguyên tử trong em đều già hơn
  Trái Đất!". sfx `sparkle`, `chime` at the end.

### Chapter 5 — Thời khủng long

#### c05s01 — Những con khủng long đầu tiên (beats: 0 Pangea map, 1 Herrerasaurus dash, 2 Coelophysis pack, 3 map splits; next hotspots (330,840) → (1500,790) → (960,560) → end)

**c05s01x1 — "Thung lũng Mặt Trăng và Herrerasaurus"** 🌙 · cards `herrerasaurus`
- Target: `{from:1, to:1, at:{x:1180, y:760, r:140}}` (Herrerasaurus standing at x≈1180 after the
  dash; it leaves during beat 2, hence `to:1`).
- b1 (11 s) Grey-and-red badlands of Ischigualasto, Argentina (code-drawn eroded ridges, rock
  "mushrooms", pale moon-like light), label "Thung lũng Mặt Trăng". A goat-herder silhouette with
  goats (stepped walk) stops at a bone sticking out of the rock; chip "1959 — ông Victorino Herrera".
  sfx `wind` (dur 6), `chirp` (vol 0.2), `thud` (small) at the find.
- b2 (11 s) The cliff as a layer cake; thin pale ash bands blink; a clock chip "đá tro núi lửa cho
  biết: khoảng 231 triệu năm". A Herrerasaurus skeleton (simple bone strokes) builds up bone by bone,
  then the puppet `c05/eoraptor` (it IS Herrerasaurus) fades over it. sfx `pop` per bone, `thud`.
- b3 (10 s) Line-up on a measuring floor: Herrerasaurus ~4 m, the child 1,2 m, and a tiny Eoraptor
  (code silhouette, ~1 m, chip "Eoraptor — tìm thấy năm 1991, cùng thung lũng"). Eoraptor scurries
  (stepped). sfx `thud` (small) ×4.

**c05s01x2 — "Coelophysis bay lên vũ trụ!"** 🚀 · cards `coelophysis`
- Target: `{from:2, to:2, at:{x:380, y:720, r:120}}` (left-most pack member; the pack leaves the stage
  in beat 3).
- b1 (11 s) 1947, New Mexico (Mỹ): a red-rock hillside dig; a giant rock block cut away shows a jumble
  of many slender skeletons; counter "hàng trăm con!"; a gentle flood-wave silhouette suggests how
  they may have been buried together (hedged). sfx `thud`, `water` (dur 3, low).
- b2 (11 s) X-ray Coelophysis: hollow bones glow (like a bird's); a balance scale: Coelophysis 3 m
  long vs a 6-year-old child — balanced "khoảng 20 kg"; big eye highlighted. sfx `whoosh`, `pop`.
- b3 (11 s) 1998: a space shuttle (photo `c05/endeavour_launch` or code silhouette) launches; inside
  a padded box a Coelophysis skull floats in zero-g; the shuttle docks with a space station
  (silhouette) — chip "khủng long thứ hai từng lên vũ trụ". sfx `rumble` (dur 3), `boom` (vol 0.4),
  `chime` 9.

**c05s01x3 — "Ghép hình Pangea"** 🧩 · cards `pangea`
- Targets: `{from:0, to:0, at:{x:1010, y:560, r:160}}` and `{from:3, at:{x:1000, y:560, r:160}}`
  (the map is only on screen in beats 0 and 3).
- b1 (11 s) Today's world map (stylised, reuse `L.pangea` palette); South America and Africa lift off
  and slide together — "khớp như hai mảnh ghép!"; a portrait-less chip "1912 — Alfred Wegener".
  sfx `whoosh`, `pop` at the click.
- b2 (11 s) Fossil icons pop on both coasts: Mesosaurus (small water reptile) in Brazil and South
  Africa, a fern leaf (Glossopteris) on several continents; a Mesosaurus tries to swim across the
  ocean and turns back ("quá xa!"); the continents rejoin → the icons line up. sfx `splash` small,
  `chime` 7.
- b3 (10 s) Fast-forward: the Atlantic widens with a ruler "khoảng 2–3 cm mỗi năm" next to a
  growing fingernail; then a dreamy "200 triệu năm nữa?" frame where continents huddle again into a
  new supercontinent (dashed outlines, "có thể"). sfx `rumble` (dur 4, low).

#### c05s02 — Những người khổng lồ kỷ Jura (beats: 0 forest, 1 Brachiosaurus, 2 Stegosaurus, 3 Allosaurus; next hotspots (520,880) → (1400,700) → (330,820) → end)

**c05s02x1 — "Brachiosaurus: cổ dài, chân trước dài"** 🦕 · cards `brachiosaurus`
- Target: `{from:1, at:{x:600, y:520, r:150}}` (its body/neck base; it stays in beats 1–3).
- b1 (11 s) Measuring wall: Brachiosaurus head-up ≈ 13 m; beside it a giraffe (5,5 m) and a second
  giraffe stacked on top (stepped "hop" — still shorter), a 4-storey house outline, the child.
  sfx `thud` (big) at each stack.
- b2 (11 s) X-ray neck: long vertebrae light one by one (13 for its close relative), each
  "dài gần 1 m — hơn cả cánh tay em"; the bones are full of air holes like a sponge; inset: giraffe
  and child necks each with 7 bones ("cổ em cũng có 7 đốt!"). sfx `pop` per vertebra.
- b3 (10 s) Front legs vs hind legs highlighted ("thằn lằn cánh tay" = tên của nó); head at a conifer
  top strips leaves with pencil-like teeth, gulps without chewing (stepped jaw); a pile of leaf
  baskets grows "mỗi ngày có thể ăn hàng trăm ký lá". sfx `whoosh` (leaves), `thud` (small).

**c05s02x2 — "Cái đuôi gai mang tên truyện cười"** 🛡️ · cards `stegosaurus`
- Target: `{from:2, at:{x:1500, y:680, r:140}}` (Stegosaurus body; stays in beats 2–3).
- b1 (11 s) Side view; the ~17 plates in two staggered rows light up one by one; tallest plate
  measured "cao khoảng 60 cm"; a soft colour wave runs over the plates ("có lẽ để khoe với bạn
  bè, hoặc giúp điều hòa nhiệt"). sfx `sparkle`, `pop` per plate.
- b2 (11 s) A **home-made** 3-panel comic strip (our own code-drawn caveman pointing at a tail
  diagram — never copy the real cartoon) with chip "1982: một tranh vui đặt tên 'thagomizer'";
  then a real scientist silhouette stamps the word into a book: "các nhà khoa học dùng luôn!". The
  4 tail spikes swing (whoosh arcs like the parent). sfx `whoosh` ×2, `pop`.
- b3 (11 s) Puzzle evidence: an Allosaurus tail bone (drawn) with a round hole slides next to a
  Stegosaurus spike tip → they lock together with a glow "khớp!"; chip "bằng chứng: đuôi gai là vũ
  khí tự vệ thật". sfx `thud` (small), `chime`.

**c05s02x3 — "Mỏ xương Allosaurus"** ⛏️ · cards `allosaurus` · 2 beats
- Target: `{from:3, at:{x:800, y:780, r:130}}` (Allosaurus after it stepped out; last beat).
- b1 (12 s) A dig site on a Utah hillside (tents, string grid); bones everywhere; ticker "hơn 12.000
  chiếc xương" and "ít nhất 46 con Allosaurus"; tools in stop-motion: brush, small pick, then a bone
  is wrapped in white plaster "như bó bột tay gãy" and lifted onto a truck. sfx `thud` (small),
  `pop`, `rumble` (truck, dur 2, low).
- b2 (11 s) Close-up Allosaurus head (puppet head-lift); a tooth zooms: serrated edge next to a
  bread knife; an old tooth drops, a new one pushes up (stepped); size chip "dài khoảng 8,5 m · nặng
  khoảng 2 tấn"; small silhouettes of Stegosaurus and Brachiosaurus behind: "hàng xóm cùng thời".
  sfx `roar` (size small, vol 0.5), `pop`.

#### c05s03 — Bầu trời và biển cả (beats: 0 sky, 1 dive + Ichthyosaurus, 2 Elasmosaurus, 3 Mosasaurus; next hotspots (960,720) → (1700,420) → (700,540) → end)

**c05s03x1 — "Pteranodon: đôi cánh bằng da"** 🪁 · cards `pteranodon`
- Target: `{from:0, to:0, at:{x:600, y:280, r:150}}` (the sky band where the flyers pass; beats 1–3 are
  underwater). Note: the hero flyer drifts, so the ring marks "the sky", not one animal.
- b1 (11 s) Wing anatomy board: a human arm (bones) beside a Pteranodon arm; the 4th finger grows
  absurdly long (stepped) and a skin membrane stretches to the body like a kite; 3 small clawed
  fingers wave. sfx `whoosh`, `pop`.
- b2 (11 s) Pteranodon skims the sea and scoops a fish with a toothless beak (no blood: fish just
  disappears into the beak); chip "Pteranodon = cánh không răng"; crest highlighted; a map chip
  "hóa thạch ở giữa nước Mỹ — xưa kia là biển!". sfx `splash`, `screech` (vol 0.5).
- b3 (10 s) Giant cousin Quetzalcoatlus lands next to a giraffe — as tall; wingspan line "≈ 10–11 m"
  beside a small plane outline and the child. sfx `screech` (pitch 0.7), `thud` (small).

**c05s03x2 — "Mary Anning, cô bé săn hóa thạch"** 🐚 · cards `ichthyosaurus`, `elasmosaurus`
- Target: `{from:1, to:2, at:{x:1150, y:560, r:150}}` (mid-water where the Ichthyosaurus school
  passes; clear of the next hotspots (1700,420) and (700,540)).
- b1 (11 s) 🧽 `reveal: {cover:'dust', need:0.6, hint:'Phủi đất đá đi nào!'}`. Under the cover: a
  grey seaside cliff (Lyme Regis, nước Anh) with an ichthyosaur skeleton in the rock (code-drawn
  bones). After the reveal: a girl in a bonnet with a basket and hammer (portrait `c05/mary_anning`
  as a small inset, or a silhouette) waves; chip "1811–1812: cùng anh trai, khi mới khoảng 12 tuổi".
  sfx `splash` (waves, low), `wind`, `sparkle` at reveal end.
- b2 (11 s) Ichthyosaur skull close-up; the bony eye-ring glows; a dinner plate slides over it
  ("một số loài họ hàng có mắt to cỡ cái đĩa ăn cơm!"); a dark-water inset where big eyes catch the
  faint light. sfx `chime`, `water` (dur 4).
- b3 (11 s) "1823": a long-necked plesiosaur skeleton builds bone by bone on the beach; old-time
  gentlemen silhouettes frown ("thật không?") then nod; chip "bộ xương thằn lằn cổ rắn hoàn chỉnh
  đầu tiên". sfx `pop` per bone, `chime` 9.

**c05s03x3 — "Quái vật dưới mỏ đá phấn"** 🦎 · cards `mosasaurus` · 2 beats
- Target: `{from:3, at:{x:1420, y:540, r:160}}` (Mosasaurus after its lunge; last beat).
- b1 (12 s) Lantern-lit chalk tunnels near Maastricht (Hà Lan), late 1700s; miners' silhouettes
  uncover a giant jaw "dài hơn 1 m"; a scientist chip "đây là con vật không còn sống nữa!" (idea of
  extinction); the name chip "Mosasaurus = thằn lằn sông Meuse". sfx `thud` (pickaxe) ×3, `hum`.
- b2 (11 s) X-ray head: an extra row of teeth on the roof of the mouth glows (like a snake); it
  surfaces to breathe (bubbles, splash) "thở bằng phổi như cá voi"; tail ends in a fin (hedged);
  final line-up: Mosasaurus ~12 m vs bus, and a kỳ đà (monitor lizard) silhouette "họ hàng xa".
  sfx `splash`, `water` (dur 3).

#### c05s04 — Bạo chúa T-rex (beats: 0 Triceratops herd, 1 T-rex arrives, 2 roar, 3 face-off + leaves, 4 size stage; next hotspots (1240,862) → (1450,600) → (960,800) → (960,760) → end)

**c05s04x1 — "Sue – bộ xương T-rex nổi tiếng nhất"** 🦴 · cards `trex`
- Target: `{from:1, to:2, at:{x:1680, y:760, r:140}}` (T-rex standing at x≈1589 facing left; it walks
  off in beat 3; ring kept ≥ 280 px from the (1450,600) hotspot).
- b1 (11 s) 🧽 `reveal: {cover:'sand', need:0.6, hint:'Đào cát tìm xương nào!'}`. Under the sand: a
  sun-baked cliff (South Dakota, Mỹ) with a huge skull and backbone in the rock. After the reveal: a
  woman explorer silhouette (Sue Hendrickson) points; chip "1990 — đặt tên Sue theo người tìm ra".
  sfx `thud` (small), `sparkle` 0.5.
- b2 (11 s) Number cards with props: "khoảng 90 % bộ xương" (skeleton filling in), "hộp sọ dài gần
  1,5 m" (skull lying next to the child — longer than the child!), "dài 12,3 m", "sống khoảng 28
  năm". sfx `pop` per card.
- b3 (10 s) A museum hall (Chicago): the mounted skeleton (photo `c05/sue_skeleton` or puppet
  silhouette) with small visitor silhouettes looking up; the real skull in its own glass case chip
  "sọ thật nặng quá nên để riêng". sfx `chime`, `hum` (low).

**c05s04x2 — "Tay bé xíu, mũi siêu thính"** 👃 · cards `trex` · 2 beats
- Target: `{from:4, at:{x:340, y:790, r:150}}` (T-rex on the measuring stage, last beat).
- b1 (11 s) Zoom on the arm: "dài khoảng 1 m, chỉ 2 ngón" beside an adult's arm outline and the
  child's arm; a dumbbell icon with chip "có lẽ khỏe tới mức nâng được khoảng 200 kg"; the arm can't
  reach the mouth (a funny stepped attempt to scratch its nose). sfx `pop`, `whoosh` (small).
- b2 (12 s) Smell lines waft across a plain into big nostrils (brain cut-out with a big smell area
  glowing); eyes face forward (two vision cones overlap) "đoán khoảng cách giỏi như mắt người"; a
  growth chart: a fluffy-looking hatchling (hedged "có thể") grows in steps, chip "tuổi thiếu niên có
  thể lớn khoảng 2 kg mỗi ngày — bằng một túi gạo!". sfx `wind` (dur 3, low), `chime`, `thud`.

**c05s04x3 — "Triceratops và tám trăm chiếc răng"** 🦷 · cards `triceratops`
- Target: `{from:0, to:3, at:{x:480, y:780, r:150}}` (the herd on the left; gone in beat 4).
- b1 (11 s) "1887": a pair of horn fossils on a table; a thought-bubble shows a giant bison with those
  horns; stop-motion morph: bison → Triceratops skull → whole puppet `c05/triceratops`; chip "tưởng
  là bò rừng!". sfx `thud`, `pop` per morph frame.
- b2 (11 s) Cut-away jaw: a parrot-like beak snips a fern; behind it, stacked columns of teeth like a
  conveyor belt — worn teeth drop, new ones rise (stepped loop); counter "có thể tới khoảng 800 chiếc
  răng". sfx rhythmic `pop`.
- b3 (10 s) Two Triceratops lock horns gently, push-of-war like buffaloes (trâu) — no wounds; chips
  "sừng dài khoảng 1 m", "diềm cổ để khoe"; a T-rex silhouette in the far haze: "sống cùng thời,
  cùng nơi với T-rex". sfx `thud` (big) ×2, `roar` (small, far, vol 0.3).

#### c05s05 — Khủng long hóa thành chim (beats: 0 Velociraptor glade, 1 Archaeopteryx on log, 2 film strip, 3 hen + T-rex silhouette; next hotspots (960,560) → (960,560) → (1380,600) → end)

**c05s05x1 — "Lông vũ có trước khi biết bay"** 🪶 · cards `velociraptor`, ★`sinosauropteryx`
- Target: `{from:0, to:0, at:{x:640, y:760, r:150}}` (Velociraptor; the glade is replaced in beat 1).
- b1 (11 s) "1996, Liêu Ninh (Trung Quốc)": a farmer splits a stone slab like a book; inside, a small
  dinosaur outline with a fuzzy fringe; the puppet `c05/sinosauropteryx` steps out of the slab.
  sfx `thud` (small), `sparkle` 4.
- b2 (11 s) Microscope zoom into the fossil fuzz: tiny colour "pockets" (sausage shapes) → paint
  splashes onto the animal: ginger body, striped tail "như đuôi gấu mèo"; second panel: Microraptor
  (`L.microraptor`) gets a glossy black-with-rainbow sheen "đen óng như quạ". sfx `chime`, `sparkle`.
- b3 (11 s) Three icons with the Velociraptor: a down jacket (giữ ấm), a peacock fan (khoe), a nest
  of eggs (che trứng); Velociraptor forearm close-up with little bumps where feathers attached;
  chip "cả Yutyrannus dài 9 m cũng có lông!" with a big fluffy tyrannosaur silhouette. sfx `chirp`.

**c05s05x2 — "Hòn đá giữ chú chim cổ"** 🪨 · cards `archaeopteryx`
- Targets: `{from:1, to:1, at:{x:1330, y:400, r:110}}` (its head on the log; the body centre is the
  next hotspot) and `{from:2, to:2, at:{x:960, y:520, r:150}}` (the Archaeopteryx film panel).
- b1 (11 s) 🧽 `reveal: {cover:'dust', need:0.6, hint:'Phủi bụi đá nào!'}`. Under the dust: a pale
  limestone slab with the spread-wing "Berlin" Archaeopteryx fossil (photo
  `c05/archaeopteryx_fossil`, else code-drawn). After the reveal, feather imprints glow one by one.
  sfx `sparkle` at reveal, `chime` 6.
- b2 (11 s) Back in time: a warm, shallow lagoon with islands (Solnhofen, Đức); an Archaeopteryx
  glides, falls into fine mud, mud layers settle (stepped); chips "1861: tìm thấy một chiếc lông vũ,
  rồi cả bộ xương" and "chỉ 2 năm sau khi Darwin viết cuốn sách nổi tiếng về tiến hóa". sfx `water`
  (dur 4, low), `chirp`.
- b3 (10 s) Size line-up: Archaeopteryx ≈ a crow/magpie, the hen, the child; counter "chỉ khoảng một
  chục bộ xương trên cả thế giới"; a cow silhouette with chip "người ta kể: có bộ đã được đổi lấy một
  con bò!". sfx `chirp`, `pop`.

**c05s05x3 — "Oviraptor bị oan"** 🥚 · cards `chicken`, ★`oviraptor`
- Target: `{from:3, at:{x:1400, y:680, r:160}}` (the hen, last beat).
- b1 (11 s) 1923, Gobi desert (Mông Cổ): red cliffs, an old expedition car and camels; diggers find a
  skeleton lying on a clutch of eggs; a stamp "OVIRAPTOR = KẺ TRỘM TRỨNG" thumps onto the picture
  (name chosen in 1924). sfx `wind` (dur 5), `thud` at the stamp.
- b2 (11 s) "Mấy chục năm sau": an egg of the same kind is x-rayed — a curled baby of the same family
  inside; then a fossil (photo `c05/citipati_nest` or code-drawn) of a relative sitting on its nest,
  arms spread over the eggs like the hen on screen; the stamp cracks and falls off → "Không phải kẻ
  trộm — là bố mẹ đang ấp trứng!". sfx `chime`, `chirp`.
- b3 (11 s) Bird clues checklist with ticks: xương chạc ba (wishbone like in chicken soup), xương
  rỗng, ngủ rúc đầu dưới cánh (Mei long "rồng ngủ say" curled; the hen copies the pose), mỏ không
  răng. sfx `pop` per tick, `chirp` at the end.

#### c05s06 — Thiên thạch và cuộc đại tuyệt chủng (beats: 0 evening + asteroid, 1 impact, 2 fire/ash, 3 extinction pictogram + crater, 4 burrow dawn; next hotspots (1500,220) → (900,520) → (700,760) → (1180,870) → end)

**c05s06x1 — "Thám tử tìm hố thiên thạch"** 🕵️ · cards `chicxulub`
- Target: `{from:3, to:3, at:{x:520, y:300, r:150}}` (the "180 km" crater circle).
- b1 (11 s) 🧽 `reveal: {cover:'ash', need:0.6, hint:'Phủi lớp tro đi nào!'}`. Under the ash: a
  road-cut cliff (Gubbio, Ý) with pale rock layers and one thin dark line (photo
  `c05/kpg_boundary` or code-drawn); after the reveal, a father-and-son silhouette with a magnifier;
  labels "dưới: thời khủng long", "trên: sau đó"; chip "1980: lớp đất sét mỏng đầy iridi — chất hiếm
  trên Trái Đất nhưng nhiều trong thiên thạch". sfx `sparkle`, `chime` 7.
- b2 (11 s) A globe spins with dots popping wherever the same thin layer was found (all continents);
  zoom into the clay: tiny glass beads and cracked "shocked" crystals — "chỉ có ở những cú va chạm
  khổng lồ". sfx `pop` per dot, `chime`.
- b3 (11 s) Map of Mexico: the Yucatán; a gravity-map ring fades in, half on land, half under the sea,
  "rộng khoảng 180 km, bị vùi sâu dưới đất"; a drilling platform in the sea pulls up a long rock core
  ("2016"). sfx `rumble` (dur 3, low), `thud`.

**c05s06x2 — "Ai đã sống sót?"** 🐢 · cards `small_mammal`
- Target: `{from:4, at:{x:1120, y:850, r:130}}` (the burrow and the mammal, last beat).
- b1 (11 s) A survivors' parade across the dawn landscape (silhouettes, stepped walk/swim): crocodile,
  turtle, frog, small lizard, snake, a small ground bird, a shark in a water inset; grey dinosaur
  silhouettes linger faintly in the haze. sfx `water` (dur 3), `chirp`, `thud` (small).
- b2 (11 s) Four "why" icons light up: nhỏ (ăn ít), trốn trong hang, sống trong nước ngọt, ăn hạt /
  sâu / đồ vụn; a scale bar "hầu như không con vật nào trên cạn to hơn một con chó vừa sống sót".
  sfx `pop` per icon.
- b3 (11 s) Time-lapse: the small mammal family branches into bigger shapes (stepped silhouettes:
  shrew → a cat-sized beast → horse-ish → elephant-ish), birds fan out across the sky; a crocodile
  stays almost the same, chip "cá sấu: họ hàng gần nhất còn sống của chim và khủng long". Hint to
  chapter 6. sfx `chirp`, `chime` 9.

**c05s06x3 — "Thiên thạch to và nhanh cỡ nào?"** ☄️ · cards `chicxulub`
- Target: `{from:0, to:0, at:{x:1330, y:362, r:110}}` (the chips "Thiên thạch rộng ~10 km / to như
  một ngọn núi"; the asteroid itself is the next hotspot and also moves).
- b1 (11 s) Side-by-side: the asteroid (`L.asteroid`) as a 10 km rock vs Mount Everest (8,8 km) — the
  rock is taller; a city skyline is a sliver at the bottom. sfx `rumble` (dur 3, low).
- b2 (11 s) Map of Vietnam: a dot races Hà Nội → TP. Hồ Chí Minh in ~1 minute ("khoảng 20 km mỗi
  giây"), while a plane icon is still taxiing; chip "máy bay mất khoảng 2 giờ". sfx `whoosh`.
- b3 (11 s) Reassurance: night-sky telescopes on Earth sweep the sky; a small spacecraft bumps a tiny
  moon-rock (DART, 2022) and its dotted orbit shrinks a little; chip "luyện tập bảo vệ Trái Đất";
  final chip "Hiện chưa thấy thiên thạch lớn nào sắp đâm vào Trái Đất". sfx `impact` (vol 0.3),
  `chime` 8.

### 1.1 Reveal beats (6)
| Explore | Beat | cover | hint |
|---|---|---|---|
| c01s02x2 | b1 | dust | Lau sạch ăng-ten nào! |
| c01s03x3 | b2 | fog | Lau kính cho sạch nào! |
| c05s03x2 | b1 | dust | Phủi đất đá đi nào! |
| c05s04x1 | b1 | sand | Đào cát tìm xương nào! |
| c05s05x2 | b1 | dust | Phủi bụi đá nào! |
| c05s06x1 | b1 | ash | Phủi lớp tro đi nào! |

---

## 2. Fact guard-rails for explore narration and cards

Write uncertain things with "khoảng", "có thể", "các nhà khoa học cho rằng / ước tính". Numbers below
are the ones to use (mainstream: NASA/ESA pages, major museums, standard textbooks, review papers).

### Chapter 1
- Universe age 13,8 tỷ năm. Expansion: Lemaître (1927) and Hubble (1929); far galaxies recede faster;
  their light is stretched/redder. **Never** say the Big Bang was an explosion in space, at one
  centre, or that the universe expands "into" something.
- Temperatures (all "khoảng"): water boils 100 °C; oven ~250 °C; lava ~1.100 °C; Sun surface
  ~5.500 °C; Sun core ~15 triệu °C; universe at 1 second ~10 tỷ °C; at 380.000 năm ~3.000 °C; the
  first light today ~−270 °C; freezer −18 °C.
- Cosmic calendar (1 day ≈ 38 triệu năm, 1 second ≈ 440 năm): first stars ~3–6/1; Sun & Earth early
  September; first life late September; dinosaurs ~25/12; asteroid ~30/12 morning; modern humans
  ~23:48 on 31/12; Văn Lang (~2.700 năm) ~6 s before midnight; 100 years ≈ 0,23 s ("chưa tới 1/4
  giây"). Use "khoảng" — don't give a date for the Milky Way.
- Atom: nucleus ≈ a bead at the centre of a stadium; "10 triệu nguyên tử xếp hàng ≈ 1 mm".
  Hydrogen ≈ 3/4 of ordinary matter (by mass), helium ≈ 1/4; hydrogen in water dates from the Big Bang.
- Helium: seen in sunlight 1868 (eclipse), named after Helios; found on Earth 1895. **Do not** say
  balloon helium comes from the Big Bang (Earth's helium mostly comes from rocks underground).
- CMB discovery: Penzias & Wilson, 1964–65, Holmdel horn antenna; pigeons + their droppings cleaned
  out; Nobel 1978; satellites COBE (1989), WMAP (2001), Planck (2009). Say "một phần nhỏ" of old-TV
  static (≈ 1 %).
- Sun: 109 × Earth's width; ~1,3 triệu Trái Đất fit inside; light to Earth 8 phút 20 giây; light from
  the core needs "hàng chục nghìn năm" to get out (estimates vary widely); burns ~600 triệu tấn
  hydro/giây; 4,6 tỷ tuổi, ~5 tỷ năm left; total life ~10 tỷ năm.
- Star colours: red ~3.000 °C, Sun ~5.500 °C, blue >10.000 °C. Big stars live a few million years;
  red dwarfs "hàng nghìn tỷ năm" (theory — none has died yet). Betelgeuse: red supergiant in Orion
  (chòm Lạp Hộ), ~550–700 năm ánh sáng away; "có thể" explode within ~100.000 năm; harmless to Earth;
  placed at the Sun it would reach past Mars's orbit.
- First stars: "có thể nặng hơn Mặt Trời hàng chục lần" (keep the parent's wording). **Never** say
  Webb has photographed the first stars — they are still being searched for.
- James Webb: launched 25/12/2021; mirror 6,5 m, 18 gold-coated segments; sunshield ≈ a tennis court;
  ~1,5 triệu km from Earth (≈ 4 × the Moon's distance); colder than −220 °C; sees infrared; has seen
  galaxies from ~300 triệu năm after the Big Bang (light travelling >13 tỷ năm).
- Milky Way: ~100.000 năm ánh sáng across; 100–400 tỷ sao; Sun in a spiral arm, one lap ≈ 230 triệu
  năm (range 225–250); central black hole ≈ 4 triệu Mặt Trời (image released 2022). "Sông Ngân";
  Chức Nữ = Vega, Ngưu Lang = Altair; "mưa ngâu" tháng 7 âm lịch (legend, not science).
- Andromeda: ~2,5 triệu năm ánh sáng; naked-eye smudge in a dark sky; approaching. **Do not** state a
  sure collision date: "có thể sau vài tỷ năm — các nhà khoa học vẫn đang tính lại" (recent studies
  give only about even odds within 10 tỷ năm). Stars almost never collide.
- Hubble: launched 1990; ≈ 13 m (school-bus size); 1993 astronauts added corrective optics ("kính");
  one orbit ≈ 95 phút. Hubble Deep Field 1995: 10 days on a tiny patch near the Big Dipper. Ultra Deep
  Field (2003–04, chòm Thiên Lò): ~10.000 galaxies in a patch "nhỏ như hạt cát cầm ở đầu cánh tay".
- 1054 supernova: recorded by Chinese astronomers (others too); visible in daylight ~23 ngày, at night
  ~2 năm; remnant = Crab Nebula (~6.500 năm ánh sáng); pulsar spins ≈ 30 vòng/giây.
- Neutron star: ~20 km across, mass > the Sun (≈ 1,4×); a teaspoon "nặng hơn cả một ngọn núi"
  (estimates: billions of tonnes). 2017 (GW170817): ripples detected + flash seen; gold and platinum
  made. Gold amount: only "một lượng vàng khổng lồ, có thể còn nặng hơn cả Trái Đất".
- Body (by mass, approx.): O 65 %, C 18 %, H 10 %, N 3 %, Ca 1,5 %; adult iron ≈ 4 g ("một chiếc đinh
  nhỏ"). Say "gần như mọi nguyên tử" are older than Earth.

### Chapter 5
- Herrerasaurus: Ischigualasto ("Thung lũng Mặt Trăng"), Argentina; found 1959 by goat-herder
  Victorino Herrera; ~231 triệu năm (dated from volcanic ash); ~4 m (3–6 m), ~250 kg. The asset
  `c05/eoraptor` IS Herrerasaurus — never call it Eoraptor or dog-sized. Eoraptor: found 1991, ~1 m.
- Coelophysis: ~3 m, ~20 kg ("cỡ một bạn 6 tuổi", hedged); hollow bones; Ghost Ranch, New Mexico (1947)
  "hàng trăm con"; burial by flood = "có thể". Skull flew on Space Shuttle Endeavour (1998) to the Mir
  station — "khủng long thứ hai lên vũ trụ" (the first was a Maiasaura bone, 1985). **Do not** repeat
  the old cannibalism story (disproved).
- Pangea: name ≈ "toàn bộ đất liền"; ~335–175 triệu năm trước; Wegener 1912; Mesosaurus + Glossopteris
  fossils; Atlantic widens ~2–3 cm/năm (fingernail speed). A future supercontinent in ~200–250 triệu
  năm is only a prediction ("có thể").
- Brachiosaurus: head ≈ 13 m up; 18–22 m long; 30–50 tấn (estimates vary widely; card uses 40.000 kg);
  name = "thằn lằn cánh tay" (front legs longer); found 1900, Colorado. Neck: say "các loài cổ dài họ
  hàng của nó có khoảng 13 đốt cổ, mỗi đốt gần 1 m" (Brachiosaurus's own neck is poorly known);
  air-filled bones. Swallowed without chewing; "có thể hàng trăm ký lá mỗi ngày". **Do not** say it
  lived in water/swam to hold its weight, or that it was the biggest dinosaur ever.
- Stegosaurus: ~9 m, ~5 tấn ("nặng như một con voi"); ~17 plates in two staggered rows (best-known
  species), tallest ~60 cm; plate purpose = display and/or heat ("có lẽ"), not mainly armour;
  "thagomizer" from a 1982 cartoon, adopted by scientists; Allosaurus tail bone with a hole matching a
  spike (published 2005). If brain size is mentioned: "chỉ cỡ quả chanh" (hedged). **Never** say it had
  a second brain in its hips.
- Allosaurus: ~8,5 m, ~2 tấn; serrated teeth replaced throughout life; Cleveland-Lloyd quarry (Utah):
  "hơn 12.000 chiếc xương", "ít nhất 46 con Allosaurus"; lived with Stegosaurus and Brachiosaurus.
  Plaster jackets are standard field practice.
- Pteranodon: wingspan up to ~6 m (say "khoảng 6 m", parent); name = "cánh không răng"; ate fish (fish
  remains found with a fossil); crest size differs between individuals ("có thể" male/female);
  fossils from Kansas, once a sea. Mass only "nhẹ hơn ta tưởng" (estimates 20–50 kg). Quetzalcoatlus:
  wingspan ~10–11 m, standing about as tall as a giraffe. Pterosaurs are **not** dinosaurs and **not**
  bird ancestors.
- Mary Anning (1799–1847), Lyme Regis: 1811 her brother Joseph found the skull, she found the rest
  (≈ 12 tuổi) — say "cùng anh trai"; first complete plesiosaur 1823; scientists doubted at first. The
  "She sells sea shells" tongue-twister link is only "người ta thường kể". Largest ichthyosaur eyes ≈
  25 cm ("một số loài họ hàng"); ichthyosaurs gave live birth; not dinosaurs.
- Elasmosaurus: ~10 m, neck ~7 m; in 1868 a scientist (Cope) put the skull on the tail end — say it
  gently ("gắn nhầm đầu vào đuôi").
- Mosasaurus: fossils from chalk mines near Maastricht (Netherlands) from the 1760s–1780s; name 1822
  ("thằn lằn sông Meuse"); helped scientists realise animals can go extinct; extra teeth row on the
  palate; breathed air; live birth; tail fin = "có lẽ" (known from a close relative); ~12 m (some
  estimates more — "khoảng 12 m, có thể hơn"); relative of monitor lizards (kỳ đà) and snakes —
  "họ hàng xa", not a dinosaur. Don't give the skull a precise length; say "hàm dài hơn 1 m".
- T-rex (keep parent numbers): ~12 m, 8–9 tấn, teeth banana-size, strongest bite of known land animals.
  Sue: found 12/8/1990 by Sue Hendrickson, South Dakota; "khoảng 90 %"; 12,3 m; skull "gần 1,5 m";
  "khoảng 28 tuổi"; Field Museum, Chicago; real skull shown separately. Arms ~1 m, 2 fingers; strength
  "có lẽ khoảng 200 kg" (one estimate); the arm's use is unknown — say "chưa ai biết chắc", never
  "vô dụng". Smell: large smell region of the brain; forward eyes = good depth judging. Teen growth
  "có thể khoảng 2 kg mỗi ngày". Skin fossils of adults show scales — **do not** say adult T-rex was
  covered in feathers; babies "có thể" had fluff. **Never** say "T-rex can't see you if you stand still".
- Triceratops: ~9 m, 6–12 tấn (card 8.000 kg); brow horns ~1 m; up to ~800 teeth in batteries ("có thể
  tới khoảng", only some in use); 1887 horns first mistaken for a giant bison; horn-to-horn fights
  inferred from skull marks (tell without injury words); lived with T-rex in North America.
- Feathers: Sinosauropteryx 1996, Liaoning, ~1 m, first non-bird dinosaur with feather-like fuzz;
  colours from melanosomes: reddish-brown with a striped tail (2010); Microraptor black with a sheen
  (2012); Velociraptor forearm quill knobs (2007); Yutyrannus (2012) ~9 m with feathers. Feathers came
  before flight (warmth, display, covering eggs — "có lẽ").
- Archaeopteryx: Solnhofen, Germany; a single feather and the first skeleton both in 1861 (Darwin's
  book 1859); "chỉ khoảng một chục bộ xương"; crow/magpie size (~50 cm); the cow trade story is "người
  ta kể". Call it "một trong những loài giống chim cổ nhất", not the direct ancestor of all birds.
- Oviraptor: found 1923 (Gobi, Mongolia), named 1924 "kẻ trộm trứng"; in the 1990s an embryo of the
  family was found in such an egg, and relatives (Citipati) were found **brooding** their nests — say
  "họ hàng của nó", not "Oviraptor itself". Toothless beak. Mei long ("rồng ngủ say", 2004) slept with
  its head tucked like a bird. Wishbones in T-rex/Velociraptor. Birds ARE dinosaurs.
- Chicxulub: ~10 km (10–15 km); ~66 triệu năm; ~20 km/giây (estimates vary — "khoảng"); Hà Nội →
  TP.HCM ≈ 1.150 km ≈ 1 phút; Everest 8,8 km; crater ~180 km, buried, half under the sea; Alvarez father
  & son 1980, Gubbio (Ý), iridium in a ~1 cm clay layer; layer found worldwide with tiny glass beads and
  shocked quartz; crater confirmed early 1990s; drilled 2016. Big volcanic eruptions in India also
  happened then — "các nhà khoa học vẫn tìm hiểu thêm". ~3/4 of species lost (parent).
- Survivors: crocodiles, turtles, frogs, many small lizards/snakes, small ground birds, small mammals,
  sharks; hardly any land animal bigger than a medium dog (~25 kg) survived (hedged); crocodiles are
  the closest living relatives of birds/dinosaurs. The `c05/small_mammal` image is Juramaia (a Jurassic
  mammal) — use it only as "a small furry mammal", never claim that species survived the asteroid.
- DART (26/9/2022) nudged the moonlet Dimorphos (~160 m) and shortened its orbit (~32 minutes) — it did
  **not** destroy it. Close with: "hiện chưa thấy thiên thạch lớn nào sắp đâm vào Trái Đất".

### Pronunciation hints for `say` (new names)
Lemaître "Lơ-me-trơ" · Penzias "Pen-di-át" · Helios "Hê-li-ốt" · James Webb "Giêm Ốp" · Andromeda
"An-đrô-mê-đa" · Betelgeuse "Bê-tên-giơ" · Ischigualasto "Ít-chi-goa-lát-tô" · Herrera "Ê-rê-ra" ·
Eoraptor "Ê-ô-ráp-tơ" · Wegener "Vê-ghê-nơ" · Mesosaurus "Mê-dô-sau-rớt" · Endeavour "En-đe-vơ" ·
Giraffatitan (avoid) · thagomizer "tha-gô-mai-dơ" · Utah "Diu-ta" · Quetzalcoatlus "Két-xan-cô-át-lớt" ·
Mary Anning "Me-ri A-ninh" · Maastricht "Ma-x-tríc" · Meuse "Mơ-dơ" · Sue "Su" · Hendrickson
"Hen-đríc-xơn" · Sinosauropteryx "Xi-nô-xau-róp-tê-rích" · Microraptor "Mai-crô-ráp-tơ" (parent) ·
Yutyrannus "Diu-ti-ran-nớt" · Solnhofen "Dôn-hô-phen" · Oviraptor "Ô-vi-ráp-tơ" · Citipati
"Xi-ti-pa-ti" · Mei long "Mây Long" · Chicxulub "Chích-xu-lúp" · Alvarez "An-va-rết" · Gubbio
"Gu-bi-ô" · iridi "i-ri-đi" · Dimorphos "Đi-moóc-phốt".

---

## 3. Extra images needed (13 = 9 required + 4 optional ★; code-drawn fallback is fine for ★)

Licences: PD / CC0 / CC BY / CC BY-SA only; fetch via the Commons API (`tools/fetch_images.py`) so
author + licence land in `assets/credits.json`. Cut-outs `.png` ≤ 1400 px, photos `.jpg` ≤ 2400 px.

| Asset id | What | Source idea | Type | Used by |
|---|---|---|---|---|
| `c01/horn_antenna` | Holmdel Horn Antenna | Commons "Horn Antenna-in Holmdel, New Jersey.jpeg" (NASA, PD) | photo | c01s02x2 b1–b2 |
| `c01/jwst` | James Webb telescope, unfolded | Commons NASA renders "JWST spacecraft model *.png" (NASA GSFC, PD) | cut-out | c01s03x3 b1, b3; card `jwst` |
| `c01/webb_deep_field` ★ | Webb's First Deep Field (SMACS 0723) | Commons (NASA, ESA, CSA, STScI — PD-NASA or ESA/Webb CC BY 4.0) | photo | c01s03x3 b2 |
| `c01/hubble_telescope` | Hubble in orbit | Commons "HST-SM4.jpeg" (NASA, PD) | cut-out | c01s04x3 b1 |
| `c01/andromeda` ★ | Andromeda galaxy | Commons GALEX image (NASA/JPL-Caltech, PD) or a CC BY/BY-SA amateur photo | photo | c01s04x2 b1 |
| `c05/sinosauropteryx` | Sinosauropteryx life restoration | Commons category "Sinosauropteryx" restorations (check each licence: CC BY / BY-SA only) | cut-out | c05s05x1; card `sinosauropteryx` |
| `c05/oviraptor` | Oviraptor/oviraptorid life restoration | Commons category "Oviraptor" / "Citipati" restorations (CC BY / BY-SA) | cut-out | c05s05x3; card `oviraptor` |
| `c05/citipati_nest` ★ | Brooding Citipati fossil (cast) | Commons photos of specimen IGM 100/979 (AMNH cast), CC BY-SA | photo | c05s05x3 b2 |
| `c05/mary_anning` | Portrait of Mary Anning (c. 1842) | Commons, Natural History Museum painting (PD-old) | photo (inset) | c05s03x2 b1 |
| `c05/archaeopteryx_fossil` | Berlin specimen slab | Commons "Archaeopteryx lithographica (Berlin specimen).jpg" (CC BY-SA 3.0) | photo | c05s05x2 b1 (under the reveal) |
| `c05/sue_skeleton` | Sue mounted at the Field Museum | Commons category "Sue (dinosaur)" (CC BY / BY-SA photos) | photo | c05s04x1 b3 |
| `c05/kpg_boundary` | K–Pg boundary rock layer | Commons category "Cretaceous–Paleogene boundary" (PD / CC BY-SA) | photo | c05s06x1 b1 (under the reveal) |
| `c05/endeavour_launch` ★ | Space Shuttle Endeavour launch | Commons STS-89 or any Endeavour launch photo (NASA, PD) | photo | c05s01x2 b3 |

Optional ones can be skipped entirely; the scene builders draw a code fallback.
Everything else is code-drawn: raisin bread, thermometer, calendar/clock, stadium atom, prism, Sun
cut-away, hourglasses, Milky Way and Vietnamese countryside, Chinese observatory and scroll, neutron
star/seesaw, body jar, badlands, maps (Pangea, globe, Mexico, Vietnam), skeletons and bone puzzles,
comic strip (our own drawing — never the real cartoon), tools/plaster jacket, survivor silhouettes,
Everest, DART. Eoraptor, Quetzalcoatlus, Yutyrannus, Mei long, bison, giraffe, cow, crocodile, turtle:
silhouettes.

---

## 4. Cards (29 = ch.1: 9 main + 1 explore-only; ch.5: 17 main + 2 explore-only)

Fields exactly as design §2. `visual.beat` and `unlock.beat` are **beat ids** (`"b2"`), `t` in seconds.
Explore-only cards use the explore scene id in `unlock` (the engine must accept explore ids there, for
the "Tìm ở:" hint and the "Xem cảnh" button). `say` is left to the narration writer (default: name +
facts).

```json
{ "voice": "vi-VN-HoaiMyNeural", "rate": "-8%",
  "cards": [
  { "id": "big_bang", "chapter": "c01", "name": "Vụ Nổ Lớn", "nick": "Khởi đầu của mọi thứ", "kind": "concept",
    "visual": { "type": "scene", "scene": "c01s01", "beat": "b2", "t": 3.2 },
    "era": "13,8 tỷ năm trước", "where": "Khắp mọi nơi cùng lúc",
    "facts": ["Không phải quả bom nổ: chính không gian giãn nở ra.", "Lúc 1 giây tuổi, vũ trụ nóng khoảng 10 tỷ độ.", "Vũ trụ vẫn đang giãn ra cho đến hôm nay."],
    "unlock": { "scene": "c01s01", "beat": "b2" } },
  { "id": "first_atoms", "chapter": "c01", "name": "Nguyên tử đầu tiên", "nick": "Hydro và heli", "kind": "concept",
    "visual": { "type": "scene", "scene": "c01s02", "beat": "b2", "t": 8.5 },
    "era": "380.000 năm sau Vụ Nổ Lớn", "where": "Khắp vũ trụ",
    "facts": ["Hydro và heli là hai chất đầu tiên và nhẹ nhất.", "Khoảng 3/4 chất thường trong vũ trụ là hydro.", "Heli được thấy trên Mặt Trời trước, rồi mới tìm ra trên Trái Đất."],
    "unlock": { "scene": "c01s02", "beat": "b2" } },
  { "id": "cmb", "chapter": "c01", "name": "Ánh sáng đầu tiên", "nick": "Tiếng vang của Vụ Nổ Lớn", "kind": "concept",
    "visual": { "type": "scene", "scene": "c01s02", "beat": "b3", "t": 5.8 },
    "era": "380.000 năm sau Vụ Nổ Lớn", "where": "Đến từ mọi hướng trên bầu trời",
    "facts": ["Năm 1965, hai nhà khoa học tình cờ 'nghe' thấy nó bằng một ăng-ten.", "Ngày nay nó chỉ còn lạnh khoảng −270 độ.", "Một phần nhỏ nhiễu hạt trên tivi cũ chính là ánh sáng này."],
    "unlock": { "scene": "c01s02", "beat": "b3" } },
  { "id": "first_star", "chapter": "c01", "name": "Ngôi sao đầu tiên", "nick": "Bình minh của vũ trụ", "kind": "concept",
    "visual": { "type": "scene", "scene": "c01s03", "beat": "b3", "t": 4.6 },
    "era": "100–200 triệu năm sau Vụ Nổ Lớn", "where": "Trong những đám mây khí hydro và heli",
    "facts": ["Có thể nặng hơn Mặt Trời hàng chục lần.", "Sao càng to thì càng nóng và cháy càng nhanh.", "Các nhà khoa học vẫn đang dùng kính James Webb để tìm chúng."],
    "unlock": { "scene": "c01s03", "beat": "b3" } },
  { "id": "milky_way", "chapter": "c01", "name": "Dải Ngân Hà", "nick": "Nhà của Mặt Trời", "kind": "concept",
    "visual": { "type": "scene", "scene": "c01s04", "beat": "b2", "t": 9.0 },
    "era": "Hình thành hơn 10 tỷ năm trước", "where": "Chúng ta đang ở bên trong nó",
    "facts": ["Có khoảng 100–400 tỷ ngôi sao.", "Ánh sáng phải bay khoảng 100.000 năm mới đi hết chiều ngang.", "Mặt Trời đi hết một vòng quanh tâm mất khoảng 230 triệu năm."],
    "unlock": { "scene": "c01s04", "beat": "b2" } },
  { "id": "deep_field", "chapter": "c01", "name": "Ảnh Trường Siêu Sâu Hubble", "nick": "Mảnh trời đầy thiên hà", "kind": "object",
    "visual": { "type": "image", "asset": "c01/hubble_udf" },
    "era": "Chụp năm 2003–2004", "where": "Một mảnh trời nhỏ trong chòm Thiên Lò",
    "facts": ["Mảnh trời này nhỏ như hạt cát cầm ở đầu cánh tay.", "Trong ảnh có khoảng 10.000 thiên hà.", "Kính Hubble dài cỡ một chiếc xe buýt."],
    "unlock": { "scene": "c01s04", "beat": "b4" } },
  { "id": "supernova", "chapter": "c01", "name": "Siêu tân tinh", "nick": "Tinh vân Con Cua", "kind": "event",
    "visual": { "type": "image", "asset": "c01/crab_nebula" },
    "era": "Người xưa thấy nó nổ năm 1054", "where": "Chòm Kim Ngưu, cách khoảng 6.500 năm ánh sáng",
    "facts": ["Có thể sáng ngang cả một thiên hà trong nhiều tuần.", "Năm 1054, người xưa thấy nó sáng cả ban ngày.", "Ở giữa có một sao neutron quay khoảng 30 vòng mỗi giây."],
    "unlock": { "scene": "c01s05", "beat": "b3" } },
  { "id": "neutron_star", "chapter": "c01", "name": "Sao neutron", "nick": "Hòn bi siêu nặng", "kind": "concept",
    "visual": { "type": "scene", "scene": "c01s05", "beat": "b4", "t": 4.8 },
    "era": "Vẫn đang có trong vũ trụ hôm nay", "where": "Lõi còn lại sau một siêu tân tinh",
    "facts": ["Chỉ rộng khoảng 20 km, cỡ một thành phố.", "Một thìa nhỏ chất của nó nặng hơn cả một ngọn núi.", "Khi hai sao neutron va nhau, rất nhiều vàng được tạo ra."],
    "unlock": { "scene": "c01s05", "beat": "b4" } },
  { "id": "stardust", "chapter": "c01", "name": "Bụi sao", "nick": "Chính là em!", "kind": "concept",
    "visual": { "type": "scene", "scene": "c01s05", "beat": "b5", "t": 10.5 },
    "era": "Hàng tỷ năm trước đến nay", "where": "Trong Mặt Trời, Trái Đất và cơ thể em",
    "facts": ["Hydro trong cơ thể em có từ thời Vụ Nổ Lớn.", "Cacbon, oxy, canxi và sắt được nấu trong các ngôi sao.", "Người lớn có khoảng 4 g sắt, đủ làm một chiếc đinh nhỏ."],
    "unlock": { "scene": "c01s05", "beat": "b5" } },
  { "id": "jwst", "chapter": "c01", "name": "Kính viễn vọng James Webb", "nick": "Mắt thần săn sao", "kind": "object",
    "visual": { "type": "image", "asset": "c01/jwst" },
    "era": "Phóng lên ngày 25/12/2021", "where": "Cách Trái Đất khoảng 1,5 triệu km",
    "facts": ["Gương chính rộng 6,5 m, ghép từ 18 mảnh mạ vàng.", "Tấm che nắng to bằng một sân quần vợt.", "Nó nhìn bằng ánh sáng hồng ngoại, thứ ánh sáng mắt ta không thấy."],
    "unlock": { "scene": "c01s03x3", "beat": "b3" } },

  { "id": "pangea", "chapter": "c05", "name": "Pangea", "nick": "Siêu lục địa", "kind": "place",
    "visual": { "type": "scene", "scene": "c05s01", "beat": "b1", "t": 9.0 },
    "era": "Khoảng 335–175 triệu năm trước", "where": "Cả Trái Đất: mọi châu lục dính liền",
    "facts": ["Tên Pangea nghĩa là 'toàn bộ đất liền'.", "Bờ biển Nam Mỹ và châu Phi khớp nhau như hai mảnh ghép.", "Các châu lục vẫn trôi, chậm cỡ móng tay mọc."],
    "unlock": { "scene": "c05s01", "beat": "b1" } },
  { "id": "herrerasaurus", "chapter": "c05", "name": "Herrerasaurus", "nick": "Thợ săn thời đầu", "kind": "dinosaur",
    "visual": { "type": "image", "asset": "c05/eoraptor" },
    "era": "Khoảng 231 triệu năm trước", "where": "Argentina (Nam Mỹ)", "diet": "Ăn thịt",
    "size": { "lengthM": 4, "massKg": 250 },
    "facts": ["Được đặt theo tên người chăn dê tìm ra nó năm 1959.", "Chạy bằng hai chân sau, dài cỡ một chiếc ô tô.", "Là một trong những khủng long cổ nhất từng được tìm thấy."],
    "unlock": { "scene": "c05s01", "beat": "b2" } },
  { "id": "coelophysis", "chapter": "c05", "name": "Coelophysis", "nick": "Khủng long du hành vũ trụ", "kind": "dinosaur",
    "visual": { "type": "image", "asset": "c05/coelophysis" },
    "era": "Khoảng 215–200 triệu năm trước", "where": "Bắc Mỹ (bang New Mexico, Mỹ)", "diet": "Ăn thịt (con vật nhỏ)",
    "size": { "lengthM": 3, "massKg": 20 },
    "facts": ["Xương rỗng nên rất nhẹ, chỉ khoảng 20 kg.", "Người ta tìm thấy hàng trăm bộ xương ở cùng một chỗ.", "Năm 1998, một hộp sọ Coelophysis đã bay lên vũ trụ!"],
    "unlock": { "scene": "c05s01", "beat": "b3" } },
  { "id": "brachiosaurus", "chapter": "c05", "name": "Brachiosaurus", "nick": "Hươu cao cổ khổng lồ", "kind": "dinosaur",
    "visual": { "type": "image", "asset": "c05/brachiosaurus" },
    "era": "Khoảng 154–150 triệu năm trước", "where": "Bắc Mỹ", "diet": "Ăn thực vật (lá cây cao)",
    "size": { "lengthM": 22, "heightM": 13, "massKg": 40000 },
    "facts": ["Khi ngẩng cổ, đầu cao khoảng 13 m, bằng tòa nhà 4 tầng.", "Tên nó nghĩa là 'thằn lằn cánh tay' vì chân trước dài hơn chân sau.", "Xương có nhiều lỗ khí nên nhẹ hơn ta tưởng."],
    "unlock": { "scene": "c05s02", "beat": "b2" } },
  { "id": "stegosaurus", "chapter": "c05", "name": "Stegosaurus", "nick": "Lưng gắn tấm xương", "kind": "dinosaur",
    "visual": { "type": "image", "asset": "c05/stegosaurus" },
    "era": "Khoảng 155–150 triệu năm trước", "where": "Bắc Mỹ (và Bồ Đào Nha)", "diet": "Ăn thực vật thấp",
    "size": { "lengthM": 9, "heightM": 4, "massKg": 5000 },
    "facts": ["Có khoảng 17 tấm xương xếp hai hàng so le trên lưng.", "Bộ gai đuôi được đặt tên theo một tranh vui năm 1982.", "Từng có xương Allosaurus thủng một lỗ vừa khít gai đuôi của nó."],
    "unlock": { "scene": "c05s02", "beat": "b3" } },
  { "id": "allosaurus", "chapter": "c05", "name": "Allosaurus", "nick": "Thợ săn kỷ Jura", "kind": "dinosaur",
    "visual": { "type": "image", "asset": "c05/allosaurus" },
    "era": "Khoảng 155–145 triệu năm trước", "where": "Bắc Mỹ (và Bồ Đào Nha)", "diet": "Ăn thịt",
    "size": { "lengthM": 8.5, "massKg": 2000 },
    "facts": ["Răng có răng cưa như dao cắt bánh mì.", "Răng rụng thì có răng mới mọc thay.", "Một mỏ đá ở Mỹ có xương của ít nhất 46 con Allosaurus."],
    "unlock": { "scene": "c05s02", "beat": "b4" } },
  { "id": "pteranodon", "chapter": "c05", "name": "Pteranodon", "nick": "Cánh không răng", "kind": "pterosaur",
    "visual": { "type": "image", "asset": "c05/pteranodon" },
    "era": "Khoảng 86–84 triệu năm trước", "where": "Bắc Mỹ (trên một biển cổ)", "diet": "Ăn cá",
    "size": { "wingspanM": 6 },
    "facts": ["Đôi cánh là lớp da căng trên một ngón tay rất dài.", "Tên nó nghĩa là 'cánh không răng': mỏ không có răng.", "Là bò sát biết bay, KHÔNG phải khủng long."],
    "unlock": { "scene": "c05s03", "beat": "b1" } },
  { "id": "ichthyosaurus", "chapter": "c05", "name": "Ichthyosaurus", "nick": "Thằn lằn cá", "kind": "marine",
    "visual": { "type": "image", "asset": "c05/ichthyosaurus" },
    "era": "Khoảng 200–190 triệu năm trước", "where": "Biển cổ ở châu Âu (nước Anh)", "diet": "Ăn cá và mực cổ",
    "size": { "lengthM": 3 },
    "facts": ["Mẹ đẻ con ngay dưới nước, giống cá heo.", "Một số loài họ hàng có mắt to cỡ cái đĩa.", "Cô bé Mary Anning cùng anh trai tìm ra một bộ xương năm 1811–1812."],
    "unlock": { "scene": "c05s03", "beat": "b2" } },
  { "id": "elasmosaurus", "chapter": "c05", "name": "Elasmosaurus", "nick": "Cổ dài dưới biển", "kind": "marine",
    "visual": { "type": "image", "asset": "c05/elasmosaurus" },
    "era": "Khoảng 80 triệu năm trước", "where": "Biển cổ giữa Bắc Mỹ", "diet": "Ăn cá",
    "size": { "lengthM": 10.3, "massKg": 2000 },
    "facts": ["Riêng cái cổ đã dài khoảng 7 m.", "Nó chèo bốn chân như bốn mái chèo.", "Lần đầu dựng xương, một nhà khoa học đã gắn nhầm đầu vào đuôi!"],
    "unlock": { "scene": "c05s03", "beat": "b3" } },
  { "id": "mosasaurus", "chapter": "c05", "name": "Mosasaurus", "nick": "Thằn lằn sông Meuse", "kind": "marine",
    "visual": { "type": "image", "asset": "c05/mosasaurus" },
    "era": "Khoảng 82–66 triệu năm trước", "where": "Biển khắp thế giới (tìm thấy đầu tiên ở Hà Lan)", "diet": "Ăn thịt (cá, rùa, bò sát biển)",
    "size": { "lengthM": 12 },
    "facts": ["Vòm miệng có thêm một hàng răng, giống loài rắn.", "Nó phải ngoi lên mặt nước để thở như cá voi.", "Là họ hàng xa của kỳ đà và rắn, không phải khủng long."],
    "unlock": { "scene": "c05s03", "beat": "b4" } },
  { "id": "triceratops", "chapter": "c05", "name": "Triceratops", "nick": "Mặt ba sừng", "kind": "dinosaur",
    "visual": { "type": "image", "asset": "c05/triceratops" },
    "era": "Khoảng 68–66 triệu năm trước", "where": "Bắc Mỹ", "diet": "Ăn thực vật",
    "size": { "lengthM": 9, "heightM": 3, "massKg": 8000 },
    "facts": ["Có thể có tới khoảng 800 chiếc răng, mọc thay liên tục.", "Sừng trên mắt dài khoảng 1 m.", "Năm 1887, sừng của nó từng bị tưởng là sừng bò rừng!"],
    "unlock": { "scene": "c05s04", "beat": "b1" } },
  { "id": "trex", "chapter": "c05", "name": "Tyrannosaurus rex", "nick": "Bạo chúa T-rex", "kind": "dinosaur",
    "visual": { "type": "image", "asset": "c05/tyrannosaurus" },
    "era": "68–66 triệu năm trước", "where": "Bắc Mỹ", "diet": "Ăn thịt",
    "size": { "lengthM": 12, "heightM": 4, "massKg": 8500 },
    "facts": ["Răng to cỡ quả chuối.", "Cú cắn mạnh nhất trong các loài vật trên cạn mà ta biết.", "Cánh tay chỉ dài khoảng 1 m và có 2 ngón."],
    "unlock": { "scene": "c05s04", "beat": "b2" } },
  { "id": "velociraptor", "chapter": "c05", "name": "Velociraptor", "nick": "Gà tây có móng vuốt", "kind": "dinosaur",
    "visual": { "type": "image", "asset": "c05/velociraptor" },
    "era": "Khoảng 75–71 triệu năm trước", "where": "Mông Cổ (châu Á)", "diet": "Ăn thịt (con vật nhỏ)",
    "size": { "lengthM": 1.8, "heightM": 0.5, "massKg": 15 },
    "facts": ["Chỉ to cỡ con gà tây.", "Xương tay có những nốt nhỏ nơi lông vũ mọc ra.", "Mỗi chân có một móng vuốt cong thật to."],
    "unlock": { "scene": "c05s05", "beat": "b1" } },
  { "id": "archaeopteryx", "chapter": "c05", "name": "Archaeopteryx", "nick": "Chim cổ có răng", "kind": "bird",
    "visual": { "type": "image", "asset": "c05/archaeopteryx" },
    "era": "Khoảng 150 triệu năm trước", "where": "Đức (châu Âu)", "diet": "Ăn thịt (côn trùng, thằn lằn nhỏ)",
    "size": { "lengthM": 0.5, "massKg": 1 },
    "facts": ["To cỡ con quạ.", "Có lông vũ, nhưng miệng có răng và đuôi dài có xương.", "Cả thế giới mới tìm được khoảng một chục bộ xương."],
    "unlock": { "scene": "c05s05", "beat": "b2" } },
  { "id": "chicken", "chapter": "c05", "name": "Gà nhà", "nick": "Khủng long thời nay", "kind": "bird",
    "visual": { "type": "image", "asset": "c05/chicken" },
    "era": "Ngày nay", "where": "Khắp thế giới", "diet": "Ăn tạp (hạt, sâu bọ)",
    "size": { "lengthM": 0.6, "massKg": 2.5 },
    "facts": ["Chim là nhánh khủng long duy nhất còn sống.", "Gà có xương chạc ba, giống họ hàng khủng long của nó.", "Tổ tiên của gà nhà là gà rừng châu Á, có cả ở Việt Nam."],
    "unlock": { "scene": "c05s05", "beat": "b4" } },
  { "id": "chicxulub", "chapter": "c05", "name": "Thiên thạch Chicxulub", "nick": "Hòn đá từ trời", "kind": "event",
    "visual": { "type": "scene", "scene": "c05s06", "beat": "b2", "t": 0.35 },
    "era": "66 triệu năm trước", "where": "Bán đảo Yucatán, Mexico",
    "facts": ["Rộng khoảng 10 km, cao hơn cả đỉnh Everest.", "Để lại hố rộng khoảng 180 km, nay bị vùi dưới đất và biển.", "Khoảng 3/4 số loài trên Trái Đất đã biến mất sau đó."],
    "unlock": { "scene": "c05s06", "beat": "b2" } },
  { "id": "small_mammal", "chapter": "c05", "name": "Thú nhỏ thời khủng long", "nick": "Kẻ sống sót tí hon", "kind": "mammal",
    "visual": { "type": "image", "asset": "c05/small_mammal" },
    "era": "Sống cùng khủng long và vượt qua 66 triệu năm trước", "where": "Nhiều châu lục", "diet": "Ăn sâu bọ, hạt",
    "size": { "lengthM": 0.12, "massKg": 0.05 },
    "facts": ["Chỉ to cỡ con chuột.", "Trốn trong hang nên sống sót qua thảm họa.", "Con cháu của thú có vú sau này thành voi, cá voi và cả con người."],
    "unlock": { "scene": "c05s06", "beat": "b5" } },
  { "id": "sinosauropteryx", "chapter": "c05", "name": "Sinosauropteryx", "nick": "Khủng long lông tơ đuôi sọc", "kind": "dinosaur",
    "visual": { "type": "image", "asset": "c05/sinosauropteryx" },
    "era": "Khoảng 124 triệu năm trước", "where": "Liêu Ninh, Trung Quốc", "diet": "Ăn thịt (thằn lằn, con vật nhỏ)",
    "size": { "lengthM": 1, "massKg": 0.6 },
    "facts": ["Khủng long đầu tiên được tìm thấy có lông tơ (năm 1996).", "Lông màu nâu cam, đuôi có sọc như gấu mèo.", "Nó không biết bay: lông giúp giữ ấm và làm đẹp."],
    "unlock": { "scene": "c05s05x1", "beat": "b3" } },
  { "id": "oviraptor", "chapter": "c05", "name": "Oviraptor", "nick": "Kẻ trộm trứng bị oan", "kind": "dinosaur",
    "visual": { "type": "image", "asset": "c05/oviraptor" },
    "era": "Khoảng 75 triệu năm trước", "where": "Sa mạc Gobi, Mông Cổ", "diet": "Có lẽ ăn tạp",
    "size": { "lengthM": 1.6, "massKg": 35 },
    "facts": ["Tên nó nghĩa là 'kẻ trộm trứng', nhưng thật ra nó không trộm.", "Họ hàng của nó được tìm thấy đang ấp trứng như gà mẹ.", "Miệng là chiếc mỏ không có răng."],
    "unlock": { "scene": "c05s05x3", "beat": "b3" } }
  ] }
```

**Size sources/notes** (mainstream popular-science estimates — museum pages, Paul 2016 *Princeton Field
Guide*, Wikipedia consensus figures): Herrerasaurus 3–6 m / 210–350 kg; Coelophysis 15–25 kg;
Brachiosaurus 28–58 t (wide spread); Stegosaurus 3,5–7 t; Allosaurus 1,5–2,5 t; Pteranodon size is a
**wingspan** (mass 20–50 kg, omitted); Ichthyosaurus up to ~3 m (asset is Leptonectes, similar size);
Elasmosaurus ~2 t (est.); Mosasaurus 11–17 m (mass omitted, too uncertain); Triceratops 6–12 t;
T-rex 8–9 t (parent); Velociraptor 15–20 kg; Archaeopteryx 0,5–1 kg; small mammal = generic
mouse-size; Sinosauropteryx ~0,55 kg; Oviraptor 33–40 kg.

⚠️ `size.wingspanM` (Pteranodon) is **not in design §2** — the engine's auto size comparison must
either support it (draw a wing line instead of a body) or the field is dropped. Decide in the engine.

**Unlock map.** Main beats: c01s01 b2 · c01s02 b2, b3 · c01s03 b3 · c01s04 b2, b4 · c01s05 b3, b4, b5 ·
c05s01 b1, b2, b3 · c05s02 b2, b3, b4 · c05s03 b1–b4 · c05s04 b1, b2 · c05s05 b1, b2, b4 · c05s06 b2, b5.
Explore-only: `jwst` ← c01s03x3; `sinosauropteryx` ← c05s05x1; `oviraptor` ← c05s05x3. Every other
explore re-awards its parent card (list in each heading above).

---

## 5. Agent split + integration

### 5.1 Work packages (by parent scene; no two packages share a `scenes/cXX/sYYx*` group)

| WP | Parent scenes | Explores | Beats | Reveals | New images used | Helper file(s) |
|---|---|---|---|---|---|---|
| **WP1** | c01s01, c01s02, c01s03 | 9 | 25 | 2 (c01s02x2, c01s03x3) | horn_antenna, jwst, webb_deep_field★ | `scenes/c01/_explore_wp1.js` |
| **WP2** | c01s04, c01s05, c05s01 | 9 | 26 | 0 | hubble_telescope, andromeda★, endeavour_launch★ | `scenes/c01/_explore_wp2.js`, `scenes/c05/_explore_wp2.js` |
| **WP3** | c05s02, c05s03, c05s04 | 9 | 24 | 2 (c05s03x2, c05s04x1) | mary_anning, sue_skeleton | `scenes/c05/_explore_wp3.js` |
| **WP4** | c05s05, c05s06 | 6 | 18 | 2 (c05s05x2, c05s06x1) | sinosauropteryx, oviraptor, citipati_nest★, archaeopteryx_fossil, kpg_boundary | `scenes/c05/_explore_wp4.js` |

WP4 has fewer scenes but the most image-dependent ones and 2 reveals. Every builder: code-drawn
fallback when an image is not delivered yet (the scene must pass `?check=` either way), pure
deterministic `render`, beats length = JSON beats, `images` keys only for assets that exist.

### 5.2 `explore: [...]` entries per parent scene (integration step only)

```js
// scenes/c01/s01.js
explore: [
  { id: 'c01s01x3', from: 0, to: 0, at: { x: 1300, y: 560, r: 100 } },
  { id: 'c01s01x1', from: 1, to: 1, at: { x: 960, y: 175, r: 120 } },
  { id: 'c01s01x2', from: 2, to: 2, at: { x: 1540, y: 250, r: 150 } },
  { id: 'c01s01x1', from: 3, at: { x: 960, y: 185, r: 120 } },
  { id: 'c01s01x2', from: 3, at: { x: 1790, y: 500, r: 110 } },
],
// scenes/c01/s02.js
explore: [
  { id: 'c01s02x3', from: 0, to: 0, at: { x: 600, y: 480, r: 100 } },
  { id: 'c01s02x1', from: 1, to: 1, at: { x: 1380, y: 560, r: 170 } },
  { id: 'c01s02x2', from: 2, to: 2, at: { x: 270, y: 625, r: 150 } },
],
// scenes/c01/s03.js
explore: [
  { id: 'c01s03x1', from: 2, to: 2, at: { x: 1480, y: 340, r: 140 } },
  { id: 'c01s03x2', from: 2, to: 2, at: { x: 305, y: 735, r: 150 } },
  { id: 'c01s03x1', from: 3, at: { x: 800, y: 520, r: 150 } },
  { id: 'c01s03x3', from: 3, at: { x: 1450, y: 330, r: 150 } },
],
// scenes/c01/s04.js
explore: [
  { id: 'c01s04x1', from: 1, to: 1, at: { x: 1500, y: 260, r: 120 } },
  { id: 'c01s04x2', from: 2, to: 2, at: { x: 1480, y: 800, r: 130 } },
  { id: 'c01s04x3', from: 3, at: { x: 960, y: 470, r: 170 } },
],
// scenes/c01/s05.js
explore: [
  { id: 'c01s05x1', from: 2, to: 2, at: { x: 1500, y: 505, r: 120 } },
  { id: 'c01s05x2', from: 3, to: 3, at: { x: 1570, y: 710, r: 150 } },
  { id: 'c01s05x3', from: 4, at: { x: 700, y: 560, r: 170 } },
],
// scenes/c05/s01.js
explore: [
  { id: 'c05s01x3', from: 0, to: 0, at: { x: 1010, y: 560, r: 160 } },
  { id: 'c05s01x1', from: 1, to: 1, at: { x: 1180, y: 760, r: 140 } },
  { id: 'c05s01x2', from: 2, to: 2, at: { x: 380, y: 720, r: 120 } },
  { id: 'c05s01x3', from: 3, at: { x: 1000, y: 560, r: 160 } },
],
// scenes/c05/s02.js
explore: [
  { id: 'c05s02x1', from: 1, at: { x: 600, y: 520, r: 150 } },
  { id: 'c05s02x2', from: 2, at: { x: 1500, y: 680, r: 140 } },
  { id: 'c05s02x3', from: 3, at: { x: 800, y: 780, r: 130 } },
],
// scenes/c05/s03.js
explore: [
  { id: 'c05s03x1', from: 0, to: 0, at: { x: 600, y: 280, r: 150 } },
  { id: 'c05s03x2', from: 1, to: 2, at: { x: 1150, y: 560, r: 150 } },
  { id: 'c05s03x3', from: 3, at: { x: 1420, y: 540, r: 160 } },
],
// scenes/c05/s04.js
explore: [
  { id: 'c05s04x3', from: 0, to: 3, at: { x: 480, y: 780, r: 150 } },
  { id: 'c05s04x1', from: 1, to: 2, at: { x: 1680, y: 760, r: 140 } },
  { id: 'c05s04x2', from: 4, at: { x: 340, y: 790, r: 150 } },
],
// scenes/c05/s05.js
explore: [
  { id: 'c05s05x1', from: 0, to: 0, at: { x: 640, y: 760, r: 150 } },
  { id: 'c05s05x2', from: 1, to: 1, at: { x: 1330, y: 400, r: 110 } },
  { id: 'c05s05x2', from: 2, to: 2, at: { x: 960, y: 520, r: 150 } },
  { id: 'c05s05x3', from: 3, at: { x: 1400, y: 680, r: 160 } },
],
// scenes/c05/s06.js
explore: [
  { id: 'c05s06x3', from: 0, to: 0, at: { x: 1330, y: 362, r: 110 } },
  { id: 'c05s06x1', from: 3, to: 3, at: { x: 520, y: 300, r: 150 } },
  { id: 'c05s06x2', from: 4, at: { x: 1120, y: 850, r: 130 } },
],
```

Explore JSON order (= end-card / chip order) is x1, x2, x3 per parent, regardless of target order.

### 5.3 Open points for the user / engine
1. **`to` field + duplicate ids** in `explore` targets (needed, see §0) — confirm or the integrator must
   drop the entries marked `to` that would otherwise float over the wrong frame.
2. **Explore ids in `card.unlock`** for the 3 explore-only cards (hint text "Tìm ở: …" and "Xem cảnh").
3. **`size.wingspanM`** for Pteranodon (or drop the size).
4. Card count is **29** (target "~28"): the home label should read the count from `cards.json`.
5. Narration volume: 93 explore beats ≈ 25 min of new voice-over; the voice tool runs incrementally.
6. Parent scenes are being fixed in parallel: if positions change (c01/c05 fix pass), re-check every
   `at` with `tools/shots.py --times hold` before integrating.
