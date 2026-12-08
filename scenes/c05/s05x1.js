/**
 * scenes/c05/s05x1.js — c05s05x1 "Lông vũ có trước khi biết bay" (explore of c05s05, iteration 3).
 *
 * Role:      b1 1996 Liêu Ninh: a farmer splits a stone slab like a book, a fuzzy dinosaur outline inside, then
 *               Sinosauropteryx steps out (next to a 1 m ruler);
 *            b2 microscope zoom into fossil fuzz -> colour "pockets" -> paint splashes colour the animal
 *               (ginger body, striped tail); Microraptor gets a glossy black-with-rainbow sheen;
 *            b3 three jobs of feathers (warm jacket, peacock fan, nest cover), the Velociraptor forearm with quill knobs,
 *               a big fluffy Yutyrannus (9 m) next to a child.
 * Inputs:    scene contract (spec §3.1); images sino (c05/sinosauropteryx), raptor (c05/velociraptor), tyr (c05/tyrannosaurus);
 *            narration content/explore/c05.json (ids c05s05x1-b1..b3). Events are timed to the narration sentences
 *            (mp3 18.9 / 20.4 / 18.2 s); the animation clock keeps idling after `duration`.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic (g.rng seeds only); b < 0 (intro) shows beat 0 at t = 0; child-safe; <= ~600 prims/frame.
 * Failure:   missing image -> engine placeholder.
 */
import * as L from './_lib.js';
import * as X from './_explore_wp4.js';

const DUR = [11, 11, 11];
const HILL = { top: '#3d6aa0', mid: '#f0b27a', low: '#fde6b8', haze: '#f3d4a4', sun: '#fff3d0', far: '#b88e7a' };
const MORNING = { ...L.SKY.cretaceous, top: '#3a69a6', mid: '#efc58c', low: '#fde9ba', haze: '#f6dcae', sun: '#fff4d2' };
const HITS = [1.5, 3.2, 4.9];                 // farmer's hammer blows (s)
const SLAB = { cx: 1100, base: 900, w: 640, h: 460 };

/** Image-space point -> screen (same as the parent's anchor helper). */
function anchor(pose, meta, u, v, flip = false) {
  return { x: pose.x + (u - 0.5) * pose.w * (flip ? -1 : 1), y: pose.y + (v - (meta.ground ?? 1)) * pose.h };
}

// ------------------------------------------------------------------ b1 helpers
function hillside(g, T, cam) {
  const ctx = g.ctx;
  L.drawSky(g, HILL, { horizon: 780 });
  L.sun(g, 1530, 300, 54, HILL, 1);
  L.clouds(g, T, { y0: 80, y1: 300, count: 5, color: '#fff0d8', alpha: 0.35, speed: 5, seed: 'x1-c' });
  const far = L.bake(g, 'x1-far', 330, 520, (c) => {
    L.ridge(c, 'x1-r1', { base: 640, amp: 190, color: '#8a98a8', fade: '#cdb89a', freq: 0.5 });
    L.ridge(c, 'x1-r2', { base: 705, amp: 110, color: '#6f8a64', fade: '#a4a870', freq: 0.8 });
  });
  L.put(g, far, cam, 0.2);
  L.mist(g, T, { y: 745, h: 90, color: HILL.haze, alpha: 0.35, count: 6, seed: 'x1-m' });
  const mid = L.bake(g, 'x1-mid', 560, 340, (c) => {
    for (let i = 0; i < 4; i++) {                                         // terraced fields
      const y = 700 + i * 34;
      const gr = c.createLinearGradient(0, y - 30, 0, y + 40);
      gr.addColorStop(0, i % 2 ? '#7f9a4a' : '#9bb25a'); gr.addColorStop(1, '#5d7a38');
      c.fillStyle = gr;
      c.beginPath(); c.moveTo(-160, y + 40);
      for (let x = -160; x <= 2080; x += 40) c.lineTo(x, y - 16 * Math.sin(x * 0.004 + i * 1.7) - 8 * Math.sin(x * 0.011 + i));
      c.lineTo(2080, y + 40); c.closePath(); c.fill();
    }
    const r = g.rng('x1-trees');
    for (let i = 0; i < 8; i++) L.conifer(c, 80 + i * 250 + r() * 100, 760 + r() * 20, 150 + r() * 70, { color: '#3f6a3a', trunk: '#4a3a2a', tiers: 5, seed: 'x1t' + i });
  });
  L.put(g, mid, cam, 0.5);
  const ground = L.bake(g, 'x1-ground', 780, 320, (c) => {
    L.groundBase(c, { y0: 800, top: '#b4a078', bottom: '#6a5a40', seed: 'x1-g', count: 900, speck: ['rgba(240,225,180,.4)', 'rgba(60,45,30,.4)'], patches: [{ color: '#d6c08a', alpha: 0.3, n: 12 }, { color: '#5a4a32', alpha: 0.3, n: 10 }] });
    const r = g.rng('x1-pebbles');
    for (let i = 0; i < 26; i++) L.rock(c, r() * 1920, 840 + r() * 200, 40 + r() * 80, 20 + r() * 40, i % 2 ? '#8a7a64' : '#a08c70', 'x1p' + i);
    for (let i = 0; i < 90; i++) L.grass(c, r() * 1920, 830 + Math.pow(r(), 0.7) * 220, 14 + r() * 26, r() < 0.5 ? '#7f9a46' : '#a2b152', { seed: 'x1g' + i });
  });
  L.put(g, ground, cam, 1);
  void ctx;
}

