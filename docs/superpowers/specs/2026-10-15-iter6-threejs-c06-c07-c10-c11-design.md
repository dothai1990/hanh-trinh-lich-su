# Iteration 6 — three.js for chapters 6, 7, 10, 11 (2026-10-15)

User decision 2026-10-15 after the c09 pilot: "làm bằng three.js có vẻ ổn" → rebuild c06, c10,
c11 in three.js and build the new chapter c07 in three.js. Chapters 1–5 stay 2D (not redone).
c09 pilot stays as is (rest of c09 later).

## Rules (all still apply)
- Rule A (hints = what the tap shows next), Rule B (recap beat last, teaser only there),
  Rule C (no viewer age), Rule D (REAL licence-safe images first — photos/paintings/artefacts/
  paleoart cut-outs as billboards, textures or framed "ảnh thật" cards; three.js builds only
  what has no usable image: landscapes, water, sky, camera moves, mechanisms, reconstructions).
- Child-safety war rules (iteration 4 design) are hard rules — c10s02, c11s02.
- Tablet budgets: modest triangles/draw calls (~≤150 draw calls), honour T.quality.

## Reuse, don't redo
- c06, c10, c11: narration JSON + mp3 (incl. recap beats) are KEPT unchanged; beat ids,
  counts and durations stay; only the pictures are rebuilt as `mode: '3d'` scenes. Hints may
  be reworded only if the new picture changes what the next beat shows (rule A).
- Existing images in assets/img/c06|c10|c11 (+ credits) are reused (billboards/cards).
- The old 2D modules are archived (copied, not deleted) to `scenes/_archive_2d/<ch>/` with a
  README note; the loader never loads them.

## Shared 3D kit (first, before the builders)
Promote the c09 pilot helpers into `js/fx3d/` (one small module per concern): terrain/
mountains, water + tide surface, sky/fog/light presets ("night", "dawn", "golden", "underwater",
"ice-age", "space"), photo billboard / framed photo card (texture from an asset id), cut-out
creature/person billboard driven like g.creature (bob/walk/tail via shader-free vertex
offsets or stepped frames), low-poly prop builders (boats/ships, buildings, trees/ferns,
stakes), pinned 2D labels helper, camera rigs (orbit, dolly, flyover, deterministic paths),
disposal helpers. c09 is refactored onto the kit with no visible change. Documented in
MAINTAINERS §10 + module headers.

## Chapter 7 — Tổ tiên loài người (new; 5 scenes + recap beats)
Framework scenes: Lucy đứng thẳng · Công cụ đá · Chinh phục lửa · Homo sapiens & tranh hang
động · Rời châu Phi. Storyboard written in phase 0 (beats, 3D shots, images, guard-rails:
hominin dates hedged, Lucy ~3,2 triệu năm, "tổ tiên" wording careful — we are relatives not
descendants of every species shown; cave art Chauvet/Lascaux ~36.000/~17.000 năm; out of
Africa ~60.000–70.000 năm (hedged); fire use ~1 triệu năm hedged). Real images first: Lucy
skeleton cast photo, museum hominin reconstructions (licence-checked), stone-tool photos,
cave-painting photos (PD/CC), footprint (Laetoli) photo.
