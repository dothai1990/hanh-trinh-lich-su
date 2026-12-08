/**
 * scenes/c10/s04.js — c10s04 "Máy hơi nước" (khoảng 300 đến 200 năm trước).
 *
 * Role:      b1 a kettle on a fire (stepped lid clatter, steam needs more room) dissolves into a labelled
 *            diagram of a pumping engine: furnace, boiler, cylinder, piston, see-saw beam, mine pump (red steam
 *            pushes the piston up, blue spray pulls it down); b2 Watt's workshop: the old engine heats and cools
 *            every stroke, a separate condenser is added, a coal pile shrinks, a flywheel engine turns, the real
 *            1782 engraving, the bulb with "60 W"; b3 a brick mill with smoking chimneys, cut inside to rows of
 *            machines on belts and a growing pile of cloth, against one person at a spinning wheel; b4 the
 *            Rocket (1829) racing past a horse carriage, a railway map that grows, a train on a viaduct at
 *            sunset (it ends on its own idea); b5 "Tóm tắt" = the engine recap montage (js/core/recap.js) + the
 *            "Tiếp theo" plate (the lightning teaser lives there).
 * Inputs:    scene contract (spec §3.1); image watt (watt_engine) (the factory engraving and the Rocket engraving are NOT used: the ink-on-transparent Rocket is black on dark, so the locomotive is code-drawn)
 *            + helpers ./_lib.js. CUE_* = sentence starts from the narration mp3 lengths.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic render(g,b,t,S); adult silhouettes only in the factory (no child labour);
 *            smoke thinned with g.quality; labels y <= ~850.
 * Failure:   missing image -> engine placeholder; the rest is code-drawn.
 */
import * as L from './_lib.js';

const DUR = [16, 20, 19, 18.5, 21.5];
const CUE1 = [0.3, 4.1, 8.7];
const CUE2 = [0.3, 6.5, 8.8, 13.3, 14.6];
const CUE3 = [0.3, 4.1, 8.1, 14.4];
const CUE4 = [0.3, 7.3, 10.7];
const TAU = Math.PI * 2;
const lerp = (a, b, u) => a + (b - a) * u;

// ---------------------------------------------------------------------------------------
// shared bits
// ---------------------------------------------------------------------------------------
function sootBg(g, T, o = {}) {
  const c = g.ctx;
  const { top = '#1a1218', bot = '#4a2a1c', glowX = 960, glowY = 700, glowCol = '#ff8a3a', glowA = 0.25 } = o;
  const gr = c.createLinearGradient(0, 0, 0, 1080);
  gr.addColorStop(0, top); gr.addColorStop(1, bot);
  c.fillStyle = gr; c.fillRect(-300, -300, 2520, 1700);
  g.fx.glow(glowX, glowY, 900, glowCol, glowA);
  L.motes(g, T, { count: 40, color: '#ffb070', alpha: 0.3, y0: 200, y1: 900, seed: 's4-m' + (o.seed || ''), wind: 10 });
}

function bricks(c, x, y, w, h, base = '#8a4a34', dark = '#5a2e22', rows = 16) {
  const gr = c.createLinearGradient(x, y, x + w, y + h);
  gr.addColorStop(0, base); gr.addColorStop(1, dark);
  c.fillStyle = gr; c.fillRect(x, y, w, h);
  c.strokeStyle = 'rgba(30,12,8,0.45)'; c.lineWidth = 1.4;
  let k = 0;
  for (let yy = y + rows; yy < y + h; yy += rows, k++) {
    c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke();
    for (let xx = x + (k % 2 ? rows * 1.1 : 0); xx < x + w; xx += rows * 2.2) { c.beginPath(); c.moveTo(xx, yy - rows); c.lineTo(xx, yy); c.stroke(); }
  }
  c.strokeStyle = 'rgba(20,8,4,0.6)'; c.lineWidth = 2; c.strokeRect(x, y, w, h);
}

function flames(g, x, y, s, S, n = 3) {
  const c = g.ctx;
  for (let i = 0; i < n; i++) {
    const h = (34 + 22 * Math.abs(Math.sin(S * 7 + i * 2.1))) * s;
    c.fillStyle = ['#ff6a1a', '#ffb347', '#fff0a0'][i % 3];
    const ox = (i - (n - 1) / 2) * 16 * s;
    c.beginPath(); c.moveTo(x + ox - 15 * s, y); c.quadraticCurveTo(x + ox - 6 * s, y - h * 0.7, x + ox, y - h); c.quadraticCurveTo(x + ox + 10 * s, y - h * 0.6, x + ox + 15 * s, y); c.closePath(); c.fill();
  }
}

