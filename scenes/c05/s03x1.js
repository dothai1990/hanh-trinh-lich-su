/**
 * scenes/c05/s03x1.js — explore c05s03x1 "Pteranodon: đôi cánh bằng da" (parent c05s03, from/to beat 0 = the sky).
 *
 * Role:      b1 wing anatomy board over the sunny sea: a child's arm beside a Pteranodon arm; the 4th finger grows
 *               (stepped) very long, a thin skin membrane stretches from it to the body "như cánh diều" (a kite
 *               floats beside it), three small clawed fingers wave free of the wing;
 *            b2 Pteranodon sweeps down, scoops a fish with a toothless beak (the fish just vanishes into the beak,
 *               splash, no blood), "cánh không răng", a crest that differs from animal to animal, and a map of the
 *               USA where the fossils lie — once a sea;
 *            b3 giant cousin Quetzalcoatlus lands (code-drawn standing pose) beside a giraffe — as tall; a wingspan
 *               bar of 10–11 m beside a small plane outline and the child; both are flying reptiles, not dinosaurs.
 * Inputs:    scene contract (spec §3.1); image pteranodon; narration content/explore/c05.json (c05s03x1).
 *            Event times follow the mp3 sentence timing (0.3 s + duration × cumulative character share).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; stop-motion stepping for creatures; idle loops (bob, drift) beyond the last event.
 * Failure:   missing image -> engine placeholder.
 */
import { L, TAU, W, H, FONT, sm, aboveSea, meadowBack, panel, rr, bone, giraffe, kid, wrapX, star } from './_explore_wp3.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const sfxB1 = [
  { at: 0.5, name: 'wind', opts: { dur: 8, vol: 0.2 } }, { at: 1.0, name: 'whoosh', opts: { vol: 0.3 } },
  { at: 3.4, name: 'whoosh', opts: { vol: 0.4, pitch: 0.8 } }, { at: 4.2, name: 'pop', opts: { vol: 0.3 } },
  { at: 7.2, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } }, { at: 9.0, name: 'whoosh', opts: { vol: 0.3 } },
  { at: 11.8, name: 'pop', opts: { vol: 0.3 } }, { at: 12.6, name: 'pop', opts: { vol: 0.3, pitch: 1.1 } }, { at: 13.4, name: 'pop', opts: { vol: 0.3, pitch: 1.2 } },
];
const sfxB2 = [
  { at: 0.4, name: 'whoosh', opts: { vol: 0.4 } }, { at: 1.8, name: 'whoosh', opts: { vol: 0.4, pitch: 0.7 } },
  { at: 3.0, name: 'splash', opts: { vol: 0.6 } }, { at: 3.2, name: 'screech', opts: { vol: 0.4 } },
  { at: 6.6, name: 'pop', opts: { vol: 0.35 } }, { at: 9.6, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } },
  { at: 14.4, name: 'chime', opts: { vol: 0.35 } }, { at: 16.2, name: 'water', opts: { dur: 3, vol: 0.3 } },
];
const sfxB3 = [
  { at: 0.4, name: 'whoosh', opts: { vol: 0.35, pitch: 0.7 } }, { at: 1.8, name: 'screech', opts: { vol: 0.5, pitch: 0.7 } },
  { at: 3.0, name: 'thud', opts: { size: 'small', vol: 0.6 } },
  { at: 5.6, name: 'chime', opts: { vol: 0.3 } }, { at: 8.2, name: 'pop', opts: { vol: 0.35 } }, { at: 10.0, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } },
  { at: 13.0, name: 'chime', opts: { vol: 0.3, pitch: 1.2 } },
];

/** Soft sea backdrop with a couple of hazy Pteranodons gliding far away (always alive). */
function seaWorld(g, T, o = {}) {
  aboveSea(g, T);
  const far = [
    { x0: 1300, v: 30, y: 520, ppm: 26, ph: 4.2 },
    { x0: 400, v: 26, y: 380, ppm: 24, ph: 2.3 },
  ];
  far.forEach((h) => L.animal(g, 'pter', { x: wrapX(h.x0, h.v, T, 3300), y: h.y + 14 * Math.sin(T * 0.45 + h.ph), ppm: h.ppm, facing: 'right', t: sm(g, T, 12) + h.ph, flap: { hz: 0.8 }, haze: 1, shadow: false, alpha: o.farAlpha ?? 1 }));
  g.fx.fog(0.1, '#e8f6fa', { from: 0.55 });
}

