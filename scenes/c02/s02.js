/**
 * scenes/c02/s02.js — "Các hành tinh ra đời" (c02s02).
 *
 * Role:      scene module (spec §3.1). b1 the young Sun and its dust disk, zoom into a speck: dust grains
 *            stick -> pebble -> boulder (stop-motion stepped) · b2 boulders collide and merge into planet
 *            embryos (flashes, gravity hints) · b3 the frost line: hot side = small rocky planets, cold
 *            side = gas/ice giants, ALMA HL Tauri photo inset · b4 family portrait of the 8 planets in
 *            order with number badges, Jupiter filled with ~1.300 tiny Earths, a teaser comet for Theia.
 * Inputs:    render(g, b, t, S) per spec §3.1 (b = -1 intro; t may exceed duration — growth phases clamp,
 *            orbits / sparkle / drift loops keep running). Needs c02/sun, c02/hl_tauri, c02/mars,
 *            c02/jupiter, c02/saturn and c01/earth (family portrait).
 * Outputs:   draws one 1920×1080 frame on g.ctx.
 * Invariants: pure/deterministic; all tables in init (g.rng); merge events of b2 are scheduled analytically
 *            (position / radius of every rock is a function of t only); sentence times follow the narration.
 * Failure:   none expected; `?check=c02s02` must pass with no warnings.
 */
import { TAU, soft, glowAt, withDrift, backdrop, chip, card, arrow, drawRock, embryo, sunDisc, drawnPlanet, photoPlanet } from './_lib.js';

const D = [15, 14, 16, 22];
const ERA = 'Hàng chục triệu năm sau';
const SUN = { x: -30, y: 540, r: 175 };
const HERO = { x: 960, y: 560 };
const LINE_X = 880;

// b2 sites (planet embryos) and their rocks
const SITES = [[520, 430], [900, 640], [1330, 430], [1560, 700]];

// b4 portrait
const PLANETS = [
  { n: 'Sao Thủy', s: 'Thủy', x: 250, r: 18, kind: 'draw', key: 'mercury', at: 5.6 },
  { n: 'Sao Kim', s: 'Kim', x: 380, r: 34, kind: 'draw', key: 'venus', at: 6.7 },
  { n: 'Trái Đất', s: 'Trái Đất', x: 520, r: 36, kind: 'photo', key: 'earth', at: 7.8 },
  { n: 'Sao Hỏa', s: 'Hỏa', x: 650, r: 26, kind: 'photo', key: 'mars', at: 8.9 },
  { n: 'Sao Mộc', s: 'Mộc', x: 880, r: 116, kind: 'photo', key: 'jupiter', at: 10.0 },
  { n: 'Sao Thổ', s: 'Thổ', x: 1280, r: 88, kind: 'saturn', key: 'saturn', at: 11.3 },
  { n: 'Sao Thiên Vương', s: 'Thiên Vương', x: 1585, r: 50, kind: 'draw', key: 'uranus', at: 12.4 },
  { n: 'Sao Hải Vương', s: 'Hải Vương', x: 1800, r: 48, kind: 'draw', key: 'neptune', at: 13.4 },
];
const PY = 520;

