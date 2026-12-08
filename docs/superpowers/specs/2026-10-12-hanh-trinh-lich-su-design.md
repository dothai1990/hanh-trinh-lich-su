# Hành Trình Lịch Sử — Design spec (2026-10-12)

Status: APPROVED by user 2026-10-12 (graphics route A + free images; 11-chapter framework).
This file is the single contract every build agent follows. If code and this spec disagree,
fix the code or update this spec in the same change — never leave them drifting.

## 1. Goal & scope

A local, offline web app that teaches a child "Big History" (Big Bang → today) as
11 big chapters / ~53 small chapters ("scenes"). Each scene is a short film the child
advances by clicking: every click plays one **beat** = a stop-motion-style animation +
full Vietnamese narration (voice + subtitles).

**This iteration builds:** the template (engine, UI shell, launcher, tools, tests, docs)
+ **Chapter 1 "Vũ trụ ra đời"** (5 scenes) + **Chapter 5 "Thời khủng long"** (6 scenes).
The other 9 chapters appear on the home timeline as "Sắp ra mắt" (locked).

**Graphics route A (user decision 2026-10-12):** semi-realistic, drawn in code (Canvas 2D):
cosmos, light, particles, landscapes, effects. Creatures and people come from
**free-licensed images** (Wikimedia Commons, NASA/ESA) cut out and animated as puppets in
code; where no good image exists, draw a silhouette. Look: "Discovery documentary at
night" — dark cinematic palette, additive glow, film grain, vignette, slow camera drift.

**Assumptions (not yet confirmed by the user — easy to change later):** child age 6–10;
played on a PC/laptop in Edge or Chrome; must also work on a tablet (touch).

**Non-goals now:** AI-generated images/video, 3D/WebGL, accounts, online features, quizzes.

## 2. Architecture

- Static HTML + CSS + ES modules, **Canvas 2D**, WebAudio. No npm, no build step, no CDN,
  no network at runtime (Node is not installed on this machine).
- Python 3.10 stdlib server (`serve.py`) — ES modules refuse `file://`.
- Build-time Python tools only (never at runtime): `edge-tts` (installed) for narration
  mp3, Pillow + numpy (installed) for image cut-outs, urllib for Wikimedia Commons.
- QA: headless Edge (`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`)
  for `--dump-dom` smoke checks and `--screenshot` frame grabs. Verified working.

```
hanh-trinh-lich-su/
  play.bat  serve.py              launcher (closes its own old server first)
  index.html                      app shell (single page, hash router)
  css/app.css
  js/
    main.js                       boot, router, debug/check modes
    core/  stage.js player.js narrator.js sfx.js assets.js rng.js anim.js check.js store.js
    fx/    particles.js glow.js space.js creature.js text.js camera.js overlay.js
    ui/    home.js chapter.js scene.js credits.js
    content/chapters.js           chapter registry (11 chapters, scene ids)
  scenes/
    c01/ s01.js … s05.js  (+ optional _lib.js for chapter-local helpers)
    c05/ s01.js … s06.js  (+ optional _lib.js)
    _demo/ s01.js                 engine self-test scene (not listed on home)
  content/narration/ c01.json c05.json
  assets/
    img/c01/ img/c05/ (+ meta.json each)   img/_test/ (engine placeholder)
    img/_src/                     downloaded originals (not loaded by the app)
    audio/narration/<sceneId>-<beatId>.mp3 + manifest.json
    credits.json
  tools/  make_voice.py fetch_images.py cutout.py smoke.py shots.py
  tests/  test_*.py (unittest, stdlib)
  docs/   superpowers/specs, plans, decisions/, MAINTAINERS.md, OPERATIONS.md, HANDOFF.md
  AGENTS.md  README.md (Vietnamese family guide)
```

## 3. Contracts

### 3.1 Scene module (`scenes/cXX/sYY.js`)

```js
export default {
  id: 'c05s04',                       // = narration scene id = registry id
  images: { trex: 'c05/trex', trike: 'c05/triceratops' }, // key -> asset id (see 3.5)
  ambient: { name: 'wind', vol: 0.25 },                    // optional looping sfx while open
  style: { grain: true, vignette: true },                  // optional overlay defaults (both true)
  beats: [                            // length MUST equal narration beats of this scene
    { id: 'b1', duration: 7,          // animation length in seconds (6–12 typical)
      hint: 'Bấm vào mặt đất!',        // short call-to-action shown before this beat
      hotspot: { x: 1200, y: 760 },   // where the pulsing "tap here" ring sits (logical px)
      sfx: [{ at: 0.4, name: 'thud', opts: { vol: 0.8 } }] },
  ],
  init(S, g) {},                      // optional, deterministic precompute into S
  render(g, b, t, S) {},              // REQUIRED, pure — draws one frame
};
```