// ---------------------------------------------------------------- b1: wing board
function humanArm(g, x, y, a, T) {
  const c = g.ctx;
  c.save(); c.globalAlpha = a;
  const S = { x, y }, E = { x: x + 40, y: y + 190 }, Wr = { x: x + 30, y: y + 350 };
  bone(c, S.x, S.y, E.x, E.y, 26, '#fbf3dc');
  bone(c, E.x, E.y, Wr.x, Wr.y, 22, '#fbf3dc');
  // hand with five fingers fanning down
  for (let i = 0; i < 5; i++) {
    const ang = Math.PI / 2 + (i - 2) * 0.28, len = i === 0 || i === 4 ? 86 : 108;
    bone(c, Wr.x, Wr.y, Wr.x + Math.cos(ang) * len, Wr.y + Math.sin(ang) * len, 12, '#fbf3dc');
  }
  c.restore();
  g.text.label('tay em', x + 20, y + 520, { size: 36, color: '#fff3dc', alpha: a });
  g.text.label('5 ngón ngắn', x + 20, y + 566, { size: 28, color: '#ffd9a0', alpha: a });
  void T;
}

function wingArm(g, x, y, k, o) {
  // k: {finger 0..1 growth, skin 0..1, claws wiggle t}
  const c = g.ctx;
  const Sh = { x, y }, E = { x: x + 150, y: y - 40 }, Wr = { x: x + 360, y: y + 10 };
  const ang = -0.38;
  const flen = 90 + 330 * o.finger;
  const Tip = { x: Wr.x + Math.cos(ang) * flen, y: Wr.y + Math.sin(ang) * flen };
  // body (olive)
  c.save();
  c.fillStyle = '#6b7a3a'; c.strokeStyle = '#3d4620'; c.lineWidth = 4;
  c.beginPath(); c.ellipse(x - 30, y + 150, 62, 190, 0.1, 0, TAU); c.fill(); c.stroke();
  c.restore();
  // skin membrane: shoulder → leading edge → tip → back to the hip
  if (o.skin > 0) {
    const sk = o.skin;
    const hip = { x: x - 10, y: y + 300 };
    const trail = { x: Wr.x + (Tip.x - Wr.x) * 0.45, y: Wr.y + 190 + 80 * sk };
    c.save();
    c.globalAlpha = Math.min(1, sk * 1.3);
    const gr = c.createLinearGradient(x, y, Tip.x, Tip.y + 200);
    gr.addColorStop(0, '#d8c47a'); gr.addColorStop(1, '#a89a50');
    c.fillStyle = gr; c.strokeStyle = '#5a5020'; c.lineWidth = 4; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(Sh.x, Sh.y); c.lineTo(E.x, E.y); c.lineTo(Wr.x, Wr.y); c.lineTo(Tip.x, Tip.y);
    const sag = 40 * sk;
    c.quadraticCurveTo((Tip.x + trail.x) / 2 + 20, (Tip.y + trail.y) / 2 - sag * 0.2, trail.x, trail.y);
    c.quadraticCurveTo((trail.x + hip.x) / 2, trail.y + sag * 1.2, hip.x, hip.y);
    c.closePath(); c.fill(); c.stroke();
    // thin fibre lines (it is a thin sheet of skin)
    c.strokeStyle = 'rgba(90,80,30,0.45)'; c.lineWidth = 2;
    for (let i = 1; i < 7; i++) { const u = i / 7; c.beginPath(); c.moveTo(Wr.x + (Tip.x - Wr.x) * u, Wr.y + (Tip.y - Wr.y) * u); c.lineTo(hip.x + (trail.x - hip.x) * (1 - u) + 20 * u, hip.y + (trail.y - hip.y) * (1 - u) - 10); c.stroke(); }
    c.restore();
  }
  // bones on top
  bone(c, Sh.x, Sh.y, E.x, E.y, 22, '#fbf3dc');
  bone(c, E.x, E.y, Wr.x, Wr.y, 20, '#fbf3dc');
  // 4th finger (long) — knuckled by 4 segments so it looks built up
  const seg = 4;
  for (let i = 0; i < seg; i++) {
    const u0 = i / seg, u1 = (i + 1) / seg;
    const vis = clamp(o.finger * seg * 1.0 - i * 0, 0, 1);
    void vis;
    bone(c, Wr.x + (Tip.x - Wr.x) * u0, Wr.y + (Tip.y - Wr.y) * u0, Wr.x + (Tip.x - Wr.x) * u1, Wr.y + (Tip.y - Wr.y) * u1, 14 - i * 2, o.hiFinger > 0 ? '#ffe9a0' : '#fbf3dc');
  }
  // three small clawed fingers (free)
  const wig = o.wig;
  for (let i = 0; i < 3; i++) {
    const a = 2.1 + i * 0.32 + 0.22 * Math.sin(wig * 7 + i * 1.6);
    const len = 92;
    const fx = Wr.x + Math.cos(a) * len, fy = Wr.y + Math.sin(a) * len;
    bone(c, Wr.x, Wr.y, fx, fy, 13, '#fbf3dc');
    c.strokeStyle = '#2a1a0c'; c.lineWidth = 8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(fx, fy); c.quadraticCurveTo(fx + Math.cos(a) * 18, fy + Math.sin(a) * 8, fx + Math.cos(a + 0.8) * 34, fy + Math.sin(a + 0.8) * 34); c.stroke();
  }
  return { Tip, Wr, E, Sh };
}

