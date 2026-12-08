/**
 * js/fx3d/labels.js — 2D overlay helpers for 3D scenes: chips, chips pinned to 3D points, a framed
 * photo card on the overlay, dark dips between sets, dust motes (iteration-6 kit).
 *
 * Role:      everything a 3D scene draws in its 2D `render(g, b, t, S)` on top of the WebGL frame.
 *            Text is drawn on the 2D canvas (crisp, Vietnamese diacritics), never into 3D textures,
 *            except the caption of a 3D photo card (./photo.js). chip/pin/dip/motes/photoCard are the
 *            c09 pilot helpers unchanged (chip + photoCard originally copied from scenes/c11/_lib.js).
 * Inputs:    g (2D render API, js/core/stage.js); g.three (= T during a live 3D frame, null on recap
 *            beats and without WebGL — every helper tolerates null); logical 1920x1080 px.
 * Outputs:   drawings on g.ctx; chip/photoCard return their rect {x, y, w, h} (or null).
 * API:       chip(g, text, x, y, {size=34, color, bg, border='#ffb347', alpha=1, align='center'|'left'|
 *              'right', icon=''}) -> rect
 *            pin(g, text, wpos {x,y,z}|Object3D, dy, {dx=0, maxY=820, line, alpha, ...chip opts})
 *              chip dy px above the projected point with a leader line + dot; clamped to x 160..1760,
 *              y 150..maxY (subtitle band stays clear, AGENTS rule 29); nothing when off-screen/no 3D
 *            pinXY(g, wpos) -> {x, y, visible} | null   projected point for custom overlays
 *            photoCard(g, key, x, y, w, {crop, rot, alpha, caption, pad=14, border}) — framed real photo
 *              on the overlay (key declared in scene.images)
 *            dip(g, a, color='#05060c')  full-frame dark fade for cuts between 3D sets (a 0..1)
 *            motes(g, seed, color, count=60, alpha=0.45)  light dust over the frame (quality-thinned)
 * Invariants: pure in (b, t) like any render; ctx state restored; labels at y <= ~850.
 * Failure:   a missing image draws an empty frame (photoCard); pin/pinXY without g.three do nothing.
 */
import { TAU, FONT, clamp } from './util.js';

function rr(c, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + q, y);
  c.arcTo(x + w, y, x + w, y + h, q);
  c.arcTo(x + w, y + h, x, y + h, q);
  c.arcTo(x, y + h, x, y, q);
  c.arcTo(x, y, x + w, y, q);
  c.closePath();
}

/** Soft rounded label chip drawn on canvas (copied from scenes/c11/_lib.js). */
export function chip(g, text, x, y, o = {}) {
  const { size = 34, color = '#fff', bg = 'rgba(8,12,24,0.82)', border = '#ffb347', alpha = 1, align = 'center', icon = '' } = o;
  if (alpha <= 0) return null;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.font = `700 ${size}px ${FONT}`;
  const label = (icon ? icon + ' ' : '') + text;
  const w = ctx.measureText(label).width + size * 1.1;
  const h = size * 1.55;
  const bx = align === 'center' ? x - w / 2 : align === 'left' ? x : x - w;
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.globalAlpha = clamp(alpha, 0, 1);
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

/**
 * Framed "real photo" card on the 2D overlay (copied from scenes/c11/_lib.js photoCard, rule 22).
 * g.img(key) must be declared in the scene's `images`; a missing image draws an empty frame.
 * Returns the card rect {x, y, w, h} or null when alpha <= 0.
 */
export function photoCard(g, key, x, y, w, o = {}) {
  const { crop = [0, 0, 1, 1], rot = 0, alpha = 1, caption = '', pad = 14, border = '#f2ead8' } = o;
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
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10;
  ctx.fillStyle = border;
  rr(ctx, -w / 2, -h / 2, w, h, 12);
  ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.save();
  rr(ctx, -w / 2 + pad, -h / 2 + pad, inW, inH, 4);
  ctx.clip();
  try { ctx.drawImage(img, sx, sy, sw, sh, -w / 2 + pad, -h / 2 + pad, inW, inH); } catch (_) { /* image missing */ }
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

/** Projected logical-px point of a world position / Object3D (null without live 3D). */
export function pinXY(g, wpos) {
  if (!g.three) return null;
  return g.three.project(wpos);
}

/** Chip pinned to a 3D point (leader line from the chip down to the point). */
export function pin(g, text, wpos, dy, o = {}) {
  if (!g.three || (o.alpha ?? 1) <= 0) return;
  const p = g.three.project(wpos);
  // off-screen targets draw no chip (a chip clamped to the edge would point at nothing)
  if (!p.visible || p.x < -40 || p.x > 1960 || p.y < -40 || p.y > 1120) return;
  const x = clamp(p.x + (o.dx || 0), 160, 1760);
  const y = clamp(p.y - dy, 150, o.maxY ?? 820);
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(o.alpha ?? 1, 0, 1);
  ctx.strokeStyle = o.line || 'rgba(255,226,168,0.75)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x, y + 22); ctx.lineTo(p.x, p.y - 6); ctx.stroke();
  ctx.fillStyle = o.line || 'rgba(255,226,168,0.9)';
  ctx.beginPath(); ctx.arc(p.x, p.y - 4, 5, 0, TAU); ctx.fill();
  ctx.restore();
  chip(g, text, x, y, o);
}

/** Full-frame dark dip (for cuts between 3D sets): a = 0..1. */
export function dip(g, a, color = '#05060c') {
  if (a <= 0) return;
  g.ctx.save();
  g.ctx.globalAlpha = clamp(a, 0, 1);
  g.ctx.fillStyle = color;
  g.ctx.fillRect(-20, -20, 1960, 1120);
  g.ctx.restore();
}

/** Light dust motes on the overlay (thinned by quality). */
export function motes(g, seed, color = '#ffe2b0', count = 60, alpha = 0.45) {
  g.fx.particles({
    seed, count: Math.round(count * g.quality), t: g.time, origin: { x: 960, y: 480 }, originSpread: 1000,
    speed: [3, 12], life: [5, 9], size: [1, 2.4], colors: [color], loop: true, shape: 'glow', fade: 'inout', alpha,
  });
}
