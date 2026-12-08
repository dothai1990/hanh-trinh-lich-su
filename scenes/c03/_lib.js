/**
 * scenes/c03/_lib.js — chapter-3 ("Sự sống đầu tiên") helpers shared by c03s01..s05.
 *
 * Role:      underwater / microscopic drawing kit: soft glowing cells with wobbly membranes and
 *            a division morph, microscope window, bead molecules, marine snow, light shafts,
 *            bubbles, kelp, chips + leader-line labels, photo cards, icons (eye, shell, leg),
 *            contact shadows and a thin-strip creature puppet (tail / head wave) for the Cambrian
 *            animals. Functions marked "copied from scenes/c05/_lib.js" are verbatim copies (a chapter
 *            never imports another chapter's helpers).
 * Inputs:    `g` (render API, spec 3.2) or a raw 2D context `c` for functions that bake into cached
 *            layers (ridge(c,...), rock(c,...), kelp(ctx,...)). Logical 1920x1080 px, seconds.
 * Outputs:   drawing side effects; a few return geometry.
 * Invariants: PURE & DETERMINISTIC: randomness only through seeded `rng`, no clock, no DOM except
 *            offscreen canvases; static art is baked through g.layer(); every function restores
 *            ctx state; per-frame particle counts go through Q(g, n) so g.quality thins them.
 * Failure:   a missing image falls back to the engine placeholder; bad numbers are clamped.
 */
import { makeCanvas } from '../../js/core/canvas.js';
import { rng } from '../../js/core/rng.js';
import { rgba, clamp, lerp, mix as mixColor } from '../../js/core/anim.js';

export const W = 1920, H = 1080;
export const TAU = Math.PI * 2;
export const FONT = '"Segoe UI", system-ui, sans-serif';

/** Soft round sprite (colour core -> transparent), cached per colour (copied from scenes/c05/_lib.js, cache bounded). */
const softCache = new Map();
export function softBlob(color) {
  let s = softCache.get(color);
  if (s) return s;
  s = makeCanvas(128, 128);
  const c = s.getContext('2d');
  const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, rgba(color, 1));
  gr.addColorStop(0.45, rgba(color, 0.6));
  gr.addColorStop(1, rgba(color, 0));
  c.fillStyle = gr;
  c.fillRect(0, 0, 128, 128);
  if (softCache.size >= 96) softCache.delete(softCache.keys().next().value);
  softCache.set(color, s);
  return s;
}

// ---- copied from scenes/c05/_lib.js (unchanged) ------------------------------------------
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


// ---- puppet (copied from scenes/c05/_lib.js): thin-strip creature renderer ---------------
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

// ---------------------------------------------------------------------------------------
// NEW in chapter 3
// ---------------------------------------------------------------------------------------

export const rngOf = rng;
export const lerpN = lerp;

/** Share of a particle/bubble count to draw at the current quality level (g.quality 1 / .75 / .5). */
export const Q = (g, n, min = 6) => Math.max(min, Math.round(n * (0.4 + 0.6 * (g.quality ?? 1))));

/** Fill the whole screen with a vertical gradient. stops = [[0,'#fff'],[1,'#000']]. */
export function waterGrad(g, stops, o = {}) {
  const ctx = g.ctx;
  const gr = ctx.createLinearGradient(0, o.y0 ?? -300, 0, o.y1 ?? H + 300);
  for (const [p, c] of stops) gr.addColorStop(p, c);
  ctx.fillStyle = gr;
  ctx.fillRect(-300, -300, W + 600, H + 600);
}

/** Soft additive blobs drifting slowly (cheap "bokeh" / plankton haze). */
export function haze(g, T, o = {}) {
  const { count = 14, color = '#2a6a9a', alpha = 0.12, seed = 'haze', y0 = 0, y1 = H, size = [180, 420], speed = 6 } = o;
  const r = rng(seed);
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const s = size[0] + r() * (size[1] - size[0]);
    const x0 = r() * (W + 400) - 200, y = y0 + r() * (y1 - y0), ph = r() * TAU;
    const x = x0 + Math.sin(T * 0.05 * speed * 0.2 + ph) * 90 + T * speed * (r() - 0.5);
    ctx.globalAlpha = clamp(alpha * (0.6 + 0.4 * Math.sin(T * 0.3 + ph)), 0, 1);
    ctx.drawImage(softBlob(color), x - s, y - s * 0.7, s * 2, s * 1.4);
  }
  ctx.restore();
}

