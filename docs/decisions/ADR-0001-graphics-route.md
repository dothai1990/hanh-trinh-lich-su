# ADR-0001 — Graphics route: code-drawn cosmos + free-licensed images for creatures

Status: accepted, 2026-10-12 (user decision); **superseded for chapters 6, 7, 9, 10 and 11 by [ADR-0006](ADR-0006-threejs-pilot.md)** (2026-10-15, three.js); still the route for chapters 1-5. Related: spec section 1 and 3.5.

## Context

The user asked for "bán tả thực" (semi-realistic) visuals: a beautiful universe, with creatures and people as silhouettes or cartoon,
and to reuse free images from Google for creatures and people where possible. Constraints: offline app, no Node, no paid or AI image
service, a child audience, a small agent team producing 11 scenes in parallel.

## Options considered (from the estimate)

- **A. Code-drawn world (Canvas 2D) + free images for creatures.** Cosmos, light, particles, landscapes drawn in code; creatures are cut-outs from
  Wikimedia Commons / NASA animated as puppets (strip bending). Chosen.
- **B. Fully drawn in code, creatures as vector silhouettes.** Lowest risk and no licensing, but dinosaurs would look crude and every species needs hand-built shapes.
- **C. AI-generated images/video.** Best looks per scene but needs a paid/online generator, hurts reproducibility and licence clarity, inconsistent style, not available offline to future maintainers. Non-goal for now.
- **D. 3D / WebGL.** Highest ceiling, highest cost and risk (no Node, no asset pipeline, performance on an unknown family device).

## Decision

Route A. "Discovery documentary at night" look: dark cinematic palette, additive glow, grain, vignette, slow camera drift. Where no good
image exists, draw a silhouette. "Images from Google" is implemented through Wikimedia Commons, because Google's Creative Commons filter mostly lands there and the Commons API returns
author and licence data.

## Consequences

- Only Public Domain, CC0, CC BY, CC BY-SA images ship; all are credited in `assets/credits.json` and shown in the app (BY/BY-SA obligations).
  We modify images (cut-outs), hence no ND.
- Image quality is bounded by what Commons has (e.g. pteranodon is a wings-up glide, the chicken is a GrabCut rooster, ichthyosaur plain grey).
- A custom puppet system (`js/fx/creature.js`) is needed; its limits (slats on long necks) led c05 to its own `puppet()`.
- Switching route later (e.g. to AI art) only changes `assets/img/**` and `fetch_images.py`, as long as `meta.json` keeps its keys.
