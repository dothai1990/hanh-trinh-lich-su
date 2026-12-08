/**
 * scenes/c04/_lib.js — chapter-4 ("Lên đất liền") helpers shared by c04s01..c04s04.
 *
 * Role:      code-drawn scenery and props for the fish→land→coal→extinction story: skies,
 *            Devonian sea floor (crinoids, horn corals, sponges), early land plants (moss mats,
 *            Cooksonia forks), Carboniferous giants (scale-tree trunks with diamond scars,
 *            forked crowns), horsetails and ferns, fish shoals, millipedes, a magnifier inset,
 *            label chips, dimension lines, plus a thin-strip creature `puppet()` and an
 *            `animal()` wrapper with contact shadows.
 * Origin:    the generic helpers (softBlob, blob, pan, bake, put, mist, beams, motes, ridge,
 *            rock, frond/fern/horsetail, shadow, puppet, underwater, shafts, bubbles, kelp,
 *            fishShape, makeShoal/drawShoal, child, chip, dimension, wash, branchCoral,
 *            brainCoral) are COPIED from scenes/c05/_lib.js (never imported: chapters stay
 *            independent); softBlob's cache is capped here. Everything after the marker
 *            "NEW IN C04" is written for this chapter.
 * Inputs:    `g` (render API, spec §3.2) or a raw 2D context `c` for functions that bake into
 *            cached layers (fern(c,…), lepiTrunk(c,…)). Logical 1920×1080 px, seconds.
 * Outputs:   drawing side effects; a few functions return geometry (pose, points).
 * Invariants: PURE & DETERMINISTIC — randomness only through seeded `rng`, no clock, no DOM
 *            except offscreen canvases. Static art is baked via g.layer(); anything that moves
 *            is cheap enough to draw per frame (≤ ~2,000 particles/frame in a scene).
 *            Every function restores the ctx state it changes.
 * Failure:   a missing creature image comes back as the engine placeholder (g.img);
 *            bad numeric input is clamped; alpha <= 0 draws nothing.
 */
import { makeCanvas, quantizeRgb } from '../../js/core/canvas.js';
import { rng } from '../../js/core/rng.js';
import { rgba, clamp, lerp, mix as mixColor, parseColor } from '../../js/core/anim.js';

export const W = 1920, H = 1080;
export const TAU = Math.PI * 2;
export const HORIZON = 700;
export const FONT = '"Segoe UI", system-ui, sans-serif';
const softCache = new Map();
const softKeys = new Map();
let pScratch = null;

// ---- copied from c05 ----

