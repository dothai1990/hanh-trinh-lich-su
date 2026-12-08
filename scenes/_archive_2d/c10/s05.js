/**
 * scenes/c10/s05.js — c10s05 "Điện" (khoảng 270 đến 150 năm trước).
 *
 * Role:      b1 a violet storm with gentle lightning, then a balloon rubbed on hair makes a tiny spark;
 *            b2 "người ta kể rằng" Franklin's kite (hedged) with a big red do-not-try safety card, then a
 *            house with a lightning rod that leads the bolt safely into the ground; b3 Volta's pile stacked
 *            piece by piece (kẽm, đồng, vải tẩm nước muối), wires, a twitching needle, current as flowing
 *            lights, modern batteries (V = vôn); b4 inventors, a bulb that flickers and fails twice before it
 *            glows steadily, a street that lights up window by window, candidate filaments (tre, chỉ…);
 *            b5 two rooms with a telephone (a voice zig-zags along the wire), wires spreading over a city,
 *            a night globe full of lights (it ends on its own idea); b6 "Tóm tắt" = the engine recap montage
 *            (js/core/recap.js) + the "Tiếp theo" plate (the flying teaser lives there).
 * Inputs:    scene contract (spec §3.1); images pile (volta_pile), bulbphoto (edison_bulb), phone
 *            (bell_telephone) + helpers ./_lib.js. CUE_* = sentence starts from the narration mp3 lengths.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic render(g,b,t,S); lightning flashes are soft (alpha <= 0.3) and never faster
 *            than ~1 per second (photosensitivity); the do-not-try warning is always shown with Franklin;
 *            labels y <= ~850; particles thinned with g.quality.
 * Failure:   missing image -> engine placeholder; the rest is code-drawn.
 */
import * as L from './_lib.js';

const DUR = [17, 22, 22, 24, 20.5, 21];
const CUE1 = [0.3, 4.1, 9.8, 14.5];
const CUE2 = [0.3, 8.3, 10.0, 14.8];
const CUE3 = [0.3, 7.2, 9.7, 13.9, 19.7];
const CUE4 = [0.3, 6.1, 8.6, 15.9, 17.4];
const CUE5 = [0.3, 8.1, 11.4, 14.6];                  // 4 sentences (the old 5th, the flying teaser, now lives in the recap)
const TAU = Math.PI * 2;
const lerp = (a, b, u) => a + (b - a) * u;
const FONT = '"Segoe UI", system-ui, sans-serif';

// ---------------------------------------------------------------------------------------
// storm
// ---------------------------------------------------------------------------------------
function stormBg(g, T, o = {}) {
  const c = g.ctx;
  const { dark = 1 } = o;
  const gr = c.createLinearGradient(0, 0, 0, 800);
  gr.addColorStop(0, '#0d0820'); gr.addColorStop(0.5, '#2a1a4a'); gr.addColorStop(1, '#5a4a8a');
  c.fillStyle = gr; c.fillRect(-300, -300, 2520, 1200);
  L.clouds(g, T, { y0: 40, y1: 340, count: 9, color: '#3a2a62', alpha: 0.7 * dark, speed: 10, size: 1.8, seed: 's5-c1' });
  L.clouds(g, T * 1.3, { y0: 120, y1: 420, count: 7, color: '#1a1236', alpha: 0.7 * dark, speed: 16, size: 1.5, seed: 's5-c2' });
}

function landscape(g, T, o = {}) {
  const c = g.ctx;
  const cam = L.pan(T, { ax: 8, ay: 2 });
  L.put(g, L.bake(g, 's5-land', 560, 520, (cc) => {
    L.ridge(cc, 's5-h1', { base: 700, amp: 120, color: '#241a3a', fade: '#1a1228', freq: 0.5, jag: 4 });
    L.ridge(cc, 's5-h2', { base: 800, amp: 80, color: '#160f26', fade: '#0e0a1a', freq: 0.8 });
    // a small farm house and trees
    cc.fillStyle = '#0d0818';
    cc.fillRect(1300, 730, 120, 70); cc.beginPath(); cc.moveTo(1285, 730); cc.lineTo(1360, 680); cc.lineTo(1435, 730); cc.closePath(); cc.fill();
    for (const [x, h] of [[400, 130], [470, 100], [1700, 150], [1790, 110]]) { cc.beginPath(); cc.moveTo(x - 36, 800); cc.lineTo(x, 800 - h); cc.lineTo(x + 36, 800); cc.closePath(); cc.fill(); }
  }), cam, 0.5);
  const lay = g.layer('s5-ground', 1920, 300, (cc) => { const gg = cc.createLinearGradient(0, 0, 0, 300); gg.addColorStop(0, '#120c20'); gg.addColorStop(1, '#07040e'); cc.fillStyle = gg; cc.fillRect(0, 0, 1920, 300); });
  c.drawImage(lay, 0, 800);
  if (o.rain !== false) g.fx.fall({ seed: 's5-rain', count: 110, t: T, kind: 'rain', alpha: 0.35, wind: -120 });
}

const BOLTS1 = [
  { t: 0.9, x0: 700, y0: 150, x1: 640, y1: 790, seed: 'b1a' },
  { t: 2.4, x0: 1150, y0: 120, x1: 1210, y1: 760, seed: 'b1b' },
  { t: 3.8, x0: 420, y0: 160, x1: 520, y1: 790, seed: 'b1c' },
  { t: 5.8, x0: 1500, y0: 140, x1: 1420, y1: 780, seed: 'b1d' },
  { t: 7.6, x0: 900, y0: 130, x1: 860, y1: 800, seed: 'b1e' },
];

/** soft decaying value of a flash event at t (0..1). */
const flashK = (t, t0, d = 0.5) => (t >= t0 && t <= t0 + d ? Math.pow(1 - (t - t0) / d, 2) : 0);

function bolts(g, t, list, alphaScale = 1) {
  let k = 0;
  for (const e of list) {
    const f = flashK(t, e.t);
    if (f > 0) { L.bolt(g, e.x0, e.y0, e.x1, e.y1, e.seed, { alpha: f * alphaScale, width: 6 }); k = Math.max(k, f); }
  }
  if (k > 0) { g.fx.glow(960, 200, 1000, '#bda8ff', 0.28 * k); g.fx.flash(0.14 * k, '#d9ccff'); }
  return k;
}

