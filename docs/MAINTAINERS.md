# MAINTAINERS — how Hành Trình Lịch Sử works

Audience: an agent or developer who must extend or fix the project without the original conversation.
The contract is the [spec](superpowers/specs/2026-10-12-hanh-trinh-lich-su-design.md); this file explains how the real code realises it.
Iteration 2 (tablet over LAN, chapters 2-4) adds the [iteration-2 spec](superpowers/specs/2026-10-12-iter2-tablet-c02-c04-design.md) and
[ADR-0004](decisions/ADR-0004-lan-tablet.md); where they differ from the base spec, the iteration-2 spec wins.
Iteration 3 (explore scenes + collectible cards for chapters 1 and 5) adds the [iteration-3 spec](superpowers/specs/2026-10-12-iter3-explore-cards-design.md),
the [storyboard](superpowers/specs/2026-10-12-iter3-storyboard.md) (content contract) and [ADR-0005](decisions/ADR-0005-explore-and-cards.md); section 9 below is the map of that layer.
Rules are in [../AGENTS.md](../AGENTS.md); commands in [OPERATIONS.md](OPERATIONS.md); state in [HANDOFF.md](HANDOFF.md).

## 1. Data flow

```
content/narration/cXX.json ──tools/make_voice.py (edge-tts)──> assets/audio/narration/<scene>-<beat>.mp3 + manifest.json
        │  (text, say, titles, eras)                                      │ (file, duration, hash)
        └───────────────> js/core/loader.js <─────────────────────────────┘
                              │ bundle {mod, beats+text, images, manifest, S}
Wikimedia Commons ──tools/fetch_images.py──> assets/img/_src/*.{png,jpg}+.json
                              └─tools/cutout.py──> assets/img/<ch>/<name>.png|jpg + meta.json + assets/credits.json
                                                       │ g.img(key), g.meta(key), g.creature(key,o)
scenes/cXX/sYY.js ──(render(g,b,t,S))──> js/core/stage.js (drawFrame) ──> <canvas>
                              ▲                      ▲
                      js/core/player.js ── clock, sfx cues, narrator, hint/subtitle callbacks ──> js/ui/scene.js (HTML)
```

Iteration 3 data flow (explore + cards, details in section 9):
```
content/explore/cXX.json ──make_voice.py --explore──> assets/audio/narration/<exploreId>-<beat>.mp3 (same manifest.json)
content/cards/cards.json ──make_voice.py --cards────> assets/audio/cards/<cardId>.mp3 (+ manifest row "card-<id>", file "../cards/<id>.mp3")
scenes/cXX/sYY.js `explore:[...]` ──core/explore.js targetsFor──> player (done phase) ──core/targets.js──> rings; tap in ring -> #/s/<exploreId>
scenes/cXX/sYYx<n>.js (+ beat.reveal) ──ui/scene.js + ui/reveal.js──> cover, then the beat; beat finished ──core/cards.js unlocksFor/collect──> toast + htls.cards.v1
```

LAN path (tablet): `play.bat` -> `serve.py` (one mode, same server as the PC; dual-stack `::` with IPV6_V6ONLY=0, IPv4-only fallback; no access key since 2026-10-16) -> tablet opens `http://<PC-IPv4>:<port>/` or `http://[<PC-IPv6>]:<port>/` ->
allow-listed static files only. The PC home screen asks `GET /api/lan-info` (loopback only) for the two URLs and draws two QR codes
(`js/ui/tablet.js` + `vendor/qrcode-generator-2.0.4/`). Policy lives in `serve.py`; see ADR-0004.

Runtime path of one scene: `main.js` route `#/s/c05s04` -> `ui/scene.js` -> `loader.loadScene` (imports `scenes/c05/s04.js`, loads
`content/narration/c05.json`, the manifest and the images) -> `stage.makeG` builds `g` -> `Player` drives `drawFrame` at rAF
(plus a 50 ms timer so cues/narration advance in hidden tabs) and calls the narrator.
Build path: edit narration JSON -> `make_voice.py`; add image to `CHOSEN` -> `fetch_images.py --cutout`; both are build-time only.

## 2. Module map

### Entry and shell
- `index.html` — app shell, loads `js/main.js` and `css/app.css`; carries the tablet metas (`apple-mobile-web-app-capable`, manifest link, theme colour).
  `css/app.css` — all styles (dark cinematic theme, `--sw` stage-width variable, >= 48 px touch targets, `touch-action: manipulation`, hover only on devices that hover).
- `manifest.webmanifest` + `assets/icons/` (`make_icons.py` builds the 4 PNGs with Pillow) — Add to Home Screen: fullscreen/standalone, landscape.
- `js/main.js` — picks mode from the URL: `?check=`, `?scene=...&still=1` (both take `&quality=`), or the hash router (`#/`, `#/c/<id>`, `#/s/<id>`, `#/credits`, `#/tablet`); imports `core/compat.js` first; unlocks audio on the first gesture (`sfx.unlock` + `narrator.unlockNarration`); mounts one screen at a time, unmounts the previous one. A route generation counter guards the async mount: a screen whose mount finishes after a newer navigation is unmounted immediately (never becomes `current`); each `mountX(app, id, {stale})` receives `stale()` and must not touch the DOM / start loops/audio once it returns true (`mountScene` skips `player.start()`).
- `js/content/chapters.js` — registry `CHAPTERS` (11 chapters; c01-c05 enabled), `chapterById`, `nextSceneId`, `enabledSceneIds`.

### Core (`js/core/`)
- `rng.js` — mulberry32 seeded PRNG (`g.rng`), FNV-1a string seeds.
- `anim.js` — easing, `p`, `lerp`, `clamp`, `mix`, `stepped`, `wave`, `shake`, colour parsing.
- `canvas.js` — `makeCanvas`, `glowSprite` (cache keyed by the colour quantised to steps of 8, LRU capped at 64 sprites, `quantizeRgb`).
- `compat.js` — browser feature probes and polyfills for Safari/old Android: `CAPS = {filter, roundRect, fullscreen, touch, offscreen}` (also `g.caps`),
  `roundRect` polyfill, prefixed fullscreen helpers (`toggleFullscreen`, `isFullscreen`). Scenes must not assume `ctx.filter` (check `g.caps.filter`).
- `quality.js` — adaptive quality: levels `high` (2x / 2560 px, `g.quality` 1), `medium` (1.25x / 1920 px, 0.75), `low` (1x / 1280 px, 0.5, particles x0.6, grain off);
  user mode `auto|high|low` (settings key `quality`), URL override `?quality=`, `FrameGovernor` (auto mode: average frame > 22 ms over ~2 s -> one level down, never up,
  samples > 250 ms and hold windows ignored, learned level remembered in `htls.quality.v1`). `applyToG(g)` sets `g.quality` / `g.qualityLevel`;
  `stage.js` hands `thin = level.particles` to `particles`, `fall`, `starfield` (stable subset via `keep()`), skips grain on low and caps `fitCanvas`.
- `assets.js` — `loadMeta(dir)`, `loadAsset(id)`, `loadSceneImages(map)` (placeholder image on failure), `fetchJSON`.
- `loader.js` — `loadScene(id)` -> bundle (module + narration + manifest + images); content problems land in `bundle.errors/warnings`.
- `recap.js` — the engine "Tóm tắt" recap montage of a scene's last beat (`isRecapBeat`, `drawRecap`; section 10).
- `three3d.js` — three.js host for `mode: '3d'` scenes (`createThree`, `is3d`, `loadThree`, `drawNo3d`; section 10); three.js itself lives in `vendor/three/`.
- `stage.js` — builds `g`, `drawFrame` (clear -> render -> vignette -> grain), `ensureInit`, `fitCanvas` (16:9, DPR capped 2x, <= 2560 px).
- `player.js` — scene state machine (intro -> playing -> done -> end), sfx cues, narration start at 0.3 s, auto-advance 1.5 s; reports `onFrame(dt)` and `onBeatStart(k)` for the quality governor.
- `narrator.js` — mp3 -> Web Speech `vi-VN` -> silent timer; sentence-by-sentence subtitle timing. One shared `<audio>` element (`sharedAudio()`), unlocked with a silent clip
  inside the first gesture (`unlockNarration()`) so iOS/Android let later beats start from timers; mute cancels speech; the mp3 safety timer is cleared on fallback.
