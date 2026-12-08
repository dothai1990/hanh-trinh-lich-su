/**
 * scenes/c05/s03x2.js — explore c05s03x2 "Mary Anning, cô bé săn hóa thạch" (parent c05s03, beats 1–2 = underwater).
 *
 * Role:      b1 REVEAL beat (dust cover): under the cover, a grey seaside cliff at Lyme Regis with an ichthyosaur
 *               skeleton in the rock (code-drawn bones; the frame at t = 0 already shows it). After the scratch:
 *               a girl in a bonnet (basket + hammer) and her brother wave, a portrait inset of Mary Anning
 *               (assets c05/mary_anning, public domain) and the year chips;
 *            b2 Ichthyosaurus skull close-up: the bony ring around the huge eye lights up, a dinner plate slides
 *               over the eye (same size), a dark-water inset where big eyes catch the faint light;
 *            b3 1823: a long-necked plesiosaur skeleton is built bone by bone on the beach, old-time gentlemen
 *               shake their heads ("thật không?") and then nod; chip "hoàn chỉnh đầu tiên".
 * Inputs:    scene contract (spec §3.1); images mary_anning (photo), ichthyosaurus; narration
 *            content/explore/c05.json (c05s03x2). Event times follow the mp3 sentence timing (b1 events count
 *            from the moment the cover has dissolved, exactly as the narration does).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; no gore: skeletons only, told as a puzzle of old bones; idle loops for any t.
 * Failure:   missing image -> engine placeholder.
 */
import { L, TAU, W, H, FONT, sm, panel, rr, bone, star, strataBlock, person, wrapX } from './_explore_wp3.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const sfxB1 = [
  { at: 0.3, name: 'sparkle', opts: { vol: 0.5 } }, { at: 0.5, name: 'splash', opts: { vol: 0.3 } },
  { at: 1.5, name: 'wind', opts: { dur: 8, vol: 0.2 } },
  { at: 10.4, name: 'chime', opts: { vol: 0.3 } }, { at: 16.2, name: 'thud', opts: { size: 'small', vol: 0.3 } }, { at: 17.2, name: 'splash', opts: { vol: 0.25 } },
];
const sfxB2 = [
  { at: 0.4, name: 'water', opts: { dur: 5, vol: 0.25 } }, ...Array.from({ length: 6 }, (_, i) => ({ at: 3.0 + i * 0.35, name: 'pop', opts: { vol: 0.25, pitch: 0.9 + i * 0.08 } })),
  { at: 5.4, name: 'chime', opts: { vol: 0.35 } }, { at: 7.8, name: 'whoosh', opts: { vol: 0.3 } }, { at: 9.2, name: 'sparkle', opts: { vol: 0.35 } },
  { at: 11.8, name: 'water', opts: { dur: 5, vol: 0.3 } },
];
const popsB3 = Array.from({ length: 9 }, (_, i) => ({ at: 5.4 + i * 0.34, name: 'pop', opts: { vol: 0.3, pitch: 0.8 + i * 0.05 } }));
const sfxB3 = [
  { at: 0.4, name: 'wind', opts: { dur: 6, vol: 0.2 } }, { at: 1.0, name: 'splash', opts: { vol: 0.25 } }, ...popsB3,
  { at: 9.0, name: 'hum', opts: { dur: 2, vol: 0.15 } }, { at: 13.6, name: 'chime', opts: { vol: 0.3 } }, { at: 15.4, name: 'chime', opts: { vol: 0.45, pitch: 1.25 } },
];

