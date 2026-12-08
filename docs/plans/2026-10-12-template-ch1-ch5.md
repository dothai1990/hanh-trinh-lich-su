# Plan — template + chapter 1 + chapter 5 (2026-10-12)

Spec: `docs/superpowers/specs/2026-10-12-hanh-trinh-lich-su-design.md` (the contract).
Run by one Workflow orchestrator ("htls-build"); the main session stays thin and only
verifies + reports.

## Phase → model

| Phase | Task (agent) | Model (effort) | Why |
|---|---|---|---|
| 1 Foundation | T1 engine | Opus 5.5 (medium) | foundation every scene builds on; player state machine, audio sync, deterministic renderer |
| 1 Foundation | T2 launcher + QA tools | Sonnet (medium) | small, well specified |
| 1 Foundation | T3 narration + voice | Sonnet (high) | Vietnamese writing for kids + fact guard-rails |
| 1 Foundation | T4 images | Sonnet (medium) | Commons search, licence check, cut-outs |
| 2 Chapters | T5 chapter 1 scenes | Sonnet (high) | execute against the contract |
| 2 Chapters | T6 chapter 5 scenes | Sonnet (high) | execute against the contract |
| 3 Check | T7 review | Opus 5.5 (high) | one fresh-context reviewer (code + visuals + facts + licences) |
| 3 Check | T8 docs | Sonnet (medium) | docs from the real code |
| 4 Fix | T9 fix blocking/major findings | Sonnet (high) | escalate to Opus only after 2 misses |

## File ownership (parallel agents never write the same file)

| Task | Owns |
|---|---|
| T1 engine | `index.html`, `css/**`, `js/**`, `scenes/_demo/**`, `assets/img/_test/**` |
| T2 launcher/QA | `serve.py`, `play.bat`, `tools/smoke.py`, `tools/shots.py`, `tests/test_serve.py`, `tests/test_qa_tools.py`, `.gitignore` |
| T3 narration | `content/narration/**`, `tools/make_voice.py`, `assets/audio/**`, `tests/test_make_voice.py`, `tests/test_narration.py` |
| T4 images | `tools/fetch_images.py`, `tools/cutout.py`, `assets/img/c01/**`, `assets/img/c05/**`, `assets/img/_src/**`, `assets/credits.json`, `tests/test_cutout.py` |
| T5 ch1 | `scenes/c01/**` |
| T6 ch5 | `scenes/c05/**` |
| T7 review | nothing (read-only; writes `docs/reviews/2026-10-12-review.md` only) |
| T8 docs | `README.md`, `AGENTS.md`, `docs/MAINTAINERS.md`, `docs/OPERATIONS.md`, `docs/decisions/**`, `docs/HANDOFF.md` |
| T9 fix | whatever the findings name |

## Tasks & acceptance

- **T1 engine** — everything in spec §3.1–3.2, 3.6–3.9, §4, §5 that lives in JS/HTML/CSS.
  Accept: `_demo` scene exercises every `g.fx` member + `g.creature` on the `_test`
  placeholder; still-frame + `?check=_demo` work in headless Edge; no console errors.
- **T2 launcher/QA** — spec §7 tools + §8 launcher. Accept: unit tests pass; smoke.py
  works against the engine's check page contract (test with a stub page if the engine is
  not there yet); close-first proven by tests.
- **T3 narration** — spec §3.3–3.4 + storyboard §6 (47 beats: c01 = 4,4,4,4,5; c05 =
  4,4,4,5,4,5). Accept: JSON valid, ids/counts exact, fact guard-rails hold, all mp3
  generated, manifest written, tests pass.
- **T4 images** — spec §3.5 for every creature in §6 + NASA photos for c01. Accept: every
  image licence-checked and credited, cut-outs clean (viewed), meta ranges sensible.
- **T5/T6 chapters** — one module per scene per storyboard; screenshots reviewed for every
  beat; `?check=c01s..`/`c05s..` pass.
- **T7 review** — runs unit tests + smoke + screenshots; returns findings with severity.
- **T8 docs** — spec §9 list.
- **T9 fix** — fix blocker/major findings, re-run tests + smoke.

Main session afterwards: run unit tests + smoke itself, look at a handful of screenshots,
report honestly to the user (what works, what is rough, what's next).
