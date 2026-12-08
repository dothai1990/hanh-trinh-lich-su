/**
 * js/fx/glow.js — light effects: glow, flash, shockwave, rays, lensFlare (spec §3.2 g.fx).
 *
 * Role:      additive light primitives for "big moments" (flash -> bloom -> shockwave).
 * Inputs:    g (render API: g.ctx, g.W, g.H) + per-effect params (logical 1920×1080 px).
 * Outputs:   draws on g.ctx; returns nothing.
 *   glow(g, x, y, r, color='#fff', alpha=1)                  additive radial glow
 *   flash(g, alpha, color='#fff')                            full-screen flash (source-over)
 *   shockwave(g, x, y, p, maxR, color='#fff', width=40)      expanding ring, p 0..1 (none at 0/1)
 *   rays(g, x, y, {count=14, length=1100, alpha=0.25, t=0, color='#fff', spread=0.06, seed=7})
 *   lensFlare(g, x, y, alpha=1)                              source glow + ghosts + streak
 * Invariants: every call saves/restores ctx state; deterministic for equal inputs.
 * Failure:   alpha <= 0 or radius <= 0 -> draws nothing; never throws on bad colours.
 */
import { rgba, clamp, ease } from '../core/anim.js';
import { glowSprite } from '../core/canvas.js';
import { rng } from '../core/rng.js';

export function glow(g, x, y, r, color = '#ffffff', alpha = 1) {
  if (alpha <= 0 || r <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

export function flash(g, alpha, color = '#ffffff') {
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

export function shockwave(g, x, y, p, maxR, color = '#ffffff', width = 40) {
  if (p <= 0 || p >= 1 || maxR <= 0) return;
  const ctx = g.ctx;
  const r = maxR * ease.outCubic(p);
  const a = Math.pow(1 - p, 1.3);
  const w = width * (0.6 + p * 1.4);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const inner = Math.max(0, r - w);
  const gr = ctx.createRadialGradient(x, y, inner, x, y, r + w * 0.5);
  gr.addColorStop(0, rgba(color, 0));
  gr.addColorStop(0.55, rgba(color, 0.08 * a));
  gr.addColorStop(0.85, rgba(color, 0.9 * a));
  gr.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(x, y, r + w * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function rays(g, x, y, o = {}) {
  const { count = 14, length = 1100, alpha = 0.25, t = 0, color = '#ffffff', spread = 0.06, seed = 7 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  const r = rng(seed);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const base = (i / count) * Math.PI * 2 + r() * 0.5;
    const ang = base + t * 0.04 * (r() < 0.5 ? -1 : 1);
    const len = length * (0.55 + 0.45 * r()) * (0.85 + 0.15 * Math.sin(t * (0.6 + r()) + i));
    const sp = spread * (0.5 + r());
    const a = alpha * (0.5 + 0.5 * Math.sin(t * (0.4 + r() * 0.8) + r() * 6)) ;
    const gr = ctx.createLinearGradient(x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    gr.addColorStop(0, rgba(color, clamp(a, 0, 1)));
    gr.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang - sp) * len, y + Math.sin(ang - sp) * len);
    ctx.lineTo(x + Math.cos(ang + sp) * len, y + Math.sin(ang + sp) * len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

const GHOSTS = [
  { k: 0.35, r: 40, c: '#7fd7ff', a: 0.18 },
  { k: 0.6, r: 90, c: '#a07bff', a: 0.10 },
  { k: 0.9, r: 26, c: '#ffd27f', a: 0.22 },
  { k: 1.25, r: 140, c: '#5fffd0', a: 0.07 },
  { k: 1.55, r: 55, c: '#ff8fb0', a: 0.12 },
];

export function lensFlare(g, x, y, alpha = 1) {
  if (alpha <= 0) return;
  const ctx = g.ctx;
  const cx = g.W / 2, cy = g.H / 2;
  glow(g, x, y, 260, '#fff4dc', 0.9 * alpha);
  glow(g, x, y, 70, '#ffffff', alpha);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // anamorphic streak
  const sg = ctx.createLinearGradient(x - 900, y, x + 900, y);
  sg.addColorStop(0, rgba('#6fc8ff', 0));
  sg.addColorStop(0.5, rgba('#bfe6ff', 0.55 * alpha));
  sg.addColorStop(1, rgba('#6fc8ff', 0));
  ctx.fillStyle = sg;
  ctx.fillRect(x - 900, y - 3, 1800, 6);
  ctx.globalAlpha = 0.5 * alpha;
  ctx.fillRect(x - 600, y - 10, 1200, 20);
  ctx.restore();
  // ghosts along the line through the screen centre
  for (const gh of GHOSTS) {
    const gx = x + (cx - x) * 2 * gh.k, gy = y + (cy - y) * 2 * gh.k;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(gx, gy, gh.r * 0.2, gx, gy, gh.r);
    gr.addColorStop(0, rgba(gh.c, gh.a * 0.4 * alpha));
    gr.addColorStop(0.8, rgba(gh.c, gh.a * alpha));
    gr.addColorStop(1, rgba(gh.c, 0));
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(gx, gy, gh.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
