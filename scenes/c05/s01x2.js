/**
 * scenes/c05/s01x2.js — explore "Coelophysis bay lên vũ trụ!" (c05s01x2), parent c05s01 (from beat 2).
 *
 * Role:      scene module (spec §3.1). b1 1947, New Mexico (Mỹ): a red-rock hillside dig and a block cut
 *            away that shows a jumble of many slender skeletons, a counter "hàng trăm con!", and a
 *            hedged flood wave ("có thể một trận lũ…") · b2 an x-ray of Coelophysis: hollow bones glow like a
 *            bird's, the big eye is ringed, and a balance scale levels a 3 m Coelophysis against a
 *            6-year-old child ("khoảng 20 kg") · b3 1998: the REAL Endeavour launch photo, a skull in a padded
 *            box, then a shuttle docks at a space station while the skull floats in zero-g: "khủng long
 *            thứ hai từng lên vũ trụ".
 * Inputs:    render(g, b, t, S); images coelo = c05/coelophysis, launch = c05/endeavour_launch
 *            (NASA KSC, read-only); helpers ./_explore_wp2.js and ./_lib.js. Times follow the
 *            narration sentences (content/explore/c05.json + manifest durations).
 * Outputs:   default export scene module.
 * Invariants: pure and deterministic render(g,b,t,S); the bone-jumble block is baked once via g.layer;
 *            t may exceed duration (idle loops keep moving through g.time); < ~1,000 primitives per frame.
 * Failure:   a missing image shows the engine placeholder; the scene still renders.
 */
import { L, TAU, win, plate, badlands, herder, skeleton, imageBox, COELO_SKEL } from './_explore_wp2.js';

const BLOCK = { x: 360, y: 300, w: 800, h: 470 };
const SCALE = { x: 1560, y: 600 };

function build(S, g) {
  const r = g.rng('c05s01x2');
  S.jumble = Array.from({ length: 42 }, (_, i) => ({ x: r(), y: r(), rot: (r() - 0.5) * 2.6, len: 120 + r() * 80, flip: r() < 0.5 ? -1 : 1, c: i % 3 }));
  S.dust = Array.from({ length: 44 }, () => ({ x: r() * 1920, y: r() * 1080, s: 1 + r() * 2.2, ph: r() * TAU, sp: 0.2 + r() * 0.5 }));
}

/** Baked rock slab with many thin skeletons seen in cross-section. */
function blockLayer(g, S) {
  return g.layer('c05s01x2:block', BLOCK.w + 60, BLOCK.h + 60, (c) => {
    c.translate(30, 30);
    const { w, h } = BLOCK;
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#c4724e'); gr.addColorStop(0.5, '#a95a40'); gr.addColorStop(1, '#8a4636');
    c.fillStyle = gr;
    c.beginPath(); c.roundRect(0, 0, w, h, 16); c.fill();
    c.save();
    c.beginPath(); c.roundRect(0, 0, w, h, 16); c.clip();
    c.strokeStyle = 'rgba(60,24,18,0.3)'; c.lineWidth = 3;
    for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(0, i * h / 8 + 4 * Math.sin(i)); c.lineTo(w, i * h / 8 - 6 * Math.cos(i)); c.stroke(); }
    const meta = { ground: 0.99 };
    void meta;
    for (const q of S.jumble) {
      c.save();
      c.translate(40 + q.x * (w - 80), 40 + q.y * (h - 80));
      c.rotate(q.rot);
      c.scale(q.flip, 1);
      const box = { x: -q.len / 2, y: -q.len * 0.19, w: q.len, h: q.len * 0.383 };
      skeleton(g, COELO_SKEL, box, 1, { ctx: c, color: q.c === 0 ? '#f6eed6' : (q.c === 1 ? '#ecdfbd' : '#fff6e0'), edge: '#6a4a2e', wScale: 1.7, minW: 3.4 });
      c.restore();
    }
    const sh = c.createLinearGradient(0, 0, w, 0);
    sh.addColorStop(0, 'rgba(255,220,180,0.1)'); sh.addColorStop(1, 'rgba(30,10,20,0.35)');
    c.fillStyle = sh; c.fillRect(0, 0, w, h);
    c.restore();
    c.strokeStyle = '#5a2a1e'; c.lineWidth = 6;
    c.beginPath(); c.roundRect(0, 0, w, h, 16); c.stroke();
  });
}

