/**
 * scenes/c05/_lib.js — chapter-5 ("Thời khủng long") helpers shared by c05s01..s06.
 *
 * Role:      procedural landscapes (sky palettes, ridges/mesas/volcanoes, cycads, ferns,
 *            conifers, broadleaf trees, flowers, grass, ground), weather/atmosphere (mist,
 *            clouds, light beams, motes), water (puddle ripples, sea surface, underwater
 *            light shafts + bubbles, fish shoals), the stylised Pangea map that cracks apart,
 *            animal placement with real-size scaling + contact shadows + dust puffs, and a few
 *            vector props (child silhouette, school bus, banana + tooth, feather, bird,
 *            Microraptor silhouette, asteroid, burrow).
 * Inputs:    `g` (render API, spec §3.2) or a raw 2D context `c` for functions that bake into
 *            cached layers (names ending in the object they draw: fern(c,…), cycad(c,…)).
 *            All coordinates are logical 1920×1080 px; times are seconds.
 * Outputs:   drawing side effects; a few functions return geometry (pose, points).
 * Invariants: PURE & DETERMINISTIC — randomness only through seeded `rng` (never
 *            Math.random), no clock, no DOM except offscreen canvases. Static art is baked
 *            once via g.layer(); anything that moves is cheap enough to draw per frame
 *            (≤ ~2,500 particles/frame across a scene). Every function restores ctx state.
 * Failure:   if a creature image is missing the scene still gets a placeholder from the
 *            engine (g.img never throws for declared keys); bad numeric input is clamped.
 */
import { makeCanvas, quantizeRgb } from '../../js/core/canvas.js';
import { rng } from '../../js/core/rng.js';
import { rgba, clamp, lerp, mix as mixColor, parseColor } from '../../js/core/anim.js';

export const W = 1920, H = 1080;
const TAU = Math.PI * 2;
export const HORIZON = 700;            // far ground meets the distant hills here
export const FONT = '"Segoe UI", system-ui, sans-serif';

// ---------------------------------------------------------------------------------------
// small utilities
// ---------------------------------------------------------------------------------------

/** Soft round sprite (colour core → transparent), cached per colour. Draw with source-over. */
const softCache = new Map();
const softKeys = new Map();                       // raw colour string -> quantised "r,g,b" key (bounded)
export function softBlob(color) {
  const raw = String(color);
  let key = softKeys.get(raw);
  if (!key) {
    key = quantizeRgb(parseColor(raw)).join(',');   // steps of 8: mixed per-frame colours reuse sprites (review m3/m5)
    if (softKeys.size >= 512) softKeys.delete(softKeys.keys().next().value);
    softKeys.set(raw, key);
  }
  let s = softCache.get(key);
  if (s) { softCache.delete(key); softCache.set(key, s); return s; }   // LRU touch
  s = makeCanvas(128, 128);
  const c = s.getContext('2d');
  const q = `rgb(${key})`;
  const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, rgba(q, 1));
  gr.addColorStop(0.45, rgba(q, 0.6));
  gr.addColorStop(1, rgba(q, 0));
  c.fillStyle = gr;
  c.fillRect(0, 0, 128, 128);
  softCache.set(key, s);
  while (softCache.size > 64) softCache.delete(softCache.keys().next().value);   // LRU cap
  return s;
}

/** Draw a soft blob of colour at (x,y) with radii rx/ry and alpha a. */
export function blob(ctx, x, y, rx, ry, color, a = 1) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha *= clamp(a, 0, 1);
  ctx.drawImage(softBlob(color), x - rx, y - ry, rx * 2, ry * 2);
  ctx.restore();
}

/** Horizontal sway/pan of the whole scene ("slow camera drift"). */
export function pan(time, o = {}) {
  const { ax = 38, ay = 7, hz = 0.045, x = 0, y = 0 } = o;
  return { x: x + ax * Math.sin(time * hz * TAU + 0.6), y: y + ay * Math.sin(time * hz * 0.7 * TAU + 1.9) };
}

/** Depth scale of the ground plane: far (near horizon) → small, near (bottom) → 1. */
export function depthScale(y, far = 0.4, near = 1, y0 = HORIZON, y1 = 960) {
  return lerp(far, near, clamp((y - y0) / (y1 - y0), 0, 1));
}

/** Palette cross-fade (every colour mixed). */
export function mixPal(a, b, k) {
  const out = {};
  for (const key of Object.keys(a)) out[key] = typeof a[key] === 'string' && typeof b[key] === 'string' ? mixColor(a[key], b[key], k) : a[key];
  return out;
}

/** Bake a static scenery layer covering y0..y0+h over the full width (+150 px each side). */
export function bake(g, key, y0, h, build) {
  const cv = g.layer(key, W + 300, h, (c) => {
    c.translate(150, -y0);
    build(c);
  });
  return { cv, y0, h };
}

/** Draw a baked layer shifted by cam×f (parallax factor f). */
export function put(g, L, cam, f = 1, alpha = 1, dy = 0) {
  const ctx = g.ctx;
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.drawImage(L.cv, -150 + (cam ? cam.x * f : 0), L.y0 + dy + (cam ? cam.y * f : 0));
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// skies
// ---------------------------------------------------------------------------------------
export const SKY = {
  triassic:   { top: '#33557f', mid: '#df9f62', low: '#f7d9a4', haze: '#f1c88e', sun: '#fff1c9', far: '#c9906a' },
  jurassic:   { top: '#2c545c', mid: '#7fae98', low: '#cfdcc0', haze: '#b4cdb9', sun: '#fff6d5', far: '#6d9a8c' },
  cretaceous: { top: '#27406f', mid: '#d78d58', low: '#f8d08c', haze: '#f0c088', sun: '#fff0c4', far: '#a98a7e' },
  seaDay:     { top: '#1b69ab', mid: '#6fb9e3', low: '#e1f2f4', haze: '#bfe3ee', sun: '#fffbe6', far: '#6a9fbd' },
  evening:    { top: '#231d4f', mid: '#b4505a', low: '#f4a95c', haze: '#e89a62', sun: '#ffd9a0', far: '#8a5468' },
  ash:        { top: '#1a1c22', mid: '#3f3b3a', low: '#6b5546', haze: '#4c423c', sun: '#a85a3a', far: '#3a3532' },
  cold:       { top: '#202b3d', mid: '#4b5667', low: '#7a8590', haze: '#5c6772', sun: '#c9b49a', far: '#4a5360' },
  dawn:       { top: '#25396a', mid: '#e0866a', low: '#ffd9a2', haze: '#f2b78a', sun: '#fff0c8', far: '#9a7a86' },
};

/** Fill the sky gradient (extra margin so camera pan never shows an edge). */
export function drawSky(g, pal, o = {}) {
  const ctx = g.ctx;
  const hy = o.horizon ?? HORIZON;
  const gr = ctx.createLinearGradient(0, 0, 0, hy + 60);
  gr.addColorStop(0, pal.top);
  gr.addColorStop(0.58, pal.mid);
  gr.addColorStop(1, pal.low);
  ctx.fillStyle = gr;
  ctx.fillRect(-300, -300, W + 600, hy + 360);
}

/** Sun: wide glow + disc + faint ring. k = 0..1 visibility. */
export function sun(g, x, y, r, pal, k = 1) {
  if (k <= 0) return;
  g.fx.glow(x, y, r * 7, pal.sun, 0.35 * k);
  g.fx.glow(x, y, r * 3, pal.sun, 0.55 * k);
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = k;
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Drifting soft clouds. o:{y0,y1,count,color,alpha,speed,size,seed} */
export function clouds(g, time, o = {}) {
  const { y0 = 90, y1 = 420, count = 8, color = '#ffffff', alpha = 0.5, speed = 6, size = 1, seed = 'clouds' } = o;
  const r = rng(seed);
  const ctx = g.ctx;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const w = (260 + r() * 360) * size;
    const x0 = r() * (W + 800);
    const y = y0 + (y1 - y0) * r();
    const sp = speed * (0.6 + r() * 0.8);
    const x = (((x0 + time * sp) % (W + 800)) + (W + 800)) % (W + 800) - 400;
    const puffs = 5;
    for (let k = 0; k < puffs; k++) {
      const u = (k / (puffs - 1) - 0.5);
      blob(ctx, x + u * w * 0.9, y + Math.sin(k * 2 + i) * 10 * size, w * 0.34, w * 0.1 * (1 + 0.4 * Math.cos(k * 1.7)), color, alpha * (0.7 + 0.3 * r()));
    }
  }
  ctx.restore();
}

/** Horizontal mist banks that drift slowly (draw over the horizon). */
export function mist(g, time, o = {}) {
  const { y = HORIZON, h = 150, count = 7, color = '#e8f0e0', alpha = 0.3, speed = 5, seed = 'mist' } = o;
  const r = rng(seed);
  const ctx = g.ctx;
  for (let i = 0; i < count; i++) {
    const w = 700 + r() * 800;
    const x0 = r() * (W + 1200);
    const yy = y + (r() - 0.35) * h;
    const sp = speed * (0.5 + r());
    const x = (((x0 + time * sp) % (W + 1200)) + (W + 1200)) % (W + 1200) - 600;
    blob(ctx, x, yy, w * 0.5, h * (0.35 + r() * 0.3), color, alpha * (0.6 + r() * 0.5));
  }
}

/** Slanting light beams (additive). o:{x0,count,angle,len,alpha,color,t,width} */
export function beams(g, o = {}) {
  const { x0 = 1500, count = 6, angle = 1.2, len = 1100, alpha = 0.14, color = '#fff2c0', t = 0, width = 90, seed = 'beams', y0 = -60 } = o;
  const r = rng(seed);
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const x = x0 - 520 + r() * 1040;
    const w = width * (0.5 + r());
    const a = alpha * (0.55 + 0.45 * Math.sin(t * (0.25 + r() * 0.3) + r() * 6));
    const dx = Math.cos(angle) * len, dy = Math.sin(angle) * len;
    const gr = ctx.createLinearGradient(x, y0, x + dx, y0 + dy);
    gr.addColorStop(0, rgba(color, a));
    gr.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x + w, y0);
    ctx.lineTo(x + w * 2.6 + dx, y0 + dy);
    ctx.lineTo(x + dx - w * 0.2, y0 + dy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Dust / pollen motes (cheap, wraps forever). */
export function motes(g, time, o = {}) {
  const { count = 90, color = '#fff0c0', alpha = 0.55, speed = 10, seed = 'motes', size = 3, y0 = 120, y1 = 900, wind = 14 } = o;
  const r = rng(seed);
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const x0 = r() * W, yb = y0 + r() * (y1 - y0), ph = r() * TAU, v = (0.4 + r()) * speed, s = (0.5 + r()) * size;
    const x = (((x0 + wind * time * (0.5 + r())) % W) + W) % W;
    const y = yb + Math.sin(time * 0.3 + ph) * 18 - v * 0.4 * Math.sin(time * 0.17 + ph);
    const tw = 0.55 + 0.45 * Math.sin(time * (0.8 + r()) + ph);
    ctx.globalAlpha = clamp(alpha * tw, 0, 1);
    ctx.drawImage(softBlob(color), x - s * 3, y - s * 3, s * 6, s * 6);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// far terrain
// ---------------------------------------------------------------------------------------

/** A noisy ridge line baked into context c. Returns its points [[x,y]]. */
export function ridge(c, seed, o) {
  const { base, amp = 60, color, fade = null, freq = 1, jag = 8, x0 = -160, x1 = W + 160, bottom = H + 80, step = 20 } = o;
  const r = rng(seed);
  const ph = [r() * 9, r() * 9, r() * 9];
  const pts = [];
  for (let x = x0; x <= x1; x += step) {
    const n = Math.sin(x * 0.0042 * freq + ph[0]) * 0.55 + Math.sin(x * 0.011 * freq + ph[1]) * 0.3 + Math.sin(x * 0.027 * freq + ph[2]) * 0.15;
    pts.push([x, base - amp * (0.5 + 0.5 * n) + (r() - 0.5) * jag]);
  }
  const top = Math.min(...pts.map((p) => p[1]));
  const gr = c.createLinearGradient(0, top, 0, bottom);
  gr.addColorStop(0, color);
  gr.addColorStop(1, fade || color);
  c.fillStyle = gr;
  c.beginPath();
  c.moveTo(x0, bottom);
  pts.forEach(([x, y]) => c.lineTo(x, y));
  c.lineTo(x1, bottom);
  c.closePath();
  c.fill();
  return pts;
}

/** Cone volcano with glowing crater (baked). */
export function volcano(c, x, baseY, w, h, o = {}) {
  const { color = '#6b5a62', light = '#9a8088', crater = '#ff8a3a', glowing = true } = o;
  const topY = baseY - h;
  const gr = c.createLinearGradient(x - w / 2, topY, x + w / 2, baseY);
  gr.addColorStop(0, light);
  gr.addColorStop(0.5, color);
  gr.addColorStop(1, color);
  c.fillStyle = gr;
  c.beginPath();
  c.moveTo(x - w / 2, baseY + 2);
  c.quadraticCurveTo(x - w * 0.18, baseY - h * 0.45, x - w * 0.06, topY);
  c.lineTo(x + w * 0.06, topY + h * 0.01);
  c.quadraticCurveTo(x + w * 0.2, baseY - h * 0.45, x + w / 2, baseY + 2);
  c.closePath();
  c.fill();
  // shaded right flank
  c.fillStyle = 'rgba(20,10,30,0.28)';
  c.beginPath();
  c.moveTo(x + w * 0.04, topY);
  c.lineTo(x + w * 0.06, topY + h * 0.01);
  c.quadraticCurveTo(x + w * 0.2, baseY - h * 0.45, x + w / 2, baseY + 2);
  c.lineTo(x + w * 0.1, baseY + 2);
  c.closePath();
  c.fill();
  if (glowing) {
    const g2 = c.createRadialGradient(x, topY + 2, 0, x, topY + 2, w * 0.12);
    g2.addColorStop(0, rgba(crater, 0.9));
    g2.addColorStop(1, rgba(crater, 0));
    c.fillStyle = g2;
    c.fillRect(x - w * 0.14, topY - w * 0.12, w * 0.28, w * 0.24);
  }
}

/** Terraced desert mesa with strata, lit top and hazy foot (baked). */
export function mesa(c, x, baseY, w, h, o = {}) {
  const { colors = ['#b0714d', '#c78a5c', '#a05f42'], seed = 'mesa', haze = '#e9c08c' } = o;
  const r = rng(seed + x);
  const topY = baseY - h;
  const pts = [[x - w / 2, baseY]];
  const steps = 4;
  for (let i = 1; i <= steps; i++) {
    const u = i / steps;
    const px = x - w * (0.5 - 0.1 * u) + (r() - 0.5) * w * 0.03;
    pts.push([px - w * 0.02, baseY - h * u * 0.82 + (r() - 0.5) * 6]);
    pts.push([px + w * 0.02, baseY - h * (u * 0.82 + 0.05) + (r() - 0.5) * 6]);
  }
  pts.push([x - w * 0.36, topY + 3], [x - w * 0.1, topY - h * 0.02], [x + w * 0.2, topY + 1], [x + w * 0.35, topY + 4]);
  for (let i = steps; i >= 1; i--) {
    const u = i / steps;
    const px = x + w * (0.5 - 0.1 * u) + (r() - 0.5) * w * 0.03;
    pts.push([px + w * 0.02, baseY - h * (u * 0.82 + 0.05) + (r() - 0.5) * 6]);
    pts.push([px - w * 0.02, baseY - h * u * 0.82 + (r() - 0.5) * 6]);
  }
  pts.push([x + w / 2, baseY]);
  const gr = c.createLinearGradient(0, topY, 0, baseY);
  gr.addColorStop(0, colors[1]);
  gr.addColorStop(0.35, colors[0]);
  gr.addColorStop(1, colors[2]);
  c.save();
  c.fillStyle = gr;
  c.beginPath();
  pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
  c.closePath();
  c.fill();
  c.clip();
  const bands = 9;
  for (let i = 0; i < bands; i++) {
    c.fillStyle = rgba(i % 2 ? colors[1] : colors[2], 0.16 + r() * 0.2);
    c.fillRect(x - w, topY + (h * i) / bands, w * 2, (h / bands) * (0.3 + r() * 0.5));
  }
  c.strokeStyle = 'rgba(60,25,20,0.1)';
  c.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const gx = x - w * 0.42 + r() * w * 0.84;
    c.beginPath();
    c.moveTo(gx, topY + h * (0.1 + r() * 0.2));
    c.lineTo(gx + (r() - 0.5) * 20, baseY);
    c.stroke();
  }
  c.fillStyle = 'rgba(40,15,30,0.26)';
  c.fillRect(x + w * 0.08, topY - 10, w, h + 20);
  const hz = c.createLinearGradient(0, topY + h * 0.3, 0, baseY);
  hz.addColorStop(0, rgba(haze, 0));
  hz.addColorStop(1, rgba(haze, 0.7));
  c.fillStyle = hz;
  c.fillRect(x - w, topY, w * 2, h + 10);
  c.restore();
}

/** Boulder (baked or live). */
export function rock(c, x, y, w, h, color = '#8a6a50', seed = 'rock') {
  const r = rng(seed + ':' + Math.round(x * 7 + y));
  c.save();
  const pts = [[x - w / 2, y], [x - w * 0.46, y - h * 0.5], [x - w * 0.2, y - h * (0.9 + r() * 0.1)], [x + w * 0.15, y - h], [x + w * 0.42, y - h * 0.55], [x + w / 2, y]];
  const gr = c.createLinearGradient(x - w / 2, y - h, x + w / 2, y);
  gr.addColorStop(0, mixColor(color, '#ffffff', 0.25));
  gr.addColorStop(0.55, color);
  gr.addColorStop(1, mixColor(color, '#000000', 0.5));
  c.fillStyle = gr;
  c.beginPath();
  pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(0,0,0,0.25)';
  c.beginPath();
  c.ellipse(x, y + 2, w * 0.58, h * 0.14, 0, 0, TAU);
  c.fill();
  c.restore();
}

// ---------------------------------------------------------------------------------------
// plants (baked or live — all take a 2D context)
// ---------------------------------------------------------------------------------------

/** One arching frond with feathery leaflets. */
function frond(c, x, y, a0, L, droop, leaf, o) {
  const n = o.steps ?? 14;
  const side = Math.cos(a0) >= 0 ? 1 : -1;
  const sway = o.sway || 0;
  const pts = [];
  let px = x, py = y;
  for (let i = 1; i <= n; i++) {
    const s = i / n;
    const ang = a0 + side * droop * s * s + sway * s;
    px += Math.cos(ang) * (L / n);
    py += Math.sin(ang) * (L / n);
    pts.push([px, py, ang, s]);
  }
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = o.stem || o.color;
  c.lineWidth = o.w ?? Math.max(1.5, L * 0.02);
  c.beginPath();
  c.moveTo(x, y);
  pts.forEach((p) => c.lineTo(p[0], p[1]));
  c.stroke();
  c.beginPath();
  for (const [qx, qy, ang, s] of pts) {
    if (s < 0.1) continue;
    const l = leaf * (0.15 + Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.04)), 0.7));
    const nx = -Math.sin(ang), ny = Math.cos(ang), tx = Math.cos(ang), ty = Math.sin(ang);
    c.moveTo(qx + nx * l + tx * l * 0.6, qy + ny * l + ty * l * 0.6);
    c.lineTo(qx, qy);
    c.lineTo(qx - nx * l + tx * l * 0.6, qy - ny * l + ty * l * 0.6);
  }
  c.strokeStyle = o.color;
  c.lineWidth = o.lw ?? Math.max(1.6, L * 0.02);
  c.stroke();
}

