/**
 * js/fx/overlay.js — full-frame atmosphere: fog, vignette, film grain (spec §3.2, §5).
 *
 * Role:      screen-space finishing layers. The engine itself calls vignette + grain after
 *            each scene render (per scene `style`); scenes may also call them directly.
 * Inputs:    g + params.
 *   fog(g, alpha, color='#8a8f98', o={from:0.35})  vertical haze, denser towards the bottom
 *                                                 (`from` = 0..1 height where it starts)
 *   vignette(g, s=1)                               darkened edges, strength s (0..1.5)
 *   grain(g, t, amount=0.05)                       animated film grain (12 fps, 4 tiles)
 * Outputs:   draws on g.ctx in screen space (ignores any active camera transform).
 * Invariants: deterministic — grain tiles come from a seeded generator, frame picked by t.
 * Failure:   non-positive strength draws nothing.
 */
import { rgba, clamp } from '../core/anim.js';
import { makeCanvas } from '../core/canvas.js';
import { rng } from '../core/rng.js';

/** Run fn with the context reset to logical screen coordinates (no camera). */
function screen(g, fn) {
  const ctx = g.ctx;
  ctx.save();
  ctx.setTransform(g.scale, 0, 0, g.scale, 0, 0);
  try { fn(ctx); } finally { ctx.restore(); }
}

export function fog(g, alpha, color = '#8a8f98', o = {}) {
  if (alpha <= 0) return;
  const from = clamp(o.from ?? 0.35, 0, 1);
  screen(g, (ctx) => {
    const gr = ctx.createLinearGradient(0, g.H * from, 0, g.H);
    gr.addColorStop(0, rgba(color, 0));
    gr.addColorStop(0.55, rgba(color, alpha * 0.6));
    gr.addColorStop(1, rgba(color, alpha));
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, g.W, g.H);
    ctx.fillStyle = rgba(color, alpha * 0.18);
    ctx.fillRect(0, 0, g.W, g.H);
  });
}

export function vignette(g, s = 1) {
  if (s <= 0) return;
  screen(g, (ctx) => {
    const cx = g.W / 2, cy = g.H / 2;
    const gr = ctx.createRadialGradient(cx, cy, g.H * 0.38, cx, cy, g.W * 0.62);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(0.6, `rgba(0,0,0,${clamp(0.28 * s, 0, 1)})`);
    gr.addColorStop(1, `rgba(0,0,0,${clamp(0.78 * s, 0, 1)})`);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, g.W, g.H);
  });
}

let tiles = null;
function grainTiles() {
  if (tiles) return tiles;
  tiles = [];
  const r = rng('grain');
  for (let k = 0; k < 4; k++) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = (r() * 255) | 0;
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    tiles.push(c);
  }
  return tiles;
}

export function grain(g, t, amount = 0.05) {
  if (amount <= 0) return;
  const tl = grainTiles();
  const frame = Math.floor(t * 12);
  const tile = tl[((frame % 4) + 4) % 4];
  screen(g, (ctx) => {
    const pat = ctx.createPattern(tile, 'repeat');
    if (!pat) return;
    const r = rng(frame);
    // offset the pattern so consecutive identical tiles still move
    if (pat.setTransform && typeof DOMMatrix !== 'undefined') {
      pat.setTransform(new DOMMatrix().translate((r() * 256) | 0, (r() * 256) | 0));
    }
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = clamp(amount * 1.6, 0, 1);
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, g.W, g.H);
  });
}
