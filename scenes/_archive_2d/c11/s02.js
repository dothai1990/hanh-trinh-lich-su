/**
 * scenes/c11/s02.js — c11s02 "Hai cuộc thế chiến" (1914–1945), told gently (a young child).
 *
 * Role:      b1 a map of coloured blocks lights up and splits into two groups (Thế chiến thứ nhất 1914–1918);
 *            b2 soldiers as small marching silhouettes leave a station, a family waves and waits, a letter
 *            travels, then the Christmas night of 1914: lanterns light up and two groups meet and shake
 *            hands; b3 bells in 1918, the map darkens again (Thế chiến thứ hai 1939–1945), a child on a
 *            train waves to a parent, a dark city with one candle; b4 1945: bells, people return and hug,
 *            dance, confetti and a white dove; b5 a globe with an olive branch, a round table of many
 *            people, 193 glowing dots, a flower and a candle at a plain stone, two children talking (it ends
 *            on its own idea); b6 "Tóm tắt" = the engine recap montage (js/core/recap.js) + the "Tiếp theo"
 *            plate (the Moon teaser lives there).
 * Inputs:    scene contract (spec §3.1); NO images at all (everything is code-drawn); helpers ./_lib.js.
 *            CUE_* = sentence starts of the narration (content/narration/c11.json, c11s02).
 * Outputs:   default export scene module.
 * Invariants: HARD CHILD-SAFETY RULES (iteration-4 design, storyboard §7.2): calm pacing, muted blue-grey and
 *            candle amber, no red, no flashes, no screen shake, no weapons, no helmets, no flags, no
 *            country names or borders, no casualty numbers, no fire on buildings, no aircraft/bombs, no
 *            Việt Nam events; SFX only chime/wind/whoosh(soft)/sparkle/chirp. Pure & deterministic render;
 *            labels at y <= ~850.
 * Failure:   no external dependency; every optional draw fades with alpha.
 */
import * as L from './_lib.js';
import { rng } from '../../js/core/rng.js';

const TAU = Math.PI * 2;
const DUR = [24, 21, 26, 21, 20, 22];
const CUE1 = [0.3, 4.7, 11.4, 13.3, 19.2];
const CUE2 = [0.3, 4.5, 10.3, 11.8, 18.0];
const CUE3 = [0.3, 6.9, 12.0, 16.6, 22.0];
const CUE4 = [0.3, 3.1, 5.4, 11.8, 16.5];
const CUE5 = [0.3, 9.4, 12.0, 14.9];                  // 4 sentences (the old 5th/6th, the Moon teaser, now live in the recap)

const AMBER = '#ffd9a0';
const SAND = '#d8c08a';
const SLATE = '#7f97b8';
const NEUTRAL = '#8f98a8';
// which side each block of L.BLOCKS ends up on (a mixed pattern: neither side is "this" or "that" country)
const SIDE = [0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0];

const ease = (g, a, b, t, e = 'inOutSine') => g.p(t, a, b, e);

// ---------------------------------------------------------------------------------------
// small shared pieces
// ---------------------------------------------------------------------------------------

function duskSky(g, key = 'c11s02:dusk') {
  L.sky(g, key, [[0, '#1b2434'], [0.5, '#3c4a60'], [0.85, '#8a8e98'], [1, '#b8a998']]);
}

function candle(g, x, y, s, T, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const fl = 0.85 + 0.15 * Math.sin(T * 9 + x) + 0.06 * Math.sin(T * 23);
  g.fx.glow(x, y - s * 1.3, s * 7 * fl, '#ffcf8a', 0.5 * a);
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.fillStyle = '#efe6d2'; ctx.fillRect(x - s * 0.28, y - s, s * 0.56, s);
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath(); ctx.ellipse(x, y - s * 1.35, s * 0.22 * fl, s * 0.5 * fl, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath(); ctx.ellipse(x, y - s * 1.28, s * 0.1, s * 0.26, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

function note(ctx, x, y, s, col, a) {
  ctx.save();
  ctx.globalAlpha *= a; ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = s * 0.12;
  ctx.beginPath(); ctx.ellipse(x, y, s * 0.42, s * 0.3, -0.4, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + s * 0.36, y - s * 0.08); ctx.lineTo(x + s * 0.36, y - s * 1.1); ctx.quadraticCurveTo(x + s * 0.8, y - s * 0.9, x + s * 0.6, y - s * 0.55); ctx.stroke();
  ctx.restore();
}

/** A stone bell tower; (x,y) = ground centre; swing drives the bell. */
function tower(g, x, y, w, h, T, swing, ringAge = -1) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y);
  const gr = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  gr.addColorStop(0, '#4a4a52'); gr.addColorStop(0.5, '#6a6a72'); gr.addColorStop(1, '#3c3c44');
  ctx.fillStyle = gr;
  ctx.fillRect(-w / 2, -h, w, h);
  ctx.fillStyle = '#34343c';
  ctx.beginPath(); ctx.moveTo(-w / 2 - 14, -h); ctx.lineTo(0, -h - w * 0.8); ctx.lineTo(w / 2 + 14, -h); ctx.closePath(); ctx.fill();
  // arch opening with the bell inside
  ctx.fillStyle = '#17181e';
  ctx.beginPath(); ctx.moveTo(-w * 0.28, -h * 0.58); ctx.lineTo(-w * 0.28, -h * 0.86); ctx.arc(0, -h * 0.86, w * 0.28, Math.PI, 0); ctx.lineTo(w * 0.28, -h * 0.58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a2b33';
  for (let i = 0; i < 4; i++) ctx.fillRect(-w * 0.1, -h * 0.4 + i * h * 0.1, w * 0.2, h * 0.03);
  ctx.restore();
  L.bell(g, x, y - h * 0.9, w * 0.34, swing);
  if (ringAge >= 0) L.rings(g, x, y - h * 0.78, ringAge, { max: w * 2.2, alpha: 0.45 });
}

/** Town skyline of simple houses (baked). */
function town(g, key, h0 = 700, col = '#242a38', warm = 0) {
  const cv = g.layer(key, 1920, 380, (c) => {
    const r = rng(key);
    let x = -20;
    while (x < 1940) {
      const w = 90 + r() * 110, hh = 80 + r() * 190;
      c.fillStyle = col; c.fillRect(x, 380 - hh, w, hh);
      if (r() < 0.5) { c.beginPath(); c.moveTo(x - 8, 380 - hh); c.lineTo(x + w / 2, 380 - hh - 50 - r() * 40); c.lineTo(x + w + 8, 380 - hh); c.fill(); }
      c.fillStyle = warm > 0 ? `rgba(255,214,150,${0.35 * warm})` : 'rgba(255,214,150,0.0)';
      for (let yy = 380 - hh + 22; yy < 360; yy += 38) for (let xx = x + 14; xx < x + w - 18; xx += 30) if (r() < 0.55) c.fillRect(xx, yy, 14, 20);
      x += w + 6 + r() * 14;
    }
  });
  g.ctx.drawImage(cv, 0, h0 - 40);
}

function groundStrip(g, key, y, col0, col1) {
  const cv = g.layer(key, 960, 360, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 360);
    gr.addColorStop(0, col0); gr.addColorStop(1, col1);
    c.fillStyle = gr; c.fillRect(0, 0, 960, 360);
  });
  g.ctx.drawImage(cv, -20, y, 1960, 1080 - y + 20);
}

