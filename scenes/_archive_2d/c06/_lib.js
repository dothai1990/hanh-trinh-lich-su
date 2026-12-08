/**
 * scenes/c06/_lib.js — chapter-6 ("Thú có vú lên ngôi") helpers shared by c06s01..s03.
 *
 * Role:      everything the three mammal scenes draw in code: sky palettes, baked forest / tundra
 *            environments, plants (palm, trunks, branches, vines, ferns, conifers), code-drawn
 *            silhouettes (size-ladder critters, hippo, bat, fur-clad people, child, bus), foot/toe
 *            insets, size props (door, elephant outline, pencil, canine), campfire, blizzard,
 *            cave-art strokes, bone hut, plus the cut-out puppet renderer.
 * Origin:    the block from `softBlob` down to `contactTimes` and `envCretaceous` is COPIED from
 *            scenes/c05/_lib.js (AGENTS rule 22: copy, never import another chapter); the part
 *            after the marker "NEW IN CHAPTER 6" is written for this chapter.
 * Inputs:    `g` (render API, spec §3.2) or a raw 2D context `c` for functions that bake into
 *            cached layers (palm(c,…), bigTrunk(c,…), fern(c,…)). Logical 1920×1080 px, seconds.
 * Outputs:   drawing side effects; a few functions return geometry (pose, tips, paths).
 * Invariants: PURE & DETERMINISTIC (seeded `rng` only, no clock, no DOM except offscreen canvases);
 *            static art is baked once with g.layer(); live loops stay small (tablet budget
 *            <= ~2,000 particles/frame per scene, thin with g.quality); child-safe by construction
 *            (people are faceless silhouettes with plain walking staffs, no weapons).
 * Failure:   a missing creature image falls back to the engine placeholder; bad numbers are clamped.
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

/** Summed screen-shake offset for several impacts at `times` (each decays over dur). */
export function shakeAt(g, t, times, dur = 0.45, amp = 8, seed = 'quake') {
  let x = 0, y = 0;
  times.forEach((t0, i) => {
    const s = g.shake(t, t0, dur, amp, seed + i);
    x += s.x; y += s.y;
  });
  return { x, y };
}



// =======================================================================================
// NEW IN CHAPTER 6 (everything above this line is copied from scenes/c05/_lib.js)
// =======================================================================================

/** More sky palettes for the mammal chapter. */
export const SKY6 = {
  ashDawn:   { top: '#2f3a52', mid: '#8a7f80', low: '#e8c9a2', haze: '#b7a592', sun: '#ffe2b0', far: '#7a7480' },
  steamy:    { top: '#1f5560', mid: '#5f9f86', low: '#d6e6b0', haze: '#b9d8a4', sun: '#fff3c8', far: '#5b8c78' },
  eveningFo: { top: '#1c2a52', mid: '#8a5a72', low: '#f2a964', haze: '#d9966c', sun: '#ffd9a0', far: '#6a5a74' },
  river:     { top: '#2a6a8a', mid: '#8cc7b4', low: '#f3e3b0', haze: '#cfe3c0', sun: '#fff4cc', far: '#6d9a86' },
  tundra:    { top: '#4f6f9c', mid: '#a9bfd8', low: '#eaf1f7', haze: '#d6e2ee', sun: '#fff6e2', far: '#9db0c6' },
  tundraDusk:{ top: '#27355d', mid: '#7186ad', low: '#d9c4c0', haze: '#aebbd0', sun: '#ffe0b8', far: '#6a7a9a' },
  dawnThaw:  { top: '#35588c', mid: '#e8a98a', low: '#ffe3b0', haze: '#f2c9a0', sun: '#fff0c8', far: '#8aa0a0' },
  deepSea:   { top: '#0d5f8c', mid: '#0a4268', low: '#04223c', haze: '#0b4f77', sun: '#bff4ff', far: '#093a5c' },
};

/** Step-quantised progress: k in 0..1 -> multiples of 1/n (stop-motion growth). */
export function stepK(k, n) { return Math.floor(clamp(k, 0, 1) * n + 1e-6) / n; }

/** Image-space point (nx, ny in 0..1) -> logical px for a creature drawn with options o (x, y, length|height, facing). */
export function imgPt(g, key, o, nx, ny) {
  const m = g.meta(key);
  const iw = m.w, ih = m.h;
  const scale = o.height ? o.height / ih : o.length ? o.length / iw : 300 / ih;
  const flip = !!o.facing && o.facing !== (m.facing || 'right');
  const gy = (m.ground ?? 1) * ih;
  return { x: o.x + (nx * iw - iw / 2) * scale * (flip ? -1 : 1), y: o.y + (ny * ih - gy) * scale };
}

/** Draw `fn` rotated by `ang` about (x, y) (for leaping/sliding cut-outs). */
export function rotated(g, x, y, ang, fn) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.translate(-x, -y);
  fn();
  ctx.restore();
}

/** Keyframed path with leaps. wps: [{t, x, y, leap?}]; leap = arc height (px) of the segment that ENDS at this waypoint.
 *  Returns {x, y, dir (+1/-1), ang (rad, along the motion), moving, leaping}. */
export function pathAt(wps, t) {
  // facing = direction of the last segment that actually moved sideways (pauses keep the old facing)
  const dirAt = (i) => { for (let k = i; k >= 1; k--) { const dx = wps[k].x - wps[k - 1].x; if (Math.abs(dx) > 1) return dx >= 0 ? 1 : -1; } return o0dir; };
  const o0dir = wps.dir0 || 1;
  if (t <= wps[0].t) return { x: wps[0].x, y: wps[0].y, dir: o0dir, ang: 0, moving: false, leaping: false };
  for (let i = 1; i < wps.length; i++) {
    const a = wps[i - 1], b = wps[i];
    if (t <= b.t) {
      const u = clamp((t - a.t) / Math.max(1e-6, b.t - a.t), 0, 1);
      const arc = b.leap ? -4 * b.leap * u * (1 - u) : 0;
      const x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u) + arc;
      const dx = b.x - a.x, dy = b.y - a.y + (b.leap ? -4 * b.leap * (1 - 2 * u) : 0);
      const dir = dirAt(i);
      const moving = Math.abs(b.x - a.x) + Math.abs(b.y - a.y) > 1;
      return { x, y, dir, ang: moving ? 0.6 * Math.atan2(dy, Math.abs(dx) + 1e-6) * dir : 0, moving, leaping: !!b.leap && moving };
    }
  }
  const e = wps[wps.length - 1];
  return { x: e.x, y: e.y, dir: dirAt(wps.length - 1), ang: 0, moving: false, leaping: false };
}

/** Partial polyline stroke: draws the first `p` (0..1) of the length of pts; returns the tip {x, y}. */
export function strokeProgress(ctx, pts, p) {
  if (p <= 0 || pts.length < 2) return pts[0] ? { x: pts[0][0], y: pts[0][1] } : null;
  let total = 0;
  const segs = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); total += d; }
  let left = total * clamp(p, 0, 1);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  let tip = { x: pts[0][0], y: pts[0][1] };
  for (let i = 1; i < pts.length; i++) {
    const d = segs[i - 1];
    if (left >= d) { ctx.lineTo(pts[i][0], pts[i][1]); tip = { x: pts[i][0], y: pts[i][1] }; left -= d; } else {
      const u = left / (d || 1);
      tip = { x: lerp(pts[i - 1][0], pts[i][0], u), y: lerp(pts[i - 1][1], pts[i][1], u) };
      ctx.lineTo(tip.x, tip.y);
      break;
    }
  }
  ctx.stroke();
  return tip;
}

// ---------------------------------------------------------------------------------------
// plants of the warm Eocene forest
// ---------------------------------------------------------------------------------------

