# Plan — iteration 3: explore scenes (layer 2) + cards (layer 3) for chapters 1 & 5

Specs: `docs/superpowers/specs/2026-10-12-iter3-explore-cards-design.md` (engine/UI contract)
+ `docs/superpowers/specs/2026-10-12-iter3-storyboard.md` (content contract: 33 explores,
93 beats, 6 reveal beats, 29 cards, 13 extra images, 4 work packages, ready `explore` lists).
Starts only after iteration 2 (`htls-iter2`) has finished. Orchestrator: Workflow "htls-iter3".

## Phase → model

| Phase | Task | Model (effort) | Why |
|---|---|---|---|
| A | Q1 engine/UI: explore targets, startAt/return, breadcrumb, reveal interaction, cards book/detail/toast/unlock, smoke coverage | Opus 5.5 (medium) | player state-machine changes + new input mode |
| A | Q2 narration: content/explore/c01+c05.json, content/cards/cards.json, make_voice for explores + cards | Sonnet (high) | Vietnamese for a young child + guard-rails |
| A | Q3 images: 13 extra | Sonnet (medium) | same pipeline |
| B | Q4–Q7 explore builders WP1–WP4 | Sonnet (high) ×4 | execute against the contracts |
| C | Q8 integration: `explore: [...]` into the 11 parent scenes, hold-frame position check | Sonnet (medium) | one writer for parent scenes |
| D | Q9 review | Opus 5.5 (high) | one fresh reviewer |
| E | Q10 fix + docs (MAINTAINERS/AGENTS/OPERATIONS/README/HANDOFF + skill notes) | Sonnet (high) | |

## File ownership

| Task | Owns |
|---|---|
| Q1 | `index.html`, `css/**`, `js/**`, `scenes/_demo/**`, `tools/smoke.py`, `tools/shots.py`, `tests/test_qa_tools.py`, new `tests/test_explore_cards.py` |
| Q2 | `content/explore/**`, `content/cards/**`, `content/narration/**` (only if a respelling must be shared), `tools/make_voice.py`, `assets/audio/**`, `tests/test_narration.py`, `tests/test_make_voice.py` |
| Q3 | `tools/fetch_images.py`, `tools/cutout.py`, `assets/img/c01/**`, `assets/img/c05/**` (new files + meta entries only), `assets/img/_src/**`, `assets/credits.json`, `tests/test_cutout.py` |
| Q4–Q7 | their `scenes/cXX/sYYx*.js` + `scenes/cXX/_explore_wpN.js` (never the chapter `_lib.js`, never parent scenes) |
| Q8 | `scenes/c01/s0[1-5].js`, `scenes/c05/s0[1-6].js` (explore lists only) |
| Q9 | read-only; `docs/reviews/2026-10-12-iter3-review.md` |
| Q10 | anything the findings name + docs + `D:/Users/thaidv/.claude/skills/canvas-doc-animation/**` |
