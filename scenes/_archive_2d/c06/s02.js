/**
 * scenes/c06/s02.js — c06s02 "Cá voi trở về biển" (khoảng 50 đến 35 triệu năm trước).
 *
 * Role:      b1 a warm riverbank (map chip "nay là Pakistan"): Pakicetus trots along the bank, wades belly-deep, dips its
 *            head; an inset glows on its ear bone ("giống xương tai cá voi"), b2 split view at the waterline (swamp above,
 *            green water below): Ambulocetus slides down the bank, paddles, then lies still with only its eyes above the
 *            water (no catch, no lunge on the calm fish), b3 open sea: Basilosaurus glides past with a ghost bus (12 m) above
 *            it and an inset on its tiny hind legs next to a child's arm, b4 stop-motion evolution strip (5 frames, white
 *            flashes, the nose dot climbs from snout to head top, a hippo links in as "họ hàng"), b5 the blue whale with a
 *            30 m ruler against 2.5 buses and a child, a misty spout (breath), a calf close to its mother (it ends on its own
 *            idea; b6 "Tóm tắt" = engine recap montage + the "Tiếp theo" plate, the ice-age teaser lives there).
 * Inputs:    scene contract (spec §3.1); images pakicetus, ambulocetus, rodhocetus, basilosaurus, blue_whale (c06). The hippo,
 *            bus, child, ear bone and hind leg are drawn in code. Durations follow the mp3 lengths; cues retimed to sentences.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; stop-motion stepping for animals; labels at y <= ~850; the spout is breath (white mist), never a
 *            water fountain from the mouth; nothing is caught or eaten; <= ~300 particles per frame; baked layers via g.layer.
 * Failure:   missing image -> engine placeholder; render keeps idling for any t beyond the beat duration.
 */
import * as L from './_lib.js';

const DUR = [23, 21, 20.5, 20.5, 15.5, 22];
const P6 = L.SKY6;
const CTA = '#ffd9a0';

// ---------------------------------------------------------------------------------------------
// shared drawing
// ---------------------------------------------------------------------------------------------
function deep(g, T, o = {}) {
  const ctx = g.ctx;
  L.underwater(g, T, { top: o.top || '#1a8ab8', mid: o.mid || '#0a5c8a', bottom: o.bottom || '#031c34' });
  L.shafts(g, T, { count: 8, alpha: o.shaft ?? 0.16, x0: 200, x1: 1800, y0: o.y0 ?? -40, len: o.len ?? 1000, color: '#bff4ff' });
  const bed = L.bake(g, 's2-bed', 880, 260, (c) => {
    L.ridge(c, 's2-bed1', { base: 990, amp: 70, color: '#0a3a58', fade: '#062a44', freq: 0.5, bottom: 1140 });
    L.ridge(c, 's2-bed2', { base: 1040, amp: 40, color: '#07304c', fade: '#041f36', freq: 0.9, bottom: 1140 });
  });
  L.put(g, bed, null, 1, o.bed ?? 1);
  L.motes(g, T, { count: 54, color: '#bfe8ff', alpha: 0.4, wind: 6, seed: 's2-snow', size: 2.2, y0: 80, y1: 900 });
  void ctx;
}

/** Shell-like ear bone with a spiral (inset art). */
function earBone(g, cx, cy, r, a = 1, T = 0) {
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= a;
  g.fx.glow(cx, cy, r * 1.6, '#ffe6b0', 0.3 + 0.1 * Math.sin(T * 4));
  const gr = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r * 0.9);
  gr.addColorStop(0, '#fff8e2');
  gr.addColorStop(1, '#c9b48a');
  ctx.fillStyle = gr;
  ctx.strokeStyle = 'rgba(90,60,30,0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.82, r * 0.6, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,86,50,0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const a2 = i / 60 * Math.PI * 4.2, rr = r * 0.5 * (1 - i / 75);
    const x = cx + Math.cos(a2 - 0.35) * rr * 1.3, y = cy + Math.sin(a2 - 0.35) * rr * 0.9;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** Small round inset frame. Returns nothing; draws leader + circle, calls fn() clipped inside. */