const warm = (g, a) => L.wash(g, '#c85a36', a);

function beat1(g, S, t, intro = false) {
  const T = g.time;
  const ctx = g.ctx;
  const cam = L.pan(T, { ax: 26, ay: 4 });
  const env = badlands(g, cam, T, { pal: { top: '#3a4f80', mid: '#d99a74', low: '#f6d4a6', haze: '#efc08e', sun: '#fff1c9', far: '#c9906a' } });
  env.sky(); env.far(); env.ground(); env.mid();
  warm(g, 0.2);
  // quarry: the cut-out block on a pale slab
  const ba = intro ? 1 : g.p(t, 0.6, 2.0, 'outCubic');
  const bx = BLOCK.x - 30, by = BLOCK.y - 30 + 40 * (1 - ba);
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(BLOCK.x + BLOCK.w / 2, BLOCK.y + BLOCK.h + 36, BLOCK.w * 0.58, 26, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = ba;
  ctx.drawImage(blockLayer(g, S), bx, by);
  ctx.restore();
  // workers with brushes
  herder(g, 270, 858, 215, 0, false, { alpha: ba, color: '#1d1410' });
  herder(g, 1260, 858, 205, 0, false, { alpha: ba, color: '#1d1410', facing: -1 });
  g.text.label('New Mexico · Mỹ · năm 1947', 760, 150, { size: 50, color: '#fff3e6', alpha: win(g, t, 0.6, 1.6, 5.2, 6.0), box: true });
  // counter
  const ca = g.p(t, 5.5, 6.5);
  if (ca > 0) {
    const n = Math.min(300, Math.floor(g.p(g.stepped(t, 8), 6.0, 11.6, 'linear') * 300));
    L.chip(g, n >= 300 ? 'Hàng trăm con!' : `Đã thấy: ${n} bộ xương...`, 760, 150, { size: 48, alpha: ca, border: '#ffe2a8', icon: '🦴' });
  }
  // a gentle flood wave (hedged: "có thể")
  const fa = g.p(t, 12.5, 13.6);
  if (fa > 0) {
    const sweep = g.p(t, 12.8, 17.4, 'inOutSine');
    ctx.save();
    ctx.globalAlpha = fa * 0.8;
    ctx.beginPath(); ctx.roundRect(BLOCK.x, BLOCK.y, BLOCK.w, BLOCK.h, 16); ctx.clip();
    const wy = BLOCK.y + BLOCK.h - 60;
    const gr = ctx.createLinearGradient(0, wy - 40, 0, wy + 70);
    gr.addColorStop(0, 'rgba(120,200,255,0.0)'); gr.addColorStop(0.3, 'rgba(120,200,255,0.55)'); gr.addColorStop(1, 'rgba(60,140,220,0.7)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(BLOCK.x, wy + 70);
    for (let x = 0; x <= BLOCK.w; x += 16) ctx.lineTo(BLOCK.x + x, wy + 12 * Math.sin(x / 50 + T * 2.4) - 24 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x / BLOCK.w) * 1.2 - sweep * 0.2 + 0.1))));
    ctx.lineTo(BLOCK.x + BLOCK.w, wy + 70); ctx.closePath(); ctx.fill();
    ctx.restore();
    // arrows showing the water flowing
    ctx.save();
    ctx.globalAlpha = fa; ctx.strokeStyle = '#bfe8ff'; ctx.fillStyle = '#bfe8ff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const x0 = 1210 + ((T * 40 + i * 50) % 150), y0 = 520 + i * 62;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 - 60, y0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0 - 66, y0); ctx.lineTo(x0 - 48, y0 - 10); ctx.lineTo(x0 - 48, y0 + 10); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    L.chip(g, 'Có thể một trận lũ đã đưa chúng đến', 1500, 440, { size: 32, alpha: fa, border: '#bfe8ff', icon: '🌊' });
    L.chip(g, 'và chôn cùng một chỗ', 1500, 500, { size: 32, alpha: fa, border: '#bfe8ff' });
  }
  L.motes(g, T, { count: 40, color: '#f6d8b8', alpha: 0.35, wind: 16, y0: 300, y1: 900, seed: 'x2-motes' });
  if (t < 1.8) plate(g, 'Coelophysis', 'hàng trăm bộ xương trong một khối đá', g.p(t, 0.3, 1.0) * (1 - g.p(t, 1.4, 1.8)));
}

