/**
 * scenes/c05/s02x3.js — explore c05s02x3 "Mỏ xương Allosaurus" (parent c05s02, from beat 3 = the last beat).
 *
 * Role:      b1 a dig site on a Utah hillside (tents, string grid, a pit full of bones): counters "12.000 chiếc xương"
 *               and "ít nhất 46 con Allosaurus", close-up of the tools in stop-motion (brush, small pick), then a bone is
 *               wrapped in white plaster "như bó bột", slides up a plank and rides away on a truck;
 *            b2 close-up of the Allosaurus head (puppet): a serrated tooth next to a bread knife, an old tooth drops
 *               and a new one rises, then the camera pulls back to the whole animal in the Jurassic forest
 *               (8,5 m · 2 tấn) with hazy Stegosaurus and Brachiosaurus neighbours.
 * Inputs:    scene contract (spec §3.1); images allosaurus, stegosaurus, brachiosaurus; narration
 *            content/explore/c05.json (c05s02x3). Event times follow the mp3 sentence timing.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic (all randomness seeded, baked layers via g.layer); the zoom is a pure
 *            function of t; frames beyond the last event keep idling.
 * Failure:   missing image -> engine placeholder.
 */
import { L, TAU, W, H, FONT, sm, jurassic, atmosphereJur, panel, rr, star, kid, numberCard, bone, person, strataBlock } from './_explore_wp3.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const sfxB1 = [
  { at: 0.5, name: 'wind', opts: { dur: 6, vol: 0.2 } }, { at: 1.2, name: 'chirp', opts: { vol: 0.15 } },
  { at: 5.3, name: 'pop', opts: { vol: 0.3 } }, { at: 8.2, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } },
  { at: 11.9, name: 'whoosh', opts: { vol: 0.2, pitch: 1.4 } }, { at: 12.9, name: 'whoosh', opts: { vol: 0.2, pitch: 1.4 } }, { at: 13.9, name: 'whoosh', opts: { vol: 0.2, pitch: 1.4 } },
  ...[14.3, 14.7, 15.1].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.3 } })),
  { at: 16.2, name: 'pop', opts: { vol: 0.35 } }, { at: 17.0, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } }, { at: 18.0, name: 'chime', opts: { vol: 0.3 } },
  { at: 19.2, name: 'thud', opts: { size: 'small', vol: 0.5 } },
  { at: 19.8, name: 'rumble', opts: { dur: 2, vol: 0.3 } },
];
const sfxB2 = [
  { at: 0.4, name: 'roar', opts: { size: 'small', vol: 0.3 } },
  { at: 3.2, name: 'sparkle', opts: { vol: 0.3 } },
  { at: 8.8, name: 'pop', opts: { vol: 0.4, pitch: 0.7 } }, { at: 9.5, name: 'pop', opts: { vol: 0.4, pitch: 1.2 } },
  { at: 11.4, name: 'whoosh', opts: { vol: 0.35 } }, { at: 12.4, name: 'thud', opts: { size: 'small', vol: 0.4 } },
  { at: 16.0, name: 'chime', opts: { vol: 0.3 } },
];