// ---------------------------------------------------------------------------------------
// the map of blocks (b1, b3)
// ---------------------------------------------------------------------------------------

function mapBackdrop(g, dim = 0) {
  L.sky(g, 'c11s02:map', [[0, '#141b28'], [1, '#222c3d']]);
  const ctx = g.ctx;
  ctx.save();
  ctx.strokeStyle = 'rgba(150,170,200,0.08)'; ctx.lineWidth = 2;
  for (let x = 0; x < 1920; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1080); ctx.stroke(); }
  for (let y = 0; y < 1080; y += 120) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1920, y); ctx.stroke(); }
  ctx.restore();
  if (dim > 0) L.wash(g, '#0a0e16', 0.35 * dim);
}

/**
 * Draw the blocks. o:{t (local), lit0 (time the lights start), split (0..1), lines (0..1), scale, bright (0..1)}
 */
function drawBlocks(g, T, o) {
  const { t, lit0 = 99, split = 0, lines = 0, scale = 1, bright = 0.45, cx = 960, cy = 470 } = o;
  const ctx = g.ctx;
  const place = (b) => ({ ...b, x: cx + (b.x - 960) * scale, y: cy + (b.y - 470) * scale });
  const bl = L.BLOCKS.map(place);
  // thin lines inside each group (no arrows, no direction)
  if (lines > 0) {
    ctx.save();
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    [0, 1].forEach((side) => {
      const ids = SIDE.map((s, i) => (s === side ? i : -1)).filter((i) => i >= 0).sort((a, b) => bl[a].x - bl[b].x);
      ctx.strokeStyle = side ? 'rgba(160,190,235,0.55)' : 'rgba(240,215,150,0.55)';
      ctx.beginPath();
      const upto = Math.floor((ids.length - 1) * lines + 0.001);
      for (let k = 0; k < upto; k++) { ctx.moveTo(bl[ids[k]].x, bl[ids[k]].y); ctx.lineTo(bl[ids[k + 1]].x, bl[ids[k + 1]].y); }
      ctx.stroke();
    });
    ctx.restore();
  }
  bl.forEach((b, i) => {
    const lit = L.seg(t, lit0 + i * 0.3, lit0 + i * 0.3 + 0.7);
    const pulse = lit > 0 && lit < 1 ? Math.sin(lit * Math.PI) : 0;
    const base = g.mix('#566075', NEUTRAL, bright);
    const litCol = g.mix(base, '#c4ccd8', lit);
    const sideCol = g.mix(litCol, SIDE[i] ? SLATE : SAND, split);
    if (pulse > 0) g.fx.glow(b.x, b.y, b.w * 1.1, '#d8e0ee', 0.35 * pulse);
    L.block(g, b, sideCol, 1, { scale: 1 + 0.06 * pulse + 0.012 * Math.sin(T * 0.8 + i) });
  });
}

function b1(g, t) {
  const T = g.time;
  mapBackdrop(g);
  const split = ease(g, CUE1[2], CUE1[2] + 1.8, t);
  const lines = ease(g, CUE1[3] + 0.4, CUE1[3] + 5.0, t, 'inOutQuad');
  drawBlocks(g, T, { t, lit0: CUE1[1] + 0.2, split, lines, bright: g.p(t, 0.3, 2.0) * 0.8 });
  // a small candle in the corner: "a sad story, told gently"
  candle(g, 220, 820, 38, T, g.p(t, 0.4, 1.6) * (1 - g.p(t, CUE1[1], CUE1[1] + 1.2)));
  L.chip(g, 'Câu chuyện hơi buồn, ta kể thật nhẹ nhàng', 960, 800, { size: 36, alpha: g.p(t, 0.8, 1.8) * (1 - g.p(t, CUE1[1] - 0.5, CUE1[1] + 0.4)), border: '#b9c3d6' });
  const card = ease(g, CUE1[4], CUE1[4] + 1.4, t, 'outCubic');
  if (card > 0) {
    g.text.label('Thế chiến thứ nhất', 960, 140 - (1 - card) * 20, { size: 74, color: '#f4efe2', alpha: card });
    g.text.label('1914 – 1918', 960, 220 - (1 - card) * 20, { size: 62, color: AMBER, alpha: card });
  }
}

// ---------------------------------------------------------------------------------------
// b2 : leaving, waiting, letters, the Christmas night of 1914
// ---------------------------------------------------------------------------------------

/** road position for u in 0..1 (0 = near the viewer, 1 = at the horizon) */
const road = (u) => ({ x: 940 + 160 * u, y: 840 - 340 * Math.pow(u, 0.8), s: 1 - 0.74 * Math.pow(u, 0.7) });

function stationScene(g, T, o = {}) {
  const { mode = 'leave', t = 0 } = o;
  const ctx = g.ctx;
  L.sky(g, 'c11s02:dawn', [[0, '#4a586e'], [0.45, '#8a93a0'], [0.8, '#d2c4ac'], [1, '#d8c8aa']]);
  g.fx.glow(1060, 500, 520, '#ffe7be', 0.3);
  // far hills
  const far = g.layer('c11s02:hills', 1920, 260, (c) => {
    c.fillStyle = '#7a8594'; c.beginPath(); c.moveTo(0, 260);
    for (let x = 0; x <= 1920; x += 80) c.lineTo(x, 110 + Math.sin(x / 300) * 40 + Math.sin(x / 110) * 10);
    c.lineTo(1920, 260); c.fill();
  });
  ctx.drawImage(far, 0, 380);
  groundStrip(g, 'c11s02:ground', 500, '#9a9684', '#4c4a40');
  // the road narrowing to the horizon
  ctx.fillStyle = '#b4aa94';
  ctx.beginPath(); ctx.moveTo(1058, 500); ctx.lineTo(1088, 500); ctx.lineTo(1260, 1080); ctx.lineTo(700, 1080); ctx.closePath(); ctx.fill();
  // station + steam train on the left
  ctx.fillStyle = '#2a303b'; ctx.fillRect(0, 740, 640, 14);
  ctx.fillStyle = '#20252f';
  L.rr(ctx, 40, 560, 380, 170, 10); ctx.fill();                                   // boiler
  ctx.fillRect(330, 500, 130, 230);                                               // cab
  ctx.fillRect(110, 500, 36, 70);                                                 // chimney
  ctx.fillStyle = '#e8c88a'; ctx.fillRect(360, 530, 70, 56);                      // lit cab window
  ctx.fillStyle = '#20252f'; [100, 200, 300, 400].forEach((wx) => { ctx.beginPath(); ctx.arc(wx, 730, 34, 0, TAU); ctx.fill(); });
  ctx.strokeStyle = '#4a5260'; ctx.lineWidth = 4; [100, 200, 300, 400].forEach((wx, i) => { ctx.beginPath(); ctx.arc(wx, 730, 34, 0, TAU); ctx.stroke(); const a = g.stepped(T, 6) * 0.9 + i; ctx.beginPath(); ctx.moveTo(wx, 730); ctx.lineTo(wx + Math.cos(a) * 28, 730 + Math.sin(a) * 28); ctx.stroke(); });
  // steam puffs
  for (let i = 0; i < 5; i++) {
    const age = ((T * 0.45 + i * 0.2) % 1);
    L.blob(ctx, 128 + age * 100 + i * 6, 480 - age * 240, 40 + age * 70, 30 + age * 50, '#f2f0ea', 0.5 * (1 - age));
  }
  L.mist(g, T, { y: 560, h: 160, color: '#e8e4da', alpha: 0.22, count: 5, seed: 's02-fog' });
}

