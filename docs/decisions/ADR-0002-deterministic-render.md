# ADR-0002 — Deterministic, pure scene rendering

Status: accepted, 2026-10-12. Related: spec 3.1, 3.2, 3.9; `js/core/rng.js`, `js/core/stage.js`, `js/core/check.js`.

## Context

Scenes are animations driven by user clicks, with narration of unpredictable length (11-23 s) against 7-12 s of animation. The same scene must be
rendered in the live player, in thumbnails, in headless screenshots at arbitrary times, and in smoke checks. Scenes are written in parallel by different agents.

## Decision

`render(g, b, t, S)` is a pure function of `(b, t)`:
- all randomness through `g.rng(seed)` (mulberry32), never `Math.random`;
- no clock (`Date`, `performance.now`), no audio, no DOM, no mutation of `S` after `init`;
- particles are analytic (position = closed-form function of `t`), no stored simulation state;
- every frame shows the whole composition (earlier beats in their end state) and stays correct for `t` beyond `duration`;
- caching is allowed only through `g.layer` (built once, deterministic) or read-only memo tables.

## Consequences

- Screenshots at any `(beat, t)` (`tools/shots.py`) are exact and repeatable; thumbnails come from `render(-1, 1)`.
- Seeking, replay and "previous beat" are free; there is no simulation to rewind.
- The smoke check can render several times per beat and compare digests (warns "not deterministic").
- Cost: no incremental physics; effects must be expressible as functions of time. Complex looks are baked into layers or approximated analytically.
- Stop-motion feel comes from `g.stepped(t, fps)`, not from state.
- Rule enforcement: smoke check plus review (grep for `Math.random` and `Date` in `scenes/` and `js/fx/`).
