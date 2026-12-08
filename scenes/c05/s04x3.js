/**
 * scenes/c05/s04x3.js — explore c05s04x3 "Triceratops và tám trăm chiếc răng" (parent c05s04, beats 0–3).
 *
 * Role:      b1 1887: two big fossil horns on a table, "a giant bison" in a thought bubble; more bones turn up,
 *               and a stop-motion morph bison → Triceratops skull → the whole animal ("tưởng là bò rừng!");
 *            b2 cut-away jaw: the parrot-like beak snips a fern, behind it columns of teeth stacked like a
 *               conveyor belt (worn teeth drop, new ones rise), counter "có thể tới khoảng 800 chiếc răng",
 *               only a few in use at a time;
 *            b3 two Triceratops lock horns and push each other gently like water buffaloes (trâu) — no wounds —,
 *               "sừng trên mắt ≈ 1 m", the frill is for show, a hazy T-rex silhouette far away: same time, same place.
 * Inputs:    scene contract (spec §3.1); images triceratops, tyrannosaurus; narration content/explore/c05.json
 *            (c05s04x3). Event times follow the mp3 sentence timing (0.3 s + duration × cumulative character share).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; child-safe (horn-locking is a push-of-war, dust and thuds only); idle loops.
 * Failure:   missing image -> engine placeholder.
 */
import { L, TAU, W, H, FONT, sm, blueprint, panel, rr, star, thought, person, meadowBack, numberCard, bone } from './_explore_wp3.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const sfxB1 = [
  { at: 0.4, name: 'thud', opts: { size: 'small', vol: 0.4 } }, { at: 1.0, name: 'thud', opts: { size: 'small', vol: 0.4, pitch: 0.9 } },
  { at: 3.0, name: 'hum', opts: { dur: 3, vol: 0.15 } },
  { at: 7.8, name: 'thud', opts: { size: 'small', vol: 0.4 } }, { at: 9.0, name: 'thud', opts: { size: 'small', vol: 0.4 } }, { at: 10.2, name: 'thud', opts: { size: 'small', vol: 0.4 } },
  { at: 15.6, name: 'pop', opts: { vol: 0.45 } }, { at: 16.6, name: 'pop', opts: { vol: 0.45, pitch: 1.2 } }, { at: 17.6, name: 'sparkle', opts: { vol: 0.45 } }, { at: 17.9, name: 'chime', opts: { vol: 0.35 } },
];
const popsB2 = Array.from({ length: 6 }, (_, i) => ({ at: 9.4 + i * 0.5, name: 'pop', opts: { vol: 0.25, pitch: 0.9 + i * 0.08 } }));
const sfxB2 = [
  { at: 1.2, name: 'whoosh', opts: { vol: 0.3, pitch: 1.4 } }, { at: 2.2, name: 'whoosh', opts: { vol: 0.3, pitch: 1.4 } }, { at: 3.2, name: 'whoosh', opts: { vol: 0.3, pitch: 1.4 } },
  { at: 4.8, name: 'chime', opts: { vol: 0.25 } }, ...popsB2, { at: 13.9, name: 'chime', opts: { vol: 0.35 } },
];
const sfxB3 = [
  { at: 0.4, name: 'thud', opts: { size: 'big', vol: 0.8 } }, { at: 1.6, name: 'thud', opts: { size: 'big', vol: 0.6 } }, { at: 2.8, name: 'thud', opts: { size: 'big', vol: 0.6 } },
  { at: 4.0, name: 'thud', opts: { size: 'big', vol: 0.5 } }, { at: 5.2, name: 'thud', opts: { size: 'big', vol: 0.5 } },
  { at: 6.8, name: 'pop', opts: { vol: 0.35 } }, { at: 9.0, name: 'sparkle', opts: { vol: 0.35 } },
  { at: 11.6, name: 'roar', opts: { size: 'small', vol: 0.25, pitch: 0.7 } }, { at: 15.2, name: 'chime', opts: { vol: 0.35 } },
];

