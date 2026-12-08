/**
 * scenes/c05/s06x3.js — c05s06x3 "Thiên thạch to và nhanh cỡ nào?" (explore of c05s06, iteration 3).
 *
 * Role:      b1 the ~10 km asteroid next to Mount Everest (8,8 km): the rock is taller; a city skyline is a thin sliver;
 *            b2 a map of Vietnam: a glowing dot at ~20 km/s crosses Hà Nội -> TP. Hồ Chí Minh in about 1 minute
 *               (stopwatch) while the plane is still taxiing (about 2 hours);
 *            b3 reassurance: telescopes sweep the night sky, DART (2022) bumps a tiny moonlet and its orbit shrinks a
 *               little ("buổi tập bảo vệ Trái Đất"); no large asteroid is known to be heading for Earth.
 * Inputs:    scene contract (spec §3.1); no images (everything is code-drawn); narration content/explore/c05.json
 *            (c05s06x3-b1..b3; mp3 16.1 / 17.2 / 22.1 s).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; the b3 ending is explicitly reassuring (child safety); numbers follow the narration
 *            (10 km, 8,8 km, 20 km/s, ~1 phút, ~2 giờ, DART 2022); the Vietnam / skyline shapes are stylised, not survey data.
 * Failure:   none expected (no external assets).
 */
import * as L from './_lib.js';
import * as X from './_explore_wp4.js';

const DUR = [11, 11, 11];
const KM = 72;                 // px per km in b1
const GROUND = 900;
const DUSK = { top: '#2a3f78', mid: '#e8a070', low: '#fde0b0', haze: '#f0c8a0', sun: '#fff0c8', far: '#a88a8e' };

// ------------------------------------------------------------------ b1 props
/** The asteroid as a lumpy rock, 10 km (720 px) high and about as wide; baked once. */
function rockLayer(g) {
  return g.layer('x6c-rock', 800, 780, (c) => {
    const r = g.rng('x6c-rock');
    const ph = [r() * 6, r() * 6, r() * 6];
    const pts = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const n = 1 + 0.07 * Math.sin(a * 3 + ph[0]) + 0.05 * Math.sin(a * 5 + ph[1]) + 0.03 * Math.sin(a * 9 + ph[2]) + (r() - 0.5) * 0.02;
      pts.push([400 + Math.cos(a) * 340 * n, 390 + Math.sin(a) * 356 * n]);
    }
    const gr = c.createRadialGradient(300, 240, 40, 400, 400, 430);
    gr.addColorStop(0, '#a08a7a'); gr.addColorStop(0.55, '#6a5648'); gr.addColorStop(1, '#2a1e1a');
    c.fillStyle = gr; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
    c.save(); c.clip();
    for (let i = 0; i < 14; i++) {                                         // craters
      const cx = 140 + r() * 520, cy = 120 + r() * 540, cr = 18 + r() * 52;
      const cg = c.createRadialGradient(cx + cr * 0.2, cy + cr * 0.2, 2, cx, cy, cr);
      cg.addColorStop(0, 'rgba(20,12,10,0.6)'); cg.addColorStop(0.8, 'rgba(40,28,22,0.35)'); cg.addColorStop(1, 'rgba(160,140,120,0.35)');
      c.fillStyle = cg; c.beginPath(); c.arc(cx, cy, cr, 0, Math.PI * 2); c.fill();
    }
    for (let i = 0; i < 500; i++) { c.fillStyle = r() < 0.5 ? 'rgba(20,12,8,0.22)' : 'rgba(255,230,200,0.14)'; c.fillRect(r() * 800, r() * 780, 1 + r() * 3, 1 + r() * 3); }
    c.restore();
    c.strokeStyle = 'rgba(255,190,130,0.55)'; c.lineWidth = 6; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke();
  });
}

function skyline(g, x, y, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha *= a; c.fillStyle = '#10141e'; c.translate(x, y);
  const hs = [14, 22, 17, 30, 12, 26, 33, 18, 11, 24, 15, 20, 9, 16];
  hs.forEach((h, i) => c.fillRect(i * 13, -h, 11, h));
  c.fillStyle = '#ffd27a'; hs.forEach((h, i) => { if (h > 16) c.fillRect(i * 13 + 3, -h + 4, 2, 2); });
  c.restore();
}

