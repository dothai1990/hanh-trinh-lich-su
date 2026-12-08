/**
 * scenes/c02/s05.js — "Mưa thành đại dương" (c02s05).
 *
 * Role:      scene module (spec §3.1). b1 steam rises from the cooling crust and gathers into thick dark
 *            clouds that hide the sky and the Sun · b2 endless rain with thunder + lightning, ripples,
 *            "thousands of years" counter · b3 rain runs into the low places: streams, rising water in
 *            three basins = the first oceans; icy comets streak in with splashes (part of the water may
 *            come from space) · b4 the real Earth photo from space (c01/earth): 71 % donut, only Earth
 *            has liquid-water oceans (lined-up planets), a magnifier teases the first life -> chapter 3.
 * Inputs:    render(g, b, t, S) per spec §3.1 (b = -1 intro; t may exceed duration — phases clamp, rain /
 *            lightning (cycle) / ripples / cloud drift loops keep running). Needs c01/earth, c02/moon,
 *            c02/mars, c02/jupiter, c02/saturn.
 * Outputs:   draws one 1920×1080 frame on g.ctx.
 * Invariants: pure/deterministic; terrain is one analytic function terrainY(x) (baked once into a layer;
 *            water polygons are rebuilt per frame between the water level and that function); lightning
 *            bolts are pre-generated polylines in init; particle budget ≈ 700/frame (thinned on low).
 * Failure:   none expected; `?check=c02s05` must pass with no warnings.
 */
import { TAU, soft, glowAt, withDrift, backdrop, arrow, card, chip, photoPlanet, drawnPlanet, plume, meteor, sky } from './_lib.js';

const D = [14, 13, 14, 21];
const ERA = 'Khoảng 4 tỷ năm trước';
const MOON = { x: 460, y: 300, r: 175 };
const SUNP = { x: 1480, y: 230, r: 70 };

const dip = (x, c, w, d) => d * Math.exp(-(((x - c) / w) ** 2));
/** Ground height (screen y) at x: hills near y~660 with three shallow basins (floors y~850-880). The final ocean level (760)
 *  floods them, so the whole ocean sits ABOVE the subtitle band (y > ~886 is hidden by subtitles). */
function terrainY(x) {
  return 650 + 30 * Math.sin(x * 0.004 + 1) + 18 * Math.sin(x * 0.011) + 13 * Math.sin(x * 0.031) + 8 * Math.sin(x * 0.067 + 2) + dip(x, 340, 190, 190) + dip(x, 980, 270, 240) + dip(x, 1600, 220, 210);
}
const WATER0 = 890, WATER1 = 760, WATER_B1 = 850;

/** Water level (screen y) in the three phases of the scene. */
function levelAt(b, t) {
  if (b <= 1) return WATER0 - (WATER0 - WATER_B1) * (b === 1 ? g_p(t, 4, 13) : 0);
  return WATER_B1 - (WATER_B1 - WATER1) * g_p(t, 0.6, 10, 'inOutSine');
}
// small local copy of the engine's eased progress (levelAt needs no g)
function g_p(t, t0, t1, e) {
  const x = Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
  return e === 'inOutSine' ? -(Math.cos(Math.PI * x) - 1) / 2 : x;
}