function inset(g, cx, cy, R, a, from, fn) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  if (from) {
    ctx.strokeStyle = 'rgba(255,226,168,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(cx - (cx - from.x) * R / (Math.hypot(cx - from.x, cy - from.y) || 1), cy - (cy - from.y) * R / (Math.hypot(cx - from.x, cy - from.y) || 1)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffe2a8'; ctx.beginPath(); ctx.arc(from.x, from.y, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(6,14,28,0.9)';
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R - 3, 0, Math.PI * 2); ctx.clip();
  fn();
  ctx.restore();
  ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// =============================================================================================
// b1 — Pakicetus on the riverbank
// =============================================================================================
function renderB1(g, b, t, S) {
  const ctx = g.ctx;
  const T = g.time;
  const intro = b < 0;                                       // the chapter card / intro frame: same picture, no captions
  const sh = L.shore(g, T, { key: 's2r', pal: P6.river, waterY: 640, base: 590, x0: 760, slope: 0.22, floorY: 900, veil: 0.4, sunX: 1480, sunY: 260,
    ripples: [{ x: 1000, t0: 9.1 }, { x: 1150, t0: 9.9 }, { x: 1300, t0: 10.6 }, { x: 1660, t0: 12.9 }, { x: 1670, t0: 17.3 }] });
  sh.back();
  // reeds on the bank (behind the animal)
  for (let i = 0; i < 9; i++) L.grass(ctx, 110 + i * 82, sh.gy(110 + i * 82) + 8, 90 + (i % 3) * 24, i % 2 ? '#5c8a38' : '#7aa83e', { blades: 9, sway: 0.4 * Math.sin(T * 0.9 + i), seed: 'rd' + i });

  const rp = L.runPath(g, t, { x0: -260, x1: 1420, t0: 0.3, t1: 10.7, ease: 'linear', stride: 150, fps: 12 });
  const dip = g.p(t, 12.6, 13.4) * (1 - g.p(t, 14.6, 15.4));
  const dip2 = g.p(t, 17.0, 17.6) * (1 - g.p(t, 18.4, 19.0));
  const slopeTilt = 0.22 * g.clamp((rp.x - 700) / 150, 0, 1);
  const pk = L.animal(g, 'pakicetus', {
    x: rp.x, y: sh.gy(rp.x), length: 520, facing: 'right', t: rp.moving ? rp.cycles : g.stepped(T, 10), walk: rp.moving ? { hz: 1, amp: 5 } : null,
    tail: { amp: 0.07, hz: 0.7 }, head: { lift: -0.55 * Math.max(dip, dip2) }, tilt: slopeTilt, shadow: false, breathe: 0.02,
  });
  if (rp.moving && rp.x < 960) L.puffs(g, rp.steps.filter((s) => s.at <= t && t - s.at < 1.4 && s.x > 0 && s.x < 960).map((s) => ({ at: s.at, x: s.x, y: sh.gy(s.x) + 2, size: 30 })), t, '#b9a67c');
  sh.front();
  for (let i = 0; i < 5; i++) L.grass(ctx, 1600 + i * 62, 870 - 8 * i, 120 + (i % 2) * 30, '#4f7a32', { blades: 9, sway: 0.5 * Math.sin(T * 0.9 + i * 2), seed: 'rf' + i });
  g.fx.rays(1450, 360, { count: 10, length: 1300, alpha: 0.09, t: T * 0.4, color: '#fff0c0', spread: 0.05, seed: 5 });

  // map chip (nay là Pakistan)
  if (intro) return;
  L.asiaMap(g, 84, 205, 250, g.p(t, 0.6, 1.6) * (1 - g.p(t, 6.8, 7.8)), [0.405, 0.5], T);
  L.chip(g, 'nay là Pakistan', 210, 405, { alpha: g.p(t, 1.0, 2.0) * (1 - g.p(t, 6.8, 7.8)), border: CTA, size: 28 });
  g.text.era('50 triệu năm trước', g.p(t, 0.3, 1.3) * (1 - g.p(t, 6.8, 7.6)), { sub: 'bên một dòng sông ấm áp' });
  // size + name
  L.chip(g, 'to cỡ con chó', pk.x, sh.gy(pk.x) - 250, { alpha: g.p(t, 7.2, 8.2) * (1 - g.p(t, 12.0, 13.0)), border: CTA, size: 30 });
  L.chip(g, 'Pakicetus', pk.x, sh.gy(pk.x) - 250, { alpha: g.p(t, 12.3, 13.3) * (1 - g.p(t, 14.0, 14.8)), border: '#ffe08a', size: 34 });

  // the clue: a whale-like ear bone (14.1 s ...)
  const headPt = L.imgPt(g, 'pakicetus', { x: rp.x, y: sh.gy(rp.x), length: 520, facing: 'right' }, 0.8, 0.2);
  const ik = g.p(t, 14.2, 15.2);
  inset(g, 1560, 250, 150, ik, { x: headPt.x, y: headPt.y }, () => earBone(g, 1560, 250, 112, 1, T));
  L.chip(g, 'xương tai giống xương tai cá voi', 1560, 440, { alpha: g.p(t, 16.2, 17.2), border: '#ffe08a', size: 30, icon: '🦴' });
  if (t > 20.9) {                                           // "Đó là một manh mối lớn": the clue glows
    const k = g.p(t, 20.9, 21.8);
    g.fx.glow(1560, 250, 260 + 40 * Math.sin(T * 6), '#ffe6b0', 0.3 * k);
    L.chip(g, 'một manh mối lớn!', 1560, 120, { alpha: k, border: '#ffe08a', size: 32, icon: '🔍' });
  }
  void S; void b;
}

// =============================================================================================
// b2 — Ambulocetus at the waterline
// =============================================================================================
const AMB = [
  { t: 0, x: 130, y: 330 }, { t: 0.3, x: 150, y: 335 }, { t: 2.4, x: 345, y: 505 }, { t: 5.0, x: 690, y: 585 },
  { t: 11.4, x: 1130, y: 615 }, { t: 15.6, x: 1280, y: 600 }, { t: 16.6, x: 1290, y: 592 },
];
function renderB2(g, b, t, S) {
  const ctx = g.ctx;
  const T = g.time;
  const sh = L.shore(g, T, { key: 's2s', pal: { ...P6.river, top: '#2a7a8a' }, waterY: 500, base: 470, x0: 300, slope: 0.8, floorY: 950, swamp: true, tint: '#2e9a8c', deep: '#08475a', veil: 0.55, sunX: 1500, sunY: 150,
    ripples: [{ x: 350, t0: 2.4 }, { x: 330, t0: 2.9 }, { x: 1286, t0: 16.4 }] });
  sh.back();
  // mangrove roots above the water (static-looking, gentle sway)
  for (let i = 0; i < 12; i++) {
    const x = 520 + i * 118 + (i % 3) * 20, hh = 90 + (i % 4) * 26;
    ctx.save();
    ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let k = 0; k < 4; k++) { ctx.moveTo(x + k * 9, 500); ctx.quadraticCurveTo(x + k * 9 + (k - 1.5) * 26, 500 - hh * 0.6, x + (k - 1.5) * 30 + 6 * Math.sin(T * 0.8 + i), 500 - hh); }
    ctx.stroke();
    ctx.restore();
  }
  L.shafts(g, T, { count: 7, alpha: 0.12, x0: 500, x1: 1800, y0: 500, len: 560, color: '#bff4ff' });

  const pa = L.pathAt(AMB.map((q) => ({ ...q, t: q.t })), g.stepped(t, 12));
  const swimming = t > 2.6 && t < 15.8;
  const stroke = swimming ? g.stepped(T, 10) : g.stepped(T, 8);
  const hold = t >= 16.2;
  const ang = (t < 5 ? pa.ang : 0) - 0.34 * g.p(t, 14.8, 16.4);
  const aOpt = { x: pa.x, y: pa.y, length: 700, facing: 'right', t: stroke, tail: { amp: swimming ? 0.14 : 0.05, hz: swimming ? 1.6 : 0.5 }, shadow: false, breathe: 0.015 };
  L.rotated(g, pa.x, pa.y, ang, () => L.animal(g, 'ambulocetus', aOpt));
  // splash where it enters the water (2.3 s)
  if (t > 2.2 && t < 4.6) g.fx.particles({ seed: 'amb-splash', count: 46, t: t - 2.2, origin: { x: 350, y: 500 }, originSpread: 30, speed: [120, 380], angle: [-Math.PI * 0.85, -Math.PI * 0.15], life: [0.6, 1.2], size: [2, 5], colors: ['#e8fbff', '#9fe0ee'], gravity: 900, blend: 'source-over', alpha: 0.9 });
  sh.front();
  L.bubbles(g, T, { count: 24, x0: 500, x1: 1700, seed: 's2b', alpha: 0.5 });
  // calm fish (never caught)
  const fk = g.p(t, 11.0, 13.0);
  if (fk > 0) { ctx.save(); ctx.globalAlpha = fk; L.drawShoal(g, S.shoal, T, -1, { x: 0, y: 0 }, { dir: -1, colors: ['#ffd27a', '#ffb347', '#fff1c0'] }); ctx.restore(); }

  // labels
  L.chip(g, 'Ambulocetus = “cá voi biết đi”', 960, 210, { alpha: g.p(t, 1.0, 2.0) * (1 - g.p(t, 7.4, 8.2)), border: CTA, size: 32 });
  if (t > 7.6) L.dimension(g, pa.x - 350, pa.y + 190, pa.x + 350, pa.y + 190, 'dài khoảng 3 m', g.p(t, 7.8, 8.8) * (1 - g.p(t, 11.0, 11.8)));
  const hind = L.imgPt(g, 'ambulocetus', { x: pa.x, y: pa.y, length: 700, facing: 'right' }, 0.13, 0.58);
  const hk = g.p(t, 11.6, 12.6) * (1 - g.p(t, 15.0, 15.8));
  if (hk > 0) {
    ctx.save(); ctx.globalAlpha = hk; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 5; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.ellipse(hind.x, hind.y, 95, 62, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    L.chip(g, 'đôi chân sau to, có màng', hind.x, hind.y + 120, { alpha: hk, border: '#ffe2a8', size: 30 });
  }
  L.chip(g, 'giống cá sấu', 330, 330, { alpha: g.p(t, 8.6, 9.6) * (1 - g.p(t, 11.0, 12.0)), border: '#9fe08a', size: 28 });
  if (hold) {
    const eye0 = L.imgPt(g, 'ambulocetus', { x: pa.x, y: pa.y, length: 700, facing: 'right' }, 0.84, 0.43);
    const dxe = eye0.x - pa.x, dye = eye0.y - pa.y;                              // rotate about the body centre like the drawing
    const eye = { x: pa.x + dxe * Math.cos(ang) - dye * Math.sin(ang), y: pa.y + dxe * Math.sin(ang) + dye * Math.cos(ang) };
    const ek = g.p(t, 16.4, 17.4);
    ctx.save(); ctx.globalAlpha = ek; ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(eye.x, eye.y, 44 + 5 * Math.sin(T * 5), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    L.chip(g, 'chỉ lộ đôi mắt', eye.x, eye.y - 110, { alpha: ek, border: '#ffe08a', size: 32 });
  }
  g.text.era('Cá voi biết đi', g.p(t, 0.3, 1.3) * (1 - g.p(t, 6.4, 7.2)), { sub: 'khoảng 49 triệu năm trước' });
}

// =============================================================================================
// b3 — Basilosaurus in the open sea
// =============================================================================================
function renderB3(g, b, t, S) {
  const ctx = g.ctx;
  const T = g.time;
  deep(g, T, { top: '#1688b6', mid: '#09557f', bottom: '#021a30' });
  const PPM = 80;                                              // px per metre
  const BL = 15 * PPM;                                         // 1200 px
  const cx = g.lerp(-620, 960, g.p(t, 0.3, 9.5, 'outQuad')) + 30 * g.p(t, 9.5, 20.5, 'linear');
  const cy = 610 + 14 * Math.sin(T * 0.5);
  const ts = g.stepped(T, 10);
  const pose = L.animal(g, 'basilosaurus', { x: cx, y: cy, length: BL, facing: 'right', t: ts, tail: { amp: 0.16, hz: 0.55 }, shadow: false, breathe: 0.01 });
  L.bubbles(g, T, { count: 18, x0: 300, x1: 1700, seed: 's2b3', alpha: 0.4 });
  const left = cx - BL / 2, right = cx + BL / 2;
  // 15 m dimension
  L.dimension(g, left, cy + 235, right, cy + 235, '15 – 18 m', g.p(t, 10.4, 11.4));
  // the ghost bus (12 m)
  const bk = g.p(t, 10.2, 11.4);
  if (bk > 0) {
    ctx.save();
    ctx.globalAlpha = 0.78 * bk;
    L.bus(g, left, 370, 12 * PPM);
    ctx.restore();
    L.chip(g, 'xe buýt · 12 m', left + 6 * PPM, 395, { alpha: bk, border: '#f2b61c', size: 28 });
  }
  L.chip(g, 'Basilosaurus', cx, cy - 250, { alpha: g.p(t, 4.9, 5.9) * (1 - g.p(t, 9.8, 10.6)), border: '#ffe08a', size: 34 });
  // three hind-leg icons that shrink while the tail icons grow (0.6 - 4.6 s)
  const lk = g.p(t, 0.6, 1.6) * (1 - g.p(t, 4.6, 5.4));
  if (lk > 0) {
    ctx.save();
    ctx.globalAlpha = lk;
    ctx.fillStyle = 'rgba(6,18,34,0.7)'; ctx.strokeStyle = 'rgba(255,214,150,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(640, 160, 800, 190, 24); else ctx.rect(640, 160, 800, 190);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    [[1.0, 0.7], [0.62, 1.0], [0.3, 1.3]].forEach(([ls, ts2], i) => {
      const kx = L.stepK(g.p(t, 1.0 + i * 1.0, 1.4 + i * 1.0, 'linear'), 4);
      if (kx <= 0) return;
      const x = 780 + i * 240;
      ctx.save();
      ctx.globalAlpha = lk * kx;
      ctx.strokeStyle = '#efe3c6'; ctx.lineCap = 'round'; ctx.lineWidth = 13 * ls + 3;                       // the hind leg bone
      ctx.beginPath(); ctx.moveTo(x - 40, 210); ctx.lineTo(x - 40 + 18 * ls, 210 + 60 * ls); ctx.lineTo(x - 40 + 54 * ls, 210 + 98 * ls); ctx.stroke();
      ctx.strokeStyle = '#d9b8c8'; ctx.lineWidth = 12 * ts2 + 3;                                              // the tail
      ctx.beginPath(); ctx.moveTo(x + 6, 252); ctx.quadraticCurveTo(x + 40 + 20 * ts2, 238 - 22 * ts2, x + 90 + 40 * ts2, 252 - 6 * ts2); ctx.stroke();
      ctx.restore();
      if (i < 2 && kx > 0.5) g.text.label('▶', x + 118, 262, { size: 34, color: '#ffe2a8', alpha: lk });
    });
    g.text.label('chân sau nhỏ dần · đuôi khỏe dần', 1040, 330, { size: 26, color: '#ffe2a8', alpha: lk, weight: 700 });
  }
  L.chip(g, 'chỉ sống ở biển', 960, 240, { alpha: g.p(t, 6.0, 7.0) * (1 - g.p(t, 9.8, 10.6)), border: '#9fd8ff', size: 32 });

  // inset: the tiny hind legs next to a child's hand (15.5 s)
  const hindPt = L.imgPt(g, 'basilosaurus', { x: cx, y: cy, length: BL, facing: 'right' }, 0.46, 0.6);
  const ik = g.p(t, 15.6, 16.6);
  inset(g, 1500, 330, 170, ik, hindPt, () => {
    const icx = 1500, icy = 330;
    // skin of the whale (left), with the tiny pelvis + hind leg bones showing through
    ctx.fillStyle = '#7a4a5a';
    ctx.beginPath(); ctx.ellipse(icx - 170, icy - 20, 190, 120, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8d6d8'; ctx.beginPath(); ctx.ellipse(icx - 150, icy + 70, 160, 36, -0.08, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f2e8cc'; ctx.lineCap = 'round'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(icx - 120, icy - 18); ctx.quadraticCurveTo(icx - 100, icy + 8, icx - 70, icy + 30); ctx.stroke();      // pelvis
    ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(icx - 70, icy + 30); ctx.lineTo(icx - 28, icy + 78); ctx.stroke();                                    // tiny leg
    ctx.lineWidth = 6;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(icx - 28, icy + 78); ctx.lineTo(icx - 28 + (k - 1) * 14, icy + 104); ctx.stroke(); }
    // a child's hand beside it (for size)
    ctx.save();
    ctx.translate(icx + 80, icy + 120);
    ctx.rotate(-0.1);
    ctx.fillStyle = '#e9b78e'; ctx.strokeStyle = '#7a4a2c'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    const rr = (x, y, w, h, r) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke(); };
    rr(-34, -64, 68, 78, 22);                                                                                                          // palm
    [[-26, -92], [-9, -108], [9, -104], [26, -90]].forEach(([fx, y1]) => rr(fx - 8, y1 - 40, 16, 70, 8));                             // fingers
    ctx.save(); ctx.translate(-34, -38); ctx.rotate(-0.8); rr(-30, -9, 44, 18, 9); ctx.restore();                                   // thumb
    ctx.restore();
  });
  L.chip(g, 'chân sau bé xíu — không đi được nữa', 1500, 548, { alpha: g.p(t, 16.6, 17.6), border: '#ffe08a', size: 28 });
  g.text.era('Cá voi sống hẳn ở biển', g.p(t, 0.3, 1.3) * (1 - g.p(t, 4.2, 5.0)), { sub: 'khoảng 40 triệu năm trước' });
  void pose; void S; void b;
}