// ---------------------------------------------------------------------------------------
// b1: kettle and the pumping engine
// ---------------------------------------------------------------------------------------
function kettleScene(g, t, T) {
  const c = g.ctx;
  const S = g.stepped(T, 12);
  sootBg(g, T, { glowX: 700, glowY: 760, glowA: 0.4, seed: 'k' });
  // iron stove
  c.fillStyle = '#2a2024'; c.strokeStyle = '#0a0608'; c.lineWidth = 4;
  c.beginPath(); c.roundRect(380, 700, 640, 300, 20); c.fill(); c.stroke();
  c.fillStyle = '#12090a'; c.fillRect(470, 800, 460, 150);
  g.fx.glow(700, 880, 300 + 20 * Math.sin(S * 9), '#ff7a22', 0.7);
  flames(g, 700, 940, 1.8, S, 5);
  // kettle
  const bubble = g.p(t, 1.0, 2.0);
  const lidAmp = bubble * (0.4 + 0.6 * g.p(t, 1.5, 4.0));
  const clat = Math.abs(Math.sin(S * 14)) * 16 * lidAmp;
  c.save(); c.translate(700, 700);
  c.fillStyle = '#c0764a'; c.strokeStyle = '#4a2410'; c.lineWidth = 5;
  c.beginPath(); c.ellipse(0, -110, 190, 120, 0, 0, TAU); c.fill(); c.stroke();
  const hg = c.createRadialGradient(-70, -170, 20, 0, -110, 200); hg.addColorStop(0, 'rgba(255,230,190,0.55)'); hg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = hg; c.beginPath(); c.ellipse(0, -110, 190, 120, 0, 0, TAU); c.fill();
  // spout and handle
  c.fillStyle = '#c0764a'; c.beginPath(); c.moveTo(150, -120); c.quadraticCurveTo(250, -170, 280, -240); c.lineTo(250, -250); c.quadraticCurveTo(210, -180, 130, -160); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = '#2a1608'; c.lineWidth = 16; c.beginPath(); c.moveTo(-150, -190); c.quadraticCurveTo(-120, -330, 60, -300); c.stroke();
  // lid + knob jumping
  c.save(); c.translate(0, -clat); c.rotate(Math.sin(S * 11) * 0.04 * lidAmp);
  c.fillStyle = '#d98a58'; c.beginPath(); c.ellipse(0, -218, 100, 26, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#3a1c0a'; c.beginPath(); c.arc(0, -250, 14, 0, TAU); c.fill();
  c.restore();
  c.restore();
  // steam
  const steam = g.p(t, 1.4, 2.6);
  L.smoke(g, 960, 460, T, { count: 12, size: 36, rise: 170, drift: 60, color: '#f2ece4', alpha: 0.55 * steam, seed: 'k-s', period: 2.8 });
  L.smoke(g, 700, 478, T, { count: 8, size: 28, rise: 120, drift: 20, color: '#f2ece4', alpha: 0.5 * lidAmp, seed: 'k-l', period: 2.2 });
}

function expandCard(g, t, T) {
  // a droplet becomes a big puff: steam needs more room
  const k = g.p(t, CUE1[1] + 0.6, CUE1[1] + 3.0);
  if (k <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha *= Math.min(1, k * 2);
  c.fillStyle = 'rgba(10,8,14,0.7)'; c.strokeStyle = '#ffb347'; c.lineWidth = 3;
  c.beginPath(); c.roundRect(1280, 240, 520, 360, 22); c.fill(); c.stroke();
  // small blue drop
  c.fillStyle = '#6ac8f0'; c.beginPath(); c.moveTo(1380, 330); c.bezierCurveTo(1408, 366, 1410, 376, 1404, 386); c.bezierCurveTo(1396, 408, 1364, 408, 1356, 386); c.bezierCurveTo(1350, 376, 1352, 366, 1380, 330); c.closePath(); c.fill();
  c.fillStyle = '#ffe2a8'; c.font = '700 30px "Segoe UI", system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('nước', 1380, 440);
  // arrow
  c.strokeStyle = '#ffe2a8'; c.lineWidth = 6; c.beginPath(); c.moveTo(1440, 370); c.lineTo(1500, 370); c.lineTo(1488, 356); c.moveTo(1500, 370); c.lineTo(1488, 384); c.stroke();
  // big puff
  const puff = g.p(t, CUE1[1] + 1.4, CUE1[1] + 2.4, 'outBack');
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; L.blob(c, 1640 + Math.cos(a) * 36 * puff, 370 + Math.sin(a) * 26 * puff, 62 * puff, 56 * puff, '#f2ece4', 0.8); }
  L.blob(c, 1640, 370, 70 * puff, 62 * puff, '#ffffff', 0.9);
  c.fillStyle = '#ffe2a8'; c.fillText('hơi', 1640, 470);
  g.text.label('hơi cần nhiều chỗ hơn!', 1540, 540, { size: 34, color: '#fff0c6', alpha: g.p(t, CUE1[1] + 2.0, CUE1[1] + 3.0), box: true });
  c.restore();
}

/** the whole pumping-engine diagram. u = cycle 0..1 (0..0.45 steam pushes up, 0.5..0.95 spray + piston down). */
function engine(g, t, T, alpha) {
  if (alpha <= 0) return;
  const c = g.ctx;
  const cyc = 3.2;
  const S = g.stepped(T, 10);
  const u = ((S / cyc) % 1 + 1) % 1;
  const up = u < 0.45 ? g.ease.inOutSine(u / 0.45) : (u < 0.5 ? 1 : (u < 0.95 ? 1 - g.ease.inOutSine((u - 0.5) / 0.45) : 0));
  const PIV = [1030, 330], ARM = 330;
  const th = 0.14 * (up - 0.5);                                    // piston up -> left end of the beam up
  const lx = PIV[0] - ARM * Math.cos(th), lY = PIV[1] - ARM * Math.sin(th);
  const rx = PIV[0] + ARM * Math.cos(th), ry = PIV[1] + ARM * Math.sin(th);
  c.save();
  c.globalAlpha *= alpha;
  // ground & mine shaft
  const GY = 760;
  c.fillStyle = '#2a1c14'; c.fillRect(0, GY, 1920, 330);
  c.fillStyle = '#4a3020'; c.fillRect(0, GY - 6, 1920, 10);
  c.fillStyle = '#120a08'; c.fillRect(1260, GY, 220, 330);
  const water = lerp(GY + 90, GY + 205, g.p(t, CUE1[2] + 0.5, CUE1[2] + 7, 'linear'));
  const wg = c.createLinearGradient(0, water, 0, GY + 330); wg.addColorStop(0, '#3a8ac0'); wg.addColorStop(1, '#17476c');
  c.fillStyle = wg; c.fillRect(1260, water, 220, GY + 330 - water);
  c.strokeStyle = 'rgba(210,235,255,0.5)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(1270, water + 3 + Math.sin(T * 2 + i) * 2); c.lineTo(1470, water + 3 + Math.sin(T * 2 + i + 1) * 2); c.stroke(); }
  // pump rod
  c.fillStyle = '#7a5a3a'; c.fillRect(rx - 7, ry, 14, water + 30 - ry);
  c.fillStyle = '#5a5a64'; c.fillRect(rx - 24, water + 14, 48, 30);
  // output spout + stream
  c.fillStyle = '#3a3a44'; c.fillRect(1480, GY - 40, 90, 22);
  for (let i = 0; i < 7; i++) { const k = ((T * 1.2 + i / 7) % 1); c.fillStyle = '#7ac8f0'; c.globalAlpha = alpha * (1 - k) * 0.9; c.beginPath(); c.arc(1570 + k * 70, GY - 30 + k * k * 60, 6 * (1 - k * 0.4), 0, TAU); c.fill(); }
  c.globalAlpha = alpha;
  // stone pillar for the beam
  bricks(c, 990, PIV[1] + 14, 80, GY - PIV[1] - 14, '#8a7a6a', '#5a4a3e', 18);
  // furnace + boiler
  bricks(c, 150, 620, 260, GY - 620, '#8a4a34', '#5a2e22', 16);
  c.fillStyle = '#100808'; c.fillRect(200, 680, 150, 80);
  flames(g, 275, GY, 1.4, S, 4);
  g.fx.glow(275, 730, 160, '#ff7a22', 0.7 * alpha);
  const bg = c.createLinearGradient(150, 0, 410, 0); bg.addColorStop(0, '#d98a58'); bg.addColorStop(0.5, '#c0764a'); bg.addColorStop(1, '#8a4a28');
  c.fillStyle = bg; c.strokeStyle = '#3a1c0a'; c.lineWidth = 4;
  c.beginPath(); c.ellipse(280, 560, 150, 100, 0, 0, TAU); c.fill(); c.stroke();
  // pipe to the cylinder
  c.strokeStyle = '#6a6a74'; c.lineWidth = 26; c.lineCap = 'round'; c.beginPath(); c.moveTo(380, 560); c.lineTo(520, 600); c.lineTo(520, 680); c.lineTo(690, 680); c.stroke();
  c.strokeStyle = '#9a9aa4'; c.lineWidth = 12; c.beginPath(); c.moveTo(380, 560); c.lineTo(520, 600); c.lineTo(520, 680); c.lineTo(690, 680); c.stroke();
  // cylinder + piston
  const CX = 690, CW = 150, CT = 420, CB = 700;
  c.fillStyle = '#4a4a54'; c.strokeStyle = '#1a1a22'; c.lineWidth = 4; c.fillRect(CX - 10, CT, CW + 20, CB - CT); c.strokeRect(CX - 10, CT, CW + 20, CB - CT);
  const cyl = c.createLinearGradient(CX, 0, CX + CW, 0); cyl.addColorStop(0, '#2a2a34'); cyl.addColorStop(0.4, '#5a5a66'); cyl.addColorStop(1, '#2a2a34');
  c.fillStyle = cyl; c.fillRect(CX, CT + 10, CW, CB - CT - 20);
  const pY = lY + 118;                                              // piston top follows the beam end
  const pyC = Math.max(CT + 30, Math.min(CB - 60, pY + 70));
  // steam fills below the piston while it rises, spray when it falls
  const steamIn = u < 0.45;
  const spray = u >= 0.5 && u < 0.95;
  const fillC = steamIn ? 'rgba(255,90,60,0.55)' : spray ? 'rgba(90,170,255,0.45)' : 'rgba(255,120,80,0.2)';
  c.fillStyle = fillC; c.fillRect(CX, pyC + 24, CW, CB - 10 - pyC - 24);
  c.fillStyle = '#c8c8d2'; c.strokeStyle = '#2a2a34'; c.lineWidth = 3; c.fillRect(CX + 2, pyC, CW - 4, 26); c.strokeRect(CX + 2, pyC, CW - 4, 26);
  c.fillStyle = '#9a9aa4'; c.fillRect(CX + CW / 2 - 7, pY - 40, 14, pyC - pY + 40);
  // chain from the rod to the beam
  c.strokeStyle = '#2a2a30'; c.lineWidth = 4; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(CX + CW / 2, pY - 36); c.lineTo(lx, lY + 6); c.stroke(); c.setLineDash([]);
  // beam
  c.save(); c.translate(PIV[0], PIV[1]); c.rotate(th);
  c.fillStyle = '#7a4e28'; c.strokeStyle = '#2e1a0a'; c.lineWidth = 4;
  c.beginPath(); c.roundRect(-ARM - 40, -22, ARM * 2 + 80, 44, 14); c.fill(); c.stroke();
  c.fillStyle = '#e8c25a'; c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.fill();
  c.restore();
  // red steam arrows / blue spray
  if (steamIn) {
    c.strokeStyle = '#ff5a3a'; c.lineWidth = 7; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const yy = CB - 40 - ((T * 90 + i * 60) % 150) * 0.5; c.beginPath(); c.moveTo(CX + 30 + i * 45, yy + 30); c.lineTo(CX + 30 + i * 45, yy); c.lineTo(CX + 22 + i * 45, yy + 12); c.moveTo(CX + 30 + i * 45, yy); c.lineTo(CX + 38 + i * 45, yy + 12); c.stroke(); }
  } else if (spray) {
    for (let i = 0; i < 12; i++) { const k = ((S * 2 + i * 0.37) % 1); c.fillStyle = '#7ac8ff'; c.globalAlpha = alpha * (1 - k); c.beginPath(); c.arc(CX + CW + 14 + k * 20 - 70 * k, pyC + 150 + k * 40 + (i % 3) * 8, 5, 0, TAU); c.fill(); }
    c.globalAlpha = alpha;
    c.fillStyle = '#3a8ac0'; c.fillRect(CX + CW + 4, CB - 80, 36, 14);
  }
  c.restore();
  return { lx, lY, rx, ry, cyl: [CX, CT, CW, CB], PIV, GY, water, S, u, pyC };
}