/** Fern clump. o:{color,stem,fronds,spread,sway,seed,lw} */
export function fern(c, x, y, size, o = {}) {
  const { color = '#3f7a45', stem = null, fronds = 9, spread = 1.25, sway = 0, seed = 'fern', droop = 1.4, light = null } = o;
  const r = rng(seed + ':' + Math.round(x));
  c.save();
  for (let i = 0; i < fronds; i++) {
    const u = fronds === 1 ? 0.5 : i / (fronds - 1);
    const a0 = -Math.PI / 2 + (u - 0.5) * 2 * spread + (r() - 0.5) * 0.18;
    const L = size * (0.65 + 0.35 * r());
    const col = light && r() < 0.5 ? light : color;
    frond(c, x, y, a0, L, droop * (0.7 + 0.5 * r()), size * 0.16, { color: col, stem: stem || color, sway: sway * (0.6 + 0.8 * r()), steps: 15, lw: Math.max(1.8, size * 0.017) });
  }
  c.restore();
}

/** Cycad: scaly bottle trunk + crown of stiff fronds. */
export function cycad(c, x, y, h, o = {}) {
  const { trunk = '#5a4630', leaf = '#2f6b3a', light = '#4f8f48', sway = 0, seed = 'cycad', fronds = 15 } = o;
  const r = rng(seed + ':' + Math.round(x));
  c.save();
  const tw = h * 0.2;
  // trunk
  const gr = c.createLinearGradient(x - tw, 0, x + tw, 0);
  gr.addColorStop(0, rgba(trunk, 1));
  gr.addColorStop(1, rgba(mixColor(trunk, '#000000', 0.45), 1));
  c.fillStyle = gr;
  c.beginPath();
  c.moveTo(x - tw * 0.9, y);
  c.quadraticCurveTo(x - tw * 1.15, y - h * 0.25, x - tw * 0.7, y - h * 0.62);
  c.lineTo(x + tw * 0.7, y - h * 0.62);
  c.quadraticCurveTo(x + tw * 1.15, y - h * 0.25, x + tw * 0.9, y);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(20,12,6,0.4)';
  c.lineWidth = 2;
  c.beginPath();
  for (let k = 0; k < 9; k++) {
    const yy = y - (k + 0.5) * h * 0.065;
    c.moveTo(x - tw * 0.85, yy);
    c.quadraticCurveTo(x, yy + h * 0.03, x + tw * 0.85, yy);
  }
  c.stroke();
  const top = y - h * 0.62;
  for (let i = 0; i < fronds; i++) {
    const u = i / (fronds - 1);
    const a0 = -Math.PI * 0.97 + u * Math.PI * 0.94;
    const L = h * (0.52 + 0.14 * r());
    frond(c, x, top, a0, L, 1.05 + r() * 0.5, h * 0.075, { color: r() < 0.35 ? light : leaf, stem: leaf, sway: sway * (0.5 + r()), steps: 20, lw: Math.max(1.8, h * 0.012) });
  }
  c.restore();
}

/** Horsetail (Equisetum): jointed reed stems, a Triassic classic. */
export function horsetail(c, x, y, h, o = {}) {
  const { color = '#7a8f4e', sway = 0 } = o;
  c.save();
  c.strokeStyle = color;
  c.lineCap = 'round';
  c.lineWidth = Math.max(3, h * 0.035);
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + sway * h * 0.2, y - h * 0.5, x + sway * h * 0.6, y - h);
  c.stroke();
  c.lineWidth = Math.max(1.5, h * 0.012);
  for (let k = 1; k <= 7; k++) {
    const s = k / 8;
    const px = x + sway * h * (0.2 * 2 * s * (1 - s) + 0.6 * s * s);
    const py = y - h * s;
    const L = h * 0.12 * (1 - s * 0.5);
    c.beginPath();
    for (let j = -3; j <= 3; j++) {
      if (!j) continue;
      c.moveTo(px, py);
      c.lineTo(px + j * L * 0.33, py - L * (0.65 - Math.abs(j) * 0.12));
    }
    c.stroke();
  }
  c.restore();
}

