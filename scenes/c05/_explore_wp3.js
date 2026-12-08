/**
 * scenes/c05/_explore_wp3.js — helpers for the explore scenes of c05s02 / c05s03 / c05s04
 *                              (iteration 3, work package WP3).
 *
 * Role:      everything the nine explore modules s02x1..s02x3, s03x1..s03x3, s04x1..s04x3 share:
 *            the three parent worlds as backdrops (Jurassic forest, sunny sea / underwater,
 *            Cretaceous meadow — thin wrappers over the chapter `_lib.js`, same look as the
 *            parents), a blueprint "measuring stage", code-drawn props (giraffe, 4-storey house,
 *            ruler, bones, vertebrae, skulls, teeth, baskets, miners, figures, comic panels …)
 *            and a few timing helpers (pop-in, stepped hops, captions that follow the narration).
 * Inputs:    `g` (render API, spec §3.2) or a raw 2D context `c` for functions that bake into
 *            cached layers; logical 1920×1080 px; times in seconds.
 * Outputs:   drawing side effects; a few functions return geometry.
 * Invariants: PURE & DETERMINISTIC (seeded `rng` only, no clock, no DOM); every function restores
 *            ctx state; static art is baked through `g.layer` (cached per scene) and everything
 *            that moves is cheap (≤ ~2,000 particles per frame, no ctx.filter).
 *            ORIGIN OF COPIED CODE (kept in this file, not edited in `_lib.js`):
 *            `atmosphere`/`jurassic` ← scenes/c05/s02.js, `seaFloor`/`underForeground`/`wrapX` ←
 *            scenes/c05/s03.js, `meadow`/`stage` ← scenes/c05/s04.js. Low-level helpers (`animal`,
 *            `puppet`, `envJurassic`, `envCretaceous`, `child`, `bus`, `chip`, …) are IMPORTED
 *            read-only from the same chapter's `_lib.js` (allowed: same chapter, never edited).
 * Failure:   missing image keys are the scene's business (`g.img` throws for undeclared keys);
 *            bad numeric input is clamped.
 */
import * as L from './_lib.js';
import { rng } from '../../js/core/rng.js';

export { L };
export const TAU = Math.PI * 2;
export const W = 1920, H = 1080;
export const FONT = L.FONT;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** Thin a loop count by the adaptive quality level (g.quality = 1 / 0.75 / 0.5). */
export const qn = (g, n) => Math.max(1, Math.round(n * (g.quality || 1)));
export const wrapX = (x0, v, T, span = 3300, off = 700) => ((((x0 + v * T) % span) + span) % span) - off;

// ---------------------------------------------------------------------------------------
// timing helpers
// ---------------------------------------------------------------------------------------

/** Pop-in progress 0..1 with a little overshoot (use as a scale). */
export const pop = (g, t, t0, d = 0.45) => g.p(t, t0, t0 + d, 'outBack');
/** 1 inside [t0,t1] (soft edges), else 0 — a caption window. */
export const win = (g, t, t0, t1, e = 0.5) => g.p(t, t0, t0 + e) * (1 - g.p(t, t1 - e, t1));
/** Stop-motion clock. */
export const sm = (g, t, fps = 10) => g.stepped(t, fps);
/** Smooth 0→1→0 bump between t0 and t1. */
export const bump = (g, t, t0, t1) => Math.sin(Math.PI * g.p(t, t0, t1, 'linear'));

// ---------------------------------------------------------------------------------------
// backdrops
// ---------------------------------------------------------------------------------------

/** Parent atmosphere of c05s02 (light beams, motes, haze). */
export function atmosphereJur(g, T, k = 1) {
  L.beams(g, { x0: 1450, count: 7, angle: 1.95, len: 1250, alpha: 0.12 * k, color: '#fff2c0', t: T, width: 90, seed: 'jur-beams' });
  L.motes(g, T, { count: qn(g, 90), color: '#e8f6c8', alpha: 0.5, wind: 10, y0: 160, y1: 900, seed: 'jur-motes', size: 2.6 });
  g.fx.fog(0.18, '#bfd6c4', { from: 0.5 });
}

