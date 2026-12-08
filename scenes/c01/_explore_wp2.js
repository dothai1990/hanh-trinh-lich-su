/**
 * scenes/c01/_explore_wp2.js — helpers private to the chapter-1 explore scenes of work package WP2
 *                              (c01s04x1..x3, c01s05x1..x3).
 *
 * Role:      small drawing helpers the explores share and `_lib.js` does not have: UI chips,
 *            fade windows, a loupe (circular clip with a rim), the explore era plate, the
 *            night/blue backdrops, the tilted galaxy plane helper, a toy pinwheel, a school bus and
 *            a child silhouette (copied from scenes/c05/_lib.js, see comments), astronaut and
 *            scroll props, a counter formatter.
 * Inputs:    the render API `g` (spec §3.2) + numbers in logical 1920x1080 px; chapter helpers are
 *            imported READ-ONLY from ./_lib.js (never edited from here).
 * Outputs:   draw on g.ctx; no state is kept. `plane()` returns {x, y} screen points.
 * Invariants: pure and deterministic (no Math.random / Date / DOM); every draw saves + restores
 *            the ctx state it changes; static art is cached by the caller through g.layer.
 * Failure:   alpha <= 0 or size <= 0 draws nothing.
 */
import { TAU, rgba, soft, glowAt, backdrop } from './_lib.js';

export const FONT = '"Segoe UI", system-ui, sans-serif';

/** Fade window: 0 -> 1 between a0..a1, 1 -> 0 between b0..b1 (b0 omitted = never fades out). */
export const win = (g, t, a0, a1, b0 = 1e9, b1 = 1e9 + 1) => g.p(t, a0, a1) * (1 - g.p(t, b0, b1));

/** Dot-grouped integer, Vietnamese style: 100000 -> "100.000". */
export const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/**
 * Rounded label chip drawn on canvas.
 * COPY of chip() from scenes/c05/_lib.js (chapter helpers are private; copied per AGENTS rule 22).
 */
export function chip(g, text, x, y, o = {}) {
  const { size = 34, color = '#fff', bg = 'rgba(8,12,24,0.7)', border = '#8fb4ff', alpha = 1, align = 'center', icon = '' } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.font = `700 ${size}px ${FONT}`;
  const label = (icon ? icon + ' ' : '') + text;
  const w = ctx.measureText(label).width + size * 1.1;
  const h = size * 1.55;
  const bx = align === 'center' ? x - w / 2 : align === 'left' ? x : x - w;
  ctx.fillStyle = bg;
  ctx.strokeStyle = rgba(g, border, 0.85);
  ctx.lineWidth = 2.5;
  const rr = h / 2;
  ctx.beginPath();
  ctx.moveTo(bx + rr, y - h / 2);
  ctx.arcTo(bx + w, y - h / 2, bx + w, y + h / 2, rr);
  ctx.arcTo(bx + w, y + h / 2, bx, y + h / 2, rr);
  ctx.arcTo(bx, y + h / 2, bx, y - h / 2, rr);
  ctx.arcTo(bx, y - h / 2, bx + w, y - h / 2, rr);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + w / 2, y + 1);
  ctx.restore();
  return { x: bx, y: y - h / 2, w, h };
}

/** Two-line chip (title + small second line). */
export function chip2(g, line1, line2, x, y, o = {}) {
  const { size = 34, color = '#fff', color2 = '#cfe0ff', bg = 'rgba(8,12,24,0.72)', border = '#8fb4ff', alpha = 1 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.font = `700 ${size}px ${FONT}`;
  const w1 = ctx.measureText(line1).width;
  ctx.font = `500 ${size * 0.76}px ${FONT}`;
  const w2 = ctx.measureText(line2).width;
  const w = Math.max(w1, w2) + size * 1.2, h = size * 2.5;
  const bx = x - w / 2, by = y - h / 2;
  ctx.fillStyle = bg;
  ctx.strokeStyle = rgba(g, border, 0.85);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, size * 0.5);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.fillText(line1, x, by + h * 0.34);
  ctx.fillStyle = color2;
  ctx.font = `500 ${size * 0.76}px ${FONT}`;
  ctx.fillText(line2, x, by + h * 0.72);
  ctx.restore();
}

/** Explore era plate: "Khám phá · <topic>", fades in and out with the given window. */
export function plate(g, topic, sub, a) {
  g.text.era('Khám phá · ' + topic, a, { sub });
}

/** Dark-blue cosmic backdrop with two soft nebula washes (same family as c01s04). */
export function deepSky(g, t, o = {}) {
  const { seed = 'x-bg', lit = 0.8, stars = 240, c0 = '#02030b', c1 = '#060a1e', a = ['#03040c', '#0e2a6a', '#3a7ad8', '#bfe0ff'], b = ['#040208', '#2a1450', '#6a3a9a'] } = o;
  backdrop(g, t, {
    seed, c0, c1, stars, starA: 0.75,
    neb: [{ seed: seed + '-a', colors: a, a: 0.26 * lit, density: 0.6, spin: 0.004, x: 800, y: 520 },
      { seed: seed + '-b', colors: b, a: 0.24 * lit, density: 0.55, spin: -0.004, x: 1200, y: 600 }],
  });
}