/** Rock-face texture of the closed slab (baked once). */
function slabFace(g) {
  return g.layer('x1-slabface', SLAB.w, SLAB.h, (c) => {
    const gr = c.createLinearGradient(0, 0, SLAB.w, SLAB.h);
    gr.addColorStop(0, '#b3a58a'); gr.addColorStop(0.5, '#9a8c72'); gr.addColorStop(1, '#6f6450');
    c.fillStyle = gr; c.fillRect(0, 0, SLAB.w, SLAB.h);
    const r = g.rng('x1-strata');
    for (let i = 0; i < 26; i++) {                                         // strata bands
      const y = r() * SLAB.h;
      c.strokeStyle = r() < 0.5 ? 'rgba(60,48,34,0.25)' : 'rgba(235,222,190,0.25)';
      c.lineWidth = 2 + r() * 5;
      c.beginPath(); c.moveTo(0, y);
      for (let x = 0; x <= SLAB.w; x += 40) c.lineTo(x, y + 8 * Math.sin(x * 0.02 + i) + (r() - 0.5) * 3);
      c.stroke();
    }
    for (let i = 0; i < 400; i++) { c.fillStyle = r() < 0.5 ? 'rgba(40,30,20,0.18)' : 'rgba(255,245,220,0.14)'; c.fillRect(r() * SLAB.w, r() * SLAB.h, 1 + r() * 3, 1 + r() * 2); }
    c.strokeStyle = 'rgba(30,22,14,0.8)'; c.lineWidth = 6;                // rough outer edge
    c.strokeRect(3, 3, SLAB.w - 6, SLAB.h - 6);
  });
}

/** Irregular outline of the slab (chipped corners, uneven top edge) - same path for interior and doors. */
function slabPath(ctx, x0, y0, w, h) {
  ctx.beginPath();
  ctx.moveTo(x0 + 6, y0 + 40); ctx.lineTo(x0 + 70, y0 + 8); ctx.lineTo(x0 + w * 0.32, y0 + 18); ctx.lineTo(x0 + w * 0.5, y0 - 4); ctx.lineTo(x0 + w * 0.7, y0 + 14);
  ctx.lineTo(x0 + w - 56, y0 + 2); ctx.lineTo(x0 + w - 4, y0 + 46); ctx.lineTo(x0 + w, y0 + h - 30); ctx.lineTo(x0 + w - 30, y0 + h); ctx.lineTo(x0 + 24, y0 + h); ctx.lineTo(x0, y0 + h - 46);
  ctx.closePath();
}