// ------------------------------------------------------------------ b2 props
// stylised Vietnam outline (lat/lon -> px: x = 500 + (lon-102)*80 - 60, y = 1010 - (lat-8.5)*60)
const VN = [[464, 182], [592, 170], [816, 152], [920, 230], [824, 272], [752, 332], [736, 398], [808, 470], [888, 530], [936, 560], [984, 614], [1016, 692], [1016, 788], [928, 860], [848, 896], [780, 950], [712, 1004], [704, 1010], [680, 960], [696, 900], [696, 866], [744, 860], [808, 830], [872, 770], [888, 680], [888, 620], [880, 560], [760, 488], [696, 440], [648, 380], [584, 320], [448, 242]];
const HN = { x: 748, y: 262 }, HCM = { x: 816, y: 872 };
const ROUTE = [[748, 262], [742, 336], [772, 424], [832, 520], [902, 604], [950, 694], [940, 780], [880, 846], [816, 872]];
const polyPath = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };

function stopwatch(g, cx, cy, R, frac, label, col) {
  const c = g.ctx;
  c.save();
  g.fx.glow(cx, cy, R * 1.6, col, 0.2);
  c.fillStyle = 'rgba(8,12,24,0.82)'; c.strokeStyle = col; c.lineWidth = 8; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 4;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * R * 0.82, cy + Math.sin(a) * R * 0.82); c.lineTo(cx + Math.cos(a) * R * 0.94, cy + Math.sin(a) * R * 0.94); c.stroke(); }
  const a = frac * Math.PI * 2 - Math.PI / 2;
  c.fillStyle = col; c.globalAlpha = 0.25; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R * 0.82, -Math.PI / 2, a); c.closePath(); c.fill(); c.globalAlpha = 1;
  c.strokeStyle = col; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R * 0.78, cy + Math.sin(a) * R * 0.78); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, cy, 8, 0, Math.PI * 2); c.fill();
  c.restore();
  g.text.label(label, cx, cy + R + 44, { size: 34, color: col, box: true });
}

function plane(g, x, y, s, ang, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(ang); c.scale(s, s);
  c.fillStyle = '#f4f6fa'; c.strokeStyle = '#2a3a58'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(0, 0, 40, 9, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-6, 0); c.lineTo(-24, -34); c.lineTo(-10, -34); c.lineTo(12, 0); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-6, 0); c.lineTo(-24, 34); c.lineTo(-10, 34); c.lineTo(12, 0); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-36, 0); c.lineTo(-46, -16); c.lineTo(-38, -16); c.lineTo(-28, 0); c.closePath(); c.fill(); c.stroke();
  c.restore();
}

// ------------------------------------------------------------------ b3 props
const ORBIT = { cx: 980, cy: 520, rx: 340, ry: 190 };
const HIT_T = 10.6;
/** Moonlet position at time t (orbit scale k). */
function moonlet(t, k, period) {
  const a = (t / period) * Math.PI * 2;
  return { x: ORBIT.cx + Math.cos(a) * ORBIT.rx * k, y: ORBIT.cy + Math.sin(a) * ORBIT.ry * k, z: Math.sin(a) };
}
function ball(g, x, y, r, base, hi, shadeCol) {
  const c = g.ctx;
  const gr = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  gr.addColorStop(0, hi); gr.addColorStop(0.6, base); gr.addColorStop(1, shadeCol);
  c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}
