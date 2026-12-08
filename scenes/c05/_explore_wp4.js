/**
 * scenes/c05/_explore_wp4.js — helpers shared by the six WP4 explore scenes
 *                              (c05s05x1..x3, c05s06x1..x3; iteration 3).
 *
 * Role:      small vector props and silhouettes the chapter-5 `_lib.js` does not have:
 *            plate (era title), person (adult/child silhouette with hammer / magnifier),
 *            quadruped / reptile / shark / crow / sleeping-bird silhouettes, photo frames,
 *            stamp, tick mark, elliptical glow, egg, ruler, simple mountain.
 *            Everything is drawn with the same dark-silhouette + warm rim light look as
 *            L.child so an explore feels like zooming into the parent's world.
 * Inputs:    `g` (render API, spec §3.2); unit-length shapes take (g, x, y, length, opts)
 *            with y = ground line; times are seconds. Chapter helpers come from ./_lib.js
 *            (same chapter, imported read-only, never edited).
 * Outputs:   drawing side effects; `person` returns the hand / tool tip in screen px.
 * Invariants: PURE & DETERMINISTIC (no Math.random / clock / DOM except the one scratch
 *            canvas used by `sheen`); every function restores ctx state; no per-frame
 *            ctx.filter; cheap enough for a tablet (a few hundred path ops per shape).
 * Failure:   zero / negative sizes or alpha draw nothing; unknown `kind` falls back to 'dog'.
 */
import * as L from './_lib.js';
import { makeCanvas } from '../../js/core/canvas.js';
import { rgba, clamp } from '../../js/core/anim.js';

export const W = 1920, H = 1080;
const TAU = Math.PI * 2;
export const RIM = 'rgba(255,214,150,0.85)';
export const DARK = '#15110f';

/** Era title plate: fully shown in the intro (b < 0), fades in/out inside a beat. */
export function plate(g, b, t, title, sub, hold = 5.2) {
  if (b < 0) { g.text.era(title, 1, { sub }); return; }
  g.text.era(title, g.p(t, 0.2, 1.2) * (1 - g.p(t, hold, hold + 1)), { sub });
}

// ------------------------------------------------------------------ silhouettes (common)
function sil(g, x, y, len, o, shapeFn) {
  const ctx = g.ctx, s = len / 100, f = o.facing ?? 1;
  if (len <= 0 || (o.alpha ?? 1) <= 0) return;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(x, y);
  ctx.scale(f * s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const grow = (o.rimW ?? 2.6) / s;
  if (o.rim !== null) { ctx.fillStyle = ctx.strokeStyle = o.rim ?? RIM; shapeFn(ctx, grow); }
  ctx.fillStyle = ctx.strokeStyle = o.color ?? DARK;
  shapeFn(ctx, 0);
  ctx.restore();
}
/** fill + (rim pass only) grow the outline so only the outer edge of the rim colour stays visible. */
const fs = (c, grow) => { c.fill(); if (grow > 0) { c.lineWidth = grow * 2; c.stroke(); } };
const ell = (c, x, y, rx, ry, rot, grow) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); fs(c, grow); };
const line = (c, pts, w, grow) => { c.lineWidth = w + grow * 2; c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke(); };