function kite(g, x, y, s, T, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha = a; c.translate(x, y + 10 * Math.sin(T * 1.6)); c.rotate(0.15 * Math.sin(T * 1.2)); c.scale(s, s);
  c.fillStyle = '#ff6f6f'; c.strokeStyle = '#7a1f1f'; c.lineWidth = 4; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(0, -70); c.lineTo(46, -8); c.lineTo(0, 80); c.lineTo(-46, -8); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(0, -70); c.lineTo(46, -8); c.lineTo(0, -8); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0, 80); c.lineTo(-46, -8); c.lineTo(0, -8); c.closePath(); c.fill();
  c.strokeStyle = '#7a1f1f'; c.beginPath(); c.moveTo(0, -70); c.lineTo(0, 80); c.moveTo(-46, -8); c.lineTo(46, -8); c.stroke();
  c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 80);
  for (let i = 1; i <= 8; i++) c.lineTo(Math.sin(T * 3 + i) * 12, 80 + i * 18);
  c.stroke();
  for (let i = 2; i <= 8; i += 3) { c.fillStyle = i % 2 ? '#6fd0ff' : '#ffb347'; c.beginPath(); c.ellipse(Math.sin(T * 3 + i) * 12, 80 + i * 18, 11, 7, 0.3, 0, TAU); c.fill(); }
  c.restore();
}

function b1(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  seaWorld(g, T, { farAlpha: 0.9 });
  L.wash(g, '#06182a', 0.28);
  const bk = g.p(t, 0.2, 1.2, 'outCubic');
  panel(g, 70, 150, 1780, 740, 0.78 * bk, 'rgba(255,226,168,0.6)', '#0a1c30');
  // ---- no feathers!
  L.chip(g, 'Cánh không có lông!', 960, 214, { alpha: g.p(t, 0.5, 1.4) * (1 - g.p(t, 3.4, 4.2)), border: '#ff7a6a', size: 42, icon: '🚫' });
  if (t < 4) {
    const fk = g.p(t, 1.0, 1.8) * (1 - g.p(t, 3.4, 4.2));
    L.feather(g, 960, 330, 170, 0.5, '#e8dcc0', fk);
    if (fk > 0) { ctx.save(); ctx.globalAlpha = fk; ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(900, 270); ctx.lineTo(1020, 390); ctx.moveTo(1020, 270); ctx.lineTo(900, 390); ctx.stroke(); ctx.restore(); }
  }
  humanArm(g, 250, 260, bk, T);
  // the 4th finger grows in steps while the board builds (0.8 – 3.6 s)
  const grow = Math.floor(g.p(t, 0.8, 3.6, 'linear') * 8) / 8;
  const skin = g.p(t, 3.2, 5.4, 'outCubic');
  const hi = g.p(t, 6.9, 7.6) * (1 - g.p(t, 11.0, 11.6));
  const wig = sm(g, t, 10);
  ctx.save(); ctx.globalAlpha = bk;
  const wa = wingArm(g, 1000, 330, 1, { finger: grow, skin, wig: t > 11.5 ? wig : 0, hiFinger: hi });
  ctx.restore();
  // labels
  L.chip(g, 'tay Pteranodon', 1250, 750, { alpha: g.p(t, 1.0, 1.8) * bk, border: '#ffe2a8', size: 34 });
  // kite metaphor: skin like a kite
  const kt = g.p(t, 3.4, 4.4);
  kite(g, 1730, 470, 1.1, T, kt * (1 - g.p(t, 11.0, 11.8)));
  if (kt > 0) {
    ctx.save(); ctx.globalAlpha = kt * (1 - g.p(t, 11.0, 11.8)); ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 4; ctx.setLineDash([12, 9]);
    ctx.beginPath(); ctx.moveTo(1690, 430); ctx.lineTo(1560, 360); ctx.stroke(); ctx.restore();
  }
  L.chip(g, 'da mỏng như cánh diều', 1480, 830, { alpha: g.p(t, 4.2, 5.2) * (1 - g.p(t, 11.0, 11.8)), border: '#ff9a6a', size: 34, icon: '🪁' });
  // 4th finger highlight + "dài ra rất nhiều"
  if (hi > 0) {
    const c = ctx;
    c.save(); c.globalAlpha = hi; c.strokeStyle = '#ffe9a0'; c.lineWidth = 5; c.setLineDash([12, 8]);
    c.beginPath(); c.arc((wa.Wr.x + wa.Tip.x) / 2, (wa.Wr.y + wa.Tip.y) / 2, 190, 0, TAU); c.stroke(); c.restore();
    L.chip(g, 'ngón thứ tư', (wa.Wr.x + wa.Tip.x) / 2 - 300, (wa.Wr.y + wa.Tip.y) / 2 - 130, { alpha: hi, border: '#ffe9a0', size: 38, icon: '☝️' });
    L.chip(g, 'dài ra rất nhiều!', (wa.Wr.x + wa.Tip.x) / 2 - 300, (wa.Wr.y + wa.Tip.y) / 2 - 60, { alpha: hi, border: '#ffe9a0', size: 34 });
  }
  // three free claws
  const ck = g.p(t, 11.5, 12.4);
  if (ck > 0) {
    ctx.save(); ctx.globalAlpha = ck; ctx.strokeStyle = '#ff8a5c'; ctx.lineWidth = 5; ctx.setLineDash([12, 8]); ctx.beginPath(); ctx.arc(wa.Wr.x - 40, wa.Wr.y + 70, 100, 0, TAU); ctx.stroke(); ctx.restore();
    L.chip(g, '3 ngón nhỏ có móng vuốt', wa.Wr.x - 130, wa.Wr.y + 220, { alpha: ck, border: '#ff8a5c', size: 34, icon: '✋' });
    L.chip(g, 'không dính vào cánh', wa.Wr.x - 130, wa.Wr.y + 280, { alpha: g.p(t, 13.2, 14.2), border: '#ff8a5c', size: 34 });
  }
  g.text.era('Cánh bằng da', g.p(t, 0, 1), { sub: 'tay người và tay Pteranodon' });
}