// ---------------------------------------------------------------------------------------
// b2: Watt
// ---------------------------------------------------------------------------------------
function cylIcon(g, x, y, T, col, o = {}) {
  const c = g.ctx;
  const { w = 120, h = 220, pist = 0.5 } = o;
  c.save(); c.translate(x, y);
  c.fillStyle = col; c.strokeStyle = '#1a1a22'; c.lineWidth = 4; c.fillRect(-w / 2, -h / 2, w, h); c.strokeRect(-w / 2, -h / 2, w, h);
  c.fillStyle = '#c8c8d2'; c.fillRect(-w / 2 + 3, -h / 2 + pist * (h - 70), w - 6, 24); c.strokeRect(-w / 2 + 3, -h / 2 + pist * (h - 70), w - 6, 24);
  c.fillStyle = '#9a9aa4'; c.fillRect(-8, -h / 2 - 50, 16, 50 + pist * (h - 70));
  c.restore();
  void T;
}

function wattEngine(g, x, y, s, T) {
  const c = g.ctx;
  const S = g.stepped(T, 12);
  c.save(); c.translate(x, y); c.scale(s, s);
  c.lineCap = 'round';
  // frame
  bricks(c, -160, 0, 320, 40, '#8a7a6a', '#5a4a3e', 14);
  c.fillStyle = '#6a5a4a'; c.fillRect(-150, -300, 26, 300); c.fillRect(124, -300, 26, 300);
  // beam
  const th = 0.16 * Math.sin(S * 3.2);
  c.save(); c.translate(0, -300); c.rotate(th); c.fillStyle = '#7a4e28'; c.strokeStyle = '#2e1a0a'; c.lineWidth = 4; c.beginPath(); c.roundRect(-190, -16, 380, 32, 12); c.fill(); c.stroke(); c.restore();
  // cylinder on the left
  cylIcon(g, -90, -170, T, '#4a4a54', { w: 90, h: 200, pist: 0.5 - 0.5 * Math.sin(S * 3.2 + 0.4) * 0.8 });
  // flywheel on the right
  c.save(); c.translate(160, -90); c.rotate(S * 1.6);
  c.strokeStyle = '#2a2a30'; c.lineWidth = 14; c.beginPath(); c.arc(0, 0, 90, 0, TAU); c.stroke();
  c.strokeStyle = '#7a7a86'; c.lineWidth = 8; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 90, Math.sin(a) * 90); c.stroke(); }
  c.fillStyle = '#c8a24a'; c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fill();
  c.restore();
  c.restore();
}

function coalPile(g, x, y, k, col = '#15101a') {
  const c = g.ctx;
  c.save(); c.translate(x, y);
  c.fillStyle = col;
  c.beginPath(); c.moveTo(-150 * k, 0); c.quadraticCurveTo(-60 * k, -190 * k, 0, -200 * k); c.quadraticCurveTo(70 * k, -180 * k, 150 * k, 0); c.closePath(); c.fill();
  c.fillStyle = 'rgba(180,200,255,0.4)';
  const r = g.rng('coal');
  for (let i = 0; i < 18; i++) { const a = r(), b = r(); const px = (-100 + a * 200) * k, py = -b * 160 * k * (1 - Math.abs(a - 0.5)); c.beginPath(); c.arc(px, py - 4, 6 * k, 0, TAU); c.fill(); }
  c.restore();
}