`render(g, b, t, S)` semantics:
- `b = -1` → establishing/intro frame before the first click; `t` = seconds since open.
  It must look inviting (something moving softly) and leave room for the hotspot.
- `b = k` (0-based) → beat k playing or held; `t ≥ 0` = seconds since beat k started.
  `t` may exceed `duration` (holding while narration finishes / waiting for the next
  click): clamp tweens and keep idle loops alive. The frame at any `t` must be correct.
- Each beat's frame shows the whole composition (a beat continues the story of the
  previous one; draw earlier elements in their end state).
- **Pure & deterministic:** same `(b, t)` → same picture. No `Math.random` (use
  `g.rng(seed)`), no `Date`, no audio, no DOM, no mutation of `S` outside `init`
  (lazy caches through `g.layer` are fine).
- Draw in **logical 1920×1080** coordinates. The engine clears to black first and draws
  grain/vignette after `render` (per `style`). Subtitles/UI are HTML, not canvas.

### 3.2 Render API `g` (implemented in `js/core` + `js/fx`)

| Member | Meaning |
|---|---|
| `g.ctx`, `g.W` (1920), `g.H` (1080) | context already scaled to logical coords |
| `g.time` | scene clock: `b<0 ? t : sum(durations before b) + t` (for ambient loops) |
| `g.rng(seed)` | seeded PRNG (mulberry32; seed int or string) → `() => [0,1)` |
| `g.ease.<name>` | linear, inQuad, outQuad, inOutQuad, inCubic, outCubic, inOutCubic, outBack, outElastic, inExpo, outExpo, inOutSine |
| `g.p(t, t0, t1, ease='inOutCubic')` | clamped progress 0..1 of `t` between `t0` and `t1` |
| `g.lerp(a,b,p)`, `g.clamp(x,a,b)`, `g.mix(c1,c2,p)` | math; `mix` takes `'#rrggbb'` or `[r,g,b]`, returns css `rgb()` |
| `g.stepped(t, fps=12)` | quantise time for a stop-motion feel |
| `g.wave(t, hz, phase=0)` | `sin(2π·hz·t+phase)` |
| `g.camera({x,y,zoom,rot}, fn)` | draw `fn()` through a camera centred on (x,y) |
| `g.shake(t, t0, dur, amp, seed)` | decaying `{x,y}` offset for screen shake |
| `g.img(key)`, `g.meta(key)` | preloaded image / its meta (3.5); throws if key unknown |
| `g.layer(key, w, h, drawFn)` | cached offscreen canvas built once per scene (`drawFn(ctx)` deterministic) |
| `g.fx.starfield(o)` | `{seed,count,t,depth,twinkle,alpha,drift:{x,y},color}` |
| `g.fx.particles(o)` | analytic burst/emitter: `{seed,count,t,origin:{x,y},speed:[a,b],angle:[a,b],life:[a,b],size:[a,b],colors:[],gravity,drag,blend:'lighter',loop:false,emitOver:0}` — positions computed from `t`, no stored state |
| `g.fx.glow(x,y,r,color,alpha)` | additive radial glow |
| `g.fx.flash(alpha,color)` | full-screen flash |
| `g.fx.shockwave(x,y,p,maxR,color,width)` | expanding ring, `p` 0..1 |
| `g.fx.rays(x,y,o)` | light rays `{count,length,alpha,t,color,spread}` |
| `g.fx.nebula(seed,o)` | cached cloudy-noise canvas `{w,h,colors,scale,density}` → draw it yourself |
| `g.fx.fall(o)` | falling dust/ash/snow/rain `{seed,count,t,kind,alpha,wind}` |
| `g.fx.fog(alpha,color)`, `g.fx.vignette(s)`, `g.fx.grain(t,amount)`, `g.fx.lensFlare(x,y,alpha)` | |
| `g.creature(key, o)` | puppet draw of a cut-out (see 3.6) |
| `g.text.era(label, p)` | Discovery-style lower-third (e.g. "13,8 tỷ năm trước"), fades with `p` |
| `g.text.label(text, x, y, o)` | in-scene label ("Hydro", "Pangea") `{size,color,alpha,align}` |
| `g.text.factCard(title, lines, p, o)` | infographic card that slides in with `p` |