// ---------------------------------------------------------------- b2: fish scoop, crest, map
function crestHead(g, x, y, s, crest, a) {
  const c = g.ctx;
  c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s);
  c.lineJoin = 'round';
  c.fillStyle = '#e0b84a'; c.strokeStyle = '#6a5018'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(190, 22); c.lineTo(10, 38); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#c9c26a'; c.beginPath(); c.ellipse(-8, 14, 46, 36, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#ff7a8a'; c.beginPath(); c.moveTo(-30, -6); c.quadraticCurveTo(-60 - crest * 120, -30 - crest * 70, -50 - crest * 150, -34 - crest * 90); c.quadraticCurveTo(-30, -10 + crest * 0, 0, 2); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#1a1208'; c.beginPath(); c.arc(10, 8, 6, 0, TAU); c.fill();
  c.restore();
}

const US = [[-124.7, 48.4], [-123, 49], [-95, 49], [-94.6, 48.7], [-89.6, 48], [-84.6, 46.5], [-82.5, 45.3], [-82.4, 43], [-79, 43.2], [-76.5, 43.6], [-75, 45], [-71.5, 45], [-70, 47.4], [-67.5, 47.1], [-67, 44.8], [-70, 43.6], [-70.7, 42.5], [-70, 41.7], [-73.8, 40.6], [-74, 39.5], [-75.5, 38], [-76, 36.9], [-75.5, 35.3], [-77.5, 34.5], [-79.5, 33], [-81, 31.5], [-81.3, 30], [-80, 27], [-80.2, 25.3], [-81.5, 25.8], [-82.8, 27.8], [-84, 30], [-85.5, 29.8], [-88, 30.3], [-89.5, 29.1], [-92, 29.6], [-94, 29.5], [-97.2, 27.8], [-97.2, 25.9], [-99.2, 26.5], [-101, 29.4], [-102.5, 29.7], [-104.5, 29.7], [-106.5, 31.8], [-108.2, 31.8], [-108.2, 31.3], [-111, 31.3], [-114.8, 32.5], [-117.1, 32.5], [-118.5, 34], [-120.6, 34.6], [-122.4, 37.5], [-124.2, 40.3], [-124.5, 42.8], [-124, 46.2]];
const SEAWAY_L = [[-107, 49.2], [-105.5, 45], [-103.5, 41], [-102.5, 36.5], [-100.5, 31.5], [-98.5, 28.6]];
const SEAWAY_R = [[-98, 49.2], [-96.8, 45], [-95.2, 41], [-93.8, 36.5], [-92.4, 31.5], [-91.5, 28.6]];

