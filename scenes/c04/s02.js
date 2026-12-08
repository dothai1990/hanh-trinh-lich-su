/**
 * scenes/c04/s02.js — c04s02 "Cá bò lên bờ" (~375 triệu năm trước).
 *
 * Role:      b1 green shore (moss, tiny forked plants, first millipedes and insects);
 *            b2 warm shallow swamp cut-away, lobe-finned fish (Eusthenopteron) with a bone
 *            magnifier on the fin; b3 Tiktaalik props itself up, head above water, with a
 *            child doing a push-up beside it; b4 stop-motion strip fin -> leg (4 limb
 *            diagrams), Tiktaalik -> Acanthostega, then Acanthostega at the water's edge and
 *            a parade of descendants walking out onto the land.
 * Inputs:    scene contract (spec §3.1); images eus, tik, acan (c04) and four descendant
 *            silhouettes (dimetrodon, lystrosaurus from c04; chicken, small_mammal from c05 —
 *            image files only, no code is shared). CUE_* = sentence starts from narration length.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic render(g,b,t,S); idle loops (sway, ripples, crawling) keep
 *            running for t beyond the beat duration.
 * Failure:   missing image -> engine placeholder; alpha 0 draws nothing.
 */
import * as L from './_lib.js';

const DUR = [12, 12, 12, 12];
const CUE1 = [0.3, 2.2, 6.0];
const CUE2 = [0.3, 3.6, 5.9, 11.1];
const CUE3 = [0.3, 4.2, 9.9, 13.6, 15.1];
const CUE4 = [0.3, 4.0, 10.9, 15.2];
const SURF = 400;                     // water surface in the swamp cut-away
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------
// shore (b1)
// ---------------------------------------------------------------------------------------