function build(S, g) {
  const r = g.rng('c02s02');
  // wide view: orbiting dust
  S.orb = Array.from({ length: 360 }, () => {
    const R = 260 + 1500 * Math.pow(r(), 1.3);
    return { R, th: r() * TAU, z: (r() - 0.5) * (30 + R * 0.05), s: 1.2 + r() * 2.4, br: 0.4 + 0.6 * r(), c: r() < 0.3 ? '#ffd9a0' : '#d8a070' };
  });
  // close view: drifting grains
  S.grains = Array.from({ length: 230 }, (_, i) => ({
    x: r() * 1920, y: 100 + r() * 800, s: 2.2 + r() * r() * 6 + r() * 1.5, c: ['#d8b890', '#a88a68', '#f0dcc0', '#7a6048'][i % 4],
    ax: 20 + r() * 50, ay: 14 + r() * 36, hz: 0.05 + r() * 0.12, ph: r() * TAU,
    // hero clump members glide to the centre at tm
    tm: 6.8 + r() * 3.0, hero: i < 12, ox: (r() - 0.5) * 46, oy: (r() - 0.5) * 46,
  }));
  S.sites = [{ x: HERO.x, y: HERO.y, dt: 0, seed: 1 }, { x: 430, y: 700, dt: 0.9, seed: 2 }, { x: 1510, y: 330, dt: 1.7, seed: 3 }, { x: 1650, y: 760, dt: 2.4, seed: 4 }];
  // b2 rocks: for every site a handful of rocks with a merge time
  S.rocks = [];
  SITES.forEach(([sx, sy], k) => {
    const n = k === 1 ? 5 : 4;
    for (let i = 0; i < n; i++) {
      const ang = r() * TAU, d = 230 + r() * 330;
      S.rocks.push({
        k, x0: Math.max(80, Math.min(1840, sx + Math.cos(ang) * d * 1.3)), y0: Math.max(150, Math.min(840, sy + Math.sin(ang) * d)),
        r: 24 + r() * 22, tm: 1.6 + (i + k * 0.4) * (8.6 / (n + 0.8)) + r() * 0.8, seed: Math.floor(r() * 99999), rot: r() * TAU, w: (r() - 0.5) * 0.5,
      });
    }
  });
  // b3
  S.ice = Array.from({ length: 70 }, () => ({ x: LINE_X + 40 + r() * 1000, y: 380 + r() * 360, s: 4 + r() * 8, ph: r() * TAU, f: 0.8 + r() * 1.8 }));
  S.heat = Array.from({ length: 60 }, () => ({ x: 120 + r() * (LINE_X - 150), y: 380 + r() * 360, ph: r() * TAU, f: 0.4 + r() * 0.8 }));
  // b4: jupiter filled with ~1300 earths (hex lattice)
  const jr = 116;
  const sp = Math.sqrt((Math.PI * jr * jr) / (0.866 * 1300));
  S.earths = [];
  for (let row = -Math.ceil(jr / (sp * 0.866)); row <= Math.ceil(jr / (sp * 0.866)); row++) {
    for (let col = -Math.ceil(jr / sp); col <= Math.ceil(jr / sp); col++) {
      const x = col * sp + (row & 1 ? sp / 2 : 0), y = row * sp * 0.866;
      if (Math.hypot(x, y) <= jr - sp * 0.4) S.earths.push([x, y]);
    }
  }
  S.earthR = sp * 0.46;
}

function warmBg(g, t) {
  backdrop(g, t, {
    seed: 'c02s02', c0: '#0a0504', c1: '#1c0e08', stars: 120, starA: 0.5, drift: { x: -3, y: 0.5 },
    neb: [{ seed: 'c02s02-a', colors: ['#080403', '#3a1c10', '#7a4020', '#c88040'], a: 0.5, density: 0.6, spin: 0.002, x: 960, y: 560, dw: 3000, dh: 1900 }],
  });
}

function spaceBg(g, t, a = 1) {
  backdrop(g, t, {
    seed: 'c02s02-s', c0: '#02030a', c1: '#06081a', stars: 520, starA: a, drift: { x: -4, y: 1 },
    neb: [{ seed: 'c02s02-b', colors: ['#02030a', '#14123a', '#2a2060', '#5a3a80'], a: 0.3 * a, density: 0.55, spin: 0.003, x: 1200, y: 480, dw: 3000, dh: 1800 }],
  });
}

function band(g) {
  return g.layer('c02s02:band', 1920, 360, (c) => {
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const th = 150 - i * 22;
      c.save();
      c.translate(960, 180);
      c.scale(1, th / 960);
      const gr = c.createRadialGradient(0, 0, 0, 0, 0, 960);
      gr.addColorStop(0, `rgba(220,150,80,${0.16})`);
      gr.addColorStop(0.6, 'rgba(180,110,60,0.07)');
      gr.addColorStop(1, 'rgba(160,90,40,0)');
      c.fillStyle = gr;
      c.beginPath(); c.arc(0, 0, 960, 0, TAU); c.fill();
      c.restore();
    }
    c.globalCompositeOperation = 'destination-in';
    const m = c.createLinearGradient(0, 0, 1920, 0);
    m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0.35)');
    c.fillStyle = m; c.fillRect(0, 0, 1920, 360);
  });
}

