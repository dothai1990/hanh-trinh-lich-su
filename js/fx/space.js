/**
 * js/fx/space.js — starfield and nebula (spec §3.2 g.fx.starfield, g.fx.nebula).
 *
 * Role:      cosmic backdrops.
 * Inputs:    g + options (logical px).
 *   starfield(g, {seed=1, count=500, t=0, depth=1, twinkle=0.5, alpha=1, drift={x:0,y:0},
 *                 color='#ffffff', area={x:0,y:0,w:W,h:H}, thin=1 (quality thinning, set by g.fx)})
 *       Stars live in `area` (default: the screen) and wrap around it; drift is px/s scaled
 *       by each star's depth (0.15..1) × `depth` (parallax). Bright stars get a glow sprite.
 *   nebula(g, seed, {w=1024, h=1024, colors=['#1b1446','#7a2d8c','#ff8a5c'], scale=1,
 *                    density=0.55, warp=1}) -> HTMLCanvasElement
 *       Cloudy fBm value-noise image with alpha; cached through g.layer per scene. The
 *       caller draws it (drawImage) where/how it likes — e.g. with 'lighter'.
 * Invariants: deterministic; star tables are memoised per (seed,count,area) — read-only.
 * Failure:   count <= 0 or alpha <= 0 draws nothing.
 */
import { rng } from '../core/rng.js';
import { parseColor, clamp, lerp } from '../core/anim.js';
import { glowSprite, makeCanvas } from '../core/canvas.js';
import { keep } from './particles.js';

const starTables = new Map();
const TINTS = ['#ffffff', '#cfe0ff', '#ffe8c8', '#bcd2ff', '#fff2e0', '#ffd6d0'];

function starTable(seed, count) {
  const key = seed + ':' + count;
  let tab = starTables.get(key);
  if (tab) return tab;
  const r = rng('stars:' + seed);
  tab = [];
  for (let i = 0; i < count; i++) {
    const z = 0.15 + 0.85 * Math.pow(r(), 1.8);
    const big = r() < 0.035;
    tab.push({
      u: r(), v: r(), z,
      size: big ? 1.6 + r() * 1.6 : 0.5 + r() * 1.3 * z,
      big,
      tw: 0.4 + r() * 2.2, ph: r() * Math.PI * 2,
      tint: TINTS[Math.floor(r() * TINTS.length)],
      bright: 0.35 + 0.65 * r(),
    });
  }
  starTables.set(key, tab);
  if (starTables.size > 64) starTables.delete(starTables.keys().next().value);
  return tab;
}

const mod = (a, n) => ((a % n) + n) % n;

export function starfield(g, o = {}) {
  const { seed = 1, count = 500, t = 0, depth = 1, twinkle = 0.5, alpha = 1, drift = { x: 0, y: 0 }, color = '#ffffff', thin = 1 } = o;
  if (count <= 0 || alpha <= 0) return;
  const area = o.area || { x: 0, y: 0, w: g.W, h: g.H };
  const ctx = g.ctx;
  const tab = starTable(seed, count);
  const [cr, cg, cb] = parseColor(color);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < tab.length; i++) {
    const s = tab[i];
    if (thin < 1 && !s.big && !keep(i, thin)) continue; // quality thinning keeps the bright stars
    const k = s.z * depth;
    const x = area.x + mod(s.u * area.w + (drift.x || 0) * t * k, area.w);
    const y = area.y + mod(s.v * area.h + (drift.y || 0) * t * k, area.h);
    const tw = 1 - twinkle * 0.5 * (1 + Math.sin(t * s.tw * 2 + s.ph));
    const a = clamp(alpha * s.bright * tw * (0.35 + 0.65 * s.z), 0, 1);
    if (a < 0.02) continue;
    const [tr, tg, tb] = parseColor(s.tint);
    ctx.globalAlpha = a;
    ctx.fillStyle = `rgb(${(tr * cr / 255) | 0},${(tg * cg / 255) | 0},${(tb * cb / 255) | 0})`;
    const sz = s.size;
    if (sz < 1.2) {
      ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
    } else {
      ctx.beginPath();
      ctx.arc(x, y, sz * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (s.big) {
      ctx.globalAlpha = a * 0.55;
      const gr = sz * 9;
      ctx.drawImage(glowSprite(s.tint), x - gr, y - gr, gr * 2, gr * 2);
      // tiny diffraction cross
      ctx.globalAlpha = a * 0.35;
      ctx.fillRect(x - sz * 7, y - 0.5, sz * 14, 1);
      ctx.fillRect(x - 0.5, y - sz * 7, 1, sz * 14);
    }
  }
  ctx.restore();
}

// ---- nebula --------------------------------------------------------------
function valueNoise(seed) {
  const r = rng('noise:' + seed);
  const P = 256;
  const vals = new Float32Array(P * P);
  for (let i = 0; i < vals.length; i++) vals[i] = r();
  const at = (x, y) => vals[mod(y, P) * P + mod(x, P)];
  const sm = (x) => x * x * (3 - 2 * x);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = sm(x - xi), yf = sm(y - yi);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return lerp(lerp(a, b, xf), lerp(c, d, xf), yf);
  };
}