/**
 * The Jurassic forest of c05s02 (same env). Returns {cam, env, done()}; draw animals between the
 * construction and `done()` (which draws the near ferns). `dim` darkens it for diagrams.
 */
export function jurassic(g, T, o = {}) {
  const ctx = g.ctx;
  const cam = L.pan(T, { ax: o.ax ?? 30, ay: 6, x: o.x ?? 0 });
  const env = L.envJurassic(g, cam, T);
  env.sky(); env.far(); env.ground(); env.mid();
  if (o.far) o.far(cam);
  env.midFront();
  return { cam, env, done() { env.near(T); if (o.dim) L.wash(g, '#06121a', o.dim); } , ctx };
}

/** Parent seabed + water column of c05s03 (below the surface). Returns the camera. */
export function seaFloor(g, T) {
  const ctx = g.ctx;
  const cam = L.pan(T, { ax: 26, ay: 6 });
  L.underwater(g, T, {});
  L.shafts(g, T, { count: 9, alpha: 0.17, x0: 200, x1: 1750 });
  const bed = L.seabedLayer(g);
  ctx.save();
  L.put(g, bed, cam, 0.6);
  ctx.restore();
  g.fx.fog(0.32, '#0b5a86', { from: 0.35 });
  return cam;
}

export function underForeground(g, T, cam, o = {}) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(cam.x * 1.3, cam.y * 1.3);
  [[60, 1090, 300, '#1f6a45'], [210, 1100, 220, '#2b8656'], [1730, 1095, 330, '#1f6a45'], [1860, 1100, 250, '#2b8656'], [1560, 1100, 190, '#2b8656']].forEach(([x, y, h, c], i) => L.kelp(ctx, x, y, h, T, c, i * 1.9));
  ctx.restore();
  L.motes(g, T, { count: qn(g, o.motes ?? 70), color: '#bff0ff', alpha: 0.35, wind: 8, y0: 80, y1: 1000, seed: 'sea-snow', size: 2.2 });
  L.bubbles(g, T, { count: qn(g, o.bubbles ?? 50), seed: 'bub-a', alpha: 0.5 });
}

/** Sunny sea above the surface (c05s03 look): sky, sun, clouds, coast, sea. Draws up to the water. */
export function aboveSea(g, T, o = {}) {
  const HZ = o.horizon ?? 640;
  const SKY = L.SKY.seaDay;
  const cam = L.pan(T, { ax: 22, ay: 5 });
  L.drawSky(g, SKY, { horizon: HZ + 20 });
  L.sun(g, 1330, 250, 56, SKY, 1);
  L.clouds(g, T, { y0: 90, y1: 440, count: 9, color: '#ffffff', alpha: 0.5, speed: 8, size: 1.15, seed: 'sea-clouds' });
  const coast = L.bake(g, 'sea-coast', 480, 220, (c) => {
    L.ridge(c, 'sea-coast', { base: 668, amp: 70, color: '#5d8fa8', fade: '#9cc7d6', freq: 0.5, bottom: 700 });
    L.ridge(c, 'sea-coast2', { base: 664, amp: 40, color: '#7aa8bb', fade: '#b6d6e0', freq: 1.0, bottom: 700 });
  });
  L.put(g, coast, cam, 0.15);
  L.seaSurface(g, T, { horizon: HZ, pal: SKY, sunX: 1330 });
  return cam;
}

/** The Cretaceous meadow of c05s04. Returns {cam, env, done()} (done draws the near foliage + motes). */
export function meadowBack(g, T, o = {}) {
  const cam = L.pan(T, { ax: o.ax ?? 28, ay: 5 });
  const env = L.envCretaceous(g, cam, T);
  env.sky(); env.far(); env.ground(); env.mid();
  return {
    cam, env,
    done() {
      env.near(T);
      L.motes(g, T, { count: qn(g, 70), color: '#ffe9b0', alpha: 0.45, wind: 24, y0: 200, y1: 900, seed: 'cre-motes', size: 2.4 });
      g.fx.fog(0.1, '#f6d9a0', { from: 0.6 });
      if (o.dim) L.wash(g, '#08101e', o.dim);
    },
  };
}