// ---------------------------------------------------------------------------------------
// b1 close-up: balloon + hair
// ---------------------------------------------------------------------------------------
function balloonHair(g, t, T) {
  const c = g.ctx;
  const gr = c.createLinearGradient(0, 0, 0, 1080); gr.addColorStop(0, '#2a2038'); gr.addColorStop(1, '#4a3a58');
  c.fillStyle = gr; c.fillRect(0, 0, 1920, 1080);
  g.fx.glow(700, 500, 700, '#ffd0a0', 0.28);
  const S = g.stepped(T, 12);
  const rise = g.p(t, 0.8, 3.8, 'inOutSine');
  // head (profile, facing right)
  c.save(); c.translate(620, 620);
  c.fillStyle = '#120c14'; c.strokeStyle = 'rgba(255,210,150,0.8)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-60, 300); c.quadraticCurveTo(-90, 120, -100, 40); c.quadraticCurveTo(-120, -120, -20, -190); c.quadraticCurveTo(100, -230, 160, -140); c.quadraticCurveTo(190, -80, 180, -30); c.lineTo(214, 0); c.lineTo(180, 30); c.quadraticCurveTo(196, 60, 168, 90); c.quadraticCurveTo(150, 130, 120, 140); c.quadraticCurveTo(100, 250, 130, 300); c.closePath(); c.fill(); c.stroke();
  c.restore();
  // hair strands rising (static electricity)
  const n = Math.round(48 * (g.quality ?? 1)) + 8;
  c.save(); c.translate(620, 620); c.strokeStyle = '#120c14'; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u = i / n, ang = -Math.PI + u * 1.9 + Math.PI * 0.18;
    const bx = Math.cos(ang) * 130 + 20, by = -150 + Math.sin(ang) * 40;
    const len = 60 + 100 * rise + 20 * Math.sin(i * 1.7 + S * 3);
    const lean = (u - 0.5) * 120 * rise + Math.sin(S * 6 + i) * 6 * rise;
    c.lineWidth = 3.2;
    c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + lean * 0.5, by - len * 0.5, bx + lean, by - len - (1 - rise) * -30); c.stroke();
  }
  c.restore();
  // the balloon, rubbed back and forth, then held near the hair
  const near = g.p(t, 2.6, 4.4, 'inOutSine');
  const rub = (1 - near) * 40 * Math.sin(T * 9) * g.p(t, 0.6, 1.0);
  const bx = lerp(900, 880, near) + rub * 0.4, by = lerp(430, 380, near);
  c.save(); c.translate(bx, by);
  const bg = c.createRadialGradient(-30, -40, 10, 0, 0, 120); bg.addColorStop(0, '#9fd0ff'); bg.addColorStop(1, '#2a6ab8');
  c.fillStyle = bg; c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(0, 0, 100, 124, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#2a6ab8'; c.beginPath(); c.moveTo(0, 124); c.lineTo(-12, 146); c.lineTo(12, 146); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(40,40,60,0.6)'; c.beginPath(); c.moveTo(0, 146); c.quadraticCurveTo(-30, 200, 10, 260); c.stroke();
  c.restore();
  // tiny sparks between hair and balloon
  const spark = (t0) => { const k = flashK(t, t0, 0.35); if (k > 0) { const pts = [[760, 440], [790, 420], [770, 408], [806, 396], [820, 380]]; c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(210,230,255,${k})`; c.lineWidth = 3; c.beginPath(); pts.forEach(([x, y], i) => { if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }); c.stroke(); c.restore(); g.fx.glow(800, 400, 80 * k + 20, '#cfe0ff', 0.9 * k); } return k; };
  const k1 = spark(4.4), k2 = spark(5.8), k3 = spark(7.2);
  if (Math.max(k1, k2, k3) > 0.4) g.text.label('tí tách!', 960, 300, { size: 56, color: '#cfe0ff', alpha: 0.9 });
  g.text.label('điện', 1380, 360, { size: 80, color: '#ffe08a', alpha: g.p(t, 4.2, 5.2) });
  g.text.label('cũng là điện, chỉ là rất bé', 1380, 450, { size: 36, color: '#fff0c6', alpha: g.p(t, 5.4, 6.4), box: true });
}

// ---------------------------------------------------------------------------------------
// b2: Franklin, kite, safety card, lightning rod
// ---------------------------------------------------------------------------------------
function kite(g, x, y, s, T, rot = 0) {
  const c = g.ctx;
  c.save(); c.translate(x, y); c.rotate(rot + Math.sin(T * 1.7) * 0.12); c.scale(s, s);
  c.fillStyle = '#e8c25a'; c.strokeStyle = '#4a2c0c'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, -60); c.lineTo(36, -6); c.lineTo(0, 70); c.lineTo(-36, -6); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(0, -60); c.lineTo(0, 70); c.moveTo(-36, -6); c.lineTo(36, -6); c.stroke();
  // tail with bows
  c.strokeStyle = '#6a3a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 70); c.bezierCurveTo(30, 110, -30, 150, 10, 190); c.stroke();
  for (const [bx, by] of [[14, 105], [-4, 140], [8, 180]]) { c.fillStyle = '#c8362f'; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - 10, by - 8); c.lineTo(bx - 10, by + 8); c.closePath(); c.moveTo(bx, by); c.lineTo(bx + 10, by - 8); c.lineTo(bx + 10, by + 8); c.closePath(); c.fill(); }
  c.restore();
}

function franklinScene(g, t, T) {
  const c = g.ctx;
  stormBg(g, T);
  landscape(g, T);
  const S = g.stepped(T, 10);
  // shelter: a roofed stand on the left
  c.fillStyle = '#1a1226'; c.strokeStyle = 'rgba(255,200,140,0.5)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(280, 560); c.lineTo(520, 520); c.lineTo(720, 560); c.lineTo(700, 580); c.lineTo(300, 580); c.closePath(); c.fill(); c.stroke();
  c.fillRect(300, 580, 16, 220); c.fillRect(684, 580, 16, 220);
  g.fx.glow(500, 700, 240, '#ffb060', 0.25);
  // the man + string to the kite, with a gold key and a jar
  const kx = 1180 + 40 * Math.sin(T * 0.6), ky = 220 + 20 * Math.sin(T * 0.9);
  const hx = 560, hy = 680;
  L.person(g, 500, 800, 280, { color: '#07040c', rim: 'rgba(255,200,140,0.9)', pose: 'forward', hat: 'cap', t: S, dir: 1 });
  c.save(); c.strokeStyle = 'rgba(240,235,220,0.8)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo(lerp(hx, kx, 0.5) + 30, lerp(hy, ky, 0.5) + 80, kx, ky + 70); c.stroke(); c.restore();
  kite(g, kx, ky, 1.1, T, 0.2);
  // key + jar
  c.save(); c.fillStyle = '#e8c25a'; c.strokeStyle = '#4a2c0c'; c.lineWidth = 2; c.beginPath(); c.arc(hx + 8, hy + 18, 10, 0, TAU); c.fill(); c.stroke(); c.fillRect(hx + 4, hy + 26, 8, 26); c.restore();
  c.save(); c.fillStyle = 'rgba(190,230,240,0.35)'; c.strokeStyle = 'rgba(220,245,255,0.8)'; c.lineWidth = 3; c.beginPath(); c.roundRect(610, 740, 40, 60, 8); c.fill(); c.stroke(); c.restore();
  const sp = Math.floor(S * 4) % 3;
  if (g.p(t, 2, 3) > 0.5 && sp !== 0) { g.fx.glow(hx + 8, hy + 54, 36, '#d9e8ff', 0.8); c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#d9e8ff'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(hx + 8, hy + 54); c.lineTo(hx + 22, hy + 66); c.lineTo(hx + 12, hy + 74); c.stroke(); c.restore(); }
  bolts(g, t, [{ t: 4.2, x0: 1000, y0: 100, x1: 940, y1: 700, seed: 'f1' }, { t: 6.2, x0: 1500, y0: 140, x1: 1560, y1: 760, seed: 'f2' }], 0.8);
}

function safetyCard(g, p, T) {
  if (p <= 0) return;
  const c = g.ctx;
  const e = g.ease.outBack(Math.min(1, p));
  c.save(); c.translate(960, 450); c.scale((0.7 + 0.3 * e) * 0.82, (0.7 + 0.3 * e) * 0.82); c.globalAlpha *= Math.min(1, p * 2);
  c.fillStyle = 'rgba(14,8,18,0.92)'; c.strokeStyle = '#ff4a4a'; c.lineWidth = 8; c.beginPath(); c.roundRect(-460, -300, 920, 600, 36); c.fill(); c.stroke();
  // icons: a kite and a stormy cloud
  c.save(); c.translate(-210, -30); kite(g, 0, 0, 1.2, T, 0.2); c.restore();
  c.save(); c.translate(180, 10); c.fillStyle = '#5a4a8a'; for (const [dx, dy, r] of [[-60, 10, 56], [0, -20, 70], [66, 10, 56], [10, 30, 64]]) { c.beginPath(); c.arc(dx, dy, r, 0, TAU); c.fill(); }
  c.fillStyle = '#ffe08a'; c.beginPath(); c.moveTo(10, 60); c.lineTo(-24, 120); c.lineTo(0, 114); c.lineTo(-14, 172); c.lineTo(40, 100); c.lineTo(14, 106); c.closePath(); c.fill(); c.restore();
  // red no-sign
  c.strokeStyle = '#ff3a3a'; c.lineWidth = 26; c.beginPath(); c.arc(0, -10, 210, 0, TAU); c.moveTo(-148, -158); c.lineTo(148, 138); c.stroke();
  c.restore();
}

function cottage(g, x, y, s) {
  const c = g.ctx;
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#2a1e34'; c.strokeStyle = '#0e0814'; c.lineWidth = 4;
  c.fillRect(-170, -190, 340, 190); c.strokeRect(-170, -190, 340, 190);
  c.fillStyle = '#4a2a2a'; c.beginPath(); c.moveTo(-210, -190); c.lineTo(0, -330); c.lineTo(210, -190); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#3a2a3a'; c.fillRect(100, -330, 36, 100);
  c.fillStyle = '#3a2418'; c.fillRect(-30, -110, 60, 110);
  c.restore();
}

function rodHouse(g, t, T) {
  const c = g.ctx;
  stormBg(g, T);
  landscape(g, T, { rain: true });
  const hx = 900, hy = 820, hs = 1.5;
  cottage(g, hx, hy, hs);
  // windows glow
  const warm = g.p(t, 3.5, 4.5);
  for (const [dx, dy] of [[-120, -150], [60, -150]]) { c.fillStyle = `rgba(255,208,110,${0.4 + 0.5 * warm})`; c.fillRect(hx + dx * hs, hy + dy * hs, 50 * hs, 56 * hs); }
  g.fx.glow(hx, hy - 200, 380 * warm, '#ffb060', 0.35 * warm);
  // the rod: pole on the roof, a bright ball on top and a wire down the wall into the ground
  const tipX = hx, tipY = hy - 330 * hs - 70;
  c.strokeStyle = '#c8cdd8'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(hx, hy - 330 * hs); c.lineTo(tipX, tipY); c.stroke();
  c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(tipX, tipY, 10, 0, TAU); c.fill();
  const wx = hx - 215 * hs;
  c.strokeStyle = '#8a8a96'; c.lineWidth = 6; c.beginPath(); c.moveTo(hx, hy - 330 * hs); c.lineTo(hx - 210 * hs, hy - 190 * hs); c.lineTo(wx, hy); c.lineTo(wx, hy + 70); c.stroke();
  c.fillStyle = '#6a6a76'; c.fillRect(wx - 26, hy + 66, 52, 12);
  // the bolt hits the rod; the power runs down the wire into the ground
  const hit = 1.2;
  const k = flashK(t, hit, 0.5);
  if (k > 0) { L.bolt(g, hx - 80, 40, tipX, tipY, 'rod-bolt', { alpha: k, width: 7, branches: 1 }); g.fx.glow(tipX, tipY, 220 * k, '#e8dcff', 0.9 * k); g.fx.flash(0.12 * k, '#d9ccff'); }
  const flow = g.p(t, hit, hit + 1.6, 'linear');
  if (flow > 0 && flow < 1.5) {
    const rt = L.route('s5-rodwire', [[hx, hy - 330 * hs], [hx - 210 * hs, hy - 190 * hs], [wx, hy], [wx, hy + 70]], 4);
    L.strokeRoute(g, rt, Math.min(1, flow), { color: '#ffe9a0', width: 7, dash: null, glow: '#ffd76a', glowWidth: 22, t: T, alpha: 1 - g.p(t, hit + 1.6, hit + 2.4) });
    const head = L.routeAt(rt, Math.min(1, flow));
    g.fx.glow(head.x, head.y, 40, '#fff0b0', 0.9 * (1 - g.p(t, hit + 1.5, hit + 2.2)));
  }
  const after = g.p(t, hit + 1.6, hit + 2.6);
  g.text.label('cột thu lôi', hx - 330, 280, { size: 44, color: '#fff0c6', alpha: g.p(t, 0.3, 1.3), box: true, line: { x: tipX - 10, y: tipY - 4 } });
  g.text.label('sét chạy xuống đất, nhà vẫn an toàn', 960, 130, { size: 44, color: '#d9ffd0', alpha: after, box: true });
}

// ---------------------------------------------------------------------------------------
// b3: Volta
// ---------------------------------------------------------------------------------------
function piece(g, kind, x, y, e) {
  const c = g.ctx;
  if (e <= 0) return;
  const col = { zinc: ['#c8d0dc', '#7a8494', 21], copper: ['#e8924a', '#a8581e', 21], cloth: ['#f2e8d0', '#c8b890', 15] }[kind];
  c.save(); c.translate(x, y - (1 - Math.min(1, e)) * 160); c.globalAlpha *= Math.min(1, e * 2.2);
  const w = 165, h = 34, th = col[2];
  c.fillStyle = col[1]; c.beginPath(); c.ellipse(0, th, w, h, 0, 0, Math.PI); c.lineTo(-w, 0); c.lineTo(w, 0); c.closePath(); c.fill();
  c.fillStyle = col[0]; c.beginPath(); c.ellipse(0, 0, w, h, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(30,20,10,0.5)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, w, h, 0, 0, TAU); c.stroke();
  if (kind === 'cloth') { c.fillStyle = 'rgba(120,150,190,0.35)'; for (const [dx, dy] of [[-40, 2], [20, -4], [60, 6], [-80, -3]]) { c.beginPath(); c.ellipse(dx, dy, 14, 5, 0, 0, TAU); c.fill(); } }
  c.restore();
  return th;
}

function needleDial(g, x, y, r, twitch, T) {
  const c = g.ctx;
  c.save(); c.translate(x, y);
  c.fillStyle = '#d8b060'; c.strokeStyle = '#4a2c0c'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#f6ecc8'; c.beginPath(); c.arc(0, 0, r * 0.82, 0, TAU); c.fill();
  const ang = -Math.PI / 2 + twitch * (0.7 * Math.sin(Math.floor(T * 14) * 1.3) + 0.5);
  c.rotate(ang);
  c.fillStyle = '#c0301c'; c.beginPath(); c.moveTo(r * 0.7, 0); c.lineTo(0, -r * 0.07); c.lineTo(0, r * 0.07); c.closePath(); c.fill();
  c.fillStyle = '#2a2a32'; c.beginPath(); c.moveTo(-r * 0.7, 0); c.lineTo(0, -r * 0.07); c.lineTo(0, r * 0.07); c.closePath(); c.fill();
  c.restore();
}

function batteries(g, t, T, k) {
  if (k <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha *= Math.min(1, k * 2);
  const items = [
    { x: 760, label: 'pin AA', draw: () => { c.fillStyle = '#2a8a4a'; c.strokeStyle = '#0e2a18'; c.lineWidth = 4; c.beginPath(); c.roundRect(-34, -90, 68, 190, 12); c.fill(); c.stroke(); c.fillStyle = '#c8c8d2'; c.fillRect(-14, -108, 28, 18); c.fillStyle = '#ffe08a'; c.fillRect(-34, -40, 68, 40); c.fillStyle = '#0e2a18'; c.font = `800 34px ${FONT}`; c.textAlign = 'center'; c.fillText('+', 0, -58); } },
    { x: 1100, label: 'pin điện thoại', draw: () => { c.fillStyle = '#2a2e4a'; c.strokeStyle = '#8fa0e0'; c.lineWidth = 4; c.beginPath(); c.roundRect(-52, -88, 104, 176, 14); c.fill(); c.stroke(); c.fillStyle = '#7ad07a'; c.fillRect(-36, -40, 72, 24); c.fillRect(-36, -8, 72, 24); c.fillStyle = '#c8c8d2'; c.fillRect(-14, -102, 28, 14); } },
    { x: 1440, label: 'pin trong máy tính bảng', draw: () => { c.fillStyle = '#1a1e2a'; c.strokeStyle = '#cfd6e8'; c.lineWidth = 5; c.beginPath(); c.roundRect(-120, -84, 240, 168, 18); c.fill(); c.stroke(); const sg = c.createLinearGradient(-100, -64, 100, 64); sg.addColorStop(0, '#2a6aa8'); sg.addColorStop(1, '#6ad0e8'); c.fillStyle = sg; c.beginPath(); c.roundRect(-104, -68, 208, 136, 8); c.fill(); c.fillStyle = '#ffffff'; c.font = `700 28px ${FONT}`; c.textAlign = 'center'; c.fillText('Hành Trình', 0, 6); } },
  ];
  items.forEach((it, i) => {
    const a = L.pop(g, t, 0.25 * i, 0.5) * k;
    c.save(); c.translate(it.x, 520 + 16 * Math.sin(T * 1.5 + i)); c.scale(a * 1.4, a * 1.4); it.draw(); c.restore();
    g.text.label(it.label, it.x, 720, { size: 30, color: '#fff0c6', alpha: a, box: true });
  });
  c.restore();
}

// ---------------------------------------------------------------------------------------
// b4: bulb
// ---------------------------------------------------------------------------------------
function bulbArt(g, x, y, s, level, T, o = {}) {
  const c = g.ctx;
  const { cold = '#c8d8e8' } = o;
  if (level > 0) { g.fx.glow(x, y - 40 * s, 360 * s * level, '#ffd870', 0.9 * level); g.fx.glow(x, y - 40 * s, 120 * s * level, '#fff4c8', 0.9 * level); }
  c.save(); c.translate(x, y); c.scale(s, s);
  const gr = c.createRadialGradient(-30, -90, 10, 0, -60, 130);
  gr.addColorStop(0, level > 0 ? '#fffbe0' : 'rgba(255,255,255,0.35)'); gr.addColorStop(1, level > 0 ? `rgba(255,${Math.round(180 + 30 * level)},90,${0.5 + 0.4 * level})` : 'rgba(120,150,190,0.3)');
  c.fillStyle = gr; c.strokeStyle = level > 0 ? 'rgba(255,240,200,0.9)' : cold; c.lineWidth = 5;
  c.beginPath(); c.moveTo(-42, 0); c.lineTo(-52, -40); c.bezierCurveTo(-130, -90, -110, -200, -4, -210); c.bezierCurveTo(110, -200, 130, -90, 52, -40); c.lineTo(42, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#8a7a6a'; c.strokeStyle = '#2a2018'; c.lineWidth = 3; c.fillRect(-44, 0, 88, 62); c.strokeRect(-44, 0, 88, 62);
  c.strokeStyle = '#4a4036'; c.lineWidth = 3; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-44, i * 15); c.lineTo(44, i * 15); c.stroke(); }
  // filament + support wires
  c.strokeStyle = level > 0 ? '#fff0a0' : '#5a4a3a'; c.lineWidth = level > 0 ? 5 : 3;
  c.beginPath(); c.moveTo(-16, -6); c.lineTo(-16, -78); c.arc(0, -78, 16, Math.PI, 0); c.lineTo(16, -6); c.stroke();
  if (level > 0) { c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 10; i++) { const yy = -14 - i * 6; c.moveTo(-18, yy); c.lineTo(-14, yy - 3); } c.stroke(); }
  c.restore();
  void T;
}

const STREET = [[180, 260, 3], [520, 300, 4], [900, 240, 3], [1260, 320, 4], [1620, 270, 3]];
function streetBase(g) {
  return g.layer('s5-street', 1920, 1080, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 1080); gr.addColorStop(0, '#0a0818'); gr.addColorStop(1, '#2a1c34'); c.fillStyle = gr; c.fillRect(0, 0, 1920, 1080);
    for (const [x, w, floors] of STREET) {
      const top = 820 - floors * 120;
      c.fillStyle = '#1a1226'; c.fillRect(x, top, w, 820 - top); c.strokeStyle = '#0a0612'; c.lineWidth = 3; c.strokeRect(x, top, w, 820 - top);
      c.fillStyle = '#2a1a2a'; c.beginPath(); c.moveTo(x - 14, top); c.lineTo(x + w / 2, top - 70); c.lineTo(x + w + 14, top); c.closePath(); c.fill();
    }
    c.fillStyle = '#120c1c'; c.fillRect(0, 820, 1920, 260);
    c.fillStyle = '#2a2236'; c.fillRect(0, 820, 1920, 10);
  });
}
function streetWindows(g, t, T) {
  const c = g.ctx;
  c.drawImage(streetBase(g), 0, 0);
  let idx = 0;
  const t0 = CUE4[2] + 0.4;
  for (const [x, w, floors] of STREET) {
    const top = 820 - floors * 120;
    for (let f = 0; f < floors; f++) {
      const cols = Math.floor(w / 80);
      for (let k = 0; k < cols; k++) {
        const wx = x + 24 + k * 80, wy = top + 20 + f * 120;
        const on = g.p(t, t0 + idx * 0.22, t0 + idx * 0.22 + 0.3);
        c.fillStyle = `rgba(40,30,60,0.9)`; c.fillRect(wx, wy, 44, 62);
        if (on > 0) { c.fillStyle = `rgba(255,214,120,${on})`; c.fillRect(wx, wy, 44, 62); g.fx.glow(wx + 22, wy + 31, 60, '#ffc060', 0.25 * on); }
        idx++;
      }
    }
  }
  // street lamps
  for (const x of [100, 700, 1100, 1500, 1840]) {
    const on = g.p(t, t0 + 5.5, t0 + 6.2);
    c.strokeStyle = '#2a2236'; c.lineWidth = 8; c.beginPath(); c.moveTo(x, 820); c.lineTo(x, 640); c.quadraticCurveTo(x, 600, x + 30, 600); c.stroke();
    if (on > 0) { g.fx.glow(x + 34, 612, 200 * on, '#ffd070', 0.7 * on); c.fillStyle = `rgba(255,236,170,${on})`; c.beginPath(); c.arc(x + 34, 614, 12, 0, TAU); c.fill(); }
  }
  void T;
}

function candidateIcon(g, name, x, y, s, a, T) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.translate(x, y + Math.sin(T * 2 + x) * 4); c.scale(s * a, s * a); c.globalAlpha *= Math.min(1, a * 2);
  c.lineCap = 'round';
  if (name === 'tre') { c.strokeStyle = '#4a8a3a'; c.lineWidth = 16; c.beginPath(); c.moveTo(0, -50); c.lineTo(0, 50); c.stroke(); c.strokeStyle = '#2a5a22'; c.lineWidth = 4; for (const yy of [-20, 14]) { c.beginPath(); c.moveTo(-10, yy); c.lineTo(10, yy); c.stroke(); } c.fillStyle = '#6ac04a'; c.beginPath(); c.ellipse(18, -36, 22, 8, -0.5, 0, TAU); c.fill(); }
  else if (name === 'chỉ') { c.fillStyle = '#c0301c'; c.beginPath(); c.roundRect(-26, -34, 52, 68, 6); c.fill(); c.fillStyle = '#e8e0d0'; c.fillRect(-30, -40, 60, 8); c.fillRect(-30, 32, 60, 8); c.strokeStyle = '#8a1a10'; c.lineWidth = 3; for (let i = -24; i < 28; i += 8) { c.beginPath(); c.moveTo(-26, i); c.lineTo(26, i + 4); c.stroke(); } }
  else if (name === 'giấy') { c.fillStyle = '#f6efd8'; c.strokeStyle = '#6a5a3a'; c.lineWidth = 3; c.beginPath(); c.roundRect(-30, -44, 60, 88, 4); c.fill(); c.stroke(); c.strokeStyle = '#8a7a5a'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-20, -24 + i * 16); c.lineTo(20, -24 + i * 16); c.stroke(); } }
  else { c.strokeStyle = '#6a6a76'; c.lineWidth = 6; c.beginPath(); c.moveTo(-34, 30); c.bezierCurveTo(-20, -40, 20, 40, 34, -30); c.stroke(); }
  c.restore();
}

// ---------------------------------------------------------------------------------------
// b5: telephone
// ---------------------------------------------------------------------------------------
const WIRE = [[700, 640], [720, 330], [960, 230], [1200, 330], [1230, 640]];
const wireRt = L.route('s5-wire', WIRE, 8);

function room(g, x, y, w, h, wall, floor, lamp) {
  const c = g.ctx;
  c.fillStyle = wall; c.fillRect(x, y, w, h - 70);
  c.fillStyle = floor; c.fillRect(x, y + h - 70, w, 70);
  c.strokeStyle = '#0a0612'; c.lineWidth = 8; c.strokeRect(x, y, w, h);
  c.fillStyle = '#1a1220'; c.fillRect(x + w / 2 - 70, y + 50, 140, 150); c.fillStyle = lamp; c.fillRect(x + w / 2 - 58, y + 62, 116, 126);
  c.strokeStyle = '#1a1220'; c.lineWidth = 6; c.beginPath(); c.moveTo(x + w / 2, y + 62); c.lineTo(x + w / 2, y + 188); c.moveTo(x + w / 2 - 58, y + 125); c.lineTo(x + w / 2 + 58, y + 125); c.stroke();
}

function telephone(g, x, y, s, dir = 1) {
  const c = g.ctx;
  c.save(); c.translate(x, y); c.scale(dir * s, s);
  c.fillStyle = '#7a4a22'; c.strokeStyle = '#2a1608'; c.lineWidth = 4; c.beginPath(); c.roundRect(-60, -60, 120, 80, 8); c.fill(); c.stroke();
  c.fillStyle = '#3a2410'; c.beginPath(); c.moveTo(60, -40); c.lineTo(110, -62); c.lineTo(110, 22); c.lineTo(60, 0); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = '#c8c8d2'; c.lineWidth = 8; c.beginPath(); c.moveTo(-30, -60); c.lineTo(-30, -92); c.lineTo(10, -92); c.stroke();
  c.restore();
}

function wireVoice(g, p, T, alpha = 1) {
  // a zig-zag voice wave travelling along the wire (stepped), head at p
  const c = g.ctx;
  const n = 14;
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.lineCap = 'round';
  for (const [col, w, a] of [['#7ad0ff', 14, 0.25], ['#e8f8ff', 4, 0.95]]) {
    c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = alpha * a; c.beginPath();
    let first = true;
    for (let i = 0; i <= n; i++) {
      const u = Math.max(0, Math.min(1, p - (i / n) * 0.25));
      if (p - (i / n) * 0.25 < 0) continue;
      const pt = L.routeAt(wireRt, u);
      const off = (i % 2 ? -1 : 1) * 24 * (1 - i / n);
      const nx = -Math.sin(pt.ang), ny = Math.cos(pt.ang);
      const px = pt.x + nx * off, py = pt.y + ny * off;
      if (first) { c.moveTo(px, py); first = false; } else c.lineTo(px, py);
    }
    c.stroke();
  }
  c.restore();
  const head = L.routeAt(wireRt, Math.min(1, p));
  g.fx.glow(head.x, head.y, 50, '#bfe8ff', 0.7 * alpha);
  void T;
}

function poleCity(g, t, T) {
  const c = g.ctx;
  const gr = c.createLinearGradient(0, 0, 0, 1080); gr.addColorStop(0, '#080a1e'); gr.addColorStop(0.6, '#1a1a3a'); gr.addColorStop(1, '#2a2040'); c.fillStyle = gr; c.fillRect(0, 0, 1920, 1080);
  g.fx.starfield({ seed: 's5-cs', count: 160, t: T, drift: { x: -2, y: 0 }, twinkle: 0.8, depth: 0.2 });
  c.drawImage(streetBase(g), 0, 0, 1920, 1080);
  // windows lit
  for (const [x, w, floors] of STREET) { const top = 820 - floors * 120; for (let f = 0; f < floors; f++) for (let k = 0; k < Math.floor(w / 80); k++) { const wx = x + 24 + k * 80, wy = top + 20 + f * 120; if ((f * 3 + k * 5 + x) % 4 !== 0) { c.fillStyle = 'rgba(255,214,120,0.9)'; c.fillRect(wx, wy, 44, 62); } } }
  // poles + wires multiplying
  const poles = [120, 560, 1000, 1440, 1860];
  const lines = Math.round(1 + 4 * g.p(t, 0.4, 3.6, 'linear'));
  for (const x of poles) { c.fillStyle = '#4a3226'; c.fillRect(x - 9, 380, 18, 480); c.fillRect(x - 64, 398, 128, 12); }
  for (let ln = 0; ln < lines; ln++) {
    const yy = 410 + ln * 12 - 0;
    c.strokeStyle = 'rgba(190,170,210,0.75)'; c.lineWidth = 3.5;
    c.beginPath(); c.moveTo(poles[0], yy);
    for (let i = 1; i < poles.length; i++) c.quadraticCurveTo((poles[i - 1] + poles[i]) / 2, yy + 56, poles[i], yy);
    c.stroke();
    // a travelling pulse
    const u = ((T * 0.25 + ln * 0.2) % 1);
    const seg = Math.min(3, Math.floor(u * 4)), uu = u * 4 - seg;
    const px = lerp(poles[seg], poles[seg + 1], uu), py = yy + 56 * 2 * uu * (1 - uu);
    g.fx.glow(px, py, 26, '#9fe0ff', 0.9);
  }
  // sky wires to the far city
  void g;
}

// ---------------------------------------------------------------------------------------
// scene
// ---------------------------------------------------------------------------------------
export default {
  id: 'c10s05',
  images: { pile: 'c10/volta_pile', bulbphoto: 'c10/edison_bulb', phone: 'c10/bell_telephone' },
  ambient: { name: 'wind', vol: 0.2 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 17, hint: 'Xem tia chớp xẹt ngang trời', hotspot: { x: 1180, y: 330 },
      sfx: [{ at: 0.5, name: 'rumble', opts: { dur: 2, vol: 0.4 } }, { at: 1.0, name: 'boom', opts: { vol: 0.3 } }, { at: 2.5, name: 'boom', opts: { vol: 0.28, pitch: 1.1 } }, { at: 3.9, name: 'boom', opts: { vol: 0.32, pitch: 0.9 } }, { at: 6.5, name: 'sparkle', opts: { vol: 0.35 } }, { at: 8.3, name: 'sparkle', opts: { vol: 0.35 } }, { at: 10.7, name: 'sparkle', opts: { vol: 0.35 } }] },
    { id: 'b2', duration: 22, hint: 'Xem ông Franklin thả diều trong giông', hotspot: { x: 1500, y: 650 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 5, vol: 0.3 } }, { at: 2.4, name: 'rumble', opts: { dur: 2, vol: 0.3 } }, { at: 4.3, name: 'boom', opts: { vol: 0.25 } }, { at: 8.4, name: 'chime', opts: { vol: 0.35, pitch: 0.8 } }, { at: 15.6, name: 'boom', opts: { vol: 0.3 } }, { at: 16.2, name: 'sparkle', opts: { vol: 0.4 } }, { at: 18.0, name: 'chime', opts: { vol: 0.35 } }] },
    { id: 'b3', duration: 22, hint: 'Xem chồng đĩa làm ra chiếc pin', hotspot: { x: 1500, y: 300 },
      sfx: [0.8, 1.1, 1.4, 1.8, 2.1, 2.4, 2.8, 3.1, 3.4, 3.8, 4.1, 4.4, 4.8, 5.1, 5.4, 5.8, 6.1, 6.4].map((at) => ({ at, name: 'pop', opts: { vol: 0.28, pitch: 1 + at * 0.04 } }))
        .concat([{ at: 7.4, name: 'sparkle', opts: { vol: 0.4 } }, { at: 9.8, name: 'hum', opts: { dur: 3, vol: 0.25 } }, { at: 14.0, name: 'chime', opts: { vol: 0.35 } }, { at: 19.8, name: 'chime', opts: { vol: 0.3, pitch: 1.3 } }]) },
    { id: 'b4', duration: 24, hint: 'Xem bóng đèn sáng giữa đêm', hotspot: { x: 400, y: 500 },
      sfx: [{ at: 6.3, name: 'pop', opts: { vol: 0.3 } }, { at: 7.4, name: 'pop', opts: { vol: 0.3 } }, { at: 8.7, name: 'chime', opts: { vol: 0.45 } }, { at: 11.0, name: 'sparkle', opts: { vol: 0.35 } }, { at: 14.0, name: 'sparkle', opts: { vol: 0.3 } }, { at: 16.2, name: 'pop', opts: { vol: 0.3 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem tiếng nói chạy theo dây', hotspot: { x: 1000, y: 350 },
      sfx: [{ at: 0.8, name: 'chime', opts: { vol: 0.35, pitch: 1.5 } }, { at: 2.5, name: 'hum', opts: { dur: 2, vol: 0.2 } }, { at: 8.3, name: 'chime', opts: { vol: 0.3 } }, { at: 11.6, name: 'sparkle', opts: { vol: 0.4 } }, { at: 15.0, name: 'sparkle', opts: { vol: 0.3 } }, { at: 18.2, name: 'chime', opts: { vol: 0.3, pitch: 1.2 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 300, y: 500 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  render(g, b, t) {
    const ctx = g.ctx;
    const T = g.time;

    // ---------------- intro ----------------
    if (b < 0) {
      stormBg(g, T);
      landscape(g, T);
      bolts(g, t + 0.0, [{ t: 1.4, x0: 900, y0: 140, x1: 860, y1: 800, seed: 'in1' }], 0.9);
      g.text.era('Điện', g.p(t, 0.3, 1.5), { sub: 'khoảng 270 đến 150 năm trước' });
      return;
    }

    // ---------------- b1 ----------------
    if (b === 0) {
      const toClose = g.p(t, CUE1[2] - 1.0, CUE1[2] - 0.2, 'linear');
      stormBg(g, T);
      landscape(g, T);
      bolts(g, t, BOLTS1, 0.95);
      // sun vs lightning
      const sk = g.p(t, CUE1[1] + 0.2, CUE1[1] + 1.2);
      if (sk > 0) {
        ctx.save(); ctx.globalAlpha *= sk * (1 - toClose);
        ctx.fillStyle = 'rgba(8,6,16,0.78)'; ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(1140, 200, 680, 280, 22); ctx.fill(); ctx.stroke();
        g.fx.glow(1280, 330, 120, '#ff9a3a', 0.9); ctx.fillStyle = '#ffd070'; ctx.beginPath(); ctx.arc(1280, 330, 52, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff0c6'; ctx.font = `700 30px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('bề mặt Mặt Trời', 1280, 424);
        ctx.fillStyle = '#ffe08a'; ctx.font = `800 70px ${FONT}`; ctx.fillText('<', 1470, 350);
        ctx.fillStyle = '#e8dcff'; ctx.beginPath(); ctx.moveTo(1650, 250); ctx.lineTo(1610, 340); ctx.lineTo(1642, 332); ctx.lineTo(1596, 420); ctx.lineTo(1684, 322); ctx.lineTo(1650, 330); ctx.lineTo(1690, 250); ctx.closePath(); ctx.fill();
        g.fx.glow(1646, 336, 100, '#bda8ff', 0.8);
        ctx.fillStyle = '#fff0c6'; ctx.font = `700 30px ${FONT}`; ctx.fillText('tia chớp: nóng hơn!', 1640, 454);
        ctx.restore();
      }
      L.wipe(g, g.ease.inOutCubic(toClose), () => balloonHair(g, t - 9.0, T), { rim: '#d9ccff' });
      g.text.era('Đêm giông', g.p(t, 0.2, 1) * (1 - g.p(t, 3.2, 4)), { sub: 'tia chớp xẹt ngang bầu trời' });
      return;
    }

    // ---------------- b2: Franklin ----------------
    if (b === 1) {
      const toRod = g.p(t, CUE2[3] - 0.6, CUE2[3] + 0.2, 'linear');
      franklinScene(g, t, T);
      L.chip(g, 'người ta kể rằng · năm 1752', 960, 110, { size: 38, alpha: g.p(t, 0.3, 1.3) * (1 - g.p(t, 6, 7)), border: '#ffe2a8' });
      if (t > 1.5 && t < CUE2[1]) g.text.label('Benjamin Franklin', 560, 470, { size: 36, color: '#fff0c6', alpha: g.p(t, 1.5, 2.4) * (1 - g.p(t, 7, 7.8)), box: true });
      const card = g.p(t, CUE2[1] - 0.2, CUE2[1] + 0.8) * (1 - toRod);
      if (card > 0) { ctx.save(); ctx.globalAlpha *= 0.55 * card; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1920, 1080); ctx.restore(); safetyCard(g, card, T); g.text.label('Em đừng bao giờ thử!', 960, 800, { size: 64, color: '#ffd0d0', alpha: g.p(t, CUE2[2], CUE2[2] + 0.8) * (1 - toRod), box: true }); }
      L.wipe(g, g.ease.inOutCubic(toRod), () => rodHouse(g, t - CUE2[3] + 0.6, T), { rim: '#d9ccff' });
      g.text.era('Cái diều trong giông', g.p(t, 0.2, 1) * (1 - g.p(t, 6, 6.8)), { sub: 'rất nguy hiểm' });
      return;
    }

    // ---------------- b3: Volta ----------------
    if (b === 2) {
      const toModern = g.p(t, CUE3[3] - 0.4, CUE3[3] + 0.6, 'linear');
      const S = g.stepped(T, 12);
      const scene = () => {
        const gr = ctx.createLinearGradient(0, 0, 0, 1080); gr.addColorStop(0, '#1a1426'); gr.addColorStop(1, '#3a2a22'); ctx.fillStyle = gr; ctx.fillRect(0, 0, 1920, 1080);
        g.fx.glow(640, 600, 700, '#ffc890', 0.25);
        ctx.fillStyle = '#4a2e1a'; ctx.fillRect(0, 800, 1920, 280); ctx.fillStyle = '#5a3a22'; ctx.fillRect(0, 796, 1920, 12);
        // the stack: 6 triples (zinc, cloth, copper)
        const order = ['zinc', 'cloth', 'copper'];
        let yy = 780;
        const base = [];
        for (let i = 0; i < 18; i++) {
          const kind = order[i % 3];
          const t0 = 0.8 + i * 0.3;
          const e = g.p(t, t0, t0 + 0.4, 'outBack');
          const th = { zinc: 21, copper: 21, cloth: 15 }[kind];
          yy -= th + 3;
          base.push([kind, yy, e]);
        }
        for (const [kind, y, e] of base) piece(g, kind, 640, y, e);
        // names near the first triple
        const nm = g.p(t, 3.4, 4.4) * (1 - toModern);
        g.text.label('đồng', 330, 600, { size: 34, color: '#ffc890', alpha: nm, box: true, line: { x: 520, y: 725 } });
        g.text.label('vải tẩm nước muối', 330, 660, { size: 30, color: '#fff0c6', alpha: nm, box: true, line: { x: 500, y: 740 } });
        g.text.label('kẽm', 330, 720, { size: 34, color: '#d8e0ec', alpha: nm, box: true, line: { x: 500, y: 752 } });
        // wires + needle dial
        const wk = g.p(t, CUE3[1], CUE3[1] + 1.0);
        if (wk > 0) {
          const topY = base[17][1], botY = base[0][1];
          const r1 = L.route('s5-w1', [[800, botY + 10], [950, 860], [1180, 840], [1270, 650]], 8);
          const r2 = L.route('s5-w2', [[800, topY], [950, topY - 90], [1200, 380], [1300, 470]], 8);
          L.strokeRoute(g, r1, wk, { color: '#e8924a', width: 6, dash: null, glow: '#ffd76a', glowWidth: 18, t: T });
          L.strokeRoute(g, r2, wk, { color: '#e8924a', width: 6, dash: null, glow: '#ffd76a', glowWidth: 18, t: T });
          needleDial(g, 1280, 540, 130, wk, T);
          // the current: lights flowing along the wires like water in a pipe
          const flowK = g.p(t, CUE3[2] - 1, CUE3[2] + 0.5);
          if (flowK > 0) for (let i = 0; i < 12; i++) { const u = ((T * 0.35 + i / 12) % 1); const q = L.routeAt(r2, u); g.fx.glow(q.x, q.y, 20, '#9fe0ff', 0.9 * flowK); const q2 = L.routeAt(r1, 1 - u); g.fx.glow(q2.x, q2.y, 16, '#ffe08a', 0.6 * flowK); }
          g.text.label('pin đầu tiên!', 960, 190, { size: 62, color: '#ffe08a', alpha: g.p(t, CUE3[1] + 0.5, CUE3[1] + 1.5), box: true });
        }
        g.text.label('điện chảy đều, như nước trong ống', 1260, 760, { size: 32, color: '#cfeaff', alpha: g.p(t, CUE3[2], CUE3[2] + 1) * (1 - toModern), box: true });
        L.frame(g, 'pile', 1600, 340, 150, g.p(t, CUE3[1] + 1, CUE3[1] + 2) * (1 - toModern), { caption: 'tranh khắc', tilt: 0.04, maxH: 380, captionSize: 20 });
      };
      scene();
      L.wipe(g, g.ease.inOutCubic(toModern), () => {
        const gr = ctx.createLinearGradient(0, 0, 0, 1080); gr.addColorStop(0, '#14202e'); gr.addColorStop(1, '#2a3446'); ctx.fillStyle = gr; ctx.fillRect(0, 0, 1920, 1080);
        g.fx.glow(960, 500, 800, '#7ab8ff', 0.2);
        batteries(g, t - CUE3[3], T, 1);
        L.chip(g, 'V = vôn', 960, 250, { size: 60, alpha: g.p(t, CUE3[4], CUE3[4] + 0.8), border: '#ffd76a' });
        g.text.label('tên ông Volta', 960, 330, { size: 40, color: '#fff0c6', alpha: g.p(t, CUE3[4] + 0.4, CUE3[4] + 1.2), box: true });
        g.text.label('con cháu của chiếc pin đầu tiên', 960, 850 - 40, { size: 38, color: '#cfeaff', alpha: g.p(t, CUE3[3] + 1.4, CUE3[3] + 2.4), box: true });
      }, { rim: '#9fd0ff' });
      void S;
      g.text.era('Pin đầu tiên', g.p(t, 0.2, 1) * (1 - g.p(t, 4.6, 5.4)), { sub: 'năm 1800 · Alessandro Volta' });
      return;
    }

    // ---------------- b4: the bulb ----------------
    if (b === 3) {
      const lit = g.p(t, CUE4[2] - 0.1, CUE4[2] + 0.3, 'linear');
      const fl = (t0, d = 0.3) => flashK(t, t0, d) > 0 ? 0.75 : 0;
      const level = Math.max(lit, fl(6.3), fl(7.4));
      // dark room first, the street comes in from the left window later
      const gr = ctx.createLinearGradient(0, 0, 0, 1080); gr.addColorStop(0, '#0a0814'); gr.addColorStop(1, '#1e1626'); ctx.fillStyle = gr; ctx.fillRect(0, 0, 1920, 1080);
      const streetK = g.p(t, CUE4[2] + 0.5, CUE4[2] + 1.5);
      if (streetK > 0) { ctx.save(); ctx.globalAlpha *= streetK; streetWindows(g, t, T); ctx.restore(); }
      // inventors row
      const inv = g.p(t, 0.3, 1.2) * (1 - g.p(t, CUE4[1] - 0.3, CUE4[1] + 0.5));
      if (inv > 0) {
        ctx.save(); ctx.globalAlpha *= inv;
        const names = ['Davy', 'Swan', 'Edison', '…và nhiều người khác'];
        [[320, 0], [640, 1], [960, 2], [1360, 3]].forEach(([x, i]) => {
          const S = g.stepped(T, 8);
          ctx.fillStyle = '#2a1e1a'; ctx.fillRect(x - 130, 800, 260, 18);
          L.person(g, x, 800, 300, { color: '#0d0810', rim: 'rgba(255,200,140,0.9)', pose: 'hold', hat: i === 2 ? 'cap' : 'none', t: S + i, dir: i % 2 ? -1 : 1, tunic: ['#4a6a8a', '#8a4a4a', '#4a8a6a', '#6a5a8a'][i] });
          const flick = Math.sin(S * 9 + i * 2) > 0.2 ? 1 : 0;
          bulbArt(g, x + (i % 2 ? -90 : 90), 700, 0.35, flick * 0.35, T);
          g.text.label(names[i], x, 880 - 70, { size: i === 3 ? 30 : 38, color: '#fff0c6', alpha: 1, box: true });
        });
        ctx.restore();
      }
      // the big bulb
      const bx = lerp(960, 560, g.p(t, CUE4[2] - 0.4, CUE4[2] + 1.0, 'inOutCubic'));
      const bulbA = g.p(t, CUE4[1] - 0.5, CUE4[1] + 0.2);
      if (bulbA > 0) {
        ctx.save(); ctx.globalAlpha *= bulbA;
        ctx.fillStyle = '#3a2418'; ctx.fillRect(bx - 150, 790, 300, 22);
        bulbArt(g, bx, 790, 1.7, level, T);
        ctx.restore();
      }
      L.chip(g, 'năm 1879 · Edison và đội của ông', 560, 190, { size: 36, alpha: g.p(t, CUE4[2] + 0.4, CUE4[2] + 1.4), border: '#ffd76a' });
      L.chip(g, 'sáng thật lâu!', 560, 260, { size: 32, alpha: g.p(t, CUE4[2] + 1.6, CUE4[2] + 2.4), border: '#ffe2a8' });
      L.frame(g, 'bulbphoto', 1590, 650, 220, g.p(t, 11.0, 12.0) * (1 - g.p(t, CUE4[3] - 0.4, CUE4[3] + 0.3)), { caption: 'bóng đèn năm 1879', tilt: 0.04, maxH: 300, captionSize: 20 });
      // candidates for the filament
      const kk = g.p(t, CUE4[3], CUE4[3] + 0.6);
      if (kk > 0) {
        const names = ['tre', 'chỉ', 'giấy', 'dây'];
        const pos = [[1010, 420], [1180, 560], [1010, 700], [840, 560]];
        names.forEach((n, i) => { candidateIcon(g, n, pos[i][0] + 330, pos[i][1], 1.2, L.pop(g, t, CUE4[3] + 0.2 + i * 0.45, 0.5), T); g.text.label(n, pos[i][0] + 330, pos[i][1] + 78, { size: 30, color: '#fff0c6', alpha: g.p(t, CUE4[3] + 0.5 + i * 0.45, CUE4[3] + 1.1 + i * 0.45), box: true }); });
        g.text.label('hàng nghìn thứ, kể cả sợi tre!', 1340, 250, { size: 40, color: '#ffe08a', alpha: g.p(t, CUE4[3] + 0.2, CUE4[3] + 1.2), box: true });
      }
      g.text.era('Đèn điện', g.p(t, 0.2, 1) * (1 - g.p(t, 4.6, 5.4)), { sub: 'nhiều nhà phát minh cùng thử' });
      return;
    }

    // ---------------- b5: the telephone ----------------
    {
      const toCity = g.p(t, CUE5[3] - 0.4, CUE5[3] + 0.5, 'linear');
      const toGlobe = g.p(t, CUE5[3] + 3.4, CUE5[3] + 4.2, 'linear');
      const S = g.stepped(T, 10);
      // two rooms
      const bg = ctx.createLinearGradient(0, 0, 0, 1080); bg.addColorStop(0, '#120e22'); bg.addColorStop(1, '#2a1e30'); ctx.fillStyle = bg; ctx.fillRect(0, 0, 1920, 1080);
      room(g, 160, 150, 740, 700, '#4a3250', '#2a1c24', '#ffd890');
      room(g, 1020, 150, 740, 700, '#2a4a58', '#1c2a2e', '#ffd890');
      g.fx.glow(530, 320, 300, '#ffc070', 0.25); g.fx.glow(1390, 320, 300, '#ffc070', 0.25);
      ctx.fillStyle = '#1a1220'; ctx.fillRect(900, 150, 120, 700);
      // devices + people
      telephone(g, 690, 640, 1.2, 1);
      telephone(g, 1230, 640, 1.2, -1);
      ctx.fillStyle = '#3a2418'; ctx.fillRect(560, 640, 220, 14); ctx.fillRect(570, 654, 14, 190); ctx.fillRect(760, 654, 14, 190);
      ctx.fillRect(1160, 640, 220, 14); ctx.fillRect(1170, 654, 14, 190); ctx.fillRect(1360, 654, 14, 190);
      const speak = g.p(t, CUE5[1] - 0.2, CUE5[1] + 0.6);
      L.person(g, 480, 850, 330, { color: '#08040c', rim: 'rgba(255,200,140,0.9)', pose: 'forward', hat: 'none', t: S, dir: 1, tunic: '#8a5a3a' });
      L.person(g, 1440, 850, 330, { color: '#08040c', rim: 'rgba(255,200,140,0.9)', pose: 'hold', hat: 'cap', t: S, dir: -1, tunic: '#3a6a8a', alpha: 1 });
      // wire
      L.strokeRoute(g, wireRt, 1, { color: '#3a2a1a', width: 7, dash: null, glow: null });
      // speech rings out of the funnel
      const ring = g.p(t, CUE5[1] - 0.2, CUE5[1] + 2.2, 'linear');
      for (let i = 0; i < 3 && speak > 0; i++) { const k = ((T * 1.2 + i / 3) % 1); ctx.save(); ctx.strokeStyle = `rgba(230,245,255,${0.6 * (1 - k)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(760, 640, 20 + 70 * k, -0.9, 0.9); ctx.stroke(); ctx.restore(); }
      void ring;
      // voice travels along the wire
      const vp = g.p(t, CUE5[2], CUE5[2] + 2.6, 'linear');
      if (vp > 0 && vp < 1.4) wireVoice(g, Math.min(1, g.stepped(vp, 8)), T, 1 - g.p(t, CUE5[2] + 2.6, CUE5[2] + 3.4));
      // chips
      L.chip(g, 'năm 1876 · Bell', 700, 110, { size: 36, alpha: g.p(t, 0.3, 1.3) * (1 - toCity), border: '#ffd76a' });
      L.chip(g, '“Ông Oát-xơn, mời ông sang đây!”', 960, 900 - 90, { size: 32, alpha: g.p(t, CUE5[1] + 0.2, CUE5[1] + 1.2) * (1 - toCity), border: '#7ad0ff' });
      L.chip(g, 'Watson ở phòng bên', 1390, 110, { size: 34, alpha: g.p(t, CUE5[1], CUE5[1] + 1) * (1 - toCity), border: '#8fe0a8' });
      L.frame(g, 'phone', 1580, 740, 230, g.p(t, 2.4, 3.4) * (1 - g.p(t, CUE5[1] - 0.4, CUE5[1] + 0.3)), { caption: 'điện thoại đời đầu', tilt: -0.03, maxH: 220, captionSize: 20 });
      L.wipe(g, g.ease.inOutCubic(toCity), () => poleCity(g, t - CUE5[3], T), { rim: '#7ad0ff' });
      if (toCity > 0.6) g.text.label('dây điện lan khắp thành phố', 960, 190, { size: 44, color: '#fff0c6', alpha: g.p(t, CUE5[3] + 0.4, CUE5[3] + 1.4) * (1 - toGlobe), box: true });
      L.wipe(g, g.ease.inOutCubic(toGlobe), () => {
        const bg2 = ctx.createLinearGradient(0, 0, 0, 1080); bg2.addColorStop(0, '#04060f'); bg2.addColorStop(1, '#0a1020'); ctx.fillStyle = bg2; ctx.fillRect(0, 0, 1920, 1080);
        g.fx.starfield({ seed: 's5-gs', count: 280, t: T, drift: { x: -2, y: 0 }, twinkle: 0.8, depth: 0.3 });
        L.globe(g, 960, 500, 330, 100 - T * 3, 22, { night: 1, lights: 1, atmosphere: '#4a7ac8' });
        g.text.label('đêm đến, Trái Đất lấp lánh ánh đèn', 960, 120, { size: 46, color: '#ffe8b0', alpha: g.p(t, CUE5[3] + 4.0, CUE5[3] + 5.0), box: true });
        L.chip(g, 'sáng hơn · nhanh hơn · gần hơn', 960, 880 - 60, { size: 36, alpha: g.p(t, CUE5[3] + 4.6, CUE5[3] + 5.6), border: '#ffd76a' });
      }, { rim: '#9fd0ff' });
      if (toCity < 0.3) g.text.era('Chiếc điện thoại', g.p(t, 0.2, 1) * (1 - g.p(t, 4, 5)), { sub: 'tiếng nói chạy theo dây' });
    }
  },
};
