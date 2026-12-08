/**
 * js/fx/creature.js — cut-out puppet renderer (spec §3.6 g.creature).
 *
 * Role:      animate a transparent cut-out PNG (creature/person) without WebGL: the image
 *            is drawn in vertical strips; strips inside meta.tail / meta.head are offset and
 *            rotated along a sine / bend curve. Whole-body motion (breathe, bob, walk, flap)
 *            is an affine transform around the feet point.
 * Inputs:    creature(g, key, o) — key = scene image key; meta from g.meta(key) (spec §3.5).
 *   o.x, o.y        ground contact point (bottom-centre at meta.ground), logical px
 *   o.height|o.length  display height or length in px (default height 300)
 *   o.facing        'left'|'right' (mirrors when different from meta.facing)
 *   o.t             seconds (drives all loops; pass g.stepped(t, 12) for stop-motion)
 *   o.alpha (1), o.silhouette 0..1 (blend to flat dark, o.silhouetteColor '#0a0c12'),
 *   o.tint css colour (multiply; cached per colour), o.breathe amp (0.008), o.bob {amp px, hz},
 *   o.walk {hz=1.6, amp=10 px} bounce + tilt, o.tail {amp=0.06 (× image height), hz=0.8},
 *   o.head {lift 0..1 (upward bend, roar), shake 0..1 (jitter), hz=9},
 *   o.flap {p} (wing phase, cycles every 1.0) or {hz}, o.blur px.
 * Outputs:   draws on g.ctx; returns {x, y, scale, w, h, mouth:{x,y}} (logical px) so scenes
 *            can attach breath/roar particles at the mouth.
 * Invariants: deterministic in (key, o); ctx state restored; shared scratch canvases are
 *            used synchronously only.
 * Failure:   unknown key -> throws (from g.img, spec §3.2); missing meta fields fall back to
 *            sensible defaults (ground 1, facing 'right', no tail/head bending).
 */
import { makeCanvas } from '../core/canvas.js';
import { clamp } from '../core/anim.js';

const TAU = Math.PI * 2;
const tintCache = new WeakMap();
let scratch = null;

function tinted(img, color) {
  let m = tintCache.get(img);
  if (!m) { m = new Map(); tintCache.set(img, m); }
  let c = m.get(color);
  if (c) return c;
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(img, 0, 0);
  m.set(color, c);
  return c;
}

/** Joint/tip geometry of a normalised x-range: joint = end nearer the body centre. */
function seg(range, iw) {
  if (!Array.isArray(range) || range.length < 2) return null;
  const a = clamp(Math.min(range[0], range[1]), 0, 1) * iw, b = clamp(Math.max(range[0], range[1]), 0, 1) * iw;
  if (b - a < 2) return null;
  const mid = (a + b) / 2;
  const joint = Math.abs(a - iw / 2) < Math.abs(b - iw / 2) ? a : b;
  const tip = joint === a ? b : a;
  return { a, b, joint, tip, len: Math.abs(tip - joint), mid };
}