// ---------------------------------------------------------------- dig site
/** Baked backdrop: dusty sky, mesas, strata hillside, tents, pit floor and string grid. */
function digBack(g, T) {
  const ctx = g.ctx;
  const bg = g.layer('dig-bg', W, H, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 620);
    sky.addColorStop(0, '#5f97c2'); sky.addColorStop(0.7, '#e9d3a6'); sky.addColorStop(1, '#f4dcae');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    L.ridge(c, 'dig-far', { base: 600, amp: 120, color: '#c79a73', fade: '#e4c298', freq: 0.4, bottom: 700 });
    L.mesa(c, 380, 640, 520, 200, { seed: 'dm1', colors: ['#c27a55', '#d99a68', '#a9654a'] });
    L.mesa(c, 1180, 640, 700, 250, { seed: 'dm2', colors: ['#c8855b', '#e0a470', '#ad6a4c'] });
    L.ridge(c, 'dig-mid', { base: 690, amp: 70, color: '#bb8a5e', fade: '#a2704a', freq: 0.8, bottom: 800 });
    // the dig hillside: strata slope from the right, a flat pit floor below
    c.save();
    c.beginPath(); c.moveTo(1920, 360); c.lineTo(1250, 560); c.lineTo(760, 700); c.lineTo(0, 730); c.lineTo(0, 1080); c.lineTo(1920, 1080); c.closePath(); c.clip();
    strataBlock(c, 0, 340, 1920, 760, 'utah', 'dig-strata');
    c.restore();
    // pit floor (flatter, sunlit sand)
    const fl = c.createLinearGradient(0, 740, 0, 1080);
    fl.addColorStop(0, '#d8b682'); fl.addColorStop(1, '#8e6a3e');
    c.fillStyle = fl;
    c.beginPath(); c.moveTo(0, 760); c.quadraticCurveTo(900, 730, 1920, 790); c.lineTo(1920, 1080); c.lineTo(0, 1080); c.closePath(); c.fill();
    const r = g.rng('dig-speck');
    for (let i = 0; i < 520; i++) { const y = 780 + r() * 300; c.fillStyle = r() < 0.5 ? 'rgba(255,240,200,0.25)' : 'rgba(80,50,20,0.25)'; const s = 1 + r() * 4 * (y - 760) / 320; c.beginPath(); c.ellipse(r() * W, y, s * 1.8, s, 0, 0, TAU); c.fill(); }
    // tents on the slope
    const tent = (x, y, s, col) => {
      c.fillStyle = col; c.strokeStyle = 'rgba(60,40,20,0.7)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x - 70 * s, y); c.lineTo(x, y - 80 * s); c.lineTo(x + 70 * s, y); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = 'rgba(30,20,10,0.65)'; c.beginPath(); c.moveTo(x - 14 * s, y); c.lineTo(x, y - 40 * s); c.lineTo(x + 14 * s, y); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.moveTo(x, y - 80 * s); c.lineTo(x - 30 * s, y); c.stroke();
    };
    tent(1480, 720, 1.2, '#f2ead6'); tent(1680, 745, 1.0, '#e3d4b0');
    // flags on the tents
    c.strokeStyle = '#4a3a28'; c.lineWidth = 3; c.beginPath(); c.moveTo(1480, 624); c.lineTo(1480, 590); c.stroke();
    c.fillStyle = '#d9382a'; c.beginPath(); c.moveTo(1480, 590); c.lineTo(1512, 598); c.lineTo(1480, 608); c.closePath(); c.fill();
  });
  ctx.drawImage(bg, 0, 0, W, H);
  // drifting dust + sun haze
  g.fx.glow(1500, 120, 800, '#fff0c0', 0.3);
  L.motes(g, T, { count: 50, color: '#fff0c8', alpha: 0.35, wind: 16, y0: 300, y1: 960, seed: 'dig-dust', size: 2.6 });
}

