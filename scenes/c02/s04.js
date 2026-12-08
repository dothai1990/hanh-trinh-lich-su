/**
 * scenes/c02/s04.js — "Trái Đất lửa" (c02s04).
 *
 * Role:      scene module (spec §3.1). b1 fly down into the molten globe -> surface: lava sea, erupting
 *            volcanoes, huge young Moon, "no oxygen" badge · b2 meteorites rain down: flares, splashes,
 *            persistent round craters on a crust floe · b3 cut-away Earth: iron sinks / rock floats ->
 *            crust, mantle, core, labels, hot-as-the-Sun core, magnetic shield with solar wind sliding
 *            round it · b4 the surface cools into a thin dark crust ("skin on cooling soup" bowl inset),
 *            volcanoes puff steam and gas, the first air.
 * Inputs:    render(g, b, t, S) per spec §3.1 (b = -1 intro; t may exceed duration — phases clamp, lava
 *            flow / eruptions / meteor cycle (period 15 s) keep running). Needs c02/moon, c02/sun.
 * Outputs:   draws one 1920×1080 frame on g.ctx.
 * Invariants: pure/deterministic; the world (sky, Moon, baked volcano + floe layers, lava plain, plumes,
 *            embers) is one function of (t, cool, erupt, steam); meteors are analytic functions of t;
 *            sentence times follow the narration. Particle budget ≈ 700/frame at b2 (thinned on low).
 * Failure:   none expected; `?check=c02s04` must pass with no warnings.
 */
import { TAU, soft, glowAt, plume, withDrift, arrow, card, magmaGlobe, photoPlanet, sunDisc, lavaPlain, volcanoShape, sky, hazeBand, meteor } from './_lib.js';

const D = [16, 14, 20, 17];
const ERA = '4,5 đến 4 tỷ năm trước';
const HZ = 660;                                 // horizon (lava plain starts here)
const VOLC = [[250, 150, 330, 'a'], [690, 215, 400, 'b'], [1150, 120, 300, 'c'], [1560, 190, 380, 'd'], [1860, 140, 300, 'e']]; // [x, h, w, id]
const MOON = { x: 460, y: 300, r: 175 };
const CYC = 15;                                 // meteor cycle (s)
const C = { x: 640, y: 520, R: 270 };           // cut-away Earth

function build(S, g) {
  const r = g.rng('c02s04');
  S.met = [{ t0: 4.7, tx: 1010, ty: 790, floe: true, big: true, r: 190, seed: 1 }];
  for (let i = 0; i < 15; i++) {
    const floe = i % 3 === 0;
    S.met.push({
      t0: 0.5 + i * 0.86 + r() * 0.5, tx: floe ? 520 + r() * 1200 : 120 + r() * 1700, ty: floe ? 745 + r() * 110 : 690 + r() * 90,   // floe craters sit above the subtitle band (review m12)
      floe, big: false, r: floe ? 70 + r() * 70 : 0, seed: i + 2, len: 380 + r() * 520,
    });
  }
  S.met.forEach((m) => { m.len = m.len || 520; });
  // b3 blobs
  S.iron = Array.from({ length: 110 }, () => ({ a0: r() * TAU, d0: 0.08 + r() * 0.88, dT: r() * 0.3, ts: 3.4 + r() * 3.6, s: 5 + r() * 9, w: (r() - 0.5) * 0.6 }));
  S.rock = Array.from({ length: 140 }, () => ({ a0: r() * TAU, d0: r() * 0.7, dT: 0.4 + r() * 0.5, ts: 3.4 + r() * 3.6, s: 6 + r() * 10, w: (r() - 0.5) * 0.6 }));
  S.sw = Array.from({ length: 40 }, () => ({ dy: (r() - 0.5) * 2, ph: r(), v: 0.09 + r() * 0.05 }));
  S.sparks = Array.from({ length: 6 }, () => r());
}

