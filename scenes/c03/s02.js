/**
 * scenes/c03/s02.js — c03s02 "Vi khuẩn lam tạo ra oxy" (khoảng 2,7 đến 2,4 tỷ năm trước).
 *
 * Role:      b1 sunlit shallow sea: a magnifier shows blue-green cyanobacteria; sunlight -> food; they
 *               breathe out oxygen bubbles that stream up from the sea-floor mats,
 *            b2 stromatolites: layer-by-layer dome cross-section, then the real Shark Bay photo (CC BY-SA),
 *               and a layer-cake comparison,
 *            b3 oxygen meets dissolved iron -> rust flakes sink and pile into red/grey stripes -> real banded-iron photo,
 *            b4 oxygen reaches the sky (brown -> blue), the ozone shield (rays soften), then frost creeps in (teaser).
 * Inputs:    scene contract (spec 3.1); images `strom` (c03/stromatolites), `bif` (c03/banded_iron).
 *            Beat times are the sentence starts of the narration (content/narration/c03.json).
 * Outputs:   default export scene module.
 * Invariants: pure and deterministic (seeded tables built in init, closed-form motion); all frames
 *            at any t keep idling; per-frame particle counts are thinned with L.Q.
 * Failure:   missing image -> engine placeholder.
 */
import * as L from './_lib.js';

const { W, H, TAU } = L;
const DUR = [19, 17, 15.5, 18];
const LCX = 1360, LCY = 430, LR = 300;                 // magnifier (b1)
const FLOOR = 860;                                      // sea-floor line
const MAT_X = [180, 430, 690, 950, 1240, 1520, 1780];
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const stepT = (t, fps = 12) => Math.floor(t * fps) / fps;

// ------------------------------------------------------------------------------------------
// sunlit shallow sea
// ------------------------------------------------------------------------------------------

function seaBed(g) {
  return L.bake(g, 's02-bed', 780, 300, (c) => {
    const r = L.rngOf('s02bed');
    L.ridge(c, 's2far', { base: 905, amp: 40, color: '#4aa7a8', fade: '#2f8795', freq: 0.5, bottom: 1100 });
    const sand = c.createLinearGradient(0, 850, 0, 1080);
    sand.addColorStop(0, '#e6d6a0'); sand.addColorStop(1, '#a89468');
    c.fillStyle = sand;
    c.beginPath();
    c.moveTo(-150, 1100);
    for (let x = -150; x <= W + 150; x += 30) c.lineTo(x, FLOOR + 12 + 14 * Math.sin(x * 0.006) + 6 * Math.sin(x * 0.021));
    c.lineTo(W + 150, 1100);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(120,96,50,0.25)'; c.lineWidth = 3;
    for (let i = 0; i < 28; i++) { const x = r() * W, y = FLOOR + 40 + r() * 140, l = 60 + r() * 120; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 8, x + l, y); c.stroke(); }
    for (let i = 0; i < 14; i++) L.rock(c, r() * W, FLOOR + 80 + r() * 160, 40 + r() * 70, 18 + r() * 30, '#8d8a6a', 's2p' + i);
    // dark-green microbial mats (little humps with a bright fringe)
    MAT_X.forEach((mx, i) => {
      for (let k = 0; k < 3; k++) {
        const x = mx + (k - 1) * 46 + (r() - 0.5) * 20, w = 70 + r() * 50, h = 24 + r() * 26;
        const gr = c.createLinearGradient(0, FLOOR - h, 0, FLOOR + 10);
        gr.addColorStop(0, '#5fc07a'); gr.addColorStop(0.5, '#2c8a58'); gr.addColorStop(1, '#17513a');
        c.fillStyle = gr;
        c.beginPath(); c.ellipse(x, FLOOR + 8, w, h, 0, Math.PI, 0); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(190,255,200,0.45)'; c.lineWidth = 3;
        c.beginPath(); c.ellipse(x, FLOOR + 8, w, h, 0, Math.PI * 1.08, Math.PI * 1.9); c.stroke();
      }
    });
  });
}

function shallowSea(g, T, o = {}) {
  const ctx = g.ctx;
  const { tint = 0, shaft = 1 } = o;
  L.waterGrad(g, [[0, g.mix('#7fe0e6', '#5a6a70', tint)], [0.35, g.mix('#37b5cc', '#46606c', tint)], [0.75, g.mix('#1b86ad', '#36505e', tint)], [1, g.mix('#0e5c82', '#27404d', tint)]]);
  // surface glare
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.5 * (1 - tint);
  ctx.drawImage(L.softBlob('#ffffff'), 300, -300, 1400, 520);
  ctx.restore();
  if (shaft > 0) L.shafts(g, T, { count: 9, alpha: 0.2 * shaft, x0: 150, x1: 1800, color: '#e9ffff', len: 1050 });
  const cam = L.pan(T, { ax: 10, ay: 3 });
  L.put(g, seaBed(g), cam, 1);
  // sparkle ripples on the surface
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) {
    const x = ((i * 137 + T * 18 * (i % 2 ? 1 : -1)) % (W + 200) + W + 200) % (W + 200) - 100;
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(T * 1.7 + i);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, 10 + (i % 4) * 7, 60 + (i % 5) * 18, 3);
  }
  ctx.restore();
}