- `sfx.js` — 16 synthesised WebAudio sounds + ambience; AudioContext created only in `unlock()`, which also resumes it and plays a 1-sample buffer (iOS Safari).
- `store.js` — localStorage progress and settings, all in try/catch with in-memory fallback.
- `check.js` — smoke check page logic (`?check=`): main scenes, explore scenes (target windows, reveal fields, explore `cards`) and the cards data (`?check=cards`).
- `explore.js` — explore ids (`isExploreId`, `parentOf`, `chapterOf`), `loadExploreData(ch)`, `exploresOf(parentId)`, `targetsFor(mod, k, n)`, `hitTarget`, return path (`setReturn/getReturn/returnHash`, sessionStorage `htls.return.v1`).
- `targets.js` — draws the pulsing 🔍 rings over a painted frame (`drawTargets`); scenes never see targets.
- `cards.js` — `loadCards()`, `unlocksFor(cards, sceneId, beatId)`, `collect/isCollected/collected` (localStorage `htls.cards.v1`), `cardAudioKey`, `cardSpeech`; test params `?cardsfix=1`, `?unlockall=1`.

### FX (`js/fx/`, exposed through `g`)
- `camera.js` (`g.camera`, `g.drift`), `glow.js` (`glow`, `flash`, `shockwave`, `rays`, `lensFlare`), `space.js` (`starfield`, `nebula`),
  `particles.js` (analytic `particles`, `fall`), `overlay.js` (`fog`, `vignette`, `grain`), `creature.js` (`g.creature` strip-bend puppet), `text.js` (`era`, `label`, `factCard`).

