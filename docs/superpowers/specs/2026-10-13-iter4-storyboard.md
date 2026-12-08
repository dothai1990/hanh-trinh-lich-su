# Iteration 4 — Storyboard: main scenes of chapters 6, 10, 11 (2026-10-13)

Contract for the **narration writer** (R1: `content/narration/c06.json`, `c10.json`, `c11.json` +
`tests/test_narration.py`), the **image sourcer** (R2, §6), the **three scene builders** (R3 c06,
R4 c10, R5 c11) and the **reviewer** (R6). Design: [2026-10-13-iter4-c06-c10-c11-design.md](2026-10-13-iter4-c06-c10-c11-design.md)
(scene list, war rules, image policy, first guard-rails). Base contract and style: base spec §3, §5, §6;
tablet budgets: iteration-2 spec §1 and AGENTS rule 21.

Counts: **12 scenes · 58 beats** (c06 = 15, c10 = 23, c11 = 20) · **12 wow-facts** (one per scene) ·
**38 images** (c06 13, c10 14, c11 11; 24 required + 14 optional ★) + 4 reused from older chapters.

---

## 0. Conventions used below

**Ids are fixed.** Scene ids, beat ids (`b1..bn`) and beat counts in §4 are the contract: narration JSON,
scene modules and `tests/test_narration.py` (`EXPECT`, `TITLES`) must match exactly. Titles below are the
UI titles (from the design); eras are the scene era labels (R1 may polish wording, not the dates).

**Beats.** Duration 10–12 s of animation (the narration is usually 12–16 s; the scene keeps idling after
`duration`, AGENTS rule 2). Narration per base §6 and the tests: talk to "em", 25–62 words per beat,
sentences ≤ 20 words (test limit 22), numbers as digits in `text`, words in `say`, no ASCII `"` and
no `<>*_#` in `text`, exactly one `Em có biết không?` per scene (marked **★WOW** below), the last beat of
every scene ends on a teaser that ends with `?` or `!`. "Narration intent" below is NOT final text;
the quoted **★WOW** lines are close to final but R1 may reword them (keep the fact and the hedge).

**SFX** — only the engine names: `boom rumble whoosh sparkle chime pop hum thud roar screech chirp splash
water wind fire impact` (opts `vol`, `pitch`, `dur`, `size: small|big` for `thud`/`roar`). Times are
suggestions; builders align them to the sentence starts of the final narration (≈ 0.27 s per word).

**Look.** Same "documentary at night" style: dark cinematic palette, additive glow, grain, vignette,
slow drift; stop-motion `g.stepped(t, 10–12)` for animals, people, machines, morphs, page flips and
"building up" sequences; smooth for light, sky, water. Per chapter:
- **c06**: c05's hazy golden light turning green and steamy (s01), blue underwater shafts (s02), then
  cold blue-white steppe light with falling snow (s03).
- **c10**: warm parchment/amber tones for maps; golden desert dusk (s01); honey stone + blue sky (s02);
  night-sea navy with lantern amber (s03); soot, brick and furnace orange (s04); storm violet → warm
  bulb yellow (s05).
- **c11**: clear sky blues and sand (s01); **muted blue-grey + candle amber, no red, no flashes** (s02);
  black space + white Moon greys (s03); dark room with screen cyan, ending in the c01 starfield (s04).

**People** are code-drawn silhouettes (route A): no faces, no recognisable uniforms, no flags, no
logos/brands. Real people appear only as the PD photos listed in §6 (Wright Flyer, Aldrin, ENIAC) or as
an optional PD portrait inset. Named people in narration are hedged where history is uncertain.

**Size comparisons** use things a young child knows: the 1,2 m child silhouette (`child()` in c05 `_lib`),
school bus (12 m), a door (2 m), an elephant (3 m tall, ~6 t), a giraffe, a pencil, a beach ball, a
building with N floors, the child's own weight (~22 kg).

**Helpers.** Builders copy what they need from `scenes/c05/_lib.js` (child, bus, chip, dimension,
burrow, seaSurface, underwater, shafts, bubbles, fish shoals, puffs, ground/sky helpers) into their own
`scenes/cXX/_lib.js` with a "copied from" comment (AGENTS rule 22). Reading other chapters' image files
(`c05/small_mammal`, `c01/earth`, `c02/moon`) is allowed.

**Subtitle band.** Every label, chip, ruler and prop that must be read sits at y ≤ ~850 (AGENTS rule 29).

**Tablet.** Snow (c06s03), smoke/steam (c10s04, c11s03), confetti (c10s02, c11s02) and the montage
(c11s04 b5) are the heavy beats: thin loops with `g.quality`, bake static art with `g.layer`, check one
heavy beat per scene with `--quality low`.

---

## 1. Chapter 6 — Thú có vú lên ngôi (c06)

Chapter era: "66 triệu năm trước" (registry). Continuity: c05s06 b5 ends with a small mammal peeking out
of its burrow at dawn; c06s01 b1 opens on that same picture.

### c06s01 — Sau thảm họa · era "Khoảng 66 đến 50 triệu năm trước" · ambient `wind` (vol 0.2)

- **b1 (10 s)** Grey, ash-dusted plain at dawn (same composition as c05s06 b5: burrow lower left). Colour
  returns slowly from grey to soft green; the first ferns uncurl on the bare ground (stepped growth, 4
  frames). The `c05/small_mammal` cut-out peeks out, sniffs (stepped head bob), then 3 more peek out of
  other burrows. Chip "66 triệu năm trước". Narration intent: the dust settled, the Sun came back; ferns
  grew first on the empty ground; the little furry survivors, no bigger than a mouse, came out — the big
  dinosaurs were gone and the world was empty, waiting. SFX `wind` 0.2, `chirp` (vol 0.3) 2.0,
  `sparkle` 5.0, `chirp` 7.5. Hint "Bấm vào chú thú nhỏ!".
- **b2 (11 s)** "Growing up" ladder: a ground line with 4 mammal silhouettes appearing left → right in
  stepped pops, each bigger: chuột → mèo → chó lớn → bò (generic code-drawn shapes, NOT modern animals
  claimed as ancient: label them "to cỡ con chuột / con mèo / con chó lớn / con bò"). Under them a time
  arrow with hedged chips "vài trăm nghìn năm", "chưa đến 1 triệu năm", "khoảng 10 triệu năm". The
  child silhouette stands at the end for scale. Narration intent: with no dinosaurs, mammals had the
  whole world; they grew bigger and split into many kinds (scientists think it happened quickly).
  SFX `pop` at each step (vol 0.4, pitch 1.3 → 0.8), `chime` at the end.
- **b3 (11 s)** Warm, steamy forest (layered parallax: palms, broadleaf trees, vines, mist). Small early
  primates (code silhouettes: big eyes, grasping hands, long tails) leap branch to branch (stepped,
  12 fps); at dusk a bat flutters out of a hollow trunk. Labels "linh trưởng đầu tiên", "dơi". A small
  globe chip shows forests reaching far north (hedged). Narration intent: Earth became very warm;
  forests grew even far towards the poles; in the trees lived little primates with big eyes and hands
  that grip — far, far relatives of monkeys… and of us; bats were already flying. SFX `chirp` 0.5,
  `whoosh` (bat) 7.0, `chirp` 9.0. Hint "Bấm vào cành cây!".