export function softBlob(color) {
  const raw = String(color);
  let key = softKeys.get(raw);
  if (!key) {
    key = quantizeRgb(parseColor(raw)).join(',');   // steps of 8: per-frame mixed colours reuse sprites (iteration-2 review m5)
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
  while (softCache.size > 48) softCache.delete(softCache.keys().next().value);   // LRU cap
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

// ---------------------------------------------------------------------------------------
// puppet: thin-strip creature renderer (replaces g.creature inside this chapter)
// ---------------------------------------------------------------------------------------
// Why: the engine's g.creature bends tail/head with ~30 px wide strips as tall as the whole
// image, each rotated about the image centre; for long necks or a roaring head the wedges
// between strips show as white slats. Here the bent ranges use 2–3 px strips that are offset
// vertically and tilted only by the local slope about the head/tail line, so seams stay < 1 px.
const pTint = new WeakMap();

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


/** Branching coral (baked). */
export function branchCoral(c, x, y, h, color, r, depth = 0, ang = -Math.PI / 2, w = null) {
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
export function brainCoral(c, x, y, rad, color) {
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


// =======================================================================================
// NEW IN C04
// =======================================================================================

export const SKY = {
  devonian: { top: '#1d6fae', mid: '#74bddb', low: '#e6f5ef', haze: '#c2e6e8', sun: '#fffbe6', far: '#6aa0b8' },
  shore:    { top: '#3d7fb4', mid: '#a6d2c6', low: '#f3f0c6', haze: '#d8e9cc', sun: '#fff5d0', far: '#79a898' },
  swamp:    { top: '#2c5a4c', mid: '#76a07c', low: '#cbd9a6', haze: '#a9c6a2', sun: '#f6f2ba', far: '#58866a' },
  permian:  { top: '#33527c', mid: '#e0986a', low: '#f9d9a2', haze: '#f1c18c', sun: '#fff1c9', far: '#c8806a' },
  fire:     { top: '#190d12', mid: '#5d1d16', low: '#d4521c', haze: '#8c2c14', sun: '#ff9a4a', far: '#3a1a18' },
  sick:     { top: '#39473b', mid: '#86884a', low: '#c8b868', haze: '#989858', sun: '#e6d68e', far: '#5a6846' },
  dawn:     { top: '#2a4478', mid: '#f0956e', low: '#ffd9a0', haze: '#f6c08c', sun: '#fff0c8', far: '#9a7a86' },
};

/** Fill the sky gradient (extra margin so camera moves never show an edge). */
export function drawSky(g, pal, o = {}) {
  const ctx = g.ctx;
  const hy = o.horizon ?? HORIZON;
  const top = o.top ?? 0;
  const gr = ctx.createLinearGradient(0, top, 0, hy + 60);
  gr.addColorStop(0, pal.top);
  gr.addColorStop(0.58, pal.mid);
  gr.addColorStop(1, pal.low);
  ctx.fillStyle = gr;
  ctx.fillRect(-400, top - 1400, W + 800, hy + 60 - top + 1400);
}

/** Sun: wide glow + disc. k = 0..1 visibility. */
export function sun(g, x, y, r, pal, k = 1) {
  if (k <= 0) return;
  g.fx.glow(x, y, r * 7, pal.sun, 0.33 * k);
  g.fx.glow(x, y, r * 3, pal.sun, 0.5 * k);
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = k;
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Rounded rectangle path helper (Safari-safe). */
export function rr(c, x, y, w, h, r) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r);
  else c.rect(x, y, w, h);
}

/** Glass card (diagram panel). o:{fill,border,alpha,radius,lw} */
export function card(g, x, y, w, h, o = {}) {
  const { fill = 'rgba(8,30,48,0.55)', border = '#ffd27a', alpha = 1, radius = 26, lw = 4 } = o;
  if (alpha <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha *= clamp(alpha, 0, 1);
  rr(c, x, y, w, h, radius);
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = border;
  c.lineWidth = lw;
  c.stroke();
  c.restore();
}

/** Arrow from (x0,y0) towards (x1,y1), progress k 0..1. */
export function arrow(g, x0, y0, x1, y1, k = 1, o = {}) {
  if (k <= 0) return;
  const { color = '#ffd27a', w = 8, head = 22 } = o;
  const c = g.ctx;
  const x = lerp(x0, x1, k), y = lerp(y0, y1, k);
  const a = Math.atan2(y1 - y0, x1 - x0);
  c.save();
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.globalAlpha *= clamp(k * 2, 0, 1);
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x - Math.cos(a) * head * 0.6, y - Math.sin(a) * head * 0.6);
  c.stroke();
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x - Math.cos(a - 0.5) * head, y - Math.sin(a - 0.5) * head);
  c.lineTo(x - Math.cos(a + 0.5) * head, y - Math.sin(a + 0.5) * head);
  c.closePath();
  c.fill();
  c.restore();
}

/**
 * Magnifier inset: a round window at (x,y) radius r whose content fn(ctx, r) is drawn around
 * the origin (0,0), with a golden rim and an optional leader line from o.from {x,y}.
 */
export function lens(g, x, y, r, a, fn, o = {}) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha *= clamp(a, 0, 1);
  if (o.from) {
    c.strokeStyle = rgba(o.rim || '#ffe2a8', 0.8);
    c.lineWidth = 4;
    c.setLineDash([12, 8]);
    c.beginPath();
    c.moveTo(o.from.x, o.from.y);
    c.lineTo(x, y);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = o.rim || '#ffe2a8';
    c.beginPath();
    c.arc(o.from.x, o.from.y, 9, 0, TAU);
    c.fill();
  }
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = o.bg || '#0b2a3d';
  c.fill();
  c.clip();
  c.translate(x, y);
  fn(c, r);
  c.restore();
  c.strokeStyle = o.rim || '#ffe2a8';
  c.lineWidth = 7;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.35)';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(x, y, r - 8, Math.PI * 1.1, Math.PI * 1.45);
  c.stroke();
  c.restore();
}

