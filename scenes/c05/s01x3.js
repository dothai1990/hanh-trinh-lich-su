/**
 * scenes/c05/s01x3.js — explore "Ghép hình Pangea" (c05s01x3), parent c05s01 (from beat 0, and again from beat 3).
 *
 * Role:      scene module (spec §3.1). A stylised, code-drawn world map (continent outlines in lon/lat, soft
 *            coasts, same ocean palette as the parent Pangea map). b1 South America and Africa slide
 *            together and click like two puzzle pieces ("1912 — Alfred Wegener"), then drift apart again ·
 *            b2 fossil icons pop on both coasts (Mesosaurus in Brazil and South Africa, a Glossopteris leaf
 *            on several lands), a Mesosaurus tries to swim across and turns back ("quá xa!"), the continents
 *            rejoin and the icons line up · b3 fast-forward: the Atlantic widens ("khoảng 2–3 cm mỗi năm" next
 *            to a growing fingernail), then a dreamy "200 triệu năm nữa?" frame where continents huddle
 *            again (dashed outlines, "có thể").
 * Inputs:    render(g, b, t, S); no image assets (code-drawn); helpers ./_explore_wp2.js and ./_lib.js.
 *            Times follow the narration sentences (content/explore/c05.json + manifest durations).
 * Outputs:   default export scene module.
 * Invariants: pure and deterministic render(g,b,t,S); continent tables are built (smoothed) once in init;
 *            a piece's pose is a closed-form function of the "join" and "future" parameters; t may exceed
 *            duration (idle loops keep moving through g.time); < ~1,100 primitives per frame.
 * Failure:   none expected; `?check=c05s01x3` must pass with no warnings. The outlines are stylised, not a
 *            geographic reference (the narration never claims they are exact).
 */
import { L, TAU, win, plate, clamp01 } from './_explore_wp2.js';

// ---- map projection: equirectangular, lon -180..180 -> x 180..1740, lat 82..-84 -> y 150..869 ----
const PXD = 1560 / 360;
const mx = (lon) => 180 + (lon + 180) * PXD;
const my = (lat) => 150 + (82 - lat) * PXD;