// =============================================================================================
// b4 — evolution strip
// =============================================================================================
// tip = snout tip, pos = where the nostril sits in that stage (image coordinates of the source picture; imgPt handles the mirror)
const FRAMES = [
  { key: 'pakicetus', name: 'Pakicetus', t0: 0.5, tip: [0.99, 0.31], pos: [0.985, 0.3], len: 310 },
  { key: 'ambulocetus', name: 'Ambulocetus', t0: 2.5, tip: [0.985, 0.86], pos: [0.93, 0.68], len: 310 },
  { key: 'rodhocetus', name: 'Rodhocetus', t0: 4.5, tip: [0.02, 0.9], pos: [0.1, 0.62], len: 310 },
  { key: 'basilosaurus', name: 'Basilosaurus', t0: 6.5, tip: [0.985, 0.63], pos: [0.87, 0.52], len: 310 },
  { key: 'whale', name: 'cá voi ngày nay', t0: 8.5, tip: [0.99, 0.62], pos: [0.85, 0.38], len: 310 },
];
const CARD = { w: 330, h: 330, y: 250, gap: 24, x0: 87 };

function renderB4(g, b, t, S) {
  const ctx = g.ctx;
  const T = g.time;
  deep(g, T, { top: '#127fae', mid: '#08507a', bottom: '#021a30', shaft: 0.12 });
  const dots = [];
  FRAMES.forEach((f, i) => {
    const k = L.stepK(g.p(t, f.t0, f.t0 + 0.4, 'linear'), 4);
    if (k <= 0) return;
    const cx = CARD.x0 + i * (CARD.w + CARD.gap) + CARD.w / 2, cy = CARD.y + CARD.h / 2;
    L.popIn(g, cx, cy, k, () => {
      ctx.fillStyle = 'rgba(6,18,34,0.62)'; ctx.strokeStyle = 'rgba(255,214,150,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-CARD.w / 2, -CARD.h / 2, CARD.w, CARD.h, 22); else ctx.rect(-CARD.w / 2, -CARD.h / 2, CARD.w, CARD.h);
      ctx.fill(); ctx.stroke();
    });
    // the animal (drawn at the card centre, a gentle bob; tinted blue-grey for the pencil whale)
    const bob = 5 * Math.sin(T * 1.3 + i);
    const o = { x: cx, y: cy + bob, length: f.len, facing: 'right', t: g.stepped(T + i, 10), tail: { amp: 0.08, hz: 0.6 }, shadow: false, alpha: g.p(t, f.t0 + 0.2, f.t0 + 0.6), tint: f.key === 'whale' ? '#8fb4dc' : undefined };
    ctx.save();
    ctx.beginPath(); ctx.rect(cx - CARD.w / 2 + 6, cy - CARD.h / 2 + 6, CARD.w - 12, CARD.h - 12); ctx.clip();
    L.animal(g, f.key, o);
    ctx.restore();
    g.text.label(f.name, cx, CARD.y + CARD.h + 34, { size: 30, color: '#fff3dc', alpha: g.p(t, f.t0 + 0.3, f.t0 + 1.0), box: true });
    // white flash of the pop
    if (t > f.t0 && t < f.t0 + 0.45) { ctx.save(); ctx.globalAlpha = 0.5 * (1 - (t - f.t0) / 0.45); ctx.fillStyle = '#fff'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx - CARD.w / 2, cy - CARD.h / 2, CARD.w, CARD.h, 22); else ctx.rect(cx - CARD.w / 2, cy - CARD.h / 2, CARD.w, CARD.h); ctx.fill(); ctx.restore(); }
    // nose dot of this frame (image coords are the source image's, imgPt handles the flip)
    const o2 = { x: cx, y: cy + bob, length: f.len, facing: 'right' };
    const q = L.imgPt(g, f.key, o2, f.tip[0], f.tip[1]);
    const h2 = L.imgPt(g, f.key, o2, f.pos[0], f.pos[1]);
    dots.push({ i, q, h2 });
  });
  // glowing nose dots: the nose moves from the snout tip up to the top of the head (5.3 s ...)
  dots.forEach((d) => {
    const dk = g.p(t, 5.4 + d.i * 0.5, 6.3 + d.i * 0.5);
    if (dk <= 0) return;
    const x = g.lerp(d.q.x, d.h2.x, dk), y = g.lerp(d.q.y, d.h2.y, dk);   // the nose slides from the snout tip to its place on the head
    g.fx.glow(x, y, 46, '#ffe08a', 0.8 * dk);
    ctx.fillStyle = '#fff6d0'; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
  });
  // captions that follow the narration
  L.chip(g, 'chân trước → chân chèo', 500, 665, { alpha: g.p(t, 0.8, 1.8) * (1 - g.p(t, 5.0, 5.8)), border: CTA, size: 32 });
  L.chip(g, 'đuôi → vây đuôi to', 1130, 665, { alpha: g.p(t, 2.6, 3.6) * (1 - g.p(t, 5.0, 5.8)), border: CTA, size: 32 });
  L.chip(g, 'lỗ mũi dời dần lên đỉnh đầu', 960, 672, { alpha: g.p(t, 5.6, 6.6) * (1 - g.p(t, 11.2, 12.0)), border: '#ffe08a', size: 34, icon: '•' });
  L.chip(g, 'thở mà không cần ngẩng đầu', 960, 735, { alpha: g.p(t, 8.5, 9.5) * (1 - g.p(t, 11.2, 12.0)), border: '#9fd8ff', size: 30 });
  // the whole strip sparkles when it is complete (11.3 s: "Từ con thú đi trên cạn đã thành cá voi!")
  const done = g.p(t, 11.3, 12.0);
  if (done > 0) {
    ctx.save();
    ctx.globalAlpha = 0.8 * done;
    ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    const y = CARD.y - 28, x0 = CARD.x0 + CARD.w / 2, x1 = CARD.x0 + 4 * (CARD.w + CARD.gap) + CARD.w / 2;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    ctx.fillStyle = '#ffe2a8'; ctx.beginPath(); ctx.moveTo(x1 + 24, y); ctx.lineTo(x1 - 4, y - 16); ctx.lineTo(x1 - 4, y + 16); ctx.closePath(); ctx.fill();
    ctx.restore();
    L.chip(g, 'trên cạn → biển', 960, CARD.y - 28, { alpha: done, border: '#ffe2a8', size: 28, bg: 'rgba(8,12,24,0.92)' });
    g.fx.particles({ seed: 'strip-sparks', count: 50, t: t - 11.3, origin: { x: 960, y: CARD.y + CARD.h / 2 }, originSpread: 800, speed: [10, 60], angle: [-Math.PI, 0], life: [1.2, 2.2], size: [2, 4], colors: ['#fff3c0', '#ffd9a0'], loop: true, shape: 'glow', fade: 'inout', alpha: 0.7 * done });
  }
  // hippo = closest living relative (14.6 s ...)
  const hk = g.p(t, 14.6, 15.8);
  if (hk > 0) {
    const hx = 1560, hy = 815;
    ctx.save(); ctx.globalAlpha = hk;
    L.hippo(g, hx, hy, 170, {});
    ctx.restore();
    const wx = CARD.x0 + 4 * (CARD.w + CARD.gap) + CARD.w / 2;
    ctx.save(); ctx.globalAlpha = g.p(t, 16.0, 17.0);
    ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 5; ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.moveTo(hx + 130, hy - 105); ctx.quadraticCurveTo(1905, hy - 140, 1862, CARD.y + CARD.h - 20); ctx.stroke();
    ctx.restore();
    L.chip(g, 'họ hàng!', 1470, 690, { alpha: g.p(t, 16.0, 17.0), border: '#ffe08a', size: 34, icon: '♥' });
    L.chip(g, 'hà mã', hx - 190, hy - 70, { alpha: hk, border: CTA, size: 30 });
    if (t > 16) g.fx.particles({ seed: 'hippo-sparkle', count: 24, t: t - 16, origin: { x: 1620, y: 680 }, originSpread: 120, speed: [10, 50], angle: [-Math.PI, 0], life: [1, 2], size: [2, 4], colors: ['#fff3c0'], loop: true, shape: 'glow', fade: 'inout', alpha: 0.8 });
  }
  g.text.era('Từ đất liền ra biển', g.p(t, 0.3, 1.3) * (1 - g.p(t, 5.0, 5.8)), { sub: 'hàng chục triệu năm' });
  void S; void b;
}