const LAND = new Set(['dinosaur', 'mammal', 'bird', 'synapsid', 'tetrapod', 'arthropod']);
/**
 * Animal at real scale (o.ppm px per metre, or o.length) with a contact shadow for land
 * animals (kinds: dinosaur, mammal, bird, synapsid, tetrapod, arthropod). o.haze tints it.
 */
export function animal(g, key, o) {
  const m = g.meta(key);
  const length = o.length ?? ((m.realLengthM || 1) * (o.ppm || 100));
  const land = LAND.has(m.kind);
  const facing = o.facing || m.facing || 'right';
  if (land && o.shadow !== false && (o.alpha ?? 1) > 0.05) shadow(g, o.x, o.y, length * 0.62 * (o.shadowScale ?? 1), 0.38 * (o.alpha ?? 1) * (1 - (o.silhouette || 0) * 0.4));
  const opt = { ...o, length, facing };
  delete opt.ppm; delete opt.haze; delete opt.shadow; delete opt.shadowScale; delete opt.hazeTint;
  if (o.haze) {
    opt.tint = o.hazeTint || '#a9c0c8';
    opt.alpha = (o.alpha ?? 1) * (1 - 0.18 * o.haze);
  }
  return puppet(g, key, opt);
}

/** Image-space point (u,v 0..1) -> screen, for callout targets (pose from puppet/animal). */
export function anchor(pose, meta, u, v, flip = false) {
  return { x: pose.x + (u - 0.5) * pose.w * (flip ? -1 : 1), y: pose.y + (v - (meta.ground ?? 1)) * pose.h };
}

// ---------------------------------------------------------------------------------------
// sea floor props (Devonian)
// ---------------------------------------------------------------------------------------

/** Sea lily: segmented stalk + feathery crown (baked). */
export function crinoid(c, x, y, h, color, seed = 'crin') {
  const r = rng(seed + ':' + Math.round(x));
  const lean = (r() - 0.5) * h * 0.3;
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = mixColor(color, '#000000', 0.25);
  c.lineWidth = Math.max(3, h * 0.035);
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + lean * 0.2, y - h * 0.5, x + lean, y - h);
  c.stroke();
  c.strokeStyle = rgba('#ffffff', 0.25);
  c.lineWidth = 1.6;
  for (let k = 1; k < 9; k++) {
    const u = k / 9;
    const px = lerp(x, x + lean, u * u * 0.7 + u * 0.3), py = y - h * u;
    c.beginPath(); c.moveTo(px - 5, py); c.lineTo(px + 5, py); c.stroke();
  }
  const cx = x + lean, cy = y - h;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i / 8 - 0.5) * 2.3;
    const L = h * (0.26 + 0.06 * r());
    const ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L * 0.9;
    c.strokeStyle = color;
    c.lineWidth = Math.max(2, h * 0.02);
    c.beginPath();
    c.moveTo(cx, cy);
    c.quadraticCurveTo(cx + Math.cos(a) * L * 0.7, cy + Math.sin(a) * L * 0.9 - L * 0.2, ex, ey);
    c.stroke();
    c.lineWidth = Math.max(1, h * 0.008);
    for (let k = 1; k <= 5; k++) {
      const u = k / 6, px = lerp(cx, ex, u), py = lerp(cy, ey, u) - L * 0.1 * Math.sin(u * Math.PI);
      c.beginPath();
      c.moveTo(px, py); c.lineTo(px + Math.cos(a + 1.1) * L * 0.18, py + Math.sin(a + 1.1) * L * 0.18);
      c.moveTo(px, py); c.lineTo(px + Math.cos(a - 1.1) * L * 0.18, py + Math.sin(a - 1.1) * L * 0.18);
      c.stroke();
    }
  }
  c.restore();
}