/** Blueprint "measuring stage" (c05s04 b5 look): dark wash + floor grid + a gold ground line. */
export function stage(g, T, k = 1, o = {}) {
  const ctx = g.ctx;
  const cam = L.pan(T, { ax: 10, ay: 3 });
  const env = L.envCretaceous(g, cam, T);
  env.sky(); env.far(); env.ground(); env.mid();
  L.wash(g, '#08101e', (o.wash ?? 0.8) * Math.min(1, 0.5 + 0.5 * k));
  const GY = o.gy ?? 880;
  ctx.save();
  const fl = ctx.createLinearGradient(0, GY - 180, 0, 1080);
  fl.addColorStop(0, 'rgba(20,34,60,0)');
  fl.addColorStop(0.4, `rgba(24,40,70,${0.65 * k})`);
  fl.addColorStop(1, `rgba(10,16,32,${0.85 * k})`);
  ctx.fillStyle = fl;
  ctx.fillRect(0, GY - 180, W, 1080 - GY + 180);
  ctx.strokeStyle = `rgba(150,190,255,${0.12 * k})`;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 20; i++) { ctx.beginPath(); ctx.moveTo(i * 110 - 40, GY); ctx.lineTo(i * 110 - 40 + (i - 9) * 70, 1080); ctx.stroke(); }
  for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.moveTo(0, GY + j * 55 + j * j * 6); ctx.lineTo(W, GY + j * 55 + j * j * 6); ctx.stroke(); }
  ctx.strokeStyle = `rgba(255,226,168,${0.7 * k})`;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(40, GY); ctx.lineTo(W - 40, GY); ctx.stroke();
  ctx.restore();
  return { cam, GY };
}

/** Flat blueprint / X-ray panel: deep blue gradient, faint grid, soft vignette glow. */
export function blueprint(g, T, o = {}) {
  const ctx = g.ctx;
  const a = o.top ?? '#0b2238', b = o.bottom ?? '#05101c';
  const gr = ctx.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, a);
  gr.addColorStop(1, b);
  ctx.fillStyle = gr;
  ctx.fillRect(-60, -60, W + 120, H + 120);
  ctx.save();
  ctx.strokeStyle = o.line ?? 'rgba(120,200,255,0.07)';
  ctx.lineWidth = 1.5;
  const sx = o.step ?? 90;
  const off = (T * (o.drift ?? 4)) % sx;
  for (let x = -sx + off; x < W + sx; x += sx) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H + sx; y += sx) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
  g.fx.glow(o.gx ?? 960, o.gy ?? 520, o.gr ?? 900, o.glow ?? '#2a78b8', 0.22);
}

// ---------------------------------------------------------------------------------------
// small drawing utilities
// ---------------------------------------------------------------------------------------

/** Rounded rectangle path (no fill/stroke). */
export function rr(c, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + q, y);
  c.arcTo(x + w, y, x + w, y + h, q);
  c.arcTo(x + w, y + h, x, y + h, q);
  c.arcTo(x, y + h, x, y, q);
  c.arcTo(x, y, x + w, y, q);
  c.closePath();
}

/** A bone: thick round-capped line with a knob at each end. */
export function bone(c, x0, y0, x1, y1, w, color = '#f4ead2', shade = 'rgba(120,96,60,0.55)') {
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = shade;
  c.lineWidth = w + 3;
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  c.fillStyle = color;
  const k = w * 0.78, a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
  for (const [px, py] of [[x0, y0], [x1, y1]]) {
    for (const s of [-1, 1]) {
      c.beginPath(); c.arc(px + Math.cos(a) * k * s * 0.55, py + Math.sin(a) * k * s * 0.55, k * 0.62, 0, TAU); c.fill();
    }
  }
  c.restore();
}

