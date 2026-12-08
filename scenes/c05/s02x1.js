/**
 * scenes/c05/s02x1.js — explore c05s02x1 "Brachiosaurus: cổ dài, chân trước dài" (parent c05s02, from beat 1).
 *
 * Role:      b1 measuring wall in the Jurassic forest: a ruler grows beside Brachiosaurus (head ≈ 13 m),
 *               a giraffe (5,5 m) walks in, a second one hops on top (still shorter), a 4-storey house
 *               and the 1,2 m child give the scale;
 *            b2 X-ray of the neck: 13 vertebrae light up one by one, a 1 m bone vs a child's arm,
 *               a lens on the air-filled bone (sponge), and giraffe + child both have 7 neck bones;
 *            b3 front legs vs hind legs ("thằn lằn cánh tay"), then a close-up: pencil teeth strip the
 *               leaves of a conifer, gulp without chewing, baskets of leaves pile up.
 * Inputs:    scene contract (spec §3.1); image brachiosaurus; narration content/explore/c05.json (explore
 *            c05s02x1). Event times follow the sentence timing of the mp3s (manifest durations), measured
 *            as 0.3 s + duration × cumulative character share, exactly as the narrator advances subtitles.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; all events are absolute times in beat seconds, frames after the last
 *            event keep idling (stepped breathing, drifting light) for any t; sparse numbers only.
 * Failure:   missing image -> engine placeholder.
 */
import { L, TAU, W, H, FONT, pop, win, sm, jurassic, atmosphereJur, blueprint, ruler, giraffe, house4, kid, levelLine, bone, panel, rr, star } from './_explore_wp3.js';

const BR = { x: 560, y: 836, ppm: 46 };

// --- Brachiosaurus image geometry (image px → screen px) ---
const IMG = { w: 1400, h: 896, ground: 887 };
const toScreen = (px, py, o) => {
  const s = o.length / IMG.w;
  return { x: o.x + (px - IMG.w / 2) * s, y: o.y + (py - IMG.ground) * s };
};
// neck centre line in image px, base of the neck → head
const NECK = [[960, 545], [1040, 425], [1112, 322], [1172, 222], [1236, 132], [1300, 62], [1346, 28]];
function neckAt(u) {                     // u 0..1 along the polyline (arc length)
  let tot = 0; const seg = [];
  for (let i = 1; i < NECK.length; i++) { const d = Math.hypot(NECK[i][0] - NECK[i - 1][0], NECK[i][1] - NECK[i - 1][1]); seg.push(d); tot += d; }
  let s = u * tot;
  for (let i = 0; i < seg.length; i++) {
    if (s <= seg[i] || i === seg.length - 1) {
      const k = Math.min(1, s / seg[i]);
      const a = NECK[i], b = NECK[i + 1];
      return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    }
    s -= seg[i];
  }
  return { x: 0, y: 0, ang: 0 };
}

const sfxB1 = [
  { at: 0.6, name: 'chirp', opts: { vol: 0.2 } },
  { at: 1.2, name: 'whoosh', opts: { vol: 0.25, pitch: 1.2 } },
  { at: 8.4, name: 'thud', opts: { size: 'small', vol: 0.5 } },
  { at: 10.9, name: 'thud', opts: { size: 'big', vol: 0.8 } },
  { at: 14.0, name: 'pop', opts: { vol: 0.4 } }, { at: 14.5, name: 'pop', opts: { vol: 0.4, pitch: 1.1 } },
  { at: 15.0, name: 'pop', opts: { vol: 0.4, pitch: 1.2 } }, { at: 15.5, name: 'pop', opts: { vol: 0.4, pitch: 1.3 } },
  { at: 16.2, name: 'chime', opts: { vol: 0.35 } },
];
const popsB2 = Array.from({ length: 13 }, (_, i) => ({ at: 3.4 + i * 0.33, name: 'pop', opts: { vol: 0.3, pitch: 0.8 + i * 0.04 } }));
const sfxB2 = [{ at: 0.4, name: 'hum', opts: { dur: 3, vol: 0.25 } }, ...popsB2, { at: 8.0, name: 'chime', opts: { vol: 0.35 } }, { at: 11.8, name: 'sparkle', opts: { vol: 0.35 } }, { at: 17.5, name: 'chime', opts: { vol: 0.4, pitch: 1.2 } }];
const sfxB3 = [
  { at: 0.4, name: 'whoosh', opts: { vol: 0.25 } }, { at: 3.0, name: 'pop', opts: { vol: 0.35 } },
  { at: 6.4, name: 'whoosh', opts: { vol: 0.4, pitch: 0.8 } },
  ...[8.6, 9.5, 10.4, 11.3].map((at) => ({ at, name: 'whoosh', opts: { vol: 0.25, pitch: 1.1 } })),
  ...[9.0, 10.8, 13.6, 14.8, 15.9].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.35 } })),
];

