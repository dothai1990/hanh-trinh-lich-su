/**
 * scenes/c01/_explore_wp1.js — helpers shared by the nine explore scenes of work package 1
 *                              (c01s01x1..x3, c01s02x1..x3, c01s03x1..x3), iteration 3.
 *
 * Role:      the same cosmic look as the parent chapter (additive glow, dark backdrop, haze) plus
 *            the small vector props the explores need: info chips, glass panels, a child and an
 *            adult silhouette, a pigeon, a framed-photo drawer, a pie chip, an hourglass, a
 *            thermometer, an Earth dot, a Sun disc, a gas-stove flame … Everything here is private
 *            to WP1 (never import it from another chapter, never edit the chapter `_lib.js`).
 * Origin:    copied (not imported) from `scenes/c01/_lib.js`: TAU, rgba, soft, glowAt, backdrop,
 *            arrow, ring, blazingStar. Copied from `scenes/c05/_lib.js`: chip, child, FONT.
 *            Everything else was written for these explores.
 * Inputs:    the render API `g` (spec §3.2) and plain numbers/colours in logical 1920x1080 px.
 * Outputs:   draws on g.ctx; a few functions return geometry.
 * Invariants: pure and deterministic — randomness only through `g.rng(seed)`, no clock, no DOM
 *            except offscreen canvases made by g.layer. Static sprites are cached through
 *            g.layer (one build per scene bundle, keys prefixed 'wp1:'). Every draw function
 *            saves + restores the ctx state it changes. Particle counts stay small (a frame of
 *            any WP1 scene draws < ~1,200 particles).
 * Failure:   alpha <= 0 or radius <= 0 draws nothing; unknown colours fall back to white.
 */
import { rgba as rgbaCss, clamp } from '../../js/core/anim.js';

export const TAU = Math.PI * 2;
export const FONT = '"Segoe UI", system-ui, sans-serif';

/** css rgba() from any colour the engine understands (signature kept from c01/_lib). */
export const rgba = (g, color, a = 1) => rgbaCss(color, a);

/** Cached 64 px soft glow sprite for `color`. (c01/_lib.js) */
export function soft(g, color = '#ffffff') {
  return g.layer('wp1:soft:' + color, 64, 64, (c) => {
    const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba(g, color, 1));
    gr.addColorStop(0.22, rgba(g, color, 0.6));
    gr.addColorStop(0.55, rgba(g, color, 0.14));
    gr.addColorStop(1, rgba(g, color, 0));
    c.fillStyle = gr;
    c.fillRect(0, 0, 64, 64);
  });
}

