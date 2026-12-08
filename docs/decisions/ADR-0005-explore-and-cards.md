# ADR-0005 — "Khám phá thêm" explore scenes and "Sổ sưu tập" cards (layers 2 and 3)

Status: accepted, 2026-10-12. Related: [iteration-3 spec](../superpowers/specs/2026-10-12-iter3-explore-cards-design.md),
[storyboard](../superpowers/specs/2026-10-12-iter3-storyboard.md), `js/core/explore.js`, `js/core/targets.js`, `js/core/cards.js`,
`js/ui/reveal.js`, `js/ui/cards.js`, `js/ui/cardart.js`, `tests/test_explore_cards.py`, `tests/test_narration.py`.

## Context

The family liked the film-like chapters 1 to 5 (25 scenes). The child asked "what if I want to go deeper into one small chapter,
e.g. the Jurassic?". The user chose to build layer 3 (collectible cards) and layer 2 (deep-dive scenes) for the small chapters of
chapters 1 and 5 first, as a trial, and to leave layer 4 (AI questions) for later. Constraints that stay: offline, deterministic pure
`render(g, b, t, S)` (ADR-0002), prebuilt TTS (ADR-0003), tablet budgets (ADR-0004), child-safe and fact-checked content.

## Decision

1. **Explore scenes are ordinary scenes with a derived id.** `<parent id>x<n>`; module `scenes/cXX/sYYx<n>.js`; same scene contract. Their
   narration, titles, parent, order, icon and awarded cards live in `content/explore/cXX.json`, a file separate from the main
   narration so the approved chapter text is never touched. There is no registry: the loader derives "explores of a parent" from that
   file (file order = display order). `make_voice.py --explore` voices them into the same manifest (key `<exploreId>-<beatId>`).
2. **Three entry points**, none of which changes how the main story plays: engine-drawn pulsing rings (`explore:` list in the parent module,
   shown only while the parent waits for a tap, tap inside = open, tap elsewhere = advance), the parent's end card, chips on the chapter page.
   The rings are an engine overlay, so scenes stay pure and never learn where the pointer is.
3. **Return path** is stored in sessionStorage and returns the child to the parent at the *held end* of the beat they left
   (`#/s/<parent>?at=k`, player `startAt:{beat, held:true}`), so nothing is replayed and the next tap continues the story.
4. **Reveal beats** (`reveal:{cover, need, hint}`) are an engine feature: a procedurally textured cover canvas above the stage that the child
   erases by rubbing (mouse, pen, touch). It ends at `need` cleared, after 25 s or on "Tiếp ▶"; only then does the beat clock and narration
   start. The scene's render stays pure and complete; still/check mode skips the cover. Rubbing never advances the story.
5. **Cards are data, not code.** One file `content/cards/cards.json`; a card is unlocked by a beat of a main or an explore scene (or by an
   explore's `cards:[...]` at its end); progress is a `localStorage` map `htls.cards.v1` (try/catch, in-memory fallback; without storage
   cards simply do not persist). The card total shown anywhere is `cards.length`. Locked cards show a silhouette and where to find them.
   Card read-aloud mp3s live in `assets/audio/cards/` and are referenced from the same manifest (`card-<id>`, file `../cards/<id>.mp3`).
6. **Single writer for parent rings.** The `explore:` block of a parent module is written by one integration step; builders never edit
   parent scenes. The block is kept in a literal form that a stdlib test parses.
7. **Subtitle splitting must respect numbers** (`5.500`); implemented with a mask, not regex lookbehind, to stay safe on older Safari.
8. **Layer 4 (AI Q&A) is out of scope**: it needs a runtime AI call, which conflicts with "offline, no runtime network".

## Alternatives considered

- *Put explores into `js/content/chapters.js` or a registry file:* two sources of truth for titles and order; rejected.
- *Let scenes read the pointer for reveal or targets:* breaks render purity and the "any frame at any t" guarantee; rejected.
- *Hard-code "28 cards" in the UI:* the count changed during the build (28 -> 29); the UI reads the data.
- *One big "encyclopedia" scene per chapter:* long, hard to keep child-sized; separate 2-3 beat scenes are easier to build in parallel and to skip.
- *Store the return point in the URL only:* a card's "Xem cảnh" and the chapter chip both need a different "back" target; sessionStorage plus an explicit `from`.

## Consequences

- Adding explores or cards for another chapter is data plus scenes plus one integration step, with no engine change (MAINTAINERS section 9).
- `tests/test_explore_cards.py` and `tests/test_narration.py` pin the cross-references, counts and content rules; smoke covers every explore and the card data.
- Not automated: reveal rubbing, return-path behaviour in a real browser (verified once by the Q9 review with CDP mouse and touch events, never on a real tablet), and the subtitle-band clearance of labels (checked by eye on stills).
- Known soft spots recorded in the iteration-3 review: a few wording tweaks, visual polish, `seen` is set when the first beat starts, `htls.return.v1` can be stale when an explore is opened from a card's "Xem cảnh".
