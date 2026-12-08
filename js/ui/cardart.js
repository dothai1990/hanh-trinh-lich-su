/**
 * js/ui/cardart.js — drawing for collectible cards: the visual and the size comparison
 *                    (iteration-3 design §2).
 *
 * Role:      render a card's picture on a canvas, either from a cut-out/photo asset
 *            (visual.type 'image') or from a frame of a scene (visual.type 'scene', like the
 *            chapter thumbnails), and draw the auto size comparison against a 1,2 m child
 *            (+ a 12 m school bus when lengthM > 6, + a wingspan bar when size.wingspanM, + a magnified inset when lengthM < 0,3 m).
 * Inputs:    prepareVisual(card) -> Promise<vis> where vis = {kind:'image'|'scene', bundle,
 *              k, t, creature:boolean, error?}; never rejects (error -> vis.error, placeholder)
 *            drawVisual(canvas, vis, {t=0, silhouette=false, live=false}) — one frame; the
 *              canvas backing size decides the resolution (logical frame 1920×1080).
 *              live=true animates: creatures breathe/sway with g.creature, scene visuals
 *              play a 5 s window from their t then fade and loop.
 *            freeVisual(vis) — drops baked scene layers (memory; chapter-thumbnail rule) and
 *            disposes the offscreen WebGL host of a 3D scene visual (iteration 5: prepareVisual
 *            creates one for mode '3d' scenes; drawVisual composites it).
 *            drawSize(canvas, card, vis) -> boolean (false = nothing to compare)
 *            fmtNum(x) / fmtMass(kg) — Vietnamese number formatting (1,2 · 8.500 · 8,5 tấn)
 * Invariants: scene frames reuse loader/stage (same pixels as the scene at (beat, t));
 *            the visual of an image card is fitted inside the frame with a margin and
 *            never cropped. All drawing is local to the given canvas.
 * Failure:   a missing asset/scene draws a placeholder ("?" silhouette); errors are logged
 *            and kept in vis.error (check mode reports them separately).
 */
import { loadSceneImages } from '../core/assets.js';
import { loadScene } from '../core/loader.js';
import { makeG, drawFrame, ensureInit } from '../core/stage.js';
import { createThree, is3d } from '../core/three3d.js';

const CREATURE_KINDS = new Set(['dinosaur', 'pterosaur', 'marine', 'bird', 'mammal', 'fish', 'tetrapod', 'synapsid', 'insect', 'arthropod', 'chordate']);

export const fmtNum = (x) => {
  const n = Number(x);
  if (!Number.isFinite(n)) return '';
  const r = Math.round(n * 100) / 100;
  const [i, d] = String(r).split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d ? ',' + d : '');
};
export const fmtMass = (kg) => {
  const n = Number(kg);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n >= 1000) return `${fmtNum(Math.round(n / 100) / 10)} tấn`;
  if (n < 1) return `${fmtNum(Math.round(n * 1000))} g`;
  return `${fmtNum(n)} kg`;
};

export async function prepareVisual(card) {
  const v = card.visual || {};
  if (v.type === 'scene') {
    try {
      const bundle = await loadScene(v.scene);
      const k = bundle.beats.findIndex((b) => b.id === v.beat);
      if (is3d(bundle)) bundle.three = await createThree(bundle, { width: 960, height: 540 }); // freed by freeVisual
      return { kind: 'scene', bundle, k: k < 0 ? -1 : k, t: Number(v.t) || 1, error: k < 0 ? `beat '${v.beat}' not in ${v.scene}` : null };
    } catch (e) {
      return { kind: 'image', ...(await imageVisual('?', card.id)), error: String(e.message || e) };
    }
  }
  return { kind: 'image', ...(await imageVisual(v.asset, card.id)) };
}

async function imageVisual(asset, id) {
  const r = await loadSceneImages({ card: asset || 'missing/missing' });
  const meta = r.metas.card;
  const bundle = { id: 'card-' + id, images: r.images, metas: r.metas, layers: new Map(), beats: [], mod: { render() {} } };
  return {
    bundle, meta,
    creature: !meta.placeholder && CREATURE_KINDS.has(meta.kind),
    error: r.errors[0] || null,
  };
}

export function freeVisual(vis) {
  try { vis?.bundle?.layers?.clear(); } catch (_) { /* */ }
  try { if (vis?.bundle?.three) { vis.bundle.three.dispose(); vis.bundle.three = null; } } catch (_) { /* */ }
}