/** Standing person. o:{facing 1|-1, hat, tool 'hammer'|'lens'|null, theta (arm angle, rad, 0 = forward, + = down), t, color, rim, alpha}. */
export function person(g, x, y, h, o = {}) {
  const { facing = 1, hat = false, tool = null, theta = 0.35, t = 0 } = o;
  const s = h / 100;
  const sway = Math.sin(t * 1.3) * 0.4;
  const sh = [5, -72], armL = 30;
  const ex = sh[0] + armL * Math.cos(theta), ey = sh[1] + armL * Math.sin(theta);
  const tip = { x: x + facing * (ex + 16 * Math.cos(theta)) * s, y: y + (ey + 16 * Math.sin(theta)) * s };
  sil(g, x, y, 100, { ...o, rimW: 2.6 / s }, (c, gr) => {
    c.save(); c.scale(s, s);
    c.lineWidth = 7 + gr * 2; c.beginPath(); c.moveTo(-3, -46); c.lineTo(-4, -2); c.moveTo(3, -46); c.lineTo(4, -2); c.stroke();
    c.lineWidth = 4 + gr * 2; c.beginPath(); c.moveTo(-4, -1.5); c.lineTo(-9, -1.5); c.moveTo(4, -1.5); c.lineTo(9, -1.5); c.stroke();
    c.beginPath(); c.moveTo(-9.5, -73); c.quadraticCurveTo(-11, -58, -9, -43); c.lineTo(9, -43); c.quadraticCurveTo(11, -58, 9.5, -73); c.quadraticCurveTo(0, -77, -9.5, -73); c.closePath(); fs(c, gr);
    c.lineWidth = 4.6 + gr * 2; c.beginPath(); c.moveTo(0, -74); c.lineTo(sway * 0.3, -79); c.stroke();
    ell(c, sway * 0.3, -86, 8.6, 9.6, 0, gr);
    if (hat) {
      ell(c, 0, -92, 17, 3.4, 0, gr);
      c.beginPath(); c.moveTo(-10, -92); c.quadraticCurveTo(0, -110, 10, -92); c.closePath(); fs(c, gr);
    }
    c.lineWidth = 5 + gr * 2; c.beginPath(); c.moveTo(-9.5, -71); c.lineTo(-13, -50 + sway); c.stroke();
    c.beginPath(); c.moveTo(sh[0], sh[1]); c.lineTo(ex, ey); c.stroke();
    if (tool === 'hammer') {
      c.lineWidth = 3.2 + gr * 2; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + 18 * Math.cos(theta), ey + 18 * Math.sin(theta)); c.stroke();
      c.save(); c.translate(ex + 18 * Math.cos(theta), ey + 18 * Math.sin(theta)); c.rotate(theta);
      c.beginPath(); c.rect(-4.5 - gr, -9 - gr, 9 + gr * 2, 18 + gr * 2); c.fill(); c.restore();
    } else if (tool === 'lens') {
      const lx = ex + 12 * Math.cos(theta), ly = ey + 12 * Math.sin(theta);
      c.lineWidth = 2.6 + gr * 2; c.beginPath(); c.moveTo(ex, ey); c.lineTo(lx, ly); c.stroke();
      c.beginPath(); c.arc(lx + 9 * Math.cos(theta), ly + 9 * Math.sin(theta), 8, 0, TAU); c.lineWidth = 3 + gr * 2; c.stroke();
    }
    c.restore();
  });
  return tip;
}

