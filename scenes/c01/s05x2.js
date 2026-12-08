/**
 * scenes/c01/s05x2.js — explore "Sao neutron và cơn mưa vàng" (c01s05x2), parent c01s05.
 *
 * Role:      scene module (spec §3.1). b1 a white-blue neutron star laid over a city map ("rộng khoảng
 *            20 km — cỡ một thành phố"), then a seesaw: a teaspoon of its stuff slams the plank down
 *            against a whole mountain · b2 two neutron stars spiral in (stepped), merge in a flash, ripples
 *            run through a stretched space-sheet, an L-shaped detector on a small Earth "hears" a rising
 *            chirp (2017) · b3 a rain of gold particles, a hand with a gold ring, and "more gold than the
 *            whole Earth".
 * Inputs:    render(g, b, t, S); image earth = c01/earth (read-only).
 *            Times follow the narration sentences (content/explore/c01.json + manifest durations).
 * Outputs:   draws one 1920x1080 frame on g.ctx.
 * Invariants: pure and deterministic (tables from g.rng in init, city map baked through g.layer);
 *            t may exceed duration — loops idle; <= ~1,500 primitives per frame, particles <= 420.
 * Failure:   a missing image shows the engine placeholder; the scene still renders.
 */
import { backdrop, withDrift } from './_lib.js';
import { TAU, rgba, soft, glowAt, win, chip, chip2, plate, deepSky, step } from './_explore_wp2.js';

const CITY = { x: 520, y: 500, r: 270 };
const SHEET = { x: 700, y: 500 };                 // spacetime sheet centre (b2)
const EARTH = { x: 1520, y: 670, r: 118 };

function build(S, g) {
  const r = g.rng('c01s05x2');
  S.blocks = Array.from({ length: 70 }, () => ({ a: r() * TAU, d: Math.sqrt(r()) * 0.92, w: 10 + r() * 24, h: 8 + r() * 20, c: r() }));
  S.bg = Array.from({ length: 40 }, () => ({ x: r() * 1920, y: r() * 1080, s: 1 + r() * 1.5, a: 0.3 + 0.7 * r(), ph: r() * TAU }));
}