/** Opening slab: interior face behind two "doors" that swing open about their outer edges. */
function slab(g, T, open, crack, inner) {
  const ctx = g.ctx;
  const { cx, base, w, h } = SLAB;
  const x0 = cx - w / 2, y0 = base - h;
  L.shadow(g, cx, base + 6, w * 1.15, 0.5);
  if (open > 0) {                                                        // interior (pale limestone)
    ctx.save();
    slabPath(ctx, x0, y0, w, h); ctx.clip();
    const gr = ctx.createLinearGradient(0, y0, 0, base);
    gr.addColorStop(0, '#efe2c4'); gr.addColorStop(1, '#cdb88f');
    ctx.fillStyle = gr; ctx.fillRect(x0, y0, w, h);
    const r = g.rng('x1-inner');
    for (let i = 0; i < 22; i++) {                                         // limestone layers: soft darker and lighter bands
      const y = y0 + r() * h, th = 4 + r() * 14;
      ctx.fillStyle = i % 2 ? 'rgba(150,120,80,0.2)' : 'rgba(255,248,226,0.3)';
      ctx.beginPath(); ctx.moveTo(x0, y); for (let x = x0; x <= x0 + w; x += 40) ctx.lineTo(x, y + 6 * Math.sin(x * 0.02 + i)); ctx.lineTo(x0 + w, y + th); ctx.lineTo(x0, y + th); ctx.closePath(); ctx.fill();
    }
    for (let i = 0; i < 260; i++) { ctx.fillStyle = r() < 0.5 ? 'rgba(90,70,44,0.22)' : 'rgba(255,250,235,0.3)'; ctx.fillRect(x0 + r() * w, y0 + r() * h, 1 + r() * 3, 1 + r() * 2); }
    const warm = ctx.createRadialGradient(x0 + w / 2, y0 + h * 0.5, 20, x0 + w / 2, y0 + h * 0.5, w * 0.62);
    warm.addColorStop(0, 'rgba(255,236,190,0.45)'); warm.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = warm; ctx.fillRect(x0, y0, w, h);
    inner(ctx, x0, y0, w, h);
    [[x0, 1], [x0 + w, -1]].forEach(([ex2, dir]) => { const sg = ctx.createLinearGradient(ex2, 0, ex2 + dir * 110, 0); sg.addColorStop(0, 'rgba(36,24,12,0.6)'); sg.addColorStop(1, 'rgba(36,24,12,0)'); ctx.fillStyle = sg; ctx.fillRect(Math.min(ex2, ex2 + dir * 110), y0, 110, h); });   // shade cast by the doors
    ctx.restore();
  }
  const face = slabFace(g);
  const sx = 1 - 0.9 * open;
  [[0, x0], [1, x0 + w]].forEach(([side, pivot]) => {                    // left door pivots on its left edge, right door on its right edge
    ctx.save();
    ctx.beginPath(); ctx.rect(side ? cx : x0, y0 - 12, w / 2 + 2, h + 24); ctx.clip();
    ctx.translate(pivot, 0); ctx.scale(sx, 1); ctx.translate(-pivot, 0);
    slabPath(ctx, x0, y0, w, h); ctx.clip();
    ctx.drawImage(face, x0, y0);
    ctx.fillStyle = `rgba(20,14,8,${0.55 * open})`; ctx.fillRect(x0, y0 - 12, w, h + 24);       // door turns away from the light
    ctx.strokeStyle = 'rgba(255,240,200,0.35)'; ctx.lineWidth = 5; slabPath(ctx, x0, y0, w, h); ctx.stroke();      // lit chipped edge
    ctx.restore();
  });
  if (crack > 0) {                                                       // zig-zag crack down the middle
    ctx.save();
    ctx.strokeStyle = `rgba(14,9,4,${0.97 * (1 - open)})`; ctx.lineWidth = 8; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(cx, y0);
    const n = Math.round(12 * crack);
    for (let i = 1; i <= n; i++) ctx.lineTo(cx + (i % 2 ? 16 : -16) * Math.sin(i * 1.3), y0 + (i / 12) * h);
    ctx.stroke();
    ctx.restore();
  }
}