// ------------------------------------------------------------------ animal silhouettes
// each kind: u = nominal nose-to-tail width in drawing units (so `len` in px is the overall width), draw(c, gr, leg(pairs, lw), ph, amp)
const QUAD = {
  cat: { u: 104, leg: 22, draw(c, gr, legs, ph) {
    legs([[-26, 0], [-20, 1], [24, 1], [30, 0]], 4.2, 24);
    ell(c, 0, -32, 31, 13, -0.04, gr);
    line(c, [[26, -38], [36, -48]], 11, gr);
    ell(c, 40, -50, 11, 10, 0, gr);
    c.beginPath(); c.moveTo(34, -57); c.lineTo(36, -69); c.lineTo(43, -58); c.closePath(); fs(c, gr);
    c.beginPath(); c.moveTo(42, -58); c.lineTo(47, -68); c.lineTo(49, -55); c.closePath(); fs(c, gr);
    c.lineWidth = 4 + gr * 2; c.beginPath(); c.moveTo(-30, -34); c.bezierCurveTo(-52, -34, -56, -52, -48, -64 + Math.sin(ph) * 2); c.stroke();
  } },
  dog: { u: 101, leg: 30, draw(c, gr, legs, ph) {
    legs([[-30, 0], [-24, 1], [26, 1], [32, 0]], 5, 32);
    ell(c, 0, -42, 33, 14, -0.04, gr);
    line(c, [[28, -48], [38, -58]], 13, gr);
    ell(c, 42, -60, 12, 10, 0, gr);
    ell(c, 56, -57, 11, 5.5, 0.25, gr);
    c.beginPath(); c.moveTo(36, -66); c.lineTo(34, -52); c.lineTo(43, -57); c.closePath(); fs(c, gr);
    c.lineWidth = 4.2 + gr * 2; c.beginPath(); c.moveTo(-32, -48); c.quadraticCurveTo(-42, -62, -46, -74 + Math.sin(ph * 2) * 2); c.stroke();
  } },
  horse: { u: 119, leg: 46, draw(c, gr, legs, ph) {
    legs([[-30, 0], [-22, 1], [26, 1], [34, 0]], 5, 50);
    ell(c, 0, -66, 36, 17, -0.04, gr);
    c.beginPath(); c.moveTo(22, -76); c.quadraticCurveTo(40, -84, 58, -112); c.lineTo(66, -106); c.quadraticCurveTo(50, -76, 40, -54); c.closePath(); fs(c, gr);    // neck
    ell(c, 66, -112, 18, 8, 0.75, gr);                                                                                                                         // head
    c.beginPath(); c.moveTo(56, -118); c.lineTo(56, -130); c.lineTo(63, -119); c.closePath(); fs(c, gr);
    c.lineWidth = 5.5 + gr * 2; c.beginPath(); c.moveTo(-34, -72); c.bezierCurveTo(-52, -66, -50, -42, -46, -28 + Math.sin(ph) * 3); c.stroke();
  } },
  cow: { u: 102, leg: 34, draw(c, gr, legs, ph) {
    legs([[-28, 0], [-20, 1], [22, 1], [30, 0]], 6.5, 36);
    c.beginPath(); if (c.roundRect) c.roundRect(-36, -70, 72, 32, 14); else c.rect(-36, -70, 72, 32); fs(c, gr);
    ell(c, 8, -37, 9, 6, 0, gr);                                                                                                                              // udder
    line(c, [[32, -62], [46, -54]], 14, gr);
    ell(c, 52, -49, 12, 8, 0.8, gr);
    ell(c, 60, -43, 6, 5, 0.8, gr);
    line(c, [[46, -57], [43, -67], [48, -69]], 2.6, gr);
    c.beginPath(); c.moveTo(48, -54); c.lineTo(38, -56); c.lineTo(44, -49); c.closePath(); fs(c, gr);
    c.lineWidth = 3 + gr * 2; c.beginPath(); c.moveTo(-36, -64); c.quadraticCurveTo(-44, -52, -42 + Math.sin(ph) * 2, -32); c.stroke();
    ell(c, -42 + Math.sin(ph) * 2, -30, 3.4, 6, 0, gr);
  } },
  elephant: { u: 118, leg: 34, draw(c, gr, legs, ph) {
    legs([[-34, 0], [-16, 1], [14, 1], [32, 0]], 12, 36);
    ell(c, 0, -64, 44, 30, 0, gr);
    ell(c, 50, -74, 21, 20, 0, gr);                                                                                                                           // head
    ell(c, 38, -70, 15, 24, 0.15, gr);                                                                                                                        // ear
    c.lineWidth = 10 + gr * 2; c.beginPath(); c.moveTo(66, -68); c.bezierCurveTo(74, -52, 70, -34, 60, -26 + Math.sin(ph) * 3); c.stroke();                    // trunk
    c.lineWidth = 3 + gr * 2; c.beginPath(); c.moveTo(-42, -70); c.quadraticCurveTo(-50, -56, -46, -38); c.stroke();
  } },
  camel: { u: 106, leg: 44, draw(c, gr, legs, ph) {
    legs([[-24, 0], [-16, 1], [22, 1], [30, 0]], 5, 48);
    ell(c, 0, -64, 32, 14, 0, gr);
    ell(c, -10, -82, 10, 12, 0, gr); ell(c, 10, -82, 10, 12, 0, gr);                                                                                          // humps
    c.lineWidth = 11 + gr * 2; c.beginPath(); c.moveTo(24, -66); c.bezierCurveTo(40, -70, 34, -96, 46, -104); c.stroke();                                     // S-neck
    ell(c, 54, -107, 13, 6.5, 0.25, gr);
    c.lineWidth = 3 + gr * 2; c.beginPath(); c.moveTo(-32, -68); c.quadraticCurveTo(-38, -56, -36, -42); c.stroke();
  } },
};
/** Four-legged silhouette. o:{kind, facing, ph (walk phase, rad), walk (0..1 amplitude)}; `len` = overall width (nose to tail) in px, y = ground. */
export function quad(g, x, y, len, o = {}) {
  const k = QUAD[o.kind] || QUAD.dog;
  const ph = o.ph ?? 0, amp = (o.walk ?? 0) * k.leg * 0.3;
  sil(g, x, y, (len * 100) / k.u, o, (c, gr) => {
    c.save();
    const legs = (pairs, lw, hipY) => pairs.forEach(([lx, off], i) => {
      const sw = Math.sin(ph + off * Math.PI) * amp, lift = Math.max(0, Math.cos(ph + off * Math.PI)) * amp * 0.5;
      const top = -hipY;
      line(c, [[lx, top], [lx + sw * 0.4, top / 2 + 4], [lx + sw, -lift]], lw * (i === 1 || i === 2 ? 0.9 : 1), gr);
    });
    k.draw(c, gr, legs, ph);
    c.restore();
  });
}

