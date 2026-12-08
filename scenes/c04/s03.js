/**
 * scenes/c04/s03.js — c04s03 "Rừng than đá" (kỷ Than đá, ~359–299 triệu năm trước).
 *
 * Role:      b1 steamy swamp forest of giant club-moss "scale trees" (diamond-scar trunks,
 *            horsetails, ferns); camera tilts up the trunk, magnifier on the diamond pattern,
 *            30 m dimension, back down to the horsetails and ferns; b2 more oxygen -> giant
 *            insects: Meganeura vs a pigeon (same wingspan); b3 Arthropleura crawling beside an
 *            adult (longer than a grown-up is tall); b4 cross-section: trees fall, are buried,
 *            squashed and turn black -> coal (a lump + a steam train for "people burn it today").
 * Inputs:    scene contract (spec §3.1); images mega (meganeura, top view), arth (arthropleura).
 *            CUE_* = sentence starts derived from the narration length (see MAINTAINERS).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic render(g,b,t,S); heavy static art is baked once with g.layer
 *            (tall layers: forest trunks/crowns); per-frame particles <= ~300; every beat keeps
 *            idling (mist, spores, swaying plants) when t is far beyond its duration.
 * Failure:   missing image -> engine placeholder; alpha 0 draws nothing.
 */
import * as L from './_lib.js';

const DUR = [12, 12, 12, 12];
const CUE1 = [0.3, 2.2, 6.7, 14.1];
const CUE2 = [0.3, 5.9, 13.2, 14.5];
const CUE3 = [0.3, 9.7, 12.7, 14.4];
const CUE4 = [0.3, 5.2, 8.9, 13.3];
const TAU = Math.PI * 2;
const GY = 860;                         // forest ground line (world y)

// ---------------------------------------------------------------------------------------
// forest (b1, b2 backdrop, b3 backdrop)
// ---------------------------------------------------------------------------------------

