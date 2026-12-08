**STATUS: DONE 2026-10-26.** Steps 1-6 finished: people converted in c06/c07/c10/c11, review written, M1-M9 fixed (see the HANDOFF top entry). Nothing to resume here.

# RESUME — convert people in c06, c07, c10, c11 to the A+B rule (started 2026-10-26)

User request 2026-10-26: "chuyển người ở chương 6/7/10/11 sang kiểu A+B". A = CC0 Quaternius glTF
characters (js/fx3d/characters.js) for crowds/stock motions; B = rounded code people
(makeRoundPerson) for era-specific actions. No boxy/stick/peg figures near the camera; nobody floating.
Only the PEOPLE change: scenes, narration, timing, hints, images stay as they are.

The PC is shut down periodically. Each step below is one bounded agent; a step is done when its
check passes. Relaunch only unfinished steps (new agents, never resumeFromRunId).

| # | Step | Done when |
|---|---|---|
| 1 | c06 people (mainly c06s03 ice-age humans) | no boxy/stick people in c06 stills; `smoke --check c06s01,c06s02,c06s03` PASS |
| 2 | c07 people (all 5 scenes) | same for c07s01–s05 |
| 3 | c10 people (all 5 scenes) | same for c10s01–s05; c10s02 b4 lance rule still holds |
| 4 | c11 people (all 4 scenes) | same for c11s01–s04; c11s02 child-safety still holds |
| 5 | Opus review of 1–4 | `docs/reviews/2026-10-26-people-ab-review.md` exists |
| 6 | Fix + docs | HANDOFF top entry "people A+B converted"; full smoke PASS |
