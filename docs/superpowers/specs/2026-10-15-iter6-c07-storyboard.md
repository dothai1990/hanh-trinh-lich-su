# Iteration 6 — Storyboard: chapter 7 "Tổ tiên loài người" in three.js (c07s01–c07s05) (2026-10-15)

Contract for the **narration writer** (`content/narration/c07.json` + `tests/test_narration.py`), the
**image fetcher** (`tools/fetch_images.py` PLAN rows → `assets/img/c07/`, `assets/credits.json`), the
**scene builders** (`scenes/c07/s01.js` … `s05.js`, shared `scenes/c07/_lib.js` on top of the `js/fx3d/`
kit) and the **reviewer**.
Design: [iteration-6 design](2026-10-15-iter6-threejs-c06-c07-c10-c11-design.md) (chapter 7 framework, shared 3D
kit) · [iteration-5 design](2026-10-15-iter5-recap-hints-3d-design.md) (rules A, B, C, D, 3D contract) · format and
3D look follow the [c09 storyboard](2026-10-15-iter5-c09-storyboard.md) · child-safety rules:
[iteration-4 design](2026-10-13-iter4-c06-c10-c11-design.md) + AGENTS rules 14, 35–38.

Counts: **5 scenes · 30 beats** (each scene = 5 story beats + 1 recap) · **5 wow-facts** (one per scene) ·
**11 required images** + up to 8 optional ★ (§5). Registry already lists
`c07: ['c07s01', 'c07s02', 'c07s03', 'c07s04', 'c07s05']`, era "7 triệu năm trước".

Audience: a young child (rule C — never write an age anywhere).

Neighbours: **c06s03** (Kỷ băng hà) ends its recap on "Còn con người đầu tiên là ai?" → c07s01 b1 answers it.
c06s03 b4 ALREADY shows ice-age people in fur watching mammoths, painting mammoths on a cave wall and
mammoth-bone huts — c07s04 must not repeat that picture (no mammoth painting as the main image; use horses,
aurochs, deer and hand stencils; a one-line callback is fine). **c08** "Văn minh cổ đại" (12.000 năm trước,
farming, villages) follows; it is not built yet (`enabled: false`), see §8 Q1.

---

## 0. Conventions used below

**Ids are fixed.** Scene ids, beat ids (`b1..b6`) and beat counts in §2 are the contract. Titles are the UI
titles; eras are the scene era labels (the narration writer may polish wording, not the dates).

**Beats.** "(N s)" is the target animation length; the builder sets `duration` = mp3 length rounded up
(iteration-4/5 beats came out 16–26 s), times cues to sentence starts (≈ 0,27 s per word) and keeps the scene
idling correctly for any `t` beyond `duration` (AGENTS rule 2 and 35: `render3d` is a pure function of
`(b, t)`; no `Math.random`/`Date`; deterministic noise only from `T.rng(seed)` inside `init3d`).
Narration per base §6 + tests: talk to "em", 25–62 words per beat, sentences ≤ 20 words, digits in `text`,
words in `say`, exactly one `Em có biết không?` per scene (marked **★WOW**), never in the recap beat.
"Narration intent" is NOT final text.

**Rule A — hints.** The `hint` on each beat is shown BEFORE that beat starts (b1's hint on the intro frame
`b = -1`) and says what the child will see after tapping (≤ 7 words, "Xem …" / "Cùng xem …" / "Bấm để thấy …").
The hotspot ring sits on a neutral visible spot (or where the next action will happen, if already on screen).
Hotspots are logical 1920×1080 on the 2D overlay, y ≤ ~800.

**Rule B — recap.** b6 of each scene is `recap: { title: 'Tóm tắt' }` (engine montage) with hint
"Xem lại cả chương nhỏ" and hotspot (960, 420). Narration = 2–3 summary sentences + 1 comment ("Vậy là…",
"Điều tuyệt vời là…", "Thật kỳ diệu…") + the teaser (ends with `?` or `!`). The b5 story beat must NOT end on
the teaser or a question. Card list per recap below (held `t` + caption).

**Rule D — real images first.** Every person-like reconstruction, fossil, tool and painting the child sees
"for real" is a licensed photo (§5) shown as a framed **"ảnh thật"** card (2D overlay, kit `photoCard`), a
3D **photo billboard / framed photo card** in the scene (kit), or a **texture** (cave wall). three.js builds
only what has no usable photo: landscapes (savanna, Rift Valley, lake shore, volcano, cave interior, ice-age
valley), sky/fog/light, the globe with ice-age coastlines and route lines, knapping/fire-making mechanisms,
ash rain and footprints forming, camera moves, and faceless silhouette figures for actions (walking,
gathering, knapping, carrying fire, painting, paddling). Never a 3D "face" of a hominin.

**SFX** — engine names only: `boom rumble whoosh sparkle chime pop hum thud roar screech chirp splash water
wind fire impact` (opts `vol`, `pitch`, `dur`, `size: small|big`). Knapping = `thud` small (pitch 1.3–1.5,
vol 0.3) + `impact` (vol 0.2) on the flake. Times are suggestions. No `roar`/`screech`/`boom` in this chapter
(nothing frightening is needed); `rumble` only for the volcano (vol ≤ 0.25).

**3D look ("documentary at night", three.js r180 vendored, no CDN).** Same as c09 §0: ACES tone mapping,
sRGB; `FogExp2` haze in the sky colour; gradient sky dome; dim cool hemisphere fill + one warm key light
(shadows only at quality 1, ≤ 1024²) + `PointLight`s for fires/lamps (flicker = sum of two sines of `t`);
additive glow sprites (sun, embers, lamp flames, route-line heads); `MeshStandardMaterial`, `flatShading` for
terrain/rocks; canvas textures for detail. Use the iteration-6 kit `js/fx3d/` (terrain/mountains, water, sky
presets `night` `dawn` `golden` `ice-age` `space`, photo billboard / framed photo card, cut-out figure
billboard with stepped poses, low-poly props incl. trees, camera rigs, pinned labels, disposal). Chapter-only
helpers in `scenes/c07/_lib.js` (rule 22).
- **Stop-motion**: figures, hands, flakes breaking off, footprints appearing, paint strokes, paddles, route
  tokens: `ts = step(t, 12)`; camera, light, fog, ash fall, water and route-line growth are smooth.
- **Figures**: faceless silhouette cut-outs (canvas-drawn, `alphaTest`, Y-billboard), 2–3 pose frames.
  Three body types, consistent across scenes: **"Lucy" type** (short ~1,1 m, long arms, upright, hairy
  outline), **"erectus" type** (tall, long legs, simple hide wrap), **"sapiens" type** (our shape, hide/fur
  clothes, hair). Carry only: walking sticks, digging sticks, baskets, gourds, stones being knapped, burning
  branches/torches, stone lamps, paint pads, paddles, babies. **No spears, no clubs, no raised stones toward
  anyone/any animal.**
- **Budgets**: ≤ ~150 draw calls, ≤ ~150 k triangles at quality 1; `InstancedMesh` for grass tufts, acacias,
  pebbles, footprints, ash flakes, embers, route tokens; quality 0.5 halves instance counts, shadows and
  antialias off. Heavy beats to check with `--quality low`: s01 b4 (ash + prints), s03 b5 (many fires),
  s04 b4 (cave wall textures + torch light), s05 b5 (globe + all routes + lights).
- **2D overlay** (`render`): era plate, chips, labels, photo cards, grain/vignette, light dust; labels tied to
  3D points via pure `camPose(b, t)` or `g.three?.project(obj)`; never a full-screen fill.
- **Palette per scene**: s01 golden-hour savanna ochre/olive + volcanic grey-blue (b4); s02 pale morning lake
  turquoise + warm stone; s03 deep night blue → amber firelight; s04 dawn rose (Africa), cold blue-white
  (Neanderthal valley), cave umber/ochre in torchlight; s05 space-dark globe with warm route lines, ground
  vignettes in dawn/sea-teal/ice-blue.

**Subtitle band.** Every label, chip, ruler and prop that must be read sits at y ≤ ~850 (AGENTS rule 29).

---

## 1. Chapter 7 — Tổ tiên loài người (c07)

Chapter era (registry): "7 triệu năm trước". One continuous idea for the child: **we are one big family
with many relatives; most relatives are gone; our own kind (Homo sapiens) learnt tools, fire and art, then
walked all over the world.**

### c07s01 — Lucy đứng thẳng · era "Khoảng 7 đến 3 triệu năm trước" · ambient `wind` (vol 0.15)

**Set (built once in `init3d`):** East-African Rift landscape at golden hour: low-poly terrain with a long
escarpment (rift wall) on one side, a lake glint far away, a mosaic of woodland patches thinning into
savanna (instanced flat-topped acacias, grass tufts), eroded badland gullies (Hadar look) for b2, a far
volcano (Sadiman look) + an ash plain for b4. A **"family bush"** for b1/b5: a 3D branching tree of
glowing tubes (`TubeGeometry`, `drawRange` grows smoothly), trunk at the bottom = "tổ tiên chung", branches
fanning upward and outward; most twigs end (dim cap = "đã biến mất"), two twigs reach the top: **tinh tinh**
(left) and **chúng ta** (right). A museum vitrine (dark plinth, glass box, cool rim light) for the Lucy cast
photo (b2). "Lucy"-type silhouettes (4–5).

- **Intro (b = -1):** pre-dawn haze over the Rift; camera high (y ≈ 90) drifting along the escarpment, sun
  sprite under the horizon. 2D: era plate. Hint for b1 **"Xem cây gia đình loài người"**, hotspot (960, 380)
  on the bright sky above the rift (where the bush grows).
- **b1 (18 s) — Họ hàng, không phải tổ tiên.** The family bush grows out of the haze above the landscape
  (smooth growth, branch heads = glow sprites). At the fork near the bottom a chip "tổ tiên chung · khoảng 6–7
  triệu năm trước". Left top twig: ★ framed photo card of a **today's chimpanzee** (`c07/chimpanzee`, optional;
  without it a chimp silhouette), label "tinh tinh ngày nay". Right top twig: a faceless family silhouette
  (adult + small child holding hands), label "chúng ta". Many side twigs light up and fade at their tips
  (stepped, one per 0,5 s), label once "nhiều họ hàng đã biến mất". Camera slow push-in.
  Narration intent: answer c06's question — about 6 to 7 million years ago, in Africa, one family of animals
  split into branches (hedge "các nhà khoa học cho rằng"); one branch led to chimpanzees, another to us and
  to many human relatives who are gone now; so the chimpanzee is our cousin, not our grandparent — people
  did NOT come from today's chimpanzees or monkeys. It is a bush, not a ladder.
  SFX `wind` (dur 3, vol 0.15) 0.3, `sparkle` (vol 0.25) 2.0 (bush grows), `chime` (vol 0.3) 6.0 (chimp twig),
  `chime` (pitch 1.3, vol 0.3) 8.0 (us twig), `pop` ×4 (vol 0.2) 10.0–12.0 (side twigs). **Hint (before b2):
  "Bấm để thấy bộ xương Lucy"**, hotspot (1250, 600) on the badland gullies now visible below the bush.