// ---------------------------------------------------------------- props
function hornFossil(g, x, y, len, rot, a = 1) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(rot); c.scale(len / 300, len / 300); c.lineJoin = 'round';
  const gr = c.createLinearGradient(0, -50, 0, 50); gr.addColorStop(0, '#f1e2bb'); gr.addColorStop(0.6, '#c9ad78'); gr.addColorStop(1, '#8a6e42');
  c.fillStyle = gr; c.strokeStyle = '#5a4528'; c.lineWidth = 5;
  // a curved, tapering horn: thick base on the left, tip curling up on the right
  c.beginPath(); c.moveTo(-150, -40); c.quadraticCurveTo(-40, -52, 60, -30); c.quadraticCurveTo(130, -14, 164, -64); c.quadraticCurveTo(150, 4, 80, 30); c.quadraticCurveTo(-30, 52, -150, 44); c.quadraticCurveTo(-170, 2, -150, -40); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = 'rgba(60,40,20,0.55)'; c.beginPath(); c.moveTo(120, -22); c.quadraticCurveTo(144, -26, 164, -64); c.quadraticCurveTo(150, -4, 118, 12); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(90,70,40,0.5)'; c.lineWidth = 3;
  for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(-132 + i * 34, -38 + i * 3); c.quadraticCurveTo(-120 + i * 34, 0, -132 + i * 34, 40 - i * 4); c.stroke(); }
  c.restore();
}

/** Side-view bison silhouette (facing right), feet at (x,y), length len. */
function bison(g, x, y, len, a, color = '#4a3220', T = 0) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(len / 400, len / 400); c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = color; c.strokeStyle = '#1f130a'; c.lineWidth = 4;
  // body with a big hump + shaggy front
  c.beginPath(); c.moveTo(-150, -70); c.quadraticCurveTo(-130, -190, -20, -200); c.quadraticCurveTo(80, -210, 120, -140); c.quadraticCurveTo(160, -120, 168, -70); c.lineTo(160, -40); c.lineTo(-140, -40); c.closePath(); c.fill(); c.stroke();
  // head (low) + horns
  c.beginPath(); c.moveTo(150, -150); c.quadraticCurveTo(210, -130, 214, -78); c.quadraticCurveTo(200, -56, 170, -64); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = '#efe3c0'; c.lineWidth = 9; c.beginPath(); c.moveTo(184, -128); c.quadraticCurveTo(212, -170, 190, -190); c.stroke();
  c.strokeStyle = '#1f130a'; c.lineWidth = 12; for (const lx of [-120, -90, 110, 140]) { c.beginPath(); c.moveTo(lx, -50); c.lineTo(lx + 3 * Math.sin(T * 2 + lx), 2); c.stroke(); }
  c.fillStyle = '#fff'; c.beginPath(); c.arc(190, -98, 4, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 3; for (let i = 0; i < 10; i++) { c.beginPath(); c.moveTo(60 + i * 10, -190 + i * 4); c.lineTo(50 + i * 10, -130); c.stroke(); }
  c.restore();
}

