/**
 * scenes/c09/_lib.js — chapter-9 ("Việt Nam dựng nước & giữ nước") helpers for the three.js pilot
 * scenes c09s01 and c09s03 (mode: '3d', js/core/three3d.js).
 *
 * Role:      since iteration 6 (2026-10-15) the generic pilot helpers live in the shared 3D kit
 *            js/fx3d/ (sky dome, terrain, silhouettes/billboards, camera keyframes, roofs, hulls, env
 *            map, 2D chips/pins/photo card, easing). This file re-exports them under their old names
 *            (so `L.camAt`, `L.chip`, ... in s01/s03 keep working unchanged) and keeps only what is
 *            chapter-9 specific: the ONE tide function wy(b, t) of c09s03 and its constants.
 * Inputs:    T (three host, see js/core/three3d.js header) for builders; g (2D render API) for
 *            chips; plain numbers (seconds, world metres) elsewhere.
 * Outputs:   THREE objects / textures (built once in init3d), pure numbers for render3d.
 * Invariants: PURE & DETERMINISTIC — randomness only through T.rng(seed) inside builders, never in
 *            per-frame code; per-frame helpers (camAt, wy, seg, smooth...) are pure functions of
 *            their arguments. Figures are faceless silhouettes without weapons, uniforms or real flags
 *            (iteration-4 war rules); they hold poles, oars, mallets, pestles, flags or drumsticks only.
 * Failure:   builders throw only on a broken THREE (the engine then shows its 2D fallback frame).
 */

export { TAU, FONT, clamp, lerp, seg, smooth, sseg, win, step, vnoise, mixInto, mixPal } from '../../js/fx3d/util.js';
export { camAt, setCam } from '../../js/fx3d/camera.js';
export { skyDome, setSky } from '../../js/fx3d/sky.js';
export { terrain } from '../../js/fx3d/terrain.js';
export { drawPerson, silTex, figureSprite, setFrame, faceDir, puffTex, texSprite } from '../../js/fx3d/figures.js';
export { boatRoof, saddleRoof, warmEnv, hullGeo } from '../../js/fx3d/props.js';
export { chip, photoCard, pin, dip, motes } from '../../js/fx3d/labels.js';
import { lerp, sseg } from '../../js/fx3d/util.js';

// ---------------------------------------------------------------------------------------
// c09s03 tide (THE one tide function: water, ships, stakes, fog, gauge)
// ---------------------------------------------------------------------------------------

export const TIDE_HIGH = 1.6, TIDE_LOW = -1.4, TIDE_MID = 0.4;
/** Water height (m; stake tips at 0) for beat b (intro = -1) at time t. Pure. */
export function wy(b, t) {
  const H = TIDE_HIGH, L = TIDE_LOW;
  if (b < 0 || b === 0) return H;
  if (b === 1) { // tide demo: high -> low -> high -> low (held)
    if (t < 1) return H;
    if (t < 4.5) return lerp(H, L, sseg(t, 1, 4.5));
    if (t < 8) return lerp(L, H, sseg(t, 4.5, 8));
    return lerp(H, L, sseg(t, 9.5, 13.5));
  }
  if (b === 2) return lerp(L, H, sseg(t, 8.2, 14));          // stakes planted at low tide, then hidden
  if (b === 3) return lerp(H, -0.6, sseg(t, 11, 15.6));      // lure at high tide, then the ebb
  return -0.6;                                                // b4 (victory) and later: ships stay stuck
}
/** Keel clearance of a big ship (hull bottom = y - SHIP_DRAFT). */
export const SHIP_DRAFT = 0.9;