function b2(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  // S1: station and the people leaving (a slow line of tiny silhouettes, backs turned, no weapons)
  const s1 = 1 - L.seg(t, CUE2[1] + 0.5, CUE2[1] + 1.0);
  if (s1 > 0) {
    ctx.save(); ctx.globalAlpha = s1;
    stationScene(g, T, { t });
    for (let i = 0; i < 10; i++) {
      const u = L.clamp(0.1 + i * 0.062 + (t - 0.4) * 0.03, 0, 1);
      const p = road(u);
      const off = ((i % 3) - 1) * 26 * p.s;
      const fade = 1 - L.seg(u, 0.78, 0.95);
      L.person(g, p.x + off, p.y, 190 * p.s, { color: '#1c2230', walk: true, t: g.stepped(T, 8) * 1.3 + i * 0.37, cap: true, bag: i % 2 === 0, arms: 'down', alpha: fade * 0.95 });
    }
    // a mother and her child wave from the foreground
    L.person(g, 520, 900, 330, { color: '#161b26', rim: 'rgba(255,230,190,0.5)', arms: 'wave', t: T, skirt: true, dir: 1 });
    L.person(g, 650, 900, 220, { color: '#161b26', rim: 'rgba(255,230,190,0.5)', arms: 'wave', t: T + 0.5, kid: true, dir: 1 });
    L.chip(g, 'Nhiều bố và anh trai đi xa khỏi nhà', 1250, 250, { size: 36, alpha: g.p(t, 0.6, 1.6) * (1 - g.p(t, 3.8, 4.4)), border: '#b9c3d6' });
    ctx.restore();
  }
  // S2: waiting at home, a letter
  const s2in = L.seg(t, CUE2[1] - 0.1, CUE2[1] + 0.9), s2out = L.seg(t, CUE2[2] - 0.2, CUE2[2] + 0.9);
  if (s2in > 0 && s2out < 1) {
    ctx.save(); ctx.globalAlpha = s2in * (1 - s2out);
    L.sky(g, 'c11s02:room', [[0, '#1d2536'], [1, '#2a3248']]);
    // window with a pale moon
    ctx.fillStyle = '#2c3a54'; L.rr(ctx, 1300, 140, 340, 420, 14); ctx.fill();
    ctx.strokeStyle = '#141a28'; ctx.lineWidth = 8; ctx.strokeRect(1300, 140, 340, 420); ctx.beginPath(); ctx.moveTo(1470, 140); ctx.lineTo(1470, 560); ctx.moveTo(1300, 350); ctx.lineTo(1640, 350); ctx.stroke();
    g.fx.glow(1560, 230, 90, '#cfdcf2', 0.55);
    ctx.fillStyle = '#26202a'; ctx.fillRect(0, 800, 1920, 280);
    // table + lamp
    g.fx.glow(780, 520, 640, '#ffcf8a', 0.3);
    ctx.fillStyle = '#4a3a2c'; ctx.fillRect(560, 700, 760, 24); ctx.fillRect(600, 724, 24, 120); ctx.fillRect(1256, 724, 24, 120);
    ctx.fillStyle = '#e8cf9a'; ctx.beginPath(); ctx.moveTo(740, 700); ctx.lineTo(760, 600); ctx.lineTo(840, 600); ctx.lineTo(860, 700); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6a5a48'; ctx.fillRect(796, 700, 8, 0);
    g.fx.glow(800, 640, 120, '#ffe2a8', 0.7);
    L.person(g, 1000, 790, 330, { color: '#10141e', rim: 'rgba(255,214,150,0.7)', arms: 'hold', skirt: true, dir: 1 });
    L.person(g, 1160, 790, 240, { color: '#10141e', rim: 'rgba(255,214,150,0.7)', arms: 'hold', kid: true, dir: -1 });
    // the letter in the child's hands
    ctx.save(); ctx.translate(1128, 604); ctx.rotate(-0.12); ctx.fillStyle = '#f4ecd8'; ctx.fillRect(-34, -24, 68, 48); ctx.strokeStyle = 'rgba(80,60,40,0.5)'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-26, -14 + i * 10); ctx.lineTo(26, -14 + i * 10); ctx.stroke(); } ctx.restore();
    // a map card with an envelope travelling home along a dotted arc
    const cardA = L.seg(t, CUE2[1] + 0.6, CUE2[1] + 1.6);
    ctx.save(); ctx.globalAlpha *= cardA;
    L.rr(ctx, 120, 180, 560, 330, 20); ctx.fillStyle = 'rgba(14,20,32,0.78)'; ctx.fill(); ctx.strokeStyle = 'rgba(185,195,214,0.5)'; ctx.lineWidth = 3; ctx.stroke();
    [[190, 240, 120, 80], [330, 330, 100, 70], [470, 250, 120, 90], [560, 380, 90, 70]].forEach(([x, y, w, h], i) => { L.rr(ctx, x, y, w, h, 16); ctx.fillStyle = i % 2 ? '#6f86a4' : '#b9a574'; ctx.fill(); });
    const A = { x: 230, y: 420 }, Bp = { x: 580, y: 300 };
    const ek = g.p(g.stepped(t, 8), CUE2[1] + 1.4, CUE2[2] - 0.8, 'inOutSine');
    ctx.setLineDash([6, 10]); ctx.strokeStyle = 'rgba(255,226,168,0.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.quadraticCurveTo(400, 170, Bp.x, Bp.y); ctx.stroke(); ctx.setLineDash([]);
    const ex = (1 - ek) * (1 - ek) * A.x + 2 * (1 - ek) * ek * 400 + ek * ek * Bp.x, ey = (1 - ek) * (1 - ek) * A.y + 2 * (1 - ek) * ek * 170 + ek * ek * Bp.y;
    ctx.fillStyle = '#f4ecd8'; ctx.fillRect(ex - 18, ey - 12, 36, 24); ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex - 18, ey - 12); ctx.lineTo(ex, ey + 2); ctx.lineTo(ex + 18, ey - 12); ctx.stroke();
    ctx.restore();
    L.chip(g, 'mẹ và các em chờ, đọc thư dưới ánh đèn', 960, 120, { size: 34, alpha: g.p(t, CUE2[1] + 1.2, CUE2[1] + 2.2) * (1 - s2out), border: AMBER });
    ctx.restore();
  }
  // S3: the Christmas night of 1914
  const s3 = L.seg(t, CUE2[2] - 0.1, CUE2[2] + 1.2);
  if (s3 > 0) {
    ctx.save(); ctx.globalAlpha = s3;
    L.sky(g, 'c11s02:xmas', [[0, '#0f1a30'], [0.6, '#233556'], [1, '#41567a']]);
    g.fx.starfield({ seed: 's02-xmas', count: 140, t: T, twinkle: 0.5, alpha: 0.7, area: { x: 0, y: 0, w: 1920, h: 520 } });
    groundStrip(g, 'c11s02:snow', 560, '#c8d4e6', '#7e90ac');
    // the long line: lanterns and little decorated trees light up from both ends towards the middle
    const lit = L.seg(t, CUE2[3] + 0.2, CUE2[3] + 4.6);
    for (let i = 0; i < 17; i++) {
      const x = 80 + i * 107;
      const d = Math.abs(i - 8) / 8;                                              // 1 at the ends, 0 in the middle
      const on = L.clamp((lit * 1.25 - (1 - d) * 0.25) * 4, 0, 1);
      const y = 668 + Math.sin(i * 1.7) * 8;
      if (i % 2 === 0) {                                                          // tiny tree
        ctx.fillStyle = '#1b2c3a'; ctx.beginPath(); ctx.moveTo(x, y - 74); ctx.lineTo(x - 26, y); ctx.lineTo(x + 26, y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = `rgba(255,214,150,${0.95 * on})`; [[-6, -48], [8, -30], [-10, -14], [4, -62]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(x + dx, y + dy, 4, 0, TAU); ctx.fill(); });
        g.fx.glow(x, y - 40, 50, '#ffcf8a', 0.4 * on);
      } else {
        ctx.strokeStyle = '#2a3548'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - 52); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = on > 0.02 ? '#ffd9a0' : '#3a4660'; ctx.beginPath(); ctx.ellipse(x, y - 58, 11, 14, 0, 0, TAU); ctx.fill();
        g.fx.glow(x, y - 58, 70, '#ffcf8a', 0.7 * on);
      }
    }
    // two small groups walk into the middle and shake hands
    const meet = g.p(t, CUE2[3] + 3.4, CUE2[3] + 5.6, 'inOutSine');
    for (let k = 0; k < 4; k++) {
      const wl = 520 + k * 54 + meet * (320 - k * 22), wr = 1400 - k * 54 - meet * (320 - k * 22);
      const moving = meet > 0 && meet < 1;
      L.person(g, wl, 800 - (k % 2) * 14, 190, { color: '#10182a', rim: 'rgba(255,214,150,0.45)', walk: moving, t: g.stepped(T, 8) * 1.2 + k, cap: true, scarf: '#d8c08a', dir: 1, arms: moving ? 'down' : 'hold' });
      L.person(g, wr, 800 - (k % 2) * 14, 190, { color: '#10182a', rim: 'rgba(160,190,235,0.45)', walk: moving, t: g.stepped(T, 8) * 1.2 + k + 0.5, cap: true, scarf: '#7f97b8', dir: -1, arms: moving ? 'down' : 'hold' });
    }
    if (meet >= 1) {                                                              // a handshake and a tiny gift
      g.fx.glow(960, 690, 80, '#ffd9a0', 0.5);
      ctx.fillStyle = '#e8d8b0'; ctx.fillRect(940, 762, 22, 18); ctx.fillStyle = '#7f97b8'; ctx.fillRect(948, 762, 6, 18);
    }
    // music notes drift up
    for (let i = 0; i < 6; i++) {
      const age = (t - (CUE2[4] - 1.0 + i * 0.6));
      if (age < 0) continue;
      const k = (age % 4.2) / 4.2;
      note(ctx, 840 + i * 48 + Math.sin(age * 1.6 + i) * 18, 640 - k * 340, 34, '#ffe2a8', 0.9 * Math.sin(Math.PI * Math.min(1, k * 1.2)));
    }
    g.fx.fall({ seed: 's02-snow', count: 90, t: T, kind: 'snow', alpha: 0.8 });
    L.chip(g, 'Đêm Giáng sinh năm 1914', 960, 130, { size: 52, alpha: g.p(t, CUE2[3], CUE2[3] + 1.0), border: AMBER, color: '#fff3d8' });
    L.chip(g, 'ở nhiều nơi, lính hai bên tạm dừng lại', 960, 220, { size: 34, alpha: g.p(t, CUE2[3] + 1.4, CUE2[3] + 2.4), border: '#b9c3d6' });
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------------------
// b3 : 1918, a darker map again, a child on a train, one candle
// ---------------------------------------------------------------------------------------

