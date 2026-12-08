/**
 * scenes/c03/s01.js — c03s01 "Miệng phun dưới đáy biển" (khoảng 4 tỷ năm trước).
 *
 * Role:      b1 we dive into the dark deep sea and meet black smokers (+ a real NOAA photo inset),
 *            b2 zoom into the porous rock: chemicals jostle and join into bead-necklace chains (a hypothesis),
 *            b3 a chain copies itself, a soap-bubble skin wraps it: the first cell glows,
 *            b4 the first cell is invisibly small (magnifier), then divides 1 -> 2 -> 4 -> 8 -> 16
 *               (stop-motion), question marks: nobody knows exactly how life began.
 * Inputs:    scene contract (spec 3.1); image `smoker` = c03/black_smoker (photo, 600x800).
 *            Captions and sfx are retimed to the sentence starts of content/narration/c03.json
 *            (sentence share of the mp3 duration, narrator.js).
 * Outputs:   default export scene module.
 * Invariants: pure and deterministic: all randomness via seeded rng / precomputed in init; plumes,
 *            bubbles and jitter are closed-form in T; frames at any t >= duration keep idling.
 * Failure:   missing image -> engine placeholder; everything else is drawn in code.
 */
import * as L from './_lib.js';

const { W, H, TAU } = L;
const DUR = [15, 16, 15, 19.5];
const CX = 780, CY = 490, LR = 385;                 // microscope lens (b2/b3/b4)
const RIGHT = 1560;                                 // right label column
const MONO = ['#ff8a5a', '#ffd45a', '#6ae0c8', '#b48cff', '#7ac2ff'];

const sm = (x) => x * x * (3 - 2 * x);
const stepT = (t, fps = 12) => Math.floor(t * fps) / fps;

// ------------------------------------------------------------------------------------------
// deep sea + black smokers
// ------------------------------------------------------------------------------------------

function deepBackground(g, D, T) {
  L.waterGrad(g, [
    [0, g.mix('#0f69a0', '#020a16', D)],
    [0.5, g.mix('#0a3f66', '#010710', D)],
    [1, g.mix('#041d34', '#01040a', D)],
  ]);
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.5 * (1 - D);
  ctx.drawImage(L.softBlob('#7fd0ff'), 360, -420, 1200, 760);
  ctx.restore();
  if (D < 0.97) L.shafts(g, T, { count: 8, alpha: 0.2 * (1 - D), x0: 200, x1: 1750, len: 1100 });
}

/** Marine snow that streams upwards while we sink (descent distance dist px). */
function sinkSnow(g, T, dist, alpha) {
  const ctx = g.ctx;
  const off = ((dist % H) + H) % H;
  for (const k of [0, 1]) {
    ctx.save();
    ctx.translate(0, -off + k * H);
    L.motes(g, T, { count: L.Q(g, 46), color: '#bfe6ff', alpha: 0.42 * alpha, wind: 5, y0: 0, y1: H, seed: 'sink', size: 2.4, speed: 5 });
    ctx.restore();
  }
}

const CHIM = {
  A: { x: 520, base: 960, w: 250, h: 330, seed: 'ch-a' },
  C: { x: 850, base: 930, w: 170, h: 190, seed: 'ch-c' },
  B: { x: 1190, base: 975, w: 300, h: 470, seed: 'ch-b' },
};

function chimneyLayer(g, key) {
  const c = CHIM[key];
  const pw = c.w + 80, ph = c.h + 40;
  return g.layer('chim-' + key, pw, ph, (x) => {
    const r = L.rngOf(c.seed);
    const N = 26, bw = c.w / 2, tw = c.w * 0.2;
    const left = [], right = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, y = ph - 6 - u * c.h;
      const hw = L.lerpN(bw, tw, Math.pow(u, 0.62)) * (1 + 0.09 * (r() - 0.5) * 2) + (i % 5 === 0 ? 6 * r() : 0);
      left.push([pw / 2 - hw - 3 * (r() - 0.5) * 4, y]);
      right.push([pw / 2 + hw + 3 * (r() - 0.5) * 4, y]);
    }
    for (let i = 0; i < 9; i++) {                      // rocky skirt around the foot
      const sx = pw / 2 + (i - 4) * bw * 0.26 + (r() - 0.5) * 20, sw = bw * (0.5 + r() * 0.4), shh = 26 + r() * 34;
      L.rock(x, sx, ph + 2, sw, shh, i % 2 ? '#222831' : '#1a1f27', 'sk' + key + i);
    }
    const gr = x.createLinearGradient(pw / 2 - bw, 0, pw / 2 + bw, 0);
    gr.addColorStop(0, '#0d1014');
    gr.addColorStop(0.5, '#2c323b');
    gr.addColorStop(1, '#4d5663');
    x.fillStyle = gr;
    x.beginPath();
    x.moveTo(left[0][0] - 24, ph);
    left.forEach(([px, py]) => x.lineTo(px, py));
    for (let i = N; i >= 0; i--) x.lineTo(right[i][0], right[i][1]);
    x.lineTo(right[0][0] + 24, ph);
    x.closePath();
    x.fill();
    // mineral flecks + rusty crust
    for (let i = 0; i < 90; i++) {
      const u = r(), y = ph - 8 - u * c.h * 0.97;
      const hw = L.lerpN(bw, tw, Math.pow(u, 0.62)) * 0.9;
      const px = pw / 2 + (r() * 2 - 1) * hw;
      x.fillStyle = r() < 0.3 ? 'rgba(210,120,60,0.35)' : 'rgba(140,165,180,0.28)';
      x.beginPath();
      x.ellipse(px, y, 2 + r() * 7, 1.5 + r() * 4, r() * 3, 0, TAU);
      x.fill();
    }
    // darker lower shadow
    const sh = x.createLinearGradient(0, ph - c.h * 0.4, 0, ph);
    sh.addColorStop(0, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,0.5)');
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = sh;
    x.fillRect(0, ph - c.h * 0.4, pw, c.h * 0.4);
    const rim = x.createLinearGradient(0, ph - c.h, 0, ph - c.h * 0.55);   // warm light from the vent mouth
    rim.addColorStop(0, 'rgba(255,140,70,0.3)');
    rim.addColorStop(1, 'rgba(255,140,70,0)');
    x.fillStyle = rim;
    x.fillRect(0, ph - c.h - 8, pw, c.h * 0.46);
    x.globalCompositeOperation = 'source-over';
    // mouth
    x.fillStyle = '#05070a';
    x.beginPath();
    x.ellipse(pw / 2, ph - 6 - c.h, tw * 0.95, tw * 0.28, 0, 0, TAU);
    x.fill();
    x.strokeStyle = 'rgba(255,150,80,0.55)';
    x.lineWidth = 3;
    x.stroke();
  });
}

