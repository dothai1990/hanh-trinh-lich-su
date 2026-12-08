/**
 * scenes/c05/s04x1.js — explore c05s04x1 "Sue – bộ xương T-rex nổi tiếng nhất" (parent c05s04, beats 1–2).
 *
 * Role:      b1 REVEAL beat (sand cover): under the cover, a sun-baked badlands cliff in South Dakota with a huge skull
 *               and backbone in the rock (the frame at t = 0 already shows it). After the scratch: a woman explorer
 *               (Sue Hendrickson, silhouette) walks in and points, "1990", and the name Sue pops on the skull;
 *            b2 an infographic board of Sue's numbers, each with a prop: 90 % of the skeleton fills in, the skull
 *               (~1,5 m) stands taller than the child, 12,3 m body line, 28 candles for ~28 years;
 *            b3 the Field Museum hall in Chicago (photo c05/sue_skeleton, CC BY-SA): visitors look up, the real
 *               skull sits apart in a glass case, the mounted skull is a lighter copy.
 * Inputs:    scene contract (spec §3.1); images tyrannosaurus, sue (photo); narration content/explore/c05.json
 *            (c05s04x1). Event times follow the mp3 sentence timing (b1 counts from the moment the cover dissolves).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; no gore: fossils and silhouettes only; idle loops for any t.
 * Failure:   missing image -> engine placeholder.
 */
import { L, TAU, W, H, FONT, sm, blueprint, panel, rr, star, bone, strataBlock, person, kid, trexSkull, numberCard } from './_explore_wp3.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const sfxB1 = [
  { at: 0.3, name: 'sparkle', opts: { vol: 0.5 } }, { at: 0.6, name: 'thud', opts: { size: 'small', vol: 0.3 } },
  { at: 1.5, name: 'wind', opts: { dur: 8, vol: 0.2 } },
  { at: 11.0, name: 'chime', opts: { vol: 0.3 } }, { at: 16.4, name: 'pop', opts: { vol: 0.45 } }, { at: 16.6, name: 'sparkle', opts: { vol: 0.4 } },
];
const sfxB2 = [
  { at: 0.4, name: 'whoosh', opts: { vol: 0.25 } },
  { at: 3.9, name: 'pop', opts: { vol: 0.4 } }, { at: 5.0, name: 'chime', opts: { vol: 0.25, pitch: 0.9 } },
  { at: 7.0, name: 'pop', opts: { vol: 0.4, pitch: 1.1 } }, { at: 9.0, name: 'thud', opts: { size: 'small', vol: 0.4 } },
  { at: 11.8, name: 'pop', opts: { vol: 0.4, pitch: 1.2 } },
  ...Array.from({ length: 14 }, (_, i) => ({ at: 16.4 + i * 0.12, name: 'pop', opts: { vol: 0.15, pitch: 1.1 + i * 0.04 } })),
];
const sfxB3 = [
  { at: 0.4, name: 'hum', opts: { dur: 6, vol: 0.2 } }, { at: 1.0, name: 'chime', opts: { vol: 0.25 } },
  { at: 4.9, name: 'whoosh', opts: { vol: 0.2, pitch: 1.3 } }, { at: 7.8, name: 'chime', opts: { vol: 0.35, pitch: 1.2 } },
  { at: 13.0, name: 'whoosh', opts: { vol: 0.3 } }, { at: 16.2, name: 'sparkle', opts: { vol: 0.4 } },
];