// ---- continents as flat [lon, lat, lon, lat, ...] outlines (stylised, clockwise) ----
const NA = [-168, 66, -157, 71, -141, 69.7, -125, 70, -110, 68, -95, 69, -85, 68.5, -82, 64, -94, 60, -93, 57, -85, 55, -80, 52, -79, 57, -77, 62, -70, 61, -64, 60, -61, 56, -56, 52, -60, 47, -66, 45, -70, 43, -70, 41.5, -74, 40, -76, 36, -81, 31, -80, 26, -82, 26, -83, 29.5, -89, 30, -94, 29.5, -97, 26, -97.5, 22, -95, 19, -91, 18.5, -90, 21, -87, 21, -88, 16, -84, 15.5, -83, 11, -80, 9, -77.5, 8.5, -79.5, 7.5, -83, 8.2, -86, 11, -88, 13.2, -92, 14.5, -96, 15.8, -103, 18.5, -106, 22, -110, 27, -113, 31.5, -117, 32.5, -120, 34.5, -124, 40, -124, 46, -127, 50, -133, 55, -140, 59.5, -148, 60.5, -153, 58, -158, 56.5, -163, 55, -158, 58.5, -162, 60, -166, 62, -165, 64];
const GL = [-73, 78, -60, 82, -30, 83.5, -18, 80, -20, 72, -24, 69, -33, 66, -42, 60, -48, 61, -53, 66, -56, 71, -66, 76];
const SA = [-77, 8, -72, 12, -67, 10.7, -62, 10.7, -58, 6.5, -52, 5, -50, 0, -46, -1, -42, -2.5, -35, -5.5, -35, -9, -37.5, -12.5, -39, -17, -40, -22, -45, -23.5, -48.5, -26, -49, -29, -52, -33, -54, -35, -57, -35, -58, -38.5, -62, -39, -65, -41, -65, -45, -67.5, -46.5, -66, -50, -69, -52.5, -68, -54.8, -72, -54, -75, -50, -73.5, -44, -73.5, -40, -72, -33, -71.5, -28, -70.5, -20, -71, -17, -76, -13.5, -79, -8, -81, -5, -80, -1.5, -79, 1.5, -77.5, 4];
const AF = [-17, 21, -16.5, 16, -17.2, 14.5, -15, 11, -13, 8, -10, 6, -7.5, 4.4, -4, 5.2, 0, 5.8, 3, 6.3, 6, 4.3, 9, 4, 9.5, 1, 9, -1, 11.8, -4.5, 13.5, -9, 12, -13, 12, -17.5, 14.5, -23, 15.2, -27.5, 17.8, -32, 18.5, -34.3, 20, -35, 25, -34, 28, -33, 31, -29.5, 32.5, -26, 35, -24, 35.5, -19, 34.8, -15, 40.5, -14, 40.4, -10.5, 39.2, -6, 40.5, -2.5, 43, 1, 46, 4, 51, 11.8, 44, 10.5, 43.2, 12.5, 40, 15.5, 38, 18, 37, 21, 34.5, 26, 32.5, 30, 30, 31.2, 25, 31.8, 20, 31, 15.5, 32, 11, 33.2, 10.2, 36.5, 5, 36.8, 0, 35.8, -5.5, 35.8, -9.5, 32, -10.5, 28.5, -13.5, 27];
const MG = [44, -25, 47, -25, 50, -15, 49.5, -12.5, 47, -14, 44, -17, 43.5, -22];
const EU = [-9, 37, -9, 43, -1.5, 43.5, -1, 46, -4.5, 48, -1.5, 49.5, 2, 51, 5, 53.5, 8.5, 54.5, 8.5, 57, 10.5, 57.5, 10.5, 55, 14, 54, 19, 54.5, 22, 57, 24, 59.5, 30, 60, 23, 60.5, 21, 63, 25, 65.5, 21.5, 65, 17, 61, 19, 59.5, 16, 56, 12.5, 56, 11, 59, 6, 58, 5, 62, 14, 67, 20, 70, 28, 71, 40, 67, 44, 68, 54, 68.5, 60, 69, 68, 70, 72, 73, 80, 73, 87, 75, 100, 77, 112, 74, 125, 73.5, 140, 72.5, 150, 71, 160, 69.5, 170, 70, 180, 69, 180, 65, 172, 64.5, 179, 62.5, 164, 60, 163, 57, 156, 51, 156, 57, 160, 61, 150, 59.5, 143, 59, 137, 54, 141, 52, 140, 48, 135, 43, 131, 42.5, 129.5, 41, 127.5, 39.5, 129, 36, 126.5, 34.5, 126, 37.5, 125, 39.5, 121.5, 39, 122, 37, 119, 37.2, 121, 34, 122, 30.5, 121.5, 28, 118, 24.5, 113.5, 22, 110, 21, 108, 21.5, 106.5, 19.5, 109, 15, 109, 11.5, 105, 8.7, 104.5, 10.5, 101, 12.5, 100, 13.5, 99.5, 10, 100.5, 6.5, 103.5, 2, 101, 3, 98, 8, 98.5, 12.5, 97.5, 16.5, 94.5, 16.5, 94, 19, 92, 21.5, 90, 22, 89, 26.5, 84, 28.5, 79, 31, 75, 34.5, 71.5, 31, 68, 27, 66.5, 25.5, 61.5, 25, 57.5, 25.5, 56.5, 27, 54, 26.7, 51, 28, 50, 30, 48, 30, 50, 26.5, 51.5, 24.5, 54.5, 24.2, 56.2, 26.2, 56.5, 24.5, 58.5, 23.5, 59.8, 22.5, 57.5, 19, 55, 17, 52, 16, 48.5, 14, 45, 12.8, 43.3, 13, 42.5, 16, 39, 21.5, 36.5, 27, 34.8, 28.2, 34, 31.5, 35.5, 33.5, 36, 36.5, 32, 36.5, 28, 36.8, 27, 38.5, 26.5, 40, 29, 41, 33, 42, 37, 41.2, 41.5, 41.5, 41.5, 42.5, 38, 44.5, 37.5, 47, 33.5, 45, 31, 46.5, 28.5, 44, 28, 42, 25.5, 40.8, 23.5, 38.5, 22, 36.5, 21, 38.5, 19.5, 41.5, 15, 45, 13, 45.5, 12.5, 44, 16, 41.5, 18.5, 40, 16, 38, 15.7, 40, 12.5, 41.5, 10.5, 43.5, 8.5, 44.3, 6, 43.2, 3, 43, 3.5, 41.5, 0.5, 39.5, -0.5, 38, -2, 36.8, -5.5, 36];
const IN = [68, 27, 71.5, 31, 75, 34.5, 79, 31, 84, 28.5, 89, 26.5, 89, 22, 86.5, 20, 84.5, 18, 80.5, 15.5, 80, 10.5, 77.5, 8, 76, 10.5, 73.5, 16, 72.8, 19.5, 68.5, 23.5];
const AU = [113, -22, 114, -26, 115, -34, 118, -35, 123.5, -34, 129, -31.5, 134, -32.5, 137.5, -35, 140, -38, 146, -39, 150, -37, 153, -31, 153, -25, 149, -20, 146, -19, 145, -14.5, 142.5, -10.7, 141, -16.5, 136, -12, 131, -11.5, 129, -15, 125, -14.5, 122, -17.5, 120, -20];
const AQ = [-180, -72, -150, -76, -120, -74, -95, -72, -75, -73, -62, -66, -58, -63.5, -66, -69, -60, -75, -50, -78, -30, -77, -10, -71, 20, -70, 45, -67, 70, -68, 90, -66, 115, -66, 140, -67, 160, -70, 180, -72, 180, -79, 150, -82, 110, -83.5, 60, -82, 10, -83.5, -40, -82, -90, -83.5, -140, -82, -180, -79];