function usMap(g, x, y, w, k, sea) {
  const c = g.ctx;
  const h = w * 0.56;
  const X = (lon) => ((lon + 125) / 58) * w, Y = (lat) => ((49.6 - lat) / 25) * h;
  c.save(); c.globalAlpha = k; c.translate(x, y);
  c.beginPath(); US.forEach(([lo, la], i) => (i ? c.lineTo(X(lo), Y(la)) : c.moveTo(X(lo), Y(la)))); c.closePath();
  const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d8c58a'); gr.addColorStop(1, '#b49a62');
  c.fillStyle = gr; c.fill();
  c.save(); c.clip();
  if (sea > 0) {
    // the old inland sea rises from the south and spreads north
    c.fillStyle = `rgba(60,150,210,${0.9 * sea})`;
    c.beginPath();
    const cut = 49.6 - sea * 22;                                 // latitude the water has reached
    const keep = (p) => p[1] >= cut - 0.001;
    const L2 = SEAWAY_L.filter(keep), R2 = SEAWAY_R.filter(keep);
    L2.forEach(([lo, la], i) => (i ? c.lineTo(X(lo), Y(la)) : c.moveTo(X(lo), Y(la))));
    [...R2].reverse().forEach(([lo, la]) => c.lineTo(X(lo), Y(la)));
    c.closePath(); c.fill();
  }
  c.restore();
  c.strokeStyle = '#5a4a28'; c.lineWidth = 4; c.lineJoin = 'round';
  c.beginPath(); US.forEach(([lo, la], i) => (i ? c.lineTo(X(lo), Y(la)) : c.moveTo(X(lo), Y(la)))); c.closePath(); c.stroke();
  // the fossil dot (Kansas, in the middle of the country)
  const px = X(-98.5), py = Y(38.6);
  c.fillStyle = '#d9382a'; c.beginPath(); c.arc(px, py, 14, 0, TAU); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke();
  c.restore();
  return { x: x + X(-98.5), y: y + Y(38.6) };
}