function xrayBg(g, T) {
  const ctx = g.ctx;
  const gr = ctx.createLinearGradient(0, 0, 0, 1080);
  gr.addColorStop(0, '#031020'); gr.addColorStop(1, '#06203a');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 1920, 1080);
  ctx.save();
  ctx.globalAlpha = 0.07; ctx.strokeStyle = '#7fd0ff'; ctx.lineWidth = 2;
  for (let y = (T * 24) % 40; y < 1080; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1920, y); ctx.stroke(); }
  ctx.restore();
  g.fx.glow(760, 560, 700, '#2a7acc', 0.15);
}

function scale(g, x, y, tilt, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#8a98b0'; ctx.strokeStyle = '#cfd8e8'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x - 50, y + 260); ctx.lineTo(x, y); ctx.lineTo(x + 50, y + 260); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6e7c96'; ctx.beginPath(); ctx.roundRect(x - 110, y + 250, 220, 24, 10); ctx.fill();
  const L2 = 235;
  const ax = x - Math.cos(tilt) * L2, ay = y + Math.sin(tilt) * -L2 * -1, bx = x + Math.cos(tilt) * L2, by = y - Math.sin(tilt) * L2 * -1;
  ctx.strokeStyle = '#e6ecf8'; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  ctx.fillStyle = '#ffe2a8'; ctx.beginPath(); ctx.arc(x, y, 16, 0, TAU); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#cfd8e8';
  for (const [px, py] of [[ax, ay], [bx, by]]) {
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 70, py + 130); ctx.moveTo(px, py); ctx.lineTo(px + 70, py + 130); ctx.stroke();
    ctx.fillStyle = '#9fb0cc'; ctx.beginPath(); ctx.ellipse(px, py + 134, 96, 18, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
  return { a: { x: ax, y: ay + 130 }, b: { x: bx, y: by + 130 } };
}

function beat2(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  xrayBg(g, T);
  const meta = g.meta('coelo');
  const len = 1160, cx = 700, cy = 850;
  const box = imageBox(meta, cx, cy, len);
  const sa = g.p(t, 0.3, 1.4);
  // faint body silhouette (flesh), then the glowing hollow bones
  L.animal(g, 'coelo', { x: cx, y: cy, length: len, facing: 'right', t: g.stepped(T, 8), alpha: 0.9 * sa, silhouette: 0.9, silhouetteColor: '#1f5a98', shadow: false, tail: { amp: 0.03, hz: 0.5 }, head: { lift: 0.03 } });
  g.fx.glow(cx, cy - 190, 560, '#2a7acc', 0.2 * sa);
  skeleton(g, COELO_SKEL, box, 1, { hollow: true, glow: '#bfe8ff', alpha: sa * (0.85 + 0.15 * Math.sin(T * 2)), wScale: 1.25 });
  // a scanning line sweeps over the body
  ctx.save(); ctx.globalAlpha = 0.5 * sa; ctx.fillStyle = '#7fd0ff'; ctx.fillRect(110 + ((T * 260) % 1180), 380, 3, 480); ctx.restore();
  g.text.label('Tia X: nhìn xuyên qua cơ thể', 760, 120, { size: 48, color: '#cfeaff', alpha: win(g, t, 0.6, 1.6, 4.0, 4.8), box: true });
  g.text.label('dài ≈ 3 m, nặng ≈ 20 kg', 760, 120, { size: 48, color: '#cfeaff', alpha: win(g, t, 1.2, 2.0, 4.2, 4.8) * 0, box: true });
  // hollow bone = like a bird's: cross-section inset
  const ia = g.p(t, 5.4, 6.6);
  if (ia > 0) {
    ctx.save();
    ctx.globalAlpha = ia;
    const px = 400, py = 250;
    ctx.fillStyle = 'rgba(4,16,36,0.85)'; ctx.strokeStyle = '#7fd0ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(px - 270, py - 120, 540, 240, 22); ctx.fill(); ctx.stroke();
    // hollow vs solid
    ctx.fillStyle = '#e8f6ff'; ctx.beginPath(); ctx.arc(px - 120, py - 10, 56, 0, TAU); ctx.fill();
    ctx.fillStyle = '#031020'; ctx.beginPath(); ctx.arc(px - 120, py - 10, 36, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8f6ff'; ctx.beginPath(); ctx.arc(px + 120, py - 10, 56, 0, TAU); ctx.fill();
    ctx.restore();
    g.text.label('rỗng, nhẹ', px - 120, py + 90, { size: 30, color: '#cfeaff', alpha: ia });
    g.text.label('đặc, nặng', px + 120, py + 90, { size: 30, color: '#9fb4cc', alpha: ia });
    L.chip(g, 'Xương rỗng như xương chim', px, py - 150, { size: 32, alpha: ia, border: '#7fd0ff' });
  }
  // the big eye
  const ea = g.p(t, 7.5, 8.5);
  if (ea > 0) {
    const ex = box.x + 0.945 * box.w, ey = box.y + 0.08 * box.h + 2;
    const pu = 0.5 + 0.5 * Math.sin(T * 4);
    ctx.save();
    ctx.globalAlpha = ea; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 4; ctx.setLineDash([8, 7]); ctx.lineDashOffset = -T * 14;
    ctx.beginPath(); ctx.arc(ex, ey, 40 + 6 * pu, 0, TAU); ctx.stroke();
    ctx.restore();
    L.chip(g, 'Mắt to để thấy con mồi nhỏ', ex - 330, ey - 120, { size: 32, alpha: ea, border: '#ffe2a8', icon: '👁' });
  }
  // balance: Coelophysis vs a 6-year-old
  const ba = g.p(t, 9.7, 10.7);
  if (ba > 0) {
    const tilt = (1 - g.p(t, 10.0, 11.2, 'outElastic')) * 0.22 + 0.012 * Math.sin(T * 1.6) * g.p(t, 11.2, 12, 'linear');
    // left pan carries Coelophysis, right pan the child (the beam levels out)
    ctx.save(); ctx.globalAlpha = 0.0; ctx.restore();
    const pans = scale(g, SCALE.x, SCALE.y - 160, tilt, ba);
    if (pans) {
      L.animal(g, 'coelo', { x: pans.a.x, y: pans.a.y - 4, length: 215, facing: 'right', t: g.stepped(T, 8), alpha: ba, shadow: false });
      L.child(g, pans.b.x, pans.b.y - 4, 150, { alpha: ba, t: T, color: '#cfe8ff', rim: 'rgba(120,200,255,0.8)' });
    }
    L.chip(g, 'khoảng 20 kg = một bạn 6 tuổi', SCALE.x, 330, { size: 34, alpha: ba, border: '#ffe2a8', icon: '⚖' });
  }
}

function skull(g, x, y, len, rot, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(len / 200, len / 200);
  ctx.fillStyle = '#f1e6c8'; ctx.strokeStyle = '#8c7a54'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-90, -24); ctx.quadraticCurveTo(-20, -52, 60, -30); ctx.quadraticCurveTo(100, -22, 102, -6); ctx.lineTo(96, 6); ctx.quadraticCurveTo(40, 14, 10, 22); ctx.quadraticCurveTo(-30, 46, -80, 34); ctx.quadraticCurveTo(-98, 14, -90, -24);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2a2218'; ctx.beginPath(); ctx.ellipse(18, -14, 15, 12, 0, 0, TAU); ctx.fill();            // eye socket
  ctx.beginPath(); ctx.ellipse(-30, -6, 9, 15, 0.2, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#8c7a54'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) { const tx = 36 + i * 7; ctx.beginPath(); ctx.moveTo(tx, 7 - i * 0.4); ctx.lineTo(tx + 3, 16 - i * 0.2); ctx.lineTo(tx + 6, 6 - i * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

function shuttle(g, x, y, len, rot = 0, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(len / 300, len / 300);
  ctx.fillStyle = '#eef1f7'; ctx.strokeStyle = '#8f99ac'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(150, 0); ctx.quadraticCurveTo(130, -26, 60, -30); ctx.lineTo(-120, -30); ctx.lineTo(-150, -8); ctx.lineTo(-150, 22); ctx.lineTo(60, 22); ctx.quadraticCurveTo(130, 20, 150, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d6dbe6'; ctx.beginPath(); ctx.moveTo(-110, -30); ctx.lineTo(-150, -86); ctx.lineTo(-100, -86); ctx.lineTo(-60, -30); ctx.closePath(); ctx.fill(); ctx.stroke();   // tail fin
  ctx.fillStyle = '#1b2438'; ctx.beginPath(); ctx.moveTo(60, 22); ctx.lineTo(-120, 22); ctx.lineTo(-60, 60); ctx.lineTo(40, 40); ctx.closePath(); ctx.fill();                          // wing
  ctx.fillStyle = '#3a4a68'; ctx.beginPath(); ctx.moveTo(112, -14); ctx.lineTo(80, -24); ctx.lineTo(88, -10); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function station(g, x, y, s, T, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#c7cedb'; ctx.strokeStyle = '#7b8498'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(-200, -10, 400, 20, 8); ctx.fill(); ctx.stroke();
  for (const [mx, mw] of [[-90, 120], [60, 100]]) { ctx.beginPath(); ctx.roundRect(mx, -42, mw, 84, 22); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#e6b84a'; ctx.strokeStyle = '#8a6a1a';
  for (const [px, py] of [[-190, -150], [-190, 50], [150, -150], [150, 50]]) {
    ctx.beginPath(); ctx.rect(px, py, 40, 110); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(80,50,10,0.5)'; ctx.lineWidth = 1.5;
    for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(px, py + k * 27); ctx.lineTo(px + 40, py + k * 27); ctx.stroke(); }
    ctx.lineWidth = 3; ctx.strokeStyle = '#8a6a1a';
  }
  ctx.restore();
  g.fx.glow(x, y, 220 * s, '#9fc0ff', 0.12 * a * (0.8 + 0.2 * Math.sin(T)));
}

function beat3(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  const space = g.p(t, 6.6, 8.4, 'inOutSine');
  // ---- phase A: launch photo + padded box ----
  if (space < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - space;
    ctx.fillStyle = '#0a0f1c'; ctx.fillRect(0, 0, 1920, 1080);
    const sh = g.shake(t, 3.0, 4.0, 7, 'x2-launch');
    const px = 170, py = 140, pw = 540, ph = 660;
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 18); ctx.clip();
    const k = 1 + 0.04 * g.p(t, 3.0, 7.0, 'linear');
    ctx.translate(px + pw / 2, py + ph / 2); ctx.scale(k, k);
    ctx.drawImage(g.img('launch'), -pw / 2, -ph / 2 - 20, pw, pw * (2280 / 1824));
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,226,168,0.9)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 18); ctx.stroke();
    g.fx.glow(px + 270, py + 580, 290, '#ffb060', 0.35 * g.p(t, 3.0, 3.6));
    // padded box
    const bx = 900, by = 300, bw = 640, bh = 380;
    const ba = g.p(t, 0.5, 1.6);
    ctx.globalAlpha = (1 - space) * ba;
    ctx.fillStyle = '#6a4a34'; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 22); ctx.fill();
    ctx.fillStyle = '#e6b6c2';
    ctx.beginPath(); ctx.roundRect(bx + 22, by + 22, bw - 44, bh - 44, 16); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(bx + 80 + i * 96, by + 90 + j * 100, 22, 0, TAU); ctx.fill(); }
    skull(g, bx + bw / 2, by + bh / 2 + 4, 380, 0, (1 - space) * ba);
    ctx.restore();
    g.text.label('Tàu con thoi Endeavour · 1998', 440, 100, { size: 40, color: '#fff3dc', alpha: win(g, t, 2.0, 3.0, 6.0, 6.8) * (1 - space), box: true });
    g.text.label('Hộp sọ Coelophysis trong hộp lót êm', 1220, 750, { size: 40, color: '#ffe0e8', alpha: win(g, t, 0.8, 1.8, 6.0, 6.8) * (1 - space), box: true });
  }
  // ---- phase B: orbit ----
  if (space > 0) {
    ctx.save();
    ctx.globalAlpha = space;
    const gr = ctx.createLinearGradient(0, 0, 0, 1080);
    gr.addColorStop(0, '#01020a'); gr.addColorStop(1, '#0a1630');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 1920, 1080);
    g.fx.starfield({ seed: 'x2-orbit', count: 220, t: T, depth: 1, twinkle: 0.6, alpha: 0.9, drift: { x: -8, y: 0 } });
    // Earth limb
    const eg = ctx.createRadialGradient(960, 2300, 1100, 960, 2300, 1450);
    eg.addColorStop(0, '#2a78c8'); eg.addColorStop(0.7, '#1b4f96'); eg.addColorStop(1, 'rgba(40,110,200,0)');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(960, 2300, 1450, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(150,210,255,0.55)'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(960, 2300, 1262, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = space;
    station(g, 1560, 360, 1.15, T, space);
    const dock = g.p(t, 8.0, 13.0, 'inOutSine');
    const sx = g.lerp(260, 1300, dock), sy = g.lerp(470, 372 + 8 * Math.sin(T * 0.7), dock);
    shuttle(g, sx, sy, 300, 0.04 * Math.sin(T * 0.6), space);
    // zero-g porthole with the floating skull
    const px = 620, py = 590, pr = 190;
    ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); const pg = ctx.createRadialGradient(px, py - 40, 20, px, py, pr); pg.addColorStop(0, '#34507a'); pg.addColorStop(1, '#162238'); ctx.fillStyle = pg; ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.clip();
    const fl = g.p(t, 8.6, 9.8);
    ctx.fillStyle = 'rgba(160,190,230,0.12)'; ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    for (const q of S.dust.slice(0, 22)) { ctx.globalAlpha = 0.5 * fl; ctx.fillStyle = '#e8f0ff'; ctx.fillRect(px - pr + (q.x % (pr * 2)) + 10 * Math.sin(T * q.sp + q.ph), py - pr + (q.y % (pr * 2)) + 10 * Math.cos(T * q.sp + q.ph), q.s, q.s); }
    ctx.globalAlpha = 1;
    const sk = fl * (1 - 0.0);
    skull(g, px + 24 * Math.sin(T * 0.7), py - 16 + 20 * Math.sin(T * 0.9 + 1), 230, 0.35 * Math.sin(T * 0.5) - 0.1, sk);
    ctx.restore();
    ctx.strokeStyle = '#aab6cc'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py, pr - 12, 0, TAU); ctx.stroke();
    ctx.restore();
    L.chip(g, 'Trôi lơ lửng — không trọng lực', px + pr + 28, py, { size: 32, align: 'left', alpha: g.p(t, 9.2, 10.2) * space, border: '#9fc0ff', icon: '🧑‍🚀' });
    g.text.label('Tàu con thoi cập trạm vũ trụ', 1300, 150, { size: 44, color: '#eaf1ff', alpha: win(g, t, 8.6, 9.6, 13.4, 14.2) * space, box: true });
  }
  const na = g.p(t, 13.8, 14.8);
  if (na > 0) {
    L.chip(g, 'Khủng long thứ hai từng lên vũ trụ!', 960, 820, { size: 44, alpha: na, border: '#ffe2a8', icon: '🚀' });
  }
}

