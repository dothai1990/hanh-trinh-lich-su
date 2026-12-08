/**
 * js/core/rng.js — seeded pseudo-random numbers (spec §3.2 `g.rng`).
 *
 * Role:      the ONLY source of randomness for scene rendering. Scenes must never call
 *            Math.random (ADR-0002 deterministic render).
 * Inputs:    a seed — integer or string (strings are hashed with FNV-1a).
 * Outputs:   rng(seed) -> () => number in [0, 1)   (mulberry32)
 *            hashSeed(seed) -> uint32               (also used for cache keys)
 *            range(r, a, b) / pick(r, arr)          small helpers on a generator
 * Invariants: same seed -> same sequence on every machine/browser.
 * Failure:   never throws; undefined/null seeds hash to 0.
 */

/** Hash an int or string seed to an unsigned 32-bit integer. */
export function hashSeed(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return (Math.floor(seed) >>> 0);
  const s = String(seed ?? '');
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32 generator from a uint32 state. */
export function mulberry32(a) {
  let s = a >>> 0;
  return function next() {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seeded generator: rng(seed)() -> [0,1). */
export function rng(seed) {
  return mulberry32(hashSeed(seed));
}

/** Uniform number in [a,b) from generator r. Accepts a [a,b] pair as `a`. */
export function range(r, a, b) {
  if (Array.isArray(a)) { b = a[1]; a = a[0]; }
  return a + (b - a) * r();
}

/** Pick one element of arr using generator r. */
export function pick(r, arr) {
  return arr[Math.floor(r() * arr.length) % arr.length];
}