function b2(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  seaWorld(g, T, { farAlpha: 0.7 });
  // flight path: sweeps down to the water at 3.0 (x≈780), up again, then hovers at the left
  const dive = g.p(t, 0.3, 3.0, 'inOutSine');
  const rise = g.p(t, 3.1, 6.2, 'inOutSine');
  let px = -250 + 1030 * dive, py = 300 + 470 * dive;
  px += (640 - 780) * rise; py += (410 - 770) * rise;
  const hov = rise >= 1 ? 1 : 0;
  px += hov * 14 * Math.sin(T * 0.5); py += hov * 10 * Math.sin(T * 0.8);
  const tilt = 0.35 * Math.sin(Math.PI * g.p(t, 0.3, 3.0, 'linear')) * (t < 3.1 ? 1 : 0) - 0.2 * Math.sin(Math.PI * rise);
  const LEN = 820;
  // fish + splash
  const fk = g.p(t, 2.5, 3.0, 'linear');
  const beak = { x: px + 0.995 * LEN / 2 - 6, y: py + (0.95 * 590 - 295) * (LEN / 1400) };
  if (t > 2.3 && t < 3.15) {
    const fx = 800 + (beak.x - 800) * fk, fy = 800 - 70 * Math.sin(Math.PI * fk) - (800 - beak.y) * fk;
    L.fishShape(ctx, fx, fy, 70, 1, Math.sin(T * 20), '#ffb347');
  }
  if (t > 2.9) {
    const k = t - 2.9;
    g.fx.shockwave(800, 800, g.p(k, 0, 1.6, 'linear'), 300, '#e8fbff', 12);
    g.fx.particles({ seed: 'scoop', count: 70, t: k, origin: { x: 800, y: 800 }, originSpread: 30, speed: [120, 420], angle: [-Math.PI * 0.95, -Math.PI * 0.05], life: [0.7, 1.4], size: [3, 7], colors: ['#ffffff', '#cfefff'], gravity: 520, blend: 'lighter', fade: 'out', shape: 'glow', alpha: 0.8 });
  }
  const pose = L.animal(g, 'pter', { x: px, y: py, length: LEN, facing: 'right', t: sm(g, T, 12), flap: dive < 1 || rise < 1 ? { hz: 0.7 } : { p: 0.1 + 0.05 * Math.sin(T * 0.6) }, bob: { amp: 4, hz: 0.3 }, tilt, shadow: false, head: { lift: 0.04 * Math.sin(T * 0.7) } });
  // water shadow of the flyer when it is high
  void pose;
  // ---- toothless beak + crest labels
  const bk = g.p(t, 6.6, 7.6) * (1 - g.p(t, 12.2, 13.0));
  const m = { x: px + (0.995 * 1400 - 700) * (LEN / 1400), y: py + (0.95 * 590 - 295) * (LEN / 1400) };
  const cr = { x: px + (900 - 700) * (LEN / 1400), y: py + (260 - 295) * (LEN / 1400) };
  if (bk > 0) {
    ctx.save(); ctx.globalAlpha = bk; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 5; ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.arc(m.x - 110, m.y - 30, 100, 0, TAU); ctx.stroke(); ctx.restore();
    L.chip(g, 'mỏ không có răng', m.x - 40, m.y + 100, { alpha: bk, border: '#ffe2a8', size: 36, icon: '🪥' });
  }
  const ck = g.p(t, 9.5, 10.4) * (1 - g.p(t, 12.2, 13.0));
  if (ck > 0) {
    ctx.save(); ctx.globalAlpha = ck; ctx.strokeStyle = '#ff7a8a'; ctx.lineWidth = 5; ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.arc(cr.x, cr.y, 80, 0, TAU); ctx.stroke(); ctx.restore();
    L.chip(g, 'cái mào', cr.x - 40, cr.y - 120, { alpha: ck, border: '#ff7a8a', size: 36, icon: '👑' });
  }
  const t3 = g.p(t, 6.5, 7.4) * (1 - g.p(t, 12.2, 13.0));
  L.chip(g, 'Pteranodon = cánh không răng', 960, 200, { alpha: t3, border: '#ffe2a8', size: 40 });
  // three different crests
  const hk = g.p(t, 10.0, 11.2) * (1 - g.p(t, 12.2, 13.0));
  if (hk > 0.01) {
    panel(g, 90, 640, 900, 250, 0.8 * hk, '#ff7a8a');
    [0.25, 0.65, 1.0].forEach((cv, i) => crestHead(g, 220 + i * 280, 760 + 30, 0.9, cv, hk * g.p(t, 10.2 + i * 0.4, 10.8 + i * 0.4)));
    g.text.label('mỗi con một khác', 540, 665, { size: 34, color: '#ffe2e8', alpha: hk });
  }
  // map of the USA
  const mk = g.p(t, 14.1, 15.2) * 1;
  if (mk > 0.01) {
    panel(g, 1090, 190, 740, 520, 0.8 * mk, '#9fe0ff');
    const sea = g.p(t, 16.0, 18.4);
    const pin = usMap(g, 1150, 240, 620, mk, sea);
    L.chip(g, 'hóa thạch ở giữa nước Mỹ', 1460, 740, { alpha: g.p(t, 14.4, 15.4), border: '#ff8a5c', size: 34, icon: '📍' });
    L.chip(g, 'xưa kia là biển!', 1460, 800, { alpha: g.p(t, 16.4, 17.4), border: '#9fe0ff', size: 40, icon: '🌊' });
    void pin;
  }
  g.text.era('Pteranodon', g.p(t, 0, 1), { sub: 'bò sát biết bay' });
}