function seabedLayer(g) {
  return L.bake(g, 'vent-bed', 700, 380, (c) => {
    L.ridge(c, 'vb-far', { base: 905, amp: 80, color: '#0a1520', fade: '#060d15', freq: 0.5, bottom: 1100 });
    const r = L.rngOf('vb');
    for (let i = 0; i < 6; i++) {                     // tiny far chimneys with a hint of glow
      const x = 100 + r() * 1700, h = 60 + r() * 90, y = 905 - r() * 25;
      c.fillStyle = '#0d1621';
      c.beginPath(); c.moveTo(x - 24, y); c.lineTo(x - 8, y - h); c.lineTo(x + 8, y - h); c.lineTo(x + 24, y); c.closePath(); c.fill();
    }
    L.ridge(c, 'vb-mid', { base: 985, amp: 60, color: '#161d27', fade: '#0b1118', freq: 0.8, bottom: 1100 });
    for (let i = 0; i < 10; i++) L.rock(c, r() * W, 1070 + r() * 20, 120 + r() * 160, 40 + r() * 60, '#1d2631', 'vbr' + i);
  });
}

/** Black smoker scene. oy = world y offset (descent), a = overall visibility. */
function smokers(g, T, oy, a) {
  if (a <= 0.01) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(0, oy);
  L.put(g, seabedLayer(g), null, 1);
  for (const key of ['A', 'C', 'B']) {
    const c = CHIM[key];
    const cv = chimneyLayer(g, key);
    const mx = c.x, my = c.base - c.h;
    // warm rim glow behind
    g.fx.glow(mx, my + 10, c.w * 1.0, '#ff7a30', 0.32 + 0.1 * Math.sin(T * 1.7 + c.x));
    ctx.drawImage(cv, c.x - cv.width / 2, c.base - cv.height + 6);
    // hot shimmer sparks at the mouth
    g.fx.particles({ seed: 'hot-' + key, count: L.Q(g, 30), t: T, origin: { x: mx, y: my - 4 }, originSpread: c.w * 0.1, speed: [40, 130], angle: [-Math.PI * 0.62, -Math.PI * 0.38], life: [1.4, 3], size: [1.6, 4], colors: ['#ffb347', '#ff7a2a', '#ffd27a'], loop: true, shape: 'glow', alpha: 0.55 });
    plume(g, T, mx, my - 6, c.w, key);
  }
  ctx.restore();
}