function fbm(n, x, y, oct = 5) {
  let s = 0, a = 0.5, f = 1, norm = 0;
  for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f); norm += a; a *= 0.5; f *= 2.03; }
  return s / norm;
}

export function nebula(g, seed, o = {}) {
  const { w = 1024, h = 1024, colors = ['#1b1446', '#7a2d8c', '#ff8a5c'], scale = 1, density = 0.55, warp = 1 } = o;
  const key = `nebula:${seed}:${w}x${h}:${colors.join(',')}:${scale}:${density}:${warp}`;
  return g.layer(key, w, h, (ctx) => {
    // compute at quarter-ish resolution then upscale smoothly (cheap, and clouds are soft)
    const lw = Math.max(32, Math.round(w / 3)), lh = Math.max(32, Math.round(h / 3));
    const small = makeCanvas(lw, lh);
    const sctx = small.getContext('2d');
    const img = sctx.createImageData(lw, lh);
    const n1 = valueNoise(seed), n2 = valueNoise(seed + ':w');
    const pal = colors.map(parseColor);
    const fs = 4 / scale;
    for (let j = 0; j < lh; j++) {
      for (let i = 0; i < lw; i++) {
        const u = (i / lw) * fs, v = (j / lh) * fs;
        const wx = fbm(n2, u + 3.1, v + 1.7, 3) * 2.2 * warp;
        const wy = fbm(n2, u + 7.4, v + 5.2, 3) * 2.2 * warp;
        let d = fbm(n1, u + wx, v + wy, 5);
        // radial falloff so the cloud sits inside the canvas
        const dx = i / lw - 0.5, dy = j / lh - 0.5;
        // reaches exactly 0 before the canvas border (no visible rectangle edges)
        const fr = clamp(1 - Math.sqrt(dx * dx + dy * dy) / 0.47, 0, 1);
        const fall = fr * fr * (3 - 2 * fr);
        d = clamp((d - (1 - density) * 0.75) / 0.5, 0, 1) * fall;
        // colour ramp through the palette
        const pos = clamp(d * (pal.length - 1), 0, pal.length - 1.0001);
        const k = Math.floor(pos), q = pos - k;
        const c0 = pal[k], c1 = pal[Math.min(k + 1, pal.length - 1)];
        const idx = (j * lw + i) * 4;
        img.data[idx] = lerp(c0[0], c1[0], q);
        img.data[idx + 1] = lerp(c0[1], c1[1], q);
        img.data[idx + 2] = lerp(c0[2], c1[2], q);
        img.data[idx + 3] = clamp(Math.pow(d, 1.2) * 255 * 1.4, 0, 255);
      }
    }
    sctx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(small, 0, 0, w, h);
  });
}