/** Wide view: the young Sun at the left edge and its orbiting dust disk seen nearly edge-on. */
function wideDisk(g, S, t, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(band(g), 0, 360);
  ctx.restore();
  sunDisc(g, SUN.x, SUN.y, SUN.r, t, { alpha: a, corona: 1 });
  const stride = g.quality < 0.6 ? 2 : 1;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < S.orb.length; i += stride) {
    const o = S.orb[i];
    const th = o.th + 0.34 * Math.pow(300 / o.R, 1.5) * t;
    const x = SUN.x + Math.cos(th) * o.R, y = SUN.y + Math.sin(th) * o.R * 0.1 + o.z;
    if (x < -20 || x > 1940) continue;
    ctx.globalAlpha = a * o.br * (Math.sin(th) > 0 ? 0.95 : 0.6);
    ctx.drawImage(soft(g, o.c), x - o.s * 2, y - o.s * 2, o.s * 4, o.s * 4);
  }
  ctx.restore();
}

/** Hero growth: grains clump -> pebble -> boulder. Returns {r, stage 0..2}. */
function grow(t, dt = 0) {
  const u = t - dt;
  // radii: clump ~10 -> pebble 14 -> 26 -> boulder 58 (stop-motion: stepped to 6 steps/s)
  const q = (a, b) => Math.max(0, Math.min(1, (u - a) / (b - a)));
  const st = (x) => Math.floor(x * 6) / 6;
  let r = 22;
  r += 12 * st(q(9.8, 10.8));           // clump -> pebble
  r += 26 * st(q(11.6, 12.8));          // pebble grows
  r += 56 * st(q(13.4, 14.8));          // boulder
  return { r, stage: u < 10.3 ? 0 : u < 13.2 ? 1 : 2 };
}