const PIECES = [
  { id: 'aq', pts: AQ, color: '#e4eefa', edge: '#ffffff', fixed: true },
  { id: 'gl', pts: GL, color: '#e6e8f2', edge: '#ffffff' },
  { id: 'na', pts: NA, color: '#f08e7c', edge: '#ffd0c4' },
  { id: 'eu', pts: EU, color: '#e8cf72', edge: '#fff0b0' },
  { id: 'af', pts: AF, color: '#f4b04a', edge: '#ffe2a0' },
  { id: 'mg', pts: MG, color: '#f4b04a', edge: '#ffe2a0', host: 'af' },
  { id: 'sa', pts: SA, color: '#7ed07a', edge: '#d4ffc8', pivot: [-35, -5.5], delta: [41.5, 10], rot: 0.42 },
  { id: 'in', pts: IN, color: '#f29a58', edge: '#ffd6b0', pivot: [78, 20], delta: [-18, -44], rot: 0 },
  { id: 'au', pts: AU, color: '#c49af0', edge: '#e8d4ff', pivot: [134, -26], delta: [-48, -30], rot: 0 },
];
const FUT_C = [18, 12];                              // where the continents huddle in the "200 triệu năm nữa?" frame

const chaikin = (a) => {
  const out = [];
  const n = a.length / 2;
  for (let i = 0; i < n; i++) {
    const x0 = a[2 * i], y0 = a[2 * i + 1], x1 = a[2 * ((i + 1) % n)], y1 = a[2 * ((i + 1) % n) + 1];
    out.push(0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1, 0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1);
  }
  return out;
};

function build(S) {
  S.p = {};
  for (const pc of PIECES) {
    const pts = pc.id === 'aq' || pc.id === 'in' ? pc.pts : chaikin(pc.pts);
    let cx = 0, cy = 0;
    for (let i = 0; i < pts.length; i += 2) { cx += pts[i]; cy += pts[i + 1]; }
    S.p[pc.id] = { ...pc, pts, cen: [cx / (pts.length / 2), cy / (pts.length / 2)] };
  }
}