/** Fir-like conifer. o:{color,trunk,crownFrom(0..1 where crown starts),tiers,hi} */
export function conifer(c, x, baseY, h, o = {}) {
  const { color = '#2a5a3a', trunk = '#4a3a2a', crownFrom = 0.18, tiers = 7, hi = null, seed = 'con', wide = 0.2, sway = 0, bough = false, lean = 0 } = o;
  const r = rng(seed + ':' + Math.round(x));
  c.save();
  // trunk (slightly leaning, tapering)
  c.fillStyle = trunk;
  c.beginPath();
  c.moveTo(x - h * 0.018, baseY);
  c.lineTo(x - h * 0.008 + lean * h, baseY - h * 0.98);
  c.lineTo(x + h * 0.008 + lean * h, baseY - h * 0.98);
  c.lineTo(x + h * 0.018, baseY);
  c.closePath();
  c.fill();
  for (let i = 0; i < tiers; i++) {
    const u = i / (tiers - 1);                       // 0 = top tier
    const topY = baseY - h * (0.97 - u * (1 - crownFrom - 0.05));
    const cx = x + lean * h * (1 - (baseY - topY) / h * 0.2);
    const half = h * wide * (0.25 + u * 0.8);
    const bottom = topY + h * (1 - crownFrom) * 0.26;
    const shade = mixColor(color, '#000000', 0.18 * u + r() * 0.05);
    if (bough) {
      // drooping boughs: two layers per side, needle fringe along the lower edge
      for (let side = -1; side <= 1; side += 2) {
        for (let k = 0; k < 2; k++) {
          const len = half * (1.0 - 0.28 * k) * (0.85 + r() * 0.3);
          const y0 = topY + h * 0.02 + k * h * 0.035;
          const droop = h * (0.05 + 0.035 * u);
          const thick = h * (0.026 + 0.02 * u);
          c.fillStyle = k ? mixColor(shade, '#000000', 0.15) : shade;
          c.beginPath();
          c.moveTo(cx, y0);
          c.quadraticCurveTo(cx + side * len * 0.55, y0 - thick * 0.6, cx + side * len, y0 + droop);
          c.quadraticCurveTo(cx + side * len * 0.55, y0 + thick, cx, y0 + thick * 0.5);
          c.closePath();
          c.fill();
          c.strokeStyle = shade;
          c.lineWidth = Math.max(1.4, h * 0.004);
          c.beginPath();
          for (let m = 1; m <= 7; m++) {
            const q = m / 7;
            const px = cx + side * len * q;
            const py = y0 + droop * q * q + thick * 0.3 * (1 - q);
            c.moveTo(px, py);
            c.lineTo(px - side * h * 0.006, py + h * (0.02 + 0.012 * r()));
          }
          c.stroke();
          if (hi && !k) {
            c.strokeStyle = rgba(hi, 0.4);
            c.lineWidth = Math.max(1.5, h * 0.005);
            c.beginPath();
            c.moveTo(cx, y0 - thick * 0.1);
            c.quadraticCurveTo(cx + side * len * 0.55, y0 - thick * 0.62, cx + side * len * 0.95, y0 + droop * 0.9);
            c.stroke();
          }
        }
      }
      continue;
    }
    c.fillStyle = shade;
    c.beginPath();
    c.moveTo(cx + sway * u * h * 0.04, topY - h * 0.06);
    const zig = 6;
    c.lineTo(cx - half, bottom);
    for (let k = 1; k < zig; k++) c.lineTo(cx - half + (half * 2 * k) / zig, bottom - (k % 2 ? h * 0.025 : -h * 0.012));
    c.lineTo(cx + half, bottom);
    c.closePath();
    c.fill();
    if (hi) {
      c.strokeStyle = rgba(hi, 0.35);
      c.lineWidth = Math.max(1.5, h * 0.006);
      c.beginPath();
      c.moveTo(cx + sway * u * h * 0.04, topY - h * 0.06);
      c.lineTo(cx - half * 0.9, bottom - h * 0.01);
      c.stroke();
    }
  }
  c.restore();
}

/** Round-crowned broadleaf tree (Cretaceous: magnolia-like). o:{leaf,light,trunk,bloom} */
export function broadleaf(c, x, baseY, h, o = {}) {
  const { leaf = '#3e7a42', light = '#6aa24e', trunk = '#4b3a2a', bloom = null, seed = 'bl', sway = 0 } = o;
  const r = rng(seed + ':' + Math.round(x));
  c.save();
  c.fillStyle = trunk;
  c.beginPath();
  c.moveTo(x - h * 0.03, baseY);
  c.quadraticCurveTo(x - h * 0.02, baseY - h * 0.35, x - h * 0.07 + sway * 4, baseY - h * 0.62);
  c.lineTo(x + h * 0.06 + sway * 4, baseY - h * 0.62);
  c.quadraticCurveTo(x + h * 0.025, baseY - h * 0.35, x + h * 0.035, baseY);
  c.closePath();
  c.fill();
  const cx = x + sway * 6, cy = baseY - h * 0.7;
  for (let i = 0; i < 16; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * h * 0.3;
    const rr = h * (0.1 + r() * 0.1);
    c.fillStyle = mixColor(leaf, light, clamp(0.5 - Math.sin(a) * 0.5 + r() * 0.2, 0, 1) * 0.85);
    c.beginPath();
    c.arc(cx + Math.cos(a) * d * 1.15, cy + Math.sin(a) * d * 0.7, rr, 0, TAU);
    c.fill();
  }
  if (bloom) {
    for (let i = 0; i < 12; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * h * 0.33;
      c.fillStyle = bloom;
      c.beginPath();
      c.arc(cx + Math.cos(a) * d * 1.1, cy + Math.sin(a) * d * 0.7, h * 0.022, 0, TAU);
      c.fill();
    }
  }
  c.restore();
}

/** Cretaceous flower (the first flowers!). */
export function flower(c, x, y, h, o = {}) {
  const { color = '#ff9ec2', center = '#ffd45a', sway = 0, stem = '#4c8a3c', petals = 6 } = o;
  c.save();
  const hx = x + sway * h * 0.3, hy = y - h;
  c.strokeStyle = stem;
  c.lineWidth = Math.max(2, h * 0.07);
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + sway * h * 0.05, y - h * 0.55, hx, hy);
  c.stroke();
  c.beginPath();
  c.ellipse(x + h * 0.14, y - h * 0.35, h * 0.16, h * 0.06, -0.5, 0, TAU);
  c.fillStyle = stem;
  c.fill();
  const pr = h * 0.2;
  c.fillStyle = color;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU;
    c.beginPath();
    c.ellipse(hx + Math.cos(a) * pr * 0.75, hy + Math.sin(a) * pr * 0.75, pr * 0.62, pr * 0.36, a, 0, TAU);
    c.fill();
  }
  c.fillStyle = center;
  c.beginPath();
  c.arc(hx, hy, pr * 0.38, 0, TAU);
  c.fill();
  c.restore();
}

/** A tuft of grass blades. */
export function grass(c, x, y, h, color, o = {}) {
  const { blades = 7, sway = 0, seed = 'grass' } = o;
  const r = rng(seed + ':' + Math.round(x * 3 + y));
  c.save();
  c.strokeStyle = color;
  c.lineCap = 'round';
  c.lineWidth = Math.max(1.5, h * 0.06);
  c.beginPath();
  for (let i = 0; i < blades; i++) {
    const dx = (r() - 0.5) * h * 0.7;
    const hh = h * (0.6 + r() * 0.5);
    c.moveTo(x + dx * 0.3, y);
    c.quadraticCurveTo(x + dx * 0.6, y - hh * 0.6, x + dx + sway * hh * 0.3, y - hh);
  }
  c.stroke();
  c.restore();
}

/** Ground slab: gradient + soft patches + speckles. o:{y0,top,bottom,speck:[…],count,seed} */
export function groundBase(c, o) {
  const { y0 = HORIZON, top, bottom, speck = ['#00000022'], count = 900, seed = 'ground', patches = [] } = o;
  const r = rng(seed);
  const gr = c.createLinearGradient(0, y0, 0, H + 80);
  gr.addColorStop(0, top);
  gr.addColorStop(1, bottom);
  c.fillStyle = gr;
  c.fillRect(-160, y0, W + 320, H + 120 - y0);
  for (const p of patches) {
    for (let i = 0; i < (p.n ?? 14); i++) {
      const yy = y0 + 20 + r() * (H - y0);
      const k = (yy - y0) / (H - y0);
      blob(c, -100 + r() * (W + 200), yy, (160 + r() * 340) * (0.4 + k), (22 + r() * 50) * (0.3 + k), p.color, p.alpha ?? 0.25);
    }
  }
  for (let i = 0; i < count; i++) {
    const yy = y0 + 6 + Math.pow(r(), 0.8) * (H - y0);
    const k = (yy - y0) / (H - y0);
    c.fillStyle = speck[Math.floor(r() * speck.length)];
    const s = 1 + k * 4 * r();
    c.beginPath();
    c.ellipse(-100 + r() * (W + 200), yy, s * 1.6, s * 0.7, 0, 0, TAU);
    c.fill();
  }
}

// ---------------------------------------------------------------------------------------
// environments (each returns draw steps so scenes can place animals between layers)
// ---------------------------------------------------------------------------------------

/** Triassic desert (Pangea interior): bleached sky, mesas, dunes, horsetails, scrub. */
export function envTriassic(g, cam, time, o = {}) {
  const pal = o.pal || SKY.triassic;
  const far = bake(g, 'tri-far', 360, 480, (c) => {
    ridge(c, 'tri-hills', { base: 700, amp: 130, color: '#c9876a', fade: '#e6bd8e', freq: 0.35, jag: 4 });
    mesa(c, 330, 735, 400, 170, { seed: 'm1' });
    mesa(c, 1150, 738, 560, 215, { seed: 'm2' });
    mesa(c, 1700, 735, 330, 130, { seed: 'm3' });
    ridge(c, 'tri-dune-far', { base: 745, amp: 40, color: '#dcab74', fade: '#ebc794', freq: 0.7 });
    ridge(c, 'tri-dune-mid', { base: 780, amp: 48, color: '#cf9a62', fade: '#dfb27a', freq: 1.1 });
  });
  const mid = bake(g, 'tri-mid', 560, 380, (c) => {
    const r = rng('tri-mid');
    for (let i = 0; i < 12; i++) horsetail(c, 40 + i * 165 + r() * 90, 800 + r() * 14, 60 + r() * 80, { color: i % 2 ? '#98a560' : '#7d9150', sway: (r() - 0.5) * 0.4 });
    [[150, 120], [560, 150], [610, 100], [1240, 135], [1700, 110], [1790, 150]].forEach(([cx, h], i) => cycad(c, cx + r() * 30, 810 + r() * 12, h, { leaf: '#6f8344', light: '#93a057', trunk: '#6a4f36', seed: 'tc' + i }));
    for (let i = 0; i < 9; i++) rock(c, 100 + i * 230 + r() * 120, 812 + r() * 16, 60 + r() * 90, 28 + r() * 40, i % 2 ? '#9a7658' : '#8a6a50', 'mr' + i);
  });
  const ground = bake(g, 'tri-ground', 700, 460, (c) => {
    groundBase(c, { y0: 790, top: '#dcae6e', bottom: '#a9743f', seed: 'tri-g', count: 1100, speck: ['rgba(90,50,20,.35)', 'rgba(255,230,170,.35)', 'rgba(120,70,30,.4)'], patches: [{ color: '#f0c98c', alpha: 0.3, n: 16 }, { color: '#8a5530', alpha: 0.25, n: 12 }] });
    const f = c.createLinearGradient(0, 765, 0, 840);
    f.addColorStop(0, rgba('#dfb27a', 1));
    f.addColorStop(1, rgba('#dfb27a', 0));
    c.fillStyle = f;
    c.fillRect(-160, 765, W + 320, 75);
    const r = rng('mud');
    c.strokeStyle = 'rgba(90,50,25,0.32)';
    c.lineWidth = 2.2;
    for (let i = 0; i < 60; i++) {
      const x = r() * W, y = 900 + r() * 200, k = (y - 790) / 300;
      c.beginPath();
      c.moveTo(x, y);
      let px = x, py = y;
      for (let j = 0; j < 3; j++) { px += (r() - 0.5) * 70 * k; py += (r() - 0.3) * 24 * k; c.lineTo(px, py); }
      c.stroke();
    }
    rock(c, 250, 1000, 150, 70, '#8f6a4c', 'g1');
    rock(c, 1560, 1030, 210, 95, '#7e5c42', 'g2');
    rock(c, 1700, 1020, 90, 44, '#8f6a4c', 'g3');
  });
  return {
    pal,
    sky() { drawSky(g, pal, { horizon: 770 }); sun(g, 1420, 270, 64, pal, 1); clouds(g, time, { y0: 110, y1: 320, count: 5, color: '#fff2d8', alpha: 0.28, speed: 4, seed: 'tri-c' }); },
    far() { put(g, far, cam, 0.25); mist(g, time, { y: 745, h: 90, color: pal.haze, alpha: 0.45, count: 6, seed: 'tri-m' }); },
    mid() { put(g, mid, cam, 0.6); },
    ground() { put(g, ground, cam, 1); },
    near() {
      const ctx = g.ctx;
      ctx.save();
      ctx.translate(cam.x * 1.15, cam.y * 1.15);
      const spec = [[40, 1070, 230], [150, 1085, 170], [1830, 1075, 250], [1740, 1090, 160]];
      spec.forEach(([x, y, h], i) => horsetail(ctx, x, y, h, { color: i % 2 ? '#5f7435' : '#6c8040', sway: 0.25 * Math.sin(time * 0.7 + i * 1.7) }));
      ctx.restore();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) blob(ctx, 300 + i * 480 + 60 * Math.sin(time * 0.3 + i), 800 + 18 * Math.sin(time * 0.9 + i * 2), 380, 36, '#ffe3a8', 0.07);
      ctx.restore();
    },
  };
}