/** Glow ring + "?" free speech bubble helper: a round thought bubble with a tail of three dots. */
export function thought(g, x, y, r, alpha = 1, tailTo = null) {
  if (alpha <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha = clamp(alpha, 0, 1);
  c.fillStyle = 'rgba(255,255,255,0.93)';
  c.strokeStyle = 'rgba(70,60,50,0.9)';
  c.lineWidth = 4;
  const lobes = 9;
  c.beginPath();
  for (let i = 0; i < lobes; i++) {
    const a0 = (i / lobes) * TAU, a1 = ((i + 1) / lobes) * TAU;
    const am = (a0 + a1) / 2;
    c.arc(x + Math.cos(am) * r * 0.82, y + Math.sin(am) * r * 0.62, r * 0.26, a0 - 0.2, a1 + 0.2);
  }
  c.closePath();
  c.fill(); c.stroke();
  c.beginPath(); c.ellipse(x, y, r * 0.86, r * 0.66, 0, 0, TAU); c.fill();
  if (tailTo) {
    for (let i = 0; i < 3; i++) {
      const u = (i + 1) / 4;
      const px = x + (tailTo.x - x) * (0.55 + 0.4 * u), py = y + (tailTo.y - y) * (0.55 + 0.4 * u);
      c.beginPath(); c.arc(px, py, r * (0.1 - 0.025 * i), 0, TAU); c.fill(); c.stroke();
    }
  }
  c.restore();
}

/** Vertical ruler growing from the ground: tick per metre, longer every 5, labels on 5/10/15. */
export function ruler(g, x, gy, ppm, metres, k = 1, o = {}) {
  if (k <= 0) return;
  const c = g.ctx;
  const top = gy - metres * ppm * k;
  c.save();
  c.globalAlpha = clamp(k * 1.6, 0, 1);
  c.strokeStyle = o.color ?? '#ffe2a8';
  c.fillStyle = o.color ?? '#ffe2a8';
  c.lineWidth = 4;
  c.beginPath(); c.moveTo(x, gy); c.lineTo(x, top); c.stroke();
  c.font = `700 ${o.size ?? 28}px ${FONT}`;
  c.textBaseline = 'middle';
  c.textAlign = o.side === 'right' ? 'left' : 'right';
  for (let m = 0; m <= metres * k; m++) {
    const y = gy - m * ppm;
    const long = m % 5 === 0;
    const len = long ? 30 : 16;
    c.lineWidth = long ? 4 : 2.5;
    c.beginPath();
    const dir = o.side === 'right' ? 1 : -1;
    c.moveTo(x, y); c.lineTo(x + dir * len, y); c.stroke();
    if (long && m > 0) {
      c.shadowColor = 'rgba(0,0,0,0.8)'; c.shadowBlur = 6;
      c.fillText(`${m} m`, x + dir * (len + 8), y);
      c.shadowBlur = 0;
    }
  }
  c.restore();
}

/** Giraffe silhouette (facing left), h = ground → head top in px. t = clock for leg swing. */
export function giraffe(g, x, y, h, o = {}) {
  const c = g.ctx;
  const { alpha = 1, t = 0, walk = 0, flip = false, body = '#e6ad45', spot = '#a15d1f' } = o;
  if (alpha <= 0) return;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.scale((flip ? -1 : 1) * h, h);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const sw = walk * Math.sin(t * 7);
  // far legs, body, near legs
  const leg = (lx, ph, col) => {
    c.strokeStyle = col; c.lineWidth = 0.03;
    c.beginPath(); c.moveTo(lx, -0.4); c.lineTo(lx + 0.014 * sw * ph, -0.2); c.lineTo(lx + 0.03 * sw * ph, -0.012); c.stroke();
    c.strokeStyle = '#4a3320'; c.lineWidth = 0.034;
    c.beginPath(); c.moveTo(lx + 0.03 * sw * ph, -0.02); c.lineTo(lx + 0.032 * sw * ph, -0.004); c.stroke();
  };
  leg(-0.12, -1, '#c98e36'); leg(0.12, -1, '#c98e36');
  c.fillStyle = body;
  c.beginPath(); c.ellipse(0.02, -0.43, 0.2, 0.095, 0.03, 0, TAU); c.fill();
  // neck (tapered polygon)
  c.beginPath();
  c.moveTo(-0.15, -0.52); c.lineTo(-0.19, -0.93); c.lineTo(-0.255, -0.92); c.lineTo(-0.2, -0.5); c.lineTo(-0.1, -0.4); c.closePath();
  c.fill();
  // head + muzzle + ossicones + ear
  c.beginPath(); c.ellipse(-0.235, -0.955, 0.05, 0.024, -0.35, 0, TAU); c.fill();
  c.strokeStyle = '#6a4222'; c.lineWidth = 0.008;
  c.beginPath(); c.moveTo(-0.21, -0.975); c.lineTo(-0.205, -1.0); c.moveTo(-0.222, -0.978); c.lineTo(-0.225, -1.0); c.stroke();
  c.fillStyle = '#6a4222';
  c.beginPath(); c.arc(-0.205, -1.002, 0.006, 0, TAU); c.arc(-0.225, -1.002, 0.006, 0, TAU); c.fill();
  c.fillStyle = '#1a1208'; c.beginPath(); c.arc(-0.222, -0.962, 0.0065, 0, TAU); c.fill();
  // tail
  c.strokeStyle = body; c.lineWidth = 0.012;
  c.beginPath(); c.moveTo(0.2, -0.46); c.quadraticCurveTo(0.235, -0.38, 0.225, -0.28 + 0.02 * Math.sin(t * 3)); c.stroke();
  c.fillStyle = '#4a3320'; c.beginPath(); c.ellipse(0.226, -0.265 + 0.02 * Math.sin(t * 3), 0.011, 0.024, 0, 0, TAU); c.fill();
  // spots
  c.fillStyle = spot;
  const sp = [[-0.16, -0.62, .02], [-0.18, -0.75, .018], [-0.2, -0.86, .015], [-0.14, -0.5, .022], [-0.06, -0.45, .024], [0.03, -0.47, .026], [0.1, -0.42, .023], [0.15, -0.46, .02], [-0.02, -0.39, .018], [0.07, -0.37, .016], [-0.15, -0.69, .016]];
  for (const [sx, sy, sr] of sp) { c.beginPath(); c.ellipse(sx, sy, sr, sr * 0.8, 0.5, 0, TAU); c.fill(); }
  leg(-0.075, 1, body); leg(0.155, 1, body);
  c.restore();
}

/** 4-storey house outline (blueprint style), h = ground → roof tip in px. */
export function house4(g, x, y, h, alpha = 1) {
  if (alpha <= 0) return;
  const c = g.ctx;
  const w = h * 0.72, wall = h * 0.8, fl = wall / 4;
  c.save();
  c.globalAlpha = clamp(alpha, 0, 1);
  c.translate(x, y);
  c.fillStyle = 'rgba(255,226,168,0.10)';
  c.strokeStyle = '#ffe2a8';
  c.lineWidth = 4; c.lineJoin = 'round';
  c.beginPath(); c.rect(-w / 2, -wall, w, wall); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-w / 2 - 14, -wall); c.lineTo(0, -h); c.lineTo(w / 2 + 14, -wall); c.closePath(); c.fill(); c.stroke();
  c.lineWidth = 2.5;
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-w / 2, -fl * i); c.lineTo(w / 2, -fl * i); c.stroke(); }
  c.fillStyle = 'rgba(255,238,190,0.5)';
  for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) {
    if (f === 0 && k === 1) continue;
    c.fillRect(-w / 2 + w * (0.12 + 0.3 * k), -fl * (f + 1) + fl * 0.2, w * 0.2, fl * 0.5);
  }
  c.fillStyle = 'rgba(255,200,120,0.6)';
  c.fillRect(-w * 0.1, -fl * 0.75, w * 0.2, fl * 0.75);
  c.restore();
}