// ---------------------------------------------------------------------------------------------------------
// baked scenery
// ---------------------------------------------------------------------------------------------------------
function volcLayer(g) {
  return g.layer('c02s04:volc', 1920, 720, (c) => {
    // far dim ridge
    const r = g.rng('c02s04:ridge');
    c.fillStyle = '#2a0f0a';
    c.beginPath(); c.moveTo(0, HZ + 10);
    for (let x = 0; x <= 1920; x += 40) c.lineTo(x, HZ - 20 - 30 * Math.sin(x * 0.004 + 1) - r() * 22);
    c.lineTo(1920, HZ + 10); c.closePath(); c.fill();
    for (const [x, h, w, id] of VOLC) volcanoShape(c, x, HZ + 6, w, h, { col: '#1b0b07', rim: '#ff7a30', crater: 0.16, seed: id });
  });
}

function floeLayer(g) {
  return g.layer('c02s04:floe', 1920, 360, (c) => {
    const r = g.rng('c02s04:floe');
    const cx = 1000, cy = 230, rx = 900, ry = 120;
    // dark crust slab (flat ellipse with a lit rim)
    const gr = c.createLinearGradient(0, cy - ry, 0, cy + ry);
    gr.addColorStop(0, '#3a221a'); gr.addColorStop(0.4, '#26140f'); gr.addColorStop(1, '#120907');
    c.fillStyle = gr;
    c.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * TAU, j = 1 + (r() - 0.5) * 0.06;
      const x = cx + Math.cos(a) * rx * j, y = cy + Math.sin(a) * ry * j * 1.0;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,110,40,0.55)'; c.lineWidth = 5; c.stroke();
    // rocky speckle
    for (let i = 0; i < 160; i++) {
      const a = r() * TAU, d = Math.sqrt(r());
      const x = cx + Math.cos(a) * rx * d * 0.95, y = cy + Math.sin(a) * ry * d * 0.9;
      c.fillStyle = `rgba(${70 + (r() * 60) | 0},${40 + (r() * 30) | 0},${28 + (r() * 20) | 0},0.35)`;
      c.beginPath(); c.ellipse(x, y, 10 + r() * 26, 3 + r() * 7, 0, 0, TAU); c.fill();
    }
  });
}

function crater(g, m, t) {
  const age = t - (m.t0 + 1.0);
  if (!m.floe || age < 0) return;
  const p = g.p(age, 0, 0.5, 'outBack');
  const rx = m.r * p, ry = rx * 0.26;
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(m.tx, m.ty);
  // ejecta streaks
  ctx.strokeStyle = 'rgba(40,22,16,0.5)'; ctx.lineWidth = 3;
  const rr = g.rng('ej' + m.seed);
  for (let i = 0; i < 12; i++) {
    const a = rr() * TAU, d1 = 1.05 + rr() * 0.15, d2 = d1 + 0.2 + rr() * 0.4;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * rx * d1, Math.sin(a) * ry * d1); ctx.lineTo(Math.cos(a) * rx * d2, Math.sin(a) * ry * d2); ctx.stroke();
  }
  // rim
  ctx.fillStyle = 'rgba(95,60,44,0.95)';
  ctx.beginPath(); ctx.ellipse(0, 0, rx * 1.08, ry * 1.12, 0, 0, TAU); ctx.fill();
  // hole
  const gr = ctx.createRadialGradient(0, -ry * 0.2, 0, 0, 0, rx);
  gr.addColorStop(0, '#0a0504'); gr.addColorStop(0.8, '#160a07'); gr.addColorStop(1, '#2a150e');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.92, ry * 0.9, 0, 0, TAU); ctx.fill();
  // hot lower lip
  ctx.globalCompositeOperation = 'lighter';
  const cool = 1 - g.p(age, 0, 8);
  ctx.strokeStyle = `rgba(255,120,40,${0.5 * cool + 0.1})`; ctx.lineWidth = Math.max(2, rx * 0.04);
  ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.9, ry * 0.88, 0, 0.15, Math.PI - 0.15); ctx.stroke();
  ctx.restore();
}