Chapter-local helpers (terrain, ferns, planets, …) go in `scenes/cXX/_lib.js`. Promote to
`js/fx/` only when a second chapter needs them.

### 3.3 Narration (`content/narration/cXX.json`) — single source of truth for words

```json
{
  "chapter": "c05", "title": "Thời khủng long", "era": "252–66 triệu năm trước",
  "voice": "vi-VN-HoaiMyNeural", "rate": "-8%",
  "scenes": [
    { "id": "c05s04", "title": "Bạo chúa T-rex", "era": "68 triệu năm trước",
      "beats": [
        { "id": "b1", "text": "Subtitle text with digits 12 m…",
          "say": "optional TTS override with numbers in words (mười hai mét…)" }
      ] }
  ]
}
```
Scene titles/eras shown in the UI come from here (the registry holds ids only).

### 3.4 Narration audio

`tools/make_voice.py` → `assets/audio/narration/<sceneId>-<beatId>.mp3` using `say`
(else `text`), voice/rate from the JSON. `manifest.json`:
`{ "<sceneId>-<beatId>": { "file": "...mp3", "duration": 12.3, "hash": "<sha1 of voice|rate|say>" } }`.
Re-running skips beats whose hash is unchanged. Duration = bytes·8/48000 (edge-tts default
24 kHz 48 kbit/s mono mp3) unless measured better.

Runtime narrator fallback chain: mp3 in manifest → Web Speech API `vi-VN` voice
(prefer names containing "HoaiMy", "NamMinh", "Microsoft", "Google") → silent timer
(`chars / 14` seconds). Subtitles always shown (toggle), advanced sentence by sentence in
proportion to character count over the audio duration.

### 3.5 Image assets

- `assets/img/<chapter>/<name>.png` — transparent cut-out, trimmed, long side ≤ 1400 px.
  Photos used whole (e.g. Hubble Ultra Deep Field): `.jpg`, long side ≤ 2400 px.
- Asset id = `'<chapter>/<name>'`; meta lives in `assets/img/<chapter>/meta.json`:

```json
{ "trex": { "file": "trex.png", "w": 1400, "h": 620, "kind": "dinosaur",
            "facing": "right", "ground": 0.97,
            "tail": [0.0, 0.33], "head": [0.80, 1.0], "mouth": [0.97, 0.30],
            "realLengthM": 12, "credit": "c05/trex" } }
```
`kind`: dinosaur | pterosaur | marine | bird | mammal | human | photo. `ground` = normalised
y of the feet line. `tail`/`head` = normalised x-ranges (null if none) used for bending.
`mouth` = normalised point (roar breath / bite origin).
- `assets/credits.json` — array of `{ id, title, author, license, licenseUrl, source, changes }`.
- **Allowed licenses only:** Public Domain, CC0, CC BY, CC BY-SA (any version). Never NC,
  ND (we modify by cutting out), "fair use", or unknown. Every shipped image has a credit.
- The user asked for "free images from Google": Google's Creative-Commons filter mostly
  lands on Wikimedia Commons; we query Commons directly (API gives author + license).

### 3.6 `g.creature(key, o)` puppet

Options: `x, y` (ground contact point, bottom-centre, logical px), `height` or `length`
(px; one of them), `facing` ('left'|'right', flips relative to meta), `t`, `alpha`,
`silhouette` (0..1 blend to flat dark), `tint` (css color, multiply-ish), `breathe` (amp,
default 0.008), `bob` `{amp,hz}`, `walk` `{hz,amp}` (bounce + slight tilt),
`tail` `{amp,hz}` (strip-bend wave across meta.tail), `head` `{lift,shake,hz}` (strip-bend
of meta.head: lift = upward bend for roar, shake = jitter), `flap` `{p}` (wing squash for
flyers), `blur` (px). Implementation: draw the image in ~24–48 vertical strips, offsetting/
rotating strips in the tail/head ranges along a sine — cheap, no WebGL.

### 3.7 SFX (`js/core/sfx.js`, synthesised with WebAudio — no files)

