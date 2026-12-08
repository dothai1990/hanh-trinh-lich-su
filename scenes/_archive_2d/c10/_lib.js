/**
 * scenes/c10/_lib.js — chapter-10 ("Thế giới trung – cận đại") helpers shared by c10s01..s05.
 *
 * Role:      painterly building blocks for the human-history look: warm skies, baked dunes and
 *            hills, parchment paper + a coarse world map (flat and globe projections) with
 *            animated dotted routes, code-drawn silhouettes of people and horses (no faces),
 *            small "goods" icons, framed museum pictures, smoke, lightning, chips/dimension
 *            lines, contact shadows, stride-locked walking and the usual atmosphere layers
 *            (clouds, mist, motes, light beams).
 * Inputs:    `g` (render API, spec §3.2) or a raw 2D context `c` for functions that bake into
 *            cached layers (names taking `c`). Logical 1920×1080 px, times in seconds.
 * Outputs:   drawing side effects; a few functions return geometry (path end, mapper, pose).
 * Invariants: PURE & DETERMINISTIC — randomness only through seeded `rng`, no clock, no DOM except
 *            offscreen canvases (via g.layer). Static art is baked with g.layer; whatever moves is
 *            cheap (≤ ~2,000 particles per frame across a scene, thinned with g.quality).
 *            Every function restores the context state.
 *            Copied from scenes/c05/_lib.js (AGENTS rule 22, nothing is imported from it):
 *            softBlob, blob, pan, depthScale, bake, put, clouds, mist, beams, motes, ridge,
 *            shadow, chip, dimension, wash, iris, timeAtOutQuad, runPath, child.
 * Failure:   bad numeric input is clamped; unknown icon names draw a plain dot.
 */
import { makeCanvas, quantizeRgb } from '../../js/core/canvas.js';
import { rng } from '../../js/core/rng.js';
import { rgba, clamp, lerp, parseColor } from '../../js/core/anim.js';

export const W = 1920, H = 1080;
export const TAU = Math.PI * 2;
export const FONT = '"Segoe UI", system-ui, sans-serif';

// ---------------------------------------------------------------------------------------
// small utilities (copied from c05)
// ---------------------------------------------------------------------------------------
const softCache = new Map();
const softKeys = new Map();
/** Soft round sprite (colour core → transparent), cached per quantised colour. */
export function softBlob(color) {
  const raw = String(color);
  let key = softKeys.get(raw);
  if (!key) {
    key = quantizeRgb(parseColor(raw)).join(',');
    if (softKeys.size >= 512) softKeys.delete(softKeys.keys().next().value);
    softKeys.set(raw, key);
  }
  let s = softCache.get(key);
  if (s) { softCache.delete(key); softCache.set(key, s); return s; }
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
  while (softCache.size > 64) softCache.delete(softCache.keys().next().value);
  return s;
}

export function blob(ctx, x, y, rx, ry, color, a = 1) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha *= clamp(a, 0, 1);
  ctx.drawImage(softBlob(color), x - rx, y - ry, rx * 2, ry * 2);
  ctx.restore();
}

/** Slow camera drift offsets (documentary sway). */
export function pan(time, o = {}) {
  const { ax = 38, ay = 7, hz = 0.045, x = 0, y = 0 } = o;
  return { x: x + ax * Math.sin(time * hz * TAU + 0.6), y: y + ay * Math.sin(time * hz * 0.7 * TAU + 1.9) };
}