/** Meteor + impact effects for one meteor at scene time t (cycle-aware). */
function meteorFx(g, m, t) {
  const dur = 0.9;
  const tt = m.big ? t : ((t % CYC) + CYC) % CYC;
  const u0 = tt - m.t0;
  const sx = m.tx - 520 - (m.len || 520) * 0.6, sy = -80;
  if (u0 >= 0 && u0 < dur) meteor(g, sx, sy, m.tx, m.ty, u0 / dur, { size: m.big ? 16 : 9 });
  const u = u0 - dur;
  if (u < 0 || u > 2.4) return;
  const k = m.big ? 2.4 : 1;
  glowAt(g, m.tx, m.ty - 30, (110 + 200 * g.p(u, 0, 0.4, 'outCubic')) * k, '#fff0c8', 0.9 * (1 - g.p(u, 0, 0.9)));
  glowAt(g, m.tx, m.ty - 20, 160 * k, '#ff7a30', 0.5 * (1 - g.p(u, 0, 1.8)));
  // ground ring (ellipse shockwave)
  const ring = g.p(u, 0, 1.6, 'outCubic');
  if (ring > 0 && ring < 1) {
    const ctx = g.ctx;
    ctx.save(); ctx.translate(m.tx, m.ty); ctx.scale(1, 0.26);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - ring) * 0.8; ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 8 * (1 + ring);
    ctx.beginPath(); ctx.arc(0, 0, (60 + 300 * k) * ring, 0, TAU); ctx.stroke(); ctx.restore();
  }
  g.fx.particles({ seed: 'c02s04-m' + m.seed, count: m.big ? 80 : 26, t: u, origin: { x: m.tx, y: m.ty }, speed: [120, m.big ? 900 : 520], angle: [-Math.PI * 0.95, -Math.PI * 0.05], life: [0.8, 2], size: [2, 6], colors: ['#ffe0a0', '#ff9a4a', '#ff5a2a'], gravity: 700, shape: 'glow', alpha: 0.95 });
}

// ---------------------------------------------------------------------------------------------------------
// the world
// ---------------------------------------------------------------------------------------------------------
function world(g, S, t, o = {}) {
  const { cool = 0, erupt = 1, steam = 0, haze = 0, moon = 1, meteors = false, craters = false, mt = 999 } = o;
  const ctx = g.ctx;
  // sky
  sky(g, [[0, g.mix('#1a0806', '#2a1a1c', cool * 0.6)], [0.55, g.mix('#5a1a0c', '#4a2a28', cool * 0.6)], [1, g.mix('#e0541c', '#a85a3a', cool * 0.7)]], HZ + 40);
  // smoke clouds
  const neb = g.fx.nebula('c02s04-smoke', { w: 1024, h: 640, colors: ['#10090a', '#3a1a14', '#6a2a1c'], density: 0.6, scale: 1.2 });
  ctx.save(); ctx.globalAlpha = 0.55; ctx.drawImage(neb, -300 + (t * 5) % 300 - 150, -60, 2600, 900); ctx.restore();
  // the Moon, huge and close
  if (moon > 0) {
    glowAt(g, MOON.x, MOON.y, MOON.r * 2.2, '#ff8a4a', 0.28 * moon);
    photoPlanet(g, 'moon', MOON.x, MOON.y, MOON.r, { alpha: 0.96 * moon, light: [0.5, 0.6], shade: 0.6 });
    ctx.save(); ctx.globalAlpha = 0.3 * moon; ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.arc(MOON.x, MOON.y, MOON.r, 0, TAU); ctx.clip();
    const lg = ctx.createLinearGradient(0, MOON.y - MOON.r, 0, MOON.y + MOON.r);
    lg.addColorStop(0, 'rgba(255,120,60,0)'); lg.addColorStop(1, 'rgba(255,120,60,0.8)');
    ctx.fillStyle = lg; ctx.fillRect(MOON.x - MOON.r, MOON.y - MOON.r, MOON.r * 2, MOON.r * 2); ctx.restore();
  }
  // horizon glow
  hazeBand(g, HZ - 10, 170, '#ff7a30', 0.5 * (1 - 0.6 * cool));
  // volcanoes + plumes
  ctx.drawImage(volcLayer(g), 0, 0);
  VOLC.forEach(([x, h, w, id], i) => {
    const e = erupt * g.p(t, 0, 1.5 + i * 0.2) ;
    const top = HZ + 6 - h;
    plume(g, x, top, t, id, { h: 460 + h, a: 0.95 * (steam > 0.5 ? 0.8 : 1) * e, wind: 60, steam: steam > 0.5 ? 1 : 0, n: g.quality < 0.6 ? 7 : 12 });
    if (e > 0.05 && steam < 0.99) {
      glowAt(g, x, top, 220, '#ff7a30', 0.6 * e * (1 - steam));
      glowAt(g, x, top - 60, 120, '#ffd070', 0.45 * e * (1 - steam));
      g.fx.particles({ seed: 'c02s04-v' + id, count: g.quality < 0.6 ? 24 : 42, t, origin: { x, y: top + 6 }, originSpread: 14, speed: [260, 720], angle: [-Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6], life: [1.6, 3.2], size: [4, 10], colors: ['#ffd070', '#ff8a30', '#ff5a1a'], gravity: 520, loop: true, shape: 'glow', alpha: 0.95 * e * (1 - steam) });
    }
  });
  // lava plain
  lavaPlain(g, t, HZ, { cool, flow: 1, heat: 1 });
  // steam rising from the cooling plain
  if (steam > 0) g.fx.fall({ seed: 'c02s04-steam', count: 60, t, kind: 'dust', alpha: 0.25 * steam, wind: 20 });
  // floe + craters
  if (meteors || craters) {
    const fl = floeLayer(g);
    ctx.drawImage(fl, 0, 620);
    for (const m of S.met) if (m.floe) crater(g, m, mt);
  }
  if (haze > 0) {
    ctx.save(); ctx.globalAlpha = haze * 0.45; ctx.fillStyle = '#a89a98'; ctx.fillRect(-300, -300, 2520, 1700); ctx.restore();
  }
  g.fx.fall({ seed: 'c02s04-ember', count: g.quality < 0.6 ? 70 : 120, t, kind: 'ember', alpha: 0.9 * (1 - cool * 0.8), wind: -20 });
}

