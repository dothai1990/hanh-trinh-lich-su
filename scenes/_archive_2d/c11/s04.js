/**
 * scenes/c11/s04.js — c11s04 "Máy tính & Internet" (1946 -> today) and the warm closing of the whole journey.
 *
 * Role:      b1 the real ENIAC photo, five elephants of weight, a wall of blinking vacuum tubes and six women
 *            plugging cables; b2 a stop-motion "getting smaller" strip (tube -> transistor 1947 -> chip with a
 *            city of circuits -> desk computer -> laptop -> school bag -> phone and tablet); b3 night Earth with
 *            glowing links, undersea cables with light pulses and fish, Tim Berners-Lee 1989 (PD-style photo of
 *            the first web server, cropped) and web pages joined by threads; b4 the camera pulls back from this
 *            very app's timeline on a tablet to a child on a sofa, a bar that runs off the chart, a heart for
 *            "go online with mum or dad"; b5 the grand finale: a glowing timeline string with 11 icons
 *            (Big Bang ... rocket) blooming one by one, ending on the star-dust child and a 12th empty bead:
 *            (it ends on its own idea); b6 "Tóm tắt" = the engine recap montage (js/core/recap.js), whose narration
 *            carries the thanks and "Chương tiếp theo là của em!" (plate text via recap.next).
 * Inputs:    scene contract (spec §3.1); images eniac, web (c11), earth (c01), trex (c05), mammoth (c06);
 *            helpers ./_lib.js. CUE_* = sentence starts of the narration (content/narration/c11.json, c11s04).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic render(g,b,t); init() only precomputes read-only tables (blink table, the
 *            child's star-dust points from a baked layer); flashes <= 0.2 alpha; particles thinned by g.quality;
 *            labels at y <= ~850; no brand names or logos (the first web server photo is cropped to the
 *            machine's side and the label).
 * Failure:   a missing image leaves an empty slot, nothing else depends on it.
 */
import * as L from './_lib.js';
import { rng } from '../../js/core/rng.js';

const TAU = Math.PI * 2;
const DUR = [21, 22, 22, 17, 20, 20.5];
const CUE1 = [0.3, 6.5, 11.3, 15.3];
const CUE2 = [0.3, 4.2, 8.7, 13.0, 18.9];
const CUE3 = [0.3, 5.7, 11.3, 17.8];
const CUE4 = [0.3, 5.3, 6.7, 13.7];
const CUE5 = [0.3, 5.0, 8.9, 16.2];                  // 4 sentences (the thanks + "Chương tiếp theo" moved to the recap beat b6)
const CYAN = '#53d8f0';
const AMBER = '#ffd9a0';

// ---------------------------------------------------------------------------------------
// small drawings
// ---------------------------------------------------------------------------------------

function elephant(g, x, y, s, col = '#9aa2b4') {
  const ctx = g.ctx;
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round';
  [[-0.32, 0], [-0.12, 0.02], [0.18, 0.02], [0.36, 0]].forEach(([dx, dy]) => ctx.fillRect(s * dx - s * 0.06, -s * 0.34 + s * dy, s * 0.12, s * 0.34));   // legs
  ctx.beginPath(); ctx.ellipse(0, -s * 0.5, s * 0.52, s * 0.3, 0, 0, TAU); ctx.fill();                          // body
  ctx.beginPath(); ctx.arc(s * 0.5, -s * 0.58, s * 0.2, 0, TAU); ctx.fill();                                     // head
  ctx.lineWidth = s * 0.09; ctx.beginPath(); ctx.moveTo(s * 0.64, -s * 0.5); ctx.quadraticCurveTo(s * 0.8, -s * 0.3, s * 0.68, -s * 0.06); ctx.stroke();   // trunk
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(s * 0.38, -s * 0.56, s * 0.12, s * 0.18, 0.2, 0, TAU); ctx.fill();   // ear
  ctx.lineWidth = s * 0.04; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(-s * 0.5, -s * 0.55); ctx.quadraticCurveTo(-s * 0.62, -s * 0.4, -s * 0.58, -s * 0.28); ctx.stroke();  // tail
  ctx.restore();
}

function tubeIcon(g, x, y, s, T = 0, lit = 1) {
  const ctx = g.ctx;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  g.fx.glow(0, -20, 150, '#ffb066', 0.35 * lit);
  const gr = ctx.createLinearGradient(-50, 0, 50, 0);
  gr.addColorStop(0, 'rgba(180,220,240,0.35)'); gr.addColorStop(0.5, 'rgba(240,250,255,0.55)'); gr.addColorStop(1, 'rgba(150,190,220,0.3)');
  ctx.fillStyle = gr; L.rr(ctx, -46, -110, 92, 190, 40); ctx.fill();
  ctx.strokeStyle = 'rgba(210,235,250,0.8)'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = `rgba(255,170,90,${0.5 + 0.5 * lit * (0.8 + 0.2 * Math.sin(T * 7))})`; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-14, 40); ctx.lineTo(-14, -50); ctx.lineTo(14, -50); ctx.lineTo(14, 40); ctx.stroke();
  ctx.fillStyle = '#2a2a30'; ctx.fillRect(-46, 76, 92, 26);
  ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 4; [-28, -10, 10, 28].forEach((px) => { ctx.beginPath(); ctx.moveTo(px, 102); ctx.lineTo(px, 126); ctx.stroke(); });
  ctx.restore();
}

function transistorIcon(g, x, y, s) {
  const ctx = g.ctx;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  [-30, 0, 30].forEach((px) => { ctx.beginPath(); ctx.moveTo(px, 40); ctx.lineTo(px, 150); ctx.stroke(); });
  const gr = ctx.createLinearGradient(-60, -60, 60, 40);
  gr.addColorStop(0, '#e8ecf2'); gr.addColorStop(0.5, '#9aa2b0'); gr.addColorStop(1, '#4a505c');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-62, 40); ctx.lineTo(-62, -20); ctx.arc(0, -20, 62, Math.PI, 0); ctx.lineTo(62, 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a2e38'; ctx.fillRect(-62, 24, 124, 16);
  ctx.restore();
}

function chipIcon(g, x, y, s, T = 0) {
  const ctx = g.ctx;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#d8b25a';
  for (let i = 0; i < 9; i++) { const p = -88 + i * 22; ctx.fillRect(p - 5, -140, 10, 30); ctx.fillRect(p - 5, 110, 10, 30); ctx.fillRect(-140, p - 5, 30, 10); ctx.fillRect(110, p - 5, 30, 10); }
  const gr = ctx.createLinearGradient(-110, -110, 110, 110);
  gr.addColorStop(0, '#2a3040'); gr.addColorStop(1, '#10141e');
  ctx.fillStyle = gr; L.rr(ctx, -112, -112, 224, 224, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(120,150,200,0.5)'; ctx.lineWidth = 3; ctx.stroke();
  const die = ctx.createLinearGradient(-60, -60, 60, 60); die.addColorStop(0, '#4a78c8'); die.addColorStop(1, '#7a4ac8');
  ctx.fillStyle = die; ctx.fillRect(-60, -60, 120, 120);
  ctx.strokeStyle = 'rgba(210,235,255,0.55)'; ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(-60, i * 16); ctx.lineTo(60, i * 16); ctx.moveTo(i * 16, -60); ctx.lineTo(i * 16, 60); ctx.stroke(); }
  g.fx.glow(0, 0, 120, '#8aa8ff', 0.25 + 0.1 * Math.sin(T * 3));
  ctx.restore();
}

/** A tiny glowing city of circuits (what you see zooming into a chip). */
function circuitCity(g, cx, cy, w, h, T, a = 1) {
  const ctx = g.ctx;
  ctx.save(); ctx.globalAlpha *= a;
  L.rr(ctx, cx - w / 2, cy - h / 2, w, h, 18); ctx.clip();
  ctx.fillStyle = '#060a18'; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  const r = rng('s04-city');
  for (let i = 0; i < 60; i++) {
    const bx = cx - w / 2 + 14 + r() * (w - 40), bw = 20 + r() * 40, bh = 30 + r() * (h * 0.5);
    const by = cy + h / 2 - bh - 8;
    ctx.fillStyle = `rgba(${40 + (i % 3) * 20},${80 + (i % 4) * 25},${150 + (i % 5) * 20},0.65)`; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = `rgba(255,${200 + (i % 3) * 20},120,${0.4 + 0.4 * Math.sin(T * 3 + i)})`;
    for (let k = 0; k < 3; k++) ctx.fillRect(bx + 4 + (k % 2) * 12, by + 6 + k * 14, 6, 6);
  }
  ctx.strokeStyle = 'rgba(83,216,240,0.7)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) { const yy = cy - h / 2 + 20 + i * (h / 9); ctx.beginPath(); ctx.moveTo(cx - w / 2, yy); ctx.lineTo(cx + w / 2, yy); ctx.stroke(); const p = ((T * 0.7 + i * 0.37) % 1); g.fx.glow(cx - w / 2 + p * w, yy, 18, CYAN, 0.9); }
  ctx.restore();
}