function plume(g, T, x, y, w, key) {
  const ctx = g.ctx;
  const r = L.rngOf('pl-' + key);
  const N = L.Q(g, 34, 16);
  const period = 8;
  const items = [];
  for (let i = 0; i < N; i++) items.push({ ph: r(), sway: r() * TAU, k: 0.75 + r() * 0.5, dx: r() - 0.5 });
  for (const it of items) {
    const a = (((T / period + it.ph) % 1) + 1) % 1;
    const yy = y - a * 860 * it.k;
    const xx = x + Math.sin(T * 0.45 + it.sway) * 22 * a + a * a * 150 + it.dx * a * 120;
    const rad = (w * 0.2 + a * 200) * it.k;
    const al = clamp01(a / 0.05) * Math.pow(1 - a, 1.1);
    ctx.save();
    ctx.globalAlpha = 0.85 * al;
    ctx.drawImage(L.softBlob('#37444f'), xx - rad, yy - rad, rad * 2, rad * 2);
    ctx.globalAlpha = 0.6 * al;
    ctx.drawImage(L.softBlob('#1d262e'), xx - rad * 0.6 + rad * 0.15, yy - rad * 0.6 + rad * 0.1, rad * 1.2, rad * 1.2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.16 * al;
    ctx.drawImage(L.softBlob('#8fb4cc'), xx - rad * 0.95 - rad * 0.2, yy - rad * 0.95 - rad * 0.25, rad * 1.5, rad * 1.5);
    ctx.restore();
  }
}
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

// ------------------------------------------------------------------------------------------
// microscope view (b2..b4)
// ------------------------------------------------------------------------------------------

function poreBackdrop(g, cx, cy, R, T, o = {}) {
  const ctx = g.ctx;
  const { warm = 1, clean = 0 } = o;
  const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, R * 1.05);
  if (clean) {
    bg.addColorStop(0, '#0b4a58'); bg.addColorStop(0.7, '#06303d'); bg.addColorStop(1, '#021a24');
  } else {
    bg.addColorStop(0, '#12525e'); bg.addColorStop(0.6, '#0c3a48'); bg.addColorStop(1, '#2a1612');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  if (!clean) {
    // rocky honeycomb walls near the rim (baked)
    const lay = g.layer('pore-wall', 800, 800, (c) => {
      const r = L.rngOf('pore');
      for (let i = 0; i < 70; i++) {
        const a = r() * TAU, d = 300 + r() * 120, rad = 26 + r() * 58;
        const px = 400 + Math.cos(a) * d, py = 400 + Math.sin(a) * d;
        const gr = c.createRadialGradient(px, py, 2, px, py, rad);
        gr.addColorStop(0, '#0f4a58'); gr.addColorStop(0.75, '#0b3342'); gr.addColorStop(1, '#3a2218');
        c.fillStyle = gr;
        c.beginPath(); c.ellipse(px, py, rad, rad * (0.7 + r() * 0.3), r() * 3, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(255,150,80,0.32)'; c.lineWidth = 3; c.stroke();
      }
      for (let i = 0; i < 160; i++) {
        const a = r() * TAU, d = 280 + r() * 150;
        c.fillStyle = r() < 0.5 ? 'rgba(210,120,70,0.25)' : 'rgba(150,170,180,0.2)';
        c.beginPath(); c.arc(400 + Math.cos(a) * d, 400 + Math.sin(a) * d, 1.5 + r() * 4, 0, TAU); c.fill();
      }
    });
    ctx.drawImage(lay, cx - 400, cy - 400);
    g.fx.glow(cx, cy + R * 0.95, 460, '#ff7a3a', warm * (0.2 + 0.05 * Math.sin(T * 1.3)));
  }
  L.haze(g, T, { count: 7, color: clean ? '#2aa0a8' : '#2a8a90', alpha: 0.09, size: [90, 200], seed: 'pb', y0: cy - R, y1: cy + R });
}

/** Monomers + chains. Returns centre info. */
function molecules(g, S, T, t, o = {}) {
  const { calm = 0, fade = 1, free = 1, chain = 1 } = o;
  const Ts = stepT(T, 14);
  const ctx = g.ctx;
  // free monomers
  const nFree = Math.round(S.free.length * free);
  for (let i = 0; i < nFree; i++) {
    const m = S.free[i];
    const sw = 1 - 0.65 * calm;
    const x = CX + m.hx + sw * (28 * Math.sin(Ts * 0.9 + m.ph) + 10 * Math.sin(Ts * 3.1 + m.ph * 2));
    const y = CY + m.hy + sw * (28 * Math.cos(Ts * 1.1 + m.ph2) + 10 * Math.cos(Ts * 2.7 + m.ph));
    L.bead(g, x, y, m.r, m.c, fade * 0.95);
  }
  if (!chain) return;
  // chains join (b2 timings in `t`)
  S.chains.forEach((ch, k) => {
    const pts = [];
    ch.beads.forEach((m, i) => {
      const tj = 6.5 + ch.delay + i * 0.5;
      const pj = g.p(t, tj - 1.3, tj, 'inOutCubic');
      const fx = CX + m.hx + (28 * Math.sin(Ts * 0.9 + m.ph) + 10 * Math.sin(Ts * 3.1 + m.ph * 2));
      const fy = CY + m.hy + (28 * Math.cos(Ts * 1.1 + m.ph2) + 10 * Math.cos(Ts * 2.7 + m.ph));
      const wig = Math.sin(i * 0.95 + T * 1.7 + k) * 15 * (i / Math.max(1, ch.beads.length - 1));
      const cxp = ch.ax + Math.cos(ch.th) * i * 36 - Math.sin(ch.th) * wig;
      const cyp = ch.ay + Math.sin(ch.th) * i * 36 + Math.cos(ch.th) * wig;
      pts.push({ x: L.lerpN(fx, cxp, pj), y: L.lerpN(fy, cyp, pj), pj, tj, m });
    });
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < pts.length; i++) {
      const a = g.p(t, pts[i].tj - 0.25, pts[i].tj + 0.35);
      if (a <= 0) continue;
      ctx.globalAlpha = a * fade;
      ctx.strokeStyle = 'rgba(255,240,210,0.75)';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
    }
    ctx.restore();
    pts.forEach((p) => L.bead(g, p.x, p.y, p.m.r, p.m.c, fade));
  });
}

function makeMolecules(g) {
  const r = g.rng('c03s01-mol');
  const free = [];
  for (let i = 0; i < 64; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * 305;
    free.push({ hx: Math.cos(a) * d, hy: Math.sin(a) * d, ph: r() * TAU, ph2: r() * TAU, r: 9 + r() * 5, c: MONO[Math.floor(r() * MONO.length)] });
  }
  const chains = [];
  for (let k = 0; k < 7; k++) {
    const n = 7 + Math.floor(r() * 3);
    const a = (k / 7) * TAU + r() * 0.5, d = 70 + r() * 160;
    const th = a + Math.PI / 2 + (r() - 0.5) * 1.1;
    const beads = [];
    for (let i = 0; i < n; i++) {
      const aa = r() * TAU, dd = Math.sqrt(r()) * 300;
      beads.push({ hx: Math.cos(aa) * dd, hy: Math.sin(aa) * dd, ph: r() * TAU, ph2: r() * TAU, r: 11 + r() * 3, c: MONO[(k + i) % MONO.length] });
    }
    // anchor chosen so the chain stays centred inside the lens
    const ax = CX + Math.cos(a) * d - Math.cos(th) * n * 18, ay = CY + Math.sin(a) * d * 0.8 - Math.sin(th) * n * 18;
    chains.push({ ax, ay, th, delay: k * 0.22, beads });
  }
  return { free, chains };
}

/** Iridescent soap-bubble skin around (x,y). k = 0..1 formation, a = alpha. */
function bubbleSkin(g, x, y, R, T, k, a = 1) {
  if (k <= 0 || a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= a * k;
  const fill = ctx.createRadialGradient(x, y, R * 0.2, x, y, R);
  fill.addColorStop(0, 'rgba(120,230,255,0.04)');
  fill.addColorStop(0.8, 'rgba(120,230,255,0.14)');
  fill.addColorStop(1, 'rgba(180,255,240,0.28)');
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
  const rot = T * 0.25;
  const lg = ctx.createLinearGradient(x - R * Math.cos(rot), y - R * Math.sin(rot), x + R * Math.cos(rot), y + R * Math.sin(rot));
  lg.addColorStop(0, '#7affe8'); lg.addColorStop(0.35, '#7ab8ff'); lg.addColorStop(0.6, '#ff9ae6'); lg.addColorStop(1, '#ffe38a');
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = lg;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke();
  ctx.lineWidth = 18;
  ctx.globalAlpha *= 0.2;
  ctx.stroke();
  ctx.globalAlpha = a * k * 0.45;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x, y, R * 0.86, Math.PI * 1.08, Math.PI * 1.4); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, R * 0.86, Math.PI * 1.5, Math.PI * 1.56); ctx.stroke();
  ctx.restore();
}