/** String grid: 4×3 cells in perspective on the pit floor, with stakes. */
function stringGrid(g, k) {
  if (k <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha = k;
  const pts = (u, v) => ({ x: 120 + u * 1500 + v * 80, y: 800 + v * 190 - u * 20 });
  c.strokeStyle = 'rgba(255,250,235,0.9)'; c.lineWidth = 2.5;
  for (let i = 0; i <= 5; i++) { const a = pts(i / 5, 0), b = pts(i / 5, 1); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
  for (let j = 0; j <= 3; j++) { const a = pts(0, j / 3), b = pts(1, j / 3); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
  c.fillStyle = '#6a4a28';
  for (let i = 0; i <= 5; i++) for (let j = 0; j <= 3; j += 3) { const p = pts(i / 5, j / 3); c.fillRect(p.x - 4, p.y - 22, 8, 26); c.fillStyle = '#d9382a'; c.fillRect(p.x - 4, p.y - 22, 8, 7); c.fillStyle = '#6a4a28'; }
  c.restore();
}

/** Seeded jumble of fossil bones in the pit (long bones, ribs, a vertebra, a skull). */
function boneJumble(g, T, reveal = 1) {
  const c = g.ctx;
  const r = g.rng('jumble');
  const items = [];
  for (let i = 0; i < 16; i++) items.push({ x: 160 + r() * 1280, y: 840 + r() * 130, a: (r() - 0.5) * 1.1, l: 70 + r() * 110, w: 11 + r() * 8, kind: r() < 0.25 ? 'rib' : 'long' });
  items.sort((p, q) => p.y - q.y);
  c.save(); c.globalAlpha = reveal;
  for (const b of items) {
    const x1 = b.x + Math.cos(b.a) * b.l, y1 = b.y + Math.sin(b.a) * b.l * 0.35;
    // soft ground shadow
    c.fillStyle = 'rgba(40,24,10,0.3)'; c.beginPath(); c.ellipse((b.x + x1) / 2, (b.y + y1) / 2 + 9, b.l * 0.55, 8, 0, 0, TAU); c.fill();
    if (b.kind === 'rib') {
      c.strokeStyle = '#efe3c4'; c.lineWidth = b.w * 0.8; c.lineCap = 'round';
      c.beginPath(); c.arc(b.x + b.l * 0.4, b.y - 8, b.l * 0.5, 2.7, 5.2, false); c.stroke();
    } else bone(c, b.x, b.y, x1, y1, b.w, '#efe3c4', 'rgba(120,96,60,0.55)');
  }
  // a skull silhouette lying on its side
  c.fillStyle = '#e8dcbc'; c.strokeStyle = 'rgba(120,96,60,0.7)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(1080, 920); c.quadraticCurveTo(1090, 860, 1180, 850); c.quadraticCurveTo(1290, 846, 1330, 888); c.lineTo(1300, 930); c.quadraticCurveTo(1200, 944, 1080, 920); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#2a1c10'; c.beginPath(); c.ellipse(1200, 880, 22, 15, -0.2, 0, TAU); c.fill();
  c.fillStyle = '#f8f0dc'; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(1240 + i * 14, 928); c.lineTo(1246 + i * 14, 944); c.lineTo(1252 + i * 14, 928); c.closePath(); c.fill(); }
  c.restore();
  void T;
}

/** Kneeling worker (silhouette with a warm rim light). tool: 'brush' | 'pick'. phase drives the arm. */
function digger(g, x, y, h, tool, phase, a = 1) {
  const c = g.ctx;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(h / 100, h / 100);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const draw = (col, grow) => {
    c.strokeStyle = col; c.fillStyle = col;
    c.lineWidth = 7 + grow;
    c.beginPath(); c.moveTo(-6, -20); c.lineTo(8, -4); c.lineTo(22, -2); c.moveTo(4, -22); c.lineTo(18, -4); c.stroke();     // kneeling legs
    c.beginPath(); c.moveTo(-8, -26); c.lineTo(18, -62); c.lineTo(34, -58); c.lineTo(10, -22); c.closePath(); c.fill();            // torso leaning forward
    c.beginPath(); c.ellipse(32, -72, 9 + grow * 0.4, 10 + grow * 0.4, 0, 0, TAU); c.fill();                                       // head
    c.beginPath(); c.ellipse(32, -80, 16 + grow * 0.4, 3 + grow * 0.3, 0, 0, TAU); c.fill();                                       // hat brim
    c.beginPath(); c.ellipse(32, -82, 8, 6, 0, Math.PI, TAU); c.fill();
    c.lineWidth = 5 + grow;
    const sw = Math.sin(phase * TAU);
    const hx = 58 + (tool === 'brush' ? 14 * sw : 4 * sw), hy = -28 + (tool === 'pick' ? -10 * Math.max(0, sw) : 3 * sw);
    c.beginPath(); c.moveTo(24, -56); c.lineTo(hx, hy); c.stroke();
  };
  draw('rgba(255,214,150,0.85)', 3);
  draw('#1c1510', 0);
  // tool
  const sw = Math.sin(phase * TAU);
  if (tool === 'brush') {
    const hx = 58 + 14 * sw, hy = -28 + 3 * sw;
    c.strokeStyle = '#7a5a30'; c.lineWidth = 3; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + 18, hy + 8); c.stroke();
    c.fillStyle = '#e8d4a0'; c.beginPath(); c.ellipse(hx + 24, hy + 10, 9, 5, 0.5, 0, TAU); c.fill();
  } else {
    const hx = 58 + 4 * sw, hy = -28 - 10 * Math.max(0, sw);
    c.strokeStyle = '#7a5a30'; c.lineWidth = 4; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + 18, hy - 12); c.stroke();
    c.strokeStyle = '#b8c0c8'; c.lineWidth = 6; c.beginPath(); c.moveTo(hx + 12, hy - 20); c.lineTo(hx + 26, hy - 6); c.stroke();
  }
  c.restore();
}

