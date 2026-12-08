# Iteration 5 — recap beat, "what you'll see next" hints, no viewer age, three.js pilot for chapter 9 (2026-10-15)

User requests 2026-10-15:
1. Chapters 1–5 are NOT redone. From chapter 6 onward (now: c06, c10, c11, and every future
   chapter incl. c09) apply rules A and B below.
2. Rule C applies everywhere (docs, specs, skill, code comments, on-screen text).
3. Try chapter 9 in the same visual style but rendered with three.js (pilot).

## Rule A — hints say what the tap will show next

A beat's `hint` (the pill shown before that beat starts) must describe **what the child will
see after tapping**, never an object that is not on screen. Form: a short teaser of the next
beat, ideally starting with "Xem …", "Cùng xem …", "Bấm để thấy …" (≤ 7 words), e.g.
"Xem cá voi quay về biển", "Bấm để thấy tên lửa rời bệ". The hotspot ring sits on a neutral,
visible spot (or where the next action will happen if that spot is already visible). Never
"Bấm vào X" when X is not drawn at that moment. Applies to every beat incl. the intro (b1).
Explore-target labels are unchanged.

## Rule B — every sub-chapter ends with a recap beat, then the teaser

Each scene gets ONE extra final beat (id = next number, e.g. b6 after b5): **"Tóm tắt"**.
- Narration (new beat in the chapter JSON): 2–3 sentences summarising what the scene showed,
  1 sentence of comment/conclusion ("Vậy là…", "Điều tuyệt vời là…"), THEN the teaser for the
  next scene/chapter (moved out of the old last beat — the old last beat must no longer end on
  the teaser).
- Picture: engine-provided recap montage — a beat may declare `recap: { title: 'Tóm tắt' }`;
  the engine then draws (instead of calling the scene's render) a stop-motion montage: the
  held end-frames of the scene's earlier beats appear one by one as framed cards
  (2×2 / 3×2 grid, slight rotation, title band), each card lighting up in time with the
  narration sentences; the last 2 s cross-fade to a "Tiếp theo: <next title>" plate.
  Deterministic like everything else (frames rendered via the scene's own render(b, held t)
  into cached layers). Scenes may still override by providing their own render for that beat
  (`recap: { custom: true }`).
- `hint` for the recap beat: "Xem lại cả chương nhỏ".

## Rule C — no viewer age

The audience is "một em nhỏ" / "a young child". Remove "7 tuổi", "age 7", "7-year-old",
"child is 7" wherever it describes the viewer (specs, plans, AGENTS, README, HANDOFF,
MAINTAINERS, skill, code comments, on-screen text). Historical facts that happen to contain
an age (c10s02 "pages started at about 7") stay. Fix the on-screen chip in c01s01x3
("Em 7 tuổi = chưa tới 1/50 giây" → "100 năm = chưa tới 1/4 giây" on the cosmic calendar
where 1 s ≈ 437 years) — the only ch1–5 change. Review records under docs/reviews/ are left
as historical documents.

## three.js pilot — chapter 9 scenes c09s01 and c09s03

- Vendor three.js from `D:/Users/thaidv/PycharmProjects/fun-3d-game/vendor/` (MIT, keep its
  licence header; record the exact version in `vendor/three/SOURCE.txt`). No CDN.
- Engine: a scene may declare `mode: '3d'` and provide `init3d(T, S)` (build meshes,
  materials, lights once; `T` = `{ THREE, scene, camera, renderer, W, H, rng, quality }`) and
  `render3d(T, b, t, S)` (pure function of (b, t): set transforms, camera, light, material
  params; no Math.random/Date). The WebGL canvas sits under the existing 2D canvas; the
  scene's normal `render(g, b, t, S)` still runs for 2D overlays (labels, era plate, fact
  cards, particles, grain/vignette). Recap montage, hints, targets, still/check modes,
  quality levels (pixel ratio + shadow/antialias off on low) and tablets must all work.
  Fallback: if WebGL is unavailable, show a friendly 2D message frame (no crash).
  Headless Edge screenshots must render WebGL (use SwiftShader/ANGLE flags if needed).
- Look: same "documentary at night" style — dark cinematic palette, warm key light, haze
  (fog), soft glow via additive sprites, slow camera drift, stop-motion stepping for
  figures; low-poly-but-lit models built in code (boats, stakes, river, mountains, bronze drum
  with engraved bands via canvas textures, silhouette figures).
- Content (storyboard written in phase 0): **c09s01 Văn Lang – trống đồng Đông Sơn** (Hùng
  kings legend told as legend, rice fields, the Đông Sơn bronze drum turning in 3D with its
  star, birds and boats patterns) and **c09s03 Bạch Đằng năm 938** (Ngô Quyền, stakes planted
  in the riverbed, tide rising hides them, enemy ships lured in, tide falls, ships stuck and
  broken on the stakes, victory; child-safe: ships break, people are never hurt on screen, no
  blood; "bên thắng tràn lên" shown as boats and flags advancing, the other side's ships
  retreating/stuck). Both follow rules A + B.
- Child-safety rules from iteration 4 apply (no gore, no weapons hitting people, no casualty
  numbers).
- Registry already lists c09 with ['c09s01', 'c09s03'] (pilot); other c09 scenes come after
  the user compares 3D vs 2D.

## Rule D (user, 2026-10-15, added mid-run) — real images first, three.js only for what has no image

Same priority as chapter 5's dinosaurs: use real licence-safe photos/paintings/artefact images
(Wikimedia Commons PD/CC0/CC BY/CC BY-SA) whenever one exists — e.g. the Ngọc Lũ / Đông Sơn
bronze drum, Bạch Đằng stakes (museum/site photos), statues/temples, landscapes of Hạ Long /
Bạch Đằng river. three.js builds ONLY what no usable image exists for (river + tide
mechanics, ships moving, camera moves through a scene, reconstructed battles). Photos can be
shown as 2D layers/reveals or used as textures/billboards inside the 3D scene.