/** Horn coral: curved cone with ridges and a dark cup (baked). */
export function hornCoral(c, x, y, h, color) {
  c.save();
  const w = h * 0.42;
  const gr = c.createLinearGradient(x - w, 0, x + w, 0);
  gr.addColorStop(0, mixColor(color, '#ffffff', 0.3));
  gr.addColorStop(1, mixColor(color, '#000000', 0.35));
  c.fillStyle = gr;
  c.beginPath();
  c.moveTo(x - w * 0.12, y);
  c.quadraticCurveTo(x - w * 0.4, y - h * 0.5, x - w * 0.55, y - h);
  c.lineTo(x + w * 0.55, y - h * 0.95);
  c.quadraticCurveTo(x + w * 0.5, y - h * 0.45, x + w * 0.12, y);
  c.closePath();
  c.fill();
  c.strokeStyle = rgba(mixColor(color, '#000000', 0.5), 0.45);
  c.lineWidth = 2;
  for (let k = 1; k < 6; k++) {
    const yy = y - (h * k) / 6.3;
    c.beginPath(); c.moveTo(x - w * (0.12 + 0.07 * k), yy + 4); c.quadraticCurveTo(x, yy + 12, x + w * (0.12 + 0.07 * k), yy + 3); c.stroke();
  }
  c.fillStyle = '#5a2a3a';
  c.beginPath(); c.ellipse(x, y - h * 0.97, w * 0.55, w * 0.16, 0, 0, TAU); c.fill();
  c.fillStyle = rgba('#ffffff', 0.18);
  c.beginPath(); c.ellipse(x, y - h * 0.97, w * 0.38, w * 0.08, 0, 0, TAU); c.fill();
  c.restore();
}

/** Vase sponge (baked). */
export function sponge(c, x, y, h, color) {
  c.save();
  const w = h * 0.55;
  const gr = c.createLinearGradient(x - w, 0, x + w, 0);
  gr.addColorStop(0, mixColor(color, '#ffffff', 0.25));
  gr.addColorStop(1, mixColor(color, '#000000', 0.35));
  c.fillStyle = gr;
  c.beginPath();
  c.moveTo(x - w * 0.25, y);
  c.quadraticCurveTo(x - w * 0.7, y - h * 0.5, x - w * 0.5, y - h);
  c.lineTo(x + w * 0.5, y - h);
  c.quadraticCurveTo(x + w * 0.7, y - h * 0.5, x + w * 0.25, y);
  c.closePath();
  c.fill();
  c.fillStyle = rgba('#07202e', 0.7);
  c.beginPath(); c.ellipse(x, y - h, w * 0.5, w * 0.12, 0, 0, TAU); c.fill();
  c.restore();
}

/** Devonian sea floor (baked): far ridges, reef towers, sand, crinoids, horn corals, sponges. */
export function devonianBed(g, key = 'dev-bed', lift = 0) {
  return bake(g, key + lift, 600, 520, (c) => {
    c.translate(0, -lift);
    const bt = 1130 + lift;
    const r = rng('devbed');
    ridge(c, key + 'far', { base: 820, amp: 120, color: '#1d6a92', fade: '#165a82', freq: 0.45, bottom: bt });
    for (let i = 0; i < 8; i++) {
      const x = r() * W, w = 110 + r() * 160, h = 60 + r() * 130;
      c.fillStyle = rgba('#164f74', 0.5);
      c.beginPath();
      c.moveTo(x - w / 2, 870);
      c.quadraticCurveTo(x - w * 0.3, 870 - h, x, 870 - h * 0.9);
      c.quadraticCurveTo(x + w * 0.35, 870 - h * 1.1, x + w / 2, 870);
      c.closePath();
      c.fill();
    }
    ridge(c, key + 'mid', { base: 920, amp: 60, color: '#2f7a92', fade: '#256078', freq: 0.8, bottom: bt });
    for (let i = 0; i < 14; i++) crinoid(c, r() * W, 935 + r() * 30, 70 + r() * 50, ['#b45c8a', '#8e6cc4', '#d98a6a'][i % 3], 'cm' + i);
    ridge(c, key + 'near', { base: 1000, amp: 55, color: '#c9b682', fade: '#7a7458', freq: 0.9, bottom: bt });
    c.strokeStyle = 'rgba(90,70,40,0.25)';
    c.lineWidth = 3;
    for (let i = 0; i < 40; i++) {
      const x = r() * W, y = 1010 + r() * 100, l = 60 + r() * 120;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 8, x + l, y); c.stroke();
    }
    const cols = ['#d9728a', '#e8a35a', '#9a78d0', '#d8c050', '#e0705a'];
    for (let i = 0; i < 10; i++) crinoid(c, r() * W, 1020 + r() * 50, 110 + r() * 90, cols[i % 5], 'cn' + i);
    for (let i = 0; i < 9; i++) hornCoral(c, r() * W, 1040 + r() * 40, 60 + r() * 60, cols[(i + 1) % 5]);
    for (let i = 0; i < 6; i++) sponge(c, r() * W, 1040 + r() * 40, 60 + r() * 50, cols[(i + 3) % 5]);
    for (let i = 0; i < 6; i++) branchCoral(c, r() * W, 1010 + r() * 60, 80 + r() * 70, cols[i % 5], r);
    for (let i = 0; i < 5; i++) brainCoral(c, r() * W, 1050 + r() * 40, 40 + r() * 40, cols[(i + 2) % 5]);
    for (let i = 0; i < 5; i++) rock(c, r() * W, 1090, 140 + r() * 120, 60 + r() * 50, '#3c5a66', 'dr' + i);
  });
}