`boom` (big explosion), `rumble` (`dur`), `whoosh`, `sparkle`, `chime`, `pop` (star
ignites), `hum` (cosmic drone, `dur`), `thud` (footstep), `roar` (`size`: small|big),
`screech` (flyer call), `chirp` (small bird), `splash`, `water` (underwater ambience,
`dur`), `wind` (`dur`), `fire` (crackle, `dur`), `impact`. Common opts: `vol` 0..1,
`pitch` (multiplier), `dur` (s). Unknown name → console warning, no throw. AudioContext is
unlocked on the first user gesture (the home "Bắt đầu" button).

### 3.8 Chapter registry (`js/content/chapters.js`)

```js
export const CHAPTERS = [
  { id: 'c01', no: 1, title: 'Vũ trụ ra đời', era: '13,8 tỷ năm trước', enabled: true,
    scenes: ['c01s01','c01s02','c01s03','c01s04','c01s05'] },
  { id: 'c02', no: 2, title: 'Mặt Trời & Trái Đất', era: '4,6 tỷ năm trước', enabled: false, scenes: [] },
  { id: 'c03', no: 3, title: 'Sự sống đầu tiên', era: '4 tỷ năm trước', enabled: false, scenes: [] },
  { id: 'c04', no: 4, title: 'Lên đất liền', era: '500 triệu năm trước', enabled: false, scenes: [] },
  { id: 'c05', no: 5, title: 'Thời khủng long', era: '252–66 triệu năm trước', enabled: true,
    scenes: ['c05s01','c05s02','c05s03','c05s04','c05s05','c05s06'] },
  { id: 'c06', no: 6, title: 'Thú có vú lên ngôi', era: '66 triệu năm trước', enabled: false, scenes: [] },
  { id: 'c07', no: 7, title: 'Tổ tiên loài người', era: '7 triệu năm trước', enabled: false, scenes: [] },
  { id: 'c08', no: 8, title: 'Văn minh cổ đại', era: '12.000 năm trước', enabled: false, scenes: [] },
  { id: 'c09', no: 9, title: 'Việt Nam dựng nước & giữ nước', era: '2.700 năm trước', enabled: false, scenes: [] },
  { id: 'c10', no: 10, title: 'Thế giới trung – cận đại', era: '1.500 năm trước', enabled: false, scenes: [] },
  { id: 'c11', no: 11, title: 'Thế giới hiện đại', era: '200 năm trước', enabled: false, scenes: [] },
];
```

### 3.9 URLs

- `#/` home · `#/c/c05` chapter · `#/s/c05s04` scene · `#/credits`.
- Still frame (screenshots): `?scene=c05s04&beat=2&t=3.5&still=1&ui=0` — renders exactly
  that frame once (beat index 0-based, `-1` = intro), no audio, `ui=0` hides chrome but
  keeps the subtitle band if `subs=1`. Sets `document.title = 'STILL READY'` when drawn.
- Smoke check: `?check=all` (or `?check=c05s04`) — for every enabled scene: load module,
  assert beats length == narration beats and ids match, load all images (missing = error),
  run `init`, render at b ∈ {-1..n-1} × t ∈ {0, d/2, d, d+3} on an offscreen 1920×1080
  canvas, catch exceptions, warn on an all-black frame, warn if an mp3 is missing.
  Writes JSON `{ok, scenes:[{id, errors:[], warnings:[]}], totals}` into
  `<pre id="check-result">` and sets `document.title` to `CHECK PASS` / `CHECK FAIL`.

## 4. Player behaviour

1. Scene opens → `render(-1, t)` loops; a pulsing ring at `beats[0].hotspot` with the hint.
2. Click/tap anywhere on the stage (or press Space/Enter/→) → beat k starts: animation
   clock from 0, sfx cues fire at `at`, narration starts after 0.3 s.
3. Beat is **done** when `t ≥ duration` AND narration ended. Clicks while playing are
   ignored (a small sparkle feedback is fine). The "Tiếp ▶" button skips immediately.
4. Done → show the next beat's hotspot + hint. With "Tự chạy" on, advance after 1.5 s.
5. After the last beat → end card: "Hoàn thành: <title> ⭐", buttons Xem lại / Chương nhỏ
   tiếp theo ▶ / Về chương. Progress saved in localStorage key `htls.progress.v1`
   (`{ "<sceneId>": { "done": true } }`), every access wrapped in try/catch.
