/**
 * js/fx/particles.js — analytic particles and falling weather (spec §3.2).
 *
 * Role:      stateless particle effects: every particle position is a closed-form function
 *            of t, so any frame can be rendered directly (deterministic, seekable).
 * Inputs:    g + options (logical px, seconds).
 *   particles(g, {seed=1, count=120, t=0, origin={x:960,y:540}, speed=[80,320] (px/s),
 *     angle=[0,2π] (rad, 0 = right, π/2 = down), life=[1,2.5] (s), size=[2,6] (px radius),
 *     colors=['#fff'], gravity=0 (px/s², +down), drag=0 (1/s), blend='lighter',
 *     loop=false, emitOver=0 (s; births spread over this window), alpha=1,
 *     shape='dot'|'spark'|'glow', originSpread=0 (px radius of birth area), fade='out'|'inout',
 *     thin=1 (0..1 share of the table drawn; set by g.fx from the quality level, see keep())})
 *       loop=true: each particle is reborn every (its life [+ emitOver]) — a steady emitter.
 *   fall(g, {seed=1, count=180, t=0, kind='dust'|'ash'|'snow'|'rain'|'ember', alpha=1, wind=0, thin=1})
 *       Screen-space weather that wraps forever (ember rises).
 * Outputs:   draws on g.ctx.
 * Invariants: no stored state; tables memoised per seed/count (read-only).
 *            Keep count×calls ≤ ~2,500 particles per frame (spec §5).
 * Failure:   count <= 0 / alpha <= 0 -> nothing drawn.
 */
import { rng, range } from '../core/rng.js';
import { clamp } from '../core/anim.js';
import { glowSprite } from '../core/canvas.js';

const TAU = Math.PI * 2;
const tables = new Map();

/** Stable thinning: index i survives when frac(i·φ) < thin (evenly spread over the table,
 *  so emission timing and layout keep their shape with fewer particles). */
export const keep = (i, thin) => ((i * 0.6180339887498949) % 1) < thin;

function table(key, count, make) {
  let tab = tables.get(key);
  if (tab && tab.length === count) return tab;
  const r = rng(key);
  tab = [];
  for (let i = 0; i < count; i++) tab.push(make(r, i));
  tables.set(key, tab);
  if (tables.size > 256) tables.delete(tables.keys().next().value);
  return tab;
}

export function particles(g, o = {}) {
  const {
    seed = 1, count = 120, t = 0, origin = { x: g.W / 2, y: g.H / 2 }, speed = [80, 320],
    angle = [0, TAU], life = [1, 2.5], size = [2, 6], colors = ['#ffffff'], gravity = 0,
    drag = 0, blend = 'lighter', loop = false, emitOver = 0, alpha = 1, shape = 'dot',
    originSpread = 0, fade = 'out', thin = 1,
  } = o;
  if (count <= 0 || alpha <= 0) return;
  const key = `p:${seed}:${count}:${speed}:${angle}:${life}:${size}:${colors.join("|")}:${emitOver}:${loop}:${originSpread}`;
  const tab = table(key, count, (r, i) => {
    const L = range(r, life);
    const birth = emitOver > 0 ? (i / count) * emitOver + r() * (emitOver / count) : (loop ? r() * L : 0);
    const sa = r() * TAU, sr = Math.sqrt(r()) * originSpread;
    return {
      L, birth, v: range(r, speed), a: range(r, angle), s: range(r, size),
      c: colors[Math.floor(r() * colors.length) % colors.length],
      ox: Math.cos(sa) * sr, oy: Math.sin(sa) * sr, wob: r() * TAU,
    };
  });
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = blend;
  for (let i = 0; i < tab.length; i++) {
    if (thin < 1 && !keep(i, thin)) continue;
    const q = tab[i];
    let age = t - q.birth;
    if (loop) {
      // reborn every `per` seconds; per ≥ life so a particle never overlaps itself
      const per = Math.max(q.L, emitOver);
      age = t < q.birth ? -1 : ((t - q.birth) % per);
    }
    if (age < 0 || age > q.L) continue;
    const k = age / q.L;
    const dist = drag > 0 ? (q.v * (1 - Math.exp(-drag * age))) / drag : q.v * age;
    const x = origin.x + q.ox + Math.cos(q.a) * dist;
    const y = origin.y + q.oy + Math.sin(q.a) * dist + 0.5 * gravity * age * age;
    let a = fade === 'inout' ? Math.sin(Math.PI * k) : (1 - k * k) * clamp(age / 0.08, 0, 1);
    a = clamp(a * alpha, 0, 1);
    if (a < 0.01) continue;
    const s = q.s * (1 - 0.5 * k);
    ctx.globalAlpha = a;
    if (shape === 'glow') {
      const gs = s * 4;
      ctx.drawImage(glowSprite(q.c), x - gs, y - gs, gs * 2, gs * 2);
    } else if (shape === 'spark') {
      // streak along the instantaneous velocity
      const vel = drag > 0 ? q.v * Math.exp(-drag * age) : q.v;
      const vx = Math.cos(q.a) * vel, vy = Math.sin(q.a) * vel + gravity * age;
      const len = Math.min(60, Math.hypot(vx, vy) * 0.05) + s;
      const m = Math.hypot(vx, vy) || 1;
      ctx.strokeStyle = q.c;
      ctx.lineWidth = Math.max(0.8, s * 0.6);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - (vx / m) * len, y - (vy / m) * len);
      ctx.stroke();
    } else {
      ctx.fillStyle = q.c;
      if (s < 1.5) ctx.fillRect(x - s, y - s, s * 2, s * 2);
      else { ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill(); }
    }
  }
  ctx.restore();
}

