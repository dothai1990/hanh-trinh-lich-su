/**
 * js/core/stage.js — the render API `g` and frame drawing (spec §3.1, §3.2, §5).
 *
 * Role:      build `g` for a scene bundle on a 2D context, and draw one frame:
 *            clear to black -> scene.render(g, b, t, S) -> vignette + grain (per style).
 *            Also sizes a canvas as a 16:9 letterboxed, HiDPI-crisp stage.
 * Inputs:    makeG(ctx, bundle, scale, {thumb}) — scale = backing px per logical px (1920 wide);
 *            thumb:true marks a chapter-card thumbnail (g.thumb): the era plate is skipped there
 *            because its 46 px text becomes unreadable micro-text at 480 px.
 *            drawFrame(g, bundle, b, t, {overlay=true, composite=false}) — b = -1 intro or beat
 *            index. Iteration 5:
 *              - recap beats (beat.recap without custom, js/core/recap.js) draw the engine
 *                montage instead of the scene's render (and instead of render3d);
 *              - 3D scenes (mod.mode === '3d', js/core/three3d.js): bundle.three is the host
 *                (set by the caller before the first frame). Layered mode (default: live
 *                player, stills) renders the WebGL canvas that sits UNDER the 2D canvas and
 *                clears the 2D canvas to transparent before the 2D overlay render;
 *                composite:true (check mode, recap cards, thumbnails) draws the WebGL frame
 *                into this 2D context first, so one canvas holds the whole picture.
 *                Without a working host the friendly drawNo3d frame is drawn instead (the
 *                scene's render is skipped: it may depend on init3d state).
 *                g.three = host.T during a live 3D frame, else null.
 *            captureFrame(bundle, k, t, w, h) -> canvas: one composited frame (era plate
 *            skipped, vignette/grain on) — used for the recap cards.
 *            ensureInit(bundle, g) — runs mod.init(S, g) once per bundle.
 *            fitCanvas(canvas, box{w,h}, {maxDpr, maxW}) -> {cssW, cssH, scale} — largest
 *            16:9 rect inside the box; backing store capped by the quality level
 *            (js/core/quality.js: high 2×/2560, medium 1.25×/1920, low 1×/1280) unless
 *            caps are passed explicitly.
 * Outputs:   g members exactly as spec §3.2 (+ g.scale, g.drift, g.sceneId, g.caps,
 *            g.quality 1|0.75|0.5 and g.qualityLevel from quality.applyToG).
 *            Quality inside g.fx: particles/fall/starfield get `thin` = level.particles
 *            (0.6 on low; a stable subset, see fx/particles.js keep()); grain is skipped
 *            on low. Scenes may read g.quality to thin their own loops.
 * Invariants: render is called with the transform scaled to logical 1920×1080 and the
 *            context reset; g.time = b<0 ? t : sum(durations before b) + t.
 * Failure:   g.img/g.meta throw on unknown keys; exceptions from render propagate to the
 *            caller (player/check decide how to report them). init errors propagate too.
 */
import { rng } from './rng.js';
import { ease, p, lerp, clamp, mix, stepped, wave, shake } from './anim.js';
import { makeCanvas } from './canvas.js';
import { camera, drift } from '../fx/camera.js';
import { glow, flash, shockwave, rays, lensFlare } from '../fx/glow.js';
import { starfield, nebula } from '../fx/space.js';
import { particles, fall } from '../fx/particles.js';
import { fog, vignette, grain } from '../fx/overlay.js';
import { creature } from '../fx/creature.js';
import { era, label, factCard } from '../fx/text.js';
import { applyToG, currentLevel } from './quality.js';
import { CAPS } from './compat.js';
import { drawRecap, isRecapBeat } from './recap.js';
import { drawNo3d } from './three3d.js';

export const W = 1920, H = 1080;