// ---------------------------------------------------------------------------------------------------------
// cut-away Earth (b3)
// ---------------------------------------------------------------------------------------------------------
function cutaway(g, S, t) {
  const ctx = g.ctx;
  const { x: cx, y: cy, R } = C;
  const mP = g.p(t, 5.0, 10.0), cP = g.p(t, 6.0, 10.5), crP = g.p(t, 7.5, 11.5);
  glowAt(g, cx, cy, R * 1.9, '#ff6a20', 0.35);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  // molten base
  let gr = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R);
  gr.addColorStop(0, '#ffb04a'); gr.addColorStop(0.6, '#f0601a'); gr.addColorStop(1, '#b02808');
  ctx.fillStyle = gr; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  // convecting swirls
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4 + t * 0.12 * (i % 2 ? 1 : -1), d = 0.2 + 0.7 * ((i * 0.37) % 1);
    ctx.globalAlpha = 0.18 * (1 - mP);
    ctx.drawImage(soft(g, i % 2 ? '#ffd070' : '#ff7a30'), cx + Math.cos(a) * d * R - 60, cy + Math.sin(a) * d * R - 60, 120, 120);
  }
  ctx.globalCompositeOperation = 'source-over';
  // mantle
  if (mP > 0) {
    ctx.globalAlpha = mP;
    gr = ctx.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 0.9);
    gr.addColorStop(0, '#f2751f'); gr.addColorStop(0.6, '#d8460f'); gr.addColorStop(1, '#8a2208');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, R * 0.9, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.25 * mP; ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 3;
    for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(cx, cy, R * (0.45 + k * 0.07) , t * 0.1 + k, t * 0.1 + k + 1.1); ctx.stroke(); }
  }
  // crust ring
  if (crP > 0) {
    ctx.globalAlpha = crP;
    ctx.strokeStyle = '#3a2a24'; ctx.lineWidth = R * 0.13;
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.935, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#5a463c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.87, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,120,40,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.895, 0, TAU); ctx.stroke();
  }
  // core
  if (cP > 0) {
    const pulse = 1 + 0.04 * Math.sin(t * 2.2);
    const hot = g.p(t, 12.2, 14);
    ctx.globalAlpha = cP;
    gr = ctx.createRadialGradient(cx - R * 0.06, cy - R * 0.06, 0, cx, cy, R * 0.34 * pulse);
    gr.addColorStop(0, hot > 0 ? '#fffbe8' : '#fff0c8'); gr.addColorStop(0.7, '#ffd070'); gr.addColorStop(1, '#f09a30');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, R * 0.34 * pulse, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#e8e0d0'; ctx.lineWidth = 4; ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.28 * hot; ctx.drawImage(soft(g, '#fff4d0'), cx - R * 0.6, cy - R * 0.6, R * 1.2, R * 1.2);
    ctx.globalCompositeOperation = 'source-over';
  }
  // moving blobs: iron sinks (silver), rock rises (yellow)
  ctx.globalAlpha = 1;
  for (const q of S.iron) {
    const u = g.p(t, q.ts, q.ts + 3.4, 'inOutCubic');
    const d = q.d0 + (q.dT - q.d0) * u;
    const a = q.a0 + q.w * t * (1 - u * 0.8);
    ctx.globalAlpha = 0.85 * (1 - 0.8 * g.p(t, q.ts + 3, q.ts + 4.4));
    ctx.fillStyle = '#d0d4e0';
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d * R, cy + Math.sin(a) * d * R, q.s * (0.6 + 0.4 * (1 - u)), 0, TAU); ctx.fill();
  }
  for (const q of S.rock) {
    const u = g.p(t, q.ts, q.ts + 3.4, 'inOutCubic');
    const d = q.d0 + (q.dT - q.d0) * u;
    const a = q.a0 + q.w * t * (1 - u * 0.8);
    ctx.globalAlpha = 0.7 * (1 - 0.9 * g.p(t, q.ts + 3, q.ts + 4.4));
    ctx.fillStyle = '#ffd88a';
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d * R, cy + Math.sin(a) * d * R, q.s * (0.6 + 0.4 * (1 - u)), 0, TAU); ctx.fill();
  }
  ctx.restore();
  // rim light + outline
  ctx.save(); ctx.strokeStyle = 'rgba(255,230,190,0.7)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke(); ctx.restore();
}