6. Controls (HTML, big touch targets): ← về chương, ⟲ xem lại nhịp, ◀ nhịp trước,
   Tiếp ▶, 🔊/🔇, CC (phụ đề), Tự chạy. Keyboard: Space/Enter/→ next, ← previous, R replay,
   M mute, Esc back. Stage is 16:9 letterboxed, crisp on HiDPI (cap backing store 2×,
   max 2560 px wide).

Screens: **Home** (animated starfield, title "Hành Trình Lịch Sử", subtitle "Từ Vụ Nổ Lớn
đến hôm nay", big "Bắt đầu" button that unlocks audio, horizontal timeline of 11 chapter
cards with era, locked ones greyed "Sắp ra mắt", link "Nguồn ảnh & âm thanh").
**Chapter** (scene cards with a live thumbnail rendered from `render(-1, 1)`, ⭐ when done).
**Scene** (above). **Credits** (from `assets/credits.json`). All UI text Vietnamese.

## 5. Visual style guide

- Palette: deep blacks/navy, warm highlights (amber, orange), cosmic cyan/magenta accents;
  dinosaur era: hazy golden light, greens/ochres, dusty air.
- Always some life on screen: slow camera drift (±2 %/10 s), twinkle, dust motes, breathing.
- Big moments: white flash → bloom glow → shockwave → screen shake (≤ 0.6 s, ≤ 18 px).
- Stop-motion feel: use `g.stepped(t, 10–12)` for creature motion and morph sequences;
  keep cosmic effects smooth.
- Text on canvas only for era lower-thirds, labels and fact cards — big, high-contrast,
  Vietnamese with diacritics (font stack: "Segoe UI", system-ui, sans-serif).
- Child-safe: dramatic, never gory. Predators threaten, roar, chase; no blood, no wounds.
- 60 fps target on a laptop: ≤ ~2,500 particles per frame; cache static layers via `g.layer`.

## 6. Storyboard (beat ids are fixed — narration and scene files must match exactly)

Narration rules: Vietnamese for a 6–10-year-old; warm storyteller voice that talks to
"em"; short sentences (≤ 20 words); 2–4 sentences, ~25–60 words per beat; one
"Em có biết không?" wow-fact per scene; numbers in `text` as digits, in `say` as words.

### Chapter 1 — Vũ trụ ra đời (c01)

**c01s01 Vụ nổ lớn** (13,8 tỷ năm trước) · ambient `hum`
- b1 (7 s) Total darkness; a tiny, impossibly hot point of light pulses. Narration: before
  everything there was no space, no time; all of the universe squeezed into a dot smaller
  than a grain of sand. hint "Bấm vào chấm sáng nhỏ".
- b2 (8 s) BANG: white flash, sphere of energy expands to fill the screen, shake, `boom`.
  Not an explosion *in* space — space itself stretched out, incredibly fast (inflation).
- b3 (8 s) Cosmic "soup of fire": dense chaotic particles (quarks, electrons) colliding,
  white-gold, `rumble`. Hotter than anything today.
- b4 (8 s) Expansion cools it: colours shift white → orange → deep red, particles drift
  apart (grid lines stretching). The universe is still expanding today.

**c01s02 Hạt và nguyên tử đầu tiên** (vài phút → 380.000 năm)
- b1 (8 s) First minutes: protons and neutrons stick together → nuclei of hydrogen and
  helium (labelled pairs snapping together, `pop`).
- b2 (8 s) 380,000 years: electrons get caught → first atoms; the glowing fog clears and
  light escapes for the first time (fog lifts, rays, `chime`).
- b3 (8 s) That first light still reaches us as a faint "echo" — mottled oval map of the
  cosmic microwave background drawn in code, labelled.
- b4 (8 s) The Dark Ages: no stars yet; dim hydrogen/helium clouds drifting in darkness.

**c01s03 Ngôi sao đầu tiên** (~100–200 triệu năm sau Big Bang)
- b1 (8 s) Gravity pulls gas together — clumps swirl and thicken.
- b2 (8 s) A clump collapses, its heart gets hotter and glows red → orange.
- b3 (8 s) Ignition! Nuclear fusion switches on: a huge blue-white first star flares
  (`pop` + `boom` small, rays, lens flare).
- b4 (9 s) Cosmic dawn: stars switch on one after another across the sky (`sparkle`).