export function depthScale(y, far = 0.4, near = 1, y0 = 700, y1 = 960) {
  return lerp(far, near, clamp((y - y0) / (y1 - y0), 0, 1));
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
export function put(g, Lr, cam, f = 1, alpha = 1, dy = 0) {
  const ctx = g.ctx;
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.drawImage(Lr.cv, -150 + (cam ? cam.x * f : 0), Lr.y0 + dy + (cam ? cam.y * f : 0));
  ctx.restore();
}

/** Time of an outQuad progress value (inverse), for footfall tables. */
export function timeAtOutQuad(pv, t0, t1) {
  const u = 1 - Math.sqrt(Math.max(0, 1 - clamp(pv, 0, 1)));
  return t0 + u * (t1 - t0);
}

/**
 * Stride-locked walk/run along x: o:{x0,x1,t0,t1,ease,stride,fps}. Returns {x,cycles,moving,dir,steps}.
 * `cycles` goes to g.creature as t with walk:{hz:1}; or to person({walk: cycles}).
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

/** Footfall times without `g` (sfx tables at module load): [{at,x}]. */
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

/** Pop-in progress with a little overshoot (stop-motion "appears"). */
export const pop = (g, t, t0, d = 0.45) => g.p(t, t0, t0 + d, 'outBack');

/** Final tint over everything drawn so far (screen space). */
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

/** Circular iris wipe revealing fn() (p 0..1). */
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

/** Horizontal slide-wipe: reveals fn() from the left edge up to x = p·W (hard edge + glow rim). */
export function wipe(g, p, fn, o = {}) {
  const { rim = '#ffe6b0', dir = 1 } = o;
  if (p <= 0) return;
  if (p >= 1) { fn(); return; }
  const ctx = g.ctx;
  const x = dir > 0 ? W * p : W * (1 - p);
  ctx.save();
  ctx.beginPath();
  if (dir > 0) ctx.rect(0, 0, x, H); else ctx.rect(x, 0, W - x, H);
  ctx.clip();
  fn();
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gr = ctx.createLinearGradient(x - 40, 0, x + 40, 0);
  gr.addColorStop(0, rgba(rim, 0));
  gr.addColorStop(0.5, rgba(rim, 0.5 * (1 - Math.abs(p - 0.5) * 1.2)));
  gr.addColorStop(1, rgba(rim, 0));
  ctx.fillStyle = gr;
  ctx.fillRect(x - 40, 0, 80, H);
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// atmosphere
// ---------------------------------------------------------------------------------------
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

export function mist(g, time, o = {}) {
  const { y = 700, h = 150, count = 7, color = '#e8f0e0', alpha = 0.3, speed = 5, seed = 'mist' } = o;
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

/** Dust / pollen / firefly motes (cheap, wraps forever). Count is thinned with g.quality. */
export function motes(g, time, o = {}) {
  const { count = 90, color = '#fff0c0', alpha = 0.55, speed = 10, seed = 'motes', size = 3, y0 = 120, y1 = 900, wind = 14 } = o;
  const r = rng(seed);
  const ctx = g.ctx;
  const n = Math.round(count * (g.quality ?? 1));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const x0 = r() * W, yb = y0 + r() * (y1 - y0), ph = r() * TAU, v = (0.4 + r()) * speed, s = (0.5 + r()) * size;
    const x = (((x0 + wind * time * (0.5 + r())) % W) + W) % W;
    const y = yb + Math.sin(time * 0.3 + ph) * 18 - v * 0.4 * Math.sin(time * 0.17 + ph);
    const tw = 0.55 + 0.45 * Math.sin(time * (0.8 + r()) + ph);
    ctx.globalAlpha = clamp(alpha * tw, 0, 1);
    ctx.drawImage(softBlob(color), x - s * 3, y - s * 3, s * 6, s * 6);
  }
  ctx.restore();
}

/** Rising soft smoke column from (x,y): a steady emitter of grey blobs. */
export function smoke(g, x, y, time, o = {}) {
  const { count = 14, size = 46, rise = 190, drift = 70, color = '#a39a92', alpha = 0.5, seed = 'smoke', period = 5 } = o;
  const r = rng(seed);
  const n = Math.max(3, Math.round(count * (g.quality ?? 1)));
  const ctx = g.ctx;
  for (let i = 0; i < n; i++) {
    const ph = (i / n + r() * 0.04);
    const k = (((time / period + ph) % 1) + 1) % 1;
    const sx = x + drift * k * k * (0.6 + r() * 0.8) + Math.sin(time * 0.7 + i) * 8 * k;
    const sy = y - rise * k;
    const s = size * (0.45 + 1.5 * k);
    blob(ctx, sx, sy, s, s * 0.8, color, alpha * (1 - k) * Math.min(1, k * 8));
  }
}

// ---------------------------------------------------------------------------------------
// terrain
// ---------------------------------------------------------------------------------------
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

/** Sandy dune ridge: like ridge() but with a lit (left) and a shaded (right) face per dune crest. */
export function dunes(c, seed, o) {
  const { base, amp = 90, light = '#f2c789', shade = '#b8794a', bottom = H + 80, x0 = -160, x1 = W + 160, wl = 520 } = o;
  const r = rng(seed);
  const ph = r() * 9;
  const y = (x) => base - amp * (0.5 + 0.5 * (Math.sin(x / wl * TAU + ph) * 0.7 + Math.sin(x / (wl * 0.43) * TAU + ph * 2) * 0.3));
  // lit body
  const gr = c.createLinearGradient(0, base - amp, 0, bottom);
  gr.addColorStop(0, light);
  gr.addColorStop(1, shade);
  c.fillStyle = gr;
  c.beginPath();
  c.moveTo(x0, bottom);
  for (let x = x0; x <= x1; x += 16) c.lineTo(x, y(x));
  c.lineTo(x1, bottom);
  c.closePath();
  c.fill();
  // shaded faces: runs where the crest descends to the right (sun from the left), a smooth band under the crest
  c.fillStyle = rgba(shade, 0.5);
  let run = [];
  const flush = () => {
    if (run.length > 2) {
      c.beginPath();
      run.forEach(([x, yy], i) => { if (i === 0) c.moveTo(x, yy); else c.lineTo(x, yy); });
      for (let i = run.length - 1; i >= 0; i--) {
        const k = i / (run.length - 1);
        c.lineTo(run[i][0], run[i][1] + 10 + amp * 0.5 * Math.sin(Math.PI * k) * 0.55 + (1 - k) * amp * 0.15);
      }
      c.closePath(); c.fill();
    }
    run = [];
  };
  for (let x = x0; x <= x1; x += 6) {
    if (y(x + 6) - y(x) > 0.15) run.push([x, y(x)]); else flush();
  }
  flush();
  // crest highlight
  c.strokeStyle = rgba('#fff3d0', 0.35);
  c.lineWidth = 2;
  c.beginPath();
  for (let x = x0; x <= x1; x += 16) { if (x === x0) c.moveTo(x, y(x)); else c.lineTo(x, y(x)); }
  c.stroke();
  return y;
}

/** Snow-capped jagged mountain range baked into c. */
export function peaks(c, seed, o) {
  const { base, amp = 220, color = '#6b6a86', snow = '#f2f0ff', n = 7, x0 = -100, x1 = W + 100, shade = '#4a4a66', bottom = H + 80 } = o;
  const r = rng(seed);
  c.fillStyle = color;
  c.fillRect(x0 - 200, base, x1 - x0 + 400, bottom - base);
  const span = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const cx = x0 + span * (i + 0.5) + (r() - 0.5) * span * 0.4;
    const h = amp * (0.55 + r() * 0.5);
    const w = span * (1.5 + r() * 0.6) * (h / amp);
    const top = base - h;
    c.fillStyle = color;
    c.beginPath(); c.moveTo(cx - w / 2, base + 2); c.lineTo(cx - w * 0.17, top + h * 0.3); c.lineTo(cx - w * 0.05, top + h * 0.12); c.lineTo(cx, top); c.lineTo(cx + w * 0.07, top + h * 0.16); c.lineTo(cx + w * 0.2, top + h * 0.42); c.lineTo(cx + w / 2, base + 2); c.closePath(); c.fill();
    c.fillStyle = rgba(shade, 0.7);                       // shaded right flank
    c.beginPath(); c.moveTo(cx, top); c.lineTo(cx + w * 0.07, top + h * 0.16); c.lineTo(cx + w * 0.2, top + h * 0.42); c.lineTo(cx + w / 2, base + 2); c.lineTo(cx + w * 0.12, base + 2); c.lineTo(cx + w * 0.03, top + h * 0.55); c.closePath(); c.fill();
    c.fillStyle = snow;                                   // snow cap
    const sh = h * 0.3;
    c.beginPath(); c.moveTo(cx, top); c.lineTo(cx - w * 0.1, top + sh * 0.95); c.lineTo(cx - w * 0.045, top + sh * 0.7); c.lineTo(cx, top + sh * 1.1); c.lineTo(cx + w * 0.05, top + sh * 0.74); c.lineTo(cx + w * 0.12, top + sh); c.lineTo(cx + w * 0.07, top + h * 0.16); c.closePath(); c.fill();
  }
}

/** Contact shadow ellipse. */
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

// ---------------------------------------------------------------------------------------
// text-ish helpers
// ---------------------------------------------------------------------------------------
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

/** A pointer arrow label: text chip + short leader to (tx,ty). */
export function tag(g, text, x, y, tx, ty, o = {}) {
  const { alpha = 1, color = '#ffe2a8', size = 32 } = o;
  if (alpha <= 0) return;
  g.text.label(text, x, y, { size, color, alpha, box: true, line: { x: tx, y: ty } });
}

// ---------------------------------------------------------------------------------------
// people & animals (silhouettes)
// ---------------------------------------------------------------------------------------
/** Child silhouette, 1.2 m reference (copied from c05). */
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
    ctx.lineWidth = 6.4 + grow;
    ctx.beginPath(); ctx.moveTo(-3.6, -44); ctx.lineTo(-4.4, -3); ctx.moveTo(3.6, -44); ctx.lineTo(4.4, -3); ctx.stroke();
    ctx.lineWidth = 4 + grow;
    ctx.beginPath(); ctx.moveTo(-4.4, -1.5); ctx.lineTo(-9, -1.5); ctx.moveTo(4.4, -1.5); ctx.lineTo(9, -1.5); ctx.stroke();
    ctx.lineWidth = 1 + grow;
    ctx.beginPath();
    ctx.moveTo(-9.5, -73); ctx.quadraticCurveTo(-11, -58, -9, -43); ctx.lineTo(9, -43); ctx.quadraticCurveTo(11, -58, 9.5, -73); ctx.quadraticCurveTo(0, -77, -9.5, -73);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 4.6 + grow;
    ctx.beginPath(); ctx.moveTo(0, -74); ctx.lineTo(sway * 0.3, -78); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(sway * 0.3, -86, 8.6 + grow * 0.5, 9.6 + grow * 0.5, 0, 0, TAU); ctx.fill();
    ctx.lineWidth = 5 + grow;
    ctx.beginPath();
    ctx.moveTo(-9.5, -71); ctx.lineTo(-14, -50 + sway);
    ctx.moveTo(9.5, -71);
    if (wave) ctx.lineTo(19, -90 + wv); else ctx.lineTo(14, -50 - sway);
    ctx.stroke();
  };
  shapes(rim, 3);
  shapes(color, 0);
  ctx.restore();
}

/**
 * Grown-up / generic person silhouette (no face). h = pixel height, y = feet, x = centre.
 * o:{color, rim, dir (1 right | -1 left), walk (cycles; undefined = standing), hat:'none'|'wrap'|'cap'|'hood'|'straw'|'helm'|'crown',
 *    robe, pose:'down'|'cheer'|'wave'|'forward'|'work'|'hold'|'point', pt (pose phase 0..1), carry:'staff'|'basket'|'sack'|'bundle'|null,
 *    alpha, t (idle sway time), skin:null (silhouettes stay dark), tunic: colour of a coloured garment (optional)}
 */