// ---------------------------------------------------------------- b3: Quetzalcoatlus beside a giraffe
/** Quetzalcoatlus standing on four limbs (wings folded). base (x,y) = ground; head reaches `hgt` px. facing right. */
function quetzal(g, x, y, hgt, T, a = 1, headDip = 0) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(hgt / 400, hgt / 400);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const col = '#b0925a', dark = '#7a6238', light = '#e7d2a0';
  const br = 3 * Math.sin(T * 1.1);
  // hind legs
  c.strokeStyle = dark; c.lineWidth = 30;
  c.beginPath(); c.moveTo(-28, -150); c.lineTo(-40, -70); c.lineTo(-24, -4); c.stroke();
  // far arm (folded wing finger resting on the ground)
  c.strokeStyle = dark; c.lineWidth = 20;
  c.beginPath(); c.moveTo(40, -190); c.lineTo(110, -90); c.lineTo(96, -4); c.stroke();
  // folded wing: the arm rises over the back, the long finger folds back along it, the membrane hangs between
  c.fillStyle = 'rgba(160,130,80,0.92)'; c.strokeStyle = '#4a3a20'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(30, -214); c.lineTo(-30, -332); c.lineTo(-300, -176); c.lineTo(-250, -128); c.quadraticCurveTo(-120, -112, -14, -134); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = col; c.lineWidth = 18; c.beginPath(); c.moveTo(30, -214); c.lineTo(-30, -332); c.lineTo(-300, -176); c.stroke();
  c.strokeStyle = 'rgba(70,56,30,0.45)'; c.lineWidth = 3; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(-30 - i * 45, -332 + i * 26); c.lineTo(-20 - i * 40, -140); c.stroke(); }
  // body
  c.fillStyle = col; c.strokeStyle = '#4a3a20'; c.lineWidth = 4;
  c.beginPath(); c.ellipse(0, -176 + br * 0.3, 92, 64, -0.2, 0, TAU); c.fill(); c.stroke();
  // near arm
  c.strokeStyle = col; c.lineWidth = 32;
  c.beginPath(); c.moveTo(34, -176); c.lineTo(86, -86); c.lineTo(66, -4); c.stroke();
  c.strokeStyle = '#4a3a20'; c.lineWidth = 3; c.stroke();
  // long neck rising to the head
  const hx = 120 + 40 * headDip, hy = -396 + 90 * headDip;
  c.strokeStyle = col; c.lineWidth = 46;
  c.beginPath(); c.moveTo(40, -200); c.quadraticCurveTo(70, -300, hx - 6, hy + 30); c.stroke();
  c.strokeStyle = light; c.lineWidth = 16;
  c.beginPath(); c.moveTo(48, -196); c.quadraticCurveTo(84, -290, hx + 2, hy + 36); c.stroke();
  // head + very long spear-like beak
  c.fillStyle = col; c.strokeStyle = '#4a3a20'; c.lineWidth = 4;
  c.beginPath(); c.ellipse(hx, hy, 34, 22, -0.2, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#e0b84a';
  c.beginPath(); c.moveTo(hx + 20, hy - 10); c.lineTo(hx + 250, hy + 28 + 40 * headDip); c.lineTo(hx + 20, hy + 14); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ff8a7a'; c.beginPath(); c.moveTo(hx - 10, hy - 18); c.quadraticCurveTo(hx - 50, hy - 26, hx - 64, hy - 14); c.quadraticCurveTo(hx - 30, hy - 8, hx, hy - 4); c.closePath(); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(hx + 6, hy - 4, 7, 0, TAU); c.fill(); c.fillStyle = '#1a1208'; c.beginPath(); c.arc(hx + 8, hy - 4, 3.6, 0, TAU); c.fill();
  c.restore();
}

function planeTop(g, x, y, span, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha = a; c.translate(x, y);
  c.fillStyle = '#e8eef4'; c.strokeStyle = '#5a6672'; c.lineWidth = 4; c.lineJoin = 'round';
  // wings (slightly tapered), tailplane, fuselage, cockpit, propeller
  c.beginPath(); c.moveTo(-span / 2, 22); c.lineTo(-span / 2, -10); c.quadraticCurveTo(-span * 0.25, -30, 0, -34); c.quadraticCurveTo(span * 0.25, -30, span / 2, -10); c.lineTo(span / 2, 22); c.quadraticCurveTo(span * 0.25, 52, 0, 56); c.quadraticCurveTo(-span * 0.25, 52, -span / 2, 22); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-span * 0.17, span * 0.22); c.lineTo(-span * 0.17, span * 0.27); c.lineTo(span * 0.17, span * 0.27); c.lineTo(span * 0.17, span * 0.22); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(0, 10, span * 0.05, span * 0.27, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#6a7e92'; c.beginPath(); c.ellipse(0, -span * 0.08, span * 0.028, span * 0.05, 0, 0, TAU); c.fill();
  c.strokeStyle = '#3a4450'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-span * 0.1, -span * 0.27); c.lineTo(span * 0.1, -span * 0.27); c.stroke();
  c.restore();
}