function bulb(g, x, y, s, a, T) {
  if (a <= 0) return;
  const c = g.ctx;
  g.fx.glow(x, y, 300 * s * a, '#ffe08a', 0.8 * a);
  c.save(); c.translate(x, y); c.scale(s * (0.6 + 0.4 * a), s * (0.6 + 0.4 * a)); c.globalAlpha *= Math.min(1, a * 2);
  const gr = c.createRadialGradient(-20, -30, 10, 0, 0, 90); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(1, '#ffd870');
  c.fillStyle = gr; c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 4;
  c.beginPath(); c.arc(0, -30, 80, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#9a9aa4'; c.fillRect(-30, 40, 60, 56); c.fillStyle = '#6a6a74'; c.fillRect(-26, 56, 52, 6); c.fillRect(-26, 72, 52, 6);
  c.strokeStyle = '#ff9a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-16, -4); c.lineTo(-16, -22); c.arc(0, -22, 16, Math.PI, 0); c.lineTo(16, -4); c.stroke();
  c.fillStyle = '#6a3a10'; c.font = '800 38px "Segoe UI", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('60 W', 0, -62);
  c.restore();
  void T;
}

// ---------------------------------------------------------------------------------------
// b3: the mill
// ---------------------------------------------------------------------------------------
function millOutside(g, T) {
  const c = g.ctx;
  const gr = c.createLinearGradient(0, 0, 0, 800);
  gr.addColorStop(0, '#2a2236'); gr.addColorStop(0.55, '#a8605a'); gr.addColorStop(1, '#f0a86a');
  c.fillStyle = gr; c.fillRect(-300, -300, 2520, 1100);
  g.fx.glow(1450, 560, 520, '#ffb070', 0.4);
  L.clouds(g, T, { y0: 100, y1: 360, count: 6, color: '#4a3a46', alpha: 0.5, speed: 6, size: 1.4, seed: 's4-mc' });
  L.put(g, L.bake(g, 's4-mill-hills', 400, 500, (cc) => { L.ridge(cc, 's4-mh', { base: 640, amp: 110, color: '#5a3a4a', fade: '#8a5a54', freq: 0.5 }); }), L.pan(T, { ax: 10 }), 0.3);
  // the big brick mill
  const lay = g.layer('s4-mill', 960, 540, (cc0) => {
    cc0.scale(0.5, 0.5);
    const cc = cc0;
    bricks(cc, 340, 340, 1120, 460, '#9a4e36', '#5a2a20', 18);
    cc.fillStyle = '#3a2218'; cc.beginPath(); cc.moveTo(320, 340); cc.lineTo(900, 250); cc.lineTo(1480, 340); cc.closePath(); cc.fill();
    for (let row = 0; row < 4; row++) for (let col = 0; col < 11; col++) {
      const x = 380 + col * 98, y = 380 + row * 100;
      cc.fillStyle = '#ffcf7a'; cc.fillRect(x, y, 44, 64); cc.fillStyle = 'rgba(60,30,10,0.8)'; cc.fillRect(x + 21, y, 3, 64); cc.fillRect(x, y + 30, 44, 3);
    }
    for (const x of [1560, 1700, 220]) { bricks(cc, x, 120, 80, 680, '#8a4630', '#4e241a', 16); cc.fillStyle = '#1a0e0a'; cc.fillRect(x - 6, 112, 92, 16); }
    cc.fillStyle = '#2a1812'; cc.fillRect(-300, 800, 2520, 400);
    cc.fillStyle = '#3a2418'; for (let x = -100; x < 2000; x += 90) cc.fillRect(x, 800, 70, 10);
  });
  c.drawImage(lay, 0, 0, 1920, 1080);
  for (let i = 0; i < 3; i++) L.smoke(g, [260, 1600, 1740][i], 112, T + i * 1.3, { count: 14, size: 56, rise: 340, drift: 180, color: '#4a424a', alpha: 0.6, seed: 's4-sm' + i, period: 6 });
  for (let row = 0; row < 4; row++) for (let col = 0; col < 11; col++) g.fx.glow(402 + col * 98, 412 + row * 100, 46, '#ffc060', 0.1);
}

function millInside(g, t, T) {
  const c = g.ctx;
  const S = g.stepped(T, 10);
  const gr = c.createLinearGradient(0, 0, 0, 1080); gr.addColorStop(0, '#2a1a14'); gr.addColorStop(1, '#4a2e20');
  c.fillStyle = gr; c.fillRect(0, 0, 1920, 1080);
  g.fx.glow(960, 420, 900, '#ffa850', 0.3);
  const lay = g.layer('s4-hall', 960, 540, (cc0) => {
    cc0.scale(0.5, 0.5);
    const cc = cc0;
    bricks(cc, 0, 0, 1920, 760, '#7a4430', '#4a281e', 20);
    cc.fillStyle = '#2a1812'; cc.fillRect(0, 760, 1920, 320);
    cc.fillStyle = '#3a2418'; for (let x = 0; x < 1920; x += 130) cc.fillRect(x, 760, 4, 320);
    cc.fillStyle = '#ffd890'; for (let x = 120; x < 1920; x += 300) { cc.fillRect(x, 120, 150, 210); cc.fillStyle = '#3a2418'; cc.fillRect(x + 72, 120, 6, 210); cc.fillRect(x, 220, 150, 6); cc.fillStyle = '#ffd890'; }
  });
  c.drawImage(lay, 0, 0, 1920, 1080);
  // overhead shaft
  c.fillStyle = '#5a5a64'; c.fillRect(0, 400, 1920, 18);
  // big engine on the left
  wattEngineBeam(g, 160, 700, S);
  // rows of machines driven by belts (scaled up around the engine)
  c.save(); c.translate(200, 800); c.scale(1.28, 1.28); c.translate(-200, -800);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const x = 520 + i * 200;
    c.strokeStyle = 'rgba(20,12,10,0.9)'; c.lineWidth = 8;
    c.beginPath(); c.moveTo(x - 6, 418); c.lineTo(x + 18, 640); c.moveTo(x + 6, 418); c.lineTo(x + 30, 640); c.stroke();
    c.fillStyle = '#6a4630'; c.strokeStyle = '#1a0e08'; c.lineWidth = 4; c.fillRect(x - 70, 640, 170, 130); c.strokeRect(x - 70, 640, 170, 130);
    // bobbins whirling (stepped stripes)
    for (let k = 0; k < 7; k++) {
      const bx = x - 56 + k * 24, ph = (S * 6 + k) % 2;
      c.fillStyle = '#e8e0d0'; c.fillRect(bx, 570, 14, 70);
      c.fillStyle = ph < 1 ? '#c8a070' : '#e8e0d0'; c.fillRect(bx, 580 + ph * 14, 14, 10);
      c.strokeStyle = '#e8e0d0'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(bx + 7, 570); c.lineTo(bx + 7, 520); c.stroke();
    }
    // wheel on the shaft
    c.save(); c.translate(x, 409); c.rotate(S * 2); c.strokeStyle = '#2a2a30'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.moveTo(-22, 0); c.lineTo(22, 0); c.moveTo(0, -22); c.lineTo(0, 22); c.stroke(); c.restore();
    // operator
    if (i % 2 === 0) L.person(g, x + 120, 780, 190, { color: '#120c10', rim: 'rgba(255,170,90,0.85)', pose: 'hold', hat: 'cap', t: S, dir: -1 });
  }
  c.restore();
  // cloth rolls piling up at the right
  const rolls = Math.min(12, Math.floor(g.p(t, 1.0, 11.0, 'linear') * 12));
  for (let i = 0; i < rolls; i++) {
    const row = i < 5 ? 0 : i < 9 ? 1 : 2, col = i < 5 ? i : i < 9 ? i - 5 : i - 9;
    const rx = 1690 + col * 50 + row * 24, ry = 800 - row * 52;
    const a = L.pop(g, t, 1.0 + i * (10 / 12), 0.4);
    c.save(); c.translate(rx, ry); c.scale(a, a);
    const cg = c.createLinearGradient(0, -24, 0, 24); cg.addColorStop(0, '#f2eee4'); cg.addColorStop(1, '#b8a888');
    c.fillStyle = cg; c.strokeStyle = '#4a3a28'; c.lineWidth = 3; c.beginPath(); c.roundRect(-26, -24, 52, 48, 8); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(120,90,60,0.7)'; c.beginPath(); c.arc(20, 0, 10, 0, TAU); c.stroke();
    c.restore();
  }
}

function wattEngineBeam(g, x, y, S) {
  const c = g.ctx;
  c.save(); c.translate(x, y);
  bricks(c, -110, 0, 300, 70, '#8a7a6a', '#5a4a3e', 14);
  c.fillStyle = '#6a5a4a'; c.fillRect(-60, -260, 22, 260); c.fillRect(120, -260, 22, 260);
  const th = 0.14 * Math.sin(S * 3.2);
  c.save(); c.translate(40, -260); c.rotate(th); c.fillStyle = '#7a4e28'; c.strokeStyle = '#2e1a0a'; c.lineWidth = 4; c.beginPath(); c.roundRect(-190, -16, 380, 32, 12); c.fill(); c.stroke(); c.restore();
  c.save(); c.translate(250, -110); c.rotate(S * 1.6); c.strokeStyle = '#2a2a30'; c.lineWidth = 14; c.beginPath(); c.arc(0, 0, 100, 0, TAU); c.stroke();
  c.strokeStyle = '#7a7a86'; c.lineWidth = 8; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 100, Math.sin(a) * 100); c.stroke(); }
  c.restore();
  c.restore();
}

function spinningWheel(g, x, y, S) {
  const c = g.ctx;
  c.save(); c.translate(x, y);
  c.strokeStyle = '#6a4220'; c.lineWidth = 8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-80, 0); c.lineTo(-40, -90); c.moveTo(80, 0); c.lineTo(40, -90); c.moveTo(-60, -40); c.lineTo(60, -40); c.stroke();
  c.save(); c.translate(-30, -80); c.rotate(S * 2); c.strokeStyle = '#8a5a30'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 58, 0, TAU); c.stroke();
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 58, Math.sin(a) * 58); c.stroke(); }
  c.restore();
  c.restore();
}

