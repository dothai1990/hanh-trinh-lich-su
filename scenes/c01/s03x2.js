/**
 * scenes/c01/s03x2.js — explore c01s03x2 "Bí mật trong lò Mặt Trời" (parent: c01s03 Ngôi sao đầu tiên), 2 beats.
 *
 * Role:      b1 a cut-away Sun (core, radiative zone, convective zone, surface) and a magnified core: 4 hydrogen
 *            nuclei squeeze into 1 helium nucleus + a flash of light, looping (stepped); a growing pile of tiny
 *            trucks shows "mỗi giây: khoảng 600 triệu tấn hydro" · b2 one light dot zig-zags through the dense
 *            inner Sun (a spinning clock: "hàng chục nghìn năm"), pops out of the surface and flies straight to
 *            Earth with a timer "8 phút 20 giây"; end chips: Sun 4,6 tỷ tuổi, còn khoảng 5 tỷ năm nữa.
 * Inputs:    scene contract (spec §3.1); no images. Event times follow the narration of
 *            content/explore/c01.json (mp3 18.5 / 19.9 s). Helpers: ./_explore_wp1.js.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic (the random walk is a table built in init from g.rng); the cut-away is
 *            schematic (layer radii ~ 0.25 / 0.7 / 1.0 R); "hàng chục nghìn năm" is an estimate (the narration
 *            says "các nhà khoa học ước tính"); Earth is not drawn to scale.
 * Failure:   none expected; `python tools/smoke.py --check c01s03x2` must PASS without warnings.
 */
import { TAU, rgba, glowAt, backdrop, chip, panel, plate, rrect, win, dashed, arrow, pop, earthDot } from './_explore_wp1.js';

const DUR = [12, 12];

// ---- the Sun in cross-section ------------------------------------------------------------------
function sunSection(g, cx, cy, R, T, o = {}) {
  const { labels = 0, dense = 1 } = o;
  const ctx = g.ctx;
  glowAt(g, cx, cy, R * 2.6, '#ff7a2a', 0.35);
  glowAt(g, cx, cy, R * 1.6, '#ffb040', 0.45);
  // prominences / loops at the rim
  ctx.save();
  ctx.strokeStyle = 'rgba(255,120,60,0.8)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  for (const [an, h] of [[-1.1, 70], [0.4, 54], [2.2, 80], [3.5, 60]]) {
    const w = 0.13 + 0.015 * Math.sin(T * 0.8 + an);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(an - w) * R * 0.98, cy + Math.sin(an - w) * R * 0.98);
    ctx.quadraticCurveTo(cx + Math.cos(an) * (R + h * 2.1), cy + Math.sin(an) * (R + h * 2.1), cx + Math.cos(an + w) * R * 0.98, cy + Math.sin(an + w) * R * 0.98);
    ctx.stroke();
  }
  ctx.restore();
  // convective zone with a gently wobbling edge
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 90; i++) {
    const a = (i / 90) * TAU;
    const rr = R * (1 + 0.012 * Math.sin(a * 11 + T * 1.2) + 0.008 * Math.sin(a * 23 - T * 1.7));
    if (i === 0) ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
  const cg = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R);
  cg.addColorStop(0, '#e0601a'); cg.addColorStop(1, '#ff8a2a');
  ctx.fillStyle = cg; ctx.fill();
  ctx.clip();
  // granulation: bright and dark cells drifting on the surface
  for (let i = 0; i < 46; i++) {
    const an = (i * 2.399) + T * 0.04, d = R * (0.74 + 0.22 * ((i * 53) % 10) / 10);
    const x = cx + Math.cos(an) * d, y = cy + Math.sin(an) * d;
    ctx.fillStyle = i % 3 ? 'rgba(255,200,110,0.35)' : 'rgba(150,40,10,0.3)';
    ctx.beginPath(); ctx.ellipse(x, y, R * 0.07, R * 0.05, an, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // radiative zone
  const rg = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 0.7);
  rg.addColorStop(0, '#ffd870'); rg.addColorStop(1, '#f2a030');
  ctx.fillStyle = rg;
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.7, 0, TAU); ctx.fill();
  // dense plasma: many tiny dim dots
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.7, 0, TAU); ctx.clip();
  ctx.fillStyle = `rgba(255,236,170,${0.35 * dense})`;
  for (let i = 0; i < 140; i++) {
    const an = i * 2.399, d = R * 0.7 * Math.sqrt((i + 0.5) / 140);
    ctx.beginPath(); ctx.arc(cx + Math.cos(an + T * 0.05) * d, cy + Math.sin(an + T * 0.05) * d, 3.2, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // core
  glowAt(g, cx, cy, R * 0.6, '#ffffff', 0.9);
  const kg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.25);
  kg.addColorStop(0, '#ffffff'); kg.addColorStop(1, '#ffe48a');
  ctx.fillStyle = kg;
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.25, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.7, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.25, 0, TAU); ctx.stroke();
  if (labels > 0) {
    g.text.label('lõi', cx, cy + R * 0.08, { size: 34, color: '#7a3a08', alpha: labels, shadow: false });
    g.text.label('lớp bức xạ', cx - R * 0.42, cy - R * 0.5, { size: 28, color: '#6a3008', alpha: labels, shadow: false });
    g.text.label('lớp đối lưu', cx + R * 0.5, cy + R * 0.82, { size: 28, color: '#fff2d8', alpha: labels });
  }
}