/** x, height of the mid-ground cycads in the Jurassic forest (scenes may point labels at them). */
export const JUR_CYCADS = [[90, 200], [420, 150], [760, 215], [1130, 190], [1480, 160], [1800, 210]];

/** Jurassic: misty conifer/cycad forest, deep greens, layered parallax. */
export function envJurassic(g, cam, time, o = {}) {
  const pal = o.pal || SKY.jurassic;
  const far = bake(g, 'jur-far', 300, 540, (c) => {
    ridge(c, 'jur-r1', { base: 640, amp: 150, color: '#7aa296', fade: '#a6c3b4', freq: 0.5 });
    ridge(c, 'jur-r2', { base: 690, amp: 120, color: '#628d80', fade: '#8db3a2', freq: 0.8 });
    const r = rng('jur-farcon');
    for (let i = 0; i < 22; i++) conifer(c, -100 + i * 100 + r() * 60, 715 + r() * 10, 220 + r() * 120, { color: '#4f7f70', trunk: '#4b5d54', crownFrom: 0.35, tiers: 6, seed: 'f' + i });
  });
  const midBack = bake(g, 'jur-midb', 90, 860, (c) => {
    const r = rng('jur-midb');
    for (let i = 0; i < 13; i++) conifer(c, -60 + i * 160 + r() * 90, 790 + r() * 20, 420 + r() * 220, { color: '#2f6150', trunk: '#3d3a2c', crownFrom: 0.42, tiers: 8, hi: '#8fc7a4', seed: 'mb' + i, wide: 0.2, bough: true, lean: (r() - 0.5) * 0.03 });
    JUR_CYCADS.forEach(([cx, h], i) => cycad(c, cx, 805 + r() * 12, h, { leaf: '#2b6a45', light: '#4a8a58', seed: 'mc' + i }));
  });
  const midFront = bake(g, 'jur-midf', 90, 900, (c) => {
    const r = rng('jur-midf');
    for (let i = 0; i < 6; i++) conifer(c, 80 + i * 340 + r() * 120, 860 + r() * 20, 560 + r() * 160, { color: '#2a5a45', trunk: '#35301f', crownFrom: 0.55, tiers: 7, hi: '#b0dcb4', seed: 'mf' + i, wide: 0.16, bough: true, lean: (r() - 0.5) * 0.04 });
    for (let i = 0; i < 12; i++) fern(c, 60 + i * 170 + r() * 80, 880 + r() * 30, 150 + r() * 70, { color: '#2f7040', light: '#4f9550', fronds: 8, seed: 'mfern' + i });
  });
  const ground = bake(g, 'jur-ground', 760, 360, (c) => {
    groundBase(c, { y0: 800, top: '#3b5a38', bottom: '#1f3a26', seed: 'jur-g', count: 900, speck: ['rgba(120,170,90,.35)', 'rgba(10,30,18,.4)', 'rgba(150,130,80,.3)'], patches: [{ color: '#5a8a4a', alpha: 0.25, n: 16 }, { color: '#142a1c', alpha: 0.3, n: 12 }] });
    const r = rng('jur-gf');
    for (let i = 0; i < 40; i++) fern(c, r() * W, 840 + r() * 230, 50 + r() * 60, { color: '#3c8a4a', light: '#62b05a', fronds: 6, seed: 'gf' + i });
  });
  return {
    pal,
    sky() { drawSky(g, pal, { horizon: 800 }); sun(g, 1280, 230, 46, pal, 0.8); clouds(g, time, { y0: 70, y1: 300, count: 5, color: '#e8f4ee', alpha: 0.25, speed: 3, seed: 'jur-c' }); },
    far() { put(g, far, cam, 0.2); mist(g, time, { y: 660, h: 160, color: '#d6e6da', alpha: 0.34, count: 7, seed: 'jur-m1' }); },
    mid() { put(g, midBack, cam, 0.45); mist(g, time, { y: 760, h: 120, color: '#cfe0d2', alpha: 0.26, count: 7, seed: 'jur-m2', speed: 7 }); },
    midFront() { put(g, midFront, cam, 0.75); },
    ground() { put(g, ground, cam, 1); },
    near(sceneTime = time) {
      const ctx = g.ctx;
      ctx.save();
      ctx.translate(cam.x * 1.25, cam.y * 1.25);
      const specs = [[-40, 1075, 360, '#1d5a35'], [260, 1090, 260, '#2a6e3e'], [1700, 1080, 380, '#1d5a35'], [1980, 1070, 300, '#2a6e3e']];
      specs.forEach(([x, y, s, col], i) => fern(ctx, x, y, s, { color: col, light: '#4fa05a', fronds: 10, spread: 1.4, sway: 0.06 * Math.sin(sceneTime * 0.6 + i * 1.3), seed: 'nf' + i }));
      ctx.restore();
    },
  };
}

/** Cretaceous plain: golden meadow with early flowers, broadleaf + conifer, volcano far away. */
export function envCretaceous(g, cam, time, o = {}) {
  const pal = o.pal || SKY.cretaceous;
  const far = bake(g, 'cre-far', 330, 500, (c) => {
    ridge(c, 'cre-r1', { base: 650, amp: 170, color: '#8e7a86', fade: '#c9a38a', freq: 0.45 });
    volcano(c, 1520, 690, 520, 300, { color: '#7a6674', light: '#a68a92', crater: '#ff9a4a' });
    ridge(c, 'cre-r2', { base: 705, amp: 80, color: '#7b8461', fade: '#a9a672', freq: 0.8 });
  });
  const mid = bake(g, 'cre-mid', 230, 640, (c) => {
    const r = rng('cre-mid');
    for (let i = 0; i < 9; i++) conifer(c, 40 + i * 230 + r() * 90, 790 + r() * 14, 330 + r() * 120, { color: '#4a6d3a', trunk: '#4a3a2a', crownFrom: 0.4, tiers: 6, hi: '#c9d98a', seed: 'cm' + i });
    for (let i = 0; i < 7; i++) broadleaf(c, 120 + i * 290 + r() * 100, 800 + r() * 14, 240 + r() * 90, { leaf: '#46803e', light: '#86b650', bloom: i % 2 ? '#ffd7e6' : '#fff2c4', seed: 'bm' + i });
  });
  const ground = bake(g, 'cre-ground', 770, 330, (c) => {
    groundBase(c, { y0: 790, top: '#9fa955', bottom: '#4f6a2f', seed: 'cre-g', count: 900, speck: ['rgba(240,220,120,.4)', 'rgba(50,80,30,.4)', 'rgba(170,150,70,.35)'], patches: [{ color: '#d6c86c', alpha: 0.28, n: 14 }, { color: '#3e5a28', alpha: 0.3, n: 12 }] });
    const r = rng('cre-grass');
    for (let i = 0; i < 160; i++) grass(c, r() * W, 810 + Math.pow(r(), 0.7) * 240, 18 + r() * 40, r() < 0.5 ? '#6f9a3a' : '#9bb04a', { seed: 'gg' + i });
    const cols = ['#ff9ec2', '#ffffff', '#ffd45a', '#c9a0ff', '#ff7f7f'];
    for (let i = 0; i < 70; i++) { const yy = 820 + Math.pow(r(), 0.7) * 230; flower(c, r() * W, yy, 16 + (yy - 800) * 0.09, { color: cols[i % cols.length], seed: 'fl' + i }); }
  });
  return {
    pal,
    sky() { drawSky(g, pal, { horizon: 800 }); sun(g, 520, 330, 60, pal, 1); clouds(g, time, { y0: 80, y1: 330, count: 6, color: '#ffe0b8', alpha: 0.3, speed: 4, seed: 'cre-c' }); },
    far() {
      put(g, far, cam, 0.2);
      // faint volcano smoke
      const ctx = g.ctx;
      for (let i = 0; i < 6; i++) {
        const u = ((time * 0.045 + i / 6) % 1);
        blob(ctx, 1520 + cam.x * 0.2 + 30 * u + 14 * Math.sin(time * 0.3 + i), 410 - u * 220 + cam.y * 0.2, 30 + u * 90, 24 + u * 60, '#8a7f88', 0.5 * (1 - u));
      }
      mist(g, time, { y: 735, h: 90, color: pal.haze, alpha: 0.35, count: 6, seed: 'cre-m' });
    },
    mid() { put(g, mid, cam, 0.5); },
    ground() { put(g, ground, cam, 1); },
    near(sceneTime = time) {
      const ctx = g.ctx;
      ctx.save();
      ctx.translate(cam.x * 1.2, cam.y * 1.2);
      const r = rng('cre-near');
      for (let i = 0; i < 16; i++) {
        const x = (i / 15) * 2100 - 90 + r() * 60;
        const y = 1010 + r() * 80;
        if (i % 3 === 0) flower(ctx, x, y, 90 + r() * 70, { color: ['#ff9ec2', '#ffffff', '#ffd45a'][i % 3 === 0 ? (i / 3) % 3 : 0], sway: 0.35 * Math.sin(sceneTime * 0.9 + i), seed: 'nfl' + i });
        else grass(ctx, x, y + 6, 70 + r() * 50, i % 2 ? '#7aa83e' : '#5c8a32', { blades: 8, sway: 0.4 * Math.sin(sceneTime * 0.8 + i * 0.9), seed: 'ng' + i });
      }
      ctx.restore();
    },
  };
}

// ---------------------------------------------------------------------------------------
// animals
// ---------------------------------------------------------------------------------------