export function creature(g, key, o = {}) {
  const img = g.img(key);
  const m = g.meta(key) || {};
  const iw = img.naturalWidth || img.width || m.w || 1;
  const ih = img.naturalHeight || img.height || m.h || 1;
  const t = o.t || 0;
  const scale = o.height ? o.height / ih : o.length ? o.length / iw : 300 / ih;
  const flip = !!o.facing && o.facing !== (m.facing || 'right');
  const groundY = clamp(m.ground ?? 1, 0, 1) * ih;
  const anchorX = iw / 2;

  // ---- whole-body motion ------------------------------------------------
  let dy = 0, rot = 0, sx = 1, sy = 1;
  const br = o.breathe ?? 0.008;
  if (br) { const b = Math.sin(TAU * 0.3 * t); sy *= 1 + br * b; sx *= 1 - br * 0.4 * b; }
  if (o.bob) dy += (o.bob.amp ?? 6) * Math.sin(TAU * (o.bob.hz ?? 0.5) * t);
  if (o.walk) {
    const ph = TAU * (o.walk.hz ?? 1.6) * t, amp = o.walk.amp ?? 10;
    dy -= amp * Math.abs(Math.sin(ph));
    rot += amp * 0.0018 * Math.sin(ph);
  }
  if (o.flap) {
    const fp = o.flap.p ?? t * (o.flap.hz ?? 1.5);
    const c = Math.cos(TAU * fp);
    sy *= 0.58 + 0.42 * c;              // wings squash through the stroke
    dy += c * ih * scale * 0.05;        // body rises on the down-stroke
  }

  // ---- strip bending ----------------------------------------------------
  const tail = o.tail ? seg(m.tail, iw) : null;
  const head = o.head ? seg(m.head, iw) : null;
  const bend = (x) => {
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
  const deform = !!(tail || head);
  const sil = clamp(o.silhouette ?? 0, 0, 1);
  const src = o.tint ? tinted(img, o.tint) : img;
  const alpha = clamp(o.alpha ?? 1, 0, 1);

  const ctx = g.ctx;
  ctx.save();
  ctx.translate(o.x ?? g.W / 2, (o.y ?? g.H) + dy);
  if (rot) ctx.rotate(rot);
  ctx.scale((flip ? -1 : 1) * scale * sx, scale * sy);
  ctx.translate(-anchorX, -groundY);
  ctx.globalAlpha *= alpha;

  if (!deform && !sil && !o.blur) {
    if (alpha > 0) ctx.drawImage(src, 0, 0, iw, ih);
  } else if (alpha > 0) {
    // compose into a scratch canvas in image space, then draw it once
    const mx = Math.round(iw * 0.1), my = Math.round(ih * 0.5);
    const sw = iw + mx * 2, sh = ih + my * 2;
    if (!scratch) scratch = makeCanvas(sw, sh);
    if (scratch.width < sw || scratch.height < sh) { scratch.width = Math.max(scratch.width, sw); scratch.height = Math.max(scratch.height, sh); }
    const sc = scratch.getContext('2d');
    sc.setTransform(1, 0, 0, 1, 0, 0);
    sc.globalCompositeOperation = 'source-over';
    sc.globalAlpha = 1;
    sc.clearRect(0, 0, sw, sh);
    sc.translate(mx, my);
    if (!deform) sc.drawImage(src, 0, 0, iw, ih);
    else drawStrips(sc, src, iw, ih, [tail, head].filter(Boolean), bend);
    if (sil > 0) {
      sc.setTransform(1, 0, 0, 1, 0, 0);
      sc.globalCompositeOperation = 'source-atop';
      sc.globalAlpha = sil;
      sc.fillStyle = o.silhouetteColor || '#0a0c12';
      sc.fillRect(0, 0, sw, sh);
    }
    // canvas filters work in device pixels: convert logical px -> device px
    if (o.blur && g.caps?.filter !== false) ctx.filter = `blur(${Math.max(0, o.blur * (g.scale || 1)).toFixed(2)}px)`;
    ctx.drawImage(scratch, 0, 0, sw, sh, -mx, -my, sw, sh);
    ctx.filter = 'none';
  }
  ctx.restore();

  // ---- pose report ------------------------------------------------------
  const mouthN = Array.isArray(m.mouth) ? m.mouth : [m.facing === 'left' ? 0.03 : 0.97, 0.3];
  const lx = mouthN[0] * iw, ly = mouthN[1] * ih + bend(mouthN[0] * iw);
  let px = (lx - anchorX) * scale * sx * (flip ? -1 : 1), py = (ly - groundY) * scale * sy;
  const cr = Math.cos(rot), sr = Math.sin(rot);
  const ox = o.x ?? g.W / 2, oy = (o.y ?? g.H) + dy;
  return {
    x: ox, y: oy, scale, w: iw * scale, h: ih * scale,
    mouth: { x: ox + px * cr - py * sr, y: oy + px * sr + py * cr },
  };
}

function drawStrips(sc, src, iw, ih, segs, bend) {
  // ordered list of [x0,x1,split?] covering 0..iw
  const cuts = [];
  for (const s of segs.sort((p, q) => p.a - q.a)) cuts.push(s);
  let x = 0;
  const pieces = [];
  for (const s of cuts) {
    if (s.a > x) pieces.push([x, s.a, false]);
    const n = Math.max(6, Math.round((s.b - Math.max(s.a, x)) / Math.max(8, iw / 48)));
    const a = Math.max(s.a, x);
    for (let i = 0; i < n; i++) pieces.push([a + ((s.b - a) * i) / n, a + ((s.b - a) * (i + 1)) / n, true]);
    x = Math.max(x, s.b);
  }
  if (x < iw) pieces.push([x, iw, false]);
  for (const [x0, x1, split] of pieces) {
    const w = x1 - x0;
    if (w <= 0) continue;
    const ov = split ? 0.9 : 0.5; // overlap hides seams
    const s0 = Math.max(0, x0 - ov), s1 = Math.min(iw, x1 + ov);
    if (!split) { sc.drawImage(src, s0, 0, s1 - s0, ih, s0, 0, s1 - s0, ih); continue; }
    const d0 = bend(x0), d1 = bend(x1);
    const ang = Math.atan2(d1 - d0, w);
    sc.save();
    sc.translate((x0 + x1) / 2, ih / 2 + (d0 + d1) / 2);
    sc.rotate(ang);
    sc.drawImage(src, s0, 0, s1 - s0, ih, s0 - (x0 + x1) / 2, -ih / 2, s1 - s0, ih);
    sc.restore();
  }
}