/** Baked city map disc (streets, river, blocks, ring road) 2r x 2r. */
function cityLayer(g, S) {
  const R = CITY.r, D = R * 2;
  return g.layer('c01s05x2:city', D, D, (c) => {
    c.translate(R, R);
    c.beginPath(); c.arc(0, 0, R, 0, TAU); c.clip();
    c.fillStyle = '#16232f'; c.fillRect(-R, -R, D, D);
    c.fillStyle = '#1d3a2a';                                    // park
    c.beginPath(); c.ellipse(-110, 120, 90, 60, 0.4, 0, TAU); c.fill();
    c.strokeStyle = '#2f6aa8'; c.lineWidth = 36; c.lineCap = 'round';   // river
    c.beginPath(); c.moveTo(-R, -90); c.bezierCurveTo(-120, -160, 60, 40, R, 70); c.stroke();
    c.strokeStyle = '#4a89c8'; c.lineWidth = 10;
    c.beginPath(); c.moveTo(-R, -90); c.bezierCurveTo(-120, -160, 60, 40, R, 70); c.stroke();
    c.strokeStyle = 'rgba(210,220,235,0.55)'; c.lineWidth = 5;      // streets
    for (let i = -6; i <= 6; i++) {
      c.beginPath(); c.moveTo(i * 44, -R); c.lineTo(i * 44 + (i % 3) * 20, R); c.stroke();
      c.beginPath(); c.moveTo(-R, i * 44 + 12); c.lineTo(R, i * 44 - (i % 2) * 24); c.stroke();
    }
    c.lineWidth = 12; c.strokeStyle = 'rgba(255,214,150,0.6)';    // ring road
    c.beginPath(); c.arc(0, 0, R * 0.62, 0, TAU); c.stroke();
    c.beginPath(); c.arc(0, 0, R * 0.9, 0, TAU); c.stroke();
    for (const q of S.blocks) {
      c.fillStyle = q.c < 0.3 ? '#3a4d63' : (q.c < 0.7 ? '#54687f' : '#7b8da3');
      c.fillRect(Math.cos(q.a) * q.d * R - q.w / 2, Math.sin(q.a) * q.d * R - q.h / 2, q.w, q.h);
    }
    c.fillStyle = '#e04a3a';                                    // map pin
    c.beginPath(); c.arc(0, -10, 14, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(-10, 0); c.lineTo(0, 30); c.lineTo(10, 0); c.fill();
  });
}

function neutronStar(g, x, y, r, T, a = 1) {
  if (a <= 0 || r <= 0) return;
  const ctx = g.ctx;
  glowAt(g, x, y, r * 3.4, '#7fb0ff', 0.32 * a);
  glowAt(g, x, y, r * 1.9, '#cfe4ff', 0.5 * a);
  ctx.save();
  ctx.globalAlpha = a;
  const gr = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#cfe0ff'); gr.addColorStop(1, '#6f94e0');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(160,200,255,0.5)'; ctx.lineWidth = Math.max(2, r * 0.03);
  for (let i = 0; i < 3; i++) {                                   // magnetic-field style shimmer arcs
    ctx.beginPath(); ctx.ellipse(x, y, r * (0.4 + 0.25 * i), r * 0.95, T * 0.6 + i * 1.1, -1.2, 1.2); ctx.stroke();
  }
  ctx.restore();
}

function mountain(g, x, y, w, h, a = 1) {
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#6a7388';
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w * 0.12, y - h); ctx.lineTo(x + w * 0.05, y - h * 0.86); ctx.lineTo(x + w * 0.16, y - h * 0.97); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4c556a';
  ctx.beginPath(); ctx.moveTo(x - w * 0.12, y - h); ctx.lineTo(x + w * 0.05, y - h * 0.86); ctx.lineTo(x + w * 0.16, y - h * 0.97); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w * 0.08, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2f6ff';                                         // snow cap
  ctx.beginPath(); ctx.moveTo(x - w * 0.12, y - h); ctx.lineTo(x - w * 0.2, y - h * 0.72); ctx.lineTo(x - w * 0.1, y - h * 0.78); ctx.lineTo(x - w * 0.02, y - h * 0.68); ctx.lineTo(x + w * 0.05, y - h * 0.86); ctx.lineTo(x + w * 0.16, y - h * 0.97); ctx.lineTo(x + w * 0.1, y - h * 0.74); ctx.lineTo(x, y - h * 0.8); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function spoon(g, x, y, rot, glow, a = 1) {
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1.45, 1.45);
  ctx.strokeStyle = '#d8dde6'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-95, -6); ctx.stroke();
  ctx.fillStyle = '#e6ebf2';
  ctx.beginPath(); ctx.ellipse(10, 0, 34, 22, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#9fc0ff';
  ctx.beginPath(); ctx.ellipse(10, -4, 28, 13, 0, Math.PI, TAU); ctx.fill();
  ctx.restore();
  glowAt(g, x + Math.cos(rot) * 10, y + Math.sin(rot) * 10 - 10, 70, '#bcd8ff', 0.65 * glow * a);
}