function build(S, g) {
  const r = g.rng('c02s05');
  // lightning bolts (polylines from the cloud base to the ground)
  S.bolts = Array.from({ length: 8 }, (_, i) => {
    const x0 = 260 + r() * 1400;
    const yb = 150 + r() * 60;
    const yg = terrainY(x0) - 6;
    const pts = [[x0, yb]];
    let x = x0, y = yb;
    const n = 14;
    for (let k = 1; k <= n; k++) { x += (r() - 0.5) * 120; y = yb + (yg - yb) * (k / n); pts.push([x, y]); }
    const branches = [];
    for (let k = 0; k < 3; k++) {
      const s = 3 + Math.floor(r() * 7);
      let bx = pts[s][0], by = pts[s][1];
      const dir = r() < 0.5 ? -1 : 1;
      const br = [[bx, by]];
      for (let q = 0; q < 5; q++) { bx += dir * (30 + r() * 50); by += 40 + r() * 50; br.push([bx, by]); }
      branches.push(br);
    }
    return { pts, branches, x: x0, yg };
  });
  S.rip = Array.from({ length: 70 }, () => ({ x: 120 + r() * 1700, y: 770 + r() * 110, per: 1.2 + r() * 1.4, ph: r() * 3, s: 14 + r() * 26 }));
  S.steam = [[210, 'a'], [520, 'b'], [840, 'c'], [1180, 'd'], [1500, 'e'], [1800, 'f']];
  S.comets = [
    { t0: 6.2, sx: 1500, tx: 1010, seed: 1 }, { t0: 8.0, sx: 600, tx: 1180, seed: 2 },
    { t0: 9.8, sx: 1900, tx: 1620, seed: 3 }, { t0: 11.5, sx: 300, tx: 380, seed: 4 },
  ];
  S.cracks = Array.from({ length: 24 }, () => {
    let x = r() * 1920;
    const pts = [[x, terrainY(x) + 6 + r() * 70]];
    for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 120; pts.push([x, terrainY(x) + 8 + r() * 90]); }
    return pts;
  });
  S.spec = Array.from({ length: 36 }, () => ({ a: r() * TAU, d: Math.sqrt(r()), ph: r() * TAU, f: 1 + r() * 2 }));
}

// ---------------------------------------------------------------------------------------------------------
// baked scenery
// ---------------------------------------------------------------------------------------------------------
function ridgeLayer(g) {
  return g.layer('c02s05:ridge', 1920, 800, (c) => {
    const r = g.rng('c02s05:ridge');
    c.translate(0, -300);
    // far dim volcano chain + the distant plain below it (seen through the valleys)
    const gr = c.createLinearGradient(0, 560, 0, 1100);
    gr.addColorStop(0, '#2a2024'); gr.addColorStop(0.35, '#1e1618'); gr.addColorStop(1, '#120c0d');
    c.fillStyle = gr;
    c.beginPath(); c.moveTo(0, 1100);
    c.lineTo(0, 760);
    let x = 0;
    while (x <= 1920) {
      const peak = 560 + r() * 90, w = 160 + r() * 140;
      c.lineTo(x + w * 0.35, peak + 20); c.lineTo(x + w * 0.5, peak); c.lineTo(x + w * 0.65, peak + 22);
      x += w;
    }
    c.lineTo(1920, 760); c.lineTo(1920, 1100); c.closePath(); c.fill();
  });
}

function terrainLayer(g) {
  return g.layer('c02s05:terrain', 1920, 520, (c) => {
    const r = g.rng('c02s05:terrain');
    c.translate(0, -560);
    const gr = c.createLinearGradient(0, 640, 0, 1080);
    gr.addColorStop(0, '#3a2c28'); gr.addColorStop(0.5, '#241a18'); gr.addColorStop(1, '#120c0b');
    c.fillStyle = gr;
    c.beginPath(); c.moveTo(0, 1120);
    for (let x = 0; x <= 1920; x += 8) c.lineTo(x, terrainY(x));
    c.lineTo(1920, 1120); c.closePath(); c.fill();
    // strata and boulders
    c.strokeStyle = 'rgba(70,52,46,0.5)'; c.lineWidth = 3;
    for (let k = 0; k < 7; k++) {
      c.beginPath();
      for (let x = 0; x <= 1920; x += 16) { const y = terrainY(x) + 36 + k * 44 + 8 * Math.sin(x * 0.01 + k); if (x === 0) c.moveTo(x, y); else c.lineTo(x, y); }
      c.stroke();
    }
    for (let i = 0; i < 90; i++) {
      const x = r() * 1920, y = terrainY(x) + 6 + r() * 120;
      c.fillStyle = `rgba(${60 + (r() * 40) | 0},${44 + (r() * 24) | 0},${38 + (r() * 20) | 0},0.55)`;
      c.beginPath(); c.ellipse(x, y, 8 + r() * 26, 4 + r() * 10, 0, 0, TAU); c.fill();
    }
    // lit rim
    c.strokeStyle = 'rgba(120,96,88,0.5)'; c.lineWidth = 3;
    c.beginPath();
    for (let x = 0; x <= 1920; x += 8) { const y = terrainY(x); if (x === 0) c.moveTo(x, y); else c.lineTo(x, y); }
    c.stroke();
  });
}