function huggingPair(g, x, y, h, T, k, col = '#12151f') {
  L.person(g, x - h * 0.17, y, h, { color: col, rim: 'rgba(255,214,150,0.6)', arms: 'hug', dir: 1, t: T + k });
  L.person(g, x + h * 0.17, y, h * 0.95, { color: col, rim: 'rgba(255,214,150,0.6)', arms: 'hug', dir: -1, skirt: k % 2 === 0, t: T + k + 1 });
}

function trainStation(g, T, t0) {
  const ctx = g.ctx;
  L.sky(g, 'c11s02:dusk2', [[0, '#26324a'], [0.55, '#566280'], [1, '#a89888']]);
  g.fx.glow(1400, 420, 520, '#ffcf8a', 0.18);
  groundStrip(g, 'c11s02:platform', 760, '#5a5a62', '#2a2a32');
  // the carriage with lit windows
  ctx.fillStyle = '#2a303c'; L.rr(ctx, 760, 440, 1000, 330, 18); ctx.fill();
  ctx.fillStyle = '#3a4252'; ctx.fillRect(760, 640, 1000, 14);
  [0, 1, 2].forEach((i) => {
    const wx = 840 + i * 300;
    ctx.fillStyle = '#e8cc92'; L.rr(ctx, wx, 490, 220, 140, 12); ctx.fill();
    g.fx.glow(wx + 110, 560, 190, '#ffcf8a', 0.22);
  });
  ctx.fillStyle = '#20252f'; [880, 1260, 1640].forEach((wx) => { ctx.beginPath(); ctx.arc(wx, 770, 38, 0, TAU); ctx.fill(); });
  // the child at the middle window, a little suitcase on the sill
  const wv = Math.sin(g.stepped(T, 6) * 4) * 6;
  L.person(g, 1220 + 110, 700, 220, { color: '#171c28', arms: 'wave', kid: true, t: g.stepped(T, 6), dir: -1 });
  ctx.fillStyle = '#6a5a48'; ctx.fillRect(1380, 604, 60, 30); ctx.fillStyle = '#4a3a2c'; ctx.fillRect(1400, 598, 20, 8);
  // the parent on the platform waves back
  L.person(g, 540, 880, 360, { color: '#12151f', rim: 'rgba(255,214,150,0.5)', arms: 'wave', t: T, dir: 1 });
  // steam
  for (let i = 0; i < 4; i++) { const age = (T * 0.4 + i * 0.25) % 1; L.blob(ctx, 770 - age * 120, 430 - age * 200, 50 + age * 70, 36 + age * 50, '#f0eee8', 0.45 * (1 - age)); }
  void wv; void t0;
}