// ---------------------------------------------------------------- b1: the badlands cliff
function badlands(g, T) {
  const ctx = g.ctx;
  const bg = g.layer('sd-badlands', W, H, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 640);
    sky.addColorStop(0, '#6aa6d6'); sky.addColorStop(0.65, '#f2dcae'); sky.addColorStop(1, '#f8e4b8');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    L.ridge(c, 'sd-far', { base: 610, amp: 110, color: '#d9a878', fade: '#ecc99a', freq: 0.35, bottom: 700 });
    L.mesa(c, 250, 700, 420, 170, { seed: 'sdm1', colors: ['#c98a5c', '#e2a974', '#b67654'] });
    L.mesa(c, 1740, 700, 520, 220, { seed: 'sdm2', colors: ['#c98a5c', '#e2a974', '#b67654'] });
    L.ridge(c, 'sd-mid', { base: 720, amp: 60, color: '#d2a06c', fade: '#bd8856', freq: 0.8, bottom: 800 });
    // the cliff face
    c.save();
    c.beginPath(); c.moveTo(380, 880); c.lineTo(420, 330); c.lineTo(640, 190); c.lineTo(1300, 150); c.lineTo(1600, 230); c.lineTo(1660, 880); c.closePath(); c.clip();
    strataBlock(c, 360, 140, 1320, 760, 'utah', 'sd-strata');
    c.fillStyle = 'rgba(255,214,150,0.18)'; c.fillRect(360, 140, 700, 760);
    c.restore();
    c.strokeStyle = 'rgba(80,45,20,0.5)'; c.lineWidth = 6; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(380, 880); c.lineTo(420, 330); c.lineTo(640, 190); c.lineTo(1300, 150); c.lineTo(1600, 230); c.lineTo(1660, 880); c.stroke();
    // ground
    const fl = c.createLinearGradient(0, 860, 0, H); fl.addColorStop(0, '#d9b57e'); fl.addColorStop(1, '#8a6a3e');
    c.fillStyle = fl; c.beginPath(); c.moveTo(0, 880); c.quadraticCurveTo(900, 850, 1920, 890); c.lineTo(1920, H); c.lineTo(0, H); c.closePath(); c.fill();
    const r = g.rng('sd-speck');
    for (let i = 0; i < 400; i++) { const y = 890 + r() * 190; c.fillStyle = r() < 0.5 ? 'rgba(255,240,200,0.3)' : 'rgba(80,50,20,0.25)'; const s = 1 + r() * 4; c.beginPath(); c.ellipse(r() * W, y, s * 1.8, s, 0, 0, TAU); c.fill(); }
    // dry scrub
    for (let i = 0; i < 16; i++) { const x = r() * W, y = 900 + r() * 150; c.strokeStyle = '#8a7a3a'; c.lineWidth = 3; for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + (k - 3) * 9, y - 28 - r() * 20); c.stroke(); } }
  });
  ctx.drawImage(bg, 0, 0, W, H);
  g.fx.glow(260, 90, 800, '#fff2c0', 0.4);
  L.motes(g, T, { count: 40, color: '#fff0c8', alpha: 0.3, wind: 18, y0: 300, y1: 900, seed: 'sd-dust', size: 2.5 });
  // heat shimmer: faint rising lines
  ctx.save(); ctx.strokeStyle = 'rgba(255,240,200,0.07)'; ctx.lineWidth = 5;
  for (let i = 0; i < 8; i++) { const x = 300 + i * 220, y = 860; ctx.beginPath(); for (let s = 0; s <= 10; s++) { const xx = x + Math.sin(T * 1.4 + i + s * 0.7) * 10, yy = y - s * 26; if (s) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); } ctx.stroke(); }
  ctx.restore();
}

function fossilSue(g, x, y, k, T) {
  // skull facing left + backbone and ribs running right (embedded in the rock)
  const c = g.ctx;
  c.save(); c.globalAlpha = k;
  // pale excavated pocket
  c.fillStyle = 'rgba(80,50,30,0.22)';
  c.beginPath(); c.ellipse(x + 380, y + 30, 760, 210, -0.03, 0, TAU); c.fill();
  trexSkull(g, x, y, 640, { color: '#e2d2aa', shade: true, jaw: 0.1 + 0.03 * Math.sin(T * 0.8), rot: 0.03 });
  // backbone
  const pts = [];
  for (let i = 0; i < 26; i++) { const u = i / 25; pts.push({ x: x + 360 + u * 640, y: y - 30 + 30 * Math.sin(u * 2.4) + u * u * 40 }); }
  pts.forEach((p, i) => {
    const s = 22 - 8 * (i / 25);
    c.fillStyle = '#e8dbb5'; c.strokeStyle = 'rgba(70,55,35,0.8)'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(p.x, p.y, s * 0.8, s, 0, 0, TAU); c.fill(); c.stroke();
    c.fillRect(p.x - 3, p.y - s - 22 * (1 - i / 40), 6, 22 * (1 - i / 40));
    if (i > 2 && i < 17) { c.strokeStyle = '#efe3c0'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y + 8); c.quadraticCurveTo(p.x + 30, p.y + 100 - Math.abs(i - 8) * 5, p.x + 6, p.y + 150 - Math.abs(i - 8) * 8); c.stroke(); }
  });
  c.restore();
}