function deskPC(g, x, y, s, T = 0) {
  const ctx = g.ctx;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#cfc6ae'; L.rr(ctx, -130, -150, 260, 210, 16); ctx.fill();
  ctx.fillStyle = '#0a1a10'; L.rr(ctx, -108, -128, 216, 150, 10); ctx.fill();
  ctx.fillStyle = '#6aff9a'; ctx.font = '700 22px monospace';
  ctx.fillText('> xin chao', -92, -96); ctx.fillText('> hoc lich su', -92, -66);
  if (Math.sin(T * 5) > 0) ctx.fillRect(-92, -48, 14, 20);
  ctx.fillStyle = '#bdb49c'; ctx.fillRect(-40, 60, 80, 24); ctx.fillStyle = '#d6cdb6'; L.rr(ctx, -150, 84, 300, 36, 8); ctx.fill();
  ctx.fillStyle = '#9a927c'; for (let i = 0; i < 14; i++) ctx.fillRect(-136 + i * 20, 94, 14, 8);
  ctx.restore();
}

function laptopIcon(g, x, y, s) {
  const ctx = g.ctx;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#2a2f3c'; L.rr(ctx, -120, -120, 240, 150, 10); ctx.fill();
  const gr = ctx.createLinearGradient(0, -112, 0, 22); gr.addColorStop(0, '#2a6ad0'); gr.addColorStop(1, '#53d8f0');
  ctx.fillStyle = gr; L.rr(ctx, -108, -108, 216, 126, 6); ctx.fill();
  ctx.fillStyle = '#4a4f5c'; ctx.beginPath(); ctx.moveTo(-150, 30); ctx.lineTo(150, 30); ctx.lineTo(128, 52); ctx.lineTo(-128, 52); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function bagIcon(g, x, y, s) {
  const ctx = g.ctx;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#d86a8a'; L.rr(ctx, -100, -110, 200, 230, 40); ctx.fill();
  ctx.fillStyle = '#b84a6a'; L.rr(ctx, -80, -10, 160, 90, 20); ctx.fill();
  ctx.strokeStyle = '#8a2a4a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, -112, 46, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#e8eaf0'; ctx.fillRect(-60, -118, 120, 20);                               // laptop peeking out
  ctx.restore();
}

function phoneIcon(g, x, y, s, T = 0) {
  const ctx = g.ctx;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  g.fx.glow(0, 0, 200, CYAN, 0.2);
  ctx.fillStyle = '#12161f'; L.rr(ctx, -62, -125, 124, 250, 22); ctx.fill();
  ctx.strokeStyle = '#8a96b0'; ctx.lineWidth = 4; ctx.stroke();
  const gr = ctx.createLinearGradient(0, -110, 0, 110); gr.addColorStop(0, '#2a6ad0'); gr.addColorStop(1, '#2fc8d8');
  ctx.fillStyle = gr; L.rr(ctx, -52, -112, 104, 224, 14); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; [[-30, -80], [0, -80], [30, -80], [-30, -40], [0, -40], [30, -40]].forEach(([dx, dy]) => { L.rr(ctx, dx - 11, dy - 11, 22, 22, 6); ctx.fill(); });
  ctx.restore();
}

function tabletIcon(g, x, y, s, T = 0) {
  const ctx = g.ctx;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  g.fx.glow(0, 0, 260, CYAN, 0.22);
  ctx.fillStyle = '#12161f'; L.rr(ctx, -150, -105, 300, 210, 20); ctx.fill();
  ctx.strokeStyle = '#8a96b0'; ctx.lineWidth = 4; ctx.stroke();
  const gr = ctx.createLinearGradient(0, -92, 0, 92); gr.addColorStop(0, '#12306a'); gr.addColorStop(1, '#1f7a9a');
  ctx.fillStyle = gr; L.rr(ctx, -136, -92, 272, 184, 10); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(-100, -40, 200, 5);
  [-80, -40, 0, 40, 80].forEach((dx, i) => { ctx.fillStyle = ['#ffd24a', '#6ec8ff', '#9af2d6', '#ff9a6a', '#d8a8ff'][i]; ctx.beginPath(); ctx.arc(dx, -37, 10, 0, TAU); ctx.fill(); });
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// b1 : ENIAC
// ---------------------------------------------------------------------------------------

function tubeWall(g) {
  const cv = g.layer('c11s04:tubewall', 1920, 760, (c) => {
    c.fillStyle = '#0a0f1c'; c.fillRect(0, 0, 1920, 760);
    for (let rk = 0; rk < 4; rk++) {
      c.fillStyle = '#121a2c'; L.rr(c, 40 + rk * 462, 20, 436, 720, 10); c.fill();
      c.strokeStyle = 'rgba(100,140,200,0.25)'; c.lineWidth = 3; c.stroke();
    }
    for (let i = 0; i < S_TUBES.length; i++) {
      const q = S_TUBES[i];
      c.fillStyle = 'rgba(160,200,230,0.18)'; L.rr(c, q.x - 9, q.y - 22, 18, 40, 9); c.fill();
      c.strokeStyle = 'rgba(190,220,240,0.35)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#2a2e38'; c.fillRect(q.x - 9, q.y + 16, 18, 8);
    }
  });
  return cv;
}

const S_TUBES = [];
(function buildTubes() {
  const r = rng('s04-tubes');
  for (let rk = 0; rk < 4; rk++) for (let row = 0; row < 12; row++) for (let col = 0; col < 8; col++) {
    S_TUBES.push({ x: 40 + rk * 462 + 38 + col * 52, y: 70 + row * 58, f: 0.6 + r() * 1.8, ph: r() * TAU, c: r() < 0.7 ? 0 : 1 });
  }
})();

function b1(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  L.sky(g, 'c11s04:dark', [[0, '#04070f'], [1, '#0a1020']]);
  g.fx.glow(960, 500, 900, '#3a5a8a', 0.12);
  // S1: the real photo
  const toSide = g.p(t, CUE1[1] - 0.2, CUE1[1] + 1.2, 'inOutCubic');
  const toTubes = L.seg(t, CUE1[2] - 0.2, CUE1[2] + 1.0);
  const photoA = (1 - toTubes);
  if (photoA > 0) {
    const kIn = g.p(t, 0.2, 1.4, 'outCubic');
    const px = L.lerp(960, 560, toSide), pw = L.lerp(900, 640, toSide), py = L.lerp(450, 430, toSide);
    L.photoCard(g, 'eniac', px, py, pw, { caption: 'ENIAC · khoảng 80 năm trước', alpha: photoA * kIn, rot: -0.01 });
  }
  // S2: size in elephants
  const ek = L.seg(t, CUE1[1] + 0.8, CUE1[1] + 1.8) * photoA;
  if (ek > 0) {
    ctx.save(); ctx.globalAlpha = ek;
    ctx.fillStyle = '#2a3144'; L.rr(ctx, 960, 640, 880, 40, 8); ctx.fill();               // the scale platform
    for (let i = 0; i < 5; i++) { const a = L.seg(t, CUE1[1] + 1.6 + i * 0.35, CUE1[1] + 2.1 + i * 0.35); ctx.save(); ctx.globalAlpha *= a; elephant(g, 1060 + i * 170, 640 - (1 - g.ease.outBack(a)) * 40, 150, '#9aa2b4'); ctx.restore(); }
    ctx.restore();
    L.chip(g, 'nặng khoảng 27 tấn', 1400, 250, { size: 44, alpha: ek, border: '#ffe2a8', color: '#fff6dc' });
    L.chip(g, '≈ 5 con voi', 1400, 330, { size: 44, alpha: ek * L.seg(t, CUE1[1] + 2.4, CUE1[1] + 3.4), border: '#9fd8ff' });
    L.chip(g, 'to bằng cả một căn phòng', 1400, 760, { size: 36, alpha: ek * L.seg(t, CUE1[1] + 0.6, CUE1[1] + 1.6), border: CYAN });
  }
  // S3 + S4: the wall of tubes and the six programmers
  if (toTubes > 0) {
    ctx.save(); ctx.globalAlpha = toTubes;
    const cv = tubeWall(g);
    ctx.drawImage(cv, 0, 100);
    const st = g.stepped(T, 8);
    const keepF = Math.min(1, (g.quality ?? 1) + 0.25);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < S_TUBES.length; i++) {
      if (((i * 0.6180339887) % 1) >= keepF) continue;
      const q = S_TUBES[i];
      const on = Math.sin(st * q.f * 3 + q.ph) > 0.35;
      if (!on) continue;
      ctx.globalAlpha = 0.9;
      ctx.drawImage(L.softBlob(q.c ? '#ffb066' : '#7fd8ff'), q.x - 20, q.y + 100 - 20, 40, 40);
    }
    ctx.restore();
    ctx.restore();
    L.chip(g, 'hàng nghìn bóng đèn điện tử', 960, 150, { size: 42, alpha: L.seg(t, CUE1[2] + 0.5, CUE1[2] + 1.5) * (1 - L.seg(t, CUE1[3] - 0.2, CUE1[3] + 0.6)), border: '#ffb066', color: '#fff6dc' });
    const wk = L.seg(t, CUE1[3], CUE1[3] + 1.2);
    for (let i = 0; i < 6; i++) {
      const x = 330 + i * 250, ft = 860;
      const a = L.seg(t, CUE1[3] + i * 0.25, CUE1[3] + 0.6 + i * 0.25);
      if (a <= 0) continue;
      L.person(g, x, ft, 280, { color: '#07090f', rim: 'rgba(120,200,255,0.5)', skirt: true, arms: 'hold', alpha: a, t: T + i, dir: i % 2 ? -1 : 1 });
      // cable from the hand to a plug on the wall
      const px = x + (i % 2 ? -50 : 60), py = 520 + (i % 3) * 36;
      const hx = x + (i % 2 ? -26 : 26), hy = ft - 150;
      const plug = Math.abs(Math.sin(g.stepped(T, 3) * 3 + i)) * 14;
      ctx.save(); ctx.globalAlpha = a * wk; ctx.strokeStyle = '#d8c8a0'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + px) / 2 + (i % 2 ? 30 : -30), (hy + py) / 2 + 40, px, py + plug); ctx.stroke();
      ctx.fillStyle = '#f2e6c0'; ctx.beginPath(); ctx.arc(px, py + plug, 7, 0, TAU); ctx.fill();
      ctx.restore();
    }
    L.chip(g, '6 người phụ nữ là lập trình viên đầu tiên', 960, 150, { size: 38, alpha: wk, border: AMBER, color: '#fff6dc' });
  }
}