function darkCity(g, T, t, zoom) {
  const ctx = g.ctx;
  L.sky(g, 'c11s02:night', [[0, '#080c16'], [0.7, '#141c2c'], [1, '#222c40']]);
  g.fx.starfield({ seed: 's02-night', count: 90, t: T, twinkle: 0.4, alpha: 0.5, area: { x: 0, y: 0, w: 1920, h: 480 } });
  ctx.save();
  ctx.translate(960, 600); ctx.scale(zoom, zoom); ctx.translate(-960, -600);
  town(g, 'c11s02:city', 640, '#10151f', 0);
  // curtains drawn: dark windows with a slim paler curtain edge; one candle window in the middle
  const cv = g.layer('c11s02:city-win', 1920, 380, (c) => {
    const r = rng('s02-win');
    for (let i = 0; i < 90; i++) { const x = 40 + (i % 18) * 100 + r() * 30, y = 60 + Math.floor(i / 18) * 62; c.fillStyle = '#1a2130'; c.fillRect(x, y, 22, 32); c.fillStyle = '#242c40'; c.fillRect(x + 10, y, 4, 32); }
  });
  ctx.drawImage(cv, 0, 600);
  // the single candle window
  ctx.fillStyle = '#1a1510'; L.rr(ctx, 900, 700, 120, 150, 8); ctx.fill();
  ctx.fillStyle = '#3a2c1c'; L.rr(ctx, 904, 704, 112, 142, 6); ctx.fill();
  const on = g.p(t, 0.2, 1.4);
  g.fx.glow(960, 790, 300, '#ffcf8a', 0.5 * on);
  candle(g, 960, 830, 46, T, on);
  ctx.restore();
}