**c01s04 Thiên hà**
- b1 (8 s) Stars gather into groups and swirl around each other.
- b2 (9 s) A spiral galaxy forms: bright core, sweeping arms (procedural spiral).
- b3 (9 s) Two galaxies meet and merge, trailing streams of stars (`whoosh`, `rumble`).
- b4 (9 s) Zoom out: countless galaxies — reveal the real Hubble Ultra Deep Field photo
  (if available). Hundreds of billions of galaxies, maybe more; our Milky Way is one.

**c01s05 Bụi sao làm nên chúng ta** (siêu tân tinh)
- b1 (8 s) Inside a star: a forge squeezing hydrogen → helium → carbon, oxygen (onion
  shells labelled).
- b2 (8 s) A big star grows old and swells into a red giant.
- b3 (8 s) The iron core collapses → SUPERNOVA, brighter than a whole galaxy for weeks
  (flash, shockwave, debris, `boom`). Optional: real Crab Nebula photo fades in after.
- b4 (8 s) Star-dust flies across space carrying carbon, oxygen, iron… and, from
  supernovae and colliding neutron stars, gold (coloured particle streams, labels).
- b5 (9 s) That dust later builds the Sun, Earth — and you: particles gather into a
  child silhouette beside a small Earth. "Em được làm từ bụi sao!" → hint to chapter 2.

### Chapter 5 — Thời khủng long (c05)

**c05s01 Những con khủng long đầu tiên** (kỷ Tam Điệp, ~230 triệu năm trước) · ambient `wind`
- b1 (8 s) Pangea: one supercontinent, hot dry deserts (stylised map, label "Pangea").
- b2 (8 s) A two-legged dinosaur (Herrerasaurus, ~4 m; not dog-sized) dashes across a dusty
  plain (`thud` small, dust puffs).
- b3 (8 s) Coelophysis hunt in quick packs — several run past, stop-motion stepped.
- b4 (8 s) Pangea starts to crack and drift apart → the Jurassic begins (map splits,
  `rumble`).

**c05s02 Những người khổng lồ kỷ Jura** (~150 triệu năm trước) · ambient `wind`
- b1 (8 s) Humid fern and cycad forest, conifers, misty layered parallax.
- b2 (9 s) Brachiosaurus raises its long neck to treetops; each step shakes the ground
  (`thud` big ×3, head lift).
- b3 (8 s) Stegosaurus with back plates swings its spiked tail (`whoosh`, tail wag).
- b4 (8 s) Allosaurus, the hunter, appears and roars (`roar` big, shake, birds/pterosaurs
  scatter as silhouettes).

**c05s03 Bầu trời và biển cả**
- b1 (8 s) Pteranodon glide over the sea — reptiles that fly, but NOT dinosaurs
  (`screech`, flap).
- b2 (8 s) Dive under water (blue light shafts, bubbles, `water`): Ichthyosaurs swim like
  dolphins.
- b3 (8 s) A long-necked plesiosaur (Elasmosaurus) paddles past.
- b4 (8 s) Mosasaurus, giant sea lizard, lunges at a fish shoal (`splash`), shoal
  scatters — again a marine reptile, not a dinosaur.

**c05s04 Bạo chúa T-rex** (kỷ Phấn Trắng, ~68 triệu năm trước) · ambient `wind`
- b1 (8 s) Late-Cretaceous plain, early flowers; a Triceratops herd browses low plants.
- b2 (8 s) Thud… thud… a puddle ripples, ground shakes — T-rex walks in (`thud` big ×4).
- b3 (7 s) T-rex roars: head lift + shake, screen shake, birds flee (`roar` big).
- b4 (8 s) Triceratops lowers its horns and stands firm; T-rex backs off (face-off, no
  contact injuries).
- b5 (9 s) Fact card: ~12 m long, teeth as big as bananas, strongest bite of any land
  animal known; size comparison with a bus and a child silhouette.

**c05s05 Khủng long hóa thành chim**
- b1 (8 s) Some small dinosaurs had feathers — real Velociraptor was turkey-sized and
  feathered, not like the movies (feathered raptor/Microraptor).
- b2 (8 s) Archaeopteryx: teeth, clawed wings, long bony tail, yet feathers and wings.
- b3 (9 s) Stop-motion evolution strip: small feathered dinosaur → Archaeopteryx →
  modern bird, frames stepping with flashes (`chime`).