function skyAndClouds(g, S, t, o) {
  const { cover = 0, storm = 0, sunA = 1, moonA = 1, flash = 0 } = o;
  const ctx = g.ctx;
  sky(g, [[0, g.mix('#2a1a1c', '#080a12', storm)], [0.55, g.mix('#4a2a28', '#1a202c', storm)], [1, g.mix('#a85a3a', '#3a3c48', storm)]], 760);
  // dim Sun and huge Moon (hidden by the clouds)
  if (sunA > 0) {
    glowAt(g, SUNP.x, SUNP.y, 320, '#ff9a5a', 0.4 * sunA);
    ctx.save(); ctx.globalAlpha = 0.9 * sunA; const sg = ctx.createRadialGradient(SUNP.x, SUNP.y, 0, SUNP.x, SUNP.y, SUNP.r); sg.addColorStop(0, '#fff0c8'); sg.addColorStop(1, '#ff8a3a'); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(SUNP.x, SUNP.y, SUNP.r, 0, TAU); ctx.fill(); ctx.restore();
  }
  if (moonA > 0) photoPlanet(g, 'moon', MOON.x, MOON.y, MOON.r, { alpha: 0.9 * moonA, light: [0.5, 0.6], shade: 0.65 });
  // cloud banks
  if (cover > 0) {
    const neb = g.fx.nebula('c02s05-cloud', { w: 1024, h: 640, colors: ['#080a10', '#343b50', '#8a94ae'], density: 0.72, scale: 1.1 });
    const neb2 = g.fx.nebula('c02s05-cloud2', { w: 1024, h: 640, colors: ['#05060a', '#262b3a', '#566078'], density: 0.78, scale: 0.8 });
    const dy = -260 * (1 - cover);
    ctx.save();
    ctx.globalAlpha = Math.min(1, cover * 1.15);
    ctx.drawImage(neb2, -300 - (t * 6) % 420 + 200, -140 + dy, 2800, 1000);
    ctx.globalAlpha = Math.min(1, cover * 0.95);
    ctx.drawImage(neb, -260 + ((t * 11) % 600) - 300, -220 + dy, 2800, 1000);
    // solid dark ceiling so the sky is fully covered at cover = 1
    const cg = ctx.createLinearGradient(0, 0, 0, 640);
    cg.addColorStop(0, `rgba(8,10,16,${0.7 * cover})`); cg.addColorStop(0.7, `rgba(18,22,32,${0.35 * cover})`); cg.addColorStop(1, 'rgba(24,28,38,0)');
    ctx.globalAlpha = 1; ctx.fillStyle = cg; ctx.fillRect(-300, -300, 2520, 1000);
    ctx.restore();
  }
  if (flash > 0) glowAt(g, 960, 120, 1200, '#bcd0ff', 0.5 * flash);
}