function b3(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  // S1: 1918, the bells
  const s1 = 1 - L.seg(t, CUE3[1] - 0.2, CUE3[1] + 0.8);
  if (s1 > 0) {
    ctx.save(); ctx.globalAlpha = s1;
    L.sky(g, 'c11s02:bellsky', [[0, '#34405a'], [0.5, '#8a8a98'], [0.85, '#e0c49a'], [1, '#e0c49a']]);
    g.fx.glow(1500, 640, 700, '#ffe2b0', 0.4);
    town(g, 'c11s02:town1', 700, '#3a3f52', 0.8);
    groundStrip(g, 'c11s02:street', 800, '#6a6460', '#34302c');
    const sw = Math.sin(g.stepped(T, 8) * 3.2) * 0.4 * L.clamp(t / 0.8, 0, 1);
    const strike = (t < 0 ? -1 : (T * 3.2 / Math.PI) % 1);
    tower(g, 460, 800, 150, 520, T, sw, ((g.stepped(T, 8) * 1.0) % 1.9) );
    for (let i = 0; i < 3; i++) huggingPair(g, 900 + i * 230, 830, 250 - i * 14, T, i);
    L.person(g, 1650, 830, 230, { color: '#12151f', rim: 'rgba(255,214,150,0.6)', arms: 'up', t: T });
    L.chip(g, '1918: chiến tranh kết thúc', 1250, 250, { size: 46, alpha: g.p(t, 2.6, 3.6) * (1 - g.p(t, 6.0, 6.8)), border: AMBER, color: '#fff3d8' });
    void strike;
    ctx.restore();
  }
  // S2 + S3: the map darkens again, the second world war
  const m = L.seg(t, CUE3[1] - 0.1, CUE3[1] + 1.0) * (1 - L.seg(t, CUE3[3] - 0.2, CUE3[3] + 0.9));
  if (m > 0) {
    ctx.save(); ctx.globalAlpha = m;
    mapBackdrop(g, g.p(t, CUE3[1], CUE3[2]));
    const split = 1;
    const spread = ease(g, CUE3[1] + 0.8, CUE3[1] + 5.0, t);
    drawBlocks(g, T, { t: 99, split, lines: 1, bright: 0.5 - 0.15 * spread, scale: 0.92 + 0.22 * spread });
    L.wash(g, '#06090f', 0.25 + 0.2 * spread);
    L.chip(g, 'khoảng 20 năm sau', 960, 800, { size: 40, alpha: g.p(t, CUE3[1] + 0.6, CUE3[1] + 1.6) * (1 - g.p(t, CUE3[2] - 0.4, CUE3[2] + 0.4)), border: '#b9c3d6' });
    const card = ease(g, CUE3[2] + 0.2, CUE3[2] + 1.6, t, 'outCubic');
    if (card > 0) {
      g.text.label('Thế chiến thứ hai', 960, 150 - (1 - card) * 20, { size: 74, color: '#f4efe2', alpha: card });
      g.text.label('1939 – 1945', 960, 230 - (1 - card) * 20, { size: 62, color: AMBER, alpha: card });
    }
    ctx.restore();
  }
  // S4: a child on a train waves to a parent (calm)
  const s4 = L.seg(t, CUE3[3] - 0.1, CUE3[3] + 1.0) * (1 - L.seg(t, CUE3[4] - 0.2, CUE3[4] + 0.9));
  if (s4 > 0) {
    ctx.save(); ctx.globalAlpha = s4;
    trainStation(g, T, t);
    L.chip(g, 'nhiều gia đình phải xa nhau', 960, 200, { size: 40, alpha: g.p(t, CUE3[3] + 1.0, CUE3[3] + 2.0), border: '#b9c3d6' });
    ctx.restore();
  }
  // S5: the dark city, one candle
  const s5 = L.seg(t, CUE3[4] - 0.1, CUE3[4] + 1.0);
  if (s5 > 0) {
    ctx.save(); ctx.globalAlpha = s5;
    darkCity(g, T, t - CUE3[4], 1 + 0.18 * g.p(t, CUE3[4], CUE3[4] + 5.0, 'inOutSine'));
    L.chip(g, 'chỉ còn một ngọn nến', 960, 160, { size: 44, alpha: g.p(t, CUE3[4] + 1.4, CUE3[4] + 2.4), border: AMBER, color: '#fff3d8' });
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------------------
// b4 : 1945, peace
// ---------------------------------------------------------------------------------------

function peaceStreet(g, T) {
  const ctx = g.ctx;
  L.sky(g, 'c11s02:peace', [[0, '#3c5276'], [0.5, '#c4a07a'], [0.85, '#f4d8a0'], [1, '#f4d8a0']]);
  g.fx.glow(1250, 560, 760, '#fff0c8', 0.5);
  L.clouds(g, T, { y0: 100, y1: 330, count: 5, alpha: 0.3, color: '#fff0dc', seed: 's02-pc' });
  town(g, 'c11s02:town2', 690, '#5a566a', 0.5);
  groundStrip(g, 'c11s02:street2', 800, '#8a7e70', '#4a4238');
  // paper lanterns on a string between the houses
  ctx.strokeStyle = 'rgba(60,50,40,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 360); ctx.quadraticCurveTo(960, 470, 1920, 360); ctx.stroke();
  const cols = ['#ffd9a0', '#9fc4e8', '#fff2d8', '#d8c0e8'];
  for (let i = 0; i < 14; i++) {
    const u = (i + 0.5) / 14, x = u * 1920, y = 360 + 110 * 4 * u * (1 - u) * 0.5 * 2 / 2 + 24 * Math.sin(T * 1.2 + i);
    const yy = 360 + 440 * u * (1 - u) * 0.5 + Math.sin(T * 1.1 + i) * 4;
    ctx.fillStyle = cols[i % 4]; ctx.beginPath(); ctx.ellipse(x, yy + 24, 14, 20, 0, 0, TAU); ctx.fill();
    g.fx.glow(x, yy + 24, 60, cols[i % 4], 0.5);
    void y;
  }
}

function b4(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  peaceStreet(g, T);
  // bells ring from the start; rings pulse at every swing extreme
  const sw = Math.sin(g.stepped(T, 9) * 3.4) * 0.42;
  tower(g, 330, 800, 160, 560, T, sw, (g.stepped(T, 9) * 1.1) % 1.9);
  // people come home along the road (from the far end towards us), then hug
  const back = L.seg(t, CUE4[2], CUE4[2] + 3.6);
  const hugK = L.seg(t, CUE4[2] + 3.4, CUE4[2] + 4.4);
  const pairs = [[1150, 830, 270], [1420, 840, 280], [1690, 830, 270]];
  pairs.forEach(([x, y, h], i) => {
    const u = L.clamp((back * 1.15 - i * 0.12), 0, 1);
    const wx = L.lerp(1000 + i * 40, x - 70, u), wy = L.lerp(560, y, u), sc = L.lerp(0.28, 1, u);
    if (t >= CUE4[2] && u < 1) L.person(g, wx, wy, h * sc * 0.82, { color: '#1c2230', walk: true, t: g.stepped(T, 8) * 1.3 + i, cap: true, bag: true, dir: 1 });
    if (u >= 1) {
      L.person(g, x - 70, y, h * 0.82, { color: '#1c2230', rim: 'rgba(255,236,190,0.7)', cap: true, bag: true, arms: 'hug', dir: 1, t: T });
      L.person(g, x - 10 + (i === 1 ? 0 : 0), y, h * 0.7, { color: '#2a2438', rim: 'rgba(255,236,190,0.7)', arms: 'hug', dir: -1, skirt: i !== 1, kid: i === 1, t: T });
    }
  });
  // a child lifted onto a shoulder
  if (hugK > 0) {
    const kx = 1420 - 70, ky = 840;
    L.person(g, kx + 36, ky - 190 * 0.82 * 0.92 + 40, 110, { color: '#2a2438', rim: 'rgba(255,236,190,0.7)', arms: 'up', kid: true, t: T, alpha: hugK });
  }
  // dancing in the street from "vừa khóc vừa cười, nhảy múa"
  const dk = L.seg(t, CUE4[3], CUE4[3] + 1.2);
  if (dk > 0) {
    for (let i = 0; i < 6; i++) {
      const x = 640 + i * 110 + (i % 2) * 14;
      const hop = Math.abs(Math.sin(g.stepped(T, 8) * 3.4 + i * 1.1)) * 26;
      L.person(g, x, 880 - (i % 2) * 18, 210, { color: i % 2 ? '#2a2438' : '#1c2230', rim: 'rgba(255,236,190,0.7)', arms: 'up', skirt: i % 3 === 0, lift: hop, alpha: dk, t: T + i });
    }
    g.fx.particles({ seed: 's02-conf', count: 90, t: T, origin: { x: 960, y: -30 }, originSpread: 980, speed: [40, 100], angle: [1.2, 1.9], life: [4, 6], size: [2.2, 4.2], colors: ['#ffd9a0', '#9fc4e8', '#fff2d8', '#d8c0e8', '#b8e0c8'], gravity: 28, loop: true, shape: 'dot', blend: 'source-over', alpha: 0.9 * dk });
  }
  // the dove flies out of the bell tower and up across the sky, leaving a soft glow trail
  const dv = L.seg(t, CUE4[4], CUE4[4] + 3.8);
  if (dv > 0) {
    const path = (u) => ({ x: 340 + 1300 * u, y: 300 - 150 * g.ease.outQuad(u) - 60 * Math.sin(u * 7) * (1 - u) });
    for (let k = 1; k <= 8; k++) { const u = Math.max(0, dv - k * 0.035); const p = path(u); g.fx.glow(p.x, p.y, 34 - k * 3, '#fff4d8', 0.35 * (1 - k / 9)); }
    const p = path(dv);
    L.dove(g, p.x, p.y, 92, T, { alpha: L.clamp(dv * 6, 0, 1), glowA: 0.6 });
  }
  L.chip(g, '1945: chiến tranh kết thúc', 960, 140, { size: 48, alpha: g.p(t, 0.4, 1.4) * (1 - g.p(t, 4.6, 5.4)), border: AMBER, color: '#fff3d8' });
}

// ---------------------------------------------------------------------------------------
// b5 : why we remember — to keep the peace
// ---------------------------------------------------------------------------------------

function globeShape(g, x, y, r, T, a = 1) {
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= a;
  g.fx.glow(x, y, r * 2.6, '#9fc4e8', 0.28);
  const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  gr.addColorStop(0, '#9ccbea'); gr.addColorStop(0.6, '#3f78ac'); gr.addColorStop(1, '#1c3c66');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  ctx.fillStyle = 'rgba(210,225,170,0.85)';
  const off = (T * 6) % (r * 4);
  [[-0.3, -0.2, 0.5, 0.34], [0.35, 0.25, 0.4, 0.3], [-0.55, 0.45, 0.28, 0.18], [0.6, -0.4, 0.3, 0.2]].forEach(([dx, dy, rw, rh], i) => {
    const px = x + ((dx * r * 2 + off + r * 4) % (r * 4)) - r * 2;
    ctx.beginPath(); ctx.ellipse(px, y + dy * r, rw * r, rh * r, 0.3 + i, 0, TAU); ctx.fill();
  });
  const sh = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.4, x + r * 0.2, y + r * 0.2, r * 1.2);
  sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,12,0.55)');
  ctx.fillStyle = sh; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
  ctx.restore();
}