- **b4 (11 s)** Eohippus (`c06/eohippus`) walks out of the undergrowth (stepped walk), stops beside a fox
  silhouette and the child (it reaches about the child's knee — hedge in labels: "to cỡ con cáo").
  Magnifier inset on the feet: 4 toes on the front foot, 3 on the back; then a 3-frame stop-motion strip
  of a horse foot → today's single hoof (labelled "Eohippus → ngựa ngày nay"). Narration intent: the
  first horse, Eohippus — "ngựa bình minh"; fox-sized; nibbled soft leaves in the forest.
  **★WOW**: "Em có biết không? Con ngựa đầu tiên chỉ to cỡ con cáo, và chân trước có tới 4 ngón!"
  SFX `thud` small ×3 (vol 0.3) 0.6/1.2/1.8, `chime` 5.5 (inset), `pop` ×3 for the strip.
  Hint "Bấm vào chú ngựa tí hon!".
- **b5 (12 s)** Gastornis (`c06/gastornis`) strides in (stepped, heavy), towers over the child (2 m vs
  1,2 m; a door outline "cao bằng khung cửa"), cracks a hard nut with its huge beak (stepped crack, shell
  bits). Eohippus trots away calmly — no chase. Camera drifts right to a river mouth and the sea on the
  horizon: a dog-sized silhouette (Pakicetus, drawn) wades into the water → teaser. Narration intent:
  a giant bird that could not fly, taller than a grown-up; scientists once thought it hunted, now many
  think it ate seeds and hard fruit (hedge); teaser: and at the water's edge, a furry animal is about to
  do something amazing — go back to the sea! SFX `thud` big ×2 (vol 0.5), `pop` 5.0 (crack), `splash`
  10.0 (teaser). Hint "Bấm vào con chim khổng lồ!".

### c06s02 — Cá voi trở về biển · era "Khoảng 50 đến 35 triệu năm trước" · ambient `water` (vol 0.15)

- **b1 (11 s)** Warm riverbank, reeds; map chip "Nay là Pa-ki-xtan" (text label "Pakistan" not needed on
  screen — use a small Asia outline with a dot). Pakicetus (`c06/pakicetus`, ~ dog-sized vs child)
  trots along the bank, wades in up to its belly, peeks under the surface. A magnifier inset glows on its
  ear: a whale-like ear bone drawn as a simple shell shape, label "xương tai giống cá voi". Narration
  intent: about 50 million years ago a four-legged land animal, about the size of a dog, lived by the
  rivers and waded for food; scientists found its ear bone shaped like a whale's — a clue!
  SFX `splash` (small) 3.0, `chime` 6.5 (clue). Hint "Bấm vào chú thú bên bờ sông!".
- **b2 (11 s)** Split view at the waterline (surface across the middle: above = mangrove swamp, below =
  green water with light shafts). Ambulocetus (`c06/ambulocetus`, ~3 m, a crocodile-like body) slides
  down the bank and paddles with big webbed hind feet (stepped strokes), then lies still with eyes above
  the water watching a fish shoal (no catch, no lunge). Narration intent: Ambulocetus, "cá voi biết
  đi": walked on land and swam well, lay in the water like a crocodile. SFX `splash` 1.0, `water`
  (dur 4) 2.0, `whoosh` (small) 6.0.
- **b3 (11 s)** Open sea, underwater. Basilosaurus (`c06/basilosaurus`, 15–18 m) glides past like a long
  sea serpent, body wave (strip-bend) at stop-motion 10 fps; a ghost bus outline (12 m) above it for
  scale. Inset circle zooms on its tiny hind legs: "chân sau bé xíu" with the child's arm drawn beside
  for size. Narration intent: generation after generation, legs got smaller and the tail stronger;
  Basilosaurus lived only in the sea, longer than a bus, and its back legs were tiny — too small to walk.
  SFX `water` (dur 5), `whoosh` 2.5, `pop` 6.0 (inset).
- **b4 (12 s)** Stop-motion evolution strip (like c05s05 b3): 5 frames step in with white flashes —
  Pakicetus → Ambulocetus → Rodhocetus → Basilosaurus/Dorudon → modern whale silhouette. On every frame a
  glowing "lỗ mũi" dot moves from the snout tip to the top of the head (becomes the blowhole), hind legs
  shrink frame by frame, the tail becomes a fluke. At the end a hippo (`c06/hippo` ★ or silhouette) fades
  in beside the strip with a dashed "họ hàng" link. Narration intent: legs → flippers, tail → fluke,
  the nose moved to the top of the head so whales breathe without lifting their heads.
  **★WOW**: "Em có biết không? Họ hàng gần nhất của cá voi trên cạn ngày nay là con hà mã!"
  SFX `pop` ×5 (one per frame), `chime` 6.5 (blowhole dot arrives), `sparkle` 9.5 (hippo link).
  Hint "Bấm để xem cá voi thay đổi!".
- **b5 (12 s)** Today's ocean, deep blue. A blue whale (`c06/blue_whale`) glides slowly across the whole
  width; at the surface it exhales a misty spout (breath, not a water fountain). Ruler under it:
  "khoảng 30 m" = 2,5 buses, the child a tiny figure at the end. A calf swims close to its mother
  (milk/mammal cue). Narration intent: the blue whale is the biggest animal ever known — bigger than any
  dinosaur; about 30 m long, about as heavy as 20 elephants (hedged); whales are not fish: they breathe
  air and feed their babies milk. Teaser: while the seas stayed warm, far in the north the Earth was
  slowly getting colder… SFX `hum` (pitch 0.5, dur 4 — whale call) 1.0, `splash` (soft) 6.5,
  `wind` (dur 3) 10.0.

### c06s03 — Kỷ băng hà và voi ma mút · era "Khoảng 2,6 triệu đến 11.700 năm trước" · ambient `wind` (vol 0.3)

- **b1 (11 s)** Globe (reuse `c01/earth` tinted or a code globe): white ice spreads from the north in
  stepped pulses, pulls back, spreads again (2 cold/warm cycles), then reaches its biggest; the sea edge
  drops and a land bridge appears between Asia and America (label "cầu đất"). Snow starts falling over
  the frame. Narration intent: Earth grew cold; giant ice sheets, in places more than 3 km thick, covered
  the north; the ice came and went many times; so much water froze that the sea dropped and new land
  appeared. SFX `wind` (dur 6), `rumble` (low, dur 3) 2.0, `chime` 8.0 (land bridge).
- **b2 (11 s)** Mammoth steppe (Eurasia): cold grassland, pale sky, snow flurries. A family of 3 woolly
  mammoths (`c06/woolly_mammoth`) walks in (stepped walk, fur/trunk sway), the lead one sweeps snow with
  its tusks to reach grass; a woolly rhino (`c06/woolly_rhino`) grazes behind. Scale: mammoth ≈ elephant
  (3 m outline), child beside. Labels "voi ma mút lông xoăn", "tê giác lông dày". Narration intent:
  thick shaggy fur, small ears and a layer of fat kept them warm; curved tusks up to about 4 m.
  SFX `thud` big ×3 (vol 0.5) 0.8/1.6/2.4, `roar` small (pitch 1.6 — trumpet) 5.0, `wind`.
  Hint "Bấm vào voi ma mút!".
- **b3 (11 s)** Map chip flips to "châu Mỹ". Forest edge with snow patches: a giant ground sloth
  (`c06/megatherium`) rears up on its hind legs to pull down a branch (stepped), taller than the elephant
  outline; Smilodon (`c06/smilodon`) pads along a rock ledge and YAWNS (shows its long canines), then lies
  down — no chase, no stalking of the sloth. Inset: one canine next to a pencil. Narration intent:
  in the Americas lived the sabre-tooth cat — called "hổ răng kiếm" but not a real tiger — with teeth as
  long as a pencil, and the giant ground sloth, a huge cousin of today's tiny tree sloths, as big as an
  elephant. SFX `roar` small (vol 0.4) 4.0 (yawn growl), `thud` big 1.5, `pop` 7.0 (inset).
  Hint "Bấm vào chú lười khổng lồ!".
- **b4 (12 s)** People arrive: on a snowy ridge a small group of human silhouettes in fur clothes watches
  the mammoths from afar (no spears raised; walking sticks only). Cut (iris) to a cave by firelight: a
  hand draws an ochre mammoth outline on the wall line by line (stop-motion; our own code drawing in the
  style of cave art). Then a dome hut built from big bones and hides glows by a fire. Narration intent:
  people lived in this icy world too; they watched mammoths, painted them on cave walls, and some built
  huts from big mammoth bones (hedge "có nơi"). SFX `wind`, `fire` (dur 5) 4.0, `sparkle` 6.5 (painting
  done). Hint "Bấm vào hang đá!".
- **b5 (12 s)** Warming: ice melts back (stepped), green spreads, the sea rises and the land bridge
  vanishes; the mammoth herd thins to one small group on a little island (map zoom, label "đảo Vran-ghen");
  a parallel timeline strip shows a small pyramid silhouette appearing BEFORE the last mammoth icon fades.
  Finally the human silhouettes walk toward a dawn horizon. Narration intent: about 11.700 years ago the
  big cold ended; mammoths slowly disappeared (warmer climate and maybe hunting — scientists still study
  it). **★WOW**: "Em có biết không? Những con voi ma mút cuối cùng sống trên một hòn đảo nhỏ đến khoảng
  4.000 năm trước. Lúc ấy, kim tự tháp Ai Cập đã được xây xong rồi!" Teaser (ch7): who were these first people,
  where did they come from? That is the story of chapter 7! SFX `water` (melt, dur 3), `chime` 6.0,
  `sparkle` 9.5.

---

## 2. Chapter 10 — Thế giới trung – cận đại (c10)

Chapter era: "1.500 năm trước". Chapters 7–9 are not built yet, so c10s01 b1 opens with a short bridge
("ta nhảy một bước thật xa…") and does not say "như em đã thấy ở chương trước".

### c10s01 — Con đường tơ lụa · era "Khoảng 2.000 đến 600 năm trước" · ambient `wind` (vol 0.25)

- **b1 (11 s)** A big parchment map drawn in code (stylised Asia + Europe, no modern borders): a glowing
  dot "Trung Quốc" (east) and "biển Địa Trung Hải" (west); dune icons (desert), snowy peaks (mountains).
  Many dotted paths draw themselves and branch into a web (not one road), plus a sea path below.
  Chip "hơn 6.000 km". Narration intent: bridge — we jump far ahead: people now farm, build cities and
  write; about 2.000 years ago traders began linking China with faraway lands in the west; a web of
  paths across deserts and mountains; it got its name "Con đường tơ lụa" only about 150 years ago.
  SFX `whoosh` 0.5 (paths draw), `chime` 6.0. Hint "Bấm vào tấm bản đồ!".
- **b2 (11 s)** Caravan at golden dusk: 4–5 Bactrian camels (`c10/bactrian_camel`) in a line cross the
  dunes (stepped walk, swaying loads), trader silhouettes with head-wraps walk beside them, long shadows.
  Close-up: the two humps get a "?" chip that flips to a fat-droplet icon (not water). Narration intent:
  camels with two humps carried the goods; they walk many days with little water.
  **★WOW**: "Em có biết không? Bướu lạc đà không chứa nước đâu, mà chứa mỡ để dành làm năng lượng!"
  SFX `wind`, `chime` (pitch 1.6, vol 0.25 — camel bells) at 1.0/2.2/3.4, `thud` small ×4 (soft),
  `pop` 7.5 (icon flip). Hint "Bấm vào đoàn lạc đà!".
- **b3 (12 s)** Silk, stop-motion close-up: a mulberry leaf; a silkworm munches (stepped bites), spins a
  cocoon (wraps in 4 frames), the cocoon unwinds into one long shining thread, a small loom weaves it,
  a shimmering bolt of silk folds onto a camel. Then a two-way parade along the map: → west "lụa, giấy,
  đồ sứ"; ← east "thủy tinh, ngựa, len"; spices bounce along ("hồ tiêu, quế"). Narration intent:
  silkworms eat mulberry leaves and spin a cocoon of one very long thread (hedged length "hàng trăm
  mét"); China kept the secret for a long time; far-away buyers paid a lot for silk; in Việt Nam
  people raise silkworms too. Goods went both ways. SFX `pop` 2.0 (cocoon), `sparkle` 3.5 (thread),
  `whoosh` 7.0 (parade), `chime` 10.0. Hint "Bấm vào con tằm!".
- **b4 (12 s)** Ideas travel: along the routes tiny glowing icons float like fireflies — a paper sheet, a
  compass needle, a book, music notes, a lantern of stories. Relay: one bundle is handed between 4 trader
  silhouettes city to city (few people went the whole way). Then a lone traveller silhouette with a
  notebook (Marco Polo, from Italy) walks the long road east; a calendar chip counts "24 năm". The real
  PD Catalan Atlas caravan (`c10/catalan_atlas`) slides in as a framed picture, label "Bản đồ vẽ tay
  khoảng 650 năm trước". Narration intent: along with goods travelled ideas, stories and inventions such
  as paper and the compass; Marco Polo travelled for about 24 years and his book made people in Europe
  dream of the East (hedge "theo cuốn sách kể lại"). Teaser: meanwhile, in Europe, people were building
  great stone castles… SFX `sparkle` 1.0, `chime` 5.0, `whoosh` 9.0.

### c10s02 — Lâu đài và hiệp sĩ · era "Châu Âu, khoảng 1.000 đến 500 năm trước" · ambient `wind` (vol 0.2)

Child-safety rules for this scene: §7.1 (applies beat by beat).

- **b1 (11 s)** A stone castle on a hill at golden hour (code-drawn, baked): moat with reflections,
  towers with plain pennants (no real coats of arms), battlements, narrow windows. The drawbridge lowers
  in stepped clanks and lands; the portcullis rises. Labels "hào nước", "cầu kéo", "tháp canh", "tường
  thành". At the end the real photo (`c10/castle_photo`) slides in as a framed card "Lâu đài thật vẫn còn
  đến hôm nay". Narration intent: about 1.000 years ago in Europe, lords built stone castles to keep
  their people safe: thick walls, a water moat, a drawbridge pulled up at night. SFX `wind`, `thud` 3.5
  (bridge lands), `chime` 8.5 (photo). Hint "Bấm vào cầu kéo!".
- **b2 (11 s)** Cut-away "doll's house" view of the castle: great hall with a long table and fireplace,
  kitchen with a big pot, stable with horses, a well, bedrooms, a chapel window, and a tiny toilet seat
  built into the outer wall with a chute down to the moat (comic "plop"). Silhouettes do chores
  (stepped): cook stirs, blacksmith taps, a child carries a basket, a dog wags. Narration intent: a
  castle was like a small village: cooks, blacksmiths, horses, children; funny fact — the toilet was a
  hole in the wall that dropped into the moat! SFX `fire` (dur 4) 0.5, `pop` 6.0 + `splash` 6.3,
  `chirp` 8.0. Hint "Bấm vào bếp lửa!".
- **b3 (12 s)** Armour, stop-motion: a boy helper (page/squire silhouette) dresses a knight piece by
  piece: padded jacket → chain mail → breastplate → arm and leg plates → helmet (each piece pops on with a
  label). The real Met armour (`c10/armour`) then replaces the drawing in the same pose. A balance scale
  shows the armour (~20–25 kg) balancing the child silhouette: "nặng gần bằng em!". The knight then
  climbs onto his horse by himself (no crane — myth). Narration intent: a suit of steel armour weighed
  about as much as a young child, spread over the whole body, so a knight could still walk, run and mount
  a horse. **★WOW**: "Em có biết không? Một cậu bé muốn làm hiệp sĩ thường bắt đầu học từ khoảng 7 tuổi,
  bằng tuổi em đấy!" SFX `pop` ×5 (one per piece), `chime` 7.0 (scale balances), `thud` 10.0 (mount).
  Hint "Bấm vào bộ áo giáp!".
- **b4 (11 s)** Tournament festival: striped tents, banners, crowd silhouettes cheering in wooden stands,
  a herald with a trumpet shape (no sound name — use `chime`). A knight gallops (stepped gait, 12 fps)
  toward a small ring hanging from a post and catches it on the lance tip (ring-tilting game); a
  quintain target (a spinning post with a shield board) whirls when touched. Confetti and flowers fall.
  NO knight-against-knight charge (see §7.1, open question Q1). Narration intent: tournaments were like
  big sports festivals; knights showed their riding skill by catching a small ring with a long lance;
  people cheered and threw flowers. SFX `chime` 0.5 (fanfare), `thud` small ×6 (hooves) 2.0–5.0,
  `chime` 6.0 (ring caught), `sparkle` 6.5. Hint "Bấm vào lá cờ!".
- **b5 (12 s)** Siege as a machine puzzle, with NO people in frame: a trebuchet (code-drawn) on an empty
  field facing the castle wall. Stepped mechanism: counterweight drops, arm swings, sling releases a
  stone; the stone arcs and hits the stone wall — dust puff, a few blocks crack and tumble, the wall
  holds. Labels "đối trọng", "cánh tay ném". Fade to the same castle at sunset today with a few tiny
  tourist silhouettes and a child waving. Narration intent: sometimes a castle was attacked; attackers
  built giant throwing machines called trebuchets to hurl big stones at the walls, so castles had to be
  very strong; today castles are peaceful places families visit. Teaser: far away on the oceans, big
  ships were getting ready to sail where no map went… SFX `whoosh` 2.0 (arm), `impact` 3.6 (on the
  wall only), `rumble` (small, dur 1.5) 3.8, `wind` 7.0, `chirp` 9.0.

### c10s03 — Vượt đại dương · era "Năm 1405 đến 1522" · ambient `wind` (vol 0.25)

- **b1 (11 s)** Night sea with stars; close-up: a magnetised needle floating on a leaf in a bowl of water
  (early Chinese compass) swings and settles pointing north–south; then an old map scroll unrolls with
  wide empty areas, "?" marks and cute doodle sea creatures in the margins. Narration intent: in the open
  sea there is no land in sight; sailors read the stars and used the compass, invented in China; old maps
  still had big empty spaces. SFX `water`/`wind`, `chime` 3.5 (needle settles), `sparkle` 1.0 (stars).
  Hint "Bấm vào chiếc la bàn!".
- **b2 (12 s)** Zheng He's fleet: the horizon fills with many junks (red ribbed sails, stepped bob on the
  swell), one very large treasure ship in front; for scale a small European ship outline ("tàu của
  Cô-lôm-bô") sails beside it (hedged size). Map chip: route China → Indian Ocean → Arabia → East Africa.
  A giraffe silhouette walks up a gangplank; the PD painting "Tribute Giraffe" (`c10/tribute_giraffe`)
  fades in framed. Narration intent: from 1405 to 1433 Trịnh Hòa led 7 big voyages with hundreds of
  ships; old books say the treasure ships were huge (historians still debate how big); they reached as
  far as Africa. **★WOW**: "Em có biết không? Hạm đội mang về cho hoàng đế một con hươu cao cổ, và
  người ta tưởng đó là con kỳ lân!" SFX `water`, `whoosh` 1.0, `chime` 8.0 (painting).
  Hint "Bấm vào đoàn thuyền!".
- **b3 (11 s)** 1492: three small sailing ships cross a big globe arc westward; a dotted line labelled
  "châu Á?" heads west — but a whole continent outline rises in the way. Close-up of a palm-lined island
  where local people (silhouettes) are already fishing and paddling canoes; they look at the ships from
  the beach (calm). Narration intent: Columbus (Cô-lôm-bô) wanted to reach Asia by sailing west; he did
  not know a big land lay in between; he reached islands of the Americas, where people had lived for a
  very long time, and thought he was in Asia. SFX `wind`, `splash` 6.0, `chirp` (tropical) 7.5.
  Hint "Bấm vào ba con tàu!".
- **b4 (11 s)** 1519: five ships leave port (chip "5 chiếc tàu"); the route draws south along South
  America, squeezes through a narrow strait between cliffs (stepped), then opens into a vast calm ocean
  with a gold label "Thái Bình Dương = biển rất yên bình". A day counter spins while sailor silhouettes
  scan the empty horizon. Narration intent: Ma-gien-lăng led a voyage to go all the way around; found a
  narrow passage; the new ocean was so calm he named it the peaceful ocean, but it was enormous —
  months without seeing land. SFX `wind`, `water` (dur 3) 3.0, `chime` 6.0 (label).
- **b5 (12 s)** The globe slowly turns; one ship ("Victoria", `c10/victoria_ship` ★ or drawn) completes the
  gold loop back to Spain in 1522; a glowing ring circles the globe. The old flat map with blank spaces
  morphs (stop-motion, 4 frames) into a fuller world map. Narration intent: Ma-gien-lăng did not make it
  home — he died on the way (gentle, no details); En-ca-nô brought the last ship home, about 3 years after
  leaving: the first trip all the way around the world; people already knew Earth was round, and now
  they had sailed around it and learned how big it really is; maps were redrawn. Teaser: ships needed wind
  to move — but soon people found a new power: steam! SFX `sparkle` 4.0 (loop closes), `chime` 6.0,
  `whoosh` 9.0.

### c10s04 — Máy hơi nước · era "Khoảng 300 đến 200 năm trước" · ambient `fire` (vol 0.12)

- **b1 (11 s)** A kettle on a fire; the lid jiggles up in stepped clatters as steam pushes; dissolve into a
  simple labelled diagram: lò lửa → nồi hơi → xi-lanh → pít-tông. Stepped cycle: red steam arrows push the
  piston up; a blue water spray cools it and the piston is pulled down; a see-saw beam on top pumps water
  out of a mine shaft. Narration intent: boiling water turns into steam that needs much more room and
  pushes hard — like the kettle lid; about 300 years ago people built machines where steam pushed a
  piston up and down to pump water out of mines. SFX `fire`, `pop` 1.0/1.6/2.2 (lid), `whoosh` 4.0
  (steam), `thud` (small) 6.0/7.5/9.0 (piston). Hint "Bấm vào ấm nước!".
- **b2 (12 s)** Watt's workshop: a silhouette at a desk with drawings; the old diagram glows red then
  cools every stroke (wasted heat); a separate cold box is added (highlight "bình ngưng riêng"); a big
  coal pile shrinks to a small one ("ít than hơn nhiều"); the real Watt engine (`c10/watt_engine`) appears
  with its flywheel turning (stepped). A modern bulb with "60 W" printed on it pops in with a chip
  "W = Watt". Narration intent: James Watt did not invent the steam engine but made it much better: it
  used far less coal and could turn wheels. **★WOW**: "Em có biết không? Chữ W trên bóng đèn nhà em,
  đọc là oát, chính là tên của ông James Watt!" SFX `chime` 3.5 (condenser), `pop` 5.0 (coal shrinks),
  `hum` (low, dur 4) 6.0 (engine), `sparkle` 9.0 (bulb). Hint "Bấm vào chiếc bánh đà!".
- **b3 (11 s)** Factory: a brick mill with chimneys (smoke rises, thinned with `g.quality`); cut inside:
  rows of spinning machines with whirling bobbins driven by belts from one big engine (stepped); rolls of
  cloth pile up fast. Side panel: one person at a spinning wheel making one small roll for comparison.
  Narration intent: steam engines turned machines in big factories that spun thread and wove cloth many
  times faster than hands — people call it the Industrial Revolution (Cách mạng công nghiệp), it started
  in England. SFX `hum` (dur 5), `thud` (small, rhythmic) 2.0/3.0/4.0/5.0, `whoosh` 8.0.
- **b4 (12 s)** 1829: the Rocket (`c10/rocket`) chuffs along rails (smoke puffs stepped, wheels turning),
  passing a horse-drawn carriage silhouette that falls behind; speed chip "gần 50 km/giờ". A railway map
  grows lines between towns; a train crosses a viaduct at sunset. Narration intent: George Stephenson's
  locomotive the Rocket won a famous race in 1829; railways spread quickly; trips that took days took
  hours. Teaser: but another power, invisible and strong, was hiding inside the lightning… SFX `whoosh`
  0.5, `thud` (small) ×6 (chuffs), `chime` (pitch 2.0 — whistle) 4.0, `rumble` (low) 8.0.

### c10s05 — Điện · era "Khoảng 270 đến 150 năm trước" · ambient `wind` (vol 0.2)

- **b1 (10 s)** Storm at night: lightning forks across violet clouds (code-drawn bolts with glow; a flash
  at most 0.3 alpha); then a calm close-up: a child's hand rubs a balloon on hair, the hair stands up and
  a tiny spark jumps. Label "điện". Narration intent: lightning is a giant spark of electricity, hotter
  than the surface of the Sun; the little crackle when you pull off a sweater is the same kind of thing,
  only tiny. SFX `rumble` (dur 2) 0.5, `boom` (vol 0.35, thunder) 1.0, `sparkle` 6.5 (static).
  Hint "Bấm vào tia chớp!".
- **b2 (11 s)** Franklin's kite (1752): a silhouette of a man under a shelter holding a kite string in the
  storm, a key on the string, a jar; tiny sparks jump from the key (stepped). Then a big safety card:
  red no-symbol over "diều + mây giông" icons, text "Em đừng bao giờ thử!". Then a house with a lightning
  rod: a bolt hits the rod and flows safely down into the ground (glowing path). Narration intent: people
  tell that Benjamin Franklin flew a kite in a storm to show lightning is electricity (hedge "người ta kể
  rằng"); the lightning did not strike the kite; it was very dangerous — em must never fly a kite in a
  storm or near power lines; he invented the lightning rod that protects houses. SFX `wind`, `rumble` 2.0,
  `sparkle` 3.0, `chime` 8.0 (rod). Hint "Bấm vào con diều!".
- **b3 (11 s)** 1800: Volta's pile in stop-motion — zinc disc, copper disc, salty cloth stacked one by one
  (pop each, 6 layers); wires touch → a small glow and a compass needle twitch; label "pin đầu tiên". Then
  modern batteries line up (AA cell, phone battery, the tablet) with a chip "V = vôn, tên ông Volta".
  Narration intent: in 1800 Alessandro Volta stacked metal discs and salty cloth and made the first
  battery; electricity could now flow steadily, like water in a pipe. SFX `pop` ×6 0.5–3.5, `sparkle` 4.5,
  `chime` 8.0. Hint "Bấm vào chồng đĩa kim loại!".
- **b4 (12 s)** Dark room → bulb: a glass bulb with a filament flickers (stepped attempts: flicker-out,
  flicker-out, then a steady warm glow); a row of inventor silhouettes with name chips "Davy, Swan,
  Edison… và nhiều người khác"; a bamboo stalk icon appears by the bulb. Then a whole street at night
  lights up window by window. Narration intent: many inventors tried to make light from electricity; in
  1879 Thomas Edison and his team made a bulb that glowed for a long time; nights became bright.
  **★WOW**: "Em có biết không? Đội của Edison đã thử hàng nghìn thứ, kể cả sợi tre, để làm dây tóc bóng
  đèn!" SFX `pop` 1.5/2.5 (failed flickers), `chime` 3.8 (steady), `sparkle` 8.0 (street). Hint "Bấm vào
  bóng đèn!".
- **b5 (12 s)** 1876 telephone: two rooms side by side (cut-away); a silhouette speaks into a funnel
  device; the voice becomes a glowing zig-zag along a wire into the next room where another silhouette
  hears it (stepped wave travel). Then lines multiply across a city and a map; night Earth begins to glow
  with lights. Finally a bird flies across the sky and a child silhouette looks up. Narration intent: in
  1876 Alexander Graham Bell (one of several inventors) made a telephone; his first sentence called his
  helper Watson from the next room; the world became brighter, faster and closer. Teaser (ch11): but
  people still had a dream thousands of years old — to fly like birds! SFX `chime` (ring) 0.8,
  `hum` (wire, dur 2) 2.5, `sparkle` 6.0, `chirp` 10.0.

---

## 3. Chapter 11 — Thế giới hiện đại (c11)

Chapter era: "120 năm trước". c11s04 b5 closes the whole app.

### c11s01 — Máy bay · era "Năm 1903, khoảng 120 năm trước" · ambient `wind` (vol 0.25)

- **b1 (11 s)** Dreamers montage: bird silhouettes soar; a sepia sketch of a flapping-wing machine
  (Leonardo, `c11/leonardo_sketch` ★ or drawn) labelled "khoảng 500 năm trước — chưa bay được"; then 1783:
  a hot-air balloon (`c11/montgolfier` ★ or drawn) rises; a sheep, a duck and a rooster pop their heads
  out of the basket (cute, stepped). Narration intent: for thousands of years people watched birds and
  dreamed of flying; Leonardo da Vinci drew flying machines that never flew; in 1783 the first passengers
  of a hot-air balloon were a sheep, a duck and a rooster, and all three came back to the ground. (No
  Icarus — the legend ends with a fall.) SFX `chirp` 0.5, `whoosh` 4.0, `pop` ×3 7.0–7.8, `chime` 9.5.
  Hint "Bấm vào khinh khí cầu!".
- **b2 (11 s)** A bicycle shop: two brother silhouettes fix bicycles (wheel spins stepped); then they
  fly a kite-like glider on sand dunes (stepped hops); a box wind tunnel with tiny wing shapes tested one
  by one; they bolt a small engine together. Labels "anh Uyn-bơ", "em O-vin". Narration intent: the
  Wright brothers made bicycles; they watched birds, tested hundreds of wing shapes in a homemade wind
  tunnel and built their own light engine. SFX `pop` 1.0, `wind` 3.0, `whoosh` 5.0, `thud` (small) 9.0.
  Hint "Bấm vào cửa hàng xe đạp!".
- **b3 (11 s)** 17/12/1903, Kitty Hawk, cold windy beach: the Flyer (code-drawn biplane matching the
  photo) on a wooden rail; propellers spin; the pilot lies on the lower wing; the other brother runs
  beside it; lift-off; an on-screen counter ticks 1…12 s while it flies low over the sand and lands. The
  real PD photo (`c11/wright_flyer`) then fades in, framed. Narration intent: on 17 December 1903 the
  Flyer rose with its own engine and Orville flew it for 12 seconds — the first powered airplane flight a
  person could steer; later that day Wilbur flew for almost a minute. SFX `hum` (engine, dur 5) 0.5,
  `whoosh` 3.0 (lift-off), `thud` (small) 8.0 (landing), `chime` 9.0 (photo). Hint "Bấm vào chiếc máy
  bay!".
- **b4 (11 s)** Size comparison on the same beach: a dashed line "37 m" from take-off to landing; a modern
  big passenger jet silhouette (top view, `c11/jumbo_jet` ★ or code silhouette, no airline marks) drops
  in over it: its wingspan (~60 m) reaches past both ends; the child stands at the end for scale.
  **★WOW**: "Em có biết không? Chuyến bay đầu tiên ấy còn ngắn hơn cả sải cánh của một chiếc máy bay chở
  khách lớn ngày nay!" SFX `whoosh` 2.0, `sparkle` 6.0. Hint "Bấm vào vạch đo!".
- **b5 (12 s)** Planes cross oceans: a map with dotted routes; tiny plane icons cross the Atlantic
  (chips "1919", "1927"), then routes multiply everywhere; a Việt Nam outline with a Hà Nội ↔ TP. Hồ Chí
  Minh line: "khoảng 2 giờ bay" vs "đi bộ hơn một tháng". Narration intent: only a few years later planes
  crossed whole oceans; today they carry people across the world in hours. Teaser (gentle, to s02): the
  world grew closer — but countries did not always understand each other… SFX `whoosh` 1.0, `hum` (low)
  4.0, `chime` 9.0.

### c11s02 — Hai cuộc thế chiến · era "Năm 1914 đến 1945" · ambient `wind` (vol 0.12)

Tone: sad but calm and hopeful. Palette muted blue-grey with candle amber; NO red, no fire, no flashes,
no shake, no `boom`/`impact`/`rumble`/`roar`. Child-safety rules: design + §7.2 (beat by beat).

- **b1 (11 s)** Dusk, a stylised world map with no names, no borders labelled, no flags. Soft blocks of two
  neutral colours (sand and slate) light up one cluster at a time and get joined by thin lines into two
  groups. A title card fades in: "Thế chiến thứ nhất 1914–1918". Narration intent: a bit more than 100
  years ago many countries disagreed and did not sit down to talk; they split into two sides; so many
  countries took part that people called it a world war. SFX `wind`, `chime` (soft, vol 0.25) 6.0.
  Hint "Bấm vào tấm bản đồ!".
- **b2 (12 s)** Dawn at a small station: a steam train; far away, tiny soldier silhouettes (generic caps,
  backs turned, no weapons drawn) walk up a road into the fog; a mother and child wave. Letters: an
  envelope flies across the map from far to home (stepped); a child reads a letter by a lamp at a window.
  Then a snowy night vignette: along a long dark line, small lanterns and tiny decorated trees light up;
  two groups of silhouettes meet in the middle and shake hands; music-note icons float up.
  Narration intent: many fathers and brothers went far away; families waited and wrote letters.
  **★WOW**: "Em có biết không? Đêm Giáng sinh năm 1914, ở nhiều nơi, lính hai bên đã tạm dừng lại. Họ
  cùng hát và tặng quà cho nhau." SFX `wind`, `whoosh` (soft) 4.0 (letter), `chime` (soft)
  8.0, `sparkle` 9.5 (lanterns). Hint "Bấm vào lá thư!".
- **b3 (11 s)** 1918: a bell tower swings gently (stepped), people hug; text "1918: chiến tranh kết thúc".
  Twenty years later the map dims again, the blocks spread wider: card "Thế chiến thứ hai 1939–1945". A
  city at night with dark windows and drawn curtains; one candle in a window; a child on a train with a
  little suitcase waving to a parent (evacuation, calm). Narration intent: in 1918 the bells rang and
  people hoped it would never happen again; about 20 years later an even bigger war began. Allowed
  sentence (verbatim intent): "Rất, rất nhiều người đã mất và nhiều gia đình phải xa nhau." SFX `chime`
  (bells, vol 0.4) 0.5/1.2/1.9, `wind` (dur 4) 5.0.
- **b4 (11 s)** 1945, peace: bells swing, streets fill with dancing silhouettes, confetti (thin), soldier
  silhouettes come home and hug their families, a child lifted onto a shoulder; a white dove flies up
  across the screen leaving a soft glow trail. Narration intent: in 1945 the war ended; bells rang
  everywhere; families were together again; people cried and laughed. SFX `chime` ×3 (bells) 0.5–2.0,
  `sparkle` 4.0, `chirp` 7.0 (dove). Hint "Bấm vào chú chim bồ câu!".
- **b5 (12 s)** A plain globe wrapped by two olive branches (NOT the UN emblem: no polar map, no grid,
  no wreath shape copy); many small figures in different-coloured clothes (no flags) sit around a round
  table and talk (speech bubbles "…"). Chips "1945: Liên Hợp Quốc", "ngày nay: 193 nước". Final image: a
  child places a flower and a candle at a simple stone; the dove lands beside it. Narration intent: so it
  would not happen again, countries created the United Nations, a place to talk instead of fight; we
  remember these wars to keep the peace — like em and friends: when we disagree, we talk it out. Teaser
  (to s03): when peace returned, people looked up at the Moon… SFX `chime` 1.0, `chirp` 6.0, `sparkle`
  9.0.

### c11s03 — Lên Mặt Trăng · era "Năm 1957 đến 1969" · ambient `hum` (vol 0.2)

- **b1 (11 s)** Space: Earth (`c01/earth`) below; a small shiny ball with four long antennas (Sputnik,
  `c11/sputnik`) circles it, blinking; a chip "96 phút một vòng"; then a tiny capsule silhouette circles
  with a chip "1961 — Ga-ga-rin, người đầu tiên bay vào vũ trụ". Narration intent: in 1957 the first
  artificial satellite, as big as a beach ball, went round the Earth and beeped from space; in 1961 Yuri
  Gagarin became the first person in space. SFX `chime` (pitch 2.2, vol 0.25 — beep) every 1.2 s 0.5–5.3,
  `whoosh` 7.0. Hint "Bấm vào vệ tinh nhỏ!".
- **b2 (11 s)** Launch pad at dawn: a code-drawn Saturn V on the pad; countdown chips 3, 2, 1; ignition:
  fire and huge billows of smoke (particles, thinned), screen shake ≤ 10 px, the rocket rises slowly then
  faster. Side scale: a 30-storey building outline and the child; label "cao khoảng 110 m". The real PD
  launch photo (`c11/saturn_v_launch`) fades in framed at the end. Narration intent: on 16 July 1969 three
  astronauts — Neil Armstrong, Buzz Aldrin and Michael Collins — lifted off on the giant Saturn V, about
  as tall as a 30-storey building. SFX `chime` ×3 (countdown) 0.5/1.5/2.5, `boom` (vol 0.5) 3.2,
  `rumble` (dur 5) 3.2, `whoosh` 6.0. Hint "Bấm vào tên lửa!".
- **b3 (12 s)** Moon: grey Moon globe (`c02/moon`) grows; the lunar module "Đại Bàng" descends with a dust
  puff (stepped), lands; the ladder; an astronaut silhouette steps down — a bootprint appears; a small
  dot circles above with a label "Collins chờ trên quỹ đạo". The real PD photo of Aldrin on the Moon
  (`c11/aldrin_moon`) fades in framed. Narration intent: on 20 July 1969 the Eagle landed; Armstrong
  stepped out first and said: one small step for a man, one giant leap for mankind; Aldrin followed;
  Collins waited in orbit to bring them home. SFX `thud` (small) 2.5 (landing), `pop` 5.5 (footprint),
  `chime` 8.5 (photo). Hint "Bấm vào tàu đổ bộ!".
- **b4 (11 s)** Bootprint close-up (PD photo `c11/bootprint`), then a split panel: left "Trái Đất" — a
  footprint in sand is wiped by wind and rain (stepped erase); right "Mặt Trăng" — no wind, no rain, the
  print stays. Then a small mirror panel on the Moon: a thin laser line from Earth bounces back; chip
  "Mặt Trăng lùi xa 3,8 cm mỗi năm" (callback chapter 2). Narration intent: there is no wind or rain on
  the Moon; astronauts also left a mirror that scientists still hit with lasers to measure how the Moon
  drifts away. **★WOW**: "Em có biết không? Dấu chân các nhà du hành vẫn còn trên Mặt Trăng đến hôm
  nay. Ở đó không có gió, cũng không có mưa!" SFX `wind` (dur 2) 2.0, `sparkle` 7.0 (laser),
  `chime` 9.0. Hint "Bấm vào dấu chân!".
- **b5 (12 s)** Earthrise: the real PD photo (`c11/earthrise`) fills the frame with a slow push-in, label
  "Trái Đất mọc — ảnh chụp năm 1968, chuyến bay A-pô-lô 8". Then 12 small footprint icons appear in a row:
  "12 người đã đi trên Mặt Trăng". Last: a tiny glowing chip "máy tính trên tàu" next to a phone
  silhouette that is far stronger (bar chart, no brand). Narration intent: from the Moon our Earth looks
  like a small blue marble, precious; 12 people have walked on the Moon. Teaser (to s04): the computer
  that guided them was weaker than a phone today — how did computers get so small and so strong?
  SFX `hum` (dur 4), `pop` ×12 (quiet, fast) 5.0–6.4, `sparkle` 9.0.
  **Added 2026-10-16 (user decision, Q3):** after the computer-vs-phone moment the picture cuts to Earth orbit
  for "Năm 1980, chú Phạm Tuân bay vào vũ trụ trên tàu Soyuz 37. Chú là người Việt Nam và người châu Á đầu
  tiên bay vào vũ trụ." (Soyuz 37, 23/7/1980, Interkosmos; first Vietnamese and first Asian in space): a small
  code-built Soyuz circles the Earth disc, chip "1980 · Phạm Tuân · người Việt Nam đầu tiên bay vào vũ trụ",
  then the real portrait card (`c11/pham_tuan`, CC BY 3.0). The recap mentions him.

### c11s04 — Máy tính & Internet · era "Từ năm 1946 đến hôm nay" · ambient `hum` (vol 0.15)

- **b1 (11 s)** The real PD ENIAC photo (`c11/eniac`) first, then a code-drawn room: walls of glowing
  vacuum tubes blinking in patterns, women programmer silhouettes plugging cables; chips "nặng khoảng 27
  tấn ≈ 5 con voi", "to bằng cả một căn phòng". Narration intent: about 80 years ago ENIAC, one of the
  first electronic computers, filled a whole room and weighed as much as about 5 elephants; it was
  programmed by plugging cables, and its first programmers were six women. SFX `hum` (dur 5), `pop`
  (quiet, tube blinks) ×4, `chime` 8.0. Hint "Bấm vào cỗ máy khổng lồ!".
- **b2 (11 s)** Shrinking, stop-motion with a flash per step: vacuum tube → transistor ("1947") → a chip
  that zooms into a tiny city of circuits → a family desk computer with green text (no brand) → laptop →
  phone → tablet, each smaller, sliding into a bag, then a pocket. Narration intent: inventors made the
  parts smaller and smaller; the computer moved from a big room onto the desk, into a bag, into a pocket.
  SFX `pop` ×6 (pitch rising) 0.5–7.0, `sparkle` 9.0. Hint "Bấm để xem máy tính nhỏ lại!".
- **b3 (12 s)** Night Earth (`c01/earth` tinted dark with city lights) — glowing lines link cities; the
  camera dives under the sea: cables on the sea floor with light pulses running, fish swimming past. Chip
  "1969: hai máy tính đầu tiên nói chuyện với nhau qua mạng" (hedged), then "1989: Tim Bơ-nơ-Li nghĩ ra
  trang web" with a silhouette at a desk; linked pages appear as cards joined by threads. Narration
  intent: computers began talking to each other through wires — the Internet; most messages between
  continents run through cables under the sea; in 1989 Tim Berners-Lee invented the World Wide Web and
  gave it free to the whole world. SFX `water` (dur 4) 3.0, `sparkle` 6.0, `chime` 9.0.
- **b4 (11 s)** The tablet in the child's hands: the camera pulls back from a glowing screen showing this
  very app's timeline (code-drawn mini home screen with chapter beads) to the stardust child silhouette
  from c01s05 b5 holding it on a sofa; a comparison bar "ENIAC" vs "máy tính bảng của em" runs off the
  chart. A small heart chip "lên mạng cùng bố mẹ". **★WOW**: "Em có biết không? Chiếc máy tính bảng em
  đang cầm mạnh hơn cỗ máy ENIAC to bằng căn phòng ấy hàng triệu lần!" Narration also: when you go online,
  do it with mum or dad nearby. SFX `sparkle` 2.0, `chime` 6.5.
- **b5 (12 s)** Grand closing montage: the camera flies back along a glowing timeline string with 11 beads;
  each bead blooms into its icon for ~0.8 s (stepped, code-drawn): chấm sáng Vụ Nổ Lớn → Mặt Trời & Trái
  Đất → tế bào đầu tiên → cá bò lên bờ → khủng long → voi ma mút → dấu chân người đầu tiên → kim tự tháp →
  trống đồng → lâu đài & tàu buồm → tên lửa. The string ends at the stardust child under the c01
  starfield; a 12th bead glows empty with a label "Chương tiếp theo: của em!". Narration intent: from a
  tiny dot of light 13,8 billion years ago came stars, the Earth, life, dinosaurs, people… and you; history
  is still being written every day; thank you for travelling with me; the next chapter is yours! SFX
  `hum` (dur 6), `pop` (quiet) per bead, `sparkle` 9.0, `chime` 10.5 (final).

---

## 4. Beat-count table (contract)

| Chapter | Scenes (ids · titles) | Beats per scene | Total |
|---|---|---|---|
| c06 Thú có vú lên ngôi | c06s01 Sau thảm họa · c06s02 Cá voi trở về biển · c06s03 Kỷ băng hà và voi ma mút | [5, 5, 5] | 15 |
| c10 Thế giới trung – cận đại | c10s01 Con đường tơ lụa · c10s02 Lâu đài và hiệp sĩ · c10s03 Vượt đại dương · c10s04 Máy hơi nước · c10s05 Điện | [4, 5, 5, 4, 5] | 23 |
| c11 Thế giới hiện đại | c11s01 Máy bay · c11s02 Hai cuộc thế chiến · c11s03 Lên Mặt Trăng · c11s04 Máy tính & Internet | [5, 5, 5, 5] | 20 |
| **All** | 12 scenes | | **58** |

`tests/test_narration.py` (R1): add the three rows to `EXPECT`, the 12 titles to `TITLES`; the total beat
assertion moves from 105 to **163**. Wow-fact beats: c06s01 b4, c06s02 b4, c06s03 b5, c10s01 b2, c10s02
b3, c10s03 b2, c10s04 b2, c10s05 b4, c11s01 b4, c11s02 b2, c11s03 b4, c11s04 b4.

---

## 5. Fact guard-rails (extends the design list; R1 pins them in tests, R6 checks them)

General: hedge uncertain science/history ("các nhà khoa học cho rằng…", "người ta kể rằng…", "có thể…",
"khoảng…"); round numbers; never present a legend as fact. Dates as in the design list hold.

### Chapter 6
- Mammals did NOT appear after the dinosaurs: they lived beside them for well over 100 million years,
  mostly small. After 66 triệu năm trước they grew bigger and became many kinds. Never say "thú xuất hiện
  sau khủng long". Humans never met non-bird dinosaurs.
- Ferns spread first on the bare ground after the impact ("fern spike") — fine as "những cây dương xỉ mọc
  lại trước tiên"; size growth of mammals = hedged ("chỉ sau vài trăm nghìn năm… có con to cỡ…").
- The b2 ladder shows SIZES, not species: no cat/dog/cow drawn as if they were ancient animals (AGENTS
  rule 30); label "to cỡ…".
- Eocene world much warmer than today, forests far towards the poles — hedge. Bats were already flying
  ~50 triệu năm trước. Early primates were small tree-dwellers, distant relatives of monkeys and us
  (hedge "họ hàng rất xa").
- Eohippus (= "ngựa bình minh"; avoid the name Hyracotherium): ~55–45 triệu năm trước, fox/small-dog size,
  4 toes front, 3 toes back, ate soft leaves in forests (no grasslands yet — grasslands spread much later,
  so no grass plains in c06s01).
- Gastornis ~2 m, flightless; diet now thought mostly plants/seeds (hedge both); never call it "chim khủng
  bố" (that name belongs to other birds) and never show it hunting Eohippus.
- Whales: Pakicetus ~50 triệu năm, dog-sized land mammal with a whale-type ear bone; Ambulocetus ~49 triệu
  năm, ~3 m, walked and swam; Basilosaurus ~40 triệu năm, 15–18 m, tiny hind legs; the blowhole is the
  nostrils moved to the top of the head. Hippos are whales' closest living relatives (not their
  ancestors — say "họ hàng").
- Whales are mammals, not fish (Vietnamese "cá voi" is a name only): breathe air, warm-blooded, milk.
  The spout is breath (warm wet air), NOT water sprayed from the mouth — avoid "cá voi phun nước".
- Blue whale ~30 m, "nặng hơn 100 tấn" / "khoảng 20 con voi" (hedged), biggest animal known ("lớn nhất mà
  người ta từng biết" — a 2023 rival claim is disputed; do not say "chắc chắn").
- Ice age: cold periods and warm periods alternated many times (2,6 triệu năm → 11.700 năm trước); ice
  sheets in places > 3 km thick; sea level ~120 m lower → land bridges; ice still covers Greenland and
  Antarctica today ("Trái Đất vẫn còn băng ở hai cực"). Avoid "cả Trái Đất đóng băng" (that was the much
  older snowball Earth of chapter 3).
- Woolly mammoth ≈ African elephant height (~3 m), tusks up to ~4 m, Eurasia + North America; NOT the
  ancestor of today's elephants (cousin; the Asian elephant is the closest living relative). Mammoth ≠
  mastodon. Last mammoths: Wrangel Island ~4.000 năm trước; the Great Pyramid (~4.500 năm trước) already
  stood. Why they vanished: warming + maybe hunting — hedge, still studied.
- Geography: woolly rhino = Eurasia only; Smilodon and giant ground sloth (Megatherium) = Americas only
  (Megatherium South America). Never draw Smilodon with mammoths on the Eurasian steppe (b2 vs b3 split by
  a map chip). Smilodon is not a tiger ("gọi là hổ răng kiếm, nhưng không phải hổ thật"); canines up to
  ~25–28 cm → "dài gần bằng cây bút chì".
- Ice-age people: painted mammoths in caves (France, Spain), some built huts of mammoth bones (Ukraine,
  ~15.000 năm trước) — hedge "có nơi". Do not show hunting.

### Chapter 10
- Silk Road: started ~2.000 năm trước (Han China); a NETWORK of land and sea routes, not one road;
  "hơn 6.000 km" overall; the name was given in 1877 (~150 năm trước) by a German geographer. Most goods
  passed hand to hand; few traders went the whole way.
- Camel humps store fat, not water (Bactrian camel = two humps).
- Silk from silkworms that eat mulberry leaves; one cocoon = one continuous thread of hundreds of metres
  (hedge, no exact length); China kept the secret a long time. Paper was invented in China (~2.000 năm
  trước; avoid crediting one single person as the inventor); the compass too (used at sea ~1.000 năm
  trước). Do not mention gunpowder.
- Marco Polo: from Venice (Italy), left in 1271, back in 1295 (~24 years), in China ~17 years; told via a
  book (hedge "theo cuốn sách"; historians debate details). Myths to avoid: he did NOT bring noodles/pasta
  to Italy; not "the first European in China". Do NOT name Kublai Khan (Mongol invasions of Đại Việt
  belong to chapter 9's story; keep c10 neutral).
- Castles: medieval Europe ~1.000–500 năm trước; stone castles with moats, drawbridges, portcullises;
  garderobe toilets into the moat are real. Plate armour ~15–25 kg ("khoảng 20 kg", "gần bằng em"),
  knights mounted without cranes (crane = myth); boys often began as pages ~7, squires ~14 (hedge
  "thường"). Medieval Europeans did NOT believe the Earth was flat. King Arthur = legend, not history.
- Trebuchet = counterweight throwing machine for stones against walls (12th–15th centuries). No cannons,
  no gunpowder, no "fire pots".
- Zheng He (say "Trịnh Hòa"): 7 voyages 1405–1433, fleets of "hàng trăm chiếc thuyền" (hedge; ~27.000
  people on the first — optional, hedged); treasure-ship size disputed → "sách xưa kể rằng… các nhà sử học
  vẫn tranh luận"; reached East Africa; the 1414 giraffe was seen as a qilin (kỳ lân). Do not mention
  Champa/Đại Việt in this scene.
- Columbus 1492, 3 ships, Bahamas/Caribbean islands; he was looking for Asia and believed he had reached
  it. People had lived in the Americas for well over 15.000 years; Norse sailors reached North America
  ~1.000 năm trước. Never "Cô-lôm-bô tìm ra châu Mỹ" as discovery of an empty land; never "chứng minh
  Trái Đất tròn" — educated people knew it since ancient Greece (Eratosthenes measured it ~2.200 năm
  trước). No conquest/colonisation content.
- Magellan (say "Ma-gien-lăng") left Spain 1519 with 5 ships; named the calm ocean "peaceful" (Thái Bình
  Dương); died on the way in 1521 (in the Philippines — no battle detail; just "ông mất ở dọc đường");
  Elcano ("En-ca-nô") brought the one remaining ship, Victoria, home in 1522: first circumnavigation.
  Design wording "the round Earth proven by sailing" is corrected to "the first trip all the way round,
  which showed how big the Earth is".
- Steam: Newcomen 1712 (mine pumps); Watt IMPROVED it (separate condenser, patent 1769) — not the
  inventor; "ít than hơn nhiều" (avoid exact %); the unit watt is named after him. The kettle-lid story
  of young Watt is a legend — if used at all, "người ta kể rằng". Hero's toy 2.000 years ago optional.
- Industrial Revolution began in England (~1760 onward). Avoid child-labour content.
- Stephenson's Rocket won the Rainhill trials 1829, ~48 km/h → "gần 50 km/giờ"; it was NOT the first
  locomotive (Trevithick 1804) — say "nổi tiếng", not "đầu tiên". Liverpool–Manchester railway 1830.
- Electricity: lightning is a giant electric spark, ~5 times hotter than the Sun's surface ("nóng hơn cả
  bề mặt Mặt Trời"). Franklin's kite 1752 is hedged ("người ta kể rằng"); lightning did NOT strike the
  kite; he invented the lightning rod; Franklin did not "discover electricity". Always the do-not-try
  warning (storms, power lines, sockets).
- Volta 1800 = first battery; the volt (vôn) is named after him. Edison 1879: a long-lasting bulb with his
  team; Davy, Swan and others earlier — never "Edison phát minh ra bóng đèn" alone and never "Edison phát
  minh ra điện". Bamboo filament + "hàng nghìn thứ" (hedged). Bell 1876 telephone patent; first words
  called Watson from the next room; "một trong những người" (Gray, Meucci also worked on it).

### Chapter 11
- Leonardo's flying machines (~500 năm trước) never flew. Montgolfier balloon 19/9/1783: sheep, duck,
  rooster, all came back (avoid "an toàn tuyệt đối"); first humans in a balloon two months later. No
  Icarus (ends with a fall).
- Wright brothers 17/12/1903, Kitty Hawk; Orville piloted the first flight: 12 s, ~37 m; Wilbur's 4th
  flight that day 59 s, ~260 m. "Chiếc máy bay có động cơ đầu tiên mà con người điều khiển được" (gliders
  and balloons flew earlier). Wingspan of a large passenger jet ~60–68 m → "khoảng 60 m" > 37 m. No
  airline/brand names; say "máy bay chở khách lớn".
- Ocean crossings: 1919 first non-stop across the Atlantic, 1927 first solo — names optional. Hà Nội ↔
  TP. Hồ Chí Minh ~2 giờ bay; walking "hơn một tháng" (hedged).
- Wars: only the design's allowed facts + "Đêm Giáng sinh 1914" truce (unofficial, "ở nhiều nơi"; do not
  state the football match as fact) + 1918 end + UN founded 1945 + "ngày nay 193 nước". Everything in §7.2
  is forbidden.
- Space: Sputnik 1 on 4/10/1957, ~58 cm ("to cỡ quả bóng bãi biển"), ~96 min per orbit; Gagarin
  12/4/1961 first human in space. Do NOT mention Laika (the dog did not come back). Saturn V ~110 m
  ("khoảng 30 tầng nhà" — hedge), Apollo 11 launch 16/7/1969; landing 20/7/1969 (date of the landing; the
  first step was already 21/7 in Việt Nam time — say "ngày 20 tháng 7" only for the landing). Armstrong
  first, Aldrin second, Collins stayed in orbit. Quote in Vietnamese: "một bước nhỏ của một người, một bước
  nhảy vọt của nhân loại". 12 people walked on the Moon (1969–1972). Footprints remain because there is
  no wind or rain (hedge "có thể còn rất, rất lâu"). Retroreflector still used; Moon recedes ~3,8 cm/year
  (pinned in chapter 2). Earthrise was taken by Apollo 8 on 24/12/1968 — NOT on Apollo 11. Myths to
  avoid: "flag waving in the wind", "Great Wall visible from the Moon", any hoax talk. No rocket/missile
  link (do not mention where rockets came from). Do not state Artemis dates ("con người đang chuẩn bị
  quay lại" is enough).
- Computers: ENIAC finished 1945, shown 1946, ~27 tấn (~5 voi, hedged), ~18.000 vacuum tubes, room-sized,
  six women programmers; "một trong những máy tính điện tử đầu tiên" (not THE first: Colossus, Zuse,
  Atanasoff–Berry). Transistor 1947. Internet ≠ Web: first network messages 1969 (hedged); WWW 1989 by
  Tim Berners-Lee at CERN, made free for everyone. Most intercontinental data runs through undersea
  cables ("hầu hết"). A tablet is "hàng triệu lần" faster than ENIAC (conservative, true). The Apollo
  guidance computer was weaker than today's phones. No brand names or logos; online-safety line "cùng
  bố mẹ".
- c11s04 b5 recap: must repeat the pinned wording of chapter 1 ("13,8 tỷ năm trước", "Vụ Nổ Lớn" as the
  start of space, not an explosion in space — avoid the word "nổ tung").

### Pronunciation hints for `say` (R1 adds them to `RESPELL`; test by ear)
Eohippus "Ê-ô-híp-pút" · Gastornis "Ga-xtoóc-nít" · Pakicetus "Pa-ki-xê-tút" · Pakistan "Pa-ki-xtan" ·
Ambulocetus "Am-bu-lô-xê-tút" · Rodhocetus "Rốt-đô-xê-tút" · Basilosaurus "Ba-xi-lô-sau-rớt" · Dorudon
"Đô-ru-đôn" · Smilodon "Xmai-lô-đôn" · Megatherium "Mê-ga-thê-ri-um" · Wrangel "Vran-ghen" · Marco Polo
"Mác-cô Pô-lô" · Columbus "Cô-lôm-bô" (use the Vietnamese form in `text` too) · Magellan "Ma-gien-lăng"
(same) · Elcano "En-ca-nô" · Victoria "Vích-to-ri-a" · James Watt "Giêm Oát" · Newcomen "Niu-cơ-men" ·
Stephenson "Xti-phen-xơn" · Rocket "Rốc-kít" · Franklin "Phranh-klin" · Volta "Vôn-ta" · Edison
"Ê-đi-xơn" · Swan "Xoan" · Davy "Đê-vi" · Alexander Graham Bell "A-lếch-xan-đơ Gra-ham Ben" · Watson
"Oát-xơn" · Leonardo da Vinci "Lê-ô-na-đô đa Vin-xi" · Wright "Rai-tơ" · Orville "O-vin" · Wilbur
"Uyn-bơ" · Kitty Hawk "Ki-ti Hóc" · Sputnik "Xpút-ních" · Gagarin "Ga-ga-rin" · Saturn V "Xa-tơn Năm" ·
Apollo "A-pô-lô" · Neil Armstrong "Niu Am-xtơ-rông" · Buzz Aldrin "Bơ-dơ An-đrin" · Michael Collins
"Mai-cơn Cô-lin" · ENIAC "Ê-ni-ác" · Tim Berners-Lee "Tim Bơ-nơ-Li" · Internet "In-tơ-nét" · web "oép".
Units: `km/giờ` → "ki-lô-mét một giờ"; `W` → "oát"; `V` → "vôn".

---

## 6. Images per chapter (≤ 14 each; everything else is drawn in code or as a silhouette)

Licences: PD / CC0 / CC BY / CC BY-SA only; verify the licence TEMPLATE in each file's wikitext on Commons
(not the uploader's claim); fetch via `tools/fetch_images.py` + `tools/cutout.py` so credits are
generated. Cut-outs `.png` ≤ 1400 px, photos `.jpg` ≤ 2400 px. Source ideas are search hints, not verified
file names. Required = the scene loses its point without it (else draw a fallback and report);
★ optional = skip freely, the builder draws a fallback.

Reused (read-only, no new fetch): `c05/small_mammal` (c06s01 b1), `c01/earth` (c06s03 b1, c11s03 b1,
c11s04 b3), `c02/moon` (c11s03 b3).

### c06 (13 = 10 required + 3 ★)

| Asset id | What | Source idea (licence) | Type | Req | Scene · beat |
|---|---|---|---|---|---|
| `c06/eohippus` | Eohippus/Hyracotherium life restoration | Commons category "Hyracotherium"/"Eohippus" — Nobu Tamura or Dmitry Bogdanov restorations (CC BY / BY-SA) | cut-out | R | c06s01 b4–b5 |
| `c06/gastornis` | Gastornis life restoration | Commons "Gastornis" restorations (CC BY / BY-SA); Charles R. Knight "Diatryma" (PD, pre-1929) | cut-out | R | c06s01 b5 |
| `c06/early_primate` ★ | Plesiadapis / Notharctus restoration | Commons "Plesiadapis" (Nobu Tamura, CC BY) | cut-out | ★ | c06s01 b3 |
| `c06/pakicetus` | Pakicetus restoration | Commons category "Pakicetus" (Nobu Tamura CC BY, Bogdanov) | cut-out | R | c06s02 b1, b4 |
| `c06/ambulocetus` | Ambulocetus restoration | Commons category "Ambulocetus" (CC BY / BY-SA) | cut-out | R | c06s02 b2, b4 |
| `c06/rodhocetus` ★ | Rodhocetus restoration | Commons category "Rodhocetus" (CC BY / BY-SA) | cut-out | ★ | c06s02 b4 |
| `c06/basilosaurus` | Basilosaurus (or Dorudon) restoration | Commons "Basilosaurus" restorations (CC BY / BY-SA) | cut-out | R | c06s02 b3–b4 |
| `c06/blue_whale` | Blue whale (illustration or photo) | NOAA Fisheries/NOAA Photo Library blue whale (PD-USGov-NOAA) | cut-out | R | c06s02 b5 |
| `c06/hippo` ★ | Hippopotamus | Commons hippo photos (CC BY / BY-SA) | cut-out | ★ | c06s02 b4 |
| `c06/woolly_mammoth` | Woolly mammoth restoration | Mauricio Antón, PLoS Biology (CC BY 2.5) or Charles R. Knight (PD) | cut-out | R | c06s03 b2, b4–b5 |
| `c06/woolly_rhino` | Woolly rhinoceros restoration | Commons "Coelodonta antiquitatis" restorations (CC BY / BY-SA) | cut-out | R | c06s03 b2 |
| `c06/smilodon` | Smilodon restoration | Commons "Smilodon" restorations (Bogdanov CC BY; Knight PD) | cut-out | R | c06s03 b3 |
| `c06/megatherium` | Giant ground sloth restoration | Commons "Megatherium" restorations (CC BY / BY-SA; Knight PD) | cut-out | R | c06s03 b3 |

Drawn in code: ash plain, ferns, burrows, size-ladder silhouettes, fox/dog/bus/door/child, Eocene forest,
bats, foot-toe insets, Pakicetus teaser silhouette (c06s01 b5), river/swamp/sea, evolution strip frames
(fallback silhouettes), globe ice/land bridge, steppe, humans, cave wall drawing, bone hut, pyramid icon.

### c10 (14 = 7 required + 7 ★)

| Asset id | What | Source idea (licence) | Type | Req | Scene · beat |
|---|---|---|---|---|---|
| `c10/catalan_atlas` | Catalan Atlas (1375) caravan detail | Commons "Catalan Atlas" BnF scans (PD-old / PD-Art) | photo | R | c10s01 b4 |
| `c10/bactrian_camel` | Bactrian camel, side view | Commons "Camelus bactrianus" photos (CC BY / BY-SA) | cut-out | R | c10s01 b2–b4 |
| `c10/silkworm` ★ | Silkworm or cocoons | Commons "Bombyx mori" photos (CC BY / BY-SA) | cut-out | ★ | c10s01 b3 |
| `c10/marco_polo` ★ | Marco Polo portrait (posthumous) | Commons PD portraits (PD-old) | photo inset | ★ | c10s01 b4 |
| `c10/castle_photo` | A real moated stone castle | Commons Bodiam Castle photos (CC BY / BY-SA) | photo | R | c10s02 b1, b5 |
| `c10/armour` | Full plate armour, front | The Met Open Access on Commons (CC0) | cut-out | R | c10s02 b3 |
| `c10/tribute_giraffe` | "Tribute Giraffe with Attendant" (Ming, 1414 copy) | Commons, Philadelphia Museum of Art (PD-Art) | photo | R | c10s03 b2 |
| `c10/victoria_ship` ★ | The ship Victoria | Ortelius 1589 "Maris Pacifici" map detail (PD) or a Nao Victoria replica photo (CC BY-SA) | photo | ★ | c10s03 b5 |
| `c10/watt_engine` | A Boulton & Watt engine | Commons museum photos (Science Museum, Deutsches Museum, Powerhouse; CC BY / BY-SA) | photo or cut-out | R | c10s04 b2 |
| `c10/rocket` | Stephenson's Rocket (original or replica) | Commons Science Museum / NRM photos (CC BY / BY-SA) | cut-out | R | c10s04 b4 |
| `c10/factory_engraving` ★ | Cotton mill interior engraving (1830s) | Commons Baines/Allom "Power loom weaving" (PD-old) | photo | ★ | c10s04 b3 |
| `c10/volta_pile` ★ | Voltaic pile | Commons museum photo (CC BY / BY-SA) | cut-out | ★ | c10s05 b3 |
| `c10/edison_bulb` ★ | Early carbon-filament bulb | Commons photo (CC BY / BY-SA, PD) | cut-out | ★ | c10s05 b4 |
| `c10/bell_telephone` ★ | Bell's 1876-type telephone | Commons/Library of Congress (PD) | cut-out | ★ | c10s05 b5 |

Drawn in code: parchment maps and routes, dunes/mountains, traders, mulberry/silkworm stop-motion
fallback, goods icons, castle and cut-away, people, armour steps, tournament, trebuchet, compass bowl,
junk fleet and caravels, globe + circumnavigation, kettle/piston diagram, factory, railway map, lightning,
kite + safety card, lightning rod, battery stack fallback, bulb, street lights, telephone rooms, wires.

### c11 (11 = 7 required + 4 ★)

| Asset id | What | Source idea (licence) | Type | Req | Scene · beat |
|---|---|---|---|---|---|
| `c11/leonardo_sketch` ★ | Leonardo flying-machine drawing | Commons Codex drawings (PD-Art) | photo | ★ | c11s01 b1 |
| `c11/montgolfier` ★ | 1783 Montgolfier balloon print | Commons 18th-century prints (PD-old) | cut-out | ★ | c11s01 b1 |
| `c11/wright_flyer` | First flight, 17/12/1903 (John T. Daniels) | Library of Congress via Commons (PD) | photo | R | c11s01 b3 |
| `c11/jumbo_jet` ★ | Large passenger jet, top or side view, no airline marks | NASA Shuttle Carrier Aircraft 747 without orbiter (PD-USGov-NASA) | cut-out | ★ | c11s01 b4 |
| `c11/sputnik` | Sputnik 1 (replica / NSSDC image) | NASA NSSDC on Commons (PD-USGov-NASA) | cut-out | R | c11s03 b1 |
| `c11/saturn_v_launch` | Apollo 11 launch | NASA on Commons (PD-USGov-NASA) | photo | R | c11s03 b2 |
| `c11/aldrin_moon` | Aldrin on the Moon (AS11-40-5903) | NASA on Commons (PD-USGov-NASA) | photo | R | c11s03 b3 |
| `c11/bootprint` | Apollo 11 bootprint (AS11-40-5878) | NASA on Commons (PD-USGov-NASA) | photo | R | c11s03 b4 |
| `c11/earthrise` | Earthrise, Apollo 8 (AS08-14-2383) | NASA on Commons (PD-USGov-NASA) | photo | R | c11s03 b5 |
| `c11/eniac` | ENIAC with operators | US Army photo on Commons (PD-USGov-Military-Army) | photo | R | c11s04 b1 |
| `c11/first_web_server` ★ | The first web server computer at CERN | Commons (CC BY-SA) | photo | ★ | c11s04 b3 |

**c11s02 uses NO images at all** (no war photos, no posters, no maps from the period) — everything is
code-drawn (map blocks, silhouettes, letters, bells, dove, globe with olive branches).
Drawn in code: birds, bicycle shop, glider dunes, wind tunnel, Flyer animation, jet silhouette fallback,
route maps (Atlantic, Việt Nam), Earth orbit capsule, Saturn V animation + building scale, lunar module,
footprint erase panel, laser mirror, footprint tally, ENIAC room, shrinking computers, night globe,
undersea cables, web pages, tablet + mini app screen, timeline beads and the 11 recap icons.

---

## 7. Child-safety checklists (applied beat by beat; R6 must tick every row)

Global for both scenes: no blood, wounds, bodies, death scenes, weapons aimed at people, explosions on or
near people, fire on buildings with people, screaming, named villains. Narration word list to pin in
`tests/test_narration.py` for these two scenes (in addition to the existing gore list): `chết`, `giết`,
`máu`, `bị thương`, `xác`, `bom`, `súng`, `bắn`, `xe tăng`, `nguyên tử`, `tử trận`, `chém`, `đâm`,
`thương vong`, `phát xít`, `Hitler`, `diệt chủng`, `triệu người` (blocks casualty numbers). The words "mất"
(only in the one allowed sentence of c11s02 b3, and Magellan in c10s03 b5) and "chiến tranh", "hai phe",
"đánh nhau" are allowed.

### 7.1 c10s02 — Lâu đài và hiệp sĩ

| Beat | Show (allowed) | Must NOT show / say | SFX check | Reviewer tick |
|---|---|---|---|---|
| b1 castle | castle, moat, drawbridge, plain pennants, framed real castle photo | archers in slits, boiling oil, defenders, real coats of arms | `thud` only for the bridge | castle empty of fighters |
| b2 castle life | hall, kitchen, stable, chores, toilet chute gag | prisoners, dungeon, punishment, hunting with kills, meat carcasses | `fire` is the hearth only | humour is gentle (toilet "plop") |
| b3 armour | dressing step by step, real Met armour, scale vs child, mounting a horse | swords drawn at anyone, armour with dents/holes "from battle" | no `impact` | wow fact = page at ~7, hedged "thường" |
| b4 tournament | festival, crowd cheering, ring-tilting, quintain, confetti | knight vs knight charge, lance pointed at a person, falls, unhorsing | hooves `thud` small, `chime` | every lance points at a ring or a target board |
| b5 trebuchet | machine, stone hits an empty wall, dust, today's tourists | people near the trebuchet or on the wall, fire, broken houses, "đánh chiếm", winners/losers | `impact` + `rumble` only on the wall | frame count of people in the siege part = 0 |

### 7.2 c11s02 — Hai cuộc thế chiến

| Beat | Show (allowed) | Must NOT show / say | SFX check | Reviewer tick |
|---|---|---|---|---|
| b1 two sides | stylised map, two neutral colour groups, title card 1914–1918 | country names on the map, flags, leaders, red/black colour coding, arrows of attack, "kẻ xấu"/"phe ác" | `wind`, soft `chime` | no side is shown as good or bad |
| b2 leaving & truce | distant soldier silhouettes walking away (backs, generic caps, no weapons), waving family, letters, lanterns + handshakes at Christmas | rifles, helmets of a recognisable army, trenches with barbed wire, shelling, wounded, the football match as fact | soft `whoosh`, `chime`, `sparkle` | wow fact hedged "ở nhiều nơi" |
| b3 1918 → 1939–1945 | bells, hugs, map dims, dark windows, one candle, a child on a train with a suitcase (calm) | bombing, searchlights, sirens, ruins, fire, planes, tanks, numbers, atomic bomb, Holocaust, any Việt Nam 1940s event | `chime` bells, `wind`; NO `boom`/`impact`/`rumble`/`roar` | the allowed sentence appears exactly once, nothing more graphic |
| b4 peace 1945 | bells, dancing, soldiers hugging families, confetti, dove | victory parades with weapons, defeated people, flags | `chime`, `sparkle`, `chirp` | ending feels joyful, not triumphant over anyone |
| b5 why remember | plain globe + olive branches, round table of many people, "193 nước", flower + candle at a stone, dove | the UN emblem or flag, war memorial with names, graves, poppies tied to one country | `chime`, `chirp`, `sparkle` | final message = talk instead of fight; teaser to the Moon is hopeful |

Also out of scope everywhere in c10/c11 (design): modern Vietnamese political history — no 1858+ colonial
events, no 1945 Việt Nam events, no later wars. Mentioning Hà Nội / TP. Hồ Chí Minh as flight endpoints
(c11s01 b5) is geography only.

---

## 8. Open questions for the user (ANSWERED 2026-10-16)

The user decided all four on 2026-10-16:

- **Q1 (c10s02 b4): KEEP the safe ring-tilting game.** No blunt-lance joust. Verified in the build: b4 narration says "luồn mũi giáo qua chiếc vòng nhỏ treo trên cột" (a ring on a post), no knight charges another, nobody falls; `tests/test_narration.py::test_c10s02_is_castle_life_and_sport_never_a_fight` pins "chiếc vòng" and bans "đối đầu / húc / lao vào nhau / hai hiệp sĩ".
- **Q2 (c11s02 b2): KEEP the 1914 Christmas truce** as the wow-fact (hedged "ở nhiều nơi", no football match stated as fact; pinned by `test_c11s02_hopeful_ending_and_christmas_truce_is_hedged`). "193 nước" stays in b5 as the hopeful ending.
- **Q3 (c11s03): ADD Phạm Tuân.** The design rule "no modern Vietnamese history in these chapters" is lifted for this single, non-political item (the flight is science/exploration: 23/7/1980, Soyuz 37, Interkosmos programme, first Vietnamese and first Asian in space). It sits at the end of b5 (after Apollo 11 and Earthrise, before the recap): "Năm 1980, chú Phạm Tuân bay vào vũ trụ trên tàu Soyuz 37. Chú là người Việt Nam và người châu Á đầu tiên bay vào vũ trụ." Picture: cut to Earth orbit, a code-built Soyuz, chip "1980 · Phạm Tuân · người Việt Nam đầu tiên bay vào vũ trụ", the real portrait `c11/pham_tuan` (Commons `File:Phạm Tuân .JPG`, CC BY 3.0, Duyphuong, 2012) as a framed card. The recap names him in its third summary sentence. A collectible card `pham_tuan` (c11) unlocks at c11s03-b5. Beat ids and counts unchanged; b5 grew to 79 words / 31 s (the only beat above the 62-word cap; the test allows 80 for it).
- **Q4 (c06s03 b5, c11s04 b5): checked 2026-10-16, no change needed.** c11s04's finale (3D rebuild) shows 11 icons and an empty 12th bead, no icons of chapters 7-9, so nothing is promised there. Every forward teaser names the right target: c06s03 -> "Tổ tiên loài người" (c07, built); c07s05 -> "Văn minh cổ đại" (c08, plate kicker "Chương 8 · sắp ra mắt", teaser = farming/villages 12.000 years ago, matches the registry era); c09s01 -> "Bạch Đằng năm 938" (the next BUILT c09 scene; c09s02 is not built, the teaser only says "nhiều thế kỷ sau ... dùng thủy triều để giữ nước"); c09s03 -> chapter 10 (camels on a long road); c10s01-s04 -> the next scene; c10s05 -> c11 (flying); c11s01-s03 -> the next scene; c11s04 -> "Chương của riêng em!".