// ---------------------------------------------------------------------------------------
// plants
// ---------------------------------------------------------------------------------------

/** Moss cushion: lumpy mat of overlapping blobs (baked or live). */
export function mossMat(c, x, y, w, h, color = '#4f8a3c', seed = 'moss') {
  const r = rng(seed + ':' + Math.round(x));
  c.save();
  for (let i = 0; i < 22; i++) {
    const px = x + (r() - 0.5) * w, py = y - r() * h * 0.7, rad = h * (0.35 + r() * 0.45);
    c.fillStyle = rgba(r() < 0.5 ? color : mixColor(color, '#c8e070', 0.4), 0.55 + r() * 0.4);
    c.beginPath();
    c.ellipse(px, py, rad * 1.5, rad, 0, Math.PI, TAU);
    c.fill();
  }
  c.restore();
}

/** Cooksonia-like early plant: leafless forked stems with round tips (baked or live). */
export function cooksonia(c, x, y, h, o = {}) {
  const { color = '#6fa046', tip = '#d6c24a', seed = 'cook', sway = 0 } = o;
  const r = rng(seed + ':' + Math.round(x * 3));
  c.save();
  c.lineCap = 'round';
  const grow = (px, py, len, ang, depth) => {
    const nx = px + Math.cos(ang + sway * 0.3) * len, ny = py + Math.sin(ang + sway * 0.3) * len;
    c.strokeStyle = color;
    c.lineWidth = Math.max(1.6, h * 0.035 * (1 - depth * 0.22));
    c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke();
    if (depth >= 2) {
      c.fillStyle = tip;
      c.beginPath(); c.ellipse(nx, ny, h * 0.034, h * 0.045, ang + Math.PI / 2, 0, TAU); c.fill();
      return;
    }
    grow(nx, ny, len * 0.72, ang - 0.42 - r() * 0.2, depth + 1);
    grow(nx, ny, len * 0.72, ang + 0.42 + r() * 0.2, depth + 1);
  };
  grow(x, y, h * 0.42, -Math.PI / 2 + (r() - 0.5) * 0.2, 0);
  c.restore();
}

/**
 * Giant club-moss ("scale tree") trunk with a diamond leaf-scar pattern (baked).
 * x = centre, baseY..topY = vertical span, wBase = width at the base. Root flare at the foot.
 */