const CLOTHES = ['#3f8a8a', '#c8a040', '#8a5a8a', '#4a6ea8', '#6a9a5a', '#b8764a', '#7a8aa0', '#a86a7a', '#5a8aa8', '#9a8a48'];

function roundTable(g, T, t) {
  const ctx = g.ctx;
  L.sky(g, 'c11s02:hall', [[0, '#18202e'], [1, '#2a3446']]);
  g.fx.glow(960, 330, 760, '#ffd9a0', 0.22);
  // table
  ctx.fillStyle = '#5a432e'; ctx.beginPath(); ctx.ellipse(960, 690, 540, 130, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#7a5c3c'; ctx.beginPath(); ctx.ellipse(960, 680, 520, 118, 0, 0, TAU); ctx.fill();
  // back row, then front row
  const back = Array.from({ length: 9 }, (_, i) => ({ x: 520 + i * 110, y: 640 - Math.sin((i / 8) * Math.PI) * 0, h: 190 }));
  const front = Array.from({ length: 4 }, (_, i) => ({ x: 620 + i * 230, y: 860, h: 240 }));
  const all = [...back, ...front];
  all.forEach((p, i) => {
    const a = g.p(t, 0.5 + i * 0.12, 1.3 + i * 0.12);
    L.person(g, p.x, p.y, p.h, { color: CLOTHES[i % CLOTHES.length], rim: 'rgba(255,230,190,0.45)', arms: i % 3 === 0 ? 'hold' : 'down', cap: false, hat: i % 4 === 1 ? '#2a2a34' : null, skirt: i % 3 === 2, alpha: a, t: T + i, dir: i < 6 ? 1 : -1 });
  });
  // speech bubbles "…" speak in turns
  const who = Math.floor(g.stepped(T, 1.6) * 1.6) % 13;
  [who, (who + 5) % 13].forEach((k) => {
    const p = all[k];
    const bx = p.x, by = p.y - p.h - 26;
    ctx.save(); ctx.globalAlpha = L.seg(t, 2.0, 3.0);
    ctx.fillStyle = 'rgba(245,240,226,0.92)'; L.rr(ctx, bx - 38, by - 24, 76, 42, 18); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx - 8, by + 17); ctx.lineTo(bx - 14, by + 32); ctx.lineTo(bx + 8, by + 17); ctx.fill();
    ctx.fillStyle = '#4a4a56'; [-16, 0, 16].forEach((dx) => { ctx.beginPath(); ctx.arc(bx + dx, by - 2, 4.5, 0, TAU); ctx.fill(); });
    ctx.restore();
  });
}