function dart(g, x, y, ang, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(ang);
  c.fillStyle = '#c9ced8'; c.strokeStyle = '#2a3a58'; c.lineWidth = 3;
  c.fillRect(-26, -16, 52, 32); c.strokeRect(-26, -16, 52, 32);
  c.fillStyle = '#2f5aa8'; c.fillRect(-26, -70, 52, 46); c.fillRect(-26, 24, 52, 46); c.strokeRect(-26, -70, 52, 46); c.strokeRect(-26, 24, 52, 46);
  c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(30, 0, 8, 0, Math.PI * 2); c.fill();
  c.restore();
}
function earthIcon(g, x, y, r, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha *= a;
  g.fx.glow(x, y, r * 2.4, '#6ac0ff', 0.3);
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip();
  ball(g, x, y, r, '#2f8fd0', '#8ad0ff', '#0c3a6a');
  c.fillStyle = '#5f9a4e';
  [[-0.3, -0.2, 0.4, 0.28], [0.35, 0.2, 0.3, 0.4], [0.05, 0.55, 0.26, 0.16]].forEach(([dx, dy, rx, ry]) => { c.beginPath(); c.ellipse(x + dx * r, y + dy * r, rx * r, ry * r, 0.4, 0, Math.PI * 2); c.fill(); });
  c.restore();
}

