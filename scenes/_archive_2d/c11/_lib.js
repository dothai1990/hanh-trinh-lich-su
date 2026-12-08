/**
 * scenes/c11/_lib.js — chapter-11 ("Thế giới hiện đại") helpers shared by c11s01..s04.
 *
 * Role:      small drawing kit for the four modern-world scenes: soft blobs and glows, motes,
 *            baked sky gradients, rounded "photo cards" (PD photos in a cream frame, optional
 *            crop), label chips and dimension lines, code-drawn silhouettes of people (walking,
 *            waving, hugging, carrying), the child, birds, an olive branch, bells, simple
 *            stylised map blocks and a handful of shared easing/sequencing helpers.
 *            Copied from the chapter-5 kit (scenes/c05/_lib.js, per AGENTS rule 22, never
 *            imported): softBlob, blob, pan, motes, chip, dimension, wash, iris, child, bird.
 *            Everything else is new for this chapter.
 * Inputs:    `g` (render API, spec §3.2) or a raw 2D context `c` for functions that bake into
 *            cached layers. Logical 1920×1080 px, seconds.
 * Outputs:   drawing side effects; a few functions return geometry (rect of a card).
 * Invariants: PURE & DETERMINISTIC — randomness only through seeded `rng`, no clock; every
 *            function restores ctx state; static art is baked through g.layer (callers pass a
 *            unique key per scene). People are faceless silhouettes without uniforms, flags or
 *            logos (iteration-4 design, war rules).
 * Failure:   alpha <= 0 or missing images draw nothing; bad numbers are clamped.
 */
import { makeCanvas, quantizeRgb } from '../../js/core/canvas.js';
import { rng } from '../../js/core/rng.js';
import { rgba, clamp, lerp, mix as mixColor, parseColor } from '../../js/core/anim.js';

export const W = 1920, H = 1080;
export const TAU = Math.PI * 2;
export const FONT = '"Segoe UI", system-ui, sans-serif';

// ---------------------------------------------------------------------------------------
// sprites, blobs, motes (copied from scenes/c05/_lib.js)
// ---------------------------------------------------------------------------------------

const softCache = new Map();
const softKeys = new Map();
/** Soft round sprite (colour core -> transparent), cached per quantised colour (LRU). */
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

/** Soft blob of colour at (x,y), radii rx/ry, alpha a (source-over). */
export function blob(ctx, x, y, rx, ry, color, a = 1) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha *= clamp(a, 0, 1);
  ctx.drawImage(softBlob(color), x - rx, y - ry, rx * 2, ry * 2);
  ctx.restore();
}

/** Slow sway of the whole picture ("camera drift"). */
export function pan(time, o = {}) {
  const { ax = 38, ay = 7, hz = 0.045, x = 0, y = 0 } = o;
  return { x: x + ax * Math.sin(time * hz * TAU + 0.6), y: y + ay * Math.sin(time * hz * 0.7 * TAU + 1.9) };
}

/** Dust / pollen / snow-glint motes (cheap additive sprites, wrap forever). */
export function motes(g, time, o = {}) {
  const { count = 70, color = '#fff0c0', alpha = 0.5, speed = 10, seed = 'motes', size = 3, y0 = 120, y1 = 900, wind = 14 } = o;
  const n = Math.round(count * Math.min(1, g.quality ?? 1));
  const r = rng(seed);
  const ctx = g.ctx;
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

/** Drifting soft mist/cloud banks over a horizontal band. */
export function mist(g, time, o = {}) {
  const { y = 700, h = 150, count = 6, color = '#e8f0f8', alpha = 0.3, speed = 5, seed = 'mist' } = o;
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

/** Final tint / darkening over everything drawn so far (screen space). */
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

/** Circular iris reveal: runs fn() clipped to a growing circle (p 0..1), rimmed with light. */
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

// ---------------------------------------------------------------------------------------
// small shared helpers
// ---------------------------------------------------------------------------------------

/** Linear 0..1 progress of t between a and b (no easing). */
export const seg = (t, a, b) => clamp((t - a) / (b - a || 1), 0, 1);
/** Fade in at a, out at b (both with width w). */
export const win = (t, a, b, w = 0.7) => clamp((t - a) / w, 0, 1) * (1 - clamp((t - b) / w, 0, 1));

/** Rounded rectangle path. */
export function rr(c, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + q, y);
  c.arcTo(x + w, y, x + w, y + h, q);
  c.arcTo(x + w, y + h, x, y + h, q);
  c.arcTo(x, y + h, x, y, q);
  c.arcTo(x, y, x + w, y, q);
  c.closePath();
}

/** Baked vertical sky gradient (full frame + margin). stops = [[0,'#..'],[1,'#..']]. */
export function sky(g, key, stops, y1 = H) {
  const cv = g.layer(key, 960, 540, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 540 * (y1 / H));
    stops.forEach(([p, col]) => gr.addColorStop(p, col));
    c.fillStyle = gr;
    c.fillRect(0, 0, 960, 540);
  });
  g.ctx.drawImage(cv, -80, -60, W + 160, H + 120);
}