/** Screen point of lon/lat on a piece with pose params: join 0..1 (toward Gondwana), fut 0..1 (toward the huddle). */
function xf(S, id, lon, lat, join, fut = 0) {
  const pc = S.p[PIECES.find((q) => q.id === id)?.host || id];
  let X = lon, Y = lat;
  if (!pc.fixed && pc.delta && join > 0) {
    const th = pc.rot * join, c = Math.cos(th), s = Math.sin(th);
    const dx = X - pc.pivot[0], dy = Y - pc.pivot[1];
    X = pc.pivot[0] + dx * c - dy * s + pc.delta[0] * join;
    Y = pc.pivot[1] + dx * s + dy * c + pc.delta[1] * join;
  }
  if (fut > 0 && !pc.fixed) {
    X += (FUT_C[0] - pc.cen[0]) * 0.6 * fut;
    Y += (FUT_C[1] - pc.cen[1]) * 0.6 * fut;
  }
  return [mx(X), my(Y)];
}

function ocean(g, T) {
  const ctx = g.ctx;
  const gr = ctx.createRadialGradient(960, 520, 120, 960, 520, 1150);
  gr.addColorStop(0, '#2074a2'); gr.addColorStop(0.6, '#134f7c'); gr.addColorStop(1, '#0a2748');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 1920, 1080);
  ctx.save();
  ctx.strokeStyle = 'rgba(190,235,255,0.10)'; ctx.lineWidth = 1.5;
  for (let i = -2; i < 14; i++) { ctx.beginPath(); ctx.moveTo(i * 180 + 90, 0); ctx.lineTo(i * 180 + 90, 1080); ctx.stroke(); }
  for (let j = 0; j < 8; j++) { ctx.beginPath(); ctx.moveTo(0, 150 + j * 95); ctx.lineTo(1920, 150 + j * 95); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(160,220,255,0.08)'; ctx.lineWidth = 2;
  for (let i = 0; i < 20; i++) {
    const y = 40 + i * 54;
    ctx.beginPath();
    for (let x = -100; x <= 2000; x += 40) ctx.lineTo(x, y + 5 * Math.sin(x / 90 + T * 0.5 + i));
    ctx.stroke();
  }
  ctx.restore();
}