/** Magnetic field + solar wind sliding around it. a = 0..1 */
function shield(g, S, t, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const { x: cx, y: cy, R } = C;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const L of [1.35, 1.7, 2.1]) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const th = 0.12 + (Math.PI - 0.24) * (i / 40);
        const r = L * R * Math.sin(th) * Math.sin(th);
        const x = cx + side * r * Math.sin(th) * 1.0, y = cy - r * Math.cos(th);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(110,200,255,${0.75 * a})`;
      ctx.lineWidth = 5;
      ctx.setLineDash([22, 16]);
      ctx.lineDashOffset = -t * 40 * side;
      ctx.stroke();
      ctx.strokeStyle = `rgba(110,200,255,${0.18 * a})`;
      ctx.lineWidth = 16;
      ctx.setLineDash([]);
      ctx.stroke();
    }
  }
  ctx.restore();
  // solar wind particles from the left: straight in, slide around the shield bubble, continue
  const Rs = 1.9 * R;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const q of S.sw) {
    const s = ((t * q.v + q.ph) % 1 + 1) % 1;
    const y0 = cy + q.dy * Rs * 0.95;
    const half = Math.sqrt(Math.max(0, Rs * Rs - (y0 - cy) ** 2));
    const bx = cx - half, by = y0;
    let x, y;
    if (s < 0.4) { x = -60 + (bx + 60) * (s / 0.4); y = y0; }
    else if (s < 0.75) {
      // follow the bubble around the top or bottom
      const sgn = q.dy < 0 ? -1 : 1;
      const a0 = Math.atan2(y0 - cy, bx - cx), a1 = sgn < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      const k = (s - 0.4) / 0.35;
      // go the short way around the left side
      let da = a1 - a0; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
      const aa = a0 + da * k;
      x = cx + Math.cos(aa) * Rs * 1.02; y = cy + Math.sin(aa) * Rs * 1.02;
    } else { x = cx + (q.dy < 0 ? 1 : 1) * 0 + (s - 0.75) / 0.25 * 900; y = cy + (q.dy < 0 ? -1 : 1) * Rs * 1.02 + (q.dy < 0 ? -1 : 1) * (s - 0.75) * 120; }
    ctx.globalAlpha = 0.9 * a;
    ctx.drawImage(soft(g, '#ffd24a'), x - 17, y - 17, 34, 34);
  }
  ctx.restore();
}

function noOxygen(g, x, y, a, t) {
  if (a <= 0) return;
  const ctx = g.ctx;
  card(g, x - 190, y - 150, 380, 300, { alpha: a, border: '#ff7a5a' });
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.arc(x, y - 20, 84, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 60, y + 40); ctx.lineTo(x + 60, y - 80); ctx.stroke();
  ctx.restore();
  g.text.label('O₂', x, y - 22, { size: 84, color: '#e8f4ff', alpha: a * 0.95 });
  g.text.label('Chưa có oxy để thở', x, y + 112, { size: 32, color: '#ffd9c0', alpha: a });
}

function soupBowl(g, x, y, a, cool, t) {
  if (a <= 0) return;
  const ctx = g.ctx;
  card(g, x - 230, y - 150, 460, 320, { alpha: a, border: '#ffd59a' });
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y + 20);
  // bowl
  const gr = ctx.createLinearGradient(0, 0, 0, 120);
  gr.addColorStop(0, '#d8d0c0'); gr.addColorStop(1, '#8a8070');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.moveTo(-160, 0); ctx.bezierCurveTo(-150, 120, 150, 120, 160, 0); ctx.closePath(); ctx.fill();
  // soup surface
  ctx.fillStyle = '#e07a2a'; ctx.beginPath(); ctx.ellipse(0, 0, 160, 44, 0, 0, TAU); ctx.fill();
  // skin (cooling)
  ctx.globalAlpha = a * cool;
  ctx.fillStyle = '#6a3a22'; ctx.beginPath(); ctx.ellipse(0, 2, 150 * (0.5 + 0.5 * cool), 38 * (0.5 + 0.5 * cool), 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#3a2014'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-90 + i * 45, -20); ctx.lineTo(-70 + i * 40, 20); ctx.stroke(); }
  // steam
  ctx.globalAlpha = a * 0.6; ctx.strokeStyle = '#e8e4e0'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let k = -1; k <= 1; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) { const yy = -30 - i * 11, xx = k * 50 + Math.sin(t * 1.6 + i * 0.7 + k) * 10; if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); }
    ctx.stroke();
  }
  ctx.restore();
  g.text.label('Váng trên bát canh nguội', x, y + 148, { size: 32, color: '#ffe9c4', alpha: a });
}

export default {
  id: 'c02s04',
  images: { moon: 'c02/moon', sun: 'c02/sun' },
  ambient: { name: 'fire', vol: 0.2 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: D[0], hint: 'Bấm để nhìn xuống Trái Đất lửa', hotspot: { x: 960, y: 800 },
      sfx: [{ at: 0.6, name: 'whoosh', opts: { vol: 0.4, pitch: 0.6 } }, { at: 4.0, name: 'rumble', opts: { dur: 5, vol: 0.4 } }, { at: 9.7, name: 'wind', opts: { dur: 4, vol: 0.25 } }] },
    { id: 'b2', duration: D[1], hint: 'Bấm để thiên thạch rơi!', hotspot: { x: 1010, y: 860 },
      sfx: [{ at: 1.5, name: 'thud', opts: { vol: 0.5, size: 'small' } }, { at: 3.0, name: 'thud', opts: { vol: 0.5, size: 'small' } }, { at: 5.7, name: 'impact', opts: { vol: 0.9 } }, { at: 5.75, name: 'boom', opts: { vol: 0.6 } }, { at: 8.0, name: 'thud', opts: { vol: 0.5, size: 'small' } }, { at: 10.5, name: 'impact', opts: { vol: 0.5 } }] },
    { id: 'b3', duration: D[2], hint: 'Bấm để cắt đôi Trái Đất', hotspot: { x: C.x, y: C.y },
      sfx: [{ at: 3.2, name: 'rumble', opts: { dur: 6, vol: 0.35 } }, { at: 9.6, name: 'chime', opts: { vol: 0.35 } }, { at: 12.2, name: 'sparkle', opts: { vol: 0.5 } }, { at: 15.4, name: 'chime', opts: { vol: 0.5 } }] },
    { id: 'b4', duration: D[3], hint: 'Bấm để Trái Đất nguội dần', hotspot: { x: 960, y: 820 },
      sfx: [{ at: 7.6, name: 'wind', opts: { dur: 6, vol: 0.3 } }, { at: 14.2, name: 'sparkle', opts: { vol: 0.5 } }] },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    const ctx = g.ctx;

    // ====================== intro + b1: down onto the burning surface ======================
    if (b <= 0) {
      const tt = b < 0 ? 4 + 0.3 * t : t;           // intro: already on the surface
      const dive = b < 0 ? 1 : g.p(t, 0.3, 3.7, 'inQuad');
      const gl = 1 - g.p(t, 2.8, 3.9);
      withDrift(g, g.time, 'c02s04-a', 0.015, () => {
        world(g, S, tt, { erupt: b < 0 ? 1 : g.p(t, 3.8, 6) });
      });
      if (b === 0 && gl > 0) {
        // fly into the molten globe, then cross-fade onto the surface
        ctx.save();
        ctx.globalAlpha = 1;
        const z = 1 + 7 * dive;
        g.camera({ x: 640 + (700 - 640) * dive, y: 590 + (700 - 590) * dive, zoom: z }, () => {
          // black space + the globe
          ctx.globalAlpha = gl;
          ctx.fillStyle = '#05040a'; ctx.fillRect(-1500, -1500, 5000, 4000);
          magmaGlobe(g, 640, 590, 250, g.time, { glow: 1 });
        });
        ctx.restore();
      }
      if (b < 0) { g.text.era(ERA, g.p(t, 0.4, 1.6), { sub: 'Trái Đất lửa' }); return; }
      g.text.era(ERA, g.p(t, 0, 0.8) * (1 - g.p(t, 4, 5)), { sub: 'Trái Đất lửa' });
      g.text.label('Bây giờ ta nhìn xuống Trái Đất non trẻ', 960, 190, { size: 46, color: '#ffe0c0', alpha: g.p(t, 0.5, 1.4) * (1 - g.p(t, 2.6, 3.2)), box: true });
      g.text.label('Biển đá nóng chảy đỏ rực', 960, 780, { size: 52, color: '#ffe0b0', alpha: g.p(t, 4.6, 5.6) * (1 - g.p(t, 8.2, 9)), box: true });
      g.text.label('Núi lửa phun khắp nơi!', 1230, 190, { size: 52, color: '#fff2d8', alpha: g.p(t, 6.0, 7.0) * (1 - g.p(t, 9.2, 9.8)), box: true });
      noOxygen(g, 1560, 360, g.p(t, 9.7, 10.7), t);
      g.text.label('Em sẽ không hít thở nổi đâu!', 1560, 590, { size: 40, color: '#ffd9c0', alpha: g.p(t, 12.0, 13.0), box: true });
      return;
    }

    // ====================== b2: meteorites rain down ======================
    if (b === 1) {
      const sh = g.shake(t, 5.7, 0.5, 9, 'c02s04-hit');
      g.camera({ x: 960 - sh.x, y: 540 - sh.y }, () => {
        withDrift(g, g.time, 'c02s04-b', 0.012, () => {
          world(g, S, t + 6, { meteors: true, mt: t });
          for (const m of S.met) meteorFx(g, m, t);
        });
      });
      g.text.label('Thiên thạch rơi xuống như mưa!', 960, 170, { size: 52, color: '#fff2d8', alpha: g.p(t, 0.3, 1.2) * (1 - g.p(t, 3.2, 3.9)), box: true });
      g.text.label('Mỗi lần chạm đất: một tia sáng chói', 960, 170, { size: 46, color: '#ffe0b0', alpha: g.p(t, 3.9, 4.8) * (1 - g.p(t, 8.2, 9)), box: true });
      const ca = g.p(t, 6.8, 7.8) * (1 - g.p(t, 9.4, 10));
      g.text.label('Để lại một cái hố tròn thật to', 1010, 700, { size: 48, color: '#fff2d8', alpha: ca, box: true, line: { x: 1010, y: 860 } });
      g.text.label('Cú đập này nối tiếp cú đập kia...', 960, 170, { size: 48, color: '#ffe9c4', alpha: g.p(t, 9.7, 10.7), box: true });
      return;
    }

    // ====================== b3: cut-away Earth ======================
    if (b === 2) {
      withDrift(g, g.time, 'c02s04-c', 0.012, () => {
        // a calm dark backdrop with faint stars
        ctx.fillStyle = '#05040a'; ctx.fillRect(-300, -300, 2520, 1700);
        g.fx.starfield({ seed: 'c02s04-st', count: 380, t: g.time, twinkle: 0.5, drift: { x: -3, y: 0 } });
        shield(g, S, t, g.p(t, 15.2, 16.4));
        cutaway(g, S, t);
      });
      g.text.label('Hãy cắt đôi Trái Đất ra xem nhé!', 1400, 170, { size: 50, color: '#fff2d8', alpha: g.p(t, 0.3, 1.2) * (1 - g.p(t, 3.2, 3.8)), box: true });
      g.text.label('Sắt nặng chìm xuống, đá nhẹ nổi lên', 1400, 170, { size: 46, color: '#ffe9c4', alpha: g.p(t, 3.4, 4.4) * (1 - g.p(t, 10.4, 11)), box: true });
      const lx = 1180;
      const nm = [['Vỏ', '#c8a090', 330, 8.6, [C.x + C.R * 0.95 * Math.cos(-0.7), C.y + C.R * 0.95 * Math.sin(-0.7)]],
        ['Lớp phủ', '#ffb070', 470, 9.3, [C.x + C.R * 0.62 * Math.cos(-0.2), C.y + C.R * 0.62 * Math.sin(-0.2)]],
        ['Lõi sắt', '#fff0c0', 610, 10.0, [C.x + C.R * 0.1 * Math.cos(0.3), C.y + C.R * 0.1 * Math.sin(0.3)]]];
      for (const [txt, col, y, t0, pt] of nm) g.text.label(txt, lx, y, { size: 56, color: col, align: 'left', alpha: g.p(t, t0, t0 + 0.9), line: { x: pt[0], y: pt[1] }, box: true });
      const sa = g.p(t, 12.2, 13.2) * (1 - g.p(t, 14.6, 15.2));
      if (sa > 0) {
        sunDisc(g, 1330, 760, 56, g.time, { alpha: sa, corona: 0.6 });
        g.text.label('Lõi sắt nóng cỡ bề mặt Mặt Trời', 1640, 760, { size: 38, color: '#fff2d8', alpha: sa, box: true });
      }
      const ha = g.p(t, 15.4, 16.4);
      g.text.label('Tấm khiên vô hình che chở Trái Đất', 1450, 170, { size: 44, color: '#a8dcff', alpha: ha, box: true });
      g.text.label('Sau này, lõi sắt tạo ra nó', 1450, 240, { size: 36, color: '#dfe8ff', alpha: g.p(t, 16.2, 17.2) });
      return;
    }

    // ====================== b4: the surface cools; the first air ======================
    {
      const cool = g.p(t, 0.5, 6.5, 'inOutSine') * 0.92;
      const steam = g.p(t, 7.6, 10, 'inOutSine');
      const haze = g.p(t, 11, 16, 'inOutSine') * 0.5;
      withDrift(g, g.time, 'c02s04-d', 0.012, () => {
        world(g, S, t + 12, { cool, erupt: 1 - 0.3 * steam, steam, haze, craters: true });
      });
      g.text.label('Bề mặt nguội dần, đông thành lớp vỏ đen mỏng', 960, 170, { size: 46, color: '#ffe9c4', alpha: g.p(t, 0.5, 1.5) * (1 - g.p(t, 7.0, 7.7)), box: true });
      soupBowl(g, 330, 650, g.p(t, 3.4, 4.6), g.p(t, 4.2, 7.2), t);
      g.text.label('Núi lửa phì phò thở ra hơi nước và khí', 960, 170, { size: 46, color: '#fff2d8', alpha: g.p(t, 7.8, 8.8) * (1 - g.p(t, 10.8, 11.4)), box: true });
      g.text.label('Bầu không khí đầu tiên của Trái Đất', 960, 170, { size: 50, color: '#fff6e8', alpha: g.p(t, 11.2, 12.2) * (1 - g.p(t, 14.0, 14.6)), box: true });
      const mg = g.p(t, 14.4, 15.4);
      g.text.label('Hơi nước ấy sắp làm nên một phép màu!', 960, 170, { size: 50, color: '#ffe0a0', alpha: mg, box: true });
      if (mg > 0) g.fx.particles({ seed: 'c02s04-magic', count: 36, t: t - 14.4, origin: { x: 960, y: 560 }, originSpread: 500, speed: [10, 50], angle: [-Math.PI / 2 - 0.4, -Math.PI / 2 + 0.4], life: [2, 3.5], size: [3, 7], colors: ['#ffffff', '#cfe8ff', '#ffe9b0'], shape: 'glow', loop: true, alpha: 0.8 * mg });
    }
  },
};