// ---------------------------------------------------------------- b1
function b1(g, t) {
  const T = g.time;
  const f = jurassic(g, T, { ax: 16 });
  // Brachiosaurus: the head slowly rises (the narration: "Khi ngẩng cổ…")
  const lift = 0.1 + 0.24 * g.p(t, 1.8, 5.0, 'inOutSine');
  const pose = L.animal(g, 'brach', { x: BR.x, y: BR.y, ppm: BR.ppm, facing: 'right', t: sm(g, T, 12), tail: { amp: 0.025, hz: 0.35 }, head: { lift: lift + 0.02 * Math.sin(T * 1.1) }, shadowScale: 0.8 });
  const RX = 1128;                                  // ruler x (just right of the head)
  const rk = g.p(t, 0.3, 2.2, 'outCubic');
  ruler(g, RX, BR.y, BR.ppm, 14, rk, { side: 'right' });
  // 13 m level line + label
  const topY = BR.y - 13 * BR.ppm;
  levelLine(g, RX, 360 + 0, topY, 0, {});
  const lk = g.p(t, 2.3, 4.6, 'outCubic');
  if (lk > 0) {
    levelLine(g, RX, 1810, topY, lk, { color: '#ff9a6a' });
    L.chip(g, '≈ 13 m', RX + 120, topY - 42, { alpha: g.p(t, 4.4, 5.2), border: '#ff9a6a', size: 40, icon: '📏' });
  }
  // --- child at the ruler foot
  const kidA = g.p(t, 13.8, 14.8);
  // --- giraffe walks in from the right
  const GX = 1280, gh = 5.5 * BR.ppm;
  const gwalk = g.p(t, 6.8, 8.5, 'outQuad');
  const gx = GX + (1 - gwalk) * 650;
  const gmov = gwalk < 1 && t > 6.8;
  giraffe(g, gx, BR.y, gh, { t: sm(g, t, 10), walk: gmov ? 1 : 0, alpha: g.p(t, 6.6, 7.2) });
  // contact shadows
  L.shadow(g, gx - 10, BR.y + 2, gh * 0.55, 0.3 * g.p(t, 6.6, 7.2));
  const topG = BR.y - gh;
  if (t > 8.6) {
    levelLine(g, RX, GX - 60, topG, g.p(t, 8.6, 9.4), { color: '#9fe0ff' });
    L.chip(g, '5,5 m', GX + 115, topG + 4, { alpha: g.p(t, 9.0, 9.8), border: '#9fe0ff', size: 30 });
  }
  // --- second giraffe hops on top of the first one's head
  if (t > 9.7) {
    const hx = GX - 0.235 * gh;
    const fall = g.p(t, 10.0, 10.9, 'inQuad');
    const bounce = t > 10.9 ? Math.max(0, 22 * Math.sin(Math.min(1, (t - 10.9) / 0.5) * Math.PI) * (1 - (t - 10.9) / 0.9)) : 0;
    const yy = topG - 420 * (1 - fall) - bounce - 6;
    giraffe(g, hx + 40, yy, gh, { t: sm(g, t, 10), walk: 0, alpha: g.p(t, 9.7, 10.2) });
    if (t > 11.2) {
      const top2 = topG - gh - 6;
      const k = g.p(t, 11.4, 12.4);
      // gap arrow between the top of the stack and the 13 m line
      const c = g.ctx;
      c.save(); c.globalAlpha = k; c.strokeStyle = '#ffe2a8'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(GX + 100, top2 + 2); c.lineTo(GX + 100, topY - 2); c.stroke();
      c.beginPath(); c.moveTo(GX + 88, top2 - 10); c.lineTo(GX + 100, top2 + 2); c.lineTo(GX + 112, top2 - 10); c.stroke();
      c.restore();
      L.chip(g, '11 m… vẫn còn thấp hơn!', 1560, 128, { alpha: k, border: '#ffe2a8', size: 32 });
    }
  }
  // --- 4-storey house builds up floor by floor
  if (t > 13.8) {
    const hp = g.p(t, 13.8, 15.8, 'linear');
    const HX = 1700, hh = 13 * BR.ppm;
    g.ctx.save();
    g.ctx.beginPath(); g.ctx.rect(HX - 400, BR.y - hh * hp - 30, 800, hh * hp + 36); g.ctx.clip();
    house4(g, HX, BR.y, hh, g.p(t, 13.8, 14.2));
    g.ctx.restore();
    L.chip(g, 'nhà 4 tầng ≈ 13 m', HX, BR.y - hh * 0.36, { alpha: g.p(t, 15.6, 16.4), border: '#ffe2a8', size: 32, icon: '🏠' });
  }
  if (kidA > 0) {
    kid(g, 1195, BR.y + 4, 1.2 * BR.ppm * 1.15, { alpha: kidA, t: T, wave: t > 15.5 });
    L.chip(g, 'bạn nhỏ ≈ 1,2 m', 1195, BR.y + 56, { alpha: g.p(t, 15.4, 16.2), border: '#ffe2a8', size: 28 });
  }
  g.text.era('Brachiosaurus', g.p(t, 0, 1), { sub: 'đo chiều cao nào!' });
  atmosphereJur(g, T, 0.9);
  f.done();
  void pose;
}