// ------------------------------------------------------------------ scene
export default {
  id: 'c05s06x3',
  images: {},
  ambient: { name: 'wind', vol: 0.08 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm để xem tiếp', hotspot: { x: 1250, y: 560 },
      sfx: [{ at: 0.4, name: 'rumble', opts: { dur: 3, vol: 0.4 } }, { at: 3.8, name: 'whoosh', opts: { vol: 0.35, pitch: 0.6 } }, { at: 10.0, name: 'chime', opts: { vol: 0.35 } }, { at: 12.0, name: 'pop', opts: { vol: 0.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm để xem tiếp', hotspot: { x: 760, y: 700 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.5 } }, { at: 7.4, name: 'whoosh', opts: { vol: 0.6, pitch: 1.5 } }, { at: 9.8, name: 'chime', opts: { vol: 0.4 } }, { at: 13.8, name: 'hum', opts: { dur: 3, vol: 0.2, pitch: 0.7 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm để xem tiếp', hotspot: { x: 1650, y: 830 },
      sfx: [{ at: 1.8, name: 'chime', opts: { vol: 0.3, pitch: 0.8 } }, { at: 6.0, name: 'hum', opts: { dur: 4, vol: 0.25 } }, { at: HIT_T, name: 'impact', opts: { vol: 0.3 } }, { at: 13.5, name: 'chime', opts: { vol: 0.3, pitch: 1.2 } }, { at: 18.4, name: 'chime', opts: { vol: 0.5 } }, { at: 18.6, name: 'sparkle', opts: { vol: 0.4 } }] },
  ],

  render(g, b, t) {
    const T = g.time;
    const ctx = g.ctx;
    const bb = Math.max(b, 0), tt = b < 0 ? 0 : t;
    const ts = g.stepped(tt, 10);

    // ==================================================== b1: asteroid vs Everest
    if (bb === 0) {
      L.drawSky(g, DUSK, { horizon: GROUND });
      L.sun(g, 300, 640, 50, DUSK, 0.7);
      L.clouds(g, T, { y0: 90, y1: 420, count: 4, color: '#f6d4b8', alpha: 0.28, speed: 3, seed: 'x6c-c' });
      const gg = ctx.createLinearGradient(0, GROUND, 0, 1080);
      gg.addColorStop(0, '#6a5a4a'); gg.addColorStop(1, '#2e241c');
      ctx.fillStyle = gg; ctx.fillRect(-100, GROUND, 2120, 300);
      // km ruler
      const rk = g.p(tt, 0.2, 1.0);
      if (rk > 0) {
        ctx.save(); ctx.globalAlpha = rk; ctx.strokeStyle = '#ffe2a8'; ctx.fillStyle = '#ffe2a8'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(140, GROUND); ctx.lineTo(140, GROUND - 10 * KM); ctx.stroke();
        for (let i = 0; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(140, GROUND - i * KM); ctx.lineTo(140 + (i % 5 === 0 ? 34 : 18), GROUND - i * KM); ctx.stroke(); }
        ctx.restore();
        g.text.label('10 km', 90, GROUND - 10 * KM, { size: 26, color: '#ffe2a8', alpha: rk });
        g.text.label('5 km', 80, GROUND - 5 * KM, { size: 26, color: '#ffe2a8', alpha: rk });
      }
      // everest (slides in at 3.4)
      const ek = g.p(tt, 3.4, 6.0, 'outCubic');
      const ex = g.lerp(-500, 560, ek);
      X.mountain(g, ex, GROUND, 1000, 8.8 * KM, { alpha: ek > 0 ? 1 : 0 });
      // asteroid (rises with stepped "settling" at 0.4)
      const ak = g.p(tt, 0.4, 1.8, 'outBack');
      const rock = rockLayer(g);
      const ax = 1360, sc = Math.max(0.05, ak);
      L.shadow(g, ax, GROUND + 10, 760 * sc, 0.5 * ak);
      ctx.save(); ctx.translate(ax, GROUND + 12 * 0); ctx.scale(sc, sc);
      const wob = (ak < 1 ? 0 : 1) * 0;
      ctx.drawImage(rock, -400, -736 + wob, 800, 780);
      ctx.restore();
      g.fx.glow(ax, GROUND - 360, 560, '#ff9a5a', 0.12 * ak * (0.8 + 0.2 * Math.sin(T * 2)));
      // widths and heights
      L.dimension(g, ax - 360, 140, ax + 360, 140, 'rộng ≈ 10 km', g.p(tt, 1.8, 2.8));
      if (ek > 0) {
        ctx.save(); ctx.globalAlpha = g.p(tt, 5.4, 6.2); ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
        ctx.beginPath(); ctx.moveTo(ex, GROUND - 8.8 * KM); ctx.lineTo(ex, GROUND); ctx.stroke(); ctx.restore();
        g.text.label('Everest · 8,8 km', ex, GROUND - 8.8 * KM - 54, { size: 36, color: '#fff3dc', alpha: g.p(tt, 5.4, 6.2), box: true });
      }
      // "the rock is taller"
      const tk = g.p(tt, 10.0, 11.0);
      if (tk > 0) {
        const yE = GROUND - 8.8 * KM, yA = GROUND - 10 * KM, bx = ax + 400;
        ctx.save(); ctx.globalAlpha = tk; ctx.strokeStyle = '#ff9a6a'; ctx.lineWidth = 4; ctx.setLineDash([16, 10]);
        ctx.beginPath(); ctx.moveTo(ex, yE); ctx.lineTo(bx + 40, yE); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(bx, yE); ctx.lineTo(bx, yA); ctx.moveTo(bx - 16, yA + 22); ctx.lineTo(bx, yA); ctx.lineTo(bx + 16, yA + 22); ctx.stroke();
        ctx.restore();
        g.text.label('cao hơn ≈ 1,2 km', bx - 40, yE + 70, { size: 32, color: '#ffb070', alpha: tk, box: true });
      }
      // a city is just a sliver
      const ck = g.p(tt, 11.9, 12.9);
      if (ck > 0) {
        skyline(g, 1700, GROUND, ck);
        g.text.label('cả một thành phố', 1760, GROUND - 170, { size: 32, color: '#fff3dc', alpha: ck, box: true, line: { x: 1780, y: GROUND - 36 } });
        g.text.label('chỉ là một vệt mỏng', 1760, GROUND - 116, { size: 30, color: '#ffe2a8', alpha: g.p(tt, 13.0, 14.0), box: true });
      }
      L.chip(g, 'Thiên thạch rộng khoảng 10 km', 960, 56, { alpha: g.p(tt, 0.8, 1.6) * (1 - g.p(tt, 9.0, 9.8)), border: '#ff9a6a', size: 34 });
      L.chip(g, 'Cao hơn cả núi cao nhất thế giới!', 960, 56, { icon: '🏔️', alpha: g.p(tt, 10.2, 11.0), border: '#ffe2a8', size: 34 });
      if (b < 0) g.text.era('Thiên thạch to và nhanh cỡ nào?', 1, { sub: 'khám phá thêm · to cỡ nào?' });
      else g.text.era('To cỡ nào?', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 3.0, 3.8)), { sub: 'đặt cạnh núi Everest nhé' });
      L.motes(g, T, { count: 24, color: '#fff2c8', alpha: 0.3, wind: 8, seed: 'x6c-m1', size: 2 });
      return;
    }

    // ==================================================== b2: how fast
    if (bb === 1) {
      const bg = ctx.createLinearGradient(0, 0, 0, 1080);
      bg.addColorStop(0, '#0f2a44'); bg.addColorStop(1, '#0a1a2c');
      ctx.fillStyle = bg; ctx.fillRect(-100, -100, 2120, 1280);
      const rs = g.rng('x6c-sea');
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 40; i++) { const x = rs() * 1920, y = rs() * 1080, w = 40 + rs() * 90, ph = Math.sin(T * 0.6 + i) * 10; ctx.beginPath(); ctx.moveTo(x + ph, y); ctx.quadraticCurveTo(x + w / 2 + ph, y - 8, x + w + ph, y); ctx.stroke(); }
      ctx.restore();
      const mk = 0.35 + 0.65 * g.p(tt, 4.9, 6.0);
      ctx.save(); ctx.globalAlpha = mk;
      ctx.strokeStyle = 'rgba(150,230,240,0.3)'; ctx.lineWidth = 40; ctx.lineJoin = 'round'; polyPath(ctx, VN); ctx.stroke();
      const lg = ctx.createLinearGradient(0, 100, 0, 1020); lg.addColorStop(0, '#7a9a52'); lg.addColorStop(1, '#5a8a4a');
      ctx.fillStyle = lg; polyPath(ctx, VN); ctx.fill();
      ctx.strokeStyle = '#e8f4e0'; ctx.lineWidth = 5; ctx.stroke();
      ctx.restore();
      g.text.label('Việt Nam', 480, 560, { size: 44, color: '#fff3dc', alpha: mk * g.p(tt, 5.0, 6.0) });
      g.text.label('Biển Đông', 1180, 760, { size: 40, color: '#9fc8e8', alpha: 0.7 * g.p(tt, 5.0, 6.0) });
      // cities
      const ck = g.p(tt, 5.6, 6.6);
      [[HN, 'Hà Nội', -1], [HCM, 'TP. Hồ Chí Minh', 1]].forEach(([p, name, side]) => {
        ctx.save(); ctx.globalAlpha = ck; ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        g.text.label(name, p.x + side * 30, p.y + (side > 0 ? 6 : -40), { size: 34, color: '#fff3dc', alpha: ck, align: side > 0 ? 'left' : 'right', box: true });
      });
      // the sky streak at the start (20 km per second)
      const sk = g.p(tt, 0.4, 3.0, 'linear');
      if (sk > 0 && sk < 1) {
        const x = g.lerp(-200, 2100, sk), y = 300 + 140 * sk;
        L.asteroid(g, x, y, 22, { x: -1, y: -0.2 }, T, 1);
      }
      // the race
      const race = g.p(tt, 7.4, 9.8, 'inOutSine');
      const route = (u) => { const f = Math.min(0.9999, Math.max(0, u)) * (ROUTE.length - 1), i = Math.floor(f), k = f - i; return { x: g.lerp(ROUTE[i][0], ROUTE[i + 1][0], k), y: g.lerp(ROUTE[i][1], ROUTE[i + 1][1], k) }; };
      if (tt >= 7.4) {
        ctx.save(); ctx.strokeStyle = 'rgba(255,200,120,0.5)'; ctx.lineWidth = 5; ctx.setLineDash([12, 12]); ctx.beginPath();
        for (let i = 0; i <= 30; i++) { const p = route(i / 30); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke(); ctx.restore();
        const p = route(race), q = route(Math.max(0, race - 0.04));
        L.asteroid(g, p.x, p.y, 16, { x: q.x - p.x || -0.01, y: q.y - p.y || -1 }, T, 1 - g.p(tt, 9.9, 10.7));
        // stopwatch, 60 s in 2.4 s
        stopwatch(g, 1450, 360, 140, race, `${String(Math.round(race * 60)).padStart(2, '0')} giây`, '#ff9a6a');
        g.text.label('≈ 1.200 km', 1160, 520, { size: 30, color: '#ffe2a8', alpha: g.p(tt, 8.0, 9.0), box: true });
      }
      // the plane (taxiing at HN, 2 hours later still far away)
      if (tt >= 7.4) {
        const pk = tt < 13.8 ? 0.012 * (tt - 7.4) : 0.012 * 6.4 + 0.3 * g.p(tt, 13.8, 18.0, 'inOutSine');
        const pp = route(pk), pq = route(pk + 0.02);
        plane(g, pp.x + 24, pp.y + 22, 0.9, Math.atan2(pq.y - pp.y, pq.x - pp.x) - 0.3, g.p(tt, 7.4, 8.2));
        const wk = g.p(tt, 13.8, 14.8);
        if (wk > 0) {
          const h = g.p(tt, 13.8, 18.0, 'linear');
          stopwatch(g, 1450, 780, 120, h, '2 giờ', '#9fe0ff');
          g.text.label('máy bay mới bay được một đoạn', 1160, 640, { size: 30, color: '#cfe6ff', alpha: wk, box: true });
        }
      }
      L.chip(g, 'Lao nhanh khoảng 20 km mỗi giây!', 960, 190, { icon: '☄️', alpha: g.p(tt, 0.6, 1.4) * (1 - g.p(tt, 4.6, 5.2)), border: '#ff9a6a', size: 36 });
      L.chip(g, 'Hà Nội → TP. Hồ Chí Minh: khoảng 1 phút', 1100, 190, { alpha: g.p(tt, 8.2, 9.0) * (1 - g.p(tt, 13.2, 13.8)), border: '#ffb347', size: 32 });
      L.chip(g, 'Máy bay mất khoảng 2 giờ!', 1100, 190, { icon: '✈️', alpha: g.p(tt, 14.0, 14.8), border: '#9fe0ff', size: 34 });
      if (b < 0) g.text.era('Thiên thạch to và nhanh cỡ nào?', 1, { sub: 'khám phá thêm · nhanh cỡ nào?' });
      else g.text.era('Nhanh cỡ nào?', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 3.6, 4.4)), { sub: 'từ Hà Nội vào Thành phố Hồ Chí Minh' });
      return;
    }

    // ==================================================== b3: we are watching, and practising
    {
      const bg = ctx.createLinearGradient(0, 0, 0, 1080);
      bg.addColorStop(0, '#04060f'); bg.addColorStop(1, '#101a34');
      ctx.fillStyle = bg; ctx.fillRect(-100, -100, 2120, 1280);
      g.fx.starfield({ seed: 'x6c-stars', count: 600, t: T, drift: { x: -3, y: 0 }, twinkle: 0.6 });
      // DART scene (from 5.9)
      const dk = g.p(tt, 5.4, 6.6, 'outCubic');
      const sky = 1 - 0.55 * dk;
      // observatories on the hills
      ctx.save(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#080c16'; ctx.beginPath(); ctx.moveTo(-50, 1080); ctx.lineTo(-50, 930);
      for (let x = -50; x <= 1980; x += 40) ctx.lineTo(x, 930 - 36 * Math.sin(x * 0.004 + 1) - 16 * Math.sin(x * 0.013));
      ctx.lineTo(1980, 1080); ctx.closePath(); ctx.fill();
      [[420, 0.4], [960, 1.9], [1500, 3.1]].forEach(([dx, ph], i) => {
        const dy = 930 - 36 * Math.sin(dx * 0.004 + 1) - 16 * Math.sin(dx * 0.013);
        ctx.fillStyle = '#16203a'; ctx.beginPath(); ctx.arc(dx, dy, 74, Math.PI, 0); ctx.lineTo(dx + 74, dy + 44); ctx.lineTo(dx - 74, dy + 44); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(160,200,255,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(dx, dy, 74, Math.PI * 1.05, Math.PI * 1.7); ctx.stroke();
        ctx.fillStyle = '#04060c'; ctx.beginPath(); ctx.moveTo(dx - 4, dy - 74); ctx.lineTo(dx + 16, dy - 72); ctx.lineTo(dx + 12, dy - 6); ctx.lineTo(dx - 12, dy - 6); ctx.closePath(); ctx.fill();
        const sweep = g.p(tt, 1.4, 5.9, 'linear');
        const an = -Math.PI / 2 + 0.8 * Math.sin(sweep * 8 + ph) * (1 - 0.5 * dk);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const gr = ctx.createLinearGradient(dx, dy - 60, dx + Math.cos(an) * 800, dy - 60 + Math.sin(an) * 800);
        gr.addColorStop(0, 'rgba(160,210,255,0.28)'); gr.addColorStop(1, 'rgba(160,210,255,0)');
        ctx.fillStyle = gr; ctx.globalAlpha = g.p(tt, 1.2, 2.0) * sky;
        ctx.beginPath(); ctx.moveTo(dx - 8, dy - 70); ctx.lineTo(dx + 8, dy - 70);
        ctx.lineTo(dx + Math.cos(an) * 800 + 90, dy - 60 + Math.sin(an) * 800); ctx.lineTo(dx + Math.cos(an) * 800 - 90, dy - 60 + Math.sin(an) * 800); ctx.closePath(); ctx.fill();
        ctx.restore();
      });
      ctx.restore();
      // a faint tracked dot with a reticle
      const rtk = g.p(tt, 2.8, 3.6) * (1 - dk);
      if (rtk > 0) {
        const rx = 1300 - 80 * (tt - 2.8), ry = 300 + 20 * (tt - 2.8);
        ctx.save(); ctx.globalAlpha = rtk; ctx.strokeStyle = '#9fe0ff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(rx, ry, 34, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx - 50, ry); ctx.lineTo(rx - 18, ry); ctx.moveTo(rx + 18, ry); ctx.lineTo(rx + 50, ry); ctx.moveTo(rx, ry - 50); ctx.lineTo(rx, ry - 18); ctx.moveTo(rx, ry + 18); ctx.lineTo(rx, ry + 50); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(rx, ry, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      if (dk > 0) {
        ctx.save(); ctx.globalAlpha = dk;
        ctx.fillStyle = 'rgba(4,8,20,0.6)'; ctx.fillRect(-10, -10, 1940, 1100);
        // orbits: before (dashed) and after (bright)
        const shrink = g.p(tt, 13.4, 15.5, 'inOutSine');
        const k = 1 - 0.14 * shrink;
        const per = g.lerp(7.0, 6.0, shrink);
        const mt = tt < 13.4 ? tt / 7.0 : (13.4 / 7.0) + (tt - 13.4) / per;
        const mp = (u) => ({ x: ORBIT.cx + Math.cos(u * Math.PI * 2) * ORBIT.rx * (tt < HIT_T ? 1 : k), y: ORBIT.cy + Math.sin(u * Math.PI * 2) * ORBIT.ry * (tt < HIT_T ? 1 : k) });
        ctx.strokeStyle = 'rgba(255,226,168,0.35)'; ctx.lineWidth = 3; ctx.setLineDash([12, 10]);
        ctx.beginPath(); ctx.ellipse(ORBIT.cx, ORBIT.cy, ORBIT.rx, ORBIT.ry, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        if (tt >= HIT_T) { ctx.strokeStyle = '#9fe08a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(ORBIT.cx, ORBIT.cy, ORBIT.rx * k, ORBIT.ry * k, 0, 0, Math.PI * 2); ctx.stroke(); }
        // big asteroid + moonlet
        const m = mp(mt);
        const hitU = HIT_T / 7.0;
        const mh = { x: ORBIT.cx + Math.cos(hitU * Math.PI * 2) * ORBIT.rx, y: ORBIT.cy + Math.sin(hitU * Math.PI * 2) * ORBIT.ry };
        ball(g, ORBIT.cx, ORBIT.cy, 110, '#7a6a5e', '#c8b8a8', '#2a2018');
        ctx.fillStyle = 'rgba(30,20,16,0.45)'; [[-30, -20, 22], [40, 30, 28], [-10, 50, 14], [30, -50, 16]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(ORBIT.cx + dx, ORBIT.cy + dy, r, 0, Math.PI * 2); ctx.fill(); });
        if (tt < HIT_T) ball(g, m.x, m.y, 34, '#8a7a6e', '#d8c8b8', '#2a2018');
        else ball(g, m.x, m.y, 34, '#8a7a6e', '#d8c8b8', '#2a2018');
        // the spacecraft
        const fly = g.p(tt, 6.4, HIT_T, 'linear');
        const sx = g.lerp(-120, mh.x, fly), sy = g.lerp(740, mh.y, fly);
        if (tt < HIT_T) dart(g, sx, sy, Math.atan2(mh.y - 740, mh.x + 120), 1);
        ctx.restore();
        if (tt >= HIT_T && tt < HIT_T + 1.6) {                                       // the gentle bump
          const kk = tt - HIT_T;
          g.fx.glow(mh.x, mh.y, 90 + 160 * g.p(kk, 0, 0.6, 'outExpo'), '#fff0c8', 0.9 * (1 - g.p(kk, 0.1, 1.2)));
          g.fx.particles({ seed: 'x6c-bump', count: 40, t: kk, origin: mh, originSpread: 20, speed: [40, 220], angle: [0, Math.PI * 2], life: [0.8, 1.6], size: [2, 5], colors: ['#fff3d6', '#c8b8a8'], shape: 'glow', blend: 'lighter', alpha: 0.8 });
        }
      }
      // reassuring ending: our Earth, calm
      const ek = g.p(tt, 17.6, 18.8, 'outCubic');
      if (ek > 0) {
        earthIcon(g, 1650, 760, 90, ek);
        X.tick(g, 1760, 690, 70, g.p(tt, 18.6, 19.4), '#8fe08a');
      }
      L.chip(g, 'Em đừng lo nhé!', 960, 190, { icon: '💙', alpha: g.p(tt, 0.5, 1.2) * (1 - g.p(tt, 1.9, 2.5)), border: '#9fe0ff', size: 38 });
      L.chip(g, 'Kính thiên văn luôn canh chừng bầu trời', 960, 190, { icon: '🔭', alpha: g.p(tt, 2.4, 3.2) * (1 - g.p(tt, 5.4, 6.0)), border: '#9fe0ff', size: 34 });
      L.chip(g, 'Năm 2022 · tàu vũ trụ DART', 960, 190, { alpha: g.p(tt, 6.0, 6.8) * (1 - g.p(tt, 10.0, 10.8)), border: '#ffb347', size: 34 });
      L.chip(g, 'đâm nhẹ vào mặt trăng tí hon của tiểu hành tinh', 960, 190, { alpha: g.p(tt, 10.8, 11.6) * (1 - g.p(tt, 13.0, 13.6)), border: '#ffb347', size: 30 });
      L.chip(g, 'Quỹ đạo ngắn lại chút xíu', 960, 190, { icon: '🟢', alpha: g.p(tt, 13.6, 14.4) * (1 - g.p(tt, 15.6, 16.2)), border: '#9fe08a', size: 34 });
      L.chip(g, 'Buổi tập bảo vệ Trái Đất', 960, 190, { icon: '🛡️', alpha: g.p(tt, 16.0, 16.8), border: '#ffe08a', size: 36 });
      L.chip(g, 'Hiện chưa thấy thiên thạch lớn nào sắp đâm vào Trái Đất', 960, 262, { alpha: g.p(tt, 18.3, 19.3), border: '#8fe08a', size: 32 });
      if (b < 0) g.text.era('Thiên thạch to và nhanh cỡ nào?', 1, { sub: 'khám phá thêm · chúng ta đang canh chừng' });
      else g.text.era('Chúng ta đang canh chừng', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 5.0, 5.8)), { sub: 'và đã tập luyện rồi' });
    }
  },
};