// ---------------------------------------------------------------------------------------
// b2 : smaller and smaller
// ---------------------------------------------------------------------------------------

function b2(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  L.sky(g, 'c11s04:dark', [[0, '#04070f'], [1, '#0a1020']]);
  g.fx.glow(960, 430, 700, '#1a3a6a', 0.22);
  // the strip along the bottom, filling as the story goes
  const steps = [
    { at: CUE2[0] + 0.3, x: 250, s: 0.4, kind: 'tube' },
    { at: CUE2[1], x: 470, s: 0.36, kind: 'trans' },
    { at: CUE2[2], x: 690, s: 0.32, kind: 'chip' },
    { at: CUE2[3], x: 910, s: 0.34, kind: 'desk' },
    { at: CUE2[3] + 2.2, x: 1130, s: 0.3, kind: 'laptop' },
    { at: CUE2[3] + 4.0, x: 1330, s: 0.22, kind: 'bag' },
    { at: CUE2[4], x: 1520, s: 0.17, kind: 'phone' },
    { at: CUE2[4] + 0.5, x: 1700, s: 0.24, kind: 'tablet' },
  ];
  // a "getting smaller" arrow
  ctx.save(); ctx.strokeStyle = 'rgba(83,216,240,0.4)'; ctx.lineWidth = 3; ctx.setLineDash([10, 12]);
  ctx.beginPath(); ctx.moveTo(150, 880 - 100); ctx.lineTo(1800, 880 - 100); ctx.stroke(); ctx.restore();
  steps.forEach((st) => {
    const a = L.seg(t, st.at, st.at + 0.5);
    if (a <= 0) return;
    const sc = st.s * (0.6 + 0.4 * g.ease.outBack(a));
    ctx.save(); ctx.globalAlpha = a;
    const y = 790;
    if (st.kind === 'tube') tubeIcon(g, st.x, y - 10, sc, T, 1);
    else if (st.kind === 'trans') transistorIcon(g, st.x, y - 20, sc);
    else if (st.kind === 'chip') chipIcon(g, st.x, y, sc, T);
    else if (st.kind === 'desk') deskPC(g, st.x, y - 10, sc, T);
    else if (st.kind === 'laptop') laptopIcon(g, st.x, y - 10, sc);
    else if (st.kind === 'bag') bagIcon(g, st.x, y - 10, sc);
    else if (st.kind === 'phone') phoneIcon(g, st.x, y - 10, sc, T);
    else tabletIcon(g, st.x, y - 10, sc, T);
    ctx.restore();
  });
  // the big hero object of the current sentence
  const flashAt = [CUE2[0] + 0.3, CUE2[1], CUE2[2], CUE2[3], CUE2[3] + 2.2, CUE2[3] + 4.0, CUE2[4]];
  const idx = L.cueIndex(t, flashAt);
  const pop = (t0) => g.ease.outBack(L.seg(t, t0, t0 + 0.55));
  const cy = 400;
  if (t < CUE2[1]) { tubeIcon(g, 960, cy, 2.2 * (0.6 + 0.4 * pop(0.3)), T, 1); L.chip(g, 'bóng đèn điện tử', 960, 690, { size: 42, alpha: L.seg(t, 0.8, 1.6), border: '#ffb066' }); }
  else if (t < CUE2[2]) {
    transistorIcon(g, 960, cy - 30, 2.3 * (0.6 + 0.4 * pop(CUE2[1])));
    L.chip(g, 'bóng bán dẫn · năm 1947', 960, 690, { size: 44, alpha: L.seg(t, CUE2[1] + 0.4, CUE2[1] + 1.2), border: CYAN, color: '#e6fbff' });
  } else if (t < CUE2[3]) {
    const zoom = L.seg(t, CUE2[2] + 1.8, CUE2[2] + 3.2);
    if (zoom < 1) chipIcon(g, 960, cy, 2.0 * (0.6 + 0.4 * pop(CUE2[2])) * (1 + 0.2 * zoom), T);
    if (zoom > 0) circuitCity(g, 960, cy, 760 * (0.5 + 0.5 * g.ease.outCubic(zoom)), 470 * (0.5 + 0.5 * g.ease.outCubic(zoom)), T, zoom);
    L.chip(g, zoom < 0.5 ? 'con chip bé xíu' : 'chứa cả một thành phố mạch điện', 960, 690, { size: 44, alpha: L.seg(t, CUE2[2] + 0.4, CUE2[2] + 1.2), border: CYAN, color: '#e6fbff' });
  } else if (t < CUE2[3] + 2.2) { deskPC(g, 960, cy, 1.9 * (0.6 + 0.4 * pop(CUE2[3])), T); L.chip(g, 'lên bàn học', 960, 690, { size: 44, alpha: L.seg(t, CUE2[3] + 0.4, CUE2[3] + 1.2), border: '#6aff9a' }); }
  else if (t < CUE2[3] + 4.0) { laptopIcon(g, 960, cy, 1.9 * (0.6 + 0.4 * pop(CUE2[3] + 2.2))); L.chip(g, 'xách tay được', 960, 690, { size: 44, alpha: L.seg(t, CUE2[3] + 2.6, CUE2[3] + 3.4), border: CYAN }); }
  else if (t < CUE2[4]) { bagIcon(g, 960, cy, 1.8 * (0.6 + 0.4 * pop(CUE2[3] + 4.0))); L.chip(g, 'vào cặp sách, rồi vào túi quần', 960, 690, { size: 44, alpha: L.seg(t, CUE2[3] + 4.4, CUE2[3] + 5.2), border: '#ffb4c8' }); }
  else {
    const k = pop(CUE2[4]);
    phoneIcon(g, 720, cy, 1.5 * (0.6 + 0.4 * k), T);
    tabletIcon(g, 1200, cy, 1.5 * (0.6 + 0.4 * pop(CUE2[4] + 0.5)), T);
    L.chip(g, 'điện thoại', 720, 690, { size: 40, alpha: L.seg(t, CUE2[4] + 0.4, CUE2[4] + 1.2), border: CYAN });
    L.chip(g, 'máy tính bảng', 1200, 690, { size: 40, alpha: L.seg(t, CUE2[4] + 0.9, CUE2[4] + 1.7), border: CYAN });
  }
  // a soft flash with every new step
  if (idx >= 0) g.fx.flash(0.16 * Math.max(0, 1 - (t - flashAt[idx]) / 0.3), '#cfeaff');
}

