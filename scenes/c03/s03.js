/**
 * scenes/c03/s03.js — c03s03 "Trái Đất quả cầu tuyết" (khoảng 700 triệu năm trước).
 *
 * Role:      b1 a spinning drawn globe: ice caps grow from both poles, white ice reflects sunlight, the
 *               thermometer falls,
 *            b2 the ice reaches almost the equator: a giant snowball, blizzard; a second smaller snowball
 *               ("hơn một lần"),
 *            b3 cross-section: life hangs on under thin ice (light shafts, glowing microbes), then near a
 *               volcano and a hot vent (real NOAA tube-worm photo inset),
 *            b4 volcanoes breathe out warming gas, a sun time-lapse, ice melts into blue ocean, life blooms.
 * Inputs:    scene contract (spec 3.1); image `ventlife` = c03/vent_life (photo).
 *            Beat times are the sentence starts of the narration (content/narration/c03.json).
 * Outputs:   default export scene module.
 * Invariants: pure and deterministic; the globe is an orthographic projection computed per frame from
 *            seeded continent/crack tables; any t keeps idling (slow spin, drifting snow).
 * Failure:   missing image -> engine placeholder.
 */
import * as L from './_lib.js';

const { W, H, TAU } = L;
const DUR = [15, 18, 14.5, 17.5];
const D2R = Math.PI / 180;
const TILT = 0.4;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

// ------------------------------------------------------------------------------------------
// globe
// ------------------------------------------------------------------------------------------

function makeGlobe(g, seed, nCont = 7) {
  const r = g.rng(seed);
  const conts = [];
  for (let i = 0; i < nCont; i++) {
    const lon = (i / nCont) * 360 + r() * 30, lat = (r() - 0.5) * 90, rad = 14 + r() * 20;
    const pts = [];
    const n = 14;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU, rr = rad * (0.65 + 0.5 * r());
      pts.push([lon + Math.cos(a) * rr * 1.25, Math.max(-70, Math.min(70, lat + Math.sin(a) * rr * 0.9))]);
    }
    conts.push({ pts, hue: r() });
  }
  const cracks = [];
  for (let i = 0; i < 16; i++) {
    const lon0 = r() * 360, lat0 = (r() - 0.5) * 100, pts = [];
    let lo = lon0, la = lat0;
    for (let k = 0; k < 9; k++) { pts.push([lo, la]); lo += 7 + r() * 8; la += (r() - 0.5) * 12; }
    cracks.push(pts);
  }
  return { conts, cracks, ph: r() * TAU };
}

function proj(lon, lat, rot, cx, cy, R) {
  const la = lat * D2R, lo = lon * D2R + rot;
  const x = Math.cos(la) * Math.sin(lo);
  const y0 = Math.sin(la), z0 = Math.cos(la) * Math.cos(lo);
  const y = y0 * Math.cos(TILT) - z0 * Math.sin(TILT);
  const z = y0 * Math.sin(TILT) + z0 * Math.cos(TILT);
  return { x: cx + R * x, y: cy - R * y, z };
}

/** Fill the visible part of a polar cap above/below a wobbly latitude edge, as thin meridian strips
 *  (robust at every latitude; strips beyond the limb are pushed onto it). Returns the edge polyline. */