/** Standing child (1.2 m) with a soft gold halo so it reads on any backdrop. */
export function kid(g, x, y, h, o = {}) {
  const a = o.alpha ?? 1;
  if (a <= 0) return;
  g.fx.glow(x, y - h * 0.5, h * 1.1, '#ffe2a8', 0.32 * a);
  L.child(g, x, y, h, { t: o.t ?? 0, wave: !!o.wave, alpha: a, color: '#fff0cf', rim: '#2a1a40' });
}

/** Dashed horizontal level line from x0 to x1 at y, optional end label. */
export function levelLine(g, x0, x1, y, k = 1, o = {}) {
  if (k <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha = clamp(k, 0, 1);
  c.strokeStyle = o.color ?? '#ffe2a8';
  c.lineWidth = o.w ?? 3;
  c.setLineDash([16, 10]);
  c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + (x1 - x0) * clamp(k, 0, 1), y); c.stroke();
  c.restore();
}

/** Four-point sparkle star. */
export function star(g, x, y, r, a = 1, color = '#fff6d0') {
  if (a <= 0 || r <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha = clamp(a, 0, 1);
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * TAU - Math.PI / 2, rad = i % 2 ? r * 0.28 : r;
    c.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
  }
  c.closePath(); c.fill();
  c.restore();
}