/** Baked tall layers: far / mid / hero trunks with crowns, and the swampy ground. */
function forest(g) {
  const far = L.bake(g, 's3-far', -700, 1700, (c) => {
    for (let i = 0; i < 9; i++) {
      const x = 60 + i * 230 + (i % 2) * 40;
      L.lepiTrunk(c, x, 920, -20 - (i % 3) * 40, 52, { color: '#7a9a84', dark: '#3e5e4c', light: '#9ab8a2', seed: 'f' + i });
      L.lepiCrown(c, x, -20 - (i % 3) * 40, 200, { color: '#6a8e78', leaf: '#4f8a66', leaf2: '#74ad88', depth: 3, seed: 'fc' + i });
    }
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(190,220,200,0.42)';
    c.fillRect(-200, -800, L.W + 400, 1900);
  });
  const mid = L.bake(g, 's3-mid', -700, 1700, (c) => {
    [[150, -170], [520, -230], [1300, -200], [1620, -250], [1860, -160]].forEach(([x, top], i) => {
      L.lepiTrunk(c, x, 920, top, 104, { color: '#7e7048', dark: '#2e2616', light: '#aa9660', seed: 'm' + i });
      L.lepiCrown(c, x, top, 300, { color: '#6a5c38', leaf: '#3f7a3c', leaf2: '#6aa04a', depth: 4, seed: 'mc' + i });
    });
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(170,205,175,0.2)';
    c.fillRect(-200, -800, L.W + 400, 1900);
  });
  const hero = L.bake(g, 's3-hero', -700, 1700, (c) => {
    [[250, -330, 150], [770, -300, 140], [1430, -370, 160], [1800, -280, 120]].forEach(([x, top, w], i) => {
      L.lepiTrunk(c, x, 900, top, w, { color: '#7a6844', dark: '#271f12', light: '#b09a68', seed: 'h' + i });
      L.lepiCrown(c, x, top, 430, { color: '#65552f', leaf: '#356f36', leaf2: '#639c44', depth: 4, seed: 'hc' + i });
    });
  });
  const ground = L.bake(g, 's3-ground', 700, 380, (c) => {
    const r = g.rng('s3-ground');
    L.groundBase(c, { y0: 800, top: '#2f4a30', bottom: '#122012', seed: 's3g', count: 700, speck: ['rgba(10,30,10,.4)', 'rgba(150,190,110,.3)'], patches: [{ color: '#4a6a3a', alpha: 0.3, n: 12 }] });
    for (let i = 0; i < 4; i++) {            // dark swamp pools reflecting the sky
      const x = 160 + i * 480 + r() * 100, y = 880 + r() * 120, rx = 160 + r() * 160;
      const gr = c.createLinearGradient(0, y - 40, 0, y + 40);
      gr.addColorStop(0, '#8ab8a0'); gr.addColorStop(1, '#2a4a44');
      c.fillStyle = gr;
      c.beginPath(); c.ellipse(x, y, rx, 36, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(20,40,20,0.6)'; c.lineWidth = 5;
      c.beginPath(); c.ellipse(x, y, rx, 36, 0, 0, TAU); c.stroke();
      c.fillStyle = 'rgba(120,180,60,0.5)';
      for (let k = 0; k < 14; k++) { c.beginPath(); c.ellipse(x + (r() - 0.5) * rx * 1.6, y + (r() - 0.5) * 40, 10 + r() * 14, 4 + r() * 4, 0, 0, TAU); c.fill(); }
    }
    for (let i = 0; i < 26; i++) L.mossMat(c, r() * 1920, 810 + Math.pow(r(), 0.8) * 250, 150 + r() * 160, 24 + r() * 28, i % 3 ? '#3f7a34' : '#5f9a3e', 'gm' + i);
    for (let i = 0; i < 12; i++) L.fern(c, r() * 1920, 860 + r() * 190, 110 + r() * 110, { color: '#2f7a3c', light: '#58a050', fronds: 9, seed: 'gf' + i });
    L.fern(c, 1650, 1030, 250, { color: '#2f7a3c', light: '#58a050', fronds: 11, seed: 'bigfern' });
    for (let i = 0; i < 9; i++) L.horsetail(c, 60 + r() * 1800, 900 + r() * 150, 120 + r() * 120, { color: i % 2 ? '#7c9a46' : '#6a8a3c', sway: (r() - 0.5) * 0.4 });
  });
  return { far, mid, hero, ground };
}

/** Draw the whole forest at camera height cy (parallax in y for the far layers). */
function drawForest(g, T, cy, S, o = {}) {
  const ctx = g.ctx;
  const cam = { x: L.pan(T, { ax: 18, ay: 0 }).x, y: 0 };
  const dy = (f) => (cy - 540) * (1 - f);
  const pal = L.SKY.swamp;
  L.drawSky(g, pal, { horizon: GY, top: -900 });
  g.fx.glow(1500, -260, 900, '#fff6c0', 0.28);
  L.put(g, S.far, cam, 0.3, 1, dy(0.3));
  L.beams(g, { x0: 1300, count: 5, angle: 1.35, len: 1300, alpha: 0.1, color: '#fff6c8', t: T, seed: 's3-beams', y0: -300 + (cy - 540) * 0.4 });
  L.put(g, S.mid, cam, 0.65, 1, dy(0.65));
  L.mist(g, T, { y: 740, h: 200, color: '#cfe8cf', alpha: (o.mist ?? 0.3) * 0.7, count: 5, seed: 's3-mist-a', speed: 6 });
  L.put(g, S.hero, cam, 1, 1, 0);
  L.put(g, S.ground, cam, 1, 1, 0);
  // live: swaying horsetails in the foreground
  ctx.save();
  ctx.translate(cam.x * 1.15, 0);
  [[190, 1060, 330], [430, 1085, 220], [1250, 1075, 260], [1860, 1070, 300]].forEach(([x, y, h], i) => L.horsetail(ctx, x, y, h, { color: i % 2 ? '#6a8a3c' : '#7c9a46', sway: 0.22 * Math.sin(T * 0.7 + i * 1.6) }));
  ctx.restore();
  L.mist(g, T, { y: 880, h: 170, color: '#d8ecd6', alpha: o.mist ?? 0.3, count: 6, seed: 's3-mist-b', speed: 9 });
  // steam rising from the pools + spores
  g.fx.particles({ seed: 's3-steam', count: Math.round(60 * (o.steam ?? 1)), t: T, origin: { x: 960, y: 960 }, originSpread: 900, speed: [14, 40], angle: [-Math.PI * 0.62, -Math.PI * 0.38], life: [4, 7], size: [24, 60], colors: ['rgba(235,250,235,0.18)'], blend: 'source-over', loop: true, alpha: 0.55 * (o.steam ?? 1), fade: 'inout' });
  L.motes(g, T, { count: 40, color: '#f2ffc8', alpha: 0.32, wind: 8, seed: 's3-spores', size: 2.2, y0: 100 + (cy - 540) * 0, y1: 900 });
}

/** Big zoomed diamond-scar pattern for the magnifier. */
function diamondsZoom(c, r, T) {
  c.fillStyle = '#6a583a';
  c.fillRect(-r, -r, 2 * r, 2 * r);
  const w = 118, h = 150;
  for (let row = -3; row <= 3; row++) {
    for (let col = -3; col <= 3; col++) {
      const x = col * w + (row % 2 ? w / 2 : 0), y = row * h * 0.62;
      const gr = c.createLinearGradient(x - w / 2, y, x + w / 2, y);
      gr.addColorStop(0, '#2a2112'); gr.addColorStop(0.5, '#7a6641'); gr.addColorStop(1, '#3a2f1b');
      c.fillStyle = gr;
      c.beginPath(); c.moveTo(x, y - h * 0.5); c.lineTo(x + w * 0.48, y); c.lineTo(x, y + h * 0.5); c.lineTo(x - w * 0.48, y); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(20,14,6,0.7)'; c.lineWidth = 5; c.stroke();
      c.fillStyle = 'rgba(15,10,4,0.7)';
      c.beginPath(); c.ellipse(x, y - 6, 9, 15, 0, 0, TAU); c.fill();
    }
  }
  void T;
}

// ---------------------------------------------------------------------------------------
// props
// ---------------------------------------------------------------------------------------

/** Dragonfly (top view image) heading along `ang` (canvas radians), wings flapping. */
function dragonfly(g, key, x, y, span, ang, t, o = {}) {
  const img = g.img(key);
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const s = span / iw;
  const c = g.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(ang + Math.PI / 2);
  c.globalAlpha *= o.alpha ?? 1;
  const flap = 0.78 + 0.22 * Math.cos(t * TAU * (o.hz ?? 9));
  c.scale(s * flap, s);
  c.drawImage(img, -iw / 2, -ih / 2);
  c.restore();
  return { x, y, w: span, h: ih * s };
}

/** Pigeon seen from above, wings spread (same top view as the dragonfly). span in px. */
function pigeon(g, x, y, span, t, alpha = 1) {
  if (alpha <= 0) return;
  const c = g.ctx;
  const f = 0.86 + 0.14 * Math.cos(t * TAU * 1.6);
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.scale(span / 600, span / 600);
  c.lineJoin = 'round';
  // tail fan
  const tg = c.createLinearGradient(0, 40, 0, 220);
  tg.addColorStop(0, '#7f8aa0'); tg.addColorStop(1, '#4e5870');
  c.fillStyle = tg;
  c.beginPath(); c.moveTo(-30, 50); c.lineTo(-52, 215); c.quadraticCurveTo(0, 235, 52, 215); c.lineTo(30, 50); c.closePath(); c.fill();
  // wings (flap = squash along x): fanned primary feathers + covert layers
  for (const sd of [-1, 1]) {
    c.save();
    c.scale(sd * f, 1);
    for (let i = 0; i < 10; i++) {
      const ang = -0.78 + i * 0.15;
      const L2 = 272 - Math.abs(i - 4) * 14;
      const cx = 28 + Math.cos(ang) * L2 / 2, cy = 4 + Math.sin(ang) * L2 / 2;
      c.save();
      c.translate(cx, cy);
      c.rotate(ang);
      c.fillStyle = i % 2 ? '#8a95ae' : '#7a86a2';
      c.strokeStyle = 'rgba(30,36,60,0.5)'; c.lineWidth = 3;
      c.beginPath(); c.ellipse(0, 0, L2 / 2, 21, 0, 0, TAU); c.fill(); c.stroke();
      c.restore();
    }
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? '#b0bace' : '#a4afc6';
      c.beginPath(); c.ellipse(60 + i * 26, -20 + i * 14 - Math.abs(i - 2) * 6, 70 - i * 6, 26, -0.45 + i * 0.12, 0, TAU); c.fill();
    }
    c.fillStyle = '#2d3550';
    c.beginPath(); c.ellipse(150, 40, 70, 11, 0.35, 0, TAU); c.fill();
    c.restore();
  }
  // body, neck patch, head, beak
  const bg = c.createLinearGradient(-40, 0, 40, 0);
  bg.addColorStop(0, '#8a96ae'); bg.addColorStop(0.5, '#b8c2d6'); bg.addColorStop(1, '#7a86a0');
  c.fillStyle = bg;
  c.beginPath(); c.ellipse(0, 20, 46, 108, 0, 0, TAU); c.fill();
  c.fillStyle = '#4a9a78';
  c.beginPath(); c.ellipse(0, -62, 34, 20, 0, 0, TAU); c.fill();
  c.fillStyle = '#9a4a8a';
  c.beginPath(); c.ellipse(0, -56, 20, 9, 0, 0, TAU); c.fill();
  c.fillStyle = '#9aa6bc';
  c.beginPath(); c.arc(0, -96, 26, 0, TAU); c.fill();
  c.fillStyle = '#e8a050';
  c.beginPath(); c.arc(-11, -100, 5.5, 0, TAU); c.arc(11, -100, 5.5, 0, TAU); c.fill();
  c.fillStyle = '#111';
  c.beginPath(); c.arc(-11, -100, 2.6, 0, TAU); c.arc(11, -100, 2.6, 0, TAU); c.fill();
  c.fillStyle = '#f4d8c0';
  c.beginPath(); c.moveTo(-7, -116); c.lineTo(7, -116); c.lineTo(0, -146); c.closePath(); c.fill();
  c.restore();
}