function capStrips(ctx, G, rot, cx, cy, R, L0, north) {
  const dl = 4;
  const edge = (lon) => {
    const w = 5 * Math.sin(lon * D2R * 3 + G.ph) + 3.2 * Math.sin(lon * D2R * 7 + G.ph * 2);
    return Math.max(2, Math.min(88.5, L0 + w));
  };
  const sgn = north ? 1 : -1;
  const rim = [];
  for (let lon = 0; lon < 360; lon += dl) {
    const e0 = edge(lon), e1 = edge(lon + dl);
    const top = 90 * sgn;
    const steps = Math.max(1, Math.ceil((90 - Math.min(e0, e1)) / 7));
    const verts = [];
    for (let k = 0; k <= steps; k++) verts.push(proj(lon, sgn * (e0 + ((90 - e0) * k) / steps), rot, cx, cy, R));
    for (let k = steps; k >= 0; k--) verts.push(proj(lon + dl, sgn * (e1 + ((90 - e1) * k) / steps), rot, cx, cy, R));
    void top;
    const mid = proj(lon + dl / 2, sgn * (e0 + e1 + (90 - Math.min(e0, e1))) / 2 * 0.999, rot, cx, cy, R);
    const e = proj(lon, sgn * e0, rot, cx, cy, R);
    if (e.z > 0.02) rim.push({ x: e.x, y: e.y, lon });
    if (mid.z < -0.03 && verts.every((v) => v.z < 0)) continue;
    ctx.beginPath();
    verts.forEach((v, i) => {
      let x = v.x, y = v.y;
      if (v.z < 0) { const dx = x - cx, dy = y - cy, m = Math.hypot(dx, dy) || 1; x = cx + (dx / m) * R; y = cy + (dy / m) * R; }
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  return rim;
}

/** Orthographic globe. iceLat = latitude where the caps end (90 = none, 0 = everything). */
function globe(g, G, T, cx, cy, R, iceLat, o = {}) {
  const ctx = g.ctx;
  const rot = o.rot ?? T * 0.07;
  const sheen = o.sheen ?? 1;
  // halo
  g.fx.glow(cx, cy, R * 1.35, iceLat < 30 ? '#bfe6ff' : '#4a9aff', 0.22);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  const oc = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
  oc.addColorStop(0, '#2f86d0'); oc.addColorStop(0.7, '#1b5aa6'); oc.addColorStop(1, '#0c2c66');
  ctx.fillStyle = oc;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  // continents
  G.conts.forEach((c) => {
    const pts = c.pts.map(([lo, la]) => proj(lo, la, rot, cx, cy, R));
    if (pts.every((p) => p.z < -0.05)) return;
    ctx.fillStyle = c.hue < 0.5 ? '#6f8a4a' : '#9a8a58';
    ctx.strokeStyle = 'rgba(30,50,20,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    pts.forEach((p, i) => {
      let x = p.x, y = p.y;
      if (p.z < 0) { const dx = x - cx, dy = y - cy, m = Math.hypot(dx, dy) || 1; x = cx + (dx / m) * R; y = cy + (dy / m) * R; }
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.closePath(); ctx.fill(); ctx.stroke();
  });
  // ice caps
  if (iceLat < 89) {
    const ig = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.45, R * 0.1, cx, cy, R * 1.05);
    ig.addColorStop(0, '#ffffff'); ig.addColorStop(0.6, '#e2f1ff'); ig.addColorStop(1, '#a9cbe8');
    ctx.fillStyle = ig;
    ctx.strokeStyle = ig;
    ctx.lineWidth = 1.2;
    const rims = [capStrips(ctx, G, rot, cx, cy, R, iceLat, true), capStrips(ctx, G, rot, cx, cy, R, iceLat, false)];
    ctx.strokeStyle = 'rgba(205,232,255,0.95)';
    ctx.lineWidth = 3;
    rims.forEach((rim) => { ctx.beginPath(); rim.forEach((p, i) => (i && p.lon - rim[i - 1].lon <= 4.5 ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); });
    // cracks
    if (iceLat < 40) {
      ctx.strokeStyle = 'rgba(120,170,220,0.5)';
      ctx.lineWidth = 2;
      G.cracks.forEach((cr) => {
        ctx.beginPath();
        let pen = false;
        cr.forEach(([lo, la]) => {
          const p = proj(lo, la, rot, cx, cy, R);
          if (p.z > 0.08 && Math.abs(la) > iceLat) { if (pen) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); pen = true; } else pen = false;
        });
        ctx.stroke();
      });
    }
  }
  // shading (light comes from the sun at the left)
  const sh = ctx.createRadialGradient(cx - R * 0.55, cy - R * 0.15, R * 0.2, cx + R * 0.1, cy, R * 1.25);
  sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(0.6, 'rgba(0,8,30,0.22)'); sh.addColorStop(1, 'rgba(0,6,24,0.78)');
  ctx.fillStyle = sh;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  if (sheen > 0 && iceLat < 60) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.28 * sheen * clamp01((60 - iceLat) / 40);
    ctx.drawImage(L.softBlob('#ffffff'), cx - R * 0.95, cy - R * 0.75, R * 0.9, R * 0.7);
  }
  ctx.restore();
  // thin atmosphere rim
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(140,200,255,0.5)';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(cx, cy, R + 2, 0, TAU); ctx.stroke();
  ctx.restore();
}

function arrow(g, x0, y0, x1, y1, color, a = 1, w = 8) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  const ang = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - Math.cos(ang) * 22, y1 - Math.sin(ang) * 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - Math.cos(ang - 0.45) * 36, y1 - Math.sin(ang - 0.45) * 36);
  ctx.lineTo(x1 - Math.cos(ang + 0.45) * 36, y1 - Math.sin(ang + 0.45) * 36);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function thermometer(g, x, y, h, level, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(8,14,30,0.7)';
  ctx.strokeStyle = '#cfe6ff'; ctx.lineWidth = 5;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-26, 0, 52, h, 26); else ctx.rect(-26, 0, 52, h);
  ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, h + 22, 44, 0, TAU); ctx.fill(); ctx.stroke();
  const lv = h * (0.1 + 0.85 * level);
  const col = level > 0.5 ? '#ff7a4a' : level > 0.25 ? '#8fb8ff' : '#6ad8ff';
  ctx.fillStyle = col;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-12, h - lv, 24, lv + 8, 12); else ctx.rect(-12, h - lv, 24, lv + 8);
  ctx.fill();
  ctx.beginPath(); ctx.arc(0, h + 22, 32, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(207,230,255,0.7)'; ctx.lineWidth = 3;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(34, h * i / 6); ctx.lineTo(50, h * i / 6); ctx.stroke(); }
  ctx.restore();
}

function sunIcon(g, x, y, r, T) {
  g.fx.glow(x, y, r * 4, '#ffd98a', 0.45);
  g.fx.glow(x, y, r * 1.8, '#fff4c8', 0.8);
  const ctx = g.ctx;
  ctx.save();
  ctx.fillStyle = '#fff6d0';
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,150,0.8)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + T * 0.1;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3); ctx.lineTo(x + Math.cos(a) * r * 1.65, y + Math.sin(a) * r * 1.65); ctx.stroke();
  }
  ctx.restore();
}