/** Triceratops skull in side view facing right, centre (x,y), length len. */
function trikeSkull(g, x, y, len, a = 1) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(len / 400, len / 400); c.lineJoin = 'round';
  const gr = c.createLinearGradient(-200, -150, 200, 100); gr.addColorStop(0, '#f6ecce'); gr.addColorStop(1, '#b9a374');
  c.fillStyle = gr; c.strokeStyle = '#6a5636'; c.lineWidth = 5;
  // frill (big fan)
  c.beginPath(); c.moveTo(-60, -20); c.quadraticCurveTo(-190, -240, -90, -250); c.quadraticCurveTo(10, -270, 20, -120); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#dccb9a';
  for (let i = 0; i < 9; i++) { const a2 = 3.9 + i * 0.32; c.beginPath(); c.arc(-80 + Math.cos(a2) * 128, -140 + Math.sin(a2) * 118, 9, 0, TAU); c.fill(); c.stroke(); }
  c.fillStyle = gr;
  // skull + beak
  c.beginPath(); c.moveTo(-70, -90); c.quadraticCurveTo(60, -140, 150, -70); c.quadraticCurveTo(200, -40, 196, 0); c.quadraticCurveTo(170, 20, 120, 18); c.lineTo(40, 40); c.quadraticCurveTo(-30, 50, -70, 20); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#c64a4a'; c.beginPath(); c.moveTo(190, -50); c.quadraticCurveTo(236, -20, 214, 22); c.quadraticCurveTo(190, 18, 170, 2); c.closePath(); c.fill(); c.stroke();     // parrot beak
  // horns
  c.fillStyle = '#fff6dc';
  c.beginPath(); c.moveTo(40, -100); c.quadraticCurveTo(150, -150, 300, -190); c.lineTo(286, -166); c.quadraticCurveTo(160, -110, 70, -76); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(130, -70); c.quadraticCurveTo(210, -90, 244, -120); c.lineTo(232, -96); c.quadraticCurveTo(200, -60, 150, -50); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#2a2016'; c.beginPath(); c.ellipse(60, -58, 14, 16, 0, 0, TAU); c.fill();
  c.restore();
}