### UI (`js/ui/`)
- `dom.js` (`h()` builder), `home.js` (animated start screen, timeline with arrows / edge fades / wheel-to-horizontal, footer with the tablet button, the quality button and credits), `chapter.js` (scene cards with live thumbnails from `render(-1, 1)`),
  `scene.js` (stage, hotspot, subtitles, controls incl. fullscreen, end card, portrait hint, still mode; pre-bakes every beat's first frame under "Đang tải…"; owns the `FrameGovernor`),
  `reveal.js` (scratch-to-reveal cover), `cards.js` (card book `#/cards` + detail `#/cards/<id>`), `cardart.js` (card visual + size comparison), `toast.js` (card toasts),
  `credits.js` (renders `assets/credits.json`), `tablet.js` (`isHostPC()`, `openTabletPanel()`: two-QR panel (IPv4 / IPv6) or a short "restart play.bat" message if lan-info fails, `renderQR()`).

### Scenes
- `scenes/c01/s01..s05.js` + `_lib.js` (backdrop, galaxy, gas swirl, blazing star). `scenes/c05/s01..s06.js` + `_lib.js` (landscapes, water, Pangea, props, `puppet()`).
- `scenes/c02/s01..s05.js` + `_lib.js` (space backdrop, lit-sphere planets, Sun disc, baked magma globe `magmaTex`, embryos, meteors, volcanoes, lava plain).
  `scenes/c03/s01..s05.js` + `_lib.js` (cells with wobbly membranes + division morph, microscope window, bead molecules, marine snow, photo cards, icons, thin-strip puppet).
  `scenes/c04/s01..s04.js` + `_lib.js` (Devonian sea floor, early land plants, scale-tree trunks, fish shoals, millipedes, magnifier inset, `puppet()`/`animal()`).
  Rule: a chapter `_lib.js` never imports another chapter's `_lib.js`. c02-c04 helpers that came from c05/c01 are marked COPIES in their header comments.
  c03s05 b5 and c04s02/c04s04 load a few `c05/...` image files (T. rex, chicken, small mammal, Eoraptor) as read-only pictures or silhouettes, which is allowed.
- Iteration 3: `scenes/c01/s0Yx<n>.js` (15 explores) + `_explore_wp1.js`, `_explore_wp2.js`; `scenes/c05/s0Yx<n>.js` (18 explores) + `_explore_wp2.js`, `_explore_wp3.js`, `_explore_wp4.js` (helpers private to their work package; c05 `s05x*`/`s06x*` use wp4, which also holds the code-drawn `groundbird`, `crow`, `sleeper` silhouettes).
- `scenes/_demo/s01.js` + `selftest.html` — engine self-test; not listed on home; `?check=_demo` and `/scenes/_demo/selftest.html` (prints `SELFTEST PASS`).

### Python tools and tests
- `serve.py` (static server, app allow-list, dual-stack tablet mode + address discovery, `/api/lan-info`, close-first launcher), `play.bat` (the only launcher, ASCII + CRLF), `tools/smoke.py`, `tools/shots.py` (share `find_edge/start_server/run_edge`; `run_edge` uses `run_tree`, which kills the whole Edge process tree on timeout),
  `tools/make_voice.py`, `tools/fetch_images.py`, `tools/cutout.py`. `smoke.py` and `shots.py` take `--quality high|medium|low`.
- `vendor/qrcode-generator-2.0.4/` — vendored MIT QR library (`qrcode.mjs`, `LICENSE` rebuilt from the library's own header, `SOURCE.txt`); imported lazily by `js/ui/tablet.js`. Offline, no CDN.
- `tests/`: `test_serve.py`, `test_lan.py`, `test_qa_tools.py`, `test_make_voice.py`, `test_narration.py` (incl. explore/cards content pins and `SubtitleSplitter`), `test_cutout.py`, `test_explore_cards.py` (cross-references explore JSON / parent `explore:` lists / cards, plus the validators on the `_demo` fixtures) = 246 tests (2026-10-13), no network; the shots tests need Pillow.

## 3. Contracts and config keys

### Scene module
`{id, images:{key:'<dir>/<name>'}, ambient?:{name,vol}, style?:{grain,vignette}, beats:[{id,duration,hint?,hotspot?:{x,y},sfx?:[{at,name,opts}]}], init?(S,g), render(g,b,t,S)}`.
`b=-1` is the intro frame, `b=k` beat k (0-based), `t` may exceed `duration`. Full semantics: spec 3.1. Render API `g`: spec 3.2. Iteration 5 adds the optional beat key `recap: {title?, next?, custom?}` and the optional module keys `mode: '3d'`, `init3d(T, S)`, `render3d(T, b, t, S)` (section 10).
Additions beyond the spec: `g.drift(t, seed, amp)`, `g.scale`, `g.sceneId`; `g.creature` returns `{x,y,scale,w,h,mouth}`;
`g.fx.particles` also takes `shape` ('dot'|'spark'|'glow'), `originSpread`, `fade` ('out'|'inout'); `g.text.era` sits top-left so it never covers subtitles.

### Narration JSON
`{chapter,title,era,voice,rate,scenes:[{id,title,era,beats:[{id,text,say?}]}]}`. Spoken string = `say` else `text`. Hash = sha1 of `voice|rate|spoken`.

### Manifest, image meta, credits
- `assets/audio/narration/manifest.json`: `{"<scene>-<beat>": {file, duration, hash}}` (generated).
- `assets/img/<ch>/meta.json` keys: `file,w,h,kind,facing,ground,tail,head,mouth,realLengthM,credit` (spec 3.5). `w/h` are synced from the PNG by `cutout.build_all()`. Hand-tuned values (`ground`, `tail`, `head`, `mouth`) are the contract with `g.creature`.
- `assets/credits.json`: `[{id,title,author,license,licenseUrl,source,changes,file,w,h}]`, generated.
- Build tables: `CHOSEN` in `tools/fetch_images.py` (asset id -> Commons file title + Vietnamese caption), `PLAN` in `tools/cutout.py` (mode `photo|circle|cutout|grabcut`, `tol`, `force`, `rect`).

### Explore / cards contracts
See section 9 for the full shapes: explore JSON `{chapter, voice, rate, scenes:[{id, parent, title, icon?, target?, cards?, beats}]}`, parent `explore:[{id, from, to?, at:{x,y,r}}]`, beat `reveal:{cover, need?, hint}`, cards JSON `{voice, rate, cards:[...]}`.

### Settings and URLs
- localStorage `htls.progress.v1` = `{sceneId:{done:true, seen:true}}` (`seen` = an explore was started); `htls.cards.v1` = `{cardId:{at:sceneId}}`; sessionStorage `htls.return.v1`; `htls.settings.v1` = `{muted,subs,auto,quality}` (`quality` = `auto|high|low`); `htls.quality.v1` = `{level}` (the auto governor's learned level). All access is try/catch with an in-memory fallback.
- Still frame: `/?scene=c05s04&beat=2&t=3.5&still=1&ui=0[&subs=1]` (title becomes `STILL READY`; `STILL ERROR` on failure).
- Smoke: `/?check=all` or `/?check=c05s04` -> `<pre id="check-result">` JSON, title `CHECK PASS|CHECK FAIL`.
- Iteration-3 URLs: hash routes `#/s/<exploreId>`, `#/s/<parentId>?at=k` (held start), `#/cards`, `#/cards/<id>`; still-mode extras `&targets=1`, `&reveal=1`; test params `?cardsfix=1`, `?unlockall=1`.
- Quality override on any page: `&quality=high|medium|low` (beats the user setting, never persisted).
- Server: port 8735 preferred; `.run/server.json` `{pid,port,script}` (launcher only; `--tool` writes nothing and binds 127.0.0.1); flags `--no-browser --port N --tool --root DIR --bind HOST` (`--lan` and `--new-key` accepted and ignored); env `HTLS_TEST_LAN="<ipv4>|<ipv6>"` fakes the tablet addresses (tool mode only, for panel screenshots).
- LAN contract (`serve.py`, details in its docstring and ADR-0004 "Simplified 2026-10-16"): no key, cookie, redirect or 403 page; allow-list `/`, `index.html`, `manifest.webmanifest`, and files with a known extension under `css js vendor scenes content assets` except `assets/img/_src/`, all else 404, no listings, GET/HEAD only (405); `GET /api/lan-info` loopback-only (client AND Host header) -> `{lan, port, ipv4, ipv6, urls[]}` with full URLs or null; dual-stack listener (`Server6`, `enable_dual_stack`) with IPv4 fallback (`bind_candidates`); IPv4 = default-route address on a physical adapter (`physical_addresses` via PowerShell, resolver fallback), IPv6 = global > ULA, never link-local (`classify_ipv6`, `pick_ipv6`); `is_loopback` unwraps `::ffff:127.0.0.1`.

## 4. Invariants and what pins them

| Invariant | Pinned by |
|---|---|
| Beat count/ids of every scene equal the narration; images load; init and render do not throw at b in -1..n-1, t in {0,d/2,d,d+3}; frames not all black; sfx names known | `tools/smoke.py` (`check.js`) |
| Render deterministic: same (b,t) -> same pixels | `check.js` warns `is not deterministic` (digest compare); code review for `Math.random`/`Date` (grep before commit) |
| Narration schema, 25-60 words/beat, sentences <= 20 words, one "Em có biết không?" per scene, `say` when digits, no gore words, fact guard-rails | `tests/test_narration.py` |
| Every beat has an mp3 whose hash matches the JSON | `ManifestMatchesNarration` in `tests/test_narration.py`; `tools/make_voice.py --dry-run` |
| Voice generation skips unchanged, retries, atomic manifest, offline = exit 2 | `tests/test_make_voice.py` |
| Close-first runs before bind and only kills this project's `serve.py` (never `--tool`) | `tests/test_serve.py`, `tests/test_lan.py` |
| No key/cookie/redirect for remote clients, allow-list 404s (docs, tools, tests, `.run`, `_src`, dot-files, directories), GET/HEAD only, `/api/lan-info` loopback-only, IPv4/IPv6 address selection (global > ULA, never fe80), bracketed URLs, dual-stack option + IPv4 fallback, CLI flags | `tests/test_lan.py` (remote clients simulated with `trust_loopback = False`; nothing binds 0.0.0.0) |
| Quality levels apply (`&quality=` is carried by smoke and shots), no flapping, thinning keeps a stable subset | `tests/test_qa_tools.py` (URL plumbing only), `tools/smoke.py --quality low`, code review of `quality.js`; the governor itself has no unit test |
| MIME types, `no-store` | `tests/test_serve.py` (`HttpTest`) |
| Smoke/shots always stop their server and delete the Edge profile | `tests/test_qa_tools.py` |
| Cut-outs: border-connected background only, no upscale, size limits; licence allow-list | `tests/test_cutout.py` |
| Player flow (intro hint, click, hold, end card, saved progress, mute, Esc) | `scenes/_demo/selftest.html` (manual run in headless Edge, see OPERATIONS) |
| Tablet look and touch (portrait hint, 48 px targets, QR panel at 1280x720, 1180x820, 820x1180) | looked at by hand with `tools/shots.py` and a headless Edge window; no automated check |
| Explore ids/parents/beat ids agree between `content/explore`, the modules and the parent `explore:` lists (window inside the parent's beats, `at` on the stage); cards reference real scenes/beats/assets | `tests/test_explore_cards.py`, `tests/test_narration.py` (`ExploreSchema`, `CardSchema`), smoke (`check.js`) |
| Explore and card narration: storyboard counts (33 scenes, 93 beats, 30 cards), one "Em có biết không?" each, reveal beats start "Em hãy … nào!", respellings consistent, guard-rails, fresh mp3 | `tests/test_narration.py` (`ExploreSchema`, `ExploreFactGuardRails`, `CardSchema`, `ManifestMatchesExploreAndCards`) |
| Subtitles never split a number at its thousands dot; no regex lookbehind | `tests/test_narration.py::SubtitleSplitter` (Python mirror of `splitSentences`) |
| Reveal purity (render never sees the pointer), return path, held start, toast once, rubbing never advances | code review + the Q9 live-player run (CDP); no automated test of the interaction |
| Labels/props clear of the subtitle band (y <= ~850) | looked at with `tools/shots.py <id> --times 17 --subs`; no automated check |
| Looks right | `tools/shots.py` and viewing the PNGs (no automated check) |

## 5. How to add a scene

1. **Narration** — add the scene to `content/narration/cXX.json` (`id`, `title`, `era`, `beats` with ids `b1..bn`, `say` where digits). Follow the narration rules in spec section 6 (warm, "em", <= 20 words per sentence, 25-60 words per beat, one "Em có biết không?").
2. **Voice** — `python tools/make_voice.py --chapter cXX`; check the printed durations (narration is typically 11-23 s per beat).
3. **Images** — if it needs a creature or photo: add an entry to `CHOSEN` (and `PLAN` if not a plain white/transparent background), run `python tools/fetch_images.py --only cXX/name --cutout`, open the PNG over a dark and a magenta background, then tune `ground/tail/head/mouth` in `meta.json`. Check licence is allowed and `credits.json` has the record.
4. **Registry** — add the scene id to the chapter's `scenes` array in `js/content/chapters.js` (and make sure `enabled: true`).
5. **Scene file** — `scenes/cXX/sYY.js` with the contract above; copy the closest existing scene (helpers: copy them into your chapter's `_lib.js`, never import another chapter's). Beat `duration` should be close to the storyboard (6-12 s); keep idle loops alive for `t` well beyond it because the beat is held until narration ends. Add sfx cues retimed to the sentence being spoken (use manifest durations).
6. **Check** — `python tools/smoke.py --check cXXsYY` must print CHECK PASS with no warnings; repeat with `--quality low`.
7. **Look** — `python tools/shots.py cXXsYY --beats=all` then view the PNGs for every beat (start, mid, end, hold); view the heaviest beat once more with `--quality low`. Fix composition, text collisions with the era plate and the subtitle band (bottom ~18 %), and anything that pops. Repeat.
8. **Docs** — note the scene in [HANDOFF.md](HANDOFF.md) (and README table if a new chapter).

## 6. How to add a whole chapter

1. Flip `enabled: true` and fill `scenes` for the chapter in `js/content/chapters.js` (title/era already exist for all 11).
2. Create `content/narration/cNN.json` (header `chapter,title,era,voice,rate`), then add the chapter to the expectations in `tests/test_narration.py` (scene ids, beat counts, titles) and its fact guard-rails.
3. `python tools/make_voice.py --chapter cNN`.
4. Images: add `cNN/...` entries to `CHOSEN`/`PLAN`; `fetch_images.py --cutout` creates `assets/img/cNN/` and `meta.json`.
5. Scenes in `scenes/cNN/` (+ `_lib.js` for chapter-local helpers). Parallelisable per scene once narration, voice and images exist; scenes must not write each other's files.
6. Run the full loop: unit tests, `tools/smoke.py` (all), shots per scene, view PNGs.
7. Update README table, HANDOFF, and this file's map if a new module appeared.

## 7. Common maintenance tasks

- **Change a sentence:** edit JSON, `make_voice.py` (only that beat regenerates), re-run smoke (warns if mp3 hash/manifest missing) and `unittest` (`ManifestMatchesNarration`). If the sentence timing changed, re-time sfx cues/captions in the scene.
- **Change a voice or rate:** edit `voice`/`rate` in the chapter JSON; every beat's hash changes so all regenerate.
- **Fix a mispronunciation:** add or adjust `say` for that beat (respell the term), regenerate.
- **Replace an image:** change the `CHOSEN` file title, `fetch_images.py --only <id> --force --cutout`, review the cut-out, retune meta.
- **Tune a puppet:** `meta.json` `tail/head/ground/mouth`; prefer fixing the value in `meta.json` over overriding it at runtime in a scene (the c05s02 override of `brachiosaurus.head` was removed: `meta.json` now has `[0.74, 1]`, because `[0.62, 1]` sliced the front legs).
- **Performance:** keep <= ~2,500 particles per frame; cache static art via `g.layer`; c05 `_lib.js` renders silhouettes at screen resolution. Thin your own loops with `g.quality`;
  baked layers cost memory (c01/c05 measured 6-37 MB per scene; c04s03's three tall forest layers are ~45 MB, the biggest known; c02 `magmaTex` bakes in ~200 ms, texture height 384, or 256 on low).
  Real tablet frame rates have not been measured; the quality governor is the safety net.
- **Tune quality levels:** edit `LEVELS` in `js/core/quality.js` (caps, `particles`, `grain`), the 22 ms rule in `FrameGovernor` (a window whose intervals are rock steady around 33 ms, std dev < 2 ms, is a 30 fps display or battery-saver cap and does NOT step down, so "low" is never learned and persisted for it); update ADR-0004 and the README "Chất lượng hình" section.
- **Tablet / LAN problems:** see OPERATIONS "LAN / tablet mode". New folder the browser must load -> `ALLOWED_DIRS` in `serve.py` + a test in `tests/test_lan.py`. There is no access key to rotate any more.
- **Hard cut-outs (iteration 4):** `PLAN` also takes `hints` (areas known to be background or subject, with `min_part` for the smallest region kept) and `seeds` (flood-fill start points) for pictures where the automatic mode leaves ground or logos. GrabCut results differ slightly on each run: avoid re-running finished ids. `AUTHOR_FIX` in `tools/fetch_images.py` supplies the author for files whose Commons page has none usable (`strip_html` no longer leaves the "Nobu Tamura Email:" stump). Some ids are whole images or drawings, not cut-outs (`c10/edison_bulb`, `c10/watt_engine`, `c11/sputnik`, `c06/blue_whale`).
- **One image only, licence and size (2026-10-16):** re-process ONE id with `python tools/cutout.py <id>` (never `fetch_images.py --cutout`, which rebuilds every chapter and shifts GrabCut edges). `PLAN` key `"max": 1280` caps the long side of a `photo` (default 2400): used for the card-only photos `c11/saturn_v_launch`, `aldrin_moon`, `bootprint`, `c10/edison_bulb`, `tribute_giraffe` (a decoded 1920x2400 image is ~18 MB on a tablet). `LICENSE_FIX` in `tools/fetch_images.py` records the stricter reading of a file with two free licence templates (`c03/vent_life`: `{{cc-by-2.0}}` + `{{PD-USGov-NOAA}}` -> "CC BY 2.0"); `AUTHOR_FIX` also shortens `c05/mary_anning`. `c11/wright_flyer` is the Library of Congress scan `File:First flight2.jpg` (PD-US-expired; the old IWM scan carried an NC notice).
- **Respellings for new names (iteration 4):** `say` respells foreign names; the list is pinned by the respelling table in `tests/test_narration.py` (about 40 names added for c06/c10/c11): add a new name there when you add a `say`. Sensitive chapters have banned-word tests (c10s02 weapons and shooting, c11s02 war tone): extend them, never relax them.
- **Cut-out recipes (`PLAN` in `tools/cutout.py`):** besides `mode/tol/force/rect`, `crop` keeps a part of the source, `erase` paints rectangles with the border colour first (scale bars, signatures), `everywhere` removes background seen through gaps, `erode` trims halos. `meta.json` kinds now include planet, fossil, ediacaran, arthropod, fish, tetrapod, insect, synapsid, chordate, plant; dorsal-view images (trilobite, Meganeura) carry `"view": "dorsal"`.
- **Cache problems in the browser:** the server sends `no-store`; a stale page means a stale server (see OPERATIONS).
- **Add an sfx:** implement a builder in `js/core/sfx.js`, add the name to `SFX_NAMES`, document it in spec 3.7.

## 8. Known quirks

- c05 `_lib.js` has its own `puppet()` instead of `g.creature` for long necks and roaring heads: `creature.js` strips are ~30 px wide and rotate about the image centre, which shows slats. Candidate for an engine fix, then c05 could drop `puppet()`.
- Narration (11-23 s) is longer than beat animations (7-12 s), so every beat is held while idle loops run. Keep idle motion alive.
- c01s04 b4 says the Hubble picture is real; if `hubble_udf` is ever removed, change that sentence and regenerate.
- `play.bat` finds only servers started with the absolute `serve.py` path (what they use); a relative `python serve.py` run by hand is not found by close-first.
- c03, c04 and c05 each have their own thin-strip `puppet()` (c04's is a copy of c05's) for the same reason as above; an engine fix would let all three drop it.
- `softBlob` (c04 and c05 `_lib.js`) and the engine `glowSprite` all quantise the colour to steps of 8 and keep an LRU of 48-64 sprites, so per-frame mixed colours cannot grow the cache.
- Chapter-card thumbnails are rendered with `makeG(..., {thumb: true})` (`g.thumb`): `g.text.era` draws nothing there (micro-text), and `js/ui/chapter.js` keeps a snapshot of each still card and frees the baked layers (`bundle.layers.clear()`); hover re-bakes lazily and frees again.
- c04 beats have a fixed `duration` of 12 s, shorter than the 13-19.5 s mp3s; cues are timed to the sentences, but `tools/shots.py --times end` (t = 12) misses the late moments of c04 beats. Use explicit `--times` (e.g. 16,19) for c04 reviews.
- c04s01 b1 shows and names *Arandaspis* (the cut-out is Arandaspis, Nobu Tamura); the narration says "A-ran-đát-xpis". Cephalaspis is a different animal, do not rename it back.
- Photo claims in narration: c02s05 b4 is the only beat that says "ảnh thật" (Earth). Other photo insets work with either a photo or a drawing; keep it that way when replacing images.
- Charnia and Spriggina are drawn in code (no clean cut-out exists); the shark image is a modern-looking "ancient shark" icon; Pikaia is U-shaped so treat it as rigid; Hallucigenia is H. fortis. See `docs/HANDOFF.md`.
- Nobody has listened to the c02-c04 respellings (e.g. "Đan-kli-ô-xtê-ớt", "Tíc-ta-a-lích").
- Iteration 4 (c06, c10, c11): drawn in code instead of images: hippo (c06), jumbo jet (c11), locomotive (c10), the c11s02 Moon (image-free on purpose). `c10/rocket` is black ink on transparent: use it only on a light backdrop. c06s01 bakes ~50 MB of layers (largest known). Beats run 15.7-25.8 s (average ~21 s) and `duration` equals the mp3 length. See HANDOFF 2026-10-13.
- Iteration-3 minors (review `docs/reviews/2026-10-12-iter3-review.md`): m1-m8 (explore wording, re-voiced 2026-10-16), m12, m13 (partly), m15, m17-m21 are DONE. Still open (polish, not wrong facts): m9 (`c05/sinosauropteryx` is *S. lingyuanensis*, fine for a child), m10 (the Mary Anning explore also awards the Elasmosaurus card, which the main scene already unlocks: benign), m11 (a few explore intros are nearly empty), m13 (the 🔍 badge touching a parent label in c01s04 b4), m14 (boxy Quetzalcoatlus, c05s03x1 b3), m16 (parent rings that reach into the subtitle band: each ring must sit on its object, taps still work).
- The c05 explores draw a few things in code (generic pterosaur, `groundbird`, skeletons); Quetzalcoatlus (c05s03x1 b3) is a boxy stand-in and could be redrawn.

## 9. Explore scenes and cards (iteration 3)

Scope today: chapters 1 and 5 (33 explore scenes, 93 beats, 6 reveal beats) plus one main-scene card of chapter 11 (30 cards: 19 in c05, 10 in c01, 1 in c11 = `pham_tuan`, kind `event`, image `c11/pham_tuan`, unlock `c11s03` / `b5`, added 2026-10-16; the card UI and the unlock logic need nothing chapter-specific, only the test pins in `CardSchema` list the chapters). Contract: [iteration-3 spec](superpowers/specs/2026-10-12-iter3-explore-cards-design.md) + [storyboard](superpowers/specs/2026-10-12-iter3-storyboard.md); decision record: [ADR-0005](decisions/ADR-0005-explore-and-cards.md).

### Data flow and files
- **Explore narration/metadata** `content/explore/cXX.json`: `{chapter, voice, rate, scenes:[{id:'c05s02x1', parent:'c05s02', title, icon, target?, cards?:['brachiosaurus'], beats:[{id:'b1', text, say?}]}]}`. The loader finds the explores of a parent as the scenes whose `parent` matches, in file order. There is no explore REGISTRY (explore scenes are never listed in `js/content/chapters.js`); the only registry trace is the chapter flag `explores: true` (c01, c05), which lets the loader skip the request for a chapter without `content/explore/cXX.json` (no 404 noise; pinned by `tests/test_explore_cards.py::test_registry_flag_matches_explore_files`). `make_voice.py` voices explore beats into the main manifest with the key `<exploreId>-<beatId>`.
- **Explore module** `scenes/cXX/sYYx<n>.js`: the normal scene contract (beats with `id, duration, hint, hotspot, sfx`, pure `render`); beat ids equal the JSON. Optional beat field `reveal: {cover, need, hint}`. Helpers live in a private `scenes/cXX/_explore_wp<n>.js` (copied helpers, not imported across chapters).
- **Parent targets** (the glowing rings): the parent module's `explore: [{ id, from, to?, at: {x, y, r} }]`. `from`/`to` are 0-based parent beat indexes, inclusive (-1 = the intro; `to` defaults to the last beat); the same explore id may appear in several entries when the object moves. `targetsFor(mod, k, n)` returns the entries visible at the held end of beat k; the player draws them (`targets.js`) only in the `done` phase (waiting for the tap). A tap inside a ring (`hitTarget`: nearest centre wins) opens the explore; any other tap advances. Written by one agent only (AGENTS rule 26); the test parses the literal form with a regex.
- **Entry points:** (1) rings, (2) the parent's end card "🔍 Khám phá thêm" (cards for `exploresOf(parent)`), (3) chips under each scene card of `js/ui/chapter.js` (✓ when `isSeen`).
- **Return path:** opening an explore stores `{explore, parent, beat, from:'scene'|'chapter'}` in sessionStorage `htls.return.v1`; the explore's breadcrumb, ← button, Esc and end-card "← Quay lại: <parent>" go to `returnHash()` = `#/s/<parent>?at=<beat>` (player `startAt:{beat, held:true}`: parent at the held end of that beat, waiting for the tap) or `#/c/<chapter>` when it came from a chapter chip. The same end card lists the sibling explores.
- **Reveal:** `js/ui/reveal.js` mounts a procedurally textured cover (960x540 canvas, coverage measured on a 96x54 mask) above the stage; pointer events are captured by the cover (`touch-action:none`). It finishes at `need` cleared, after 25 s, or on "Tiếp ▶"; then `onDone` starts the beat clock and narration. Once per mount (replay does not cover again). Still/check mode skips the cover (`&reveal=1` lays the untouched one for screenshots).
- **Cards** `content/cards/cards.json`: `{voice, rate, cards:[{id, chapter, name, nick, kind, visual:{type:'image', asset:'c05/tyrannosaurus'} | {type:'scene', scene, beat, t}, era, where, diet?, size?:{lengthM?, heightM?, massKg?, wingspanM?}, facts:[3 strings], say?, unlock:{scene, beat}}]}`. `unlock.scene` can be a main or an explore scene (explore-only cards: `jwst`, `sinosauropteryx`, `oviraptor`); a beat finishing (naturally, or skipped with Tiếp ▶ while playing; never for held-at starts) calls `unlocksFor(cards, sceneId, beatId)`; an explore may also list `cards:[...]`, awarded when it ends. `collect(id, at)` is true only the first time (toast "✨ Em nhận được thẻ mới: <nick>!" + chime, linking to `#/cards/<id>`). The total shown anywhere is `cards.length`.
- **Card UI:** home button "📖 Sổ sưu tập (n/N)" -> `#/cards` (grid grouped by chapter; locked = silhouette + "?" + "Tìm ở: <scene>") -> `#/cards/<id>` (live visual, chips, size comparison from `cardart.drawSize`: 1,2 m child, a 12 m bus when `lengthM > 6`, a wingspan bar when `wingspanM`, 3 facts, 🔊 reads `assets/audio/cards/<id>.mp3` through the shared Narrator, "🎬 Xem cảnh" opens the unlock scene held at the beat before the unlock beat; swipe / arrows between cards). Thumbnails render one at a time and free their baked layers.
- **Subtitles:** `narrator.splitSentences` masks a dot between digits (thousands separator) before splitting, without regex lookbehind (older iPads); the narration contains many numbers such as `5.500`.

### Invariants and what pins them
See the table in section 4 (rows for explore/cards). In short: ids and beat counts agree everywhere (tests + smoke), every card is collectable and has an mp3 (tests), render is pure (reveal never leaks into scenes), parent rings are written by one agent, key labels stay at y <= ~850.

### How to add an explore scene to a chapter that already has some
1. **Plan the content** in a storyboard entry (topic, 2-3 beats, one "Em có biết không?", any reveal beat, any card; guard-rails: spec section 6 + iteration-3 storyboard section 2).
2. **Narration:** append the scene to `content/explore/cXX.json` (id `<parent>x<next n>`, `parent`, `title`, `icon`, beats `b1..bn`, `say` for digits/terms; a reveal beat starts with "Em hãy ... nào!"). Then `python tools/make_voice.py --explore` (Internet) and read the printed durations.
3. **Images** (if needed): `CHOSEN`/`PLAN` entry, `fetch_images.py --only cXX/name --cutout`, licence check, meta tuning (section 5 step 3).
4. **Module:** `scenes/cXX/sYYx<n>.js` with the scene contract; copy the closest explore; helpers in your own `_explore_wp<n>.js`. Beat `duration` 8-12 s (the mp3 is longer: keep idle loops alive). Keep labels at y <= 850. Optional `reveal` on a beat.
5. **Ring:** the integration owner adds `{ id, from, to?, at }` to the parent's `explore:` list (the ring on the object the explore is about, >= 70 px from the next hotspot).
6. **Card (optional):** add a row to `content/cards/cards.json`, put `cards:[id]` on the explore (or point `unlock` at a main beat), `make_voice.py --cards`.
7. **Verify:** `python -m unittest discover -s tests`, `python tools/smoke.py --check <id>` then `--check all`, `tools/shots.py <id> --beats=all --times 4,10,17 --subs` and `--quality low` on the heaviest beat, `tools/shots.py <parent> --targets --beats=all --times hold`; view every PNG. Update the README counts, HANDOFF and the test pins (counts in `tests/test_narration.py`, `ExploreSchema`).

### How to add explores and cards for another chapter (c02-c04, c06-c11)
1. Make sure the chapter's main scenes exist (`content/narration/cNN.json`, scenes, voice).
2. Write the storyboard section for the chapter (3 explores per scene is the default, plus its card list) in a new `docs/superpowers/specs/<date>-iterN-...-storyboard.md`; it is the content contract for the builders.
3. Create `content/explore/cNN.json` (header `chapter, voice, rate`, same shape) and extend `cards.json` (cards of chapter `cNN`).
4. Add the chapter to the loops in `tests/test_narration.py` (`for cid in ("c01", "c05")` in `all_explores`, the manifest test, the storyboard count pins) and check `tools/smoke.py` coverage (`--check all` takes the explore scenes of enabled chapters).
5. Builders: one work package per group of parents (no two agents in the same `scenes/cNN/sYYx*.js` group), each with its own `_explore_wp<n>.js`; one integration step writes every parent's `explore:` list; one reviewer; one fixer. Then `make_voice.py --chapter cNN` (explore + cards of the chapter) and the loop of step 7 above.
6. Set `explores: true` on the chapter in `js/content/chapters.js` (a test fails if the flag and `content/explore/cNN.json` disagree); explore scenes themselves are discovered from the JSON, never listed. Update README (counts, wording), HANDOFF and this section.

## 10. Iterations 5-6: recap beat, hint rule A, 3D mode, shared kit (2026-10-15/16)

Design: [iter5 design](superpowers/specs/2026-10-15-iter5-recap-hints-3d-design.md), c09 [storyboard](superpowers/specs/2026-10-15-iter5-c09-storyboard.md), [ADR-0006](decisions/ADR-0006-threejs-pilot.md). Chapters 1-5 are frozen (no recap beat, old hints); rules A and B apply from chapter 6 on (c06, c09, c10, c11 and every future chapter).

### The recap beat (rule B)
- **Narration:** the LAST beat of every scene is the recap (`b6` after `b5`): 2-3 summary sentences, one conclusion sentence (`Vậy là…`, `Điều tuyệt vời là…`, `Điều quan trọng là…`, `Thật kỳ diệu…`, `Điều thú vị là…`), then the teaser for the next scene/chapter. The teaser lives ONLY there; the previous beat must not end on a question or contain teaser phrases. No wow-fact (`Em có biết không?`) in the recap, <= 62 words, `say` whenever digits. Pinned by `tests/test_narration.py::Iter5RecapBeat` (chapters in `RECAP_CHAPTERS`; add a new chapter id there and bump the `n` count).
- **Picture:** the beat declares `recap: { title: 'Tóm tắt', next?: '...', custom?: true }`, `hint: 'Xem lại cả chương nhỏ'`, a neutral `hotspot` (960, 420). The engine (`js/core/recap.js`, called from `stage.drawFrame` via `isRecapBeat`) draws, INSTEAD of the scene's `render` (and `render3d`), framed cards of the held end-frames of the earlier beats (max 6, evenly picked, first and last always in), 2×1/2×2/3×2 grid, 8 fps stepped drop-in, each card lit while ITS summary sentence is spoken (`recapPlan` splits the text into summary sentences, ONE conclusion sentence that starts with a rule-B marker, and the teaser = every sentence after it; fewer cards than sentences: a card spans several, more cards: they share one sentence; no card is lit during the conclusion), then a "Tiếp theo: <title>" plate from the first teaser sentence. Optional beat fields: `recap.at: { <beatIndex>: seconds }` (which moment of beat k its card shows, default the held end; c09s03 uses `{ 0: 9, 2: 8.5 }` because the end frames are fog) and `recap.teaser: n` (n final sentences are the teaser). A next chapter that is not built yet gets the plate kicker "Chương N · sắp ra mắt". The plate title is `next` or `bundle.recapNext` (next scene of the chapter, else next chapter). Cards are rendered through `stage.captureFrame(bundle, k, t, w, h)` (2D + composited 3D + vignette/grain, era plate skipped) and cached in `bundle.layers` as `__recap:<k>:<w>` (640 px, 480 on quality < 0.75). `recap: { custom: true }` = the engine draws nothing and the scene renders the beat itself. Sfx cue helper: `recapSfx(n, d)` in `scenes/c06/_lib.js` (copy it, rule 22; c09 cues its own).
- **Adding it to a new scene:** (1) narration JSON: move the teaser out of the old last beat into a new final beat (new mp3 for both: `make_voice.py --main --chapter cXX`), (2) scene file: append the recap beat to `beats[]` with `duration` = mp3 length rounded up, (3) smoke + stills of the recap beat at t = 0.5, 3, 8, hold (`tools/shots.py cXXsYY --beats=<last>`). The scene's own `render` is never called for it, so do not put content only there.

### Hint rule A (what the tap will show next)
`hint` is the pill shown BEFORE the beat starts. It must say what the child will SEE after tapping: a short teaser of the next beat, <= 7 words, ideally `Xem …` / `Cùng xem …` / `Bấm để thấy …` ("Xem cá voi quay về biển", "Xem cờ tiến, mặt trời lên"). Never "Bấm vào X" when X is not drawn at that moment; this applies to the intro (b1) too. The `hotspot` ring sits on a neutral visible spot, or where the next action happens if that spot is already on screen. Explore target labels and `reveal.hint` are unchanged. Not pinned by a test (it is wording): re-read the hints when you touch a scene.

### 3D mode (`mode: '3d'`, three.js r180)
- **Files:** `vendor/three/{three.module.js,three.core.js,LICENSE,SOURCE.txt}` (byte-for-byte, hashes in SOURCE.txt, pinned by `tests/test_engine_3d.py`), `js/core/three3d.js` (host), wiring in `stage.js`, `loader.js`, `check.js`, `ui/scene.js`. three.js is imported lazily (`loadThree()`), so 2D chapters never load it. No CDN.
- **Scene contract** (full text in the `three3d.js` header): `export default { id, mode: '3d', beats[], images?, init?(S, g), init3d(T, S), render3d(T, b, t, S), render(g, b, t, S) }`. `init3d` builds meshes/materials/lights ONCE and may write `S`; `render3d` is a PURE function of `(b, t)` that only sets transforms, camera, lights, fog, material params (no `Math.random`, `Date`, `performance.now`, `new THREE.`, `.dispose(` — a unit test greps the `render3d` body); `render` is the usual 2D overlay (labels, era plate, fact cards, particles) on a TRANSPARENT canvas, so never fill the whole frame. `T = {THREE, scene, camera, renderer, W, H, rng, quality, qualityLevel, time, canvasTexture, glow, project, track}`; `g.three` is `T` during a live 3D frame and `null` otherwise (recap, no-WebGL), so overlay code uses `g.three?.project(obj)` to pin 2D labels to world positions.
- **Layers:** the WebGL canvas sits UNDER the 2D canvas. Still/check/recap/thumbnails use `composite: true` (the WebGL frame is drawn into the 2D context). `preserveDrawingBuffer` is on so stills and `drawImage` captures see the frame.
- **Quality:** pixel ratio comes from the caller (`quality.js` level), antialias only above `low` (fixed at context creation), shadows off on `low`; thin your own instance/particle counts with `T.quality` (c09s03: stake spacing 2.6 m instead of 1.3 m below 0.75). Dispose is automatic (`T.track(obj)` for anything you create outside the helpers).
- **Fallback:** no WebGL / import failure / `init3d` exception / lost context -> `host.ok = false`, `stage.drawFrame` skips the scene's `render` and calls `drawNo3d` (friendly 2D message frame, never a crash). Test it by hand with `selftest3d.html` or by launching Edge without the WebGL flags.
- **Style:** same "documentary at night" look in 3D: gradient sky dome (shader), warm key light + `FogExp2` haze whose colour/density is set per beat from a palette table, additive glow sprites (`T.glow`), slow camera drift (`L.camAt` keyframes), stop-motion stepping of figures (`step(t, 12)`, canvas-texture silhouettes with 2-3 pose frames), low-poly flat-shaded models built in code, canvas textures for engraved/painted detail. Photos and museum images (rule D) are used as 2D cards/billboards first; 3D is only for what has no usable image.
- **How to add a 3D scene:** (1) start from `scenes/_demo/s02.js` (every kit piece in use) or `scenes/c09/s03.js` / `s01.js`, and import the shared kit `import * as K from '../../js/fx3d/index.js'` (iteration 6, see "Shared 3D kit" below; do NOT copy it — chapter-only helpers still go in your `_lib.js`). (2) Write `init3d`: build everything once, keep handles on `S`, create textures with `T.canvasTexture`. (3) Write `camFor(b, t)`, `paletteFor(b, t)` and one function per animated quantity (like the single tide function `wy(b, t)` of c09s03) and call them only from `render3d`; the same pure functions may feed the 2D overlay so labels never drift from the picture. (4) Keep the camera away from big terrain bumps: a camera inside a hill fills the frame with a dark slab (c09s03 b5 fix, 2026-10-15). (5) Child safety and the narration rules are unchanged. (6) `python tools/smoke.py --check cXXsYY` (needs WebGL flags, already in `smoke.WEBGL_FLAGS`; a 3D scene without WebGL is an ERROR in check mode), then `tools/shots.py` stills of every beat at 3-4 times and LOOK.
- **Registry:** c08 (s01-s05) and c09 (s01-s06) are `enabled` and fully built (2026-10-16..26, A+B people, reviewed 2026-10-26: [review](reviews/2026-10-16-c08-c09-review.md), fixes in HANDOFF). ADR-0006 is ACCEPTED (2026-10-15): 3D is the route for c06, c07, c09, c10, c11 (chapters 1-5 stay 2D).

### Shared 3D kit `js/fx3d/` (iteration 6, 2026-10-15)
Design: [iter6 design](superpowers/specs/2026-10-15-iter6-threejs-c06-c07-c10-c11-design.md). The c09 pilot helpers were promoted into small modules; each module header is its manual (API, inputs, invariants). One import: `import * as K from '../../js/fx3d/index.js'`. Live catalogue: `scenes/_demo/s02.js` (`#/s/_demo3d`).

| Module | What it gives |
|---|---|
| `util.js` | `clamp lerp seg sseg win step smooth vnoise`, `mixInto`, `mixPal` (colours, numbers, arrays) |
| `camera.js` | `camAt(keys, t)`, `setCam(T, pose, T.time, amp)`, rigs `orbit`, `dolly`, `flyover` (Catmull-Rom), `mixPose`, `rigAt` (cuts) — all pure `t -> {p, l, f}` |
| `sky.js` | `skyDome`/`setSky`, `starfield`, `PRESETS` night/dawn/golden/day/dusk/underwater/ice-age/space/museum/mist, `preset(name)`, `mixAtmo`, `atmosphere(T, {preset, shadows, stars})` (dome + hemi + key with shadows at quality 1 + sun glow + FogExp2) and `applyAtmosphere(T, A, P, {anchor})` per frame (call after `setCam`) |
| `terrain.js` | `terrain` (vertex-coloured height field), `hillsHF(hills, {floor, river})`, `groundRamp`, `mountains` (cone ridge, optional snow) |
| `water.js` | `waterPlane` + `setWater(W, y, time)` (c09s03 tide plane), `levelAt(keys, t)`, `waveSurface` + `setWaves`, `causticPlane` + `setCaustics` |
| `figures.js` | `drawPerson`, `POSES` (walk/wave/point/carry/row/sit/bend), `silTex`, `figureSprite`, `personSprite`, `setFrame`, `frameAt`, `faceDir`, `puffTex`, `texSprite`, `shadowBlob`, `faceCamera` |
| `cutout.js` | `cutout(T, S, key, {height|length, shadow, lit})` + `poseCutout(C, {t, facing, walk, bob, tail, head, flap, breathe, light, tint, silhouette, alpha})` — photo cut-outs bent like `g.creature` (meta tail/head/ground/facing), 12 fps stepped by default |
| `photo.js` | `photoCard3d(T, S, key, {width, caption: 'ảnh thật'})` (framed card, one texture), `photoBillboard`, `setPhotoAlpha`; `userData.meta` = the meta.json entry |
| `bind.js` | `bindImages(S, g)` — **required in the scene's `init(S, g)`** when it uses `cutout`/`photoCard3d`/`photoBillboard` (init3d runs before init and has no images; unbound objects stay invisible); `imageTexture` (downscaled to 1024 / 512 on low) |
| `props.js` | `mat` (shared materials), `house` (gable/saddle/thatch/hip/flat, stilts), `castle` (instanced merlons), `boat` (rowers, pennant), `ship` (square/junk/lateen rig, no crew), `tree`, `forest` (instanced), `fern`, `ferns` (instanced), `rock`, `stakes`, `pennantGeos`/`pennantTex`, `saddleRoof`, `boatRoof`, `hullGeo`, `warmEnv` |
| `labels.js` | 2D overlay: `chip`, `pin(g, text, wpos|Object3D, dy)` (draws nothing when the target projects outside the frame, so no chip points at nothing), `pinXY`, `photoCard` (2D), `dip`, `motes` |
| `dispose.js` | `trackTree`, `trackAll` for resources kept OFF the scene graph (the host frees everything in `T.scene` + `T.track`) |
| `characters.js` | people (sample 2026-10-16): `preloadCharacters({key: url})` (ASYNC: `await` it at the TOP LEVEL of the scene module, init3d is synchronous; lazy-imports `vendor/three/addons/` GLTFLoader + SkeletonUtils; never rejects, a failed file = null), `gltfCharacter(T, entry, {height, colors: {material: hex}, hide, fallback})` (clone + recolour, feet at y 0, faces +z; null entry -> rounded fallback), `makeRoundPerson(T, {height, kid, skin, top, kilt, robe, wrap, band, hair, belt, outline})`, `attach(C, 'handR'|'handL'|'head'|'back'|boneName, prop)` (hand props get the same frame for both kinds: -y along the forearm, +z forward), `poseCharacter(C, pose, t, {speed, phase, lean, clip, bones})` with poses stand/walk/run/wave/pull/sit/carry/hoe |

Rules: builders only in `init3d` (or in `init` via `bindImages`), per-frame setters are pure; scenes reset every animated property each frame; ~<= 150 draw calls (instanced `forest`/`ferns`/`stakes`, hide sets you are not in); never call `.dispose()`. A cut-out or card placed inside a positioned `Group` takes LOCAL coordinates (the demo first set them in world units and the animals vanished). `hillsHF({floor})` lifts the plain above a water plane (a 400 m water plane at y 0.4 floods ground at y 0.25). `scenes/c09/_lib.js` now only re-exports the kit under the old names and keeps `wy` (tide); c09 stills before/after the refactor were byte-identical (2026-10-15). `tests/test_engine_3d.py::Fx3dKitTest` pins headers, re-exports and purity; `Archive2dTest` pins `scenes/_archive_2d/`.

### People in 3D: glTF characters and rounded people (`characters.js`, sample 2026-10-16)
User feedback: the people of the 3D chapters look like boxy blocks / flat squares. Decision: keep three.js, change the character SOURCE: (1) CC0 rigged + animated glTF characters, (2) rounded procedural people in the hero-quiz `chars3d.js` spirit, (3) real images only as accents. Sample to compare: `#/s/_democ08` (`scenes/_demo/c08_people.js`, Egypt by the Nile, A = glTF, B = rounded, C = current silhouettes), picture `docs/samples/2026-10-16-c08-people-compare.png`. Not used by a chapter yet: the user chooses A or B first.
- **Models:** `assets/models/quaternius-uac/` = 4 characters of the Quaternius "Ultimate Animated Character Pack" (CC0; README there has the source URLs, sizes, hashes). One skinned mesh each, 17 clips. `serve.py` serves `.glb`. A new pack: CC0/CC BY/CC BY-SA only, a README with the source URL + licence, a row in that README, and never fighting clips (Punch, SwordSlash, Shoot, Death, RecieveHit are not mapped to any pose; rules 14, 42).
- **Add-ons:** `vendor/three/addons/{loaders/GLTFLoader.js, utils/BufferGeometryUtils.js, utils/SkeletonUtils.js}` are three@0.180.0 copies with ONE change, `from 'three'` -> `from '../../three.module.js'` (no import maps: Safari < 16.4), hashes in `vendor/three/addons/SOURCE.txt`, pinned by `VendorThreeTest.test_addons_hashes_and_local_imports`. Same absolute URL as `loadThree()`, so one three.js instance.
- **Determinism gotcha:** three's `PropertyMixer.apply` writes a bone only when its blended value CHANGED since the previous `mixer.update`. Resetting bones to the rest pose before `action.time = x; mixer.update(0)` therefore leaves them in the rest pose whenever the value repeats, and check mode reports "render3d is not deterministic". `poseGltf` never resets bones: it only undoes its own `bones` offsets of the previous frame, then sets the clip time. Do the same if you pose bones by hand.
- **Bone names:** GLTFLoader sanitises node names (`Fist.R` -> `FistR`); `attach`/`bones` accept both spellings.
- **Rounded people:** shared geometry/material caches per `T` (capsules by size, lathe torso/kilt/robe, sphere head with eyes + nose, head cloth, back-face outline on head/torso/kilt); about 30 meshes per person. Poses are pure functions of t (`ROUND_POSES`). Seated pose: `seat` = seat height in metres.
- **Cost:** glTF person = 1 skinned mesh with 4-6 materials (4-6 draw calls), ~1-1.4 MB per character file on disk; rounded person = ~30 draw calls (instancing is the next step if a crowd is needed); silhouettes = 1 draw call.
- **A+B people rule (user, 2026-10-16):** crowds and stock motions = CC0 Quaternius glTF characters (A); era-specific actions = rounded code people (B, `makeRoundPerson`). No capsule "peg" or boxy figure near the camera, nobody floating. The instanced `crowd()` pegs of `scenes/c08/_lib_b.js` / `scenes/c09/_lib_b.js` are for FAR crowds only (>= ~15-20 m from every camera of the beat; c08s05 b5 and c08s04 b1 keep them beyond that). Keep an A face off the lens: the Quaternius face texture (white brow marks) reads as tears at close range, so close-ups use B people or A seen from behind at mid distance.

### People in c06, c07, c10, c11 and the draw-call budget (2026-10-26)
c06, c07, c10 and c11 were converted to A+B people (rule 43). Each chapter has its own helper module; use it, do not call the kit directly:
- **`scenes/c06/_people.js`** (ice age): `furA` (glTF in fur, mantle), `furB` / `plainB` (rounded, hooded), `pose`, `paintPose`, props (`staffProp`, `paintPole`, `ochreBowl`, `stump`, `rockStep`, `hold`).
- **`scenes/c07/_people.js`** (human origins): `person(T, kind, frames, size, o)` -> one Group with a frame list (`setFrame`, `place`, `toward`), kinds habilis / erectus / neanderthal / sapiens / modern; A for far walkers, B (rounded, `fill` self-light) for everyone near; poses `knap`, `cut`, `sew`, `dance`, `sit*`; props `staff`, `torch`, `baby` ... Seated poses (`sitGround`) put the hips ~7 cm above the feet line: place seated people on the terrain MESH (`K.terrainSurface`), not on `hf`.
- **`scenes/c10/_lib_a.js`** (history): `A(T, role, model, i)` recoloured glTF by role, `B(T, o)` rounded (merged), `knight` + `popKnight` (armour pieces pop on one by one: do NOT merge a knight whose pieces still animate; the c10s02 b4 rider is merged because all pieces stay on), `crowd` (instanced far pegs, >= 20 m only), `poseB`, `blobFor` / `put`.
- **`scenes/c11/_lib_a.js`** (modern): `personA(T, 'robe'|'woman'|'worker'|'man', era, i, o)` (robe gets a cap + hair at the nape: Kimono_Male has no hair), `personB(T, era, i, o)` (trousers, sleeves, cap, merged), `astronautA`, `spaceSuit`, `groundBlob`, `pose` / `poseB` (flap, point, talk, hug, shoulder, climb, moonwalk, tablet, ...). No weapons, helmets (except astronauts), flags or uniforms.

**Draw-call budget (~150 per frame; the review of 2026-10-26 found 278 / 219 / 202 / 170 before the fixes).** Costs: one glTF person = 4-7 calls (materials + hat), one B person was 24-30 calls, a `groundBlob` / `shadowBlob` = 1, a glow sprite = 1, a `bx` box = 1. Tips, in order of payoff:
1. **`K.mergeRound(T, C, {fill})`** (js/fx3d/characters.js) after the last material edit of every B person (or `makeRoundPerson({merge: true})` when nothing recolours it afterwards): the meshes of each joint become ONE vertex-coloured mesh (+ one outline mesh), joints and poses unchanged -> 10-14 calls, same look. Do not merge a person whose parts you animate (scale / visibility) or recolour later.
2. **`K.mergeStatic(T, group, {keep})`** at the end of a set builder: static Mesh children sharing a material become one mesh each (c10s02 yard: 70 boxes -> ~25). Put everything `render3d` moves, fades or swaps in `keep`.
3. **Thin on low:** `T.quality < 0.75` -> every other crowd member / dancer / bulb, one horse instead of two, no dog. Hide sets you are not in (`group.visible`) and pairs that are off screen.
4. One instanced mesh for anything repeated (posts, leaves, far crowd, confetti); never one glow sprite per lamp when a third will do.
5. Measure with a scratch COPY of the app that writes `renderer.info.render.calls` into the page (never patch the project): low quality lowers triangles and shadows but NOT calls unless the scene thins itself.
Numbers after the fixes (high / low): c11s02 b4 square 206 / 140 (was 278), c10s02 b4 tournament 200 / 146 (was 219), c10s02 b2 courtyard 131 / 105 (was 203), c07s04 b5 camp 112 / 112 (was 170), c11s02 b5 UN table 145 / 145.

### Archived 2D chapters (`scenes/_archive_2d/`)
Byte copies of the iteration-4/5 Canvas-2D `scenes/c06|c10|c11/*` made before the 3D rebuild; never routed (the loader maps ids to `scenes/cXX/` only). Restore recipe in `scenes/_archive_2d/README.md`.

### Building a new 3D chapter, or converting a 2D one (iteration 6 recipe)
Used for c07 (new) and c06/c10/c11 (converted). ADR-0006 is accepted, so this is the normal route for chapters 6+.
1. **Storyboard first** (`docs/superpowers/specs/<date>-<iter>-<chapter>-storyboard.md`): per beat the 3D shot, the real images (rule D), the guard-rail facts, the child-safety checklist. See `2026-10-15-iter6-c07-storyboard.md` for the shape.
2. **Narration and images:** write/keep `content/narration/cXX.json` (last beat = recap, rule B) and run `python tools/make_voice.py --main --chapter cXX`; fetch images with `tools/fetch_images.py` (credits row per image, rule 6). When CONVERTING, keep the narration JSON, mp3 and beat ids unchanged and copy the old modules to `scenes/_archive_2d/cXX/` first (byte copies, never routed; its README has the restore recipe).
3. **Scene files:** `scenes/cXX/sYY.js` per scene (+ `_lib.js` for chapter-private helpers, e.g. `scenes/c07/_lib.js` body silhouettes, cave panels, fire). Start from the closest finished scene (`scenes/c07/s04.js` for a multi-set scene with cuts, `scenes/c10/s02.js` for a mechanism, `scenes/c11/s02.js` for a quiet "paper theatre"), the kit catalogue `scenes/_demo/s02.js`, and the module headers of `js/fx3d/`. One `init3d` builds every set once (a Group per set at a far anchor such as `ICE = [700,0,0]`), `render3d` shows one set per beat (`group.visible`), moves the camera with `camFor(b, t)`, sets the atmosphere with `K.applyAtmosphere`. The 2D `render` only draws pins, chips, era plate and photo cards on a transparent canvas.
4. **Register:** add the chapter/scene ids to `js/content/chapters.js` (`enabled: true`), add the chapter to `RECAP_CHAPTERS` in `tests/test_narration.py`, add narration/guard-rail tests for new facts, then `python -m unittest discover -s tests` and `python tools/smoke.py --check cXX` (3D scenes need the WebGL flags, already in `smoke.WEBGL_FLAGS`).
5. **Visual QA (AGENTS rules 37, 41, 42):** stills of every beat at 3-6 times with `--workers 1`, `--quality low` for heavy beats, LOOK at each PNG. The review of iteration 6 found, in 25 beats, one weapon-vs-crowd frame, one dome-ceiling camera, one floating-rider bug and one hidden family: all four were things only stills at several times per beat reveal.
6. **Docs in the same change:** HANDOFF entry, README chapter table, this section if the kit changed, an ADR if a decision changed.

### Seating and supports (lesson of review M3/M4)
Silhouette poses with bent legs (`K.POSES.sit`, c07 `BODY.sit/paddle*`) draw the HIPS at standing hip height: the body "sits" on invisible air ~0.45 x sprite size above the feet line. Never place such a sprite at the floor; drop it by `hemUnits / 100 * 0.9 * size` (hem ~45 units for `drawPerson`, 29 for the c07 tunic, 35 / 20 for a child) so thighs or hem rest on the seat (`seatY` in `scenes/c11/s02.js`, rider placement in `scenes/c07/s05.js`). Riders and other sprites that must follow a moving support are children of the SET group, not of the tilting support, and are placed each frame in `render3d`.

### Scene notes added in iteration 6
- **c10s02 b4 (tournament):** crowd on a grassy bank (feet y >= 4.2) far behind the far barrier, lance level and never raised, herald on the far side of the lanes (t 6.4-9.4 only). Any change must keep the stills of t = 3, 5, 8, 14, 17, 20 free of a lance over or into a person (AGENTS rule 42).
- **c06s03 b1:** the ice cap is a thin rim on a photo whose top edge is already ~35 N; do not grow `CAP_THETA` past ~0.5 rad.
- **c07s04 b5:** the camera stands in the mouth of the half-dome shelter at y <= 1.6; the dome ceiling is 2.4-3.5 m high.
- **c07s05 b3 (rafts):** the raft cut lasts until 12.6 s (`CUTS[2]`) so the family is on screen while "cả gia đình ngồi trên bè" is said; the globe and the Australia route follow (`ROUTES` t0 13.0). **c10s02 b2:** the armour pieces pop at 0.6 / 1.3 / 2.0 / 2.7 / 3.4 s and their labels end by 4.8 s, when the real armour pops (4.8 s): no label may point at an empty pedestal. **c10s02 b4:** the 52 fence posts are one InstancedMesh.
- **c07 `hold: 'staff'`:** the only walking-stick shape (short, blunt, crooked); `'stick'` stays for carried poles (c07s04 hide frame).

### Rule C (no viewer age)
The audience is "một em nhỏ" / "a young child"; no spec, narration, chip or comment may state the viewer's age. Historical ages stay (c10s02 squires "khoảng 7 tuổi"). The only chapter 1-5 change of iteration 5: explore `c01s01x3` chip "100 năm = chưa tới 1/4 giây!" and its b3 narration ("Cả 100 năm cũng chưa tới 1/4 giây trên tờ lịch này thôi", needle pinned in `test_narration.py`; 1 s on the cosmic calendar ≈ 437 years, so 100 years ≈ 0.23 s). `docs/reviews/` stay as history.