function space(g, T) {
  const ctx = g.ctx;
  ctx.fillStyle = '#030816';
  ctx.fillRect(-300, -300, W + 600, H + 600);
  g.fx.starfield({ seed: 'c03s03', count: 220, t: T, alpha: 0.85, twinkle: 0.7, drift: { x: -2, y: 0 } });
}

// ------------------------------------------------------------------------------------------
// cross-section world (b3)
// ------------------------------------------------------------------------------------------

const WW = 2880, ICE_T = 200, ICE_B = 300, SEAF = 975;
const VOLC = { x: 2420, base: 1010, w: 700, top: 130 };
const VENT = { x: 2130, y: SEAF };

function iceWorldLayer(g) {
  return g.layer('s03-world', WW, H, (c) => {
    const r = L.rngOf('s03w');
    // cold dark sky
    const sky = c.createLinearGradient(0, 0, 0, ICE_T + 20);
    sky.addColorStop(0, '#0a1424'); sky.addColorStop(1, '#2a3c54');
    c.fillStyle = sky; c.fillRect(0, 0, WW, ICE_T + 20);
    // water
    const wg = c.createLinearGradient(0, ICE_B, 0, SEAF + 20);
    wg.addColorStop(0, '#59c2da'); wg.addColorStop(0.3, '#1f7fa6'); wg.addColorStop(1, '#04203a');
    c.fillStyle = wg; c.fillRect(0, ICE_B - 4, WW, SEAF - ICE_B + 30);
    // sea floor
    L.ridge(c, 's3floor', { base: SEAF + 28, amp: 40, color: '#141c26', fade: '#0a1018', freq: 0.5, bottom: H + 40, x0: 0, x1: WW });
    for (let i = 0; i < 22; i++) L.rock(c, r() * WW, 1060 + r() * 20, 90 + r() * 140, 30 + r() * 50, '#222c38', 's3r' + i);
    // ice sheet: slab with thin "windows"
    const ig = c.createLinearGradient(0, ICE_T, 0, ICE_B);
    ig.addColorStop(0, '#f4fbff'); ig.addColorStop(0.55, '#cfe8f7'); ig.addColorStop(1, '#8fc8e8');
    c.fillStyle = ig;
    c.beginPath(); c.moveTo(0, ICE_T + 10);
    for (let x = 0; x <= WW; x += 40) c.lineTo(x, ICE_T + 4 - 8 * Math.abs(Math.sin(x * 0.011 + 1)) - (r() * 6));
    c.lineTo(WW, ICE_B); c.lineTo(0, ICE_B); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(120,170,215,0.5)'; c.lineWidth = 2;
    for (let i = 0; i < 40; i++) { const x = r() * WW, y = ICE_T + 10 + r() * 80; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 160, y + 30 + r() * 40); c.stroke(); }
    // thin windows (lighter, turquoise)
    [[380, 760], [1140, 1440]].forEach(([a, b]) => {
      const wgx = c.createLinearGradient(0, ICE_T + 40, 0, ICE_B + 6);
      wgx.addColorStop(0, 'rgba(160,240,255,0.0)'); wgx.addColorStop(1, 'rgba(190,250,255,0.85)');
      c.fillStyle = wgx; c.fillRect(a, ICE_T + 40, b - a, ICE_B - ICE_T - 34);
    });
  });
}

function volcano(g, T, o = {}) {
  const ctx = g.ctx;
  const { x, base, w, top } = VOLC;
  const gl = 0.7 + 0.3 * Math.sin(T * 1.6);
  // cone polygon (drawn directly: cheap)
  ctx.save();
  const left = x - w / 2, right = x + w / 2;
  const gr = ctx.createLinearGradient(0, top, 0, base);
  gr.addColorStop(0, '#4a343a'); gr.addColorStop(0.45, '#2a2029'); gr.addColorStop(1, '#10111a');
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.moveTo(left - 60, base + 40);
  ctx.quadraticCurveTo(left + w * 0.2, base - 40, x - 70, top + 40);
  ctx.lineTo(x - 52, top);
  ctx.lineTo(x + 52, top + 6);
  ctx.lineTo(x + 76, top + 44);
  ctx.quadraticCurveTo(right - w * 0.2, base - 40, right + 60, base + 40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,120,60,0.35)'; ctx.lineWidth = 3; ctx.stroke();
  // lava streaks
  ctx.strokeStyle = `rgba(255,120,50,${0.55 * gl})`; ctx.lineWidth = 5; ctx.lineCap = 'round';
  [[-20, 34, -46, 190], [14, 40, 48, 150], [0, 26, -6, 100]].forEach(([dx, dy, ex, ey]) => { ctx.beginPath(); ctx.moveTo(x + dx, top + dy); ctx.quadraticCurveTo(x + ex * 0.3, top + ey * 0.6, x + ex, top + ey); ctx.stroke(); });
  ctx.restore();
  g.fx.glow(x, top + 6, 190, '#ff7a30', 0.65 * gl);
  g.fx.glow(x, top + 6, 70, '#ffd27a', 0.7 * gl);
  g.fx.particles({ seed: 's3-ember', count: L.Q(g, 36), t: T, origin: { x, y: top }, originSpread: 30, speed: [80, 260], angle: [-Math.PI * 0.72, -Math.PI * 0.28], life: [1.6, 3.4], size: [2, 5], colors: ['#ffb347', '#ff7a2a', '#ffd27a'], gravity: 40, loop: true, shape: 'glow', alpha: 0.9 });
  // smoke
  const rg = L.rngOf('s03smoke');
  for (let i = 0; i < L.Q(g, 22, 10); i++) {
    const ph = rg(), k = (((T / 9) + ph) % 1);
    const px = x + Math.sin(T * 0.3 + i) * 20 + k * 220 * (o.wind ?? 1), py = top - k * 360;
    const rad = 50 + k * 150;
    ctx.save(); ctx.globalAlpha = 0.5 * Math.pow(1 - k, 1.3) * clamp01(k / 0.05);
    ctx.drawImage(L.softBlob('#6a6470'), px - rad, py - rad, rad * 2, rad * 2); ctx.restore();
  }
}