function stick(g, S, t) {
  const ctx = g.ctx;
  const stride = g.quality < 0.6 ? 2 : 1;
  const sx = (v) => Math.floor(v * 8) / 8; // stop-motion feel for the drifters
  ctx.save();
  for (let i = 0; i < S.grains.length; i += stride) {
    const q = S.grains[i];
    let x = q.x + q.ax * Math.sin(TAU * q.hz * sx(t) + q.ph);
    let y = q.y + q.ay * Math.cos(TAU * q.hz * sx(t) * 0.8 + q.ph);
    if (q.hero) {
      const u = g.p(t, q.tm - 2.2, q.tm, 'inOutCubic');
      x = x + (HERO.x + q.ox - x) * u; y = y + (HERO.y + q.oy - y) * u;
      if (t > 10.3) continue; // merged into the pebble
    }
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = q.c;
    ctx.beginPath(); ctx.arc(x, y, q.s, 0, TAU); ctx.fill();
    if (q.s > 3.2) { ctx.globalAlpha = 0.45; ctx.fillStyle = '#fff4de'; ctx.beginPath(); ctx.arc(x - q.s * 0.3, y - q.s * 0.3, q.s * 0.38, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

function heroBody(g, x, y, r, seed, t) {
  drawRock(g, x, y, r, { seed, rot: 0.4 + seed * 1.7, color: '#8f7a64', light: '#dcc6a6', dark: '#3a2c22' });
}

/** A swirly gas/ice giant. pal: [light, mid, dark] */
function gasGiant(g, x, y, r, t, pal, seed) {
  if (r < 2) return;
  glowAt(g, x, y, r * 2.2, pal[0], 0.28);
  const ctx = g.ctx;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  let gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  gr.addColorStop(0, pal[0]); gr.addColorStop(0.6, pal[1]); gr.addColorStop(1, pal[2]);
  ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  const rr = g.rng('gg' + seed);
  for (let i = 0; i < 9; i++) {
    const yy = y - r + (i + rr()) * (r * 2 / 9), h = r * (0.08 + rr() * 0.12);
    ctx.fillStyle = `rgba(${rr() < 0.5 ? '255,255,255' : '0,0,0'},${0.06 + rr() * 0.1})`;
    const sw = Math.sin(t * (0.25 + rr() * 0.3) + rr() * 6) * r * 0.08;
    ctx.fillRect(x - r + sw, yy, r * 2, h);
  }
  gr = ctx.createRadialGradient(x - r * 0.5, y - r * 0.3, r * 0.3, x + r * 0.1, y + r * 0.1, r * 1.3);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,12,0.7)');
  ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

function snowflake(g, x, y, s, a) {
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = '#d8f0ff';
  ctx.lineWidth = Math.max(1.2, s * 0.14);
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const an = (i / 3) * Math.PI;
    ctx.beginPath(); ctx.moveTo(x - Math.cos(an) * s, y - Math.sin(an) * s); ctx.lineTo(x + Math.cos(an) * s, y + Math.sin(an) * s); ctx.stroke();
  }
  ctx.restore();
}

function earthDots(g, S) {
  return g.layer('c02s02:earths', 280, 280, (c) => {
    c.translate(140, 140);
    for (const [x, y] of S.earths) {
      const gr = c.createRadialGradient(x - S.earthR * 0.3, y - S.earthR * 0.3, 0, x, y, S.earthR);
      gr.addColorStop(0, '#bfe4ff'); gr.addColorStop(0.5, '#2f7ad8'); gr.addColorStop(1, '#123a8a');
      c.fillStyle = gr;
      c.beginPath(); c.arc(x, y, S.earthR, 0, TAU); c.fill();
    }
  });
}

function planetDraw(g, p, a, t) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const sc = 0.5 + 0.5 * a;
  const r = p.r * sc;
  if (p.kind === 'draw') drawnPlanet(g, p.key, p.x, PY, r, { alpha: a });
  else if (p.kind === 'photo') photoPlanet(g, p.key, p.x, PY, r, { alpha: a, light: [-0.8, -0.15], shade: 0.75, atmo: p.key === 'earth' ? '#6ab0ff' : null });
  else {
    const im = g.img('saturn');
    const h = r * 2, w = h * (im.width / im.height);
    ctx.save(); ctx.globalAlpha = a;
    ctx.drawImage(im, p.x - w / 2, PY - h / 2, w, h);
    ctx.restore();
  }
}

export default {
  id: 'c02s02',
  images: { sun: 'c02/sun', hl: 'c02/hl_tauri', mars: 'c02/mars', jupiter: 'c02/jupiter', saturn: 'c02/saturn', earth: 'c01/earth' },
  ambient: { name: 'hum', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: D[0], hint: 'Bấm để nhìn thật gần', hotspot: { x: 1100, y: 540 },
      sfx: [{ at: 4.8, name: 'whoosh', opts: { vol: 0.35 } }, { at: 7.4, name: 'sparkle', opts: { vol: 0.25 } }, { at: 8.6, name: 'sparkle', opts: { vol: 0.25, pitch: 1.2 } }, { at: 10.3, name: 'pop', opts: { vol: 0.4 } }, { at: 12.0, name: 'pop', opts: { vol: 0.4, pitch: 0.85 } }, { at: 13.6, name: 'thud', opts: { vol: 0.5, size: 'small' } }] },
    { id: 'b2', duration: D[1], hint: 'Bấm để các tảng đá va vào nhau', hotspot: { x: 900, y: 640 },
      sfx: [{ at: 2.4, name: 'thud', opts: { vol: 0.4, size: 'small' } }, { at: 5.0, name: 'impact', opts: { vol: 0.35 } }, { at: 7.6, name: 'thud', opts: { vol: 0.5 } }, { at: 9.8, name: 'impact', opts: { vol: 0.4 } }, { at: 12.4, name: 'chime', opts: { vol: 0.4 } }] },
    { id: 'b3', duration: D[2], hint: 'Bấm để thấy đường ranh giới', hotspot: { x: LINE_X, y: 540 },
      sfx: [{ at: 0.5, name: 'whoosh', opts: { vol: 0.3 } }, { at: 4.8, name: 'pop', opts: { vol: 0.3 } }, { at: 11.0, name: 'chime', opts: { vol: 0.45 } }] },
    { id: 'b4', duration: D[3], hint: 'Bấm để xếp các hành tinh', hotspot: { x: 700, y: 520 },
      sfx: PLANETS.map((p, i) => ({ at: p.at, name: 'pop', opts: { vol: 0.35, pitch: 0.8 + i * 0.07 } })).concat([{ at: 15.4, name: 'sparkle', opts: { vol: 0.5 } }, { at: 19.6, name: 'whoosh', opts: { vol: 0.5 } }]) },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    const ctx = g.ctx;

    // ====================== intro + b1: dust disk -> zoom -> grains stick ======================
    if (b <= 0) {
      const zp = b < 0 ? 0 : g.p(t, 4.6, 6.6, 'inOutCubic');
      const wideA = 1 - g.p(t, 5.6, 6.8);
      const closeA = g.p(t, 5.8, 6.9);
      withDrift(g, g.time, 'c02s02-a', 0.02, () => {
        warmBg(g, g.time);
        if (wideA > 0) {
          g.camera({ x: 960 + (1180 - 960) * zp, y: 540 + (570 - 540) * zp, zoom: 1 + 5 * zp }, () => wideDisk(g, S, g.time, wideA));
        }
        if (closeA > 0) {
          ctx.save(); ctx.globalAlpha = closeA;
          // warm haze behind the close-up
          glowAt(g, 960, 560, 900, '#c07a3a', 0.12);
          stick(g, S, t);
          for (const st of S.sites) {
            if (st.dt > 0 && t - st.dt > 10.3) heroBody(g, st.x, st.y, grow(t, st.dt).r * 0.7, st.seed, t);
          }
          ctx.restore();
          // hero
          const hg = grow(t);
          ctx.save(); ctx.globalAlpha = closeA;
          if (t >= 10.3) {
            const sq = 1 + 0.03 * Math.sin(t * 2);
            if (hg.stage === 2) glowAt(g, HERO.x, HERO.y, hg.r * 2.6, '#c9a47c', 0.18);
            heroBody(g, HERO.x, HERO.y, hg.r * sq, 1, t);
          } else {
            const u = g.p(t, 9.0, 10.3);
            if (u > 0) glowAt(g, HERO.x, HERO.y, 50 + 30 * u, '#e8c8a0', 0.4 * u);
          }
          ctx.restore();
        }
      });
      if (b < 0) { g.text.era(ERA, g.p(t, 0.4, 1.6), { sub: 'Các hành tinh ra đời' }); return; }
      g.text.era(ERA, g.p(t, 0, 0.8) * (1 - g.p(t, 5, 6)), { sub: 'Các hành tinh ra đời' });
      g.text.label('Chiếc đĩa bụi quay quanh Mặt Trời non trẻ', 1100, 200, { size: 46, color: '#ffe9c4', alpha: g.p(t, 0.8, 1.8) * (1 - g.p(t, 4.2, 4.8)), box: true });
      // close-up labels
      const lab = (txt, t0, t1, col = '#fff2d8') => g.text.label(txt, HERO.x, 330, { size: 52, color: col, alpha: g.p(t, t0, t0 + 0.8) * (1 - g.p(t, t1, t1 + 0.6)), box: true, line: { x: HERO.x, y: HERO.y - Math.max(30, grow(t).r + 12) } });
      lab('Hạt bụi li ti chạm nhau và dính lại', 6.9, 10.1);
      lab('Viên sỏi', 10.5, 13.2, '#ffe0b0');
      lab('Tảng đá!', 13.4, 99, '#ffd24a');
      if (t > 8.8) chip(g, 'Dính lại', HERO.x + 190, HERO.y - 130, { alpha: g.p(t, 8.8, 9.6) * (1 - g.p(t, 10.2, 10.8)), border: '#ffd59a' });
      return;
    }

    // ====================== b2: boulders collide and merge into planet embryos ======================
    if (b === 1) {
      withDrift(g, g.time, 'c02s02-b', 0.02, () => {
        warmBg(g, g.time);
        glowAt(g, -60, 540, 760, '#ffb050', 0.4);
        // faint dust
        g.fx.fall({ seed: 'c02s02-d', count: 70, t: g.time, kind: 'dust', alpha: 0.5, wind: -10 });
        // embryos: radius from merged mass
        const emb = SITES.map(([sx, sy], k) => {
          let a2 = 20 * 20;
          let heat = 0;
          for (const q of S.rocks) {
            if (q.k !== k) continue;
            const m = g.p(t, q.tm - 0.2, q.tm + 0.8, 'outCubic');
            a2 += q.r * q.r * m * 0.95;
            heat = Math.max(heat, 1 - g.p(t, q.tm, q.tm + 2.2));
          }
          return { x: sx, y: sy, r: Math.sqrt(a2), heat };
        });
        for (let k = 0; k < emb.length; k++) {
          const e = emb[k];
          embryo(g, e.x, e.y, e.r * 1.0, { heat: 0.3 + 0.7 * e.heat, seed: k + 1 });
        }
        // free rocks flying in
        for (const q of S.rocks) {
          const mv = g.p(t, q.tm - 2.4, q.tm, 'inOutCubic');
          if (mv >= 1) continue;
          const [sx, sy] = SITES[q.k];
          const x = q.x0 + (sx - q.x0) * mv, y = q.y0 + (sy - q.y0) * mv + Math.sin(g.time * 0.7 + q.seed) * 6 * (1 - mv);
          // gravity hint: dashed line to the embryo while it is still far
          const hint = g.p(t, 3.7, 4.6) * (1 - g.p(t, 8.2, 9)) * (1 - mv);
          if (hint > 0.02) {
            ctx.save(); ctx.globalAlpha = 0.28 * hint; ctx.strokeStyle = '#ffe0b0'; ctx.lineWidth = 2; ctx.setLineDash([8, 10]); ctx.lineDashOffset = -g.time * 14;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(sx, sy); ctx.stroke(); ctx.restore();
          }
          drawRock(g, x, y, q.r * (1 - 0.15 * mv), { seed: q.seed, rot: q.rot + q.w * g.time, color: '#8f7a64' });
        }
        // merge flashes + sparks
        for (const q of S.rocks) {
          const u = t - q.tm;
          if (u < 0 || u > 1.6) continue;
          const [sx, sy] = SITES[q.k];
          glowAt(g, sx, sy, 90 + 160 * g.p(u, 0, 0.5), '#fff0c8', 0.8 * (1 - g.p(u, 0, 1.1)));
          g.fx.particles({ seed: 'c02s02-m' + q.seed, count: 14, t: u, origin: { x: sx, y: sy }, speed: [80, 320], life: [0.6, 1.4], size: [1.5, 4], colors: ['#ffe0a0', '#ff9a4a', '#ffffff'], drag: 1.2, shape: 'glow', alpha: 0.95 });
        }
      });
      g.text.label('Va vào nhau và nhập lại', 960, 190, { size: 52, color: '#fff2d8', alpha: g.p(t, 0.3, 1.2) * (1 - g.p(t, 3.3, 4)), box: true });
      g.text.label('Càng to, càng hút thêm nhiều đá', 960, 190, { size: 52, color: '#ffe0b0', alpha: g.p(t, 3.8, 4.8) * (1 - g.p(t, 7.2, 7.9)), box: true });
      g.text.label('Hàng triệu năm trôi qua...', 960, 190, { size: 52, color: '#ffe9c4', alpha: g.p(t, 7.7, 8.6) * (1 - g.p(t, 11.8, 12.4)), box: true });
      const ma = g.p(t, 12.4, 13.4);
      if (ma > 0) {
        g.text.label('Mầm của các hành tinh', 960, 190, { size: 58, color: '#ffd24a', alpha: ma, box: true });
        SITES.forEach(([sx, sy], k) => {
          const r = 78 + 8 * k;
          arrow(g, sx, sy - r - 70, sx, sy - r - 16, { color: '#ffd24a', alpha: ma * 0.85, w: 4, head: 16 });
        });
      }
      return;
    }

    // ====================== b3: the frost line ======================
    if (b === 2) {
      const lineP = g.p(t, 0.3, 2.4, 'outCubic');
      const hotA = g.p(t, 2.9, 4.4), coldA = g.p(t, 10.8, 12.4);
      withDrift(g, g.time, 'c02s02-c', 0.02, () => {
        spaceBg(g, g.time);
        // disk band
        ctx.save(); ctx.globalAlpha = 0.9; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(band(g), 0, 380); ctx.restore();
        // heat wash (left) and cold wash (right)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const wash = (cx, rx, ry, rgb, a) => {
          if (a <= 0) return;
          ctx.save(); ctx.translate(cx, 560); ctx.scale(1, ry / rx);
          const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
          gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.6, `rgba(${rgb},${a * 0.45})`); gr.addColorStop(1, `rgba(${rgb},0)`);
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill(); ctx.restore();
        };
        wash(260, 900, 420, '255,120,40', 0.3 * hotA);
        wash(1480, 1000, 420, '100,180,255', 0.2 * coldA);
        ctx.restore();
        sunDisc(g, SUN.x, SUN.y, SUN.r, g.time, { corona: 1 });
        // the frost line itself (soft glowing dashed boundary)
        const ly = 230 + 650 * lineP;
        ctx.save();
        const lg = ctx.createLinearGradient(LINE_X - 60, 0, LINE_X + 60, 0);
        lg.addColorStop(0, 'rgba(160,220,255,0)'); lg.addColorStop(0.5, 'rgba(190,235,255,0.35)'); lg.addColorStop(1, 'rgba(160,220,255,0)');
        ctx.fillStyle = lg; ctx.fillRect(LINE_X - 60, 230, 120, ly - 230);
        ctx.strokeStyle = 'rgba(210,240,255,0.9)'; ctx.lineWidth = 4; ctx.setLineDash([16, 12]); ctx.lineDashOffset = -g.time * 10;
        ctx.beginPath(); ctx.moveTo(LINE_X, 230); ctx.lineTo(LINE_X, ly); ctx.stroke();
        ctx.restore();
        // hot side: rocky planets
        S.heat.forEach((h) => {
          const a = hotA * (0.25 + 0.2 * Math.sin(g.time * h.f + h.ph));
          glowAt(g, h.x, h.y, 26, '#ff8a3a', a * 0.5);
        });
        [[290, 0.0, 15, 4.6], [430, 0.0, 20, 5.2], [590, 0.0, 24, 5.8], [740, 0.0, 17, 6.4]].forEach(([x, , R, t0], i) => {
          const p = g.p(t, t0, t0 + 1.8, 'outBack');
          if (p <= 0) return;
          embryo(g, x, 560, R * p * 2.0, { heat: 0.35, seed: i + 7, c0: '#b89878', c1: '#5c4636', c2: '#221812' });
        });
        // cold side: ice sparkle + gas giants
        S.ice.forEach((q) => { const a = coldA * (0.3 + 0.5 * Math.max(0, Math.sin(g.time * q.f + q.ph))); if (a > 0.05) snowflake(g, q.x, q.y, q.s, a); });
        const GG = [[1030, 60, ['#f0d8b0', '#c89a60', '#6a4a30'], 11.2], [1290, 84, ['#f6e8c0', '#d8b070', '#7a5a34'], 12.0], [1530, 52, ['#cdf4f4', '#6fc0cc', '#245a68'], 12.8], [1740, 48, ['#9fc0ff', '#3c64d8', '#142070'], 13.5]];
        GG.forEach(([x, R, pal, t0], i) => {
          const p = g.p(t, t0, t0 + 2.4, 'outCubic');
          if (p > 0) gasGiant(g, x, 560, R * p, g.time, pal, i);
        });
      });
      g.text.label('Đường ranh giới mờ', LINE_X, 105, { size: 50, color: '#d8f2ff', alpha: g.p(t, 1.0, 2.0) * (1 - g.p(t, 8.5, 9.2)), box: true });
      g.text.label('Nóng: chỉ đá và kim loại chịu được', 460, 190, { size: 44, color: '#ffc08a', alpha: g.p(t, 3.2, 4.2), box: true });
      g.text.label('Hành tinh nhỏ bằng đá', 520, 780, { size: 46, color: '#ffe0c0', alpha: g.p(t, 7.4, 8.4), box: true });
      g.text.label('Lạnh: băng và khí tụ lại', 1260, 195, { size: 44, color: '#bfe6ff', alpha: g.p(t, 10.9, 11.9), box: true });
      g.text.label('Hành tinh khổng lồ', 1400, 780, { size: 46, color: '#e0f2ff', alpha: g.p(t, 12.6, 13.6), box: true });
      // real planet nursery photo (ALMA)
      const pa = g.p(t, 13.2, 14.4);
      if (pa > 0) {
        const cx = 1730, cy = 300, rr = 105;
        ctx.save();
        ctx.globalAlpha = pa;
        ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.clip();
        ctx.drawImage(g.img('hl'), cx - rr * 1.15, cy - rr * 1.15, rr * 2.3, rr * 2.3);
        ctx.restore();
        ctx.save(); ctx.globalAlpha = pa; ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.stroke(); ctx.restore();
        g.text.label('Vườn ươm hành tinh thật', cx, cy + rr + 40, { size: 28, color: '#ffe9c4', alpha: pa });
        g.text.label('(ảnh kính ALMA)', cx, cy + rr + 74, { size: 24, color: '#dfe8ff', alpha: pa });
      }
      return;
    }

    // ====================== b4: family portrait of the 8 planets ======================
    {
      withDrift(g, g.time, 'c02s02-d', 0.015, () => {
        spaceBg(g, g.time);
        sunDisc(g, SUN.x, SUN.y + 0, SUN.r * 1.25, g.time, { corona: 1 });
        // orbit guide line
        const gl = g.p(t, 0.5, 5, 'inOutCubic');
        ctx.save(); ctx.globalAlpha = 0.35 * gl; ctx.strokeStyle = '#ffe0b0'; ctx.setLineDash([6, 12]); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(220, PY); ctx.lineTo(220 + 1600 * gl, PY); ctx.stroke(); ctx.restore();
        const hl = g.p(t, 15.4, 16.2) * (1 - g.p(t, 19.4, 20));
        PLANETS.forEach((p) => {
          const a = g.p(t, p.at - 0.2, p.at + 0.7, 'outBack');
          const dim = p.key === 'jupiter' ? 1 : 1 - 0.35 * hl;
          planetDraw(g, p, Math.min(1, a) * dim, g.time);
        });
        // Jupiter filled with ~1300 earths
        const ep = g.p(t, 15.4, 18.6, 'inOutSine');
        if (ep > 0) {
          const jx = 880, jr = 116;
          ctx.save();
          ctx.beginPath(); ctx.rect(jx - 140, PY - 140, 280 * ep, 280); ctx.clip();
          ctx.globalAlpha = 0.97;
          ctx.drawImage(earthDots(g, S), jx - 140, PY - 140);
          ctx.restore();
          ctx.save(); ctx.globalAlpha = 0.9 * g.p(t, 15.4, 16.2); ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(jx, PY, jr + 4, 0, TAU); ctx.stroke(); ctx.restore();
        }
        // Earth pulse + the visitor (Theia) streaking in
        const ea = g.p(t, 19.6, 20.6);
        if (ea > 0) {
          const pulse = 0.5 + 0.5 * Math.sin(g.time * 4);
          ctx.save(); ctx.globalAlpha = ea * (0.5 + 0.4 * pulse); ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(520, PY, 54 + 6 * pulse, 0, TAU); ctx.stroke(); ctx.restore();
          const tp = g.p(t, 19.6, 22.2, 'inOutQuad');
          const tx = 1880 + (600 - 1880) * tp, ty = 70 + (440 - 70) * tp;
          for (let k = 0; k < 14; k++) { const q = Math.max(0, tp - k * 0.018); glowAt(g, 1880 + (600 - 1880) * q, 70 + (440 - 70) * q, 12 + (14 - k) * 1.1, '#ff9a4a', 0.5 * (1 - k / 14) * ea); }
          glowAt(g, tx, ty, 34, '#ffd9a0', 0.95 * ea);
          ctx.save(); ctx.globalAlpha = ea; ctx.fillStyle = '#c0663a'; ctx.beginPath(); ctx.arc(tx, ty, 11, 0, TAU); ctx.fill(); ctx.restore();
        }
      });
      // number badges and names
      PLANETS.forEach((p, i) => {
        const a = g.p(t, p.at + 0.1, p.at + 0.9);
        if (a <= 0) return;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(8,12,28,0.78)'; ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, 372, 24, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.restore();
        g.text.label(String(i + 1), p.x, 373, { size: 32, color: '#ffe9c4', alpha: a, shadow: false });
        g.text.label(p.s, p.x, 700, { size: p.s.length > 8 ? 32 : 36, color: p.key === 'earth' ? '#9fd0ff' : '#fff2d8', alpha: a });
      });
      g.text.label('Gia đình tám hành tinh', 960, 160, { size: 56, color: '#fff2d8', alpha: g.p(t, 0.3, 1.4) * (1 - g.p(t, 5.2, 6)), box: true });
      g.text.label('Xếp từ gần đến xa Mặt Trời  →', 960, 160, { size: 48, color: '#ffe0b0', alpha: g.p(t, 5.6, 6.6) * (1 - g.p(t, 13.2, 14)), box: true });
      g.text.label('Mặt Trời', 130, 330, { size: 36, color: '#ffe9b0', alpha: g.p(t, 1.2, 2.2) });
      const ja = g.p(t, 15.6, 16.6);
      g.text.label('Sao Mộc chứa vừa khoảng 1.300 Trái Đất!', 1100, 200, { size: 50, color: '#bfe4ff', alpha: ja * (1 - g.p(t, 19.2, 19.8)), box: true });
      g.text.label('Trái Đất sắp có một vị khách bất ngờ!', 1100, 200, { size: 50, color: '#ffd9a0', alpha: g.p(t, 19.8, 20.8), box: true });
      g.text.label('Không đúng tỉ lệ khoảng cách', 1700, 70, { size: 26, color: '#c8d4ff', alpha: 0.75 * g.p(t, 1, 2) });
    }
  },
};