function b5(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  // S1 + S2: the round table, the globe with an olive branch, 193 dots
  const s1 = 1 - L.seg(t, CUE5[2] - 0.2, CUE5[2] + 0.9);
  if (s1 > 0) {
    ctx.save(); ctx.globalAlpha = s1;
    roundTable(g, T, t);
    const gp = g.p(t, 0.6, 2.2, 'outCubic');
    globeShape(g, 960, 470 - (1 - gp) * 40, 130, T, gp);
    L.oliveBranch(g, 1060, 640, 830, 560, g.p(t, 1.6, 3.2), { bend: -80, alpha: gp });
    // 193 glowing dots around the table (one per country today)
    const dk = L.seg(t, CUE5[1], CUE5[1] + 2.4);
    if (dk > 0) {
      const n = Math.round(193 * L.clamp(dk, 0, 1));
      const nn = Math.round(n * Math.min(1, (g.quality ?? 1) + 0.15));
      const keepStep = n / Math.max(1, nn);
      for (let i = 0; i < nn; i++) {
        const k = Math.floor(i * keepStep);
        const a = (k / 193) * TAU - Math.PI / 2;
        const x = 960 + Math.cos(a) * 760, y = 560 + Math.sin(a) * 300;
        g.fx.glow(x, y, 17 + 3 * Math.sin(T * 2 + k), k % 3 === 0 ? '#ffd9a0' : k % 3 === 1 ? '#9fc4e8' : '#d8e0c0', 0.8);
      }
    }
    L.chip(g, '1945: Liên Hợp Quốc', 960, 140, { size: 50, alpha: g.p(t, 3.0, 4.0) * (1 - g.p(t, CUE5[1] + 1.4, CUE5[1] + 2.0)), border: AMBER, color: '#fff3d8' });
    L.chip(g, 'ngày nay: 193 nước', 960, 140, { size: 50, alpha: g.p(t, CUE5[1] + 1.6, CUE5[1] + 2.6), border: AMBER, color: '#fff3d8' });
    ctx.restore();
  }
  // S3: remembering, a flower and a candle at a plain stone, the dove
  const s3 = L.seg(t, CUE5[2] - 0.1, CUE5[2] + 1.0) * (1 - L.seg(t, CUE5[3] + 0.0, CUE5[3] + 1.0));
  if (s3 > 0) {
    ctx.save(); ctx.globalAlpha = s3;
    L.sky(g, 'c11s02:evening', [[0, '#2a3652'], [0.55, '#8a8296'], [0.9, '#e0b890'], [1, '#e0b890']]);
    g.fx.glow(560, 600, 640, '#ffe2b0', 0.35);
    groundStrip(g, 'c11s02:lawn', 790, '#6a7a58', '#34402c');
    // a plain stone (no names, no emblems)
    ctx.fillStyle = '#7a7a82'; L.rr(ctx, 1040, 600, 200, 200, 26); ctx.fill();
    ctx.fillStyle = '#9a9aa2'; L.rr(ctx, 1040, 600, 200, 60, 26); ctx.fill();
    L.shadow(g, 1140, 806, 280, 0.4);
    const k = g.p(t, CUE5[2] + 0.4, CUE5[2] + 2.0);
    L.person(g, 880, 836, 210, { color: '#12151f', rim: 'rgba(255,214,150,0.6)', arms: 'hold', kid: true, dir: 1, t: T });
    // flower on the stone and a candle beside it
    ctx.save(); ctx.globalAlpha *= k;
    ctx.strokeStyle = '#4a7a4a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(1100, 600); ctx.lineTo(1104, 548); ctx.stroke();
    ctx.fillStyle = '#f2e0b0'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(1104 + Math.cos(i) * 16, 540 + Math.sin(i) * 16, 11, 11, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#e8a840'; ctx.beginPath(); ctx.arc(1104, 540, 8, 0, TAU); ctx.fill();
    ctx.restore();
    candle(g, 1190, 598, 36, T, k);
    const dvp = g.p(t, CUE5[2] + 1.6, CUE5[2] + 2.8, 'outQuad');
    L.dove(g, L.lerp(1500, 1010, dvp), L.lerp(300, 540, dvp), 76, T + 3 * 0, { alpha: g.p(t, CUE5[2] + 1.2, CUE5[2] + 1.8), glowA: 0.35 });
    L.chip(g, 'ta nhớ chuyện cũ để giữ hòa bình', 960, 150, { size: 42, alpha: g.p(t, CUE5[2] + 0.8, CUE5[2] + 1.8) * (1 - g.p(t, CUE5[3] - 0.5, CUE5[3] + 0.3)), border: AMBER, color: '#fff3d8' });
    ctx.restore();
  }
  // S4: two friends who disagree, talk
  const s4 = L.seg(t, CUE5[3] - 0.1, CUE5[3] + 1.0);
  if (s4 > 0) {
    ctx.save(); ctx.globalAlpha = s4;
    L.sky(g, 'c11s02:meadow', [[0, '#5a86b0'], [0.55, '#c8dce8'], [0.85, '#f2e6c0'], [1, '#f2e6c0']]);
    L.clouds(g, T, { y0: 100, y1: 360, count: 5, alpha: 0.45, seed: 's02-md' });
    groundStrip(g, 'c11s02:meadow-g', 760, '#8aa86a', '#4a6a3a');
    [[260, 780, 1.0], [1640, 790, 1.15], [470, 760, 0.7]].forEach(([tx, ty, k]) => {          // round trees
      ctx.fillStyle = '#5a4630'; ctx.fillRect(tx - 10 * k, ty - 150 * k, 20 * k, 150 * k);
      ctx.fillStyle = '#4f8a46'; [[0, -190, 90], [-60, -150, 66], [60, -150, 66]].forEach(([dx, dy, rr2]) => { ctx.beginPath(); ctx.arc(tx + dx * k, ty + dy * k, rr2 * k, 0, TAU); ctx.fill(); });
      ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.beginPath(); ctx.arc(tx - 20 * k, ty - 210 * k, 50 * k, 0, TAU); ctx.fill();
    });
    const who = Math.floor((t - CUE5[3]) / 1.4) % 2;
    L.person(g, 760, 840, 260, { color: '#c8a040', rim: 'rgba(40,30,20,0.0)', kid: true, arms: who ? 'down' : 'hold', dir: 1, t: T });
    L.person(g, 1160, 840, 260, { color: '#4a6ea8', rim: 'rgba(40,30,20,0.0)', kid: true, arms: who ? 'hold' : 'down', dir: -1, t: T + 1 });
    [[760, 500, 0], [1160, 500, 1]].forEach(([x, y, w]) => {
      const on = (who === w) ? 1 : 0.15;
      ctx.save(); ctx.globalAlpha *= on * g.p(t, CUE5[3] + 0.6, CUE5[3] + 1.4);
      ctx.fillStyle = 'rgba(255,255,255,0.95)'; L.rr(ctx, x - 50, y - 28, 100, 56, 24); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 10 + (w ? -20 : 20), y + 24); ctx.lineTo(x + (w ? -34 : 34), y + 52); ctx.lineTo(x + 12, y + 24); ctx.fill();
      ctx.fillStyle = '#6a6a76'; [-20, 0, 20].forEach((dx) => { ctx.beginPath(); ctx.arc(x + dx, y, 6, 0, TAU); ctx.fill(); });
      ctx.restore();
    });
    L.chip(g, 'khi không đồng ý, ta nói chuyện', 960, 190, { size: 46, alpha: g.p(t, CUE5[3] + 1.2, CUE5[3] + 2.2), border: AMBER, color: '#fff3d8' });
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------------------

export default {
  id: 'c11s02',
  images: {},
  ambient: { name: 'wind', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem bản đồ chia thành hai nhóm', hotspot: { x: 960, y: 750 },
      sfx: [{ at: 1.0, name: 'wind', opts: { vol: 0.2, dur: 4 } }, { at: CUE1[2] + 0.5, name: 'chime', opts: { vol: 0.2, pitch: 0.8 } }, { at: CUE1[4] + 0.4, name: 'chime', opts: { vol: 0.22, pitch: 0.7 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem lá thư và đêm Giáng sinh', hotspot: { x: 960, y: 720 },
      sfx: [{ at: 0.8, name: 'wind', opts: { vol: 0.2, dur: 4 } }, { at: CUE2[1] + 2.0, name: 'whoosh', opts: { vol: 0.15, pitch: 0.7 } }, { at: CUE2[3] + 0.6, name: 'chime', opts: { vol: 0.2 } }, { at: CUE2[3] + 3.4, name: 'sparkle', opts: { vol: 0.2 } }, { at: CUE2[4] + 0.6, name: 'chime', opts: { vol: 0.2, pitch: 1.3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem chuông ngân, bản đồ tối đi', hotspot: { x: 1500, y: 300 },
      sfx: [{ at: 0.5, name: 'chime', opts: { vol: 0.35, pitch: 0.55 } }, { at: 1.3, name: 'chime', opts: { vol: 0.32, pitch: 0.55 } }, { at: 2.1, name: 'chime', opts: { vol: 0.3, pitch: 0.55 } }, { at: CUE3[3] + 0.5, name: 'wind', opts: { vol: 0.2, dur: 4 } }, { at: CUE3[4] + 0.8, name: 'chime', opts: { vol: 0.15, pitch: 1.6 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem chuông reo, mọi người ôm nhau', hotspot: { x: 400, y: 350 },
      sfx: [{ at: 0.5, name: 'chime', opts: { vol: 0.35, pitch: 0.6 } }, { at: 1.4, name: 'chime', opts: { vol: 0.32, pitch: 0.6 } }, { at: 2.3, name: 'chime', opts: { vol: 0.3, pitch: 0.6 } }, { at: CUE4[3] + 0.4, name: 'sparkle', opts: { vol: 0.25 } }, { at: CUE4[4] + 0.6, name: 'chirp', opts: { vol: 0.3 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem bàn tròn với quả địa cầu', hotspot: { x: 1000, y: 300 },
      sfx: [{ at: 1.0, name: 'chime', opts: { vol: 0.25 } }, { at: CUE5[1] + 0.4, name: 'sparkle', opts: { vol: 0.25 } }, { at: CUE5[2] + 2.0, name: 'chirp', opts: { vol: 0.25 } }, { at: CUE5[3] + 2.0, name: 'sparkle', opts: { vol: 0.2 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 330 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5], true) },
  ],

  render(g, b, t) {
    if (b < 0) {
      const T = g.time + t;
      mapBackdrop(g);
      drawBlocks(g, T, { t: 99, bright: 0.6 });
      candle(g, 220, 820, 38, T, g.p(t, 0.4, 1.4));
      g.text.era('Năm 1914 đến 1945', g.p(t, 0.3, 1.5), { sub: 'một câu chuyện hơi buồn, kể thật nhẹ nhàng' });
      return;
    }
    [b1, b2, b3, b4, b5][Math.min(b, 4)](g, t);
  },
};