const FALL = {
  dust: { v: [8, 30], size: [1, 3.2], color: ['#e8c890', '#f5deb3', '#c8a070'], sway: 18, glow: true },
  ash: { v: [30, 70], size: [1.5, 4], color: ['#9a948c', '#6f6a64', '#c0b8ac'], sway: 30, glow: false },
  snow: { v: [40, 90], size: [1.5, 4.5], color: ['#ffffff', '#e8f0ff'], sway: 26, glow: false },
  rain: { v: [900, 1300], size: [1, 1.8], color: ['#a8c4e0', '#c8dcf0'], sway: 0, glow: false },
  ember: { v: [-90, -40], size: [1.2, 3.2], color: ['#ffb347', '#ff7b22', '#ffd27a'], sway: 24, glow: true },
};

export function fall(g, o = {}) {
  const { seed = 1, count = 180, t = 0, kind = 'dust', alpha = 1, wind = 0, thin = 1 } = o;
  if (count <= 0 || alpha <= 0) return;
  const spec = FALL[kind] || FALL.dust;
  const tab = table(`f:${kind}:${seed}:${count}`, count, (r) => ({
    x: r() * g.W, y: r() * (g.H + 80), v: range(r, spec.v), s: range(r, spec.size),
    c: spec.color[Math.floor(r() * spec.color.length) % spec.color.length],
    ph: r() * TAU, hz: 0.1 + r() * 0.35, a: 0.35 + 0.65 * r(),
  }));
  const ctx = g.ctx;
  const H = g.H + 80, W = g.W + 80;
  ctx.save();
  ctx.globalCompositeOperation = spec.glow ? 'lighter' : 'source-over';
  for (let i = 0; i < tab.length; i++) {
    if (thin < 1 && !keep(i, thin)) continue;
    const f = tab[i];
    const y = ((f.y + f.v * t) % H + H) % H - 40;
    const sway = spec.sway * Math.sin(TAU * f.hz * t + f.ph);
    const x = ((f.x + wind * t * (0.6 + f.a * 0.4) + sway) % W + W) % W - 40;
    ctx.globalAlpha = clamp(alpha * f.a, 0, 1);
    if (kind === 'rain') {
      ctx.strokeStyle = f.c;
      ctx.lineWidth = f.s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - wind * 0.03, y - 28);
      ctx.stroke();
    } else if (spec.glow) {
      const gs = f.s * 3.5;
      ctx.drawImage(glowSprite(f.c), x - gs, y - gs, gs * 2, gs * 2);
    } else {
      ctx.fillStyle = f.c;
      ctx.beginPath();
      if (kind === 'ash') ctx.ellipse(x, y, f.s * 1.4, f.s * 0.7, f.ph + t * 0.8, 0, TAU);
      else ctx.arc(x, y, f.s, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}