function truck(g, x, y, s, wheel) {
  const c = g.ctx;
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#b8431f'; rr(c, -230, -100, 150, 80, 12); c.fill();                  // cab
  c.fillStyle = '#9fd0e8'; rr(c, -210, -88, 60, 40, 6); c.fill();
  c.fillStyle = '#8a6a3c'; c.fillRect(-90, -78, 300, 14); c.fillStyle = '#6a4a28'; c.fillRect(-90, -64, 300, 36);       // bed
  c.fillStyle = '#4a3a28'; c.fillRect(-230, -26, 440, 14);
  c.fillStyle = '#16120e';
  for (const wx of [-170, 130]) { c.beginPath(); c.arc(wx, -8, 26, 0, TAU); c.fill(); }
  c.strokeStyle = '#9aa3ad'; c.lineWidth = 4;
  for (const wx of [-170, 130]) { c.beginPath(); c.moveTo(wx, -8); c.lineTo(wx + Math.cos(wheel) * 20, -8 + Math.sin(wheel) * 20); c.stroke(); }
  c.restore();
}

function b1(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  // zoom into the working corner during the tools sentence (11.8 – 15.3), back out afterwards
  const zIn = g.p(t, 11.2, 12.4, 'inOutCubic') * (1 - g.p(t, 15.2, 16.4, 'inOutCubic'));
  const zoom = 1 + 0.9 * zIn, fx = 560, fy = 860;
  ctx.save();
  ctx.translate(fx, fy); ctx.scale(zoom, zoom); ctx.translate(-fx, -fy);
  digBack(g, T);
  stringGrid(g, g.p(t, 0.5, 2.2));
  boneJumble(g, T);
  // the plaster jacket replaces one bone at (560, 900)
  const wrap = g.p(t, 15.3, 17.6, 'linear');
  const lift = g.p(t, 18.2, 19.8, 'inOutCubic');
  const jx = 560 + lift * 940, jy = 905 - lift * 130;
  if (t > 15.0) {
    ctx.save(); ctx.translate(jx, jy);
    const w = 150, h = 44;
    // the bone lying across the middle
    bone(ctx, -w * 0.75, 0, w * 0.75, 0, 20);
    // bandage strips appearing in steps
    const n = Math.floor(wrap * 7.99);
    for (let i = 0; i <= n; i++) {
      const cx = -w * 0.7 + i * (w * 1.4 / 7);
      ctx.fillStyle = i % 2 ? '#fbfaf4' : '#ece9dc'; ctx.strokeStyle = 'rgba(120,110,90,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cx, 0, 22, h * (0.8 + 0.2 * Math.sin(i)), 0.2, 0, TAU); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  // workers
  const idle = T * 1.1;
  digger(g, 420, 930, 235, 'brush', sm(g, idle, 8), 1);
  digger(g, 760, 950, 245, 'pick', sm(g, idle * 0.8 + 0.3, 8), 1);
  person(g, 1120, 800, 205, { kind: 'woman', hat: true, t: T, tool: 'hammer', alpha: 1 });
  // brush dust / pick sparks (close-up)
  if (t > 11.8 && t < 16) {
    g.fx.particles({ seed: 'brush-dust', count: 40, t: t - 11.8, origin: { x: 480, y: 905 }, originSpread: 30, speed: [30, 120], angle: [-2.4, -0.7], life: [0.8, 1.6], size: [4, 9], colors: ['rgba(235,215,170,0.7)'], blend: 'source-over', loop: true, emitOver: 4, drag: 1 });
    star(g, 840, 925, 26 * (0.5 + 0.5 * Math.sin(T * 14)), g.p(t, 13.0, 13.4) * (1 - g.p(t, 15.0, 15.4)));
  }
  // truck arrives, takes the plaster jacket, leaves
  const tin = g.p(t, 17.6, 19.0, 'outCubic');
  const tout = g.p(t, 20.0, 22.8, 'inQuad');
  const tx = 2450 - 1000 * tin + 1100 * tout;
  if (t > 17.6) { L.shadow(g, tx - 40, 905, 440, 0.35); truck(g, tx, 905, 1.0, tx * 0.04); }
  if (t > 19.8) L.puffs(g, [{ at: 19.8, x: tx + 260, y: 900, size: 90 }, { at: 20.2, x: tx + 330, y: 905, size: 80 }], t, '#d8bd8c');
  ctx.restore();
  // counters and chips (screen space, un-zoomed)
  const k1 = g.p(t, 5.1, 5.9), k2 = g.p(t, 8.0, 8.8);
  const n1 = Math.round(12000 * g.p(t, 5.2, 7.8, 'outCubic'));
  const n2 = Math.round(46 * g.p(t, 8.1, 10.4, 'outCubic'));
  const hide = 1 - zIn;
  if (k1 > 0) numberCard(g, 1560, 190, 420, n1 >= 12000 ? '12.000' : String(n1).replace(/\B(?=(\d{3})+(?!\d))/g, '.'), 'chiếc xương', k1 * hide, { h: 170, bigSize: 80 });
  if (k2 > 0) numberCard(g, 1560, 400, 420, `≥ ${n2}`, 'con Allosaurus', k2 * hide, { h: 170, bigSize: 80, border: '#ff8a5c' });
  L.chip(g, 'Utah, nước Mỹ', 330, 220, { alpha: g.p(t, 0.5, 1.5) * (1 - g.p(t, 4.6, 5.4)), border: '#ffe2a8', size: 38, icon: '📍' });
  L.chip(g, 'quét bụi bằng cọ', 420, 560, { alpha: g.p(t, 12.0, 12.8) * (1 - g.p(t, 13.6, 14.2)), border: '#ffe2a8', size: 34, icon: '🖌️' });
  L.chip(g, 'gõ nhẹ bằng cuốc nhỏ', 840, 520, { alpha: g.p(t, 13.5, 14.3) * (1 - g.p(t, 15.0, 15.6)), border: '#ffe2a8', size: 34, icon: '⛏️' });
  L.chip(g, 'bọc thạch cao như bó bột', 960, 560, { alpha: g.p(t, 16.0, 17.0) * (1 - g.p(t, 19.0, 19.8)), border: '#ffffff', size: 36, icon: '🩹' });
  L.chip(g, 'chở đi cho an toàn', 1380, 520, { alpha: g.p(t, 19.6, 20.4), border: '#6fbf6a', size: 36, icon: '🚚' });
  g.text.era('Mỏ xương Allosaurus', g.p(t, 0, 1) * (1 - g.p(t, 5, 6)), { sub: 'Utah, nước Mỹ' });
}

// ---------------------------------------------------------------- b2
/** Big serrated tooth (recurved), base at (x,y), height h, pointing up. */
function toothBig(g, x, y, h, wear = 0, a = 1) {
  const c = g.ctx;
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(h / 300, h / 300);
  const gr = c.createLinearGradient(-60, -300, 60, 0);
  gr.addColorStop(0, wear ? '#d6c590' : '#fffbea'); gr.addColorStop(1, wear ? '#a89660' : '#e2d3a2');
  c.fillStyle = gr; c.strokeStyle = '#7a6a40'; c.lineWidth = 5; c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-58, 0);
  c.quadraticCurveTo(-60, -140, -20, -250); c.quadraticCurveTo(-4, -296, 18, -300);        // front edge up to the tip
  // serrated back edge (recurved) going down
  const N = 16;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const bx = 18 + 20 * Math.sin(u * 2.4) + 20 * u, by = -300 + 300 * u;
    c.lineTo(bx + (i % 2 ? 9 : 0), by);
  }
  c.lineTo(58, 0); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-34, -30); c.quadraticCurveTo(-34, -140, -4, -230); c.stroke();
  c.restore();
}