// ---------------------------------------------------------------------------------------
// labels (chip and dimension copied from scenes/c05/_lib.js)
// ---------------------------------------------------------------------------------------

/** Soft rounded label chip drawn on canvas. */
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
  rr(ctx, bx, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + w / 2, y + 1);
  ctx.restore();
  return { x: bx, y: y - h / 2, w, h };
}

/** Dimension line with end ticks and a centred label. */
export function dimension(g, x0, y0, x1, y1, text, a = 1, color = '#ffe2a8', o = {}) {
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
  if (text) g.text.label(text, (x0 + x1) / 2, (y0 + y1) / 2 + (o.dy ?? -34), { size: o.size ?? 34, color, alpha: a, box: true });
}

/**
 * A photo in a cream frame with a soft shadow. key = scene image key.
 * o:{crop:[sx,sy,sw,sh] (fractions 0..1 of the image), rot (rad), alpha, caption, pad (frame px),
 *    shade (0..1 darkening, for dark scenes), border}
 * x,y = centre; w = framed width. Returns {x,y,w,h} (top-left rect of the whole card).
 */
export function photoCard(g, key, x, y, w, o = {}) {
  const { crop = [0, 0, 1, 1], rot = 0, alpha = 1, caption = '', pad = 14, shade = 0, border = '#f2ead8' } = o;
  if (alpha <= 0) return null;
  const img = g.img(key);
  const iw = img.naturalWidth || img.width || 1, ih = img.naturalHeight || img.height || 1;
  const sx = crop[0] * iw, sy = crop[1] * ih, sw = crop[2] * iw, sh = crop[3] * ih;
  const inW = w - pad * 2, inH = inW * (sh / sw);
  const capH = caption ? 52 : 0;
  const h = inH + pad * 2 + capH;
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = border;
  rr(ctx, -w / 2, -h / 2, w, h, 12);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.save();
  rr(ctx, -w / 2 + pad, -h / 2 + pad, inW, inH, 4);
  ctx.clip();
  try { ctx.drawImage(img, sx, sy, sw, sh, -w / 2 + pad, -h / 2 + pad, inW, inH); } catch (_) { /* image missing */ }
  if (shade > 0) { ctx.fillStyle = `rgba(0,0,0,${shade})`; ctx.fillRect(-w / 2 + pad, -h / 2 + pad, inW, inH); }
  ctx.restore();
  if (caption) {
    ctx.font = `600 28px ${FONT}`;
    ctx.fillStyle = '#3a3226';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption, 0, h / 2 - capH / 2 - 2);
  }
  ctx.restore();
  return { x: x - w / 2, y: y - h / 2, w, h };
}

// ---------------------------------------------------------------------------------------
// people and animals (silhouettes)
// ---------------------------------------------------------------------------------------

/** Child silhouette with a warm rim light (copied from scenes/c05/_lib.js). y = ground, h = height px. */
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
 * Generic faceless person silhouette (adult-proportioned; kid:true = child proportions).
 * (x,y) = feet, h = height px. o:{color, rim (css|null), t (phase seconds; stride cycle = 1 s),
 *   walk (bool), arms 'down'|'up'|'wave'|'hug'|'carry'|'hold', cap (flat cap), hat (colour of a
 *   round hat), dir (1 right, -1 left), alpha, kid, skirt, scarf (colour), bag (suitcase/sack),
 *   lift (px the whole body is raised, e.g. jumps)}
 */