// ---- b1: fusion ----------------------------------------------------------------------------------
const FZ = { x: 1400, y: 430, r: 255 };
const LOOP = 3.4;

function nucleus(g, x, y, r, col, label, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  const gr = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, col); gr.addColorStop(1, g.mix(col, '#000000', 0.5));
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.restore();
  if (label) g.text.label(label, x, y + 2, { size: r * 0.9, color: '#3a1008', alpha: a, shadow: false, weight: 800 });
}

function fusion(g, t, T, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(20,6,6,0.82)';
  ctx.beginPath(); ctx.arc(FZ.x, FZ.y, FZ.r, 0, TAU); ctx.fill();
  const bg = ctx.createRadialGradient(FZ.x, FZ.y, 20, FZ.x, FZ.y, FZ.r);
  bg.addColorStop(0, 'rgba(255,200,120,0.38)'); bg.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(FZ.x, FZ.y, FZ.r, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 5; ctx.stroke();
  ctx.restore();
  // looping reaction, stepped
  const ts = g.stepped(Math.max(0, t - 1.0), 12);
  const k = Math.floor(ts / LOOP), ph = ts - k * LOOP;
  const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  const approach = g.p(ph, 0.2, 1.5, 'inCubic');
  const burst = g.p(ph, 1.5, 1.9, 'outQuad') * (1 - g.p(ph, 1.9, 3.0, 'inOutCubic'));
  if (t < 1.0) return;
  ctx.save();
  ctx.beginPath(); ctx.arc(FZ.x, FZ.y, FZ.r - 4, 0, TAU); ctx.clip();
  if (ph < 1.6) {
    corners.forEach(([sx, sy], i) => {
      const d = (1 - approach) * 190 + 26;
      nucleus(g, FZ.x + sx * d * 0.72 + (i % 2 ? 3 : -3) * (1 - approach), FZ.y + sy * d * 0.72, 38, '#ff9a8a', 'H', a);
    });
  } else {
    // helium: 2 pink + 2 grey-gold nuclei squeezed together
    const out = g.p(ph, 2.0, 3.3, 'inOutSine');
    const hx = FZ.x + out * 0, hy = FZ.y + out * 0;
    [[-16, -16, '#ff9a8a'], [16, -14, '#e8e0c8'], [-14, 16, '#e8e0c8'], [16, 16, '#ff9a8a']].forEach(([dx, dy, c]) => nucleus(g, hx + dx * 1.3, hy + dy * 1.3, 30, c, '', a));
    g.text.label('He', hx, hy + 90, { size: 36, color: '#ffe08a', alpha: a * g.p(ph, 1.8, 2.4) });
  }
  ctx.restore();
  glowAt(g, FZ.x, FZ.y, 330 * burst + 50, '#ffffff', 0.95 * burst * a);
  if (burst > 0.05) g.fx.rays(FZ.x, FZ.y, { count: 14, length: 280, alpha: 0.55 * burst * a, t: T, color: '#fff2c0', spread: 0.06, seed: 12 });
  if (ph >= 1.5 && ph < 1.6) pop(g, FZ.x, FZ.y, 0.01, '#ffffff', 80);
  g.text.label('4 hydro → 1 heli + ánh sáng!', FZ.x, FZ.y - FZ.r - 42, { size: 36, color: '#fff2d8', alpha: a });
}

function truck(g, x, y, s, k) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = ['#e8d8b8', '#9fd0ff', '#ffd27a', '#b8e8a8'][k % 4];
  ctx.fillRect(0, -26, 32, 26);                                   // load box
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(0, -26, 32, 26);
  ctx.fillStyle = '#c8402e';
  ctx.beginPath(); ctx.moveTo(33, -22); ctx.lineTo(44, -22); ctx.lineTo(52, -10); ctx.lineTo(52, 0); ctx.lineTo(33, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#cfe8ff'; ctx.fillRect(38, -19, 8, 8);
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(10, 2, 6, 0, TAU); ctx.arc(41, 2, 6, 0, TAU); ctx.fill();
  ctx.restore();
}

function beatFusion(g, t, T) {
  const ctx = g.ctx;
  backdrop(g, T, {
    seed: 'x2b1', c0: '#0a0304', c1: '#240a06', stars: 120, starA: 0.4,
    neb: [{ seed: 'x2b1-n', colors: ['#060203', '#4a0e08', '#b83a12', '#ffb04a'], a: 0.45, density: 0.6, spin: 0.004, x: 700, y: 480 }],
  });
  const sa = win(g, t, 0.2, 0.8);
  ctx.save(); ctx.globalAlpha = sa;
  sunSection(g, 540, 410, 290, T, { labels: win(g, t, 1.2, 0.8) });
  ctx.restore();
  // magnifier lines to the core
  const ln = win(g, t, 0.6, 0.8);
  dashed(g, 540 + 72, 410 - 20, FZ.x - FZ.r * 0.9, FZ.y - FZ.r * 0.45, { alpha: ln * 0.8, color: '#fff2c0', t: T, w: 3 });
  dashed(g, 540 + 72, 410 + 20, FZ.x - FZ.r * 0.9, FZ.y + FZ.r * 0.45, { alpha: ln * 0.8, color: '#fff2c0', t: T, w: 3 });
  fusion(g, t, T, win(g, t, 0.6, 0.8));
  // trucks of hydrogen burned every second (sentence 4: 11.0 s)
  const tk = win(g, t, 10.8, 0.8);
  if (tk > 0) {
    const n = Math.floor(g.p(g.stepped(t, 10), 11.4, 17.6, 'inQuad') * 51);
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 17), col = i % 17;
      truck(g, 70 + col * 60 + (row % 2) * 14, 812 + row * 30, 1.05, i);
    }
    chip(g, 'mỗi giây: khoảng 600 triệu tấn hydro', 560, 745, { alpha: tk, border: '#ffcf8a', size: 34, icon: '🚚' });
    chip(g, 'như hàng chục triệu xe tải!', 1500, 760, { alpha: win(g, t, 14.5, 0.8), border: '#ffcf8a', size: 36 });
  }
  void rgba; void panel; void rrect; void arrow;
}