export default {
  id: 'c05s01x2',
  images: { coelo: 'c05/coelophysis', launch: 'c05/endeavour_launch' },
  ambient: { name: 'wind', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 11, hint: 'Bấm để soi xương bằng tia X', hotspot: { x: 760, y: 480 },
      sfx: [{ at: 0.8, name: 'thud', opts: { size: 'small', vol: 0.45 } }, { at: 6.0, name: 'pop', opts: { vol: 0.25 } }, { at: 8.5, name: 'pop', opts: { vol: 0.25 } }, { at: 11.6, name: 'chime', opts: { vol: 0.4 } }, { at: 12.7, name: 'water', opts: { dur: 3, vol: 0.2 } }] },
    { id: 'b2', duration: 11, hint: 'Bấm để Coelophysis lên vũ trụ', hotspot: { x: 740, y: 640 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.3 } }, { at: 5.5, name: 'pop', opts: { vol: 0.3 } }, { at: 7.6, name: 'pop', opts: { vol: 0.3 } }, { at: 10.0, name: 'chime', opts: { vol: 0.4 } }] },
    { id: 'b3', duration: 11, hint: 'Bấm để kết thúc', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 3.0, name: 'rumble', opts: { dur: 3, vol: 0.55 } }, { at: 3.1, name: 'boom', opts: { vol: 0.4 } }, { at: 7.6, name: 'whoosh', opts: { vol: 0.3 } }, { at: 9.0, name: 'chime', opts: { vol: 0.4 } }, { at: 13.9, name: 'sparkle', opts: { vol: 0.4 } }] },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    if (b < 0) { beat1(g, S, 0, true); plate(g, 'Coelophysis', 'hàng trăm bộ xương trong một khối đá', g.p(t, 0.3, 1.2)); return; }
    if (b === 0) { beat1(g, S, t); return; }
    if (b === 1) { beat2(g, t); return; }
    beat3(g, S, t);
  },
};