/** Draw every piece. o: {join:{id:0..1} or number, fut, alpha, dashed, only:[ids], dim:[ids]} */
function drawMap(g, S, o = {}) {
  const ctx = g.ctx;
  const { join = 0, fut = 0, alpha = 1, dashed = false, dim = [], hi = null } = o;
  const jv = (id) => (typeof join === 'number' ? join : (join[id] ?? 0));
  for (const pc of PIECES) {
    const sp = S.p[pc.id];
    const j = jv(pc.host || pc.id);
    const f = pc.fixed ? 0 : fut;
    ctx.save();
    ctx.globalAlpha = alpha * (dim.includes(pc.id) ? 0.55 : 1) * (pc.id === 'aq' ? 0.55 : 1);
    ctx.beginPath();
    for (let i = 0; i < sp.pts.length; i += 2) {
      const [x, y] = xf(S, pc.id, sp.pts[i], sp.pts[i + 1], j, f);
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
    if (dashed) {
      ctx.fillStyle = rgbaOf(pc.color, 0.16); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([12, 9]); ctx.lineDashOffset = -g.time * 14; ctx.stroke();
    } else {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(120,225,230,0.18)'; ctx.lineWidth = 20; ctx.stroke();
      ctx.strokeStyle = 'rgba(120,225,230,0.2)'; ctx.lineWidth = 10; ctx.stroke();
      ctx.fillStyle = pc.color; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      const [cx, cy] = xf(S, pc.id, sp.cen[0], sp.cen[1], j, f);
      const gr = ctx.createRadialGradient(cx, cy, 10, cx, cy, 260);
      gr.addColorStop(0, 'rgba(255,255,255,0.28)'); gr.addColorStop(1, 'rgba(60,30,10,0.22)');
      ctx.fillStyle = gr; ctx.fillRect(cx - 1800, cy - 600, 3600, 1200);
      ctx.restore();
      ctx.strokeStyle = hi && hi.includes(pc.id) ? '#ffffff' : pc.edge; ctx.lineWidth = hi && hi.includes(pc.id) ? 5 : 3; ctx.stroke();
    }
    ctx.restore();
  }
}

function rgbaOf(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// ---- icons ----
function mesosaurus(g, x, y, s, flip, T, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.scale(s * flip, s);
  ctx.fillStyle = '#1d6f66'; ctx.strokeStyle = '#d6fff6'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const w = Math.sin(T * 6) * 5;
  ctx.beginPath();
  ctx.moveTo(34, -2); ctx.lineTo(18, -6); ctx.quadraticCurveTo(0, -10, -16, -4); ctx.quadraticCurveTo(-34, 2 + w, -52, 8 + w * 1.4); ctx.quadraticCurveTo(-34, 6, -16, 8); ctx.quadraticCurveTo(2, 10, 18, 6); ctx.lineTo(34, 3);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(26, -3, 2.4, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#1d6f66'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(4, 8); ctx.lineTo(-2 + w * 0.4, 18); ctx.moveTo(-14, 8); ctx.lineTo(-20 - w * 0.4, 17); ctx.stroke();
  ctx.restore();
}

function leafIcon(g, x, y, s, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.rotate(-0.5); ctx.scale(s, s);
  ctx.fillStyle = '#2f8f4a'; ctx.strokeStyle = '#d8ffd0'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-8, -26, 34, -4); ctx.quadraticCurveTo(-4, 24, -34, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#d8ffd0'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(30, -3); ctx.stroke();
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 8, -2); ctx.lineTo(i * 8 + 8, -13 + Math.abs(i)); ctx.moveTo(i * 8, -2); ctx.lineTo(i * 8 + 8, 9 - Math.abs(i)); ctx.stroke(); }
  ctx.restore();
}

function popIcon(g, a) { return g.ease.outBack(clamp01(a)); }

const FOSSIL = {
  msA: { id: 'sa', lon: -46, lat: -22 },          // Mesosaurus, Brazil
  msB: { id: 'af', lon: 17, lat: -29 },           // Mesosaurus, South Africa
  gSA: { id: 'sa', lon: -62, lat: -12 }, gAF: { id: 'af', lon: 28, lat: -18 }, gIN: { id: 'in', lon: 78, lat: 18 }, gAU: { id: 'au', lon: 135, lat: -27 },
};

function beat1(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  ocean(g, T);
  const ma = g.p(t, 0.2, 1.4);
  // slide together (3.4-6.2), hold, drift apart again (9.6-15.4)
  const join = g.ease.inOutCubic(g.p(t, 3.4, 6.2, 'linear')) * (1 - g.ease.inOutSine(g.p(t, 9.6, 15.4, 'linear')));
  drawMap(g, S, { join: { sa: join, in: 0, au: 0, af: 0 }, alpha: ma, hi: join > 0.97 ? ['sa', 'af'] : null });
  // arrows that invite the push
  const aa = win(g, t, 3.0, 3.6, 5.8, 6.4);
  if (aa > 0) {
    const [ax, ay] = xf(S, 'sa', -52, -10, 0), [bx, by] = xf(S, 'af', 5, 5, 0);
    ctx.save();
    ctx.globalAlpha = aa; ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    const w = 14 * Math.sin(T * 5);
    ctx.beginPath(); ctx.moveTo(ax, ay - 60); ctx.lineTo(ax + 120 + w, ay - 60); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + 150 + w, ay - 60); ctx.lineTo(ax + 118 + w, ay - 78); ctx.lineTo(ax + 118 + w, ay - 42); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx, by - 100); ctx.lineTo(bx - 120 - w, by - 100); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 150 - w, by - 100); ctx.lineTo(bx - 118 - w, by - 118); ctx.lineTo(bx - 118 - w, by - 82); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // the click
  const click = g.p(t, 6.2, 6.5) * (1 - g.p(t, 6.5, 8.6));
  if (click > 0) {
    const [jx, jy] = xf(S, 'sa', -35, -5.5, 1);
    g.fx.glow(jx, jy, 190 * (0.6 + click), '#ffffff', 0.7 * click);
    g.fx.shockwave(jx, jy, g.p(t, 6.2, 7.2), 260, '#ffffff', 10);
    L.chip(g, 'Cạch! Khớp rồi!', jx - 480, jy + 150, { size: 44, alpha: click, border: '#ffffff', icon: '🧩' });
  }
  g.text.label('Bản đồ thế giới ngày nay', 960, 100, { size: 50, color: '#eaf6ff', alpha: win(g, t, 1.7, 2.5, 2.9, 3.6), box: true });
  g.text.label('Nam Mỹ và châu Phi xích lại gần nhau', 960, 100, { size: 50, color: '#eaf6ff', alpha: win(g, t, 3.0, 3.8, 6.0, 6.8), box: true });
  g.text.label('Khớp như hai mảnh ghép!', 960, 100, { size: 56, color: '#fff3dc', alpha: win(g, t, 6.4, 7.4, 8.6, 9.4), box: true });
  L.chip(g, '1912 — Alfred Wegener', 960, 100, { size: 46, alpha: win(g, t, 8.6, 9.6), border: '#ffe2a8', icon: '👨‍🔬' });
  g.text.label('Các châu lục từng dính liền, rồi trôi xa dần', 960, 880 - 40, { size: 38, color: '#eaf6ff', alpha: win(g, t, 10.0, 11.0, 15.2, 16.0), box: true });
  L.chip(g, 'Ông là một trong những người đầu tiên nghĩ ra!', 960, 880 - 40, { size: 38, alpha: g.p(t, 16.2, 17.2), border: '#ffe2a8', icon: '💡' });
  L.motes(g, T, { count: 24, color: '#d8f2ff', alpha: 0.25, wind: 12, y0: 100, y1: 900, seed: 'x3-m1' });
  if (t < 1.8) plate(g, 'Ghép hình Pangea', 'bản đồ thế giới', g.p(t, 0.3, 1.0) * (1 - g.p(t, 1.4, 1.8)));
}