/** Soft translucent plate behind a diagram (rounded panel). */
export function panel(g, x, y, w, h, a = 0.55, border = 'rgba(255,226,168,0.55)', fill = '#08101e') {
  if (a <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha = clamp(a, 0, 1);
  c.fillStyle = fill;
  rr(c, x, y, w, h, 26); c.fill();
  c.strokeStyle = border; c.lineWidth = 3;
  c.stroke();
  c.restore();
}

/** A big number card: icon-less "90 %" style stamp that pops in. `k` = pop progress. */
export function numberCard(g, x, y, w, big, small, k, o = {}) {
  if (k <= 0) return;
  const c = g.ctx;
  const h = o.h ?? 190;
  c.save();
  c.translate(x, y);
  c.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k);
  c.globalAlpha = clamp(k * 1.5, 0, 1);
  c.fillStyle = 'rgba(8,16,34,0.82)';
  rr(c, -w / 2, -h / 2, w, h, 28); c.fill();
  c.strokeStyle = o.border ?? '#ffb347'; c.lineWidth = 4; c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 8;
  c.fillStyle = o.color ?? '#ffe2a8';
  c.font = `800 ${o.bigSize ?? 84}px ${FONT}`;
  c.fillText(big, 0, -h * 0.12);
  c.fillStyle = '#fff3dc';
  c.font = `600 ${o.smallSize ?? 30}px ${FONT}`;
  c.fillText(small, 0, h * 0.28);
  c.restore();
}

/** Sparse dust motes on a flat panel (cheap). */
export function dustMotes(g, T, color = '#cfe8ff', n = 40, alpha = 0.35, seed = 'dm') {
  L.motes(g, T, { count: n, color, alpha, wind: 6, y0: 100, y1: 980, seed, size: 2.2 });
}