/** Reptile / fish silhouettes: kind 'croc'|'turtle'|'frog'|'lizard'|'snake'|'shark'|'crow'|'groundbird'. o:{facing, ph}. y = ground (or waterline for shark). */
export function critter(g, kind, x, y, len, o = {}) {
  const ph = o.ph ?? 0;
  const shapes = {
    croc: (c, gr) => {
      const sw = Math.sin(ph) * 3;
      c.beginPath(); c.moveTo(-52, -9 + sw * 0.4);
      c.bezierCurveTo(-34, -20, -12, -23, 8, -22);
      c.lineTo(26, -21); c.lineTo(34, -17); c.lineTo(54, -15); c.lineTo(56, -10); c.lineTo(36, -8); c.lineTo(10, -6);
      c.bezierCurveTo(-12, -4, -32, -2, -52, -9 + sw * 0.4); c.closePath(); fs(c, gr);
      for (let i = 0; i < 10; i++) { c.beginPath(); c.moveTo(-36 + i * 7.6, -21 + (i < 3 ? 2 : 0)); c.lineTo(-33 + i * 7.6, -27 + (i < 3 ? 2 : 0)); c.lineTo(-30 + i * 7.6, -21 + (i < 3 ? 2 : 0)); c.fill(); }
      [[-26, 1], [-20, 0], [14, 0], [20, 1]].forEach(([lx, off]) => line(c, [[lx, -9], [lx - 4 + Math.sin(ph + off * Math.PI) * 4, -1]], 6, gr));
      ell(c, 28, -24, 4.4, 3.6, 0, gr);
    },
    turtle: (c, gr) => {
      [[-14, 0], [14, 1]].forEach(([lx, off]) => line(c, [[lx, -10], [lx + Math.sin(ph + off * Math.PI) * 3, -1]], 7, gr));
      c.beginPath(); c.moveTo(-34, -9); c.quadraticCurveTo(-30, -38, 0, -38); c.quadraticCurveTo(30, -38, 34, -9); c.closePath(); fs(c, gr);
      line(c, [[34, -14], [46, -20]], 7, gr); ell(c, 49, -22, 6, 5, 0, gr);
      line(c, [[-34, -11], [-42, -9]], 3.4, gr);
    },
    frog: (c, gr) => {
      const hop = Math.max(0, Math.sin(ph)) * 10;
      c.save(); c.translate(0, -hop);
      ell(c, 0, -14, 20, 12, 0, gr); ell(c, 20, -20, 10, 8, 0, gr);
      ell(c, 22, -29, 3.6, 3.6, 0, gr); ell(c, 14, -29, 3.6, 3.6, 0, gr);
      c.beginPath(); c.moveTo(-12, -8); c.quadraticCurveTo(-30, -26, -26, -2); c.lineTo(-8, -3); c.closePath(); fs(c, gr);
      line(c, [[10, -6], [16, 0 + hop]], 4, gr);
      c.restore();
    },
    lizard: (c, gr) => {
      const sw = Math.sin(ph) * 4;
      line(c, [[-12, -9], [-34, -6 + sw], [-52, -9 - sw], [-70, -6]], 5, gr);
      ell(c, 0, -10, 24, 7, 0, gr); ell(c, 28, -12, 11, 6, 0.1, gr);
      [[-8, 0], [12, 1]].forEach(([lx, off]) => { line(c, [[lx, -9], [lx + 6 + Math.sin(ph + off * Math.PI) * 4, -1]], 3.2, gr); });
    },
    snake: (c, gr) => {
      c.lineWidth = 7 + gr * 2; c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40, px = -55 + u * 108, py = -9 + Math.sin(u * 14 - ph * 1.4) * 5 * (0.4 + u * 0.6);
        i ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.stroke();
      c.lineWidth = 4.5 + gr * 2; c.beginPath(); c.moveTo(-55, -9 + Math.sin(-ph * 1.4) * 2); c.lineTo(-70, -9 + Math.sin(-ph * 1.4) * 4); c.stroke();
      ell(c, 55, -9 + Math.sin(14 - ph * 1.4) * 5, 6, 4.4, 0, gr);
    },
    shark: (c, gr) => {
      const sw = Math.sin(ph) * 4;
      c.beginPath(); c.moveTo(52, 0); c.bezierCurveTo(30, -14, -10, -17, -34, -4 + sw * 0.4);
      c.lineTo(-52, -18 + sw); c.lineTo(-46, 0 + sw * 0.5); c.lineTo(-54, 16 + sw); c.lineTo(-34, 5 + sw * 0.4);
      c.bezierCurveTo(-10, 10, 28, 12, 52, 0); c.closePath(); fs(c, gr);
      c.beginPath(); c.moveTo(6, -14); c.lineTo(-8, -33); c.lineTo(-14, -14); c.closePath(); fs(c, gr);
      c.beginPath(); c.moveTo(14, 8); c.lineTo(-2, 22); c.lineTo(-8, 8); c.closePath(); fs(c, gr);
    },
    // generic small ground bird (quail-like: plump, short beak, thin legs, no comb or wattle). Deliberately NOT a farm
    // chicken: it stands for "a small ground bird that lived through the asteroid" (review iter3 M3).
    groundbird: (c, gr) => {
      const st = Math.sin(ph) * 3;
      line(c, [[-2, -16], [-4 + st, -1]], 2.8, gr); line(c, [[8, -16], [10 - st, -1]], 2.8, gr);
      line(c, [[-9 + st, -1], [-1 + st, -1]], 2.2, gr); line(c, [[5 - st, -1], [14 - st, -1]], 2.2, gr);
      c.beginPath(); c.moveTo(-22, -30); c.lineTo(-44, -44); c.lineTo(-38, -30); c.lineTo(-42, -21); c.lineTo(-22, -22); c.closePath(); fs(c, gr);     // short upturned tail
      ell(c, 0, -29, 28, 17, -0.1, gr);                                                                                                               // plump round body
      ell(c, 25, -45, 9.5, 8.5, 0, gr);                                                                                                               // small head
      c.beginPath(); c.moveTo(33, -48); c.lineTo(45, -44); c.lineTo(33, -41); c.closePath(); fs(c, gr);                                               // short beak
    },
    crow: (c, gr) => {
      line(c, [[-3, -18], [-4, -2]], 3.2, gr); line(c, [[7, -18], [9, -2]], 3.2, gr);
      line(c, [[-9, -1], [-1, -1]], 2.6, gr); line(c, [[5, -1], [14, -1]], 2.6, gr);
      c.beginPath(); c.moveTo(-18, -30); c.lineTo(-54, -4); c.lineTo(-48, -22); c.lineTo(-30, -40); c.closePath(); fs(c, gr);                 // tail
      ell(c, 2, -36, 29, 19, -0.5, gr);                                                                                                        // plump body, chest up
      ell(c, 24, -58, 12, 11, 0, gr);                                                                                                          // head
      c.beginPath(); c.moveTo(32, -64); c.lineTo(52, -56); c.lineTo(33, -52); c.closePath(); fs(c, gr);                                       // thick beak
    },
  };
  sil(g, x, y, len, o, shapes[kind] || shapes.crow);
}