/** O2 bubble stream from the mats. k = 0..1 density, labelled bubbles show "O₂". */
function mats(g, T, k, o = {}) {
  if (k <= 0) return;
  const ctx = g.ctx;
  const n = L.Q(g, Math.round(54 * k), 6);
  const r = L.rngOf('s02-o2');
  ctx.save();
  for (let i = 0; i < n; i++) {
    const mx = MAT_X[i % MAT_X.length] + (r() - 0.5) * 120, sp = 70 + r() * 80, s = 4 + r() * 11, ph = r() * TAU, off = r() * 900;
    const yTravel = FLOOR - 20;
    const y = FLOOR - 10 - ((off + T * sp) % yTravel);
    const x = mx + Math.sin(T * 1.4 + ph) * 14 + (FLOOR - y) * 0.05;
    const fade = clamp01((FLOOR - y) / 30) * clamp01((y + 10) / 40);
    ctx.strokeStyle = `rgba(230,255,255,${0.85 * fade})`;
    ctx.fillStyle = `rgba(190,255,250,${0.2 * fade})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${0.9 * fade})`;
    ctx.fillRect(x - s * 0.4, y - s * 0.5, Math.max(1.5, s * 0.28), Math.max(1.5, s * 0.28));
    if (s > 11 && o.labels !== false && fade > 0.5) {
      ctx.font = `700 ${Math.round(s * 1.15)}px ${L.FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = `rgba(20,90,110,${fade})`;
      ctx.fillText('O₂', x, y + 1);
    }
  }
  ctx.restore();
}

// ------------------------------------------------------------------------------------------
// cyanobacteria (inside the magnifier)
// ------------------------------------------------------------------------------------------

function makeFilaments(g) {
  const r = g.rng('s02-fil');
  const fils = [];
  for (let k = 0; k < 7; k++) {
    fils.push({
      x: LCX + (r() - 0.5) * 460, y: LCY + (r() - 0.5) * 420, a: r() * Math.PI, n: 7 + Math.floor(r() * 5),
      ph: r() * TAU, v: 6 + r() * 10, sc: 0.8 + r() * 0.5,
    });
  }
  return fils;
}

function cyanoCell(g, x, y, ang, s, o = {}) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(s, s);
  const gr = ctx.createLinearGradient(0, -13, 0, 13);
  gr.addColorStop(0, '#7ff0cf'); gr.addColorStop(0.5, '#33b79a'); gr.addColorStop(1, '#1b7f78');
  ctx.fillStyle = gr;
  ctx.strokeStyle = '#a8fff0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-19, -13, 38, 26, 11); else ctx.rect(-19, -13, 38, 26);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath(); ctx.ellipse(-6, -6, 8, 3.4, 0, 0, TAU); ctx.fill();
  if (o.food > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp01(o.food);
    ctx.drawImage(L.softBlob('#ffc04a'), -16, -16, 32, 32);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ffd36a';
    ctx.beginPath(); ctx.arc(2, 1, 5, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/** Draw all filaments; returns the cell positions (for the bubble emitters). */
function filaments(g, S, T, t, foodStart) {
  const Ts = stepT(T, 12);
  const out = [];
  S.fils.forEach((f, k) => {
    const gx = Math.sin(Ts * 0.25 + f.ph) * 28 * f.sc, gy = Math.cos(Ts * 0.21 + f.ph) * 22;
    for (let i = 0; i < f.n; i++) {
      const u = i - (f.n - 1) / 2;
      const cur = (q) => Math.sin(q * 0.5 + Ts * 0.7 + f.ph) * 26 * f.sc;      // gentle snake-like curve
      const along = u * 33 * f.sc, ca = Math.cos(f.a), sa = Math.sin(f.a);
      const off = cur(u);
      const x = f.x + gx + ca * along - sa * off;
      const y = f.y + gy + sa * along + ca * off;
      const slope = (cur(u + 0.5) - cur(u - 0.5)) / (33 * f.sc);
      const a = f.a + Math.atan(slope);
      const food = foodStart == null ? 0 : g.p(t, foodStart + (k * 3 + i) * 0.07, foodStart + (k * 3 + i) * 0.07 + 0.9);
      cyanoCell(g, x, y, a, f.sc, { food });
      out.push({ x, y, k, i });
    }
  });
  return out;
}

// ------------------------------------------------------------------------------------------
// stromatolite dome + cake
// ------------------------------------------------------------------------------------------

const DOME_N = 12;
const LAYER_T = (k) => 0.8 + k * 0.4;

/** Cross-section dome. cx,cy = bottom centre; s = scale; tt = time driving growth (<=0: none). */
function dome(g, cx, cy, s, tt, T, o = {}) {
  const ctx = g.ctx;
  const all = o.all ?? false;
  const cols = ['#5fb36b', '#d6c08a', '#3f8f5a', '#bfa874'];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  // ground block (cut-away)
  ctx.fillStyle = '#6b5236';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-520, 0, 1040, 130, 14); else ctx.rect(-520, 0, 1040, 130);
  ctx.fill();
  ctx.fillStyle = '#8a6c48';
  ctx.fillRect(-520, 0, 1040, 18);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-520, -420, 1040, 420);
  ctx.clip();
  // layers, outermost first so inner ones sit on top
  const nShown = all ? DOME_N : DOME_N;
  for (let k = nShown - 1; k >= 0; k--) {
    const pk = all ? 1 : g.p(tt, LAYER_T(k), LAYER_T(k) + 0.55, 'outCubic');
    if (pk <= 0) continue;
    const rx = (110 + k * 32) * (0.7 + 0.3 * pk), ry = (80 + k * 22) * (0.55 + 0.45 * pk);
    ctx.globalAlpha = Math.min(1, pk * 1.6);
    const col = cols[k % 4];
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = k % 2 ? 'rgba(40,70,40,0.55)' : 'rgba(255,255,230,0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.restore();
}

function cake(g, x, y, s, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(x, y);
  ctx.scale(s, s);
  const tier = (w, h, yy, c1, c2) => {
    const gr = ctx.createLinearGradient(0, yy - h, 0, yy);
    gr.addColorStop(0, c1); gr.addColorStop(1, c2);
    ctx.fillStyle = gr;
    ctx.strokeStyle = '#5a2a3a'; ctx.lineWidth = 4;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-w / 2, yy - h, w, h, 14); else ctx.rect(-w / 2, yy - h, w, h);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff6ee';
    ctx.beginPath();
    ctx.moveTo(-w / 2, yy - h + 6);
    for (let i = 0; i <= 8; i++) ctx.quadraticCurveTo(-w / 2 + (i + 0.5) * w / 8, yy - h + 6 + (i % 2 ? 22 : 8), -w / 2 + (i + 1) * w / 8, yy - h + 6);
    ctx.lineTo(w / 2, yy - h - 4); ctx.lineTo(-w / 2, yy - h - 4); ctx.closePath(); ctx.fill();
  };
  ctx.fillStyle = '#dfe6f0'; ctx.fillRect(-190, 4, 380, 14);
  tier(300, 92, 0, '#ffb8d0', '#f08fb0');
  tier(224, 84, -92, '#ffe6b0', '#f0c070');
  tier(150, 78, -176, '#ffb8d0', '#f08fb0');
  ctx.fillStyle = '#e8343c';
  ctx.beginPath(); ctx.arc(0, -276, 18, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath(); ctx.arc(-6, -282, 5, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#3a8a3a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -292); ctx.quadraticCurveTo(10, -318, 26, -312); ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------------------------------------
// rust (b3)
// ------------------------------------------------------------------------------------------

const BANDS = ['#8e2f22', '#3d444d', '#b84a2c', '#2f353d', '#a63a24', '#4a5058', '#c9542f', '#363b43'];
const STACK = 190;

function stackH(g, t) { return STACK * g.p(t, 2.6, 9.6, 'linear'); }

function rustWorld(g, S, T, t) {
  const ctx = g.ctx;
  shallowSea(g, T, { tint: 0.35, shaft: 0.5 });
  // ground + growing striped stack
  const sh = stackH(g, t);
  ctx.fillStyle = '#7a6a50';
  ctx.fillRect(-100, FLOOR + 6, W + 200, 300);
  ctx.save();
  ctx.beginPath(); ctx.rect(-100, FLOOR + 6 - sh, W + 200, sh + 4); ctx.clip();
  const bh = STACK / BANDS.length;
  BANDS.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-100, FLOOR + 6 - (i + 1) * bh, W + 200, bh + 1); });
  ctx.restore();
  if (sh > 2) {
    ctx.strokeStyle = 'rgba(255,200,170,0.4)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-100, FLOOR + 6 - sh); ctx.lineTo(W + 100, FLOOR + 6 - sh); ctx.stroke();
  }
  // mats keep making oxygen (a bit)
  mats(g, T, 0.35, { labels: false });
  // iron ions + reactions
  const ctx2 = ctx;
  S.rust.forEach((q, i) => {
    const wob = Math.sin(T * 1.1 + q.ph) * 10, wob2 = Math.cos(T * 0.9 + q.ph * 2) * 8;
    if (t < q.tr) {
      const x = q.x + wob, y = q.y + wob2;
      L.bead(g, x, y, 7, '#ffb347', 0.95);
      // oxygen bubble arriving from below
      const rise = (q.tr - t) * 150;
      if (rise < FLOOR - q.y) {
        const by = y + rise, bx = x + Math.sin(T * 3 + q.ph) * 8;
        ctx2.save();
        ctx2.strokeStyle = 'rgba(220,255,255,0.9)'; ctx2.fillStyle = 'rgba(180,255,255,0.22)'; ctx2.lineWidth = 2;
        ctx2.beginPath(); ctx2.arc(bx, by, 9, 0, TAU); ctx2.fill(); ctx2.stroke();
        ctx2.restore();
      }
    } else {
      const dt = t - q.tr;
      const fy = q.y + wob2 + 34 * dt + 14 * dt * dt;
      if (fy < FLOOR - 4) {
        if (dt < 0.5) {
          g.fx.shockwave(q.x + wob, q.y + wob2, g.p(dt, 0, 0.5, 'linear'), 52, '#ff8a4a', 8);
          g.fx.glow(q.x + wob, q.y + wob2, 50, '#ff7a3a', 0.6 * (1 - dt / 0.5));
        }
        const fx = q.x + wob + Math.sin(T * 1.6 + q.ph) * 12 * dt * 0.5;
        ctx2.save();
        ctx2.translate(fx, fy);
        ctx2.rotate(q.ph + dt * 1.5);
        ctx2.fillStyle = i % 3 ? '#b13a22' : '#d4573a';
        ctx2.strokeStyle = 'rgba(255,190,150,0.6)'; ctx2.lineWidth = 1.5;
        ctx2.scale(1.5, 1.5);
        ctx2.beginPath(); ctx2.moveTo(-9, -5); ctx2.lineTo(8, -7); ctx2.lineTo(10, 6); ctx2.lineTo(-6, 8); ctx2.closePath(); ctx2.fill(); ctx2.stroke();
        ctx2.restore();
      }
    }
  });
}

// ------------------------------------------------------------------------------------------
// sky + planet (b4)
// ------------------------------------------------------------------------------------------

function surfaceView(g, T, k) {
  // k: 0 = murky brown sky, 1 = blue sky
  const ctx = g.ctx;
  const SURF = 560;
  const sky = ctx.createLinearGradient(0, 0, 0, SURF);
  sky.addColorStop(0, g.mix('#7a4a36', '#2f86d6', k));
  sky.addColorStop(0.6, g.mix('#b07c52', '#7fc4f0', k));
  sky.addColorStop(1, g.mix('#d2a470', '#d5efff', k));
  ctx.fillStyle = sky;
  ctx.fillRect(-300, -300, W + 600, SURF + 300);
  g.fx.glow(1500, 160, 360, g.mix('#e8a060', '#fff4c8', k), 0.5);
  // water
  const wg = ctx.createLinearGradient(0, SURF, 0, H);
  wg.addColorStop(0, g.mix('#4a7a6a', '#35b8d0', k));
  wg.addColorStop(1, g.mix('#1f3f44', '#0d5f86', k));
  ctx.fillStyle = wg;
  ctx.fillRect(-300, SURF, W + 600, H - SURF + 300);
  ctx.save();
  ctx.strokeStyle = 'rgba(235,252,255,0.35)'; ctx.lineWidth = 3;
  for (let i = 0; i < 22; i++) {
    const x = ((i * 97 + T * 14 * (i % 2 ? 1 : -1)) % (W + 300) + W + 300) % (W + 300) - 150, y = SURF + 4 + (i % 6) * 6;
    ctx.beginPath(); ctx.moveTo(x - 60, y); ctx.quadraticCurveTo(x, y - 7, x + 60, y); ctx.stroke();
  }
  ctx.restore();
  return SURF;
}

function planetView(g, T, o = {}) {
  const ctx = g.ctx;
  const { ozone = 0, rays = 1, frost = 0 } = o;
  const PCX = 960, PCY = 1560, PR = 1040;
  ctx.fillStyle = '#02050f';
  ctx.fillRect(-300, -300, W + 600, H + 600);
  g.fx.starfield({ seed: 'c03s02-stars', count: 160, t: T, alpha: 0.8, twinkle: 0.6, drift: { x: 0, y: 0 } });
  // atmosphere glow
  const ag = ctx.createRadialGradient(PCX, PCY, PR - 10, PCX, PCY, PR + 150);
  ag.addColorStop(0, 'rgba(110,190,255,0.7)'); ag.addColorStop(0.35, 'rgba(70,140,230,0.25)'); ag.addColorStop(1, 'rgba(40,90,200,0)');
  ctx.fillStyle = ag;
  ctx.beginPath(); ctx.arc(PCX, PCY, PR + 150, 0, TAU); ctx.fill();
  // the planet
  const pg = ctx.createRadialGradient(PCX - 200, PCY - 700, 200, PCX, PCY, PR);
  pg.addColorStop(0, g.mix('#2f86c8', '#9fd0ee', frost * 0.7)); pg.addColorStop(0.75, g.mix('#1a4f94', '#6aa0cc', frost * 0.7)); pg.addColorStop(1, '#0a2a5c');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.arc(PCX, PCY, PR, 0, TAU); ctx.fill();
  ctx.save();
  ctx.globalAlpha = 0.32;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 9; i++) {                       // clouds along the limb
    const a = -Math.PI * (0.18 + i * 0.075) + Math.sin(T * 0.05 + i) * 0.01;
    ctx.beginPath(); ctx.ellipse(PCX + Math.cos(a) * (PR - 26), PCY + Math.sin(a) * (PR - 26), 70 + (i % 3) * 20, 8 + (i % 2) * 4, a + Math.PI / 2, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // sun + rays
  const SX = 1640, SY = 190;
  g.fx.glow(SX, SY, 520, '#ffe9a8', 0.5);
  g.fx.glow(SX, SY, 120, '#ffffff', 0.9);
  const ozR = PR + 78;
  const dir = Math.atan2(PCY - SY, PCX - SX);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const nx = -Math.sin(dir), ny = Math.cos(dir);
  // soft cone of sunlight
  const cone = ctx.createLinearGradient(SX, SY, PCX, PCY - PR);
  cone.addColorStop(0, 'rgba(255,240,170,0.0)'); cone.addColorStop(0.35, `rgba(255,236,160,${0.2 * rays})`); cone.addColorStop(1, `rgba(255,248,210,${0.32 * rays})`);
  ctx.fillStyle = cone;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-300, -300, W + 600, H + 900);
  ctx.arc(PCX, PCY, ozR + 4, 0, TAU, true);
  ctx.clip('evenodd');
  ctx.beginPath();
  ctx.moveTo(SX, SY);
  ctx.lineTo(SX + Math.cos(dir) * 900 + nx * 560, SY + Math.sin(dir) * 900 + ny * 560);
  ctx.lineTo(SX + Math.cos(dir) * 900 - nx * 420, SY + Math.sin(dir) * 900 - ny * 420);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  const offs = [-300, -170, -60, 40, 150, 260];
  for (let i = 0; i < offs.length; i++) {
    const off = offs[i];
    const sx = SX + nx * off * 0.45, sy = SY + ny * off * 0.45;
    let hit = 900;
    for (let d = 100; d < 1600; d += 8) {
      const px = sx + Math.cos(dir) * d, py = sy + Math.sin(dir) * d;
      if (Math.hypot(px - PCX, py - PCY) <= ozR) { hit = d; break; }
    }
    const ex = sx + Math.cos(dir) * hit, ey = sy + Math.sin(dir) * hit;
    const pulse = 0.7 + 0.3 * Math.sin(T * 2 + i * 1.3);
    const gr = ctx.createLinearGradient(sx, sy, ex, ey);
    gr.addColorStop(0, 'rgba(255,240,170,0)'); gr.addColorStop(0.6, `rgba(255,236,150,${0.3 * rays * pulse})`); gr.addColorStop(1, `rgba(255,255,235,${0.6 * rays * pulse})`);
    ctx.strokeStyle = gr; ctx.lineWidth = 7 + 5 * (i % 3);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    if (ozone > 0) {
      const ex2 = ex + Math.cos(dir) * 140, ey2 = ey + Math.sin(dir) * 140;
      ctx.strokeStyle = `rgba(255,230,170,${0.18 * ozone})`; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex2, ey2); ctx.stroke();
      const bx = Math.cos(dir + Math.PI + 0.9), by = Math.sin(dir + Math.PI + 0.9);
      ctx.setLineDash([16, 14]);
      ctx.strokeStyle = `rgba(190,140,255,${0.7 * ozone * pulse})`; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + bx * 190, ey + by * 190); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.restore();
  // the ozone shield
  if (ozone > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const a0 = Math.PI * 1.03, a1 = Math.PI * 1.97;
    const lg = ctx.createLinearGradient(PCX - 900, 0, PCX + 900, 0);
    lg.addColorStop(0, 'rgba(120,200,255,0.9)'); lg.addColorStop(0.5, 'rgba(190,140,255,0.95)'); lg.addColorStop(1, 'rgba(130,230,255,0.9)');
    const sweep = a0 + (a1 - a0) * ozone;
    ctx.strokeStyle = lg;
    ctx.globalAlpha = 0.9 * (0.85 + 0.15 * Math.sin(T * 2.4));
    ctx.lineWidth = 22;
    ctx.beginPath(); ctx.arc(PCX, PCY, ozR, a0, sweep); ctx.stroke();
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 60;
    ctx.beginPath(); ctx.arc(PCX, PCY, ozR, a0, sweep); ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 7; i++) {
      const a = a0 + ((T * 0.06 + i / 7) % 1) * (a1 - a0);
      if (a < sweep) L.star4(g, PCX + Math.cos(a) * ozR, PCY + Math.sin(a) * ozR, 18, 0.7 * ozone, a * 3, '#e9dcff');
    }
  }
  void frost;
  return { PCX, PCY, PR, ozR };
}

/** Frost creeping in from the screen edges + snowflakes. p 0..1. */
function frostOverlay(g, T, p) {
  if (p <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.setTransform(g.scale, 0, 0, g.scale, 0, 0);
  const gr = ctx.createRadialGradient(W / 2, H / 2, H * (0.95 - 0.5 * p), W / 2, H / 2, W * 0.62);
  gr.addColorStop(0, 'rgba(210,235,255,0)');
  gr.addColorStop(0.65, `rgba(200,230,255,${0.28 * p})`);
  gr.addColorStop(1, `rgba(235,248,255,${0.78 * p})`);
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, W, H);
  // crystal branches along the border
  const r = L.rngOf('frost');
  ctx.strokeStyle = `rgba(240,250,255,${0.7 * p})`;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const side = i % 4, u = r();
    let x = side === 0 ? u * W : side === 1 ? u * W : side === 2 ? 0 : W;
    let y = side === 0 ? 0 : side === 1 ? H : u * H;
    const ang = (side === 0 ? Math.PI / 2 : side === 1 ? -Math.PI / 2 : side === 2 ? 0 : Math.PI) + (r() - 0.5) * 0.9;
    const len = (40 + r() * 100) * p;
    ctx.beginPath(); ctx.moveTo(x, y); const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len; ctx.lineTo(ex, ey);
    const mx = x + Math.cos(ang) * len * 0.55, my = y + Math.sin(ang) * len * 0.55;
    ctx.moveTo(mx, my); ctx.lineTo(mx + Math.cos(ang + 0.7) * len * 0.35, my + Math.sin(ang + 0.7) * len * 0.35);
    ctx.moveTo(mx, my); ctx.lineTo(mx + Math.cos(ang - 0.7) * len * 0.35, my + Math.sin(ang - 0.7) * len * 0.35);
    ctx.stroke();
  }
  ctx.restore();
  g.fx.fall({ seed: 'frost-snow', count: L.Q(g, 140), t: T, kind: 'snow', alpha: 0.85 * p, wind: 60 });
}

// ------------------------------------------------------------------------------------------

export default {
  id: 'c03s02',
  images: { strom: 'c03/stromatolites', bif: 'c03/banded_iron' },
  ambient: { name: 'water', vol: 0.2 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào thảm xanh dưới đáy biển!', hotspot: { x: 950, y: 850 },
      sfx: [{ at: 0.3, name: 'water', opts: { dur: 18, vol: 0.25 } }, { at: 2.4, name: 'whoosh', opts: { vol: 0.35, pitch: 1.3 } }, { at: 7.9, name: 'sparkle', opts: { vol: 0.5 } }, { at: 12.9, name: 'pop', opts: { vol: 0.3, pitch: 1.4 } }, { at: 13.6, name: 'pop', opts: { vol: 0.3, pitch: 1.2 } }, { at: 14.4, name: 'pop', opts: { vol: 0.3, pitch: 1.6 } }, { at: 15.9, name: 'chime', opts: { vol: 0.4 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào gò đá nhỏ!', hotspot: { x: 960, y: 700 },
      sfx: [...Array.from({ length: 6 }, (_, i) => ({ at: 1.0 + i * 0.8, name: 'pop', opts: { vol: 0.25, pitch: 0.9 + i * 0.07 } })), { at: 5.0, name: 'chime', opts: { vol: 0.4 } }, { at: 6.1, name: 'sparkle', opts: { vol: 0.45 } }, { at: 7.6, name: 'whoosh', opts: { vol: 0.35 } }, { at: 9.8, name: 'chime', opts: { vol: 0.35, pitch: 1.2 } }, { at: 12.9, name: 'pop', opts: { vol: 0.35 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm để xem oxy gặp sắt!', hotspot: { x: 960, y: 480 },
      sfx: [{ at: 0.3, name: 'water', opts: { dur: 15, vol: 0.25 } }, ...[1.2, 2.4, 3.3, 4.1, 5.0, 5.9, 6.8].map((at, i) => ({ at, name: 'pop', opts: { vol: 0.22, pitch: 0.8 + i * 0.08 } })), { at: 9.9, name: 'whoosh', opts: { vol: 0.4, pitch: 0.8 } }, { at: 10.6, name: 'chime', opts: { vol: 0.3, pitch: 0.8 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm lên mặt biển!', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 0.4, name: 'wind', opts: { dur: 6, vol: 0.2 } }, { at: 3.4, name: 'sparkle', opts: { vol: 0.4 } }, { at: 6.8, name: 'whoosh', opts: { vol: 0.5, pitch: 0.6 } }, { at: 9.2, name: 'chime', opts: { vol: 0.45, pitch: 0.9 } }, { at: 13.9, name: 'wind', opts: { dur: 4, vol: 0.4, pitch: 0.7 } }] },
  ],

  init(S, g) {
    S.fils = makeFilaments(g);
    const r = g.rng('s02-rust');
    S.rust = [];
    const n = 64;
    for (let i = 0; i < n; i++) {
      S.rust.push({ x: 120 + r() * 1680, y: 230 + r() * 500, tr: 0.6 + (i / n) * 7.4 + r() * 0.5, ph: r() * TAU });
    }
    S.rust.sort((a, b2) => a.tr - b2.tr);
  },

  render(g, b, t, S) {
    const ctx = g.ctx;
    const T = g.time;

    // ================= intro + b1 =================
    if (b <= 0) {
      shallowSea(g, T);
      const bub = b < 0 ? 0.35 + 0.1 * Math.sin(t) : g.p(t, 12.8, 16.0);
      mats(g, T, Math.max(b < 0 ? 0.35 : 0.2, bub), { labels: b >= 0 && t > 14 });
      L.snow(g, T, { count: 40, color: '#e8ffff', alpha: 0.35, seed: 's2snow' });
      if (b < 0) {
        const pr = g.p(t % 3, 0, 3, 'linear');
        g.fx.shockwave(950, 840, pr, 160, '#9dffc0', 14);
        g.text.era('Vi khuẩn lam', g.p(t, 0.3, 1.4), { sub: 'khoảng 2,7 đến 2,4 tỷ năm trước' });
        return;
      }
      // magnifier
      const lz = g.p(t, 0.3, 2.6, 'inOutCubic');
      const R = L.lerpN(24, LR, lz), cx = L.lerpN(950, LCX, lz), cy = L.lerpN(840, LCY, lz);
      // sunbeam to the lens when light becomes food
      const sun = g.p(t, 7.7, 8.8) * (1 - g.p(t, 12.4, 13.4));
      if (sun > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const gr = ctx.createLinearGradient(1500, -20, LCX, LCY - LR * 0.7);
        gr.addColorStop(0, `rgba(255,236,150,${0.5 * sun})`); gr.addColorStop(1, `rgba(255,236,150,${0.12 * sun})`);
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.moveTo(1380, -20); ctx.lineTo(1640, -20); ctx.lineTo(LCX + 150, LCY - LR * 0.6); ctx.lineTo(LCX - 150, LCY - LR * 0.75); ctx.closePath(); ctx.fill();
        ctx.restore();
        g.fx.particles({ seed: 'sunfood', count: L.Q(g, 40), t: t - 7.7, origin: { x: 1500, y: -10 }, originSpread: 80, speed: [320, 480], angle: [1.62, 1.78], life: [1.2, 1.8], size: [3, 6], colors: ['#ffe58a', '#fff3c0'], loop: true, shape: 'glow', alpha: 0.8 * sun });
      }
      if (lz > 0.01) {
        L.microscope(g, cx, cy, R, () => {
          const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, R);
          bg.addColorStop(0, '#47c9c4'); bg.addColorStop(1, '#1c7fa0');
          ctx.fillStyle = bg;
          ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
          ctx.save();
          const sc = R / LR;
          ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-LCX, -LCY);
          L.haze(g, T, { count: 6, color: '#bff8ee', alpha: 0.12, size: [60, 150], seed: 'cyh', y0: LCY - 280, y1: LCY + 280 });
          const cells = filaments(g, S, T, t, 8.2);
          // oxygen bubbles leave the cells
          const nO = L.Q(g, 26, 8);
          for (let i = 0; i < nO; i++) {
            const c = cells[(i * 7 + 3) % cells.length];
            const t0 = 12.8 + (i % 13) * 0.17;
            const age = t - t0;
            if (age < 0) continue;
            const per = 4.2;
            const a = age % per;
            const bx = c.x + Math.sin(a * 2.2 + i) * 14, by = c.y - a * 130;
            const s = 6 + (i % 4) * 2.6;
            const al = clamp01(a / 0.3) * clamp01((LCY - LR - by + 90) / 90 + 1);
            ctx.save();
            ctx.globalAlpha = Math.min(1, al);
            ctx.strokeStyle = 'rgba(235,255,255,0.95)'; ctx.fillStyle = 'rgba(200,255,255,0.25)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(bx, by, s, 0, TAU); ctx.fill(); ctx.stroke();
            ctx.restore();
          }
          ctx.restore();
        }, { rim: '#bfffee' });
        // lens leader to the mat
        if (lz < 1) { ctx.save(); ctx.strokeStyle = 'rgba(157,255,192,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(950, 850); ctx.lineTo(cx, cy + R); ctx.stroke(); ctx.restore(); }
      }
      g.text.era('Vi khuẩn lam', g.p(t, 0.3, 1.3) * (1 - g.p(t, 7.0, 8.0)), { sub: 'bé xíu, sống ở vùng biển nông đầy nắng' });
      L.pointer(g, 'Vi khuẩn lam', 560, 300, LCX - 190, LCY - 60, { alpha: g.p(t, 2.8, 3.8) * (1 - g.p(t, 7.2, 7.9)), border: '#7ff0cf', size: 32 });
      L.chip(g, 'Bé xíu, phải dùng kính phóng đại', 560, 390, { alpha: g.p(t, 4.2, 5.2) * (1 - g.p(t, 7.2, 7.9)), border: '#9fe0ff', size: 28 });
      L.chip(g, 'Ánh nắng ➜ thức ăn', 560, 300, { icon: '☀️', alpha: g.p(t, 8.2, 9.2) * (1 - g.p(t, 12.4, 13.0)), border: '#ffe08a', size: 32 });
      L.chip(g, 'Giống như cây cối', 560, 390, { icon: '🌱', alpha: g.p(t, 10.0, 11.0) * (1 - g.p(t, 12.4, 13.0)), border: '#9dffc0', size: 30 });
      L.chip(g, 'Thở ra khí oxy (O₂)', 560, 300, { icon: '🫧', alpha: g.p(t, 13.0, 14.0), border: '#9fffff', size: 32 });
      L.chip(g, 'Bong bóng oxy nổi lên lăn tăn!', 560, 390, { alpha: g.p(t, 16.0, 17.0), border: '#9fffff', size: 30 });
      return;
    }

    // ================= b2: stromatolites =================
    if (b === 1) {
      shallowSea(g, T, { shaft: 0.6 });
      mats(g, T, 0.25, { labels: false });
      const showDome = 1 - g.p(t, 7.2, 8.0);
      const toSide = g.p(t, 12.8, 14.0, 'inOutCubic');
      if (t < 7.4 || t > 12.6) {
        // big dome (growing) -> small dome beside the photo + cake
        const sc = L.lerpN(1.0, 0.55, toSide), dx = L.lerpN(960, 1130, toSide), dy = L.lerpN(760, 820, toSide);
        ctx.save();
        ctx.globalAlpha = t < 7.4 ? showDome : g.p(t, 12.6, 13.4);
        dome(g, dx, dy, sc, t < 7.4 ? t : 99, T, { all: t > 7.4 });
        ctx.restore();
        // settling sediment grains
        if (t < 6) {
          const rg = L.rngOf('grains');
          for (let i = 0; i < L.Q(g, 40, 10); i++) {
            const x = 520 + rg() * 880, ph = rg();
            const y = ((ph * 640 + T * 70) % 640) + 100;
            ctx.fillStyle = 'rgba(230,210,160,0.8)';
            ctx.fillRect(x, y, 3, 3);
          }
        }
      }
      // layer ping + sparkle
      for (let k = 0; k < DOME_N; k++) {
        const kk = t - LAYER_T(k);
        if (kk > 0 && kk < 0.5 && t < 7) g.fx.glow(960 + (k % 2 ? 80 : -80), 760 - (80 + k * 22) * 0.9, 90, '#c8ffd0', 0.45 * (1 - kk / 0.5));
      }
      // real photo
      const ph = g.p(t, 7.4, 8.8, 'outCubic');
      if (ph > 0) {
        L.wash(g, '#02121c', 0.5 * ph * (1 - toSide));
        const z = 1 + 0.07 * g.p(t, 8.0, 20, 'linear');
        const iw = 1920, ih = 1429, cw = iw / z, ch = ih / z;
        const crop = [(iw - cw) * 0.5, (ih - ch) * 0.55, cw, ch];
        const cx = L.lerpN(960, 470, toSide), cy = L.lerpN(500, 520, toSide) + (1 - ph) * 60;
        const w = L.lerpN(900, 560, toSide), h = w * (670 / 900);
        L.photoCard(g, g.img('strom'), cx, cy, w, h, { rot: -0.02 * (1 - toSide) + 0.01, alpha: ph, crop });
        L.chip(g, 'Shark Bay, nước Úc', cx, cy + h / 2 + 52, { icon: '📍', alpha: g.p(t, 8.4, 9.4), border: '#ffe08a', size: 30 });
      }
      // cake comparison
      const ck = g.p(t, 13.2, 14.6, 'outBack');
      if (ck > 0) {
        L.chip(g, '≈', 1330, 700, { alpha: ck, border: '#ffe08a', size: 54 });
        cake(g, 1590, 860, 0.9 * ck, ck);
        L.chip(g, 'Bánh nhiều tầng', 1590, 330, { icon: '🎂', alpha: g.p(t, 13.8, 14.8), border: '#ffb8d0', size: 32 });
      }
      // labels
      g.text.era('Stromatolite', g.p(t, 0.3, 1.3) * (1 - g.p(t, 6.0, 7.0)), { sub: 'gò đá do vi khuẩn lam xây nên' });
      L.chip(g, 'Cắt ngang một gò đá', 400, 250, { alpha: g.p(t, 1.6, 2.6) * (1 - g.p(t, 5.8, 6.6)), border: '#ffe08a', size: 30 });
      L.pointer(g, 'Mỗi lớp là một lớp vi khuẩn', 1500, 330, 1180, 640, { alpha: g.p(t, 3.2, 4.2) * (1 - g.p(t, 5.8, 6.6)), border: '#9dffc0', size: 28 });
      L.chip(g, 'Stromatolite', 960, 200, { alpha: g.p(t, 5.0, 5.8) * (1 - g.p(t, 7.4, 8.0)), border: '#ffe08a', size: 44 });
      const wow = g.p(t, 6.0, 6.5) * (1 - g.p(t, 7.2, 7.5));
      if (wow > 0) { L.star4(g, 960, 480, 90 * wow + 20, wow, T * 1.4, '#fff2b8'); L.chip(g, 'Em có biết không?', 960, 260, { icon: '⭐', alpha: wow, border: '#ffe08a', size: 38 }); }
      L.chip(g, 'Vẫn còn sống đến hôm nay!', 470, 232, { icon: '🌱', alpha: g.p(t, 9.8, 10.8) * (1 - g.p(t, 12.6, 13.2)), border: '#9dffc0', size: 32 });
      return;
    }

    // ================= b3: rust =================
    if (b === 2) {
      rustWorld(g, S, T, t);
      const ph = g.p(t, 9.9, 11.2, 'outCubic');
      if (ph > 0) {
        L.wash(g, '#02080e', 0.5 * ph);
        const z = 1 + 0.05 * g.p(t, 10.4, 20, 'linear');
        const iw = 1920, ih = 1440, cw = iw / z, ch = ih / z;
        L.photoCard(g, g.img('bif'), 1000 + (1 - ph) * 500, 480, 860, 645, { rot: 0.025, alpha: ph, crop: [(iw - cw) / 2, (ih - ch) / 2, cw, ch] });
        L.chip(g, 'Đá sọc đỏ', 1000, 880, { icon: '🪨', alpha: g.p(t, 10.6, 11.6), border: '#ff9a7a', size: 34 });
      }
      g.text.era('Oxy gặp sắt', g.p(t, 0.3, 1.3) * (1 - g.p(t, 9.0, 9.8)), { sub: 'sắt hòa tan trong nước biển' });
      const s0 = S.rust[10], s1 = S.rust[22];
      L.pointer(g, 'Sắt hòa tan trong nước', 330, 200, s0.x + Math.sin(T * 1.1 + s0.ph) * 10, s0.y, { alpha: g.p(t, 0.8, 1.8) * (1 - g.p(t, 4.6, 5.2)), border: '#ffb347', size: 28 });
      L.chip(g, 'Oxy (O₂) nổi lên gặp sắt', 1450, 160, { icon: '🫧', alpha: g.p(t, 1.8, 2.8) * (1 - g.p(t, 4.6, 5.2)), border: '#9fffff', size: 28 });
      L.chip(g, 'Sắt bị gỉ, rơi xuống đáy', 1450, 160, { alpha: g.p(t, 5.2, 6.2) * (1 - g.p(t, 9.0, 9.6)), border: '#ff8a5a', size: 30 });
      L.pointer(g, 'Lớp đá có sọc đỏ', 640, 520, 760, FLOOR - 70, { alpha: g.p(t, 7.4, 8.4) * (1 - g.p(t, 9.4, 10.0)), border: '#ff9a7a', size: 30 });
      void s1;
      return;
    }

    // ================= b4: sky + ozone + frost =================
    {
      const kSky = g.p(t, 0.6, 6.2, 'inOutSine');
      const swap = g.p(t, 6.6, 8.0, 'inOutCubic');
      if (swap < 1) {
        const SURF = surfaceView(g, T, kSky);
        // oxygen rising out of the sea into the air
        const n = L.Q(g, 44, 10);
        const r = L.rngOf('s02-sky');
        const rate = g.p(t, 0.8, 3.0);
        ctx.save();
        for (let i = 0; i < n; i++) {
          const x = 120 + r() * 1680, sp = 55 + r() * 60, ph2 = r() * TAU, off = r() * 1000, s = 5 + r() * 9;
          const y = H - ((off + T * sp) % (H + 40)) + 40;
          if (i > n * rate) continue;
          const inAir = y < SURF;
          ctx.globalAlpha = inAir ? 0.8 * clamp01((y) / 160 + 0.2) : 0.9;
          if (!inAir) {
            ctx.strokeStyle = 'rgba(230,255,255,0.9)'; ctx.fillStyle = 'rgba(190,255,255,0.2)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(x + Math.sin(T * 1.4 + ph2) * 10, y, s, 0, TAU); ctx.fill(); ctx.stroke();
          } else {
            ctx.globalCompositeOperation = 'lighter';
            ctx.drawImage(L.softBlob('#9fe8ff'), x - s * 1.6, y - s * 1.6 + Math.sin(T + ph2) * 4, s * 3.2, s * 3.2);
            ctx.globalCompositeOperation = 'source-over';
          }
        }
        ctx.restore();
        if (swap > 0) L.wash(g, '#02050f', swap);
      }
      if (swap > 0) {
        const oz = g.p(t, 8.2, 12.0, 'inOutSine');
        const fr = g.p(t, 14.0, 17.4, 'inOutSine');
        const sh = g.shake(t, 14.2, 3.2, 4, 'frost');
        ctx.save();
        ctx.globalAlpha = swap;
        ctx.translate(sh.x * fr, sh.y * fr);
        const P = planetView(g, T, { ozone: oz, rays: 1, frost: fr });
        ctx.restore();
        frostOverlay(g, T, fr);
        L.pointer(g, 'Tầng ozon', 420, 420, P.PCX - 540, 600, { alpha: g.p(t, 9.0, 10.0) * (1 - g.p(t, 13.5, 14.2)), border: '#cdb4ff', size: 36 });
        L.chip(g, 'Khiên che bớt ánh nắng gắt', 1180, 150, { icon: '🛡️', alpha: g.p(t, 10.6, 11.6) * (1 - g.p(t, 13.5, 14.2)), border: '#cdb4ff', size: 32 });
        L.chip(g, 'Cơn lạnh buốt sắp đến!', 960, 250, { icon: '❄️', alpha: g.p(t, 14.4, 15.6), border: '#bfe6ff', size: 40 });
      }
      g.text.era('~ 2,4 tỷ năm trước', g.p(t, 0.3, 1.3) * (1 - g.p(t, 6.0, 6.8)), { sub: 'oxy tràn ra bầu không khí' });
      L.chip(g, 'Sắt trong biển đã gỉ hết', 960, 200, { alpha: g.p(t, 0.6, 1.6) * (1 - g.p(t, 2.8, 3.4)), border: '#ff9a7a', size: 32 });
      L.chip(g, 'Oxy tràn ra không khí', 960, 200, { icon: '💨', alpha: g.p(t, 3.4, 4.4) * (1 - g.p(t, 6.0, 6.6)), border: '#9fffff', size: 34 });
      g.text.era('Tầng ozon', g.p(t, 8.4, 9.4) * (1 - g.p(t, 13.0, 13.8)), { sub: 'tấm khiên trên cao' });
    }
  },
};