// =============================================================================================
// b5 — blue whale
// =============================================================================================
function renderB5(g, b, t, S) {
  const ctx = g.ctx;
  const T = g.time;
  const SURF = 250;                                         // the sea surface
  // sky strip above the surface (dusk teal -> icy)
  const sky = ctx.createLinearGradient(0, -100, 0, SURF);
  sky.addColorStop(0, '#25507a');
  sky.addColorStop(1, '#9fd0d8');
  ctx.fillStyle = sky;
  ctx.fillRect(-100, -100, L.W + 200, SURF + 100);
  g.fx.glow(1550, 190, 380, '#fff0c8', 0.35);
  L.clouds(g, T, { y0: 40, y1: 190, count: 4, color: '#ffe6c0', alpha: 0.35, speed: 6, seed: 's2b5c' });
  // sea below
  const sea = ctx.createLinearGradient(0, SURF, 0, L.H);
  sea.addColorStop(0, '#1e9ac2'); sea.addColorStop(0.35, '#0a5c8a'); sea.addColorStop(1, '#031c34');
  ctx.fillStyle = sea;
  ctx.fillRect(-100, SURF, L.W + 200, L.H);
  L.shafts(g, T, { count: 9, alpha: 0.17, x0: 200, x1: 1800, y0: SURF, len: 800, color: '#bff4ff' });
  L.motes(g, T, { count: 40, color: '#bfe8ff', alpha: 0.35, wind: 6, seed: 's2b5m', size: 2.2, y0: SURF + 20, y1: 900 });

  // mother: glides in, then rises to breathe (spout), calf close by
  const L30 = 1500;
  const rise = g.p(t, 9.6, 12.0, 'inOutSine');
  const mx = g.lerp(-780, 940, g.p(t, 0.3, 6.6, 'outQuad')) + 50 * g.p(t, 6.6, 21.5, 'linear');
  const my = g.lerp(470, 355, rise) + 8 * Math.sin(T * 0.6);
  const tint = '#82a8dc';
  L.animal(g, 'blue_whale', { x: mx, y: my, length: L30, facing: 'right', t: g.stepped(T, 10), tail: { amp: 0.07, hz: 0.4 }, tint, shadow: false, breathe: 0.006 });
  // calf
  const ck = g.p(t, 10.0, 12.5, 'outQuad');
  const cxx = g.lerp(-300, mx + 140, ck), cyy = g.lerp(640, my + 175, ck);
  if (ck > 0) L.animal(g, 'blue_whale', { x: cxx, y: cyy + 6 * Math.sin(T * 1.1), length: 520, facing: 'right', t: g.stepped(T + 2, 10), tail: { amp: 0.1, hz: 0.7 }, tint, shadow: false });
  // underwater veil over the part below the surface (the back shows above it when she rises)
  ctx.save();
  const vg = ctx.createLinearGradient(0, SURF, 0, SURF + 300);
  vg.addColorStop(0, 'rgba(20,150,190,0.5)'); vg.addColorStop(1, 'rgba(8,80,120,0.3)');
  ctx.fillStyle = vg;
  ctx.fillRect(-100, SURF, L.W + 200, 420);
  ctx.restore();
  // surface line
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(220,250,255,0.6)'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = -40; x <= L.W + 40; x += 24) { const y = SURF + 2.5 * Math.sin(x * 0.03 + T * 1.4) + 1.5 * Math.sin(x * 0.071 - T * 2.1); (x === -40 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)); }
  ctx.stroke();
  ctx.restore();
  // misty spout (warm breath, not a water fountain)
  const blow = L.imgPt(g, 'blue_whale', { x: mx, y: my, length: L30, facing: 'right' }, 0.85, 0.36);
  if (t > 11.2 && t < 17) {
    const age = t - 11.2;
    g.fx.particles({ seed: 'spout', count: 100, t: age, origin: { x: blow.x, y: Math.min(blow.y, SURF + 4) }, originSpread: 16, speed: [180, 380], angle: [-Math.PI * 0.57, -Math.PI * 0.43], life: [1.8, 3.2], size: [16, 40], colors: ['rgba(255,255,255,0.7)', 'rgba(225,242,255,0.6)'], gravity: 30, drag: 0.9, blend: 'source-over', alpha: 0.9 * (1 - g.p(t, 15.5, 17)) });
  }
  // bus ruler: 30 m = 2.5 buses (6.4 s ...), fades when the whale rises
  const rk = g.p(t, 6.4, 7.6) * (1 - g.p(t, 9.6, 10.6));
  if (rk > 0) {
    const bx0 = mx - L30 / 2, bw = 600;
    ctx.save();
    ctx.globalAlpha = rk;
    ctx.fillStyle = 'rgba(4,16,32,0.55)';
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx0 - 40, 640, L30 + 80, 240, 26); else ctx.rect(bx0 - 40, 640, L30 + 80, 240);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = rk;
    ctx.beginPath(); ctx.rect(bx0, 560, L30, 400); ctx.clip();
    L.bus(g, bx0, 850, bw); L.bus(g, bx0 + bw, 850, bw); L.bus(g, bx0 + 2 * bw, 850, bw);
    ctx.restore();
    L.dimension(g, bx0, my + 165, bx0 + L30, my + 165, 'khoảng 30 m', rk);
    L.chip(g, '= 2,5 xe buýt', bx0 + 1280, 700, { alpha: rk, border: '#f2b61c', size: 30 });
    L.child(g, bx0 + L30 + 36, 850, 60, { t: T });
    L.chip(g, 'em', bx0 + L30 + 36, 770, { alpha: rk, border: '#9fe08a', size: 24 });
  }
  L.chip(g, 'lớn nhất mà người ta từng biết', 960, 150, { alpha: g.p(t, 0.8, 1.8) * (1 - g.p(t, 6.2, 7.0)), border: '#ffe08a', size: 34, icon: '★' });
  L.chip(g, 'lớn hơn cả khủng long!', 960, 150, { alpha: g.p(t, 3.4, 4.4) * (1 - g.p(t, 6.2, 7.0)), border: CTA, size: 32 });
  L.chip(g, 'không phải cá: thở bằng không khí', 560, 140, { alpha: g.p(t, 10.4, 11.4), border: '#9fd8ff', size: 30 });
  L.chip(g, 'cho con bú sữa', 1380, 140, { alpha: g.p(t, 12.6, 13.6), border: '#ffb3c8', size: 30, icon: '♥' });
  g.text.era('Cá voi xanh', g.p(t, 0.3, 1.3) * (1 - g.p(t, 6.0, 6.8)), { sub: 'ngày nay · dài khoảng 30 m' });
  void S; void b;
}