// ---------------------------------------------------------------- b1: 1887
function b1(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  // old museum room: warm wood wall + table
  const bg = g.layer('t1-room', W, H, (c) => {
    const w = c.createLinearGradient(0, 0, 0, 800); w.addColorStop(0, '#3a2a1c'); w.addColorStop(1, '#5a4228'); c.fillStyle = w; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(0,0,0,0.18)'; for (let i = 0; i < 20; i++) c.fillRect(i * 100 + 14, 0, 4, 780);
    c.fillStyle = '#2a1c10'; c.fillRect(0, 760, W, 320);
    const tb = c.createLinearGradient(0, 760, 0, 1000); tb.addColorStop(0, '#8a5a30'); tb.addColorStop(1, '#5a3a1c'); c.fillStyle = tb; c.fillRect(120, 760, 1100, 60);
    c.fillStyle = '#3a2412'; c.fillRect(160, 820, 40, 260); c.fillRect(1140, 820, 40, 260);
    // window with light
    c.fillStyle = '#d8ecff'; c.fillRect(1500, 100, 300, 360); c.strokeStyle = '#2a1c10'; c.lineWidth = 12; c.strokeRect(1500, 100, 300, 360); c.beginPath(); c.moveTo(1650, 100); c.lineTo(1650, 460); c.moveTo(1500, 280); c.lineTo(1800, 280); c.stroke();
  });
  ctx.drawImage(bg, 0, 0, W, H);
  g.fx.glow(1650, 280, 700, '#fff0c8', 0.28);
  L.motes(g, T, { count: 40, color: '#ffe9b8', alpha: 0.35, wind: 6, y0: 120, y1: 760, seed: 't1-motes', size: 2.4 });
  const beforeMorph = 1 - g.p(t, 15.3, 15.9);
  if (beforeMorph > 0) {
    ctx.save(); ctx.globalAlpha = beforeMorph;
    // two horns on the table (thud into place)
    const h1 = g.p(t, 0.3, 0.7, 'inQuad'), h2 = g.p(t, 0.9, 1.3, 'inQuad');
    hornFossil(g, 360, 744 - 260 * (1 - h1), 380, -0.08, g.p(t, 0.2, 0.4));
    hornFossil(g, 700, 744 - 260 * (1 - h2), 380, 0.06, g.p(t, 0.8, 1.0));
    L.chip(g, '1887: hai chiếc sừng hóa thạch', 520, 480, { alpha: g.p(t, 1.0, 2.0) * (1 - g.p(t, 7.4, 8.0)), border: '#ffe2a8', size: 40, icon: '🦴' });
    // more bones turn up (7.6 -> 11): skull parts slide onto the table
    const parts = [[300, 7.8], [560, 9.0], [820, 10.2]];
    parts.forEach(([px, t0], i) => {
      const k = g.p(t, t0, t0 + 0.5, 'outBack');
      if (k <= 0) return;
      ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.6); ctx.translate(px, 740 - 30 * (1 - k));
      ctx.fillStyle = '#e6d6a8'; ctx.strokeStyle = '#6a5636'; ctx.lineWidth = 5;
      if (i === 0) { ctx.beginPath(); ctx.ellipse(0, -30, 120, 54, 0, Math.PI, TAU); ctx.fill(); ctx.stroke(); for (let k2 = 0; k2 < 7; k2++) { ctx.fillStyle = '#d4c08a'; ctx.beginPath(); ctx.arc(-100 + k2 * 33, -34 - 20 * Math.sin(k2 / 6 * 3.1), 9, 0, TAU); ctx.fill(); ctx.stroke(); } }
      if (i === 1) { ctx.beginPath(); ctx.moveTo(-70, 0); ctx.quadraticCurveTo(-60, -90, 40, -70); ctx.quadraticCurveTo(100, -30, 60, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#c64a4a'; ctx.beginPath(); ctx.moveTo(60, -40); ctx.quadraticCurveTo(110, -10, 80, 8); ctx.lineTo(50, -4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      if (i === 2) { bone(ctx, -70, -14, 70, -10, 24); }
      ctx.restore();
    });
    L.chip(g, 'tìm thêm xương…', 560, 480, { alpha: g.p(t, 7.8, 8.8) * (1 - g.p(t, 11.0, 11.8)), border: '#ffe2a8', size: 40, icon: '⛏️' });
    // the scientist, thought bubble: first a bison, then a skull (7.6 -> 15)
    person(g, 1100, 1000, 380, { kind: 'man', hat: true, t: T, alpha: 1 });
    const bk = g.p(t, 2.4, 3.4);
    thought(g, 1360, 380, 280, bk, { x: 1160, y: 640 });
    const bisonA = bk * (1 - g.p(t, 7.6, 8.6));
    bison(g, 1330, 470, 420, bisonA, '#4a3220', T);
    const skA = g.p(t, 9.4, 10.4) * bk;
    trikeSkull(g, 1350, 400, 280, skA * (1 - g.p(t, 14.8, 15.4)));
    L.chip(g, 'bò rừng khổng lồ?', 1360, 650, { alpha: g.p(t, 3.2, 4.2) * (1 - g.p(t, 7.6, 8.4)), border: '#ffb347', size: 38, icon: '🦬' });
    L.chip(g, 'không phải bò rừng!', 1360, 650, { alpha: g.p(t, 8.6, 9.6) * (1 - g.p(t, 12.6, 13.4)), border: '#ff7a6a', size: 36, icon: '✗', color: '#ffd9d2' });
    L.chip(g, 'là sừng Triceratops', 1360, 650, { alpha: g.p(t, 11.2, 12.4) * (1 - g.p(t, 15.0, 15.6)), border: '#6fbf6a', size: 38, icon: '✔' });
    ctx.restore();
  }
  // ---- the stop-motion morph (15.5 -> end): bison -> skull -> whole Triceratops
  const mk = g.p(t, 15.3, 15.9);
  if (mk > 0) {
    ctx.save(); ctx.globalAlpha = mk;
    L.iris(g, g.p(t, 15.3, 16.3), () => {
      const f = meadowBack(g, T, { ax: 8, dim: 0.15 });
      f.done();
    }, { cx: 960, cy: 600, maxR: 1500 });
    const st = t < 16.5 ? 0 : t < 17.5 ? 1 : 2;
    const flash = [15.6, 16.6, 17.6].map((t0) => g.p(t, t0, t0 + 0.12, 'linear') * (1 - g.p(t, t0 + 0.12, t0 + 0.5, 'linear')));
    if (st === 0) bison(g, 960, 760, 760, 1, '#4a3220', T);
    if (st === 1) trikeSkull(g, 960, 640, 640, 1);
    if (st === 2) L.animal(g, 'trike', { x: 960, y: 800, ppm: 100, facing: 'right', t: sm(g, T, 12), head: { lift: 0.05 }, tail: { amp: 0.03, hz: 0.45 }, shadowScale: 0.9 });
    flash.forEach((fa, i) => { if (fa > 0) { g.fx.flash(0.35 * fa, '#fff6d0'); star(g, 960 + (i - 1) * 260, 420, 120 * fa, fa); } });
    L.chip(g, 'tưởng là bò rừng!', 960, 150, { alpha: g.p(t, 15.7, 16.4) * (1 - g.p(t, 17.4, 18.0)), border: '#ffb347', size: 46, icon: '🦬' });
    L.chip(g, 'Triceratops = mặt ba sừng', 960, 150, { alpha: g.p(t, 17.6, 18.4), border: '#6fbf6a', size: 46, icon: '🦕' });
    ctx.restore();
  }
  g.text.era('Năm 1887', g.p(t, 0, 1), { sub: 'hai chiếc sừng bí ẩn' });
}

// ---------------------------------------------------------------- b2: the dental batteries
function jawCut(g, T, t) {
  const ctx = g.ctx;
  // jaw outline (cut-away skin)
  const grd = ctx.createLinearGradient(0, 250, 0, 800); grd.addColorStop(0, '#5f9a62'); grd.addColorStop(1, '#2f6a44');
  ctx.fillStyle = grd; ctx.strokeStyle = '#1f4a30'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(300, 360); ctx.quadraticCurveTo(540, 250, 1200, 290); ctx.quadraticCurveTo(1600, 320, 1700, 560); ctx.quadraticCurveTo(1650, 780, 1200, 800); ctx.quadraticCurveTo(700, 820, 420, 700); ctx.quadraticCurveTo(330, 640, 310, 560); ctx.closePath(); ctx.fill(); ctx.stroke();
  // cut-away window showing the tooth batteries
  ctx.fillStyle = '#1a0f12'; rr(ctx, 700, 380, 860, 340, 40); ctx.fill();
  ctx.strokeStyle = '#ffd9b0'; ctx.lineWidth = 6; ctx.stroke();
  // gum band at the bottom of the window
  ctx.fillStyle = '#c9707a'; rr(ctx, 720, 640, 820, 60, 20); ctx.fill();
}

function batteries(g, T, t, k) {
  const ctx = g.ctx;
  if (k <= 0) return;
  const COLS = 9, ROWS = 5, X0 = 770, DX = 90, Y0 = 640, DY = 46;
  ctx.save(); ctx.globalAlpha = k;
  for (let i = 0; i < COLS; i++) {
    const inUse = i === 2 || i === 3;                       // only a few columns work at a time
    const ph = ((sm(g, T * 0.5, 6) + i * 0.21) % 1);
    for (let r = 0; r < ROWS; r++) {
      const y = Y0 - (r + ph) * DY;
      const worn = r === ROWS - 1;
      const a = r === ROWS - 1 ? 1 - ph : r === 0 ? ph : 1;
      ctx.save(); ctx.globalAlpha = k * clamp(a, 0, 1);
      ctx.translate(X0 + i * DX + 30, y);
      const grad = ctx.createLinearGradient(-20, 0, 20, 0); grad.addColorStop(0, worn ? '#c9b680' : '#fff6dc'); grad.addColorStop(1, worn ? '#9a8658' : '#e2d3a2');
      ctx.fillStyle = grad; ctx.strokeStyle = '#6a5636'; ctx.lineWidth = 3;
      rr(ctx, -24, -18, 48, 34, 10); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(100,80,50,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -2); ctx.lineTo(14, -2); ctx.stroke();
      ctx.restore();
    }
    if (inUse) g.fx.glow(X0 + i * DX + 30, 400 + 20, 70, '#ffe2a8', 0.35 * k * g.p(t, 14.4, 15.4));
  }
  ctx.restore();
}

function b2(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  blueprint(g, T, { gx: 1000, gy: 500, gr: 1000, top: '#10281c', bottom: '#06120c', glow: '#2a8a58' });
  jawCut(g, T, t);
  // the beak (parrot-like) at the left, snips a fern: three snips (1.2, 2.2, 3.2)
  const snip = (t0) => g.p(t, t0, t0 + 0.12, 'linear') * (1 - g.p(t, t0 + 0.12, t0 + 0.4, 'linear'));
  const open = 0.15 + 0.5 * (snip(1.2) + snip(2.2) + snip(3.2)) * 0 + 0.0;
  const sn = Math.max(snip(1.2), snip(2.2), snip(3.2));
  const jawOpen = 0.55 * (1 - sn) * (t > 0.6 && t < 3.6 ? 1 : 0.25);
  void open;
  ctx.save(); ctx.translate(310, 520);
  // upper beak (hooked) and lower beak
  ctx.fillStyle = '#c64a4a'; ctx.strokeStyle = '#6a2020'; ctx.lineWidth = 6; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(40, -60); ctx.quadraticCurveTo(-60, -80, -120, -10); ctx.quadraticCurveTo(-110, 14, -86, 10); ctx.quadraticCurveTo(-30, -30, 40, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(40, 20); ctx.rotate(jawOpen); ctx.translate(-40, -20);
  ctx.beginPath(); ctx.moveTo(40, 0); ctx.quadraticCurveTo(-30, 10, -78, 38); ctx.quadraticCurveTo(-60, 60, 40, 70); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  // the fern frond held in the beak: leaflets near the beak vanish after each snip and fall
  const nsn = (t > 1.2 ? 1 : 0) + (t > 2.2 ? 1 : 0) + (t > 3.2 ? 1 : 0);
  const fade = 1 - g.p(t, 3.8, 4.4);
  ctx.save(); ctx.globalAlpha = fade; ctx.lineCap = 'round';
  const stem = (u) => ({ x: 20 + u * 190, y: 450 + u * 80 + 10 * Math.sin(u * 5 + T * 0.8) });
  ctx.strokeStyle = '#2f7a40'; ctx.lineWidth = 9; ctx.beginPath(); for (let k = 0; k <= 20; k++) { const p = stem(k / 20 * (1 - nsn * 0.1)); if (k) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); } ctx.stroke();
  for (let k = 0; k < 24; k++) {
    const u = k / 23;
    if (u > 1 - nsn * 0.1) continue;
    const p = stem(u), len = 70 * (1 - 0.35 * u);
    for (const sd of [-1, 1]) {
      ctx.strokeStyle = (k + (sd > 0 ? 1 : 0)) % 2 ? '#4fa05a' : '#3f8a4a'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(p.x + 10, p.y + sd * len * 0.6, p.x + 34, p.y + sd * len); ctx.stroke();
    }
  }
  ctx.restore();
  for (let i = 0; i < 3; i++) {
    const t0 = 1.2 + i, k = g.p(t, t0 + 0.1, t0 + 1.2, 'inQuad');
    if (k > 0 && k < 1) {
      const p = stem(1 - (i + 1) * 0.1);
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#4fa05a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      for (let q = 0; q < 3; q++) { const px = p.x - 12 + q * 14, py = p.y + 40 * k * (1 + q * 0.3) + 180 * k * k + q * 10; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 28, py + 22 + 10 * k); ctx.stroke(); }
      ctx.restore();
    }
  }
  L.chip(g, 'mỏ như mỏ vẹt', 330, 250, { alpha: g.p(t, 0.5, 1.5) * (1 - g.p(t, 4.2, 5.0)), border: '#ff8a8a', size: 40, icon: '🦜' });
  L.chip(g, 'cắt cây dương xỉ', 330, 840, { alpha: g.p(t, 1.4, 2.4) * (1 - g.p(t, 4.2, 5.0)), border: '#6fbf6a', size: 36, icon: '🌿' });
  // teeth batteries
  const bk = g.p(t, 4.7, 5.8);
  batteries(g, T, t, bk);
  L.chip(g, 'răng xếp chồng như băng chuyền', 1130, 330, { alpha: g.p(t, 5.0, 6.0) * (1 - g.p(t, 12.0, 12.8)), border: '#ffe2a8', size: 38, icon: '🏭' });
  L.chip(g, 'răng mòn thì rụng, răng mới mọc lên!', 1130, 330, { alpha: g.p(t, 9.0, 10.0) * (1 - g.p(t, 12.0, 12.8)), border: '#9fe0ff', size: 36, icon: '🔄' });
  // counter
  const ck = g.p(t, 13.8, 14.8);
  if (ck > 0) {
    const n = Math.round(800 * g.p(t, 14.0, 17.0, 'outCubic'));
    numberCard(g, 1130, 200, 520, `≈ ${n}`, 'chiếc răng (có thể)', ck, { h: 190, bigSize: 90, border: '#ffb454' });
    L.chip(g, 'chỉ một ít được dùng cùng lúc', 1130, 815, { alpha: g.p(t, 15.0, 16.0), border: '#ffe2a8', size: 36, icon: '☝️' });
  }
  g.text.era('Hàm răng Triceratops', g.p(t, 0, 1), { sub: 'cắt cây · nghiền lá' });
  void H; void panel; void star; void thought; void person; void FONT;
}

// ---------------------------------------------------------------- b3: horns locked
function b3(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  const f = meadowBack(g, T, { ax: 12 });
  const GY = 880, LEN = 900;
  // push of war: both lean in and sway in steps; the horns overlap at the centre
  const sw = Math.sin(sm(g, T * 3, 6) * 1.0);
  const sway = 12 * sw;
  const xa = 540 + sway, xb = 1380 + sway;
  // hazy T-rex far away (11.2 +)
  const rk = g.p(t, 11.0, 12.6);
  L.animal(g, 'trex', { x: 1730, y: 590, ppm: 30, facing: 'left', haze: 1, silhouette: 0.55, silhouetteColor: '#8a7480', t: sm(g, T, 8), shadow: false, alpha: rk, head: { lift: 0.04 }, tail: { amp: 0.02, hz: 0.3 } });
  L.animal(g, 'trike', { x: xa, y: GY, length: LEN, facing: 'right', t: sm(g, T, 12), tilt: 0.03, head: { lift: -0.1 }, tail: { amp: 0.03, hz: 0.6 }, shadowScale: 0.9 });
  L.animal(g, 'trike', { x: xb, y: GY, length: LEN, facing: 'left', t: sm(g, T, 12) + 1, tilt: 0.03, head: { lift: -0.1 }, tail: { amp: 0.03, hz: 0.6 }, shadowScale: 0.9, tint: '#e8d8b8' });
  // dust at the feet each push
  [0.4, 1.6, 2.8, 4.0, 5.2].forEach((t0, i) => { L.puff(g, 420 + (i % 2) * 60, GY + 6, t - t0, 90, '#d9c590'); L.puff(g, 1500 - (i % 2) * 60, GY + 6, t - t0, 90, '#d9c590'); });
  // like two water buffaloes pushing: a small inset
  const ik = g.p(t, 1.6, 2.6) * (1 - g.p(t, 6.2, 7.0));
  if (ik > 0.01) {
    panel(g, 700, 140, 520, 330, 0.85 * ik, '#ffe2a8');
    ctx.save(); ctx.globalAlpha = ik;
    const bs = 4 * Math.sin(sm(g, T * 3, 6));
    bison(g, 840 + bs, 380, 220, 1, '#3a3a40', T);
    ctx.save(); ctx.translate(1100 - bs, 0); ctx.scale(-1, 1); bison(g, 0, 380, 220, 1, '#4a3a34', T); ctx.restore();
    ctx.restore();
    L.chip(g, 'như hai con trâu thi sức', 960, 500, { alpha: ik, border: '#ffe2a8', size: 36, icon: '🐃' });
  }
  L.chip(g, 'đẩy nhau thật nhẹ nhàng', 960, 210, { alpha: g.p(t, 0.4, 1.4) * (1 - g.p(t, 1.6, 2.2)), border: '#ffe2a8', size: 40, icon: '🤝' });
  // brow horn measure + frill for show
  const hk = g.p(t, 6.6, 7.6) * (1 - g.p(t, 10.8, 11.6));
  if (hk > 0) {
    const sc = LEN / 1400;
    const base = { x: xa + (1130 - 700) * sc, y: GY + (150 - 568) * sc }, tip = { x: xa + (1395 - 700) * sc, y: GY + (172 - 568) * sc };
    ctx.save(); ctx.globalAlpha = hk; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(base.x, base.y - 36); ctx.lineTo(tip.x, tip.y - 36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(base.x, base.y - 52); ctx.lineTo(base.x, base.y - 20); ctx.moveTo(tip.x, tip.y - 52); ctx.lineTo(tip.x, tip.y - 20); ctx.stroke();
    ctx.restore();
    L.chip(g, 'sừng trên mắt dài khoảng 1 m', (base.x + tip.x) / 2, base.y - 100, { alpha: hk, border: '#ffe2a8', size: 38, icon: '📏' });
  }
  const fk = g.p(t, 8.8, 9.8) * (1 - g.p(t, 12.0, 12.8));
  if (fk > 0) {
    const sc = LEN / 1400;
    const fc = { x: xa + (1010 - 700) * sc, y: GY + (130 - 568) * sc };
    for (let i = 0; i < 3; i++) g.fx.glow(fc.x + Math.sin(T * 2 + i) * 30, fc.y + i * 24, 120, ['#ff7a9a', '#ffd24a', '#6fd0ff'][i], 0.25 * fk);
    star(g, fc.x + 40 * Math.sin(T * 3), fc.y - 40, 40 * fk, fk * (0.6 + 0.4 * Math.sin(T * 5)));
    L.chip(g, 'cái diềm cổ để khoe', fc.x, fc.y - 130, { alpha: fk, border: '#ff7a9a', size: 38, icon: '✨' });
  }
  L.chip(g, 'xa xa trong sương: một bóng T-rex', 1500, 400, { alpha: g.p(t, 11.4, 12.4) * (1 - g.p(t, 14.6, 15.2)), border: '#ffb347', size: 36, icon: '🌫️' });
  L.chip(g, 'cùng thời, cùng nơi với T-rex', 960, 160, { alpha: g.p(t, 14.9, 15.9), border: '#6fbf6a', size: 46, icon: '📍' });
  L.chip(g, 'Bắc Mỹ · khoảng 68 triệu năm trước', 960, 235, { alpha: g.p(t, 15.7, 16.7), border: '#ffe2a8', size: 34 });
  f.done();
  g.text.era('Triceratops', g.p(t, 0, 1), { sub: 'thi sức bằng sừng' });
}

export default {
  id: 'c05s04x3',
  images: { trike: 'c05/triceratops', trex: 'c05/tyrannosaurus' },
  ambient: { name: 'wind', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 12, hint: 'Bấm để xem hàm răng!', hotspot: { x: 960, y: 560 }, sfx: sfxB1 },
    { id: 'b2', duration: 12, hint: 'Bấm để xem thi sức!', hotspot: { x: 1130, y: 520 }, sfx: sfxB2 },
    { id: 'b3', duration: 12, hint: 'Bấm để khám phá tiếp!', hotspot: { x: 960, y: 560 }, sfx: sfxB3 },
  ],
  render(g, b, t) {
    if (b < 0) { b1(g, 0.01); return; }
    if (b === 0) b1(g, t);
    else if (b === 1) b2(g, t);
    else b3(g, t);
    if (b >= 1) L.wash(g, '#04080f', 0.5 * (1 - g.p(t, 0, 0.5)));
  },
};