/** Baked rock-strata cliff block: x0,y0,w,h in px. kind selects the palette. */
const STRATA = {
  lias: ['#6f7b84', '#5d6a74', '#808b92', '#4e5a63', '#76828a'],
  redrock: ['#c9805a', '#b46a46', '#d89a6a', '#a35c3c', '#c58a62'],
  chalk: ['#ece6d4', '#dcd5c0', '#f3efe0', '#cfc7b0', '#e5dec8'],
  utah: ['#c8a173', '#b88a5a', '#d4b283', '#a8784c', '#c29a6b'],
};
export function strataBlock(c, x0, y0, w, h, kind, seed) {
  const pal = STRATA[kind] || STRATA.lias;
  const r = rng(seed);
  c.save();
  c.beginPath(); c.rect(x0, y0, w, h); c.clip();
  let y = y0;
  let i = 0;
  while (y < y0 + h) {
    const lh = 24 + r() * 52;
    c.fillStyle = pal[i % pal.length];
    c.beginPath();
    c.moveTo(x0, y);
    for (let x = 0; x <= w; x += 40) c.lineTo(x0 + x, y + Math.sin(x * 0.006 + i) * 5 + (r() - 0.5) * 4);
    for (let x = w; x >= 0; x -= 40) c.lineTo(x0 + x, y + lh + Math.sin(x * 0.006 + i + 1) * 5);
    c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.12)';
    c.fillRect(x0, y + lh - 3, w, 3);
    y += lh; i++;
  }
  // speckle
  for (let k = 0; k < Math.floor(w * h / 1400); k++) {
    c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.12)';
    const s = 2 + r() * 6;
    c.beginPath(); c.ellipse(x0 + r() * w, y0 + r() * h, s * 1.6, s, 0, 0, TAU); c.fill();
  }
  // left-to-right light falloff
  const gr = c.createLinearGradient(x0, 0, x0 + w, 0);
  gr.addColorStop(0, 'rgba(255,240,200,0.14)'); gr.addColorStop(1, 'rgba(0,0,20,0.25)');
  c.fillStyle = gr; c.fillRect(x0, y0, w, h);
  c.restore();
}