// =============================================================================================
export default {
  id: 'c06s02',
  images: {
    pakicetus: 'c06/pakicetus', ambulocetus: 'c06/ambulocetus', rodhocetus: 'c06/rodhocetus', basilosaurus: 'c06/basilosaurus',
    blue_whale: 'c06/blue_whale', whale: 'c06/blue_whale',
  },
  ambient: { name: 'water', vol: 0.15 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem chú thú lội xuống sông', hotspot: { x: 1350, y: 700 },
      sfx: [{ at: 0.8, name: 'chirp', opts: { vol: 0.3, pitch: 1.4 } }, { at: 7.4, name: 'splash', opts: { vol: 0.25 } }, { at: 9.6, name: 'splash', opts: { vol: 0.25 } }, { at: 12.8, name: 'splash', opts: { vol: 0.3 } }, { at: 14.8, name: 'chime', opts: { vol: 0.35 } }, { at: 21.0, name: 'chime', opts: { vol: 0.35, pitch: 1.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem con thú chỉ lộ đôi mắt', hotspot: { x: 1400, y: 780 },
      sfx: [{ at: 2.3, name: 'splash', opts: { vol: 0.5 } }, { at: 2.6, name: 'water', opts: { dur: 4, vol: 0.4 } }, { at: 7.0, name: 'whoosh', opts: { vol: 0.2, pitch: 0.7 } }, { at: 12.0, name: 'whoosh', opts: { vol: 0.2, pitch: 0.7 } }, { at: 16.4, name: 'chime', opts: { vol: 0.3, pitch: 0.8 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem cá voi dài hơn xe buýt', hotspot: { x: 1500, y: 780 },
      sfx: [{ at: 0.4, name: 'water', opts: { dur: 5, vol: 0.4 } }, { at: 2.6, name: 'whoosh', opts: { vol: 0.25, pitch: 0.6 } }, { at: 10.4, name: 'pop', opts: { vol: 0.3 } }, { at: 15.7, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem chân thành vây, từng bước', hotspot: { x: 600, y: 400 },
      sfx: [0.5, 2.5, 4.5, 6.5, 8.5].map((at, i) => ({ at, name: 'pop', opts: { vol: 0.4, pitch: 0.9 + i * 0.12 } }))
        .concat([{ at: 6.5, name: 'chime', opts: { vol: 0.3 } }, { at: 11.4, name: 'sparkle', opts: { vol: 0.4 } }, { at: 16.0, name: 'sparkle', opts: { vol: 0.35 } }]) },
    { id: 'b5', duration: DUR[4], hint: 'Xem cá voi xanh khổng lồ', hotspot: { x: 480, y: 800 },
      sfx: [{ at: 1.0, name: 'hum', opts: { dur: 4, vol: 0.35, pitch: 0.5 } }, { at: 11.4, name: 'splash', opts: { vol: 0.25 } }, { at: 11.6, name: 'wind', opts: { dur: 2, vol: 0.3 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 480, y: 700 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  init(S, g) {
    S.shoal = L.makeShoal('s2fish', 14, 1560, 735, 110);
    void g;
  },

  render(g, b, t, S) {
    if (b <= 0) {
      if (b < 0) {                                           // intro: the riverbank with the animal already wading
        renderB1(g, -1, 6.6, S);
        g.text.era('Cá voi trở về biển', g.p(t, 0.3, 1.3), { sub: 'từ con thú đi trên cạn…' });
        return;
      }
      renderB1(g, b, t, S);
    } else if (b === 1) renderB2(g, b, t, S);
    else if (b === 2) renderB3(g, b, t, S);
    else if (b === 3) renderB4(g, b, t, S);
    else renderB5(g, b, t, S);
  },
};