export function person(g, x, y, h, o = {}) {
  const { color = '#120f14', rim = 'rgba(255,205,140,0.8)', dir = 1, walk = null, hat = 'none', robe = false, pose = 'down', pt = 0,
    carry = null, alpha = 1, t = 0, tunic = null, grow = 2.3, cloak = false } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  const moving = walk !== null && walk !== undefined;
  const ph = moving ? walk * TAU : 0;
  const sw = moving ? Math.sin(ph) : 0;
  const bob = moving ? -Math.abs(Math.cos(ph)) * 1.3 : Math.sin(t * 1.3) * 0.25;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(dir * h / 100, h / 100);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const arm = (side, col, gw) => {                      // side -1 back arm / +1 front arm
    const sx = side * 8.5, sy = -72 + bob;
    let ex, ey;
    if (pose === 'cheer') { ex = side * 15 + Math.sin(t * 7 + side) * 3; ey = -100 + Math.cos(t * 6 + side) * 3; }
    else if (pose === 'wave') { if (side > 0) { ex = 18; ey = -92 + Math.sin(t * 7) * 6; } else { ex = -13; ey = -48; } }
    else if (pose === 'forward') { ex = 22; ey = -66 + side * 2; }
    else if (pose === 'point') { ex = side > 0 ? 24 : -12; ey = side > 0 ? -76 - pt * 8 : -50; }
    else if (pose === 'work') { const a = Math.sin(pt * TAU); ex = side > 0 ? 18 : 12; ey = side > 0 ? -84 + a * 22 : -62; }
    else if (pose === 'hold') { ex = 14; ey = -58; }
    else { ex = -side * sw * 8 + side * 3; ey = -48 + Math.abs(sw) * 2; }
    ctx.lineWidth = 4.8 + gw;
    ctx.strokeStyle = col;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    return [ex, ey];
  };
  const body = (col, gw, front) => {
    ctx.strokeStyle = col; ctx.fillStyle = col;
    if (cloak && front === false) {
      // trailing cloak behind the walker
      ctx.beginPath(); ctx.moveTo(-6, -76 + bob); ctx.quadraticCurveTo(-24 - sw * 3, -48, -17 + sw * 4, -8); ctx.lineTo(-4, -10); ctx.closePath(); ctx.fill();
    }
    // legs
    if (!robe) {
      ctx.lineWidth = 5.6 + gw;
      ctx.beginPath();
      ctx.moveTo(-3, -46 + bob); ctx.lineTo(-3.4 - sw * 7, -2);
      ctx.moveTo(3, -46 + bob); ctx.lineTo(3.4 + sw * 7, -2);
      ctx.stroke();
    } else {
      ctx.lineWidth = 4 + gw;
      ctx.beginPath(); ctx.moveTo(-3, -9); ctx.lineTo(-3.4 - sw * 6, -1.5); ctx.moveTo(3, -9); ctx.lineTo(3.4 + sw * 6, -1.5); ctx.stroke();
    }
    // torso / robe
    ctx.lineWidth = 1 + gw;
    ctx.beginPath();
    if (robe) {
      ctx.moveTo(-9.5, -75 + bob); ctx.quadraticCurveTo(-13, -40, -15 - Math.abs(sw) * 1.5, -8); ctx.lineTo(15 + Math.abs(sw) * 1.5, -8); ctx.quadraticCurveTo(13, -40, 9.5, -75 + bob);
    } else {
      ctx.moveTo(-9, -75 + bob); ctx.quadraticCurveTo(-10.5, -60, -8.6, -45 + bob); ctx.lineTo(8.6, -45 + bob); ctx.quadraticCurveTo(10.5, -60, 9, -75 + bob);
    }
    ctx.quadraticCurveTo(0, -79 + bob, -9, -75 + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // neck + head
    ctx.lineWidth = 4.6 + gw; ctx.beginPath(); ctx.moveTo(0, -75 + bob); ctx.lineTo(0, -79 + bob); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0.8, -86.5 + bob, 8 + gw * 0.5, 9.2 + gw * 0.5, 0, 0, TAU); ctx.fill();
    // hats
    ctx.lineWidth = 1 + gw;
    if (hat === 'wrap') { ctx.beginPath(); ctx.ellipse(0.5, -93 + bob, 11 + gw * 0.5, 7 + gw * 0.5, 0.1, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(0.5, -97 + bob, 4.5 + gw * 0.4, 0, TAU); ctx.fill(); }
    else if (hat === 'cap') { ctx.beginPath(); ctx.ellipse(0.5, -93 + bob, 9 + gw * 0.5, 5.5 + gw * 0.5, 0, Math.PI, TAU); ctx.fill(); ctx.fillRect(-1, -94 + bob, 12 + gw, 2.5 + gw * 0.5); }
    else if (hat === 'hood') { ctx.beginPath(); ctx.moveTo(-10, -80 + bob); ctx.quadraticCurveTo(-9, -104 + bob, 2, -102 + bob); ctx.quadraticCurveTo(10, -98 + bob, 9, -80 + bob); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if (hat === 'straw') { ctx.beginPath(); ctx.moveTo(-17, -92 + bob); ctx.lineTo(0.5, -108 + bob); ctx.lineTo(18, -92 + bob); ctx.quadraticCurveTo(0, -88 + bob, -17, -92 + bob); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if (hat === 'helm') { ctx.beginPath(); ctx.arc(0.8, -88 + bob, 10.5 + gw * 0.5, Math.PI, TAU); ctx.lineTo(11 + gw, -86 + bob); ctx.lineTo(-10 - gw, -86 + bob); ctx.closePath(); ctx.fill(); ctx.fillRect(3.5, -91 + bob, 2.6, 10); }
    else if (hat === 'crown') { ctx.beginPath(); ctx.moveTo(-7, -94 + bob); ctx.lineTo(-7, -102 + bob); ctx.lineTo(-3.5, -97 + bob); ctx.lineTo(0.5, -103 + bob); ctx.lineTo(4.5, -97 + bob); ctx.lineTo(8, -102 + bob); ctx.lineTo(8, -94 + bob); ctx.closePath(); ctx.fill(); }
  };
  const draw = (col, gw) => {
    arm(-1, col, gw);
    body(col, gw, false);
    const hand = arm(1, col, gw);
    if (carry === 'staff') { ctx.lineWidth = 3.2 + gw; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(hand[0] + 3, -104); ctx.lineTo(hand[0] + 3, 0); ctx.stroke(); }
    else if (carry === 'basket') { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(hand[0] + 4, hand[1] + 7, 9 + gw, 7 + gw, 0, 0, TAU); ctx.fill(); }
    else if (carry === 'sack') { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(-11, -64 + bob, 10 + gw, 13 + gw, 0.3, 0, TAU); ctx.fill(); }
    else if (carry === 'bundle') { ctx.fillStyle = col; ctx.fillRect(hand[0] - 5, hand[1] - 9, 11 + gw, 11 + gw); }
  };
  draw(rim, grow);
  draw(color, 0);
  if (tunic) {                                      // optional coloured garment on top of the silhouette
    ctx.fillStyle = tunic;
    ctx.beginPath();
    if (robe) { ctx.moveTo(-9, -72 + bob); ctx.quadraticCurveTo(-12, -40, -14, -10); ctx.lineTo(14, -10); ctx.quadraticCurveTo(12, -40, 9, -72 + bob); }
    else { ctx.moveTo(-8.4, -72 + bob); ctx.lineTo(-8, -46 + bob); ctx.lineTo(8, -46 + bob); ctx.lineTo(8.4, -72 + bob); }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/**
 * Horse silhouette (side view, facing right when dir = 1). len = pixel length (nose..tail ≈ 100 units wide), y = ground.
 * o:{color, rim, dir, gait (cycles; undefined = standing), gallop (0|1 amplitude), alpha, t (idle),
 *    rider:{color,helm,plume,lance:{len,ang}}|null, barding:colour|null}
 */
export function horse(g, x, y, len, o = {}) {
  const { color = '#171216', rim = 'rgba(255,205,140,0.8)', dir = 1, gait = null, gallop = 0, alpha = 1, t = 0, rider = null, barding = null, rear = 0 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  const moving = gait !== null && gait !== undefined;
  const ph = moving ? gait * TAU : 0;
  const amp = moving ? (gallop ? 0.95 : 0.55) : 0;
  const bob = moving ? -Math.abs(Math.sin(ph)) * (gallop ? 3.5 : 1.8) : Math.sin(t * 1.1) * 0.4;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(dir * len / 100, len / 100);
  if (rear) ctx.rotate(-rear * 0.5);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const leg = (hx, off, front, col, gw) => {
    const a = amp * Math.sin(ph + off);
    const lift = amp * Math.max(0, Math.cos(ph + off));
    const kx = hx + Math.sin(a) * 15 + (front ? 2 : -3), ky = -26 + bob + lift * 5;
    const fx = kx + Math.sin(a * 1.3 - lift * 0.9 * (front ? -1 : 1)) * 13, fy = -2 - lift * 12;
    ctx.strokeStyle = col; ctx.lineWidth = 5.4 + gw;
    ctx.beginPath(); ctx.moveTo(hx, -44 + bob); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.lineWidth = 3 + gw; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 3.5, fy + 1.4); ctx.stroke();
  };
  const shape = (col, gw) => {
    ctx.fillStyle = col; ctx.strokeStyle = col;
    leg(-26, Math.PI + 0.2, false, col, gw); leg(24, 0.2, true, col, gw);
    // tail
    ctx.lineWidth = 4 + gw;
    ctx.beginPath(); ctx.moveTo(-36, -60 + bob); ctx.quadraticCurveTo(-52, -52 + Math.sin(ph * 2 + t * 2) * 3 * (moving ? 2 : 0.5), -50, -26 + Math.sin(ph) * 3); ctx.stroke();
    // body
    ctx.lineWidth = 1 + gw;
    ctx.beginPath(); ctx.ellipse(-2, -53 + bob, 38 + gw * 0.5, 14.5 + gw * 0.5, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(24, -56 + bob, 15 + gw * 0.5, 17 + gw * 0.5, 0, 0, TAU); ctx.fill();
    // neck + head
    ctx.beginPath(); ctx.moveTo(24, -66 + bob); ctx.quadraticCurveTo(40, -86 + bob, 47, -92 + bob); ctx.lineTo(56, -86 + bob); ctx.quadraticCurveTo(46, -70 + bob, 40, -46 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(55, -88 + bob, 13 + gw * 0.5, 6.2 + gw * 0.5, 0.78, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(46, -95 + bob); ctx.lineTo(44, -103 + bob); ctx.lineTo(50, -97 + bob); ctx.closePath(); ctx.fill();           // ear
    // mane
    ctx.lineWidth = 3 + gw; ctx.beginPath(); ctx.moveTo(30, -76 + bob); ctx.quadraticCurveTo(38, -94 + bob, 46, -97 + bob); ctx.stroke();
    leg(-14, 0.2 + Math.PI * 0.55, false, col, gw); leg(34, 0.2 + Math.PI * 0.55 + Math.PI, true, col, gw);
  };
  shape(rim, 2.2);
  shape(color, 0);
  if (barding) {                                    // cloth caparison (plain colour, no heraldry)
    ctx.fillStyle = barding;
    ctx.beginPath(); ctx.moveTo(-26, -66 + bob); ctx.lineTo(-30, -36 + bob + Math.sin(ph * 2) * 1.2); ctx.lineTo(10, -34 + bob); ctx.lineTo(12, -66 + bob); ctx.closePath(); ctx.fill();
  }
  if (rider) {
    const rsc = rider.scale ?? 1.3;
    ctx.save();
    ctx.translate(8, -66 + bob); ctx.scale(rsc, rsc); ctx.translate(-8, 66 - bob);
    const rc = rider.color || color;
    ctx.fillStyle = rc; ctx.strokeStyle = rc;
    const ry = -66 + bob;
    const lean = gallop ? 4 : 0;
    ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(4, ry); ctx.lineTo(10 + lean * 0.4, ry - 32 + 0); ctx.stroke();                 // torso
    ctx.beginPath(); ctx.moveTo(-3, ry + 2); ctx.lineTo(8, ry - 8); ctx.lineTo(18, ry + 18); ctx.stroke();                              // thigh+shin
    ctx.beginPath(); ctx.ellipse(11 + lean * 0.6, ry - 40, 6.2, 7, 0, 0, TAU); ctx.fill();                                            // head
    if (rider.helm) { ctx.beginPath(); ctx.arc(11 + lean * 0.6, ry - 41, 8, Math.PI, TAU); ctx.fill(); ctx.fillRect(16, ry - 42, 1.8, 8); }
    if (rider.plume) { ctx.strokeStyle = rider.plume; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(10 + lean, ry - 50); ctx.quadraticCurveTo(0, ry - 60 + Math.sin(ph * 2) * 4, -10, ry - 50 - Math.sin(ph * 2) * 3); ctx.stroke(); ctx.strokeStyle = rc; }
    if (rider.lance) {
      const { len: ll = 120, ang = 0.08 } = rider.lance;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(14, ry - 18); ctx.lineTo(14 + Math.cos(ang) * ll, ry - 18 + Math.sin(ang) * ll); ctx.stroke();
      ctx.lineWidth = 4.8; ctx.beginPath(); ctx.moveTo(14, ry - 28); ctx.lineTo(24, ry - 18); ctx.stroke();                             // arm
      if (rider.pennant) { ctx.fillStyle = rider.pennant; ctx.beginPath(); const px = 14 + Math.cos(ang) * (ll - 6), py = ry - 18 + Math.sin(ang) * (ll - 6); ctx.moveTo(px, py); ctx.lineTo(px - 22, py - 5 + Math.sin(ph * 3) * 3); ctx.lineTo(px - 22, py + 7 + Math.sin(ph * 3) * 3); ctx.closePath(); ctx.fill(); }
    } else { ctx.lineWidth = 4.8; ctx.beginPath(); ctx.moveTo(10, ry - 28); ctx.lineTo(20, ry - 14); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
}

/** Lance tip of a horse() rider (so scenes can aim it at a ring or a board): [x, y] for len, dir 1. */
export function lanceTip(x, y, len, o = {}) {
  const { ll = 120, ang = 0.03, scale = 1.3 } = o;
  const k = len / 100;
  return [x + k * (8 + scale * (14 + ll * Math.cos(ang) - 8)), y + k * (-66 + scale * (-18 + ll * Math.sin(ang)))];
}

// ---------------------------------------------------------------------------------------
// parchment + maps
// ---------------------------------------------------------------------------------------
/** Bake aged paper into c at (x,y,w,h). o:{base,edge,seed,border} */
export function parchment(c, x, y, w, h, o = {}) {
  const { base = '#ecd7a6', edge = '#b8884a', seed = 'parch', border = true, stains = 18 } = o;
  const r = rng(seed);
  const gr = c.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.2, x + w / 2, y + h / 2, Math.max(w, h) * 0.72);
  gr.addColorStop(0, base);
  gr.addColorStop(1, edge);
  c.fillStyle = gr;
  c.fillRect(x, y, w, h);
  for (let i = 0; i < stains; i++) blob(c, x + r() * w, y + r() * h, 60 + r() * 160, 40 + r() * 110, r() < 0.5 ? '#c79a56' : '#f6e6bd', 0.22 + r() * 0.2);
  c.strokeStyle = 'rgba(120,80,30,0.08)';
  for (let i = 0; i < 140; i++) {
    const fx = x + r() * w, fy = y + r() * h;
    c.lineWidth = 0.6 + r();
    c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + (r() - 0.5) * 36, fy + (r() - 0.5) * 36); c.stroke();
  }
  // burnt rim
  const rim = c.createLinearGradient(x, 0, x + 70, 0);
  rim.addColorStop(0, 'rgba(60,30,8,0.45)'); rim.addColorStop(1, 'rgba(60,30,8,0)');
  c.fillStyle = rim; c.fillRect(x, y, 70, h);
  const rim2 = c.createLinearGradient(x + w, 0, x + w - 70, 0);
  rim2.addColorStop(0, 'rgba(60,30,8,0.45)'); rim2.addColorStop(1, 'rgba(60,30,8,0)');
  c.fillStyle = rim2; c.fillRect(x + w - 70, y, 70, h);
  const rim3 = c.createLinearGradient(0, y, 0, y + 60);
  rim3.addColorStop(0, 'rgba(60,30,8,0.4)'); rim3.addColorStop(1, 'rgba(60,30,8,0)');
  c.fillStyle = rim3; c.fillRect(x, y, w, 60);
  const rim4 = c.createLinearGradient(0, y + h, 0, y + h - 60);
  rim4.addColorStop(0, 'rgba(60,30,8,0.4)'); rim4.addColorStop(1, 'rgba(60,30,8,0)');
  c.fillStyle = rim4; c.fillRect(x, y + h - 60, w, 60);
  if (border) {
    c.strokeStyle = 'rgba(92,52,18,0.55)'; c.lineWidth = 3;
    c.strokeRect(x + 26, y + 26, w - 52, h - 52);
    c.lineWidth = 1.2; c.strokeRect(x + 34, y + 34, w - 68, h - 68);
  }
}

/** Dense smooth path through control points (Catmull-Rom), n samples per span. */
export function smoothPath(pts, n = 12) {
  if (pts.length < 3) return pts.slice();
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

const pathMemo = new Map();
/** Memoised smooth path with cumulative lengths: {pts, cum, len}. key must identify the control points. */
export function route(key, ctrl, n = 12) {
  let r = pathMemo.get(key);
  if (r) return r;
  const pts = smoothPath(ctrl, n);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  r = { pts, cum, len: cum[cum.length - 1] };
  pathMemo.set(key, r);
  return r;
}

/** Point + heading at fraction p of a route(). */
export function routeAt(rt, p) {
  const d = clamp(p, 0, 1) * rt.len;
  let i = 1;
  while (i < rt.cum.length - 1 && rt.cum[i] < d) i++;
  const a = rt.pts[i - 1], b = rt.pts[i];
  const seg = rt.cum[i] - rt.cum[i - 1] || 1;
  const u = (d - rt.cum[i - 1]) / seg;
  return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}

/**
 * Stroke a route up to fraction p. o:{color,width,dash:[a,b],glow (additive halo colour),flow (dash offset speed px/s),t,alpha,cap}
 * Returns the head point {x,y,ang}.
 */
export function strokeRoute(g, rt, p, o = {}) {
  const { color = '#7a2a14', width = 5, dash = [2, 14], glow = null, flow = 0, t = 0, alpha = 1, glowWidth = 16 } = o;
  const head = routeAt(rt, p);
  if (p <= 0 || alpha <= 0) return head;
  const ctx = g.ctx;
  const d = clamp(p, 0, 1) * rt.len;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(rt.pts[0][0], rt.pts[0][1]);
    for (let i = 1; i < rt.pts.length && rt.cum[i - 1] < d; i++) {
      if (rt.cum[i] <= d) ctx.lineTo(rt.pts[i][0], rt.pts[i][1]);
      else {
        const u = (d - rt.cum[i - 1]) / ((rt.cum[i] - rt.cum[i - 1]) || 1);
        ctx.lineTo(lerp(rt.pts[i - 1][0], rt.pts[i][0], u), lerp(rt.pts[i - 1][1], rt.pts[i][1], u));
      }
    }
  };
  if (glow) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * 0.35;
    ctx.strokeStyle = glow; ctx.lineWidth = glowWidth;
    trace(); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color; ctx.lineWidth = width;
  if (dash) { ctx.setLineDash(dash.map((v) => v * Math.max(1, width / 5))); ctx.lineDashOffset = -flow * t; }
  trace(); ctx.stroke();
  ctx.restore();
  return head;
}

// coarse stylised landmasses [lon, lat] (not for geography lessons: simple blobs for a child's story map)
export const LAND = {
  namerica: [[-168, 66], [-141, 70], [-95, 72], [-80, 63], [-62, 56], [-53, 47], [-66, 44], [-76, 36], [-81, 26], [-90, 29], [-97, 26], [-97, 18], [-88, 21], [-84, 10], [-78, 8], [-86, 14], [-95, 16], [-105, 22], [-112, 30], [-118, 34], [-124, 41], [-125, 49], [-140, 60], [-165, 60]],
  samerica: [[-78, 8], [-62, 11], [-50, 0], [-35, -6], [-39, -20], [-48, -27], [-58, -38], [-65, -47], [-68, -55], [-74, -51], [-72, -32], [-70, -18], [-81, -5]],
  greenland: [[-55, 60], [-22, 68], [-20, 80], [-45, 83], [-62, 77]],
  eurasia: [[-10, 36], [-9, 43], [-1, 47], [-5, 49], [5, 52], [8, 58], [18, 56], [28, 62], [20, 70], [60, 70], [100, 77], [140, 72], [180, 66], [160, 56], [142, 48], [128, 38], [122, 30], [110, 21], [106, 10], [100, 3], [98, 14], [80, 9], [72, 20], [58, 24], [52, 13], [44, 12], [36, 28], [30, 36], [24, 38], [12, 38], [14, 44], [3, 43], [-3, 37]],
  africa: [[-17, 21], [-9, 35], [10, 37], [32, 31], [43, 12], [51, 11], [40, -15], [33, -27], [20, -35], [13, -18], [9, 4], [-8, 5], [-17, 14]],
  australia: [[113, -22], [130, -12], [142, -11], [153, -28], [146, -39], [130, -32], [115, -34]],
  britain: [[-6, 50], [1, 51], [0, 55], [-3, 58], [-6, 56]],
  japan: [[130, 31], [140, 36], [142, 43], [138, 38]],
};

/** lon/lat -> point mapper of a flat (equirectangular) map: rect {x,y,w,h}, view {lon0,lon1,lat0,lat1}. */
export const flatMapper = (rect, view) => (lon, lat) => [
  rect.x + ((lon - view.lon0) / (view.lon1 - view.lon0)) * rect.w,
  rect.y + ((view.lat1 - lat) / (view.lat1 - view.lat0)) * rect.h,
];

/** Fill + ink-stroke the stylised land polygons through mapper mp. o:{only:[names], fill, ink, wobble seed, alpha} */
export function drawLand(c, mp, o = {}) {
  const { only = null, fill = '#d9c188', ink = '#6a4420', lw = 2.4, alpha = 1, hatch = false } = o;
  c.save();
  c.globalAlpha *= alpha;
  c.lineJoin = 'round';
  for (const [name, poly] of Object.entries(LAND)) {
    if (only && !only.includes(name)) continue;
    c.beginPath();
    poly.forEach(([lo, la], i) => { const [x, y] = mp(lo, la); if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); });
    c.closePath();
    c.fillStyle = fill; c.fill();
    c.strokeStyle = ink; c.lineWidth = lw; c.stroke();
    if (hatch) { c.save(); c.clip(); c.strokeStyle = rgba(ink, 0.25); c.lineWidth = 1.2; for (let k = -1200; k < 2400; k += 14) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 600, 1080); c.stroke(); } c.restore(); }
  }
  c.restore();
}

/** Orthographic projection → {x,y (unit disc, y down), z (>0 front)}. */
export function proj(lon, lat, lon0, lat0) {
  const D = Math.PI / 180;
  const l = (lon - lon0) * D, p = lat * D, p0 = lat0 * D;
  return {
    x: Math.cos(p) * Math.sin(l),
    y: -(Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l)),
    z: Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l),
  };
}

/**
 * Stylised globe at (cx,cy) radius r centred on lon0/lat0. o:{ocean:[inner,outer], land, ink, grid, atmosphere, lights (0..1: city dots), night (0..1 shading)}
 * Returns {pt(lon,lat)->{x,y,z}} so scenes can draw routes / ships on it.
 */
export function globe(g, cx, cy, r, lon0, lat0, o = {}) {
  const { ocean = ['#2b6f9c', '#0b2748'], land = '#5f9a5a', ink = '#2f5a35', grid = 0.12, atmosphere = '#7fd0ff', night = 0, lights = 0, landHi = '#8bbf72' } = o;
  const ctx = g.ctx;
  const pt = (lon, lat) => { const p = proj(lon, lat, lon0, lat0); return { x: cx + p.x * r, y: cy + p.y * r, z: p.z }; };
  ctx.save();
  // atmosphere glow
  g.fx.glow(cx, cy, r * 1.45, atmosphere, 0.5 - 0.2 * night);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
  const gr = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r * 1.05);
  gr.addColorStop(0, ocean[0]); gr.addColorStop(1, ocean[1]);
  ctx.fillStyle = gr; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // graticule
  if (grid > 0) {
    ctx.strokeStyle = rgba('#cfeaff', grid); ctx.lineWidth = 1.4;
    for (let lo = -180; lo < 180; lo += 30) {
      ctx.beginPath(); let on = false;
      for (let la = -85; la <= 85; la += 5) { const q = pt(lo, la); if (q.z > 0) { if (!on) { ctx.moveTo(q.x, q.y); on = true; } else ctx.lineTo(q.x, q.y); } else on = false; }
      ctx.stroke();
    }
    for (let la = -60; la <= 60; la += 30) {
      ctx.beginPath(); let on = false;
      for (let lo = -180; lo <= 180; lo += 5) { const q = pt(lo, la); if (q.z > 0) { if (!on) { ctx.moveTo(q.x, q.y); on = true; } else ctx.lineTo(q.x, q.y); } else on = false; }
      ctx.stroke();
    }
  }
  // land: back-facing vertices are pushed to the limb so the silhouettes stay closed
  for (const poly of Object.values(LAND)) {
    ctx.beginPath();
    let any = false;
    poly.forEach(([lo, la], i) => {
      const p = proj(lo, la, lon0, lat0);
      if (p.z > 0) any = true;
      let x = p.x, y = p.y;
      if (p.z < 0) { const m = Math.hypot(x, y) || 1; x /= m; y /= m; }
      const X = cx + x * r * (p.z < 0 ? 1.0 : 1), Y = cy + y * r * (p.z < 0 ? 1.0 : 1);
      if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
    });
    if (!any) continue;
    ctx.closePath();
    ctx.fillStyle = land; ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
  }
  if (lights > 0) {
    ctx.globalCompositeOperation = 'lighter';
    for (const [lo, la, s] of CITY_LIGHTS) {
      const p = pt(lo, la);
      if (p.z > 0.05) ctx.drawImage(softBlob('#ffd27a'), p.x - 16 * s, p.y - 16 * s, 32 * s, 32 * s);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  // terminator shading
  const sh = ctx.createRadialGradient(cx - r * 0.45, cy - r * 0.45, r * 0.3, cx, cy, r * 1.08);
  sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, `rgba(2,6,20,${0.55 + 0.3 * night})`);
  ctx.fillStyle = sh; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = rgba(atmosphere, 0.5); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
  ctx.restore();
  void landHi;
  return { pt };
}

export const CITY_LIGHTS = [
  [-74, 41, 1.3], [-87, 42, 1], [-118, 34, 1.1], [-99, 19, 1.1], [-46, -23, 1.2], [-58, -34, 1], [-0.1, 51, 1.3], [2, 49, 1.1], [13, 52, 1], [12, 42, 0.9], [37, 56, 1], [31, 30, 0.9],
  [3, 6, 0.9], [28, -26, 0.9], [77, 28, 1.3], [72, 19, 1.1], [90, 23, 1], [116, 40, 1.3], [121, 31, 1.3], [114, 23, 1.1], [106, 21, 0.9], [106, 10, 1], [139, 36, 1.4], [127, 37, 1], [151, -34, 0.9], [100, 14, 0.9],
];

// ---------------------------------------------------------------------------------------
// goods / ideas icons
// ---------------------------------------------------------------------------------------
/** Small flat icon centred at (x,y), size s (≈ diameter px). names: silk paper porcelain glass horse wool pepper cinnamon compass book notes lantern. */
export function icon(g, name, x, y, s, o = {}) {
  const { alpha = 1, glow = null, rot = 0, t = 0 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  if (glow) g.fx.glow(x, y, s * 1.1, glow, 0.55 * alpha);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  const k = s / 60;
  ctx.scale(k, k);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const outline = 'rgba(30,18,8,0.8)';
  switch (name) {
    case 'silk': {
      const gr = ctx.createLinearGradient(-26, 0, 26, 0);
      gr.addColorStop(0, '#c2395c'); gr.addColorStop(0.35, '#ffd0dc'); gr.addColorStop(0.55, '#e4527a'); gr.addColorStop(1, '#a62a4c');
      ctx.fillStyle = gr; ctx.strokeStyle = outline; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(-26, -18, 52, 36, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-18, -10); ctx.quadraticCurveTo(0, -2, 18, -12); ctx.moveTo(-18, 2); ctx.quadraticCurveTo(0, 10, 18, 0); ctx.stroke();
      break;
    }
    case 'paper': {
      ctx.fillStyle = '#fbf6e6'; ctx.strokeStyle = outline; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-18, -24); ctx.lineTo(10, -24); ctx.lineTo(20, -14); ctx.lineTo(20, 24); ctx.lineTo(-18, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(70,50,30,0.6)'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-11, -10 + i * 9); ctx.lineTo(13, -10 + i * 9); ctx.stroke(); }
      break;
    }
    case 'porcelain': {
      ctx.fillStyle = '#f2f5fb'; ctx.strokeStyle = '#2d4f9a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-8, -26); ctx.lineTo(8, -26); ctx.quadraticCurveTo(6, -14, 18, -4); ctx.quadraticCurveTo(26, 14, 8, 26); ctx.lineTo(-8, 26); ctx.quadraticCurveTo(-26, 14, -18, -4); ctx.quadraticCurveTo(-6, -14, -8, -26); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#3560c0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, 4); ctx.quadraticCurveTo(0, -4, 14, 4); ctx.moveTo(-12, 14); ctx.quadraticCurveTo(0, 8, 12, 14); ctx.stroke();
      break;
    }
    case 'glass': {
      ctx.fillStyle = 'rgba(160,230,235,0.75)'; ctx.strokeStyle = 'rgba(220,255,255,0.95)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-5, -26); ctx.lineTo(5, -26); ctx.lineTo(5, -10); ctx.quadraticCurveTo(22, 0, 18, 18); ctx.quadraticCurveTo(14, 26, 0, 26); ctx.quadraticCurveTo(-14, 26, -18, 18); ctx.quadraticCurveTo(-22, 0, -5, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.moveTo(-10, 4); ctx.lineTo(-10, 16); ctx.stroke();
      break;
    }
    case 'horse': {
      ctx.fillStyle = '#6a3f22'; ctx.strokeStyle = outline; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-14, 24); ctx.quadraticCurveTo(-18, -4, -6, -18); ctx.lineTo(-8, -28); ctx.lineTo(0, -22); ctx.quadraticCurveTo(16, -26, 22, -6); ctx.lineTo(14, -2); ctx.quadraticCurveTo(6, -8, 4, 0); ctx.lineTo(8, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    case 'wool': {
      ctx.fillStyle = '#e8e4d4'; ctx.strokeStyle = outline; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(120,110,90,0.7)'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, 22, i * 0.8, i * 0.8 + 1.6); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 0, 22, 10 + i * 3, i * 0.7, 0.3, 2.6); ctx.stroke(); }
      break;
    }
    case 'pepper': {
      ctx.fillStyle = '#7a4a24'; ctx.strokeStyle = outline; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-18, -4); ctx.quadraticCurveTo(0, -14, 18, -4); ctx.lineTo(24, 24); ctx.lineTo(-24, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c0301c'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-14 + i * 6, -6 - (i % 2) * 5, 4.5, 0, TAU); ctx.fill(); }
      break;
    }
    case 'cinnamon': {
      ctx.strokeStyle = outline; ctx.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#b6692e', '#9a5222', '#c47a38'][i]; ctx.save(); ctx.rotate(-0.5 + i * 0.5); ctx.beginPath(); ctx.roundRect(-5, -26, 10, 52, 5); ctx.fill(); ctx.stroke(); ctx.restore(); }
      break;
    }
    case 'compass': {
      ctx.fillStyle = '#d9b25a'; ctx.strokeStyle = outline; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 25, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f6ecc8'; ctx.beginPath(); ctx.arc(0, 0, 19, 0, TAU); ctx.fill();
      ctx.save(); ctx.rotate(-0.6 + Math.sin(t * 3) * 0.1);
      ctx.fillStyle = '#c0301c'; ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(5, 0); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#34373e'; ctx.beginPath(); ctx.moveTo(0, 17); ctx.lineTo(5, 0); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
      break;
    }
    case 'book': {
      ctx.fillStyle = '#7a2c2c'; ctx.strokeStyle = outline; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(-20, -24, 40, 48, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f1e2b4'; ctx.fillRect(-16, -20, 34, 40);
      ctx.fillStyle = '#d9b25a'; ctx.fillRect(-14, -12, 28, 4); ctx.fillRect(-14, -2, 20, 3); ctx.fillRect(-14, 7, 24, 3);
      break;
    }
    case 'notes': {
      ctx.fillStyle = '#ffe9a8'; ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(-10, 16, 8, 6, -0.4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-3, 15); ctx.lineTo(-3, -18); ctx.lineTo(16, -24); ctx.lineTo(16, 6); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(10, 9, 8, 6, -0.4, 0, TAU); ctx.fill();
      break;
    }
    case 'lantern': {
      ctx.fillStyle = '#e04a30'; ctx.strokeStyle = outline; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, 2, 18, 22, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffcf5a'; ctx.fillRect(-9, -24, 18, 5); ctx.fillRect(-9, 23, 18, 5);
      ctx.strokeStyle = 'rgba(255,220,140,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, 24); ctx.stroke();
      break;
    }
    default: ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// framed pictures
// ---------------------------------------------------------------------------------------
/**
 * A framed museum picture that pops in: image key (declared in scene.images), centre (cx,cy), display width w,
 * progress p (0..1), o:{tilt, caption, alpha, border, maxH}. Returns the frame rect.
 */
export function frame(g, key, cx, cy, w, p, o = {}) {
  const { tilt = -0.03, caption = '', alpha = 1, border = '#f3ead0', maxH = 560, captionSize = 28 } = o;
  if (p <= 0 || alpha <= 0) return null;
  const img = g.img(key);
  const iw = img.naturalWidth || img.width || 1, ih = img.naturalHeight || img.height || 1;
  let dw = w, dh = w * ih / iw;
  if (dh > maxH) { dh = maxH; dw = dh * iw / ih; }
  const e = g.ease.outBack(clamp(p, 0, 1));
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha * p * 1.6, 0, 1);
  ctx.translate(cx, cy + (1 - e) * 60);
  ctx.rotate(tilt * (0.4 + 0.6 * e));
  ctx.scale(0.7 + 0.3 * e, 0.7 + 0.3 * e);
  const pad = 16;
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10;
  ctx.fillStyle = border;
  ctx.fillRect(-dw / 2 - pad, -dh / 2 - pad, dw + pad * 2, dh + pad * 2 + (caption ? 56 : 0));
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.strokeStyle = 'rgba(90,60,20,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(-dw / 2, -dh / 2, dw, dh);
  if (caption) {
    ctx.fillStyle = '#4a3418'; ctx.font = `600 ${captionSize}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(caption, 0, dh / 2 + pad + 26);
  }
  ctx.restore();
  return { x: cx - dw / 2, y: cy - dh / 2, w: dw, h: dh };
}

// ---------------------------------------------------------------------------------------
// lightning (c10s05, kept here so a later chapter can copy it)
// ---------------------------------------------------------------------------------------
/** Jagged bolt from (x0,y0) to (x1,y1): midpoint displacement + a couple of branches. Returns the main polyline. */
export function bolt(g, x0, y0, x1, y1, seed, o = {}) {
  const { alpha = 1, color = '#d9ccff', core = '#ffffff', width = 5, branches = 2, jag = 0.16 } = o;
  const r = rng(seed);
  const build = (ax, ay, bx, by, depth, amp) => {
    let pts = [[ax, ay], [bx, by]];
    for (let d = 0; d < depth; d++) {
      const nx = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [px, py] = pts[i], [qx, qy] = pts[i + 1];
        const mx = (px + qx) / 2, my = (py + qy) / 2;
        const L = Math.hypot(qx - px, qy - py);
        const nxv = -(qy - py) / (L || 1), nyv = (qx - px) / (L || 1);
        const off = (r() - 0.5) * 2 * L * amp;
        nx.push(pts[i], [mx + nxv * off, my + nyv * off]);
      }
      nx.push(pts[pts.length - 1]);
      pts = nx;
    }
    return pts;
  };
  const main = build(x0, y0, x1, y1, 6, jag);
  const all = [{ pts: main, w: width }];
  for (let i = 0; i < branches; i++) {
    const k = 0.2 + r() * 0.6;
    const bp = main[Math.floor(main.length * k)];
    const ex = bp[0] + (r() - 0.3) * 260, ey = bp[1] + 120 + r() * 220;
    all.push({ pts: build(bp[0], bp[1], ex, ey, 5, jag * 1.1), w: width * 0.5 });
  }
  const ctx = g.ctx;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'lighter';
  for (const b of all) {
    for (const [col, wm, am] of [[color, 5, 0.18], [color, 2.4, 0.5], [core, 1, 1]]) {
      ctx.strokeStyle = col; ctx.lineWidth = b.w * wm * (wm === 1 ? 0.5 : 1); ctx.globalAlpha = clamp(alpha * am, 0, 1);
      ctx.beginPath(); b.pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }); ctx.stroke();
    }
  }
  ctx.restore();
  return main;
}

// ---------------------------------------------------------------------------------------
// sail ships (code-drawn; used by c10s03, copied nowhere else)
// ---------------------------------------------------------------------------------------
/**
 * Chinese junk (ribbed red sails). len = hull length px, y = waterline, dir 1 right. o:{masts, color(sail), hull, t (bob), alpha, flag}
 */
export function junk(g, x, y, len, o = {}) {
  const { masts = 3, sail = '#c4361f', hull = '#3a2416', dir = 1, t = 0, alpha = 1, rim = 'rgba(255,200,130,0.55)', lamp = false } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  const bob = Math.sin(t * 1.4 + x * 0.01) * len * 0.012, roll = Math.sin(t * 1.1 + x * 0.013) * 0.025;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y + bob);
  ctx.rotate(roll);
  ctx.scale(dir * len / 100, len / 100);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // hull
  ctx.fillStyle = hull;
  ctx.beginPath(); ctx.moveTo(-50, -14); ctx.lineTo(-44, 0); ctx.quadraticCurveTo(0, 8, 46, 0); ctx.lineTo(56, -18); ctx.lineTo(48, -16); ctx.lineTo(-44, -16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6a3d20'; ctx.fillRect(-40, -17, 84, 3);
  ctx.strokeStyle = rim; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-50, -14); ctx.lineTo(56, -18); ctx.stroke();
  // masts + sails
  for (let i = 0; i < masts; i++) {
    const mx = masts === 1 ? 0 : -30 + (60 / (masts - 1)) * i;
    const h = (masts === 1 ? 70 : 52 + (i === 1 ? 14 : 0) + (i === 0 ? 4 : 0));
    ctx.strokeStyle = '#2a190d'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(mx, -16); ctx.lineTo(mx, -16 - h); ctx.stroke();
    const sw = 20 + (i === 1 ? 4 : 0);
    ctx.fillStyle = sail;
    ctx.beginPath(); ctx.moveTo(mx - sw * 0.2, -22); ctx.lineTo(mx - sw * 0.2, -16 - h + 3); ctx.quadraticCurveTo(mx + sw * 0.5, -16 - h * 0.5, mx + sw, -24); ctx.lineTo(mx + sw * 0.9, -22); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,14,6,0.8)'; ctx.lineWidth = 1.1;
    for (let k = 1; k < 6; k++) { const yy = -22 - ((h - 12) / 6) * k; ctx.beginPath(); ctx.moveTo(mx - sw * 0.2, yy); ctx.quadraticCurveTo(mx + sw * 0.4, yy - 1.5, mx + sw * (0.95 - k * 0.02), yy + 1.5); ctx.stroke(); }
    ctx.strokeStyle = '#2a190d'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(mx - sw * 0.2, -16 - h + 3); ctx.lineTo(mx + sw, -16 - h + 3); ctx.stroke();
    ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.moveTo(mx, -16 - h); ctx.lineTo(mx - 9 + Math.sin(t * 4 + i) * 1.5, -16 - h + 2.5); ctx.lineTo(mx, -16 - h + 5); ctx.closePath(); ctx.fill();
  }
  if (lamp) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(softBlob('#ffb347'), -56, -34, 22, 22); ctx.restore(); }
  ctx.restore();
}

/** Small European caravel (square sails, cream/white with a plain cross-less pennant). */
export function caravel(g, x, y, len, o = {}) {
  const { sail = '#efe3c4', hull = '#4a2c18', dir = 1, t = 0, alpha = 1, rim = 'rgba(255,200,130,0.55)', sails = 1 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  const bob = Math.sin(t * 1.3 + x * 0.012) * len * 0.014, roll = Math.sin(t * 1.0 + x * 0.01) * 0.03;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y + bob);
  ctx.rotate(roll);
  ctx.scale(dir * len / 100, len / 100);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.fillStyle = hull;
  ctx.beginPath(); ctx.moveTo(-46, -16); ctx.quadraticCurveTo(-42, 2, -20, 4); ctx.lineTo(30, 4); ctx.quadraticCurveTo(50, 0, 58, -20); ctx.lineTo(40, -14); ctx.lineTo(-40, -14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7c4a26'; ctx.fillRect(-40, -17, 80, 3.2);
  ctx.strokeStyle = rim; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-46, -16); ctx.lineTo(58, -20); ctx.stroke();
  ctx.fillStyle = '#4a2c18'; ctx.fillRect(-48, -26, 14, 11);               // stern castle
  const mast = (mx, h, sw) => {
    ctx.strokeStyle = '#2a190d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx, -16); ctx.lineTo(mx, -16 - h); ctx.stroke();
    ctx.fillStyle = sail;
    const billow = 5 + Math.sin(t * 1.7 + mx) * 1.4;
    ctx.beginPath(); ctx.moveTo(mx - sw, -16 - h + 8); ctx.quadraticCurveTo(mx, -16 - h + 8 + billow, mx + sw, -16 - h + 8); ctx.lineTo(mx + sw * 0.9, -24); ctx.quadraticCurveTo(mx, -24 + billow * 1.3, mx - sw * 0.9, -24); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(110,80,40,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mx, -16 - h + 8); ctx.lineTo(mx, -24); ctx.stroke();
    ctx.fillStyle = '#d9a63a'; ctx.beginPath(); ctx.moveTo(mx, -16 - h); ctx.lineTo(mx + 10 + Math.sin(t * 4) * 1.5, -16 - h + 3); ctx.lineTo(mx, -16 - h + 6); ctx.closePath(); ctx.fill();
  };
  mast(-4, 66, 20);
  if (sails > 1) mast(26, 48, 15);
  if (sails > 2) mast(-30, 40, 13);
  ctx.restore();
}

/** Calm shaded sea: gradient, soft sun/moon glitter and long horizontal swell lines. o:{top,bot,y0,time,glitterX,glitter} */
export function sea(g, time, o = {}) {
  const { top = '#1b5a88', bot = '#071a30', y0 = 600, glitterX = 1300, glitterColor = '#fff4cf', glitter = 0.5, seed = 'sea', lines = 60 } = o;
  const ctx = g.ctx;
  const gr = ctx.createLinearGradient(0, y0, 0, H + 40);
  gr.addColorStop(0, top); gr.addColorStop(1, bot);
  ctx.fillStyle = gr; ctx.fillRect(-300, y0, W + 600, H - y0 + 340);
  const r = rng(seed);
  const n = Math.round(lines * (g.quality ?? 1));
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const k = Math.pow(r(), 1.2);
    const y = y0 + 6 + k * (H - y0);
    const len = 70 + 360 * k;
    const x = (((r() * (W + 600) + time * (4 + 22 * k) * (i % 2 ? 1 : -1)) % (W + 600)) + (W + 600)) % (W + 600) - 300;
    ctx.strokeStyle = `rgba(210,235,255,${0.08 + 0.16 * k})`;
    ctx.lineWidth = 1.4 + 3 * k;
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.quadraticCurveTo(x, y - 5 * (0.3 + k) * (1 + Math.sin(time * 1.2 + i)), x + len / 2, y); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'lighter';
  const m = Math.round(110 * (g.quality ?? 1));
  for (let i = 0; i < m; i++) {
    const k = Math.pow(r(), 1.3);
    const y = y0 + 4 + k * (H - y0) * 0.8;
    const spread = 40 + 330 * k;
    const x = glitterX + (r() - 0.5) * 2 * spread;
    const tw = 0.5 + 0.5 * Math.sin(time * (1.5 + r() * 2.5) + r() * 9);
    ctx.fillStyle = rgba(glitterColor, tw * glitter * (1 - 0.6 * k));
    ctx.fillRect(x, y, 6 + 26 * k * r(), 1.6 + 2.4 * k);
  }
  ctx.restore();
}

// ----- iteration 5: sfx cues of the engine recap beat ("Tóm tắt", js/core/recap.js) -----------------------------
// n = number of cards (earlier beats, at most 6), d = beat duration. Card i drops in at 0.35 + 0.42 i s (soft pop,
// rising pitch); the "Tiếp theo" plate fades in about 2 s before the end (soft chime).
export const recapSfx = (n, d) => Array.from({ length: Math.min(6, n) }, (_, i) => (
  { at: +(0.4 + 0.42 * i).toFixed(2), name: 'pop', opts: { vol: 0.28, pitch: 0.9 + 0.09 * i } }
)).concat([{ at: +(d - 2.4).toFixed(1), name: 'chime', opts: { vol: 0.28 } }]);