/** Falling scale tree (b4): pivots at its foot, crown at the free end. */
function fallingTree(g, x, y, h, ang, alpha = 1) {
  if (alpha <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.rotate(ang);
  const w = h * 0.1;
  const gr = c.createLinearGradient(-w, 0, w, 0);
  gr.addColorStop(0, '#8a7448'); gr.addColorStop(1, '#2f2616');
  c.fillStyle = gr;
  c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w * 0.45, -h); c.lineTo(w * 0.45, -h); c.lineTo(w, 0); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(25,18,8,0.55)'; c.lineWidth = 3;
  for (let i = 1; i < 9; i++) {
    const yy = -h * i / 9, ww = w * (1 - 0.55 * i / 9);
    c.beginPath(); c.moveTo(-ww, yy); c.lineTo(0, yy - 12); c.lineTo(ww, yy); c.stroke();
  }
  for (let i = 0; i < 7; i++) {
    c.fillStyle = i % 2 ? '#3f7a3c' : '#5f9a44';
    c.beginPath(); c.ellipse(-w * 1.2 + i * w * 0.4, -h - 20 - (i % 3) * 18, w * 1.1, w * 0.7, i * 0.5, 0, TAU); c.fill();
  }
  c.restore();
}

/** Coal chunk polygon with glints (b4). */
function coalLump(g, x, y, s, a = 1) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha *= a;
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = '#17161a';
  c.beginPath();
  [[-110, 40], [-130, -10], [-80, -70], [-20, -100], [50, -85], [110, -40], [125, 20], [70, 60], [-30, 70]].forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
  c.closePath(); c.fill();
  c.fillStyle = '#34343c';
  c.beginPath(); c.moveTo(-80, -70); c.lineTo(-20, -100); c.lineTo(50, -85); c.lineTo(0, -40); c.closePath(); c.fill();
  c.fillStyle = '#0a0a0c';
  c.beginPath(); c.moveTo(125, 20); c.lineTo(110, -40); c.lineTo(40, -10); c.lineTo(70, 60); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-60, -60); c.lineTo(-30, -78); c.moveTo(20, -70); c.lineTo(45, -60); c.moveTo(-90, 10); c.lineTo(-80, -10); c.stroke();
  c.restore();
}

/** Small steam locomotive (side view) travelling right; length ~520 px at s=1. */
function train(g, x, y, s, T) {
  const c = g.ctx;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.lineJoin = 'round';
  c.fillStyle = '#26262e'; c.strokeStyle = '#0a0a0e'; c.lineWidth = 4;
  c.fillRect(0, -110, 190, 70); c.strokeRect(0, -110, 190, 70);            // boiler
  c.fillStyle = '#c23a2e'; c.fillRect(190, -150, 90, 110); c.strokeRect(190, -150, 90, 110);   // cab
  c.fillStyle = '#ffe9a0'; c.fillRect(215, -128, 40, 34);
  c.fillStyle = '#26262e'; c.fillRect(24, -154, 34, 48); c.fillRect(12, -170, 58, 18);          // chimney
  for (const wx of [40, 120, 220]) {
    c.fillStyle = '#c23a2e'; c.beginPath(); c.arc(wx, -34, 34, 0, TAU); c.fill(); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(wx, -34); c.lineTo(wx + 30 * Math.cos(T * 6 + wx), -34 + 30 * Math.sin(T * 6 + wx)); c.stroke();
    c.strokeStyle = '#0a0a0e'; c.lineWidth = 4;
  }
  for (const wx of [330, 480]) {                                           // coal wagons
    c.fillStyle = '#4a3a2a'; c.fillRect(wx - 70, -100, 140, 56); c.strokeRect(wx - 70, -100, 140, 56);
    c.fillStyle = '#17161a'; c.beginPath(); c.moveTo(wx - 64, -100); c.quadraticCurveTo(wx, -150, wx + 64, -100); c.closePath(); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.arc(wx - 36, -30, 24, 0, TAU); c.arc(wx + 36, -30, 24, 0, TAU); c.fill();
  }
  c.restore();
}

// ---------------------------------------------------------------------------------------
// coal cross-section (b4)
// ---------------------------------------------------------------------------------------

const BX0 = 170, BX1 = 1750, BASE = 860;