// ---- b2: the long way out -------------------------------------------------------------------------
const SB = { x: 470, y: 530, R: 320 };
const EARTH = { x: 1650, y: 560 };

function bigClock(g, x, y, r, spin, a, T) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#f4ecd8'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 8; ctx.stroke();
  for (let i = 0; i < 12; i++) { const an = (i / 12) * TAU; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r * 0.82, y + Math.sin(an) * r * 0.82); ctx.lineTo(x + Math.cos(an) * r * 0.94, y + Math.sin(an) * r * 0.94); ctx.stroke(); }
  ctx.strokeStyle = '#2a1c10'; ctx.lineCap = 'round';
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(spin * 0.25) * r * 0.5, y + Math.sin(spin * 0.25) * r * 0.5); ctx.stroke();
  ctx.lineWidth = 4; ctx.strokeStyle = '#c8301e'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(spin) * r * 0.78, y + Math.sin(spin) * r * 0.78); ctx.stroke();
  ctx.restore();
  void T;
}

function beatWalk(g, S, t, T) {
  const ctx = g.ctx;
  backdrop(g, T, {
    seed: 'x2b2', c0: '#03030c', c1: '#0a0820', stars: 260,
    neb: [{ seed: 'x2b2-n', colors: ['#03030c', '#241a5a', '#6a3aa8', '#d8704a'], a: 0.42, density: 0.58, spin: 0.004, x: 1000, y: 480 }],
  });
  sunSection(g, SB.x, SB.y, SB.R, T, { labels: 0, dense: 1.4 });
  // random walk of the light dot (0.8 – 11 s)
  const N = S.path.length;
  const wp = g.p(g.stepped(t, 12), 0.8, 11.0, 'linear');
  const idx = Math.min(N - 1, Math.floor(wp * (N - 1)));
  const fr = wp * (N - 1) - idx;
  const last = S.path[idx], nxt = S.path[Math.min(N - 1, idx + 1)];
  const dx = last.x + (nxt.x - last.x) * fr, dy = last.y + (nxt.y - last.y) * fr;
  const px = SB.x + dx * SB.R, py = SB.y + dy * SB.R;
  if (wp > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.moveTo(SB.x + S.path[0].x * SB.R, SB.y + S.path[0].y * SB.R);
    for (let i = 1; i <= idx; i++) ctx.lineTo(SB.x + S.path[i].x * SB.R, SB.y + S.path[i].y * SB.R);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.restore();
  }
  const leave = g.p(t, 11.3, 14.6, 'inSine');
  const ex = SB.x + S.path[N - 1].x * SB.R, ey = SB.y + S.path[N - 1].y * SB.R;
  // flight to Earth (sentence 3: 11.3 s) — a straight beam of light
  let dotX = px, dotY = py;
  if (t >= 11.0) {
    dotX = ex + (EARTH.x - 70 - ex) * leave; dotY = ey + (EARTH.y - ey) * leave;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,248,210,0.7)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(dotX, dotY); ctx.stroke();
    ctx.restore();
  }
  glowAt(g, dotX, dotY, 46, '#fff6c8', 1);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(dotX, dotY, 10, 0, TAU); ctx.fill();
  // clock: tens of thousands of years (sentence 2)
  const ck = win(g, t, 4.6, 0.8, 11.2, 0.8);
  if (ck > 0) {
    bigClock(g, 1000, 270, 100, T * 9 * (wp < 1 ? 1 : 0), ck, T);
    chip(g, 'hàng chục nghìn năm!', 1000, 420, { alpha: ck, border: '#ffd27a', size: 40, icon: '⏳' });
    g.text.label('ánh sáng đi ngoằn ngoèo trong lòng Mặt Trời', 1000, 480, { size: 30, color: '#fff2d8', alpha: ck });
  }
  chip(g, 'ánh sáng sinh ra ở lõi', SB.x, 150, { alpha: win(g, t, 0.4, 0.8, 4.4, 0.8), border: '#ffe08a', size: 38 });
  // Earth + timer
  const ea = win(g, t, 10.0, 0.9);
  if (ea > 0) {
    earthDot(g, EARTH.x, EARTH.y, 70, { alpha: ea });
    g.text.label('Trái Đất', EARTH.x, EARTH.y + 110, { size: 34, color: '#9fd8ff', alpha: ea });
    const sec = Math.floor(g.p(g.stepped(t, 10), 11.3, 14.5, 'linear') * 500);
    const mm = Math.floor(sec / 60), ss = sec % 60;
    chip(g, `${mm} phút ${String(ss).padStart(2, '0')} giây`, 1260, 330, { alpha: ea, border: '#ffe08a', size: 48, icon: '⏱️' });
    if (t > 14.5) pop(g, EARTH.x - 70, EARTH.y, t - 14.5, '#fff2c0', 70);
  }
  chip(g, 'Em có biết không?', 960, 130, { alpha: win(g, t, 14.5, 0.6, 15.8, 0.5), border: '#ffe08a', size: 38, icon: '💡' });
  // the Sun's life (sentence 5: 15.8 s)
  const lf = win(g, t, 15.9, 0.9);
  if (lf > 0) {
    ctx.save(); ctx.globalAlpha = lf;
    ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(900, 850); ctx.lineTo(1780, 850); ctx.stroke();
    ctx.fillStyle = '#ff9a3a'; ctx.beginPath(); ctx.arc(900, 850, 13, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6a6a7a'; ctx.beginPath(); ctx.arc(1780, 850, 13, 0, TAU); ctx.fill();
    const nowX = 900 + 880 * (4.6 / 9.6);
    glowAt(g, nowX, 850, 60, '#ffe08a', 0.9);
    ctx.fillStyle = '#fff6d0'; ctx.beginPath(); ctx.arc(nowX, 850, 17, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ff9a3a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(900, 850); ctx.lineTo(nowX, 850); ctx.stroke();
    ctx.restore();
    chip(g, 'Mặt Trời 4,6 tỷ tuổi', 1090, 790, { alpha: lf, border: '#ff9a3a', size: 34 });
    chip(g, 'còn sáng khoảng 5 tỷ năm nữa!', 1580, 790, { alpha: win(g, t, 17.2, 0.8), border: '#ffe08a', size: 28, icon: '☀️' });
    g.text.label('hôm nay', nowX, 884, { size: 26, color: '#fff6d0', alpha: lf });
  }
  void rgba; void panel; void rrect; void arrow; void dashed;
}

// ---------------------------------------------------------------------------------------
export default {
  id: 'c01s03x2',
  images: {},
  ambient: { name: 'hum', vol: 0.08 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào lõi Mặt Trời!', hotspot: { x: 305, y: 735 },
      sfx: [{ at: 0.3, name: 'rumble', opts: { dur: 4, vol: 0.3, pitch: 0.7 } }, ...[2.7, 6.1, 9.5, 12.9, 16.3].map((at) => ({ at, name: 'pop', opts: { vol: 0.35, pitch: 1.3 } })), { at: 11.0, name: 'whoosh', opts: { vol: 0.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào chấm sáng!', hotspot: { x: 560, y: 530 },
      sfx: [{ at: 0.8, name: 'hum', opts: { dur: 6, vol: 0.2, pitch: 1.3 } }, { at: 11.3, name: 'whoosh', opts: { vol: 0.5, pitch: 1.2 } }, { at: 14.6, name: 'chime', opts: { vol: 0.5 } }, { at: 16.0, name: 'sparkle', opts: { vol: 0.35 } }] },
  ],
  init(S, g) {
    // random walk from the core to the surface (unit radius); outward bias so it always gets out
    const r = g.rng('c01s03x2');
    const pts = [{ x: 0, y: 0 }];
    let x = 0, y = 0, guard = 0;
    while (Math.hypot(x, y) < 0.98 && guard++ < 400) {
      const a = r() * TAU, l = 0.035 + r() * 0.09;
      const d = Math.hypot(x, y) || 1e-6;
      const bias = 0.28;
      x += Math.cos(a) * l + (x / d) * l * bias; y += Math.sin(a) * l + (y / d) * l * bias;
      pts.push({ x, y });
    }
    const n = Math.hypot(x, y);
    pts[pts.length - 1] = { x: x / n * 0.985, y: y / n * 0.985 };
    S.path = pts;
  },
  render(g, b, t, S) {
    const T = g.time;
    const tt = b < 0 ? 0 : t;
    const d = g.drift(T, 'x9', 0.012);
    g.camera({ x: d.x, y: d.y, zoom: d.zoom }, () => {
      if (b <= 0) beatFusion(g, tt, T);
      else beatWalk(g, S, tt, T);
    });
    if (b <= 0) plate(g, b, t, 'Lò Mặt Trời', 'Hydro biến thành heli', 5);
    else plate(g, b, t, 'Hành trình của ánh sáng', 'Từ lõi đến Trái Đất', 5);
  },
};
