# ADR-0006 — three.js for chapters 6, 7, 9, 10, 11 (started as the c09 pilot)

Status: **accepted, 2026-10-15** (user decision: "làm bằng three.js có vẻ ổn", option A below). Originally proposed 2026-10-15 as a pilot on c09s01 + c09s03. Related: [iteration-5 design](../superpowers/specs/2026-10-15-iter5-recap-hints-3d-design.md), [iteration-6 design](../superpowers/specs/2026-10-15-iter6-threejs-c06-c07-c10-c11-design.md), [c09 storyboard](../superpowers/specs/2026-10-15-iter5-c09-storyboard.md), [c07 storyboard](../superpowers/specs/2026-10-15-iter6-c07-storyboard.md), [iteration-6 review](../reviews/2026-10-15-iter6-review.md), `js/core/three3d.js`, `js/fx3d/`, `vendor/three/`, `scenes/c06 c07 c09 c10 c11/`, `scenes/_archive_2d/`, `tests/test_engine_3d.py`.
Supersedes [ADR-0001](ADR-0001-graphics-route.md) (Canvas 2D route) **for chapters 6, 7, 9, 10 and 11 only**; chapters 1-5 stay Canvas 2D and are not redone.

## Context
The user asked to "try chapter 9 in the same style but built with three.js". Constraints that stay: offline (no CDN), deterministic pure rendering (ADR-0002), prebuilt TTS (ADR-0003), tablet budgets (ADR-0004), no build step, child-safe content. Rule D (user, same day): real licence-safe images first; 3D only for what no image can show.

## Decision (for the pilot)
1. **Opt-in 3D mode per scene.** A scene declares `mode: '3d'` and supplies `init3d(T, S)` + `render3d(T, b, t, S)`; the WebGL canvas sits under the 2D canvas and the normal `render` still draws overlays. Scenes of other chapters are untouched; three.js is imported lazily (`vendor/three/`, r180, MIT, byte-for-byte copy from the user's `fun-3d-game`, hashes in `SOURCE.txt`).
2. **Determinism is kept** by contract: `render3d` is a pure function of `(b, t)`; stills, check-mode digests and recap cards use composite mode (WebGL frame drawn into the 2D context, `preserveDrawingBuffer`).
3. **Headless QA** uses ANGLE/SwiftShader flags (`smoke.WEBGL_FLAGS`).
4. **Fallback:** no WebGL / import / init failure draws a friendly 2D message frame (`drawNo3d`); the story text and voice still play.
5. **Pilot scope:** c09s01 (Văn Lang, Đông Sơn drum) and c09s03 (Bạch Đằng 938: stakes, tide, stuck ships). Registry lists only these two; c09s02, s04-s06 are not built.

## Consequences
- (+) Real camera moves, light, tide and depth that 2D cut-outs cannot give; one reusable engine contract.
- (-) Heavier: SwiftShader stills take 6-15 s; tablets are unmeasured (first real-tablet test still to do); three.js adds ~1.3 MB of vendored code that only 3D scenes load; models are code-built low-poly, so looks differ from the photo-cut-out chapters; more risk of camera-in-geometry artefacts (one fixed in c09s03 b5).
- (-) Real photos (Ngọc Lũ drum, Bạch Đằng landscape) are not yet in the pilot (rule D open item).

## Decision (2026-10-15, user): option A, adopt 3D
- **Scope:** three.js (`mode: '3d'`) for **c06, c07, c09, c10, c11**; the rest of c09 (s02, s04-s06) and c08 will follow the same route when built. **Chapters 1-5 stay 2D** (frozen). **Real licence-safe images come first** (rule D): photos, paintings, artefacts and paleoart cut-outs are shown as framed cards, billboards or textures; three.js builds only what has no usable image (landscapes, water, sky, camera moves, mechanisms).
- **Iteration 6 carried it out:** c06 (3 scenes), c10 (5) and c11 (4) were rebuilt in 3D on the unchanged narration, mp3 and beat ids; c07 (5 scenes) was built new; the c09 pilot helpers were promoted into the shared kit `js/fx3d/` (c09 refactored onto it, stills byte-identical). The old 2D modules of c06/c10/c11 are kept un-routed in `scenes/_archive_2d/` (restore recipe in its README).
- **Safeguards that stay:** deterministic pure `render3d` (ADR-0002), the friendly 2D fallback when WebGL is missing, offline vendored three.js r180, tablet budgets (~150 draw calls, `T.quality`), child-safety rules of iteration 4 (no weapon aimed at or crossing people on screen, no casualty numbers), and QA through SwiftShader stills (`smoke.WEBGL_FLAGS`).
- **Still open:** nobody has run 3D on a real tablet (SwiftShader only); the user's tablet result decides the quality defaults. The heaviest scenes are c10s02 b4 (~150 draw calls) and c09s03.
- **Consequences added by the decision:** more code to maintain (`js/fx3d/` is the shared layer: change it only with `tests/test_engine_3d.py::Fx3dKitTest` and the kit copy in `D:/output/threejs-kit/` kept in step); looks differ between chapters 1-5 (2D cut-outs) and 6+ (3D) by design.