// ---------------------------------------------------------------- b2
function vertebra(c, p, ang, w, l, lit, glowK) {
  c.save();
  c.translate(p.x, p.y);
  c.rotate(ang);
  c.globalAlpha = 0.25 + 0.75 * lit;
  c.fillStyle = lit > 0.05 ? '#f4ead2' : '#33607e';
  c.strokeStyle = lit > 0.05 ? '#fff6dc' : '#63a3cf';
  c.lineWidth = 3;
  rr(c, -l / 2, -w / 2, l, w, w * 0.4); c.fill(); c.stroke();
  c.fillStyle = lit > 0.05 ? '#d9c7a0' : '#2a5470';        // spine on top
  rr(c, -l * 0.18, -w * 0.62, l * 0.36, w * 0.3, 4); c.fill();
  c.restore();
  void glowK;
}

function b2(g, t) {
  const T = g.time;
  blueprint(g, T, { gx: 1000, gy: 400, gr: 1000 });
  const o = { x: 560, y: 1040, length: 1540 };
  const fade = g.p(t, 0.2, 1.2);
  const pose = L.animal(g, 'brach', { x: o.x, y: o.y, length: o.length, facing: 'right', t: sm(g, T, 8), silhouette: 0.88, silhouetteColor: '#0c3252', alpha: fade, shadow: false, tail: { amp: 0.01, hz: 0.3 }, head: { lift: 0.02 } });
  const ctx = g.ctx;
  // soft outline glow around the silhouette
  g.fx.glow(900, 560, 520, '#2a78b8', 0.18 * fade);
  // scan line
  const sx = 460 + 1000 * g.p(t, 0.4, 3.2, 'inOutSine');
  if (t < 3.6) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createLinearGradient(sx - 90, 0, sx + 10, 0);
    gr.addColorStop(0, 'rgba(120,220,255,0)'); gr.addColorStop(1, 'rgba(120,220,255,0.35)');
    ctx.fillStyle = gr; ctx.fillRect(sx - 90, 0, 100, H);
    ctx.restore();
  }
  // vertebrae: 13 from the shoulder to the head
  const N = 13, s = o.length / IMG.w;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N;
    const n = neckAt(u);
    const sp = toScreen(n.x, n.y, o);
    const thick = (62 - 40 * u) * s * 1.0;
    pts.push({ p: sp, ang: n.ang, w: thick * 1.0, l: 50 * s * (1 - 0.3 * u) });
  }
  let litCount = 0;
  pts.forEach((v, i) => {
    const t0 = 3.4 + i * 0.33;
    const lit = g.p(t, t0, t0 + 0.3);
    if (lit > 0.5) litCount++;
    vertebra(ctx, v.p, v.ang, v.w, v.l, lit, 0);
    if (lit > 0 && lit < 1) g.fx.glow(v.p.x, v.p.y, 60 * (1 - lit) + 24, '#ffe9b0', 0.7 * (1 - lit));
    else if (lit >= 1) g.fx.glow(v.p.x, v.p.y, 26, '#ffe9b0', 0.07 + 0.03 * Math.sin(T * 2 + i));
  });
  // counter
  const ck = g.p(t, 3.2, 3.8);
  if (ck > 0) {
    ctx.save();
    ctx.globalAlpha = ck;
    panel(g, 80, 150, 340, 150, 0.78, '#ffb347');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe2a8'; ctx.font = `800 96px ${FONT}`;
    ctx.fillText(String(litCount), 180, 220);
    ctx.fillStyle = '#fff3dc'; ctx.font = `600 34px ${FONT}`;
    ctx.fillText('đốt cổ', 320, 230);
    ctx.restore();
  }
  // --- 1 m bone vs child's arm (right-bottom inset)
  const ak = win(g, t, 7.8, 15.4, 0.6);
  if (ak > 0.01) {
    const v = pts[6];
    // highlight bracket on vertebra 7
    ctx.save();
    ctx.globalAlpha = ak; ctx.strokeStyle = '#ff9a6a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(v.p.x, v.p.y, 54, 0, TAU); ctx.stroke();
    ctx.restore();
    L.chip(g, 'gần 1 m', v.p.x - 130, v.p.y + 10, { alpha: ak, border: '#ff9a6a', size: 32 });
    const px = 1280, py = 640, pw = 580, ph = 260;
    panel(g, px, py, pw, ph, 0.82 * ak, 'rgba(255,154,106,0.8)');
    ctx.save();
    ctx.globalAlpha = ak;
    // 1 m bar = bone
    const bar = 440;
    bone(ctx, px + 60, py + 82, px + 60 + bar, py + 82, 32);
    g.text.label('1 đốt cổ ≈ 1 m', px + 60 + bar / 2, py + 34, { size: 30, color: '#ffe2a8' });
    // arm (child) 0.5 m: simple arm + hand
    const ax = px + 60, ay = py + 162;
    ctx.strokeStyle = '#ffd9b0'; ctx.lineCap = 'round'; ctx.lineWidth = 30;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + bar * 0.5 - 30, ay); ctx.stroke();
    ctx.fillStyle = '#ffd9b0';
    ctx.beginPath(); ctx.ellipse(ax + bar * 0.5 - 6, ay, 28, 22, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 4; i++) { ctx.lineWidth = 9; ctx.strokeStyle = '#ffd9b0'; ctx.beginPath(); ctx.moveTo(ax + bar * 0.5 + 12, ay - 14 + i * 9); ctx.lineTo(ax + bar * 0.5 + 44, ay - 17 + i * 11); ctx.stroke(); }
    g.text.label('cánh tay em', ax + bar * 0.25 + 10, ay + 48, { size: 28, color: '#fff3dc' });
    g.text.label('ngắn hơn!', ax + bar * 0.5 + 120, ay + 4, { size: 28, color: '#ffe2a8', align: 'left' });
    ctx.restore();
  }
  // --- lens: air-filled bone like a sponge
  const lk = win(g, t, 11.6, 15.9, 0.6);
  if (lk > 0.01) {
    const LX = 1560, LY = 330, LR = 150;
    const v = pts[8];
    ctx.save();
    ctx.globalAlpha = lk; ctx.strokeStyle = '#9fe0ff'; ctx.lineWidth = 4; ctx.setLineDash([12, 10]);
    ctx.beginPath(); ctx.arc(v.p.x, v.p.y, 44, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(v.p.x + 40, v.p.y - 14); ctx.lineTo(LX - LR + 6, LY + 20); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(LX, LY, LR, 0, TAU); ctx.fillStyle = '#122c46'; ctx.fill();
    ctx.save(); ctx.clip();
    // bone cross-section full of air holes (deterministic pattern)
    ctx.fillStyle = '#efe2c0'; ctx.fillRect(LX - LR, LY - LR, LR * 2, LR * 2);
    const r = g.rng('airholes');
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * (LR - 24);
      const hr = 14 + r() * 22;
      const grd = ctx.createRadialGradient(LX + Math.cos(a) * d, LY + Math.sin(a) * d, 0, LX + Math.cos(a) * d, LY + Math.sin(a) * d, hr);
      grd.addColorStop(0, '#3b6f93'); grd.addColorStop(1, '#6fa6c8');
      ctx.fillStyle = grd;
      ctx.beginPath(); ctx.ellipse(LX + Math.cos(a) * d, LY + Math.sin(a) * d, hr, hr * 0.85, a, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.lineWidth = 7; ctx.strokeStyle = '#9fe0ff';
    ctx.beginPath(); ctx.arc(LX, LY, LR, 0, TAU); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.globalAlpha = lk;
    // sponge icon
    const spx = LX + 40, spy = LY + 260;
    ctx.fillStyle = '#f4d24a'; rr(ctx, spx - 55, spy - 40, 110, 80, 18); ctx.fill();
    ctx.fillStyle = '#c99d1a';
    [[-25, -10, 9], [10, -18, 7], [24, 8, 10], [-8, 14, 7], [-32, 20, 6]].forEach(([dx, dy, rad]) => { ctx.beginPath(); ctx.ellipse(spx + dx, spy + dy, rad, rad * 0.8, 0, 0, TAU); ctx.fill(); });
    g.text.label('= bọt biển', spx + 100, spy + 4, { size: 28, color: '#fff3dc', align: 'left' });
    ctx.restore();
    L.chip(g, 'xương đầy lỗ khí → nhẹ', LX - 40, LY + LR + 40, { alpha: lk, border: '#9fe0ff', size: 30 });
  }
  // --- giraffe and child: 7 neck bones each
  const sk = g.p(t, 15.9, 16.8) * (1 - g.p(t, 23, 24));
  if (sk > 0.01) {
    const px = 1300, py = 330, pw = 580, ph = 540;
    panel(g, px, py, pw, ph, 0.88 * sk, '#ffb347');
    // giraffe (facing left) with 7 neck dots
    const gh = 330, gx = px + 215, gy = py + ph - 40;
    giraffe(g, gx, gy, gh, { t: T, alpha: sk });
    // child
    kid(g, px + 470, gy, 210, { alpha: sk, t: T });
    const lit = (i, k = 17.4) => g.p(t, k + i * 0.28, k + i * 0.28 + 0.25);
    for (let i = 0; i < 7; i++) {
      const u = i / 6;
      const ng = { x: gx + gh * (-0.17 - 0.055 * u), y: gy + gh * (-0.52 - 0.40 * u) };
      const a = lit(i);
      g.fx.glow(ng.x, ng.y, 26, '#ffe9b0', 0.7 * a);
      ctx.save(); ctx.globalAlpha = sk * (0.2 + 0.8 * a); ctx.fillStyle = '#fff6dc'; ctx.strokeStyle = '#b45d1a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(ng.x, ng.y, 17, 11, -0.2, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    // child: neck magnified bubble with 7 stacked ovals
    const cx = px + 470, cy = py + 150;
    ctx.save(); ctx.globalAlpha = sk;
    ctx.strokeStyle = '#ffe2a8'; ctx.setLineDash([8, 8]); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px + 472, gy - 205); ctx.lineTo(cx, cy + 70); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#122c46'; ctx.beginPath(); ctx.arc(cx, cy, 70, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 7; i++) {
      const a = lit(i, 18.2);
      ctx.save(); ctx.globalAlpha = sk * (0.2 + 0.8 * a); ctx.fillStyle = '#fff6dc'; ctx.strokeStyle = '#b45d1a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cx, cy + 46 - i * 14, 16, 6.5, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    L.chip(g, 'ai cũng 7 đốt!', px + pw / 2, py - 36, { alpha: sk, border: '#ffb347', size: 38, icon: '✋' });
  }
  g.text.era('Bên trong chiếc cổ', g.p(t, 0, 1) * (1 - g.p(t, 3, 4)), { sub: 'nhìn bằng tia X' });
  void pose; void W;
}

/// ---------------------------------------------------------------- b3
const STEM_Y = 470;                               // close-up: the conifer branch runs along this y
const HEAD3 = { x: 330, y: 430, s: 1.12 };        // close-up head (nostril bump up-left, mouth ≈ (x+330s, y+45s))

/** Jade close-up backdrop + the conifer branch (needles layer and a bare-stem layer, both baked). */
function closeUp(g, T, edge) {
  const ctx = g.ctx;
  const gr = ctx.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#244a52'); gr.addColorStop(0.55, '#6f9f8c'); gr.addColorStop(1, '#c4d6b8');
  ctx.fillStyle = gr; ctx.fillRect(-40, -40, W + 80, H + 80);
  const r = g.rng('cu-bg');
  for (let i = 0; i < 14; i++) L.blob(ctx, r() * W, 160 + r() * 760, 220 + r() * 280, 120 + r() * 220, i % 2 ? '#3f6f62' : '#5d8c7c', 0.4);
  for (let i = 0; i < 7; i++) { ctx.fillStyle = 'rgba(40,70,60,0.22)'; ctx.fillRect(130 + i * 290 + r() * 60, 0, 34 + r() * 24, H); }
  g.fx.glow(1550, 80, 760, '#fff6d5', 0.38);
  const cam = L.pan(T, { ax: 8, ay: 3 });
  const needles = g.layer('b3-needles', 1500, 640, (c) => {
    const q = g.rng('needles');
    c.lineCap = 'round';
    for (let i = 0; i < 62; i++) {
      const u = i / 61, bx = 1480 - u * 1440, by = 320 + 8 * Math.sin(u * 5);
      const side = i % 2 ? 1 : -1, len = 120 + q() * 110;
      c.strokeStyle = '#4a3a2a'; c.lineWidth = 7;
      c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx - 20, by + side * len * 0.5, bx - 36, by + side * len); c.stroke();
      for (let k = 0; k < 10; k++) {
        const kk = (k + 1) / 10, nx = bx - 36 * kk * 0.9, ny = by + side * len * kk;
        for (let n = 0; n < 4; n++) {
          const a = (n - 1.5) * 0.55 + (q() - 0.5) * 0.3;
          c.strokeStyle = (n + k) % 2 ? '#2d6a40' : '#58a85c'; c.lineWidth = 3.4;
          c.beginPath(); c.moveTo(nx, ny); c.lineTo(nx - 12 - Math.sin(a) * 40, ny + side * (26 + Math.cos(a) * 20)); c.stroke();
        }
      }
    }
  });
  const stem = g.layer('b3-stem', 1500, 640, (c) => {
    c.lineCap = 'round'; c.strokeStyle = '#4a3a2a';
    for (let i = 0; i < 62; i++) {
      const u = i / 61, bx = 1480 - u * 1440, by = 320 + 8 * Math.sin(u * 5), side = i % 2 ? 1 : -1;
      c.lineWidth = 5; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - 14, by + side * 34); c.stroke();
    }
    c.lineWidth = 24; c.beginPath(); c.moveTo(1500, 320); c.quadraticCurveTo(900, 340, 0, 320); c.stroke();
    c.strokeStyle = '#6a5238'; c.lineWidth = 6; c.beginPath(); c.moveTo(1500, 312); c.quadraticCurveTo(900, 332, 0, 312); c.stroke();
  });
  const ox = 440 + cam.x, oy = STEM_Y - 320 + cam.y;
  ctx.drawImage(stem, ox, oy);
  ctx.save();
  ctx.beginPath(); ctx.rect(ox + edge, 0, 1500, H); ctx.clip();
  ctx.drawImage(needles, ox, oy);
  ctx.restore();
  return cam;
}