function ventSite(g, T) {
  const ctx = g.ctx;
  const { x, y } = VENT;
  g.fx.glow(x, y - 40, 340, '#ff8a4a', 0.28 + 0.06 * Math.sin(T * 1.4));
  // chimney
  ctx.save();
  const gr = ctx.createLinearGradient(x - 40, 0, x + 40, 0);
  gr.addColorStop(0, '#12151b'); gr.addColorStop(1, '#3d4550');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.moveTo(x - 54, y + 8); ctx.lineTo(x - 22, y - 120); ctx.lineTo(x + 22, y - 120); ctx.lineTo(x + 56, y + 8); ctx.closePath(); ctx.fill();
  ctx.restore();
  g.fx.particles({ seed: 's3vent', count: L.Q(g, 24), t: T, origin: { x, y: y - 124 }, originSpread: 10, speed: [60, 120], angle: [-Math.PI * 0.6, -Math.PI * 0.4], life: [2, 4], size: [8, 20], colors: ['#46525c', '#2c363e'], loop: true, shape: 'glow', alpha: 0.5, blend: 'source-over' });
  // tube worms (red tips, white tubes) clump
  const r = L.rngOf('s03worms');
  for (let i = 0; i < 34; i++) {
    const bx = x - 150 + i * 5 + (r() - 0.5) * 14, h = 26 + r() * 44, sw = Math.sin(T * 1.2 + i) * 5;
    ctx.strokeStyle = '#d9d6cc'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx, y + 6); ctx.quadraticCurveTo(bx + sw, y - h * 0.6, bx + sw * 1.5, y - h); ctx.stroke();
    ctx.fillStyle = '#e0403a';
    ctx.beginPath(); ctx.ellipse(bx + sw * 1.5, y - h - 4, 3.6, 8, sw * 0.04, 0, TAU); ctx.fill();
  }
}