/** Lipid ring: tiny heads with tails flying in to the circle (p 0..1). */
function lipids(g, S, x, y, R, T, p, alpha = 1) {
  if (p <= 0 || alpha <= 0.01) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.lineCap = 'round';
  S.lipids.forEach((l, i) => {
    const pp = g.p(p, l.d, l.d + 0.55, 'outCubic');
    const a = l.a + T * 0.05;
    const rx = x + Math.cos(a) * R, ry = y + Math.sin(a) * R;
    const fx = x + Math.cos(l.fa) * l.fr, fy = y + Math.sin(l.fa) * l.fr;
    const px = L.lerpN(fx, rx, pp), py = L.lerpN(fy, ry, pp);
    const ang = L.lerpN(l.tw, a, pp);
    ctx.globalAlpha = 0.95 * alpha;
    ctx.strokeStyle = 'rgba(255,220,240,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - Math.cos(ang) * 22, py - Math.sin(ang) * 22);
    ctx.stroke();
    L.bead(g, px, py, 6.2, i % 2 ? '#ff9ad6' : '#ffd0ec', alpha);
  });
  ctx.restore();
}

// ------------------------------------------------------------------------------------------
// division strip data (b4)
// ------------------------------------------------------------------------------------------

function makeDivision() {
  // generation g: list of {x, y, r}; offsets are relative to the cluster centre
  const gens = [[{ x: 0, y: 0, r: 118 }]];
  const angs = [0.0, Math.PI / 2, 0.35, Math.PI / 2 + 0.35];
  for (let k = 0; k < 4; k++) {
    const next = [];
    for (const c of gens[k]) {
      const d = c.r * 0.95, a = angs[k];
      next.push({ x: c.x - Math.cos(a) * d, y: c.y - Math.sin(a) * d, r: c.r * 0.71, ang: a, par: c });
      next.push({ x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d, r: c.r * 0.71, ang: a, par: c });
    }
    gens.push(next);
  }
  return gens;
}

const SPLIT_T = [5.9, 7.0, 8.1, 9.2];

function dividingCells(g, S, t, T, cx, cy, sc, alpha) {
  const Tm = stepT(t, 10);                  // stop-motion
  const started = SPLIT_T.filter((x) => Tm >= x).length;
  const wob = Math.sin(T * 1.4) * 0.02;
  if (started > 0) {
    const idx = started - 1;
    const sp = clamp01((Tm - SPLIT_T[idx]) / 0.9);
    if (sp < 1) {
      S.gens[idx].forEach((c, i) => L.cell(g, cx + c.x * sc, cy + c.y * sc, c.r * sc, { split: sm(sp), ang: S.angs[idx], t: T, seed: i + 1, alpha, glow: 0.7 }));
      return;
    }
    S.gens[idx + 1].forEach((c, i) => L.cell(g, cx + c.x * sc + 5 * Math.sin(T * 0.8 + i * 1.7), cy + c.y * sc + 5 * Math.cos(T * 0.7 + i * 2.3), c.r * sc * (1 + wob * (i % 2 ? -1 : 1)), { t: T, seed: i + 3, alpha, glow: 0.7 }));
    return;
  }
  L.cell(g, cx, cy, 118 * sc * (1 + wob), { t: T, seed: 3, alpha, glow: 0.8 });
}