// ---------------------------------------------------------------------------------------
// b4: rocket, rails, map, viaduct
// ---------------------------------------------------------------------------------------
function railLandscape(g, T, speed) {
  const c = g.ctx;
  const gr = c.createLinearGradient(0, 0, 0, 760);
  gr.addColorStop(0, '#5a8ac0'); gr.addColorStop(0.6, '#c8dcea'); gr.addColorStop(1, '#fbe7b8');
  c.fillStyle = gr; c.fillRect(-300, -300, 2520, 1060);
  g.fx.glow(1500, 260, 420, '#fff0c0', 0.5);
  L.clouds(g, T, { y0: 80, y1: 330, count: 6, color: '#ffffff', alpha: 0.6, speed: 14, size: 1.2, seed: 's4-rcl' });
  // scrolling hill layers
  const scrollLayer = (key, base, amp, col, fade, k) => {
    const lay = g.layer(key, 3840, 460, (cc) => { cc.translate(0, -(base - amp - 40)); L.ridge(cc, key, { base, amp, color: col, fade, freq: 0.5, jag: 5, x0: 0, x1: 3840 }); });
    const off = (T * speed * k) % 1920;
    c.drawImage(lay, -off, base - amp - 40);
    c.drawImage(lay, -off + 1920, base - amp - 40);
  };
  scrollLayer('s4-rl1', 640, 130, '#8aa8a0', '#b8cdb4', 0.1);
  scrollLayer('s4-rl2', 720, 90, '#6e9a5a', '#8fb872', 0.3);
  // ground
  const gg = c.createLinearGradient(0, 740, 0, 1080); gg.addColorStop(0, '#78a64e'); gg.addColorStop(1, '#4a6c30');
  c.fillStyle = gg; c.fillRect(-300, 740, 2520, 400);
  // a country road behind the railway: the horse carriage keeps to it (R8: never on the rails, never in front of the train)
  const rd = c.createLinearGradient(0, 752, 0, 784); rd.addColorStop(0, '#b89a6a'); rd.addColorStop(1, '#8a6e46');
  c.fillStyle = rd; c.fillRect(-300, 752, 2520, 32);
  c.fillStyle = 'rgba(90,70,40,0.45)'; c.fillRect(-300, 752, 2520, 3);
  // trees scroll with the ground
  const tl = g.layer('s4-rtrees', 1920, 200, (cc) => {
    const r = g.rng('s4-rt');
    for (let i = 0; i < 12; i++) { const x = i * 160 + r() * 60, h = 90 + r() * 60; cc.fillStyle = '#4a3220'; cc.fillRect(x - 5, 200 - h * 0.45, 10, h * 0.45); cc.fillStyle = '#3f7a3a'; cc.beginPath(); cc.arc(x, 200 - h * 0.7, h * 0.34, 0, TAU); cc.fill(); cc.fillStyle = '#58994a'; cc.beginPath(); cc.arc(x - 8, 200 - h * 0.78, h * 0.22, 0, TAU); cc.fill(); }
  });
  const off2 = (T * speed * 0.8) % 1920;
  c.drawImage(tl, -off2, 640); c.drawImage(tl, -off2 + 1920, 640);
  // rails and sleepers
  c.fillStyle = '#5a4430'; const so = (T * speed) % 90;
  for (let x = -90 - so; x < 2010; x += 90) c.fillRect(x, 842, 56, 14);
  c.fillStyle = '#6a6a74'; c.fillRect(-300, 832, 2520, 8); c.fillRect(-300, 858, 2520, 8);
}

function rocketTrain(g, x, y, s, T, moving) {
  const c = g.ctx;
  const S = g.stepped(T, 12);
  c.save(); c.translate(x, y); c.scale(s, s);
  c.lineCap = 'round'; c.lineJoin = 'round';
  // tender (behind = left)
  c.fillStyle = '#6a4a2a'; c.strokeStyle = '#1e1008'; c.lineWidth = 3;
  c.beginPath(); c.roundRect(-440, -110, 190, 80, 6); c.fill(); c.stroke();
  c.fillStyle = '#4a3220'; c.beginPath(); c.roundRect(-424, -150, 150, 50, 6); c.fill(); c.stroke();
  c.fillStyle = '#e8e0d0'; c.beginPath(); c.arc(-370, -168, 22, 0, TAU); c.fill(); c.stroke();
  for (const wx of [-410, -300]) { c.fillStyle = '#d8a028'; c.beginPath(); c.arc(wx, -22, 34, 0, TAU); c.fill(); c.stroke(); c.save(); c.translate(wx, -22); c.rotate(moving ? S * 4 : 0); c.strokeStyle = '#3a2410'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i * Math.PI / 2) * 32, Math.sin(i * Math.PI / 2) * 32); c.stroke(); } c.restore(); }
  c.strokeStyle = '#2a2a30'; c.lineWidth = 6; c.beginPath(); c.moveTo(-250, -62); c.lineTo(-210, -62); c.stroke();
  // boiler
  const bg = c.createLinearGradient(0, -170, 0, -60); bg.addColorStop(0, '#fff2a8'); bg.addColorStop(0.5, '#f2c43a'); bg.addColorStop(1, '#a87a10');
  c.fillStyle = bg; c.strokeStyle = '#3a2808'; c.lineWidth = 4;
  c.beginPath(); c.roundRect(-210, -170, 360, 100, 40); c.fill(); c.stroke();
  c.fillStyle = '#e8e0d0'; c.fillRect(-224, -190, 110, 130); c.strokeRect(-224, -190, 110, 130);
  c.fillStyle = '#2a1a10'; c.fillRect(-196, -150, 28, 50);
  // chimney
  c.fillStyle = '#1a1a20'; c.beginPath(); c.moveTo(100, -170); c.lineTo(94, -300); c.lineTo(140, -300); c.lineTo(134, -170); c.closePath(); c.fill(); c.fillRect(86, -312, 62, 16);
  // inclined cylinder + rod
  const ang = S * 4;
  const wx = 70, wy = -50, cr = 18;
  c.strokeStyle = '#3a3a44'; c.lineWidth = 16; c.beginPath(); c.moveTo(-60, -110); c.lineTo(-10, -60); c.stroke();
  c.strokeStyle = '#8a8a96'; c.lineWidth = 7; c.beginPath(); c.moveTo(-10, -60); c.lineTo(wx + Math.cos(moving ? ang : 0) * cr, wy + Math.sin(moving ? ang : 0) * cr); c.stroke();
  // big drive wheel
  c.fillStyle = '#d8a028'; c.beginPath(); c.arc(wx, wy, 70, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#7a5a10'; c.beginPath(); c.arc(wx, wy, 58, 0, TAU); c.stroke();
  c.save(); c.translate(wx, wy); c.rotate(moving ? ang : 0); c.strokeStyle = '#3a2410'; c.lineWidth = 5; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 66, Math.sin(a) * 66); c.stroke(); } c.restore();
  c.fillStyle = '#2a2a30'; c.beginPath(); c.arc(wx + Math.cos(moving ? ang : 0) * cr, wy + Math.sin(moving ? ang : 0) * cr, 6, 0, TAU); c.fill();
  c.restore();
  void T;
}

function horseCart(g, x, y, T) {
  const S = g.stepped(T, 10);
  L.horse(g, x + 150, y, 210, { color: '#1c1410', gait: S * 0.9, t: S });
  const c = g.ctx;
  c.save(); c.translate(x - 100, y);
  c.fillStyle = '#4a3220'; c.strokeStyle = 'rgba(255,210,150,0.5)'; c.lineWidth = 3; c.beginPath(); c.roundRect(-70, -110, 190, 60, 6); c.fill(); c.stroke();
  c.strokeStyle = '#1a1210'; c.lineWidth = 6; c.beginPath(); c.moveTo(120, -80); c.lineTo(200, -70); c.stroke();
  for (const wx of [-30, 80]) { c.strokeStyle = '#2a1a10'; c.lineWidth = 7; c.beginPath(); c.arc(wx, -34, 34, 0, TAU); c.stroke(); c.save(); c.translate(wx, -34); c.rotate(S * 3); c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i * Math.PI / 4) * 34, Math.sin(i * Math.PI / 4) * 34); c.moveTo(0, 0); c.lineTo(-Math.cos(i * Math.PI / 4) * 34, -Math.sin(i * Math.PI / 4) * 34); c.stroke(); } c.restore(); }
  L.person(g, 20, -60, 110, { color: '#1a1214', rim: 'rgba(255,210,150,0.7)', hat: 'cap', pose: 'hold', t: S });
  c.restore();
}