function beat1(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  withDrift(g, T, 's5x2-a', 0.012, () => deepSky(g, T, { seed: 's5x2-sky', stars: 190, lit: 0.7, a: ['#03040c', '#1a1450', '#5a2a9a', '#c85a8a'], b: ['#020509', '#0a2a4a', '#1f6a8a'] }));
  // the city map appears under the star
  const star = g.p(t, 0.3, 2.0);
  const toMap = g.p(t, 4.6, 6.6);
  const mapA = toMap;
  if (mapA > 0) {
    ctx.save();
    ctx.globalAlpha = mapA;
    ctx.drawImage(cityLayer(g, S), CITY.x - CITY.r, CITY.y - CITY.r);
    ctx.strokeStyle = 'rgba(255,233,160,0.9)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(CITY.x, CITY.y, CITY.r, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  neutronStar(g, CITY.x, CITY.y, CITY.r * (1 - 0.0 * toMap), T, star * (1 - 0.52 * toMap));
  // 20 km dimension line
  const da = g.p(t, 6.6, 7.6);
  if (da > 0) {
    const y = CITY.y + CITY.r + 46;
    ctx.save();
    ctx.globalAlpha = da; ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(CITY.x - CITY.r, y); ctx.lineTo(CITY.x + CITY.r, y);
    for (const x of [CITY.x - CITY.r, CITY.x + CITY.r]) { ctx.moveTo(x, y - 16); ctx.lineTo(x, y + 16); }
    ctx.stroke();
    ctx.restore();
    chip(g, '≈ 20 km — cỡ một thành phố', CITY.x, y + 54, { size: 38, alpha: da, border: '#ffe9a0' });
  }
  g.text.label('Sao neutron', CITY.x, 150, { size: 58, color: '#eaf4ff', alpha: win(g, t, 1.0, 2.0, 7.4, 8.2), box: true });
  chip(g, 'mà nặng hơn cả Mặt Trời!', CITY.x, 150, { size: 40, alpha: g.p(t, 8.0, 9.2), border: '#ffe9a0', icon: '⚖' });
  // seesaw
  const sa = g.p(t, 10.4, 11.6);
  if (sa > 0) {
    const px = 1400, py = 760;
    // plank angle: right (mountain) end down at first, slam to spoon side at 16.0
    const slam = g.p(t, 16.0, 16.35, 'inQuad');
    const bounce = t > 16.35 ? Math.exp(-(t - 16.35) * 4) * Math.sin((t - 16.35) * 16) * 0.05 : 0;
    const th = g.lerp(0.1, -0.2, slam) + bounce;
    const L = 290;
    const ex = (s) => ({ x: px + s * L * Math.cos(th), y: py + s * L * Math.sin(th) });
    const left = ex(-1), right = ex(1);
    ctx.save();
    ctx.globalAlpha = sa;
    ctx.fillStyle = '#4a3a2a'; ctx.beginPath(); ctx.moveTo(px - 54, 835); ctx.lineTo(px, py + 8); ctx.lineTo(px + 54, 835); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(px, 840, 330, 14, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#c28a4a'; ctx.lineWidth = 22; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(left.x, left.y); ctx.lineTo(right.x, right.y); ctx.stroke();
    ctx.strokeStyle = '#e6b878'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(left.x, left.y - 7); ctx.lineTo(right.x, right.y - 7); ctx.stroke();
    ctx.restore();
    mountain(g, right.x - 55, right.y - 12, 250, 190, sa);
    // the teaspoon drops in
    const drop = g.p(t, 13.6, 16.0, 'inQuad');
    const sp = ex(-0.78);
    const sy = g.lerp(sp.y - 330, sp.y - 24, drop);
    spoon(g, sp.x, sy, -0.1 + th, 1, g.p(t, 11.7, 12.6) * sa);
    chip(g, '1 thìa nhỏ nặng hơn cả một ngọn núi!', 1400, 330, { size: 36, alpha: g.p(t, 11.9, 12.9), border: '#ffe9a0', icon: '🥄' });
    g.text.label('rầm!', 1120, 640, { size: 64, color: '#ffe9a0', alpha: win(g, t, 16.15, 16.4, 17.4, 18.2), box: false });
  }
  if (t < 1.8) plate(g, 'Sao neutron', 'nhỏ mà nặng khủng khiếp', g.p(t, 0.3, 1.0) * (1 - g.p(t, 1.4, 1.8)));
}

/** Height (screen px, + = down) of the spacetime sheet at world offset (px, py) from the centre. */
function sheetH(px, py, stars, ripple) {
  let h = 0;
  for (const s of stars) { const d2 = (px - s.x) * (px - s.x) + (py - s.y) * (py - s.y); h += 64 * s.m * Math.exp(-d2 / (2 * 120 * 120)); }
  if (ripple && ripple.age > 0) {
    const d = Math.hypot(px, py), front = 360 * ripple.age;
    if (d < front) h += 34 * Math.sin(d * 0.042 - ripple.age * 11) * Math.exp(-d / 520) * Math.min(1, (front - d) / 60) * ripple.amp;
  }
  return h;
}

function sheet(g, stars, ripple, a) {
  const ctx = g.ctx;
  const nu = 17, nv = 13, W = 540, Hh = 430, seg = 40;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.lineWidth = 2;
  for (let i = 0; i < nu; i++) {
    const px = -W + (i / (nu - 1)) * 2 * W;
    ctx.strokeStyle = `rgba(130,180,255,${0.25 + 0.3 * (1 - Math.abs(i - 8) / 8)})`;
    ctx.beginPath();
    for (let k = 0; k <= seg; k++) {
      const py = -Hh + (k / seg) * 2 * Hh;
      const X = SHEET.x + px, Y = SHEET.y + py * 0.6 + sheetH(px, py, stars, ripple);
      if (k) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
    }
    ctx.stroke();
  }
  for (let j = 0; j < nv; j++) {
    const py = -Hh + (j / (nv - 1)) * 2 * Hh;
    ctx.strokeStyle = `rgba(130,180,255,${0.25 + 0.3 * (1 - Math.abs(j - 6) / 6)})`;
    ctx.beginPath();
    for (let k = 0; k <= seg; k++) {
      const px = -W + (k / seg) * 2 * W;
      const X = SHEET.x + px, Y = SHEET.y + py * 0.6 + sheetH(px, py, stars, ripple);
      if (k) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function beat2(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  withDrift(g, T, 's5x2-b', 0.01, () => deepSky(g, T, { seed: 's5x2-sky', stars: 150, lit: 0.6 }));
  // two neutron stars spiral in (stepped), faster and faster
  const tm = step(g, t, 12);
  const u = g.p(tm, 0.5, 5.3, 'linear');
  const rad = 250 * Math.pow(1 - u, 0.75);
  const ph = 2.0 + 30 * Math.pow(u, 1.7) + 4 * u;
  const merged = t >= 5.3;
  const A = { x: Math.cos(ph) * rad, y: Math.sin(ph) * rad * 0.9, m: merged ? 0 : 1 };
  const B = { x: -A.x, y: -A.y, m: merged ? 0 : 1 };
  const M = { x: 0, y: 0, m: merged ? 1.8 * (1 - g.p(t, 5.6, 9.0)) + 0.6 : 0 };
  const ripple = { age: Math.max(0, t - 5.3), amp: g.p(t, 5.3, 6.4) * (1 - g.p(t, 15, 19) * 0.7) };
  sheet(g, merged ? [M] : [A, B], ripple, g.p(t, 0.2, 1.2));
  const proj = (p) => ({ x: SHEET.x + p.x, y: SHEET.y + p.y * 0.6 + sheetH(p.x, p.y, merged ? [M] : [A, B], null) - 30 });
  if (!merged) {
    for (const s of [A, B]) { const p = proj(s); neutronStar(g, p.x, p.y, 30, T, g.p(t, 0.2, 1.0)); }
    // an orbit trail
    ctx.save();
    ctx.globalAlpha = 0.35; ctx.strokeStyle = '#bcd4ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(SHEET.x, SHEET.y - 30, rad, rad * 0.54, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // the flash
  const fl = g.p(t, 5.3, 5.45) * (1 - g.p(t, 5.45, 7.2));
  if (fl > 0) { glowAt(g, SHEET.x, SHEET.y - 20, 520 * fl + 80, '#ffffff', 0.9 * fl); g.fx.flash(0.35 * fl, '#dce8ff'); }
  if (merged) {
    const pulse = 1 + 0.06 * Math.sin(T * 8);
    glowAt(g, SHEET.x, SHEET.y - 24, 110 * pulse, '#bcd8ff', 0.55 * g.p(t, 5.3, 7));
    neutronStar(g, SHEET.x, SHEET.y - 28, 38, T, g.p(t, 5.3, 6.4));
  }
  g.text.label('Hai sao neutron quay nhanh dần', SHEET.x, 120, { size: 46, color: '#eaf4ff', alpha: win(g, t, 0.6, 1.6, 5.0, 5.8), box: true });
  g.text.label('Va vào nhau và lóe sáng!', SHEET.x, 120, { size: 48, color: '#fff2d8', alpha: win(g, t, 5.6, 6.6, 7.8, 8.6), box: true });
  g.text.label('Không gian gợn lên như mặt nước', SHEET.x, 120, { size: 46, color: '#cfe0ff', alpha: g.p(t, 8.4, 9.6), box: true });
  // the detector on Earth hears the ripples
  const ea = g.p(t, 10.8, 12.0);
  if (ea > 0) {
    ctx.save();
    ctx.globalAlpha = ea;
    glowAt(g, EARTH.x, EARTH.y, EARTH.r * 1.8, '#5aa0ff', 0.25);
    ctx.drawImage(g.img('earth'), EARTH.x - EARTH.r, EARTH.y - EARTH.r, EARTH.r * 2, EARTH.r * 2);
    ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(EARTH.x - 70, EARTH.y - EARTH.r - 52); ctx.lineTo(EARTH.x - 70, EARTH.y - EARTH.r + 6); ctx.lineTo(EARTH.x + 24, EARTH.y - EARTH.r + 2); ctx.stroke();
    ctx.restore();
    g.text.label('máy dò hình chữ L', EARTH.x + 60, EARTH.y + EARTH.r + 52, { size: 32, color: '#ffe9a0', alpha: ea, box: true });
    // incoming wave arrows from the merger toward Earth
    ctx.save();
    ctx.globalAlpha = ea * 0.7; ctx.strokeStyle = '#bcd8ff'; ctx.lineWidth = 3; ctx.setLineDash([6, 12]); ctx.lineDashOffset = -T * 40;
    ctx.beginPath(); ctx.moveTo(SHEET.x + 140, SHEET.y + 40); ctx.quadraticCurveTo(1100, 640, EARTH.x - 80, EARTH.y - EARTH.r - 30); ctx.stroke();
    ctx.restore();
    // chirp panel
    const px = 1260, py = 250, pw = 520, ph2 = 220;
    const pa = g.p(t, 11.2, 12.4);
    ctx.save();
    ctx.globalAlpha = pa;
    ctx.fillStyle = 'rgba(4,10,24,0.85)'; ctx.strokeStyle = 'rgba(160,200,255,0.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph2, 20); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph2, 20); ctx.clip();
    const prog = g.p(t, 11.6, 16.0, 'linear');
    ctx.strokeStyle = '#7fe0ff'; ctx.lineWidth = 3.5;
    ctx.beginPath();
    const n = 260;
    for (let i = 0; i <= n * prog; i++) {
      const x = i / n;                                  // 0..1 along the panel
      const phase = 22 * x + 120 * Math.pow(x, 3);
      const amp = (0.12 + 0.8 * Math.pow(x, 1.6)) * (ph2 * 0.4);
      const X = px + 14 + x * (pw - 28), Y = py + ph2 / 2 + Math.sin(phase) * amp;
      if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
    }
    ctx.stroke();
    ctx.restore();
    chip(g, 'Năm 2017: tiếng "chirp" vút lên', 1520, 200, { size: 36, alpha: pa, border: '#7fe0ff', icon: '🔊' });
  }
}

function hand(g, x, y, s, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const skin = '#e8b78e', shade = '#c9946a';
  ctx.strokeStyle = skin; ctx.fillStyle = skin;
  ctx.lineWidth = 92;                                              // forearm
  ctx.beginPath(); ctx.moveTo(20, 240); ctx.lineTo(0, 40); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(-70, -90, 140, 150, 40); ctx.fill();   // palm
  ctx.lineWidth = 30;
  const fingers = [[-48, -86, -56, -176], [-16, -96, -14, -204], [18, -96, 22, -190], [50, -84, 62, -150]];
  for (const [x0, y0, x1, y1] of fingers) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
  ctx.lineWidth = 32;
  ctx.beginPath(); ctx.moveTo(-64, -10); ctx.lineTo(-118, -76); ctx.stroke();    // thumb
  ctx.strokeStyle = shade; ctx.lineWidth = 3;
  for (const [x0, y0, x1, y1] of fingers) { ctx.beginPath(); ctx.moveTo(x0 + 10, y0 - 4); ctx.lineTo(x1 + 10, y1 + 8); ctx.stroke(); }
  // gold ring on the third finger
  ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.ellipse(20, -128, 17, 8, -0.06, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#fff6c0';
  ctx.beginPath(); ctx.arc(20, -140, 6, 0, TAU); ctx.fill();
  ctx.restore();
  glowAt(g, x + 20 * s, y - 136 * s, 80 * s, '#ffd24a', 0.55 * a);
}

function beat3(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  withDrift(g, T, 's5x2-c', 0.01, () => deepSky(g, T, { seed: 's5x2-sky', stars: 150, lit: 0.6 }));
  const cx = 700, cy = 450;
  const fade = g.p(t, 0.2, 1.0);
  glowAt(g, cx, cy, 300 * (1 + 0.05 * Math.sin(T * 3)), '#ffd070', 0.35 * fade * (1 - 0.4 * g.p(t, 8, 14)));
  neutronStar(g, cx, cy, 34, T, 1 - g.p(t, 0.2, 2.4));
  const q = g.quality;
  g.fx.particles({ seed: 's5x2-gold', count: 330, t: T, origin: { x: cx, y: cy }, originSpread: 20, speed: [90, 330], life: [5, 9], size: [2.5, 6.5], colors: ['#ffd24a', '#fff0a0', '#ffb347', '#ffe9a0'], gravity: 18, loop: true, emitOver: 3, shape: 'glow', fade: 'inout', alpha: 0.95 * q + 0.05 });
  g.text.label('Mưa vàng!', cx, 150, { size: 64, color: '#ffe9a0', alpha: win(g, t, 0.4, 1.4, 5.0, 5.8), box: true });
  g.text.label('Hạt vàng bắn tung ra khắp không gian', cx, 150, { size: 44, color: '#fff2d8', alpha: win(g, t, 2.8, 3.8, 9.4, 10.2), box: true });
  // the hand with a gold ring (mẹ's ring)
  const ha = g.p(t, 6.0, 7.4);
  if (ha > 0) {
    hand(g, 1480, 700 + 40 * (1 - ha), 1.25, ha);
    chip2(g, 'Vàng trong nhẫn của mẹ', 'cũng ra đời như thế', 1480, 250, { size: 38, alpha: g.p(t, 6.2, 7.4), border: '#ffd24a' });
  }
  // more gold than the whole Earth
  const ea = g.p(t, 12.0, 13.4);
  if (ea > 0) {
    const bx = 330, by = 710;
    ctx.save();
    ctx.globalAlpha = ea;
    ctx.drawImage(g.img('earth'), bx - 80, by - 80, 160, 160);
    ctx.restore();
    glowAt(g, bx + 300, by, 220, '#ffd24a', 0.3 * ea);
    ctx.save();                                                   // a pile of gold nuggets, bigger than the Earth
    ctx.globalAlpha = ea;
    for (let i = 0; i < 26; i++) {
      const a = (i * 2.399) % TAU, d = Math.sqrt(i / 26) * 150;
      const nx = bx + 310 + Math.cos(a) * d * 1.05, ny = by + 40 - Math.abs(Math.sin(a)) * d * 0.9 - 8 * (i % 3);
      ctx.fillStyle = i % 3 === 0 ? '#ffe27a' : (i % 3 === 1 ? '#f2b628' : '#c98a10');
      ctx.beginPath(); ctx.moveTo(nx - 30, ny + 16); ctx.lineTo(nx - 20, ny - 14); ctx.lineTo(nx + 10, ny - 22); ctx.lineTo(nx + 32, ny + 4); ctx.lineTo(nx + 22, ny + 18); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffe9a0'; ctx.font = '700 70px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('<', bx + 120, by - 10);
    ctx.restore();
    g.text.label('Trái Đất', bx, by + 110, { size: 30, color: '#cfe0ff', alpha: ea, box: true });
    g.text.label('vàng từ một vụ va chạm', bx + 310, by + 110, { size: 30, color: '#ffe9a0', alpha: ea, box: true });
    chip2(g, 'Có thể tạo ra lượng vàng', 'nặng hơn cả Trái Đất!', 1000, 510, { size: 34, alpha: g.p(t, 12.2, 13.4), border: '#ffd24a' });
  }
  void backdrop; void rgba; void soft;
}

export default {
  id: 'c01s05x2',
  images: { earth: 'c01/earth' },
  ambient: { name: 'hum', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 12, hint: 'Bấm để hai sao neutron gặp nhau', hotspot: { x: 520, y: 500 },
      sfx: [{ at: 0.4, name: 'hum', opts: { dur: 5, vol: 0.3 } }, { at: 4.7, name: 'whoosh', opts: { vol: 0.3 } }, { at: 11.8, name: 'pop', opts: { vol: 0.35 } }, { at: 16.2, name: 'thud', opts: { size: 'big', vol: 0.9 } }] },
    { id: 'b2', duration: 12, hint: 'Bấm để xem mưa vàng', hotspot: { x: 700, y: 430 },
      sfx: [{ at: 0.5, name: 'whoosh', opts: { vol: 0.4 } }, { at: 2.5, name: 'hum', opts: { dur: 3, vol: 0.4, pitch: 1.2 } }, { at: 5.3, name: 'boom', opts: { vol: 0.5 } }, { at: 11.0, name: 'chime', opts: { vol: 0.35 } }, { at: 13.0, name: 'chime', opts: { vol: 0.3, pitch: 1.3 } }, { at: 15.5, name: 'chime', opts: { vol: 0.3, pitch: 1.7 } }] },
    { id: 'b3', duration: 12, hint: 'Bấm để xem tiếp', hotspot: { x: 700, y: 450 },
      sfx: [{ at: 0.3, name: 'sparkle', opts: { vol: 0.5 } }, { at: 2.9, name: 'sparkle', opts: { vol: 0.4 } }, { at: 6.2, name: 'sparkle', opts: { vol: 0.4 } }, { at: 12.2, name: 'sparkle', opts: { vol: 0.45 } }] },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    if (b < 0) { beat1(g, S, 0); plate(g, 'Sao neutron', 'nhỏ mà nặng khủng khiếp', g.p(t, 0.3, 1.2)); return; }
    if (b === 0) { beat1(g, S, t); return; }
    if (b === 1) { beat2(g, S, t); return; }
    beat3(g, S, t);
  },
};