function b1(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  badlands(g, T);
  // shimmer + falling sand grains right after the cover goes
  fossilSue(g, 860, 520, 1, T);
  if (t > 0 && t < 3) g.fx.particles({ seed: 'sd-grains', count: 70, t, origin: { x: 1000, y: 380 }, originSpread: 520, speed: [20, 80], angle: [Math.PI * 0.4, Math.PI * 0.6], life: [1.0, 2.0], size: [2, 5], colors: ['#e8c98a', '#d9b57e'], blend: 'source-over', fade: 'out', alpha: 0.8 });
  const sparkK = g.p(t, 0, 1.0) * (1 - g.p(t, 2.4, 3.4));
  g.fx.glow(900, 520, 520, '#fff0c0', 0.22 * sparkK);
  // explorer walks in (stepped) and points at the skull
  const walk = g.p(t, 10.4, 12.6, 'outQuad');
  const ex = -200 + 560 * walk;
  const moving = walk < 1 && t > 10.4;
  person(g, ex, 930 + (moving ? -4 * Math.abs(Math.sin(t * 9)) : 0), 360, { kind: 'woman', hat: true, t: T, point: g.p(t, 12.6, 13.4), alpha: g.p(t, 10.2, 10.6) });
  L.shadow(g, ex, 936, 170, 0.3 * g.p(t, 10.2, 10.8));
  // labels
  L.chip(g, 'Nam Dakota, nước Mỹ', 960, 120, { alpha: g.p(t, 2.7, 3.7) * (1 - g.p(t, 9.0, 9.8)), border: '#ffe2a8', size: 40, icon: '📍' });
  L.chip(g, 'hộp sọ và xương sống khổng lồ', 1240, 780, { alpha: g.p(t, 5.5, 6.5) * (1 - g.p(t, 9.6, 10.4)), border: '#ffe2a8', size: 36, icon: '🦴' });
  L.chip(g, '1990: bà Sue Hendrickson tìm ra', 1000, 120, { alpha: g.p(t, 11.0, 12.0), border: '#ffe2a8', size: 40, icon: '🧭' });
  // the name pops on the skull
  const nk = g.p(t, 16.1, 16.9, 'outBack');
  if (nk > 0) {
    ctx.save(); ctx.translate(900, 360); ctx.scale(0.6 + 0.4 * nk, 0.6 + 0.4 * nk); ctx.globalAlpha = Math.min(1, nk * 1.6);
    ctx.fillStyle = 'rgba(8,16,34,0.82)'; rr(ctx, -230, -80, 460, 160, 34); ctx.fill(); ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 6; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 120px ${FONT}`; ctx.fillStyle = '#ffe2a8'; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 10;
    ctx.fillText('Sue', 0, 6);
    ctx.restore();
    star(g, 760, 300, 70 * nk, 1 - g.p(t, 17.6, 18.8)); star(g, 1050, 330, 50 * nk, 1 - g.p(t, 17.8, 19));
  }
  g.text.era('Tìm thấy bộ xương', g.p(t, 0, 1), { sub: 'T-rex "Sue" · Nam Dakota' });
}

// ---------------------------------------------------------------- b2: the numbers
function candle(g, x, y, lit, T, i) {
  const c = g.ctx;
  c.fillStyle = i % 2 ? '#7fd0ff' : '#ff9ad0'; c.fillRect(x - 3, y - 26, 6, 26);
  c.fillStyle = '#fff'; c.fillRect(x - 3, y - 18, 6, 3);
  if (lit > 0) {
    const fl = 0.8 + 0.2 * Math.sin(T * 12 + i);
    g.fx.glow(x, y - 36, 22 * lit, '#ffd27a', 0.7 * fl);
    c.fillStyle = '#ffb347'; c.beginPath(); c.ellipse(x, y - 34, 4.2 * lit, 8 * lit * fl, 0, 0, TAU); c.fill();
    c.fillStyle = '#fff4c0'; c.beginPath(); c.ellipse(x, y - 32, 2 * lit, 4 * lit, 0, 0, TAU); c.fill();
  }
}

function b2(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  blueprint(g, T, { gx: 960, gy: 500, gr: 1100, top: '#0e2236', bottom: '#060e18' });
  L.chip(g, 'Những con số của Sue', 960, 92, { alpha: g.p(t, 0.3, 1.2), border: '#ffe2a8', size: 40, icon: '📊' });
  const panelBox = (x, y, k, color) => panel(g, x, y, 880, 350, 0.82 * k, color);
  // ---- A: 90 % of the skeleton
  const ka = g.p(t, 3.8, 4.6);
  if (ka > 0) {
    panelBox(70, 130, ka, '#ffb347');
    ctx.save(); ctx.globalAlpha = ka;
    const x0 = 400, gy = 450, len = 500;
    const prog = g.p(t, 4.2, 6.6, 'outCubic') * 0.9;
    // dim outline of the whole animal, then the "found" part in bone colour
    L.animal(g, 'trex', { x: x0 + len / 2, y: gy, length: len, facing: 'right', t: sm(g, T, 8), silhouette: 0.92, silhouetteColor: '#173a5a', shadow: false, tail: { amp: 0.0, hz: 0.1 }, alpha: 0.85 });
    ctx.save(); ctx.beginPath(); ctx.rect(x0 - 30, gy - 300, (len + 60) * prog, 340); ctx.clip();
    L.animal(g, 'trex', { x: x0 + len / 2, y: gy, length: len, facing: 'right', t: sm(g, T, 8), tint: '#f1e4c0', shadow: false, tail: { amp: 0.0, hz: 0.1 } });
    ctx.restore();
    ctx.restore();
    numberCard(g, 260, 270, 340, `${Math.round(prog / 0.9 * 90)} %`, 'bộ xương còn nguyên', ka, { h: 190, bigSize: 84, smallSize: 26 });
  }
  // ---- B: skull taller than the child
  const kb = g.p(t, 6.9, 7.7);
  if (kb > 0) {
    panelBox(970, 130, kb, '#ff9a6a');
    const rotK = g.p(t, 8.4, 10.2, 'inOutCubic');
    ctx.save(); ctx.globalAlpha = kb;
    const sk = 250, kh = 200;
    // the skull stands up on its snout (rotates from lying to upright)
    trexSkull(g, 1620 - 0 * rotK, 330 + 10 * rotK + 40 * (1 - rotK), sk, { rot: -Math.PI / 2 * rotK + 0.0, jaw: 0.1 });
    kid(g, 1330, 470, kh, { t: T, alpha: kb });
    // heights
    const hk = g.p(t, 10.0, 11.0);
    if (hk > 0) {
      ctx.globalAlpha = hk; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.moveTo(1180, 470 - kh); ctx.lineTo(1760, 470 - kh); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(1180, 470 - sk); ctx.lineTo(1760, 470 - sk); ctx.stroke();
    }
    ctx.restore();
    numberCard(g, 1130, 270, 280, 'gần 1,5 m', 'hộp sọ', kb, { h: 160, bigSize: 52, border: '#ff9a6a' });
    L.chip(g, 'bạn nhỏ ≈ 1,2 m', 1330, 440, { alpha: g.p(t, 8.0, 9.0), border: '#ffe2a8', size: 26 });
    L.chip(g, 'sọ dài hơn bạn!', 1620, 130 + 60, { alpha: g.p(t, 10.0, 11.0), border: '#ff9a6a', size: 32, icon: '😮' });
  }
  // ---- C: 12,3 m body line
  const kc = g.p(t, 11.7, 12.5);
  if (kc > 0) {
    panelBox(70, 500, kc, '#9fe0ff');
    ctx.save(); ctx.globalAlpha = kc;
    const len = 700, x0 = 150, gy = 840;
    L.animal(g, 'trex', { x: x0 + len / 2, y: gy, length: len, facing: 'right', t: sm(g, T, 12), tail: { amp: 0.03, hz: 0.4 }, head: { lift: 0.03 }, shadowScale: 0.8 });
    ctx.restore();
    L.dimension(g, x0, 640, x0 + len * g.p(t, 12.0, 13.6, 'outCubic'), 640, '12,3 m', kc);
    kid(g, x0 + len + 70, gy, 1.2 * (len / 12.3), { alpha: g.p(t, 13.4, 14.2), t: T });
    L.chip(g, 'bạn nhỏ', x0 + len + 70, gy + 36, { alpha: g.p(t, 13.6, 14.4), border: '#ffe2a8', size: 22 });
  }
  // ---- D: 28 candles
  const kd = g.p(t, 16.3, 17.1);
  if (kd > 0) {
    panelBox(970, 500, kd, '#ff9ad0');
    ctx.save(); ctx.globalAlpha = kd;
    // cake
    ctx.fillStyle = '#f7d9b0'; rr(ctx, 1020, 760, 780, 90, 18); ctx.fill();
    ctx.fillStyle = '#ff9ad0'; rr(ctx, 1020, 740, 780, 36, 16); ctx.fill();
    ctx.fillStyle = '#fff'; for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.arc(1052 + i * 44, 776, 9, 0, TAU); ctx.fill(); }
    ctx.restore();
    for (let i = 0; i < 28; i++) {
      const row = i < 14 ? 0 : 1, col = i % 14;
      const lit = g.p(t, 16.4 + i * 0.06, 16.8 + i * 0.06);
      ctx.save(); ctx.globalAlpha = kd; candle(g, 1050 + col * 53, 745 - row * 0, lit, T, i); ctx.restore();
    }
    numberCard(g, 1400, 610, 360, '28 năm', 'sống khoảng', kd, { h: 170, bigSize: 68, border: '#ff9ad0' });
  }
  void H; void bone; void strataBlock; void person;
}

// ---------------------------------------------------------------- b3: the museum hall
function viewer(g, x, y, h, up, T, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(h / 100, h / 100); c.lineCap = 'round'; c.lineJoin = 'round';
  const draw = (col, grow) => {
    c.strokeStyle = col; c.fillStyle = col;
    c.lineWidth = 7 + grow; c.beginPath(); c.moveTo(-5, -42); c.lineTo(-5, 4); c.moveTo(5, -42); c.lineTo(5, 4); c.stroke();
    c.beginPath(); c.moveTo(-12, -76); c.quadraticCurveTo(-15, -56, -12, -38); c.lineTo(12, -38); c.quadraticCurveTo(15, -56, 12, -76); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(0, -86 - 2 * up, 9 + grow * 0.4, 10 + grow * 0.4, 0, 0, TAU); c.fill();
    c.lineWidth = 5 + grow; c.beginPath(); c.moveTo(10, -72); c.lineTo(16 + 6 * up, -52 - 24 * up * (0.7 + 0.3 * Math.sin(T * 2))); c.stroke();
  };
  draw('rgba(255,220,170,0.85)', 3); draw('#0d0a12', 0);
  c.restore();
}

function glassCase(g, x, y, w, h, k, T) {
  if (k <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha = k;
  // spotlight
  c.globalCompositeOperation = 'lighter';
  const sp = c.createLinearGradient(0, y - 220, 0, y + h); sp.addColorStop(0, 'rgba(255,240,200,0.25)'); sp.addColorStop(1, 'rgba(255,240,200,0.04)');
  c.fillStyle = sp; c.beginPath(); c.moveTo(x + w * 0.35, y - 220); c.lineTo(x + w * 0.65, y - 220); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath(); c.fill();
  c.globalCompositeOperation = 'source-over';
  // pedestal + case
  c.fillStyle = '#2a2430'; rr(c, x + 20, y + h - 70, w - 40, 70, 8); c.fill();
  c.fillStyle = 'rgba(160,210,240,0.16)'; c.strokeStyle = 'rgba(200,235,255,0.8)'; c.lineWidth = 5;
  rr(c, x, y, w, h - 60, 14); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 24, y + 20); c.lineTo(x + 24, y + h - 90); c.stroke();
  c.restore();
  c.save(); c.globalAlpha = k;
  trexSkull(g, x + w / 2, y + (h - 60) / 2 + 6, w * 0.82, { jaw: 0.12 + 0.03 * Math.sin(T) });
  c.restore();
}

function b3(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  // the real photo of the hall, slowly pushing in
  const img = g.img('sue');
  const push = 1 + 0.045 * g.p(t, 0, 18, 'linear');
  ctx.save();
  ctx.translate(960, 540); ctx.scale(push, push); ctx.translate(-960, -540);
  ctx.drawImage(img, 0, -190, 1920, 1280);
  ctx.restore();
  L.wash(g, '#0a0614', 0.18);
  const vg = ctx.createLinearGradient(0, 700, 0, H); vg.addColorStop(0, 'rgba(8,6,14,0)'); vg.addColorStop(1, 'rgba(8,6,14,0.75)'); ctx.fillStyle = vg; ctx.fillRect(0, 700, W, 380);
  L.chip(g, 'Bảo tàng Field, Chicago', 960, 120, { alpha: g.p(t, 0.5, 1.5) * (1 - g.p(t, 4.2, 5.0)), border: '#ffe2a8', size: 42, icon: '🏛️' });
  // visitors enter and look up
  const vk = g.p(t, 4.8, 6.0);
  const looks = g.p(t, 5.4, 6.4);
  [[430, 1020, 300], [590, 1030, 190], [1220, 1020, 290]].forEach(([vx, vy, vh], i) => {
    const dx = (i % 2 ? 1 : -1) * 200 * (1 - vk);
    viewer(g, vx + dx, vy, vh, looks, T + i, vk);
  });
  L.chip(g, 'khách ngẩng đầu nhìn lên', 760, 880, { alpha: g.p(t, 5.2, 6.2) * (1 - g.p(t, 9.4, 10.2)), border: '#ffe2a8', size: 36, icon: '👀' });
  // the real skull in its own glass case
  const ck = g.p(t, 7.6, 8.8, 'outCubic');
  glassCase(g, 1440 + (1 - ck) * 300, 330, 420, 500, ck, T);
  L.chip(g, 'sọ thật nặng quá nên để riêng', 1560, 810, { alpha: g.p(t, 8.4, 9.4), border: '#ffe2a8', size: 34, icon: '⚖️' });
  // the mounted skull is a lighter copy
  const bk = g.p(t, 12.8, 13.8);
  if (bk > 0) {
    ctx.save(); ctx.globalAlpha = bk; ctx.strokeStyle = '#9fe0ff'; ctx.lineWidth = 6; ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.ellipse(320, 400, 250, 190, -0.1, 0, TAU); ctx.stroke(); ctx.restore();
    L.chip(g, 'bản sao nhẹ hơn', 700, 215, { alpha: bk * (1 - g.p(t, 15.6, 16.2)), border: '#9fe0ff', size: 40, icon: '🪶' });
  }
  const ik = g.p(t, 15.9, 16.9);
  if (ik > 0) {
    L.chip(g, 'Em hãy ghé thăm nhé!', 1280, 200, { alpha: ik, border: '#6fbf6a', size: 46, icon: '🎟️' });
    star(g, 1560, 150, 60 * g.p(t, 15.9, 16.5, 'outBack'), 1 - g.p(t, 17, 18.4)); star(g, 1000, 240, 40 * g.p(t, 16.0, 16.6, 'outBack'), 1 - g.p(t, 17.2, 18.6));
  }
  g.text.era('Sue ở bảo tàng', g.p(t, 0, 1), { sub: 'Field Museum · Chicago' });
  void FONT;
}

export default {
  id: 'c05s04x1',
  images: { trex: 'c05/tyrannosaurus', sue: 'c05/sue_skeleton' },
  ambient: { name: 'wind', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 12, hint: 'Bấm để xem con số của Sue!', hotspot: { x: 900, y: 520 },
      reveal: { cover: 'sand', need: 0.6, hint: 'Đào cát tìm xương nào!' }, sfx: sfxB1 },
    { id: 'b2', duration: 12, hint: 'Bấm để vào bảo tàng!', hotspot: { x: 960, y: 560 }, sfx: sfxB2 },
    { id: 'b3', duration: 12, hint: 'Bấm để khám phá tiếp!', hotspot: { x: 700, y: 520 }, sfx: sfxB3 },
  ],
  render(g, b, t) {
    if (b < 0) { b1(g, 0.0); return; }
    if (b === 0) b1(g, t);
    else if (b === 1) b2(g, t);
    else b3(g, t);
    if (b >= 1) L.wash(g, '#04080f', 0.5 * (1 - g.p(t, 0, 0.5)));
  },
};
