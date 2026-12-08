# Storyboard: the rest of chapter 9 (c09s02, c09s04, c09s05, c09s06) + people upgrades for c09s01/c09s03 (2026-10-16)

This is the contract for the **narration writer** (`content/narration/c09.json` + `tests/test_narration.py`), the
**scene builders** (`scenes/c09/s02.js`, `s04.js`, `s05.js`, `s06.js`; shared `scenes/c09/_lib.js` has ONE
owner, see §12), the **kit owner** (`js/fx3d/characters.js`, new poses, §11) and the **reviewer**.
It has the same format as the pilot [2026-10-15-iter5-c09-storyboard.md](2026-10-15-iter5-c09-storyboard.md). Its §0 conventions (beats, rule A
hints, rule B recap, SFX names, 3D look, subtitle band) apply here unchanged and are not repeated.
Design rules: [iter5 design](2026-10-15-iter5-recap-hints-3d-design.md) (A, B, C, D). Child-safety war rules:
[iter4 design](2026-10-13-iter4-c06-c10-c11-design.md). Kit: MAINTAINERS §10 (incl. "People in 3D").

Counts: **4 new scenes · 24 new beats** (each scene has 5 story beats + 1 recap). Chapter 9 total = 6 scenes · 36 beats.
There are **4 wow-facts**, one per scene. **6 images are chosen** (licence templates checked on Commons on 2026-10-16, §9) and
5 more are optional ★. **2 recap teasers in finished scenes change** (c09s01 b6, c09s03 b6, §5) and need a re-voice.

Audience: a young child (rule C: never write an age).

---

## 0. People rule "A+B" (user decision 2026-10-16) — how it applies in chapter 9

The flat silhouettes (`K.personSprite`, `figureSprite` + `silTex`) are no longer used for people. Every person is one of:

- **A, glTF character** (`K.gltfCharacter`, CC0 Quaternius models in `assets/models/quaternius-uac/`, recoloured per era).
  Use A for **crowds and stock motions**: clips Idle (`stand`), Walk (`walk`), Run (`run`), Walk_Carry (`carry`), Run_Carry
  (`o.clip`), PickUp (`hoe`, or bend down / dig), SitDown held (`sit`), StandUp (`o.clip`), Victory (`wave`, cheering).
  Model → role: `Worker_Male` (hat hidden) = labourers and villagers; `Casual_Male` = villagers and guards without
  weapons; `Kimono_Male` = elders, officials, monks (robe); `Casual2_Female` = village women (s02 needs many).
  Recolour the clothes to brown, indigo and undyed linen. Use black for hair and dark skin-tone shoes (bare feet look).
  **Never** map Punch, SwordSlash, Shoot_OneHanded, Death, RecieveHit, and do not use Defeat (no humiliated side).
  Keep chibi faces small: crowds at mid or far distance, or seen 3/4 from behind.
- **B, rounded person** (`K.makeRoundPerson`, poses from t). Use B for **heroes and era-specific actions** the clips lack:
  sitting on an elephant howdah, rowing, riding, carrying with a shoulder pole or hammock, beating a drum, reading a
  scroll, pounding rice, the mallet strike, pointing. Heroes (Hai Bà Trưng, Lý Thường Kiệt, Trần Hưng Đạo, Quang Trung,
  Ngô Quyền) have **no authentic likeness**: give them a generic face, era robe and head cloth, and a small chip
  "hình minh họa" the first time they appear.
- **Budget (≤ ~150 draw calls):** an A person costs 4–6 draw calls and a B person about 30. Per frame use **at most 2–3 B
  people** (heroes or the action in close-up) plus **at most 12 A people**. The rest is scenery. Far crowds are
  thinned with `T.quality`. A merged or instanced B person would lift this limit (kit task K7, §11).
- **Supports:** everyone stands or sits ON a surface: feet at the terrain height `hf(x, z)`, the `seat` on a mat, a
  howdah floor, a boat thwart or a hammock. Riders and sitters are children of the SET group and are placed each frame
  (MAINTAINERS "Seating and supports").
- **Animals (rule D):** a real licence-safe cut-out billboard when one exists and the camera stays within about ±25° of side
  view (elephant herd: `c09/elephant`, §9). Use **simple rounded 3D** when a person must ride the animal or the camera
  orbits it: the sisters' two elephants, the messenger's horse, the buffalo in c09s01.
- **The other side** (quân nhà Hán, quân Tống, quân Nguyên, quân Thanh) is never shown as people up close. Show only
  tents, banners in plain grey-blue (no real or historical flags), carts, ships and boats as tokens, and far columns
  walking AWAY into the fog (A at ≥ 60 m or no people at all). No faces, no caricature.