export function lepiTrunk(c, x, baseY, topY, wBase, o = {}) {
  const { color = '#7a6844', dark = '#2f2616', light = '#a99464', seed = 'lepi', wTop = 0.46, haze = null, hazeA = 0 } = o;
  const r = rng(seed + ':' + Math.round(x));
  const hgt = baseY - topY;
  const wAt = (y) => wBase * (1 - (1 - wTop) * clamp((baseY - y) / hgt, 0, 1));
  const half = (y) => wAt(y) * 0.5 * (1 + 0.9 * Math.pow(Math.max(0, 1 - (baseY - y) / (hgt * 0.05)), 2));
  const N = 44;
  c.save();
  const gr = c.createLinearGradient(x - wBase * 0.6, 0, x + wBase * 0.6, 0);
  gr.addColorStop(0, mixColor(color, '#000000', 0.2));
  gr.addColorStop(0.3, light);
  gr.addColorStop(0.62, color);
  gr.addColorStop(1, dark);
  c.fillStyle = gr;
  c.beginPath();
  for (let i = 0; i <= N; i++) { const y = lerp(baseY, topY, i / N); c.lineTo(x - half(y), y); }
  for (let i = N; i >= 0; i--) { const y = lerp(baseY, topY, i / N); c.lineTo(x + half(y), y); }
  c.closePath();
  c.fill();
  c.clip();
  // diamond scars, staggered rows, foreshortened toward the edges (cylinder look)
  const cols = 5;
  let row = 0;
  for (let y = baseY - 20; y > topY; row++) {
    const wy = wAt(y);
    const sp = Math.max(10, wy * 0.27);
    for (let j = 0; j < cols; j++) {
      const phi = ((j + 0.5 * (row % 2)) / cols) * Math.PI - Math.PI / 2 + 0.14;
      const cs = Math.cos(phi);
      if (cs < 0.16) continue;
      const px = x + Math.sin(phi) * wy * 0.5 * 0.94;
      const dw = cs * wy * 0.215, dh = sp * 0.62;
      const shade = 0.5 + 0.35 * Math.sin(phi);
      c.fillStyle = rgba(dark, 0.4 + 0.3 * shade);
      c.beginPath();
      c.moveTo(px, y - dh); c.lineTo(px + dw, y); c.lineTo(px, y + dh); c.lineTo(px - dw, y);
      c.closePath();
      c.fill();
      c.fillStyle = rgba(light, 0.3 * (1 - shade * 0.6));
      c.beginPath();
      c.moveTo(px, y - dh * 0.7); c.lineTo(px + dw * 0.55, y - dh * 0.1); c.lineTo(px - dw * 0.2, y - dh * 0.05); c.closePath();
      c.fill();
    }
    y -= sp * 0.62 + r() * 1.5;
  }
  c.fillStyle = 'rgba(10,6,2,0.28)';
  c.fillRect(x + wBase * 0.1, topY, wBase, hgt);
  if (haze && hazeA > 0) { c.fillStyle = rgba(haze, hazeA); c.fillRect(x - wBase, topY, wBase * 2, hgt + 30); }
  c.restore();
}

/** Forked crown of a scale tree: dichotomous branches ending in bottle-brush tufts (baked). */
export function lepiCrown(c, x, y, size, o = {}) {
  const { color = '#6b5a3a', leaf = '#3f7a3c', leaf2 = '#6aa04a', seed = 'crown', depth = 4 } = o;
  const r = rng(seed + ':' + Math.round(x));
  c.save();
  c.lineCap = 'round';
  const grow = (px, py, len, ang, d) => {
    const nx = px + Math.cos(ang) * len, ny = py + Math.sin(ang) * len;
    c.strokeStyle = color;
    c.lineWidth = Math.max(3, size * 0.06 * Math.pow(0.66, d));
    c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke();
    if (d >= depth) {
      const n = 16;
      for (let i = 0; i < n; i++) {
        const a = ang + (i / (n - 1) - 0.5) * 2.5;
        const L = size * (0.22 + 0.1 * r());
        c.strokeStyle = r() < 0.4 ? leaf2 : leaf;
        c.lineWidth = Math.max(1.4, size * 0.011);
        c.beginPath(); c.moveTo(nx, ny); c.quadraticCurveTo(nx + Math.cos(a) * L * 0.6, ny + Math.sin(a) * L * 0.6 + L * 0.05, nx + Math.cos(a) * L, ny + Math.sin(a) * L + L * 0.18); c.stroke();
      }
      return;
    }
    const spread = 0.5 + r() * 0.25;
    grow(nx, ny, len * 0.74, ang - spread, d + 1);
    grow(nx, ny, len * 0.74, ang + spread, d + 1);
  };
  grow(x, y, size * 0.4, -Math.PI / 2 + (r() - 0.5) * 0.15, 0);
  c.restore();
}

// ---------------------------------------------------------------------------------------
// small animals (vector)
// ---------------------------------------------------------------------------------------