export function makeG(ctx, bundle, scale = 1, opts = {}) {
  const g = {
    ctx, W, H, scale, time: 0, sceneId: bundle.id, thumb: !!opts.thumb,
    rng, ease, p, lerp, clamp, mix, stepped, wave, shake, caps: CAPS,
  };
  applyToG(g);
  const thinned = (o = {}) => {
    const f = g.qualityLevel?.particles ?? 1;
    return f < 1 && o.thin === undefined ? { ...o, thin: f } : o;
  };
  g.camera = (o, fn) => camera(g, o, fn);
  g.drift = (t, seed, amp) => drift(g, t, seed, amp);
  g.img = (key) => {
    const im = bundle.images[key];
    if (!im) throw new Error(`g.img: unknown image key '${key}' (declare it in scene.images)`);
    return im;
  };
  g.meta = (key) => {
    if (!(key in bundle.metas)) throw new Error(`g.meta: unknown image key '${key}'`);
    return bundle.metas[key];
  };
  g.layer = (key, w, h, drawFn) => {
    const hit = bundle.layers.get(key);
    if (hit) return hit;
    const c = makeCanvas(w, h);
    drawFn(c.getContext('2d'), c);
    bundle.layers.set(key, c);
    return c;
  };
  g.fx = {
    starfield: (o) => starfield(g, thinned(o)),
    particles: (o) => particles(g, thinned(o)),
    glow: (x, y, r, color, alpha) => glow(g, x, y, r, color, alpha),
    flash: (alpha, color) => flash(g, alpha, color),
    shockwave: (x, y, pp, maxR, color, width) => shockwave(g, x, y, pp, maxR, color, width),
    rays: (x, y, o) => rays(g, x, y, o),
    nebula: (seed, o) => nebula(g, seed, o),
    fall: (o) => fall(g, thinned(o)),
    fog: (alpha, color, o) => fog(g, alpha, color, o),
    vignette: (s) => vignette(g, s),
    grain: (t, amount) => grain(g, t, amount),
    lensFlare: (x, y, alpha) => lensFlare(g, x, y, alpha),
  };
  g.creature = (key, o) => creature(g, key, o);
  g.text = {
    era: (l, pp, o) => { if (!g.thumb) era(g, l, pp, o); },
    label: (text, x, y, o) => label(g, text, x, y, o),
    factCard: (title, lines, pp, o) => factCard(g, title, lines, pp, o),
  };
  return g;
}

export function ensureInit(bundle, g) {
  if (bundle.inited) return;
  bundle.inited = true;
  if (typeof bundle.mod.init === 'function') bundle.mod.init(bundle.S, g);
}

export function sceneTime(bundle, b, t) {
  if (b < 0) return t;
  let s = 0;
  for (let i = 0; i < b && i < bundle.beats.length; i++) s += bundle.beats[i].duration || 0;
  return s + t;
}

/** Draw one frame. Returns nothing; render exceptions propagate (state is reset first). */
export function drawFrame(g, bundle, b, t, { overlay = true, composite = false } = {}) {
  const ctx = g.ctx;
  const recap = isRecapBeat(bundle, b);
  const is3d = bundle.mod.mode === '3d';
  const host = is3d ? bundle.three : null;
  const live3d = is3d && !recap && !!(host && host.ok);
  if (typeof ctx.reset === 'function') ctx.reset();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'none';
  if (live3d && !composite) ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); }
  g.time = sceneTime(bundle, b, t);
  g.three = live3d ? host.T : null;
  if (live3d) {
    host.render(b, t, g.time);
    if (composite) ctx.drawImage(host.canvas, 0, 0, ctx.canvas.width, ctx.canvas.height);
  }
  ctx.setTransform(g.scale, 0, 0, g.scale, 0, 0);
  ctx.save();
  try {
    if (recap) drawRecap(g, bundle, b, t, (k, tk, w, h) => captureFrame(bundle, k, tk, w, h));
    else if (is3d && !live3d) drawNo3d(g, bundle, host);
    else bundle.mod.render(g, b, t, bundle.S);
  } finally {
    ctx.restore();
  }
  if (overlay) drawOverlay(g, bundle);
}

/** One composited frame of beat k at time t into a new w×h canvas (recap cards). */
export function captureFrame(bundle, k, t, w, h) {
  const c = makeCanvas(w, h);
  const g2 = makeG(c.getContext('2d'), bundle, c.width / W, { thumb: true });
  drawFrame(g2, bundle, k, t, { overlay: true, composite: true });
  return c;
}

export function drawOverlay(g, bundle) {
  const style = { grain: true, vignette: true, ...(bundle.mod.style || {}) };
  const ctx = g.ctx;
  ctx.setTransform(g.scale, 0, 0, g.scale, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  if (style.vignette) vignette(g, style.vignette === true ? 1 : Number(style.vignette) || 0);
  const grainOn = g.qualityLevel ? g.qualityLevel.grain : true;
  if (style.grain && grainOn) grain(g, g.time, style.grain === true ? 0.045 : Number(style.grain) || 0);
}

export function fitCanvas(canvas, box, caps = {}) {
  const L = currentLevel();
  const maxDpr = caps.maxDpr ?? L.maxDpr, maxW = caps.maxW ?? L.maxW;
  let cssW = box.w, cssH = (box.w * 9) / 16;
  if (cssH > box.h) { cssH = box.h; cssW = (box.h * 16) / 9; }
  cssW = Math.max(16, Math.floor(cssW));
  cssH = Math.max(9, Math.floor(cssH));
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const bw = Math.min(Math.round(cssW * dpr), maxW);
  const bh = Math.round((bw * 9) / 16);
  if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  return { cssW, cssH, scale: bw / W };
}