/** Contact shadow under an animal (ellipse, soft). */
export function shadow(g, x, y, w, a = 0.4) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.14);
  const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, w / 2);
  gr.addColorStop(0, `rgba(10,8,6,${a})`);
  gr.addColorStop(0.6, `rgba(10,8,6,${a * 0.5})`);
  gr.addColorStop(1, 'rgba(10,8,6,0)');
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(0, 0, w / 2, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/**
 * Place an animal at real scale: o.ppm = pixels per metre (length = meta.realLengthM × ppm)
 * or o.length. Adds a contact shadow for land animals. o.haze (0..1) tints toward the
 * atmosphere colour (cheap tint + alpha, no blur) for far animals.
 */
export function animal(g, key, o) {
  const m = g.meta(key);
  const length = o.length ?? ((m.realLengthM || 1) * (o.ppm || 100));
  const land = m.kind === 'dinosaur' || m.kind === 'mammal' || m.kind === 'bird';
  const facing = o.facing || m.facing || 'right';
  if (land && o.shadow !== false && (o.alpha ?? 1) > 0.05) shadow(g, o.x, o.y, length * 0.62 * (o.shadowScale ?? 1), 0.38 * (o.alpha ?? 1) * (1 - (o.silhouette || 0) * 0.4));
  const opt = { ...o, length, facing };
  delete opt.ppm; delete opt.haze; delete opt.shadow; delete opt.shadowScale;
  if (o.haze) {
    opt.tint = o.hazeTint || '#a9b3bd';
    opt.alpha = (o.alpha ?? 1) * (1 - 0.18 * o.haze);
  }
  return puppet(g, key, opt);
}

// ---------------------------------------------------------------------------------------
// puppet: thin-strip creature renderer (replaces g.creature inside this chapter)
// ---------------------------------------------------------------------------------------
// Why: the engine's g.creature bends tail/head with ~30 px wide strips as tall as the whole
// image, each rotated about the image centre; for long necks or a roaring head the wedges
// between strips show as white slats. Here the bent ranges use 2–3 px strips that are offset
// vertically and tilted only by the local slope about the head/tail line, so seams stay < 1 px.
const pTint = new WeakMap();
let pScratch = null;

function tintedImg(img, color) {
  let mp = pTint.get(img);
  if (!mp) { mp = new Map(); pTint.set(img, mp); }
  let c = mp.get(color);
  if (c) return c;
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  c = makeCanvas(w, h);
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = color;
  x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(img, 0, 0);
  mp.set(color, c);
  return c;
}

function rangeOf(r, iw) {
  if (!Array.isArray(r) || r.length < 2) return null;
  const a = clamp(Math.min(r[0], r[1]), 0, 1) * iw, b = clamp(Math.max(r[0], r[1]), 0, 1) * iw;
  if (b - a < 2) return null;
  const joint = Math.abs(a - iw / 2) < Math.abs(b - iw / 2) ? a : b;
  return { a, b, joint, len: b - a };
}

/**
 * Same options as g.creature (x,y,length|height,facing,t,alpha,silhouette,silhouetteColor,tint,
 * breathe,bob,walk,tail,head,flap) — blur is ignored. Returns {x,y,scale,w,h,mouth}.
 */
export function puppet(g, key, o = {}) {
  const img = g.img(key);
  const m = g.meta(key) || {};
  const iw = img.naturalWidth || img.width || m.w || 1;
  const ih = img.naturalHeight || img.height || m.h || 1;
  const t = o.t || 0;
  const scale = o.height ? o.height / ih : o.length ? o.length / iw : 300 / ih;
  const flip = !!o.facing && o.facing !== (m.facing || 'right');
  const groundY = clamp(m.ground ?? 1, 0, 1) * ih;
  let dy = 0, rot = 0, sx = 1, sy = 1;
  const br = o.breathe ?? 0.008;
  if (br) { const k = Math.sin(TAU * 0.3 * t); sy *= 1 + br * k; sx *= 1 - br * 0.4 * k; }
  if (o.bob) dy += (o.bob.amp ?? 6) * Math.sin(TAU * (o.bob.hz ?? 0.5) * t);
  if (o.tilt) rot += o.tilt * ((o.facing || m.facing || 'right') === 'left' ? -1 : 1);   // + = nose down, pivot at the feet
  if (o.walk) {
    const ph = TAU * (o.walk.hz ?? 1.6) * t, amp = o.walk.amp ?? 10;
    dy -= amp * Math.abs(Math.sin(ph));
    rot += amp * 0.0018 * Math.sin(ph);
  }
  if (o.flap) {
    const fp = o.flap.p ?? t * (o.flap.hz ?? 1.5);
    const cf = Math.cos(TAU * fp);
    sy *= 0.58 + 0.42 * cf;
    dy += cf * ih * scale * 0.05;
  }
  const tail = o.tail ? rangeOf(m.tail, iw) : null;
  const head = o.head ? rangeOf(m.head, iw) : null;
  const mouthN = Array.isArray(m.mouth) ? m.mouth : [m.facing === 'left' ? 0.03 : 0.97, 0.3];
  const mouthY = mouthN[1] * ih;
  // vertical offset (image px) of the column at x
  const off = (x) => {
    let y = 0;
    if (tail && x >= tail.a && x <= tail.b) {
      const u = Math.abs(x - tail.joint) / tail.len;
      y += (o.tail.amp ?? 0.06) * ih * Math.pow(u, 1.5) * Math.sin(TAU * (o.tail.hz ?? 0.8) * t - u * 2.2);
    }
    if (head && x >= head.a && x <= head.b) {
      const u = Math.abs(x - head.joint) / head.len;
      y -= (o.head.lift ?? 0) * ih * 0.38 * Math.pow(u, 1.6);
      y += (o.head.shake ?? 0) * ih * 0.035 * u * Math.sin(TAU * (o.head.hz ?? 9) * t);
    }
    return y;
  };
  const sil = clamp(o.silhouette ?? 0, 0, 1);
  const src = o.tint ? tintedImg(img, o.tint) : img;
  const alpha = clamp(o.alpha ?? 1, 0, 1);

  const draw = (c) => {
    const bent = [tail, head].filter(Boolean).sort((p, q) => p.a - q.a);
    let x = 0;
    const SW = Math.max(3, Math.ceil(1.2 / (scale * (g.scale || 1))));
    for (const sgm of bent) {
      if (sgm.a > x) c.drawImage(src, x, 0, sgm.a - x, ih, x, 0, sgm.a - x, ih);
      const pivot = sgm === head ? mouthY : ih * 0.4;
      const a = Math.floor(Math.max(sgm.a, x));
      for (let sxp = a; sxp < sgm.b; sxp += SW) {
        const w = Math.min(SW, sgm.b - sxp);
        const xc = sxp + w / 2;
        const d0 = off(sxp), d1 = off(sxp + w);
        const ang = Math.atan2(d1 - d0, w) * 0.7;
        c.save();
        c.translate(xc, pivot + (d0 + d1) / 2);
        c.rotate(ang);
        c.drawImage(src, sxp - 1, 0, w + 3, ih, -w / 2 - 1, -pivot, w + 3, ih);
        c.restore();
      }
      x = Math.max(x, sgm.b);
    }
    if (x < iw) c.drawImage(src, x, 0, iw - x, ih, x, 0, iw - x, ih);
  };

  const ctx = g.ctx;
  const ox = o.x ?? g.W / 2, oy = (o.y ?? g.H) + dy;
  if (alpha > 0) {
    ctx.save();
    ctx.translate(ox, oy);
    if (rot) ctx.rotate(rot);
    ctx.scale((flip ? -1 : 1) * scale * sx, scale * sy);
    ctx.translate(-iw / 2, -groundY);
    ctx.globalAlpha *= alpha;
    if (!sil) {
      draw(ctx);
    } else {
      // silhouettes go through a scratch canvas, rendered at the on-screen resolution only
      const q = clamp(scale * (g.scale || 1) * 1.25, 0.15, 1);
      const mx = Math.round(iw * 0.06), my = Math.round(ih * 0.45);
      const sw = iw + mx * 2, sh = ih + my * 2;
      const pw = Math.ceil(sw * q), ph = Math.ceil(sh * q);
      if (!pScratch) pScratch = makeCanvas(pw, ph);
      if (pScratch.width < pw || pScratch.height < ph) { pScratch.width = Math.max(pScratch.width, pw); pScratch.height = Math.max(pScratch.height, ph); }
      const sc = pScratch.getContext('2d');
      sc.setTransform(1, 0, 0, 1, 0, 0);
      sc.globalCompositeOperation = 'source-over';
      sc.globalAlpha = 1;
      sc.clearRect(0, 0, pw, ph);
      sc.setTransform(q, 0, 0, q, mx * q, my * q);
      draw(sc);
      sc.setTransform(1, 0, 0, 1, 0, 0);
      sc.globalCompositeOperation = 'source-atop';
      sc.globalAlpha = sil;
      sc.fillStyle = o.silhouetteColor || '#0a0c12';
      sc.fillRect(0, 0, pw, ph);
      ctx.drawImage(pScratch, 0, 0, pw, ph, -mx, -my, pw / q, ph / q);
    }
    ctx.restore();
  }
  // pose report
  const lx = mouthN[0] * iw, ly = mouthN[1] * ih + off(mouthN[0] * iw);
  const px = (lx - iw / 2) * scale * sx * (flip ? -1 : 1), py = (ly - groundY) * scale * sy;
  const cr = Math.cos(rot), sr = Math.sin(rot);
  return { x: ox, y: oy, scale, w: iw * scale, h: ih * scale, mouth: { x: ox + px * cr - py * sr, y: oy + px * sr + py * cr } };
}

/** Dust puff from a footfall: age seconds since contact. */
export function puff(g, x, y, age, size = 60, color = '#d8bd8c') {
  if (age < 0 || age > 1.6) return;
  const k = age / 1.6;
  const a = (1 - k) * (1 - k) * 0.7;
  const ctx = g.ctx;
  const r = rng(Math.round(x * 3 + y));
  for (let i = 0; i < 6; i++) {
    const dir = (i / 6) * Math.PI + Math.PI + (r() - 0.5) * 0.4;        // spread above ground
    const dist = size * (0.2 + 1.1 * Math.sqrt(k)) * (0.6 + r() * 0.6);
    const px = x + Math.cos(dir) * dist * 1.5;
    const py = y + Math.sin(dir) * dist * 0.55 - k * size * 0.5;
    blob(ctx, px, py, size * (0.28 + k * 0.5), size * (0.2 + k * 0.38), color, a * (0.7 + r() * 0.4));
  }
}

/** Footfall schedule helper: puffs for each step time ≤ t. steps: [{at,x,y,size}] */
export function puffs(g, steps, t, color) {
  for (const s of steps) puff(g, s.x, s.y, t - s.at, s.size || 60, color);
}

// ---------------------------------------------------------------------------------------
// water
// ---------------------------------------------------------------------------------------

/** Puddle reflecting the sky with ripples. hits = [t0,…] of thuds (relative to t). */
export function puddle(g, x, y, rx, ry, t, hits, pal) {
  const ctx = g.ctx;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.clip();
  // sky reflection tinted toward water blue, so it never reads as a flat sand-coloured disc (review m16)
  const gr = ctx.createLinearGradient(0, y - ry, 0, y + ry);
  gr.addColorStop(0, mixColor(pal.mid, '#7fb6dc', 0.55));
  gr.addColorStop(1, mixColor(pal.low, '#2d5f88', 0.6));
  ctx.fillStyle = gr;
  ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  ctx.fillStyle = 'rgba(20,30,50,0.22)';
  ctx.fillRect(x - rx, y + ry * 0.4, rx * 2, ry);
  // sun glint + a few drifting sky streaks
  blob(ctx, x - rx * 0.3, y - ry * 0.2, rx * 0.35, ry * 0.3, '#fff3d0', 0.5);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 4; i++) {
    const sx = x - rx + ((i * 0.27 + t * 0.01) % 1) * rx * 2;
    ctx.fillRect(sx - rx * 0.14, y - ry * 0.55 + i * ry * 0.3, rx * 0.28, ry * 0.07);
  }
  ctx.lineWidth = 3;
  // idle ripples (three slow rings at different places)
  for (let i = 0; i < 3; i++) {
    const k = ((t * 0.16 + i * 0.34) % 1);
    ctx.strokeStyle = `rgba(255,255,255,${0.42 * (1 - k)})`;
    ctx.beginPath();
    ctx.ellipse(x + (i - 1) * rx * 0.42, y + (i === 1 ? ry * 0.2 : -ry * 0.1), rx * 0.34 * k + 6, ry * 0.5 * k + 2, 0, 0, TAU);
    ctx.stroke();
  }
  for (const h of hits) {
    const age = t - h;
    if (age < 0 || age > 2.6) continue;
    for (let k = 0; k < 3; k++) {
      const a = age - k * 0.28;
      if (a < 0) continue;
      const u = a / 2.2;
      if (u > 1) continue;
      ctx.strokeStyle = `rgba(255,255,255,${0.95 * (1 - u) * (1 - k * 0.2)})`;
      ctx.beginPath();
      ctx.ellipse(x, y, rx * (0.08 + 1.0 * u), ry * (0.08 + 1.0 * u), 0, 0, TAU);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(60,45,25,0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

/** Sea seen from above the water: horizon sea strip with glitter + wave lines. */
export function seaSurface(g, time, o = {}) {
  const { horizon = 640, pal = SKY.seaDay, sunX = 1350 } = o;
  const ctx = g.ctx;
  const gr = ctx.createLinearGradient(0, horizon, 0, H + 100);
  gr.addColorStop(0, '#6fb9d6');
  gr.addColorStop(0.35, '#2b86b8');
  gr.addColorStop(1, '#0d4676');
  ctx.fillStyle = gr;
  ctx.fillRect(-300, horizon, W + 600, H + 500 - horizon);
  // wave lines (perspective: denser + thinner near horizon)
  const r = rng('sea-lines');
  ctx.save();
  for (let i = 0; i < 46; i++) {
    const k = Math.pow(r(), 1.6);
    const y = horizon + 6 + k * (H - horizon);
    const len = 80 + 360 * k;
    const x = (((r() * (W + 600) + time * (6 + 26 * k) * (i % 2 ? 1 : -1)) % (W + 600)) + (W + 600)) % (W + 600) - 300;
    ctx.strokeStyle = `rgba(220,245,255,${0.12 + 0.2 * k})`;
    ctx.lineWidth = 1.5 + 3 * k;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.quadraticCurveTo(x, y - 6 * (0.3 + k) * (1 + Math.sin(time * 1.2 + i)), x + len / 2, y);
    ctx.stroke();
  }
  // sun glitter path
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 120; i++) {
    const k = Math.pow(r(), 1.3);
    const y = horizon + 4 + k * (H - horizon) * 0.8;
    const spread = 40 + 330 * k;
    const x = sunX + (r() - 0.5) * 2 * spread;
    const tw = 0.5 + 0.5 * Math.sin(time * (1.5 + r() * 2.5) + r() * 9);
    ctx.fillStyle = rgba('#fff4cf', tw * (0.5 - 0.3 * k));
    ctx.fillRect(x, y, 6 + 26 * k * r(), 1.6 + 2.4 * k);
  }
  ctx.restore();
  // horizon haze
  const hz = ctx.createLinearGradient(0, horizon - 60, 0, horizon + 70);
  hz.addColorStop(0, rgba(pal.low, 0));
  hz.addColorStop(0.5, rgba(pal.low, 0.75));
  hz.addColorStop(1, rgba(pal.low, 0));
  ctx.fillStyle = hz;
  ctx.fillRect(-300, horizon - 60, W + 600, 130);
}

/** Underwater backdrop: depth gradient (+ seabed offset by `dive` for the descent). */
export function underwater(g, time, o = {}) {
  const { top = '#2aa6cf', mid = '#0f6e9c', bottom = '#05233f', dy = 0 } = o;
  const ctx = g.ctx;
  const gr = ctx.createLinearGradient(0, dy - 200, 0, H + 200);
  gr.addColorStop(0, top);
  gr.addColorStop(0.45, mid);
  gr.addColorStop(1, bottom);
  ctx.fillStyle = gr;
  ctx.fillRect(-300, -300, W + 600, H + 600);
  void time;
}

/** Sun shafts that sway, from the surface. */
export function shafts(g, time, o = {}) {
  const { count = 9, alpha = 0.16, x0 = 300, x1 = 1700, color = '#bff4ff', y0 = -40, len = 1000 } = o;
  const r = rng('shafts');
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const x = lerp(x0, x1, r()) + 40 * Math.sin(time * 0.2 + i * 1.3);
    const w = 50 + r() * 130;
    const lean = 160 + r() * 160;
    const a = alpha * (0.5 + 0.5 * Math.sin(time * (0.35 + r() * 0.3) + r() * 7));
    const gr = ctx.createLinearGradient(0, y0, 0, y0 + len);
    gr.addColorStop(0, rgba(color, a));
    gr.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.3, y0);
    ctx.lineTo(x + w * 0.3, y0);
    ctx.lineTo(x + w + lean, y0 + len);
    ctx.lineTo(x - w + lean, y0 + len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Rising bubbles with wobble. rise: global y offset (for the dive). */
export function bubbles(g, time, o = {}) {
  const { count = 70, seed = 'bub', alpha = 0.7, x0 = 0, x1 = W, burst = null } = o;
  const r = rng(seed);
  const ctx = g.ctx;
  ctx.save();
  ctx.lineWidth = 1.6;
  for (let i = 0; i < count; i++) {
    const xb = lerp(x0, x1, r()), sp = 40 + r() * 80, s = 2.5 + r() * 9, ph = r() * TAU, off = r() * H;
    const y = H + 40 - (((off + time * sp) % (H + 120)));
    const x = xb + Math.sin(time * 1.3 + ph) * 12;
    const fade = clamp((H - y) / 160, 0, 1) * clamp(y / 120 + 0.3, 0, 1);
    ctx.strokeStyle = `rgba(220,248,255,${alpha * fade})`;
    ctx.fillStyle = `rgba(200,240,255,${0.12 * fade})`;
    ctx.beginPath();
    ctx.arc(x, y, s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${0.8 * fade})`;
    ctx.fillRect(x - s * 0.4, y - s * 0.5, Math.max(1, s * 0.25), Math.max(1, s * 0.25));
  }
  if (burst) {          // splash burst: expanding bubbles from a point
    const age = burst.t;
    if (age >= 0 && age < 3) {
      const br = rng('burst' + (burst.seed || 0));
      for (let i = 0; i < (burst.count || 60); i++) {
        const a = br() * TAU, v = 80 + br() * 380, s = 3 + br() * 9;
        const d = v * (1 - Math.exp(-2.2 * age)) / 2.2;
        const x = burst.x + Math.cos(a) * d, y = burst.y + Math.sin(a) * d * 0.8 - age * 40;
        const f = 1 - age / 3;
        ctx.strokeStyle = `rgba(235,252,255,${0.8 * f})`;
        ctx.fillStyle = `rgba(255,255,255,${0.2 * f})`;
        ctx.beginPath();
        ctx.arc(x, y, s * (1 - age * 0.2), 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/** Branching coral (baked). */
function branchCoral(c, x, y, h, color, r, depth = 0, ang = -Math.PI / 2, w = null) {
  const lw = w ?? Math.max(3, h * 0.07);
  const len = h * (depth ? 0.55 : 0.5);
  const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x2, y2);
  c.stroke();
  if (depth < 3) {
    const n = 2 + (r() < 0.4 ? 1 : 0);
    for (let k = 0; k < n; k++) branchCoral(c, x2, y2, h * 0.62, color, r, depth + 1, ang + (k - (n - 1) / 2) * (0.55 + r() * 0.3), lw * 0.7);
  } else {
    c.fillStyle = mixColor(color, '#ffffff', 0.35);
    c.beginPath();
    c.arc(x2, y2, lw * 0.9, 0, TAU);
    c.fill();
  }
}

/** Dome ("brain") coral. */
function brainCoral(c, x, y, rad, color) {
  const gr = c.createRadialGradient(x - rad * 0.3, y - rad * 0.6, rad * 0.1, x, y - rad * 0.3, rad * 1.1);
  gr.addColorStop(0, mixColor(color, '#ffffff', 0.4));
  gr.addColorStop(1, mixColor(color, '#000000', 0.35));
  c.fillStyle = gr;
  c.beginPath();
  c.ellipse(x, y, rad, rad * 0.75, 0, Math.PI, TAU);
  c.closePath();
  c.fill();
  c.strokeStyle = rgba(mixColor(color, '#000000', 0.45), 0.5);
  c.lineWidth = 2.2;
  for (let k = 1; k < 4; k++) {
    c.beginPath();
    c.ellipse(x, y, rad * (k / 4), rad * 0.75 * (k / 4), 0, Math.PI, TAU);
    c.stroke();
  }
}

/** Seabed (baked): dark far reef, sand with ripples, corals, shells. Returns layer. */
export function seabedLayer(g) {
  return bake(g, 'sea-bed', 640, 480, (c) => {
    const r = rng('bed');
    ridge(c, 'bed-far', { base: 840, amp: 120, color: '#1b5f86', fade: '#16507a', freq: 0.45, bottom: 1100 });
    for (let i = 0; i < 9; i++) {                      // far rocky towers
      const x = r() * W, w = 90 + r() * 160, h = 70 + r() * 150;
      c.fillStyle = rgba('#144a70', 0.45);
      c.beginPath();
      c.moveTo(x - w / 2, 880);
      c.quadraticCurveTo(x - w * 0.3, 880 - h, x, 880 - h * 0.9);
      c.quadraticCurveTo(x + w * 0.35, 880 - h * 1.1, x + w / 2, 880);
      c.closePath();
      c.fill();
    }
    ridge(c, 'bed-mid', { base: 930, amp: 60, color: '#2f7690', fade: '#245d78', freq: 0.8, bottom: 1100 });
    for (let i = 0; i < 16; i++) branchCoral(c, r() * W, 940 + r() * 30, 40 + r() * 50, ['#c4587a', '#d98a46', '#8a6cc4'][i % 3], r);
    ridge(c, 'bed-near', { base: 1000, amp: 60, color: '#c2ad7c', fade: '#6e6a56', freq: 0.9, bottom: 1130 });
    c.strokeStyle = 'rgba(90,70,40,0.25)';                 // sand ripples
    c.lineWidth = 3;
    for (let i = 0; i < 40; i++) {
      const x = r() * W, y = 1010 + r() * 100, l = 60 + r() * 120;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 8, x + l, y); c.stroke();
    }
    const cols = ['#e0728a', '#e8a35a', '#8e6fd0', '#d8c050', '#e86a4a'];
    for (let i = 0; i < 12; i++) branchCoral(c, r() * W, 1010 + r() * 60, 90 + r() * 90, cols[i % 5], r);
    for (let i = 0; i < 7; i++) brainCoral(c, r() * W, 1030 + r() * 60, 40 + r() * 50, cols[(i + 2) % 5]);
    for (let i = 0; i < 12; i++) {                           // tube sponges
      const x = r() * W, y = 1030 + r() * 70, h = 40 + r() * 60;
      c.fillStyle = cols[(i + 1) % 5];
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.roundRect ? c.roundRect(x + k * 14, y - h * (0.6 + 0.4 * r()), 11, h, 5) : c.rect(x + k * 14, y - h, 11, h);
        c.fill();
      }
    }
    for (let i = 0; i < 6; i++) {                            // foreground boulders
      const x = r() * W;
      rock(c, x, 1090, 140 + r() * 120, 60 + r() * 50, '#3c5a66', 'sr' + i);
    }
  });
}

/** Small fish silhouette. */
export function fishShape(c, x, y, len, dir, wag, color) {
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(0, 0, len * 0.5, len * 0.2, 0, 0, TAU);
  c.fill();
  c.beginPath();
  c.moveTo(-len * 0.4, 0);
  c.lineTo(-len * 0.78, -len * 0.24 + wag * len * 0.12);
  c.lineTo(-len * 0.78, len * 0.24 + wag * len * 0.12);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.8)';
  c.fillRect(len * 0.28, -len * 0.06, len * 0.07, len * 0.07);
  c.fillStyle = 'rgba(255,255,255,0.2)';
  c.beginPath();
  c.ellipse(0, len * 0.06, len * 0.42, len * 0.1, 0, 0, TAU);
  c.fill();
  c.restore();
}

/**
 * Fish shoal. S.fish is built by makeShoal(); scatter = seconds since the predator struck
 * (negative = calm), threat = {x,y}. Calm: school drifts together; after: radial dash.
 */
export function makeShoal(seed, n, cx, cy, spread = 150) {
  const r = rng(seed);
  const fish = [];
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * spread;
    fish.push({ ox: Math.cos(a) * d * 1.3, oy: Math.sin(a) * d * 0.7, len: 26 + r() * 18, ph: r() * TAU, v: 160 + r() * 260, hue: r() });
  }
  return { fish, cx, cy };
}

export function drawShoal(g, shoal, time, scatter, threat, o = {}) {
  const ctx = g.ctx;
  const { dir = 1, sp = 24, colors = ['#ffd27a', '#ffb347', '#fff1c0'] } = o;
  for (const f of shoal.fish) {
    let x = shoal.cx + f.ox + Math.sin(time * 0.5 + f.ph) * 26 + time * sp * dir * 0.0;
    let y = shoal.cy + f.oy + Math.cos(time * 0.6 + f.ph) * 14;
    let d = dir;
    if (scatter >= 0) {
      const dx = x - threat.x, dy = y - threat.y;
      const m = Math.hypot(dx, dy) || 1;
      const dist = f.v * (1 - Math.exp(-3 * scatter)) / 3 * 1.3;
      x += (dx / m) * dist;
      y += (dy / m) * dist * 0.7;
      d = dx >= 0 ? 1 : -1;
    }
    const wag = Math.sin(time * 14 + f.ph);
    fishShape(ctx, x, y, f.len, d, wag, colors[Math.floor(f.hue * colors.length) % colors.length]);
  }
}

// ---------------------------------------------------------------------------------------
// props
// ---------------------------------------------------------------------------------------

/** Child silhouette with a warm rim light (arm waves when o.wave). y = ground, h = height px. */
export function child(g, x, y, h, o = {}) {
  const { color = '#0e1118', rim = 'rgba(255,214,150,0.85)', t = 0, wave = false, alpha = 1 } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  const s = h / 100;
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const sway = Math.sin(t * 1.4) * 0.5;
  const wv = wave ? Math.sin(t * 7) * 5 : 0;
  const shapes = (col, grow) => {
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = 6.4 + grow;                                   // legs
    ctx.beginPath(); ctx.moveTo(-3.6, -44); ctx.lineTo(-4.4, -3); ctx.moveTo(3.6, -44); ctx.lineTo(4.4, -3); ctx.stroke();
    ctx.lineWidth = 4 + grow;                                     // shoes
    ctx.beginPath(); ctx.moveTo(-4.4, -1.5); ctx.lineTo(-9, -1.5); ctx.moveTo(4.4, -1.5); ctx.lineTo(9, -1.5); ctx.stroke();
    ctx.lineWidth = 1 + grow;                                     // torso (slightly flared t-shirt)
    ctx.beginPath();
    ctx.moveTo(-9.5, -73); ctx.quadraticCurveTo(-11, -58, -9, -43); ctx.lineTo(9, -43); ctx.quadraticCurveTo(11, -58, 9.5, -73); ctx.quadraticCurveTo(0, -77, -9.5, -73);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 4.6 + grow;                                   // neck
    ctx.beginPath(); ctx.moveTo(0, -74); ctx.lineTo(sway * 0.3, -78); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(sway * 0.3, -86, 8.6 + grow * 0.5, 9.6 + grow * 0.5, 0, 0, TAU); ctx.fill();   // head
    ctx.lineWidth = 5 + grow;                                     // arms
    ctx.beginPath();
    ctx.moveTo(-9.5, -71); ctx.lineTo(-14, -50 + sway);
    ctx.moveTo(9.5, -71);
    if (wave) ctx.lineTo(19, -90 + wv); else ctx.lineTo(14, -50 - sway);
    ctx.stroke();
  };
  shapes(rim, 3);          // rim first (slightly fatter) → only the outer edge stays visible
  shapes(color, 0);
  ctx.restore();
}

/** Yellow school bus (side view), length in px, y = ground. Facing right. */
export function bus(g, x, y, len) {
  const ctx = g.ctx;
  const s = len / 120;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#f2b61c';
  ctx.beginPath();
  ctx.moveTo(0, -8); ctx.lineTo(0, -34); ctx.quadraticCurveTo(0, -38, 4, -38);
  ctx.lineTo(108, -38); ctx.quadraticCurveTo(120, -36, 120, -26); ctx.lineTo(120, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c98f0c';
  ctx.fillRect(0, -17, 120, 3);
  ctx.fillStyle = 'rgba(20,20,20,0.9)';
  ctx.fillRect(0, -14, 120, 3.5);
  ctx.fillStyle = '#8fc9e8';
  for (let i = 0; i < 8; i++) ctx.fillRect(6 + i * 12.2, -33, 9.5, 11);
  ctx.beginPath();
  ctx.moveTo(100, -33); ctx.lineTo(113, -33); ctx.lineTo(116, -22); ctx.lineTo(100, -22); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  [[20, 0], [92, 0]].forEach(([wx]) => { ctx.beginPath(); ctx.arc(wx, -5, 8, 0, TAU); ctx.fill(); });
  ctx.fillStyle = '#9aa3ad';
  [[20, 0], [92, 0]].forEach(([wx]) => { ctx.beginPath(); ctx.arc(wx, -5, 3.4, 0, TAU); ctx.fill(); });
  ctx.restore();
}

/** Banana (yellow crescent) at (x,y) scale s. */
export function banana(g, x, y, s, rot = 0) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.fillStyle = '#f7d03a';
  ctx.strokeStyle = '#a6801a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-60, -10);
  ctx.quadraticCurveTo(-10, 60, 70, -30);
  ctx.quadraticCurveTo(15, 28, -52, -22);
  ctx.quadraticCurveTo(-62, -20, -60, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6b4a1b';
  ctx.fillRect(66, -38, 9, 12);
  ctx.restore();
}

/** Curved ivory tooth (conical, root flare on the left, tip curving up). */
export function tooth(g, x, y, s, rot = 0) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  // centre line (a gentle arc) and a half-width that tapers to the tip
  const up = [], low = [];
  const N = 22;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const cx = -66 + 140 * u, cy = 18 * Math.sin(u * 1.7) * -1 + 8 * u;
    const hw = 30 * Math.pow(1 - u, 0.75) + 1.5;
    up.push([cx, cy - hw]);
    low.push([cx, cy + hw * 0.9]);
  }
  const gr = ctx.createLinearGradient(-66, -30, 70, 30);
  gr.addColorStop(0, '#fffaf0');
  gr.addColorStop(1, '#d6c9a4');
  ctx.fillStyle = gr;
  ctx.strokeStyle = '#8c7f5c';
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  up.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  for (let i = low.length - 1; i >= 0; i--) ctx.lineTo(low[i][0], low[i][1]);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // root line + shine
  ctx.strokeStyle = 'rgba(140,127,92,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-40, up[3][1] + 6); ctx.quadraticCurveTo(-28, 0, -40, low[3][1] - 6);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-10, up[8][1] + 8); ctx.quadraticCurveTo(14, up[12][1] + 6, 40, up[17][1] + 4);
  ctx.stroke();
  ctx.restore();
}

/** Feather (quill + barbs). */
export function feather(g, x, y, len, rot, color = '#e8dcc0', alpha = 1) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha *= alpha;
  const w = len * 0.17;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, len * 0.5);
  ctx.quadraticCurveTo(-w * 1.5, 0, -w * 0.3, -len * 0.5);
  ctx.quadraticCurveTo(w * 1.4, -len * 0.05, 0, len * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,60,40,0.7)';
  ctx.lineWidth = Math.max(1.2, len * 0.012);
  ctx.beginPath();
  ctx.moveTo(0, len * 0.55);
  ctx.lineTo(-w * 0.15, -len * 0.5);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(80,60,40,0.3)';
  ctx.beginPath();
  for (let i = 1; i < 9; i++) {
    const yy = len * 0.45 - (i / 9) * len * 0.9;
    ctx.moveTo(-w * 0.1, yy);
    ctx.lineTo(-w * 1.0, yy - len * 0.06);
    ctx.moveTo(-w * 0.1, yy);
    ctx.lineTo(w * 0.9, yy - len * 0.06);
  }
  ctx.stroke();
  ctx.restore();
}

/** Bird "v" silhouette with flapping wings. */
export function bird(ctx, x, y, size, phase, color = '#14161c') {
  const f = Math.sin(phase * TAU);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.8, size * 0.1);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - size, y - f * size * 0.7 + size * 0.1);
  ctx.quadraticCurveTo(x - size * 0.4, y - size * 0.35 - f * size * 0.3, x, y);
  ctx.quadraticCurveTo(x + size * 0.4, y - size * 0.35 - f * size * 0.3, x + size, y - f * size * 0.7 + size * 0.1);
  ctx.stroke();
  ctx.restore();
}

/** Flock fleeing from (ox,oy) after time `age` (age<0 = still perched, drawn nothing). */
export function fleeingBirds(g, age, o = {}) {
  const { ox = 960, oy = 360, count = 16, seed = 'flee', size = 14, color = '#16181f', spread = 900, up = 700 } = o;
  if (age < 0) return;
  const r = rng(seed);
  const ctx = g.ctx;
  for (let i = 0; i < count; i++) {
    const a = -Math.PI * (0.1 + 0.8 * r()), v = 0.5 + r();
    const d = (1 - Math.exp(-1.4 * age)) / 1.4;
    const x = ox + Math.cos(a) * spread * 0.55 * v * d * (r() < 0.5 ? -1 : 1) + (r() - 0.5) * 120;
    const y = oy + Math.sin(a) * up * 0.45 * v * d - age * 18;
    const s = size * (0.7 + r() * 0.8) * (1 - clamp(age / 14, 0, 0.5));
    bird(ctx, x, y, s, age * (2.2 + r()) + r() * 3, color);
  }
}

/** Microraptor-like four-winged glider silhouette. */
export function microraptor(g, x, y, s, t, color = '#1a1713') {
  const ctx = g.ctx;
  const f = Math.sin(t * 5) * 0.12;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  // tail with fan feathers
  ctx.beginPath();
  ctx.moveTo(-10, 2);
  ctx.quadraticCurveTo(-60, 6, -100, 0);
  ctx.lineTo(-118, -10); ctx.lineTo(-112, 4); ctx.lineTo(-122, 12); ctx.lineTo(-100, 8);
  ctx.quadraticCurveTo(-50, 14, -10, 10);
  ctx.closePath();
  ctx.fill();
  // body + head
  ctx.beginPath();
  ctx.ellipse(0, 4, 22, 9, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(18, 0); ctx.quadraticCurveTo(34, -10, 44, -2); ctx.lineTo(48, 2); ctx.lineTo(30, 8); ctx.closePath();
  ctx.fill();
  // fore + hind wings (4 wings)
  const wing = (wx, wy, len, tilt, wd) => {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(tilt + f);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-len * 0.4, -wd, -len, -wd * 0.3);
    ctx.lineTo(-len * 0.95, wd * 0.2);
    ctx.quadraticCurveTo(-len * 0.4, wd * 0.5, 0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  wing(8, 0, 78, -0.25, 22);
  wing(-14, 6, 70, 0.05, 20);
  ctx.restore();
}

/** Asteroid: glowing rock with fiery trail. head at (x,y) radius r, trail direction (tx,ty). */
export function asteroid(g, x, y, r, trail, time, a = 1) {
  const ctx = g.ctx;
  if (a <= 0) return;
  const len = r * 26;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const L = Math.hypot(trail.x, trail.y) || 1;
  const nx = trail.x / L, ny = trail.y / L;
  for (let i = 0; i < 3; i++) {
    const gr = ctx.createLinearGradient(x, y, x + nx * len, y + ny * len);
    gr.addColorStop(0, rgba(i === 0 ? '#ffffff' : i === 1 ? '#ffd27a' : '#ff6a2a', 0.8 * a));
    gr.addColorStop(1, rgba('#ff4a1a', 0));
    ctx.fillStyle = gr;
    const wd = r * (1.3 - i * 0.3) * (1 + 0.08 * Math.sin(time * 18 + i));
    ctx.beginPath();
    ctx.moveTo(x - ny * wd, y + nx * wd);
    ctx.lineTo(x + nx * len * (1 - i * 0.2), y + ny * len * (1 - i * 0.2));
    ctx.lineTo(x + ny * wd, y - nx * wd);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  g.fx.glow(x, y, r * 7, '#ffb060', 0.55 * a);
  g.fx.glow(x, y, r * 3, '#ffe6b0', 0.9 * a);
  ctx.save();
  ctx.globalAlpha = a;
  const rg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
  rg.addColorStop(0, '#fff3d0');
  rg.addColorStop(0.5, '#ff9a4a');
  rg.addColorStop(1, '#7a2a14');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Soft rounded label chip (HTML-like), drawn on canvas. */
export function chip(g, text, x, y, o = {}) {
  const { size = 34, color = '#fff', bg = 'rgba(8,12,24,0.66)', border = '#ffb347', alpha = 1, align = 'center', icon = '' } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.font = `700 ${size}px ${FONT}`;
  const label = (icon ? icon + ' ' : '') + text;
  const w = ctx.measureText(label).width + size * 1.1;
  const h = size * 1.55;
  const bx = align === 'center' ? x - w / 2 : align === 'left' ? x : x - w;
  ctx.fillStyle = bg;
  ctx.strokeStyle = rgba(border, 0.8);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const rr = h / 2;
  ctx.moveTo(bx + rr, y - h / 2);
  ctx.arcTo(bx + w, y - h / 2, bx + w, y + h / 2, rr);
  ctx.arcTo(bx + w, y + h / 2, bx, y + h / 2, rr);
  ctx.arcTo(bx, y + h / 2, bx, y - h / 2, rr);
  ctx.arcTo(bx, y - h / 2, bx + w, y - h / 2, rr);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + w / 2, y + 1);
  ctx.restore();
}

/** Dimension line with end ticks and a centred label. */
export function dimension(g, x0, y0, x1, y1, text, a = 1, color = '#ffe2a8') {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 8]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.setLineDash([]);
  const ang = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
  ctx.beginPath();
  for (const [px, py] of [[x0, y0], [x1, y1]]) {
    ctx.moveTo(px - Math.cos(ang) * 14, py - Math.sin(ang) * 14);
    ctx.lineTo(px + Math.cos(ang) * 14, py + Math.sin(ang) * 14);
  }
  ctx.stroke();
  ctx.restore();
  g.text.label(text, (x0 + x1) / 2, (y0 + y1) / 2 - 34, { size: 34, color, alpha: a, box: true });
}

/** Burrow hole at (x,y) with a soft dark opening. */
export function burrow(g, x, y, w) {
  const ctx = g.ctx;
  ctx.save();
  ctx.fillStyle = 'rgba(30,22,16,0.9)';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, w * 0.62, w * 0.2, 0, 0, TAU);
  ctx.fill();
  const gr = ctx.createRadialGradient(x, y, 0, x, y, w * 0.55);
  gr.addColorStop(0, '#05030a');
  gr.addColorStop(1, '#140e0a');
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.5, w * 0.17, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Final darkening/tint over everything drawn so far (screen space). */
export function wash(g, color, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.setTransform(g.scale, 0, 0, g.scale, 0, 0);
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// Pangea
// ---------------------------------------------------------------------------------------

const PANGEA_POINTS = [
  [420, 300], [560, 230], [760, 195], [960, 170], [1180, 190], [1400, 235], [1560, 300], [1650, 400],
  [1600, 470], [1500, 500], [1420, 560], [1470, 640], [1540, 720], [1560, 820], [1470, 905],
  [1300, 950], [1130, 985], [960, 1000], [790, 975], [680, 905], [610, 810], [560, 715],
  [535, 620], [490, 520], [430, 430], [395, 360],
];

function catmull(pts, subdiv = 6) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let k = 0; k < subdiv; k++) {
      const t = k / subdiv, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  return out;
}

function coastline(seed) {
  const r = rng(seed);
  const base = catmull(PANGEA_POINTS, 8);
  // fractal jitter
  return base.map(([x, y], i) => {
    const j = (Math.sin(i * 1.7) * 6 + (r() - 0.5) * 16);
    return [x + j * (r() - 0.5) * 2, y + j * (r() - 0.5) * 2];
  });
}

const crackV = (y) => 1010 + 105 * Math.sin(y / 120 + 0.4) + 38 * Math.sin(y / 47 + 1.3);
const crackH = (x) => 585 + 70 * Math.sin(x / 170 + 1.0) + 26 * Math.sin(x / 61);

function pangeaGeom() {
  let x = 1000, y = 560;
  for (let i = 0; i < 8; i++) { y = crackH(x); x = crackV(y); }
  const P = [x, y];
  const V = [], Hc = [];
  for (let yy = -300; yy <= 1400; yy += 25) V.push([crackV(yy), yy]);
  for (let xx = -300; xx <= 2300; xx += 25) Hc.push([xx, crackH(xx)]);
  const vAbove = V.filter((p) => p[1] < P[1]);
  const vBelow = V.filter((p) => p[1] > P[1]);
  const hLeft = Hc.filter((p) => p[0] < P[0]);
  const hRight = Hc.filter((p) => p[0] > P[0]);
  const polys = {
    nw: [[-300, -300], ...vAbove, P, ...[...hLeft].reverse()],
    ne: [[2300, -300], [2300, crackH(2300)], ...[...hRight].reverse(), P, ...[...vAbove].reverse()],
    sw: [...hLeft, P, ...vBelow, [-300, 1400]],
    se: [P, ...hRight, [2300, 1400], ...[...vBelow].reverse()],
  };
  return { P, V, Hc, polys };
}

const PANGEA = pangeaGeom();
const PIECE_DIR = { nw: [-1, -0.7, -0.05], ne: [1, -0.55, 0.045], sw: [-0.85, 0.75, 0.05], se: [1, 0.85, -0.05] };

/** Draw the (unbroken) continent into c (world coordinates). */
function drawLand(c, coast) {
  const path = () => { c.beginPath(); coast.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
  for (let i = 5; i >= 1; i--) {
    path();
    c.strokeStyle = `rgba(110,215,220,${0.07 + 0.05 * (6 - i)})`;
    c.lineWidth = i * 14;
    c.lineJoin = 'round';
    c.stroke();
  }
  path();
  const gr = c.createRadialGradient(1000, 600, 60, 1000, 600, 700);
  gr.addColorStop(0, '#e9c07a');
  gr.addColorStop(0.55, '#d3984f');
  gr.addColorStop(1, '#a96a36');
  c.fillStyle = gr;
  c.fill();
  c.save();
  path();
  c.clip();
  const r = rng('pangea-tex');
  for (let i = 0; i < 80; i++) blob(c, 420 + r() * 1250, 180 + r() * 830, 40 + r() * 150, 25 + r() * 90, ['#f6dc9e', '#8f4f2c', '#c97f45', '#7a5632', '#b5603a'][i % 5], 0.3);
  for (let i = 0; i < 18; i++) blob(c, 600 + r() * 900, 205 + r() * 90, 60 + r() * 100, 30 + r() * 40, '#6f9a4a', 0.32);
  c.strokeStyle = 'rgba(120,70,30,0.35)';
  c.lineWidth = 3;
  for (let i = 0; i < 170; i++) {
    const x = 420 + r() * 1250, y = 200 + r() * 800, l = 20 + r() * 40;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + l * 0.5, y - l * 0.3, x + l, y);
    c.stroke();
  }
  c.fillStyle = 'rgba(90,50,26,0.55)';
  const range = (x0, y0, n, dx, dy) => {
    for (let k = 0; k < n; k++) {
      const x = x0 + k * dx + (r() - 0.5) * 8, y = y0 + k * dy + (r() - 0.5) * 8, s = 14 + r() * 10;
      c.beginPath(); c.moveTo(x - s, y); c.lineTo(x, y - s * 1.3); c.lineTo(x + s, y); c.closePath(); c.fill();
    }
  };
  range(560, 520, 8, 32, 40); range(1180, 360, 9, 36, -6); range(1230, 800, 7, 30, 26); range(780, 300, 6, 34, 12);
  c.restore();
  path();
  c.strokeStyle = 'rgba(255,238,190,0.85)';
  c.lineWidth = 3;
  c.stroke();
}

/**
 * Pangea map. split 0..1 = how far the pieces have drifted apart; crack 0..1 = glow of rifts.
 * hot 0..1 = desert heat shimmer. Labels are drawn by the scene.
 */
export function pangea(g, time, split, crack, hot = 1, o = {}) {
  const ctx = g.ctx;
  const coast = coastline('pangea');
  const { P, V, Hc, polys } = PANGEA;
  // the continent is drawn once; each piece is a clipped copy (+ dark rift edge limited to land)
  const land = g.layer('pangea-land', 1400, 900, (c) => {
    c.translate(-350, -130);
    drawLand(c, coast);
  });
  const piece = (key) => g.layer('pangea-' + key, 1400, 900, (c) => {
    c.translate(-350, -130);
    c.save();
    c.beginPath();
    polys[key].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.clip();
    c.drawImage(land, 350, 130);
    c.globalCompositeOperation = 'source-atop';
    c.strokeStyle = 'rgba(80,36,14,0.7)';
    c.lineWidth = 12;
    c.lineJoin = 'round';
    c.beginPath();
    polys[key].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.stroke();
    c.restore();
  });
  const layers = { nw: piece('nw'), ne: piece('ne'), sw: piece('sw'), se: piece('se') };
  const ocean = ctx.createRadialGradient(960, 540, 120, 960, 540, 1150);
  ocean.addColorStop(0, '#1f6e9a');
  ocean.addColorStop(0.6, '#134f7c');
  ocean.addColorStop(1, '#0a2748');
  ctx.fillStyle = ocean;
  ctx.fillRect(-400, -400, W + 800, H + 800);
  ctx.save();
  ctx.strokeStyle = 'rgba(160,220,255,0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 30; i++) {
    const y = -60 + i * 42;
    ctx.beginPath();
    for (let x = -200; x <= W + 200; x += 40) ctx.lineTo(x, y + 5 * Math.sin(x / 90 + time * 0.5 + i));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(190,235,255,0.12)';
  ctx.lineWidth = 1.5;
  for (let i = -2; i < 14; i++) { ctx.beginPath(); ctx.moveTo(i * 180, -300); ctx.lineTo(i * 180, H + 300); ctx.stroke(); }
  ctx.restore();
  if (crack > 0) {
    ctx.save();
    ctx.beginPath();
    coast.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.clip();
    for (const pts of [V, Hc]) {
      for (let pass = 0; pass < 3; pass++) {
        ctx.strokeStyle = rgba(pass === 0 ? '#e0300c' : pass === 1 ? '#ff7a20' : '#ffd070', 0.85 * crack);
        ctx.lineWidth = 26 - pass * 9;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  const dist = (o.dist ?? 150) * split;
  for (const key of ['nw', 'ne', 'sw', 'se']) {
    const [dx, dy, rot] = PIECE_DIR[key];
    ctx.save();
    ctx.translate(P[0] + dx * dist, P[1] + dy * dist);
    ctx.rotate(rot * split);
    ctx.translate(-P[0], -P[1]);
    ctx.drawImage(layers[key], 350, 130);
    ctx.restore();
  }
  if (hot > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) blob(ctx, 760 + (i % 4) * 150 + 40 * Math.sin(time * 0.4 + i), 520 + Math.floor(i / 4) * 200 + 25 * Math.sin(time * 0.6 + i * 2), 220, 120, '#ffb860', 0.12 * hot * (0.6 + 0.4 * Math.sin(time * 0.8 + i)));
    ctx.restore();
  }
}

/** Circular iris reveal: runs fn() clipped to a growing circle (p 0..1) and rims it with light. */
export function iris(g, p, fn, o = {}) {
  const { cx = W / 2, cy = H / 2, maxR = 1250, rim = '#ffe6b0' } = o;
  if (p <= 0) return;
  const ctx = g.ctx;
  if (p >= 1) { fn(); return; }
  const R = maxR * p;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.clip();
  fn();
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rgba(rim, 0.55 * (1 - p));
  ctx.lineWidth = 22 * (1 - p) + 4;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

/** Inverse of the outQuad progress curve: time at which progress pv is reached. */
export function timeAtOutQuad(pv, t0, t1) {
  const u = 1 - Math.sqrt(Math.max(0, 1 - clamp(pv, 0, 1)));
  return t0 + u * (t1 - t0);
}

/**
 * Walk/run along x with stride-locked cadence (feet match the ground → no skating).
 * o:{x0,x1,t0,t1,ease:'outQuad'|'linear'|'inOutQuad',stride(px per full cycle),fps(12 stop-motion)}
 * Returns {x, cycles, moving, dir, steps:[{at,x}]} — `cycles` is meant to be passed to
 * g.creature as t with walk:{hz:1}; contacts occur every half cycle (steps[] lists them).
 */
export function runPath(g, t, o) {
  const { x0, x1, t0, t1, ease = 'outQuad', stride = 200, fps = 12 } = o;
  const ts = fps ? Math.floor(t * fps) / fps : t;
  const pv = g.p(ts, t0, t1, ease);
  const x = lerp(x0, x1, pv);
  const dist = Math.abs(x1 - x0);
  const dir = x1 >= x0 ? 1 : -1;
  const moving = ts > t0 && ts < t1;
  const steps = [];
  const nMax = Math.floor(dist / (stride / 2));
  for (let n = 0; n <= nMax; n++) {
    const pn = (n * stride / 2) / (dist || 1);
    const tn = ease === 'outQuad' ? timeAtOutQuad(pn, t0, t1) : t0 + pn * (t1 - t0);
    steps.push({ at: tn, x: x0 + dir * n * stride / 2 });
  }
  return { x, cycles: Math.abs(x - x0) / stride, moving, dir, steps };
}

/** Summed screen-shake offset for several impacts at `times` (each decays over dur). */
export function shakeAt(g, t, times, dur = 0.45, amp = 8, seed = 'quake') {
  let x = 0, y = 0;
  times.forEach((t0, i) => {
    const s = g.shake(t, t0, dur, amp, seed + i);
    x += s.x; y += s.y;
  });
  return { x, y };
}

/** Swaying kelp / seaweed stalk rooted at (x,y), height h. */
export function kelp(ctx, x, y, h, time, color = '#2d7a4a', seed = 0) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  const seg = 9;
  let px = x, py = y;
  for (let i = 1; i <= seg; i++) {
    const u = i / seg;
    const nx = x + Math.sin(time * 0.9 + seed + u * 2.4) * h * 0.09 * u + Math.sin(seed) * h * 0.04 * u;
    const ny = y - h * u;
    ctx.lineWidth = Math.max(2, h * 0.045 * (1 - u * 0.7));
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.ellipse(nx + (i % 4 ? 1 : -1) * h * 0.05, ny, h * 0.07, h * 0.022, (i % 4 ? 0.4 : -0.4), 0, TAU);
      ctx.fill();
    }
    px = nx; py = ny;
  }
  ctx.restore();
}

/**
 * Footfall times of a runPath-style walk without needing `g` (for sfx cue tables built at module load).
 * o:{x0,x1,t0,t1,ease:'outQuad'|'linear',stride}. Returns [{at,x}].
 */
export function contactTimes(o) {
  const { x0, x1, t0, t1, ease = 'linear', stride = 200 } = o;
  const dist = Math.abs(x1 - x0), dir = x1 >= x0 ? 1 : -1;
  const out = [];
  for (let n = 0; n <= Math.floor(dist / (stride / 2)); n++) {
    const pn = (n * stride / 2) / (dist || 1);
    out.push({ at: ease === 'outQuad' ? timeAtOutQuad(pn, t0, t1) : t0 + pn * (t1 - t0), x: x0 + dir * n * stride / 2 });
  }
  return out;
}