/** Millipede (vector, side view, head at +x before dir flip). t drives the leg ripple. */
export function millipede(g, x, y, len, t, o = {}) {
  const { dir = 1, color = '#8a4a2a', belly = '#d49a64', legc = '#3a2012', segs = 18, alpha = 1, spd = 7 } = o;
  if (alpha <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.scale(dir, 1);
  const sp = len / segs, rad = len * 0.05;
  c.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < segs; i++) {
      const px = (i - segs / 2) * sp;
      const py = -rad * 1.3 - Math.sin(t * 2 - i * 0.45) * rad * 0.18;
      if (pass === 0) {
        const ph = t * spd - i * 0.55;
        c.strokeStyle = legc;
        c.lineWidth = Math.max(1.5, rad * 0.22);
        for (const s of [-1, 1]) {
          const lx = px + s * sp * 0.2 + Math.sin(ph + (s > 0 ? 1.6 : 0)) * sp * 0.55;
          c.beginPath(); c.moveTo(px + s * sp * 0.1, py + rad * 0.6); c.lineTo(lx, py + rad * 1.55 + Math.max(0, Math.cos(ph)) * rad * 0.1); c.stroke();
        }
      } else {
        const gr = c.createLinearGradient(0, py - rad, 0, py + rad);
        gr.addColorStop(0, mixColor(color, '#ffffff', 0.2));
        gr.addColorStop(0.6, color);
        gr.addColorStop(1, belly);
        c.fillStyle = gr;
        c.beginPath(); c.ellipse(px, py, sp * 0.68, rad, 0, 0, TAU); c.fill();
        c.strokeStyle = rgba('#000000', 0.25);
        c.lineWidth = 1.4;
        c.beginPath(); c.ellipse(px, py, sp * 0.68, rad, 0, 0, TAU); c.stroke();
      }
    }
  }
  const hx = (segs / 2) * sp + sp * 0.2, hy = -rad * 1.3;
  c.fillStyle = mixColor(color, '#000000', 0.2);
  c.beginPath(); c.ellipse(hx, hy, rad * 0.95, rad * 0.85, 0, 0, TAU); c.fill();
  c.fillStyle = '#fff';
  c.beginPath(); c.arc(hx + rad * 0.35, hy - rad * 0.2, rad * 0.22, 0, TAU); c.fill();
  c.fillStyle = '#111';
  c.beginPath(); c.arc(hx + rad * 0.42, hy - rad * 0.2, rad * 0.11, 0, TAU); c.fill();
  c.strokeStyle = legc;
  c.lineWidth = 2;
  c.beginPath(); c.moveTo(hx + rad * 0.7, hy - rad * 0.5); c.quadraticCurveTo(hx + rad * 1.8, hy - rad * 1.4 + Math.sin(t * 4) * 3, hx + rad * 2.4, hy - rad * 0.8); c.stroke();
  c.restore();
}

/** Tiny early land insect (springtail / silverfish look), head at +x. */
export function bug(g, x, y, s, t, o = {}) {
  const { dir = 1, color = '#9a8a5a', alpha = 1 } = o;
  if (alpha <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.scale(dir * s, s);
  c.strokeStyle = '#2a2014';
  c.lineWidth = 1.3;
  c.lineCap = 'round';
  for (let i = 0; i < 3; i++) for (const sd of [0, 1]) {
    const ph = t * 9 + i * 1.7 + sd * Math.PI;
    c.beginPath(); c.moveTo(-4 + i * 6, -3); c.lineTo(-6 + i * 6 + Math.sin(ph) * 3, 3); c.stroke();
  }
  c.fillStyle = color;
  c.beginPath(); c.ellipse(0, -5, 15, 5.5, 0, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(14, -5.5, 5, 4, 0, 0, TAU); c.fill();
  c.strokeStyle = color;
  c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(-14, -5); c.lineTo(-24, -7 + Math.sin(t * 5) * 1.5); c.moveTo(-14, -4); c.lineTo(-23, -2 + Math.cos(t * 5) * 1.5); c.stroke();
  c.beginPath(); c.moveTo(17, -8); c.quadraticCurveTo(24, -14, 29, -11); c.stroke();
  c.fillStyle = '#111';
  c.beginPath(); c.arc(16, -6.6, 1.1, 0, TAU); c.fill();
  c.restore();
}

// ---- copied from c05 (groundBase) ----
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

// ---- copied from c05 (mesa, volcano) ----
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