/** Point on a galaxy drawn by drawGalaxy: rad 0..1, ang = disc angle (rad). o: {x,y,R,rot,tilt}. */
export function plane(o, rad, ang) {
  const lx = Math.cos(ang) * rad * o.R, ly = Math.sin(ang) * rad * o.R * o.tilt;
  const c = Math.cos(o.rot), s = Math.sin(o.rot);
  return { x: o.x + lx * c - ly * s, y: o.y + lx * s + ly * c };
}

/** Loupe: runs fn() clipped to a circle and draws a glowing rim around it. */
export function loupe(g, x, y, r, fn, o = {}) {
  const { rim = '#cfe0ff', w = 6, alpha = 1, bg = null } = o;
  if (r <= 1 || alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.clip();
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  fn();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = rim;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha *= 0.4;
  ctx.lineWidth = w * 3;
  ctx.stroke();
  ctx.restore();
}

/** Toy pinwheel ("chong chóng") with a stick. rot in radians. */
export function pinwheel(g, x, y, r, rot, alpha = 1) {
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = '#d9b88a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y + r * 2.1); ctx.stroke();
  const cols = ['#ff6a7a', '#ffd24a', '#4ac8ff', '#7ae08a'];
  for (let i = 0; i < 4; i++) {
    const a = rot + i * (TAU / 4);
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(a + 0.95), sb = Math.sin(a + 0.95);
    ctx.fillStyle = cols[i];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + ca * r, y + sa * r);
    ctx.quadraticCurveTo(x + cb * r * 0.95, y + sb * r * 0.95, x, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + ca * r, y + sa * r);
    ctx.lineTo(x + ca * r * 0.4 + cb * r * 0.3, y + sa * r * 0.4 + sb * r * 0.3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x, y, r * 0.09, 0, TAU); ctx.fill();
  ctx.restore();
}

/**
 * Yellow school bus (side view), len px long, y = ground, facing right.
 * COPY of bus() from scenes/c05/_lib.js (chapter helpers are private; copied per AGENTS rule 22).
 */
export function bus(g, x, y, len, alpha = 1) {
  const ctx = g.ctx;
  const s = len / 120;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#f2b61c';
  ctx.beginPath();
  ctx.moveTo(0, -8); ctx.lineTo(0, -34); ctx.quadraticCurveTo(0, -38, 4, -38);
  ctx.lineTo(108, -38); ctx.quadraticCurveTo(120, -36, 120, -26); ctx.lineTo(120, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c98f0c';
  ctx.fillRect(0, -17, 120, 3);
  ctx.fillStyle = 'rgba(20,20,20,0.9)';
  ctx.fillRect(0, -14, 120, 3.5);
  ctx.fillStyle = '#8fc9e8';
  for (let i = 0; i < 8; i++) ctx.fillRect(6 + i * 12.2, -33, 9.5, 11);
  ctx.beginPath();
  ctx.moveTo(100, -33); ctx.lineTo(113, -33); ctx.lineTo(116, -22); ctx.lineTo(100, -22); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  [20, 92].forEach((wx) => { ctx.beginPath(); ctx.arc(wx, -5, 8, 0, TAU); ctx.fill(); });
  ctx.fillStyle = '#9aa3ad';
  [20, 92].forEach((wx) => { ctx.beginPath(); ctx.arc(wx, -5, 3.4, 0, TAU); ctx.fill(); });
  ctx.restore();
}

/**
 * Child silhouette (flat colour + warm rim), y = ground, h = height px.
 * COPY of child() from scenes/c05/_lib.js (private per chapter, AGENTS rule 22); arms variant:
 * o.cheer raises both arms.
 */
export function child(g, x, y, h, o = {}) {
  const { color = '#0e1118', rim = 'rgba(255,214,150,0.85)', t = 0, alpha = 1, cheer = false } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  const s = h / 100;
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const sway = Math.sin(t * 1.4) * 0.5;
  const shapes = (col, grow) => {
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = 6.4 + grow;
    ctx.beginPath(); ctx.moveTo(-3.6, -44); ctx.lineTo(-4.4, -3); ctx.moveTo(3.6, -44); ctx.lineTo(4.4, -3); ctx.stroke();
    ctx.lineWidth = 4 + grow;
    ctx.beginPath(); ctx.moveTo(-4.4, -1.5); ctx.lineTo(-9, -1.5); ctx.moveTo(4.4, -1.5); ctx.lineTo(9, -1.5); ctx.stroke();
    ctx.lineWidth = 1 + grow;
    ctx.beginPath();
    ctx.moveTo(-9.5, -73); ctx.quadraticCurveTo(-11, -58, -9, -43); ctx.lineTo(9, -43); ctx.quadraticCurveTo(11, -58, 9.5, -73); ctx.quadraticCurveTo(0, -77, -9.5, -73);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 4.6 + grow;
    ctx.beginPath(); ctx.moveTo(0, -74); ctx.lineTo(sway * 0.3, -78); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(sway * 0.3, -86, 8.6 + grow * 0.5, 9.6 + grow * 0.5, 0, 0, TAU); ctx.fill();
    ctx.lineWidth = 5 + grow;
    ctx.beginPath();
    if (cheer) { ctx.moveTo(-9.5, -71); ctx.lineTo(-17, -92); ctx.moveTo(9.5, -71); ctx.lineTo(17, -92); }
    else { ctx.moveTo(-9.5, -71); ctx.lineTo(-14, -50 + sway); ctx.moveTo(9.5, -71); ctx.lineTo(14, -50 - sway); }
    ctx.stroke();
  };
  shapes(rim, 3);
  shapes(color, 0);
  ctx.restore();
}

/** Astronaut silhouette in a white suit (front view), h px tall, feet at (x, y). */
export function astronaut(g, x, y, h, o = {}) {
  const { alpha = 1, arm = 0, t = 0 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  const s = h / 100;
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const bob = Math.sin(t * 1.3) * 1.2;
  ctx.translate(0, bob);
  ctx.fillStyle = '#e9edf5';
  ctx.strokeStyle = '#e9edf5';
  ctx.lineWidth = 9;                                           // legs
  ctx.beginPath(); ctx.moveTo(-5, -38); ctx.lineTo(-7, -3); ctx.moveTo(5, -38); ctx.lineTo(7, -3); ctx.stroke();
  ctx.fillStyle = '#7d8aa3';
  ctx.beginPath(); ctx.ellipse(-8, -2, 6, 3, 0, 0, TAU); ctx.ellipse(8, -2, 6, 3, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e9edf5';
  ctx.beginPath(); ctx.roundRect(-14, -78, 28, 42, 8); ctx.fill();   // torso
  ctx.fillStyle = '#c8d0de';
  ctx.beginPath(); ctx.roundRect(-9, -70, 18, 12, 3); ctx.fill();    // chest box
  ctx.fillStyle = '#e9edf5';                                         // backpack hint
  ctx.beginPath(); ctx.roundRect(-18, -76, 6, 34, 3); ctx.fill();
  ctx.strokeStyle = '#e9edf5';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-13, -72); ctx.lineTo(-22, -52 + arm * -8);
  ctx.moveTo(13, -72); ctx.lineTo(24 + arm * 10, -58 - arm * 22);
  ctx.stroke();
  ctx.fillStyle = '#e9edf5';
  ctx.beginPath(); ctx.arc(0, -90, 15, 0, TAU); ctx.fill();          // helmet
  ctx.fillStyle = '#26324d';
  ctx.beginPath(); ctx.ellipse(2, -90, 10, 9, 0, 0, TAU); ctx.fill(); // visor
  ctx.fillStyle = 'rgba(255,200,120,0.75)';
  ctx.beginPath(); ctx.ellipse(-1, -93, 4, 2.4, -0.4, 0, TAU); ctx.fill();
  ctx.restore();
}

/** Four-point diffraction-spike star: radius r, spikes 0..1. */
export function spikeStar(g, x, y, r, color = '#ffffff', spikes = 1, a = 1) {
  if (a <= 0 || r <= 0) return;
  glowAt(g, x, y, r * 4, color, 0.5 * a);
  glowAt(g, x, y, r * 1.6, '#ffffff', 0.9 * a);
  if (spikes <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const L = r * 9 * spikes;
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const gr = ctx.createLinearGradient(x - dx * L, y - dy * L, x + dx * L, y + dy * L);
    gr.addColorStop(0, rgba(g, color, 0));
    gr.addColorStop(0.5, rgba(g, '#ffffff', 0.85 * a));
    gr.addColorStop(1, rgba(g, color, 0));
    ctx.fillStyle = gr;
    ctx.fillRect(x - (dx ? L : r * 0.12), y - (dy ? L : r * 0.12), dx ? L * 2 : r * 0.24, dy ? L * 2 : r * 0.24);
  }
  ctx.restore();
}

/** Soft, fuzzy spiral-ish smudge: used where a faint galaxy must look "far" (alpha-scaled). */
export function smudge(g, x, y, w, h, rot, color = '#cfe0ff', a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, h / w);
  glowAt(g, 0, 0, w, color, 0.55 * a);
  glowAt(g, 0, 0, w * 0.4, '#fff4d8', 0.7 * a);
  ctx.restore();
}

/** Window helper for stepped (stop-motion) loops: floor(t * fps) / fps. */
export const step = (g, t, fps = 10) => g.stepped(t, fps);

/** Cached 64 px glow sprite re-export so scenes need a single import. */
export { soft, glowAt, TAU, rgba };