- **b2 (18 s) — Lucy.** The bush fades; camera swoops down into the badland gully at sunset. Stop-motion: two
  scientist silhouettes (hats, brushes, a notebook) kneel; small bone pieces (low-poly bone props, ivory
  colour) appear one by one in the dirt with a glint. Then a cross-fade (1 s) to the museum vitrine: the
  **real Lucy cast photo** (`c07/lucy_cast`, black-background photo) as a tall framed card inside the glass,
  rim-lit; camera dollies slowly up the skeleton. 2D chips: "Lucy · khoảng 3,2 triệu năm trước", "Ê-ti-ô-pi-a,
  năm 1974" (spoken in `say`; chip shows "Ethiopia, năm 1974" or "Ê-ti-ô-pi-a" — writer's choice, keep one),
  "bản đúc bộ xương (bản gốc ở Ê-ti-ô-pi-a)", "khoảng 40% bộ xương". Narration intent: in 1974 scientists in
  Ethiopia found many bones of one small individual who lived about 3,2 million years ago; that night their
  camp played a song called "Lucy in the Sky with Diamonds", so they called her Lucy; in Ethiopia she is
  called Dinkinesh, "em thật tuyệt vời". She is a very distant relative of ours.
  SFX `wind` (dur 2, vol 0.12) 0.2, `pop` ×4 (vol 0.25, pitch 1.2→1.5) 3.0–5.4 (bones), `whoosh` (soft)
  7.5 (cross-fade), `chime` 8.5 (vitrine light), `hum` (vol 0.15, dur 3) 12.0. **Hint (before b3): "Xem Lucy
  bước đi bằng hai chân"**, hotspot (960, 600) on the vitrine floor (the figure will step out of the frame).