/** Person silhouette (explorer / scientist / miner): feet at (x,y), height h. kind: 'woman'|'man'|'girl'. */
export function person(g, x, y, h, o = {}) {
  const { alpha = 1, color = '#16121c', rim = 'rgba(255,214,150,0.8)', kind = 'man', t = 0, point = 0, hat = true, tool = null, facing = 1 } = o;
  if (alpha <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.scale(facing * h / 100, h / 100);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const sway = Math.sin(t * 1.3) * 0.6;
  const draw = (col, grow) => {
    c.strokeStyle = col; c.fillStyle = col;
    c.lineWidth = 6 + grow;
    c.beginPath(); c.moveTo(-3.5, -42); c.lineTo(-4.2, -2); c.moveTo(3.5, -42); c.lineTo(4.2, -2); c.stroke();
    if (kind === 'woman' || kind === 'girl') {
      c.beginPath(); c.moveTo(-8, -72); c.quadraticCurveTo(-13, -50, -14, -30); c.lineTo(14, -30); c.quadraticCurveTo(13, -50, 8, -72); c.closePath(); c.fill();
    } else {
      c.beginPath(); c.moveTo(-9.5, -73); c.quadraticCurveTo(-11, -58, -9, -43); c.lineTo(9, -43); c.quadraticCurveTo(11, -58, 9.5, -73); c.closePath(); c.fill();
    }
    c.lineWidth = 4.6 + grow;
    c.beginPath(); c.moveTo(0, -74); c.lineTo(sway * 0.3, -78); c.stroke();
    c.beginPath(); c.ellipse(sway * 0.3, -86, 8.4 + grow * 0.4, 9.4 + grow * 0.4, 0, 0, TAU); c.fill();
    if (hat) {
      c.beginPath(); c.ellipse(sway * 0.3, -93, 14 + grow * 0.5, 3.2 + grow * 0.3, 0, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(sway * 0.3, -95, 7.6 + grow * 0.3, 5.2 + grow * 0.3, 0, Math.PI, TAU); c.fill();
    }
    c.lineWidth = 5 + grow;
    c.beginPath();
    c.moveTo(-9, -71); c.lineTo(-13, -50 + sway);
    c.moveTo(9, -71);
    if (point > 0) c.lineTo(9 + 24 * point, -71 + 16 * point - 9 * (1 - point)); else c.lineTo(14, -50 - sway);
    c.stroke();
  };
  draw(rim, 3);
  draw(color, 0);
  if (tool === 'hammer') {
    c.strokeStyle = '#6a4a28'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(14, -50); c.lineTo(24, -66); c.stroke();
    c.strokeStyle = '#9aa3ad'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(19, -69); c.lineTo(29, -63); c.stroke();
  }
  c.restore();
}

/**
 * T-rex skull in side view (facing LEFT), drawn as fossil bone. (x,y) = centre, len = snout tip → back of skull in px.
 * o: {color, edge, alpha, rot, jaw (0..1 mouth opening), teeth}.
 */
export function trexSkull(g, x, y, len, o = {}) {
  const c = g.ctx;
  const { color = '#e8dcbc', edge = 'rgba(70,55,35,0.85)', alpha = 1, rot = 0, jaw = 0.0, shade = true } = o;
  if (alpha <= 0) return;
  c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.rotate(rot); c.scale(len, len * 1.22);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const gr = c.createLinearGradient(0, -0.22, 0, 0.18);
  gr.addColorStop(0, shade ? '#f5ebcf' : color); gr.addColorStop(1, shade ? '#bda878' : color);
  c.fillStyle = gr; c.strokeStyle = edge; c.lineWidth = 0.007;
  // lower jaw first (behind), rotated about the jaw joint
  c.save(); c.translate(0.2, 0.1); c.rotate(jaw * 0.35); c.translate(-0.2, -0.1);
  c.beginPath(); c.moveTo(-0.5, 0.05); c.lineTo(-0.1, 0.07); c.lineTo(0.2, 0.08); c.quadraticCurveTo(0.26, 0.13, 0.16, 0.17); c.lineTo(-0.1, 0.15); c.quadraticCurveTo(-0.38, 0.12, -0.5, 0.075); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#fffbea'; c.lineWidth = 0.003;
  for (let i = 0; i < 11; i++) { const u = i / 10, px = -0.47 + u * 0.36; c.beginPath(); c.moveTo(px - 0.008, 0.055 + u * 0.01); c.lineTo(px, 0.01 + u * 0.012); c.lineTo(px + 0.008, 0.055 + u * 0.01); c.closePath(); c.fill(); c.stroke(); }
  c.restore();
  // cranium + snout
  c.fillStyle = gr; c.strokeStyle = edge; c.lineWidth = 0.007;
  c.beginPath(); c.moveTo(-0.5, 0.04); c.lineTo(-0.48, -0.05); c.quadraticCurveTo(-0.42, -0.1, -0.3, -0.115); c.quadraticCurveTo(-0.12, -0.13, 0.0, -0.17); c.quadraticCurveTo(0.12, -0.22, 0.24, -0.2); c.quadraticCurveTo(0.36, -0.14, 0.38, 0.0); c.quadraticCurveTo(0.36, 0.1, 0.22, 0.12); c.lineTo(0.12, 0.08); c.lineTo(-0.1, 0.065); c.lineTo(-0.5, 0.045); c.closePath(); c.fill(); c.stroke();
  // openings: eye socket, front window, nostril
  c.fillStyle = '#2a2016';
  c.beginPath(); c.ellipse(0.05, -0.09, 0.034, 0.042, 0.1, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-0.25, -0.07); c.lineTo(-0.1, -0.1); c.lineTo(-0.1, -0.015); c.lineTo(-0.22, -0.02); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(-0.42, -0.04, 0.02, 0.012, -0.2, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(0.2, -0.04, 0.02, 0.05, 0, 0, TAU); c.fill();
  // upper teeth
  c.fillStyle = '#fffbea'; c.strokeStyle = edge; c.lineWidth = 0.003;
  for (let i = 0; i < 11; i++) { const u = i / 10, px = -0.47 + u * 0.36; c.beginPath(); c.moveTo(px - 0.009, 0.05 + u * 0.012); c.lineTo(px + 0.002, 0.1 + u * 0.01 + 0.012 * jaw); c.lineTo(px + 0.009, 0.05 + u * 0.012); c.closePath(); c.fill(); c.stroke(); }
  c.restore();
}