/** A bird / small dinosaur asleep: round body, head tucked under the wing. o:{kind 'hen'|'meilong', facing, body colour via o.color}. */
export function sleeper(g, x, y, len, o = {}) {
  const breathe = 1 + 0.018 * Math.sin((o.t ?? 0) * 1.6);
  const hen = o.kind !== 'meilong';
  sil(g, x, y, len, o, (c, gr) => {
    c.save(); c.scale(1, breathe);
    const detail = (fn) => { if (gr === 0) { c.save(); c.strokeStyle = 'rgba(255,214,150,0.55)'; c.lineWidth = 2; c.lineCap = 'round'; fn(); c.restore(); c.fillStyle = c.strokeStyle = o.color ?? DARK; } };
    if (hen) {
      line(c, [[-6, -8], [-6, 0]], 3, gr); line(c, [[8, -8], [8, 0]], 3, gr);
      c.beginPath(); c.moveTo(-42, -24); c.quadraticCurveTo(-38, -56, -4, -58); c.quadraticCurveTo(40, -60, 46, -26); c.quadraticCurveTo(32, -4, -4, -6); c.quadraticCurveTo(-32, -6, -42, -24); c.closePath(); fs(c, gr);
      c.beginPath(); c.moveTo(-40, -26); c.lineTo(-56, -48); c.lineTo(-48, -32); c.lineTo(-60, -34); c.lineTo(-46, -20); c.closePath(); fs(c, gr);          // tail feathers
      ell(c, 30, -52, 7, 7, 0, gr);                                                                                                                         // head tucked into the wing
      ell(c, 36, -62, 3, 5, 0.3, gr); ell(c, 31, -64, 3, 5, 0, gr);                                                                                         // comb
      detail(() => { c.beginPath(); c.moveTo(-26, -34); c.quadraticCurveTo(0, -56, 34, -42); c.stroke(); c.beginPath(); c.moveTo(-18, -26); c.quadraticCurveTo(4, -42, 30, -32); c.stroke(); });
    } else {
      line(c, [[-6, -10], [-4, 0]], 4, gr); line(c, [[10, -10], [14, 0]], 4, gr);
      c.beginPath(); c.moveTo(-44, -12); c.quadraticCurveTo(-48, -44, -10, -50); c.quadraticCurveTo(36, -54, 42, -24); c.quadraticCurveTo(30, -5, 0, -5); c.quadraticCurveTo(-30, -5, -44, -12); c.closePath(); fs(c, gr);
      c.lineWidth = 8 + gr * 2; c.beginPath(); c.moveTo(-42, -14); c.quadraticCurveTo(-70, -8, -76, -24); c.quadraticCurveTo(-76, -38, -62, -34); c.stroke();    // tail curled round
      ell(c, 32, -36, 8.5, 7.5, 0, gr);                                                                                                                       // head under the arm
      c.beginPath(); c.moveTo(14, -44); c.quadraticCurveTo(46, -56, 46, -26); c.quadraticCurveTo(38, -20, 18, -30); c.closePath(); fs(c, gr);                 // folded arm / wing over the head
      detail(() => { c.beginPath(); c.moveTo(16, -40); c.quadraticCurveTo(40, -50, 42, -28); c.stroke(); for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-30 + i * 10, -48 + Math.abs(i - 2) * 1.5); c.lineTo(-27 + i * 10, -54 + Math.abs(i - 2) * 1.5); c.stroke(); } });
    }
    c.restore();
  });
}