// ------------------------------------------------------------------------------------------

export default {
  id: 'c03s01',
  images: { smoker: 'c03/black_smoker' },
  ambient: { name: 'water', vol: 0.22 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm để lặn xuống đáy biển!', hotspot: { x: 960, y: 600 },
      sfx: [{ at: 0.2, name: 'water', opts: { dur: 14, vol: 0.3 } }, { at: 3.0, name: 'whoosh', opts: { vol: 0.3, pitch: 0.5 } }, { at: 5.9, name: 'rumble', opts: { dur: 3, vol: 0.3 } }, { at: 10.9, name: 'chime', opts: { vol: 0.35, pitch: 0.7 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào ống khói đá!', hotspot: { x: 1190, y: 640 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.5, pitch: 0.7 } }, { at: 6.6, name: 'pop', opts: { vol: 0.3, pitch: 1.3 } }, { at: 8.2, name: 'pop', opts: { vol: 0.3, pitch: 1.5 } }, { at: 9.6, name: 'pop', opts: { vol: 0.3, pitch: 1.2 } }, { at: 11.9, name: 'sparkle', opts: { vol: 0.4 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào hốc đá nhỏ xíu!', hotspot: { x: CX, y: CY },
      sfx: [{ at: 1.4, name: 'pop', opts: { vol: 0.3 } }, { at: 4.6, name: 'sparkle', opts: { vol: 0.35 } }, { at: 8.7, name: 'chime', opts: { vol: 0.5 } }, { at: 9.0, name: 'pop', opts: { vol: 0.5, pitch: 0.7 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm vào tế bào bé xíu!', hotspot: { x: CX, y: CY },
      sfx: [{ at: 0.3, name: 'whoosh', opts: { vol: 0.4, pitch: 1.4 } }, { at: 4.7, name: 'whoosh', opts: { vol: 0.35, pitch: 0.8 } }, ...SPLIT_T.map((at) => ({ at: at + 0.35, name: 'pop', opts: { vol: 0.4, pitch: 0.9 + at * 0.04 } })), { at: 10.4, name: 'chime', opts: { vol: 0.4 } }, { at: 16.6, name: 'sparkle', opts: { vol: 0.35 } }] },
  ],

  init(S, g) {
    Object.assign(S, makeMolecules(g));
    S.gens = makeDivision();
    S.angs = [0.0, Math.PI / 2, 0.35, Math.PI / 2 + 0.35];
    const r = g.rng('c03s01-lip');
    S.lipids = [];
    for (let i = 0; i < 38; i++) S.lipids.push({ a: (i / 38) * TAU, d: (i % 19) / 19 * 0.45, fa: r() * TAU, fr: 240 + r() * 150, tw: r() * TAU });
  },

  render(g, b, t, S) {
    const ctx = g.ctx;
    const T = g.time;

    // =================== intro + b1: the dive ===================
    if (b <= 0) {
      const pD = b < 0 ? 0 : g.p(t, 0.3, 6.2, 'inOutSine');
      const D = Math.min(1, pD * 1.15);
      const oy = (1 - pD) * 1000;
      const cam = L.pan(T, { ax: 14, ay: 4 });
      ctx.save();
      ctx.translate(cam.x, cam.y);
      deepBackground(g, D, T);
      smokers(g, T, oy, 1);
      ctx.restore();
      sinkSnow(g, T, b < 0 ? T * 8 : 900 * pD + T * 6, 0.9);
      if (b < 0) {
        // inviting: a faint warm glow far below hints at what we will find
        g.fx.glow(960, 1030, 380, '#ff7a30', 0.1 + 0.04 * g.wave(t, 0.4));
        g.text.era('Miệng phun dưới đáy biển', g.p(t, 0.3, 1.4), { sub: 'khoảng 4 tỷ năm trước' });
        return;
      }
      g.fx.vignette(0.25);
      const dark = g.p(t, 1.5, 5.5);
      L.wash(g, '#000308', 0.35 * dark * (1 - g.p(t, 5.5, 7)));
      g.text.era('Miệng phun dưới đáy biển', g.p(t, 0.3, 1.3) * (1 - g.p(t, 8.5, 9.5)), { sub: 'khoảng 4 tỷ năm trước' });
      L.chip(g, 'Tối đen như mực · không có nắng', 960, 200, { alpha: g.p(t, 2.6, 3.4) * (1 - g.p(t, 5.2, 5.9)), border: '#7fb8ff', size: 32 });
      // "nhìn kìa": ring on the tallest chimney mouth
      const ring = g.p(t, 6.0, 7.5, 'linear');
      if (ring > 0 && ring < 1) g.fx.shockwave(CHIM.B.x, CHIM.B.base - CHIM.B.h, ring, 260, '#ffb347', 20);
      L.pointer(g, 'Ống khói đá phun nước nóng đen kịt', 1190, 150, 1190 + 20, CHIM.B.base - CHIM.B.h - 30, { alpha: g.p(t, 6.4, 7.4) * (1 - g.p(t, 10.6, 11.4)), border: '#ffb347', size: 30 });
      // real photo inset
      const pk = g.p(t, 10.9, 12.3, 'outBack');
      if (pk > 0) {
        L.photoCard(g, g.img('smoker'), 1690, 470 + (1 - pk) * 80, 280, 373, { rot: 0.04 - 0.02 * pk, alpha: pk, border: 12 });
        L.chip(g, 'Miệng phun thật dưới đáy biển', 1690, 740, { alpha: g.p(t, 11.6, 12.6), border: '#9fe0ff', size: 26 });
      }
      L.chip(g, 'Miệng phun dưới đáy biển', 960, 200, { icon: '🌋', alpha: g.p(t, 10.9, 11.9), border: '#ffb347', size: 38 });
      return;
    }

    // =================== b2..b4: microscope ===================
    if (b === 1) {
      // underlying world, dimmed, while the lens grows from the chimney wall
      const zoom = g.p(t, 0.2, 2.6, 'inOutCubic');
      const lensR = L.lerpN(30, LR, zoom);
      const lcx = L.lerpN(1190, CX, zoom), lcy = L.lerpN(700, CY, zoom);
      const cam = L.pan(T, { ax: 14, ay: 4 });
      ctx.save();
      ctx.translate(cam.x, cam.y);
      deepBackground(g, 1, T);
      smokers(g, T, 0, 1);
      ctx.restore();
      L.wash(g, '#000308', 0.9 * zoom);
      if (zoom < 1) {
        L.microscope(g, lcx, lcy, lensR, () => poreBackdrop(g, lcx, lcy, lensR * 1.03, T), { rim: '#ffb347' });
        g.fx.shockwave(lcx, lcy, g.p(t, 0.2, 1.5, 'linear'), 220, '#ffb347', 18);
      } else {
        L.microscope(g, CX, CY, LR, () => {
          poreBackdrop(g, CX, CY, LR, T);
          molecules(g, S, T, t, { calm: 0, free: 1 - 0.65 * g.p(t, 10.5, 13) });
        }, { rim: '#ffb347' });
      }
      g.text.era('Trong hốc đá bé xíu', g.p(t, 1.8, 2.8) * (1 - g.p(t, 12.5, 13.5)), { sub: 'một giả thuyết của các nhà khoa học' });
      L.pointer(g, 'Hốc đá bé xíu', 225, 360, CX - 270, CY - 150, { alpha: g.p(t, 3.0, 4.0) * (1 - g.p(t, 6.0, 6.8)), border: '#ffb347', size: 30 });
      L.pointer(g, 'Nhiều chất hóa học trộn lẫn', RIGHT, 360, CX + 120, CY - 40, { alpha: g.p(t, 3.8, 4.8) * (1 - g.p(t, 6.0, 6.8)), border: '#7ac2ff', size: 30 });
      L.chip(g, 'Giả thuyết của các nhà khoa học', RIGHT, 300, { icon: '💡', alpha: g.p(t, 6.4, 7.4) * (1 - g.p(t, 11.2, 12.0)), border: '#ffe08a', size: 30 });
      L.chip(g, 'Mảnh nhỏ nối vào nhau', RIGHT, 420, { alpha: g.p(t, 7.6, 8.6) * (1 - g.p(t, 11.4, 12.0)), border: '#6ae0c8', size: 30 });
      L.chip(g, 'Chuỗi dài như xâu hạt vòng', RIGHT, 420, { icon: '📿', alpha: g.p(t, 12.0, 13.0), border: '#ffd45a', size: 30 });
      return;
    }

    // ---- b3: first cell ----
    if (b === 2) {
      const wob = g.p(t, 8.7, 13.9);
      const zoomK = 1 + 0.12 * wob;
      const darken = g.p(t, 8.0, 9.5);
      L.microscope(g, CX, CY, LR, () => {
        ctx.save();
        ctx.translate(CX, CY); ctx.scale(zoomK, zoomK); ctx.translate(-CX, -CY);
        poreBackdrop(g, CX, CY, LR / zoomK + 40, T, { warm: 1 - 0.6 * darken });
        // a few drifting monomers outside the cell
        molecules(g, S, T, 99, { calm: 0.4, free: 0.45 * (1 - 0.5 * darken), chain: 0, fade: 0.8 });
        // the hero chain (centre), copy forms below it
        const cyc = CY - 8;
        const n = 8, sp = 34;
        const sx = CX - (n - 1) * sp / 2;
        const Ts = stepT(T, 14);
        const tCopy = 1.2;
        const pts = [], pts2 = [];
        for (let i = 0; i < n; i++) {
          const wig = Math.sin(i * 0.9 + T * 1.6) * 11;
          const x = sx + i * sp, y = cyc - 52 + wig;
          pts.push([x, y]);
          const pc = g.p(t, tCopy + i * 0.3, tCopy + i * 0.3 + 0.9, 'outCubic');
          pts2.push({ x, y: y + 104 * pc + (1 - pc) * 0, pc, wig2: Math.sin(i * 0.9 + T * 1.6 + 2) * 11 * pc });
          // budding glow
          if (pc > 0 && pc < 1) g.fx.glow(x, y + 52 * pc, 40, '#fff2c8', 0.5 * (1 - pc));
        }
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255,240,210,0.75)';
        ctx.lineWidth = 6;
        ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
        ctx.beginPath();
        let started = false;
        pts2.forEach((q, i) => {
          if (q.pc < 0.5) return;
          const y = q.y + q.wig2;
          if (!started) { ctx.moveTo(q.x, y); started = true; } else ctx.lineTo(q.x, y);
        });
        ctx.stroke();
        ctx.restore();
        pts.forEach(([x, y], i) => L.bead(g, x, y, 12.5, MONO[(i + 1) % 5], 1));
        pts2.forEach((q, i) => L.bead(g, q.x, q.y + q.wig2, 12.5, MONO[(i + 1) % 5], q.pc));
        // lipid heads converge into a ring
        const pl = g.p(t, 4.2, 7.0, 'linear');
        lipids(g, S, CX, CY, 175, T, pl, 1 - g.p(t, 7.0, 8.4));
        bubbleSkin(g, CX, CY, 175, T, g.p(t, 6.6, 8.4, 'outCubic'), 1);
        // the first cell glows (soft, in the dark)
        const glowK = g.p(t, 8.7, 11, 'outCubic');
        if (glowK > 0) {
          g.fx.glow(CX, CY, 330, '#46e0d0', (0.28 + 0.07 * Math.sin(T * 2)) * glowK);
          g.fx.glow(CX, CY, 150, '#c8fff6', 0.18 * glowK);
          for (let i = 0; i < 5; i++) {
            const a = T * 0.7 + i * 1.26, rr = 205 + 10 * Math.sin(T * 1.2 + i);
            L.star4(g, CX + Math.cos(a) * rr, CY + Math.sin(a) * rr, 16 + 6 * Math.sin(T * 3 + i), 0.55 * glowK, a);
          }
        }
        ctx.restore();
      }, { rim: '#ffb347' });
      L.wash(g, '#000308', 0.0);
      g.text.era('Tế bào đầu tiên', g.p(t, 0.3, 1.3) * (1 - g.p(t, 12.5, 13.5)), { sub: 'có thể đã ra đời như thế này' });
      L.chip(g, 'Chuỗi biết tự sao chép chính mình', RIGHT, 360, { icon: '🧬', alpha: g.p(t, 1.0, 2.0) * (1 - g.p(t, 4.6, 5.4)), border: '#ffd45a', size: 30 });
      L.chip(g, 'Màng mỏng như bong bóng xà phòng', RIGHT, 360, { icon: '🫧', alpha: g.p(t, 5.0, 6.0) * (1 - g.p(t, 8.6, 9.2)), border: '#9fe0ff', size: 30 });
      L.chip(g, 'Tế bào đầu tiên (có thể)', RIGHT, 360, { icon: '✨', alpha: g.p(t, 9.2, 10.4), border: '#8ff3ea', size: 32 });
      return;
    }

    // ---- b4: invisibly small, then dividing ----
    {
      // lens shrinks into a speck (0.3..2.4), eye icon, then a magnifier lens opens (4.6..)
      const shrink = g.p(t, 0.3, 2.4, 'inOutCubic');
      const regrow = g.p(t, 4.6, 5.9, 'outCubic');
      // full-frame microscope darkness
      ctx.fillStyle = '#021218';
      ctx.fillRect(-300, -300, W + 600, H + 600);
      L.haze(g, T, { count: 12, color: '#1f8f9a', alpha: 0.09, size: [140, 340], seed: 'b4hz' });
      if (shrink < 1 && regrow === 0) {
        const R = L.lerpN(LR, 9, shrink);
        L.microscope(g, CX, CY, R, () => {
          ctx.save();
          const s = R / LR;
          ctx.translate(CX, CY); ctx.scale(s, s); ctx.translate(-CX, -CY);
          poreBackdrop(g, CX, CY, LR, T, { warm: 0.4 });
          bubbleSkin(g, CX, CY, 175, T, 1, 1);
          g.fx.glow(CX, CY, 330, '#46e0d0', 0.3);
          ctx.restore();
        }, { rim: '#9fe8ff' });
      }
      if (shrink >= 1 && regrow < 1) {
        // the speck + the eye that cannot see it
        g.fx.glow(CX, CY, 34, '#8ff3ea', 0.6 + 0.2 * Math.sin(T * 3));
        ctx.fillStyle = '#d8fffa';
        ctx.beginPath(); ctx.arc(CX, CY, 4.2, 0, TAU); ctx.fill();
      }
      if (regrow > 0) {
        const R = L.lerpN(14, 330, regrow);
        L.microscope(g, CX, CY, R, () => {
          const bgG = ctx.createRadialGradient(CX, CY, 10, CX, CY, R);
          bgG.addColorStop(0, '#0e5560'); bgG.addColorStop(1, '#04252f');
          ctx.fillStyle = bgG;
          ctx.fillRect(CX - R, CY - R, R * 2, R * 2);
          L.haze(g, T, { count: 6, color: '#2fb0b0', alpha: 0.1, size: [60, 140], seed: 'b4lens', y0: CY - 300, y1: CY + 300 });
          const sc = 1.22;
          if (t < SPLIT_T[0]) {
            L.cell(g, CX, CY, 118 * 1.22 * (0.4 + 0.6 * regrow), { t: T, seed: 3, glow: 0.8 });
          } else {
            dividingCells(g, S, t, T, CX, CY, sc, 1);
          }
        }, { rim: '#9fe8ff' });
      }
      // eye cannot see
      const eyeA = g.p(t, 2.6, 3.4) * (1 - g.p(t, 4.6, 5.3));
      if (eyeA > 0) {
        L.eyeIcon(g, CX - 150, CY - 90, 70, { alpha: eyeA, slash: true });
        L.chip(g, 'Mắt em không nhìn thấy được', RIGHT, 360, { icon: '👀', alpha: eyeA, border: '#ffb3d1', size: 30 });
      }
      L.chip(g, 'Phải dùng kính hiển vi mới thấy', RIGHT, 360, { alpha: g.p(t, 4.8, 5.8) * (1 - g.p(t, 5.8, 6.4)), border: '#9fe0ff', size: 30 });

      // doubling counter
      const counts = [1, 2, 4, 8, 16];
      const reached = SPLIT_T.filter((s) => t >= s + 0.9).length;
      const ca = g.p(t, 5.8, 6.6);
      if (ca > 0) {
        ctx.save();
        ctx.globalAlpha = ca;
        L.plate(g, RIGHT - 270, 300, 540, 120, { border: '#8ff3ea' });
        ctx.restore();
        counts.forEach((c, i) => {
          const x = RIGHT - 215 + i * 108;
          const lit = i <= reached;
          ctx.save();
          ctx.globalAlpha = ca * (lit ? 1 : 0.35);
          ctx.font = `800 ${lit ? 50 : 40}px ${L.FONT}`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = lit ? '#eafffb' : '#7fb8b8';
          ctx.fillText(String(c), x, 360);
          if (i < 4) { ctx.font = `700 34px ${L.FONT}`; ctx.fillStyle = '#6ae0c8'; ctx.fillText('›', x + 54, 358); }
          ctx.restore();
        });
        L.chip(g, 'Mỗi tế bào tách làm đôi', RIGHT, 470, { alpha: ca * (1 - g.p(t, 10.0, 10.8)), border: '#8ff3ea', size: 30 });
      }
      // wow + mystery
      const wow = g.p(t, 10.2, 10.6) * (1 - g.p(t, 11.4, 11.8));
      if (wow > 0) {
        L.star4(g, CX, CY - 120, 80 * wow + 20, wow, T * 1.2, '#fff2b8');
        L.chip(g, 'Em có biết không?', RIGHT, 470, { icon: '⭐', alpha: wow, border: '#ffe08a', size: 34 });
      }
      const qa = g.p(t, 11.6, 13.0);
      if (qa > 0) {
        [[-190, -170, 70], [-60, -250, 90], [90, -200, 64], [210, -140, 80], [-250, 40, 60], [250, 60, 66]].forEach(([dx, dy, s], i) => {
          L.question(g, CX + dx, CY + dy - 6 * Math.sin(T + i), s, qa * (0.65 + 0.3 * Math.sin(T * 1.3 + i)), T + i);
        });
        L.chip(g, 'Sự sống bắt đầu thế nào?', RIGHT, 470, { alpha: qa, border: '#ffe08a', size: 32 });
        L.chip(g, 'Chưa ai biết chắc!', RIGHT, 550, { alpha: g.p(t, 13.4, 14.4), border: '#ffe08a', size: 32 });
      }
      // scientists keep searching: magnifier sweeps over the cluster
      const mg = g.p(t, 16.4, 17.4, 'outCubic');
      if (mg > 0) {
        const sweep = Math.sin(T * 0.9) * 120;
        const mx = CX + sweep + (1 - mg) * 500, my = CY + 30 + 20 * Math.sin(T * 1.3);
        ctx.save();
        ctx.globalAlpha = mg;
        ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 12; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(mx, my, 92, 0, TAU); ctx.stroke();
        ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 22;
        ctx.beginPath(); ctx.moveTo(mx + 66, my + 66); ctx.lineTo(mx + 150, my + 150); ctx.stroke();
        ctx.fillStyle = 'rgba(180,255,250,0.14)';
        ctx.beginPath(); ctx.arc(mx, my, 90, 0, TAU); ctx.fill();
        ctx.restore();
        L.chip(g, 'Họ vẫn đang tìm câu trả lời!', RIGHT, 640, { icon: '🔍', alpha: g.p(t, 16.8, 17.8), border: '#ffd98a', size: 32 });
        L.star4(g, mx - 40, my - 40, 26, 0.7 * mg, T * 2, '#ffffff');
      }
      g.text.era(t < 5 ? 'Tế bào đầu tiên' : 'Tế bào phân chia', g.p(t, 0.3, 1.3) * (1 - g.p(t, 4.2, 4.8)) + g.p(t, 5.9, 6.8) * (1 - g.p(t, 12.0, 13.0)), { sub: t < 5 ? 'bé xíu như hạt bụi' : 'tách đôi, rồi lại tách đôi' });
    }
  },
};