// ---------------------------------------------------------------- shared: the seaside (Lyme Regis look)
function beach(g, T, o = {}) {
  const ctx = g.ctx;
  const bg = g.layer('mary-beach', W, H, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 640);
    sky.addColorStop(0, '#7e8e9c'); sky.addColorStop(0.6, '#c3ccd0'); sky.addColorStop(1, '#e6e2d4');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    // sea band
    const sea = c.createLinearGradient(0, 560, 0, 760);
    sea.addColorStop(0, '#8aa6b4'); sea.addColorStop(1, '#4f7a8c');
    c.fillStyle = sea; c.fillRect(0, 560, W, 220);
    L.ridge(c, 'lr-coast', { base: 590, amp: 60, color: '#7f8f8a', fade: '#a5b0a8', freq: 0.5, bottom: 600 });
    // shingle beach
    const sh = c.createLinearGradient(0, 760, 0, H);
    sh.addColorStop(0, '#b9ae98'); sh.addColorStop(1, '#6f6652');
    c.fillStyle = sh; c.beginPath(); c.moveTo(0, 790); c.quadraticCurveTo(900, 740, 1920, 800); c.lineTo(1920, H); c.lineTo(0, H); c.closePath(); c.fill();
    const r = g.rng('pebbles');
    for (let i = 0; i < 700; i++) {
      const y = 800 + Math.pow(r(), 0.7) * 280, k = (y - 780) / 300;
      c.fillStyle = ['rgba(120,110,96,0.7)', 'rgba(210,200,180,0.6)', 'rgba(70,64,56,0.6)'][i % 3];
      c.beginPath(); c.ellipse(r() * W, y, (3 + r() * 9) * (0.5 + k), (2 + r() * 5) * (0.5 + k), 0, 0, TAU); c.fill();
    }
  });
  ctx.drawImage(bg, 0, 0, W, H);
  // gentle waves: foam lines sliding in on the sea band
  ctx.save();
  for (let i = 0; i < 8; i++) {
    const k = i / 7, y = 600 + k * 170, x = (((i * 413 + T * (14 + 10 * k)) % (W + 400)) + (W + 400)) % (W + 400) - 200;
    ctx.strokeStyle = `rgba(240,248,252,${0.25 + 0.25 * k})`; ctx.lineWidth = 2 + 3 * k; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 160 * (0.4 + k), y); ctx.quadraticCurveTo(x, y - 6 * (1 + Math.sin(T * 1.3 + i)), x + 160 * (0.4 + k), y); ctx.stroke();
  }
  ctx.restore();
  L.clouds(g, T, { y0: 80, y1: 360, count: 6, color: '#f4f6f6', alpha: 0.35, speed: 5, size: 1.1, seed: 'lr-clouds' });
  g.fx.fog(0.08, '#dfe6e6', { from: 0.5 });
  void o;
}

// ---------------------------------------------------------------- ichthyosaur skeleton (code-drawn, facing left)
function ichthySkeleton(g, x, y, len, o = {}) {
  const c = g.ctx;
  const { alpha = 1, rot = 0, shade = 0.5, shimmer = 0, T = 0 } = o;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(len, len); c.globalAlpha *= alpha;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const col = '#f2e7c8', edge = `rgba(70,58,40,${0.5 + shade * 0.3})`;
  const pt = (u) => ({ x: -0.34 + u * 0.8, y: -0.012 + 0.07 * u * u * u + 0.012 * Math.sin(u * 5) });   // spine curve (head → tail)
  // soft dark outline pocket (the bones are embedded in the rock)
  c.fillStyle = 'rgba(30,28,24,0.18)';
  c.beginPath(); c.ellipse(0.04, 0.03, 0.54, 0.14, 0, 0, TAU); c.fill();
  // skull: long toothed snout + big eye socket
  c.fillStyle = col; c.strokeStyle = edge; c.lineWidth = 0.004;
  c.beginPath(); c.moveTo(-0.5, 0.008); c.lineTo(-0.36, -0.03); c.quadraticCurveTo(-0.3, -0.05, -0.27, -0.01); c.quadraticCurveTo(-0.28, 0.035, -0.34, 0.04); c.lineTo(-0.5, 0.016); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#26231d'; c.beginPath(); c.ellipse(-0.33, -0.005, 0.018, 0.02, 0, 0, TAU); c.fill();
  c.strokeStyle = '#bfae88'; c.lineWidth = 0.004; c.beginPath(); c.ellipse(-0.33, -0.005, 0.026, 0.028, 0, 0, TAU); c.stroke();
  c.strokeStyle = '#fff6dc'; c.lineWidth = 0.0035;
  for (let i = 0; i < 12; i++) { const u = i / 11; c.beginPath(); c.moveTo(-0.49 + u * 0.12, 0.012 + u * -0.002); c.lineTo(-0.488 + u * 0.12, 0.022); c.stroke(); }
  // vertebrae + ribs
  for (let i = 0; i < 40; i++) {
    const u = i / 39, p = pt(u), s = 0.0125 * (1 - 0.55 * u * u) + 0.004;
    c.fillStyle = col; c.strokeStyle = edge; c.lineWidth = 0.0025;
    c.beginPath(); c.ellipse(p.x, p.y, s * 0.8, s * 1.15, 0, 0, TAU); c.fill(); c.stroke();
    if (i > 3 && i < 24) { c.strokeStyle = col; c.lineWidth = 0.0055; c.beginPath(); c.moveTo(p.x, p.y + 0.008); c.quadraticCurveTo(p.x + 0.02, p.y + 0.06 * (1 - Math.abs(u - 0.3)), p.x + 0.005, p.y + 0.085 * (1 - Math.abs(u - 0.3))); c.stroke(); }
  }
  // paddles: a fan of small plates
  const paddle = (px, py, n, sc, ang) => {
    for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) {
      const a = ang + (i - (n - 1) / 2) * 0.12, d = 0.012 + j * 0.0125 * sc;
      c.fillStyle = col; c.strokeStyle = edge; c.lineWidth = 0.002;
      c.beginPath(); c.ellipse(px + Math.cos(a) * d, py + Math.sin(a) * d, 0.0085 * sc, 0.0065 * sc, a, 0, TAU); c.fill(); c.stroke();
    }
  };
  paddle(-0.2, 0.03, 5, 1.1, 1.0); paddle(0.1, 0.045, 4, 0.8, 1.2);
  // tail fluke bend
  const tail = pt(1);
  c.strokeStyle = col; c.lineWidth = 0.007; c.beginPath(); c.moveTo(tail.x, tail.y); c.lineTo(tail.x + 0.045, tail.y + 0.07); c.moveTo(tail.x, tail.y); c.lineTo(tail.x + 0.03, tail.y - 0.045); c.stroke();
  if (shimmer > 0) {
    c.globalCompositeOperation = 'lighter';
    const gx = -0.5 + 1.0 * ((T * 0.25) % 1);
    const gr = c.createLinearGradient(gx - 0.1, 0, gx + 0.1, 0);
    gr.addColorStop(0, 'rgba(255,240,190,0)'); gr.addColorStop(0.5, `rgba(255,240,190,${0.5 * shimmer})`); gr.addColorStop(1, 'rgba(255,240,190,0)');
    c.fillStyle = gr; c.fillRect(gx - 0.1, -0.1, 0.2, 0.25);
  }
  c.restore();
}