const CELL_PAL = {
  teal: { core: 'rgba(40,180,180,0.20)', mid: 'rgba(20,120,150,0.55)', rim: '#8ff3ea', dot: '#c8fff6', glow: '#46e0d0' },
  green: { core: 'rgba(120,220,90,0.22)', mid: 'rgba(40,140,60,0.55)', rim: '#c8ff9a', dot: '#eaffc8', glow: '#7fe05a' },
  blue: { core: 'rgba(90,140,255,0.22)', mid: 'rgba(40,70,190,0.55)', rim: '#a8c4ff', dot: '#dce8ff', glow: '#6a90ff' },
  pink: { core: 'rgba(255,120,190,0.22)', mid: 'rgba(170,50,120,0.55)', rim: '#ffb3dd', dot: '#ffe0f0', glow: '#ff7ac0' },
  amber: { core: 'rgba(255,200,90,0.24)', mid: 'rgba(190,110,30,0.55)', rim: '#ffe0a0', dot: '#fff0cc', glow: '#ffb347' },
};

/**
 * Soft glowing cell with a wobbly membrane (microscope look).
 * o:{split 0..1 (two lobes along `ang`), ang, alpha, hue, t, glow 0..1, seed, dots}
 */
export function cell(g, x, y, r, o = {}) {
  const { split = 0, ang = 0, alpha = 1, hue = 'teal', t = 0, glow = 1, seed = 1, dots = 5 } = o;
  if (alpha <= 0 || r <= 0.5) return;
  const pal = CELL_PAL[hue] || CELL_PAL.teal;
  const ctx = g.ctx;
  const rr = r * (1 - 0.29 * split), d = r * 0.95 * split;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  if (glow > 0) g.fx.glow(x, y, r * (2.0 + 0.5 * split), pal.glow, 0.16 * glow * alpha);
  ctx.save();
  ctx.globalAlpha *= clamp(alpha, 0, 1);
  const lobes = split > 0.02 ? [-d, d] : [0];
  const poly = (cx, cy, rad, k) => {
    const n = rad > 40 ? 34 : 22;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      const w = 1 + 0.022 * Math.sin(a * 3 + t * 1.7 + k) + 0.015 * Math.sin(a * 5 - t * 1.1 + k * 2);
      const px = cx + Math.cos(a) * rad * w, py = cy + Math.sin(a) * rad * w;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  };
  // neck between the lobes (a septum that pinches shut)
  if (split > 0.3 && split < 0.98) {
    const k = clamp((split - 0.3) / 0.65, 0, 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = pal.mid;
    ctx.beginPath();
    ctx.ellipse(0, 0, d + rr * 0.2, rr * (1 - k) * 0.9, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  lobes.forEach((off, li) => {
    const cx = x + ca * off, cy = y + sa * off;
    const gr = ctx.createRadialGradient(cx, cy, rr * 0.1, cx, cy, rr * 1.05);
    gr.addColorStop(0, pal.core);
    gr.addColorStop(0.75, pal.mid);
    gr.addColorStop(1, pal.mid);
    ctx.fillStyle = gr;
    poly(cx, cy, rr, seed + li);
    ctx.fill();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = pal.rim;
    ctx.globalAlpha *= 0.85;
    ctx.lineWidth = Math.max(1.6, rr * 0.06);
    ctx.stroke();
    ctx.globalAlpha *= 0.35;
    ctx.lineWidth = Math.max(4, rr * 0.16);
    ctx.stroke();
    ctx.restore();
    // organelles
    const rg = rng('cell' + seed + ':' + li);
    ctx.fillStyle = pal.dot;
    for (let i = 0; i < dots; i++) {
      const a = rg() * TAU + t * 0.15 * (i % 2 ? 1 : -1), dd = rg() * rr * 0.6;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * dd, cy + Math.sin(a) * dd, Math.max(1.2, rr * (0.05 + 0.04 * rg())), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // specular gleam
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx - rr * 0.38, cy - rr * 0.42, rr * 0.2, rr * 0.1, -0.6, 0, TAU);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

/** Round "microscope" window: draws fn() clipped to the circle, then lens rim + glare. */
export function microscope(g, cx, cy, R, fn, o = {}) {
  const ctx = g.ctx;
  const { rim = '#9fe8ff', alpha = 1, dark = 0.55 } = o;
  if (alpha <= 0 || R < 4) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.clip();
  fn();
  // lens vignette
  const gr = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R);
  gr.addColorStop(0, 'rgba(0,0,0,0)');
  gr.addColorStop(1, `rgba(0,6,14,${dark})`);
  ctx.fillStyle = gr;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(4,10,20,0.85)';
  ctx.beginPath(); ctx.arc(cx, cy, R + 5, 0, TAU); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = rgba(rim, 0.75);
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.9, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
  ctx.restore();
}

/** Chip (label) with a leader line to a target point. */
export function pointer(g, text, lx, ly, tx, ty, o = {}) {
  const a = o.alpha ?? 1;
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= clamp(a, 0, 1);
  ctx.strokeStyle = rgba(o.border || '#ffb347', 0.85);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.fillStyle = o.border || '#ffb347';
  ctx.beginPath();
  ctx.arc(tx, ty, 7, 0, TAU);
  ctx.fill();
  ctx.restore();
  chip(g, text, lx, ly, o);
}

/** Four-point sparkle star. */
export function star4(g, x, y, s, a = 1, rot = 0, color = '#ffffff') {
  if (a <= 0 || s <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.drawImage(softBlob(color), -s * 0.8, -s * 0.8, s * 1.6, s * 1.6);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 0.08, -s * 0.08, s, 0);
  ctx.quadraticCurveTo(s * 0.08, s * 0.08, 0, s);
  ctx.quadraticCurveTo(-s * 0.08, s * 0.08, -s, 0);
  ctx.quadraticCurveTo(-s * 0.08, -s * 0.08, 0, -s);
  ctx.fill();
  ctx.restore();
}

/** Floating question mark with a soft glow. */
export function question(g, x, y, size, a, t = 0, color = '#ffe08a') {
  if (a <= 0) return;
  const yy = y + Math.sin(t * 1.6 + x * 0.01) * 8;
  g.fx.glow(x, yy, size * 1.2, color, 0.25 * a);
  g.text.label('?', x, yy, { size, color, alpha: a });
}

/** Slow drifting marine snow (bright specks) over the whole frame. */
export function snow(g, T, o = {}) {
  motes(g, T, { count: Q(g, o.count ?? 70), color: o.color || '#bfe6ff', alpha: o.alpha ?? 0.4, wind: o.wind ?? 6, y0: 0, y1: H, seed: o.seed || 'snow', size: o.size ?? 2.2, speed: o.speed ?? 8 });
}

/** Simple eye icon (circle + pupil), optional slash. */
export function eyeIcon(g, x, y, s, o = {}) {
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(x, y);
  ctx.fillStyle = '#f4f8ff';
  ctx.strokeStyle = '#0b1424';
  ctx.lineWidth = Math.max(2, s * 0.08);
  ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.62, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = o.iris || '#3a8cc8';
  ctx.beginPath(); ctx.arc(0, 0, s * 0.42, 0, TAU); ctx.fill();
  ctx.fillStyle = '#04070e';
  ctx.beginPath(); ctx.arc(0, 0, s * 0.2, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-s * 0.12, -s * 0.12, s * 0.08, 0, TAU); ctx.fill();
  if (o.slash) {
    ctx.strokeStyle = '#ff6a5a';
    ctx.lineWidth = Math.max(4, s * 0.16);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-s * 1.1, s * 0.8); ctx.lineTo(s * 1.1, -s * 0.8); ctx.stroke();
  }
  ctx.restore();
}

/** Cartoon simple fan shell icon. */
export function shellIcon(g, x, y, s, o = {}) {
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(x, y);
  const gr = ctx.createLinearGradient(-s, -s, s, s);
  gr.addColorStop(0, '#ffe8c8'); gr.addColorStop(1, '#d98a6a');
  ctx.fillStyle = gr;
  ctx.strokeStyle = '#6a3a2a';
  ctx.lineWidth = Math.max(2, s * 0.07);
  ctx.beginPath(); ctx.arc(0, 0, s, Math.PI, 0); ctx.lineTo(s, s * 0.45); ctx.lineTo(-s, s * 0.45); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  for (let i = 1; i < 5; i++) { ctx.moveTo(0, s * 0.45); ctx.lineTo(Math.cos(Math.PI + (i * Math.PI) / 5) * s, Math.sin(Math.PI + (i * Math.PI) / 5) * s); }
  ctx.stroke();
  ctx.restore();
}

/** Cartoon jointed leg icon. */
export function legIcon(g, x, y, s, o = {}) {
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(x, y);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const pts = [[-s * 0.7, -s * 0.9], [-s * 0.1, -s * 0.2], [s * 0.4, s * 0.45], [s * 0.1, s * 0.95]];
  ctx.strokeStyle = '#0b1424'; ctx.lineWidth = s * 0.34;
  ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
  ctx.strokeStyle = '#ffcf8a'; ctx.lineWidth = s * 0.22;
  ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
  ctx.fillStyle = '#ff9a5a';
  pts.slice(1, 3).forEach(([px, py]) => { ctx.beginPath(); ctx.arc(px, py, s * 0.2, 0, TAU); ctx.fill(); });
  ctx.restore();
}

/** Round badge with an icon drawn by icon(g,x,y,s) and a caption; a = pop-in progress 0..1. */
export function badge(g, x, y, text, icon, a = 1, o = {}) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const R = o.r ?? 82;
  const e = g.ease.outBack(clamp(a, 0, 1));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(e, e);
  ctx.globalAlpha *= clamp(a * 1.6, 0, 1);
  ctx.fillStyle = 'rgba(8,14,30,0.72)';
  ctx.strokeStyle = rgba(o.border || '#9fe0ff', 0.85);
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill(); ctx.stroke();
  icon(g, 0, -R * 0.12, R * 0.46);
  ctx.font = `700 ${o.size ?? 30}px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(text, 0, R * 0.62);
  ctx.restore();
}

/** Framed photo card (polaroid style), crop = [sx,sy,sw,sh] of the source image. */
export function photoCard(g, img, cx, cy, w, h, o = {}) {
  const { rot = 0, alpha = 1, crop = null, border = 14, shadow = true, pad = 0 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha, 0, 1);
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 12; }
  ctx.fillStyle = '#f4efe4';
  ctx.fillRect(-w / 2 - border, -h / 2 - border, w + border * 2, h + border * 2 + pad);
  ctx.shadowColor = 'transparent';
  ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const [sx, sy, sw, sh] = crop || [0, 0, iw, ih];
  ctx.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
  ctx.restore();
}

/** Contact shadow / soft drop shadow ellipse on the sea floor. */
export function floorShadow(g, x, y, w, a = 0.35) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.2);
  const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, w / 2);
  gr.addColorStop(0, `rgba(4,10,16,${a})`);
  gr.addColorStop(0.6, `rgba(4,10,16,${a * 0.5})`);
  gr.addColorStop(1, 'rgba(4,10,16,0)');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(0, 0, w / 2, 0, TAU); ctx.fill();
  ctx.restore();
}

/** Sea animal at a given pixel length (o.length) or real length x o.ppm. Like c05 `animal` without the land shadow. */
export function animal(g, key, o) {
  const m = g.meta(key);
  const length = o.length ?? ((m.realLengthM || 1) * (o.ppm || 100));
  const facing = o.facing || m.facing || 'right';
  const opt = { ...o, length, facing };
  delete opt.ppm; delete opt.haze;
  if (o.haze) {
    opt.tint = o.hazeTint || '#6f94ad';
    opt.alpha = (o.alpha ?? 1) * (1 - 0.15 * o.haze);
  }
  return puppet(g, key, opt);
}

/** Glowing bead (a molecule). */
export function bead(g, x, y, r, color, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= clamp(a, 0, 1);
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(softBlob(color), x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.32, 0, TAU); ctx.fill();
  ctx.restore();
}

/** Dark rounded rectangle plate (screen px) behind custom text. */
export function plate(g, x, y, w, h, o = {}) {
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.fillStyle = o.fill || 'rgba(8,12,24,0.66)';
  ctx.strokeStyle = rgba(o.border || '#9fe0ff', 0.7);
  ctx.lineWidth = 2.5;
  const r = o.r ?? 22;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