function b3(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  const f = meadowBack(g, T, { ax: 14 });
  const PPM = 62, GY = 810;
  const gh = 5.5 * PPM;
  const GX = 1010;
  giraffe(g, GX, GY, gh, { t: T * 0.3, walk: 0, alpha: 1 });
  L.shadow(g, GX - 10, GY + 2, gh * 0.55, 0.3);
  // glide in (flying silhouette: the Pteranodon art, tinted, as a 10,5 m wingspan) then land
  const glide = g.p(t, 0.3, 2.7, 'outQuad');
  const landed = g.p(t, 2.6, 3.1);
  if (landed < 1) {
    const gx = -300 + 1300 * glide, gy = 220 + 560 * Math.pow(glide, 1.6);
    L.animal(g, 'pter', { x: gx, y: gy, length: 10.5 * PPM * 1.05, facing: 'right', t: sm(g, T, 12), flap: { hz: 0.55 }, tint: '#c8a870', shadow: false, alpha: 1 - landed, tilt: 0.25 * (1 - glide) });
  }
  const qx = 520;
  if (landed > 0) {
    if (t > 2.9) L.puffs(g, [{ at: 2.9, x: qx - 60, y: GY + 4, size: 110 }, { at: 2.95, x: qx + 100, y: GY + 4, size: 90 }], t, '#d9c590');
    L.shadow(g, qx + 20, GY + 2, 300, 0.35 * landed);
    quetzal(g, qx, GY, gh, T, landed, 0.04 * Math.sin(T * 0.9));
  }
  // as tall as the giraffe: level line across both heads
  const lk = g.p(t, 5.3, 6.4);
  if (lk > 0) {
    ctx.save(); ctx.globalAlpha = lk; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 4; ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.moveTo(qx + 40, GY - gh); ctx.lineTo(GX + 80, GY - gh); ctx.stroke(); ctx.restore();
    L.chip(g, 'cao ngang chú hươu!', (qx + GX) / 2 + 60, GY - gh - 60, { alpha: lk, border: '#ffe2a8', size: 38, icon: '🦒' });
  }
  // wingspan bar + plane + child, in a panel on the right
  const wk = g.p(t, 7.6, 8.6);
  if (wk > 0) {
    const sp = 10.5 * PPM;
    panel(g, 1190, 130, 690, 620, 0.82 * wk, '#ffe2a8');
    const x0 = 1215, y0 = 250;
    L.dimension(g, x0, y0, x0 + sp * g.p(t, 7.6, 9.0, 'outCubic'), y0, '≈ 10–11 m', wk);
    L.chip(g, 'sải cánh của Quetzalcoatlus', x0 + sp / 2, y0 - 84, { alpha: wk, border: '#ffe2a8', size: 30 });
    planeTop(g, x0 + sp / 2, 470, sp, g.p(t, 9.6, 10.6));
    L.chip(g, 'máy bay nhỏ', x0 + sp / 2, 635, { alpha: g.p(t, 10.0, 11.0), border: '#d9e4ee', size: 32, icon: '✈️' });
    kid(g, 1290, 725, 1.2 * PPM * 1.3, { alpha: g.p(t, 10.8, 11.6), t: T });
    L.chip(g, 'bạn nhỏ ≈ 1,2 m', 1520, 705, { alpha: g.p(t, 11.0, 11.8), border: '#ffe2a8', size: 28 });
  }
  // both are flying reptiles — not dinosaurs, not bird ancestors
  const nk = g.p(t, 12.8, 13.8);
  L.chip(g, 'bò sát biết bay', 560, 205, { alpha: nk, border: '#9fe08a', size: 40, icon: '🦎' });
  L.chip(g, 'không phải khủng long', 560, 270, { alpha: g.p(t, 14.4, 15.4), border: '#ff7a6a', size: 34, icon: '✗', color: '#ffd9d2' });
  L.chip(g, 'không phải tổ tiên loài chim', 560, 335, { alpha: g.p(t, 16.4, 17.4), border: '#ff7a6a', size: 34, icon: '✗', color: '#ffd9d2' });
  g.text.era('Quetzalcoatlus', g.p(t, 1.6, 2.6), { sub: 'họ hàng khổng lồ của Pteranodon' });
  f.done();
  void star; void rr; void W; void H; void FONT;
}

export default {
  id: 'c05s03x1',
  images: { pter: 'c05/pteranodon' },
  ambient: { name: 'wind', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 12, hint: 'Bấm để xem Pteranodon bắt cá!', hotspot: { x: 1400, y: 460 }, sfx: sfxB1 },
    { id: 'b2', duration: 12, hint: 'Bấm để gặp họ hàng khổng lồ!', hotspot: { x: 640, y: 420 }, sfx: sfxB2 },
    { id: 'b3', duration: 12, hint: 'Bấm để khám phá tiếp!', hotspot: { x: 760, y: 700 }, sfx: sfxB3 },
  ],
  render(g, b, t) {
    if (b < 0) { b1(g, 0.01); return; }
    if (b === 0) b1(g, t);
    else if (b === 1) b2(g, t);
    else b3(g, t);
    if (b >= 1) L.wash(g, '#04080f', 0.5 * (1 - g.p(t, 0, 0.5)));
  },
};