// ------------------------------------------------------------------ misc props
/** Photo (or any image) cropped to a source rect and clipped to a rounded frame with a soft drop shadow. */
export function photo(g, img, dx, dy, dw, dh, o = {}) {
  const { sx = 0, sy = 0, sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height, r = 18, border = '#f2e6c8', bw = 8, alpha = 1, circle = false, tilt = 0 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha, 0, 1);
  ctx.translate(dx + dw / 2, dy + dh / 2); if (tilt) ctx.rotate(tilt); ctx.translate(-dw / 2, -dh / 2);
  const path = () => { ctx.beginPath(); if (circle) ctx.arc(dw / 2, dh / 2, dw / 2, 0, TAU); else if (ctx.roundRect) ctx.roundRect(0, 0, dw, dh, r); else ctx.rect(0, 0, dw, dh); };
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 12; ctx.fillStyle = '#000'; path(); ctx.fill(); ctx.restore();
  ctx.save(); path(); ctx.clip(); ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh); ctx.restore();
  ctx.strokeStyle = border; ctx.lineWidth = bw; path(); ctx.stroke();
  ctx.restore();
}

/** Rubber stamp. k = 0..1 progress of the thump (scale-down + fade-in). */
export function stamp(g, text, x, y, k, o = {}) {
  if (k <= 0) return;
  const { size = 56, color = '#e0483a', rot = -0.1, sub = '' } = o;
  const ctx = g.ctx;
  const s = 1 + 1.6 * (1 - g.ease.outCubic(clamp(k * 3.2, 0, 1)));
  ctx.save();
  ctx.globalAlpha *= clamp(k * 4, 0, 1);
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.font = `800 ${size}px ${L.FONT}`;
  const w = ctx.measureText(text).width + size * 1.1, h = size * (sub ? 2.5 : 1.7);
  ctx.strokeStyle = color; ctx.fillStyle = rgba(color, 0.1); ctx.lineWidth = 9;
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, 14); else ctx.rect(-w / 2, -h / 2, w, h); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 3; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 8); else ctx.rect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24); ctx.stroke();
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, sub ? -size * 0.35 : 0);
  if (sub) { ctx.font = `700 ${size * 0.5}px ${L.FONT}`; ctx.fillText(sub, 0, size * 0.62); }
  ctx.restore();
}

