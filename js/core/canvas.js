/**
 * js/core/canvas.js — offscreen canvas helpers shared by core and fx modules.
 *
 * Role:      create offscreen canvases and cached glow sprites.
 * Inputs:    sizes, colours.
 * Outputs:   makeCanvas(w,h) -> HTMLCanvasElement; glowSprite(color) -> 128×128 canvas
 *            with a soft radial falloff (white core tinted to `color`), cached per colour.
 *            quantizeRgb([r,g,b], step=8) -> channels snapped to multiples of `step`.
 * Invariants: sprites are deterministic and never mutated after creation. The sprite
 *            cache is keyed by the colour quantised to steps of 8 per channel and is an
 *            LRU capped at SPRITE_CACHE_MAX (64 × 64 KB) — per-frame mixed colours (palette
 *            transitions) can no longer grow it without limit (review m3).
 * Failure:   throws only if the browser cannot create a canvas (no DOM).
 */
import { parseColor } from './anim.js';

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

const sprites = new Map();
export const SPRITE_CACHE_MAX = 64;
const rawKeys = new Map(); // colour string -> quantised key (bounded too)

export const quantizeRgb = ([r, g, b], step = 8) =>
  [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v / step) * step)));

/** Soft additive glow sprite (128 px) for `color`; draw it scaled with drawImage. */
export function glowSprite(color = '#ffffff') {
  const raw = String(color);
  let key = rawKeys.get(raw);
  if (!key) {
    key = quantizeRgb(parseColor(color)).join(',');
    if (rawKeys.size >= 512) rawKeys.delete(rawKeys.keys().next().value);
    rawKeys.set(raw, key);
  }
  let s = sprites.get(key);
  if (s) { sprites.delete(key); sprites.set(key, s); return s; } // LRU touch
  s = makeCanvas(128, 128);
  const ctx = s.getContext('2d');
  const [r, g, b] = key.split(',').map(Number);
  const gr = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${Math.min(255, r + 120)},${Math.min(255, g + 120)},${Math.min(255, b + 120)},1)`);
  gr.addColorStop(0.12, `rgba(${r},${g},${b},0.85)`);
  gr.addColorStop(0.35, `rgba(${r},${g},${b},0.32)`);
  gr.addColorStop(0.7, `rgba(${r},${g},${b},0.07)`);
  gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 128, 128);
  sprites.set(key, s);
  while (sprites.size > SPRITE_CACHE_MAX) sprites.delete(sprites.keys().next().value);
  return s;
}