function shoreBg(g, T) {
  const cam = L.pan(T, { ax: 30, ay: 5 });
  const pal = L.SKY.shore;
  L.drawSky(g, pal, { horizon: 560 });
  L.sun(g, 1480, 210, 60, pal, 1);
  const far = L.bake(g, 's2-shore-far', 240, 560, (c) => {
    L.ridge(c, 's2-h1', { base: 560, amp: 170, color: '#7aa89a', fade: '#a8cdb0', freq: 0.4, jag: 4 });
    L.ridge(c, 's2-h2', { base: 640, amp: 100, color: '#5e9a6a', fade: '#8abd7a', freq: 0.8 });
    const r = g.rng('s2-far-trees');
    for (let i = 0; i < 20; i++) L.cooksonia(c, 30 + i * 100 + r() * 60, 650 + r() * 14, 90 + r() * 90, { color: '#5a9456', tip: '#c8c05a', seed: 'ft' + i });
    for (let i = 0; i < 9; i++) L.horsetail(c, 60 + i * 215 + r() * 80, 664 + r() * 14, 110 + r() * 80, { color: '#6f9a4a', sway: (r() - 0.5) * 0.3 });
  });
  L.put(g, far, cam, 0.25);
  L.mist(g, T, { y: 640, h: 90, color: pal.haze, alpha: 0.4, count: 6, seed: 's2-mist' });
  const ground = L.bake(g, 's2-shore-ground', 560, 560, (c) => {
    L.groundBase(c, { y0: 640, top: '#86a45a', bottom: '#4a5f30', seed: 's2g', count: 900, speck: ['rgba(40,70,25,.35)', 'rgba(230,225,130,.35)'], patches: [{ color: '#a8c46a', alpha: 0.3, n: 14 }, { color: '#5a4a30', alpha: 0.25, n: 8 }] });
    const r = g.rng('s2-moss');
    const gr = c.createLinearGradient(0, 700, 0, 820);
    gr.addColorStop(0, '#8ad4d6'); gr.addColorStop(1, '#2f8a96');
    c.fillStyle = gr;
    c.beginPath(); c.ellipse(330, 770, 380, 62, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(40,80,40,0.55)'; c.lineWidth = 6;
    c.beginPath(); c.ellipse(330, 770, 380, 62, 0, 0, TAU); c.stroke();
    for (let i = 0; i < 34; i++) L.mossMat(c, r() * 1920, 650 + Math.pow(r(), 0.8) * 420, 140 + r() * 160, 26 + r() * 30, i % 3 ? '#4f8a3c' : '#6fa046', 'm' + i);
    for (let i = 0; i < 16; i++) L.fern(c, 700 + r() * 1200, 700 + r() * 300, 70 + r() * 80, { color: '#4a8a44', light: '#6aa850', fronds: 7, seed: 'f' + i });
    for (let i = 0; i < 40; i++) L.cooksonia(c, r() * 1920, 680 + r() * 400, 70 + r() * 110, { seed: 'c' + i });
  });
  L.put(g, ground, cam, 1);
  return cam;
}

// ---------------------------------------------------------------------------------------
// swamp cut-away (b2, b3, b4 part B)
// ---------------------------------------------------------------------------------------

/** Shallow warm swamp: sky above, greenish water below SURF, mud floor, sloping bank at the right. */
function swamp(g, T, o = {}) {
  const { bank = true } = o;
  const ctx = g.ctx;
  const pal = L.SKY.shore;
  L.drawSky(g, pal, { horizon: SURF });
  L.sun(g, 360, 190, 60, pal, 1);
  const bg = L.bake(g, 's2-swamp' + (bank ? 'b' : ''), 200, 900, (c) => {
    const r = g.rng('s2-sw');
    L.ridge(c, 's2-sw-h', { base: SURF - 10, amp: 140, color: '#7aa89a', fade: '#a8cdb0', freq: 0.4, jag: 4, bottom: SURF + 10 });
    for (let i = 0; i < 14; i++) L.cooksonia(c, 1100 + r() * 900, SURF - 4 + r() * 6, 60 + r() * 60, { color: '#5a9456', tip: '#c8c05a', seed: 'sf' + i });
    // water body
    const wg = c.createLinearGradient(0, SURF, 0, 960);
    wg.addColorStop(0, '#5cc4c0'); wg.addColorStop(0.35, '#2f9a96'); wg.addColorStop(1, '#17564f');
    c.fillStyle = wg;
    c.fillRect(-160, SURF, 2240, 700);
    // mud floor
    c.beginPath();
    c.moveTo(-160, 1100); c.lineTo(-160, 830);
    for (let x = -160; x <= (bank ? 1250 : 2100); x += 40) c.lineTo(x, 830 + 16 * Math.sin(x * 0.01));
    if (bank) { c.quadraticCurveTo(1400, 830, 1470, 560); c.quadraticCurveTo(1490, 478, 1560, 470); c.lineTo(2100, 470); }
    c.lineTo(2100, 1100); c.closePath();
    const mg = c.createLinearGradient(0, 470, 0, 1000);
    mg.addColorStop(0, '#a89a60'); mg.addColorStop(0.35, '#7a6a40'); mg.addColorStop(1, '#4a3c22');
    c.fillStyle = mg; c.fill();
    c.save(); c.clip();
    for (let i = 0; i < 6; i++) {              // soil strata
      c.strokeStyle = 'rgba(40,28,12,0.22)'; c.lineWidth = 5 + i;
      c.beginPath(); c.moveTo(-100, 880 + i * 38); for (let x = -100; x <= 2100; x += 80) c.lineTo(x, 880 + i * 38 + 10 * Math.sin(x * 0.006 + i)); c.stroke();
    }
    for (let i = 0; i < 480; i++) {            // pebbles / silt specks
      c.fillStyle = r() < 0.5 ? 'rgba(20,14,6,0.3)' : 'rgba(230,210,150,0.28)';
      c.beginPath(); c.ellipse(r() * 2000, 835 + r() * 260, 2 + r() * 6, 1 + r() * 3, 0, 0, TAU); c.fill();
    }
    c.restore();
    if (bank) {
      for (let i = 0; i < 8; i++) L.mossMat(c, 1560 + i * 60, 478 + (i % 2) * 4, 160, 30, i % 2 ? '#4f8a3c' : '#6fa046', 'sb' + i);
      for (let i = 0; i < 8; i++) L.cooksonia(c, 1580 + i * 62, 470, 70 + (i % 4) * 20, { seed: 'sbc' + i });
    }
    for (let i = 0; i < 10; i++) L.rock(c, r() * 1400, 850 + r() * 20, 60 + r() * 90, 30 + r() * 40, '#4a5a4a', 'sr' + i);
  });
  L.put(g, bg, null, 1);
  // swaying water plants
  ctx.save();
  [[120, 835, 150], [300, 845, 110], [520, 835, 190], [1010, 842, 130], [1220, 830, 160]].forEach(([x, y, h], i) => L.kelp(ctx, x, y, h, T, i % 2 ? '#3a8a52' : '#4aa062', i));
  ctx.restore();
}

/** Front of the swamp: light veil, surface wave line, shafts, bubbles. */
function swampFront(g, T, o = {}) {
  const ctx = g.ctx;
  ctx.save();
  const veil = ctx.createLinearGradient(0, SURF, 0, 900);
  veil.addColorStop(0, 'rgba(120,220,210,0.20)'); veil.addColorStop(1, 'rgba(10,60,60,0.28)');
  ctx.fillStyle = veil;
  ctx.fillRect(-100, SURF, o.bank === false ? 2100 : 1500, 440);
  ctx.strokeStyle = 'rgba(240,255,250,0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  const xEnd = o.bank === false ? 1960 : 1480;
  for (let x = -20; x <= xEnd; x += 24) ctx.lineTo(x, SURF + 3 * Math.sin(x * 0.03 + T * 1.3));
  ctx.stroke();
  ctx.restore();
  L.shafts(g, T, { count: 6, alpha: 0.08, x0: 100, x1: 1300, y0: SURF, len: 420, color: '#d8fff0' });
  L.bubbles(g, T, { count: o.bubbles ?? 14, seed: 's2-bub', alpha: 0.4, x0: 0, x1: 1500 });
  L.motes(g, T, { count: 30, color: '#e8ffe0', alpha: 0.3, wind: 6, seed: 's2-mote', size: 2, y0: SURF + 20, y1: 880 });
}

// ---------------------------------------------------------------------------------------
// limb diagrams (b2 magnifier, b4 strip)
// ---------------------------------------------------------------------------------------

/** Draw a limb/fin skeleton, root at the origin pointing +x. stage 0 fin, 1 lobed fin, 2 Tiktaalik, 3 Acanthostega. */
function limb(c, stage, s = 1) {
  c.save();
  c.scale(s, s);
  c.lineCap = 'round';
  const bone = (x0, y0, x1, y1, w) => {
    c.strokeStyle = '#6a5a3a'; c.lineWidth = w + 6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = '#f6eed2'; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  };
  const fan = (x, y, n, a0, a1, len, w, tip) => {
    for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * (n === 1 ? 0.5 : i / (n - 1));
      const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
      bone(x, y, ex, ey, w);
      if (tip) { c.fillStyle = '#f6eed2'; c.strokeStyle = '#6a5a3a'; c.lineWidth = 4; c.beginPath(); c.arc(ex, ey, w * 0.75, 0, TAU); c.fill(); c.stroke(); }
    }
  };
  if (stage === 0) {
    bone(0, 0, 44, 0, 16);
    fan(44, 0, 9, -0.9, 0.9, 130, 5, false);
  } else if (stage === 1) {
    bone(0, 0, 92, 0, 22);
    bone(92, 0, 172, -22, 15); bone(92, 0, 172, 22, 15);
    fan(172, -22, 3, -1.0, -0.1, 90, 6, false); fan(172, 22, 3, 0.1, 1.0, 90, 6, false);
    fan(172, 0, 3, -0.3, 0.3, 100, 6, false);
  } else if (stage === 2) {
    bone(0, 0, 88, 0, 22);
    bone(88, 0, 164, -18, 15); bone(88, 0, 164, 16, 15);
    for (let i = 0; i < 4; i++) { c.fillStyle = '#f6eed2'; c.strokeStyle = '#6a5a3a'; c.lineWidth = 4; c.beginPath(); c.arc(186, -26 + i * 17, 9, 0, TAU); c.fill(); c.stroke(); }
    fan(196, 0, 5, -0.7, 0.7, 80, 6, false);
  } else {
    bone(0, 0, 80, 0, 22);
    bone(80, 0, 150, -16, 14); bone(80, 0, 150, 16, 14);
    for (let i = 0; i < 4; i++) { c.fillStyle = '#f6eed2'; c.strokeStyle = '#6a5a3a'; c.lineWidth = 4; c.beginPath(); c.arc(166, -24 + i * 16, 8, 0, TAU); c.fill(); c.stroke(); }
    fan(172, 0, 8, -0.95, 0.95, 90, 9, true);
  }
  c.restore();
}