function backdrop(ctx, chapter) {
  const warm = chapter === 'c05' || chapter === '_demo';
  const g = ctx.createRadialGradient(960, 600, 80, 960, 600, 1150);
  g.addColorStop(0, warm ? '#4a3a24' : '#1d2350');
  g.addColorStop(0.6, warm ? '#21190f' : '#0c0f26');
  g.addColorStop(1, '#05060c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1920, 1080);
}

/** Draw one frame of the visual. Returns nothing; never throws. */
export function drawVisual(canvas, vis, { t = 0, silhouette = false, chapter = '' } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx || !vis) return;
  const scale = canvas.width / 1920;
  try {
    if (vis.kind === 'scene') {
      if (!vis.g || vis.g.ctx !== ctx) { vis.g = makeG(ctx, vis.bundle, scale, { thumb: canvas.width < 900 }); ensureInit(vis.bundle, vis.g); }
      vis.g.scale = scale;
      const loopT = t % 5;
      drawFrame(vis.g, vis.bundle, vis.k, vis.t + loopT, { composite: true });
      const fade = loopT > 4.6 ? (loopT - 4.6) / 0.4 : loopT < 0.3 && t > 1 ? 1 - loopT / 0.3 : 0;
      if (fade > 0 || silhouette) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = silhouette ? 'rgba(4,6,14,0.93)' : `rgba(0,0,0,${fade})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }
    if (!vis.g || vis.g.ctx !== ctx) vis.g = makeG(ctx, vis.bundle, scale);
    const g = vis.g;
    g.scale = scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    backdrop(ctx, chapter);
    const m = vis.meta || { w: 400, h: 260 };
    const iw = m.w || 400, ih = m.h || 260, ar = iw / ih;
    const boxW = 1560, boxH = 820;
    const w = Math.min(boxW, boxH * ar), h = w / ar;
    if (vis.creature) {
      // g.creature anchors at meta.ground (flyers/swimmers: mid-body), so centre the image box
      const ground = Number.isFinite(m.ground) ? m.ground : 1;
      const footY = 540 - h / 2 + h * ground;
      if (ground > 0.85 && !['marine', 'pterosaur'].includes(m.kind)) { // soft ground shadow for walkers
        ctx.save();
        ctx.globalAlpha = silhouette ? 0.25 : 0.45;
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.ellipse(960, 540 + h / 2 + 6, w * 0.42, 22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      g.creature('card', {
        x: 960, y: footY, height: h, t,
        breathe: 0.012, tail: m.tail ? { amp: 0.03, hz: 0.5 } : undefined,
        silhouette: silhouette ? 1 : 0, silhouetteColor: '#0a0d1a',
      });
    } else {
      const im = vis.bundle.images.card;
      const z = 1 + 0.02 * Math.sin(t * 0.4);
      ctx.save();
      ctx.translate(960, 540);
      ctx.scale(z, z);
      if (silhouette) ctx.globalAlpha = 0.12;
      ctx.drawImage(im, -w / 2, -h / 2, w, h);
      ctx.restore();
      if (silhouette) { ctx.fillStyle = 'rgba(4,6,14,0.6)'; ctx.fillRect(0, 0, 1920, 1080); }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  } catch (e) {
    vis.error = vis.error || String(e.message || e);
    console.warn('card visual', e);
  }
}

// ---- size comparison ------------------------------------------------------------------
function child(ctx, x, ground, px) {
  const H = 1.2 * px, head = H * 0.13;
  ctx.save();
  ctx.fillStyle = '#7fd6ff';
  ctx.beginPath(); ctx.arc(x, ground - H + head, head, 0, Math.PI * 2); ctx.fill();
  const bw = H * 0.26, top = ground - H + head * 2.1;
  ctx.beginPath(); ctx.roundRect(x - bw / 2, top, bw, H * 0.42, bw * 0.3); ctx.fill();
  const lw = bw * 0.36;
  ctx.fillRect(x - bw / 2 + lw * 0.15, top + H * 0.36, lw, ground - top - H * 0.36);
  ctx.fillRect(x + bw / 2 - lw * 1.15, top + H * 0.36, lw, ground - top - H * 0.36);
  ctx.lineWidth = Math.max(2, lw * 0.7); ctx.strokeStyle = '#7fd6ff'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - bw / 2, top + H * 0.08); ctx.lineTo(x - bw * 0.95, top + H * 0.3);
  ctx.moveTo(x + bw / 2, top + H * 0.08); ctx.lineTo(x + bw * 0.95, top - H * 0.05); ctx.stroke();
  ctx.restore();
}

function bus(ctx, x, ground, px) {
  const L = 12 * px, H = 3.2 * px, y = ground - H;
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#f2c230';
  ctx.beginPath(); ctx.roundRect(x, y, L, H * 0.86, H * 0.12); ctx.fill();
  ctx.fillStyle = 'rgba(30, 50, 80, 0.85)';
  const n = 7, ww = (L * 0.8) / n;
  for (let i = 0; i < n; i++) ctx.fillRect(x + L * 0.04 + i * (ww + L * 0.16 / n * 0.7), y + H * 0.14, ww * 0.82, H * 0.3);
  ctx.fillStyle = '#222';
  for (const f of [0.18, 0.8]) { ctx.beginPath(); ctx.arc(x + L * f, ground - H * 0.12, H * 0.13, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function label(ctx, text, x, y, color = '#e8ecff', size = 30) {
  ctx.save();
  ctx.font = `700 ${size}px "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = color;
  const half = ctx.measureText(text).width / 2;
  ctx.fillText(text, Math.max(12 + half, Math.min(1600 - 12 - half, x)), y); // keep inside the 1600 px frame
  ctx.restore();
}

/** Size comparison on `canvas` (logical 1600×600). false when the card has no length/wingspan. */
export function drawSize(canvas, card, vis) {
  const s = card.size || {};
  const L = Number(s.lengthM) || 0, WS = Number(s.wingspanM) || 0, HT = Number(s.heightM) || 0;
  if (!(L > 0 || WS > 0)) return false;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const LW = 1600, LH = 600, sc = canvas.width / LW;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(sc, 0, 0, sc, 0, 0);
  const showBus = L > 6;
  const span = Math.max(L, WS);
  const meta = vis?.meta, im = vis?.bundle?.images?.card;
  const ar = meta && meta.w && meta.h && !meta.placeholder ? meta.w / meta.h : 2.5;
  const animalH = WS > 0 ? Math.max(HT, (WS / ar)) : Math.max(HT, L / ar);
  const gap = 0.6;
  const widthM = 0.9 + gap + span + (showBus ? gap + 12 : 0);
  const heightM = Math.max(1.4, animalH * 1.1, showBus ? 3.4 : 0, WS > 0 ? animalH + 1.5 : 0);
  const px = Math.min((LW - 120) / widthM, (LH - 150) / heightM);
  const ground = LH - 90;
  const used = widthM * px, x0 = (LW - used) / 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(40, ground); ctx.lineTo(LW - 40, ground); ctx.stroke();
  // child
  const cx = x0 + 0.45 * px;
  child(ctx, cx, ground, px);
  label(ctx, 'Em: 1,2 m', cx, ground + 12, '#9fe2ff', 40);
  // animal
  const ax = x0 + (0.9 + gap) * px, aw = span * px;
  const ah = WS > 0 ? aw / ar : (L * px) / ar;
  const ay = WS > 0 ? ground - ah - Math.max(0.6 * px, 30) : ground - ah;
  if (im && !meta?.placeholder) {
    ctx.save();
    const flip = (meta?.facing || 'right') === 'left';
    ctx.translate(ax + aw / 2, ay + ah / 2);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(im, -aw / 2, -ah / 2, aw, ah);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 179, 71, 0.55)';
    ctx.fillRect(-aw / 2, -ah / 2, aw, ah);
    ctx.restore();
  } else {
    ctx.fillStyle = 'rgba(255, 179, 71, 0.75)';
    ctx.beginPath(); ctx.ellipse(ax + aw / 2, ground - ah / 2, aw / 2, ah / 2, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (WS <= 0 && L > 0 && L < 0.3) {
    // a speck next to the child: show it magnified in an inset (review m18, e.g. small_mammal 0,12 m)
    const iw = 380, ih = Math.min(iw / ar, 190), iwFit = ih * ar;
    const ix = LW - iwFit - 150, iy = 80, mag = Math.max(2, Math.round(iwFit / Math.max(aw, 1)));
    ctx.save();
    ctx.fillStyle = 'rgba(10,12,24,0.72)'; ctx.strokeStyle = '#ffd38a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(ix - 24, iy - 24, iwFit + 48, ih + 88, 20); ctx.fill(); ctx.stroke();
    if (im && !meta?.placeholder) {
      ctx.save();
      ctx.translate(ix + iwFit / 2, iy + ih / 2);
      if ((meta?.facing || 'right') === 'left') ctx.scale(-1, 1);
      ctx.drawImage(im, -iwFit / 2, -ih / 2, iwFit, ih);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(255, 179, 71, 0.55)';
      ctx.fillRect(-iwFit / 2, -ih / 2, iwFit, ih);
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(255, 179, 71, 0.75)';
      ctx.beginPath(); ctx.ellipse(ix + iwFit / 2, iy + ih / 2, iwFit / 2, ih / 2, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    label(ctx, `Phóng to khoảng ${mag} lần`, ix + iwFit / 2, iy + ih + 4, '#ffd38a', 30);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,211,138,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]);
    ctx.beginPath(); ctx.moveTo(ax + aw + 6, ground - ah / 2); ctx.lineTo(ix - 28, iy + ih / 2); ctx.stroke();
    ctx.restore();
  }
  if (WS > 0) {
    // wingspan bar under the flyer
    const by = ay + ah + 18;
    ctx.strokeStyle = '#ffd38a'; ctx.fillStyle = '#ffd38a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(ax, by); ctx.lineTo(ax + aw, by); ctx.stroke();
    for (const [x, d] of [[ax, 1], [ax + aw, -1]]) {
      ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x + d * 22, by - 12); ctx.lineTo(x + d * 22, by + 12); ctx.closePath(); ctx.fill();
    }
    label(ctx, `Sải cánh ${fmtNum(WS)} m`, ax + aw / 2, ground + 12, '#ffd38a', 42);
  } else {
    label(ctx, `Dài ${fmtNum(L)} m${HT ? ` · cao ${fmtNum(HT)} m` : ''}`, ax + aw / 2, ground + 12, '#ffd38a', 42);
  }
  if (showBus) {
    const bx = ax + aw + gap * px;
    bus(ctx, bx, ground, px);
    label(ctx, 'Xe buýt: 12 m', bx + 6 * px, ground + 12, '#ffe58a', 40);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return true;
}