/** Heights of the stack, bottom to top, at time t (growth + compression). */
function stack(g, t) {
  const grow2 = g.p(t, 1.0, 5.0, 'linear');                 // peat of log layer 2 piles up
  const grow3 = g.p(t, CUE4[1] + 0.2, CUE4[2] - 0.3, 'inOutSine');
  const comp = g.p(t, CUE4[2], CUE4[3] - 0.5, 'inOutCubic');
  const mudK = 1 - 0.58 * comp, peatK = 1 - 0.72 * comp;
  const layers = [
    { k: 'rock', h: 80, col: ['#6a6a74', '#4a4a54'], black: 0 },
    { k: 'mud', h: 82 * mudK, col: ['#a89268', '#78684a'], black: comp * 0.35 },
    { k: 'peat', h: 82 * peatK, col: ['#7a5c34', '#4a3a22'], black: comp },
    { k: 'mud', h: 100 * mudK, col: ['#b49c70', '#82704e'], black: comp * 0.35 },
    { k: 'peat', h: 84 * grow2 * peatK, col: ['#7a5c34', '#4a3a22'], black: comp },
    { k: 'mud', h: 40 * grow3 * mudK, col: ['#b8a07a', '#86744f'], black: comp * 0.35 },
  ];
  const total = layers.reduce((a, l) => a + l.h, 0);
  layers.push({ k: 'cover', h: comp > 0 ? Math.max(0, 468 - total) : 0, col: ['#7a6444', '#4a3c26'], black: 0 });
  let y = BASE;
  return layers.map((l) => { const y1 = y; y -= l.h; return { ...l, y0: y, y1 }; });
}

function drawStack(g, t, T, st) {
  const c = g.ctx;
  const comp = g.p(t, CUE4[2], CUE4[3] - 0.5, 'inOutCubic');
  c.save();
  L.rr(c, BX0, st[st.length - 1].y0, BX1 - BX0, BASE - st[st.length - 1].y0, 6);
  c.clip();
  st.forEach((l, i) => {
    if (l.h < 0.5) return;
    const gr = c.createLinearGradient(0, l.y0, 0, l.y1);
    if (l.k === 'peat') {
      gr.addColorStop(0, g.mix(l.col[0], '#101012', l.black));
      gr.addColorStop(1, g.mix(l.col[1], '#08080a', l.black));
    } else {
      gr.addColorStop(0, g.mix(l.col[0], '#5a5a60', l.black));
      gr.addColorStop(1, g.mix(l.col[1], '#3a3a40', l.black));
    }
    c.fillStyle = gr;
    c.fillRect(BX0, l.y0, BX1 - BX0, l.h + 1);
    if (l.k === 'peat') {                       // logs seen in cross-section: rings flatten into lines
      const r = g.rng('s3-logs' + i);
      const n = 17;
      for (let j = 0; j < n; j++) {
        const x = BX0 + 60 + (j + 0.5 * (j % 2)) * ((BX1 - BX0 - 120) / n) + (r() - 0.5) * 16;
        const rowY = l.y0 + l.h * (0.3 + 0.4 * ((j * 7) % 3) / 2);
        const rx = 44, ry = Math.max(2, l.h * 0.36);
        c.fillStyle = g.mix('#9a7a4a', '#1c1b20', l.black);
        c.beginPath(); c.ellipse(x, rowY, rx, ry, 0, 0, TAU); c.fill();
        if (l.black < 0.6) {
          c.strokeStyle = `rgba(60,40,20,${0.6 * (1 - l.black)})`; c.lineWidth = 2;
          for (let q = 1; q < 3; q++) { c.beginPath(); c.ellipse(x, rowY, rx * q / 3, ry * q / 3, 0, 0, TAU); c.stroke(); }
        }
      }
      if (comp > 0.85) {                         // glossy glints on the finished coal
        const k = (comp - 0.85) / 0.15;
        c.strokeStyle = `rgba(255,255,255,${0.7 * k})`; c.lineWidth = 3; c.lineCap = 'round';
        const r2 = g.rng('s3-glint' + i);
        for (let q = 0; q < 10; q++) {
          const gx = BX0 + 80 + r2() * (BX1 - BX0 - 160), gy = l.y0 + l.h * (0.2 + 0.6 * r2()), tw = 0.5 + 0.5 * Math.sin(T * 3 + q);
          c.globalAlpha = k * tw;
          c.beginPath(); c.moveTo(gx - 10, gy + 4); c.lineTo(gx + 10, gy - 4); c.stroke();
        }
        c.globalAlpha = 1;
      }
    } else if (l.k === 'cover' || l.k === 'mud') {
      const r = g.rng('s3-mud' + i);
      c.fillStyle = 'rgba(40,30,18,0.25)';
      for (let q = 0; q < 70; q++) { c.beginPath(); c.ellipse(BX0 + r() * (BX1 - BX0), l.y0 + r() * Math.max(1, l.h), 2 + r() * 5, 1 + r() * 2, 0, 0, TAU); c.fill(); }
    }
    c.strokeStyle = 'rgba(10,8,4,0.4)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(BX0, l.y0); c.lineTo(BX1, l.y0); c.stroke();
  });
  c.restore();
  c.strokeStyle = 'rgba(255,244,214,0.5)';
  c.lineWidth = 4;
  L.rr(c, BX0, st[st.length - 1].y0, BX1 - BX0, BASE - st[st.length - 1].y0, 6);
  c.stroke();
}

// ---------------------------------------------------------------------------------------
// scene
// ---------------------------------------------------------------------------------------