function beat2(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  ocean(g, T);
  // rejoin at 13.2 - 17.6
  const join = g.ease.inOutCubic(g.p(t, 13.4, 17.6, 'linear'));
  const J = { sa: join, af: 0, in: join, au: join };
  drawMap(g, S, { join: J, dim: ['na', 'eu', 'gl'] });
  const pos = (k) => { const f = FOSSIL[k]; return xf(S, f.id, f.lon, f.lat, J[f.id] ?? 0); };
  // Mesosaurus on both coasts
  const m1 = popIcon(g, g.p(t, 2.2, 2.9)), m2 = popIcon(g, g.p(t, 3.2, 3.9));
  // the swim attempt: from Brazil toward Africa, turns back, 8.3 - 11.2
  const swimOut = g.p(g.stepped(t, 10), 8.4, 9.9, 'inOutSine'), swimBack = g.p(g.stepped(t, 10), 10.3, 11.4, 'inOutSine');
  const sw = swimOut * (1 - swimBack);
  const [x1, y1] = pos('msA'), [x2, y2] = pos('msB');
  const flip1 = swimBack > 0 && swimBack < 1 ? -1 : 1;
  const sx = x1 + (x2 - x1) * 0.42 * sw, sy = y1 + (y2 - y1) * 0.42 * sw + 8 * Math.sin(T * 5) * (sw > 0 ? 1 : 0);
  mesosaurus(g, sx, sy, 1.6 * m1, flip1, T, m1);
  mesosaurus(g, x2, y2, 1.6 * m2, -1, T, m2);
  L.chip(g, 'Brazil', x1 - 30, y1 + 96, { size: 28, alpha: m1 * win(g, t, 2.4, 3.2, 12, 13), border: '#d6fff6' });
  L.chip(g, 'Nam Phi', x2 + 40, y2 + 96, { size: 28, alpha: m2 * win(g, t, 3.4, 4.2, 12, 13), border: '#d6fff6' });
  // Glossopteris leaves on several lands
  ['gSA', 'gAF', 'gIN', 'gAU'].forEach((k, i) => { const [lx, ly] = pos(k); leafIcon(g, lx, ly, 1.35 * popIcon(g, g.p(t, 4.6 + i * 0.45, 5.2 + i * 0.45)), 1); });
  L.chip(g, 'lá cây cổ cùng loại ở nhiều châu', 1500, 160, { size: 32, alpha: win(g, t, 5.4, 6.4, 8.0, 8.8), border: '#d8ffd0', icon: '🌿' });
  const qa = win(g, t, 9.4, 9.9, 11.2, 11.8);
  if (qa > 0) L.chip(g, 'Quá xa!', (sx + x2) / 2 - 40, sy - 70, { size: 40, alpha: qa, border: '#ffb0a0', icon: '😮' });
  g.text.label('Mesosaurus: bò sát nước nhỏ', 960, 100, { size: 48, color: '#d6fff6', alpha: win(g, t, 1.8, 2.8, 7.8, 8.6), box: true });
  g.text.label('Nó không thể bơi qua đại dương!', 960, 100, { size: 50, color: '#ffe2d8', alpha: win(g, t, 8.4, 9.4, 11.6, 12.4), box: true });
  // lined up after the join
  const la = g.p(t, 17.0, 18.2);
  if (la > 0) {
    const [ja, jb] = [pos('msA'), pos('msB')];
    ctx.save();
    ctx.globalAlpha = la * 0.9; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.setLineDash([10, 9]); ctx.lineDashOffset = -T * 20;
    ctx.beginPath(); ctx.moveTo(ja[0], ja[1]); ctx.lineTo(jb[0], jb[1]); ctx.stroke();
    ctx.restore();
    L.chip(g, 'Hóa thạch nằm thẳng hàng!', 960, 100, { size: 50, alpha: la, border: '#ffffff', icon: '✅' });
  }
  L.chip(g, 'Bằng chứng để tin vào Pangea', 960, 880 - 40, { size: 42, alpha: g.p(t, 18.9, 19.9), border: '#ffe2a8', icon: '🔎' });
  L.motes(g, T, { count: 20, color: '#d8f2ff', alpha: 0.22, wind: 12, y0: 100, y1: 900, seed: 'x3-m2' });
}