/** Palm tree: curved trunk + crown of arching fronds. */
export function palm(c, x, baseY, h, o = {}) {
  const { leaf = '#2f7a46', light = '#58a85a', trunk = '#6a5236', lean = 0.06, sway = 0, seed = 'palm', fronds = 11 } = o;
  const r = rng(seed + ':' + Math.round(x));
  c.save();
  const topX = x + lean * h + sway * 5, topY = baseY - h;
  c.strokeStyle = trunk;
  c.lineCap = 'round';
  c.lineWidth = Math.max(5, h * 0.05);
  c.beginPath();
  c.moveTo(x, baseY);
  c.quadraticCurveTo(x - lean * h * 0.4, baseY - h * 0.5, topX, topY);
  c.stroke();
  c.strokeStyle = 'rgba(25,15,8,0.35)';
  c.lineWidth = Math.max(1.5, h * 0.012);
  for (let k = 1; k < 10; k++) {
    const u = k / 10;
    const px = lerp(x, topX, u * u) - lean * h * 0.2 * u * (1 - u), py = baseY - h * u;
    c.beginPath();
    c.moveTo(px - h * 0.022, py);
    c.lineTo(px + h * 0.022, py + h * 0.008);
    c.stroke();
  }
  for (let i = 0; i < fronds; i++) {
    const u = i / (fronds - 1);
    const a0 = -Math.PI * 0.98 + u * Math.PI * 0.96;
    const L = h * (0.42 + 0.14 * r());
    frond(c, topX, topY, a0, L, 1.25 + r() * 0.5, h * 0.06, { color: r() < 0.4 ? light : leaf, stem: leaf, sway: sway * (0.5 + r()), steps: 16, lw: Math.max(1.6, h * 0.01) });
  }
  c.restore();
}

/** Big mossy trunk with tapered bark; returns nothing. (x = centre, w = base width) */
export function bigTrunk(c, x, baseY, topY, w, o = {}) {
  const { bark = '#4a3828', moss = '#4f7a3a', seed = 'trunk' } = o;
  const r = rng(seed + ':' + Math.round(x));
  c.save();
  const gr = c.createLinearGradient(x - w, 0, x + w, 0);
  gr.addColorStop(0, mixColor(bark, '#ffffff', 0.18));
  gr.addColorStop(0.5, bark);
  gr.addColorStop(1, mixColor(bark, '#000000', 0.55));
  c.fillStyle = gr;
  c.beginPath();
  c.moveTo(x - w * 0.55, baseY);
  c.bezierCurveTo(x - w * 0.5, baseY - (baseY - topY) * 0.4, x - w * 0.36, topY + 200, x - w * 0.3, topY);
  c.lineTo(x + w * 0.32, topY);
  c.bezierCurveTo(x + w * 0.4, topY + 200, x + w * 0.52, baseY - (baseY - topY) * 0.4, x + w * 0.62, baseY);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(15,8,4,0.35)';
  c.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const yy = topY + 30 + r() * (baseY - topY - 60);
    const xx = x + (r() - 0.5) * w * 0.7;
    c.beginPath();
    c.moveTo(xx, yy);
    c.quadraticCurveTo(xx + (r() - 0.5) * 14, yy + 30, xx + (r() - 0.5) * 10, yy + 70 + r() * 60);
    c.stroke();
  }
  for (let i = 0; i < 22; i++) {      // moss patches
    const yy = topY + r() * (baseY - topY);
    blob(c, x + (r() - 0.7) * w * 0.7, yy, 26 + r() * 40, 18 + r() * 30, moss, 0.5);
  }
  c.restore();
}

/** Branch from a polyline of [x, y] (thick at the first point). */
export function limb(c, pts, w0, o = {}) {
  const { bark = '#4a3828', moss = '#4f7a3a' } = o;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    c.strokeStyle = pass ? mixColor(bark, '#ffffff', 0.14) : mixColor(bark, '#000000', 0.25);
    for (let i = 1; i < pts.length; i++) {
      const u0 = (i - 1) / (pts.length - 1), u1 = i / (pts.length - 1);
      c.lineWidth = lerp(w0, w0 * 0.35, (u0 + u1) / 2) * (pass ? 0.72 : 1);
      c.beginPath();
      c.moveTo(pts[i - 1][0], pts[i - 1][1] - (pass ? w0 * 0.12 : 0));
      c.lineTo(pts[i][0], pts[i][1] - (pass ? w0 * 0.12 : 0));
      c.stroke();
    }
  }
  c.fillStyle = moss;
  for (let i = 1; i < pts.length; i++) { c.globalAlpha = 0.45; c.beginPath(); c.ellipse(pts[i][0], pts[i][1] - w0 * 0.35, w0 * 0.8, w0 * 0.3, 0, 0, TAU); c.fill(); }
  c.restore();
}

/** Hanging vine (live, sways). */
export function vine(ctx, x, y0, len, time, o = {}) {
  const { color = '#3f7a3a', sway = 14, seed = 0, leaf = '#5fa04c' } = o;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y0);
  const n = 8;
  const pts = [];
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    pts.push([x + Math.sin(time * 0.6 + seed + u * 2.1) * sway * u, y0 + len * u]);
  }
  pts.forEach((p) => ctx.lineTo(p[0], p[1]));
  ctx.stroke();
  ctx.fillStyle = leaf;
  pts.forEach((p, i) => { if (i % 2 === 1) { ctx.beginPath(); ctx.ellipse(p[0] + (i % 4 ? 7 : -7), p[1], 9, 4, i % 4 ? 0.5 : -0.5, 0, TAU); ctx.fill(); } });
  ctx.restore();
}