export function person(g, x, y, h, o = {}) {
  const { color = '#12151c', rim = null, t = 0, walk = false, arms = 'down', cap = false, hat = null, dir = 1, alpha = 1, kid = false, skirt = false, scarf = null, bag = false, lift = 0 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha, 0, 1);
  ctx.translate(x, y - lift);
  const s = h / 100;
  ctx.scale(s * dir, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const ph = walk ? Math.sin(t * TAU) : 0;
  const bob = walk ? Math.abs(Math.cos(t * TAU)) * -1.6 : 0;
  const hipY = kid ? -40 : -47;
  const shY = kid ? -66 : -78;
  const headY = kid ? -77 : -88;
  const headR = kid ? 9.4 : 8.2;
  const draw = (col, grow) => {
    ctx.strokeStyle = col; ctx.fillStyle = col;
    ctx.translate(0, bob);
    // legs
    ctx.lineWidth = 7 + grow;
    ctx.beginPath();
    ctx.moveTo(-2.5, hipY); ctx.lineTo(-2.5 + ph * 9, -2);
    ctx.moveTo(2.5, hipY); ctx.lineTo(2.5 - ph * 9, -2);
    ctx.stroke();
    ctx.lineWidth = 4 + grow;
    ctx.beginPath(); ctx.moveTo(-2.5 + ph * 9, -1.5); ctx.lineTo(1 + ph * 9, -1.5); ctx.moveTo(2.5 - ph * 9, -1.5); ctx.lineTo(6 - ph * 9, -1.5); ctx.stroke();
    // torso
    ctx.lineWidth = 1 + grow;
    ctx.beginPath();
    ctx.moveTo(-9, shY + 2); ctx.quadraticCurveTo(-11, (shY + hipY) / 2, -8.5, hipY + 2);
    ctx.lineTo(8.5, hipY + 2); ctx.quadraticCurveTo(11, (shY + hipY) / 2, 9, shY + 2);
    ctx.quadraticCurveTo(0, shY - 3, -9, shY + 2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (skirt) { ctx.beginPath(); ctx.moveTo(-8.5, hipY); ctx.lineTo(-14, hipY + 26); ctx.lineTo(14, hipY + 26); ctx.lineTo(8.5, hipY); ctx.closePath(); ctx.fill(); }
    // neck + head
    ctx.lineWidth = 4.4 + grow;
    ctx.beginPath(); ctx.moveTo(0, shY); ctx.lineTo(0, headY + headR - 1); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0.8, headY, headR + grow * 0.4, headR * 1.1 + grow * 0.4, 0, 0, TAU); ctx.fill();
    if (cap) { ctx.beginPath(); ctx.ellipse(0.6, headY - headR * 0.55, headR * 1.05, headR * 0.5, 0, Math.PI, TAU); ctx.fill(); ctx.fillRect(-1, headY - headR * 0.6, headR * 1.9, 2.6 + grow); }
    // arms
    ctx.lineWidth = 4.6 + grow;
    ctx.beginPath();
    const sw = walk ? ph * 7 : 0;
    if (arms === 'up') { ctx.moveTo(-8.5, shY + 2); ctx.lineTo(-17, shY - 20); ctx.moveTo(8.5, shY + 2); ctx.lineTo(17, shY - 20); }
    else if (arms === 'wave') { ctx.moveTo(-8.5, shY + 2); ctx.lineTo(-12, shY + 24); ctx.moveTo(8.5, shY + 2); ctx.lineTo(19, shY - 16 + Math.sin(t * 7) * 5); }
    else if (arms === 'hug') { ctx.moveTo(-8.5, shY + 3); ctx.lineTo(10, shY + 14); ctx.moveTo(8.5, shY + 3); ctx.lineTo(-8, shY + 15); }
    else if (arms === 'carry') { ctx.moveTo(-8.5, shY + 3); ctx.lineTo(7, shY + 15); ctx.moveTo(8.5, shY + 3); ctx.lineTo(8, shY + 15); }
    else if (arms === 'hold') { ctx.moveTo(-8.5, shY + 3); ctx.lineTo(5, shY + 17); ctx.moveTo(8.5, shY + 3); ctx.lineTo(9, shY + 16); }
    else { ctx.moveTo(-8.5, shY + 3); ctx.lineTo(-10.5 - sw, shY + 26); ctx.moveTo(8.5, shY + 3); ctx.lineTo(10.5 + sw, shY + 26); }
    ctx.stroke();
    if (bag) { ctx.fillRect(11, hipY + 8, 14, 11); ctx.lineWidth = 2 + grow; ctx.beginPath(); ctx.moveTo(14, hipY + 8); ctx.lineTo(14, hipY + 3); ctx.lineTo(22, hipY + 3); ctx.lineTo(22, hipY + 8); ctx.stroke(); }
  };
  if (rim) { ctx.save(); draw(rim, 2.6); ctx.restore(); }
  ctx.save(); draw(color, 0); ctx.restore();
  if (scarf) { ctx.fillStyle = scarf; ctx.fillRect(-6.5, shY - 2.5, 13, 4.2); }
  if (hat) { ctx.fillStyle = hat; ctx.beginPath(); ctx.arc(0.6, headY - headR * 0.35, headR * 1.05, Math.PI, TAU); ctx.fill(); }
  ctx.restore();
}

/** Small flapping bird silhouette (copied from scenes/c05/_lib.js). phase in radians. */
export function bird(ctx, x, y, size, phase, color = '#14161c') {
  const f = Math.sin(phase);
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.12);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-size, -size * 0.1 - f * size * 0.6);
  ctx.quadraticCurveTo(-size * 0.4, size * 0.05 - f * size * 0.25, 0, 0);
  ctx.quadraticCurveTo(size * 0.4, size * 0.05 - f * size * 0.25, size, -size * 0.1 - f * size * 0.6);
  ctx.stroke();
  ctx.restore();
}