// ---------------------------------------------------------------------------------------
// b3 : the Internet and the Web
// ---------------------------------------------------------------------------------------

function nightEarth(g, T, cx, cy, r, a = 1, linksK = 1) {
  const ctx = g.ctx;
  ctx.save(); ctx.globalAlpha *= a;
  g.fx.glow(cx, cy, r * 1.6, '#3a6ac8', 0.2);
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
  try { ctx.drawImage(g.img('earth'), cx - r, cy - r, r * 2, r * 2); } catch (_) { /* image */ }
  ctx.fillStyle = 'rgba(2,6,16,0.72)'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  const rr = rng('s04-lights');
  const nl = Math.round(120 * Math.min(1, (g.quality ?? 1) + 0.2));
  const cities = [];
  for (let i = 0; i < 40; i++) { const an = rr() * TAU, d = Math.sqrt(rr()) * r * 0.86; cities.push([cx + Math.cos(an) * d, cy + Math.sin(an) * d]); }
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < nl; i++) { const an = rr() * TAU, d = Math.sqrt(rr()) * r * 0.92; ctx.globalAlpha = 0.8; ctx.drawImage(L.softBlob('#ffd9a0'), cx + Math.cos(an) * d - 7, cy + Math.sin(an) * d - 7, 14, 14); }
  // glowing links between cities with travelling pulses
  ctx.strokeStyle = 'rgba(83,216,240,0.5)'; ctx.lineWidth = 2;
  const nlk = Math.round(18 * linksK);
  for (let i = 0; i < nlk; i++) {
    const A = cities[i], B = cities[(i * 7 + 3) % 40];
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2 - 60;
    ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.quadraticCurveTo(mx, my, B[0], B[1]); ctx.stroke();
    const u = (T * 0.3 + i * 0.13) % 1;
    const px = (1 - u) * (1 - u) * A[0] + 2 * (1 - u) * u * mx + u * u * B[0], py = (1 - u) * (1 - u) * A[1] + 2 * (1 - u) * u * my + u * u * B[1];
    ctx.globalAlpha = 1; ctx.drawImage(L.softBlob(CYAN), px - 9, py - 9, 18, 18);
  }
  ctx.restore();
  ctx.restore();
}