export default {
  id: 'c04s03',
  images: { mega: 'c04/meganeura', arth: 'c04/arthropleura' },
  ambient: { name: 'wind', vol: 0.14 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào cây vảy khổng lồ!', hotspot: { x: 770, y: 520 },
      sfx: [{ at: 0.4, name: 'chime', opts: { vol: 0.35 } }, { at: 2.4, name: 'water', opts: { vol: 0.3 } }, { at: 6.9, name: 'whoosh', opts: { vol: 0.35, pitch: 0.7 } }, { at: 7.9, name: 'pop', opts: { vol: 0.45 } }, { at: 14.3, name: 'sparkle', opts: { vol: 0.4 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào chuồn chuồn khổng lồ!', hotspot: { x: 620, y: 560 },
      sfx: [{ at: 0.4, name: 'hum', opts: { vol: 0.25 } }, { at: 6.0, name: 'whoosh', opts: { vol: 0.4 } }, { at: 7.0, name: 'pop', opts: { vol: 0.45 } }, { at: 13.4, name: 'chime', opts: { vol: 0.5 } }, { at: 14.7, name: 'chirp', opts: { vol: 0.4 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào Arthropleura!', hotspot: { x: 760, y: 700 },
      sfx: [{ at: 0.5, name: 'wind', opts: { vol: 0.2 } }, { at: 3.7, name: 'pop', opts: { vol: 0.4 } }, { at: 6.6, name: 'pop', opts: { vol: 0.4, pitch: 1.2 } }, { at: 12.9, name: 'pop', opts: { vol: 0.3, pitch: 0.8 } }, { at: 14.6, name: 'sparkle', opts: { vol: 0.45 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm vào lớp than đá!', hotspot: { x: 960, y: 700 },
      sfx: [{ at: 0.9, name: 'impact', opts: { vol: 0.5 } }, { at: 1.0, name: 'splash', opts: { vol: 0.5 } }, { at: 2.5, name: 'impact', opts: { vol: 0.5, pitch: 0.9 } }, { at: 2.6, name: 'splash', opts: { vol: 0.5 } }, { at: 4.1, name: 'impact', opts: { vol: 0.5, pitch: 0.8 } }, { at: 4.2, name: 'splash', opts: { vol: 0.5 } }, { at: 5.4, name: 'rumble', opts: { vol: 0.35, dur: 4 } }, { at: 9.0, name: 'rumble', opts: { vol: 0.45, dur: 5 } }, { at: 13.4, name: 'chime', opts: { vol: 0.55 } }, { at: 14.2, name: 'whoosh', opts: { vol: 0.3 } }] },
  ],

  init(S, g) {
    void g;
    // layers are baked lazily through g.layer in forest(); nothing else to precompute
    S.dummy = 1;
  },

  render(g, b, t, S) {
    const T = g.time;
    const ctx = g.ctx;
    const F = forest(g);

    // ================================================================ intro + b1: giant club-moss forest
    if (b <= 0) {
      const tiltUp = b === 0 ? g.p(t, CUE1[2], CUE1[2] + 4.3, 'inOutCubic') : 0;
      const tiltDown = b === 0 ? g.p(t, CUE1[3], CUE1[3] + 2.6, 'inOutCubic') : 0;
      const cy = 540 - 790 * (tiltUp - tiltDown);
      const steamK = b < 0 ? 0.6 : 0.5 + 0.5 * g.p(t, CUE1[1], CUE1[1] + 4);
      g.camera({ x: 960, y: cy }, () => {
        drawForest(g, T, cy, F, { mist: b < 0 ? 0.35 : 0.2 + 0.25 * g.p(t, CUE1[1], CUE1[1] + 4), steam: steamK });
        if (b === 0) {
          // 30 m dimension along the nearest giant trunk + a child for scale
          const da = g.p(t, CUE1[2] + 3.4, CUE1[2] + 4.6);
          if (da > 0) {
            const x = 915;
            ctx.save();
            ctx.globalAlpha = da;
            ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 5; ctx.setLineDash([16, 10]);
            ctx.beginPath(); ctx.moveTo(x, GY + 20); ctx.lineTo(x, GY + 20 - (GY + 20 + 300) * g.p(t, CUE1[2] + 3.4, CUE1[2] + 5, 'inOutSine')); ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
            g.text.label('≈ 30 m', 1010, -250, { size: 56, color: '#ffe2a8', alpha: da, box: true });
            g.text.label('cao bằng nhà 10 tầng', 1010, -175, { size: 34, color: '#fff0c8', alpha: da, box: true });
          }
          L.child(g, 1010, GY + 40, 47, { t: T, alpha: g.p(t, CUE1[2] + 3, CUE1[2] + 4) });
        }
      });
      if (b === 0) {
        // sentence 1: welcome
        L.chip(g, 'Chào mừng đến kỷ Than đá!', 960, 200, { alpha: g.p(t, 0.3, 1.1) * (1 - g.p(t, CUE1[1] + 1.8, CUE1[1] + 2.6)), border: '#9fe08a', size: 42 });
        L.chip(g, 'rừng đầm lầy ẩm ướt, hơi nước mù mịt', 960, 200, { alpha: g.p(t, CUE1[1] + 2.4, CUE1[1] + 3.2) * (1 - g.p(t, CUE1[2] - 0.2, CUE1[2] + 0.4)), border: '#cfe8cf', size: 36 });
        // sentence 3: Lepidodendron + diamond pattern magnifier
        const la = g.p(t, CUE1[2] + 1.2, CUE1[2] + 2.0) * (1 - g.p(t, CUE1[3] - 0.4, CUE1[3] + 0.4));
        L.lens(g, 1560, 360, 200, la, (c, r) => diamondsZoom(c, r, T), { from: { x: 800, y: 540 + (cy < 540 ? 0 : 0) }, rim: '#ffe2a8', bg: '#3a2f1b' });
        g.text.label('hoa văn hình thoi', 1560, 590, { size: 36, color: '#ffe2a8', alpha: la, box: true });
        g.text.era('Rừng than đá', g.p(t, 0, 1) * (1 - g.p(t, CUE1[2], CUE1[2] + 1)), { sub: 'kỷ Than đá · ~359–299 triệu năm trước' });
        g.text.era('Lepidodendron', g.p(t, CUE1[2] + 0.4, CUE1[2] + 1.4) * (1 - g.p(t, CUE1[3], CUE1[3] + 0.8)), { sub: 'cây vảy khổng lồ · đọc là Lê-pi-đô-đen-đrôn' });
        // sentence 4: horsetails and ferns
        const ha = g.p(t, CUE1[3] + 2.0, CUE1[3] + 2.8);
        g.text.label('cỏ tháp bút', 330, 560, { size: 38, color: '#fff0c8', alpha: ha, box: true, line: { x: 205, y: 780 } });
        g.text.label('dương xỉ', 1560, 640, { size: 38, color: '#ffe2a8', alpha: g.p(t, CUE1[3] + 3.0, CUE1[3] + 3.8), box: true, line: { x: 1640, y: 880 } });
      } else {
        g.text.era('Rừng than đá', g.p(t, 0.3, 1.5), { sub: 'kỷ Than đá · ~359–299 triệu năm trước' });
      }
      return;
    }

    // ================================================================ b2: Meganeura vs pigeon
    if (b === 1) {
      g.camera({ x: 960, y: 420 }, () => drawForest(g, T, 420, F, { mist: 0.4, steam: 0.7 }));
      L.wash(g, '#16301e', 0.28);
      L.mist(g, T, { y: 650, h: 500, color: '#e0f0d8', alpha: 0.3, count: 5, seed: 's3-b2-fog' });
      // oxygen: two bars + drifting "O₂" tags
      const bk = g.p(t, 0.3, 4.5, 'outCubic') * (1 - g.p(t, CUE2[1] - 0.2, CUE2[1] + 0.8));
      ctx.save();
      const bx = 1560, by = 720;
      L.card(g, bx - 210, by - 400, 420, 480, { fill: 'rgba(8,30,20,0.6)', border: '#9fe08a', alpha: bk });
      ctx.globalAlpha = bk;
      ctx.fillStyle = '#7fb8e8'; ctx.fillRect(bx - 130, by - 150 * bk, 90, 150 * bk);
      ctx.fillStyle = '#9fe08a'; ctx.fillRect(bx + 40, by - 250 * bk, 90, 250 * bk);
      ctx.restore();
      g.text.label('oxy', bx, by - 345, { size: 40, color: '#e8ffe0', alpha: bk });
      g.text.label('ngày nay', bx - 85, by + 34, { size: 28, color: '#cfe8ff', alpha: bk });
      g.text.label('kỷ Than đá', bx + 85, by + 34, { size: 28, color: '#d8ffc8', alpha: bk });
      const r = g.rng('s3-o2');
      for (let i = 0; i < 9; i++) {
        const x0 = 120 + r() * 1100, sp = 22 + r() * 22, ph = r() * 6;
        const y = 900 - ((T * sp + r() * 900) % 900) - 40;
        g.text.label('O₂', x0 + 24 * Math.sin(T * 0.5 + ph), y, { size: 30, color: '#d8ffd0', alpha: 0.5 * g.p(t, 0.8, 2.0) });
      }
      // background dragonflies (small ones) for "insects grew big"
      for (let i = 0; i < 4; i++) {
        const a = T * 0.35 + i * 1.7;
        dragonfly(g, 'mega', 300 + i * 360 + 120 * Math.sin(a), 330 + 60 * Math.sin(a * 1.3 + i) + (i % 2) * 140, 90, Math.cos(a) > 0 ? -0.3 : Math.PI + 0.3, T + i, { alpha: 0.55 * g.p(t, 1, 2.5), hz: 10 });
      }
      // hero Meganeura arrives (5.9) and hovers
      const enter = g.p(t, CUE2[1] - 0.4, CUE2[1] + 1.4, 'outCubic');
      const mx = g.lerp(-300, 640, enter), my = 560 + 22 * Math.sin(T * 1.1) - 40 * (1 - enter);
      const span = 600;
      const hp = dragonfly(g, 'mega', mx, my, span, -Math.PI / 2 + 0.25 * Math.sin(T * 0.6), T, { hz: 7 });
      void hp;
      const da = g.p(t, CUE2[1] + 1.2, CUE2[1] + 2.0);
      if (da > 0) {
        L.dimension(g, mx - span / 2, 300, mx + span / 2, 300, 'Meganeura ≈ 70 cm', da, '#ffe2a8');
      }
      g.text.era('Meganeura', g.p(t, CUE2[1] - 0.2, CUE2[1] + 0.8) * (1 - g.p(t, CUE2[2], CUE2[2] + 1)), { sub: 'chuồn chuồn khổng lồ · đọc là Mê-ga-nê-u-ra' });
      L.chip(g, 'Nhiều oxy hơn → côn trùng lớn lên thật to', 960, 200, { alpha: g.p(t, 0.8, 1.6) * (1 - g.p(t, CUE2[1] - 0.5, CUE2[1] + 0.2)), border: '#9fe08a', size: 36 });
      // 13.2-14.5 "Em có biết không?" / pigeon
      const ea = g.p(t, CUE2[2], CUE2[2] + 0.9) * (1 - g.p(t, CUE2[3] + 0.4, CUE2[3] + 1.2));
      if (ea > 0) g.text.factCard('Em có biết không?', ['Cánh của nó rộng bằng cánh một chú chim bồ câu!'], ea, { icon: '🕊', accent: '#9fe08a', y: 380, x: 1130, w: 640 });
      const pe = g.p(t, CUE2[3], CUE2[3] + 1.4, 'outCubic');
      if (pe > 0) {
        const px = g.lerp(2300, 1360, pe), py = 560 + 16 * Math.sin(T * 1.3);
        pigeon(g, px, py, 540, T, 1);
        const pd = g.p(t, CUE2[3] + 1.2, CUE2[3] + 2.0);
        L.dimension(g, px - 270, 300, px + 270, 300, 'chim bồ câu ≈ 65 cm', pd, '#cfe8ff');
        L.chip(g, 'rộng ngang nhau!', 960, 440, { alpha: g.p(t, CUE2[3] + 2.0, CUE2[3] + 2.8), border: '#ffd27a', size: 38 });
      }
      return;
    }

    // ================================================================ b3: Arthropleura
    if (b === 2) {
      drawForest(g, T, 540, F, { mist: 0.3, steam: 0.5 });
      L.wash(g, '#0e2412', 0.15);
      // leaf litter near the ground (live, cheap)
      const r = g.rng('s3-litter');
      ctx.save();
      for (let i = 0; i < 60; i++) {
        const x = r() * 1920, y = 800 + r() * 190;
        ctx.fillStyle = i % 3 ? 'rgba(90,70,30,0.5)' : 'rgba(60,90,30,0.45)';
        ctx.beginPath(); ctx.ellipse(x, y, 20 + r() * 30, 5 + r() * 6, r() * 0.6, 0, TAU); ctx.fill();
      }
      ctx.restore();
      const ppm = 340;
      const len = 2.4 * ppm;                                                       // ~2.4 m
      const enter = g.p(t, 0, 3.6, 'outCubic');
      const crawl = Math.max(0, t - 3.6) * 20;
      const ax = g.lerp(-500, 640, enter) + crawl + 8 * Math.sin(T * 0.5);
      const nibble = t > CUE3[2] ? Math.max(0, Math.sin(g.stepped(t, 6) * 3.5)) : 0;
      const pose = L.animal(g, 'arth', { x: ax, y: 868, length: len, facing: 'right', t: g.stepped(T, 8), walk: { hz: 1.0, amp: 3 }, tail: { amp: 0.03, hz: 0.6 }, tilt: 0.05 * nibble, breathe: 0.01, shadowScale: 0.9 });
      // adult for scale
      const aa = g.p(t, 3.2, 4.2);
      if (aa > 0) {
        const hx = 1560;
        const wave = t > CUE3[3];
        L.child(g, hx, 878, 1.7 * ppm, { t: T, alpha: aa, wave });   // feet raised out of the subtitle band (review m12)
        ctx.save();
        ctx.globalAlpha = aa * g.p(t, 4.6, 5.4);
        ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 5; ctx.setLineDash([14, 9]);
        ctx.beginPath(); ctx.moveTo(hx + 200, 878); ctx.lineTo(hx + 200, 878 - 1.7 * ppm); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        g.text.label('người lớn ≈ 1,7 m', hx + 20, 330, { size: 36, color: '#ffe2a8', alpha: g.p(t, 4.6, 5.4), box: true });
      }
      // length of Arthropleura
      const la = g.p(t, 6.0, 7.0);
      L.dimension(g, ax - len / 2, 640, ax + len / 2, 640, 'dài hơn 2 m', la, '#ff9a8a');
      g.text.era('Arthropleura', g.p(t, 0.3, 1.4) * (1 - g.p(t, 6, 7)), { sub: 'cuốn chiếu khổng lồ · đọc là Ác-trô-plê-u-ra' });
      L.chip(g, 'Dài hơn cả một người lớn cao!', 960, 200, { alpha: g.p(t, 1.0, 1.8) * (1 - g.p(t, CUE3[1] - 0.3, CUE3[1] + 0.3)), border: '#ff9a8a', size: 38 });
      L.chip(g, 'bò chậm rãi giữa đám dương xỉ', 960, 200, { alpha: g.p(t, CUE3[1], CUE3[1] + 0.8) * (1 - g.p(t, CUE3[2] - 0.2, CUE3[2] + 0.4)), border: '#9fe08a', size: 36 });
      L.chip(g, 'có lẽ ăn lá mục', 960, 200, { alpha: g.p(t, CUE3[2], CUE3[2] + 0.8) * (1 - g.p(t, CUE3[3] - 0.2, CUE3[3] + 0.4)), border: '#ffd27a', size: 38 });
      L.chip(g, 'hiền lành, không hung dữ!', 960, 200, { icon: '♥', alpha: g.p(t, CUE3[3], CUE3[3] + 0.8), border: '#ff9ac0', size: 40 });
      if (nibble > 0.2) g.fx.particles({ seed: 's3-nibble', count: 24, t: t * 2, origin: { x: pose.mouth.x + 20, y: 868 }, originSpread: 40, speed: [20, 80], angle: [-Math.PI * 0.9, -Math.PI * 0.1], life: [0.5, 1.1], size: [2, 5], colors: ['#7a6a3a'], blend: 'source-over', loop: true, alpha: 0.6 * nibble });
      if (t > CUE3[3]) g.fx.particles({ seed: 's3-heart', count: 14, t: t - CUE3[3], origin: { x: 1560, y: 400 }, originSpread: 120, speed: [20, 70], angle: [-Math.PI * 0.8, -Math.PI * 0.2], life: [1.4, 2.6], size: [3, 7], colors: ['#ffb8d0', '#ffe2a8'], blend: 'lighter', shape: 'glow', loop: true, emitOver: 2 });
      // foreground ferns passing in front of its legs
      ctx.save();
      L.fern(ctx, 170, 1080, 260, { color: '#2f7a3c', light: '#58a050', fronds: 9, sway: 0.1 * Math.sin(T * 0.8), seed: 'b3-fa' });
      L.fern(ctx, 1000, 1090, 220, { color: '#2f7a3c', light: '#58a050', fronds: 9, sway: 0.1 * Math.sin(T * 0.7 + 2), seed: 'b3-fb' });
      L.fern(ctx, 1810, 1085, 280, { color: '#2f7a3c', light: '#58a050', fronds: 9, sway: 0.1 * Math.sin(T * 0.9 + 1), seed: 'b3-fc' });
      ctx.restore();
      return;
    }

    // ================================================================ b4: coal formation cross-section
    {
      const pal = L.SKY.swamp;
      const st = stack(g, t);
      const top = st[st.length - 1].y0;
      const comp = g.p(t, CUE4[2], CUE4[3] - 0.5, 'inOutCubic');
      L.drawSky(g, pal, { horizon: 380, top: -200 });
      L.sun(g, 1560, 150, 56, pal, 1);
      const hills = L.bake(g, 's3-b4-hills', 180, 400, (c) => {
        L.ridge(c, 's3-b4-h1', { base: 470, amp: 150, color: '#7aa08a', fade: '#a8c8b0', freq: 0.4, jag: 4 });
        L.ridge(c, 's3-b4-h2', { base: 540, amp: 90, color: '#4f8a56', fade: '#6aa060', freq: 0.8 });
      });
      L.put(g, hills, null, 1, 1, 0);
      // ground behind the block (left/right of it) so the cut-away reads as a slice of land
      const soil = ctx.createLinearGradient(0, 392, 0, 1080);
      soil.addColorStop(0, '#6e5a3a'); soil.addColorStop(1, '#1c150c');
      ctx.fillStyle = soil;
      ctx.fillRect(0, 392, L.W, 700);
      // water on top of the sinking peat until compression starts, then a green land surface
      const waterTop = 430;
      if (top > waterTop - 1) {
        ctx.save();
        ctx.beginPath(); ctx.rect(BX0, waterTop, BX1 - BX0, top - waterTop); ctx.clip();
        const wg = ctx.createLinearGradient(0, waterTop, 0, top);
        wg.addColorStop(0, 'rgba(100,190,180,0.85)'); wg.addColorStop(1, 'rgba(30,90,80,0.9)');
        ctx.fillStyle = wg;
        ctx.fillRect(BX0, waterTop, BX1 - BX0, top - waterTop);
        ctx.strokeStyle = 'rgba(240,255,250,0.8)'; ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = BX0; x <= BX1; x += 24) ctx.lineTo(x, waterTop + 3 * Math.sin(x * 0.03 + T * 1.3));
        ctx.stroke();
        ctx.restore();
      }
      // shore with the standing trees on the left (x < 900): the trees topple into the water
      const bank = L.bake(g, 's3-b4-bank', 300, 260, (c) => {
        c.fillStyle = '#4a3a22'; c.beginPath(); c.moveTo(0, 560); c.lineTo(0, 400); c.lineTo(BX0 + 700, 400); c.quadraticCurveTo(BX0 + 760, 410, BX0 + 800, 470); c.lineTo(BX0 + 800, 560); c.closePath(); c.fill();
        c.fillStyle = '#4f8a3c'; c.fillRect(0, 392, BX0 + 700, 14);
        for (let i = 0; i < 12; i++) L.fern(c, 20 + i * 70, 400, 60, { color: '#3a8a40', light: '#58a050', fronds: 6, seed: 'bk' + i });
      });
      L.put(g, bank, null, 1);
      const trees = [[470, 440, 0.9], [640, 400, 2.5], [800, 460, 4.1]];
      trees.forEach(([x, h, tf], i) => {
        const fall = g.p(t, tf, tf + 1.0, 'inQuad');
        const sink = g.p(t, tf + 1.0, tf + 2.2, 'inOutSine');
        const ang = fall * 1.4;
        const px = x, py = 400;
        fallingTree(g, px, py + 60 * sink, h, ang, (1 - sink));
        if (t >= tf + 0.9 && t < tf + 2.4) {
          g.fx.particles({ seed: 's3-splash' + i, count: 40, t: t - tf - 0.9, origin: { x: px + Math.sin(1.4) * h * 0.85, y: waterTop }, speed: [80, 300], angle: [-Math.PI * 0.85, -Math.PI * 0.15], life: [0.5, 1.2], size: [2, 5], colors: ['rgba(240,255,250,0.85)'], blend: 'source-over', gravity: 520 });
        }
      });
      drawStack(g, t, T, st);
      // new forest on the surface once everything has been squashed (coal seam is deep now)
      if (comp > 0.1) {
        const surf = top;
        ctx.save();
        ctx.globalAlpha = g.p(t, CUE4[2] + 1, CUE4[2] + 3);
        ctx.fillStyle = '#4f8a3c'; ctx.fillRect(BX0, surf - 14, BX1 - BX0, 16);
        ctx.fillStyle = '#6aa04a';
        for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.ellipse(BX0 + 20 + i * 40, surf - 12, 22, 9, 0, Math.PI, TAU); ctx.fill(); }
        ctx.restore();
      }
      // pressure arrows + time ticker while the weight builds (5.2 -> 13.3)
      const pk = g.p(t, CUE4[1] + 0.2, CUE4[1] + 1.0) * (1 - g.p(t, CUE4[3] - 0.3, CUE4[3] + 0.3));
      if (pk > 0) {
        [420, 960, 1500].forEach((x, i) => {
          const bob = 14 * Math.sin(T * 3 + i);
          L.arrow(g, x, top - 150 + bob * 0.3, x, top - 18 + bob, pk, { color: '#ff9a6a', w: 14, head: 38 });
        });
        const years = Math.floor(Math.max(0, t - CUE4[1]) * 0.9) + 1;
        L.chip(g, `⏳ ${years} triệu năm…`, 960, 200, { alpha: pk * g.p(t, CUE4[1] + 0.4, CUE4[1] + 1.2), border: '#ffb347', size: 40 });
      }
      // heat shimmer from the squeezed layers
      if (comp > 0.05 && comp < 1) g.fx.particles({ seed: 's3-heat', count: 36, t: T, origin: { x: 960, y: 800 }, originSpread: 740, speed: [10, 30], angle: [-Math.PI * 0.6, -Math.PI * 0.4], life: [1.5, 3], size: [10, 26], colors: ['#ff9a4a'], blend: 'lighter', shape: 'glow', loop: true, alpha: 0.18 * Math.sin(Math.PI * comp) });
      // labels
      L.chip(g, 'cây già đổ xuống đầm lầy', 960, 200, { alpha: g.p(t, 0.5, 1.2) * (1 - g.p(t, CUE4[1] - 0.3, CUE4[1] + 0.3)), border: '#9fe08a', size: 38 });
      g.text.label('lớp này đến lớp khác', 1500, 600, { size: 34, color: '#fff0c8', alpha: g.p(t, 3.6, 4.4) * (1 - g.p(t, CUE4[2], CUE4[2] + 0.6)), box: true });
      g.text.label('bùn đất phủ lên', 1500, 540, { size: 34, color: '#ffe2a8', alpha: g.p(t, CUE4[1] + 0.8, CUE4[1] + 1.6) * (1 - g.p(t, CUE4[2] + 1.5, CUE4[2] + 2.3)), box: true });
      g.text.label('bị ép chặt', 1500, 560, { size: 34, color: '#ffd0c8', alpha: g.p(t, CUE4[2] + 0.8, CUE4[2] + 1.6) * (1 - g.p(t, CUE4[3] - 0.2, CUE4[3] + 0.4)), box: true });
      const cs = g.p(t, CUE4[3], CUE4[3] + 1.0);
      if (cs > 0) {
        const seam = st[2];
        g.text.label('than đá', 960, (seam.y0 + seam.y1) / 2 - 40, { size: 44, color: '#fff', alpha: cs, box: true });
        coalLump(g, 1640, 230, 0.95 * cs, cs);
        g.fx.glow(1640, 220, 200, '#ffe2a8', 0.2 * cs);
        L.chip(g, 'từ những khu rừng cổ xưa', 960, 110, { alpha: g.p(t, CUE4[3] + 1.4, CUE4[3] + 2.2), border: '#ffb347', size: 38 });
        const tx = ((t - CUE4[3] - 1.0) * 150) - 700;
        const tcy = 382;
        if (cs > 0.5) {
          train(g, ((tx % 2000) + 2000) % 2000 - 700, tcy, 0.9, T);
          g.fx.particles({ seed: 's3-smoke', count: 40, t: T, origin: { x: ((tx % 2000) + 2000) % 2000 - 700 + 40, y: tcy - 170 }, originSpread: 10, speed: [20, 50], angle: [-Math.PI * 0.7, -Math.PI * 0.55], life: [2, 3.5], size: [14, 34], colors: ['rgba(230,230,230,0.35)'], blend: 'source-over', loop: true, alpha: 0.7 });
        }
      }
      g.text.era('Than đá hình thành', g.p(t, 0, 1) * (1 - g.p(t, CUE4[3] + 1, CUE4[3] + 2)), { sub: 'từ rừng cổ xưa' });
    }
  },
};