function breadKnife(g, x, y, s, a = 1) {
  const c = g.ctx;
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(s, s);
  const gr = c.createLinearGradient(0, -40, 0, 20);
  gr.addColorStop(0, '#eef2f6'); gr.addColorStop(1, '#9aa6b2');
  c.fillStyle = gr; c.strokeStyle = '#5a6672'; c.lineWidth = 4; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-190, -32); c.lineTo(190, -32); c.lineTo(210, 8);
  for (let i = 0; i < 24; i++) c.lineTo(210 - (i + 1) * (400 / 24), 8 + (i % 2 ? 0 : 9));
  c.lineTo(-190, 8); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#6a3a1c'; rr(c, -330, -36, 150, 46, 12); c.fill();
  c.fillStyle = '#c9a15a'; c.fillRect(-196, -38, 12, 50);
  c.restore();
}

function b2(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  const toFar = g.p(t, 11.0, 12.6, 'inOutCubic');
  // ---- phase A: head close-up
  if (toFar < 1) {
    const f = jurassic(g, T, { ax: 10, dim: 0.5 });
    ctx.save(); ctx.globalAlpha = 1 - toFar;
    const roar = g.p(t, 0.4, 1.0) * (1 - g.p(t, 2.2, 3.0));
    L.animal(g, 'allo', { x: 240, y: 1000, length: 2400, facing: 'right', t: sm(g, T, 10), shadow: false, tail: { amp: 0.01, hz: 0.3 }, head: { lift: 0.05 + 0.5 * roar, shake: roar > 0.5 ? 0.3 : 0, hz: 9 } });
    atmosphereJur(g, T, 0.5);
    f.done();
    ctx.restore();
    ctx.save(); ctx.globalAlpha = 1 - toFar;
    // tooth vs bread knife
    const pk = g.p(t, 2.9, 3.9) * (1 - g.p(t, 7.0, 7.8));
    if (pk > 0.01) {
      panel(g, 70, 190, 880, 600, 0.82 * pk, '#ffb347');
      toothBig(g, 270, 700, 460, 0, pk);
      g.text.label('=', 480, 560, { size: 90, color: '#ffe2a8', alpha: g.p(t, 4.2, 5.0) * pk });
      breadKnife(g, 700, 560, 1.0, g.p(t, 4.2, 5.2) * pk);
      g.text.label('răng cưa', 270, 750, { size: 36, color: '#fff3dc', alpha: pk });
      g.text.label('dao cắt bánh mì', 700, 650, { size: 36, color: '#fff3dc', alpha: g.p(t, 4.4, 5.2) * pk });
      // serration zoom ring
      const zr = g.p(t, 3.4, 4.2);
      ctx.save(); ctx.globalAlpha = zr * pk; ctx.strokeStyle = '#ff8a5c'; ctx.lineWidth = 5; ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.arc(380, 520, 70, 0, TAU); ctx.stroke(); ctx.restore();
    }
    // tooth replacement strip
    const rk = g.p(t, 7.4, 8.2) * (1 - g.p(t, 10.4, 11.0));
    if (rk > 0.01) {
      panel(g, 70, 190, 880, 600, 0.82 * rk, '#9fe0ff');
      ctx.save(); ctx.globalAlpha = rk;
      // gum band
      ctx.fillStyle = '#c9707a'; rr(ctx, 130, 560, 760, 120, 40); ctx.fill();
      ctx.fillStyle = '#8a3a48';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(250 + i * 190, 560, 52, 16, 0, 0, TAU); ctx.fill(); }
      ctx.restore();
      for (let i = 0; i < 4; i++) {
        const cx = 250 + i * 190;
        if (i === 1) {
          const fall = g.p(t, 8.6, 9.4, 'inQuad');
          if (fall < 1) toothBig(g, cx, 560 + fall * 220, 220, 1, rk * (1 - fall));
          const up = g.p(t, 9.3, 10.2, 'outBack');
          if (up > 0) toothBig(g, cx, 565, 220 * up, 0, rk);
        } else toothBig(g, cx, 565, 220, i === 2 ? 1 : 0, rk);
      }
      g.text.label('răng cũ rụng', 440, 400, { size: 36, color: '#ffd9c0', alpha: g.p(t, 8.4, 9.2) * rk * (1 - g.p(t, 9.6, 10.2)) });
      g.text.label('răng mới mọc lên!', 440, 400, { size: 40, color: '#d6f0ff', alpha: g.p(t, 9.6, 10.2) * rk });
    }
    g.text.era('Allosaurus', g.p(t, 0, 1), { sub: 'hàm răng của thợ săn' });
    ctx.restore();
  }
  // ---- phase B: pull back to the whole animal + neighbours
  if (toFar > 0) {
    ctx.save(); ctx.globalAlpha = toFar;
    const f = jurassic(g, T, {
      ax: 14,
      far: () => {
        const nk = g.p(t, 15.6, 17.0);
        L.animal(g, 'brach', { x: 1560, y: 810, ppm: 38, haze: 1, silhouette: 0.3, silhouetteColor: '#bfd8cc', t: T * 0.5, shadow: false, alpha: nk, head: { lift: 0.3 }, tail: { amp: 0.03, hz: 0.2 } });
        L.animal(g, 'stego', { x: 1230, y: 830, ppm: 48, facing: 'left', haze: 1, silhouette: 0.25, silhouetteColor: '#bfd8cc', t: sm(g, T, 8), shadow: false, alpha: nk, tail: { amp: 0.04, hz: 0.4 } });
      },
    });
    const PPM = 82;
    const mx = 760, my = 790;
    const pose = L.animal(g, 'allo', { x: mx, y: my, ppm: PPM, facing: 'right', t: sm(g, T, 12), tail: { amp: 0.035, hz: 0.5 }, head: { lift: 0.06 + 0.02 * Math.sin(T * 1.1) }, shadowScale: 0.9 });
    // length bracket under the animal
    L.dimension(g, mx - 8.5 * PPM / 2, my + 48, mx + 8.5 * PPM / 2, my + 48, 'khoảng 8,5 m', g.p(t, 12.8, 13.8));
    L.chip(g, 'nặng khoảng 2 tấn', 960, 215, { alpha: g.p(t, 14.2, 15.2), border: '#ffe2a8', size: 40, icon: '⚖️' });
    kid(g, mx + 8.5 * PPM / 2 + 90, my + 4, 1.2 * PPM * 1.15, { alpha: g.p(t, 13.4, 14.2), t: T });
    L.chip(g, 'hàng xóm cùng thời', 1500, 560, { alpha: g.p(t, 16.0, 17.0), border: '#9fe08a', size: 36, icon: '🏘️' });
    atmosphereJur(g, T, 0.9);
    f.done();
    g.text.era('Allosaurus', g.p(t, 12, 13), { sub: 'dài ~8,5 m · nặng ~2 tấn' });
    ctx.restore();
    void pose;
  }
}

export default {
  id: 'c05s02x3',
  images: { allo: 'c05/allosaurus', stego: 'c05/stegosaurus', brach: 'c05/brachiosaurus' },
  ambient: { name: 'wind', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 12, hint: 'Bấm để xem hàm răng!', hotspot: { x: 900, y: 880 }, sfx: sfxB1 },
    { id: 'b2', duration: 12, hint: 'Bấm để khám phá tiếp!', hotspot: { x: 960, y: 560 }, sfx: sfxB2 },
  ],
  render(g, b, t) {
    if (b < 0) { b1(g, 0.01); return; }
    if (b === 0) b1(g, t);
    else b2(g, t);
    if (b >= 1) L.wash(g, '#04080f', 0.5 * (1 - g.p(t, 0, 0.5)));
  },
};