// ---------------------------------------------------------------------------------------
// push-up kid (b3)
// ---------------------------------------------------------------------------------------

/** Child in a push-up, facing left, feet at (xf, yg). k 0 = down, 1 = up. len = body length px. */
function pushup(g, xf, yg, len, k, alpha = 1) {
  if (alpha <= 0) return;
  const c = g.ctx;
  const arm = len * 0.3;
  const sh = arm * (0.3 + 0.7 * k);
  const ys = yg - sh - len * 0.06, yf = yg - len * 0.05;
  const dx = Math.sqrt(Math.max(1, len * len - (yf - ys) * (yf - ys)));
  const xs = xf - dx;
  c.save();
  c.globalAlpha *= alpha;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // coloured parts (blue trousers, yellow shirt, skin arm and head) on a light outline, so the child reads as a
  // person doing a push-up and not as a dark plank (review m11)
  const draw = (cols, grow) => {
    c.lineWidth = len * 0.1 + grow;                 // legs
    c.strokeStyle = cols[0];
    c.beginPath(); c.moveTo(xf, yf); c.lineTo(xf - len * 0.45, (yf + ys) / 2 + len * 0.02); c.stroke();
    c.lineWidth = len * 0.16 + grow;                // torso
    c.strokeStyle = cols[1];
    c.beginPath(); c.moveTo(xf - len * 0.42, (yf + ys) / 2); c.lineTo(xs + len * 0.08, ys + len * 0.01); c.stroke();
    c.lineWidth = len * 0.07 + grow;                // arm
    c.strokeStyle = cols[2];
    c.beginPath(); c.moveTo(xs + len * 0.1, ys + len * 0.03); c.lineTo(xs + len * 0.08, yg); c.stroke();
    c.fillStyle = cols[2];
    c.beginPath(); c.arc(xs - len * 0.07, ys - len * 0.015 + k * 0, len * 0.085 + grow * 0.5, 0, TAU); c.fill();   // head
  };
  const OUT = 'rgba(255,240,205,0.95)';
  draw([OUT, OUT, OUT], 6);
  draw(['#2f4c80', '#e0a23a', '#f0c294'], 0);
  c.restore();
}