/** Girl with a bonnet, basket and hammer (silhouette + warm rim). feet at (x,y). */
function girl(g, x, y, h, T, o = {}) {
  const c = g.ctx;
  const { wave = 0, alpha = 1, facing = 1 } = o;
  c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.scale(facing * h / 100, h / 100);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const sw = Math.sin(T * 1.3) * 0.5;
  const draw = (col, grow) => {
    c.strokeStyle = col; c.fillStyle = col;
    c.lineWidth = 5 + grow; c.beginPath(); c.moveTo(-4, -26); c.lineTo(-4.5, -2); c.moveTo(4, -26); c.lineTo(4.5, -2); c.stroke();
    c.beginPath(); c.moveTo(-8, -72); c.quadraticCurveTo(-15, -42, -19, -22); c.lineTo(19, -22); c.quadraticCurveTo(15, -42, 8, -72); c.closePath(); c.fill();   // dress
    c.lineWidth = 4.4 + grow; c.beginPath(); c.moveTo(0, -73); c.lineTo(sw * 0.3, -77); c.stroke();
    c.beginPath(); c.ellipse(sw * 0.3, -85, 8.2 + grow * 0.4, 9 + grow * 0.4, 0, 0, TAU); c.fill();                                // head
    c.beginPath(); c.ellipse(sw * 0.3 - 1, -86, 11 + grow * 0.5, 11 + grow * 0.5, 0, Math.PI * 0.5, Math.PI * 1.5); c.fill();   // bonnet (back half)
    c.beginPath(); c.ellipse(sw * 0.3 + 3, -92, 10 + grow * 0.4, 4 + grow * 0.3, 0.1, 0, TAU); c.fill();                            // brim
    c.lineWidth = 4.6 + grow;
    c.beginPath(); c.moveTo(-8, -68); c.lineTo(-14, -48 + sw); c.stroke();                                                         // basket arm
    c.beginPath(); c.moveTo(8, -68); if (wave > 0) c.lineTo(18, -86 + 5 * Math.sin(T * 7)); else c.lineTo(15, -48); c.stroke();    // waving arm
  };
  draw('rgba(255,214,150,0.85)', 3);
  draw('#2a3a2a', 0);
  // basket
  c.fillStyle = '#b07a3a'; c.strokeStyle = '#6a4522'; c.lineWidth = 1.6;
  c.beginPath(); c.ellipse(-17, -42 + sw, 8, 6, 0, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = '#6a4522'; c.lineWidth = 1.4; c.beginPath(); c.arc(-17, -44 + sw, 8, Math.PI, TAU); c.stroke();
  // hammer
  c.strokeStyle = '#6a4a28'; c.lineWidth = 3;
  if (wave > 0) { c.beginPath(); c.moveTo(-6, -44); c.lineTo(-2, -58); c.stroke(); } else { c.beginPath(); c.moveTo(15, -48); c.lineTo(24, -62); c.stroke(); c.strokeStyle = '#9aa3ad'; c.lineWidth = 5; c.beginPath(); c.moveTo(20, -66); c.lineTo(29, -60); c.stroke(); }
  c.restore();
}

// ---------------------------------------------------------------- b1: reveal the cliff
function b1(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  beach(g, T);
  // big cliff face on the right (strata) with the ichthyosaur embedded
  const cl = g.layer('mary-cliff', 1560, 800, (c) => {
    c.translate(-380, -100);
    c.save();
    c.beginPath(); c.moveTo(1920, 130); c.lineTo(1500, 150); c.lineTo(1000, 120); c.lineTo(700, 170); c.lineTo(540, 210); c.quadraticCurveTo(480, 420, 560, 640); c.lineTo(470, 820); c.lineTo(1920, 860); c.closePath(); c.clip();
    strataBlock(c, 400, 100, 1560, 800, 'lias', 'lr-lias');
    // a smooth pale slab where the fossil lies
    c.fillStyle = 'rgba(210,214,206,0.34)';
    c.beginPath(); c.ellipse(1190, 440, 600, 190, -0.05, 0, TAU); c.fill();
    c.restore();
    // grassy cap along the cliff top
    c.strokeStyle = '#6d8a4a'; c.lineWidth = 22; c.lineJoin = 'round'; c.beginPath(); c.moveTo(1920, 126); c.lineTo(1500, 146); c.lineTo(1000, 116); c.lineTo(700, 166); c.lineTo(540, 206); c.stroke();
    c.strokeStyle = '#8fae62'; c.lineWidth = 8; c.beginPath(); c.moveTo(1920, 116); c.lineTo(1500, 136); c.lineTo(1000, 106); c.lineTo(700, 156); c.lineTo(540, 196); c.stroke();
  });
  ctx.drawImage(cl, 380, 100);
  // cliff foot shadow + rubble
  const r = g.rng('rubble');
  for (let i = 0; i < 9; i++) L.rock(ctx, 560 + r() * 1300, 880 + r() * 40, 60 + r() * 120, 40 + r() * 70, '#7c8288', 'rb' + i);
  // the fossil (already visible at t = 0: the cover lies on top of it)
  const shimmer = g.p(t, 0, 1.5) * (1 - g.p(t, 9, 11)) * 0.6;
  ichthySkeleton(g, 1190, 450, 880, { rot: -0.05, T, shimmer });
  if (t > 0 && t < 2.2) { g.fx.particles({ seed: 'reveal-sparkle', count: 36, t, origin: { x: 1190, y: 450 }, originSpread: 360, speed: [10, 60], angle: [-Math.PI, 0], life: [0.8, 1.6], size: [3, 7], colors: ['#fff6d0', '#ffe6a0'], blend: 'lighter', fade: 'out', shape: 'glow', alpha: 0.8 }); }
  // children on the beach
  const ak = g.p(t, 10.0, 11.0);
  girl(g, 300, 880, 300, T, { wave: t > 10.2 ? 1 : 0 });
  person(g, 470, 892, 220, { kind: 'man', hat: true, t: T + 1, point: ak * 0.9, alpha: ak });
  L.shadow(g, 300, 884, 150, 0.3); L.shadow(g, 470, 896, 110, 0.3 * ak);
  // portrait inset
  const pk = g.p(t, 10.4, 11.6, 'outCubic');
  if (pk > 0) {
    ctx.save(); ctx.globalAlpha = pk; ctx.translate(1700, 255 + (1 - pk) * -40); ctx.scale(0.78, 0.78);
    const img = g.img('mary');
    ctx.fillStyle = '#3a2814'; rr(ctx, -154, -184, 308, 392, 22); ctx.fill();
    ctx.save(); rr(ctx, -142, -172, 284, 368, 14); ctx.clip();
    const ar = img.naturalWidth / img.naturalHeight;
    ctx.drawImage(img, -142 + 0, -172 - 10, 284, 284 / ar);
    ctx.restore();
    ctx.strokeStyle = '#e8c36a'; ctx.lineWidth = 5; rr(ctx, -142, -172, 284, 368, 14); ctx.stroke();
    ctx.restore();
    L.chip(g, 'Mary Anning (tranh xưa)', 1700, 440, { alpha: pk, border: '#e8c36a', size: 28 });
  }
  L.chip(g, 'Lyme Regis, nước Anh', 960, 230, { alpha: g.p(t, 2.8, 3.8) * (1 - g.p(t, 9.0, 9.8)), border: '#ffe2a8', size: 38, icon: '📍' });
  L.chip(g, 'bộ xương thằn lằn cá', 1190, 620, { alpha: g.p(t, 5.0, 6.0) * (1 - g.p(t, 9.0, 9.8)), border: '#ffe2a8', size: 36, icon: '🦴' });
  L.chip(g, '1811: cùng anh trai, khoảng 12 tuổi', 960, 960 - 120, { alpha: g.p(t, 10.2, 11.2), border: '#ffe2a8', size: 36, icon: '🎂' });
  // basket + hammer highlight
  const hk = g.p(t, 15.9, 16.8);
  if (hk > 0) {
    ctx.save(); ctx.globalAlpha = hk; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 5; ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.arc(250, 790, 56, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(325, 760, 56, 0, TAU); ctx.stroke(); ctx.restore();
    L.chip(g, 'giỏ + búa nhỏ', 300, 540, { alpha: hk, border: '#ffe2a8', size: 34, icon: '🧺' });
  }
  g.text.era('Cô bé săn hóa thạch', g.p(t, 0, 1), { sub: 'Mary Anning · Lyme Regis' });
}

// ---------------------------------------------------------------- b2: the skull and its eye
function plate(g, x, y, r, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha = a; c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(8, 14, r, r, 0, 0, TAU); c.fill();
  c.fillStyle = '#fafafa'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  c.strokeStyle = '#4a7bc4'; c.lineWidth = r * 0.06; c.beginPath(); c.arc(0, 0, r * 0.92, 0, TAU); c.stroke();
  c.strokeStyle = '#4a7bc4'; c.lineWidth = r * 0.025; c.beginPath(); c.arc(0, 0, r * 0.62, 0, TAU); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.ellipse(-r * 0.35, -r * 0.4, r * 0.2, r * 0.07, -0.6, 0, TAU); c.fill();
  c.restore();
}

function b2(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  // rock backdrop
  const bg = g.layer('mary-rock', W / 2, H / 2, (c) => {
    c.scale(0.5, 0.5);
    strataBlock(c, 0, 0, W, H, 'lias', 'lr-rock2');
    const v = c.createRadialGradient(960, 520, 200, 960, 540, 1100);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,10,0.65)');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
  });
  ctx.drawImage(bg, 0, 0, W, H);
  L.wash(g, '#0a1420', 0.25);
  g.fx.glow(900, 460, 800, '#fff0c8', 0.25);
  // the skull (big, facing left)
  const SX = 960, SY = 560, SL = 1500;
  const sk = g.p(t, 0, 1.0);
  ctx.save(); ctx.globalAlpha = sk;
  const sc = (u, v) => ({ x: SX + (u) * SL * 0.5, y: SY + v * SL * 0.5 });
  // upper jaw + skull shape
  const grad = ctx.createLinearGradient(0, 380, 0, 700);
  grad.addColorStop(0, '#f6ecce'); grad.addColorStop(1, '#cdbb90');
  ctx.fillStyle = grad; ctx.strokeStyle = 'rgba(70,58,40,0.8)'; ctx.lineWidth = 6; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(60, 575); ctx.lineTo(580, 470); ctx.quadraticCurveTo(700, 380, 900, 380); ctx.quadraticCurveTo(1200, 380, 1330, 520); ctx.quadraticCurveTo(1380, 640, 1240, 700); ctx.lineTo(800, 700); ctx.lineTo(60, 600); ctx.closePath(); ctx.fill(); ctx.stroke();
  // lower jaw
  ctx.fillStyle = '#e6d8b0';
  ctx.beginPath(); ctx.moveTo(60, 600); ctx.lineTo(800, 712); ctx.lineTo(1180, 700); ctx.quadraticCurveTo(1250, 700, 1200, 740); ctx.lineTo(820, 760); ctx.lineTo(60, 622); ctx.closePath(); ctx.fill(); ctx.stroke();
  // teeth along both jaws
  ctx.fillStyle = '#fffbe8'; ctx.strokeStyle = 'rgba(90,76,50,0.7)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const u = i / 25, x = 90 + u * 620, y = 580 + u * 12;
    ctx.beginPath(); ctx.moveTo(x - 7, y); ctx.lineTo(x, y + 26); ctx.lineTo(x + 7, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 7, y + 24); ctx.lineTo(x, y - 2); ctx.lineTo(x + 7, y + 24); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // nostril
  ctx.fillStyle = '#4a3c28'; ctx.beginPath(); ctx.ellipse(430, 506, 30, 10, -0.1, 0, TAU); ctx.fill();
  ctx.restore();
  // the eye socket + bony ring (16 plates)
  const EX = 1010, EY = 540, ER = 138;
  ctx.save(); ctx.globalAlpha = sk;
  ctx.fillStyle = '#17120c'; ctx.beginPath(); ctx.arc(EX, EY, ER, 0, TAU); ctx.fill();
  const N = 16;
  for (let i = 0; i < N; i++) {
    const t0 = 2.9 + i * 0.15;
    const lit = g.p(t, t0, t0 + 0.3);
    const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU;
    ctx.fillStyle = lit > 0.3 ? '#fff0c0' : '#a89870'; ctx.strokeStyle = '#5a4a2a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(EX, EY, ER, a0, a1 - 0.03); ctx.arc(EX, EY, ER * 0.72, a1 - 0.03, a0, true); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (lit > 0 && lit < 1) g.fx.glow(EX + Math.cos((a0 + a1) / 2) * ER * 0.86, EY + Math.sin((a0 + a1) / 2) * ER * 0.86, 60, '#fff0c0', 0.5 * (1 - lit));
  }
  // pupil glints
  ctx.fillStyle = '#05080c'; ctx.beginPath(); ctx.arc(EX, EY, ER * 0.6, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(EX - 24, EY - 26, 12, 0, TAU); ctx.fill();
  ctx.restore();
  L.chip(g, 'vòng xương quanh mắt', EX, EY - 220, { alpha: g.p(t, 3.2, 4.2) * (1 - g.p(t, 6.4, 7.2)), border: '#ffe2a8', size: 38, icon: '⭕' });
  // dinner plate slides over the eye (same size)
  const pk = g.p(t, 6.8, 8.2, 'outCubic') * (1 - g.p(t, 11.0, 12.0));
  if (pk > 0.01) {
    plate(g, EX + 640 * (1 - g.p(t, 6.8, 8.2, 'outCubic')), EY, ER * 1.0, pk * 0.92);
    L.chip(g, 'to cỡ cái đĩa ăn cơm!', EX, EY + 240, { alpha: g.p(t, 8.0, 9.0) * (1 - g.p(t, 11.0, 12.0)), border: '#4a7bc4', size: 40, icon: '🍽️' });
  }
  L.chip(g, 'Em có biết không?', 1500, 250, { alpha: g.p(t, 5.3, 6.3) * (1 - g.p(t, 9.5, 10.5)), border: '#ffb347', size: 38, icon: '💡' });
  // dark-water inset: big eyes catch the faint light
  const dk = g.p(t, 11.4, 12.6, 'outCubic');
  if (dk > 0.01) {
    const px = 1330, py = 120, pw = 540, ph = 470;
    ctx.save(); ctx.globalAlpha = dk;
    ctx.fillStyle = '#031019'; rr(ctx, px, py, pw, ph, 28); ctx.fill();
    ctx.save(); rr(ctx, px, py, pw, ph, 28); ctx.clip();
    const wg = ctx.createLinearGradient(0, py, 0, py + ph); wg.addColorStop(0, '#0b3a58'); wg.addColorStop(1, '#010609'); ctx.fillStyle = wg; ctx.fillRect(px, py, pw, ph);
    L.shafts(g, T, { count: 4, alpha: 0.1, x0: px + 100, x1: px + pw - 200, y0: py - 20, len: 600 });
    L.animal(g, 'ichthyo', { x: px + 280, y: py + 260, length: 400, facing: 'left', t: sm(g, T, 12), tail: { amp: 0.1, hz: 1.2 }, silhouette: 0.92, silhouetteColor: '#02070c', shadow: false });
    ctx.restore();
    // the glowing eye (mouth on the left; the eye sits right behind the snout in the picture)
    const ex = px + 280 - 400 * 0.5 + 400 * 0.17, ey = py + 260 - 9;
    g.fx.glow(ex, ey, 70 + 8 * Math.sin(T * 3), '#9fe0ff', 0.75);
    ctx.fillStyle = '#d8f6ff'; ctx.beginPath(); ctx.arc(ex, ey, 10, 0, TAU); ctx.fill();
    // faint prey glints
    const r = g.rng('prey');
    for (let i = 0; i < 18; i++) { const tw = 0.5 + 0.5 * Math.sin(T * 2 + i * 1.7); ctx.fillStyle = `rgba(180,230,255,${0.5 * tw})`; ctx.beginPath(); ctx.arc(px + 40 + r() * (pw - 80), py + 40 + r() * (ph - 80), 2 + 2 * tw, 0, TAU); ctx.fill(); }
    ctx.restore();
    L.chip(g, 'nhìn thấy trong nước tối', px + pw / 2, py + ph + 44, { alpha: dk, border: '#9fe0ff', size: 36, icon: '👁️' });
  }
  g.text.era('Hộp sọ Ichthyosaurus', g.p(t, 0, 1), { sub: 'mắt to nhìn trong nước tối' });
}

// ---------------------------------------------------------------- b3: 1823, the plesiosaur
/** The bone list of the plesiosaur, in build order; each {k: kind, x, y, a, s}. Local coords (centre 0,0, length 1). */
function plesioBones() {
  const L2 = [];
  L2.push({ k: 'skull', x: -0.5, y: -0.12 });
  for (let i = 0; i < 22; i++) { const u = i / 21; L2.push({ k: 'vert', x: -0.47 + u * 0.3, y: -0.1 + 0.09 * Math.sin(u * 2.2) * 0 + (1 - u) * -0.02 + u * 0.11, s: 0.012 + 0.006 * u }); }
  for (let i = 0; i < 12; i++) { const u = i / 11; L2.push({ k: 'rib', x: -0.16 + u * 0.28, y: 0.02 + 0.01 * Math.sin(u * 3), s: 1 }); }
  L2.push({ k: 'paddle', x: -0.12, y: 0.1, a: 1.1 }); L2.push({ k: 'paddle', x: -0.02, y: 0.1, a: 1.35 });
  L2.push({ k: 'paddle', x: 0.1, y: 0.1, a: 1.1 }); L2.push({ k: 'paddle', x: 0.18, y: 0.1, a: 1.35 });
  for (let i = 0; i < 8; i++) { const u = i / 7; L2.push({ k: 'vert', x: 0.12 + u * 0.3, y: 0.045 + u * 0.03, s: 0.012 * (1 - 0.6 * u) + 0.003 }); }
  return L2;
}
const PLESIO = plesioBones();

function plesioDraw(g, x, y, len, tNow, t0, step, T) {
  const c = g.ctx;
  c.save(); c.translate(x, y); c.scale(len, len); c.lineCap = 'round';
  const col = '#f4ead0', edge = 'rgba(80,66,44,0.7)';
  let shown = 0;
  PLESIO.forEach((b, i) => {
    const ti = t0 + i * step;
    const k = clamp((tNow - ti) / 0.25, 0, 1);
    if (k <= 0) return;
    shown++;
    const dy = (1 - k) * -0.08;
    c.save(); c.globalAlpha = k; c.translate(b.x, b.y + dy);
    c.fillStyle = col; c.strokeStyle = edge; c.lineWidth = 0.0028;
    if (b.k === 'skull') {
      c.beginPath(); c.moveTo(-0.03, 0.0); c.quadraticCurveTo(-0.01, -0.03, 0.025, -0.02); c.quadraticCurveTo(0.04, 0.0, 0.02, 0.02); c.lineTo(-0.03, 0.012); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#2a251c'; c.beginPath(); c.arc(0.012, -0.004, 0.006, 0, TAU); c.fill();
    } else if (b.k === 'vert') { c.beginPath(); c.ellipse(0, 0, b.s * 0.85, b.s * 1.1, 0.2, 0, TAU); c.fill(); c.stroke(); }
    else if (b.k === 'rib') { c.strokeStyle = col; c.lineWidth = 0.011; c.beginPath(); c.moveTo(0, -0.03); c.quadraticCurveTo(0.025, 0.05, 0, 0.1); c.stroke(); }
    else if (b.k === 'paddle') {
      for (let a = 0; a < 5; a++) for (let j = 0; j < 4; j++) {
        const ang = b.a + (a - 2) * 0.1, d = 0.012 + j * 0.016;
        c.fillStyle = col; c.strokeStyle = edge; c.lineWidth = 0.002;
        c.beginPath(); c.ellipse(Math.cos(ang) * d * 1.4, Math.sin(ang) * d * 1.4, 0.013, 0.0105, ang, 0, TAU); c.fill(); c.stroke();
      }
    }
    c.restore();
  });
  c.restore();
  void T;
  return shown;
}

function gent(g, x, y, h, T, mode, k, alpha) {
  // mode: 'shake' | 'nod'; k = 0..1 intensity
  const c = g.ctx;
  c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.scale(h / 100, h / 100);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const hx = mode === 'shake' ? 3 * Math.sin(T * 9) * k : 0, hy = mode === 'nod' ? 3 * Math.abs(Math.sin(T * 6)) * k : 0;
  const draw = (col, grow) => {
    c.strokeStyle = col; c.fillStyle = col;
    c.lineWidth = 6 + grow; c.beginPath(); c.moveTo(-4, -40); c.lineTo(-4.5, -2); c.moveTo(4, -40); c.lineTo(4.5, -2); c.stroke();
    c.beginPath(); c.moveTo(-10, -76); c.quadraticCurveTo(-15, -50, -14, -30); c.lineTo(14, -30); c.quadraticCurveTo(15, -50, 10, -76); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(hx, -84 + hy, 8 + grow * 0.4, 9 + grow * 0.4, 0, 0, TAU); c.fill();
    c.fillRect(hx - 10 - grow, -91 + hy, 20 + grow * 2, 3);                    // hat brim
    c.fillRect(hx - 7 - grow * 0.5, -108 + hy, 14 + grow, 17);                // top hat
    c.lineWidth = 4.4 + grow; c.beginPath(); c.moveTo(-9, -72); c.lineTo(-13, -50); c.moveTo(9, -72); c.lineTo(14, -48); c.stroke();
  };
  draw('rgba(255,214,150,0.8)', 3);
  draw('#1b1a22', 0);
  c.strokeStyle = '#6a4a28'; c.lineWidth = 3; c.beginPath(); c.moveTo(14, -48); c.lineTo(20, -2); c.stroke();
  c.restore();
}

function b3(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  beach(g, T);
  // cliff on the left (smaller than b1)
  const cl = g.layer('mary-cliff-small', 720, 870, (c) => {
    c.translate(0, -40);
    c.save();
    c.beginPath(); c.moveTo(0, 60); c.lineTo(560, 120); c.quadraticCurveTo(620, 420, 480, 700); c.lineTo(540, 840); c.lineTo(0, 860); c.closePath(); c.clip();
    strataBlock(c, 0, 0, 700, 900, 'lias', 'lr-lias-s');
    c.restore();
  });
  ctx.drawImage(cl, 0, 40);
  g.text.label('1823', 960, 160, { size: 120, color: '#fff0c8', alpha: g.p(t, 0.3, 1.2) * (1 - g.p(t, 4.6, 5.4)), box: false });
  // the skeleton is laid out on the beach
  const SX = 980, SY = 760, SL = 1150;
  const shown = plesioDraw(g, SX, SY, SL, t, 5.3, 0.075, T);
  void shown;
  L.shadow(g, SX, SY + 110, SL * 0.9, 0.18 * g.p(t, 5, 6));
  // Mary stands beside the bones
  const mk = g.p(t, 0.6, 1.4);
  girl(g, 1290, 940, 330, T, { alpha: mk, wave: t > 15.2 ? 1 : 0, facing: -1 });
  // gentlemen at the right: shake heads, then nod
  const gk = g.p(t, 8.2, 9.0);
  const shakeK = gk * (1 - g.p(t, 12.6, 13.2));
  const nodK = g.p(t, 13.2, 13.8);
  [[1640, 880, 300], [1770, 895, 280], [1530, 905, 270]].forEach(([gx, gy, gh], i) => {
    const mode = t < 13.0 ? 'shake' : 'nod';
    gent(g, gx, gy, gh, T + i * 0.7, mode, mode === 'shake' ? shakeK : nodK, gk);
  });
  L.chip(g, 'thật không?', 1610, 560, { alpha: shakeK, border: '#ff9a6a', size: 40, icon: '❓' });
  L.chip(g, 'ừ, thật!', 1610, 560, { alpha: nodK * (1 - g.p(t, 17.0, 17.8)), border: '#6fbf6a', size: 40, icon: '✔' });
  L.chip(g, 'ghép từng chiếc xương', 700, 330, { alpha: g.p(t, 5.2, 6.2) * (1 - g.p(t, 8.4, 9.2)), border: '#ffe2a8', size: 38, icon: '🧩' });
  const fk = g.p(t, 15.0, 16.0);
  L.chip(g, 'bộ xương thằn lằn cổ rắn hoàn chỉnh đầu tiên', 960, 160, { alpha: fk, border: '#ffe2a8', size: 40, icon: '🏆' });
  if (fk > 0) { star(g, 770, 700, 80 * g.p(t, 15.0, 15.6, 'outBack'), 1 - g.p(t, 16.4, 17.6)); star(g, 1180, 690, 60 * g.p(t, 15.2, 15.8, 'outBack'), 1 - g.p(t, 16.6, 17.8)); }
  g.text.era('Thằn lằn cổ rắn', g.p(t, 0.2, 1.2), { sub: 'bộ xương hoàn chỉnh đầu tiên' });
  void H; void FONT; void wrapX; void bone;
}

export default {
  id: 'c05s03x2',
  images: { mary: 'c05/mary_anning', ichthyo: 'c05/ichthyosaurus' },
  ambient: { name: 'wind', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 12, hint: 'Bấm để xem hộp sọ!', hotspot: { x: 1190, y: 450 },
      reveal: { cover: 'dust', need: 0.6, hint: 'Phủi đất đá đi nào!' }, sfx: sfxB1 },
    { id: 'b2', duration: 12, hint: 'Bấm để xem năm 1823!', hotspot: { x: 1010, y: 540 }, sfx: sfxB2 },
    { id: 'b3', duration: 12, hint: 'Bấm để khám phá tiếp!', hotspot: { x: 980, y: 760 }, sfx: sfxB3 },
  ],
  render(g, b, t) {
    if (b < 0) { b1(g, 0.0); return; }
    if (b === 0) b1(g, t);
    else if (b === 1) b2(g, t);
    else b3(g, t);
    if (b >= 1) L.wash(g, '#04080f', 0.5 * (1 - g.p(t, 0, 0.5)));
  },
};
