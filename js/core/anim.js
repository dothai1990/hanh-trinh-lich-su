/**
 * js/core/anim.js — easing, tweening, colour and shake helpers (spec §3.2).
 *
 * Role:      pure math used by scenes through `g` (g.ease, g.p, g.lerp, g.clamp, g.mix,
 *            g.stepped, g.wave, g.shake) and by fx modules (parseColor, rgba).
 * Inputs:    numbers / colours ('#rgb', '#rrggbb', 'rgb()', 'rgba()', [r,g,b], or any css
 *            colour name — names are resolved once through a scratch canvas).
 * Outputs:   numbers, css colour strings, {x,y} offsets.
 * Invariants: every function is pure and deterministic (no Math.random, no clock).
 *            p() is clamped to [0,1]; shake() is 0 outside [t0, t0+dur].
 * Failure:   unknown ease names fall back to inOutCubic; unparseable colours -> white.
 */
import { hashSeed } from './rng.js';

const PI = Math.PI;

export const ease = {
  linear: (x) => x,
  inQuad: (x) => x * x,
  outQuad: (x) => 1 - (1 - x) * (1 - x),
  inOutQuad: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
  inCubic: (x) => x * x * x,
  outCubic: (x) => 1 - Math.pow(1 - x, 3),
  inOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  outBack: (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  outElastic: (x) => (x === 0 ? 0 : x === 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (2 * PI / 3)) + 1),
  inExpo: (x) => (x === 0 ? 0 : Math.pow(2, 10 * x - 10)),
  outExpo: (x) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  inOutSine: (x) => -(Math.cos(PI * x) - 1) / 2,
};

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, p) => a + (b - a) * p;

/** Clamped eased progress of t between t0 and t1. `e` = ease name or function. */
export function p(t, t0, t1, e = 'inOutCubic') {
  const f = typeof e === 'function' ? e : (ease[e] || ease.inOutCubic);
  if (t1 <= t0) return t >= t1 ? 1 : 0;
  return f(clamp((t - t0) / (t1 - t0), 0, 1));
}

/** Quantise time to `fps` steps per second (stop-motion feel). */
export const stepped = (t, fps = 12) => Math.floor(t * fps) / fps;

/** sin(2π·hz·t + phase). */
export const wave = (t, hz, phase = 0) => Math.sin(2 * PI * hz * t + phase);

// ---- colours -------------------------------------------------------------
const colorCache = new Map();
let scratch = null;

/** Parse any css colour (or [r,g,b(,a)]) -> [r,g,b,a] with r,g,b 0..255 and a 0..1. */
export function parseColor(c) {
  if (Array.isArray(c)) return [c[0] | 0, c[1] | 0, c[2] | 0, c.length > 3 ? c[3] : 1];
  const key = String(c);
  const hit = colorCache.get(key);
  if (hit) return hit;
  let out = null;
  let s = key.trim();
  let m = /^#([0-9a-f]{3,8})$/i.exec(s);
  if (!m && typeof document !== 'undefined') {
    // resolve named / hsl colours through the canvas parser (returns #rrggbb or rgba())
    try {
      scratch = scratch || document.createElement('canvas').getContext('2d');
      scratch.fillStyle = '#000';
      scratch.fillStyle = s;
      s = scratch.fillStyle;
      m = /^#([0-9a-f]{3,8})$/i.exec(s);
    } catch (_) { /* ignore */ }
  }
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = h.split('').map((ch) => ch + ch).join('');
    out = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16),
      h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
  } else {
    const r = /rgba?\(([^)]+)\)/i.exec(s);
    if (r) {
      const parts = r[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      out = [parts[0] | 0, parts[1] | 0, parts[2] | 0, parts.length > 3 ? parts[3] : 1];
    }
  }
  if (!out || out.some((v) => Number.isNaN(v))) out = [255, 255, 255, 1];
  if (colorCache.size >= 4096) colorCache.clear(); // mixed colours are unbounded (review m3)
  colorCache.set(key, out);
  return out;
}

/** css rgba() string of colour c with alpha a (multiplied with the colour's own alpha). */
export function rgba(c, a = 1) {
  const [r, g, b, ca] = parseColor(c);
  return `rgba(${r},${g},${b},${clamp(a * ca, 0, 1).toFixed(4)})`;
}

/** Mix two colours by p (0 -> c1, 1 -> c2). Returns css rgb(). */
export function mix(c1, c2, p) {
  const a = parseColor(c1), b = parseColor(c2);
  const q = clamp(p, 0, 1);
  return `rgb(${Math.round(lerp(a[0], b[0], q))},${Math.round(lerp(a[1], b[1], q))},${Math.round(lerp(a[2], b[2], q))})`;
}

/**
 * Decaying screen-shake offset. Zero before t0 and after t0+dur.
 * Returns {x, y} in logical px; amp = peak px; seed varies the pattern.
 */
export function shake(t, t0, dur, amp, seed = 0) {
  if (t < t0 || t > t0 + dur || dur <= 0) return { x: 0, y: 0 };
  const k = 1 - (t - t0) / dur;
  const d = k * k * amp;
  const h = hashSeed(seed);
  const p1 = (h & 0xff) / 40, p2 = ((h >> 8) & 0xff) / 40, p3 = ((h >> 16) & 0xff) / 40;
  return {
    x: d * (0.6 * Math.sin(t * 61 + p1) + 0.4 * Math.sin(t * 97 + p2)),
    y: d * (0.6 * Math.sin(t * 73 + p3) + 0.4 * Math.sin(t * 89 + p1 * 1.7)),
  };
}