/** Animated tick mark: p 0..1 draws the stroke. */
export function tick(g, x, y, size, p, color = '#8fe08a') {
  if (p <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = size * 0.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 8;
  const a = clamp(p * 2, 0, 1), b2 = clamp(p * 2 - 1, 0, 1);
  ctx.beginPath(); ctx.moveTo(x - size * 0.5, y);
  ctx.lineTo(x - size * 0.5 + size * 0.28 * a, y + size * 0.3 * a);
  if (b2 > 0) ctx.lineTo(x - size * 0.22 + size * 0.72 * b2, y + size * 0.3 - size * 0.95 * b2);
  ctx.stroke();
  ctx.restore();
}

/** Elliptical additive glow (g.fx.glow is circular). */
export function glowEll(g, x, y, rx, ry, rot, color, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, ry / rx);
  g.fx.glow(0, 0, rx, color, a);
  ctx.restore();
}

/** Egg (cream by default) with a soft highlight. */
export function egg(g, x, y, w, h, o = {}) {
  const { color = '#f1e4c4', shade = '#b9a47c', alpha = 1, rot = 0 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(rot);
  const gr = ctx.createRadialGradient(-w * 0.15, -h * 0.2, 2, 0, 0, h * 0.62);
  gr.addColorStop(0, '#fffaf0'); gr.addColorStop(0.35, color); gr.addColorStop(1, shade);
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.moveTo(0, -h / 2);
  ctx.bezierCurveTo(w * 0.62, -h * 0.4, w * 0.58, h * 0.5, 0, h / 2);
  ctx.bezierCurveTo(-w * 0.58, h * 0.5, -w * 0.62, -h * 0.4, 0, -h / 2);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** Simple snow-capped mountain (triangle-ish with a ragged ridge). base centre x, ground y, width w, height h. */
export function mountain(g, x, y, w, h, o = {}) {
  const { color = '#5b6a82', light = '#9fb0c8', snow = '#f4f8ff', snowLine = 0.32, alpha = 1 } = o;
  const ctx = g.ctx;
  const pts = [[-0.5, 0], [-0.34, -0.36], [-0.22, -0.52], [-0.1, -0.8], [0.0, -1.0], [0.08, -0.84], [0.17, -0.66], [0.29, -0.46], [0.5, 0]];
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  const gr = ctx.createLinearGradient(-w / 2, -h, w / 2, 0);
  gr.addColorStop(0, light); gr.addColorStop(0.5, color); gr.addColorStop(1, '#2a3446');
  ctx.fillStyle = gr;
  ctx.beginPath(); pts.forEach(([u, v], i) => (i ? ctx.lineTo(u * w, v * h) : ctx.moveTo(u * w, v * h))); ctx.closePath(); ctx.fill();
  // shaded right flank
  ctx.fillStyle = 'rgba(10,16,30,0.28)';
  ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(0.08 * w, -0.84 * h); ctx.lineTo(0.17 * w, -0.66 * h); ctx.lineTo(0.29 * w, -0.46 * h); ctx.lineTo(0.5 * w, 0); ctx.lineTo(0.1 * w, 0); ctx.closePath(); ctx.fill();
  // snow cap
  ctx.fillStyle = snow;
  ctx.beginPath(); ctx.moveTo(0, -h);
  ctx.lineTo(-0.1 * w, -0.8 * h); ctx.lineTo(-0.06 * w, -(1 - snowLine) * h - 6); ctx.lineTo(-0.02 * w, -(1 - snowLine) * h + 14);
  ctx.lineTo(0.04 * w, -(1 - snowLine) * h - 8); ctx.lineTo(0.1 * w, -(1 - snowLine) * h + 10); ctx.lineTo(0.14 * w, -0.7 * h); ctx.lineTo(0.08 * w, -0.84 * h);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** Metre stick lying horizontally: x0..x1 at y, with cm ticks (10 per metre). */
export function ruler(g, x0, x1, y, a = 1, label = '1 m') {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= clamp(a, 0, 1);
  const hgt = 34;
  ctx.fillStyle = '#f2c14e'; ctx.strokeStyle = '#8a5a14'; ctx.lineWidth = 3;
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y - hgt / 2, x1 - x0, hgt, 6); else ctx.rect(x0, y - hgt / 2, x1 - x0, hgt); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#5a3a0c'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) { const px = x0 + (i / 10) * (x1 - x0); ctx.moveTo(px, y - hgt / 2); ctx.lineTo(px, y - hgt / 2 + (i % 5 === 0 ? 20 : 12)); }
  ctx.stroke();
  ctx.restore();
  g.text.label(label, (x0 + x1) / 2, y + 44, { size: 32, color: '#ffe2a8', alpha: a });
}

/**
 * Draw `fn()` and tint every opaque pixel with an animated rainbow sheen (used for the glossy black Microraptor).
 * The scratch canvas is module-level (no per-frame allocation); `fn` receives a fake `g` whose ctx is the scratch.
 */
let scratch = null;
export function sheen(g, bbox, fn, phase, a = 0.6) {
  const { x, y, w, h } = bbox;
  const q = Math.min(1, 1.0 * (g.scale || 1));
  const pw = Math.ceil(w * q), ph = Math.ceil(h * q);
  if (!scratch) scratch = makeCanvas(pw, ph);
  if (scratch.width < pw || scratch.height < ph) { scratch.width = Math.max(scratch.width, pw); scratch.height = Math.max(scratch.height, ph); }
  const sc = scratch.getContext('2d');
  sc.setTransform(1, 0, 0, 1, 0, 0);
  sc.globalCompositeOperation = 'source-over'; sc.globalAlpha = 1;
  sc.clearRect(0, 0, scratch.width, scratch.height);
  sc.setTransform(q, 0, 0, q, -x * q, -y * q);
  fn({ ...g, ctx: sc });
  sc.setTransform(1, 0, 0, 1, 0, 0);
  sc.globalCompositeOperation = 'source-atop';
  const off = ((phase % 1) + 1) % 1;
  const gr = sc.createLinearGradient(-pw + off * 2 * pw, 0, off * 2 * pw, ph * 0.6);
  [[0, '#12121c'], [0.34, '#12121c'], [0.42, '#1fa98f'], [0.48, '#6a4be8'], [0.54, '#e08aff'], [0.6, '#ffb347'], [0.68, '#12121c'], [1, '#12121c']].forEach(([o2, col]) => gr.addColorStop(o2, col));
  sc.globalAlpha = a; sc.fillStyle = gr; sc.fillRect(0, 0, pw, ph);
  g.ctx.drawImage(scratch, 0, 0, pw, ph, x, y, pw / q, ph / q);
}

/** Convenience: deterministic stepped clock for stop-motion (12 fps unless given). */
export const stepT = (g, t, fps = 12) => g.stepped(t, fps);

/** Four-winged Microraptor gliding (wings spread up and down), facing right; one flat colour so `sheen` can tint it. */
export function microGlide(g, x, y, s, t, color = '#12121c') {
  const c = g.ctx, f = Math.sin(t * 2.4) * 0.05;
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = color;
  c.beginPath(); c.moveTo(-14, 2); c.quadraticCurveTo(-60, 6, -104, 0); c.lineTo(-128, -12); c.lineTo(-138, 3); c.lineTo(-128, 18); c.lineTo(-104, 5); c.quadraticCurveTo(-60, 12, -14, 10); c.closePath(); c.fill();   // tail + fan
  const wing = (sx, sy, tx, ty, bx, by, rot) => {                                  // leading edge sx,sy -> tip tx,ty, scalloped trailing edge back to bx,by
    c.save(); c.rotate(rot); c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo((sx + tx) / 2 + 6, (sy + ty) / 2 - 10 * Math.sign(ty - sy || 1), tx, ty);
    for (let i = 0; i < 6; i++) {
      const u0 = i / 6, u1 = (i + 1) / 6;
      const ax = tx + (bx - tx) * u1, ay = ty + (by - ty) * u1, mx = tx + (bx - tx) * (u0 + u1) / 2 - 7, my = ty + (by - ty) * (u0 + u1) / 2 + 7 * Math.sign(ty - sy || 1);
      c.quadraticCurveTo(mx, my, ax, ay);
    }
    c.closePath(); c.fill(); c.restore();
  };
  wing(14, -4, -66, -84, -22, -6, f);                                              // fore-wings (up and back)
  wing(-6, 10, -92, 66, -4, 18, -f);                                              // hind-wings (down and back)
  c.beginPath(); c.ellipse(0, 4, 24, 10, 0, 0, Math.PI * 2); c.fill();             // body
  c.beginPath(); c.moveTo(18, 0); c.quadraticCurveTo(36, -12, 48, -3); c.lineTo(52, 3); c.lineTo(32, 9); c.closePath(); c.fill();   // head
  c.restore();
}