function nail(g, x, y, grow, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(8,16,34,0.96)'; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x - 340, y - 110, 680, 220, 24); ctx.fill(); ctx.stroke();
  // ruler: 0..5 cm, 100 px per cm
  const x0 = x - 290, ry = y + 40;
  ctx.fillStyle = '#f2e2b0'; ctx.fillRect(x0, ry, 500, 38);
  ctx.strokeStyle = '#4a3a1a'; ctx.lineWidth = 2; ctx.fillStyle = '#4a3a1a'; ctx.font = '700 22px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
  for (let i = 0; i <= 50; i++) { const lx = x0 + i * 10; ctx.beginPath(); ctx.moveTo(lx, ry); ctx.lineTo(lx, ry + (i % 10 === 0 ? 26 : i % 5 === 0 ? 18 : 10)); ctx.stroke(); if (i % 10 === 0) ctx.fillText(String(i / 10), lx, ry + 52 - 14); }
  // fingertip with a nail that grows 2-3 cm
  ctx.fillStyle = '#e8b890';
  ctx.beginPath(); ctx.roundRect(x0 - 70, y - 84, 110 + grow * 260, 60, 28); ctx.fill();
  ctx.fillStyle = '#fbd9d0'; ctx.strokeStyle = '#d8a898'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x0 + 6, y - 78, 34 + grow * 260, 48, 20); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#ff7a4a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, ry - 6); ctx.lineTo(x0 + grow * 260 + 20, ry - 6); ctx.stroke();
  ctx.restore();
}

