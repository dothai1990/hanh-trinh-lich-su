/**
 * scenes/c05/s02x2.js — explore c05s02x2 "Cái đuôi gai mang tên truyện cười" (parent c05s02, from beat 2).
 *
 * Role:      b1 Stegosaurus side view: its ~17 back plates light up one by one, the tallest is measured
 *               (≈ 60 cm), then a soft colour wave runs over the plates and heat wisps rise ("khoe" / "toả nhiệt");
 *            b2 the four tail spikes swing; the name "thagomizer" is typed out; a HOME-MADE 3-panel comic strip
 *               (our own caveman, never a copy of the real cartoon) names the spikes; a scientist silhouette then
 *               stamps the word into a book ("1982");
 *            b3 puzzle evidence on a museum table: an Allosaurus tail bone with a round hole slides in, the
 *               Stegosaurus spike tip slides next to it and locks into the hole ("khớp!"); child-safe — told as
 *               a jigsaw clue, no injury words or drawings.
 * Inputs:    scene contract (spec §3.1); image stegosaurus; narration content/explore/c05.json (c05s02x2).
 *            Event times follow the mp3 sentence timing (0.3 s + duration × cumulative character share).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; every beat idles correctly for any t (breathing, drifting light).
 * Failure:   missing image -> engine placeholder.
 */
import { L, TAU, W, H, FONT, win, sm, jurassic, atmosphereJur, panel, rr, star, person } from './_explore_wp3.js';

const S = { x: 880, y: 880, ppm: 122 };                    // b1 Stegosaurus placement
const IMG = { w: 1400, h: 646, ground: 0.99 * 646 };
// plate centres in image px (near row 10, far row 7 = 17) — measured on assets/img/c05/stegosaurus.png
const PLATES = [
  [195, 262], [268, 232], [370, 185], [515, 150], [680, 118], [875, 130], [1022, 190], [1110, 265], [1195, 300], [1270, 298],
  [300, 190], [430, 150], [585, 100], [775, 80], [960, 120], [1090, 215], [1160, 275],
];
const ORDER = [0, 10, 1, 11, 2, 12, 3, 13, 4, 14, 5, 15, 6, 16, 7, 8, 9];      // tail → head, alternating rows
const toScr = (px, py, o) => ({ x: o.x + (px - IMG.w / 2) * (o.len / IMG.w), y: o.y + (py - IMG.ground) * (o.len / IMG.w) });

const sfxB1 = [
  { at: 0.4, name: 'chirp', opts: { vol: 0.2 } },
  ...Array.from({ length: 17 }, (_, i) => ({ at: 1.0 + i * 0.28, name: 'pop', opts: { vol: 0.28, pitch: 0.8 + i * 0.03 } })),
  { at: 6.0, name: 'sparkle', opts: { vol: 0.35 } },
  { at: 9.9, name: 'sparkle', opts: { vol: 0.3 } }, { at: 12.0, name: 'chime', opts: { vol: 0.25 } },
];
const sfxB2 = [
  { at: 0.5, name: 'whoosh', opts: { vol: 0.6 } }, { at: 1.7, name: 'whoosh', opts: { vol: 0.65 } },
  { at: 5.0, name: 'pop', opts: { vol: 0.35 } }, { at: 6.3, name: 'pop', opts: { vol: 0.35, pitch: 1.1 } }, { at: 7.6, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } },
  { at: 10.2, name: 'chime', opts: { vol: 0.3 } },
  { at: 13.9, name: 'thud', opts: { size: 'small', vol: 0.6 } }, { at: 14.4, name: 'chime', opts: { vol: 0.4, pitch: 1.2 } },
];
const sfxB3 = [
  { at: 0.4, name: 'hum', opts: { dur: 3, vol: 0.2 } }, { at: 5.8, name: 'whoosh', opts: { vol: 0.3 } },
  { at: 8.4, name: 'chime', opts: { vol: 0.3, pitch: 0.8 } },
  { at: 11.2, name: 'whoosh', opts: { vol: 0.35 } }, { at: 13.0, name: 'thud', opts: { size: 'small', vol: 0.6 } }, { at: 13.2, name: 'chime', opts: { vol: 0.5, pitch: 1.3 } },
  { at: 15.9, name: 'whoosh', opts: { vol: 0.5, pitch: 0.8 } },
];