function pencilHead(g, x, y, s, jaw) {
  const c = g.ctx;
  c.save();
  c.translate(x, y); c.scale(s, s);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const skin = (x0, y0, x1, y1) => { const q = c.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, '#e9b45a'); q.addColorStop(0.6, '#cf9440'); q.addColorStop(1, '#a8702c'); return q; };
  // neck + belly
  c.fillStyle = skin(-300, -100, -100, 640);
  c.beginPath(); c.moveTo(-640, 640); c.quadraticCurveTo(-430, 300, -240, -10); c.lineTo(-40, 40); c.quadraticCurveTo(-190, 360, -210, 640); c.closePath(); c.fill();
  c.fillStyle = '#f1e6c4';
  c.beginPath(); c.moveTo(-210, 640); c.quadraticCurveTo(-190, 360, -40, 40); c.lineTo(-92, 74); c.quadraticCurveTo(-210, 380, -300, 640); c.closePath(); c.fill();
  c.fillStyle = 'rgba(120,70,20,0.2)';
  for (let i = 0; i < 12; i++) { c.beginPath(); c.ellipse(-440 + i * 20 + (i % 3) * 26, 560 - i * 42, 17, 11, -0.9, 0, TAU); c.fill(); }
  // lower jaw (rotates)
  c.save(); c.translate(52, 66); c.rotate(jaw);
  c.fillStyle = skin(0, -10, 260, 60);
  c.beginPath(); c.moveTo(-12, 4); c.quadraticCurveTo(110, 82, 262, 28); c.quadraticCurveTo(294, 4, 266, -16); c.lineTo(-12, -22); c.closePath(); c.fill();
  c.fillStyle = '#7a2e2e'; c.beginPath(); c.moveTo(0, -22); c.lineTo(262, -16); c.lineTo(240, 0); c.lineTo(0, -4); c.closePath(); c.fill();
  c.fillStyle = '#fff6dc'; c.strokeStyle = '#8a6a3c'; c.lineWidth = 2;
  for (let i = 0; i < 6; i++) { const tx = 120 + i * 27; c.beginPath(); c.moveTo(tx - 8, -16); c.lineTo(tx - 1, -56); c.lineTo(tx + 8, -16); c.closePath(); c.fill(); c.stroke(); }
  c.restore();
  // upper head
  c.fillStyle = skin(-200, -160, 340, 60);
  c.beginPath(); c.moveTo(-232, -8); c.quadraticCurveTo(-216, -128, -92, -136); c.quadraticCurveTo(40, -178, 134, -114);
  c.quadraticCurveTo(262, -94, 336, -34); c.quadraticCurveTo(358, 8, 322, 34); c.lineTo(80, 62); c.lineTo(-40, 42); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.18)';
  c.beginPath(); c.ellipse(60, -96, 70, 10, -0.12, 0, TAU); c.fill();
  c.fillStyle = '#b97a30'; c.beginPath(); c.ellipse(92, -124, 74, 48, -0.15, 0, TAU); c.fill();
  c.fillStyle = '#e0a850'; c.beginPath(); c.ellipse(86, -134, 56, 30, -0.15, 0, TAU); c.fill();
  c.fillStyle = '#4a2a10'; c.beginPath(); c.ellipse(124, -132, 17, 10, -0.2, 0, TAU); c.fill();
  c.strokeStyle = '#7a4a1c'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(-30, 44); c.quadraticCurveTo(160, 74, 322, 32); c.stroke();
  c.fillStyle = '#fff6dc'; c.strokeStyle = '#8a6a3c'; c.lineWidth = 2;
  for (let i = 0; i < 6; i++) { const tx = 222 + i * 22; c.beginPath(); c.moveTo(tx - 8, 40); c.lineTo(tx - 1, 78); c.lineTo(tx + 8, 40); c.closePath(); c.fill(); c.stroke(); }
  // brow ridge + eye
  c.fillStyle = '#b97a30'; c.beginPath(); c.ellipse(-8, -64, 34, 14, -0.2, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-8, -46, 24, 0, TAU); c.fill();
  c.fillStyle = '#1a1208'; c.beginPath(); c.arc(0, -44, 14, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(5, -50, 5, 0, TAU); c.fill();
  c.restore();
}

