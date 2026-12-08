# Iteration 2 — tablet over LAN + chapters 2, 3, 4 (2026-10-12)

Extends `2026-10-12-hanh-trinh-lich-su-design.md` (still the base contract: scene module,
render API, narration JSON, assets, player, style). Only the differences are here.

User answers (2026-10-12): the child is **7**; the family uses **both PC and tablet**; the PC
version looks fine; chapter 1 + 5 stories approved; build chapters 2, 3, 4 next; keep this
animation style (it becomes a reusable skill, §5).

## 1. Tablet over the PC's IP ("chế độ tablet")

The PC hosts; the tablet opens `http://<PC-IP>:8735/…` in its browser (iPad Safari or
Android Chrome — the user did not say which; support both).

**Security (the PC is a work laptop; right now on a 10.50.x "Public" network):**
- LAN exposure is **opt-in**: `play.bat` stays local-only (127.0.0.1) exactly as today.
  New launcher `play-tablet.bat` (ASCII + CRLF like play.bat) runs `serve.py --lan`.
  Both launchers keep the close-first rule (they close this project's old servers of either mode).
- `--lan` binds `0.0.0.0:8735` and requires an **access key**: a random token kept in
  `.run/lan-token` (created once, stable across runs so a tablet bookmark keeps working;
  `--new-key` rotates it). Loopback clients never need it. A remote client is allowed when
  the URL has `?k=<token>` (server answers with a `Set-Cookie: htls_k=<token>; Path=/;
  SameSite=Strict` and a redirect to the same URL without `k`) or the cookie is present;
  otherwise HTTP 403 with a tiny Vietnamese page ("Hãy quét mã QR trên máy tính để mở").
- (P9) `<link rel=manifest>` must carry `crossorigin="use-credentials"` (else no cookie, 403); `/assets/icons/*` is served without the key; the post-key 302 never leaves the app.
- Serve only the app: `index.html`, `manifest.webmanifest`, `css/`, `js/`, `vendor/`,
  `scenes/`, `content/`, `assets/` (minus `assets/img/_src/`). Everything else (docs, tools,
  tests, `.run`, `serve.py`) → 404, in both modes. No directory listings. GET/HEAD only.
- The console window prints the tablet URL(s) and a reminder in Vietnamese without
  diacritics where cmd prints them: "Chi dung o mang Wi-Fi gia dinh. Dong cua so nay de tat."
- Windows will ask once to allow python through the firewall: tell the user to tick
  **Private networks** only (document in README + OPERATIONS). Corporate networks may block
  inbound traffic — that is fine and expected.

**Finding the address:** list IPv4 addresses of up adapters (stdlib: `socket.getaddrinfo`
on the hostname + the UDP-connect trick for the default route), drop loopback/169.254,
mark the default-route one as primary. `GET /api/lan-info` (loopback only) →
`{lan: true|false, port, urls: ["http://IP:PORT/?k=TOKEN", …], primary: 0}`.

**PC home screen:** a "📱 Mở trên máy tính bảng" button. In LAN mode it opens a panel with
a big QR code for the primary URL (others listed as text) + 3 kid-simple steps. In local
mode the panel explains: "Hãy đóng cửa sổ này và mở bằng play-tablet.bat". QR rendered
offline by a vendored MIT library (e.g. `qrcode-generator` from cdnjs/npm, exact version,
copied with its LICENSE into `vendor/`), no CDN at runtime.

**Tablet experience:**
- `manifest.webmanifest` (name, icons generated with Pillow, `display: fullscreen`/
  `standalone`, landscape) + `apple-mobile-web-app-capable` meta, so "Add to Home Screen"
  opens full-screen. (No service worker: plain http on a LAN IP is not a secure context.)
- Fullscreen button where the Fullscreen API exists; portrait hint "Xoay ngang máy để xem
  to hơn" (non-blocking); controls ≥ 48 px touch targets; no hover-only affordances;
  no accidental text selection / double-tap zoom on the stage (`touch-action: manipulation`).
- Audio on iOS/Android: one reused `<audio>` element unlocked on the first tap (play a
  silent clip / resume AudioContext inside the gesture); later beats reuse it.
- Safari gaps: `ctx.filter` (blur) may be missing on older iPadOS → feature-detect and
  degrade (skip blur / pre-blurred layers), `roundRect` polyfill, no OffscreenCanvas
  dependency without fallback.
- **Adaptive quality** (`js/core/quality.js`): measure frame times; levels
  `high` (backing-store cap 2× / 2560 px), `medium` (1.25× / 1920 px), `low` (1× / 1280 px,
  grain off, particle counts × 0.6 inside `g.fx`). Auto-steps down after ~2 s of slow
  frames (avg > 22 ms), never up-and-down flapping. `g.quality` (1 / 0.75 / 0.5) is exposed
  for scenes that want to thin their own loops. Settings: "Chất lượng hình: Tự động /
  Cao / Tiết kiệm" (localStorage, try/catch). Default Tự động.

## 2. Review minors folded into this iteration

Engine/tools (owner: platform task): m1 pre-bake each beat's first frame during "Đang tải…",
m3 cap sprite caches (LRU ~64) + quantise mixed colours, m5 clear safety timer, m6 mute
cancels speech, m7 TDZ buttons during loading, m8 clear subtitle at end, m13 retry mp3
HEAD once, m14 kill Edge process tree + robust profile cleanup, m15 home fits 1280×720 +
timeline scroll affordance (edge fades/arrows, wheel→horizontal, swipe on touch).
Content (owner: narration task): m9 c05s04 b2 `say` respelling, m10 c01s02 b1 wording,
m11 c05s01 b3 "có lẽ". Scenes (owner: final fix task): m2 particle budget c01s05 b5 /
c01s04 b3, m4 brachiosaurus meta + drop override, m12 Jurassic flyers → generic pterosaur
silhouettes, m16 puddle + Archaeopteryx slab + thumbnail micro-text, c05s04 b5 label
"bạn nhỏ ≈ 1,2 m" under the subtitle band, c01s02 b4 angular "bat-wing" gas filaments →
soft wispy filaments. (All done in P9, see HANDOFF 2026-10-12 evening.)

## 3. Storyboard — chapters 2, 3, 4 (beat ids fixed)

Same narration rules as the base spec §6 (audience is a young child: keep sentences short and concrete;
compare sizes with things a young child knows). Hedge words where science is uncertain:
"các nhà khoa học cho rằng…", "có thể…". Counts: c02 = [4,4,4,4,4], c03 = [4,4,4,4,5],
c04 = [4,4,4,5] → 58 beats.

### Chapter 2 — Mặt Trời & Trái Đất (c02)

**c02s01 Mặt Trời ra đời** (4,6 tỷ năm trước) · ambient `hum`
- b1 A cold dark cloud of gas and star-dust (left by older stars — callback to chapter 1)
  drifts quietly.
- b2 A shock wave (maybe from a nearby supernova — "có thể") squeezes the cloud; it starts
  to collapse and turn.
- b3 Spinning faster it flattens into a glowing disk; the centre gets hotter and brighter.
- b4 The centre ignites: our Sun is born (flash, rays); its wind blows away leftover gas.
  Fact: the Sun holds almost all (99,8 %) of the Solar System's mass.

**c02s02 Các hành tinh ra đời**
- b1 In the disk, dust grains stick together → pebbles → rocks (close-up, stop-motion).
- b2 Rocks collide and merge into bigger and bigger bodies (planet embryos).
- b3 Near the hot Sun only rock and metal survive → small rocky planets; far away ice and gas
  gather → giants (frost line drawn as a soft boundary). Optional real image: ALMA's
  HL Tauri disk (ESO, CC BY 4.0) as "a real planet nursery".
- b4 Family portrait: the 8 planets in order with labels; Jupiter could hold ~1.300 Earths.

**c02s03 Va chạm tạo Mặt Trăng** (~4,5 tỷ năm trước)
- b1 Young glowing Earth; a Mars-sized planet (Theia) approaches.
- b2 Giant impact (scientists' leading idea): flash, molten spray into space, shake, `boom`.
- b3 The debris forms a glowing ring around Earth.
- b4 The ring clumps into the Moon — then much closer and huge in the sky; it still drifts
  away ~3,8 cm a year (about as fast as fingernails grow).

**c02s04 Trái Đất lửa** (4,5–4 tỷ năm trước) · ambient `fire`
- b1 Surface = magma ocean, volcanoes everywhere, air without oxygen — no one could breathe.
- b2 Meteorites keep raining down (impact flashes, craters).
- b3 Cut-away Earth: heavy iron sinks to form the core, lighter rock floats → layers
  (crust, mantle, core) labelled; the iron core later makes a magnetic shield.
- b4 Surface cools into a thin dark crust like skin on cooling soup; volcanoes puff steam
  and gases (the first air).

**c02s05 Mưa thành đại dương**
- b1 Steam rises and gathers into thick dark clouds as Earth cools.
- b2 Rain falls for a very, very long time (lightning, rain streaks, `wind`).
- b3 Water fills the low places → first oceans; some water may have come from icy
  asteroids/comets (a few icy rocks streak in).
- b4 Blue planet from space (reuse `c01/earth` photo); oceans cover ~71 % of Earth today;
  the ocean will become the cradle of life → teaser chapter 3.

### Chapter 3 — Sự sống đầu tiên (c03)

**c03s01 Miệng phun dưới đáy biển** (~4 tỷ năm trước) · ambient `water`
- b1 Deep, dark ocean floor; black smokers puff hot mineral water (real black-smoker photo
  if available, else drawn).
- b2 Chemicals mix in tiny rock pores; small molecules link into longer chains
  ("một giả thuyết của các nhà khoa học").
- b3 A molecule that can copy itself gets wrapped in a soap-bubble-like skin → the first
  cell (glowing membrane).
- b4 The first living cells — far too small to see — split in two, again and again
  (stop-motion division). How life began is still a mystery scientists study.

**c03s02 Vi khuẩn lam tạo ra ô-xy** (~2,7–2,4 tỷ năm trước)
- b1 In sunny shallow seas, cyanobacteria use sunlight to make food and bubble out oxygen
  (bubbles rising, sun shafts).
- b2 They build layered rock mounds — stromatolites; real photo of living stromatolites
  (Shark Bay, Australia) — "vẫn còn sống đến hôm nay!".
- b3 Oxygen meets iron in seawater → rust sinks → red-striped rocks (banded iron; photo if
  available).
- b4 Great Oxidation: oxygen fills the air; later a high ozone layer forms a shield against
  harsh sunlight.

**c03s03 Trái Đất quả cầu tuyết** (~700 triệu năm trước) · ambient `wind`
- b1 Earth grows colder; ice spreads from the poles (globe view).
- b2 Ice covers almost the whole planet — a giant snowball (scientists think).
- b3 Life hangs on in pockets: under thin ice, near volcanoes and hot vents.
- b4 Volcanoes keep breathing out warm gases for millions of years → the great thaw;
  oceans return.

**c03s04 Sinh vật đa bào** (~600–540 triệu năm trước) · ambient `water`
- b1 Cells start living together and share jobs — the first many-celled living things.
- b2 Ediacaran sea floor: strange soft creatures — Dickinsonia (flat oval like a bath mat),
  Charnia (like a fern leaf), Spriggina.
- b3 They probably had no eyes, legs or mouths we know of; they lay on microbial mats.
- b4 We know them from imprints in rock (fossil photo of Dickinsonia if available).

**c03s05 Bùng nổ kỷ Cambri** (~538 triệu năm trước) · ambient `water`
- b1 In a geologically short time many new animals appear: eyes, shells, legs.
- b2 Trilobites crawl over the sea floor with eyes made of crystal (calcite).
- b3 Anomalocaris, the giant hunter (nearly 1 m), grabs prey with spiny front arms, swims
  with side flaps (child-safe: chase, no gore).
- b4 Weird ones: Hallucigenia (scientists first drew it upside down!) and Opabinia
  (5 eyes, a long nozzle).
- b5 Pikaia — a tiny ribbon-like swimmer with a stiff rod along its back, one of the early
  relatives of animals with backbones — of fish, dinosaurs… and us → teaser chapter 4.

### Chapter 4 — Lên đất liền (c04)

**c04s01 Cá có hàm** ("thời đại của cá", ~420–360 triệu năm trước) · ambient `water`
- b1 The first fish had no jaws — just a round mouth (jawless fish, e.g. Cephalaspis /
  Arandaspis).
- b2 Jaws appear (bones near the gills become jaws) → fish can bite (stop-motion strip).
- b3 Dunkleosteus: armoured giant with bony blade-plates instead of teeth, about the length
  of a car (child-safe snap at a fish shoal).
- b4 Sharks swim these seas too — "Em có biết không? Cá mập xuất hiện trước cả cây cối!".

**c04s02 Cá bò lên bờ** (~375 triệu năm trước)
- b1 Shores are already green with mosses and small plants; millipedes and early insects
  live on land.
- b2 Shallow warm swamps; lobe-finned fish with strong, bony fins.
- b3 Tiktaalik: a fish with a neck, lungs and arm-like fins props itself up in the shallows.
- b4 Stop-motion strip fin → leg: Tiktaalik → Acanthostega/Ichthyostega, the first
  four-legged animals (still at home in water).

**c04s03 Rừng than đá** (kỷ Than đá, ~359–299 triệu năm trước) · ambient `wind`
- b1 Steamy swamp forests of giant club-moss trees (Lepidodendron, trunks with diamond
  scale patterns, ~30 m), horsetails and ferns.
- b2 More oxygen than today → giant insects: Meganeura, a dragonfly with wings ~70 cm
  across — as wide as a flying pigeon's wings (≈ 65–70 cm), about half a young child's arm span.
- b3 Arthropleura, a millipede longer than a grown-up is tall (~2 m+).
- b4 Fallen trees pile up, get buried and squeezed for millions of years → coal (layers
  animation) — that is where coal comes from.

**c04s04 Đại tuyệt chủng kỷ Permi** (252 triệu năm trước) · ambient `wind`
- b1 Permian world, drier; Dimetrodon with its back sail — NOT a dinosaur, closer to the
  ancestors of mammals.
- b2 Siberian Traps: gigantic volcanic eruptions pour out lava for a very long time.
- b3 Gases heat the planet; seas grow hot, sour and short of oxygen (colour shift, dying reef).
- b4 The worst extinction ever: about 9 out of 10 sea species vanish (silhouettes fade).
- b5 Survivors like Lystrosaurus (pig-sized, two tusks, plant-eater) spread everywhere —
  and soon the first dinosaurs will appear → link to chapter 5.

Fact guard-rails: Sun 4,6 tỷ năm, 99,8 % mass; Moon from a giant impact is the leading
hypothesis; Moon recedes ~3,8 cm/yr; oceans ~71 %; origin of life unknown (vents = one
hypothesis); Great Oxidation ~2,4 tỷ năm; Snowball Earth ~720–635 triệu năm; Cambrian
~538 triệu năm; sharks older than trees; Tiktaalik ~375 triệu năm; Meganeura ~70 cm
wingspan; Dimetrodon is not a dinosaur; Permian extinction 252 triệu năm, ~90 % of marine
species.

## 4. Images for chapters 2–4 (same licence rules as base §3.5)

- c02: `sun` (SDO, PD), `jupiter`, `saturn`, `moon`, `mars` (NASA PD); optional
  `hl_tauri` (ALMA/ESO CC BY 4.0). Planets may also be drawn in code; photos make the
  "family portrait" real. Earth: reuse `c01/earth`.
- c03: `black_smoker` (NOAA/USGS PD), `stromatolites` (Shark Bay photo), `banded_iron`
  (photo), `dickinsonia_fossil` (photo) + cut-outs `dickinsonia`, `charnia`, `spriggina`,
  `trilobite`, `anomalocaris`, `hallucigenia`, `opabinia`, `pikaia`.
- c04: cut-outs `jawless_fish` (Cephalaspis/Arandaspis), `dunkleosteus`, `shark`
  (Cladoselache or similar Devonian shark), `eusthenopteron`, `tiktaalik`,
  `acanthostega` (or ichthyostega), `meganeura`, `arthropleura`, `dimetrodon`,
  `lystrosaurus`; optional `lepidodendron` (else drawn).
Missing → the scene draws a silhouette; report it.

## 5. Reusable animation-style skill

User request: save this animation style for future projects. Deliver a personal skill at
`D:/Users/thaidv/.claude/skills/canvas-doc-animation/` (`SKILL.md` + `references/`), distilled
from the real code, spec and review: the look (§5 base spec + what worked in c01/c05),
the deterministic `render(g, b, t)` beat model, the `g` API essentials, cut-out puppets
(strip-bend), synthesised SFX, edge-tts narration with `say`, licence-safe image pipeline,
headless-Edge QA (smoke + stills + "look at every PNG"), the parallel-agent build recipe
(file ownership, phases, models), and pitfalls learned (ASCII .bat, narration longer than
animation, layer pre-baking, cache growth, Safari gaps). It must point to this project as
the reference implementation (paths) and explain how to bootstrap a new project from it.