- **b3 (18 s) — Đi bằng hai chân.** Left third: **real reconstruction** `c07/lucy_reconstruction` (museum
  model, cut-out, head-to-hips crop or full figure if the photo is acceptable, see §5) standing beside a 2D
  height ruler: "Lucy ≈ 1,1 m", next to a door outline 2 m and a "một em nhỏ" outline (no age written). Then
  the camera flies out into the savanna: a "Lucy"-type silhouette walks upright across the grass (stop-motion
  walk, 12 fps), long arms swinging; a 2D x-ray inset (simple line drawing, not a photo) highlights hip + knee
  with chip "hông và đầu gối cho thấy Lucy đi bằng hai chân". At the end she climbs into a tree at dusk
  (3 stepped frames) and settles on a branch. Narration intent: Lucy was small, about as tall as a young child
  (no age!), but she walked on two legs like us — her hip and knee bones show it (hedge "các nhà khoa học nhận
  ra"); she probably still climbed trees, maybe to sleep safely (hedge "có lẽ"). Walking upright freed the
  hands to carry things.
  SFX `chirp` (vol 0.25) 0.5, `thud` small (vol 0.15) ×6 at 6.0–8.5 (soft footsteps), `chime` 10.0 (x-ray),
  `whoosh` (soft) 14.0 (climb), `chirp` 15.5. **Hint (before b4): "Xem núi lửa phun tro bụi"**, hotspot
  (1500, 300) on the far volcano cone (visible in this frame's background).
- **b4 (20 s) — Dấu chân Laetoli.** Cut to a grey-blue morning plain under the volcano (Sadiman look). The
  volcano puffs (smooth smoke column, `rumble` low), fine ash flakes drift down (instanced, smooth) and cover
  the plain pale grey; a light rain (short streaks, stepped) darkens it to damp grey. Two "Lucy"-type
  silhouettes (one bigger, one smaller) walk across side by side (stop-motion), and **footprints** appear one
  by one behind them (instanced decals pressed into the ash, 12 fps). A bird track crosses too (tiny decals).
  Sun comes out; ash dries pale; a time-lapse: new ash/earth layers slide over the prints (3 stepped layers,
  smooth fade) — then scientist silhouettes brush them open again ("năm 1978"). Then the **real photo**
  `c07/laetoli_footprints` fades in as a framed "ảnh thật" card (x ≈ 1480, y ≈ 380, w ≈ 520) for ~5 s.
  2D chips: "Laetoli, Tan-da-ni-a" (chip text "Laetoli, Tanzania"), "khoảng 3,6 triệu năm trước".
  Narration intent: in Tanzania a volcano covered the ground with ash, rain made it soft, two (or more)
  walkers left their footprints, then the ash hardened like cement and was buried; scientists found them in
  1978; they are footprints of feet like ours, walking upright (hedge: "có lẽ là họ hàng cùng loài với
  Lucy"). **★WOW**: "Em có biết không? Những dấu chân ấy còn cổ hơn Lucy: khoảng 3,6 triệu năm!"
  SFX `rumble` (vol 0.2, dur 2) 0.5, `wind` (dur 3, vol 0.15) 2.5 (ash), `water` (dur 2, vol 0.12) 5.0 (rain),
  `thud` small (vol 0.12, pitch 1.4) ×8 at 7.0–10.5 (steps), `whoosh` (soft) 12.5 (layers), `chime` 15.0 (photo),
  `sparkle` (vol 0.25) 16.5 (wow). **Hint (before b5): "Xem một ngày của gia đình Lucy"**, hotspot (960, 560)
  on the uncovered trackway.
- **b5 (18 s) — Một ngày của Lucy.** Back to the woodland-savanna mosaic in warm late light. A small group of
  "Lucy"-type silhouettes: a mother carrying a baby on her back, two gathering fruit from a low tree and
  digging roots with a stick (stepped), one sitting and cracking a hard seed between two stones (stepped,
  small `thud`), all close together; a big bird and a few antelope graze nearby (calm). At sunset they climb
  into the trees (stepped) and the camera rises to a silhouette of the tree against an orange sky. 2D chips:
  "hái quả", "đào củ", "ở gần nhau cho an toàn". Narration intent: Lucy's family probably ate fruit, leaves,
  roots and seeds; they stayed close together and looked after their babies (hedge "có lẽ"); they lived in
  Africa for a very long time. Calm ending — a good night in the trees, NOT the teaser.
  SFX `chirp` (vol 0.25) 0.5, `pop` (vol 0.2) 4.0 (fruit), `thud` small (vol 0.15) ×3 at 7.0–8.0 (seed),
  `wind` (dur 3, vol 0.12) 11.0, `chirp` (vol 0.2) 14.0. **Hint (before b6): "Xem lại cả chương nhỏ"**,
  hotspot (960, 420).
- **b6 (20 s) — Tóm tắt** · `recap: { title: 'Tóm tắt' }`. 5 cards + "Tiếp theo: Công cụ đá" plate. Cards:
  b1 t ≈ 14 (full bush, two lit tips) "Cây họ hàng nhiều nhánh" · b2 t ≈ 14 (Lucy cast in the vitrine)
  "Lucy, khoảng 3,2 triệu năm" · b3 t ≈ 9 (walking silhouette) "Đi bằng hai chân" · b4 t ≈ 13 (prints in the
  ash) "Dấu chân Laetoli" · b5 t ≈ 15 (family in the tree, sunset) "Gia đình Lucy". Lighting: b1 → sentence 1,
  b2+b3 → sentence 2, b4+b5 → sentence 3.
  Narration intent: (1) Long ago in Africa our family split into many branches; chimpanzees are our cousins.
  (2) Lucy, about 3,2 million years old, walked on two legs. (3) Footprints in volcanic ash show that very
  old walk. Comment: "Thật kỳ diệu, chỉ vài khúc xương và dấu chân mà kể được cả một câu chuyện dài." Teaser:
  later, some relatives learnt to turn a plain stone into something very useful — "Đó là gì nhỉ?"
  SFX `chime` ×5 (vol 0.3), `whoosh` (soft) at the plate.

### c07s02 — Công cụ đá · era "Khoảng 3,3 đến 1 triệu năm trước" · ambient `water` (vol 0.12, lake shore)

**Set:** a lake shore (Turkana look): turquoise shallow water (kit water, gentle scroll), pebble beach
(instanced cobbles, flat-shaded, warm grey/brown), a dry stream bed, acacias, low hills; a flat "work rock".
Close-up rig for hands: a large faceless cut-out hand pair (canvas silhouette, 3 pose frames) + low-poly
cobble and flake meshes (pre-split geometry: the flake is a separate mesh that pops off). "Lucy"-type and
"erectus"-type silhouettes. A hand-axe "shaping" model: one low-poly teardrop with 8–10 pre-cut flake meshes
on both faces that detach one by one.

- **Intro (b = -1):** morning mist over the lake, pebbles glinting at the water's edge; camera low along the
  shore. Era plate. Hint for b1 **"Xem hòn đá thành dao sắc"**, hotspot (900, 640) on the pebble beach.
- **b1 (18 s) — Đá gõ vào đá.** Close-up on the work rock: the cut-out hands hold a round hammerstone and a
  cobble; three strikes (3 frames each, stop-motion), each knocks a flake off (flake mesh flies a short arc,
  smooth, lands); the broken face glints (specular sweep). 2D chip "cạnh đá sắc như dao" and a small safety
  chip "đá sắc — chỉ xem, không tự làm". Then the **real photo** `c07/oldowan_chopper` fades in as a framed
  card "công cụ đá ghè — kiểu cổ nhất" (x ≈ 1500, y ≈ 360). Narration intent: some relatives found that
  knocking one stone hard against another breaks off a thin sharp piece; the oldest stone tools known today
  are about 3,3 million years old, from Kenya, and we do not know for sure who made them (hedge "những công cụ
  đá cổ nhất mà ta biết hiện nay").
  SFX `water` (dur 2, vol 0.1) 0.3, then per strike `thud` small (pitch 1.4, vol 0.3) + `impact` (vol 0.18)
  at 3.0/5.0/7.0, `sparkle` (vol 0.2) 8.5 (glint), `chime` 11.0 (photo). **Hint (before b2): "Xem người khéo
  léo dùng dao đá"**, hotspot (1100, 560) on the flakes lying on the rock.
- **b2 (18 s) — Người khéo léo.** Camera pulls back: a small group of slightly taller silhouettes (between
  "Lucy" and "erectus" types) at the shore. Stop-motion vignettes, left to right: one cuts tall grass/reeds
  with a flake; one scrapes bark from a stick (to make a digging stick); one cracks hard nuts with a
  hammerstone on an anvil stone; a young one watches and copies. 2D chip "Homo habilis = người khéo léo"
  (say "Hô-mô ha-bi-lít"), chip "khoảng 2,4 triệu năm trước" (hedged with "khoảng"). Narration intent: about
  2,6 million years ago stone tools became common; a relative scientists call Homo habilis, "người khéo
  léo", probably made and used them (hedge "các nhà khoa học cho rằng"); with a sharp stone you can cut,
  scrape and crack things your teeth and nails cannot.
  SFX `water` (dur 2, vol 0.1) 0.3, `whoosh` (soft, vol 0.15) 3.0 (reeds), `thud` small (vol 0.2) ×3 at
  7.0–8.0 (nuts), `pop` (vol 0.2) 8.4 (nut opens), `chirp` 12.0. **Hint (before b3): "Xem người cao lớn đi
  xa"**, hotspot (1550, 520) on the open savanna beyond the shore.
- **b3 (18 s) — Homo erectus và cậu bé Turkana.** Wide flyover of the savanna: a line of tall "erectus"-type
  silhouettes walks a long distance (stop-motion walk, camera tracking alongside, smooth); heat shimmer
  glow sprites. Then the **real reconstruction** `c07/turkana_boy` appears as a framed card (x ≈ 420,
  y ≈ 380) with a 2D height ruler "khoảng 1,6 m" beside the walking silhouette. 2D chips: "Homo erectus" (say
  "Hô-mô ê-réc-tút"), "cậu bé Turkana · khoảng 1,5 triệu năm trước", "hồ Turkana, Kê-ni-a" (chip text
  "hồ Turkana, Kenya"). Narration intent: later came a relative scientists call Homo erectus — tall, with long
  legs, made for walking far; near Lake Turkana scientists found the skeleton of a boy who lived about 1,5
  million years ago and was already very tall; some Homo erectus groups walked as far as Asia (one sentence,
  hedged "các nhà khoa học tìm thấy dấu vết của họ ở tận châu Á"). Guard-rail: do NOT say Homo erectus was
  "the first to stand upright" (Lucy did long before); do not translate the name as "người đứng thẳng đầu
  tiên".
  SFX `wind` (dur 3, vol 0.15) 0.5, `thud` small (vol 0.12) ×6 at 2.0–5.0 (steps), `chime` 8.0 (card),
  `whoosh` (soft) 12.0 (camera), `chirp` 15.0. **Hint (before b4): "Bấm để thấy làm rìu tay"**, hotspot
  (960, 600) on the work rock the walkers pass.
- **b4 (20 s) — Rìu tay.** Close-up again: the hand-axe shaping model on the work rock; the hands turn it and
  strike alternately on both faces; flakes come off one by one (10 stepped strikes), the blank becomes a
  symmetric teardrop; camera orbits 90° to show both faces (smooth). Then the **real photo** `c07/hand_axe`
  fades in as a framed card next to the 3D one (x ≈ 1460, y ≈ 380), caption "rìu tay thật (bảo tàng)".
  2D chips: "đối xứng hai mặt", "cầm vừa tay". Narration intent: Homo erectus made a new, cleverer tool, the
  hand axe: they chipped both sides carefully into a teardrop; it could cut, chop branches, dig and scrape;
  making one needs planning and patience. **★WOW**: "Em có biết không? Người xưa làm rìu tay theo cùng một
  kiểu suốt hơn 1 triệu năm!" (hedge "hơn 1 triệu năm").
  SFX `thud` small (pitch 1.4, vol 0.25) + `impact` (vol 0.15) ×10 at 1.5–9.0, `whoosh` (soft) 10.0 (orbit),
  `chime` 12.0 (photo), `sparkle` (vol 0.25) 14.0 (wow). **Hint (before b5): "Xem người lớn dạy em nhỏ"**,
  hotspot (760, 560) on the empty shore where the pair will sit.
- **b5 (18 s) — Học từ người lớn.** Golden light; an older "erectus" silhouette sits with a smaller one on
  the beach; the older one knaps slowly (stepped), the small one copies — the first try breaks wrong (a
  flake snaps the wrong way, small `pop`), the second works; the older one nods (2 pose frames). Camera pulls
  back: finished hand axes lined up on the work rock glinting in the sunset, the lake gold. 2D chip "học
  bằng cách xem và làm theo". Narration intent: making good tools takes a long time to learn; the young
  watched the grown-ups and tried again and again (hedge "có lẽ"); that is how skills passed from parents to
  children — the beginning of learning together. Calm ending.
  SFX `water` (dur 3, vol 0.1) 0.5, `thud` small (vol 0.2) ×4 at 3.0–6.0, `pop` (vol 0.2) 7.2 (wrong break),
  `thud` small 9.5, `chime` (vol 0.3) 10.5 (success), `chirp` (vol 0.2) 14.0. **Hint (before b6): "Xem lại cả
  chương nhỏ"**, hotspot (960, 420).
- **b6 (20 s) — Tóm tắt** · `recap: { title: 'Tóm tắt' }`. 5 cards + "Tiếp theo: Chinh phục lửa". Cards:
  b1 t ≈ 9 (flake flying) "Đá gõ vào đá" · b2 t ≈ 12 (group at the shore) "Người khéo léo" · b3 t ≈ 10
  (walkers + Turkana card) "Homo erectus đi xa" · b4 t ≈ 14 (3D axe + photo) "Rìu tay" · b5 t ≈ 15 (axes in
  the sunset) "Học từ người lớn". Lighting: b1+b2 → sentence 1, b3+b4 → sentence 2, b5 → sentence 3.
  Narration intent: (1) Knocking stones made sharp tools, more than 3 million years ago. (2) Homo erectus
  walked far and made beautiful hand axes. (3) The young learnt from the grown-ups. Comment: "Vậy là đôi bàn
  tay và cái đầu biết nghĩ đã giúp họ hàng ta sống tốt hơn." Teaser: but the night was still cold and dark…
  "Thứ gì sẽ mang ánh sáng và hơi ấm đến nhỉ?"
  SFX `chime` ×5 (vol 0.3), `whoosh` (soft) at the plate, one `thud` small (pitch 1.4, vol 0.2) on the last word.

### c07s03 — Chinh phục lửa · era "Khoảng 1 triệu năm trước" · ambient `wind` (vol 0.12), then fire

**Set:** night savanna with dry grass (instanced), a distant storm (cloud planes, lightning = one soft
brightening of the sky dome + a thin emissive bolt mesh, no strobe), a rock shelter/cave mouth (Wonderwerk
look: low-poly overhang) with a hearth ring of stones, a campfire system (flame = 3 layered additive sprites
with stepped flame frames, embers ≤ 300 instanced, warm `PointLight` with flicker), a hand-drill rig
(stick, hearth board, tinder bundle, hands cut-out), a wide night plain for b5 with many small fire glows.
"erectus"-type silhouettes, later mixed with "sapiens"-looking ones only in b5 (far, tiny).

- **Intro (b = -1):** dark savanna under stars; a faint storm glow on the horizon; camera low in the grass.
  Era plate. Hint for b1 **"Xem tia sét đánh xuống"**, hotspot (1400, 320) on the storm on the horizon.
- **b1 (18 s) — Lửa từ thiên nhiên.** The storm comes closer; one lightning bolt (single soft flash, sky
  brightens over 0,3 s and fades over 1 s — no strobe) touches a dead tree far away; a line of grass fire
  glows on the far plain (emissive strip + glow sprites, smooth spread), animals (antelope silhouettes) trot
  away calmly; at dawn a silhouette stands at a safe distance looking at a smouldering branch, then (stepped)
  carefully picks up its unburnt end and carries the glowing branch away. 2D chip "lửa có lẽ đến từ sét đánh
  cháy cỏ khô". Narration intent: long ago, fire came by itself: lightning set dry grass alight; animals ran
  from it, and people were afraid too; but some relative, brave and careful, may have carried a burning
  branch home (hedge "có lẽ", "các nhà khoa học đoán rằng").
  SFX `wind` (dur 3, vol 0.15) 0.3, `rumble` (vol 0.2, dur 2) 3.0 (thunder, soft), `fire` (dur 4, vol 0.15) 5.0,
  `chirp` (vol 0.2) 11.0 (dawn), `whoosh` (soft) 13.0 (branch lifted). **Hint (before b2): "Xem lửa trong hang
  đá"**, hotspot (900, 560) on the glowing branch.
- **b2 (18 s) — Giữ lửa trong hang.** Inside the rock shelter at night: the carried branch lights a small
  fire in the stone ring; silhouettes add sticks (stepped), the fire grows; the shelter wall turns warm
  orange, shadows dance (light flicker); camera slow push-in from the cave mouth. 2D chip "khoảng 1 triệu năm
  trước — tro bếp cổ trong một hang ở Nam Phi" and chip "phải có người trông lửa cả đêm". Optional ★
  `c07/wonderwerk_cave` photo card. Narration intent: in a cave in South Africa scientists found ashes and
  burnt bones/plants about 1 million years old — maybe some of the oldest signs of people using fire (hedge
  "có lẽ", "một trong những"); keeping a fire alive meant feeding it all night; it was precious.
  SFX `fire` (dur 6, vol 0.2) 0.5, `pop` (vol 0.2) ×3 at 3.0/5.0/7.0 (sticks), `hum` (vol 0.12, dur 3) 10.0,
  `fire` (dur 4, vol 0.2) 13.0. **Hint (before b3): "Xem lửa giúp người xưa thế nào"**, hotspot (960, 520) on
  the fire.
- **b3 (18 s) — Lửa giúp gì?** Four quick vignettes around the same hearth, each with a 2D icon chip that
  lights in turn: (1) **ấm** — silhouettes stop shivering (pose change), frost on the cave mouth melts; (2)
  **sáng** — the dark shrinks back, two animal-eye glints at the edge of the light blink and move away (no
  body drawn, no threat beyond that); (3) **nấu chín** — roots/tubers roast on hot stones, soften (colour
  shift), a silhouette blows and eats; (4) **quây quần** — everyone sits close, one gestures as if telling a
  story, shadows on the wall make a deer shape (hand shadow). Narration intent: fire gave warmth, light,
  safety from wild animals that kept away, and cooked food that is softer and easier to eat (hedge for any
  brain claim: "một số nhà khoa học cho rằng nấu chín giúp…"); and people gathered around it and talked.
  SFX `fire` (dur 4, vol 0.15) 0.3, `chime` (vol 0.25) ×4 at 2.0/6.0/10.0/14.0 (icons), `sparkle` (vol 0.15)
  6.5, `hum` (vol 0.12) 14.5. **Hint (before b4): "Bấm để thấy tự nhóm lửa"**, hotspot (700, 600) on the
  ground beside the hearth (where the drill will be set).
- **b4 (20 s) — Tự nhóm lửa.** Close-up rig: cut-out hands spin a straight stick between the palms on a
  wooden board (stop-motion, 12 fps; stick blur sprite), wisps of smoke (smooth sprites), a tiny glowing
  ember (glow sprite) is tipped into a dry-grass bundle; the hands lift it and blow (2 frames) — it bursts
  into a small flame (stepped). Second mini-shot: two stones struck together throw sparks into tinder
  (spark sprites, 3 strikes). Safety chip (stays the whole beat): "Lửa rất nguy hiểm — chỉ người lớn mới được
  nhóm lửa". Narration intent: much later, people learnt to make fire themselves, probably by spinning a
  wooden stick fast or by striking certain stones to make sparks (hedge "có lẽ", "người xưa có thể đã…");
  then fire could be made anywhere. **★WOW**: "Em có biết không? Trong mọi loài vật, chỉ con người biết tự
  nhóm lửa!" Do NOT give step-by-step instructions a child could copy (no "em hãy thử").
  SFX `whoosh` (soft, pitch 1.3) ×4 at 1.0–4.0 (spinning), `sparkle` (vol 0.2) 6.0 (ember), `fire` (dur 3,
  vol 0.2) 8.0 (flame), `impact` (vol 0.15, pitch 1.5) ×3 at 11.0–12.0 (stones), `chime` 15.0 (wow).
  **Hint (before b5): "Xem lửa sáng khắp nơi"**, hotspot (960, 300) on the night sky above the cave.
- **b5 (18 s) — Bếp lửa khắp nơi.** Camera rises out of the cave mouth over a wide night plain: one by one
  (stepped, then faster) many small fire glows appear across valleys and hills like stars on the ground, each
  with tiny seated silhouettes; the real stars above echo them. 2D chip "khoảng 400.000 năm trước, nhiều nơi
  đã có bếp lửa" (hedged with "khoảng"). Narration intent: little by little, fire spread with the people;
  by about 400.000 years ago hearths were common in many places (hedge "các nhà khảo cổ tìm thấy nhiều bếp
  lửa cổ"); around the fire, families ate, rested and shared stories. Calm ending.
  SFX `fire` (dur 3, vol 0.12) 0.5, `sparkle` (vol 0.2) ×3 at 3.0/6.0/9.0, `hum` (vol 0.12, dur 4) 11.0,
  `chirp` (vol 0.12, pitch 0.8) 15.0 (night insect). **Hint (before b6): "Xem lại cả chương nhỏ"**, hotspot
  (960, 420).
- **b6 (20 s) — Tóm tắt** · `recap: { title: 'Tóm tắt' }`. 5 cards + "Tiếp theo: Homo sapiens và tranh hang
  động" (the plate takes the s04 title from the narration JSON). Cards: b1 t ≈ 14 (branch carried at dawn)
  "Lửa từ sét đánh" · b2 t ≈ 12 (cave lit orange) "Giữ lửa trong hang" · b3 t ≈ 15 (four icons, people close)
  "Ấm, sáng, nấu chín, quây quần" · b4 t ≈ 10 (flame in the bundle, safety chip) "Tự nhóm lửa" · b5 t ≈ 14
  (fires like stars) "Bếp lửa khắp nơi". Lighting: b1+b2 → sentence 1, b3 → sentence 2, b4+b5 → sentence 3.
  Narration intent: (1) First people carried fire from nature and kept it alive. (2) Fire gave warmth, light,
  safety and cooked food. (3) Later they learnt to make fire themselves, and hearths shone everywhere.
  Comment: "Điều tuyệt vời là ngọn lửa đã gắn mọi người lại gần nhau." Teaser: soon a new kind of people
  appeared in Africa — people just like us — "Họ còn biết vẽ nữa đấy!"
  SFX `chime` ×5 (vol 0.3), `fire` (dur 2, vol 0.1) under card 2, `whoosh` (soft) at the plate.

### c07s04 — Homo sapiens và tranh hang động · era "Khoảng 300.000 đến 12.000 năm trước" · ambient `wind` (vol 0.12), cave `hum` in b3–b4

Title note: UI title must fit the scene list; if "Homo sapiens và tranh hang động" is too long, the writer may
use "Người tinh khôn & tranh hang động" (keep the framework meaning).

**Set:** (A) North-west African dawn hills (Morocco look, dry scrub, rocky outcrop); (B) a cold ice-age valley
in Europe (kit sky preset `ice-age`: snow patches, conifers, a river, a rock shelter with fire); (C) a cave
interior: a long tunnel mesh (low-poly, bumpy, umber stone, roughness map), a painted-wall section built as
curved panels whose `map` = real cave-painting photos (§5) blended into the rock texture at the edges (canvas
composite in `init3d`), a stone lamp/torch light (warm `PointLight`, flicker) that the camera carries;
(D) a hand-stencil wall panel (canvas texture painted progressively, stepped, for b3). "sapiens"-type and
"Neanderthal"-type (stockier, fur clothing) silhouettes.

- **Intro (b = -1):** dawn mist over dry hills (set A), a rocky outcrop catches the first light. Era plate.
  Hint for b1 **"Xem những người giống chúng ta"**, hotspot (960, 520) on the lit outcrop.
- **b1 (18 s) — Người tinh khôn.** Sunrise over set A; a group of "sapiens"-type silhouettes walks onto the
  outcrop (stop-motion), one points at the horizon. The **real reconstruction** `c07/jebel_irhoud`
  (head-and-shoulders, museum model) appears as a framed card (x ≈ 1460, y ≈ 380); optional ★
  `c07/jebel_irhoud_skull` small inset. 2D chips: "Homo sapiens = người tinh khôn" (say "Hô-mô xa-pi-en"),
  "khoảng 300.000 năm trước, ở châu Phi", "Ma-rốc" (chip text "Ma-rốc"). Narration intent: about 300.000 years
  ago, in Africa, a new kind of people appeared: Homo sapiens, "người tinh khôn" — that is US; scientists found
  some of the oldest bones of our kind in Morocco (hedge "một trong những… cổ nhất mà ta biết").
  SFX `wind` (dur 3, vol 0.12) 0.3, `chirp` (vol 0.25) 1.5, `thud` small (vol 0.12) ×4 at 3.0–4.5 (steps),
  `chime` 8.0 (card), `sparkle` (vol 0.2) 12.0. **Hint (before b2): "Xem họ hàng ở xứ lạnh"**, hotspot
  (1250, 400) on the cold blue horizon.
- **b2 (18 s) — Người Nê-an-đéc-tan.** Cross-fade to set B: snowy valley, a rock shelter with a fire, stockier
  "Neanderthal"-type silhouettes in fur scrape a hide stretched on a frame (stepped; no animal body), one
  carries firewood, one tends a child. The **real reconstruction** `c07/neanderthal` (Gibraltar,
  head-and-shoulders) as a framed card. 2D chips: "người Nê-an-đéc-tan — họ hàng gần" (chip may show
  "Neanderthal"), "sống ở châu Âu và châu Á lạnh giá". Narration intent: at the same time, in cold Europe and
  western Asia, lived our close relatives, the Neanderthals: strong, good at tools and fire, and they cared
  for each other (hedge "các nhà khoa học cho rằng"); about 40.000 years ago they slowly disappeared, and
  scientists still study why (NEVER "bị người tinh khôn tiêu diệt"). Optional sentence (writer's choice,
  hedged): "Nhiều người ngày nay vẫn mang một chút gen của họ đấy."
  SFX `wind` (dur 4, vol 0.18) 0.3, `fire` (dur 3, vol 0.15) 3.0, `thud` small (vol 0.12) ×3 at 6.0–7.0
  (scraping), `chime` 9.0 (card), `hum` (vol 0.1) 14.0. **Hint (before b3): "Bấm để vào trong hang"**, hotspot
  (900, 480) on the dark cave opening at the back of the shelter.
- **b3 (18 s) — Bàn tay trên vách đá.** Set C: the camera follows a torch/stone lamp into the tunnel (smooth
  dolly, rock walls flicker). At a smooth wall: a "sapiens" silhouette grinds red ochre on a flat stone
  (stepped), mixes it, puts a hand on the wall and blows paint around it through a hollow reed — the
  **hand stencil** appears on the wall panel (stepped, 4 frames: spray halo grows, hand lifts away, negative
  hand left). More hands appear around it (stepped). Then the **real photo** `c07/hand_stencils` (Cueva de las
  Manos) fades in as a framed card, caption "bàn tay trên vách hang ở Argentina" (no date on the card).
  2D chips: "màu đỏ từ đất son", "màu đen từ than củi". Narration intent: people of our kind went deep into
  caves with lamps; they ground red earth and charcoal into paint; they put their hand on the rock and blew
  paint around it — leaving a hand outline that is still there, a way of saying "tôi đã ở đây" (hedge "có lẽ").
  Hand stencils are found in caves all over the world.
  SFX `hum` (vol 0.12, dur 6) 0.3 (cave), `fire` (dur 2, vol 0.1) 1.0 (torch), `thud` small (vol 0.15) ×3 at
  4.0–5.0 (grinding), `whoosh` (soft, vol 0.2) ×2 at 7.5/8.3 (blowing), `sparkle` (vol 0.2) 9.0, `chime`
  13.0 (photo). **Hint (before b4): "Xem tranh ngựa, bò trong hang"**, hotspot (1350, 450) on the deeper dark
  wall to the right.
- **b4 (20 s) — Tranh hang động.** The torch moves along the painted wall panels (smooth camera track); as the
  light passes, the **real paintings** (textures) glow out of the dark: first the Chauvet horses
  (`c07/chauvet_horses`), then the Lascaux horse/aurochs (`c07/lascaux_painting`); the flicker makes the
  animals seem to move (light only — never animate the painting itself). 2D chips pinned near each panel:
  "hang Chauvet (Pháp) · khoảng 36.000 năm trước" (say "Sô-vê"), "hang Lascaux (Pháp) · khoảng 17.000 năm
  trước" (say "Lát-xcô"), and a small caption chip "ảnh bản sao" if the chosen file shows a replica. Late in
  the beat a 2D chip "Hang thật đã đóng cửa để giữ tranh — người ta tham quan bản sao". Narration intent: on
  cave walls people painted horses, wild cattle, deer, lions — beautiful and full of movement; some
  paintings in France are about 36.000 years old, others about 17.000. **★WOW**: "Em có biết không? Những bức
  tranh hang động cổ nhất mà ta biết lại ở In-đô-nê-xi-a, gần Việt Nam, cổ hơn 45.000 năm!" (hedge "cổ nhất mà
  ta biết hiện nay"; no picture for this — narration + a 2D map dot chip "In-đô-nê-xi-a" only).
  SFX `hum` (vol 0.1, dur 6) 0.3, `fire` (dur 3, vol 0.1) 1.0, `chime` (vol 0.3) 3.0 (Chauvet), `chime`
  (pitch 1.2, vol 0.3) 8.0 (Lascaux), `sparkle` (vol 0.25) 13.0 (wow), `hum` (vol 0.1) 17.0. **Hint (before
  b5): "Xem người xưa may áo, thổi sáo"**, hotspot (960, 560) on the cave floor near the lamp.
- **b5 (18 s) — Khéo tay và ca hát.** Back at the cave mouth at evening (set B tone, but "sapiens"
  silhouettes): one sews a fur coat with a bone needle and thread (stepped stitches; optional ★ real photo
  `c07/bone_needle` card "kim khâu bằng xương"), one plays a small flute (2 pose frames; optional ★
  `c07/bone_flute` card), two children dance by the fire (stepped). Far away on the plain a herd of
  reindeer/horses walks by; a few hunters walk **behind the herd at a great distance with walking sticks**
  (no weapon shapes, no chase, no animal hurt), then the camera rests on the fire. 2D chips: "kim khâu bằng
  xương", "sáo xương". Narration intent: these people sewed warm clothes with bone needles, made music with
  flutes, gathered plants and went hunting together to find food (the word "đi săn" at most once, no detail);
  they were clever and creative just like us. Calm ending.
  SFX `fire` (dur 4, vol 0.12) 0.3, `pop` (vol 0.15) ×3 at 3.0–4.2 (stitches), `chime` (pitch 1.6, vol 0.25)
  ×4 at 7.0–8.5 (flute notes; or `hum` pitch 1.6), `chirp` (vol 0.15) 12.0, `wind` (dur 3, vol 0.1) 14.0.
  **Hint (before b6): "Xem lại cả chương nhỏ"**, hotspot (960, 420).
- **b6 (20 s) — Tóm tắt** · `recap: { title: 'Tóm tắt' }`. 5 cards + "Tiếp theo: Rời châu Phi". Cards:
  b1 t ≈ 12 (group on the outcrop + card) "Người tinh khôn ở châu Phi" · b2 t ≈ 12 (snowy shelter + card)
  "Họ hàng Nê-an-đéc-tan" · b3 t ≈ 11 (hand stencils) "Bàn tay trên vách đá" · b4 t ≈ 8 (Lascaux panel lit)
  "Tranh hang động" · b5 t ≈ 14 (fire, needle, flute) "Khéo tay và ca hát". Lighting: b1+b2 → sentence 1,
  b3+b4 → sentence 2, b5 → sentence 3.
  Narration intent: (1) Our kind, Homo sapiens, appeared in Africa about 300.000 years ago, while the
  Neanderthals lived in the cold north. (2) People painted hands and animals on cave walls. (3) They sewed,
  made music and lived together. Comment: "Vậy là từ rất xưa, con người đã biết làm đẹp và kể chuyện bằng
  tranh." Teaser: then our kind set out on the longest walk of all — "Họ sẽ đi đến những đâu nhỉ?"
  SFX `chime` ×5 (vol 0.3), `hum` (vol 0.1) under card 4, `whoosh` (soft) at the plate.

### c07s05 — Rời châu Phi · era "Khoảng 70.000 đến 15.000 năm trước" · ambient `wind` (vol 0.1)

**Set:** (A) a **globe** (sphere ~segments 64 at q1 / 40 at q0.5) with a canvas texture of the continents in
**ice-age coastlines** (lower sea: Sunda shelf joining Indochina–Sumatra–Java–Borneo, Sahul joining Australia–
New Guinea, Beringia joining Siberia–Alaska; parchment-warm land, dark sea, faint ice caps north), a thin
atmosphere glow sprite, kit `space` sky; **route lines** = `TubeGeometry` along great-circle paths just above
the surface with `drawRange` growing smoothly + a glow head sprite + tiny stepped group tokens; a present-day
coastline overlay (thin dashed line texture) that fades in for b2/b4 to show "biển ngày nay"; a small
"Việt Nam ngày nay" dot. (B) Ground vignettes: a sea-coast walk at low tide (kit water, shells), a raft/
dugout crossing between islands at night (stars, paddles stepped), a snowy Beringia plain with far mammoth
silhouettes (reuse `c06/woolly_mammoth` cut-out billboard at distance, AGENTS rule 22 allows reading assets).

- **Intro (b = -1):** the globe in the dark, slowly turning, Africa lit by a warm terminator; era plate.
  Hint for b1 **"Xem người xưa rời châu Phi"**, hotspot (960, 560) on East Africa on the globe.
- **b1 (18 s) — Lên đường.** Camera closes in on East Africa; a warm glow pulses there ("quê hương chung");
  a route line grows north-east across the Red Sea / Sinai area into Arabia (smooth; two thin alternative
  branches, one dimmer = "có lẽ đi đường này, hoặc đường này"); tokens hop along (stepped). Ground cut
  (4 s): a "sapiens" family walks across a dry plain with baskets and walking sticks. 2D chips: "khoảng
  60.000–70.000 năm trước", "châu Phi → châu Á". One small chip "họ hàng Homo erectus đã đi từ rất lâu trước
  đó". Narration intent: about 60.000 to 70.000 years ago (hedge "các nhà khoa học cho rằng khoảng"), groups
  of our kind began to leave Africa; nobody planned to go round the world — each generation walked a bit
  further, following food and water (hedge "có lẽ"); long before, other relatives had also wandered out.
  SFX `wind` (dur 3, vol 0.12) 0.3, `sparkle` (vol 0.2) 2.0 (Africa glow), `whoosh` (soft) 4.0 (route),
  `pop` (vol 0.15) ×4 at 5.0–7.0 (tokens), `thud` small (vol 0.1) ×4 at 11.0–12.5 (steps). **Hint (before b2):
  "Xem đường đi dọc bờ biển"**, hotspot (1250, 520) on the Arabian/Indian coast of the globe.
- **b2 (18 s) — Dọc bờ biển tới Đông Nam Á.** The route grows along the coasts of South Asia to Southeast Asia
  (smooth); the camera follows and lowers. The present-day coastline overlay fades in to show that the sea
  was lower: Sundaland is dry land (chip "biển thấp hơn, nhiều nơi là đất liền"), callback to c06s03 ("băng
  giữ nhiều nước"). The "Việt Nam ngày nay" dot lights. Ground cut (5 s): coast at low tide, silhouettes
  gather shellfish into baskets (stepped), a child carries a shell. 2D chips "Đông Nam Á", "Việt Nam ngày nay".
  Narration intent: some groups probably walked along the sea coasts, where shellfish and fish were easy to
  find (hedge "có lẽ"); in the ice age the sea was lower, so much of Southeast Asia was dry land; some people
  reached the land that is now Việt Nam — archaeologists find traces of ancient people in many caves there
  (hedge; no site names, no dates).
  SFX `water` (dur 4, vol 0.15) 0.5, `whoosh` (soft) 2.0 (route), `chime` (vol 0.3) 6.5 (Việt Nam dot),
  `splash` (small, vol 0.15) 10.0, `chirp` (vol 0.2) 13.0. **Hint (before b3): "Bấm để thấy bè vượt biển"**,
  hotspot (1350, 640) on the island sea south-east of Sundaland.
- **b3 (20 s) — Vượt biển tới châu Úc.** Night ground vignette: between dark islands under bright stars, a few
  rafts/dugouts with paddling silhouettes (paddles stepped, smooth bobbing on kit water), a family on one raft,
  the next island a dark shape with a tiny fire on its beach (destination). Then the globe: a dotted route line
  hops across the island gaps to Sahul (Australia–New Guinea). 2D chips: "vượt biển bằng bè hoặc thuyền",
  "châu Úc · khoảng 50.000 năm trước hoặc sớm hơn". Narration intent: to reach Australia people had to cross
  open sea between islands — no land bridge went all the way; they must have built rafts or boats (hedge
  "chắc hẳn"). **★WOW**: "Em có biết không? Người xưa đã vượt biển tới châu Úc từ khoảng 50.000 năm trước, có
  thể còn sớm hơn nữa!" Child-safety: calm sea, no storm, no one in the water.
  SFX `water` (dur 5, vol 0.15) 0.5, `splash` (small, vol 0.12) ×4 at 2.0–5.0 (paddles), `chime` 9.0 (island
  fire), `whoosh` (soft) 11.0 (globe route), `sparkle` (vol 0.25) 15.0 (wow). **Hint (before b4): "Xem cầu
  đất băng sang châu Mỹ"**, hotspot (1100, 300) on the far north of the globe (Siberia/Beringia).
- **b4 (20 s) — Châu Âu và cầu đất băng giá.** Globe: a route grows into Europe (chip "châu Âu · khoảng 45.000
  năm trước"), another north-east across Siberia; Beringia appears as a land bridge between Asia and America
  (land texture shown, present coastline dashed); ground cut (6 s): a snowy plain, a line of fur-clad
  "sapiens" silhouettes walking east (stepped), far mammoth billboards (`c06/woolly_mammoth`, small, calm,
  grazing) — no contact. Then the route goes down the Americas (smooth). 2D chips: "cầu đất Bê-ring" (chip text
  "cầu đất Bering", say "Bê-rinh"), "châu Mỹ · khoảng 15.000 năm trước, có thể sớm hơn". Narration intent:
  others walked to Europe; others went north-east, into very cold lands; in the ice age a strip of land joined
  Asia and America (callback c06s03), and people walked across it, reaching the Americas at least about
  15.000 years ago (hedge "có thể sớm hơn, các nhà khoa học vẫn đang tìm hiểu").
  SFX `whoosh` (soft) 1.0 (Europe route), `wind` (dur 5, vol 0.2) 5.0 (snow), `thud` small (vol 0.1) ×5 at
  6.0–8.0 (steps), `chime` (vol 0.3) 12.0 (Beringia), `whoosh` (soft) 14.0 (Americas route), `sparkle` (vol 0.2)
  17.0. **Hint (before b5): "Xem cả Trái Đất sáng lên"**, hotspot (960, 520) on the globe.
- **b5 (18 s) — Một gia đình lớn.** The globe turns slowly with all routes lit; tiny warm lights (instanced
  glow points, ≤ 800 at q1 / 400 at q0.5) bloom one by one across every continent except Antarctica
  (stepped, then fast); the sea rises back to today's coastline (smooth texture blend), ice caps shrink a
  little. Final: a ring of faceless silhouettes of different heights and hair shapes holding hands stands in
  front of the glowing globe (2D overlay or billboard row, warm rim light). 2D chip "tất cả chúng ta: một
  loài, Homo sapiens". Narration intent: step by step, over many thousands of years, our kind spread to almost
  every land on Earth; today all people — whatever their skin, hair or language — belong to ONE species and
  share very old grandparents in Africa; we are one big family. Calm, warm ending (no teaser).
  Guard-rail: no "races", no ranking, no country flags.
  SFX `hum` (vol 0.12, dur 5) 0.5, `sparkle` (vol 0.2) ×4 at 3.0–9.0 (lights), `water` (dur 3, vol 0.1) 10.0
  (sea rises), `chime` (pitch 1.2, vol 0.3) 13.0 (family ring). **Hint (before b6): "Xem lại cả chương nhỏ"**,
  hotspot (960, 420).
- **b6 (20 s) — Tóm tắt** · `recap: { title: 'Tóm tắt' }`. 5 cards + "Tiếp theo: Văn minh cổ đại" (chapter 8
  plate from the registry title, see Q1). Cards: b1 t ≈ 8 (route out of Africa) "Rời châu Phi" · b2 t ≈ 9
  (Sundaland, Việt Nam dot) "Dọc bờ biển tới Đông Nam Á" · b3 t ≈ 6 (rafts under stars) "Vượt biển tới châu
  Úc" · b4 t ≈ 15 (Beringia route) "Sang châu Âu, châu Mỹ" · b5 t ≈ 15 (globe + family ring) "Một gia đình
  lớn". Lighting: b1+b2 → sentence 1, b3+b4 → sentence 2, b5 → sentence 3.
  Narration intent: (1) About 60.000–70.000 years ago our kind left Africa and walked along the coasts to
  Asia. (2) They crossed the sea to Australia and walked over a land bridge to the Americas. (3) Today all
  people are one big family. Comment: "Điều tuyệt vời là cả thế giới đều là họ hàng của em." Teaser: about
  12.000 years ago the ice melted, and people began to grow plants and build villages — "Chuyện gì sẽ xảy ra
  tiếp theo nhỉ?"
  SFX `chime` ×5 (vol 0.3), `whoosh` (soft) at the plate, `sparkle` (vol 0.2) on the last word.

---

## 2. Beat-count table (contract)

| Chapter | Scenes (ids · titles) | Beats per scene (story + recap) | Total |
|---|---|---|---|
| c07 Tổ tiên loài người | c07s01 Lucy đứng thẳng · c07s02 Công cụ đá · c07s03 Chinh phục lửa · c07s04 Homo sapiens và tranh hang động · c07s05 Rời châu Phi | [6, 6, 6, 6, 6] (5 + 1 each) | 30 |

`tests/test_narration.py`: add `c07` to `EXPECT` with the five titles and counts `[6, 6, 6, 6, 6]`; add `c07`
to `RECAP_CHAPTERS` (bump `n`); the global main total moves by +30. Wow-fact beats: c07s01 b4, c07s02 b4,
c07s03 b4, c07s04 b4, c07s05 b3. Recap beats: b6 of every scene (no "Em có biết không?", each ends with `?`
or `!`). Scene modules: `mode: '3d'`, `beats.length === 6`, b6 has `recap: { title: 'Tóm tắt' }` and hint
"Xem lại cả chương nhỏ". Target total voice ≈ 5 × ~110 s.

Hints at a glance (rule A, ≤ 7 words, each names what the NEXT beat shows):

| Before | c07s01 | c07s02 | c07s03 | c07s04 | c07s05 |
|---|---|---|---|---|---|
| b1 (intro) | Xem cây gia đình loài người | Xem hòn đá thành dao sắc | Xem tia sét đánh xuống | Xem những người giống chúng ta | Xem người xưa rời châu Phi |
| b2 | Bấm để thấy bộ xương Lucy | Xem người khéo léo dùng dao đá | Xem lửa trong hang đá | Xem họ hàng ở xứ lạnh | Xem đường đi dọc bờ biển |
| b3 | Xem Lucy bước đi bằng hai chân | Xem người cao lớn đi xa | Xem lửa giúp người xưa thế nào | Bấm để vào trong hang | Bấm để thấy bè vượt biển |
| b4 | Xem núi lửa phun tro bụi | Bấm để thấy làm rìu tay | Bấm để thấy tự nhóm lửa | Xem tranh ngựa, bò trong hang | Xem cầu đất băng sang châu Mỹ |
| b5 | Xem một ngày của gia đình Lucy | Xem người lớn dạy em nhỏ | Xem lửa sáng khắp nơi | Xem người xưa may áo, thổi sáo | Xem cả Trái Đất sáng lên |
| b6 | Xem lại cả chương nhỏ | Xem lại cả chương nhỏ | Xem lại cả chương nhỏ | Xem lại cả chương nhỏ | Xem lại cả chương nhỏ |

(Word counts checked: all ≤ 7. "Xem người khéo léo dùng dao đá" = 7, "Xem lửa giúp người xưa thế nào" = 7.)

---

## 3. Fact guard-rails (narration owner pins what it can in tests; reviewer checks the rest)

General: hedge every date ("khoảng", "các nhà khoa học cho rằng", "cổ nhất mà ta biết hiện nay"); round
numbers; digits in `text` with Vietnamese separators (3,2 triệu; 300.000); never "TCN"/"CN". New finds change
these dates often — prefer "khoảng"/"hơn"/"có thể sớm hơn" to a single hard number.

**Ancestor / relative wording (the most important rule of the chapter).**
- People did NOT evolve from today's monkeys or chimpanzees. Chimpanzees are **cousins** ("anh em họ"), we
  share a **common ancestor** ("tổ tiên chung") that lived **khoảng 6–7 triệu năm trước** (estimates 5–8; say
  "khoảng 6 đến 7 triệu năm trước", hedged). Never draw the chimp at the root of the bush.
- Each hominin shown is a **họ hàng** (relative). Say "tổ tiên" only for the general idea ("tổ tiên chung",
  "ông bà tổ tiên rất xa của chúng ta ở châu Phi") or with a hedge ("có thể là tổ tiên của chúng ta").
  Lucy's species: "một họ hàng rất xa; các nhà khoa học còn bàn xem loài của Lucy có phải tổ tiên trực tiếp
  của ta không" — never "bà tổ của loài người", never "người phụ nữ đầu tiên".
- Evolution is a **bush, not a ladder**: no "march of progress" line-up (ape → stooped → upright man) in any
  picture or card; no "mắt xích còn thiếu" (missing link); no "người tiến hóa từ khỉ / khỉ biến thành người /
  vượn biến thành người". Avoid the old school-book labels "người vượn", "vượn người", "người tối cổ" (they
  imply a ladder); use the species name + a gloss ("Homo habilis, người khéo léo").
- Neanderthals are **close relatives**, not our ancestors and not "dumb cavemen"; they disappeared
  **khoảng 40.000 năm trước**, reasons still studied — never "bị người tinh khôn tiêu diệt/đánh bại".

**c07s01.** Lucy = *Australopithecus afarensis*, found **24/11/1974** at **Hadar, Ethiopia** (team of Donald
Johanson; names not needed), lived **khoảng 3,2 triệu năm trước**, **khoảng 40 %** of a skeleton, **khoảng
1,1 m** tall (hedge), walked upright (hip, knee/femur angle) and probably still climbed trees (hedge "có lẽ").
Named after the Beatles song "Lucy in the Sky with Diamonds" played at the camp (say "bài hát Lu-xi…" — the
song title may be omitted; "một bài hát tên là Lucy" is enough). Ethiopian name **Dinkinesh** ≈ "em thật
tuyệt vời / you are marvellous". The real fossil is in the National Museum of Ethiopia (Addis Ababa);
museum skeletons elsewhere are **casts** → caption "bản đúc". Laetoli (Tanzania) footprints **khoảng 3,6
triệu năm trước** (≈ 3,66 Ma), in volcanic ash, found by Mary Leakey's team in **1976–1978** (say "năm 1978"
for the main trail), **probably** made by Lucy's species (hedge). "Older than Lucy" is true (3,6 > 3,2).
Do not claim Toumaï/Sahelanthropus or Ardipithecus facts unless hedged (not required).

**c07s02.** Oldest known stone tools: **Lomekwi, Kenya, khoảng 3,3 triệu năm**, maker unknown (hedge).
Oldowan tools become common **khoảng 2,6 triệu năm trước**. *Homo habilis* "người khéo léo" **khoảng 2,4 đến
1,5 triệu năm trước** (hedge; "có lẽ" made Oldowan tools — debated). *Homo erectus* from **khoảng 1,9 triệu
năm**; Turkana Boy (Nariokotome, west of Lake Turkana, Kenya, found 1984) **khoảng 1,5 triệu năm**, already
~1,6 m tall when young (hedge "khoảng"; do not state his age in narration — keep "một cậu bé"). Acheulean hand
axes from **khoảng 1,7 triệu năm** and made for **hơn 1 triệu năm** (wow, hedged). Homo erectus reached Asia
(Georgia ~1,8 Ma; Java, China) — say only "tới tận châu Á", no dates. Tool uses shown: cutting plants,
scraping wood, cracking nuts, digging — no butchery shown or described.

**c07s03.** Earliest good evidence of controlled fire: **Wonderwerk Cave (South Africa) khoảng 1 triệu năm**
(hedge "một trong những dấu vết cổ nhất"); regular hearths **khoảng 400.000 năm trước** (hedge). Who first
used fire and how is debated → "có lẽ", "các nhà khoa học đoán rằng". Fire-making methods (friction drill,
striking flint on pyrite/marcasite for sparks) = "có lẽ"; plain flint-on-flint makes few sparks, so the
narration says "đập một số loại đá" not "đập hai hòn đá bất kỳ". Cooking/brain link = hypothesis
("một số nhà khoa học cho rằng"). Wow "chỉ con người biết tự nhóm lửa" is safe (birds that carry burning
twigs do not MAKE fire). Safety: never instructions a child could copy; safety chip on screen in b4.

**c07s04.** *Homo sapiens* appears **khoảng 300.000 năm trước** in Africa (Jebel Irhoud, Morocco: "một trong
những dấu vết cổ nhất mà ta biết"). Gloss "người tinh khôn" (Vietnamese standard; NOT "người thông minh
nhất"). Neanderthals in Europe/West Asia **khoảng 400.000 đến 40.000 năm trước**; optional gene sentence
hedged ("nhiều người ngày nay mang một chút gen"). Chauvet **khoảng 36.000 năm** (oldest dated panels ~36.000;
say "khoảng"), Lascaux **khoảng 17.000 năm**; Lascaux closed to visitors in 1963 to protect the paintings,
visitors see replicas (Lascaux II/IV) — the chip says so. Oldest known cave art: Sulawesi, Indonesia, **hơn
45.000 năm** (2021 pig painting ≈ 45.500; 2024 claim ≈ 51.200) → "hơn 45.000 năm", "cổ nhất mà ta biết hiện
nay". Paint: red/yellow ochre (đất son), black charcoal; hand stencils by blowing/spraying (hedge "có lẽ").
Cueva de las Manos stencils are ~9.000 years old (younger than c08's start): no date on its card. Bone needles
**khoảng 40.000–20.000 năm** (no date needed); bone/ivory flutes **khoảng 40.000 năm** (Hohle Fels/
Geißenklösterle; optional, hedged "một trong những nhạc cụ cổ nhất").

**c07s05.** Main out-of-Africa dispersal **khoảng 60.000–70.000 năm trước** (hedge; earlier smaller
movements existed, Homo erectus much earlier). Route via the Bab-el-Mandeb/Arabia and/or Sinai — show both,
say neither name. Southern coastal route = hypothesis ("có lẽ"). Sea level up to ~120 m lower at the glacial
maximum; Sundaland and Sahul dry (do not give metres). Australia **khoảng 50.000 năm trước hoặc sớm hơn**
(65.000 claimed, debated) — always by sea crossing. Europe **khoảng 45.000 năm trước**. Americas via Beringia,
**ít nhất khoảng 15.000 năm trước, có thể sớm hơn** (White Sands footprints 21–23 ka debated). Việt Nam: only
"các nhà khảo cổ tìm thấy dấu vết người xưa trong nhiều hang động" — no site names/dates (Hòa Bình/Sơn Vi
cultures belong to a later chapter if ever). All living people = one species, *Homo sapiens*; no races,
no ranking.

### Pronunciation hints for `say` (vi-VN voice; add new ones to a respelling table, pinned like ITER4_RESPELL)
Names: Lucy → "Lu-xi"; Dinkinesh → "Đin-ki-nết"; Ethiopia → "Ê-ti-ô-pi-a"; Tanzania → "Tan-da-ni-a";
Laetoli → "La-ê-tô-li"; Kenya → "Kê-ni-a"; Turkana → "Tuốc-ca-na"; Homo habilis → "Hô-mô ha-bi-lít";
Homo erectus → "Hô-mô ê-réc-tút"; Homo sapiens → "Hô-mô xa-pi-en"; Homo (alone) → "Hô-mô"; Neanderthal
(written "Nê-an-đéc-tan" in `text` is already Vietnamese) → "Nê-an-đéc-tan"; Chauvet → "Sô-vê"; Lascaux →
"Lát-xcô"; Indonesia (write "In-đô-nê-xi-a" in `text`); Argentina → "Ác-hen-ti-na"; Bering → "Bê-rinh";
Ma-rốc, châu Úc, châu Phi, châu Mỹ are Vietnamese already. If the song title is kept: "Lucy in the Sky with
Diamonds" → "Lu-xi in đờ xờ-cai uýt đai-a-mân" (better: drop the title, keep "một bài hát tên là Lu-xi").
Numbers: 3,2 triệu → "ba phẩy hai triệu"; 3,6 → "ba phẩy sáu"; 3,3 → "ba phẩy ba"; 2,6 → "hai phẩy sáu";
2,4 → "hai phẩy bốn"; 1,5 → "một phẩy năm"; 1,1 m → "một mét mốt"; 1,6 m → "một mét sáu"; 2 m → "hai mét";
40% → "bốn mươi phần trăm"; 1974 → "một nghìn chín trăm bảy mươi tư"; 1978 → "một nghìn chín trăm bảy mươi
tám"; 6–7 triệu → "sáu đến bảy triệu"; 300.000 → "ba trăm nghìn"; 400.000 → "bốn trăm nghìn"; 45.000 →
"bốn mươi lăm nghìn"; 40.000 → "bốn mươi nghìn"; 36.000 → "ba mươi sáu nghìn"; 17.000 → "mười bảy nghìn";
60.000–70.000 → "sáu mươi nghìn đến bảy mươi nghìn"; 50.000 → "năm mươi nghìn"; 15.000 → "mười lăm nghìn";
12.000 → "mười hai nghìn"; "1 triệu" → "một triệu".

---

## 4. Child-safety checklist (reviewer ticks every row)

Global for c07: no blood, wounds, bodies, dead animals, carcasses, butchery, bones of animals being broken
for food, weapons in anyone's hand, anything aimed at a person or an animal, predators attacking, anyone
burnt, anyone in danger in the water, nudity in photos or silhouettes (reconstructions cropped to
head-and-shoulders unless the whole figure reads as a furry animal-like model and the reviewer accepts it).
Silhouettes are faceless. People carry: walking/digging sticks, baskets, gourds, stones being knapped,
burning branches/torches/lamps, paint, needles, flutes, paddles, babies.

Proposed narration word list to pin for c07 (in addition to the existing gore list): `máu`, `giết`, `xác`,
`bị thương`, `đâm`, `chém`, `chết`, `xẻ thịt`, `lóc thịt`, `con mồi`, `ngọn giáo`, `mũi giáo`, `vũ khí`,
`tiêu diệt`, `ăn thịt người`; evolution myths: `tiến hóa từ khỉ`, `khỉ biến thành người`, `vượn biến thành
người`, `từ khỉ thành người`, `mắt xích còn thiếu`, `người vượn`, `vượn người`, `người tối cổ`. Allowed:
`đi săn` (max once in the chapter, c07s04 b5), `thú dữ` (c07s03 b3 only), `biến mất`, `họ hàng`, `tổ tiên
chung`.

| Scene · beat | Show (allowed) | Must NOT show / say | Reviewer tick |
|---|---|---|---|
| s01 b1 bush | branching bush, chimp photo at a sibling tip, family silhouette | ladder/march line-up, chimp at the root, "từ khỉ" | bush shape, two tips at the top |
| s01 b2–b3 Lucy | cast photo, reconstruction (cropped if needed), walking silhouette, height ruler | the viewer's age next to the ruler, "người phụ nữ đầu tiên" | ruler label "một em nhỏ" only |
| s01 b4 Laetoli | ash fall, rain, prints, real photo | lava, people fleeing fire, anyone hurt by the volcano | volcano far and calm-ish |
| s02 b1–b5 tools | knapping hands, flakes, cutting reeds, nuts, hand axes, teaching | cutting meat/animals, tools raised at anyone, a child knapping without an adult | safety chip in b1 |
| s03 b1 storm | one soft flash, far grass fire, animals trotting away | strobe, animals burning, people near the flames | flash ≤ 1 per beat |
| s03 b3 fire's gifts | eye glints retreating, roasting roots | an animal body/attack, meat on the fire | glints only |
| s03 b4 fire-making | hands, drill, sparks, safety chip all beat | "em hãy thử", step-by-step instructions | chip visible |
| s04 b2 Neanderthals | hide on a frame, firewood, child care | an animal being skinned, the "Jäger" (hunter) reconstruction, "bị tiêu diệt" | card = Gibraltar bust |
| s04 b4 paintings | real paintings as textures, torch light | invented "hunt scenes" with spears hitting animals; Lascaux "shaft scene" (wounded bison + fallen man) | panel choice checked |
| s04 b5 daily life | needle, flute, dance, herd far away, hunters walking behind it at a distance | spears, chase, animal hurt | no weapon shapes |
| s05 b3 rafts | calm night sea, family on a raft | storm, capsizing, anyone in the water | calm water |
| s05 b5 one family | many lights, ring of varied silhouettes | races/ranking, flags, a "most advanced" people | wording "một loài, một gia đình" |

---

## 5. Images (licence-safe; fetch through `tools/fetch_images.py` so `credits.json` gets the rows)

Licences: PD / CC0 / CC BY / CC BY-SA only; verify the licence TEMPLATE in each file's wikitext on Commons (not
the uploader's claim) — rule 6. The file names below were seen in a Commons API search on 2026-10-15 with the
licence shown there (search hint level; the fetcher re-verifies). Photos `.jpg` ≤ 2400 px (most originals are
3000–10000 px, resize). Captions are Vietnamese and say what the object IS (cast, replica, museum model).
"Card" = framed "ảnh thật" card (2D overlay or 3D framed photo card); "cut-out" = background removed
(`tools/cutout.py`, GrabCut) for a billboard; "texture" = mapped onto a 3D surface.

| Asset id | What | Source idea (licence seen) | Use | Need |
|---|---|---|---|---|
| `c07/lucy_cast` | Cast of Lucy's skeleton, black background | "File:Cast of the skeleton of Lucy at MHNG-IMG 1481-black.jpg" (Rama, CC BY-SA 3.0 fr); alt "File:Reconstruction of the fossil skeleton of "Lucy" the Australopithecus afarensis.jpg" (CC BY 2.5) | s01 b2 vitrine card/billboard; recap | **required** |
| `c07/lucy_reconstruction` | Museum life reconstruction of Lucy | "File:Australopithecus afarensis (“Lucy) Rekonstruktion.jpg" (Neanderthal-Museum, CC BY-SA 4.0) or "…“Lucy” Rekonstruktion, Museum Neanderthal.jpg" (Fährtenleser, CC BY-SA 4.0); alt "File:Australopithecus afarensis reconstruction.JPG" (CC BY-SA 3.0). NOT the "…mit Mädchen" version (a real child in the photo) | s01 b3 cut-out beside the ruler (crop per §4) | **required** |
| `c07/laetoli_footprints` | Laetoli trackway photo | "File:Laetoli Footprint.jpg" (CC BY-SA 3.0, 1280 px) or "File:Laetoli footprints S1 and S2.jpg" (CC BY 4.0, Masao et al.); a replica photo ("File:Laetoli footprints replica.jpg", CC BY-SA 3.0) only with caption "bản sao" | s01 b4 card | **required** |
| `c07/oldowan_chopper` | Pebble chopper ("galet aménagé") | "File:Galet aménagé MHNT.PRE.2011.0.483.jpg" (CC BY-SA 4.0) or "File:Galet MHNT PRE.2009.0.200.1.jpg" (Didier Descouens, CC BY-SA 4.0) | s02 b1 card, caption by TYPE ("công cụ đá ghè — kiểu cổ nhất"), not by age | **required** |
| `c07/hand_axe` | Acheulean hand axe | "File:Biface Stellenbosch MHNT PRE 2009.0.195.1 Global fond.jpg" (African, Didier Descouens, CC BY-SA 3.0) or "File:Biface Cintegabelle MHNT PRE 2009.0.201.1 V1.fond.jpg" (CC BY-SA 3.0) | s02 b4 card, caption "rìu tay thật (bảo tàng)" | **required** |
| `c07/turkana_boy` | Turkana Boy reconstruction (Homo erectus) | "File:Homo-erectus Turkana-Boy (Ausschnitt) Fundort Nariokotome, Kenia, Rekonstruktion im Neanderthal Museum (cropped).jpg" (Neanderthal Museum, CC BY-SA 4.0) | s02 b3 card | **required** |
| `c07/jebel_irhoud` | Early Homo sapiens reconstruction (Jebel Irhoud) | "File:Homo sapiens sapiens (Fundort Jebel Irhoud Marokko).jpg" (Neanderthal-Museum, CC BY-SA 4.0) — crop head-and-shoulders | s04 b1 card | **required** |
| `c07/neanderthal` | Neanderthal reconstruction (Gibraltar) | "File:Homo sapiens neanderthalensis (Fundort Gibraltar).jpg" (Neanderthal-Museum, CC BY-SA 4.0). NOT "…-Jäger.jpg" (hunter) | s04 b2 card | **required** |
| `c07/hand_stencils` | Hand stencils, Cueva de las Manos | "File:Cueva de las Manos Argentina - panoramio (4).jpg" (Hiroki Ogawa, CC BY 3.0) or "File:SantaCruz-CuevaManos-P2210651b.jpg" (PD) | s04 b3 card (no date) | **required** |
| `c07/chauvet_horses` | Chauvet horses panel | "File:Paintings from the Chauvet cave (museum replica).jpg" (HTO, PD) or "File:Chauvet´s cave horses.jpg" (CC BY-SA 2.0); caption "bản sao" when a replica | s04 b4 cave-wall texture + recap | **required** |
| `c07/lascaux_painting` | Lascaux horse / aurochs | "File:Lascaux painting.jpg" (PD, 720 px) or "File:Lascaux, horse.JPG" (HTO, PD, replica) or "File:Lascaux II.jpg" (Jack Versloot, CC BY 2.0) | s04 b4 cave-wall texture | **required** |
| `c07/chimpanzee` ★ | A today's chimpanzee (portrait) | Commons "Pan troglodytes" photos (CC BY / BY-SA; zoo or wild) — search, verify | s01 b1 tip card (else silhouette) | optional |
| `c07/lascaux_megaloceros` ★ | Lascaux giant deer | "File:Lascaux, Megaloceros.jpg" (HTO, PD) | s04 b4 third panel | optional |
| `c07/jebel_irhoud_skull` ★ | Jebel Irhoud 1 skull cast | "File:Jebel Irhoud-1 NMNH.jpg" (Jonathan Chen, CC BY-SA 4.0) | s04 b1 small inset | optional |
| `c07/bone_needle` ★ | Palaeolithic bone needle | "File:Aiguille os 246.1 Global.jpg" (Didier Descouens, CC BY-SA 4.0) | s04 b5 card | optional |
| `c07/bone_flute` ★ | Ice-age bone/ivory flute | Commons "Hohle Fels flute" / "Geißenklösterle" (search; museum photos CC BY-SA) | s04 b5 card | optional |
| `c07/homo_habilis` ★ | Homo habilis reconstruction | Commons Neanderthal-Museum or Cicero Moraes (CC BY / BY-SA) — search | s02 b2 card (else silhouettes only) | optional |
| `c07/wonderwerk_cave` ★ | Wonderwerk Cave, South Africa | Commons landscape/cave photos (CC BY-SA) — search | s03 b2 card | optional |
| `c07/homo_erectus_moraes` ★ | Homo erectus facial reconstruction | "File:Homo erectus pekinensis - facial reconstruction.png" (Cicero Moraes, CC BY 3.0) | s02 b3 alt | optional |
| `c06/woolly_mammoth` | (exists) mammoth cut-out | reuse, read-only | s05 b4 far billboards | reuse |

**Do NOT use:** any "march of progress" line-up image; "Homo erectus fighting.jpg"; the Neanderthal "Jäger"
(hunter) reconstruction; the Lascaux "shaft scene" (wounded bison and fallen man); photos with real visitors'
faces or children (e.g. the "Lucy … mit Mädchen" photo); Smithsonian/US museum sculpture photos (no US
freedom of panorama for sculptures — deletion risk on Commons; the Neanderthal Museum uploaded its own
reconstructions under CC BY-SA 4.0, prefer those); Sulawesi cave-art figures from journal papers (usually
CC BY-NC); film stills (e.g. "Lucy" 2014), stamps, banknotes, NC/ND files, unknown authors.

**Drawn in code (three.js / canvas):** Rift and savanna terrain, acacias, grass, lake, badland gully, museum
vitrine, family bush, volcano, ash, rain, footprints, bone props, knapping hands, cobbles/flakes, hand-axe
shaping model, storm/lightning, grass fire line, rock shelter, campfires, embers, hand drill, sparks, eye
glints, many-fires plain, Morocco hills, ice-age valley, cave tunnel and lamp light (the paintings
themselves are real photo textures), hand-stencil panel animation, needle/flute props, globe with ice-age
coastlines, route lines and tokens, rafts and paddlers, Beringia snow plain, light points, silhouettes.

---

## 6. Notes for the 3D builders

- **Shared chapter helpers (`scenes/c07/_lib.js`):** figure silhouettes of the three body types (pose frames:
  stand, walk ×2, crouch, reach, carry), `familyBush(T)` (tubes + tip caps, shared by s01 b1/b5 recap), the
  knapping rig (hands + cobble + pre-split flakes; used by s02 b1, b4, b5), the campfire (sprites + light +
  embers; used by s03, s04 b2/b5), the cave panel compositor (photo → rock-blended texture), the globe (s05
  only, may live in s05). Pure per-frame functions: `camFor(b, t)`, `paletteFor(b, t)`, `ashLevel(b, t)`,
  `flakesOff(b, t)`, `fireSize(b, t)`, `routeGrow(b, t)`, `seaLevel(b, t)` — the 2D overlay uses the same ones.
- **Cave wall textures (s04 b4):** compose once in `init3d` (canvas: rock noise + the photo with a soft
  feathered mask, quality 1 → 2048 px wide, 0.5 → 1024); light only moves; the photo is never distorted
  beyond the panel curvature (keep curvature gentle so the painting stays readable).
- **Globe (s05):** texture drawn once (1024×512 at q1, 512×256 at q0.5) with two coast layers (ice-age land,
  today's coast as dashed line) blended by `seaLevel(b, t)` via material opacity of a second sphere shell —
  no per-frame canvas redraw. Route lines: one `TubeGeometry` per route built once, `setDrawRange` per frame.
- **Recap frames:** cameras, visibility, ash, flakes and routes must all be pure functions of `(b, t)` so the
  engine can capture held frames (reset every transform you touch, as in c09).
- **Photo cards in 3D vs 2D:** default = 2D overlay `photoCard` (sharp text, cheap); use a 3D framed card only
  where the camera moves around it (s01 b2 vitrine). Cut-outs (s01 b3) come from `tools/cutout.py` for that
  ONE id (HANDOFF: `--cutout` rebuilds every chapter — avoid).

---

## 7. Continuity with neighbours

- **c06s03 → c07s01:** c06s03 recap ends "Còn con người đầu tiên là ai?" — c07s01 b1's first sentence should
  pick it up ("Để trả lời, ta phải quay ngược thời gian rất xa, về châu Phi…"). c06s03 b4 shows ice-age people
  (sapiens) BEFORE chapter 7 explains them; c07s04/s05 may call back ("nhớ những người mặc áo lông ở chương
  trước không?").
- **c07s05 → c08:** teaser about farming and villages (~12.000 năm trước) matches the registry era of c08.
- **c07 → c09:** c09s01 opens "Bây giờ hành trình của ta về với Việt Nam…" — c07s05 b2's "Việt Nam ngày nay"
  dot is a gentle foreshadowing; keep it hedged and short.

---

## 8. Open questions for the user (defaults chosen; builders follow the default unless told otherwise)

- **Q1 (c07s05 b6 plate):** c08 is not built (`enabled: false`), so the engine plate shows "Tiếp theo:
  Văn minh cổ đại · Chương 8" from the registry, and the next chapter the child can actually open is c09.
  Default: keep the c08 teaser + plate (it is the true story order). Alternative: `recap.next` override to
  "Việt Nam dựng nước & giữ nước" and a teaser about Văn Lang until c08 exists.
- **Q2 (c07s01 b2):** keep the fun fact that Lucy is named after a song played at the camp (default, without
  the English song title) — or drop it?
- **Q3 (c07s04 b2):** add the hedged sentence "nhiều người ngày nay mang một chút gen của người
  Nê-an-đéc-tan"? Default: yes, one short hedged sentence.
- **Q4 (c07s05 b2):** mention that people reached the land of today's Việt Nam (default, hedged, no site
  names) or keep chapter 7 fully global?
- **Q5 (reconstruction photos):** museum life-models of Lucy/early humans are usually unclothed but hairy.
  Default: crop to head-and-shoulders for Homo (Jebel Irhoud, Neanderthal, Turkana Boy), full figure only for
  the Lucy model if the reviewer judges it reads as a furry animal-like model; otherwise crop too.
- **Q6 (c07s04 title):** "Homo sapiens và tranh hang động" (framework, a foreign term in a child's title) or
  "Người tinh khôn & tranh hang động"? Default: keep the framework title unless it overflows the UI.