function bolt(g, S, i, u, a) {
  if (u < 0 || u > 0.8) return;
  const bl = S.bolts[i % S.bolts.length];
  const f = (Math.exp(-u * 8) + (u > 0.13 && u < 0.4 ? 0.55 * Math.exp(-(u - 0.13) * 12) : 0)) * a;
  if (f < 0.03) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const path = (pts) => { ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
  for (const [w, col, al] of [[22, '#7a9cff', 0.2], [9, '#bcd0ff', 0.5], [3.5, '#ffffff', 1]]) {
    ctx.lineWidth = w; ctx.strokeStyle = col; ctx.globalAlpha = Math.min(1, f * al);
    path(bl.pts);
    ctx.lineWidth = w * 0.55;
    for (const br of bl.branches) path(br);
  }
  ctx.restore();
  glowAt(g, bl.x, bl.yg, 220, '#bcd0ff', 0.7 * f);
}

const STRIKES = [[2.4, 0], [4.7, 3], [5.0, 3], [7.9, 5], [10.8, 1], [12.5, 6]];
const CYC = 13.5;

/** Lightning intensity (0..1) at beat time t for the global flash. */
function strikeAt(t, list, cyc) {
  const tt = ((t % cyc) + cyc) % cyc;
  let best = null;
  for (const [t0, i] of list) {
    const u = tt - t0;
    if (u >= 0 && u < 0.8 && (!best || u < best.u)) best = { u, i };
  }
  return best;
}

function rain(g, t, k, wind = -140) {
  if (k <= 0) return;
  const th = g.quality < 0.6 ? 0.7 : 1;
  g.fx.fall({ seed: 'c02s05-r1', count: Math.round(240 * th), t, kind: 'rain', alpha: 0.55 * k, wind });
  g.fx.fall({ seed: 'c02s05-r2', count: Math.round(160 * th), t: t * 1.15, kind: 'rain', alpha: 0.4 * k, wind: wind * 1.2 });
  g.fx.fall({ seed: 'c02s05-r3', count: Math.round(90 * th), t: t * 0.9, kind: 'rain', alpha: 0.65 * k, wind: wind * 0.8 });
}

function ripples(g, S, t, a, yMin = 0) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.strokeStyle = '#cfe4ff';
  for (const q of S.rip) {
    if (q.y < yMin || q.y > terrainY(q.x) - 6) continue;  // only where there is water (between the level and the ground)
    const u = (((t + q.ph) % q.per) + q.per) % q.per / q.per;
    ctx.globalAlpha = a * (1 - u) * 0.7;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(q.x, q.y, q.s * u + 2, (q.s * u + 2) * 0.26, 0, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

/** Water polygons: between level L and the ground, wherever the ground is lower than L. */
function water(g, t, L, rainA) {
  if (L >= 1070) return;
  const ctx = g.ctx;
  ctx.save();
  const gr = ctx.createLinearGradient(0, L, 0, 1080);
  gr.addColorStop(0, '#3a86c4'); gr.addColorStop(0.5, '#1c5a96'); gr.addColorStop(1, '#0a2a52');
  ctx.fillStyle = gr;
  let x = 0;
  while (x <= 1920) {
    if (terrainY(x) <= L) { x += 8; continue; }
    const xa = x;
    while (x <= 1920 && terrainY(x) > L) x += 8;
    const xb = x;
    ctx.beginPath();
    ctx.moveTo(xa, L);
    ctx.lineTo(xb, L);
    for (let xx = xb; xx >= xa; xx -= 8) ctx.lineTo(xx, Math.max(L, terrainY(xx)));
    ctx.closePath();
    ctx.fill();
    // shimmering surface lines + a bright shore line
    ctx.save();
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 9; k++) {
      const y = L + 6 + k * 9 + 3 * Math.sin(t * 1.3 + k * 1.7 + xa * 0.01);
      ctx.globalAlpha = 0.16 * (1 - k / 10);
      ctx.fillStyle = '#bfe0ff';
      ctx.fillRect(xa + ((t * 14 + k * 61) % (xb - xa)), y, 40 + 30 * (k % 3), 3);
    }
    ctx.globalAlpha = 0.5; ctx.fillStyle = '#9fd0ff'; ctx.fillRect(xa, L - 2, xb - xa, 3);
    ctx.restore();
  }
  ctx.restore();
}

function streams(g, t, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.strokeStyle = '#8ac8ff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.setLineDash([14, 16]); ctx.lineDashOffset = -t * 60;
  ctx.globalCompositeOperation = 'lighter';
  for (const [xa, xb] of [[60, 300], [560, 400], [700, 840], [1260, 1120], [1400, 1560], [1860, 1680]]) {
    ctx.globalAlpha = 0.65 * a;
    ctx.beginPath();
    const n = 16;
    for (let k = 0; k <= n; k++) { const x = xa + (xb - xa) * (k / n); const y = terrainY(x) - 3; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
  }
  ctx.restore();
}

function landscape(g, S, t, o) {
  const ctx = g.ctx;
  const { L = 1070, crack = 0, steamA = 0, rainK = 0, ripA = 0, streamA = 0, hazeA = 0.35 } = o;
  ctx.drawImage(ridgeLayer(g), 0, 300);
  // mist at the foot of the far hills
  ctx.save(); const mg = ctx.createLinearGradient(0, 560, 0, 760); mg.addColorStop(0, 'rgba(120,110,120,0)'); mg.addColorStop(0.55, `rgba(120,110,120,${hazeA})`); mg.addColorStop(1, 'rgba(120,110,120,0)'); ctx.fillStyle = mg; ctx.fillRect(-300, 560, 2520, 220); ctx.restore();
  ctx.drawImage(terrainLayer(g), 0, 560);
  // faint glowing cracks (the last warmth)
  if (crack > 0.02) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ff7a30'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    for (const pts of S.cracks) { ctx.globalAlpha = crack * (0.5 + 0.3 * Math.sin(t * 1.5 + pts[0][0])); ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
    ctx.restore();
  }
  water(g, t, L, rainK);
  streams(g, t, streamA);
  if (steamA > 0) S.steam.forEach(([x, id], i) => plume(g, x, terrainY(x) + 10, t, 's5' + id, { h: 620, a: steamA, wind: 40, steam: 1, n: g.quality < 0.6 ? 9 : 16 }));
  ripples(g, S, t, ripA, L);
}

function comet(g, S, c, t, L) {
  const dur = 1.3;
  const u0 = t - c.t0;
  const ty = Math.max(L, terrainY(c.tx)) - 4;
  if (u0 >= 0 && u0 < dur) meteor(g, c.sx - 800, -120, c.tx, ty, u0 / dur, { size: 14, color: '#d8f0ff', tail: 0.3, tint: [140, 200, 255] });
  const u = u0 - dur;
  if (u < 0 || u > 2.5) return;
  glowAt(g, c.tx, ty - 30, 160 + 140 * g.p(u, 0, 0.4, 'outCubic'), '#e8f6ff', 0.8 * (1 - g.p(u, 0, 1)));
  const ctx = g.ctx;
  const ring = g.p(u, 0, 1.8, 'outCubic');
  ctx.save(); ctx.translate(c.tx, ty); ctx.scale(1, 0.26); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - ring) * 0.85; ctx.strokeStyle = '#d8f0ff'; ctx.lineWidth = 8 * (1 + ring);
  ctx.beginPath(); ctx.arc(0, 0, 40 + 260 * ring, 0, TAU); ctx.stroke(); ctx.restore();
  g.fx.particles({ seed: 'c02s05-cs' + c.seed, count: 40, t: u, origin: { x: c.tx, y: ty }, speed: [120, 600], angle: [-Math.PI * 0.9, -Math.PI * 0.1], life: [0.8, 1.8], size: [2, 6], colors: ['#ffffff', '#bfe4ff', '#8ac8ff'], gravity: 800, shape: 'glow', alpha: 0.95 });
}

function donut(g, x, y, R, p) {
  const ctx = g.ctx;
  ctx.save();
  ctx.lineWidth = 62;
  ctx.lineCap = 'butt';
  const a0 = -Math.PI / 2;
  ctx.strokeStyle = '#6a5a3a'; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#2f8aff'; ctx.beginPath(); ctx.arc(x, y, R, a0, a0 + TAU * 0.71 * p); ctx.stroke();
  ctx.restore();
}

function lens(g, S, x, y, r, a, t) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, '#0a4a8a'); gr.addColorStop(1, '#04203e');
  ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalCompositeOperation = 'lighter';
  for (const q of S.spec) {
    const px = x + Math.cos(q.a + t * 0.1) * q.d * r * 0.85, py = y + Math.sin(q.a * 1.3 + t * 0.12) * q.d * r * 0.85;
    const tw = 0.4 + 0.6 * Math.max(0, Math.sin(t * q.f + q.ph));
    ctx.globalAlpha = a * tw;
    ctx.drawImage(soft(g, '#a8ffd8'), px - 9, py - 9, 18, 18);
  }
  ctx.restore();
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#fff2d8'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + r * 0.72, y + r * 0.72); ctx.lineTo(x + r * 1.15, y + r * 1.15); ctx.stroke(); ctx.restore();
}