/** Bat silhouette with flapping wings. ph = flap phase (cycles), ang = body tilt. */
export function bat(g, x, y, s, ph, o = {}) {
  const { color = '#120d12', rim = 'rgba(255,200,140,0.55)', alpha = 1, dir = 1 } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(dir * s, s);
  const f = Math.sin(TAU * ph);
  const wing = (side, col, grow) => {
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    ctx.lineWidth = grow;
    ctx.beginPath();
    const up = -34 * f - 6;
    ctx.moveTo(0, -2);
    ctx.quadraticCurveTo(side * 22, up - 10, side * 54, up * 1.1 + 6);
    ctx.quadraticCurveTo(side * 44, up * 0.5 + 14, side * 36, up * 0.3 + 12);
    ctx.quadraticCurveTo(side * 28, up * 0.1 + 20, side * 18, 12);
    ctx.quadraticCurveTo(side * 8, 14, 0, 14);
    ctx.closePath();
    ctx.fill();
    if (grow) ctx.stroke();
  };
  for (const [col, grow] of [[rim, 3], [color, 0]]) {
    wing(-1, col, grow);
    wing(1, col, grow);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 5, 8 + grow * 0.4, 14 + grow * 0.4, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -10, 7.5 + grow * 0.4, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, -15); ctx.lineTo(-7, -25); ctx.lineTo(-1, -17);
    ctx.moveTo(6, -15); ctx.lineTo(7, -25); ctx.lineTo(1, -17);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// code-drawn mammal silhouettes (sizes, never claimed as ancient species)
// ---------------------------------------------------------------------------------------
const CRITTERS = {
  mouse: { bl: 1.55, bh: 0.62, ll: 0.3, hr: 0.3, sn: 0.4, ear: 'round', tail: [1.2, 0.5], lw: 0.1, color: '#6b5646' },
  cat:   { bl: 1.6, bh: 0.62, ll: 0.5, hr: 0.38, sn: 0.1, ear: 'point', tail: [1.0, 0.85], lw: 0.13, color: '#6f5a46' },
  dog:   { bl: 1.55, bh: 0.66, ll: 0.78, hr: 0.34, sn: 0.4, ear: 'drop', tail: [0.7, 0.5], lw: 0.15, color: '#74604a' },
  fox:   { bl: 1.45, bh: 0.5, ll: 0.7, hr: 0.3, sn: 0.46, ear: 'point', tail: [1.05, 0.2], lw: 0.12, color: '#8a5a38', bushy: true },
  cow:   { bl: 1.8, bh: 0.95, ll: 0.7, hr: 0.27, sn: 0.4, ear: 'horn', tail: [0.3, -0.9], lw: 0.14, color: '#5a4a40' },
};

/** Generic four-legged silhouette. (x, y) = ground contact point, h = total standing height px, facing o.dir (+1 right). */
export function critter(g, kind, x, y, h, o = {}) {
  const k = CRITTERS[kind] || CRITTERS.dog;
  const { dir = 1, alpha = 1, rim = 'rgba(255,214,150,0.7)', ph = 0, step = false, color = k.color } = o;
  const u = h / (k.ll + k.bh);
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const bodyY = -(k.ll + k.bh / 2) * u, bodyRx = (k.bl * u) / 2, bodyRy = (k.bh * u) / 2;
  const headX = bodyRx * 0.85 + k.hr * u * 0.7, headY = bodyY - bodyRy * (kind === 'cow' ? -0.1 : 0.5);
  const sw = step ? Math.sin(ph * TAU) : 0;
  const pass = (col, grow) => {
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    // legs: tapered, slightly bent
    const lx = [-0.34, -0.2, 0.2, 0.34];
    lx.forEach((fx, i) => {
      const lift = step ? (i % 2 ? sw : -sw) * 0.12 * u : 0;
      const hx = fx * k.bl * u, hy = bodyY + bodyRy * 0.3, fy = -Math.max(0, lift * 0.4), fxx = hx + lift;
      const wt = k.lw * u * 1.7 + grow, wb = k.lw * u * 0.95 + grow;
      ctx.beginPath();
      ctx.moveTo(hx - wt / 2, hy);
      ctx.quadraticCurveTo(hx - wt * 0.35 + (i % 2 ? 2 : -2) * u * 0.02, (hy + fy) / 2, fxx - wb / 2, fy);
      ctx.lineTo(fxx + wb / 2 + u * 0.05, fy);
      ctx.lineTo(fxx + wb / 2, fy - u * 0.05);
      ctx.quadraticCurveTo(hx + wt * 0.35, (hy + fy) / 2, hx + wt / 2, hy);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath(); ctx.ellipse(fxx + wb * 0.25, fy - wb * 0.28, wb * 0.78 + grow * 0.5, wb * 0.42 + grow * 0.5, 0, 0, TAU); ctx.fill();   // paw / hoof
    });
    // tail
    ctx.lineWidth = Math.max(2, (k.bushy ? 0.3 : 0.1) * u * 0.6) + grow;
    ctx.beginPath();
    ctx.moveTo(-bodyRx * 0.9, bodyY - bodyRy * 0.2);
    ctx.quadraticCurveTo(-bodyRx - k.tail[0] * u * 0.5, bodyY - k.tail[1] * u * 0.9, -bodyRx - k.tail[0] * u * 0.9, bodyY - k.tail[1] * u * 0.35 + 0.1 * u);
    ctx.stroke();
    // body + head
    ctx.beginPath();
    ctx.ellipse(0, bodyY, bodyRx + grow, bodyRy + grow, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath(); ctx.ellipse(bodyRx * 0.42, bodyY - bodyRy * 0.04, bodyRx * 0.6 + grow, bodyRy * 1.1 + grow, 0, 0, TAU); ctx.fill();        // chest
    ctx.beginPath(); ctx.ellipse(-bodyRx * 0.5, bodyY, bodyRx * 0.52 + grow, bodyRy * 1.06 + grow, 0, 0, TAU); ctx.fill();                       // haunch
    ctx.beginPath();
    ctx.ellipse(headX, headY, k.hr * u * 0.9 + grow, k.hr * u * 0.78 + grow, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();                                                       // neck bridge
    ctx.moveTo(bodyRx * 0.55, bodyY - bodyRy * 0.9);
    ctx.lineTo(headX, headY - k.hr * u * 0.6);
    ctx.lineTo(headX, headY + k.hr * u * 0.6);
    ctx.lineTo(bodyRx * 0.6, bodyY + bodyRy * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();                                                       // snout
    ctx.ellipse(headX + k.hr * u * 0.7 + k.sn * u * 0.3, headY + k.hr * u * 0.14, k.sn * u * 0.5 + grow, k.hr * u * 0.3 + grow, 0, 0, TAU);
    ctx.fill();
    // ears
    ctx.beginPath();
    if (k.ear === 'round') { ctx.arc(headX - k.hr * u * 0.15, headY - k.hr * u * 0.85, k.hr * u * 0.42 + grow, 0, TAU); }
    else if (k.ear === 'point') { ctx.moveTo(headX - k.hr * u * 0.5, headY - k.hr * u * 0.6); ctx.lineTo(headX - k.hr * u * 0.2, headY - k.hr * u * 1.5 - grow); ctx.lineTo(headX + k.hr * u * 0.25, headY - k.hr * u * 0.7); ctx.closePath(); }
    else if (k.ear === 'drop') { ctx.ellipse(headX - k.hr * u * 0.3, headY - k.hr * u * 0.1, k.hr * u * 0.22 + grow, k.hr * u * 0.55 + grow, 0.3, 0, TAU); }
    else {                                                                 // cow: a drooping ear and two curved horns
      ctx.ellipse(headX - k.hr * u * 0.55, headY - k.hr * u * 0.25, k.hr * u * 0.42 + grow, k.hr * u * 0.18 + grow, 0.3, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.lineWidth = Math.max(3, k.hr * u * 0.16) + grow;
      ctx.moveTo(headX - k.hr * u * 0.1, headY - k.hr * u * 0.7); ctx.quadraticCurveTo(headX - k.hr * u * 0.45, headY - k.hr * u * 1.2, headX - k.hr * u * 0.05, headY - k.hr * u * 1.55);
      ctx.moveTo(headX + k.hr * u * 0.25, headY - k.hr * u * 0.65); ctx.quadraticCurveTo(headX + k.hr * u * 0.1, headY - k.hr * u * 1.2, headX + k.hr * u * 0.5, headY - k.hr * u * 1.45);
      ctx.stroke(); ctx.beginPath();
    }
    ctx.fill();
  };
  pass(rim, 3);
  pass(color, 0);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';                               // eye
  ctx.beginPath();
  ctx.arc(headX + k.hr * u * 0.28, headY - k.hr * u * 0.08, Math.max(2, k.hr * u * 0.1), 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Hippopotamus silhouette (side view, facing right). h = body height px. */
export function hippo(g, x, y, h, o = {}) {
  const { alpha = 1, color = '#7b6a72', rim = 'rgba(255,214,170,0.75)', dir = 1 } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(dir * h / 100, h / 100);
  ctx.lineCap = 'round';
  const pass = (col, gr) => {
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    ctx.lineWidth = 15 + gr;
    ctx.beginPath(); ctx.moveTo(-45, -30); ctx.lineTo(-45, -4); ctx.moveTo(-15, -30); ctx.lineTo(-15, -4); ctx.moveTo(22, -30); ctx.lineTo(22, -4); ctx.moveTo(48, -30); ctx.lineTo(48, -4); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -55, 74 + gr, 38 + gr, 0, 0, TAU); ctx.fill();            // barrel body
    ctx.beginPath(); ctx.ellipse(78, -50, 38 + gr, 29 + gr, -0.05, 0, TAU); ctx.fill();        // head
    ctx.beginPath(); ctx.ellipse(104, -44, 20 + gr, 22 + gr, 0, 0, TAU); ctx.fill();           // broad muzzle
    ctx.beginPath(); ctx.arc(70, -76, 7 + gr, 0, TAU); ctx.arc(92, -73, 6 + gr, 0, TAU); ctx.fill();   // ear + eye bump
    ctx.lineWidth = 6 + gr;
    ctx.beginPath(); ctx.moveTo(-72, -62); ctx.quadraticCurveTo(-84, -56, -80, -44); ctx.stroke();        // tiny tail
  };
  pass(rim, 3);
  pass(color, 0);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(92, -72, 3.4, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(112, -40, 5, 3, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

/** Bone-coloured foot seen from the side. toes = 4 | 3 | 1 (one big hoof). (cx, cy) = where the toes meet the leg bone. */
export function foot(ctx, cx, cy, s, toes, o = {}) {
  const { bone = '#f2e8cc', hoof = '#8a6a4e', alpha = 1 } = o;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineCap = 'round';
  ctx.strokeStyle = bone;
  ctx.fillStyle = bone;
  ctx.lineWidth = s * 0.28;                               // leg bone with a knob at the top and an ankle
  ctx.beginPath(); ctx.moveTo(cx, cy - s * 1.75); ctx.lineTo(cx, cy - s * 0.2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy - s * 1.75, s * 0.24, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy - s * 0.18, s * 0.27, 0, TAU); ctx.fill();
  const spec = toes === 4 ? [[-0.66, 0.95, 0.15], [-0.24, 1.18, 0.17], [0.24, 1.18, 0.17], [0.66, 0.95, 0.15]]
    : toes === 3 ? [[-0.55, 0.98, 0.16], [0, 1.22, 0.24], [0.55, 0.98, 0.16]]
      : [[0, 1.0, 0.42]];
  for (const [ang, len, w] of spec) {
    const sx = cx, sy = cy - s * 0.15;
    const ex = sx + Math.sin(ang) * s * len * 0.78, ey = sy + Math.cos(ang) * s * len * 0.9;
    ctx.strokeStyle = bone;
    ctx.lineWidth = s * w * 1.5;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = hoof;
    ctx.beginPath();
    ctx.ellipse(ex, ey + s * 0.02, s * w * (toes === 1 ? 1.5 : 1.15), s * w * (toes === 1 ? 0.95 : 0.8), 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** Door outline (dashed, glowing) for "as tall as a door". (x, y) = bottom-centre. */
export function doorOutline(g, x, y, w, h, a = 1, color = '#ffe2a8') {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.fillStyle = 'rgba(255,226,168,0.07)';
  ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 10]);
  ctx.strokeRect(x - w / 2, y - h, w, h);
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + w * 0.32, y - h * 0.48, 7, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Elephant ghost (dashed outlines, faint fill) for size comparisons. h = shoulder height px, (x, y) = ground, facing dir. */
export function elephantOutline(g, x, y, h, a = 1, o = {}) {
  if (a <= 0) return;
  const { dir = 1, color = '#ffe2a8' } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.translate(x, y);
  ctx.scale(dir * h / 100, h / 100);
  ctx.strokeStyle = color;
  ctx.fillStyle = 'rgba(255,226,168,0.12)';
  ctx.lineWidth = 3 * 100 / h;
  ctx.setLineDash([8 * 100 / h, 6 * 100 / h]);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const shape = (fn) => { ctx.beginPath(); fn(); ctx.fill(); ctx.stroke(); };
  [-44, -22, 22, 44].forEach((lx, i) => shape(() => { ctx.rect(lx - 7, -48, 14, 48); }));                        // four legs
  shape(() => ctx.ellipse(-2, -66, 68, 40, 0, 0, TAU));                                                          // body
  shape(() => ctx.ellipse(66, -76, 26, 30, 0, 0, TAU));                                                          // head
  shape(() => ctx.ellipse(54, -70, 12, 24, 0.2, 0, TAU));                                                        // ear
  ctx.setLineDash([]);
  ctx.lineWidth = 15;                                                                                            // trunk
  ctx.strokeStyle = 'rgba(255,226,168,0.28)';
  ctx.beginPath(); ctx.moveTo(84, -68); ctx.quadraticCurveTo(100, -40, 90, -8); ctx.stroke();
  ctx.setLineDash([8, 6]); ctx.lineWidth = 2.2; ctx.strokeStyle = color;
  ctx.beginPath(); ctx.moveTo(90, -72); ctx.quadraticCurveTo(108, -40, 97, -6); ctx.moveTo(78, -62); ctx.quadraticCurveTo(92, -36, 83, -4); ctx.stroke();
  ctx.setLineDash([]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,226,168,0.6)';
  ctx.beginPath(); ctx.moveTo(-68, -78); ctx.quadraticCurveTo(-82, -60, -76, -34); ctx.stroke();               // tail
  ctx.restore();
}

/** Pencil lying at angle rot, length len px (for the Smilodon tooth). */
export function pencil(g, x, y, len, rot = 0) {
  const ctx = g.ctx;
  const th = len * 0.075;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = '#f2c230';
  ctx.fillRect(0, -th / 2, len * 0.82, th);
  ctx.fillStyle = '#d9a014';
  ctx.fillRect(0, -th / 2, len * 0.82, th * 0.22);
  ctx.fillStyle = '#e8c6a0';
  ctx.beginPath(); ctx.moveTo(len * 0.82, -th / 2); ctx.lineTo(len, 0); ctx.lineTo(len * 0.82, th / 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a2a30';
  ctx.beginPath(); ctx.moveTo(len * 0.95, -th * 0.12); ctx.lineTo(len, 0); ctx.lineTo(len * 0.95, th * 0.12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e88aa0';
  ctx.fillRect(-len * 0.07, -th / 2, len * 0.07, th);
  ctx.fillStyle = '#b8bcc4';
  ctx.fillRect(-len * 0.02, -th / 2, len * 0.03, th);
  ctx.restore();
}

/** Curved sabre canine, tip pointing down at the end. len px, rot rad. */
export function canine(g, x, y, len, rot = 0) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const w = len * 0.1;
  const gr = ctx.createLinearGradient(-w, 0, w, 0);
  gr.addColorStop(0, '#fff8e6');
  gr.addColorStop(1, '#d8c8a0');
  ctx.fillStyle = gr;
  ctx.strokeStyle = 'rgba(80,60,30,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-w, 0);
  ctx.quadraticCurveTo(-w * 0.8, len * 0.55, w * 0.2, len);
  ctx.quadraticCurveTo(w * 1.2, len * 0.5, w, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// people (route A: silhouettes, never faces, never raised weapons)
// ---------------------------------------------------------------------------------------

/** Fur-clad person silhouette with a plain walking staff. (x, y) = feet, h = height px, dir +1/-1, ph = walk phase (cycles). */
export function person(g, x, y, h, o = {}) {
  const { color = '#0f1118', rim = 'rgba(255,214,150,0.75)', dir = 1, ph = 0, walk = false, staff = true, alpha = 1, hood = true, child: isChild = false } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(dir * h / 100, h / 100);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const sw = walk ? Math.sin(ph * TAU) : 0;
  const shapes = (col, gr) => {
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    ctx.lineWidth = 7 + gr;                                                    // legs
    ctx.beginPath(); ctx.moveTo(-3, -40); ctx.lineTo(-4 + sw * 7, -2); ctx.moveTo(3, -40); ctx.lineTo(4 - sw * 7, -2); ctx.stroke();
    ctx.lineWidth = 4.5 + gr;                                                  // boots
    ctx.beginPath(); ctx.moveTo(-4 + sw * 7, -1.5); ctx.lineTo(-9 + sw * 7, -1.5); ctx.moveTo(4 - sw * 7, -1.5); ctx.lineTo(9 - sw * 7, -1.5); ctx.stroke();
    ctx.lineWidth = 1 + gr;                                                    // fur coat with a ragged hem
    ctx.beginPath();
    ctx.moveTo(-11, -76); ctx.quadraticCurveTo(-16, -56, -17, -34);
    for (let i = 0; i < 5; i++) { ctx.lineTo(-17 + (i + 0.5) * 6.8, -29 + (i % 2 ? 0 : 3)); ctx.lineTo(-17 + (i + 1) * 6.8, -34); }
    ctx.quadraticCurveTo(16, -56, 11, -76); ctx.quadraticCurveTo(0, -80, -11, -76);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -87, 8.4 + gr * 0.5, 0, TAU); ctx.fill();         // head
    if (hood) { ctx.beginPath(); ctx.arc(-1.5, -88, 11 + gr * 0.5, Math.PI * 0.85, Math.PI * 2.1); ctx.lineTo(8, -78); ctx.lineTo(-10, -78); ctx.closePath(); ctx.fill(); }
    ctx.lineWidth = 5 + gr;                                                    // arms
    ctx.beginPath(); ctx.moveTo(-10, -72); ctx.lineTo(-13 - sw * 3, -52); ctx.moveTo(10, -72); ctx.lineTo(16, -54); ctx.stroke();
    if (staff) { ctx.lineWidth = 3.4 + gr; ctx.beginPath(); ctx.moveTo(16, -62); ctx.lineTo(17 + sw * 1.5, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(16, -63, 3.6 + gr * 0.5, 0, TAU); ctx.fill(); }
  };
  if (isChild) ctx.scale(0.8, 0.8);
  shapes(rim, 2.6);
  shapes(color, 0);
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// fire, ice and snow
// ---------------------------------------------------------------------------------------

/** Camp fire: warm glow + licking flames + rising embers. s = scale (1 = 160 px tall). */
export function campfire(g, x, y, s, time, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  g.fx.glow(x, y - 60 * s, 420 * s, '#ff8a30', 0.38 * a * (0.85 + 0.15 * Math.sin(time * 9)));
  g.fx.glow(x, y - 40 * s, 170 * s, '#ffd080', 0.45 * a);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 6; k++) {
    const fl = Math.sin(time * (7 + k * 1.7) + k * 2);
    const hh = (70 + 40 * (k % 3 === 0 ? 1 : 0.6)) * s * (0.85 + 0.15 * fl);
    const xx = x + (k - 2.5) * 13 * s + fl * 5 * s;
    blob(ctx, xx, y - hh * 0.55, hh * 0.28, hh * 0.62, '#ff5a10', 0.55 * a);
    blob(ctx, xx, y - hh * 0.45, hh * 0.19, hh * 0.45, '#ff9a30', 0.7 * a);
    blob(ctx, xx, y - hh * 0.3, hh * 0.1, hh * 0.25, '#ffe08a', 0.8 * a);
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#2a1a10';                                   // logs
  ctx.lineCap = 'round';
  ctx.lineWidth = 12 * s;
  ctx.beginPath(); ctx.moveTo(x - 46 * s, y + 6 * s); ctx.lineTo(x + 40 * s, y - 8 * s); ctx.moveTo(x - 40 * s, y - 8 * s); ctx.lineTo(x + 46 * s, y + 6 * s); ctx.stroke();
  ctx.restore();
  g.fx.particles({ seed: 'fire-embers', count: Math.round(26 * s), t: time, origin: { x, y: y - 40 * s }, originSpread: 22 * s, speed: [40, 110], angle: [-Math.PI * 0.62, -Math.PI * 0.38], life: [1.2, 2.4], size: [1.4, 3], colors: ['#ffb060', '#ffd890'], loop: true, shape: 'glow', fade: 'inout', alpha: 0.8 * a });
}

/** Blizzard: slanted wind streaks + big flakes. k = 0..1 intensity. */
export function blizzard(g, time, k, o = {}) {
  if (k <= 0) return;
  const ctx = g.ctx;
  const { wind = 260, seed = 'bliz', color = '#f4f8ff' } = o;
  g.fx.fall({ seed: seed + 's', count: Math.round(260 * k), t: time, kind: 'snow', alpha: 0.9, wind });
  const n = Math.round(46 * k * clamp(g.quality ?? 1, 0.4, 1));
  const r = rng(seed + 'x');
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const sp = 700 + r() * 800, y0 = r() * H, ph = r() * 3, len = 70 + r() * 190;
    const x = (((r() * (W + 400) - time * sp * 0.6 + 4000 * ph) % (W + 400)) + (W + 400)) % (W + 400) - 200;
    const y = (y0 + time * 90 * (0.5 + r())) % H;
    ctx.strokeStyle = rgba(color, (0.1 + 0.2 * r()) * k);
    ctx.lineWidth = 1.5 + 3 * r();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + len * 0.14); ctx.stroke();
  }
  ctx.restore();
  g.fx.fog(0.22 * k, '#dfe9f3', { from: 0.2 });
}

/** Snow/ice tundra environment: far icy ridges, sparse spruce, tussock steppe. Returns draw steps like envCretaceous. */
export function envTundra(g, cam, time, o = {}) {
  const pal = o.pal || SKY6.tundra;
  const far = bake(g, 'tun-far', 320, 520, (c) => {
    ridge(c, 'tun-r1', { base: 650, amp: 260, color: '#dde8f2', fade: '#a9bcd0', freq: 0.4, jag: 22 });
    ridge(c, 'tun-r2', { base: 700, amp: 150, color: '#b8c9d9', fade: '#93a8bd', freq: 0.7, jag: 14 });
    const r = rng('tun-fc');
    for (let i = 0; i < 18; i++) conifer(c, -100 + i * 120 + r() * 70, 745 + r() * 8, 130 + r() * 70, { color: '#52695f', trunk: '#4a4a44', crownFrom: 0.3, tiers: 5, hi: '#e8f0f6', seed: 'tf' + i });
    ridge(c, 'tun-r3', { base: 760, amp: 50, color: '#d5e0ea', fade: '#c3d1de', freq: 0.9, jag: 8 });
  });
  const mid = bake(g, 'tun-mid', 450, 450, (c) => {
    const r = rng('tun-mid');
    for (let i = 0; i < 7; i++) conifer(c, 120 + i * 290 + r() * 100, 800 + r() * 14, 260 + r() * 120, { color: '#3e5a50', trunk: '#3a342c', crownFrom: 0.4, tiers: 6, hi: '#f2f7fb', seed: 'tm' + i });
    for (let i = 0; i < 12; i++) blob(c, r() * W, 805 + r() * 50, 150 + r() * 160, 18 + r() * 16, '#f5f9fc', 0.7);
  });
  const ground = bake(g, 'tun-ground', 760, 330, (c) => {
    groundBase(c, { y0: 790, top: '#dde7ef', bottom: '#8c8472', seed: 'tun-g', count: 700, speck: ['rgba(60,50,40,.35)', 'rgba(255,255,255,.5)', 'rgba(140,120,80,.35)'], patches: [{ color: '#f6fafc', alpha: 0.5, n: 18 }, { color: '#9a8c6a', alpha: 0.35, n: 12 }] });
    const r = rng('tun-gr');
    for (let i = 0; i < 120; i++) grass(c, r() * W, 830 + Math.pow(r(), 0.7) * 230, 16 + r() * 38, r() < 0.5 ? '#a8946a' : '#c2ae80', { seed: 'tgr' + i });
    for (let i = 0; i < 24; i++) blob(c, r() * W, 840 + Math.pow(r(), 0.8) * 220, 90 + r() * 200, 14 + r() * 24, '#ffffff', 0.55);
  });
  return {
    pal,
    sky() { drawSky(g, pal, { horizon: 800 }); sun(g, o.sunX ?? 1400, o.sunY ?? 300, 52, pal, o.sunK ?? 0.55); clouds(g, time, { y0: 90, y1: 340, count: 6, color: '#f4f8ff', alpha: 0.34, speed: 9, seed: 'tun-c' }); },
    far() { put(g, far, cam, 0.2); mist(g, time, { y: 760, h: 100, color: pal.haze, alpha: 0.5, count: 6, seed: 'tun-m' }); },
    mid() { put(g, mid, cam, 0.5); },
    ground() { put(g, ground, cam, 1); },
    near(sceneTime = time) {
      const ctx = g.ctx;
      ctx.save();
      ctx.translate(cam.x * 1.2, cam.y * 1.2);
      const r = rng('tun-near');
      for (let i = 0; i < 14; i++) {
        const x = (i / 13) * 2100 - 90 + r() * 70, y = 1030 + r() * 70;
        grass(ctx, x, y, 60 + r() * 50, i % 2 ? '#a89466' : '#c7b385', { blades: 8, sway: 0.4 * Math.sin(sceneTime * 0.9 + i * 0.9), seed: 'tn' + i });
      }
      ctx.restore();
    },
  };
}

// ---------------------------------------------------------------------------------------
// cave, bones, art
// ---------------------------------------------------------------------------------------

/** Catmull-Rom smoothing of a polyline [[x, y], ...] into `n` points per span. */
export function smoothPath(pts, n = 7) {
  if (pts.length < 3) return pts;
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const u = k / n, u2 = u * u, u3 = u2 * u;
      out.push([
        0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3),
        0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3),
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Cave painting strokes (unit box 0..1 x 0..0.85, mammoth facing left, in the style of Ice Age cave art). Drawn in order. */
export const MAMMOTH_ART = [
  [[0.90, 0.46], [0.90, 0.34], [0.84, 0.26], [0.73, 0.22], [0.61, 0.20], [0.51, 0.15], [0.42, 0.07], [0.32, 0.05], [0.24, 0.10], [0.19, 0.20], [0.17, 0.31]],         // back and the high domed head
  [[0.17, 0.31], [0.14, 0.40], [0.11, 0.50], [0.10, 0.60], [0.13, 0.66], [0.17, 0.62], [0.19, 0.52], [0.22, 0.43]],                                                     // trunk, down and back up
  [[0.22, 0.43], [0.28, 0.43], [0.34, 0.48], [0.38, 0.57]],                                                                                                            // throat and chest
  [[0.38, 0.57], [0.36, 0.69], [0.35, 0.80], [0.41, 0.81], [0.42, 0.70], [0.45, 0.61], [0.52, 0.59], [0.60, 0.60], [0.61, 0.70], [0.61, 0.80], [0.67, 0.81], [0.68, 0.68], [0.72, 0.60], [0.80, 0.58], [0.86, 0.61], [0.86, 0.72], [0.85, 0.81], [0.91, 0.82], [0.92, 0.68], [0.90, 0.46]],   // legs and belly
  [[0.27, 0.32], [0.18, 0.40], [0.08, 0.38], [0.03, 0.27], [0.05, 0.16], [0.11, 0.10]],                                                                                // long curved tusk
  [[0.31, 0.30], [0.25, 0.42], [0.18, 0.48], [0.13, 0.46]],                                                                                                            // second tusk
  [[0.30, 0.13], [0.34, 0.19], [0.38, 0.17], [0.36, 0.11]],                                                                                                            // small ear
  [[0.50, 0.20], [0.52, 0.30], [0.51, 0.40]], [[0.60, 0.26], [0.62, 0.38], [0.61, 0.50]], [[0.70, 0.28], [0.72, 0.40], [0.71, 0.52]], [[0.80, 0.34], [0.81, 0.44]],   // long fur
].map((st) => smoothPath(st, 6));

/** Draws the cave art of a mammoth in a box at (x, y) of width w, p = 0..1 over all strokes (stepped by the caller). Returns the pen tip. */
export function mammothArt(ctx, x, y, w, p, color = '#c8602a') {
  const n = MAMMOTH_ART.length;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w, w);
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.017;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  let tip = null;
  for (let i = 0; i < n; i++) {
    const q = clamp(p * n - i, 0, 1);
    if (q <= 0) break;
    tip = strokeProgress(ctx, MAMMOTH_ART[i], q);
  }
  ctx.restore();
  return tip ? { x: x + tip.x * w, y: y + tip.y * w } : null;
}

/** Bone-and-hide dome hut. k = build progress 0..1 (ribs first, then hides). (x, y) = ground centre, w = width. */
export function boneHut(g, x, y, w, k, time) {
  const ctx = g.ctx;
  const h = w * 0.62;
  const ribs = 9;
  ctx.save();
  ctx.translate(x, y);
  // dark interior opening
  ctx.fillStyle = '#1a0f0a';
  ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h, 0, Math.PI, TAU); ctx.fill();
  const hideK = clamp((k - 0.55) / 0.45, 0, 1);
  if (hideK > 0) {                                           // hide panels fill between the ribs
    for (let i = 0; i < ribs - 1; i++) {
      const pk = clamp(hideK * (ribs - 1) - i, 0, 1);
      if (pk <= 0) continue;
      const a0 = Math.PI + (i / (ribs - 1)) * Math.PI, a1 = Math.PI + ((i + 1) / (ribs - 1)) * Math.PI;
      ctx.fillStyle = (i % 3 === 1) ? '#6a4a34' : (i % 3 === 2 ? '#7d5a3e' : '#5a3e2c');
      ctx.globalAlpha = pk;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.ellipse(0, 0, w / 2, h, 0, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // door gap (lit by the fire inside)
  const dg = ctx.createRadialGradient(0, -h * 0.12, 4, 0, -h * 0.12, w * 0.2);
  dg.addColorStop(0, 'rgba(255,190,100,0.95)');
  dg.addColorStop(1, 'rgba(120,50,10,0)');
  if (hideK > 0.6) { ctx.fillStyle = dg; ctx.beginPath(); ctx.ellipse(0, -h * 0.12, w * 0.12, h * 0.26, 0, 0, TAU); ctx.fill(); }
  // ribs (curved big bones / tusks)
  const nr = Math.ceil(clamp(k / 0.55, 0, 1) * ribs);
  ctx.strokeStyle = '#efe4c8';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(5, w * 0.022);
  for (let i = 0; i < nr; i++) {
    const a = Math.PI + (i / (ribs - 1)) * Math.PI;
    const ex = Math.cos(a) * w / 2, ey = Math.sin(a) * h;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * w * 0.5, 0);
    ctx.quadraticCurveTo(Math.cos(a) * w * 0.52, Math.sin(a) * h * 0.55, ex * 0.9, ey * 0.9);
    ctx.stroke();
  }
  ctx.restore();
  void time;
}

/** Hand print stencil (cave art). (x, y) = wrist, s = scale. */
export function handPrint(ctx, x, y, s, color = 'rgba(200,90,50,0.8)', rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(0, -s * 0.5, s * 0.42, s * 0.5, 0, 0, TAU); ctx.fill();
  [[-0.34, -1.05, -0.25], [-0.12, -1.25, -0.08], [0.12, -1.25, 0.08], [0.32, -1.1, 0.22], [0.5, -0.62, 0.9]].forEach(([fx, fy, a], i) => {
    ctx.lineWidth = s * (i === 4 ? 0.2 : 0.17);
    ctx.beginPath(); ctx.moveTo(fx * s * 0.5, -s * 0.55); ctx.lineTo(fx * s + a * s * 0.1, fy * s); ctx.stroke();
  });
  ctx.restore();
}

/** Small pyramid icon. (x, y) = base centre. */
export function pyramidIcon(ctx, x, y, s, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  const gr = ctx.createLinearGradient(x - s, y - s, x + s, y);
  gr.addColorStop(0, '#f4d78e');
  gr.addColorStop(1, '#c79a4a');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x, y - s * 0.9); ctx.lineTo(x + s, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(80,50,10,0.35)';
  ctx.beginPath(); ctx.moveTo(x, y - s * 0.9); ctx.lineTo(x + s, y); ctx.lineTo(x + s * 0.1, y); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** Drifting aurora-like icy shimmer for the "Earth gets colder" teaser. */
export function icyShimmer(g, time, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = 220 + i * 380 + 60 * Math.sin(time * 0.3 + i);
    blob(ctx, x, 200 + 30 * Math.sin(time * 0.4 + i * 2), 360, 70, i % 2 ? '#a8e8ff' : '#c8f0ff', 0.22 * a);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// warm Eocene forest (c06s01 b3-b5)
// ---------------------------------------------------------------------------------------

/** Geometry shared by the forest layer and the scenes that put animals on its branches (logical px). */
export const EO = {
  trunks: [{ x: 470, w: 150 }, { x: 1310, w: 170 }, { x: 1790, w: 130 }],
  branches: {
    B1: [[470, 650], [620, 606], [790, 572]],
    B2: [[1310, 598], [1180, 552], [1010, 524]],
    B3: [[1320, 730], [1470, 688], [1600, 672]],
    B4: [[470, 470], [340, 432], [215, 440]],
    B5: [[1790, 528], [1700, 486], [1612, 476]],
  },
  hollow: { x: 1302, y: 662, rx: 27, ry: 46 },
};

/** Warm, steamy forest. Steps: sky, far, midBack, trunks, ground, near, canopy (draw animals between trunks() and near()). */
export function envEocene(g, cam, time, o = {}) {
  const pal = o.pal || SKY6.steamy;
  const far = bake(g, 'eo-far', 280, 560, (c) => {
    ridge(c, 'eo-r1', { base: 640, amp: 150, color: '#5f9482', fade: '#8fbba5', freq: 0.5 });
    const r = rng('eo-fp');
    for (let i = 0; i < 20; i++) palm(c, -100 + i * 110 + r() * 60, 722 + r() * 10, 190 + r() * 90, { leaf: '#4d8a70', light: '#6aa88a', trunk: '#587a64', seed: 'efp' + i });
    ridge(c, 'eo-r2', { base: 770, amp: 70, color: '#4f8a6a', fade: '#6aa88a', freq: 0.8 });
  });
  const midB = bake(g, 'eo-midb', 100, 800, (c) => {
    const r = rng('eo-mb');
    for (let i = 0; i < 12; i++) {
      const x = -60 + i * 170 + r() * 80;
      if (i % 2) palm(c, x, 800 + r() * 20, 380 + r() * 160, { leaf: '#2c7046', light: '#4f9a58', trunk: '#4e3f2c', seed: 'emp' + i });
      else broadleaf(c, x, 810 + r() * 16, 330 + r() * 120, { leaf: '#2f6a44', light: '#58a05a', trunk: '#3d3226', seed: 'emb' + i });
    }
  });
  const trunks = bake(g, 'eo-trunks', 0, 1080, (c) => {
    EO.trunks.forEach((tr, i) => bigTrunk(c, tr.x, 960, -60, tr.w, { seed: 'et' + i }));
    Object.values(EO.branches).forEach((pts) => limb(c, pts, 32));
    const hw = EO.hollow;
    c.fillStyle = '#0c0705';
    c.beginPath(); c.ellipse(hw.x, hw.y, hw.rx, hw.ry, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(30,18,10,0.9)'; c.lineWidth = 7; c.beginPath(); c.ellipse(hw.x, hw.y, hw.rx + 3, hw.ry + 3, 0, 0, TAU); c.stroke();
    const r = rng('eo-leaf');
    Object.values(EO.branches).forEach((pts) => {                     // leaf tufts around the branches
      for (let k = 0; k < 6; k++) {
        const u = 0.25 + 0.75 * (k / 5), i = Math.min(pts.length - 2, Math.floor(u * (pts.length - 1)));
        const f = u * (pts.length - 1) - i;
        const px = lerp(pts[i][0], pts[i + 1][0], f), py = lerp(pts[i][1], pts[i + 1][1], f);
        blob(c, px + (r() - 0.5) * 50, py - 40 - r() * 30, 70 + r() * 40, 34 + r() * 24, k % 2 ? '#2f7a46' : '#3f9a52', 0.9);
        blob(c, px + (r() - 0.5) * 50, py + 24 + r() * 20, 50 + r() * 30, 20 + r() * 14, '#27623a', 0.85);
      }
    });
  });
  const ground = bake(g, 'eo-ground', 800, 280, (c) => {
    const fade = c.createLinearGradient(0, 800, 0, 860);                  // soft top edge: the ground melts into the forest haze
    fade.addColorStop(0, rgba('#3e6a3c', 0));
    fade.addColorStop(1, rgba('#3e6a3c', 1));
    c.fillStyle = fade;
    c.fillRect(-160, 800, W + 320, 62);
    groundBase(c, { y0: 858, top: '#3e6a3c', bottom: '#1c3422', seed: 'eo-g', count: 700, speck: ['rgba(140,200,110,.35)', 'rgba(10,30,18,.4)', 'rgba(200,170,90,.3)'], patches: [{ color: '#5a8e48', alpha: 0.3, n: 14 }, { color: '#142a1c', alpha: 0.3, n: 10 }] });
    const r = rng('eo-gf');
    for (let i = 0; i < 30; i++) fern(c, r() * W, 838 + r() * 36, 46 + r() * 50, { color: '#2a6e3e', light: '#4f9a52', fronds: 7, seed: 'egb' + i });   // bushes hide the seam
    for (let i = 0; i < 46; i++) fern(c, r() * W, 880 + r() * 190, 50 + r() * 70, { color: '#2f7a42', light: '#58a85a', fronds: 7, seed: 'egf' + i });
  });
  const canopy = bake(g, 'eo-canopy', 0, 360, (c) => {
    const r = rng('eo-can');
    for (let i = 0; i < 46; i++) blob(c, -100 + (i / 45) * (W + 200) + (r() - 0.5) * 60, 20 + r() * 150, 120 + r() * 120, 60 + r() * 90, ['#1d4f34', '#2a6a42', '#173f2a'][i % 3], 0.95);
    for (let i = 0; i < 22; i++) palm(c, -50 + i * 100 + r() * 40, -30 + r() * 30, 280 + r() * 80, { leaf: '#1f6a40', light: '#3f9a52', trunk: '#3a3024', seed: 'eca' + i, lean: 0 });
  });
  return {
    pal,
    sky() {
      drawSky(g, pal, { horizon: 800 });
      g.fx.glow(o.sunX ?? 1000, o.sunY ?? 260, 520, pal.sun, 0.35);
      beams(g, { x0: o.sunX ?? 1000, count: 7, alpha: o.beamAlpha ?? 0.1, color: pal.sun, t: time, seed: 'eo-b' });
    },
    far() { put(g, far, cam, 0.2); mist(g, time, { y: 700, h: 160, color: pal.haze, alpha: 0.38, count: 7, seed: 'eo-m1' }); },
    midBack() { put(g, midB, cam, 0.45); mist(g, time, { y: 790, h: 130, color: pal.haze, alpha: 0.32, count: 7, seed: 'eo-m2', speed: 7 }); },
    trunks() { put(g, trunks, cam, 1); },
    ground() { put(g, ground, cam, 1); },
    near(sceneTime = time) {
      const ctx = g.ctx;
      ctx.save();
      ctx.translate(cam.x * 1.25, cam.y * 1.25);
      [[-40, 1085, 380, '#1d5a35'], [250, 1095, 250, '#2a6e3e'], [1680, 1085, 400, '#1d5a35'], [1990, 1070, 300, '#2a6e3e']]
        .forEach(([x, y, s, col], i) => fern(ctx, x, y, s, { color: col, light: '#4fa05a', fronds: 10, spread: 1.4, sway: 0.06 * Math.sin(sceneTime * 0.6 + i * 1.3), seed: 'enf' + i }));
      ctx.restore();
    },
    canopy(sceneTime = time) {
      put(g, canopy, cam, 1.1);
      const ctx = g.ctx;
      [[260, 90, 260], [640, 70, 330], [980, 80, 240], [1500, 70, 300], [1860, 90, 280]].forEach(([x, y0, len], i) => vine(ctx, x + cam.x * 1.1, y0 + cam.y * 1.1, len, sceneTime, { seed: i * 1.7, sway: 10 + 3 * (i % 3) }));
    },
  };
}

// ---------------------------------------------------------------------------------------
// shores and rivers (side cut-away: land bank on the left, water block on the right)
// ---------------------------------------------------------------------------------------

/**
 * Bank + water scene. The bank profile gy(x) is the y of the animal's FEET; the water surface is at waterY.
 * Where gy(x) > waterY the bank is under water, so a walker's legs are submerged by gy(x) - waterY.
 * Returns {gy, waterY, back(), front()}: draw back(), then animals, then front() (water veil + surface + ripples).
 * o:{pal, waterY, base, x0, slope, floorY, key, veil, tint, deep, hills, swamp, sunX, sunY, ripples:[{x, t0}]}
 */
export function shore(g, time, o = {}) {
  const { pal = SKY6.river, waterY = 800, base = 760, x0 = 700, slope = 0.2, floorY = 1010, key = 'shore', veil = 0.5, tint = '#3aa0b4', deep = '#0d4a68', hills = true, swamp = false } = o;
  const gy = (x) => Math.min(floorY, x <= x0 ? base : base + (x - x0) * slope);
  const farY0 = Math.max(-200, waterY - 520);
  const far = bake(g, key + '-far', farY0, 560, (c) => {
    if (hills) {
      ridge(c, key + 'r1', { base: waterY - 150, amp: 130, color: '#6d9a86', fade: '#9cc0a8', freq: 0.5, bottom: waterY + 20 });
      const r = rng(key + 'trees');
      for (let i = 0; i < 24; i++) {
        if (swamp) palm(c, -100 + i * 100 + r() * 50, waterY - 14 + r() * 8, 120 + r() * 120, { leaf: '#3f8a58', light: '#62aa6c', trunk: '#4e4630', seed: key + 'p' + i });
        else broadleaf(c, -100 + i * 100 + r() * 60, waterY - 10 + r() * 8, 90 + r() * 90, { leaf: '#4a8a58', light: '#82b66a', trunk: '#4b3a2a', seed: key + 'b' + i });
      }
      ridge(c, key + 'r2', { base: waterY - 12, amp: 26, color: '#4f7d52', fade: '#3f6a46', freq: 1.2, bottom: waterY + 20 });
    }
  });
  const bankY0 = Math.min(base, waterY) - 160;
  const bank = bake(g, key + '-bank', bankY0, H + 160 - bankY0, (c) => {
    const gr = c.createLinearGradient(0, base - 40, 0, H + 80);
    gr.addColorStop(0, '#6f8c4a');
    gr.addColorStop(0.12, '#8a7048');
    gr.addColorStop(1, '#4a3a2a');
    c.fillStyle = gr;
    c.beginPath();
    c.moveTo(-160, H + 120);
    for (let x = -160; x <= W + 160; x += 20) c.lineTo(x, gy(x) + 10);
    c.lineTo(W + 160, H + 120);
    c.closePath();
    c.fill();
    c.strokeStyle = '#5f7f40';                                  // grassy lip
    c.lineWidth = 12;
    c.lineCap = 'round';
    c.beginPath();
    for (let x = -160; x <= W + 160; x += 20) (x === -160 ? c.moveTo(x, gy(x) + 4) : c.lineTo(x, gy(x) + 4));
    c.stroke();
    const r = rng(key + 'bk');
    for (let i = 0; i < 90; i++) {                              // pebbles
      const x = r() * W;
      c.fillStyle = r() < 0.5 ? 'rgba(40,28,18,0.45)' : 'rgba(210,190,150,0.3)';
      c.beginPath(); c.ellipse(x, gy(x) + 20 + r() * 160, 4 + r() * 9, 2 + r() * 5, 0, 0, TAU); c.fill();
    }
    for (let i = 0; i < 38; i++) { const x = r() * (swamp ? 560 : 900); grass(c, x, gy(x) + 6, 24 + r() * 40, r() < 0.5 ? '#6f9a3a' : '#4f7a32', { seed: key + 'g' + i }); }
  });
  return {
    gy, waterY, pal,
    back() {
      const ctx = g.ctx;
      const sx = o.sunX ?? 1450, sy = o.sunY ?? Math.max(120, waterY - 420);
      drawSky(g, pal, { horizon: waterY });
      g.fx.glow(sx, sy, 420, pal.sun, 0.22);
      sun(g, sx, sy, 46, pal, 0.55);
      clouds(g, time, { y0: Math.max(60, waterY - 560), y1: Math.max(200, waterY - 330), count: 5, color: '#fff2d8', alpha: 0.3, speed: 5, seed: key + 'c' });
      put(g, far, null, 1);
      mist(g, time, { y: waterY - 30, h: 80, color: pal.haze, alpha: 0.4, count: 6, seed: key + 'm' });
      const wg = ctx.createLinearGradient(0, waterY, 0, H + 100);          // water block
      wg.addColorStop(0, tint);
      wg.addColorStop(1, deep);
      ctx.fillStyle = wg;
      ctx.fillRect(-300, waterY, W + 600, H + 400 - waterY);
      put(g, bank, null, 1);
    },
    front() {
      const ctx = g.ctx;
      ctx.save();                                                          // translucent veil: only where there is water (above the bank profile)
      const vg = ctx.createLinearGradient(0, waterY, 0, waterY + 420);
      vg.addColorStop(0, rgba(tint, veil));
      vg.addColorStop(1, rgba(deep, veil * 0.9));
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.moveTo(-300, waterY);
      ctx.lineTo(W + 300, waterY);
      for (let x = W + 300; x >= -300; x -= 20) ctx.lineTo(x, Math.max(waterY, gy(x) + 4));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.save();                                                          // glittering surface line
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(220,250,255,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = -40; x <= W + 40; x += 24) { const y = waterY + 2.5 * Math.sin(x * 0.03 + time * 1.4) + 1.5 * Math.sin(x * 0.071 - time * 2.1); (x === -40 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)); }
      ctx.stroke();
      const r = rng(key + 'glit');
      for (let i = 0; i < 46; i++) {
        const x = r() * W, tw = 0.5 + 0.5 * Math.sin(time * (1.4 + r() * 2.4) + r() * 9);
        ctx.fillStyle = rgba('#fff6d8', tw * 0.55);
        ctx.fillRect(x, waterY + 6 + r() * 70, 8 + 22 * r(), 2);
      }
      ctx.restore();
      for (const rp of (o.ripples || [])) {                               // expanding rings where something enters the water
        const age = time - rp.t0;
        if (age < 0 || age > 2.4) continue;
        ctx.save();
        ctx.strokeStyle = rgba('#e8fbff', 0.6 * (1 - age / 2.4));
        ctx.lineWidth = 3;
        for (let k = 0; k < 3; k++) { const a2 = age - k * 0.3; if (a2 < 0) continue; ctx.beginPath(); ctx.ellipse(rp.x, waterY + 3, 20 + a2 * 90, 5 + a2 * 16, 0, 0, TAU); ctx.stroke(); }
        ctx.restore();
      }
    },
  };
}

/** Rough outline map of Eurasia with a glowing dot (x, y = top-left, s = width). dot = [nx, ny] normalised. */
export function asiaMap(g, x, y, s, a, dot, time = 0) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const pts = [[0.0, 0.34], [0.06, 0.18], [0.2, 0.08], [0.38, 0.03], [0.58, 0.05], [0.78, 0.1], [0.94, 0.2], [1.0, 0.36], [0.92, 0.5], [0.82, 0.56], [0.76, 0.7], [0.7, 0.82], [0.66, 0.62], [0.58, 0.6], [0.54, 0.86], [0.46, 0.6], [0.34, 0.58], [0.26, 0.5], [0.12, 0.5]];
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.fillStyle = 'rgba(8,16,28,0.72)';
  ctx.strokeStyle = 'rgba(255,214,150,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x - 16, y - 16, s + 32, s * 0.62 + 32, 22); else ctx.rect(x - 16, y - 16, s + 32, s * 0.62 + 32);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#6e8a62';
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(x + px * s, y + py * s * 0.6) : ctx.moveTo(x + px * s, y + py * s * 0.6)));
  ctx.closePath();
  ctx.fill();
  if (dot) {
    const dx = x + dot[0] * s, dy = y + dot[1] * s * 0.6, pulse = 0.6 + 0.4 * Math.sin(time * 5);
    g.fx.glow(dx, dy, 34 + 14 * pulse, '#ffd070', 0.8);
    ctx.fillStyle = '#fff2c0';
    ctx.beginPath(); ctx.arc(dx, dy, 6, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/** Pop-in for stop-motion appearances: scale 0 -> ~1.08 -> 1 about (x, y); fn() draws at the origin. k = progress 0..1. */
export function popIn(g, x, y, k, fn) {
  if (k <= 0) return;
  const ctx = g.ctx;
  const s = g.ease.outBack(clamp(k, 0, 1));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  fn();
  ctx.restore();
}

// ----- iteration 5: sfx cues of the engine recap beat ("Tóm tắt", js/core/recap.js) -----------------------------
// n = number of cards (earlier beats, at most 6), d = beat duration. Card i drops in at 0.35 + 0.42 i s (soft pop,
// rising pitch); the "Tiếp theo" plate fades in about 2 s before the end (soft chime).
export const recapSfx = (n, d) => Array.from({ length: Math.min(6, n) }, (_, i) => (
  { at: +(0.4 + 0.42 * i).toFixed(2), name: 'pop', opts: { vol: 0.28, pitch: 0.9 + 0.09 * i } }
)).concat([{ at: +(d - 2.4).toFixed(1), name: 'chime', opts: { vol: 0.28 } }]);