function microbes(g, T) {
  const r = L.rngOf('s03mic');
  for (let i = 0; i < 9; i++) {
    const wx = (i < 5 ? 400 + r() * 360 : 1150 + r() * 280), wy = ICE_B + 24 + r() * 120;
    const x = wx + Math.sin(T * 0.4 + i * 1.7) * 36, y = wy + Math.cos(T * 0.5 + i) * 18;
    L.cell(g, x, y, 24 + r() * 12, { t: T + i, hue: 'green', seed: i + 40, glow: 1.2, dots: 3 });
  }
  // algae mats hanging under the thin ice
  const ctx = g.ctx;
  ctx.save();
  ctx.fillStyle = 'rgba(80,190,110,0.8)';
  for (let i = 0; i < 30; i++) {
    const x = (i < 18 ? 400 + (i / 18) * 340 : 1160 + ((i - 18) / 12) * 260), h = 14 + 22 * Math.abs(Math.sin(i * 1.7 + T * 0.6));
    ctx.beginPath(); ctx.ellipse(x, ICE_B + 4 + h / 2, 7, h / 2, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------------------------------
// melting plain (b4)
// ------------------------------------------------------------------------------------------

const HOR = 640;
const rowY = (r) => HOR + 14 + Math.pow(r / 4, 1.5) * 420;

function makePools(g) {
  const r = g.rng('s03pools');
  const pools = [];
  for (let row = 0; row < 5; row++) {
    const y = rowY(row), yn = rowY(Math.min(4.6, row + 1)) - y;
    for (let c = 0; c < 10; c++) {
      pools.push({ x: (c + 0.5) * 192 + (r() - 0.5) * 60, y: y + (r() - 0.5) * 8, ts: 5.4 + r() * 4.0, ry: Math.max(18, yn * 0.95), rx: 215 });
    }
  }
  const floes = [];
  for (let i = 0; i < 12; i++) {
    const row = r() * 4;
    floes.push({ x: r() * W, y: rowY(row) + 10, s: 0.35 + 0.65 * (row / 4), ph: r() * TAU, sz: 0.7 + r() * 0.8 });
  }
  return { pools, floes };
}

function meltWorld(g, S, T, t) {
  const ctx = g.ctx;
  const kS = g.p(t, 2.0, 11.0);
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, HOR + 20);
  sky.addColorStop(0, g.mix('#1c2636', '#3f8fd6', kS));
  sky.addColorStop(0.6, g.mix('#3a4658', '#8ec8f0', kS));
  sky.addColorStop(1, g.mix('#7a8794', '#e6f4fa', kS));
  ctx.fillStyle = sky;
  ctx.fillRect(-100, -100, W + 200, HOR + 180);
  // time-lapse sun
  if (t >= 5.0) {
    const per = 2.6;
    const fr = (((t - 5.2) / per) % 1 + 1) % 1;
    const sx = 140 + 1640 * fr, sy = 560 - Math.sin(Math.PI * fr) * 400;
    const on = g.p(t, 5.0, 5.6) * (1 - g.p(t, 10.2, 11.6));
    g.fx.glow(sx, sy, 300, '#ffe9a8', 0.55 * on);
    g.fx.glow(sx, sy, 80, '#ffffff', 0.9 * on);
  } else {
    g.fx.glow(1500, 400, 240, '#cfd8e0', 0.18);
  }
  if (t >= 11.0) { g.fx.glow(1500, 300, 400, '#fff2c0', 0.5 * g.p(t, 11.0, 13)); g.fx.glow(1500, 300, 90, '#ffffff', 0.8 * g.p(t, 11.0, 13)); }
  // volcano, far left (silhouette) + its gas blanket
  const vx = 420, vb = HOR + 10;
  ctx.save();
  ctx.fillStyle = '#2c2630';
  ctx.beginPath(); ctx.moveTo(vx - 360, vb + 10); ctx.quadraticCurveTo(vx - 140, vb - 40, vx - 56, vb - 300); ctx.lineTo(vx + 56, vb - 296); ctx.quadraticCurveTo(vx + 150, vb - 40, vx + 380, vb + 10); ctx.closePath(); ctx.fill();
  ctx.restore();
  g.fx.glow(vx, vb - 300, 170, '#ff7a30', 0.6 + 0.15 * Math.sin(T * 1.8));
  g.fx.particles({ seed: 's3b4-ember', count: L.Q(g, 30), t: T, origin: { x: vx, y: vb - 300 }, originSpread: 30, speed: [80, 240], angle: [-Math.PI * 0.7, -Math.PI * 0.3], life: [1.5, 3.2], size: [2, 5], colors: ['#ffb347', '#ff7a2a'], gravity: 50, loop: true, shape: 'glow', alpha: 0.9 });
  const rg = L.rngOf('s03b4smoke');
  for (let i = 0; i < L.Q(g, 30, 14); i++) {
    const ph = rg(), k = (((T / 11) + ph) % 1);
    const px = vx + 40 + k * 900 + Math.sin(T * 0.3 + i) * 30, py = vb - 310 - k * 300;
    const rad = 70 + k * 230;
    ctx.save(); ctx.globalAlpha = 0.5 * Math.pow(1 - k, 1.1) * clamp01(k / 0.04);
    ctx.drawImage(L.softBlob('#8a8190'), px - rad, py - rad * 0.8, rad * 2, rad * 1.6); ctx.restore();
  }
  // far hills
  // water + ice
  const wg = ctx.createLinearGradient(0, HOR, 0, H);
  wg.addColorStop(0, '#6cc0e0'); wg.addColorStop(1, '#0f5f92');
  const icg = ctx.createLinearGradient(0, HOR, 0, H);
  icg.addColorStop(0, '#e8f4fb'); icg.addColorStop(1, '#bcdaee');
  ctx.fillStyle = icg;
  ctx.fillRect(-100, HOR, W + 200, H - HOR + 100);
  // wind-swept crack lines on the ice
  ctx.strokeStyle = 'rgba(140,180,215,0.45)'; ctx.lineWidth = 2;
  const rc = L.rngOf('s03cr');
  for (let i = 0; i < 26; i++) { const row = rc() * 4, y = rowY(row), x = rc() * W, l = 60 + rc() * 200 * (0.4 + row / 4); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y + (rc() - 0.5) * 10); ctx.stroke(); }
  // meltwater pools grow, then merge into the sea
  S.pools.pools.forEach((p) => {
    const k = g.p(t, p.ts, p.ts + 3.4, 'inOutCubic');
    if (k <= 0) return;
    ctx.fillStyle = k > 0.8 ? wg : '#46a8d0';
    ctx.save();
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx * k, p.ry * k, 0, 0, TAU);
    ctx.fillStyle = g.mix('#74cdea', '#2a8fc4', Math.min(1, (p.y - HOR) / 420));
    ctx.fill();
    ctx.strokeStyle = 'rgba(235,248,255,0.8)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  });
  const sea = g.p(t, 9.6, 10.6);
  if (sea > 0) {
    ctx.save(); ctx.globalAlpha = sea;
    ctx.fillStyle = wg; ctx.fillRect(-100, HOR, W + 200, H - HOR + 100);
    ctx.restore();
    // sun glitter
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const rr = L.rngOf('s03gl');
    for (let i = 0; i < L.Q(g, 70, 20); i++) {
      const y = HOR + 20 + rr() * 380, x = 1500 + (rr() - 0.5) * (120 + (y - HOR) * 1.2), tw = 0.5 + 0.5 * Math.sin(T * (1.5 + rr() * 2) + rr() * 9);
      ctx.globalAlpha = sea * tw * 0.7; ctx.fillStyle = '#fff4cf'; ctx.fillRect(x, y, 8 + 22 * rr(), 2.4);
    }
    ctx.restore();
  }
  // floes shrinking
  const shrink = 1 - 0.7 * g.p(t, 10.0, 18);
  S.pools.floes.forEach((f) => {
    if (t < 9.0) return;
    const al = g.p(t, 9.0, 9.8);
    const x = ((f.x + T * 6 * f.s) % (W + 400) + W + 400) % (W + 400) - 200, y = f.y + 4 * Math.sin(T * 0.5 + f.ph);
    const rx = 150 * f.s * f.sz * shrink, ry = 22 * (0.4 + f.s) * f.sz * shrink;
    ctx.save(); ctx.globalAlpha = al;
    ctx.fillStyle = 'rgba(5,40,80,0.28)'; ctx.beginPath(); ctx.ellipse(x + 6, y + 10, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f2fafe'; ctx.strokeStyle = '#a9cfe8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  });
  // haze of volcanic gas over everything early on
  L.wash(g, '#9a8a7c', 0.18 * g.p(t, 1.0, 5.0) * (1 - g.p(t, 10, 14)));
}

// ------------------------------------------------------------------------------------------

export default {
  id: 'c03s03',
  images: { ventlife: 'c03/vent_life' },
  ambient: { name: 'wind', vol: 0.18 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào Trái Đất!', hotspot: { x: 960, y: 470 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 14, vol: 0.2 } }, { at: 4.7, name: 'chime', opts: { vol: 0.35, pitch: 1.4 } }, { at: 7.8, name: 'whoosh', opts: { vol: 0.4, pitch: 1.3 } }, { at: 10.5, name: 'chime', opts: { vol: 0.3, pitch: 0.8 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm để băng phủ khắp nơi!', hotspot: { x: 960, y: 470 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 17, vol: 0.4 } }, { at: 5.4, name: 'impact', opts: { vol: 0.25, pitch: 0.6 } }, { at: 8.3, name: 'wind', opts: { dur: 6, vol: 0.5, pitch: 0.7 } }, { at: 11.1, name: 'sparkle', opts: { vol: 0.4 } }, { at: 12.6, name: 'chime', opts: { vol: 0.35, pitch: 0.8 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm xuống dưới lớp băng!', hotspot: { x: 580, y: 480 },
      sfx: [{ at: 0.2, name: 'wind', opts: { dur: 5, vol: 0.35 } }, { at: 2.6, name: 'water', opts: { dur: 11, vol: 0.3 } }, { at: 3.4, name: 'sparkle', opts: { vol: 0.3 } }, { at: 8.1, name: 'rumble', opts: { dur: 3.5, vol: 0.4 } }, { at: 9.6, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm lên núi lửa!', hotspot: { x: 420, y: 420 },
      sfx: [{ at: 0.3, name: 'rumble', opts: { dur: 4, vol: 0.35 } }, { at: 5.3, name: 'whoosh', opts: { vol: 0.4, pitch: 0.9 } }, { at: 10.2, name: 'chime', opts: { vol: 0.45 } }, { at: 12.4, name: 'sparkle', opts: { vol: 0.5 } }] },
  ],

  init(S, g) {
    S.G = makeGlobe(g, 'c03s03-globe', 7);
    S.G2 = makeGlobe(g, 'c03s03-globe2', 6);
    S.pools = makePools(g);
  },

  render(g, b, t, S) {
    const ctx = g.ctx;
    const T = g.time;

    // ================= intro + b1 + b2: the globe =================
    if (b <= 1) {
      space(g, T);
      const CXG = 960, CYG = 470, R = 335;
      let iceLat, thermo, shiftK = 0;
      if (b < 0) { iceLat = 86; thermo = 0.9; } else if (b === 0) {
        iceLat = 86 - 18 * g.p(t, 0.5, 4.6, 'outCubic') - 20 * g.p(t, 4.6, 14, 'inOutSine');
        thermo = 0.9 - 0.55 * g.p(t, 4.6, 14, 'inOutSine');
      } else {
        iceLat = 48 - 40 * g.p(t, 0.3, 6.0, 'inOutSine');
        thermo = 0.35 - 0.2 * g.p(t, 0.3, 6.0);
        shiftK = g.p(t, 12.4, 13.8, 'inOutCubic');
      }
      const sun = b < 0 ? 1 : 1;
      sunIcon(g, 170, 430, 52 * sun, T);
      // sunbeams + reflection
      const refl = b === 0 ? g.p(t, 7.7, 9.0) : b === 1 ? 1 : 0;
      for (let i = 0; i < 5; i++) {
        const y0 = 330 + i * 70, y1 = 360 + i * 56;
        const ex = CXG - R * Math.cos(Math.asin((y1 - CYG) / R)) * 0.995 + 4;
        arrow(g, 260, y0, ex - 8, y1, '#ffe08a', 0.8, 6);
        if (refl > 0) {
          const dy = (i - 2) * 22;
          arrow(g, ex - 6, y1, ex - 180 - refl * 60, y1 - 110 - dy - refl * 40, '#e9f7ff', 0.85 * refl, 6);
        }
      }
      const GX = L.lerpN(CXG, 700, shiftK), GY = L.lerpN(CYG, 480, shiftK), GR = L.lerpN(R, 292, shiftK);
      globe(g, S.G, T, GX, GY, GR, iceLat);
      if (shiftK > 0) {
        const s2 = g.p(t, 12.6, 14.0, 'outBack');
        ctx.save(); ctx.globalAlpha = Math.min(1, s2 * 1.4);
        globe(g, S.G2, T, 1330, 480, 210 * Math.max(0.3, s2), 9, { rot: T * 0.05 + 2 });
        ctx.restore();
        L.chip(g, 'Lần thứ nhất', GX, GY + GR + 52, { alpha: g.p(t, 12.6, 13.6), border: '#bfe6ff', size: 30 });
        L.chip(g, 'Lần thứ hai?', 1330, 480 + 210 + 52, { alpha: g.p(t, 13.4, 14.4), border: '#bfe6ff', size: 30 });
        L.chip(g, 'Có thể hơn một lần!', 960, 92, { icon: '❄️', alpha: g.p(t, 13.0, 14.0), border: '#ffe08a', size: 36 });
      }
      if (b <= 0) thermometer(g, 1600, 330, 330, thermo, b < 0 ? 1 : g.p(t, 4.5, 5.5));
      // weather in b2
      if (b === 1) {
        const bl = g.p(t, 8.2, 10.0);
        g.fx.fall({ seed: 's3snow', count: L.Q(g, 150), t: T, kind: 'snow', alpha: 0.8 * bl, wind: 240 });
        g.fx.fall({ seed: 's3wind', count: L.Q(g, 36, 10), t: T, kind: 'rain', alpha: 0.12 * bl, wind: 1300 });
      }
      if (b < 0) {
        g.text.era('Trái Đất quả cầu tuyết', g.p(t, 0.3, 1.4), { sub: 'khoảng 700 triệu năm trước' });
        return;
      }
      if (b === 0) {
        g.text.era('Trái Đất lạnh dần', g.p(t, 0.3, 1.3) * (1 - g.p(t, 4.0, 5.0)), { sub: 'cách đây khoảng 700 triệu năm' });
        L.chip(g, 'Băng phủ trắng ở hai cực', 960, 92, { icon: '❄️', alpha: g.p(t, 4.6, 5.6) * (1 - g.p(t, 7.4, 8.0)), border: '#bfe6ff', size: 34 });
        L.chip(g, 'Băng trắng phản chiếu ánh nắng', 960, 92, { alpha: g.p(t, 7.8, 8.8), border: '#ffe08a', size: 32 });
        L.chip(g, 'Càng lạnh hơn!', 1600, 800, { alpha: g.p(t, 10.0, 11.0), border: '#6ad8ff', size: 30 });
      } else {
        g.text.era('Quả cầu tuyết khổng lồ', g.p(t, 0.3, 1.3) * (1 - g.p(t, 10.5, 11.5)), { sub: 'các nhà khoa học cho rằng như vậy' });
        L.chip(g, 'Băng phủ gần như cả Trái Đất', 960, 92, { alpha: g.p(t, 0.5, 1.5) * (1 - g.p(t, 5.0, 5.6)), border: '#bfe6ff', size: 34 });
        L.chip(g, 'Một quả cầu tuyết khổng lồ!', 960, 92, { icon: '⛄', alpha: g.p(t, 5.4, 6.4) * (1 - g.p(t, 8.0, 8.6)), border: '#ffffff', size: 36 });
        L.chip(g, 'Gió buốt thổi, trắng xóa khắp nơi', 960, 92, { alpha: g.p(t, 8.4, 9.4) * (1 - g.p(t, 10.6, 11.2)), border: '#bfe6ff', size: 32 });
        const wow = g.p(t, 11.0, 11.5) * (1 - g.p(t, 12.2, 12.6));
        if (wow > 0) { L.star4(g, 960, 470, 100 * wow + 20, wow, T * 1.4, '#fff2b8'); L.chip(g, 'Em có biết không?', 960, 92, { icon: '⭐', alpha: wow, border: '#ffe08a', size: 38 }); }
      }
      return;
    }

    // ================= b3: life hangs on =================
    if (b === 2) {
      const pan = g.p(t, 7.6, 10.4, 'inOutCubic');
      const camX = (WW - 1920) * pan;  // pan ends exactly at the world's right edge (no unpainted band)
      ctx.save();
      ctx.translate(-camX, 0);
      ctx.drawImage(iceWorldLayer(g), 0, 0);
      // light through the thin ice
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      [[570, 380, 760], [1290, 1140, 1440]].forEach(([cx0, a, bb], k) => {
        const gr = ctx.createLinearGradient(0, ICE_B, 0, SEAF);
        gr.addColorStop(0, 'rgba(190,250,255,0.35)'); gr.addColorStop(1, 'rgba(190,250,255,0)');
        ctx.fillStyle = gr;
        ctx.globalAlpha = 0.7 + 0.3 * Math.sin(T * 0.8 + k);
        ctx.beginPath(); ctx.moveTo(a, ICE_B); ctx.lineTo(bb, ICE_B); ctx.lineTo(bb + 160, SEAF); ctx.lineTo(a - 120, SEAF); ctx.closePath(); ctx.fill();
        void cx0;
      });
      ctx.restore();
      microbes(g, T);
      volcano(g, T);
      ventSite(g, T);
      // warm halo from the vent melts a hole in the ice above
      g.fx.glow(VENT.x, ICE_B + 40, 300, '#ffb070', 0.08);
      ctx.restore();
      // blizzard on top
      g.fx.fall({ seed: 's3b3-snow', count: L.Q(g, 120), t: T, kind: 'snow', alpha: 0.7 * (1 - 0.8 * pan), wind: 260 });
      // real photo
      const ph = g.p(t, 9.6, 10.9, 'outCubic');
      if (ph > 0) {
        L.photoCard(g, g.img('ventlife'), 1670, 600 + (1 - ph) * 60, 260, 335, { rot: 0.04, alpha: ph, border: 11 });
        L.chip(g, 'Sinh vật quanh miệng phun', 1670, 835, { alpha: g.p(t, 10.4, 11.4), border: '#ffb070', size: 24 });
      }
      g.text.era('Sự sống bám trụ', g.p(t, 0.3, 1.3) * (1 - g.p(t, 6.0, 7.0)), { sub: 'dưới băng và gần núi lửa' });
      L.chip(g, 'Sự sống vẫn bám trụ!', 960, 160, { icon: '💪', alpha: g.p(t, 0.4, 1.4) * (1 - g.p(t, 2.2, 2.8)), border: '#9dffc0', size: 36 });
      L.pointer(g, 'Sinh vật nhỏ trốn dưới lớp băng mỏng', 880, 480, 600, 360, { alpha: g.p(t, 2.8, 3.8) * (1 - g.p(t, 7.4, 8.0)), border: '#9dffc0', size: 30 });
      L.chip(g, 'Ánh nắng vẫn lọt qua', 1160, 700, { icon: '☀️', alpha: g.p(t, 4.6, 5.6) * (1 - g.p(t, 7.4, 8.0)), border: '#ffe08a', size: 30 });
      L.pointer(g, 'Núi lửa', 1520 - 120, 150, VOLC.x - camX, VOLC.top + 20, { alpha: g.p(t, 8.2, 9.2), border: '#ff9a5a', size: 30 });
      L.pointer(g, 'Miệng phun dưới biển · còn hơi ấm', 1000, 770, VENT.x - camX, VENT.y - 120, { icon: '♨️', alpha: g.p(t, 9.0, 10.0), border: '#ffb070', size: 28 });
      return;
    }

    // ================= b4: the great thaw =================
    meltWorld(g, S, T, t);
    g.text.era('Trái Đất ấm dần', g.p(t, 0.3, 1.3) * (1 - g.p(t, 4.2, 5.0)), { sub: 'qua hàng triệu năm' });
    L.pointer(g, 'Núi lửa thở ra khí giữ nhiệt', 760, 200, 520, 380, { alpha: g.p(t, 1.0, 2.0) * (1 - g.p(t, 4.8, 5.4)), border: '#ffb070', size: 30 });
    L.chip(g, 'Hàng triệu năm trôi qua…', 960, 200, { icon: '⏳', alpha: g.p(t, 5.4, 6.4) * (1 - g.p(t, 9.6, 10.2)), border: '#ffe08a', size: 34 });
    L.chip(g, 'Băng bắt đầu tan', 1400, 780, { alpha: g.p(t, 6.4, 7.4) * (1 - g.p(t, 9.6, 10.2)), border: '#9fe0ff', size: 32 });
    L.chip(g, 'Đại dương xanh lại hiện ra!', 960, 200, { icon: '🌊', alpha: g.p(t, 10.2, 11.2) * (1 - g.p(t, 12.2, 12.8)), border: '#6ad8ff', size: 36 });
    const bloom = g.p(t, 12.4, 14.0);
    if (bloom > 0) {
      const rb = L.rngOf('s03bloom');
      for (let i = 0; i < L.Q(g, 22, 8); i++) {
        const x = 200 + rb() * 1500, y = 760 + rb() * 220, k = clamp01(bloom * 1.4 - i * 0.02);
        L.cell(g, x, y + Math.sin(T + i) * 6, 11 + rb() * 9, { t: T + i, hue: i % 3 === 0 ? 'amber' : 'green', seed: i + 70, glow: 1.2, alpha: k, dots: 2 });
        if (i % 4 === 0) L.star4(g, x + 14, y - 16, 14, 0.7 * k, T * 2 + i, '#fff8d0');
      }
      L.chip(g, 'Sự sống thoát khỏi cái lạnh!', 960, 200, { icon: '✨', alpha: g.p(t, 12.6, 13.6), border: '#9dffc0', size: 36 });
      L.chip(g, 'Sắp có những đổi thay lớn…', 960, 270, { alpha: g.p(t, 15.0, 16.0), border: '#ffe08a', size: 30 });
    }
  },
};