function seaFloor(g, T, t, a = 1) {
  const ctx = g.ctx;
  ctx.save(); ctx.globalAlpha *= a;
  L.sky(g, 'c11s04:deep', [[0, '#0a3a5a'], [0.6, '#06284a'], [1, '#03142a']]);
  // light shafts
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) { const x = 200 + i * 300 + Math.sin(T * 0.2 + i) * 40; const gr = ctx.createLinearGradient(x, 0, x + 120, 700); gr.addColorStop(0, 'rgba(130,210,255,0.14)'); gr.addColorStop(1, 'rgba(130,210,255,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 100, 0); ctx.lineTo(x + 260, 760); ctx.lineTo(x + 60, 760); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // sea floor
  const fl = g.layer('c11s04:floor', 1920, 360, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 360); gr.addColorStop(0, '#1a3a4a'); gr.addColorStop(1, '#0a1620');
    c.fillStyle = gr; c.beginPath(); c.moveTo(0, 60);
    for (let x = 0; x <= 1920; x += 50) c.lineTo(x, 50 + Math.sin(x / 240) * 18 + Math.sin(x / 70) * 6);
    c.lineTo(1920, 360); c.lineTo(0, 360); c.closePath(); c.fill();
    const r = rng('s04-rocks'); for (let i = 0; i < 24; i++) { c.fillStyle = 'rgba(8,20,30,0.7)'; c.beginPath(); c.ellipse(r() * 1920, 90 + r() * 240, 30 + r() * 70, 10 + r() * 20, 0, 0, TAU); c.fill(); }
  });
  ctx.drawImage(fl, 0, 720);
  // the cable, with light pulses running along it
  const cy = (x) => 790 + Math.sin(x / 260) * 30;
  ctx.strokeStyle = '#1a2230'; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); for (let x = -20; x <= 1940; x += 20) { if (x === -20) ctx.moveTo(x, cy(x)); else ctx.lineTo(x, cy(x)); } ctx.stroke();
  ctx.strokeStyle = '#3a4a60'; ctx.lineWidth = 6; ctx.beginPath(); for (let x = -20; x <= 1940; x += 20) { if (x === -20) ctx.moveTo(x, cy(x) - 3); else ctx.lineTo(x, cy(x) - 3); } ctx.stroke();
  for (let i = 0; i < 9; i++) { const x = (((T * 260 + i * 220) % 2100) - 80); g.fx.glow(x, cy(x), 34, CYAN, 0.9); g.fx.glow(x, cy(x), 12, '#ffffff', 0.9); }
  // fish swim past
  for (let i = 0; i < 6; i++) {
    const x = (((T * (40 + i * 14) + i * 380) % 2300) - 200), y = 300 + i * 70 + Math.sin(T * 0.8 + i) * 14;
    ctx.save(); ctx.translate(2100 - x - 200, y); ctx.fillStyle = 'rgba(120,200,230,0.55)';
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 10, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(44, -10 + Math.sin(T * 8 + i) * 4); ctx.lineTo(44, 10 + Math.sin(T * 8 + i) * 4); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

function webCard(g, x, y, w, h, i, a = 1, T = 0) {
  const ctx = g.ctx;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 20;
  ctx.fillStyle = '#e8f0f8'; L.rr(ctx, -w / 2, -h / 2, w, h, 12); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = ['#4a78c8', '#c86a8a', '#4ab890', '#c8a04a', '#8a6ac8'][i % 5]; L.rr(ctx, -w / 2, -h / 2, w, 28, 12); ctx.fill(); ctx.fillRect(-w / 2, -h / 2 + 14, w, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; [0, 1, 2].forEach((k) => { ctx.beginPath(); ctx.arc(-w / 2 + 16 + k * 16, -h / 2 + 14, 4, 0, TAU); ctx.fill(); });
  ctx.fillStyle = '#9aa8c0'; ctx.fillRect(-w / 2 + 14, -h / 2 + 44, w * 0.55, 8); ctx.fillRect(-w / 2 + 14, -h / 2 + 60, w * 0.75, 8); ctx.fillRect(-w / 2 + 14, -h / 2 + 76, w * 0.4, 8);
  ctx.fillStyle = ['#bcd6f8', '#f8c6d6', '#bdf0dc', '#f4e0a8', '#d8c6f4'][i % 5]; ctx.fillRect(w * 0.18, -h / 2 + 44, w * 0.24, h * 0.5);
  ctx.restore();
}

function b3(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  // S1: night Earth with links
  const s1 = 1 - L.seg(t, CUE3[1] - 0.3, CUE3[1] + 0.9);
  if (s1 > 0) {
    ctx.save(); ctx.globalAlpha = s1;
    L.sky(g, 'c11s04:dark', [[0, '#04070f'], [1, '#0a1020']]);
    g.fx.starfield({ seed: 's04-ne', count: 300, t: T, twinkle: 0.7, alpha: 0.7 });
    const dive = g.p(t, CUE3[1] - 1.5, CUE3[1] + 0.8, 'inCubic');
    ctx.translate(960, 560); ctx.scale(1 + 2.4 * dive, 1 + 2.4 * dive); ctx.translate(-960, -540 - 20);
    nightEarth(g, T, 960, 540, 320, g.p(t, 0.2, 1.4), g.p(t, 1.0, 4.0));
    ctx.restore();
    L.chip(g, 'máy tính nói chuyện với nhau qua dây', 960, 150, { size: 42, alpha: L.seg(t, 0.8, 1.8) * s1, border: CYAN, color: '#e6fbff' });
    L.chip(g, 'Internet', 1500, 330, { size: 54, alpha: L.seg(t, 2.6, 3.6) * s1, border: AMBER, color: '#fff6dc' });
  }
  // S2: undersea cables
  const s2 = L.seg(t, CUE3[1] - 0.2, CUE3[1] + 1.0) * (1 - L.seg(t, CUE3[2] - 0.2, CUE3[2] + 0.9));
  if (s2 > 0) {
    seaFloor(g, T, t, s2);
    L.chip(g, 'cáp nằm dưới đáy biển', 960, 200, { size: 46, alpha: L.seg(t, CUE3[1] + 0.8, CUE3[1] + 1.8) * s2, border: CYAN, color: '#e6fbff' });
    L.chip(g, 'hầu hết tin nhắn giữa các châu chạy qua đây', 960, 290, { size: 34, alpha: L.seg(t, CUE3[1] + 2.2, CUE3[1] + 3.2) * s2, border: '#9fd8ff' });
  }
  // S3: 1989, the Web
  const s3 = L.seg(t, CUE3[2] - 0.1, CUE3[2] + 1.0);
  if (s3 > 0) {
    ctx.save(); ctx.globalAlpha = s3;
    L.sky(g, 'c11s04:room', [[0, '#080d1a'], [1, '#101a2e']]);
    g.fx.glow(1400, 420, 760, '#2a4a8a', 0.2);
    const webP = L.seg(t, CUE3[3] - 0.2, CUE3[3] + 1.0);
    const room = 1 - webP;
    if (room > 0) {
      ctx.save(); ctx.globalAlpha *= room;
      ctx.fillStyle = '#1a1612'; ctx.fillRect(0, 800, 1920, 280);
      // a silhouette at a desk with a glowing screen
      ctx.fillStyle = '#10151f'; L.rr(ctx, 520, 540, 220, 160, 12); ctx.fill();
      const scr = ctx.createLinearGradient(0, 550, 0, 690); scr.addColorStop(0, '#2a6ad0'); scr.addColorStop(1, '#53d8f0');
      ctx.fillStyle = scr; L.rr(ctx, 532, 552, 196, 120, 6); ctx.fill();
      g.fx.glow(630, 610, 280, CYAN, 0.3);
      L.person(g, 420, 850, 330, { color: '#06080e', rim: 'rgba(120,200,255,0.55)', arms: 'hold', t: T });
      ctx.fillStyle = '#3a2c20'; ctx.fillRect(210, 700, 580, 150); ctx.fillStyle = '#4a3a2c'; ctx.fillRect(200, 690, 600, 20);
      ctx.restore();
      L.chip(g, '1989', 500, 250, { size: 70, alpha: L.seg(t, CUE3[2] + 0.3, CUE3[2] + 1.3) * room, border: AMBER, color: '#fff6dc' });
      L.chip(g, 'Tim Berners-Lee nghĩ ra trang web', 500, 340, { size: 38, alpha: L.seg(t, CUE3[2] + 0.9, CUE3[2] + 1.9) * room, border: CYAN, color: '#e6fbff' });
      L.photoCard(g, 'web', 1400, 430, 480, { crop: [0.5, 0.22, 0.5, 0.78], rot: 0.025, caption: 'máy chủ web đầu tiên, tại CERN', alpha: L.seg(t, CUE3[2] + 2.0, CUE3[2] + 3.2) * room });
      L.chip(g, 'cho cả thế giới dùng miễn phí', 960, 800, { size: 40, alpha: L.seg(t, CUE3[2] + 4.2, CUE3[2] + 5.2) * room, border: '#6aff9a', color: '#eaffef' });
    }
    // web pages joined by threads
    if (webP > 0) {
      const pts = [[360, 360], [760, 280], [1160, 380], [1560, 300], [560, 640], [960, 560], [1360, 640], [1700, 560]];
      const links = [[0, 1], [1, 2], [2, 3], [0, 4], [1, 5], [2, 5], [2, 6], [3, 7], [4, 5], [5, 6], [6, 7], [1, 4]];
      ctx.save(); ctx.globalAlpha *= webP;
      ctx.strokeStyle = 'rgba(83,216,240,0.7)'; ctx.lineWidth = 3;
      links.forEach(([a, b2], i) => { const k = L.seg(t, CUE3[3] + 0.4 + i * 0.18, CUE3[3] + 1.2 + i * 0.18); if (k <= 0) return; const A = pts[a], B = pts[b2]; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k); ctx.stroke(); const u = (T * 0.4 + i * 0.17) % 1; g.fx.glow(A[0] + (B[0] - A[0]) * u * k, A[1] + (B[1] - A[1]) * u * k, 14, '#ffffff', 0.7 * k); });
      pts.forEach((p, i) => webCard(g, p[0], p[1], 230, 150, i, L.seg(t, CUE3[3] + 0.1 + i * 0.12, CUE3[3] + 0.7 + i * 0.12), T));
      ctx.restore();
      L.chip(g, 'các trang web nối nhau như những sợi chỉ', 960, 800, { size: 40, alpha: L.seg(t, CUE3[3] + 1.0, CUE3[3] + 2.0), border: CYAN, color: '#e6fbff' });
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------------------
// b4 : the tablet in the child's hands
// ---------------------------------------------------------------------------------------

const BEADS = ['#ffffff', '#ffd24a', '#6ee0a8', '#6ec8ff', '#ff9a6a', '#d8a8ff', '#ffc27a', '#ffd24a', '#e0a860', '#9fd8ff', '#ff7a6a'];

function livingRoom(g, T, t) {
  const ctx = g.ctx;
  const wall = ctx.createLinearGradient(0, 0, 0, 1080);
  wall.addColorStop(0, '#2a2236'); wall.addColorStop(1, '#4a3a3a');
  ctx.fillStyle = wall; ctx.fillRect(-100, -100, 2120, 1300);
  g.fx.glow(960, 560, 900, '#ffd9a0', 0.16);
  ctx.fillStyle = '#2a1e20'; ctx.fillRect(-100, 880, 2120, 300);
  // a window with night sky and a lamp
  ctx.fillStyle = '#1a2440'; L.rr(ctx, 1380, 160, 300, 380, 12); ctx.fill(); ctx.strokeStyle = '#120e18'; ctx.lineWidth = 8; ctx.strokeRect(1380, 160, 300, 380);
  g.fx.glow(1590, 250, 60, '#cfdcf2', 0.5);
  g.fx.glow(330, 520, 300, '#ffcf8a', 0.3);
  // sofa back and arms
  ctx.fillStyle = '#6a4a6a'; L.rr(ctx, 600, 400, 720, 380, 60); ctx.fill();
  ctx.fillStyle = '#5a3c5a'; L.rr(ctx, 560, 560, 110, 330, 40); ctx.fill(); L.rr(ctx, 1250, 560, 110, 330, 40); ctx.fill();
  // the star-dust child sits holding the tablet
  L.person(g, 960, 900, 520, { color: '#0e1118', rim: 'rgba(255,214,150,0.9)', arms: 'hold', kid: true, t: T });
  ctx.fillStyle = '#7a547a'; L.rr(ctx, 650, 740, 620, 170, 40); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; L.rr(ctx, 660, 746, 600, 40, 30); ctx.fill();
  g.fx.particles({ seed: 's04-dust', count: 60, t: T, origin: { x: 960, y: 560 }, originSpread: 300, speed: [4, 18], life: [2, 4], size: [1.5, 3], colors: ['#fff2d0', '#ffd9a0', '#9fd8ff'], loop: true, shape: 'glow', fade: 'inout', alpha: 0.8 });
}

/** The tablet screen with this very app's home timeline (centre of the screen at (0,0), 420 x 290). */
function tabletScreen(g, T) {
  const ctx = g.ctx;
  ctx.save();
  g.fx.glow(0, 0, 360, CYAN, 0.28);
  ctx.fillStyle = '#10141e'; L.rr(ctx, -226, -158, 452, 316, 22); ctx.fill();
  ctx.strokeStyle = '#8a96b0'; ctx.lineWidth = 3; ctx.stroke();
  const gr = ctx.createLinearGradient(0, -145, 0, 145); gr.addColorStop(0, '#0c1a44'); gr.addColorStop(1, '#10506a');
  ctx.fillStyle = gr; L.rr(ctx, -212, -144, 424, 288, 12); ctx.fill();
  ctx.fillStyle = '#fff6dc'; ctx.font = '800 26px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Hành Trình Lịch Sử', 0, -88);
  ctx.fillStyle = '#9fd8ff'; ctx.font = '600 15px "Segoe UI", system-ui, sans-serif'; ctx.fillText('từ Vụ Nổ Lớn đến hôm nay', 0, -58);
  // the timeline of beads
  ctx.strokeStyle = 'rgba(255,226,168,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-180, 20); ctx.lineTo(180, 20); ctx.stroke();
  BEADS.forEach((c, i) => { const x = -180 + i * 36; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, 20, 9, 0, TAU); ctx.fill(); g.fx.glow(x, 20, 20, c, 0.5); });
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; L.rr(ctx, -120, 80, 240, 40, 20); ctx.fill();
  ctx.fillStyle = '#fff6dc'; ctx.font = '700 17px "Segoe UI", system-ui, sans-serif'; ctx.fillText('Bắt đầu hành trình', 0, 100);
  ctx.restore();
}

function b4(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  // the camera pulls back from the tablet screen to the whole room
  const zp = g.p(t, 0.3, CUE4[1] + 0.2, 'inOutCubic');
  const z = Math.exp(Math.log(14.5) * (1 - zp));
  g.camera({ x: 960, y: 640, zoom: z }, () => {
    livingRoom(g, T, t);
    ctx.save(); ctx.translate(960, 640); ctx.rotate(-0.04); ctx.scale(0.3, 0.3);
    tabletScreen(g, T);
    ctx.restore();
  });
  // bars: the tablet vs ENIAC runs off the chart
  const bk = L.seg(t, CUE4[2] - 0.2, CUE4[2] + 1.0);
  if (bk > 0) {
    ctx.save(); ctx.globalAlpha = bk;
    L.rr(ctx, 70, 130, 700, 520, 22); ctx.fillStyle = 'rgba(8,12,24,0.78)'; ctx.fill(); ctx.strokeStyle = 'rgba(159,216,255,0.5)'; ctx.lineWidth = 3; ctx.stroke();
    const base = 600;
    ctx.strokeStyle = '#9aa4b8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(110, base); ctx.lineTo(730, base); ctx.stroke();
    ctx.fillStyle = '#6a7690'; ctx.fillRect(170, base - 18, 110, 18);
    const grow = g.ease.inCubic(L.seg(t, CUE4[2] + 1.0, CUE4[2] + 5.0));
    const hh = 40 + 560 * grow;
    const gr = ctx.createLinearGradient(0, base - hh, 0, base); gr.addColorStop(0, '#53d8f0'); gr.addColorStop(1, '#2a6ad0');
    ctx.fillStyle = gr; ctx.fillRect(470, base - hh, 130, hh);
    ctx.restore();
    L.chip(g, 'ENIAC', 225, base + 40, { size: 30, alpha: bk, border: '#9aa4b8' });
    L.chip(g, 'máy tính bảng của em', 560, base + 40, { size: 28, alpha: bk, border: CYAN });
    const ar = L.seg(t, CUE4[2] + 5.0, CUE4[2] + 6.0);
    if (ar > 0) {
      g.text.label('↑ vượt khỏi khung hình!', 560, 90, { size: 40, color: '#e6fbff', alpha: ar });
      L.chip(g, 'hàng triệu lần mạnh hơn', 420, 780, { size: 38, alpha: ar, border: '#ffb347', color: '#fff6dc' });
    }
  }
  // a heart: go online with mum or dad
  const hk = L.seg(t, CUE4[3], CUE4[3] + 1.2);
  if (hk > 0) {
    L.person(g, 1440, 900, 420, { color: '#0e1118', rim: 'rgba(255,214,150,0.7)', arms: 'down', skirt: true, alpha: hk, t: T + 1, dir: -1 });
    L.person(g, 1600, 900, 450, { color: '#0e1118', rim: 'rgba(255,214,150,0.7)', arms: 'down', alpha: hk, t: T + 2, dir: -1 });
    const hx = 960, hy = 190 + Math.sin(T * 2) * 6;
    ctx.save(); ctx.globalAlpha = hk; ctx.translate(hx, hy); const hs = 1 + 0.06 * Math.sin(T * 4); ctx.scale(hs, hs);
    g.fx.glow(0, 0, 140, '#ff8aa8', 0.45);
    ctx.fillStyle = '#ff7a98'; ctx.beginPath(); ctx.moveTo(0, 36); ctx.bezierCurveTo(-70, -10, -40, -60, 0, -26); ctx.bezierCurveTo(40, -60, 70, -10, 0, 36); ctx.fill();
    ctx.restore();
    L.chip(g, 'lên mạng cùng bố mẹ', 960, 285, { size: 42, alpha: hk, border: '#ff9ab4', color: '#fff2f6' });
  }
}

// ---------------------------------------------------------------------------------------
// b5 : the grand finale
// ---------------------------------------------------------------------------------------

const BEAD_X = Array.from({ length: 12 }, (_, i) => 700 + i * 650);
const beadY = (i) => (i === 11 ? 510 : 540 + 34 * Math.sin(i * 1.3));

function iconBang(g, T) { const ctx = g.ctx; g.fx.glow(0, 0, 150, '#fff6e0', 0.9); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.lineWidth = 4; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + T * 0.2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); ctx.lineTo(Math.cos(a) * 80, Math.sin(a) * 80); ctx.stroke(); } }
function iconSunEarth(g, T) { const ctx = g.ctx; g.fx.glow(-50, -30, 110, '#ffd24a', 0.8); ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.arc(-50, -30, 44, 0, TAU); ctx.fill(); try { ctx.drawImage(g.img('earth'), 6, 0, 84, 84); } catch (_) { /* image */ } }
function iconCell(g, T) { const ctx = g.ctx; g.fx.glow(0, 0, 120, '#6ee0a8', 0.5); ctx.fillStyle = 'rgba(110,224,168,0.5)'; ctx.strokeStyle = '#b8f6d8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 70, 56, 0.3, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#2a8a5a'; ctx.beginPath(); ctx.arc(10 + Math.sin(T) * 4, 0, 20, 0, TAU); ctx.fill(); }
function iconFish(g, T) { const ctx = g.ctx; g.fx.glow(0, 0, 130, '#6ec8ff', 0.45); ctx.fillStyle = '#4aa8d8'; ctx.beginPath(); ctx.ellipse(0, 0, 66, 26, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(-96, -22); ctx.lineTo(-96, 22); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#4aa8d8'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-10, 20); ctx.lineTo(-18, 48); ctx.lineTo(-4, 52); ctx.moveTo(28, 18); ctx.lineTo(26, 48); ctx.lineTo(40, 50); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(44, -6, 6, 0, TAU); ctx.fill(); }
function iconImage(g, key, w, glow) { const ctx = g.ctx; g.fx.glow(0, 0, 160, glow, 0.4); try { const im = g.img(key); const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height; ctx.drawImage(im, -w / 2, -w * ih / iw / 2, w, w * ih / iw); } catch (_) { /* image */ } }
function iconFeet(g, T) { const ctx = g.ctx; g.fx.glow(0, 0, 130, '#ffc27a', 0.4); ctx.fillStyle = '#e8b878'; [[-34, 10, -0.2], [30, -30, 0.2]].forEach(([x, y, r]) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.beginPath(); ctx.ellipse(0, 0, 22, 44, 0, 0, TAU); ctx.fill(); [[-14, -50], [-5, -54], [5, -55], [14, -51], [21, -44]].forEach(([tx, ty]) => { ctx.beginPath(); ctx.arc(tx, ty, 6, 0, TAU); ctx.fill(); }); ctx.restore(); }); }
function iconPyramid(g, T) { const ctx = g.ctx; g.fx.glow(0, 0, 150, '#ffd24a', 0.4); const gr = ctx.createLinearGradient(-80, 0, 80, 0); gr.addColorStop(0, '#e8b848'); gr.addColorStop(0.5, '#ffd978'); gr.addColorStop(1, '#a87a28'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(0, -80); ctx.lineTo(96, 50); ctx.lineTo(-96, 50); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.moveTo(0, -80); ctx.lineTo(96, 50); ctx.lineTo(10, 50); ctx.closePath(); ctx.fill(); }
function iconDrum(g, T) { const ctx = g.ctx; g.fx.glow(0, 0, 150, '#e0a860', 0.4); const gr = ctx.createRadialGradient(-10, -10, 10, 0, 0, 80); gr.addColorStop(0, '#d8a060'); gr.addColorStop(1, '#6a4420'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 80, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 4; [28, 46, 62, 74].forEach((r) => { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); }); ctx.fillStyle = '#3a2410'; ctx.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU - Math.PI / 2, r = i % 2 ? 12 : 26; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); }
function iconCastleShip(g, T) { const ctx = g.ctx; g.fx.glow(0, 0, 160, '#9fd8ff', 0.3); ctx.fillStyle = '#b8b0a0'; ctx.fillRect(-90, -30, 70, 70); ctx.fillRect(-98, -52, 18, 24); ctx.fillRect(-70, -52, 18, 24); ctx.fillRect(-42, -52, 18, 24); ctx.fillStyle = '#6a6458'; ctx.fillRect(-70, 10, 20, 30); ctx.fillStyle = '#7a4a2a'; ctx.beginPath(); ctx.moveTo(10, 30); ctx.lineTo(96, 30); ctx.lineTo(80, 50); ctx.lineTo(26, 50); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#4a2a14'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(52, 30); ctx.lineTo(52, -50); ctx.stroke(); ctx.fillStyle = '#f2ecd8'; ctx.beginPath(); ctx.moveTo(56, -46); ctx.lineTo(90, 20); ctx.lineTo(56, 20); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(100,180,230,0.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-100, 60); ctx.quadraticCurveTo(-50, 46, 0, 60); ctx.quadraticCurveTo(50, 74, 100, 60); ctx.stroke(); }
function iconRocket(g, T) { const ctx = g.ctx; g.fx.glow(0, 20, 150, '#ffb066', 0.5); const fl = 0.8 + 0.2 * Math.sin(T * 20); ctx.fillStyle = '#ff9a3a'; ctx.beginPath(); ctx.moveTo(-16, 56); ctx.lineTo(0, 56 + 70 * fl); ctx.lineTo(16, 56); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#f2f4f8'; ctx.beginPath(); ctx.moveTo(0, -90); ctx.quadraticCurveTo(34, -40, 30, 56); ctx.lineTo(-30, 56); ctx.quadraticCurveTo(-34, -40, 0, -90); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#d8423a'; ctx.beginPath(); ctx.moveTo(-30, 30); ctx.lineTo(-56, 70); ctx.lineTo(-30, 56); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(30, 30); ctx.lineTo(56, 70); ctx.lineTo(30, 56); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#4a90d8'; ctx.beginPath(); ctx.arc(0, -22, 13, 0, TAU); ctx.fill(); }

const ICONS = [iconBang, iconSunEarth, iconCell, iconFish, (g) => iconImage(g, 'trex', 190, '#ff9a6a'), (g) => iconImage(g, 'mammoth', 150, '#d8a8ff'), iconFeet, iconPyramid, iconDrum, iconCastleShip, iconRocket];

function starChild(g, S, T, x, y, k, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const sc = k;
  ctx.save(); ctx.translate(x - 100 * sc, y - 360 * sc); ctx.globalCompositeOperation = 'lighter';
  g.fx.glow(100 * sc, 180 * sc, 340 * sc, '#ffd9a0', 0.22 * a);
  const n = Math.round(S.childPts.length * Math.min(1, (g.quality ?? 1) + 0.15));
  for (let i = 0; i < n; i++) {
    const p = S.childPts[i];
    const tw = 0.55 + 0.45 * Math.sin(T * 2.6 + p.ph);
    ctx.globalAlpha = a * (0.45 + 0.55 * tw);
    ctx.fillStyle = p.w ? '#fff6e0' : '#ffd9a0';
    ctx.fillRect(p.x * sc - 1.5, p.y * sc - 1.5, 3, 3);
    if (p.big) { ctx.globalAlpha = a * 0.5 * tw; ctx.drawImage(L.softBlob('#ffe2a8'), p.x * sc - 9, p.y * sc - 9, 18, 18); }
  }
  ctx.restore();
}

function b5(g, t, S) {
  const T = g.time;
  const ctx = g.ctx;
  L.sky(g, 'c11s04:finale', [[0, '#02030a'], [1, '#080c1c']]);
  // camera along the timeline: rests on bead 0, flies through beads 1..10, ends at bead 11 and the child
  const c0 = BEAD_X[0], c1 = BEAD_X[1] - 300, c2 = BEAD_X[11];
  let cx;
  if (t < CUE5[1]) cx = c0;
  else if (t < CUE5[2]) cx = L.lerp(c0, c1, g.ease.inOutSine(L.seg(t, CUE5[1] + 0.4, CUE5[2])));
  else cx = L.lerp(c1, c2, g.ease.inOutSine(L.seg(t, CUE5[2] + 0.2, CUE5[3] - 0.4)));
  g.fx.starfield({ seed: 's04-fin', count: 520, t: cx / 80, drift: { x: -80, y: 0 }, twinkle: 0.8, depth: 1 });
  g.fx.starfield({ seed: 's04-fin2', count: 160, t: T, twinkle: 0.9, alpha: 0.6 });
  // Big Bang: a tiny dot blooms and space stretches
  const bang = L.seg(t, 0.4, 2.0);
  if (cx < c0 + 900) {
    const sx = 960 - (cx - c0);
    const stretch = g.ease.outCubic(L.seg(t, CUE5[1], CUE5[1] + 3.6));
    g.fx.glow(sx, 540, 60 + 600 * stretch, '#fff2d0', 0.6 * (1 - 0.5 * stretch));
    for (let i = 0; i < 3; i++) g.fx.shockwave(sx, 540, L.clamp(stretch * (1 - i * 0.18), 0, 1), 900, '#ffe2a8', 18 - i * 4);
    g.fx.glow(sx, 540, 22 * bang, '#ffffff', 1);
  }
  // the string and its beads
  ctx.save(); ctx.translate(960 - cx, 0);
  const x0 = BEAD_X[0], x1 = BEAD_X[11];
  ctx.strokeStyle = 'rgba(255,226,168,0.8)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(255,200,120,0.9)'; ctx.shadowBlur = 16;
  ctx.beginPath(); for (let i = 0; i < 12; i++) { const bx = BEAD_X[i], by = beadY(i); if (i === 0) ctx.moveTo(bx, by); else { const px = BEAD_X[i - 1], py = beadY(i - 1); ctx.quadraticCurveTo((px + bx) / 2, (py + by) / 2 + (i % 2 ? 26 : -26), bx, by); } } ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.translate(960 - cx, 0);
  for (let i = 0; i < 12; i++) {
    const bx = BEAD_X[i], by = beadY(i);
    if (Math.abs(bx - cx) > 1300) continue;
    // each bead blooms into its icon when the camera is near it
    const near = Math.abs(bx - cx);
    const final = i === 11;
    let bloom = i === 0 ? L.seg(t, 0.6, 1.8) : g.ease.outBack(L.clamp(1 - (near - 120) / 480, 0, 1));
    const passed = i >= 1 && i <= 10 && cx > bx + 200;
    ctx.save(); ctx.translate(bx, by);
    if (i <= 10) {
      const s = passed ? 0.55 : (0.45 + 0.55 * bloom);
      const a = passed ? 0.85 : L.clamp(0.55 + bloom * 0.6, 0, 1);
      if (i === 0 && !passed) {                                  // the big bang bead is the dot itself
        g.fx.glow(0, 0, 40, '#ffffff', 0.9);
      }
      ctx.save(); ctx.scale(s, s); ctx.globalAlpha *= a;
      ICONS[i](g, T);
      ctx.restore();
      g.fx.glow(0, 0, 30, BEADS[i], 0.55 * (passed ? 1 : 0.6));
    } else {
      // the 12th bead: empty and glowing, it blazes on the last sentence
      const blaze = L.seg(t, CUE5[3] + 0.4, CUE5[3] + 1.9);
      const pulse = 0.7 + 0.3 * Math.sin(T * 3);
      g.fx.glow(0, -30, 90 + 220 * blaze, '#ffe2a8', (0.35 + 0.6 * blaze) * pulse);
      ctx.strokeStyle = `rgba(255,236,190,${0.8 * pulse})`; ctx.lineWidth = 5; ctx.setLineDash([10, 10]); ctx.beginPath(); ctx.arc(0, 0, 54 + 20 * blaze, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      g.fx.glow(0, 0, 40 + 60 * blaze, '#ffffff', 0.5 + 0.5 * blaze);
    }
    ctx.restore();
  }
  ctx.restore();
  // chips for the first beads (names)
  const NAMES = ['Vụ Nổ Lớn', 'Mặt Trời và Trái Đất', 'tế bào đầu tiên', 'cá bò lên bờ', 'khủng long', 'voi ma mút', 'dấu chân người', 'kim tự tháp', 'trống đồng', 'lâu đài và tàu buồm', 'tên lửa'];
  NAMES.forEach((n, i) => {
    const sx = BEAD_X[i] - cx + 960;
    if (sx < -200 || sx > 2120) return;
    const near = Math.abs(BEAD_X[i] - cx);
    L.chip(g, n, sx, 760, { size: 36, alpha: L.clamp(1 - (near - 120) / 420, 0, 1), border: BEADS[i], color: '#fff6e0' });
  });
  // the child under the first starfield, and the final words
  const ck = L.seg(t, CUE5[3] - 1.0, CUE5[3] + 1.5);
  if (ck > 0) {
    const childX = 960 - (cx - BEAD_X[11]);
    const wave = t > CUE5[3];
    starChild(g, S, T, childX, 880, 1.15, ck);
    void wave;
    L.chip(g, 'Lịch sử vẫn được viết tiếp mỗi ngày', 960, 150, { size: 40, alpha: L.seg(t, CUE5[3] + 0.3, CUE5[3] + 1.3), border: AMBER, color: '#fff6dc' });
    const fin = L.seg(t, CUE5[3] + 0.4, CUE5[3] + 1.7);
    if (fin > 0) {
      g.fx.particles({ seed: 's04-fin-sp', count: 120, t: t - CUE5[3] - 0.4, origin: { x: 960, y: 520 }, originSpread: 40, speed: [40, 260], life: [1.6, 3.2], size: [2, 4], colors: ['#fff6d0', '#ffe2a8', '#9fd8ff'], shape: 'glow', fade: 'inout', alpha: 0.9 * fin });
    }
  }
  // the title of the first part
  g.text.era('13,8 tỷ năm trước', g.p(t, 0.3, 1.4) * (1 - g.p(t, CUE5[1] + 0.5, CUE5[1] + 1.8)), { sub: 'một chấm sáng bé xíu' });
}

// ---------------------------------------------------------------------------------------

export default {
  id: 'c11s04',
  images: { eniac: 'c11/eniac', web: 'c11/first_web_server', earth: 'c01/earth', trex: 'c05/tyrannosaurus', mammoth: 'c06/woolly_mammoth' },
  ambient: { name: 'hum', vol: 0.14 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem ENIAC to bằng cả căn phòng', hotspot: { x: 960, y: 880 },
      sfx: [{ at: 0.3, name: 'hum', opts: { vol: 0.25, dur: 6, pitch: 0.6 } }, { at: CUE1[1] + 1.8, name: 'thud', opts: { size: 'small', vol: 0.25 } }, { at: CUE1[2] + 0.4, name: 'pop', opts: { vol: 0.2, pitch: 1.6 } }, { at: CUE1[2] + 1.2, name: 'pop', opts: { vol: 0.2, pitch: 1.3 } }, { at: CUE1[3] + 0.4, name: 'chime', opts: { vol: 0.25 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem máy tính nhỏ lại từng bước', hotspot: { x: 960, y: 900 },
      sfx: [{ at: 0.3, name: 'pop', opts: { vol: 0.3, pitch: 0.8 } }, { at: CUE2[1], name: 'pop', opts: { vol: 0.3, pitch: 1.0 } }, { at: CUE2[2], name: 'pop', opts: { vol: 0.3, pitch: 1.2 } }, { at: CUE2[3], name: 'pop', opts: { vol: 0.3, pitch: 1.4 } }, { at: CUE2[3] + 2.2, name: 'pop', opts: { vol: 0.3, pitch: 1.6 } }, { at: CUE2[3] + 4.0, name: 'pop', opts: { vol: 0.3, pitch: 1.8 } }, { at: CUE2[4], name: 'pop', opts: { vol: 0.3, pitch: 2.0 } }, { at: CUE2[4] + 0.5, name: 'sparkle', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem máy tính nối nhau thành mạng', hotspot: { x: 960, y: 200 },
      sfx: [{ at: 1.0, name: 'sparkle', opts: { vol: 0.2 } }, { at: CUE3[1] + 0.2, name: 'water', opts: { vol: 0.3, dur: 4 } }, { at: CUE3[2] + 0.3, name: 'sparkle', opts: { vol: 0.25 } }, { at: CUE3[3] + 0.4, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem em ngồi xem câu chuyện này', hotspot: { x: 300, y: 300 },
      sfx: [{ at: 1.5, name: 'whoosh', opts: { vol: 0.2, pitch: 0.7 } }, { at: CUE4[2] + 0.3, name: 'sparkle', opts: { vol: 0.25 } }, { at: CUE4[3] + 0.4, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem cả lịch sử từ Vụ Nổ Lớn', hotspot: { x: 1250, y: 250 },
      sfx: [{ at: 0.5, name: 'hum', opts: { vol: 0.3, dur: 6, pitch: 0.5 } }, { at: 1.2, name: 'sparkle', opts: { vol: 0.3 } },
        ...Array.from({ length: 11 }, (_, i) => ({ at: CUE5[2] + 0.5 + i * 0.62, name: 'pop', opts: { vol: 0.16, pitch: 0.9 + i * 0.07 } })),
        { at: CUE5[3] + 0.4, name: 'chime', opts: { vol: 0.45 } }, { at: CUE5[3] + 0.5, name: 'sparkle', opts: { vol: 0.4 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 400, y: 700 }, recap: { title: 'Tóm tắt', next: 'Chương của riêng em!' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  init(S, g) {
    // the star-dust child: points sampled from a baked silhouette (arms up in joy, as in chapter 1)
    const cv = g.layer('c11s04:childmask', 200, 360, (c) => {
      c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineCap = 'round';
      c.beginPath(); c.arc(100, 40, 31, 0, TAU); c.fill();
      const line = (x0, y0, x1, y1, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
      line(100, 85, 100, 192, 59); line(75, 98, 39, 41, 20); line(125, 98, 161, 41, 20);
      line(86, 195, 75, 325, 28); line(114, 195, 125, 325, 28);
      c.beginPath(); c.ellipse(67, 338, 19, 11, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(133, 338, 19, 11, 0, 0, TAU); c.fill();
    });
    const d = cv.getContext('2d').getImageData(0, 0, 200, 360).data;
    const r = g.rng('s04-childpts');
    S.childPts = [];
    for (let y = 0; y < 360; y += 5) for (let x = 0; x < 200; x += 5) {
      if (d[((y * 200) + x) * 4 + 3] > 128) S.childPts.push({ x: x + (r() - 0.5) * 3, y: y + (r() - 0.5) * 3, ph: r() * TAU, w: r() < 0.4, big: r() < 0.12 });
    }
  },

  render(g, b, t, S) {
    if (b < 0) {
      const T = g.time + t;
      L.sky(g, 'c11s04:dark', [[0, '#04070f'], [1, '#0a1020']]);
      g.fx.glow(960, 500, 700, '#3a5a8a', 0.16);
      const cvw = tubeWall(g);
      ctx2(g).save(); ctx2(g).globalAlpha = 0.7; ctx2(g).drawImage(cvw, 0, 100); ctx2(g).restore();
      const st = g.stepped(T, 8);
      const keepF = Math.min(1, (g.quality ?? 1) + 0.25);
      const ctx = g.ctx; ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < S_TUBES.length; i++) { if (((i * 0.6180339887) % 1) >= keepF) continue; const q = S_TUBES[i]; if (Math.sin(st * q.f * 3 + q.ph) > 0.35) { ctx.globalAlpha = 0.8; ctx.drawImage(L.softBlob(q.c ? '#ffb066' : '#7fd8ff'), q.x - 20, q.y + 80, 40, 40); } }
      ctx.restore();
      g.text.era('Năm 1946 đến hôm nay', g.p(t, 0.3, 1.5), { sub: 'từ căn phòng khổng lồ đến chiếc máy trong tay em' });
      return;
    }
    [b1, b2, b3, b4, b5][Math.min(b, 4)](g, t, S);
  },
};

function ctx2(g) { return g.ctx; }