- b4 (8 s) Birds ARE living dinosaurs — the chicken in the yard is a cousin of T-rex!
  (chicken/bird cut-out next to a T-rex silhouette, `chirp`).

**c05s06 Thiên thạch và cuộc đại tuyệt chủng** (66 triệu năm trước) · ambient `wind`
- b1 (8 s) Peaceful evening; a strange bright dot grows in the sky (~10 km asteroid).
- b2 (8 s) It strikes the Yucatán (Mexico): blinding flash, shockwave, debris, `boom`,
  heavy shake.
- b3 (9 s) Fires, tsunamis, dust blots out the Sun; the sky darkens and cools for years
  (ash fall, `fire` then `wind`).
- b4 (8 s) About three quarters of all species vanish; the non-flying dinosaurs are gone
  (silhouettes fade to grey).
- b5 (9 s) Small furry mammals survived in burrows; one peeks out at a new dawn — their
  age begins (`chirp`, dawn light). Hint to chapter 6.

Fact guard-rails (must hold in narration): the Big Bang is the expansion of space, not an
explosion in space; galaxy count = "hàng trăm tỷ, có thể còn nhiều hơn"; heavy elements
from supernovae, much of the gold from neutron-star collisions; pterosaurs and marine
reptiles are not dinosaurs; birds are dinosaurs; T-rex ~12 m, ~8–9 t; Velociraptor
turkey-sized and feathered; Chicxulub asteroid ~10 km, Yucatán, ~66 million years ago;
~75 % of species went extinct.

## 7. Testing & QA

- `python -m unittest discover -s tests` — Python tools and launcher (stdlib only; no network
  in tests: fake the TTS/HTTP layers).
- `python tools/smoke.py` — starts `serve.py --no-browser` on a free port, runs headless
  Edge `--dump-dom` on `?check=all` (`--virtual-time-budget=30000`), prints the result,
  exit 0 only on `CHECK PASS`, always stops its server.
- `python tools/shots.py c05s04 [--beats all|0,2] [--times start,mid,end,hold]` →
  `.shots/<scene>_b<k>_t<sec>.png` (1280×720) for visual review (agents can view PNGs).
- Launcher tests prove: close-first runs before bind, and only processes whose command line
  contains this project's `serve.py` path are killed.

## 8. Launcher (`play.bat` → `serve.py`)

Close-first rule (user standing rule): before binding, read `.run/server.json`
(`{pid, port, script}`) and list python processes (PowerShell `Get-CimInstance
Win32_Process`) whose CommandLine contains this project's absolute `serve.py`; terminate
them (graceful `taskkill /PID`, then `/F`), never anything else. Then bind preferred port
**8735** (fallback: OS-chosen), write `.run/server.json`, open the browser (unless
`--no-browser`). MIME types include `.mp3 audio/mpeg`, `.webp`, `.json`, `.js` as
`text/javascript`. `Cache-Control: no-store`.

Tool mode: `python serve.py --no-browser --port 0 --tool` = no close-first and no
`.run/server.json` (so parallel smoke/screenshot runs never kill each other); prints
`SERVING http://127.0.0.1:<port>/` as its first stdout line so tools can read the port.
Only `play.bat` (launcher mode) closes old servers. Headless Edge runs from tools always
pass a fresh `--user-data-dir` temp folder (parallel runs otherwise fight over the profile)
and delete it afterwards.

## 9. Documentation deliverables (user standing rule: another agent must be able to maintain it)

`README.md` (Vietnamese, for the family: how to play), `AGENTS.md` (hard rules),
`docs/MAINTAINERS.md` (data flow, every module's role, contracts, invariants + the tests
that pin them, how to add a scene/chapter, common tasks), `docs/OPERATIONS.md` (run,
rebuild voices, fetch images, smoke, screenshots, troubleshooting),
`docs/decisions/ADR-0001-graphics-route.md`, `ADR-0002-deterministic-render.md`,
`ADR-0003-prebuilt-tts.md`, `docs/HANDOFF.md` (top entry with a "resume here" block).
Every JS/Python module starts with a docstring/header: role, inputs, outputs, invariants,
failure behaviour.

## 10. Standing rules for all agents

- Never run git add/commit/push (the project is not a git repo yet; the user commits).
- No network at runtime; no CDN links. Network only in build tools (edge-tts, Commons).
- Only touch the files your task owns (see the plan); report anything outside it instead.
- Do not delete files you did not create in this run.