/** Soft glow over one plate (additive, hue shifts with `hue`). */
function plateGlow(g, p, r, a, color) { g.fx.glow(p.x, p.y, r, color, a); }

// ---------------------------------------------------------------- b1
function b1(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  const f = jurassic(g, T, { ax: 14 });
  const o = { x: S.x, y: S.y, len: 9 * S.ppm };
  L.animal(g, 'stego', { x: S.x, y: S.y, ppm: S.ppm, facing: 'right', t: sm(g, T, 12), tail: { amp: 0.02, hz: 0.4 }, head: { lift: 0.02 }, shadowScale: 0.85 });
  // plates light up one by one
  let n = 0;
  const wave = g.p(t, 9.7, 11.5);
  ORDER.forEach((pi, k) => {
    const t0 = 1.0 + k * 0.28;
    const lit = g.p(t, t0, t0 + 0.4);
    if (lit > 0.9) n++;
    const p = toScr(PLATES[pi][0], PLATES[pi][1], o);
    const flash = lit * (1 - g.p(t, t0 + 0.4, t0 + 1.4));
    plateGlow(g, p, 90 + 40 * flash, 0.65 * flash, '#fff2b0');
    if (lit > 0) {
      ctx.save(); ctx.globalAlpha = lit * 0.9; ctx.fillStyle = '#fffbe8';
      ctx.font = `800 26px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 6;
      ctx.fillText(String(k + 1), p.x, p.y);
      ctx.restore();
    }
    // colour wave after the explanation: a travelling tint (display) running tail → head
    if (wave > 0) {
      const ph = (T * 0.8 - pi * 0.12 + k * 0.05);
      const a = 0.35 * wave * (0.5 + 0.5 * Math.sin(ph * TAU));
      plateGlow(g, p, 110, a, k % 2 ? '#ff6fa8' : '#6fd0ff');
    }
  });
  // counter
  const ck = g.p(t, 0.8, 1.6);
  if (ck > 0) {
    panel(g, 1500, 150, 330, 140, 0.8 * ck, '#ffb347');
    ctx.save(); ctx.globalAlpha = ck; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe2a8'; ctx.font = `800 88px ${FONT}`; ctx.fillText(String(Math.min(17, n)), 1600, 218);
    ctx.fillStyle = '#fff3dc'; ctx.font = `600 32px ${FONT}`; ctx.fillText('tấm xương', 1738, 226);
    ctx.restore();
  }
  // tallest plate: bracket + label (the big one in the middle of the back)
  const tp = toScr(680, 5, o), tb = toScr(680, 170, o);
  const mk = g.p(t, 5.8, 7.4);
  if (mk > 0) {
    ctx.save(); ctx.globalAlpha = Math.min(1, mk * 1.5); ctx.strokeStyle = '#ff9a6a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    const bx = tp.x + 120;
    const y1 = tb.y + (tp.y - tb.y) * mk;
    ctx.beginPath(); ctx.moveTo(bx - 18, tb.y); ctx.lineTo(bx, tb.y); ctx.lineTo(bx, y1); ctx.lineTo(bx - 18, y1); ctx.stroke();
    ctx.restore();
    L.chip(g, 'cao khoảng 60 cm', bx + 20, (tb.y + tp.y) / 2, { alpha: g.p(t, 6.6, 7.4), border: '#ff9a6a', size: 34, align: 'left', icon: '📏' });
  }
  // why? two guesses
  L.chip(g, 'để khoe với bạn bè?', 520, 250, { alpha: g.p(t, 10.0, 11.0), border: '#ff6fa8', size: 34, icon: '✨' });
  L.chip(g, 'hay giúp tỏa bớt nóng?', 1480, 360, { alpha: g.p(t, 12.0, 13.0), border: '#ffb347', size: 34, icon: '🔥' });
  // heat wisps rising off the plates
  if (t > 11.6) {
    const k = g.p(t, 11.6, 13.0);
    ctx.save(); ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = 'rgba(255,230,190,0.8)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const p = toScr(PLATES[4 + (i % 6)][0] + (i * 37) % 120, PLATES[4 + (i % 6)][1] - 140, o);
      const u = ((T * 0.35 + i * 0.37) % 1);
      ctx.beginPath();
      for (let s = 0; s <= 8; s++) { const yy = p.y - u * 90 - s * 12; const xx = p.x + Math.sin((s + T * 3 + i) * 0.9) * 8; if (s) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }
      ctx.globalAlpha = 0.5 * k * (1 - u);
      ctx.stroke();
    }
    ctx.restore();
  }
  g.text.era('Stegosaurus', g.p(t, 0, 1), { sub: 'những tấm xương trên lưng' });
  atmosphereJur(g, T, 0.9);
  f.done();
}

// ---------------------------------------------------------------- b2
/** Home-made cave kid (round head, fur tunic, hair tuft) pointing with a stick. facing right. */
function caveman(g, x, y, h, o = {}) {
  const c = g.ctx;
  const { point = 0, t = 0, glad = 0 } = o;
  c.save();
  c.translate(x, y); c.scale(h / 100, h / 100);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const sw = Math.sin(t * 2) * 0.8;
  c.strokeStyle = '#3a2a1c'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-5, -38); c.lineTo(-7, -2); c.moveTo(5, -38); c.lineTo(7, -2); c.stroke();
  c.fillStyle = '#a8703a';                                    // fur tunic with zig-zag hem
  c.beginPath(); c.moveTo(-14, -74); c.lineTo(14, -74); c.lineTo(16, -34); c.lineTo(10, -38); c.lineTo(5, -32); c.lineTo(0, -38); c.lineTo(-5, -32); c.lineTo(-10, -38); c.lineTo(-16, -34); c.closePath(); c.fill();
  c.strokeStyle = '#ffd9b0'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-12, -70); c.lineTo(-17, -50 + sw); c.stroke();                      // arm back
  c.beginPath(); c.moveTo(12, -70); c.lineTo(12 + 26 * point, -70 + 14 * point - 10 * (1 - point) + (1 - point) * 20); c.stroke();   // pointing arm
  if (point > 0) { c.strokeStyle = '#6a4a28'; c.lineWidth = 4; c.beginPath(); c.moveTo(12 + 24 * point, -62 + 12 * point); c.lineTo(12 + 62 * point, -50 + 20 * point); c.stroke(); }
  c.fillStyle = '#ffd9b0'; c.beginPath(); c.ellipse(0, -90, 15, 17, 0, 0, TAU); c.fill();       // head
  c.fillStyle = '#2a1c12'; c.beginPath(); c.ellipse(-2, -102, 17, 8, 0, Math.PI, TAU); c.fill(); // hair
  c.beginPath(); c.moveTo(-3, -108); c.lineTo(2, -122); c.lineTo(6, -108); c.closePath(); c.fill();
  c.fillStyle = '#1a1208'; c.beginPath(); c.arc(5, -92, 2.4, 0, TAU); c.arc(-4, -92, 2.4, 0, TAU); c.fill();
  c.strokeStyle = '#1a1208'; c.lineWidth = 2; c.beginPath(); c.arc(0, -85 - glad * 1, 5, 0.2, Math.PI - 0.2); c.stroke();
  c.restore();
}

/** Little tail diagram: a curved tail line with 4 spikes (home-made). */
function tailDiagram(g, x, y, s, hi = 0, T = 0) {
  const c = g.ctx;
  c.save(); c.translate(x, y); c.scale(s, s);
  c.lineCap = 'round';
  c.strokeStyle = '#6b8a3a'; c.lineWidth = 16;
  c.beginPath(); c.moveTo(130, 20); c.quadraticCurveTo(40, 30, -40, -10); c.stroke();
  for (let i = 0; i < 4; i++) {
    const a = -2.5 + i * 0.28, bx = -34, by = -8;
    c.strokeStyle = hi > 0 ? `rgba(255,${210 - 60 * hi},${120 - 60 * hi},1)` : '#e8e0c8'; c.lineWidth = 9;
    c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a) * 78, by + Math.sin(a) * 78); c.stroke();
  }
  if (hi > 0) { c.globalAlpha = hi * (0.5 + 0.5 * Math.sin(T * 6)); c.strokeStyle = '#ffe2a8'; c.lineWidth = 3; c.beginPath(); c.arc(-60, -40, 60, 0, TAU); c.stroke(); }
  c.restore();
}

function speech(g, x, y, w, h, text, k, tail = { x: 0, y: 40 }) {
  if (k <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha = Math.min(1, k * 1.5); c.translate(x, y); c.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k);
  c.fillStyle = '#fffdf2'; c.strokeStyle = '#3a2a1c'; c.lineWidth = 4;
  rr(c, -w / 2, -h / 2, w, h, 22); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(tail.x - 12, h / 2 - 2); c.lineTo(tail.x, h / 2 + tail.y); c.lineTo(tail.x + 14, h / 2 - 2); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#fffdf2'; c.fillRect(tail.x - 10, h / 2 - 5, 22, 6);
  c.fillStyle = '#2a1c12'; c.font = `800 ${Math.min(34, w * 0.15)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, 0, 2);
  c.restore();
}

function b2(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  const f = jurassic(g, T, { ax: 14, dim: 0.28 });
  const o = { x: 520, y: 900, len: 9 * 92 };
  // the stego is seen from the tail end: tail on the left; spikes swing with whoosh arcs
  const sw = 0.2 + 0.2 * g.p(t, 0.3, 1.0);
  const tailHz = 0.8;
  L.animal(g, 'stego', { x: o.x, y: o.y, ppm: 92, facing: 'right', t: sm(g, T, 12), tail: { amp: 0.05 + sw * 0.5, hz: tailHz }, head: { lift: 0.02 }, shadowScale: 0.85 });
  // whoosh crescents timed with the two swings (0.5 s and 1.7 s) and idle
  const sp = toScr(60, 300, o);
  for (const t0 of [0.4, 1.6]) {
    const k = g.p(t, t0, t0 + 0.7, 'linear');
    if (k > 0 && k < 1) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = `rgba(255,244,214,${0.5 * (1 - k) * (1 - i * 0.28)})`; ctx.lineWidth = 14 - i * 4;
        ctx.beginPath(); ctx.arc(sp.x + 40, sp.y + 10, 150 + i * 22, -1.2 + k * 1.3, -0.2 + k * 1.3); ctx.stroke();
      }
      ctx.restore();
    }
  }
  L.chip(g, '4 chiếc gai ở đuôi', 330, 520, { alpha: g.p(t, 0.5, 1.5) * (1 - g.p(t, 4.2, 5.0)), border: '#ff8a5c', size: 34 });
  // the name, typed out letter by letter
  const word = 'thagomizer';
  const nTyped = Math.floor(g.p(t, 1.8, 4.2, 'linear') * (word.length + 0.99));
  if (nTyped > 0) {
    ctx.save();
    ctx.globalAlpha = 1 - g.p(t, 11.0, 11.8) * 0.0;
    ctx.font = `800 96px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const full = ctx.measureText(word).width;
    const wx = 250, wy = 330;
    panel(g, wx - 40, wy - 80, full + 80, 160, 0.7 * g.p(t, 1.8, 2.4), '#ffb347');
    ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 10; ctx.fillStyle = '#ffe2a8';
    ctx.fillText(word.slice(0, nTyped), wx, wy + 4);
    ctx.restore();
  }
  // comic strip (our own drawing)
  const ck = g.p(t, 4.7, 5.5, 'outCubic') * (1 - g.p(t, 11.6, 12.4));
  if (ck > 0.01) {
    ctx.save(); ctx.globalAlpha = ck; ctx.translate((1 - ck) * 120, 0);
    const PW = 280, PH = 330, PY = 130, PX0 = 1000;
    for (let i = 0; i < 3; i++) {
      const px = PX0 + i * (PW + 22);
      ctx.fillStyle = '#f7ecd2'; rr(ctx, px, PY, PW, PH, 14); ctx.fill();
      ctx.strokeStyle = '#2a1c12'; ctx.lineWidth = 6; ctx.stroke();
      ctx.save(); rr(ctx, px + 6, PY + 6, PW - 12, PH - 12, 10); ctx.clip();
      const sky = ctx.createLinearGradient(0, PY, 0, PY + PH); sky.addColorStop(0, '#ffe9b8'); sky.addColorStop(1, '#f1c98a');
      ctx.fillStyle = sky; ctx.fillRect(px, PY, PW, PH);
      ctx.fillStyle = '#c99a5c'; ctx.fillRect(px, PY + PH - 70, PW, 70);
      const ph = g.p(t, 5.0 + i * 1.3, 5.9 + i * 1.3);
      if (ph > 0) {
        ctx.globalAlpha = ph;
        if (i === 0) { caveman(g, px + 82, PY + PH - 24, 170, { t: T, point: 0.4 }); tailDiagram(g, px + 190, PY + 190, 0.8, 0, T); }
        if (i === 1) { caveman(g, px + 82, PY + PH - 24, 170, { t: T, point: 1 }); tailDiagram(g, px + 200, PY + 190, 0.8, 1, T); }
        if (i === 2) { caveman(g, px + 100, PY + PH - 24, 190, { t: T, point: 0.2, glad: 1 }); }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      if (i === 0) speech(g, px + 150, PY + 52, 220, 56, 'Đây là đuôi!', g.p(t, 5.4, 6.0), { x: -40, y: 36 });
      if (i === 1) speech(g, px + 150, PY + 52, 220, 56, 'Gai đuôi!', g.p(t, 6.7, 7.3), { x: -40, y: 36 });
      if (i === 2) speech(g, px + 150, PY + 52, 250, 56, 'tha-gô-mai-dơ!', g.p(t, 8.0, 8.6), { x: -50, y: 36 });
    }
    ctx.restore();
    L.chip(g, '1982: một tranh vui đặt tên', 1440, 530, { alpha: g.p(t, 9.4, 10.2) * ck, border: '#ffe2a8', size: 32, icon: '🖍️' });
  }
  // the scientist stamps the word into a book
  const bk = g.p(t, 11.8, 12.8, 'outCubic');
  if (bk > 0) {
    // book
    ctx.save(); ctx.translate(1420, 760); ctx.globalAlpha = bk;
    ctx.fillStyle = '#7a2e2e'; rr(ctx, -330, -120, 660, 250, 20); ctx.fill();
    ctx.fillStyle = '#f7ecd2'; rr(ctx, -312, -104, 302, 218, 10); ctx.fill(); rr(ctx, 10, -104, 302, 218, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,30,0.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-290, -70 + i * 30); ctx.lineTo(-30, -70 + i * 30); ctx.moveTo(30, -70 + i * 30); ctx.lineTo(290, -70 + i * 30); ctx.stroke(); }
    ctx.fillStyle = '#2a1c12'; ctx.font = `800 40px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const st = g.p(t, 13.9, 14.3, 'outBack');
    ctx.font = `800 30px ${FONT}`; ctx.fillText('sách khủng long', -160, -78);
    if (st > 0) {
      ctx.save(); ctx.translate(150, -10); ctx.rotate(-0.12); ctx.scale(0.6 + 0.4 * st, 0.6 + 0.4 * st);
      ctx.globalAlpha = Math.min(1, st * 2);
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 7; rr(ctx, -128, -34, 256, 68, 10); ctx.stroke();
      ctx.fillStyle = '#c0392b'; ctx.font = `800 42px ${FONT}`; ctx.fillText('thagomizer', 0, 3);
      ctx.restore();
    }
    ctx.restore();
    // scientist with a stamp
    const hit = g.p(t, 13.5, 13.9, 'inQuad') * (1 - g.p(t, 13.9, 14.5));
    person(g, 1010, 900, 330, { kind: 'man', hat: false, t: T, alpha: bk });
    ctx.save(); ctx.globalAlpha = bk;
    ctx.translate(1090, 890 - 250 - 80 * (1 - hit) + 100 * hit);
    ctx.fillStyle = '#6a4a28'; rr(ctx, -12, -70, 24, 70, 8); ctx.fill();
    ctx.fillStyle = '#c0392b'; rr(ctx, -44, -4, 88, 30, 8); ctx.fill();
    ctx.restore();
    if (t > 13.9) { star(g, 1570, 740, 90 * g.p(t, 13.9, 14.4, 'outBack'), 1 - g.p(t, 14.6, 16)); star(g, 1280, 700, 50 * g.p(t, 14.0, 14.5, 'outBack'), 1 - g.p(t, 14.8, 16)); }
    L.chip(g, 'các nhà khoa học dùng luôn!', 1420, 590, { alpha: g.p(t, 14.4, 15.2), border: '#6fbf6a', size: 34, icon: '✔' });
  }
  g.text.era('Cái tên ngộ nghĩnh', g.p(t, 0, 1), { sub: 'thagomizer' });
  atmosphereJur(g, T, 0.7);
  f.done();
}

// ---------------------------------------------------------------- b3
/** Allosaurus tail bone (side view, centre x,y, width ~ w) with a round hole; hole pos returned. */
function tailBone(g, x, y, w, holeGlow, T) {
  const c = g.ctx;
  c.save(); c.translate(x, y); c.scale(w / 400, w / 400);
  c.lineJoin = 'round';
  const grad = c.createLinearGradient(-200, -120, 200, 140);
  grad.addColorStop(0, '#f5ecd2'); grad.addColorStop(0.6, '#dccaa0'); grad.addColorStop(1, '#b49a68');
  // neural spine
  c.fillStyle = grad; c.strokeStyle = '#8a7048'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-40, -70); c.quadraticCurveTo(-30, -190, -6, -200); c.quadraticCurveTo(24, -196, 40, -70); c.closePath(); c.fill(); c.stroke();
  // transverse processes
  c.beginPath(); c.moveTo(-200, -20); c.quadraticCurveTo(-170, -64, -110, -52); c.lineTo(-110, 20); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(200, -20); c.quadraticCurveTo(170, -64, 110, -52); c.lineTo(110, 20); c.closePath(); c.fill(); c.stroke();
  // centrum (spool)
  c.beginPath(); c.moveTo(-170, -50); c.quadraticCurveTo(-120, -90, 0, -80); c.quadraticCurveTo(120, -90, 170, -50); c.quadraticCurveTo(190, 20, 170, 100); c.quadraticCurveTo(100, 140, 0, 130); c.quadraticCurveTo(-100, 140, -170, 100); c.quadraticCurveTo(-190, 20, -170, -50); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(120,96,60,0.4)'; c.lineWidth = 3;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-140 + i * 70, -60); c.quadraticCurveTo(-130 + i * 70, 20, -140 + i * 70, 110); c.stroke(); }
  // the hole
  const hx = -20, hy = 28, hr = 38;
  const hg = c.createRadialGradient(hx, hy, 6, hx, hy, hr);
  hg.addColorStop(0, '#120c06'); hg.addColorStop(0.8, '#2a1c10'); hg.addColorStop(1, '#6a5232');
  c.fillStyle = hg; c.beginPath(); c.arc(hx, hy, hr, 0, TAU); c.fill();
  c.strokeStyle = '#8a7048'; c.lineWidth = 5; c.stroke();
  if (holeGlow > 0) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,226,168,${holeGlow * (0.6 + 0.4 * Math.sin(T * 6))})`; c.lineWidth = 8; c.beginPath(); c.arc(hx, hy, hr + 12, 0, TAU); c.stroke(); }
  c.restore();
  return { x: x + (-20) * (w / 400), y: y + 28 * (w / 400), r: 38 * (w / 400) };
}

/** Stegosaurus tail spike (horn-like cone) pointing left; tip at (x,y). */
function spike(g, x, y, len, glow = 0) {
  const c = g.ctx;
  c.save(); c.translate(x, y);
  const grad = c.createLinearGradient(0, -30, 0, 30);
  grad.addColorStop(0, '#b9ae98'); grad.addColorStop(0.5, '#8a7e68'); grad.addColorStop(1, '#5a4e3c');
  c.fillStyle = grad; c.strokeStyle = '#3a3226'; c.lineWidth = 5; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.4, -18, len, -34); c.lineTo(len, 34); c.quadraticCurveTo(len * 0.4, 18, 0, 0); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(20, -4); c.quadraticCurveTo(len * 0.45, -14, len - 30, -22); c.stroke();
  c.strokeStyle = 'rgba(40,30,20,0.4)'; c.lineWidth = 3;
  for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(len * i / 6, -28 + 3 * i); c.lineTo(len * i / 6, 28 - 3 * i); c.stroke(); }
  c.restore();
  if (glow > 0) g.fx.glow(x, y, 120, '#ffe2a8', glow);
}

function b3(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  // museum table scene: warm dark room, spotlight cone, table top
  const bgr = ctx.createLinearGradient(0, 0, 0, H);
  bgr.addColorStop(0, '#1b1612'); bgr.addColorStop(1, '#0b0805');
  ctx.fillStyle = bgr; ctx.fillRect(-50, -50, W + 100, H + 100);
  // spotlight cone
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const cone = ctx.createLinearGradient(0, 0, 0, 800);
  cone.addColorStop(0, 'rgba(255,226,168,0.28)'); cone.addColorStop(1, 'rgba(255,226,168,0.05)');
  ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(800, -20); ctx.lineTo(1120, -20); ctx.lineTo(1500, 820); ctx.lineTo(420, 820); ctx.closePath(); ctx.fill();
  ctx.restore();
  // table
  const tb = ctx.createLinearGradient(0, 760, 0, 1080);
  tb.addColorStop(0, '#5a3d22'); tb.addColorStop(1, '#2a1a0c');
  ctx.fillStyle = tb; ctx.fillRect(0, 780, W, 300);
  ctx.fillStyle = 'rgba(255,226,168,0.12)'; ctx.beginPath(); ctx.ellipse(960, 800, 640, 46, 0, 0, TAU); ctx.fill();
  L.motes(g, T, { count: 40, color: '#ffe2a8', alpha: 0.35, wind: 5, y0: 100, y1: 760, seed: 'tab-motes', size: 2.4 });
  // bone: slides in from the left at 5.8
  const bs = g.p(t, 5.6, 7.6, 'outCubic');
  const BX = 700 + (1 - bs) * -900, BY = 600;
  const holeK = g.p(t, 8.2, 9.0) * (1 - g.p(t, 12.6, 13.4));
  let hole = null;
  if (bs > 0) hole = tailBone(g, BX, BY, 520, holeK, T);
  // the spike slides in from the right at 11.0 and locks at 13.0
  const sk = g.p(t, 10.8, 13.0, 'inOutCubic');
  if (bs >= 1 && t > 10.6 && hole) {
    const tipX = hole.x + (1 - sk) * 760 + 10;
    const wob = (1 - sk) * 14 * Math.sin(t * 9);
    spike(g, tipX, hole.y + wob, 440, g.p(t, 13.0, 13.4) * (1 - g.p(t, 13.4, 15)) * 0.9);
    L.chip(g, 'khớp!', hole.x + 180, hole.y - 190, { alpha: g.p(t, 13.2, 13.8), border: '#ffe2a8', size: 52, icon: '🧩' });
    if (t > 13.0) {
      star(g, hole.x, hole.y, 120 * g.p(t, 13.0, 13.5, 'outBack'), 1 - g.p(t, 13.6, 15.4));
      g.fx.shockwave(hole.x, hole.y, g.p(t, 13.0, 14.2, 'linear'), 260, '#ffe2a8', 10);
    }
  }
  if (hole && t < 11) L.chip(g, 'một lỗ tròn', hole.x + 130, hole.y - 120, { alpha: g.p(t, 8.2, 9.0) * (1 - g.p(t, 10.4, 11)), border: '#ffe2a8', size: 36, icon: '⭕' });
  L.chip(g, 'xương đuôi Allosaurus', 520, 880, { alpha: g.p(t, 7.0, 8.0), border: '#d9c7a0', size: 30 });
  // title card for the question
  const qk = g.p(t, 0.4, 1.4) * (1 - g.p(t, 5.0, 6.0));
  if (qk > 0) L.chip(g, 'Gai đuôi có phải vũ khí tự vệ không?', 960, 330, { alpha: qk, border: '#ff8a5c', size: 46, icon: '❓' });
  L.chip(g, 'Em hãy xem bằng chứng!', 960, 420, { alpha: g.p(t, 3.6, 4.4) * (1 - g.p(t, 5.2, 5.8)), border: '#ffe2a8', size: 40, icon: '🔍' });
  // the conclusion: small Stegosaurus swings its tail
  const fk = g.p(t, 15.5, 16.5);
  if (fk > 0) {
    const sx = 1500, sy = 905;
    ctx.save(); ctx.globalAlpha = fk;
    L.animal(g, 'stego', { x: sx, y: sy, ppm: 52, facing: 'right', t: sm(g, T, 12), tail: { amp: 0.28, hz: 0.8 }, head: { lift: 0.02 }, shadowScale: 0.8 });
    ctx.restore();
    L.chip(g, 'gai đuôi dùng để tự vệ', 1500, 540, { alpha: fk, border: '#6fbf6a', size: 34, icon: '🛡️' });
  }
  g.text.era('Bằng chứng khớp như mảnh ghép', g.p(t, 0, 1), { sub: 'xương Allosaurus · gai Stegosaurus' });
  void W;
}

export default {
  id: 'c05s02x2',
  images: { stego: 'c05/stegosaurus' },
  ambient: { name: 'wind', vol: 0.15 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 12, hint: 'Bấm để biết tên cái đuôi!', hotspot: { x: 360, y: 520 }, sfx: sfxB1 },
    { id: 'b2', duration: 12, hint: 'Bấm để xem bằng chứng!', hotspot: { x: 960, y: 560 }, sfx: sfxB2 },
    { id: 'b3', duration: 12, hint: 'Bấm để khám phá tiếp!', hotspot: { x: 960, y: 560 }, sfx: sfxB3 },
  ],
  render(g, b, t) {
    if (b < 0) { b1(g, 0.01); return; }
    if (b === 0) b1(g, t);
    else if (b === 1) b2(g, t);
    else b3(g, t);
    if (b >= 1) L.wash(g, '#04080f', 0.5 * (1 - g.p(t, 0, 0.5)));
  },
};