function beat3(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  ocean(g, T);
  // Atlantic opens: joined (Gondwana) -> today over 0.6..8.2, today until 13.2, then the dreamy "future" huddle
  const open = g.ease.inOutSine(g.p(g.stepped(t, 12), 0.6, 8.2, 'linear'));
  const join = 1 - open;
  const fut = g.ease.inOutSine(g.p(t, 13.4, 17.6, 'linear'));
  const J = { sa: join, af: 0, in: join, au: join };
  if (fut < 1) drawMap(g, S, { join: J, fut: 0, alpha: 1 - fut * 0.55 });
  if (fut > 0) drawMap(g, S, { join: 0, fut, alpha: fut, dashed: true });
  // Atlantic label + counter
  const atl = win(g, t, 8.4, 9.4, 13.2, 14.0);
  const [ax, ay] = xf(S, 'af', -22, 5, 0);
  g.text.label('Đại Tây Dương', ax, ay + 40, { size: 46, color: '#eaf6ff', alpha: atl, box: true });
  const years = Math.round(200 * (1 - open));
  L.chip(g, open < 0.995 ? `${years} triệu năm trước` : 'Hôm nay', 400, 150, { size: 40, alpha: g.p(t, 0.4, 1.2) * (1 - g.p(t, 13.2, 14.0)), border: '#ffe2a8', icon: '⏱' });
  // fingernail + ruler: 2-3 cm each year
  const na = g.p(t, 2.3, 3.3) * (1 - g.p(t, 8.4, 9.2));
  if (na > 0) {
    nail(g, 1480, 700, g.p(g.stepped(t, 6), 3.0, 8.0, 'linear'), na);
    L.chip(g, '2–3 cm mỗi năm — bằng móng tay em mọc', 1480, 560, { size: 30, alpha: na, border: '#ffe2a8', icon: '💅' });
  }
  g.text.label('Các châu lục vẫn đang trôi!', 960, 100, { size: 52, color: '#fff3dc', alpha: win(g, t, 0.5, 1.5, 4.0, 4.8), box: true });
  g.text.label('Chậm vậy mà thành đại dương mênh mông', 960, 100, { size: 46, color: '#eaf6ff', alpha: win(g, t, 8.6, 9.6, 12.8, 13.6), box: true });
  const fa = g.p(t, 13.4, 14.6);
  if (fa > 0) {
    L.chip(g, '200 triệu năm nữa?', 960, 100, { size: 52, alpha: fa, border: '#ffffff', icon: '🔮' });
    L.chip(g, 'Có thể các châu lục lại ôm nhau thành siêu lục địa mới', 960, 880 - 40, { size: 38, alpha: g.p(t, 15.0, 16.2), border: '#ffe2a8' });
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    L.blob(ctx, mx(FUT_C[0]), my(FUT_C[1]), 520, 330, '#9fd8ff', 0.1 * fut * (0.7 + 0.3 * Math.sin(T * 1.6)));
    ctx.restore();
  }
  L.motes(g, T, { count: 20, color: '#d8f2ff', alpha: 0.22, wind: 12, y0: 100, y1: 900, seed: 'x3-m3' });
}

export default {
  id: 'c05s01x3',
  images: {},
  ambient: { name: 'water', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 11, hint: 'Bấm để tìm bằng chứng', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 3.4, name: 'whoosh', opts: { vol: 0.35 } }, { at: 6.3, name: 'pop', opts: { vol: 0.6 } }, { at: 6.4, name: 'chime', opts: { vol: 0.4 } }, { at: 9.7, name: 'whoosh', opts: { vol: 0.2, pitch: 0.8 } }] },
    { id: 'b2', duration: 12, hint: 'Bấm để xem biển rộng ra', hotspot: { x: 960, y: 600 },
      sfx: [{ at: 2.3, name: 'pop', opts: { vol: 0.35 } }, { at: 3.3, name: 'pop', opts: { vol: 0.35, pitch: 1.1 } }, { at: 4.7, name: 'pop', opts: { vol: 0.25 } }, { at: 8.6, name: 'splash', opts: { vol: 0.25 } }, { at: 10.4, name: 'splash', opts: { vol: 0.2 } }, { at: 13.6, name: 'whoosh', opts: { vol: 0.35 } }, { at: 17.3, name: 'chime', opts: { vol: 0.5 } }] },
    { id: 'b3', duration: 11, hint: 'Bấm để kết thúc', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 0.8, name: 'rumble', opts: { dur: 4, vol: 0.25 } }, { at: 13.6, name: 'rumble', opts: { dur: 4, vol: 0.25 } }, { at: 15.0, name: 'sparkle', opts: { vol: 0.3 } }] },
  ],

  init(S) { build(S); },

  render(g, b, t, S) {
    if (b < 0) { beat1(g, S, 0); plate(g, 'Ghép hình Pangea', 'bản đồ thế giới', g.p(t, 0.3, 1.2)); return; }
    if (b === 0) { beat1(g, S, t); return; }
    if (b === 1) { beat2(g, S, t); return; }
    beat3(g, S, t);
  },
};