const ROW = [['mercury', 'd', 16], ['venus', 'd', 26], ['earth', 'p', 28], ['mars', 'p', 21], ['jupiter', 'p', 44], ['saturn', 'p', 38], ['uranus', 'd', 30], ['neptune', 'd', 29]];

export default {
  id: 'c02s05',
  images: { earth: 'c01/earth', moon: 'c02/moon', mars: 'c02/mars', jupiter: 'c02/jupiter', saturn: 'c02/saturn' },
  ambient: { name: 'wind', vol: 0.18 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: D[0], hint: 'Bấm để hơi nước bốc lên', hotspot: { x: 840, y: 740 },
      sfx: [{ at: 3.4, name: 'wind', opts: { dur: 7, vol: 0.3 } }, { at: 10.8, name: 'rumble', opts: { dur: 3, vol: 0.3 } }] },
    { id: 'b2', duration: D[1], hint: 'Bấm để mưa rơi!', hotspot: { x: 960, y: 500 },
      sfx: [{ at: 0.5, name: 'wind', opts: { dur: 12, vol: 0.35 } }, { at: 2.6, name: 'rumble', opts: { dur: 3, vol: 0.7 } }, { at: 4.9, name: 'rumble', opts: { dur: 3, vol: 0.7, pitch: 0.9 } }, { at: 8.1, name: 'rumble', opts: { dur: 3, vol: 0.6 } }, { at: 11.0, name: 'rumble', opts: { dur: 3, vol: 0.6, pitch: 1.1 } }] },
    { id: 'b3', duration: D[2], hint: 'Bấm để nước đầy các chỗ trũng', hotspot: { x: 1010, y: 800 },
      sfx: [{ at: 0.6, name: 'water', opts: { dur: 8, vol: 0.4 } }, { at: 7.2, name: 'splash', opts: { vol: 0.6 } }, { at: 9.0, name: 'splash', opts: { vol: 0.6, pitch: 0.9 } }, { at: 10.8, name: 'splash', opts: { vol: 0.6 } }, { at: 12.4, name: 'splash', opts: { vol: 0.6, pitch: 1.1 } }] },
    { id: 'b4', duration: D[3], hint: 'Bấm để bay ra ngoài vũ trụ', hotspot: { x: 1350, y: 430 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.4 } }, { at: 3.9, name: 'chime', opts: { vol: 0.5 } }, { at: 6.2, name: 'sparkle', opts: { vol: 0.4 } }, { at: 11.7, name: 'chime', opts: { vol: 0.4 } }, { at: 17.4, name: 'sparkle', opts: { vol: 0.6 } }] },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    const ctx = g.ctx;

    // ====================== intro + b1: steam gathers into dark clouds ======================
    if (b <= 0) {
      const tt = b < 0 ? t + 3 : t;
      const cover = b < 0 ? 0.05 : g.p(t, 4.5, 10.5, 'inOutSine');
      const steamA = b < 0 ? 0.5 : g.p(t, 2.6, 5);
      const crack = 0.8 * (1 - g.p(tt, 0, 8));
      withDrift(g, g.time, 'c02s05-a', 0.012, () => {
        skyAndClouds(g, S, tt, { cover, storm: g.p(t, 5, 11), sunA: 1 - g.p(t, 8.5, 11), moonA: 1 - g.p(t, 6, 9.5) });
        landscape(g, S, tt, { crack, steamA, hazeA: 0.3 });
      });
      if (b < 0) { g.text.era(ERA, g.p(t, 0.4, 1.6), { sub: 'Mưa thành đại dương' }); return; }
      g.text.era(ERA, g.p(t, 0, 0.8) * (1 - g.p(t, 5, 6)), { sub: 'Mưa thành đại dương' });
      g.text.label('Thời gian trôi đi... Trái Đất nguội dần', 960, 170, { size: 46, color: '#ffe9c4', alpha: g.p(t, 0.4, 1.4) * (1 - g.p(t, 3.0, 3.6)), box: true });
      g.text.label('Hơi nước bốc lên cao', 960, 170, { size: 50, color: '#fff2d8', alpha: g.p(t, 3.5, 4.4) * (1 - g.p(t, 5.0, 5.5)), box: true });
      g.text.label('Gặp lạnh, hơi nước tụ lại thành mây', 960, 170, { size: 46, color: '#e8f0ff', alpha: g.p(t, 5.6, 6.6) * (1 - g.p(t, 10.4, 11)), box: true });
      g.text.label('Mây dày đen kịt che kín bầu trời', 960, 250, { size: 42, color: '#cfd8ee', alpha: g.p(t, 7.6, 8.6) * (1 - g.p(t, 10.4, 11)) });
      g.text.label('Không còn thấy Mặt Trời nữa...', 960, 200, { size: 54, color: '#e0e6f6', alpha: g.p(t, 10.9, 11.9), box: true });
      return;
    }

    // ====================== b2: rain, thunder and lightning ======================
    if (b === 1) {
      const k = g.p(t, 0.4, 3, 'inOutSine');
      const st = strikeAt(t, STRIKES, CYC);
      const f = st ? Math.exp(-st.u * 7) : 0;
      withDrift(g, g.time, 'c02s05-b', 0.01, () => {
        skyAndClouds(g, S, t + 14, { cover: 1, storm: 1, sunA: 0, moonA: 0, flash: f });
        landscape(g, S, t + 14, { crack: 0, L: levelAt(1, t), ripA: k, rainK: k, steamA: 0.35 * (1 - k * 0.5), hazeA: 0.35 });
        if (st) bolt(g, S, st.i, st.u, 1);
        rain(g, t, k);
      });
      if (st) g.fx.flash(0.3 * Math.exp(-st.u * 9), '#cfe0ff');
      g.text.label('Rồi mưa bắt đầu rơi...', 960, 170, { size: 54, color: '#e8f0ff', alpha: g.p(t, 0.3, 1.2) * (1 - g.p(t, 1.9, 2.5)), box: true });
      g.text.label('Mưa ào ào, sấm chớp ầm ầm!', 960, 170, { size: 52, color: '#fff6e0', alpha: g.p(t, 2.1, 3) * (1 - g.p(t, 5.6, 6.2)), box: true });
      // thousands of years counter (stepped)
      const ca = g.p(t, 5.6, 6.6) * (1 - g.p(t, 8.7, 9.2));
      if (ca > 0) {
        const yrs = Math.min(9, 1 + Math.floor((t - 5.6) / 0.7)) * 1000;
        g.text.label('Mưa kéo dài rất, rất lâu...', 960, 170, { size: 50, color: '#e8f0ff', alpha: ca, box: true });
        g.text.label(`${String(yrs).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} năm`, 960, 262, { size: 64, color: '#ffd24a', alpha: ca });
      }
      g.text.label('Một cơn mưa không bao giờ tạnh!', 960, 170, { size: 54, color: '#fff2d8', alpha: g.p(t, 9.1, 10.1), box: true });
      return;
    }

    // ====================== b3: the first oceans ======================
    if (b === 2) {
      const L = levelAt(2, t);
      const rk = 0.8 - 0.55 * g.p(t, 5, 12);
      const st = strikeAt(t, [[1.6, 6], [6.4, 7]], CYC);
      const f = st ? Math.exp(-st.u * 7) : 0;
      withDrift(g, g.time, 'c02s05-c', 0.01, () => {
        skyAndClouds(g, S, t + 27, { cover: 1, storm: 1 - 0.12 * g.p(t, 4, 12), sunA: 0, moonA: 0, flash: f });
        landscape(g, S, t + 27, { L, ripA: 0.0, rainK: rk, streamA: g.p(t, 0.2, 1.5) * (1 - g.p(t, 8, 11)), hazeA: 0.3 });
        if (st) bolt(g, S, st.i, st.u, 0.8);
        rain(g, t, rk);
        // ripples only on the water
        ctx.save();
        ctx.beginPath(); ctx.rect(0, L, 1920, 1080 - L); ctx.clip();
        ripples(g, S, t, 0.8 * (1 - g.p(t, 11, 13)) * g.p(t, 1, 2), L);
        ctx.restore();
        for (const c of S.comets) comet(g, S, c, t, L);
      });
      if (st) g.fx.flash(0.2 * Math.exp(-st.u * 9), '#cfe0ff');
      g.text.label('Nước mưa chảy xuống những chỗ trũng', 960, 170, { size: 50, color: '#e8f4ff', alpha: g.p(t, 0.3, 1.2) * (1 - g.p(t, 4.6, 5.3)), box: true });
      g.text.label('Những đại dương đầu tiên!', 1010, 650, { size: 56, color: '#cfe8ff', alpha: g.p(t, 3.8, 4.8) * (1 - g.p(t, 5.6, 6.2)), box: true });
      g.text.label('Một phần nước còn đến từ vũ trụ', 960, 170, { size: 50, color: '#fff2d8', alpha: g.p(t, 5.7, 6.6) * (1 - g.p(t, 9.3, 9.9)), box: true });
      g.text.label('Thiên thạch và sao chổi chứa băng', 960, 170, { size: 50, color: '#d8f0ff', alpha: g.p(t, 9.6, 10.6), box: true });
      return;
    }

    // ====================== b4: the blue planet ======================
    {
      const ep = g.p(t, 0.3, 3.4, 'outCubic');
      const EX = 1350, EY = 440, ER = 270;
      withDrift(g, g.time, 'c02s05-d', 0.012, () => {
        backdrop(g, g.time, {
          seed: 'c02s05-sp', c0: '#02030a', c1: '#060a1c', stars: 650, drift: { x: -4, y: 1 },
          neb: [{ seed: 'c02s05-n', colors: ['#02030a', '#0a1a3a', '#1a3a7a'], a: 0.3, density: 0.55, spin: 0.003, x: 1100, y: 480, dw: 3000, dh: 1800 }],
        });
        // Earth (real photo) with an atmosphere glow
        const r = ER * (0.8 + 0.2 * ep);
        glowAt(g, EX, EY, r * 1.55, '#4a8aff', 0.35 * ep);
        ctx.save(); ctx.globalAlpha = ep;
        photoPlanet(g, 'earth', EX, EY, r, { alpha: 1, light: [-0.7, -0.25], shade: 0.35, atmo: '#6ab0ff', rot: 0.012 * g.time });
        ctx.restore();
        // magnifier on the ocean: the first life is coming
        lens(g, S, EX + 40, EY + 40, 100, g.p(t, 17.4, 18.6), g.time);
      });
      g.text.label('Hành tinh xanh thẳm!', EX, 110, { size: 60, color: '#d8ecff', alpha: g.p(t, 3.9, 4.9) * (1 - g.p(t, 9.6, 10.3)), box: true });
      // 71 % donut
      const dp = g.p(t, 6.0, 9.4, 'inOutCubic');
      if (dp > 0) {
        const da = Math.min(1, dp * 3);
        ctx.save(); ctx.globalAlpha = da; donut(g, 480, 380, 150, dp); ctx.restore();
        g.text.label('71%', 480, 370, { size: 84, color: '#e8f4ff', alpha: da });
        g.text.label('là đại dương', 480, 440, { size: 36, color: '#9fd0ff', alpha: da });
        chip(g, 'Đại dương', 330, 590, { alpha: g.p(t, 8.0, 9.0), border: '#2f8aff', size: 30 });
        chip(g, 'Đất liền 29%', 580, 590, { alpha: g.p(t, 8.4, 9.4), border: '#9a7a4a', size: 30 });
      }
      // only Earth has liquid-water oceans (lined-up planets)
      const ra = g.p(t, 11.7, 12.9);
      if (ra > 0) {
        const x0 = 300, dx = 170, y0 = 835;
        ROW.forEach(([key, kind, r], i) => {
          const x = x0 + i * dx;
          const isE = key === 'earth';
          const a = ra * (isE ? 1 : 0.5);
          if (kind === 'd') drawnPlanet(g, key, x, y0, r, { alpha: a });
          else if (key === 'earth') photoPlanet(g, 'earth', x, y0, r, { alpha: a, light: [-0.8, -0.2], shade: 0.4 });
          else if (key === 'saturn') {
            const im = g.img('saturn'); const h = r * 2, w = h * (im.width / im.height);
            ctx.save(); ctx.globalAlpha = a; ctx.drawImage(im, x - w / 2, y0 - h / 2, w, h); ctx.restore();
          } else photoPlanet(g, key, x, y0, r, { alpha: a, light: [-0.8, -0.2], shade: 0.5 });
        });
        const pe = g.p(t, 13.8, 14.8);
        if (pe > 0) {
          const ex = x0 + 2 * dx;
          const pulse = 0.5 + 0.5 * Math.sin(g.time * 4);
          ctx.save(); ctx.globalAlpha = pe * (0.6 + 0.4 * pulse); ctx.strokeStyle = '#4aa0ff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(ex, y0, 44 + 4 * pulse, 0, TAU); ctx.stroke(); ctx.restore();
          arrow(g, ex, y0 - 62, ex, y0 - 48, { color: '#9fd0ff', alpha: pe, w: 4, head: 14 });
          g.text.label('Biển nước lỏng trên mặt: chỉ có ở Trái Đất!', ex + 330, y0 - 100, { size: 38, color: '#d8ecff', alpha: pe, box: true });
        }
      }
      g.text.label('Sự sống sắp bắt đầu!', 780, 100, { size: 64, color: '#b8ffe0', alpha: g.p(t, 17.4, 18.4), box: true });
      g.text.label('Tiếp theo: Sự sống đầu tiên →', 780, 182, { size: 40, color: '#ffe9c4', alpha: g.p(t, 18.6, 19.8), box: true });
    }
  },
};
