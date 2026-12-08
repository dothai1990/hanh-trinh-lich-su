/**
 * js/core/quality.js — adaptive render quality (iteration-2 spec §1 "Adaptive quality").
 *
 * Role:      pick how expensive frames may be, so tablets stay smooth.
 * Levels:    high   backing store ≤ 2× DPR / 2560 px, g.quality 1,    particles ×1,   grain on
 *            medium backing store ≤ 1.25×   / 1920 px, g.quality 0.75, particles ×1,   grain on
 *            low    backing store ≤ 1×      / 1280 px, g.quality 0.5,  particles ×0.6, grain off
 * Inputs:    user mode (settings key `quality` in htls.settings.v1, via store.js):
 *              'auto' (Tự động, default) | 'high' (Cao) | 'low' (Tiết kiệm)
 *            URL override ?quality=high|medium|low (honoured in app, still and check modes;
 *              beats the user mode, never persisted).
 *            Frame intervals fed to a FrameGovernor (auto mode only).
 * Outputs:   LEVELS, MODES, MODE_LABELS, urlLevel(), getMode(), setMode(m), currentLevel(),
 *            levelName(), applyToG(g), new FrameGovernor({onChange}) with sample(ms), hold(ms).
 *            g.quality (1/0.75/0.5) and g.qualityLevel (level object) are set by applyToG;
 *            stage.js scales particle counts and skips grain from g.qualityLevel.
 * Auto rule: average frame interval over a ~2 s window > 22 ms -> step down one level
 *            (high -> medium -> low). Never steps up during a session (no flapping). The
 *            learned level is remembered per device in localStorage 'htls.quality.v1'
 *            (try/catch) and forgotten when the user picks "Tự động" again.
 *            Samples > 250 ms (hidden tab, GC, first-frame bake) and samples during hold()
 *            windows (beat start, resize, level change) are ignored. A window whose intervals are
 *            rock steady around 33 ms (std dev < 2 ms: a 30 fps display / battery-saver cap) is
 *            not "slow" and does not step down.
 * Invariants: rendering stays deterministic per level (particle subsets are stable).
 * Failure:   storage blocked -> in-memory only; unknown values fall back to 'auto'/'high'.
 */
import { getSettings, setSetting } from './store.js';

export const LEVELS = {
  high: { name: 'high', maxDpr: 2, maxW: 2560, q: 1, particles: 1, grain: true },
  medium: { name: 'medium', maxDpr: 1.25, maxW: 1920, q: 0.75, particles: 1, grain: true },
  low: { name: 'low', maxDpr: 1, maxW: 1280, q: 0.5, particles: 0.6, grain: false },
};
const ORDER = ['high', 'medium', 'low'];
export const MODES = ['auto', 'high', 'low'];
export const MODE_LABELS = { auto: 'Tự động', high: 'Cao', low: 'Tiết kiệm' };
const LK = 'htls.quality.v1';

let learned = null; // auto mode's current level name

function readLearned() {
  try {
    const v = JSON.parse(window.localStorage.getItem(LK) || 'null');
    return v && LEVELS[v.level] ? v.level : null;
  } catch (_) { return null; }
}
function writeLearned(level) {
  try {
    if (level) window.localStorage.setItem(LK, JSON.stringify({ level }));
    else window.localStorage.removeItem(LK);
  } catch (_) { /* blocked storage: memory only */ }
}

export function urlLevel() {
  try {
    const v = new URLSearchParams(location.search).get('quality');
    return v && LEVELS[v] ? v : null;
  } catch (_) { return null; }
}

export function getMode() {
  const m = getSettings().quality;
  return MODES.includes(m) ? m : 'auto';
}

export function setMode(m) {
  if (!MODES.includes(m)) m = 'auto';
  setSetting('quality', m);
  if (m === 'auto') { learned = null; writeLearned(null); }
}

/** Name of the level in force: URL override > user choice > auto-learned > 'high'. */
export function levelName() {
  const u = urlLevel();
  if (u) return u;
  const m = getMode();
  if (m !== 'auto') return m;
  if (!learned) learned = readLearned() || 'high';
  return learned;
}

export const currentLevel = () => LEVELS[levelName()];

export function applyToG(g) {
  const L = currentLevel();
  g.qualityLevel = L;
  g.quality = L.q;
  return L;
}

/** True when the auto governor may change levels right now. */
export const autoActive = () => !urlLevel() && getMode() === 'auto';

export class FrameGovernor {
  constructor({ onChange = () => {}, windowMs = 2000, limitMs = 22 } = {}) {
    Object.assign(this, { onChange, windowMs, limitMs });
    this.sum = 0; this.sumSq = 0; this.n = 0; this.holdUntil = 0; this.elapsed = 0;
  }

  /** Ignore samples for the next `ms` of sampled time (beat start, resize, level change). */
  hold(ms = 1000) { this.holdUntil = this.elapsed + ms; this.sum = 0; this.sumSq = 0; this.n = 0; }

  /** Feed one frame interval in ms. Returns the new level name when it stepped down. */
  sample(dt) {
    if (!(dt > 0) || dt > 250) return null;
    this.elapsed += dt;
    if (this.elapsed < this.holdUntil || !autoActive()) return null;
    this.sum += dt; this.sumSq += dt * dt; this.n++;
    if (this.sum < this.windowMs) return null;
    const avg = this.sum / this.n;
    const std = Math.sqrt(Math.max(0, this.sumSq / this.n - avg * avg));
    this.sum = 0; this.sumSq = 0; this.n = 0;
    if (avg <= this.limitMs) return null;
    // A rock-steady ~30 fps (33 ms, std dev < 2 ms) is a display or battery-saver cap (iPad Low Power
    // Mode, 30 Hz panels), not slow drawing, and the stop-motion look (8-12 fps steps) does not need
    // more: do not step down (and never persist "low") for it (review m3 of iteration 2).
    if (std < 2 && avg >= 30 && avg <= 36) return null;
    const i = ORDER.indexOf(levelName());
    if (i < 0 || i >= ORDER.length - 1) return null;
    learned = ORDER[i + 1];
    writeLearned(learned);
    this.hold(1500);
    try { this.onChange(learned, avg); } catch (e) { console.warn('quality onChange', e); }
    return learned;
  }
}

/** Scale a particle count for the level (stable: never below 1 when count > 0). */
export function scaleCount(count, L) {
  if (!L || L.particles === 1 || !(count > 0)) return count;
  return Math.max(1, Math.round(count * L.particles));
}