/** White dove (flapping, facing right). size = body length px / 1.2. */
export function dove(g, x, y, size, t, o = {}) {
  const { alpha = 1, glowA = 0.5, dir = 1, sprig = true } = o;
  const ctx = g.ctx;
  if (alpha <= 0) return;
  const f = Math.sin(t * TAU * 1.3);
  g.fx.glow(x, y, size * 2.6, '#fff4d8', glowA * alpha);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.lineJoin = 'round';
  const wing = (k, rotA) => {
    ctx.save();
    ctx.translate(size * 0.02, -size * 0.1);
    ctx.rotate(rotA);
    const L2 = size * 0.95 * k;
    ctx.fillStyle = k < 1 ? '#d8deea' : '#ffffff';
    ctx.strokeStyle = 'rgba(150,162,186,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(size * 0.12, 0);
    ctx.quadraticCurveTo(size * 0.2 * k, -L2 * 0.6, size * 0.1 * k, -L2);                 // leading edge to the tip
    ctx.quadraticCurveTo(-size * 0.05 * k, -L2 * 0.9, -size * 0.12 * k, -L2 * 0.78);     // feathers along the trailing edge
    ctx.quadraticCurveTo(-size * 0.22 * k, -L2 * 0.78, -size * 0.22 * k, -L2 * 0.58);
    ctx.quadraticCurveTo(-size * 0.34 * k, -L2 * 0.56, -size * 0.32 * k, -L2 * 0.36);
    ctx.quadraticCurveTo(-size * 0.42 * k, -L2 * 0.32, -size * 0.36 * k, -L2 * 0.12);
    ctx.quadraticCurveTo(-size * 0.2, size * 0.04, -size * 0.12, size * 0.06);
    ctx.closePath();
    ctx.fill();
    if (k >= 1) ctx.stroke();
    ctx.restore();
  };
  wing(0.78, -0.55 + f * 0.55 + 0.2);                                                       // far wing
  // tail feathers
  ctx.fillStyle = '#f2f2f6'; ctx.strokeStyle = 'rgba(150,162,186,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-size * 0.4, -size * 0.02); ctx.lineTo(-size * 0.98, size * 0.12); ctx.lineTo(-size * 0.92, size * 0.2); ctx.lineTo(-size * 1.0, size * 0.27); ctx.lineTo(-size * 0.5, size * 0.12); ctx.closePath(); ctx.fill(); ctx.stroke();
  // body, chest and head
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(0, 0, size * 0.56, size * 0.2, -0.16, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(size * 0.6, -size * 0.2, size * 0.14, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2a2a34'; ctx.beginPath(); ctx.arc(size * 0.64, -size * 0.23, size * 0.022, 0, TAU); ctx.fill();
  ctx.fillStyle = '#d9a64e';
  ctx.beginPath(); ctx.moveTo(size * 0.72, -size * 0.23); ctx.lineTo(size * 0.88, -size * 0.18); ctx.lineTo(size * 0.72, -size * 0.14); ctx.closePath(); ctx.fill();
  wing(1, -0.35 + f * 0.62);                                                                // near wing
  if (sprig) {                                                                              // a tiny olive twig in the beak
    ctx.strokeStyle = '#6f9a50'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(size * 0.86, -size * 0.18); ctx.quadraticCurveTo(size * 1.0, -size * 0.1, size * 1.18, -size * 0.02); ctx.stroke();
    ctx.fillStyle = '#8fb86a';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(size * (0.98 + i * 0.07), size * (-0.12 + i * 0.045), size * 0.06, size * 0.022, 0.5, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

/** Olive branch (a curved twig with leaves) from (x0,y0) curving to (x1,y1); k = growth 0..1. */
export function oliveBranch(g, x0, y0, x1, y1, k = 1, o = {}) {
  if (k <= 0) return;
  const { leaf = '#8fb86a', stem = '#6b5a3c', n = 9, bend = 60, alpha = 1 } = o;
  const ctx = g.ctx;
  const cx = (x0 + x1) / 2 - bend * (y1 - y0) / 220, cy = (y0 + y1) / 2 + bend * (x1 - x0) / 220;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = stem;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const pt = (u) => ({ x: (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1, y: (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1 });
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) { const u = (i / 24) * k; const p = pt(u); if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }
  ctx.stroke();
  for (let i = 1; i <= n; i++) {
    const u = (i / (n + 0.5)) * k;
    if (u > k) break;
    const p = pt(u), p2 = pt(Math.min(1, u + 0.02));
    const a = Math.atan2(p2.y - p.y, p2.x - p.x);
    for (const sgn of [-1, 1]) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(a + sgn * 0.9);
      ctx.fillStyle = leaf;
      ctx.beginPath();
      ctx.ellipse(18, 0, 20, 6.5, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

/** Church/town bell with a swinging clapper; (x,y) = hanging point, s = size px, swing = rad. */
export function bell(g, x, y, s, swing, o = {}) {
  const { color = '#d8a850', alpha = 1 } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(swing);
  const gr = ctx.createLinearGradient(-s * 0.5, 0, s * 0.5, 0);
  gr.addColorStop(0, '#9a7430'); gr.addColorStop(0.45, color); gr.addColorStop(1, '#8a6528');
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.moveTo(-s * 0.16, 0);
  ctx.quadraticCurveTo(-s * 0.2, s * 0.45, -s * 0.5, s * 0.78);
  ctx.lineTo(s * 0.5, s * 0.78);
  ctx.quadraticCurveTo(s * 0.2, s * 0.45, s * 0.16, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7c5a24';
  ctx.fillRect(-s * 0.52, s * 0.76, s * 1.04, s * 0.07);
  ctx.beginPath(); ctx.arc(Math.sin(swing * -1.6) * s * 0.12, s * 0.9, s * 0.08, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5a4020';
  ctx.fillRect(-s * 0.14, -s * 0.06, s * 0.28, s * 0.1);
  ctx.restore();
}

/** Concentric sound-ring pulses around (x,y): age seconds since the strike. */
export function rings(g, x, y, age, o = {}) {
  const { color = '#ffe2a8', max = 260, alpha = 0.5, n = 3 } = o;
  if (age < 0 || age > 2.4) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a = age - i * 0.28;
    if (a <= 0 || a > 1.8) continue;
    const k = a / 1.8;
    ctx.strokeStyle = rgba(color, alpha * (1 - k) * (1 - k));
    ctx.lineWidth = 6 * (1 - k) + 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 30 + max * k, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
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

/** Soft cloud banks drifting across the sky. */
export function clouds(g, time, o = {}) {
  const { y0 = 90, y1 = 420, count = 7, color = '#ffffff', alpha = 0.45, speed = 6, size = 1, seed = 'clouds' } = o;
  const r = rng(seed);
  const ctx = g.ctx;
  const n = Math.max(2, Math.round(count * Math.min(1, (g.quality ?? 1) + 0.25)));
  for (let i = 0; i < n; i++) {
    const w = (260 + r() * 360) * size;
    const x0 = r() * (W + 800);
    const y = y0 + (y1 - y0) * r();
    const sp = speed * (0.6 + r() * 0.8);
    const x = (((x0 + time * sp) % (W + 800)) + (W + 800)) % (W + 800) - 400;
    for (let k = 0; k < 5; k++) {
      const u = k / 4 - 0.5;
      blob(ctx, x + u * w * 0.9, y + Math.sin(k * 2 + i) * 10 * size, w * 0.34, w * 0.1 * (1 + 0.4 * Math.cos(k * 1.7)), color, alpha * (0.7 + 0.3 * r()));
    }
  }
}

// ---------------------------------------------------------------------------------------
// stylised map blocks (used by c11s02 and c11s01 b5; no real borders, no names)
// ---------------------------------------------------------------------------------------

/**
 * Stylised "world of blocks" for the war scene: 18 soft rounded blocks laid out roughly like a
 * world map. Returns [{x,y,w,h,r}] (centres, logical px). Deterministic table.
 */
export const BLOCKS = [
  { x: 430, y: 330, w: 150, h: 110 }, { x: 560, y: 420, w: 130, h: 100 }, { x: 330, y: 470, w: 110, h: 90 },
  { x: 600, y: 560, w: 120, h: 110 }, { x: 760, y: 360, w: 140, h: 100 }, { x: 880, y: 300, w: 120, h: 90 },
  { x: 900, y: 460, w: 150, h: 110 }, { x: 960, y: 590, w: 130, h: 120 }, { x: 1080, y: 360, w: 160, h: 110 },
  { x: 1220, y: 300, w: 140, h: 100 }, { x: 1240, y: 450, w: 150, h: 120 }, { x: 1390, y: 380, w: 130, h: 100 },
  { x: 1420, y: 520, w: 120, h: 100 }, { x: 1180, y: 600, w: 110, h: 90 }, { x: 1530, y: 470, w: 100, h: 90 },
  { x: 740, y: 520, w: 100, h: 90 }, { x: 1060, y: 480, w: 90, h: 80 }, { x: 500, y: 250, w: 100, h: 80 },
];

/** Draw one block (soft rounded rect with a lit top edge). col = css colour, a = alpha. */
export function block(g, b, col, a = 1, o = {}) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const s = o.scale ?? 1;
  ctx.save();
  ctx.globalAlpha *= clamp(a, 0, 1);
  const w = b.w * s, h = b.h * s;
  rr(ctx, b.x - w / 2, b.y - h / 2, w, h, 26 * s);
  ctx.fillStyle = col;
  ctx.fill();
  const gr = ctx.createLinearGradient(0, b.y - h / 2, 0, b.y + h / 2);
  gr.addColorStop(0, 'rgba(255,255,255,0.22)');
  gr.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = gr;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// sequencing
// ---------------------------------------------------------------------------------------

/** Index of the last cue <= t (-1 before the first). */
export function cueIndex(t, cues) {
  let k = -1;
  for (let i = 0; i < cues.length; i++) if (t >= cues[i]) k = i;
  return k;
}

/** Quantised time for stop-motion strokes. */
export const step = (g, t, fps = 12) => g.stepped(t, fps);

/** Linear interpolate between colours given as css strings. */
export const mixc = (a, b, k) => mixColor(a, b, clamp(k, 0, 1));
export { lerp, clamp, rgba };

// ----- iteration 5: sfx cues of the engine recap beat ("Tóm tắt", js/core/recap.js) -----------------------------
// n = number of cards (earlier beats, at most 6), d = beat duration. Card i drops in at 0.35 + 0.42 i s (soft pop,
// rising pitch); the "Tiếp theo" plate fades in about 2 s before the end (soft chime). calm = true (c11s02, the
// war scene) uses only soft chimes: that scene's child-safety rule allows no other sound than chime/wind/whoosh/sparkle/chirp.
export const recapSfx = (n, d, calm = false) => Array.from({ length: Math.min(6, n) }, (_, i) => (
  calm ? { at: +(0.4 + 0.42 * i).toFixed(2), name: 'chime', opts: { vol: 0.18, pitch: 0.7 + 0.06 * i } }
    : { at: +(0.4 + 0.42 * i).toFixed(2), name: 'pop', opts: { vol: 0.28, pitch: 0.9 + 0.09 * i } }
)).concat([{ at: +(d - 2.4).toFixed(1), name: 'chime', opts: { vol: calm ? 0.2 : 0.28 } }]);