/** Additive glow blob. (c01/_lib.js) */
export function glowAt(g, x, y, r, color = '#ffffff', a = 1) {
  if (a <= 0 || r <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(soft(g, color), x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** Composed cosmic backdrop (gradient + additive nebulae + twinkling stars). (c01/_lib.js) */
export function backdrop(g, t, o = {}) {
  const { seed = 'bg', c0 = '#02030a', c1 = '#070a1f', neb = [], stars = 420, starA = 1,
    drift = { x: -6, y: 1.5 }, twinkle = 0.6, starColor = '#ffffff' } = o;
  const ctx = g.ctx;
  const gr = ctx.createLinearGradient(0, -200, 0, g.H + 200);
  gr.addColorStop(0, c0);
  gr.addColorStop(1, c1);
  ctx.fillStyle = gr;
  ctx.fillRect(-500, -400, g.W + 1000, g.H + 800);
  for (const n of neb) {
    const cv = g.fx.nebula(n.seed, { w: 1024, h: 768, colors: n.colors, density: n.density ?? 0.6, scale: n.scale ?? 1, warp: n.warp ?? 1 });
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = n.a ?? 0.5;
    ctx.translate(n.x ?? g.W / 2, n.y ?? g.H / 2);
    if (n.rot || n.spin) ctx.rotate((n.rot || 0) + (n.spin || 0) * t);
    const dw = n.dw || 2600, dh = n.dh || 1700;
    ctx.drawImage(cv, -dw / 2 + (n.vx || 0) * t, -dh / 2, dw, dh);
    ctx.restore();
  }
  if (stars > 0 && starA > 0) {
    g.fx.starfield({ seed, count: stars, t, drift, twinkle, alpha: starA, depth: 1, color: starColor,
      area: { x: -300, y: -200, w: g.W + 600, h: g.H + 400 } });
  }
}

/** Straight arrow with a head at (x1,y1). (c01/_lib.js) */
export function arrow(g, x0, y0, x1, y1, o = {}) {
  const { color = '#ffffff', w = 4, alpha = 1, head = 16 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - Math.cos(a) * head * 0.6, y1 - Math.sin(a) * head * 0.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - Math.cos(a - 0.45) * head, y1 - Math.sin(a - 0.45) * head);
  ctx.lineTo(x1 - Math.cos(a + 0.45) * head, y1 - Math.sin(a + 0.45) * head);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Ring highlight (dashed circle) around a point. (c01/_lib.js) */
export function ring(g, x, y, r, o = {}) {
  const { color = '#ffffff', w = 3, alpha = 1, dash = [10, 8], t = 0 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.setLineDash(dash);
  ctx.lineDashOffset = -t * 18;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

/** A blazing hot star: halo, limb-darkened disc, rays, cross flare. (c01/_lib.js) */
export function blazingStar(g, x, y, r, o = {}) {
  const { color = '#9fd0ff', core = '#ffffff', t = 0, rays = 1, flare = 1, halo = 1 } = o;
  if (r <= 0) return;
  glowAt(g, x, y, r * 11, color, 0.28 * halo);
  glowAt(g, x, y, r * 5.5, color, 0.45 * halo);
  glowAt(g, x, y, r * 2.8, core, 0.7 * halo);
  if (rays > 0) g.fx.rays(x, y, { count: 12, length: r * 16, alpha: 0.22 * rays, t, color, spread: 0.05, seed: 11 });
  const ctx = g.ctx;
  ctx.save();
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, core);
  gr.addColorStop(0.7, g.mix(core, color, 0.55));
  gr.addColorStop(1, g.mix(color, '#2a4a8a', 0.5));
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  if (flare > 0) {
    ctx.globalCompositeOperation = 'lighter';
    const L = r * 14 * flare;
    const hg = ctx.createLinearGradient(x - L, y, x + L, y);
    hg.addColorStop(0, rgba(g, color, 0));
    hg.addColorStop(0.5, rgba(g, core, 0.8 * flare));
    hg.addColorStop(1, rgba(g, color, 0));
    ctx.fillStyle = hg;
    ctx.fillRect(x - L, y - 2.5, L * 2, 5);
    const vg = ctx.createLinearGradient(x, y - L * 0.8, x, y + L * 0.8);
    vg.addColorStop(0, rgba(g, color, 0));
    vg.addColorStop(0.5, rgba(g, core, 0.6 * flare));
    vg.addColorStop(1, rgba(g, color, 0));
    ctx.fillStyle = vg;
    ctx.fillRect(x - 2, y - L * 0.8, 4, L * 1.6);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// small utilities written for WP1
// ---------------------------------------------------------------------------------------

/** Rounded-rect path (no fill/stroke). */
export function rrect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Progress 0..1 of a stop-motion tween: time is quantised to `fps` before the ease. */
export const stepP = (g, t, t0, t1, fps = 10, e = 'linear') => g.p(g.stepped(t, fps), t0, t1, e);

/** Fade window: 0 -> 1 over [a, a+d], optionally 1 -> 0 over [b, b+d2]. */
export function win(g, t, a, d = 0.8, b = Infinity, d2 = 0.8) {
  return g.p(t, a, a + d, 'outCubic') * (b === Infinity ? 1 : 1 - g.p(t, b, b + d2, 'inCubic'));
}

/** Era plate used by every explore: "Khám phá · <title>"; fades out at `hide` s (beat time). */
export function plate(g, b, t, title, sub, hide = 6) {
  const p = b < 0 ? 1 : g.p(t, 0.2, 1.1) * (1 - g.p(t, hide, hide + 0.9));
  g.text.era('Khám phá · ' + title, p, { sub });
}

/** Glass info panel (dark, soft border). */
export function panel(g, x, y, w, h, o = {}) {
  const { border = '#9fb4ff', alpha = 1, r = 24, fill = 'rgba(8,12,26,0.62)' } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = fill;
  rrect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = rgba(g, border, 0.6);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/** Pill-shaped chip with an optional icon. (c05/_lib.js chip, trimmed) */
export function chip(g, text, x, y, o = {}) {
  const { size = 34, color = '#fff', bg = 'rgba(8,12,24,0.68)', border = '#ffb347', alpha = 1, align = 'center', icon = '' } = o;
  if (alpha <= 0) return 0;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.font = `700 ${size}px ${FONT}`;
  const label = (icon ? icon + ' ' : '') + text;
  const w = ctx.measureText(label).width + size * 1.1;
  const h = size * 1.55;
  const bx = align === 'center' ? x - w / 2 : align === 'left' ? x : x - w;
  ctx.fillStyle = bg;
  ctx.strokeStyle = rgba(g, border, 0.85);
  ctx.lineWidth = 2.5;
  rrect(ctx, bx, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6;
  ctx.fillText(label, bx + w / 2, y + 1);
  ctx.restore();
  return w;
}

/** Child silhouette, height h, feet at (x,y). (c05/_lib.js child) */
export function child(g, x, y, h, o = {}) {
  const { color = '#0e1118', rim = 'rgba(255,214,150,0.85)', t = 0, wave = false, alpha = 1, look = 0 } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  const s = h / 100;
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const sway = Math.sin(t * 1.4) * 0.5;
  const wv = wave ? Math.sin(t * 7) * 5 : 0;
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
    ctx.beginPath(); ctx.moveTo(0, -74); ctx.lineTo(sway * 0.3 + look * 2, -78); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(sway * 0.3 + look * 3, -86 - Math.abs(look) * 1.5, 8.6 + grow * 0.5, 9.6 + grow * 0.5, look * 0.25, 0, TAU); ctx.fill();
    ctx.lineWidth = 5 + grow;
    ctx.beginPath();
    ctx.moveTo(-9.5, -71); ctx.lineTo(-14, -50 + sway);
    ctx.moveTo(9.5, -71);
    if (wave) ctx.lineTo(19, -90 + wv); else ctx.lineTo(14, -50 - sway);
    ctx.stroke();
  };
  shapes(rim, 3);
  shapes(color, 0);
  ctx.restore();
}

/** Adult silhouette (taller, broader shoulders), height h, feet at (x,y). */
export function adult(g, x, y, h, o = {}) {
  const { color = '#0e1118', rim = 'rgba(255,214,150,0.8)', alpha = 1, flip = 1, phones = false } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale((h / 100) * flip, h / 100);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const shapes = (col, grow) => {
    ctx.strokeStyle = col; ctx.fillStyle = col;
    ctx.lineWidth = 8 + grow;
    ctx.beginPath(); ctx.moveTo(-4, -48); ctx.lineTo(-4.6, -2); ctx.moveTo(4, -48); ctx.lineTo(4.6, -2); ctx.stroke();
    ctx.lineWidth = 1 + grow;
    ctx.beginPath();
    ctx.moveTo(-11.5, -80); ctx.quadraticCurveTo(-12, -62, -9.5, -46); ctx.lineTo(9.5, -46); ctx.quadraticCurveTo(12, -62, 11.5, -80);
    ctx.quadraticCurveTo(0, -84, -11.5, -80); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 5 + grow;
    ctx.beginPath(); ctx.moveTo(0, -81); ctx.lineTo(0, -85); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -93, 7.2 + grow * 0.4, 8.4 + grow * 0.4, 0, 0, TAU); ctx.fill();
    ctx.lineWidth = 5.4 + grow;
    ctx.beginPath(); ctx.moveTo(-11, -78); ctx.lineTo(-14, -52); ctx.moveTo(11, -78); ctx.lineTo(14, -52); ctx.stroke();
  };
  shapes(rim, 3);
  shapes(color, 0);
  if (phones) {                                          // headphones: band + two ear cups
    ctx.strokeStyle = '#cfd6e6'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, -93, 10.5, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
    ctx.fillStyle = '#cfd6e6';
    ctx.beginPath(); ctx.ellipse(-10.5, -93, 3.4, 5.2, 0, 0, TAU); ctx.ellipse(10.5, -93, 3.4, 5.2, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/** Pigeon silhouette (perched or flying). size = body length px; wing 0..1 flap phase. */
export function pigeon(g, x, y, size, o = {}) {
  const { flap = 0, flying = false, color = '#2a2d38', rim = 'rgba(255,230,190,0.55)', face = 1, alpha = 1, peck = 0 } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(face * size / 100, size / 100);
  const body = (col, grow) => {
    ctx.fillStyle = col;
    ctx.beginPath();                                     // body
    ctx.ellipse(0, 0, 38 + grow, 22 + grow, -0.08, 0, TAU);
    ctx.fill();
    ctx.beginPath();                                     // head (bobs forward when pecking)
    ctx.ellipse(36 + peck * 6, -14 + peck * 10, 13 + grow, 12 + grow, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();                                     // beak
    ctx.moveTo(47 + peck * 6, -15 + peck * 10); ctx.lineTo(60 + peck * 6, -10 + peck * 12); ctx.lineTo(47 + peck * 6, -9 + peck * 10); ctx.closePath(); ctx.fill();
    ctx.beginPath();                                     // tail
    ctx.moveTo(-34, -4); ctx.lineTo(-74, 6); ctx.lineTo(-70, 16); ctx.lineTo(-32, 12); ctx.closePath(); ctx.fill();
  };
  body(rim, 3);
  body(color, 0);
  // wing
  const up = flying ? Math.sin(flap * TAU) : 0.1;
  ctx.fillStyle = '#3a3e4c';
  ctx.beginPath();
  ctx.moveTo(-14, -8);
  ctx.quadraticCurveTo(-4, -60 * (0.4 + 0.6 * up), 30, -34 * up - 4);
  ctx.quadraticCurveTo(14, -6, 4, 6);
  ctx.closePath();
  ctx.fill();
  if (!flying) {                                         // legs
    ctx.strokeStyle = '#c9808a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-6, 18); ctx.lineTo(-6, 36); ctx.moveTo(8, 18); ctx.lineTo(8, 36); ctx.stroke();
  }
  ctx.restore();
}

/** Cover-fit a photo into the whole stage: scale, focus point (u,v 0..1 of the photo) and zoom. */
export function drawPhoto(g, img, o = {}) {
  const { u = 0.5, v = 0.5, zoom = 1, alpha = 1, x = 0, y = 0, w = 1920, h = 1080 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  const iw = img.width, ih = img.height;
  const sc = Math.max(w / iw, h / ih) * zoom;
  const dw = iw * sc, dh = ih * sc;
  let dx = x + w / 2 - u * dw, dy = y + h / 2 - v * dh;
  dx = clamp(dx, x + w - dw, x);
  dy = clamp(dy, y + h - dh, y);
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
  return { dx, dy, sc };
}

/** Earth as a small blue marble (cached shading), centre (x,y), radius r. */
export function earthDot(g, x, y, r, o = {}) {
  const { glow = 1, alpha = 1 } = o;
  if (r <= 0 || alpha <= 0) return;
  const ctx = g.ctx;
  glowAt(g, x, y, r * 3.6, '#5fa8ff', 0.5 * glow * alpha);
  ctx.save();
  ctx.globalAlpha = alpha;
  const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  gr.addColorStop(0, '#9fd8ff');
  gr.addColorStop(0.55, '#2f78d8');
  gr.addColorStop(1, '#0b2a6a');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  if (r > 12) {                                          // a couple of green land blobs
    ctx.fillStyle = 'rgba(96,190,110,0.8)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.1, r * 0.3, r * 0.22, 0.5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + r * 0.35, y + r * 0.35, r * 0.2, r * 0.14, -0.4, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/** Sun disc with corona glow (flat, friendly). */
export function sunDisc(g, x, y, r, o = {}) {
  const { t = 0, alpha = 1, core = '#fff4c8', rim = '#ff9a2e', corona = 1 } = o;
  if (r <= 0 || alpha <= 0) return;
  const ctx = g.ctx;
  glowAt(g, x, y, r * 4.2, '#ff8a2a', 0.38 * alpha * corona);
  glowAt(g, x, y, r * 2.4, '#ffc060', 0.55 * alpha * corona);
  ctx.save();
  ctx.globalAlpha = alpha;
  const gr = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
  gr.addColorStop(0, core);
  gr.addColorStop(0.7, g.mix(core, rim, 0.55));
  gr.addColorStop(1, rim);
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.restore();
  if (corona > 0.3) g.fx.rays(x, y, { count: 14, length: r * 3.4, alpha: 0.12 * alpha, t, color: '#ffd28a', spread: 0.04, seed: 5 });
}

/** Pie chip: `frac` of a disc in colour `c1`, the rest in `c2`; title below. Returns nothing. */
export function pie(g, x, y, r, frac, c1, c2, a = 1, o = {}) {
  if (a <= 0) return;
  const { title = '', s1 = '', s2 = '', size = 30 } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  const f = clamp(frac, 0, 1);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 20;
  ctx.fillStyle = c2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = c1;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  ctx.restore();
  // gold slice runs clockwise from the top; the small slice is the top-left quadrant when frac = 0.75
  if (s1) g.text.label(s1, x + r * 0.12, y + r * 0.3, { size, color: '#1a1206', alpha: a, shadow: false, weight: 800 });
  if (s2) g.text.label(s2, x - r * 0.55, y - r - 24, { size: size * 0.85, color: '#cfe0ff', alpha: a });
  if (title) g.text.label(title, x, y + r + 40, { size: size * 1.05, color: '#fff2c4', alpha: a });
}

/** Little "tap" sparkle burst at (x,y), age seconds (draws nothing once age > 0.9). */
export function pop(g, x, y, age, color = '#ffe9a8', size = 40) {
  if (age < 0 || age > 0.9) return;
  const k = age / 0.9;
  glowAt(g, x, y, size * (0.8 + 1.8 * k), color, (1 - k) * 0.8);
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rgba(g, color, 1 - k);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * size * (0.5 + k), y + Math.sin(a) * size * (0.5 + k));
    ctx.lineTo(x + Math.cos(a) * size * (0.9 + 1.3 * k), y + Math.sin(a) * size * (0.9 + 1.3 * k));
    ctx.stroke();
  }
  ctx.restore();
}

/** Contact shadow ellipse. */
export function contact(g, x, y, w, a = 0.4) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  const gr = ctx.createRadialGradient(x, y, 0, x, y, w);
  gr.addColorStop(0, 'rgba(0,0,0,0.75)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gr;
  ctx.translate(x, y); ctx.scale(1, 0.16); ctx.translate(-x, -y);
  ctx.beginPath(); ctx.arc(x, y, w, 0, TAU); ctx.fill();
  ctx.restore();
}

/** Zig-zag "scale break" mark across a tube of width w centred at x (y centre). */
export function scaleBreak(g, x, y, w, alpha = 1, color = '#fff') {
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (let k = -1; k <= 1; k += 2) {
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const px = x - w / 2 - 10 + (i / 6) * (w + 20);
      const py = y + k * 14 + (i % 2 ? -10 : 10);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Liquid-in-glass thermometer. Tube centred at x from yTop (open end) to the bulb centre yB.
 * level 0..1 = how far the column climbs from the bulb to the top. Returns {yLevel}.
 * o: {color (liquid), tubeW, bulbR, alpha, frost 0..1}
 */
export function thermometer(g, x, yTop, yB, level, o = {}) {
  const { color = '#ff3b2a', tubeW = 54, bulbR = 66, alpha = 1, frost = 0 } = o;
  const ctx = g.ctx;
  const yLevel = yB - (yB - yTop - 20) * clamp(level, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  // glass body
  ctx.fillStyle = 'rgba(210,230,255,0.13)';
  ctx.strokeStyle = 'rgba(220,236,255,0.78)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - tubeW / 2, yTop + tubeW / 2);
  ctx.arc(x, yTop + tubeW / 2, tubeW / 2, Math.PI, 0);
  ctx.lineTo(x + tubeW / 2, yB - bulbR * 0.8);
  ctx.arc(x, yB, bulbR, -Math.PI * 0.36, Math.PI * 1.36);
  ctx.lineTo(x - tubeW / 2, yTop + tubeW / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // liquid
  const lw = tubeW * 0.52;
  const lg = ctx.createLinearGradient(x - lw / 2, 0, x + lw / 2, 0);
  lg.addColorStop(0, g.mix(color, '#000000', 0.25));
  lg.addColorStop(0.45, color);
  lg.addColorStop(1, g.mix(color, '#000000', 0.2));
  ctx.fillStyle = lg;
  ctx.fillRect(x - lw / 2, yLevel, lw, yB - yLevel);
  ctx.beginPath(); ctx.arc(x, yB, bulbR * 0.72, 0, TAU); ctx.fill();
  // glints
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(x - tubeW * 0.34, yTop + tubeW, 5, Math.max(0, yB - yTop - bulbR - tubeW));
  ctx.beginPath(); ctx.ellipse(x - bulbR * 0.38, yB - bulbR * 0.3, 9, 18, 0.5, 0, TAU); ctx.fill();
  ctx.restore();
  return { yLevel };
}

/** Hourglass: top bulb sand fraction `top`, bottom `bot`, falling stream if `flow` > 0. */
export function hourglass(g, x, y, w, h, top, bot, color, flow = 0, t = 0) {
  const ctx = g.ctx;
  const hw = w / 2, neck = w * 0.07;
  const half = h / 2;
  ctx.save();
  ctx.translate(x, y);
  const glass = new Path2D();
  glass.moveTo(-hw, -half); glass.lineTo(hw, -half);
  glass.bezierCurveTo(hw, -half * 0.35, neck, -half * 0.18, neck, 0);
  glass.bezierCurveTo(neck, half * 0.18, hw, half * 0.35, hw, half);
  glass.lineTo(-hw, half);
  glass.bezierCurveTo(-hw, half * 0.35, -neck, half * 0.18, -neck, 0);
  glass.bezierCurveTo(-neck, -half * 0.18, -hw, -half * 0.35, -hw, -half);
  glass.closePath();
  ctx.fillStyle = 'rgba(210,230,255,0.10)';
  ctx.fill(glass);
  ctx.save();
  ctx.clip(glass);
  ctx.fillStyle = color;
  // top sand: flat surface that sinks (funnel shape approximated by a clipped rectangle)
  const topH = half * 0.95 * clamp(top, 0, 1);
  ctx.fillRect(-hw, -half + (half * 0.95 - topH) + half * 0.04, w, topH + 2);
  // bottom pile: triangle-ish mound
  const botH = half * 0.8 * clamp(bot, 0, 1);
  ctx.beginPath();
  ctx.moveTo(-hw, half); ctx.lineTo(-hw, half - botH * 0.25);
  ctx.quadraticCurveTo(0, half - botH * 1.25, hw, half - botH * 0.25);
  ctx.lineTo(hw, half); ctx.closePath(); ctx.fill();
  if (flow > 0) {
    ctx.fillRect(-2, 0, 4, half - botH * 1.0);
    ctx.globalAlpha = 0.6 * flow;
    for (let i = 0; i < 4; i++) {
      const yy = ((t * 120 + i * 40) % 160) / 160 * half * 0.9;
      ctx.fillRect(-3 + (i % 2 ? 3 : -3), yy, 3, 6);
    }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(225,238,255,0.85)';
  ctx.lineWidth = 5;
  ctx.stroke(glass);
  // caps
  ctx.fillStyle = '#3a2a1a';
  rrect(ctx, -hw - 14, -half - 18, w + 28, 20, 8); ctx.fill();
  rrect(ctx, -hw - 14, half - 2, w + 28, 20, 8); ctx.fill();
  ctx.restore();
}

/** Gas-stove burner seen from the side with a flickering two-colour flame. */
export function stoveFlame(g, x, y, s, t, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.translate(x, y);
  ctx.scale(s, s);
  // burner cap
  ctx.fillStyle = '#2b2d36';
  rrect(ctx, -80, 0, 160, 26, 10); ctx.fill();
  ctx.fillStyle = '#3d4050';
  rrect(ctx, -62, -14, 124, 18, 8); ctx.fill();
  const fl = g.stepped(t, 14);
  for (let i = -3; i <= 3; i++) {
    const hh = 118 + 22 * Math.sin(fl * 9 + i * 1.7) + (i === 0 ? 24 : 0) - Math.abs(i) * 6;
    const fx = i * 20;
    ctx.globalCompositeOperation = 'lighter';
    // orange outer
    const og = ctx.createLinearGradient(0, -14, 0, -14 - hh);
    og.addColorStop(0, 'rgba(255,170,60,0.55)'); og.addColorStop(1, 'rgba(255,110,20,0)');
    ctx.fillStyle = og;
    ctx.beginPath(); ctx.moveTo(fx - 12, -14); ctx.quadraticCurveTo(fx - 14, -14 - hh * 0.55, fx, -14 - hh); ctx.quadraticCurveTo(fx + 14, -14 - hh * 0.55, fx + 12, -14); ctx.closePath(); ctx.fill();
    // blue inner base
    const bh = hh * 0.42;
    const bg = ctx.createLinearGradient(0, -14, 0, -14 - bh);
    bg.addColorStop(0, 'rgba(120,190,255,0.95)'); bg.addColorStop(1, 'rgba(70,120,255,0)');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(fx - 8, -14); ctx.quadraticCurveTo(fx - 9, -14 - bh * 0.6, fx, -14 - bh); ctx.quadraticCurveTo(fx + 9, -14 - bh * 0.6, fx + 8, -14); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  glowAt(g, x, y - 80 * s, 150 * s, '#ff9a40', 0.25 * a);
}

/** Dashed straight line. */
export function dashed(g, x0, y0, x1, y1, o = {}) {
  const { color = '#ffe2a8', w = 3, alpha = 1, dash = [12, 9], t = 0, p = 1 } = o;
  if (alpha <= 0 || p <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.setLineDash(dash); ctx.lineDashOffset = -t * 20;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + (x1 - x0) * p, y0 + (y1 - y0) * p); ctx.stroke();
  ctx.restore();
}

/** Magnifying glass (lens circle + handle) centred on (x,y). */
export function magnifier(g, x, y, r, alpha = 1, rot = 0.8) {
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(180,220,255,0.16)';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#e8d8a8'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(r + 4, 0); ctx.lineTo(r + 70, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.72, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke();
  ctx.restore();
}