Kit poses that do not exist yet are marked **[K#]** below and listed in §11.

---

## 1. c09s02 — Hai Bà Trưng · era "Năm 40, gần 2.000 năm trước" · ambient `wind` (vol 0.12)

**Set (built once in `init3d`):**
- **Relief-map tile for b1.** Copy the c09s03 map tile builder. Labels: "Mê Linh", "Cổ Loa", "phương Bắc (nhà Hán)". No arrows.
- **Mê Linh plain.** Red River delta inland: low hills to the north-west, rice paddies, a river bend (sông Hát) and 6 stilt
  houses (the c09s01 house builder) with bamboo clumps.
- **Gathering ground** on the river bank at Hát Môn: a low earth platform, a big banyan tree and a bronze drum on a wooden
  stand. This is a callback to c09s01: "trống đồng", built from the c09s01 drum lathe, small.
- **Governor's compound** (b4): a walled courtyard with a tiled gate roof and grey-blue banners. No people.
- **Elephants.** 4–6 elephant cut-out billboards (herd) and **2 rounded 3D elephants** with howdahs (wooden seat box,
  ochre cloth). Each sister sits on one.
- **Banners.** Ochre and yellow pennants (stepped 3-frame cloth wave, `K.pennantGeos`). Keep red small. No characters or
  symbols on the cloth.
- **Present-day frame** for the real temple photo (b5).
- **Palette.** Soft green-gold morning (b1–b3), bright midday with flags (b4), warm late afternoon (b5). Light haze.
  This is the most cheerful scene of the chapter.

- **Intro (b = -1).** Morning mist over the river bend. Smoke rises from one stilt house and the banyan is a dark shape.
  2D: era plate. **Hint for b1: "Bấm để về làng Mê Linh"**, hotspot (900, 520) on the house smoke.
- **b1 (18 s) — Đất nước dưới quyền phương Bắc.**
  - **Map part (0–7 s).** A soft ribbon "Văn Lang → Âu Lạc" appears first. Then "phương Bắc sang cai trị" washes over
    the delta in a pale grey-blue (smooth, no arrows), and the Mê Linh and Cổ Loa dots light up.
  - **Village part.** The camera dives to Mê Linh at morning.
  - **People.** A: 3 villagers (Worker, Casual2_Female) walk heavy baskets along the dyke to a storehouse with a grey
    roof (Walk_Carry, slow `speed` 0.7). A: 2 women idle at a house. B: **Trưng Trắc and Trưng Nhị** stand on a
    stilt-house veranda, looking at the road (stand, slight head turn; robes brown and ochre, black head cloth, gold
    band). The chip "hình minh họa" sits next to them.
  - **Narration intent.** After Văn Lang the old books speak of the country Âu Lạc and its Cổ Loa citadel (optional,
    hedge "sử cũ chép"). Then the kings of the north (nhà Hán) came to rule our land, and people had to give them
    much rice and treasure (hedge). In Mê Linh lived two sisters, Trưng Trắc and Trưng Nhị. They came from a family of
    Lạc chiefs (hedge "sử cũ chép"), and they were brave and loved their people.
  - **SFX.** `wind` (vol 0.15) 0.3, `chime` (vol 0.3) 1.5 (map), `whoosh` (soft) 7.0 (dive), `chirp` 9.0,
    `thud` small (vol 0.2) ×2 at 11.0/11.6 (baskets set down).
  - **Hint (before b2): "Xem dân làng tụ họp"**, hotspot (1250, 560) on the riverbank ground beyond the village.
- **b2 (18 s) — Hai chị em đứng lên.**
  - **The gathering.** It is the riverbank at Hát Môn, spring (peach-pink sprites on two trees). People arrive by
    paths (A walk, 6–8, three of them women) and by two boats (B rowers [K1], 1 per boat at quality 1, the boats'
    other seats empty).
  - **The leaders.** Trưng Trắc (B) steps up on the low earth platform (stand → `wave` [one arm raised, open hand]). Trưng
    Nhị (B) stands at her side.
  - **The drum.** A B drummer [K4] beats the bronze drum (the drum is struck, never a person).
  - **Banners.** 4 ochre banners rise one by one (stepped).
  - **Camera.** A slow arc from behind the crowd to a 3/4 view of the platform. The crowd stays BEHIND the platform
    line and nobody holds a pole near anyone's head.
  - **Narration intent.** In the spring of the year 40, the two sisters called on everyone to stand up together and
    take back their land. Tradition says they raised their banners at Hát Môn (hedge "theo truyền thống"). People
    from many places came to follow them.
  - **SFX.** `water` (dur 2, vol 0.15) 0.5, `thud` big (pitch 0.7, vol 0.4) ×3 at 6.0/6.8/7.6 (bronze drum) + `hum`
    7.7, `whoosh` (soft) ×4 at 9.0–11.4 (banners), `chime` 14.0.
  - **Hint (before b3): "Xem Hai Bà cưỡi voi"**, hotspot (1100, 480) on the open road beside the banyan (the
    elephants come from there).
- **b3 (18 s) — Đàn voi và những lá cờ.**
  - **The procession** moves left → right along the dyke road. In front, 4–6 elephant cut-outs walk (`poseCutout` walk,
    stepped 12 fps), always seen from the side.
  - **The sisters' elephants.** Then come the 2 rounded 3D elephants (4 capsule legs, stepped gait, swinging trunk).
    The sisters sit IN the howdahs (B `sit`, `seat` = howdah floor height, upright, one hand on the rail).
  - **Walkers alongside.** 2 women generals walk beside them (B walk; indigo robes, head cloth; they carry banners,
    not weapons). An A crowd of 8 follows (Walk, women and men mixed), some with pennants attached to `handR`.
  - **Camera.** A side tracking shot parallel to the road (cut-outs stay readable). Then the camera drops to a low
    3/4 view only while the 3D elephants pass, then rises behind them.
  - **Chips.** "voi", "nữ tướng", and the gold chip "Truyền thuyết kể" on the howdah shot.
  - **Narration intent.** Old stories and folk paintings show the Hai Bà riding elephants (hedge "truyện xưa kể").
    Many women became generals and walked beside them (hedge "nhiều câu chuyện kể"). Banners flew everywhere they went.
  - **SFX.** `thud` small (vol 0.3) as elephant steps (×6, 1.0–5.0), `roar` (size small, vol 0.15, pitch 1.3)
    once at 6.0 (an elephant trumpet, friendly), `whoosh` (soft) 9.0 (banners), `chirp` 13.0.
  - **Hint (before b4): "Xem cờ bay khắp nơi"**, hotspot (1400, 420) on the sky over the far hills.
- **b4 (18 s) — Thái thú bỏ về phương Bắc.**
  - **The governor's compound.** It is empty. Its grey-blue banners are lowered (stepped) and its gate stands open.
    Far away on the road north, 2–3 carts and a few tiny figures (A Walk at ≥ 60 m, or no people) move away into the
    haze ("rút về").
  - **The map comes back.** Then a cut to the map tile: ochre pennant tokens pop up across the delta and the coast,
    one after another (stepped, about 8 tokens).
  - **Back in Mê Linh.** People raise banners on the houses (A wave/Victory, 4–6).
  - **Narration intent.** The governor Tô Định ran back north (sử cũ chép "bỏ chạy về nước"). Many places followed
    the sisters, and the land was free again.
  - **Do not.** No fighting, no attack on the compound, no captured people, no "65 thành" count (keep it to "nhiều
    nơi").
  - **SFX.** `whoosh` (low, pitch 0.8) 1.5 (banners down), `water`/`wind` (dur 3, vol 0.15) 4.0, `pop` ×8 (vol 0.25,
    pitch 1.0→1.5) 8.0–11.5 (tokens), `chime` 13.0.
  - **Hint (before b5): "Xem Trưng Vương ở Mê Linh"**, hotspot (960, 520) on the village.
- **b5 (20 s) — Trưng Vương.**
  - **The welcome.** Warm afternoon in Mê Linh. Trưng Trắc (B) walks up the steps of the largest stilt house (walk →
    stand at the top). People below raise their hands (A Victory, 6) and the bronze drum is beaten (B drummer).
  - **The chip** reads "Năm 40: Trưng Trắc lên làm vua, đóng đô ở Mê Linh".
  - **Into today.** A smooth cross-fade (1.5 s) into today: the real photo card **`c09/hat_mon_temple`** (Đền Hát Môn
    gate with its stone elephants) fades in at the right (x ≈ 1450, y ≈ 380) as an "ảnh thật" card. A small 2D chip
    reads "đường Hai Bà Trưng" (a street-sign graphic, no real city photo).
  - **Narration intent.** People made Trưng Trắc their queen, and she was called Trưng Vương. She set her capital
    at Mê Linh (sử cũ chép). Today many temples remember the two sisters, like the temple at Hát Môn.
    **★WOW:** "Em có biết không? Ở rất nhiều thành phố Việt Nam đều có một con đường mang tên Hai Bà Trưng!"
  - **The ending.** b5 ends calm on the temple photo, NOT on the teaser. Do not tell what happened later (year 43).
  - **SFX.** `thud` big (pitch 0.75, vol 0.35) ×3 at 2.0–3.4 + `hum`, `chirp` 6.0, `chime` 10.0 (cross-fade),
    `chime` 14.5 (wow), `sparkle` (vol 0.2) 17.0.
  - **Hint (before b6): "Xem lại cả chương nhỏ"**, hotspot (960, 420).
- **b6 (20 s) — Tóm tắt** · `recap: { title: 'Tóm tắt' }`.
  - **Cards.** 5 cards and the "Tiếp theo: Bạch Đằng năm 938" plate:

    | Beat | Held moment (`recap.at`) | Caption |
    |---|---|---|
    | b1 | t ≈ 13 (sisters on the veranda) | "Hai chị em ở Mê Linh" |
    | b2 | t ≈ 12 (platform, drum, banners) | "Mùa xuân năm 40, Hai Bà đứng lên" |
    | b3 | t ≈ 10 (elephants passing) | "Hai Bà cưỡi voi" |
    | b4 | t ≈ 11 (pennant tokens on the map) | "Cờ bay khắp nơi" |
    | b5 | t ≈ 6 (Trưng Vương on the steps) | "Trưng Vương ở Mê Linh" |

  - **Card lighting.** b1+b2 → sentence 1, b3+b4 → sentence 2, b5 → sentence 3.
  - **Narration intent.** (1) In the year 40 the two sisters of Mê Linh called the people to stand up. (2) They rode
    elephants and banners flew everywhere. (3) Trưng Trắc became queen. Comment: "Điều tuyệt vời là hai người phụ nữ
    đã dẫn cả đất nước đứng lên." Teaser (§5): "Gần 900 năm sau, trên một dòng sông gần biển, ông cha ta dùng thủy
    triều để giữ nước. Cùng ra sông Bạch Đằng nhé!"
  - **SFX.** `chime` ×5 (vol 0.3), `whoosh` (soft) at the plate, `thud` big (pitch 0.7, vol 0.3) on the last word.

**People in c09s02 (A/B per beat):**

| Beat | A (glTF) | B (rounded) |
|---|---|---|
| b1 | 3 basket carriers (Walk_Carry), 2 idle women | 2: Trưng Trắc, Trưng Nhị (stand) |
| b2 | 6–8 arriving villagers (Walk → Idle) | Trưng Trắc (wave), Trưng Nhị (stand), drummer [K4]; boat rowers [K1] only at quality 1 and only when the sisters are off-frame (budget) |
| b3 | 8 followers (Walk), pennants on `handR` | 2 sisters seated on howdahs (`sit`, seat = howdah floor), 2 women generals (walk) — max 3 B in any one camera frame; the far general is A Casual2_Female recoloured when the budget is tight |
| b4 | far tiny walkers leaving (or none), 4–6 banner raisers (Victory) | none |
| b5 | 6 cheering (Victory) | Trưng Trắc (walk → stand), drummer [K4] |

---

## 2. c09s04 — Sông Như Nguyệt · era "Năm 1077, gần 950 năm trước" · ambient `water` (vol 0.12)

**Set:**
- **Thăng Long (b1).** A walled royal city on the river: a low-poly hall with curved roof ends, a small lotus-pillar
  pagoda shape and a market street. Over it, a long dragon-shaped cloud (cloud sprites placed along a curve) appears
  for the legend.
- **The Như Nguyệt river (b2–b5).** It is a stretch of the sông Cầu: a wide brown river between flat banks, built from
  `K.hillsHF` with a river. On the **south bank**: an earth rampart (lũy đất, a long trapezoid ridge along the bank),
  bamboo fences (`InstancedMesh` stakes with cross ties, blunt tops), watch platforms (low wooden decks, no weapons)
  and ochre pennants. On the **north bank**: the Song camp, made of grey-blue tents (instanced cones) and banners only.
- **A small riverside temple** (the temple of the river gods, đền thờ thần sông) with two lanterns, on the south
  bank near the bend.
- **Night assets:** moon sprite, stars, mist planes.
- **Palette.** Pale gold dawn over Thăng Long (b1), clear green-grey day (b2), a quick day/night cycle (b3), deep blue
  moonlit night with lantern amber (b4), cold mist turning to pale dawn (b5).

- **Intro (b = -1).** Night. A dark river and a single lantern glow at the little temple. 2D: era plate. **Hint for
  b1: "Bấm để thấy kinh thành Thăng Long"**, hotspot (960, 440) on the dark sky above the river (the city appears
  there).
- **b1 (18 s) — Thăng Long và nhà Lý.**
  - **The dragon cloud.** Dawn over Thăng Long. The dragon cloud curls up from the river into the sky (smooth). The gold
    chip "Truyền thuyết" stays up while it is visible (0–6 s).
  - **The market street.** A: 6 townsfolk walk and carry goods (Walk, Walk_Carry). A: 2 monks in robes (Kimono_Male,
    ochre).
  - **The hero.** B: **Lý Thường Kiệt** (dark brown robe, black hat, chip "hình minh họa") stands on the palace steps.
  - **The real stele.** At the end, the photo card **`c09/linh_xung_stele`** (Bia chùa Linh Xứng, 1126) fades in at
    x ≈ 1480, y ≈ 380 with the chip "bia đá năm 1126 kể về ông Lý Thường Kiệt".
  - **Narration intent.** In 1010, King Lý Thái Tổ moved the capital to a place he named Thăng Long, "rồng bay lên".
    The legend says a dragon rose there (hedge "truyền thuyết kể"). Our country was called Đại Việt. Under the Lý
    kings lived a very clever general, Lý Thường Kiệt. A stone stele from long ago still tells about him.
  - **Do not** tell the 1075–1076 campaign into Song land. It is out of scope.
  - **SFX.** `wind` (soft) 0.3, `sparkle` 2.0 (dragon cloud), `chirp` 6.0, `chime` 13.0 (stele card).
  - **Hint (before b2): "Xem đắp lũy bên sông"**, hotspot (960, 560) on the river surface.
- **b2 (18 s) — Phòng tuyến sông Như Nguyệt.**
  - **Building the line.** Day on the south bank. People build the line in stop-motion. B: 2 workers carry earth
    baskets on a shoulder pole [K3] up the rampart, set them down and go back. A: 4 workers bend and lift (PickUp) and
    walk earth up (Walk_Carry). The rampart grows in 4 steps. The bamboo fence rows appear post by post (instance
    count grows, stepped).
  - **The hero.** Lý Thường Kiệt (B) walks along the top of the rampart and points along the river [K6].
  - **The other bank.** On the far bank, grey-blue tents pop up (stepped) and nobody is drawn.
  - **Chips.** "sông Như Nguyệt (sông Cầu)", "lũy đất", "rào tre".
  - **Narration intent.** In 1077 a big army of the Song kingdom came from the north. Lý Thường Kiệt had the people
    raise earth walls and bamboo fences all along the south bank of the Như Nguyệt river (hedge "sử cũ chép"). The
    river became a strong wall.
  - **SFX.** `thud` small (vol 0.25) ×6 at 2.0–7.0 (baskets of earth), `water` (dur 3, vol 0.15) 9.0, `pop` ×4
    (vol 0.2) 10.0–12.0 (fence rows), `chime` 15.0.
  - **Hint (before b3): "Xem hai bờ sông Như Nguyệt"**, hotspot (960, 520) between the banks.
- **b3 (18 s) — Hai bên bờ sông.**
  - **The wide view.** The camera rises to a high 3/4 view of both banks. Days pass fast: the sun crosses and the moon
    crosses, three times (smooth light and sky preset mix, `K.mixAtmo`). The fog thickens at each night. On the north
    bank, a few rafts lie tied at the shore and never cross.
  - **On guard.** On the south bank, A guards stand on the platforms (Idle, holding pennants on `handR`). A B guard
    sits by a small fire on the rampart (sit, seat 0.4).
  - **Chip.** "nhiều tuần" with a little sun/moon counter.
  - **Narration intent.** The two armies stayed on the two banks for many weeks (hedge, no day count). The Song army
    could not get across the river.
  - **SFX.** `wind` (dur 4, vol 0.12) 0.5, `chirp` 3.0 (day), `hum` (vol 0.1) 6.0 (night), `chirp` 9.0, `hum` 12.0,
    `water` (dur 2, vol 0.12) 15.0.
  - **Hint (before b4): "Bấm để nghe bài thơ trong đêm"**, hotspot (1250, 520) on the lantern-lit temple.
- **b4 (20 s) — Bài thơ trong đêm.**
  - **The temple at night.** Deep night with a full moon and mist on the water. The camera glides slowly to the little
    temple. The lantern light swells (PointLight flicker from two sines).
  - **The poem appears.** The two first lines of the poem appear as golden calligraphy above the water (2D overlay
    with a soft glow, stroke-reveal stepped 8 fps): **南國山河南帝居 / 截然定分在天書**. Under them come 2D chips in
    Vietnamese: "Nam quốc sơn hà Nam đế cư / Tiệt nhiên định phận tại thiên thư" and then the meaning "Sông núi nước
    Nam, vua Nam ở / Rõ ràng đã định ở sách trời".
  - **People.** On the rampart, A guards (Idle) turn toward the temple. The B guard by the fire looks up.
  - **Chips.** The gold chip "Truyền thuyết kể" stays the whole beat. The optional ★ card `c09/nqsh_1924_page` is a
    1924 book page that mentions the river god reciting the poem to Lý Thường Kiệt. If used, it shows for 4 s at
    the right, cropped to the poem lines.
  - **Narration intent.** The story tells that one night a voice from the temple of the river gods read a poem. It
    said that the rivers and mountains of the Nam country belong to the people of Nam, as written in the book of
    heaven. Hearing it, the soldiers felt brave and strong (hedge "chuyện kể rằng"). People do not know for sure who
    wrote it (hedge, §7.2).
    **★WOW:** "Em có biết không? Nhiều người gọi bài thơ Nam quốc sơn hà là bản tuyên ngôn độc lập đầu tiên của
    nước ta!"
  - **Do not.** Only the FIRST TWO lines are quoted or translated (lines 3–4 contain "giặc" and "đánh tơi bời").
  - **SFX.** `hum` (vol 0.15, dur 4) 0.5, `water` (dur 3, vol 0.1) 2.0, `chime` (vol 0.3, pitch 0.8) 5.0 and
    (pitch 1.0) 8.0 (poem lines), `sparkle` (vol 0.2) 11.0, `chime` 14.0 (wow).
  - **Hint (before b5): "Xem trời sáng bên sông"**, hotspot (960, 380) on the sky above the far bank.
- **b5 (20 s) — Quân Tống rút về.**
  - **The north bank empties.** Cold mist turns into a pale dawn. On the north bank the tents fold down (stepped, 3
    frames each) and the banners are lowered. A long column of tiny carts and banners (no faces; A Walk at ≥ 60 m or
    none) moves away north into the fog.
  - **The south bank.** Lý Thường Kiệt (B) stands on the rampart and watches. A messenger boat with an ochre pennant
    crosses toward the north bank and back (the peace offer; B rower [K1], 1 person).
  - **The ending.** The final shot is calm: morning on the sông Cầu, a fisherman (A Idle in a small boat, sitting =
    SitDown held) and birds. The optional ★ photo `c09/song_cau` (today's sông Cầu) can fade in as an "ảnh thật"
    card.
  - **Narration intent.** In the end, Lý Thường Kiệt offered the Song army peace so the fighting would stop (hedge "sử
    cũ chép"). The Song army went home. Đại Việt stayed free.
  - **The ending.** b5 ends on the calm river, NOT on the teaser.
  - **SFX.** `wind` (vol 0.12) 0.5, `whoosh` (low, pitch 0.8) ×3 at 3.0/3.6/4.2 (tents fold), `water` (dur 3, vol
    0.15) 8.0 (messenger boat), `chirp` 12.0, `sparkle` (vol 0.2) 16.0.
  - **Hint (before b6): "Xem lại cả chương nhỏ"**, hotspot (960, 420).
- **b6 (20 s) — Tóm tắt.**
  - **Cards.** 5 cards and the "Tiếp theo: Ba lần thắng Nguyên Mông" plate:

    | Beat | Held moment (`recap.at`) | Caption |
    |---|---|---|
    | b1 | t ≈ 4 (dragon cloud over Thăng Long) | "Thăng Long, nhà Lý" |
    | b2 | t ≈ 13 (rampart and fences) | "Lũy đất, rào tre bên sông" |
    | b3 | t ≈ 9 (both banks, moon) | "Hai bên bờ sông" |
    | b4 | t ≈ 10 (poem in gold over the water) | "Bài thơ Nam quốc sơn hà" |
    | b5 | t ≈ 6 (tents folded, column leaving) | "Quân Tống rút về" |

  - **Card lighting.** b1+b2 → sentence 1, b3+b4 → sentence 2, b5 → sentence 3.
  - **Narration intent.** (1) Lý Thường Kiệt built a strong line along the Như Nguyệt river. (2) The story says a
    poem was heard at night: the land of Nam belongs to the people of Nam. (3) The Song army went home. Comment:
    "Vậy là ông cha ta giữ nước bằng cả sức mạnh và lời thơ." Teaser (§5): "Khoảng 200 năm sau, một đoàn quân cưỡi
    ngựa rất mạnh kéo đến. Ông cha ta làm thế nào nhỉ?"
  - **SFX.** `chime` ×5 (vol 0.3), `whoosh` (soft) at the plate, `water` (dur 1.5, vol 0.12) on the last word.

**People in c09s04:**

| Beat | A (glTF) | B (rounded) |
|---|---|---|
| b1 | 6 townsfolk (Walk, Walk_Carry), 2 monks (Kimono_Male) | Lý Thường Kiệt (stand) |
| b2 | 4 earth workers (PickUp, Walk_Carry) | 2 shoulder-pole carriers [K3], Lý Thường Kiệt (walk → point [K6]); max 3 B per frame |
| b3 | 4 guards on platforms (Idle + pennant) | 1 guard by the fire (sit) |
| b4 | 4 guards turning (Idle, yaw from t) | the same seated guard |
| b5 | fisherman (SitDown held, in boat), far column (≥ 60 m) or none | Lý Thường Kiệt (stand), messenger rower [K1] |

---

## 3. c09s05 — Ba lần thắng Nguyên Mông · era "Thế kỷ 13, khoảng 750 năm trước" · ambient `wind` (vol 0.12)

**Not a repeat of c09s03.** These c09s03 shots are NOT used again: the river cross-section, the tide gauge diorama, the
close-up stake-driving with the mallet, the underwater shot, and the close-up of a ship cracking. 1288 is told at **map
scale** (painted relief from above, tokens) and then through the **real stakes** (photo + archaeology).

**Set:**
- **Asia relief map (b1).** A large parchment globe-section built with the same canvas-texture approach as the c09s03
  map tile. A pale amber wash shows how far the Mongol empire reached (no arrows, no fire icons). There are 3 small
  rider icons (2D) and a highlighted "Đại Việt".
- **Diên Hồng hall (b2).** A Trần-era wooden hall (`K.house` hip roof, red-brown columns, lanterns) and mats on the
  floor. A low dais holds a seat for the retired king (Thượng hoàng).
- **A village (b3).** Thatched houses and a granary, a path leading up into green hills.
- **Bạch Đằng painted diorama (b4).** Seen from above: the river mouth as a relief tile with a 2D tide band (a blue
  ring that shrinks and grows), stake fields as clusters of tiny dark dots, and ship tokens (Nguyên grey, Đại Việt
  ochre).
- **Present-day dig site (b5).** A wet field by the river with pegs and string grid, buckets and a tarp, and 6
  stake-tip meshes coming out of mud, the same stake shape as the photo (blunt, weathered). Then a museum plinth for
  the photo card.
- **Palette.** Parchment amber (b1), warm lantern hall (b2), soft green morning (b3), blue-grey estuary map with pink
  dawn (b4), bright overcast present day (b5).

- **Intro (b = -1).** Dawn mist over the curved roof of the Trần hall. 2D: era plate. **Hint for b1: "Xem đế chế
  Mông Cổ rộng lớn"**, hotspot (960, 420) on the sky above the roof (the map opens there).
- **b1 (18 s) — Đoàn quân cưỡi ngựa.**
  - **The map.** The amber wash spreads across Asia in 4 smooth steps. The 3 rider icons trot along it (2D stepped).
    Labels: "Mông Cổ (nhà Nguyên)", "Đại Việt", "nhà Trần".
  - **The three years.** Three year chips pop one by one beside Đại Việt: "1258", "1285", "1288".
  - **Narration intent.** About 750 years ago, the Mongols (later called the Nguyên dynasty) were famous riders. They
    took many, many countries (wording "chinh phục", never "tàn phá"). Three times they came to Đại Việt: in 1258,
    1285 and 1288. The Trần kings ruled our country then.
  - **SFX.** `wind` (dur 3, vol 0.15) 0.3, `chime` (vol 0.3) 2.0, `thud` small (vol 0.2) ×6 at 4.0–7.0 (hooves on
    the map, soft), `pop` ×3 at 11.0/12.0/13.0 (year chips).
  - **Hint (before b2): "Xem các cụ họp ở Diên Hồng"**, hotspot (960, 520) on the hall roof (shown small in the map
    corner as a "next" vignette at the end of b1).
- **b2 (20 s) — Hội nghị Diên Hồng: "Đánh!"**
  - **The meeting.** It is warm lantern light inside the hall. The Thượng hoàng (B, light-yellow robe, sits on the dais
    seat) asks a question. Elders sit on mats: 2 B elders in front (white hair, `sit`, seat 0.12) and 8 A elders
    behind (Kimono_Male recoloured white and brown, SitDown held).
  - **The answer.** On the cue, all elders rise together (A StandUp clip, B stand) and raise one hand (A Victory, B
    wave). A big 2D word "Đánh!" appears in gold, with a soft glow (no crowd-shout SFX).
  - **Camera.** It starts behind the elders looking at the dais, then turns to face the elders as they stand.
  - **Narration intent.** The old books tell that at the end of 1284 the retired king invited old men from all over
    the country to the Diên Hồng palace. He asked: "Should we make peace, or should we fight?" All of them answered
    with one voice: "Đánh!" (hedge "sử cũ chép"). The whole country agreed to protect the land together.
  - **SFX.** `hum` (vol 0.12) 0.5, `fire` (lanterns, dur 4, vol 0.08) 1.0, `thud` big (pitch 0.7, vol 0.5) 11.0 (at
    "Đánh!") + `hum` 11.2, `chime` 13.0.
  - **Hint (before b3): "Xem dân làng cất giấu lúa gạo"**, hotspot (1300, 560) on the hall door (daylight outside).
- **b3 (18 s) — Trần Hưng Đạo và làng vắng.**
  - **The plan.** B: **Trần Hưng Đạo** (deep blue robe, head cloth, chip "hình minh họa") sits at a low table with a
    map scroll [K5], then stands and points toward the hills [K6].
  - **Hiding the food.** Cut to the village. Families carry rice in baskets on shoulder poles up the hill path: 2 B
    carriers [K3] close, and an A line of 8 (Walk_Carry, Casual2_Female and Worker). A rounded buffalo is led along
    (copy of the K8 buffalo). The granary doors close (stepped), the houses stand empty and the smoke stops.
  - **Chip.** "vườn không nhà trống".
  - **Narration intent.** Trần Hưng Đạo was the great general of the Trần. He told people to take their rice and hide
    it, leaving the villages empty. When the Nguyên army came, they found nothing to eat and grew tired (hedge: "người
    ta gọi cách ấy là vườn không nhà trống").
  - **SFX.** `chirp` 0.5, `thud` small (vol 0.2) ×4 at 6.0–8.0 (baskets on poles), `whoosh` (soft) 11.0 (doors),
    `wind` (dur 3, vol 0.12) 13.0.
  - **Hint (before b4): "Xem sông Bạch Đằng năm 1288"**, hotspot (960, 600) on the hill-top view of the far river.
- **b4 (20 s) — Bạch Đằng lần nữa, năm 1288.**
  - **The map from above.** The camera is high above the painted diorama (pink-grey dawn). A 2D mini card in the
    top-left shows a small stake icon and the chip "giống kế của Ngô Quyền năm 938" (callback text only, NOT a render
    of c09s03).
  - **Stakes and tide.** The stake-field dots fade in at three river mouths, and the tide band is full and blue.
  - **The fleet.** Nguyên ship tokens (grey) glide in over the dots. The ochre tokens of the Trần boats move in front
    of them, then turn back. The tide band shrinks (smooth). The grey tokens stop on the dots and tilt a little (2D
    wobble, 3 stepped frames; no cracks, no fire, no people).
  - **The rest go home.** The remaining grey tokens turn north and fade into the edge of the map ("rút về"). Ochre
    pennant tokens line the banks.
  - **Narration intent.** In 1288, Trần Hưng Đạo used the old idea again: wooden stakes in the riverbed of the Bạch
    Đằng, hidden by the high tide. When the tide went out, the Nguyên ships were stuck on the stakes. The Nguyên army
    lost and went back north. This was the third time Đại Việt won.
  - **Words.** Use "mắc cọc", "kẹt", "thua", "rút về". Never "chìm", "đắm", "đâm".
  - **SFX.** `water` (dur 4, vol 0.2) 0.5, `chime` (vol 0.25) 3.0 (938 card), `whoosh` (soft) ×2 at 6.0/7.0 (tokens
    in), `water` (dur 4, vol 0.2) 10.0 (tide out), `thud` small (vol 0.3) ×3 at 13.0–14.0 (tokens stop), `chirp`
    17.0.
  - **Hint (before b5): "Xem cọc gỗ thật dưới bùn"**, hotspot (900, 600) on a stake-field dot.
- **b5 (22 s) — Cọc thật vẫn còn đây.**
  - **The dig.** Today, overcast and bright. Archaeologists (A Worker_Male with the hat VISIBLE and modern colours,
    which suits them) kneel and dig with small trowels (PickUp clip held mid-way + `bones` arm offset), and two carry
    buckets (Walk_Carry). The stake tips appear out of the mud (mud level lowers in steps). Chips: "các nhà khảo cổ",
    "bãi cọc bên sông Bạch Đằng".
  - **The real stakes.** The camera then rises toward a dark museum plinth and the **real photo `c09/bach_dang_stakes`**
    (Cọc nhọn Bạch Đằng 1288) appears as a large framed "ảnh thật" card (centre-right, x ≈ 1300, y ≈ 400, 6 s).
    Next to it a 2D scale bar shows a person outline 1.7 m next to a stake 2+ m.
  - **The temple.** The last 5 s: the photo card **`c09/kiep_bac_temple`** (Đền Kiếp Bạc gate, cropped, §9) and the
    chip "Đền Kiếp Bạc thờ Trần Hưng Đạo".
  - **Narration intent.** Today, archaeologists have dug up fields of wooden stakes beside the Bạch Đằng. They believe
    these stakes come from the battle of 1288 (hedge "các nhà khảo cổ cho rằng").
    **★WOW:** "Em có biết không? Có cây cọc thật dài hơn 2 mét, cao hơn cả một người lớn!" (verify, §7.3). People
    still remember Trần Hưng Đạo at the Kiếp Bạc temple.
  - **The ending.** b5 ends calm on the temple, NOT on the teaser.
  - **SFX.** `chirp` (vol 0.2) 0.5, `thud` small (vol 0.15) ×4 at 2.0–4.0 (trowels), `splash` (small, vol 0.15)
    5.0, `chime` 9.0 (photo), `chime` 12.5 (wow), `sparkle` (vol 0.2) 17.0.
  - **Hint (before b6): "Xem lại cả chương nhỏ"**, hotspot (960, 420).
- **b6 (20 s) — Tóm tắt.**
  - **Cards.** 5 cards and the "Tiếp theo: Đống Đa – Tết Kỷ Dậu" plate:

    | Beat | Held moment (`recap.at`) | Caption |
    |---|---|---|
    | b1 | t ≈ 14 (map with the three years) | "Ba lần quân Nguyên Mông kéo đến" |
    | b2 | t ≈ 13 (elders standing, "Đánh!") | "Hội nghị Diên Hồng" |
    | b3 | t ≈ 9 (rice carried up the hill) | "Vườn không nhà trống" |
    | b4 | t ≈ 15 (tokens stuck, tide low) | "Bạch Đằng năm 1288" |
    | b5 | t ≈ 10 (real stake photo) | "Cọc thật vẫn còn" |

  - **Card lighting.** b1+b2 → sentence 1, b3+b4 → sentence 2, b5 → sentence 3.
  - **Narration intent.** (1) Three times the Nguyên Mông army came, and the whole country said "Đánh!". (2) Trần Hưng
    Đạo hid the rice and used the stakes of Bạch Đằng again. (3) The real stakes can still be seen today. Comment:
    "Điều tuyệt vời là cả nước đồng lòng, nên đã thắng cả ba lần." Teaser (§5): "Năm trăm năm sau, đúng dịp Tết, một
    đoàn quân đi nhanh như gió. Họ đi đâu nhỉ?"
  - **SFX.** `chime` ×5, `whoosh` (soft) at the plate, `thud` big (pitch 0.7, vol 0.3) on the last word.

**People in c09s05:**

| Beat | A (glTF) | B (rounded) |
|---|---|---|
| b1 | none (map, 2D icons) | none |
| b2 | 8 elders (SitDown held → StandUp → Victory) | Thượng hoàng (sit), 2 front elders (sit → stand → wave) |
| b3 | 8 villagers (Walk_Carry) | Trần Hưng Đạo (sit with scroll [K5] → point [K6]), 2 pole carriers [K3]; max 3 B per frame (cut between the two shots) |
| b4 | none (map tokens) | none |
| b5 | 4 archaeologists (PickUp held, Walk_Carry) — modern clothes, Worker_Male hat shown | none |

---

## 4. c09s06 — Đống Đa – Tết Kỷ Dậu · era "Năm 1789, gần 240 năm trước" · ambient `wind` (vol 0.12)

**Set:**
- **Phú Xuân (b1).** A hill (núi Bân) with a stone altar platform above a calm river (sông Hương) at dawn, yellow
  ceremonial banners and a small wooden palace gate below.
- **The long road north (b2).** A flyover terrain (`K.flyover` rig) with coast, mountain passes and a pass gate at Tam
  Điệp. There are hammock teams, walking columns and 3 elephant cut-outs walking far, seen side-on.
- **Tam Điệp camp (b3).** Tents, lanterns, low tables with bánh chưng-like square cakes (green leaf boxes), and peach
  branches in jars.
- **Thăng Long in spring (b4).** A city gate and street, 6 peach trees in bloom (instanced pink petal sprites), drums,
  and the empty, folded Qing camp (grey-blue tents lowered) outside the walls.
- **The road south (b5).** The messenger route: a rounded horse, relay posts, then the Phú Xuân palace gate.
- **Today (b5 end).** The real photo cards.
- **Palette.** Gold dawn (b1), fast-moving cool daylight and evening (b2), warm lantern night (b3), bright spring
  morning with pink blossoms (b4), golden afternoon to evening lanterns (b5).

- **Intro (b = -1).** Dawn over a calm river with a hill and yellow banners as dark shapes. 2D: era plate. **Hint for
  b1: "Bấm để thấy vua Quang Trung"**, hotspot (960, 440) on the hilltop.
- **b1 (18 s) — Người anh hùng áo vải.**
  - **The ceremony.** On the hill platform, **Quang Trung** (B; brown-yellow robe, head cloth, chip "hình minh họa")
    stands before the altar and raises both hands (wave [both] [K6 variant]). A officials (Kimono_Male, 6) bow
    (Idle + `lean` 0.3) and then cheer (Victory). The banners are raised.
  - **The map.** A short map inset shows Phú Xuân (south) and Thăng Long (north) with the label "quân Thanh" over
    Thăng Long in grey (no arrows).
  - **Narration intent.** At the end of 1788, the army of the Qing kingdom (nhà Thanh) came from the north and
    stayed in Thăng Long. In Phú Xuân, Nguyễn Huệ became king and took the name Quang Trung (hedge on the date: "cuối
    năm 1788"). People call him "người anh hùng áo vải" (hedge "người ta gọi").
  - **Do not** explain the Lê Chiêu Thống politics.
  - **SFX.** `wind` 0.3, `chirp` 2.0, `thud` big (pitch 0.75, vol 0.4) ×3 at 6.0–7.2 (ceremony drum), `whoosh`
    (soft) 8.0 (banners), `chime` 12.0 (map).
  - **Hint (before b2): "Xem đoàn quân đi thật nhanh"**, hotspot (1350, 480) on the road leaving the hill northward.
- **b2 (20 s) — Đi nhanh như gió.**
  - **The flyover.** The camera flies north along the coast and through the passes (`K.flyover`, smooth). Below, the
    march goes in stop-motion.
  - **Hammock teams [K3 hammock].** These are the heart of the beat: 2 close hammock teams of B people, 3 per team. Two
    carry a hammock on a pole while the third rests IN the hammock (lying, `seat` = hammock sag height). Every 4 s
    they swap (stepped). The B count is 6 only in this one close shot, so hide everything else in it.
  - **Columns.** In the far columns, A walkers run (Run_Carry, `speed` 1.2).
  - **Elephants.** Elephant cut-outs walk along a ridge (side view).
  - **Chips.** "Phú Xuân → Thăng Long", "hai người khiêng, một người nghỉ". A distance ribbon fills "hàng trăm cây số".
  - **Narration intent.** Quang Trung led his army north very fast. People tell that the soldiers walked in groups of
    three: two carried a hammock, one rested in it, then they changed turns, so nobody stopped (hedge "người ta kể
    rằng"). They had elephants too.
  - **SFX.** `wind` (dur 4, vol 0.18) 0.5, `thud` small (vol 0.2) ×8 at 3.0–9.0 (footsteps, fast), `whoosh` (soft)
    ×2 at 10.0/14.0 (camera over passes), `thud` small (pitch 0.6) ×3 at 15.0–16.0 (elephant steps), `chirp` 18.0.
  - **Hint (before b3): "Xem quân Tây Sơn ăn Tết sớm"**, hotspot (1000, 560) on the pass gate at dusk.
- **b3 (20 s) — Ăn Tết sớm ở Tam Điệp.**
  - **The camp.** Lantern night at the Tam Điệp camp. A soldiers sit at low tables (SitDown held, 8) and others carry
    trays (Walk_Carry, 2). Square leaf cakes and peach branches in jars sit on the tables.
  - **The promise.** Quang Trung (B) stands at the head of the tables and raises a cup [K6 'toast'], then points north.
  - **Chips.** "30 Tết: ăn Tết trước" and "hẹn mùng 7 vào Thăng Long". The sky is starry.
  - **Narration intent.** On the last day of the old year, Quang Trung let his army celebrate Tết early. He promised:
    "On the 7th day of Tết we will celebrate in Thăng Long!" (hedge "sách xưa kể rằng"). Then they marched on in the
    night.
  - **SFX.** `fire` (dur 6, vol 0.12) 0.5, `chime` (vol 0.25) 4.0, `pop` ×3 (vol 0.2) 6.0–7.0 (cups), `thud` big
    (pitch 0.8, vol 0.3) 12.0, `whoosh` (soft) 16.0 (march off).
  - **Hint (before b4): "Xem hoa đào Thăng Long nở"**, hotspot (960, 420) on the dark sky ahead (dawn breaks
    there).
- **b4 (20 s) — Mùng 5 Tết ở Thăng Long.**
  - **The Qing camp.** Spring morning. Outside the walls the grey-blue Qing tents are folded down and empty, the
    banners lowered. Far away, a tiny column moves north into the haze ("rút về"; no faces, ≥ 60 m or no people).
  - **The arrival.** The Tây Sơn columns (A Walk, 8, ochre and yellow pennants) enter the city gate. Townspeople line
    the street (A Casual2_Female, Casual_Male, 6) holding peach branches (prop on `handR`) and cheering (Victory). A
    drummer beats a drum (B [K4]). The peach trees bloom in stop-motion bursts (petal sprites).
  - **Photo card.** The optional ★ card `c09/peach_blossom` fades in as "hoa đào".
  - **Narration intent.** On the 5th day of Tết, the year Kỷ Dậu 1789, Quang Trung's army arrived in Thăng Long. The
    Qing army lost and went back north. The people of Thăng Long welcomed them in the spring with peach blossoms.
    **★WOW:** "Em có biết không? Vua Quang Trung hẹn mùng 7, nhưng mới mùng 5 Tết quân đã vào Thăng Long, sớm hơn
    2 ngày!" (hedge "sách xưa kể").
  - **Do not.** No battle, no Ngọc Hồi / Đống Đa fighting shown, and no "gò Đống Đa" explanation (§7.4).
  - **SFX.** `chirp` 0.5, `whoosh` (low, pitch 0.8) 2.0 (tents fold), `thud` big (pitch 0.8, vol 0.35) ×4 at
    6.0–8.0 (welcome drum) + `hum`, `sparkle` ×3 (vol 0.2) 9.0–11.0 (blossoms), `chime` 13.0 (wow).
  - **Hint (before b5): "Xem cành đào về Phú Xuân"**, hotspot (1100, 480) on a blooming peach tree.
- **b5 (22 s) — Cành đào gửi về Phú Xuân.**
  - **The ride.** A messenger (B riding [K2] on a rounded horse, rider seated ON the saddle) carries a blooming peach
    branch (prop on `handL`) south. The stepped gallop goes past relay posts and along the coast at golden hour
    (camera side-on, tracking).
  - **At Phú Xuân.** At the Phú Xuân palace gate a woman in a robe (B, Ngọc Hân) receives the branch with both hands.
  - **Today.** Cross-fade (1.5 s) to today. The photo card **`c09/tay_son_drum`** (Tây Sơn drum, Bảo tàng Quang
    Trung) appears as "ảnh thật", with the chip "Lễ hội Gò Đống Đa: mùng 5 Tết mỗi năm".
  - **Narration intent.** The story tells that after the victory, Quang Trung sent a branch of Thăng Long peach
    blossoms by fast horse to Phú Xuân, as a spring gift for queen Ngọc Hân (hedge "chuyện kể rằng"). Today, every
    year on the 5th day of Tết, people in Hà Nội hold a festival to remember this spring victory.
  - **The ending.** b5 ends calm on the drum photo with lanterns, NOT on the teaser.
  - **SFX.** `thud` small (vol 0.25) ×8 at 1.0–6.0 (hooves), `wind` (dur 3, vol 0.15) 3.0, `chime` 10.0 (gift),
    `chime` 14.0 (photo), `thud` big (pitch 0.7, vol 0.35) 18.0 + `hum` (festival drum).
  - **Hint (before b6): "Xem lại cả chương nhỏ"**, hotspot (960, 420).
- **b6 (20 s) — Tóm tắt.**
  - **Cards.** 5 cards and the plate "Tiếp theo: Con đường tơ lụa" (kicker "Chương 10"):

    | Beat | Held moment (`recap.at`) | Caption |
    |---|---|---|
    | b1 | t ≈ 8 (Quang Trung at the altar) | "Vua Quang Trung" |
    | b2 | t ≈ 9 (hammock team) | "Hai người khiêng, một người nghỉ" |
    | b3 | t ≈ 10 (Tết tables, lanterns) | "Ăn Tết sớm" |
    | b4 | t ≈ 12 (peach blossoms, welcome) | "Mùng 5 Tết vào Thăng Long" |
    | b5 | t ≈ 6 (messenger with the branch) | "Cành đào về Phú Xuân" |

  - **Card lighting.** b1+b2 → sentence 1, b3+b4 → sentence 2, b5 → sentence 3.
  - **Narration intent.** (1) Quang Trung led his army north as fast as the wind. (2) They celebrated Tết early and
    reached Thăng Long on the 5th day of Tết. (3) A peach branch went back to Phú Xuân. Comment: "Vậy là chương đất
    Việt khép lại bằng một mùa xuân chiến thắng." Teaser (§5): "Giờ ta đi khắp thế giới. Từ rất lâu, những đoàn
    lạc đà đã đi trên một con đường thật dài. Đó là con đường gì nhỉ?"
  - **SFX.** `chime` ×5, `whoosh` (soft) at the plate, `chirp` (vol 0.2) on the last word.

**People in c09s06:**

| Beat | A (glTF) | B (rounded) |
|---|---|---|
| b1 | 6 officials (Kimono_Male: Idle + lean, Victory) | Quang Trung (stand → raise both hands) |
| b2 | far columns (Run_Carry), ≤ 12 | 2 hammock teams × 3 [K3 hammock] in ONE close shot (6 B, nothing else drawn in that shot) |
| b3 | 8 seated (SitDown held), 2 tray carriers (Walk_Carry) | Quang Trung (toast → point [K6]) |
| b4 | 8 marching (Walk + pennant), 6 townspeople (Victory, peach prop) | drummer [K4] |
| b5 | none (or 2 relay guards Idle) | messenger riding [K2], Ngọc Hân (stand, receive pose = carry arms) |

---

## 5. Teasers (rule B: only in the recap beat; the plate title = next scene title)

| From → to | Teaser line (narration intent; ends with ? or !) | Plate |
|---|---|---|
| c09s01 → c09s02 | **REWRITE of the c09s01 b6 teaser** (re-voice b6): "Nhiều trăm năm sau, có hai chị em rất dũng cảm cưỡi voi đứng lên. Hai bà là ai nhỉ?" — the comment sentence stays | Tiếp theo: Hai Bà Trưng |
| c09s02 → c09s03 | "Gần 900 năm sau, trên một dòng sông gần biển, ông cha ta dùng thủy triều để giữ nước. Cùng ra sông Bạch Đằng nhé!" (40 → 938) | Tiếp theo: Bạch Đằng năm 938 |
| c09s03 → c09s04 | **REWRITE of the c09s03 b6 teaser** (re-voice b6; today it teases chapter 10): "Hơn 100 năm sau, bên một dòng sông khác, một bài thơ vang lên giữa đêm. Bài thơ nói gì nhỉ?" (938 → 1077) | Tiếp theo: Sông Như Nguyệt |
| c09s04 → c09s05 | "Khoảng 200 năm sau, một đoàn quân cưỡi ngựa rất mạnh kéo đến. Ông cha ta làm thế nào nhỉ?" (1077 → 1258) | Tiếp theo: Ba lần thắng Nguyên Mông |
| c09s05 → c09s06 | "Năm trăm năm sau, đúng dịp Tết, một đoàn quân đi nhanh như gió. Họ đi đâu nhỉ?" (1288 → 1789) | Tiếp theo: Đống Đa – Tết Kỷ Dậu |
| c09s06 → c10s01 | "Giờ ta đi khắp thế giới. Từ rất lâu, những đoàn lạc đà đã đi trên một con đường thật dài. Đó là con đường gì nhỉ?" ("từ rất lâu" softens the step back in time: c10s01 b1 opens "Khoảng 2.000 năm trước", open issue iter5 m13) | Chương 10 · Con đường tơ lụa |

- **Recap word limit.** Each recap is ≤ 62 words. The narration owner trims the summaries if a teaser pushes a recap
  over the limit.
- **Re-voice.** The two rewritten recaps (c09s01 b6, c09s03 b6) need new mp3 files and a check that the beat
  `duration` and the `recap.at` cards of c09s03 still fit.
- **Pilot Q3 is resolved** by this table: the pilot kept the Bạch Đằng teaser until c09s02 exists.

---

## 6. Beat-count table and hints at a glance

| Chapter | Scenes | Beats per scene | Total |
|---|---|---|---|
| c09 Việt Nam dựng nước & giữ nước | c09s01 Văn Lang – trống đồng Đông Sơn · **c09s02 Hai Bà Trưng** · c09s03 Bạch Đằng năm 938 · **c09s04 Sông Như Nguyệt** · **c09s05 Ba lần thắng Nguyên Mông** · **c09s06 Đống Đa – Tết Kỷ Dậu** | [6, 6, 6, 6, 6, 6] | 36 (+24) |

`tests/test_narration.py`:
- `EXPECT['c09']` covers all six ids, and the four new titles go into `TITLES`.
- The new wow beats are c09s02 b5, c09s04 b4, c09s05 b5 and c09s06 b4. The recap beats are every b6.
- The registry (`js/content/chapters.js`) already lists all six ids. Check that the loader shows "Phần này đang được xây
  dựng" (not a crash) for an id whose module is missing until it is built.

| Before | c09s02 | c09s04 | c09s05 | c09s06 |
|---|---|---|---|---|
| b1 (intro) | Bấm để về làng Mê Linh | Bấm để thấy kinh thành Thăng Long | Xem đế chế Mông Cổ rộng lớn | Bấm để thấy vua Quang Trung |
| b2 | Xem dân làng tụ họp | Xem đắp lũy bên sông | Xem các cụ họp ở Diên Hồng | Xem đoàn quân đi thật nhanh |
| b3 | Xem Hai Bà cưỡi voi | Xem hai bờ sông Như Nguyệt | Xem dân làng cất giấu lúa gạo | Xem quân Tây Sơn ăn Tết sớm |
| b4 | Xem cờ bay khắp nơi | Bấm để nghe bài thơ trong đêm | Xem sông Bạch Đằng năm 1288 | Xem hoa đào Thăng Long nở |
| b5 | Xem Trưng Vương ở Mê Linh | Xem trời sáng bên sông | Xem cọc gỗ thật dưới bùn | Xem cành đào về Phú Xuân |
| b6 | Xem lại cả chương nhỏ | Xem lại cả chương nhỏ | Xem lại cả chương nhỏ | Xem lại cả chương nhỏ |

---

## 7. Fact guard-rails (the narration owner pins them in tests; the reviewer checks them)

**General.** The pilot §3 rules hold:
- Legend is told as legend, and uncertain history is hedged ("sử cũ chép rằng", "nhiều nhà sử học cho rằng",
  "chuyện kể rằng", "khoảng").
- Do not write "TCN" or "CN".
- Chapter 9 ends in 1789.

**Place names after the 2025 merger of provinces** (34 provinces since 1/7/2025). Use historic or regional names with
"nay thuộc …" only where it is still true:
- Mê Linh and Hát Môn → "nay thuộc Hà Nội".
- Như Nguyệt (sông Cầu) → "nay ở Bắc Ninh".
- Bạch Đằng → "giữa Quảng Ninh và Hải Phòng".
- Kiếp Bạc → "ở Chí Linh" (Hải Dương merged into Hải Phòng).
- Phổ Minh / Đền Trần → "vùng Nam Định" (now Ninh Bình).
- Bảo tàng Quang Trung → "ở Tây Sơn" (Bình Định merged into Gia Lai).
- Never write "quận Hai Bà Trưng" as a current district.
- c09s01 b5 says Ngọc Lũ was "tìm thấy ở Hà Nam". That is still true as the place where it was found, so no change.

### 7.1 c09s02 — Hai Bà Trưng
- **The year.** The uprising began in the **spring of the year 40**. Trưng Trắc and Trưng Nhị were sisters,
  daughters of a Lạc tướng family of Mê Linh (sử cũ chép).
- **The start.** The traditional starting place is **Hát Môn** ("theo truyền thống").
- **The rulers.** They were the Eastern Hán rulers ("nhà Hán", "phương Bắc"). The governor was **Tô Định** (name him
  at most once). He "bỏ chạy về nước" (Toàn thư), which is fine.
- **The queen.** Trưng Trắc became **Trưng Vương** with her capital at Mê Linh (sử cũ chép).
- **Hedges.** Riding elephants is tradition and folk art, so hedge it. The "65 thành" count is a war tally, so do not
  use it. The many women generals are tradition ("nhiều câu chuyện kể"), so do not name any.
- **Never mention.** The husband Thi Sách and what happened to him, the end of the uprising in 43, Mã Viện, Hát Giang,
  the oath poem (it has "nước thù"), the legend of the crossbow (nỏ thần) or Mỵ Châu.
- **Âu Lạc / Cổ Loa.** One optional hedged sentence only: "sử cũ chép có nước Âu Lạc với thành Cổ Loa".
- **Wow.** There are streets named after Hai Bà Trưng in many Vietnamese cities (safe present-day fact).

### 7.2 c09s04 — Như Nguyệt 1077
- **Thăng Long.** The capital moved to Thăng Long in **1010** under Lý Thái Tổ. The dragon is legend. The country
  name **Đại Việt** dates from 1054, so it is correct for 1077.
- **The general.** **Lý Thường Kiệt** (1019–1105) was a Lý general. The 1075–1076 campaign into Song land is OUT of
  scope.
- **The war.** In **1077** the Song army came (Quách Quỳ; do not name him) and was stopped at the **Như Nguyệt** line
  (a stretch of the **sông Cầu**). The line was earth ramparts and bamboo fences on the south bank (sử cũ chép).
- **The duration.** It lasted "nhiều tuần". Sources give roughly two months, so do not state a day count. The ending is
  Lý Thường Kiệt's offer of peace (giảng hòa), and then the Song army went home (Toàn thư). The night attack across
  the river is not told.
- **Nam quốc sơn hà.** The traditional story says the poem was heard at night from the temple of the river gods
  (Trương Hống, Trương Hát) on the Như Nguyệt.
  - **Authorship is uncertain.** The texts that tell it were written centuries later, and some versions tie it to
    the year 981 instead. Narration therefore says "chuyện kể rằng" and "người ta chưa biết chắc ai viết bài thơ".
  - **The "first declaration of independence" label.** It is a popular description: "nhiều người gọi".
  - **Quote only lines 1–2.** Hán text 南國山河南帝居 / 截然定分在天書. Reading "Nam quốc sơn hà Nam đế cư / Tiệt
    nhiên định phận tại thiên thư". A variant reads "tự thiên thư" (Phạm Quỳnh 1924); use "tại" consistently.
    Meaning: "Sông núi nước Nam, vua Nam ở / Rõ ràng đã định ở sách trời".
- **The stele.** The Linh Xứng stele was carved in **1126** (Hà Trung, Thanh Hóa), tells about Lý Thường Kiệt, and is
  a national treasure (the Commons category says so). It is in the National Museum of Vietnamese History, Hà Nội.

### 7.3 c09s05 — Nguyên Mông, 13th century
- **Three invasions:** **1258** (Mông Cổ, Trần Thái Tông), **1285** and **1288** (nhà Nguyên). Đại Việt won all
  three. Say "quân Nguyên Mông".
- **Diên Hồng.** The meeting was at the end of **1284** (Thượng hoàng Trần Thánh Tông invited the elders). The answer
  "Đánh!" is in the Toàn thư, so hedge with "sử cũ chép". Do not mention the Bình Than meeting (1282).
- **Trần Hưng Đạo (Trần Quốc Tuấn).** He was the commander. Do not quote "Hịch tướng sĩ". Do not mention the "Sát
  Thát" tattoos.
- **"Vườn không nhà trống".** This is a modern name for the tactic: hedge "người ta gọi".
- **1288.** The battle was on the Bạch Đằng in **spring 1288** (April 1288; say "năm 1288"). It used stakes and the
  tide, "giống kế của Ngô Quyền". Never mention the captured commander (Ô Mã Nhi), ship counts, prisoners or Thoát
  Hoan's escape.
- **Archaeology.** The stake fields along the Bạch Đằng (Yên Giang, Đồng Má Ngựa, Đồng Vạn Muối, Cao Quỳ…) are
  attributed to **1288**: "các nhà khảo cổ cho rằng". Do not give discovery years in narration.
- **Wow on stake length.** "Có cây dài hơn 2 mét" must be checked by the narration owner against a museum or
  encyclopaedia source (museum stakes are commonly given as about 2–3 m). Fallback wow: "Đại Việt đã thắng quân
  Nguyên Mông cả ba lần."
- **Kiếp Bạc.** The temple honours Trần Hưng Đạo (present-day fact). Do not mention his death anniversary.

### 7.4 c09s06 — Đống Đa 1789
- **The king.** Nguyễn Huệ became emperor **Quang Trung** at Phú Xuân at the **end of 1788** (22/12/1788). Hedge the
  date as "cuối năm 1788".
- **The Qing.** Their army was in Thăng Long (Tôn Sĩ Nghị; do not name him).
- **Early Tết.** At **Tam Điệp** the army celebrated Tết early (30 tháng Chạp) with the promise "mùng 7 vào Thăng
  Long" (Hoàng Lê nhất thống chí, "sách xưa kể").
- **Arrival.** They entered Thăng Long on **mùng 5 Tết Kỷ Dậu** (30/1/1789).
- **Do not show** the Ngọc Hồi and Đống Đa battles. Never mention Sầm Nghi Đống, Tôn Sĩ Nghị fleeing without his seal,
  "gò Đống Đa" as a mound of bodies, the wet-straw shields, or fire weapons.
- **The hammock rotation** ("hai người khiêng, một người nghỉ") is a popular account: "người ta kể rằng".
- **The distance.** "Hàng trăm cây số". Do not give a precise km or day count.
- **The peach branch.** The peach branch sent to Phú Xuân for **Ngọc Hân** is a popular story: "chuyện kể rằng". The
  narration owner tries to find a source. If none is found, keep the wording vague ("gửi về Phú Xuân").
- **Lễ hội Gò Đống Đa.** It is held on **mùng 5 Tết** every year in Hà Nội (present-day fact).
- **"Người anh hùng áo vải".** This is a popular epithet: "người ta gọi".

### 7.5 Pronunciation hints for `say`
- **Years:** 40 → "bốn mươi"; 1010 → "một nghìn không trăm mười"; 1054 → "một nghìn không trăm năm mươi tư"; 1077 →
  "một nghìn không trăm bảy mươi bảy"; 1126 → "một nghìn một trăm hai mươi sáu"; 1258 → "một nghìn hai trăm năm
  mươi tám"; 1284 → "một nghìn hai trăm tám mươi tư"; 1285 → "một nghìn hai trăm tám mươi lăm"; 1288 → "một nghìn
  hai trăm tám mươi tám"; 1788 → "một nghìn bảy trăm tám mươi tám"; 1789 → "một nghìn bảy trăm tám mươi chín".
- **Other numbers:** 900 → "chín trăm"; 950 → "chín trăm năm mươi"; 750 → "bảy trăm năm mươi"; 240 → "hai trăm bốn
  mươi"; "thế kỷ 13" → "thế kỷ mười ba"; "mùng 5" / "mùng 7" → "mùng năm" / "mùng bảy"; "2 mét" → "hai mét".
- **Names:** Hán-Việt names read fine (Trưng Trắc, Trưng Nhị, Mê Linh, Hát Môn, Tô Định, Như Nguyệt, Lý Thường Kiệt,
  Diên Hồng, Trần Hưng Đạo, Kiếp Bạc, Quang Trung, Phú Xuân, Ngọc Hân, Tam Điệp, Kỷ Dậu). Listen to "Nam quốc sơn hà
  Nam đế cư" and slow it with commas in `say` if it rushes.

---

## 8. Child-safety checklists (the reviewer ticks every row)

**Global for c09s02–s06.** The pilot §4 lists stay in force: no blood, wounds, bodies, death, weapons in anyone's
hand, weapons aimed at anyone, fire on boats or houses, explosions, screaming, casualty or army numbers, or hate
words. Characters hold only poles, oars, baskets, flags, pennants, drums, drumsticks, trowels, cups, scrolls, peach
branches and hammocks.

**Banned words** for c09s02, c09s04, c09s05 and c09s06 (add to `tests/test_narration.py`):
- **The c09s03 list:** `chết`, `giết`, `máu`, `bị thương`, `xác`, `bắn`, `chém`, `đâm`, `thương vong`, `tử trận`,
  `tiêu diệt`, `bắt sống`, `chìm`, `đắm`, `chết đuối`, `lửa`, `đốt`, `vạn quân`, `nghìn quân`, `giặc`.
- **New:** `tơi bời`, `Sát Thát`, `tự vẫn`, `treo cổ`, `tù binh`, `chặt`, `nỏ thần`, `Thi Sách`, `Mã Viện`, `Ô Mã
  Nhi`, `Sầm Nghi Đống`, `xâm lược` (use "kéo quân sang"), `kẻ thù`.

**Allowed words:** `đứng lên`, `khởi nghĩa`, `đánh thắng`, `thắng`, `thua`, `rút về`, `bỏ chạy về nước` (Tô Định
only), `quân nhà Hán / quân Tống / quân Nguyên Mông / quân Thanh`, `mắc cọc`, `kẹt`, `giữ nước`, `"Đánh!"` (only the
Diên Hồng answer, as quoted speech).

### 8.1 c09s02

| Beat | Show (allowed) | Must NOT show or say | Reviewer tick |
|---|---|---|---|
| b1 | map wash, villagers carrying baskets, sisters on veranda | officials beating or whipping people, chains, tears | the tribute is shown as heavy baskets only |
| b2 | platform, drum, banners, crowd arriving | raised spears or swords, the oath poem | no pole near a head from any camera |
| b3 | elephants walking, sisters seated in howdahs, women generals with banners | swords (the Đông Hồ print shows them: not used), elephants charging toward people | riders are ON the seats; no crowd in front of the elephants' path |
| b4 | empty compound, lowered banners, far carts leaving, pennant tokens | anyone attacked, captured or kneeling; "65 thành" | no face on the leaving side |
| b5 | Trưng Vương on the steps, cheering, temple photo | the year 43, the end of the sisters | ends calm on the photo |
| b6 | cards | new war details | repeats allowed words only |

### 8.2 c09s04

| Beat | Show | Must NOT show or say | Reviewer tick |
|---|---|---|---|
| b1 | dragon cloud (legend chip), city, stele photo | the 1075–1076 campaign | legend chip visible while the dragon is visible |
| b2 | earth baskets, fences (blunt tops), tents across the river | sharpened fences aimed at the river, soldiers drawn on the north bank | fence tops blunt; nobody on the north bank |
| b3 | days and nights, guards with pennants, rafts tied up | arrows, crossings, night raids | rafts never leave the north bank |
| b4 | moon, temple, golden poem lines 1–2 | lines 3–4, "giặc", "tơi bời" | only the two lines on screen and in narration |
| b5 | tents folding, far column leaving, peace boat, fisherman | defeated soldiers, bodies in the river | the far column is ≥ 60 m away or has no people |
| b6 | cards | — | — |

### 8.3 c09s05

| Beat | Show | Must NOT show or say | Reviewer tick |
|---|---|---|---|
| b1 | amber wash, rider icons, three years | burning cities, conquest arrows, "tàn phá" | icons are riders, not archers |
| b2 | hall, seated elders, "Đánh!" in gold | weapons in the hall, an angry crowd, roar/screech SFX | elders raise open hands, not fists with objects |
| b3 | Trần Hưng Đạo with a map, rice carried up the hill, empty village | burning villages (the tactic is often told with burning: NOT here), "Hịch tướng sĩ" | granaries are closed, not burned |
| b4 | tokens, tide band, stake dots, tokens leaving | ship cracks, people, fire ships, captured commander | tokens only, no 3D ships close |
| b5 | archaeologists, real stake photo, scale bar, Kiếp Bạc | the museum's battle painting behind stakes (excluded by the photo choice, §9) | the photo background is a plain wall |
| b6 | cards | — | — |

### 8.4 c09s06

| Beat | Show | Must NOT show or say | Reviewer tick |
|---|---|---|---|
| b1 | altar, Quang Trung, banners, map with "quân Thanh" label | Lê Chiêu Thống story, weapons | — |
| b2 | hammock teams, columns, elephants far | guns, cannons (the Tây Sơn weapons photos are NOT used) | hammock rider lies IN the hammock |
| b3 | Tết tables, cups, peach branches, the promise | alcohol emphasis (cups are generic), weapons on tables | — |
| b4 | folded tents, far column, welcome with blossoms and drums | the Ngọc Hồi / Đống Đa fighting, smoke, "gò" explanation | no people of the Qing side closer than ~60 m |
| b5 | messenger riding, Ngọc Hân receiving, drum photo, festival chip | the festival's mock-battle or sword performances | rider is ON the saddle |
| b6 | cards | — | — |

---

## 9. Images (rule D; licence template read from the file's wikitext on Commons, 2026-10-16)

Fetch everything through `tools/fetch_images.py` (add the ids to `CHOSEN`) so `assets/credits.json` gets the row. Crop
with `tools/cutout.py` PLAN. I looked at every chosen file (640 px thumbnails).

| Asset id | Commons file | Licence template (wikitext) | Use | Notes |
|---|---|---|---|---|
| `c09/hat_mon_temple` | `File:Đền Hát Môn.jpg` | `{{self|cc-by-4.0}}`, Tranganh24, 2025 | s02 b5 card | Old temple gate with stone elephants; clean frame. Alternative: `File:Temple Hai Bà Trưng (1).jpg` (`{{self|cc-by-sa-4.0}}`, Guerinf; Đồng Nhân, Hà Nội; has red slogan banners, crop them) |
| `c09/elephant` | `File:Elephas maximus.png` | `{{self|cc-by-4.0}}`, Tiia Monto, 2025, transparent background | s02 b3 herd, s06 b2 | Asian elephant walking side view, facing right; meta `facing: 'right'`, `realLengthM` ≈ 5.5 (body+trunk) |
| `c09/linh_xung_stele` | `File:Stele commemorating the founding of Linh Xung pagoda by Ly Thuong Kiet, Thanh Hoa province, 7th year of the Thien Phu Due Vo reign (1126 AD), stone - National Museum of Vietnamese History - Hanoi, Vietnam - DSC05540.JPG` | `{{self|cc-zero}}`, Daderot, 2014 | s04 b1 card | Stele on a turtle base; crop out the museum label at the bottom left |
| `c09/bach_dang_stakes` | `File:Cọc nhọn Bạch Đằng 1288.JPG` | `{{PD-user|Bình Giang}}` | s05 b5 hero card | Three real 1288 stakes against a plain wall (HCMC Museum of History); crop the small label. Alternative: `File:Bảo tàng Lịch sử TP (Cổ vật nhà Trần, cọc Bạch Đằng) (2).jpg` (`{{self|cc-by-sa-4.0}}`, Phương Huy, 2022; red wall, gilded base; crop the rope posts and plaque) |
| `c09/kiep_bac_temple` | `File:Den kiep bac.jpg` | `{{Self|cc-by-3.0}}`, Handyhuy | s05 b5 card | Crop to the gate top with the inscription 陳興道王祠 (about x 240–960, y 80–520 of the 960×720 preview): this removes the modern visitors, the motorbike and the national flag at top-left. PD alternative: `File:Kiếp Bạc temple in 1904.jpg` (`{{PD-old-70-expired}}`, André Salles, Gallica), but four European visitors stand in the gate, so crop above them |
| `c09/tay_son_drum` | `File:Trống trận thời Tây Sơn.jpg` | `{{self|cc-by-sa-3.0}}`, Bùi Thụy Đào Nguyên, 2010 | s06 b5 card | Large Tây Sơn-era drum on a stand, Bảo tàng Quang Trung; caption "Trống thời Tây Sơn" |
| ★ `c09/peach_blossom` | `File:Hoa đào.JPG` | `{{PD-user-w|vi|wikipedia|Casablanca1911}}` | s06 b4 card | Pink peach blossom bush; or CC0 `File:SG ng12 th1n2023 (hoa đào chưng Tết 2023 ở Tân Phú) (1).jpg` (Phương Huy) |
| ★ `c09/nqsh_1924_page` | `File:Nam-quốc sơn-hà Nam-đế cư, Tiệt-nhiên định phận tự thiên thư... - Phạm Quỳnh - Bùi Quang Tuấn (13 August 2020).jpg` | `{{PD-Vietnam}}` + `{{PD-1996}}` (1924 text, Phạm Quỳnh †1945) | s04 b4 optional card | Crop to the lines "thần sông Như-Nguyệt ban đêm ngâm cho ông Lý Thường-Kiệt nghe" and the two poem lines; caption "trang sách in năm 1924" |
| ★ `c09/song_cau` | `File:Song Cau ThoHa Xom1.JPG` | `{{self|cc-by-sa-3.0|GFDL}}`, Bùi Thế Tâm | s04 b5 optional | Today's sông Cầu at Thọ Hà (modern houses); caption "sông Cầu ngày nay" (do not claim it is the exact Như Nguyệt spot) |
| ★ `c09/bach_dang_replica` | `File:Bãi cọc cửa sông Bạch Đằng.jpg` | `{{PD-user-w|vi|wikipedia|Goodmorninghpvn}}` | s05 b5 optional | A modern replica stake field at the Tràng Kênh memorial site; caption MUST say "bãi cọc dựng lại ngày nay (mô hình)" |
| ★ `c09/pho_minh_tower` | `File:Tháp Phổ Minh.jpg` | `{{self|cc-zero}}`, Bonttvn, 2023 | s05 b2/b3 optional | Trần-era tower (1305) as a "thời Trần" accent |

**Do NOT use:**
- **The Đông Hồ prints of Hai Bà Trưng.** These are `File:Hai Bà Trưng (tranh Đông Hồ).jpeg` and `File:Hai ba trung
  Dong Ho painting.jpg`. Both are PD-old, but they show raised swords and spears, a man trampled under the elephant,
  and the text 除漢賊 ("trừ Hán tặc" = "giặc").
- **The Gary Todd CC0 stake photos** (`…Bach Dang…1288 (9732100161)`, `(9735656156)`), `File:Cọc Bạch Đằng.jpg` and
  the dioramas `Bach Dang River Victory over Mongols…`. The stakes stand in front of modern battle paintings with
  fire, bows and spears. The paintings are a copyrighted backdrop, and the scenes are not child-safe.
- **Any modern statue** of Hai Bà Trưng, Lý Thường Kiệt, Trần Hưng Đạo or Quang Trung. This includes `File:Go Dong Da
  3.JPG` and the Kiếp Bạc bronze statues. Vietnam's freedom of panorama is non-commercial only, and many statues hold
  swords.
- **Weapons and war pictures:** `File:Vũ khí Tây Sơn.jpg`, `File:Súng thần công thời Tây Sơn.jpg` and `File:Hình vẽ
  binh sĩ đấu võ thời Trần…`.
- **The modern parliament hall** `Hội trường Diên Hồng…` (it is not the 1284 event).
- **`File:HorseSideView.png`** (CC BY-SA 4.0). It is a modern piebald horse in a standing pose, and the rider must sit
  on a moving horse, so use a rounded 3D horse.
- Stamps, banknotes, film stills, NC/ND files.

**Drawn in code:**
- Maps and relief tiles, stilt houses, the banyan, the drum stand, the rounded elephants and howdahs, the governor's
  compound and the Thăng Long hall.
- The dragon cloud, the rampart, fences, tents, the temple of the river gods and the poem calligraphy (2D text).
- The Diên Hồng hall, the village and granary, the Bạch Đằng painted diorama with tokens, the dig site, and the Phú
  Xuân hill and altar.
- The road flyover, hammocks, the Tam Điệp camp, the Thăng Long gate, peach trees, the rounded horse and all people.

---

## 10. People upgrades in the existing scenes (c09s01, c09s03)

Builders replace the silhouette people with A or B and keep everything else. The stills of each touched beat must be
re-checked (AGENTS rule 41).

### 10.1 c09s01 — Văn Lang – trống đồng Đông Sơn

| Beat | Today (`scenes/c09/s01.js`) | Becomes | Notes |
|---|---|---|---|
| b1 | no people (egrets = sprites) | unchanged | egrets are animals, keep them |
| b2 legend | paper-theatre cut-outs: dragon, Âu Cơ (`fairyCut`), 100 child sprites (`childCut`) | **unchanged** | It is a deliberate "paper theatre" for the legend (stylised on purpose, gold "Truyền thuyết" chip). Optional: the 100 children could become tiny A Casual2_Female/Casual_Male at quality 1 (≤ 12 visible walkers, the rest as the existing sprites far behind), but it is not required |
| b3 village | `S.farmer` (walking silhouette behind the plough), `S.planters` ×2 (bending), `S.pounder` (child with pestle) | **farmer = B** (walk behind the plough, hands on the handle, plough = 3D prop; pose `pull` + `lean` or [K3]-style hold); **2 transplanters = B** [K9 'plant': bend, hand to water]; **pounder = B kid** [K9 'pound', pestle on `handR`]; add **2–3 A villagers** (Walk_Carry with baskets on the dyke, Casual2_Female) | Buffalo: rounded 3D [K8] instead of the box/lathe one, with stepped walk, stays ON the paddy mud level. Max 3 B in the orbit frame: the camera orbit sees all four, so make the transplanter on the far side A (PickUp clip held) if the draw calls go past budget |
| b4 workshop | `S.porters` ×2 (silhouettes holding crucible poles) | **2 B** carrying the crucible pole at shoulder height [K3, two-person pole], standing ≥ 1 body length from the pour | they stay at the pole ends; nobody near the stream |
| b5 drum | engraved figures on the drum texture | unchanged | engravings, not people |
| b6 recap | — | — | recap teaser rewrite (§5) + re-voice |

### 10.2 c09s03 — Bạch Đằng năm 938

| Beat | Today (`scenes/c09/s03.js`) | Becomes | Notes |
|---|---|---|---|
| intro | lantern boat (no people) | optional 1 A boatman (SitDown held) at the stern | — |
| b1 | `S.ngo` (cloaked silhouette on the hill, 5 frames) | **Ngô Quyền = B** (robe + cloak [K10 'cape'], topknot/head cloth), chip "hình minh họa"; keep him **back-lit at dusk** so he still reads as a calm silhouette | the pilot rule "no authentic likeness" still holds |
| b2 | `S.ngo` pointing; `S.kidRef` outline (scale), `S.doorRef` | **Ngô Quyền = B** point [K6]; **kidRef and doorRef stay outlines** (diagram scale marks, not people) | — |
| b3 | `S.carriers` ×2 carrying the log, `S.mallet` striker (3 frames) | **2 B log carriers** (log on shoulders [K3]); **striker = B** [K11 'mallet': two-hand overhead swing, 3 stepped frames, strikes the stake top only] | max 3 B: fine. The tip is never in front of a person (rule 42) |
| b4 | light-boat rowers (`figureSprite` rowA/rowB, 3 per boat × 5–7 boats) | **A seated rowers** (SitDown held + `bones` arm offsets per stroke [K1 for A]), **2 per boat, 5 boats** at quality 1 (≈ 50 draw calls; 3 boats at 0.5); the nearest boat may use 2 **B rowers** [K1] if the budget allows | big Nam Hán ships: still no crew |
| b5 | bank drummers (`drumOnStand` canvas, 3), light-boat rowers, far Nam Hán boats (2 tiny rowers each) | **drummers = B** [K4] with 3D drum on stand (the nearest), **A** for the far ones (Idle + `bones` arm swing); light boats as b4; **far Nam Hán boats: no visible crew** (oars move, a raised gunwale hides seats), which is cheaper and calmer | Cổ Loa 939: optional 4 A people raising a pennant (Victory) |
| b6 recap | — | — | recap teaser rewrite (§5) + re-voice; re-pick `recap.at` if the stills change |

After the upgrade, `scenes/c09/_lib.js` should no longer need the `drawPerson` / `silTex` / `figureSprite` people
re-exports. Keep them only if a diagram (scale outline) still uses them.

---

## 11. Kit needs (`js/fx3d/characters.js`, one owner; AGENTS rule 40: header, `Fx3dKitTest`, MAINTAINERS §10, `D:/output/threejs-kit/` copy in the same change)

| Id | Need | Used by |
|---|---|---|
| K1 | pose `row` (seated on a thwart, both hands on one oar, stroke cycle from t) for B; for A: SitDown held + documented `bones` offsets for the stroke | s02 b2, s04 b5, s03 b4/b5 |
| K2 | pose `ride` (astride, `seat` = saddle or howdah height, legs apart, reins hands) + a **rounded horse** builder (capsule body, 4 legs with stepped gallop, mane) | s06 b5 |
| K3 | pose `carryPole` (pole on one shoulder, two-person spacing helper) and variant `hammock` (2 carriers + 1 rider lying IN the hammock) | s04 b2, s05 b3, s06 b2, s03 b3, s01 b4 |
| K4 | pose `drum` (alternate stick strikes on a drum in front, stick prop on `handR`) | s02 b2/b5, s03 b5, s06 b4 |
| K5 | pose `read` (seated, scroll held open with both hands) | s05 b3 |
| K6 | pose `point` (one arm forward, index direction param) and `raise` (both hands up, open), `toast` (cup up) | s04 b2, s05 b3, s06 b1/b3, s03 b1/b2 |
| K7 | a merged or instanced rounded person (1–3 draw calls per person, per-pose frames) so crowds and rowers can be B; until it exists keep the "≤ 2–3 B per frame" rule | all |
| K8 | rounded animals: elephant (with howdah anchor), buffalo (with plough anchor), horse (K2) | s02 b3, s01 b3, s05 b3, s06 b5 |
| K9 | poses `plant` (bend, hand to water) and `pound` (pestle up/down) | s01 b3 |
| K10 | B options: `cape` (cloak plane on the back, stepped sway), `beard` (white, for elders), `hat` (Lý/Trần black hat shape), `bun` (women's hair) | s03, s04, s05, s02 |
| K11 | pose `mallet` (two-hand overhead swing, 3 stepped frames) | s03 b3 |
| K12 | more CC0 Quaternius characters if the mirror at the pinned commit carries them (e.g. a female robe model, an old man): add README rows + hashes | s02, s05 |

---

## 12. Notes for builders

- **One `_lib.js` owner.** Shared chapter helpers live in `scenes/c09/_lib.js`, and one agent owns that file: copy the
  stilt house, drum lathe and map tile there, and add `rampart`, `tents`, `howdah`, `tokenMap` and `peachTree`. Scene
  builders import them and never edit `_lib.js` in parallel (AGENTS rule 16).
- **Preloading models.** glTF models are preloaded at the TOP LEVEL of each scene module (`await
  K.preloadCharacters({...})`). If the load fails, the rounded fallback appears, and a chip says so only in
  `?check` mode.
- **Heavy beats** (check with `--quality low`): s02 b3 (elephants, B riders and the A crowd), s04 b3 (sky cycles
  and instanced fences), s05 b2 (10 elders), s06 b2 (flyover with hammock teams) and s06 b4 (petal sprites and the
  crowd).
- **Stills.** Take 3–6 times per beat with `--workers 1` (AGENTS rule 41). Look especially at: riders ON the seats
  (s02 b3, s06 b5), the hammock rider inside the hammock (s06 b2), elders' feet on the mats (s05 b2), nobody of
  "the other side" closer than ~60 m (s02 b4, s04 b5, s06 b4), and poem lines at y ≤ ~800 (s04 b4).
- **Real photo cards** are `K.photoCard3d` or 2D `photoCard`. Call `K.bindImages(S, g)` in `init(S, g)`.
- **Recap `at`.** Pick the `recap.at` moments from real stills (the values above are targets).

---

## 13. Open questions for the user (builders follow the default unless told otherwise)

- **Q1.** c09s02 b1 has one optional hedged sentence on Âu Lạc / Cổ Loa, which sets up Cổ Loa for c09s03 b5.
  **Default: include it.**
- **Q2.** c09s05 b2 quotes "Đánh!" as the elders' answer. **Default: keep it.** It is a word of resolve, said calmly,
  and no weapons are shown.
- **Q3.** c09s06 b5 names queen Ngọc Hân in the peach-branch story. **Default: name her only if the narration owner
  finds a source.** Otherwise say "gửi về Phú Xuân".
- **Q4.** In c09s01 b2, the 100 legend children could become A figures. **Default: keep the paper-theatre cut-outs.**
  The legend stays stylised.
- **Q5.** The c10s01 b1 step back in time ("Khoảng 2.000 năm trước" after 1789) stays an open continuity issue. The
  teaser "Từ rất lâu…" softens it. **Default: no c10 change.**