// ---------------------------------------------------------------------------------------
// scene
// ---------------------------------------------------------------------------------------

export default {
  id: 'c04s02',
  images: {
    eus: 'c04/eusthenopteron', tik: 'c04/tiktaalik', acan: 'c04/acanthostega',
    dime: 'c04/dimetrodon', lyst: 'c04/lystrosaurus', hen: 'c05/chicken', mam: 'c05/small_mammal',
  },
  ambient: { name: 'water', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào cái ao xanh!', hotspot: { x: 380, y: 770 },
      sfx: [{ at: 0.4, name: 'chirp', opts: { vol: 0.25 } }, { at: 2.4, name: 'sparkle', opts: { vol: 0.35 } }, { at: 6.2, name: 'pop', opts: { vol: 0.4 } }, { at: 7.6, name: 'pop', opts: { vol: 0.4, pitch: 1.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào chiếc vây khỏe!', hotspot: { x: 700, y: 600 },
      sfx: [{ at: 0.4, name: 'splash', opts: { vol: 0.3 } }, { at: 3.8, name: 'chime', opts: { vol: 0.4 } }, { at: 6.0, name: 'pop', opts: { vol: 0.5 } }, { at: 11.4, name: 'thud', opts: { vol: 0.4, size: 'small' } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào Tiktaalik!', hotspot: { x: 700, y: 620 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.3 } }, { at: 4.4, name: 'pop', opts: { vol: 0.4 } }, { at: 10.4, name: 'splash', opts: { vol: 0.5 } }, { at: 13.8, name: 'chime', opts: { vol: 0.5 } }, { at: 15.6, name: 'thud', opts: { vol: 0.4, size: 'small' } }, { at: 16.7, name: 'thud', opts: { vol: 0.4, size: 'small' } }, { at: 17.8, name: 'thud', opts: { vol: 0.4, size: 'small' } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm để xem vây thành chân!', hotspot: { x: 960, y: 340 },
      sfx: [{ at: 0.6, name: 'sparkle', opts: { vol: 0.4 } }, { at: 1.8, name: 'pop', opts: { vol: 0.4 } }, { at: 3.0, name: 'pop', opts: { vol: 0.4, pitch: 1.2 } }, { at: 4.2, name: 'pop', opts: { vol: 0.4, pitch: 1.4 } }, { at: 11.2, name: 'splash', opts: { vol: 0.4 } }, { at: 15.4, name: 'whoosh', opts: { vol: 0.35 } }] },
  ],

  init(S, g) {
    void g;
    S.fish = L.makeShoal('s2-fry', 8, 0, 0, 90);
  },

  render(g, b, t, S) {
    const T = g.time;
    const ctx = g.ctx;

    // ============================================================= intro + b1: green shore
    if (b <= 0) {
      const cam = shoreBg(g, T);
      const ts = g.stepped(T, 12);
      // swaying small plants in the mid ground (live, a few)
      ctx.save();
      ctx.translate(cam.x * 1.1, cam.y * 1.1);
      for (let i = 0; i < 7; i++) L.cooksonia(ctx, 120 + i * 270, 1040 + (i % 2) * 24, 150 + (i % 3) * 40, { seed: 'live' + i, sway: 0.12 * Math.sin(T * 0.8 + i) });
      ctx.restore();
      // millipedes + early insects crawling on the ground
      const mx = ((T * 34 + 100) % 2300) - 300;
      L.millipede(g, mx, 830, 440, ts, { dir: 1, spd: 6 });   // y 830: above the subtitle band (review m10)
      L.millipede(g, 2150 - ((T * 22) % 2500), 800, 260, ts + 1, { dir: -1, spd: 6, color: '#6a5a2a', belly: '#c4b070' });
      [[420, 840, 1], [980, 980, -1], [1500, 870, 1], [1700, 990, -1]].forEach(([x, y, d], i) => L.bug(g, ((x + d * T * (14 + i * 4)) % 2200 + 2200) % 2200 - 150, y, 2.8, ts + i, { dir: d }));
      if (b === 0) {
        L.chip(g, 'Bờ biển đã xanh: rêu và những cây nhỏ', 960, 200, { alpha: g.p(t, CUE1[1], CUE1[1] + 0.8) * (1 - g.p(t, CUE1[2] - 0.2, CUE1[2] + 0.5)), border: '#9fe08a', size: 34 });
        const lm = g.p(t, CUE1[2], CUE1[2] + 0.8), lb = g.p(t, CUE1[2] + 1.6, CUE1[2] + 2.4);
        g.text.label('cuốn chiếu', mx + 40, 640, { size: 36, color: '#fff0c8', alpha: lm, box: true, line: { x: mx + 20, y: 805 } });
        g.text.label('côn trùng đầu tiên', 1250, 700, { size: 36, color: '#ffe2a8', alpha: lb, box: true, line: { x: ((1500 + T * 22) % 2200 + 2200) % 2200 - 150, y: 840 } });
        g.text.era('Cá bò lên bờ', g.p(t, 0, 1) * (1 - g.p(t, 6, 7)), { sub: '~375 triệu năm trước' });
      } else {
        g.text.era('Cá bò lên bờ', g.p(t, 0.3, 1.5), { sub: '~375 triệu năm trước' });
      }
      L.motes(g, T, { count: 50, color: '#fff6c0', alpha: 0.35, wind: 10, seed: 's2-shore-m', size: 2, y0: 200, y1: 800 });
      return;
    }

    // ============================================================= b2: lobe-finned fish in the shallows
    if (b === 1) {
      swamp(g, T);
      const ts = g.stepped(T, 12);
      // two more lobe-finned fish further away
      L.animal(g, 'eus', { x: 1120 + 30 * Math.sin(T * 0.2), y: 620, length: 300, facing: 'left', t: ts + 3, tint: '#8ac0c0', alpha: 0.7, tail: { amp: 0.05, hz: 1.2 } });
      L.animal(g, 'eus', { x: 300 + 24 * Math.sin(T * 0.25), y: 580, length: 260, facing: 'right', t: ts + 6, tint: '#8ac0c0', alpha: 0.7, tail: { amp: 0.05, hz: 1.1 } });
      // hero: swims in, then settles on the mud and props on its fins (11.1)
      const settle = g.p(t, CUE2[3] - 0.2, CUE2[3] + 1.6, 'inOutSine');
      const enterX = g.lerp(1300, 860, g.p(t, 0, 2.5, 'outCubic'));
      const hx = enterX - 20 * settle;
      const hy = 540 + 12 * Math.sin(T * 0.7) * (1 - settle) + 170 * settle;
      const press = t > CUE2[3] + 1.4 ? Math.max(0, Math.sin(g.stepped(t, 8) * 2.4)) : 0;
      const pose = L.animal(g, 'eus', { x: hx, y: hy - 4 * press, length: 640, facing: 'left', t: ts, tail: { amp: 0.05 * (1 - settle * 0.7), hz: 1.1 }, tilt: 0.08 * settle - 0.03 * press, breathe: 0.01, shadow: false });
      const m = g.meta('eus');
      const fin = L.anchor(pose, m, 0.3, 0.84, false);
      // 3.6 name, 5.9 strong bony fins
      L.chip(g, 'Cá vây thùy', 960, 200, { alpha: g.p(t, CUE2[1], CUE2[1] + 0.8) * (1 - g.p(t, CUE2[2] - 0.3, CUE2[2] + 0.3)), border: '#9fe0ff', size: 40 });
      const la = g.p(t, CUE2[2], CUE2[2] + 0.8);
      L.lens(g, 1480, 300, 190, la, (c, r) => { c.fillStyle = '#16463f'; c.fillRect(-r, -r, 2 * r, 2 * r); c.save(); c.translate(-r * 0.78, 0); limb(c, 1, 1.2); c.restore(); }, { from: fin, rim: '#ffe2a8', bg: '#16463f' });
      g.text.label('vây khỏe, xương chắc như cánh tay', 1480, 540, { size: 34, color: '#ffe2a8', alpha: la, box: true });
      // 11.1 pushing down on the mud
      if (t > CUE2[3] + 1.2) {
        g.fx.particles({ seed: 'mud-fin', count: 60, t: t - CUE2[3] - 1.2, origin: { x: fin.x, y: fin.y + 40 }, originSpread: 50, speed: [15, 70], angle: [-Math.PI * 0.9, -Math.PI * 0.1], life: [0.9, 2.2], size: [4, 11], colors: ['#c8aa74', '#e0c892'], blend: 'source-over', loop: true, emitOver: 3, gravity: -3, alpha: 0.7 });
        L.chip(g, 'chống vây xuống đáy bùn', 960, 200, { alpha: g.p(t, CUE2[3] + 0.8, CUE2[3] + 1.6), border: '#ffd27a', size: 36 });
      }
      swampFront(g, T);
      g.text.era('Cá vây thùy', g.p(t, 0, 1) * (1 - g.p(t, 6, 7)), { sub: 'đầm nước nông, ấm áp' });
      return;
    }

    // ============================================================= b3: Tiktaalik
    if (b === 2) {
      swamp(g, T);
      const ts = g.stepped(T, 12);
      const enter = g.p(t, 0.2, 3.2, 'outCubic');
      const lift = g.p(t, CUE3[2], CUE3[2] + 2.2, 'inOutSine');
      const tx = g.lerp(-300, 700, enter);
      // push-up cycles after 15.1 (stop-motion, ~1 Hz)
      const pu = t > CUE3[4] ? 0.5 + 0.5 * Math.sin(g.stepped(t, 6) * 5.4 - Math.PI / 2) : 1;
      const tiltUp = -(0.1 + 0.26 * lift) + (t > CUE3[4] ? 0.08 * (1 - pu) : 0);
      const ty = 700 - 110 * lift - 6 * (1 - pu);
      const pose = L.animal(g, 'tik', { x: tx, y: ty, length: 1250, facing: 'left', t: ts, tilt: tiltUp * 1.0, tail: { amp: 0.03, hz: 0.6 }, head: { lift: 0.2 * lift }, breathe: 0.01, shadow: false });
      const m = g.meta('tik');
      L.chip(g, 'Tiktaalik', 960, 200, { alpha: g.p(t, 0.8, 1.6) * (1 - g.p(t, CUE3[1] - 0.2, CUE3[1] + 0.4)), border: '#ffb347', size: 42 });
      // 4.2 neck, lungs, arm-like fins
      const neck = L.anchor(pose, m, 0.2, 0.3, false), lung = L.anchor(pose, m, 0.28, 0.4, false), fn = L.anchor(pose, m, 0.24, 0.8, false);
      g.text.label('có cổ', 700, 330, { size: 36, color: '#fff0c8', alpha: g.p(t, CUE3[1], CUE3[1] + 0.7) * (1 - g.p(t, CUE3[2] - 0.2, CUE3[2] + 0.5)), box: true, line: neck });
      g.text.label('có phổi thở không khí', 1000, 300, { size: 36, color: '#ffe2a8', alpha: g.p(t, CUE3[1] + 1.6, CUE3[1] + 2.4) * (1 - g.p(t, CUE3[2] - 0.2, CUE3[2] + 0.5)), box: true, line: lung });
      g.text.label('vây khỏe như cánh tay', 1000, 820, { size: 36, color: '#fff0c8', alpha: g.p(t, CUE3[1] + 3.0, CUE3[1] + 3.8) * (1 - g.p(t, CUE3[2] - 0.2, CUE3[2] + 0.5)), box: true, line: fn });
      if (t > CUE3[2] + 0.6 && t < CUE3[2] + 3.5) g.fx.particles({ seed: 'tik-splash', count: 50, t: t - CUE3[2] - 0.6, origin: { x: pose.x - pose.w * 0.46, y: SURF + 10 }, speed: [60, 220], angle: [-Math.PI * 0.9, -Math.PI * 0.1], life: [0.5, 1.2], size: [2, 5], colors: ['rgba(255,255,255,0.8)'], blend: 'source-over', gravity: 500 });
      L.chip(g, 'Thò đầu khỏi mặt nước', 960, 200, { alpha: g.p(t, CUE3[2] + 0.4, CUE3[2] + 1.2) * (1 - g.p(t, CUE3[3] - 0.2, CUE3[3] + 0.4)), border: '#9fe0ff', size: 36 });
      // sand bank + child push-up (13.6-15.1)
      swampFront(g, T);
      const ka = g.p(t, CUE3[4] - 0.2, CUE3[4] + 0.8);
      pushup(g, 1860, 470, 540, t > CUE3[4] ? pu : 1, ka);
      if (ka > 0) g.text.label('em tập chống đẩy', 1640, 230, { size: 36, color: '#fff0c8', alpha: ka, box: true });
      const fa = g.p(t, CUE3[3], CUE3[3] + 0.9, 'linear') * (1 - g.p(t, CUE3[4] + 4, CUE3[4] + 5, 'linear'));
      if (fa > 0) g.text.factCard('Em có biết không?', ['Tiktaalik chống người lên giống như em tập chống đẩy!'], fa, { icon: '💪', accent: '#ffb347', x: 70, y: 690, w: 620 });
      g.text.era('Tiktaalik', g.p(t, 0, 1) * (1 - g.p(t, 6, 7)), { sub: 'con cá có cổ và có phổi' });
      return;
    }

    // ============================================================= b4: fin -> leg, descendants
    {
      const partB = g.p(t, CUE4[2] - 0.7, CUE4[2] + 0.8);
      const out = 1 - partB;
      const ts = g.stepped(T, 12);
      // part B backdrop (shore cut-away) — drawn first, the strip covers it before 10.9
      swamp(g, T);
      L.wash(g, '#04222e', 0.8 * out);
      // ---------- part A: limb strip + creature cards
      if (out > 0) {
        ctx.save();
        ctx.globalAlpha = out;
        ctx.translate(0, -90 * partB);
        const step = g.stepped(t, 6);
        const names = ['vây cá', 'vây có xương', 'vây như cánh tay', 'chân có ngón'];
        const cols = ['#9fe0ff', '#9fe08a', '#ffd27a', '#ff9a8a'];
        const CW = 400, CH = 270, GAP = 56, X0 = (L.W - (4 * CW + 3 * GAP)) / 2, CY = 170;
        for (let i = 0; i < 4; i++) {
          const at = 0.3 + i * 1.15;
          const k = g.p(step, at, at + 0.5, 'outBack');
          if (k <= 0) continue;
          const x = X0 + i * (CW + GAP);
          ctx.save();
          ctx.translate(x + CW / 2, CY + CH / 2); ctx.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k); ctx.translate(-(x + CW / 2), -(CY + CH / 2));
          L.card(g, x, CY, CW, CH, { border: cols[i], alpha: Math.min(1, k * 1.4), fill: 'rgba(8,36,50,0.7)' });
          ctx.save(); L.rr(ctx, x, CY, CW, CH, 26); ctx.clip();
          ctx.translate(x + 56, CY + CH / 2); limb(ctx, i, 0.98); ctx.restore();
          ctx.restore();
          g.text.label(names[i], x + CW / 2, CY + CH + 40, { size: 34, color: cols[i], alpha: k });
          if (i < 3) L.arrow(g, x + CW + 6, CY + CH / 2, x + CW + GAP - 6, CY + CH / 2, g.p(step, at + 0.7, at + 1.1), { color: '#ffd27a', w: 6, head: 16 });
        }
        // creature cards
        const BW = 520, BH = 250, BY = 590;
        const ka = g.p(t, CUE4[1], CUE4[1] + 0.7, 'outBack'), kb = g.p(t, CUE4[1] + 2.4, CUE4[1] + 3.1, 'outBack');
        const bx0 = (L.W - (2 * BW + 220)) / 2;
        if (ka > 0) {
          L.card(g, bx0, BY, BW, BH, { border: '#ffb347', alpha: ka, fill: 'rgba(8,36,50,0.7)' });
          ctx.save(); L.rr(ctx, bx0, BY, BW, BH, 26); ctx.clip();
          L.animal(g, 'tik', { x: bx0 + BW / 2, y: BY + 150, length: 500, facing: 'right', t: ts, alpha: ka, tail: { amp: 0.03, hz: 0.7 }, shadow: false });
          ctx.restore();
          g.text.label('Tiktaalik', bx0 + BW / 2, BY + BH + 34, { size: 32, color: '#ffe2a8', alpha: ka });
        }
        L.arrow(g, bx0 + BW + 12, BY + BH / 2, bx0 + BW + 208, BY + BH / 2, g.p(t, CUE4[1] + 1.6, CUE4[1] + 2.3), { color: '#ffd27a' });
        if (kb > 0) {
          const x = bx0 + BW + 220;
          L.card(g, x, BY, BW, BH, { border: '#ff9a8a', alpha: kb, fill: 'rgba(8,36,50,0.7)' });
          ctx.save(); L.rr(ctx, x, BY, BW, BH, 26); ctx.clip();
          L.animal(g, 'acan', { x: x + BW / 2, y: BY + 190, length: 400, facing: 'right', t: ts, alpha: kb, tail: { amp: 0.04, hz: 0.8 }, shadow: false });
          ctx.restore();
          g.text.label('Acanthostega · Ichthyostega', x + BW / 2, BY + BH + 34, { size: 32, color: '#ffd0c8', alpha: kb });
        }
        L.chip(g, 'những động vật bốn chân đầu tiên', 960, 900, { alpha: g.p(t, CUE4[1] + 4.6, CUE4[1] + 5.4) * out, border: '#9fe08a', size: 32 });
        ctx.restore();
      }
      // ---------- part B: Acanthostega at the water's edge, then the parade of descendants
      if (partB > 0) {
        ctx.save();
        ctx.globalAlpha = partB;
        const walk = Math.sin(g.stepped(T, 8) * 3);
        const ax = 1200 + 26 * Math.sin(T * 0.3), ay = 520;
        const pose = L.animal(g, 'acan', { x: ax, y: ay + 6, length: 760, facing: 'right', t: ts, tail: { amp: 0.05, hz: 0.9 }, head: { lift: 0.06 * walk }, breathe: 0.012, shadowScale: 0.7 });
        // water in front of its back half (it is still at home in the water)
        ctx.fillStyle = 'rgba(60,170,170,0.38)';
        ctx.fillRect(0, SURF + 20, 1250, 420);
        const m = g.meta('acan');
        const feet = L.anchor(pose, m, 0.55, 0.9, false);
        if (t > CUE4[2] + 0.4) g.text.label('chân và ngón', 1160, 270, { size: 38, color: '#fff0c8', alpha: g.p(t, CUE4[2] + 0.4, CUE4[2] + 1.2) * (1 - g.p(t, CUE4[3] - 0.2, CUE4[3] + 0.5)), box: true, line: feet });
        L.chip(g, 'vẫn sống nhiều trong nước', 640, 700, { alpha: g.p(t, CUE4[2] + 2.0, CUE4[2] + 2.8) * (1 - g.p(t, CUE4[3] - 0.2, CUE4[3] + 0.5)), border: '#9fe0ff', size: 34 });
        ctx.restore();
      }
      // parade of descendants walking out over the green land (loops forever once started)
      const landA = g.p(t, CUE4[3] - 0.2, CUE4[3] + 0.9);
      if (landA > 0) {
        ctx.save();
        ctx.globalAlpha = landA;
        shoreBg(g, T);
        const cast = [['mam', 230, 0], ['dime', 430, 1], ['hen', 270, 2], ['lyst', 400, 3], ['acan', 340, 4]];
        const tp = Math.max(0, t - CUE4[3]);
        cast.forEach(([key, len, i]) => {
          const x = ((((tp * (110 + i * 9)) + i * 470) % 2500) + 2500) % 2500 - 350;
          const gnd = 800 + 52 * (i % 3);
          L.animal(g, key, { x, y: gnd, length: len, facing: 'right', t: g.stepped(T, 10) + i, silhouette: 0.93, silhouetteColor: '#0d1a14', tail: { amp: 0.04, hz: 1.2 }, walk: { hz: 1.4, amp: 6 }, shadow: false });
        });
        L.chip(g, 'con cháu lan ra khắp đất liền', 960, 200, { alpha: g.p(t, CUE4[3] + 1.0, CUE4[3] + 1.8), border: '#9fe08a', size: 36 });
        L.motes(g, T, { count: 40, color: '#fff6c0', alpha: 0.3, wind: 10, seed: 's2-par-m', size: 2, y0: 200, y1: 800 });
        ctx.restore();
      }
      if (landA < 1) {
        ctx.save();
        ctx.globalAlpha = (1 - landA) * partB;
        swampFront(g, T, { bubbles: 8 });
        ctx.restore();
      }
      g.text.era('Từ vây thành chân', g.p(t, 0, 1) * (1 - g.p(t, CUE4[2], CUE4[2] + 1)), { sub: 'qua hàng triệu năm' });
    }
  },
};