function basket(g, x, y, s, fill) {
  const c = g.ctx;
  c.save();
  c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#b07a3a'; c.strokeStyle = '#6a4522'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-44, -54); c.lineTo(44, -54); c.lineTo(34, 0); c.lineTo(-34, 0); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(70,40,10,0.55)'; c.lineWidth = 2;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-40 + i * 3, -44 + i * 11); c.lineTo(40 - i * 3, -44 + i * 11); c.stroke(); }
  c.fillStyle = '#3f8a4c';
  c.beginPath(); c.ellipse(0, -56, 46, 14 + 26 * fill, 0, Math.PI, TAU); c.fill();
  c.fillStyle = '#6fbf6a'; c.beginPath(); c.ellipse(-14, -60 - 14 * fill, 16, 9, 0.4, 0, TAU); c.ellipse(16, -58 - 10 * fill, 13, 8, -0.3, 0, TAU); c.fill();
  c.restore();
}

function b3(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  const toClose = g.p(t, 5.9, 6.9, 'inOutCubic');
  // ---- phase A: front legs vs hind legs
  if (toClose < 1) {
    const f = jurassic(g, T, { ax: 14 });
    const o = { x: 700, y: 900, length: 1232 };
    L.animal(g, 'brach', { x: o.x, y: o.y, length: o.length, facing: 'right', t: sm(g, T, 12), tail: { amp: 0.02, hz: 0.35 }, head: { lift: 0.12 }, shadowScale: 0.8 });
    const k1 = g.p(t, 0.5, 2.6), k2 = g.p(t, 3.0, 5.0), out = 1 - toClose;
    // image coordinates of the near front leg and the near hind leg (belly line -> foot)
    const fl = { top: toScreen(985, 575, o), bot: toScreen(985, 880, o) };
    const hl = { top: toScreen(745, 690, o), bot: toScreen(745, 880, o) };
    g.fx.glow(fl.top.x, (fl.top.y + fl.bot.y) / 2, 190, '#ff9a6a', 0.5 * k1 * out);
    g.fx.glow(hl.top.x, (hl.top.y + hl.bot.y) / 2, 160, '#7fd0ff', 0.5 * k2 * out);
    const brk = (a, b, x, col, k) => {
      ctx.save(); ctx.globalAlpha = k * out; ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = 'round';
      const y1 = a.y + (b.y - a.y) * k;
      ctx.beginPath(); ctx.moveTo(x - 16, a.y); ctx.lineTo(x, a.y); ctx.lineTo(x, y1); ctx.lineTo(x - 16, y1); ctx.stroke(); ctx.restore();
    };
    brk(fl.top, fl.bot, fl.top.x + 70, '#ff9a6a', k1);
    brk(hl.top, hl.bot, hl.top.x + 70, '#7fd0ff', k2);
    L.chip(g, 'chân trước', fl.top.x + 80, (fl.top.y + fl.bot.y) / 2 + 20, { alpha: k1 * out, border: '#ff9a6a', size: 34, align: 'left' });
    L.chip(g, 'chân sau', hl.top.x + 80, (hl.top.y + hl.bot.y) / 2 + 60, { alpha: k2 * out, border: '#7fd0ff', size: 34, align: 'left' });
    // bar chart: the front-leg bar towers over the hind-leg bar
    const bk = g.p(t, 3.4, 5.6) * out;
    if (bk > 0) {
      panel(g, 1450, 330, 380, 450, 0.78 * bk, '#ffe2a8');
      ctx.save(); ctx.globalAlpha = bk;
      const base = 730, hF = 300 * bk, hH = 205 * bk;
      const grd = (c1, c2, y0, y1) => { const q = ctx.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, c1); q.addColorStop(1, c2); return q; };
      ctx.fillStyle = grd('#ffb98a', '#e0703a', base - hF, base); rr(ctx, 1520, base - hF, 90, hF, 14); ctx.fill();
      ctx.fillStyle = grd('#a9e3ff', '#3a8ec0', base - hH, base); rr(ctx, 1680, base - hH, 90, hH, 14); ctx.fill();
      g.text.label('trước', 1565, base + 34, { size: 30, color: '#ffd9c0' });
      g.text.label('sau', 1725, base + 34, { size: 30, color: '#d6f0ff' });
      g.text.label('dài hơn!', 1565, base - hF - 26, { size: 32, color: '#ffe2a8' });
      ctx.restore();
    }
    L.chip(g, 'brachio = cánh tay', 430, 250, { alpha: g.p(t, 1.2, 2.2) * out, border: '#ffe2a8', size: 36, icon: '💪' });
    L.chip(g, 'saurus = thằn lằn', 430, 330, { alpha: g.p(t, 2.2, 3.2) * out, border: '#ffe2a8', size: 36, icon: '🦎' });
    g.text.era('Brachiosaurus', g.p(t, 0, 1) * out, { sub: 'thằn lằn cánh tay' });
    atmosphereJur(g, T, 0.9);
    f.done();
  }
  // ---- phase B: close-up of the pencil teeth stripping a conifer branch
  if (toClose > 0) {
    ctx.save();
    ctx.globalAlpha = toClose;
    const eat0 = 7.8;
    const prog = g.p(t, eat0, 13.0, 'linear');
    const edge = 250 + 900 * (Math.floor(prog * 14) / 14);          // the stripped (bare) part grows in steps
    const cam = closeUp(g, T, edge);
    const ph = Math.max(0, sm(g, t, 8) - eat0) * 1.7;
    const eating = t > eat0 && t < 13.6;
    const open = eating ? 0.04 + 0.2 * (0.5 + 0.5 * Math.sin(ph * TAU)) : 0.05;
    const hx = HEAD3.x + cam.x * 0.3, hy = HEAD3.y + cam.y * 0.3 + 6 * Math.sin(T * 0.9);
    pencilHead(g, hx, hy, HEAD3.s, open);
    if (eating) {
      g.fx.particles({ seed: 'b3-leaves', count: 70, t: t - eat0, origin: { x: 440 + edge + cam.x, y: STEM_Y }, originSpread: 30, speed: [160, 420], angle: [Math.PI * 0.92, Math.PI * 1.08], life: [0.6, 1.0], size: [3, 6], colors: ['#4b9a54', '#6fbf6a', '#2d6a40'], gravity: 90, blend: 'source-over', loop: true, emitOver: 5.4, alpha: 0.95 });
    }
    L.chip(g, 'răng như bút chì', 720, 210, { alpha: g.p(t, 7.0, 8.0) * (1 - g.p(t, 12.4, 13.2)), border: '#ffe2a8', size: 36, icon: '✏️' });
    L.chip(g, 'nuốt luôn, không nhai!', 760, 800, { alpha: g.p(t, 10.8, 11.8) * (1 - g.p(t, 13.0, 13.8)), border: '#ffb347', size: 36 });
    // baskets of leaves pile up: "hàng trăm ký lá mỗi ngày"
    for (let i = 0; i < 6; i++) {
      const k = g.p(t, 13.3 + i * 0.55, 13.9 + i * 0.55, 'outBack');
      if (k <= 0) continue;
      basket(g, 1230 + (i % 3) * 190, 905 - Math.floor(i / 3) * 128 + (1 - k) * -140, 1.5 * k, 1);
    }
    L.chip(g, 'hàng trăm ký lá mỗi ngày!', 1400, 585, { alpha: g.p(t, 15.0, 16.0), border: '#6fbf6a', size: 38, icon: '🍃' });
    g.text.era('Bữa ăn của người khổng lồ', g.p(t, 6.8, 7.8), { sub: 'tuốt lá ngọn cây thông' });
    L.motes(g, T, { count: 40, color: '#e8f6c8', alpha: 0.4, wind: 14, y0: 100, y1: 900, seed: 'cu-motes', size: 2.4 });
    g.fx.fog(0.1, '#bfd6c4', { from: 0.6 });
    ctx.restore();
  }
}

export default {
  id: 'c05s02x1',
  images: { brach: 'c05/brachiosaurus' },
  ambient: { name: 'wind', vol: 0.15 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 12, hint: 'Bấm để đo cao hơn nữa!', hotspot: { x: 1128, y: 560 }, sfx: sfxB1 },
    { id: 'b2', duration: 12, hint: 'Bấm vào chiếc cổ trong suốt!', hotspot: { x: 1100, y: 330 }, sfx: sfxB2 },
    { id: 'b3', duration: 12, hint: 'Bấm để xem bữa ăn!', hotspot: { x: 960, y: 560 }, sfx: sfxB3 },
  ],
  render(g, b, t) {
    if (b < 0) { b1(g, 0.01); return; }
    if (b === 0) b1(g, t);
    else if (b === 1) b2(g, t);
    else b3(g, t);
    // soft cut-in so each beat feels like a new "shot"
    if (b >= 1) L.wash(g, '#04080f', 0.5 * (1 - g.p(t, 0, 0.5)));
  },
};