const TOWNS = [[300, 700], [600, 450], [980, 640], [1380, 420], [1620, 760], [760, 820], [1180, 300]];
const LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [3, 6]];

function railMap(g, t, T) {
  const c = g.ctx;
  c.drawImage(g.layer('s4-rmap', 960, 540, (cc) => {
    cc.scale(0.5, 0.5);
    L.parchment(cc, 0, 0, 1920, 1080, { seed: 's4-rmap', base: '#ecd8a8', edge: '#a8773f', stains: 16 });
    cc.strokeStyle = 'rgba(70,110,120,0.5)'; cc.lineWidth = 14; cc.beginPath(); cc.moveTo(0, 300); cc.bezierCurveTo(500, 200, 800, 420, 1200, 360); cc.bezierCurveTo(1500, 320, 1700, 120, 1920, 160); cc.stroke();
    cc.strokeStyle = 'rgba(150,120,70,0.5)'; cc.lineWidth = 3; cc.setLineDash([10, 8]);
    for (let i = 0; i < TOWNS.length; i++) for (let j = i + 1; j < TOWNS.length; j++) if ((i + j) % 3 === 0) { cc.beginPath(); cc.moveTo(TOWNS[i][0], TOWNS[i][1]); cc.lineTo(TOWNS[j][0], TOWNS[j][1]); cc.stroke(); }
    cc.setLineDash([]);
  }), 0, 0, 1920, 1080);
  // towns
  TOWNS.forEach(([x, y], i) => { const a = L.pop(g, t, 0.2 + i * 0.2, 0.4); c.save(); c.translate(x, y); c.scale(a, a); c.fillStyle = '#7a3b1f'; c.strokeStyle = '#2e1a0a'; c.lineWidth = 3; c.fillRect(-16, -16, 32, 24); c.strokeRect(-16, -16, 32, 24); c.beginPath(); c.moveTo(-20, -16); c.lineTo(0, -34); c.lineTo(20, -16); c.closePath(); c.fill(); c.stroke(); c.restore(); });
  // rail lines grow one after another
  LINES.forEach(([a, b2], i) => {
    const pa = TOWNS[a], pb = TOWNS[b2];
    const k = g.p(t, 1.0 + i * 0.75, 2.3 + i * 0.75, 'inOutSine');
    if (k <= 0) return;
    const x = lerp(pa[0], pb[0], k), y = lerp(pa[1], pb[1], k);
    c.save(); c.lineCap = 'round';
    c.strokeStyle = '#3a2a20'; c.lineWidth = 9; c.beginPath(); c.moveTo(pa[0], pa[1]); c.lineTo(x, y); c.stroke();
    c.strokeStyle = '#f2e8d0'; c.lineWidth = 3; c.setLineDash([12, 12]); c.beginPath(); c.moveTo(pa[0], pa[1]); c.lineTo(x, y); c.stroke(); c.setLineDash([]);
    c.restore();
    if (k < 1) { g.fx.glow(x, y, 34, '#ffcf6a', 0.9); }
  });
  // little trains running along finished lines
  LINES.forEach(([a, b2], i) => {
    const done = g.p(t, 1.0 + i * 0.75, 2.3 + i * 0.75);
    if (done < 1) return;
    const u = ((T * 0.18 + i * 0.31) % 2);
    const uu = u < 1 ? u : 2 - u;
    const x = lerp(TOWNS[a][0], TOWNS[b2][0], uu), y = lerp(TOWNS[a][1], TOWNS[b2][1], uu);
    c.save(); c.translate(x, y - 12); c.fillStyle = '#2a2a30'; c.fillRect(-20, -10, 40, 18); c.fillRect(8, -22, 8, 14); c.restore();
    L.blob(c, x - 18, y - 36 - 6 * Math.sin(T * 4 + i), 14, 12, '#f2ece4', 0.7);
  });
}

function viaduct(g, t, T) {
  const c = g.ctx;
  const gr = c.createLinearGradient(0, 0, 0, 800);
  gr.addColorStop(0, '#3a3a7a'); gr.addColorStop(0.5, '#e0805a'); gr.addColorStop(1, '#fbd08a');
  c.fillStyle = gr; c.fillRect(-300, -300, 2520, 1100);
  c.fillStyle = '#1a2a1a'; c.fillRect(-300, 780, 2520, 400);
  g.fx.glow(1400, 640, 520, '#ffb070', 0.5);
  g.fx.glow(1400, 640, 90, '#fff0c0', 0.9);
  L.clouds(g, T, { y0: 120, y1: 420, count: 6, color: '#ff9a7a', alpha: 0.4, speed: 8, size: 1.3, seed: 's4-vcl' });
  c.drawImage(g.layer('s4-via', 960, 540, (cc) => {
    cc.scale(0.5, 0.5);
    L.ridge(cc, 's4-vh1', { base: 700, amp: 110, color: '#6a4a6a', fade: '#8a5a62', freq: 0.5 });
    cc.fillStyle = '#2a2230'; cc.fillRect(0, 880, 1920, 200);
    // valley floor + stone arches
    const gv = cc.createLinearGradient(0, 700, 0, 1080); gv.addColorStop(0, '#4a5a3a'); gv.addColorStop(1, '#1a2a1a'); cc.fillStyle = gv; cc.fillRect(0, 760, 1920, 320);
    for (let i = 0; i < 6; i++) {
      const x = 180 + i * 300;
      bricks(cc, x, 560, 300, 330, '#a86a4a', '#6a3a2a', 20);
    }
    cc.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 6; i++) { const x = 180 + i * 300; cc.beginPath(); cc.moveTo(x + 40, 890); cc.lineTo(x + 40, 760); cc.quadraticCurveTo(x + 150, 640, x + 260, 760); cc.lineTo(x + 260, 890); cc.closePath(); cc.fill(); }
    cc.globalCompositeOperation = 'source-over';
    cc.fillStyle = '#3a2a24'; cc.fillRect(160, 540, 1840, 26);
    cc.fillStyle = '#6a6a74'; cc.fillRect(160, 536, 1840, 6);
  }), 0, 0, 1920, 1080);
  // the train crossing (silhouette) with smoke
  const k = g.p(t, 0.0, 4.2, 'outCubic');                          // the train slows down and stays on the viaduct (its end frame)
  const x = lerp(-400, 1560, k);
  c.save(); c.translate(x, 540);
  c.fillStyle = '#150e12';
  c.fillRect(-300, -60, 200, 52); c.fillRect(-90, -62, 150, 54); c.fillRect(-10, -120, 40, 62); c.fillRect(30, -98, 10, 42);
  c.fillRect(-300, -92, 20, 36);
  c.beginPath(); c.arc(-250, 0, 18, 0, TAU); c.arc(-190, 0, 18, 0, TAU); c.arc(-20, 0, 24, 0, TAU); c.arc(30, 0, 24, 0, TAU); c.fill();
  c.restore();
  L.smoke(g, x + 22, 420, T, { count: 10, size: 40, rise: 40, drift: -260, color: '#3a2a30', alpha: 0.6, seed: 's4-vs', period: 2.4 });
  L.motes(g, T, { count: 30, color: '#ffd0a0', alpha: 0.35, seed: 's4-vm', y0: 200, y1: 700 });
}