// ------------------------------------------------------------------ b2/b3 props
function lens(g, cx, cy, R, a, fn) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
  fn(ctx);
  const gl = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);          // glass vignette + shine
  gl.addColorStop(0, 'rgba(255,255,255,0.16)'); gl.addColorStop(0.7, 'rgba(0,0,0,0)'); gl.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = gl; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  ctx.restore();
  ctx.lineWidth = 18; ctx.strokeStyle = '#a9792f'; ctx.beginPath(); ctx.arc(cx, cy, R + 9, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 4; ctx.strokeStyle = '#ffe2a0'; ctx.beginPath(); ctx.arc(cx, cy, R + 17, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function jacket(g, x, y, s, a) {
  const c = g.ctx;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#f08a3c'; c.strokeStyle = '#7a3a10'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-34, -48); c.lineTo(34, -48); c.lineTo(54, -10); c.lineTo(42, 4); c.lineTo(34, -8); c.lineTo(34, 52); c.lineTo(-34, 52); c.lineTo(-34, -8); c.lineTo(-42, 4); c.lineTo(-54, -10); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(120,50,10,0.7)'; c.lineWidth = 3;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-34, -22 + i * 18); c.lineTo(34, -22 + i * 18); c.stroke(); }
  c.beginPath(); c.moveTo(0, -48); c.lineTo(0, 52); c.stroke();
  c.restore();
}
function fan(g, x, y, s, a, T) {
  const c = g.ctx;
  c.save(); c.globalAlpha *= a; c.translate(x, y + 30 * s); c.scale(s, s);
  const open = 0.85 + 0.04 * Math.sin(T * 2);
  for (let i = 0; i < 11; i++) {
    const ang = -Math.PI / 2 + (i - 5) * 0.2 * open;
    c.save(); c.rotate(ang + Math.PI / 2);
    c.strokeStyle = '#2f8f6a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -96); c.stroke();
    c.fillStyle = '#1f7a8a'; c.beginPath(); c.ellipse(0, -80, 11, 22, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e8c640'; c.beginPath(); c.ellipse(0, -84, 6, 10, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#243a8a'; c.beginPath(); c.ellipse(0, -85, 3, 5, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  c.restore();
}
function nest(g, x, y, s, a, T) {
  const c = g.ctx;
  c.save(); c.globalAlpha *= a; c.translate(x, y + 20 * s); c.scale(s, s);
  [-26, 0, 26].forEach((ex, i) => X.egg(g, ex, -10 - (i === 1 ? 8 : 0), 30, 40));
  c.strokeStyle = '#6a4a28'; c.lineWidth = 5; c.lineCap = 'round';
  for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(-58 + i * 2, 4 + (i % 3) * 5); c.quadraticCurveTo(0, 36 + (i % 4) * 4, 58 - i * 2, 4 + (i % 3) * 5); c.stroke(); }
  c.strokeStyle = '#9a7040'; c.lineWidth = 3;
  for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(-50, 6 + i * 3); c.quadraticCurveTo(0, 30 + i * 2, 50, 6 + i * 3); c.stroke(); }
  // a feather laid over the eggs (the hen/dinosaur "covers" them)
  L.feather(g, 8, -34 + 3 * Math.sin(T * 1.5), 60, 1.2, '#f4ead2', 0.95);
  c.restore();
}

/** Forearm bone with little knobs where the feathers once attached. */
function forearm(g, ctx, cx, cy, R, T, a) {
  ctx.save(); ctx.globalAlpha *= a;
  const gr = ctx.createRadialGradient(cx, cy, 10, cx, cy, R);
  gr.addColorStop(0, '#4a3a2e'); gr.addColorStop(1, '#1c1410');
  ctx.fillStyle = gr; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#efe1c0'; ctx.lineWidth = 44;
  ctx.beginPath(); ctx.moveTo(cx - R * 0.8, cy + 40); ctx.quadraticCurveTo(cx, cy - 30, cx + R * 0.8, cy + 10); ctx.stroke();
  ctx.strokeStyle = '#d9c6a0'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(cx - R * 0.8, cy + 40); ctx.quadraticCurveTo(cx, cy - 26, cx + R * 0.8, cy + 8); ctx.stroke();
  for (let i = 0; i < 6; i++) {                                           // quill knobs
    const u = 0.12 + i * 0.15, px = cx + (u * 2 - 1) * R * 0.7, py = cy + 40 - 60 * Math.sin(u * 3.0) - 8 * u;
    const pop = 1 + 0.2 * Math.max(0, Math.sin(T * 3 - i * 0.7));
    ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.arc(px, py - 24, 9 * pop, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(px, py - 24, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ scene
export default {
  id: 'c05s05x1',
  images: { sino: 'c05/sinosauropteryx', raptor: 'c05/velociraptor', tyr: 'c05/tyrannosaurus' },
  ambient: { name: 'wind', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm để xem tiếp', hotspot: { x: 880, y: 780 },
      sfx: [{ at: HITS[0], name: 'thud', opts: { size: 'small', vol: 0.55 } }, { at: HITS[1], name: 'thud', opts: { size: 'small', vol: 0.6 } }, { at: HITS[2], name: 'thud', opts: { size: 'small', vol: 0.7 } },
        { at: 5.2, name: 'pop', opts: { vol: 0.4, pitch: 0.7 } }, { at: 7.0, name: 'whoosh', opts: { vol: 0.3, pitch: 0.7 } }, { at: 8.6, name: 'sparkle', opts: { vol: 0.45 } }, { at: 12.9, name: 'chirp', opts: { vol: 0.4 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm để xem tiếp', hotspot: { x: 1450, y: 700 },
      sfx: [{ at: 0.4, name: 'hum', opts: { dur: 6, vol: 0.25 } }, { at: 7.2, name: 'chime', opts: { vol: 0.5 } }, { at: 11.4, name: 'sparkle', opts: { vol: 0.5 } }, { at: 12.4, name: 'pop', opts: { vol: 0.4 } }, { at: 13.3, name: 'pop', opts: { vol: 0.4, pitch: 1.3 } }, { at: 16.3, name: 'chime', opts: { vol: 0.5, pitch: 1.2 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm để xem tiếp', hotspot: { x: 1100, y: 700 },
      sfx: [{ at: 3.8, name: 'pop', opts: { vol: 0.4 } }, { at: 5.6, name: 'pop', opts: { vol: 0.4, pitch: 1.2 } }, { at: 7.6, name: 'chirp', opts: { vol: 0.35 } }, { at: 9.4, name: 'sparkle', opts: { vol: 0.4 } }, { at: 14.1, name: 'chirp', opts: { vol: 0.45, pitch: 0.7 } }] },
  ],

  render(g, b, t) {
    const T = g.time;
    const ctx = g.ctx;
    const bb = Math.max(b, 0), tt = b < 0 ? 0 : t;
    const ts = g.stepped(tt, 12);

    // ==================================================== b1: the slab splits open
    if (bb === 0) {
      const cam = L.pan(T, { ax: 14, ay: 3 });
      hillside(g, T, cam);
      const open = g.p(tt, 5.6, 7.4, 'inOutCubic');
      let crack = 0; HITS.forEach((h, i) => { crack = Math.max(crack, g.p(tt, h, h + 0.3) * (i + 1) / 3); });
      const imprint = g.p(tt, 8.4, 9.6);                                  // the fuzzy fossil appears
      const walkOut = g.p(tt, 12.4, 15.2, 'inOutSine');                   // creature leaves the stone
      const sinoLen = 560;
      slab(g, T, open, crack, (c, x0, y0, w, h) => {
        if (imprint <= 0) return;
        const gx = SLAB.cx - 10, gy = SLAB.base - 130;
        const fadeRock = 1 - g.p(tt, 12.4, 13.4);
        g.ctx.save(); g.ctx.globalAlpha *= imprint * fadeRock;
        const nh = Math.max(4, Math.round(12 * g.quality));
        for (let k = 0; k < nh; k++) {                                   // fuzzy halo (thinned on slow tablets) = copies around the outline (stop-motion shimmer)
          const a = (k / nh) * Math.PI * 2 + Math.floor(tt * 6) * 0.4, rr2 = k % 2 ? 11 : 6;
          L.animal(g, 'sino', { x: gx + Math.cos(a) * rr2, y: gy + Math.sin(a) * rr2, length: sinoLen * 0.96, facing: 'left', silhouette: 1, silhouetteColor: '#c98a48', alpha: 0.3, shadow: false, breathe: 0 });
        }
        L.animal(g, 'sino', { x: gx, y: gy, length: sinoLen * 0.96, facing: 'left', silhouette: 1, silhouetteColor: '#6a4a2c', shadow: false, breathe: 0 });
        g.ctx.restore();
      });
      // farmer: hits three times, then steps back
      const away = g.p(tt, 8.0, 11.5, 'inOutSine');
      let th = -0.9;
      HITS.forEach((h) => { th += -0.8 * g.p(tt, h - 0.6, h - 0.15) + 2.2 * g.p(tt, h - 0.15, h, 'inQuad') - 1.4 * g.p(tt, h, h + 0.5); });
      const fx = 620 - 440 * away;
      const fa = 1 - g.p(tt, 10.6, 11.6);
      X.person(g, fx, 905, 330, { facing: 1, hat: true, tool: 'hammer', theta: g.stepped(th, 12), t: ts, alpha: fa });
      // sparks at each blow
      HITS.forEach((h) => {
        const k = tt - h;
        if (k > 0 && k < 0.7) g.fx.particles({ seed: 'x1-spark' + h, count: 26, t: k, origin: { x: 800, y: 740 }, originSpread: 16, speed: [120, 420], angle: [-Math.PI * 0.95, -Math.PI * 0.3], life: [0.4, 0.9], size: [2, 5], colors: ['#fff3d6', '#ffd27a'], gravity: 700, shape: 'spark' });
      });
      // creature steps out in front of the slab and walks left
      if (tt >= 12.3) {
        const k = g.p(tt, 12.3, 13.3);
        const x = g.lerp(SLAB.cx - 20, 540, walkOut), y = 940 - 6 * (1 - k);
        L.animal(g, 'sino', { x, y, length: sinoLen * (0.9 + 0.1 * k), facing: 'left', t: ts, alpha: k,
          walk: walkOut > 0 && walkOut < 1 ? { hz: 1.6, amp: 7 } : null, tail: { amp: 0.04, hz: 0.6 }, head: { lift: 0.04 * Math.sin(T * 0.9) }, shadowScale: 0.8 });
        X.ruler(g, 300, 766, 700, g.p(tt, 14.6, 15.6), '1 mét');
      }
      L.chip(g, 'Liêu Ninh, Trung Quốc · năm 1996', 960, 190, { alpha: g.p(tt, 0.6, 1.4) * (1 - g.p(tt, 8.0, 8.8)), border: '#ffb347', size: 34 });
      L.chip(g, 'Phiến đá có hình khủng long nhỏ', 960, 190, { icon: '🪨', alpha: g.p(tt, 8.6, 9.4) * (1 - g.p(tt, 12.4, 13)), border: '#d79a58', size: 34 });
      g.text.label('viền lông tơ mờ mờ', 1480, 560, { size: 36, color: '#ffe2a8', alpha: g.p(tt, 9.6, 10.4) * (1 - g.p(tt, 12.4, 13)), box: true, line: { x: 1190, y: 640 } });
      L.chip(g, 'Sinosauropteryx · dài khoảng 1 m', 960, 190, { alpha: g.p(tt, 12.9, 13.7), border: '#9fe08a', size: 34 });
      L.chip(g, 'Khủng long có lông tơ đầu tiên được tìm thấy', 960, 252, { icon: '🪶', alpha: g.p(tt, 15.0, 16.0), border: '#ffe08a', size: 30 });
      L.motes(g, T, { count: 40, color: '#fff2c8', alpha: 0.3, wind: 12, seed: 'x1-m1', size: 2 });
      if (b < 0) g.text.era('Lông vũ có trước khi biết bay', 1, { sub: 'khám phá thêm · Sinosauropteryx' });
      else g.text.era('Một phiến đá được bổ đôi', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 5.5, 6.5)), { sub: 'như mở một cuốn sách' });
      return;
    }

    // ==================================================== b2: colour under the microscope
    if (bb === 1) {
      const bg = ctx.createLinearGradient(0, 0, 0, X.H);
      bg.addColorStop(0, '#1c2b38'); bg.addColorStop(1, '#0c141c');
      ctx.fillStyle = bg; ctx.fillRect(-100, -100, 2120, 1280);
      g.fx.glow(560, 540, 640, '#3a6a8a', 0.22);
      g.fx.glow(1450, 760, 700, '#a86a3a', 0.18);
      L.motes(g, T, { count: 40, color: '#bcd0ff', alpha: 0.22, wind: 6, seed: 'x1-m2', size: 2 });
      const z = 1 + 2.6 * g.p(tt, 0.4, 7, 'inOutSine');
      const pillA = g.p(tt, 4.2, 6.0);
      const lensA = 1 - g.p(tt, 16.0, 16.8);
      lens(g, 560, 540, 360, lensA, (c) => {
        const gr = c.createRadialGradient(560, 540, 20, 560, 540, 380);
        gr.addColorStop(0, '#d9b98a'); gr.addColorStop(1, '#8a6a46');
        c.fillStyle = gr; c.fillRect(180, 160, 760, 760);
        c.save(); c.translate(560, 540); c.scale(z, z);
        const r = g.rng('x1-fuzz');
        c.lineCap = 'round';
        const nf = Math.round(300 * g.quality);
        for (let i = 0; i < nf; i++) {                                   // fuzzy fibres
          const px = (r() - 0.5) * 900, py = (r() - 0.5) * 900, len = 50 + r() * 110, an = r() * Math.PI;
          c.strokeStyle = i % 3 ? 'rgba(80,56,34,0.5)' : 'rgba(250,232,196,0.6)';
          c.lineWidth = 2 + r() * 3;
          c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + Math.cos(an) * len * 0.5 + 24, py + Math.sin(an) * len * 0.5 - 24, px + Math.cos(an) * len, py + Math.sin(an) * len); c.stroke();
        }
        const cols = ['#c8692f', '#e0a050', '#7a3f1e', '#d9c9a0'];
        const rp = g.rng('x1-pills');
        for (let i = 0; i < 56; i++) {                                    // melanosome "sausages"
          const px = (rp() - 0.5) * 330, py = (rp() - 0.5) * 330, an = rp() * Math.PI;
          const pop = g.p(tt, 4.2 + i * 0.06, 4.9 + i * 0.06, 'outBack');
          if (pop <= 0) continue;
          c.save(); c.translate(px, py); c.rotate(an); c.globalAlpha = pillA;
          c.fillStyle = cols[i % 4]; c.beginPath(); c.ellipse(0, 0, 17 * pop, 6.5 * pop, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(-3, -2, 7 * pop, 2 * pop, 0, 0, Math.PI * 2); c.fill();
          c.restore();
        }
        c.restore();
        c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 2;        // cross-hair
        c.beginPath(); c.moveTo(560, 200); c.lineTo(560, 880); c.moveTo(220, 540); c.lineTo(900, 540); c.stroke();
      });
      g.text.label('kính hiển vi', 560, 960, { size: 34, color: '#cfe6ff', alpha: lensA * g.p(tt, 0.6, 1.4), box: true });
      L.chip(g, 'Hạt màu li ti cho ta biết màu lông!', 560, 160, { icon: '🔬', alpha: g.p(tt, 7.2, 8.0) * lensA, border: '#ffb347', size: 32 });
      // right: the animal, grey first, then painted
      const sx = 1450, sy = 900, len = 800;
      g.fx.glow(sx, sy - 30, 520, '#ffb070', 0.12);
      ctx.save(); ctx.fillStyle = 'rgba(255,220,170,0.08)'; ctx.beginPath(); ctx.ellipse(sx, sy + 8, 520, 40, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      const base = { x: sx, y: sy, length: len, facing: 'left', t: ts, tail: { amp: 0.03, hz: 0.5 }, head: { lift: 0.04 * Math.sin(T * 0.9) }, shadowScale: 0.8 };
      L.animal(g, 'sino', { ...base, silhouette: 0.93, silhouetteColor: '#868a96' });
      const centers = [[1090, 800, 0], [1330, 780, 0.35], [1580, 800, 0.7], [1790, 810, 1.05]];
      const rad = centers.map(([, , d]) => 300 * g.p(tt, 11.3 + d, 12.3 + d, 'outCubic'));
      if (rad[0] > 0) {
        ctx.save();
        ctx.beginPath(); centers.forEach(([cx2, cy2], i) => { if (rad[i] > 0) { ctx.moveTo(cx2 + rad[i], cy2); ctx.arc(cx2, cy2, rad[i], 0, Math.PI * 2); } });
        ctx.clip();
        L.animal(g, 'sino', { ...base, shadow: false, tint: '#f2b27a' });
        ctx.restore();
        centers.forEach(([cx2, cy2, d], i) => {                           // paint splashes
          const k = tt - 11.3 - d;
          if (k < 0 || k > 1.4) return;
          const r2 = g.rng('x1-paint' + i);
          for (let j = 0; j < 14; j++) {
            const an = r2() * Math.PI * 2, dist = (60 + r2() * 260) * g.ease.outCubic(Math.min(1, k * 1.3));
            ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k / 1.4) * 0.9;
            ctx.fillStyle = ['#c8692f', '#e0a050', '#7a3f1e', '#f2d9a0'][j % 4];
            ctx.beginPath(); ctx.arc(cx2 + Math.cos(an) * dist, cy2 - 40 + Math.sin(an) * dist * 0.7, 5 + r2() * 9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          }
        });
      }
      L.chip(g, 'Sinosauropteryx: lông nâu cam, đuôi sọc', 1450, 200, { alpha: g.p(tt, 12.6, 13.4), border: '#e0a050', size: 32 });
      // raccoon-tail comparison
      const rk = g.p(tt, 13.6, 14.6);
      if (rk > 0) {
        ctx.save(); ctx.globalAlpha = rk; ctx.translate(1660, 480); ctx.rotate(-0.3);
        ctx.fillStyle = '#9a8a76'; ctx.beginPath(); ctx.ellipse(0, 0, 120, 38, 0, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 120, 38, 0, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = '#2a2620'; for (let i = 0; i < 5; i++) ctx.fillRect(-96 + i * 42, -50, 18, 100);
        ctx.fillStyle = '#1c1814'; ctx.beginPath(); ctx.arc(116, 0, 30, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); ctx.restore();
        g.text.label('như đuôi gấu mèo', 1700, 560, { size: 30, color: '#ffe2a8', alpha: rk, box: true });
      }
      // Microraptor: glossy black with a rainbow sheen
      const mk = g.p(tt, 16.0, 17.0);
      if (mk > 0) {
        ctx.save(); ctx.globalAlpha = mk;
        const card = ctx.createLinearGradient(0, 330, 0, 850); card.addColorStop(0, '#f6dcae'); card.addColorStop(1, '#8fb4d8');
        ctx.fillStyle = card; ctx.strokeStyle = 'rgba(255,226,168,0.8)'; ctx.lineWidth = 5; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(110, 330, 900, 520, 30); else ctx.rect(110, 330, 900, 520); ctx.fill(); ctx.stroke();
        const my = 650 + 14 * Math.sin(T * 0.9);
        X.sheen(g, { x: 120, y: my - 330, w: 880, h: 520 }, (gg) => X.microGlide(gg, 640, my, 3.4, T, '#12121c'), tt * 0.2, 0.8);
        ctx.restore();
        L.chip(g, 'Microraptor: đen óng như quạ, ánh cầu vồng', 560, 280, { alpha: g.p(tt, 16.4, 17.2), border: '#c04bd8', size: 32 });
        const ck = g.p(tt, 18.4, 19.4);
        if (ck > 0) { X.critter(g, 'crow', 850, 800, 150, { alpha: ck, facing: 1 }); g.text.label('con quạ', 850, 830, { size: 28, color: '#ffe2a8', alpha: ck }); }
      }
      if (b < 0) g.text.era('Lông vũ có trước khi biết bay', 1, { sub: 'khám phá thêm · màu của khủng long' });
      else g.text.era('Màu của khủng long', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 5, 6)), { sub: 'đọc từ lông hóa thạch' });
      return;
    }

    // ==================================================== b3: what feathers were for
    {
      const cam = L.pan(T, { ax: 20, ay: 4 });
      const env = L.envCretaceous(g, cam, T, { pal: MORNING });
      env.sky(); env.far(); env.ground(); env.mid();
      L.wash(g, '#0a1020', 0.22);
      const rap = g.p(tt, 0, 1.2) * (1 - g.p(tt, 14.0, 15.0));
      const pose = L.animal(g, 'raptor', { x: 700, y: 880, ppm: 340, facing: 'right', t: ts, alpha: rap, tail: { amp: 0.04, hz: 0.5 }, head: { lift: 0.05 * Math.sin(T * 1.1) }, shadowScale: 0.9 });
      const m = g.meta('raptor');
      const meds = [
        { x: 640, at: 3.7, col: '#f0a050', txt: 'giữ ấm', draw: (a) => jacket(g, 640, 300, 1.5, a) },
        { x: 1000, at: 5.6, col: '#5fd4b0', txt: 'để khoe', draw: (a) => fan(g, 1000, 300, 1.2, a, T) },
        { x: 1360, at: 7.6, col: '#ffe08a', txt: 'che trứng', draw: (a) => nest(g, 1360, 300, 1.4, a, T) },
      ];
      meds.forEach((md) => {
        const k = g.p(tt, md.at, md.at + 0.7, 'outBack') * (1 - g.p(tt, 14.0, 14.8));
        if (k <= 0) return;
        ctx.save(); ctx.globalAlpha = Math.min(1, k);
        ctx.translate(md.x, 300); ctx.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); ctx.translate(-md.x, -300);
        ctx.fillStyle = 'rgba(8,12,24,0.7)'; ctx.strokeStyle = md.col; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(md.x, 300, 118, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(md.x, 300, 118, 0, Math.PI * 2); ctx.clip();
        md.draw(1);
        ctx.restore();
        g.text.label(md.txt, md.x, 450, { size: 36, color: md.col, alpha: k, box: true });
      });
      // forearm inset (quill knobs)
      const fk = g.p(tt, 9.4, 10.4) * (1 - g.p(tt, 14.0, 14.8));
      if (fk > 0) {
        const arm = anchor(pose, m, 0.72, 0.56);
        const icx = 1650, icy = 700, R = 190;
        ctx.save(); ctx.strokeStyle = 'rgba(255,226,168,0.7)'; ctx.lineWidth = 3; ctx.globalAlpha = fk; ctx.setLineDash([12, 8]);
        ctx.beginPath(); ctx.moveTo(arm.x, arm.y); ctx.lineTo(icx - R * 0.8, icy - R * 0.4); ctx.stroke(); ctx.restore();
        lens(g, icx, icy, R, fk, (c) => forearm(g, c, icx, icy, R, T, 1));
        g.text.label('nốt nhỏ nơi lông bám', icx, icy - R - 44, { size: 32, color: '#ffe2a8', alpha: fk, box: true });
      }
      // Yutyrannus: a big fluffy cousin
      const yk = g.p(tt, 14.0, 15.4);
      if (yk > 0) {
        const yx = 1180, yy = 900, yl = 900;
        const fuzz = '#f0c890';
        const ny = Math.max(3, Math.round(8 * g.quality));
        for (let k = 0; k < ny; k++) {
          const a = (k / ny) * Math.PI * 2 + Math.floor(tt * 5) * 0.5;
          L.animal(g, 'tyr', { x: yx + Math.cos(a) * 9, y: yy + Math.sin(a) * 9, length: yl, facing: 'right', silhouette: 1, silhouetteColor: fuzz, alpha: 0.16 * yk, shadow: false, breathe: 0 });
        }
        L.animal(g, 'tyr', { x: yx, y: yy, length: yl, facing: 'right', t: ts, tint: '#d9a46a', alpha: yk, tail: { amp: 0.02, hz: 0.5 }, head: { lift: 0.03 * Math.sin(T * 0.8) }, shadowScale: 0.8 });
        L.child(g, 560, 902, 1.2 * 100, { t: T, alpha: yk });
        L.dimension(g, 730, 548, 1630, 548, '≈ 9 m', yk);
        L.chip(g, 'Yutyrannus · cũng có lông!', 960, 190, { icon: '🪶', alpha: g.p(tt, 15.0, 16.0), border: '#ffb347', size: 36 });
        g.text.label('bạn nhỏ ≈ 1,2 m', 460, 760, { size: 28, color: '#ffe2a8', alpha: yk, box: true });
      }
      if (b < 0) g.text.era('Lông vũ có trước khi biết bay', 1, { sub: 'khám phá thêm · lông vũ để làm gì?' });
      else g.text.era('Lông vũ để làm gì?', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 3.2, 4.0)), { sub: 'Velociraptor và họ hàng' });
      L.motes(g, T, { count: 40, color: '#fff2c8', alpha: 0.35, wind: 12, seed: 'x1-m3', size: 2 });
      env.near(T);
    }
  },
};