// ---------------------------------------------------------------------------------------
// scene
// ---------------------------------------------------------------------------------------
export default {
  id: 'c10s04',
  images: { watt: 'c10/watt_engine' },
  ambient: { name: 'fire', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 16, hint: 'Xem nắp ấm nhảy, hơi đẩy mạnh', hotspot: { x: 1300, y: 480 },
      sfx: [{ at: 0.4, name: 'fire', opts: { dur: 6, vol: 0.3 } }, { at: 1.6, name: 'pop', opts: { vol: 0.35 } }, { at: 2.2, name: 'pop', opts: { vol: 0.35 } }, { at: 2.8, name: 'pop', opts: { vol: 0.35 } }, { at: 4.4, name: 'whoosh', opts: { vol: 0.35 } }, { at: 9.0, name: 'thud', opts: { size: 'small', vol: 0.3 } }, { at: 10.6, name: 'thud', opts: { size: 'small', vol: 0.3 } }, { at: 12.2, name: 'thud', opts: { size: 'small', vol: 0.3 } }, { at: 13.8, name: 'thud', opts: { size: 'small', vol: 0.3 } }] },
    { id: 'b2', duration: 20, hint: 'Xem ông Watt làm máy tốt hơn', hotspot: { x: 400, y: 800 },
      sfx: [{ at: 6.8, name: 'chime', opts: { vol: 0.35 } }, { at: 9.0, name: 'pop', opts: { vol: 0.4 } }, { at: 10.0, name: 'hum', opts: { dur: 4, vol: 0.3, pitch: 0.7 } }, { at: 13.8, name: 'sparkle', opts: { vol: 0.4 } }, { at: 14.0, name: 'chime', opts: { vol: 0.4, pitch: 1.4 } }] },
    { id: 'b3', duration: 19, hint: 'Xem máy dệt trong nhà máy lớn', hotspot: { x: 300, y: 250 },
      sfx: [{ at: 0.4, name: 'hum', opts: { dur: 5, vol: 0.3 } }, { at: 4.3, name: 'whoosh', opts: { vol: 0.35 } }, { at: 4.6, name: 'hum', opts: { dur: 10, vol: 0.3 } }, { at: 5.5, name: 'thud', opts: { size: 'small', vol: 0.2 } }, { at: 6.5, name: 'thud', opts: { size: 'small', vol: 0.2 } }, { at: 7.5, name: 'thud', opts: { size: 'small', vol: 0.2 } }, { at: 14.6, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem đầu máy Rocket thi chạy', hotspot: { x: 700, y: 800 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.4 } }, { at: 4.0, name: 'chime', opts: { vol: 0.35, pitch: 2.0 } }, { at: 11.0, name: 'whoosh', opts: { vol: 0.25 } }, { at: 15.0, name: 'whoosh', opts: { vol: 0.3 } }, { at: 15.2, name: 'rumble', opts: { dur: 3, vol: 0.3, pitch: 0.7 } }]
        .concat([1.0, 1.6, 2.2, 2.8, 3.4, 4.0, 4.6, 5.2, 5.8, 6.4].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.18 } }))) },
    { id: 'b5', duration: DUR[4], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 300 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(4, DUR[4]) },
  ],

  render(g, b, t) {
    const ctx = g.ctx;
    const T = g.time;

    // ---------------- intro ----------------
    if (b < 0) {
      kettleScene(g, 3 + t * 0.0, T);
      g.text.era('Máy hơi nước', g.p(t, 0.3, 1.5), { sub: 'khoảng 300 đến 200 năm trước' });
      return;
    }

    // ---------------- b1: kettle -> engine ----------------
    if (b === 0) {
      const toEng = g.p(t, CUE1[2] - 1.6, CUE1[2] - 0.6, 'linear');
      kettleScene(g, t, T);
      expandCard(g, t, T);
      L.wipe(g, g.ease.inOutCubic(toEng), () => {
        sootBg(g, T, { glowX: 300, glowY: 700, glowA: 0.3, top: '#14101a', bot: '#2a1a16', seed: 'e' });
        const e = engine(g, t, T, 1);
        const la = (t0) => g.p(t, t0, t0 + 0.7);
        g.text.label('lò lửa', 280, 860, { size: 34, color: '#ffe2a8', alpha: la(CUE1[2] + 0.4), box: true, line: { x: 280, y: 740 } });
        g.text.label('nồi hơi', 150, 410, { size: 34, color: '#ffe2a8', alpha: la(CUE1[2] + 1.2), box: true, line: { x: 230, y: 500 } });
        g.text.label('xi-lanh', 560, 190, { size: 34, color: '#ffe2a8', alpha: la(CUE1[2] + 2.0), box: true, line: { x: 700, y: 300 } });
        g.text.label('pít-tông', 940, 560, { size: 34, color: '#ffe2a8', alpha: la(CUE1[2] + 2.8), box: true, line: { x: 800, y: e.pyC + 12 } });
        g.text.label('cần bập bênh', 1200, 200, { size: 34, color: '#ffe2a8', alpha: la(CUE1[2] + 3.6), box: true, line: { x: 1150, y: 320 } });
        g.text.label('bơm nước ra khỏi hầm mỏ', 1360, 840, { size: 32, color: '#cfeaff', alpha: la(CUE1[2] + 4.8), box: true, line: { x: 1360, y: e.GY + 60 } });
        L.chip(g, e.u < 0.5 ? 'hơi đẩy lên' : 'nước lạnh kéo xuống', 520, 640, { size: 30, border: e.u < 0.5 ? '#ff7a5a' : '#7ac8ff', alpha: la(CUE1[2] + 1.0) });
      }, { rim: '#ffb070' });
      g.text.era('Ấm nước sôi', g.p(t, 0.2, 1) * (1 - g.p(t, 3.4, 4.2)), { sub: 'nắp ấm nhảy lách cách' });
      return;
    }

    // ---------------- b2: Watt ----------------
    if (b === 1) {
      const S = g.stepped(T, 8);
      sootBg(g, T, { top: '#1a1420', bot: '#3a2418', glowX: 960, glowY: 600, glowA: 0.3, seed: 'w' });
      // wall engraving
      L.frame(g, 'watt', 1650, 300, 300, g.p(t, CUE2[2] + 0.2, CUE2[2] + 1.2), { caption: 'bản vẽ máy của Watt, năm 1782', tilt: 0.02, maxH: 380, captionSize: 22 });
      // desk + Watt
      ctx.fillStyle = '#4a2e1a'; ctx.fillRect(40, 800, 560, 26); ctx.fillRect(70, 826, 20, 150); ctx.fillRect(540, 826, 20, 150);
      g.fx.glow(300, 700, 280, '#ffd890', 0.35);
      L.person(g, 180, 800, 330, { color: '#0f0a0e', rim: 'rgba(255,200,130,0.9)', pose: t > CUE2[2] ? 'point' : 'hold', pt: 0.4, hat: 'none', robe: false, t: S, dir: 1, tunic: '#4a3a5a' });
      ctx.fillStyle = '#e8dcc0'; ctx.fillRect(330, 780, 190, 22);
      // the old engine: hot / cold every stroke
      const stroke = Math.floor(T / 1.5) % 2;
      const heat = 0.5 + 0.5 * Math.sin(T * 2.1 * Math.PI / 1.5);
      const hotCol = `rgb(${Math.round(lerp(70, 220, heat))},${Math.round(lerp(70, 70, heat))},${Math.round(lerp(84, 60, heat))})`;
      const cold = t > CUE2[1];
      const phase = g.p(t, CUE2[1], CUE2[1] + 1.4);
      cylIcon(g, 840, 470, T, cold ? '#4a4a54' : hotCol, { pist: 0.5 - 0.35 * Math.sin(S * 2.1) });
      if (!cold) g.fx.glow(840, 470, 200 * heat + 80, '#ff4a2a', 0.6 * heat);
      if (!cold) {
        L.chip(g, stroke ? 'lạnh đi…' : 'nóng lên…', 840, 290, { size: 32, border: stroke ? '#7ac8ff' : '#ff7a5a', alpha: g.p(t, 1.0, 2.0) });
        g.text.label('mỗi nhịp lại nóng rồi lạnh: hao nhiệt!', 840, 720, { size: 34, color: '#ffb0a0', alpha: g.p(t, 3.0, 4.0), box: true });
      }
      // the separate condenser appears
      if (phase > 0) {
        const cx = lerp(1180, 1080, g.ease.outCubic(phase));
        ctx.strokeStyle = '#8a8a96'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(900, 520); ctx.lineTo(980, 520); ctx.lineTo(cx - 60, 560); ctx.stroke();
        cylIcon(g, cx, 580, T, '#3a6a9a', { w: 120, h: 150, pist: 0.9 });
        g.fx.glow(cx, 580, 160 * phase, '#7ac8ff', 0.5 * phase);
        g.text.label('bình ngưng riêng', cx, 450, { size: 36, color: '#cfeaff', alpha: phase, box: true, line: { x: cx, y: 500 } });
      }
      // coal piles: old (big) -> new (small)
      const cp = g.p(t, CUE2[2], CUE2[2] + 2.4);
      if (cp > 0) {
        const kk = lerp(0.85, 0.3, g.ease.inOutCubic(g.p(t, CUE2[2] + 0.6, CUE2[2] + 2.8)));
        coalPile(g, 700, 940, kk);
        L.chip(g, 'ít than hơn nhiều', 700, 740, { size: 32, icon: '⚫', alpha: g.p(t, CUE2[2] + 2.2, CUE2[2] + 3.2), border: '#ffe2a8' });
        // flywheel engine turns on the right
        ctx.save(); ctx.globalAlpha *= cp; wattEngine(g, 1400, 960, 0.9, T); ctx.restore();
        g.text.label('quay được bánh xe', 1400, 600, { size: 34, color: '#ffe2a8', alpha: g.p(t, CUE2[2] + 2.8, CUE2[2] + 3.8), box: true });
      }
      // the bulb
      const bk = g.p(t, CUE2[4] - 0.4, CUE2[4] + 0.8, 'outBack');
      if (bk > 0) {
        bulb(g, 1230, 250, 1.0, bk, T);
        L.chip(g, 'W = Watt', 1230, 400, { size: 38, alpha: g.p(t, CUE2[4] + 0.6, CUE2[4] + 1.6), border: '#ffd76a' });
        g.text.label('đọc là oát — tên ông James Watt!', 1230, 110, { size: 36, color: '#fff0c6', alpha: g.p(t, CUE2[4] + 1.4, CUE2[4] + 2.4), box: true });
      }
      g.text.era('James Watt', g.p(t, 0.2, 1) * (1 - g.p(t, 4.6, 5.4)), { sub: 'không phát minh ra máy hơi nước, nhưng làm nó tốt hơn' });
      return;
    }

    // ---------------- b3: factory ----------------
    if (b === 2) {
      const inside = g.p(t, CUE3[1] - 0.5, CUE3[1] + 0.5, 'linear');
      millOutside(g, T);
      L.wipe(g, g.ease.inOutCubic(inside), () => {
        millInside(g, t - CUE3[1], T);
        const sp = g.p(t, CUE3[2], CUE3[2] + 1.0);
        if (sp > 0) {
          ctx.save(); ctx.globalAlpha *= sp;
          ctx.fillStyle = 'rgba(14,10,14,0.82)'; ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(120, 150, 760, 250, 20); ctx.fill(); ctx.stroke();
          ctx.restore();
          ctx.save(); ctx.translate(160, 190); ctx.globalAlpha *= sp;
          spinningWheel(g, 130, 190, g.stepped(T, 8));
          L.person(g, 260, 190, 150, { color: '#120c10', rim: 'rgba(255,200,130,0.9)', pose: 'work', pt: g.stepped(T, 8) * 0.8, hat: 'cap', robe: true, t: T, dir: -1 });
          ctx.fillStyle = '#e8e0d0'; ctx.beginPath(); ctx.roundRect(330, 150, 44, 36, 6); ctx.fill();
          ctx.restore();
          g.text.label('bằng tay: một cuộn nhỏ', 500, 435, { size: 32, color: '#ffe2a8', alpha: sp, box: true });
          g.text.label('bằng máy: cuộn vải chất cao dần!', 1560, 690, { size: 32, color: '#fff0c6', alpha: g.p(t, CUE3[2] + 1.0, CUE3[2] + 2.0), box: true });
        }
        const rev = g.p(t, CUE3[3], CUE3[3] + 1.2);
        if (rev > 0) {
          g.text.label('Cách mạng công nghiệp', 1400, 130, { size: 62, color: '#ffe08a', alpha: rev, box: true });
          g.text.label('bắt đầu ở nước Anh', 1400, 205, { size: 38, color: '#fff0c6', alpha: g.p(t, CUE3[3] + 0.6, CUE3[3] + 1.6) });
        }
      }, { rim: '#ffb070' });
      if (inside < 0.5) g.text.era('Nhà máy', g.p(t, 0.2, 1), { sub: 'ống khói nhả khói, máy chạy ầm ầm' });
      return;
    }

    // ---------------- b4: the Rocket ----------------
    {
      const toMap = g.p(t, CUE4[2] - 0.5, CUE4[2] + 0.3, 'linear');
      const toVia = g.p(t, 14.2, 15.0, 'linear');
      const run = () => {
        railLandscape(g, T, 520);
        // horse carriage keeps to the back road, left of the locomotive, and falls behind (small, no overlap with the train)
        const cart = lerp(640, 130, g.p(t, 0.3, 8.5, 'linear'));
        const CK = 0.6, CY = 782;
        L.shadow(g, cart + 40, CY + 2, 230, 0.3);
        ctx.save(); ctx.translate(cart, CY); ctx.scale(CK, CK);
        horseCart(g, 0, 0, T);
        ctx.restore();
        const sh = 1.8 * Math.sin(T * 40);
        rocketTrain(g, 1260, 842 + sh * 0.2, 1.05, T, true);
        L.smoke(g, 1260 + 118 * 1.05 - 6, 842 - 312 * 1.05, T, { count: 14, size: 40, rise: 120, drift: -180, color: '#e8e0d8', alpha: 0.7, seed: 's4-rk', period: 3 });
        const sc = g.p(t, CUE4[1], CUE4[1] + 0.9);
        if (sc > 0) { g.text.label('gần 50 km/giờ', 1260, 330, { size: 56, color: '#fff0c6', alpha: sc, box: true }); g.text.label('nhanh hơn xe ngựa!', 1260, 410, { size: 36, color: '#ffe2a8', alpha: g.p(t, CUE4[1] + 0.8, CUE4[1] + 1.8), box: true }); }
        L.chip(g, 'Rocket · năm 1829', 960, 150, { size: 40, alpha: g.p(t, 0.3, 1.3) * (1 - g.p(t, 6, 7)), border: '#ffd76a' });
      };
      run();
      L.wipe(g, g.ease.inOutCubic(toMap), () => {
        railMap(g, t - CUE4[2], T);
        g.text.label('đường ray lan ra nối các thành phố', 960, 140, { size: 44, color: '#4a2a10', alpha: g.p(t, CUE4[2] + 0.4, CUE4[2] + 1.4), box: false, shadow: false });
        L.chip(g, 'vài ngày  →  vài giờ', 960, 900 - 90, { size: 44, border: '#7a3b1f', alpha: g.p(t, CUE4[2] + 3.4, CUE4[2] + 4.4) });
      }, { rim: '#ffd9a0' });
      L.wipe(g, g.ease.inOutCubic(toVia), () => viaduct(g, t - 14.2, T), { rim: '#ffb070' });
      g.text.era('Đầu máy Rocket', g.p(t, 0.2, 1) * (1 - g.p(t, 4.6, 5.4)), { sub: 'cuộc đua nổi tiếng năm 1829' });
    }
  },
};
