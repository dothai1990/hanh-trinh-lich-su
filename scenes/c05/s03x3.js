/**
 * scenes/c05/s03x3.js — explore c05s03x3 "Quái vật dưới mỏ đá phấn" (parent c05s03, from beat 3 = last beat).
 *
 * Role:      b1 lantern-lit chalk tunnel near Maastricht (Hà Lan), late 1700s: miners (silhouettes) tap the wall with
 *               picks (stepped), a giant jaw "dài hơn 1 mét" appears in the chalk, the idea that an animal can vanish
 *               (a dissolving silhouette in a thought bubble) and the name Mosasaurus = "thằn lằn sông Meuse";
 *            b2 Mosasaurus close-up: an extra tooth row on the roof of the mouth (X-ray lens, snake comparison),
 *               it surfaces to breathe with lungs (bubbles, splash), the tail fin (hedged "có lẽ"), size line-up
 *               ~12 m beside a school bus, and a monitor-lizard silhouette ("họ hàng xa", not a dinosaur).
 * Inputs:    scene contract (spec §3.1); image mosasaurus; narration content/explore/c05.json (c05s03x3).
 *            Event times follow the mp3 sentence timing (0.3 s + duration × cumulative character share).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; no gore (bones are fossils; extinction = a silhouette fading to sparkles);
 *            idle loops (lantern flicker, bobbing) for any t.
 * Failure:   missing image -> engine placeholder.
 */
import { L, TAU, W, H, FONT, sm, seaFloor, underForeground, blueprint, panel, rr, bone, star, strataBlock, person, thought, aboveSea } from './_explore_wp3.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const sfxB1 = [
  { at: 0.4, name: 'hum', opts: { dur: 6, vol: 0.2 } },
  ...[3.2, 4.1, 5.0, 5.9, 6.8].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.45 } })),
  { at: 8.0, name: 'sparkle', opts: { vol: 0.35 } }, { at: 11.8, name: 'chime', opts: { vol: 0.3 } },
  { at: 14.2, name: 'whoosh', opts: { vol: 0.3, pitch: 1.3 } }, { at: 17.6, name: 'chime', opts: { vol: 0.4, pitch: 1.2 } },
];
const sfxB2 = [
  { at: 0.4, name: 'water', opts: { dur: 6, vol: 0.3 } }, { at: 1.4, name: 'sparkle', opts: { vol: 0.3 } },
  { at: 6.6, name: 'whoosh', opts: { vol: 0.3, pitch: 0.7 } }, { at: 8.6, name: 'splash', opts: { vol: 0.6 } },
  { at: 10.8, name: 'pop', opts: { vol: 0.35 } }, { at: 12.6, name: 'chime', opts: { vol: 0.3 } }, { at: 13.4, name: 'thud', opts: { size: 'big', vol: 0.4 } },
  { at: 17.2, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } },
];

// ---------------------------------------------------------------- b1: the chalk tunnel
function tunnel(g, T) {
  const ctx = g.ctx;
  const bg = g.layer('chalk-wall', W, H, (c) => {
    c.fillStyle = '#080605'; c.fillRect(0, 0, W, H);
    // arched chalk wall
    c.save();
    c.beginPath(); c.moveTo(160, H); c.lineTo(160, 380); c.quadraticCurveTo(160, 90, 960, 90); c.quadraticCurveTo(1760, 90, 1760, 380); c.lineTo(1760, H); c.closePath(); c.clip();
    strataBlock(c, 160, 60, 1600, 1100, 'chalk', 'ms-chalk');
    // pits / chisel marks
    const r = g.rng('chalk-marks');
    for (let i = 0; i < 90; i++) { c.strokeStyle = 'rgba(120,110,90,0.35)'; c.lineWidth = 2 + r() * 2; c.beginPath(); const x = 200 + r() * 1520, y = 150 + r() * 800; c.moveTo(x, y); c.lineTo(x + 20 + r() * 40, y + (r() - 0.5) * 20); c.stroke(); }
    c.restore();
    // timber props
    c.fillStyle = '#4a3220';
    c.fillRect(130, 330, 56, 750); c.fillRect(1734, 330, 56, 750); c.fillRect(110, 300, 1700, 56);
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(150, 330, 14, 750); c.fillRect(1754, 330, 14, 750);
    // floor
    const fl = c.createLinearGradient(0, 900, 0, H); fl.addColorStop(0, '#5a5448'); fl.addColorStop(1, '#16120e');
    c.fillStyle = fl; c.fillRect(0, 900, W, H - 900);
  });
  ctx.drawImage(bg, 0, 0, W, H);
  // warm lantern pools (flickering)
  const lanterns = [[330, 470], [960, 300], [1560, 470]];
  lanterns.forEach(([x, y], i) => {
    const fl = 0.8 + 0.2 * Math.sin(T * 9 + i * 2.1) * Math.sin(T * 3.3 + i);
    g.fx.glow(x, y, 520, '#ffb454', 0.5 * fl);
    g.fx.glow(x, y, 130, '#fff0b0', 0.8 * fl);
    ctx.save(); ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, 330); ctx.lineTo(x, y - 30); ctx.stroke();
    ctx.fillStyle = '#3a2814'; rr(ctx, x - 22, y - 34, 44, 70, 8); ctx.fill();
    ctx.fillStyle = `rgba(255,224,150,${0.85 * fl})`; rr(ctx, x - 14, y - 24, 28, 50, 6); ctx.fill();
    ctx.restore();
  });
}

function giantJaw(g, x, y, len, reveal) {
  if (reveal <= 0) return;
  const c = g.ctx;
  c.save(); c.translate(x, y);
  // reveal wipe left → right
  c.beginPath(); c.rect(-len * 0.6, -len * 0.4, len * 1.2 * reveal, len * 0.8); c.clip();
  const s = len / 400;
  c.scale(s, s);
  c.lineJoin = 'round';
  const gr = c.createLinearGradient(0, -60, 0, 80); gr.addColorStop(0, '#f2e6c4'); gr.addColorStop(1, '#bfa97a');
  c.fillStyle = gr; c.strokeStyle = '#6a5636'; c.lineWidth = 5;
  // lower jaw bone
  c.beginPath(); c.moveTo(-200, 30); c.quadraticCurveTo(-60, 0, 120, -8); c.lineTo(205, 6); c.lineTo(190, 38); c.quadraticCurveTo(0, 82, -170, 80); c.quadraticCurveTo(-210, 60, -200, 30); c.closePath(); c.fill(); c.stroke();
  // teeth
  c.fillStyle = '#fffbe8'; c.strokeStyle = '#7a6640'; c.lineWidth = 2.5;
  for (let i = 0; i < 14; i++) { const u = i / 13, px = -150 + u * 340, py = -4 + u * 4; c.beginPath(); c.moveTo(px - 9, py); c.quadraticCurveTo(px, py - 56 - 8 * Math.sin(i), px + 11, py - 2); c.closePath(); c.fill(); c.stroke(); }
  c.restore();
}

function b1(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  tunnel(g, T);
  // dust motes in the lantern light
  L.motes(g, T, { count: 60, color: '#ffe2a0', alpha: 0.45, wind: 6, y0: 200, y1: 900, seed: 'tun-motes', size: 2.4 });
  // the jaw appears in the wall as the miners tap (7.6 -> 11)
  const reveal = g.p(t, 7.4, 10.6, 'inOutSine');
  const JX = 1180, JY = 700, JL = 380;
  if (reveal > 0) g.fx.glow(JX, JY, 300, '#fff0c0', 0.3 * reveal);
  giantJaw(g, JX, JY, JL, reveal);
  // falling chalk dust while it is uncovered
  if (t > 7.4 && t < 12.5) g.fx.particles({ seed: 'chalk-dust', count: 50, t: t - 7.4, origin: { x: JX - 60, y: JY - 130 }, originSpread: 180, speed: [10, 50], angle: [Math.PI * 0.4, Math.PI * 0.6], life: [1.2, 2.2], size: [3, 7], colors: ['rgba(240,236,224,0.8)'], blend: 'source-over', loop: true, emitOver: 4, gravity: 40, alpha: 0.7 });
  // miners: two with picks (stepped swings), one holding a lantern
  const swing = (ph) => Math.sin(sm(g, T * 1.0, 8) * 4.4 + ph);
  const minerDraw = (x, y, h, ph, flip) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(flip * h / 100, h / 100); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const sw = swing(ph);
    const d = (col, grow) => {
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 7 + grow;
      ctx.beginPath(); ctx.moveTo(-5, -40); ctx.lineTo(-7, -2); ctx.moveTo(5, -40); ctx.lineTo(8, -2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-11, -76); ctx.quadraticCurveTo(-14, -56, -11, -38); ctx.lineTo(11, -38); ctx.quadraticCurveTo(14, -56, 11, -76); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -86, 9 + grow * 0.4, 10 + grow * 0.4, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -93, 12 + grow * 0.4, 5, 0, Math.PI, TAU); ctx.fill();               // cap
      ctx.lineWidth = 5 + grow; ctx.beginPath(); ctx.moveTo(8, -72); ctx.lineTo(24 + 8 * sw, -62 - 14 * Math.max(0, sw)); ctx.stroke();   // arm with pick
    };
    d('rgba(255,196,120,0.85)', 3.5); d('#120d09', 0);
    ctx.strokeStyle = '#6a4a28'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(24 + 8 * sw, -62 - 14 * Math.max(0, sw)); ctx.lineTo(48 + 10 * sw, -78 - 24 * Math.max(0, sw)); ctx.stroke();
    ctx.strokeStyle = '#aab2ba'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(42 + 10 * sw, -92 - 24 * Math.max(0, sw)); ctx.lineTo(56 + 10 * sw, -66 - 24 * Math.max(0, sw)); ctx.stroke();
    ctx.restore();
  };
  minerDraw(900, 985, 400, 0, 1);
  minerDraw(700, 995, 380, 1.4, 1);
  // a miner stands with a lantern at the left edge
  person(g, 250, 990, 380, { kind: 'man', hat: true, t: T, alpha: 1 });
  // hits flash on the wall
  [3.2, 4.1, 5.0, 5.9, 6.8].forEach((t0) => { const k = g.p(t, t0, t0 + 0.4, 'linear'); if (k > 0 && k < 1) { star(g, 1120, 690, 60 * (1 - k * 0.5), 1 - k, '#fff0c0'); } });
  // jaw measure: a bracket along the jaw ("hơn 1 mét")
  const mk = g.p(t, 9.6, 10.8);
  if (mk > 0) L.dimension(g, JX - JL * 0.5, JY + 110, JX - JL * 0.5 + JL * mk, JY + 110, 'dài hơn 1 mét', mk);
  // chips
  L.chip(g, 'Maastricht, Hà Lan', 960, 190, { alpha: g.p(t, 0.5, 1.5) * (1 - g.p(t, 6.6, 7.4)), border: '#ffe2a8', size: 42, icon: '📍' });
  L.chip(g, 'hơn 200 năm trước', 960, 262, { alpha: g.p(t, 1.6, 2.6) * (1 - g.p(t, 6.6, 7.4)), border: '#ffb454', size: 36, icon: '🕯️' });
  L.chip(g, 'Em có biết không?', 960, 190, { alpha: g.p(t, 11.7, 12.5) * (1 - g.p(t, 14.2, 15.0)), border: '#ffb347', size: 40, icon: '💡' });
  // the idea: an animal can vanish (silhouette dissolves into sparkles inside a thought bubble)
  const tk = g.p(t, 13.2, 14.4);
  if (tk > 0) {
    const bx = 1500, by = 330;
    thought(g, bx, by, 190, tk * (1 - g.p(t, 17.0, 18.0)), { x: 1250, y: 520 });
    const fade = 1 - g.p(t, 15.0, 17.0);
    ctx.save(); ctx.globalAlpha = tk * fade * (1 - g.p(t, 17.0, 18.0));
    L.animal(g, 'mosa', { x: bx, y: by + 20, length: 260, facing: 'right', t: sm(g, T, 10), silhouette: 0.85, silhouetteColor: '#1c3d46', tail: { amp: 0.08, hz: 1.2 }, shadow: false });
    ctx.restore();
    if (t > 15.0 && t < 17.8) g.fx.particles({ seed: 'vanish', count: 60, t: t - 15.0, origin: { x: bx, y: by + 20 }, originSpread: 100, speed: [20, 90], angle: [-Math.PI, 0], life: [0.9, 1.8], size: [3, 6], colors: ['#fff0c0', '#9fe0ff'], blend: 'lighter', fade: 'out', shape: 'glow', alpha: 0.8 });
    L.chip(g, 'loài vật có thể biến mất', bx, by + 250, { alpha: g.p(t, 14.0, 15.0) * (1 - g.p(t, 17.0, 18.0)), border: '#9fe0ff', size: 34, icon: '✨' });
  }
  // the name + the river
  const nk = g.p(t, 17.4, 18.4);
  if (nk > 0) {
    panel(g, 1020, 180, 820, 300, 0.82 * nk, '#ffb454');
    ctx.save(); ctx.globalAlpha = nk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `800 96px ${FONT}`; ctx.fillStyle = '#ffe2a8'; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 10;
    ctx.fillText('Mosasaurus', 1430, 270);
    ctx.font = `600 40px ${FONT}`; ctx.fillStyle = '#fff3dc'; ctx.fillText('= thằn lằn sông Meuse', 1430, 360);
    ctx.shadowBlur = 0; ctx.strokeStyle = '#6fb8e8'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); for (let i = 0; i <= 40; i++) { const xx = 1130 + i * 15, yy = 425 + 10 * Math.sin(i * 0.5 + T * 2); if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); } ctx.stroke();
    ctx.restore();
  }
  g.text.era('Hầm đá phấn', g.p(t, 0, 1), { sub: 'gần thị trấn Maastricht' });
}

// ---------------------------------------------------------------- b2
/** Roof-of-the-mouth X-ray: outer tooth row + the extra row (gold), plus a tiny snake head for comparison. */
function palateLens(g, cx, cy, r, k, T, t) {
  const c = g.ctx;
  if (k <= 0) return;
  c.save(); c.globalAlpha = k;
  c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fillStyle = '#0a2236'; c.fill();
  c.save(); c.clip();
  const gr = c.createRadialGradient(cx, cy, 20, cx, cy, r); gr.addColorStop(0, '#16507a'); gr.addColorStop(1, '#06182a'); c.fillStyle = gr; c.fillRect(cx - r, cy - r, r * 2, r * 2);
  // upper jaw seen from below: a curved bone with two rows of teeth
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = '#efe0b8'; c.lineWidth = 34;
  c.beginPath(); c.moveTo(cx - r + 40, cy - 70); c.quadraticCurveTo(cx, cy - 150, cx + r - 40, cy - 70); c.stroke();
  const tooth = (x, y, h, col, glow) => { c.fillStyle = col; c.strokeStyle = 'rgba(80,66,40,0.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x + 2, y + h); c.lineTo(x + 9, y); c.closePath(); c.fill(); c.stroke(); if (glow) g.fx.glow(x, y + h * 0.5, 26, '#ffb454', 0.3 * glow); };
  for (let i = 0; i < 12; i++) { const u = i / 11; const x = cx - r + 70 + u * (2 * r - 140); const y = cy - 52 - Math.sin(u * Math.PI) * 78 + 8; tooth(x, y, 52, '#fffbe8', 0); }
  const k2 = g.p(t, 1.2, 3.0);
  c.strokeStyle = '#c99a4a'; c.lineWidth = 22;
  c.beginPath(); c.moveTo(cx - r + 120, cy + 10); c.quadraticCurveTo(cx, cy - 40, cx + r - 120, cy + 10); c.stroke();
  for (let i = 0; i < 8; i++) { const u = i / 7; const x = cx - r + 150 + u * (2 * r - 300); const y = cy + 18 - Math.sin(u * Math.PI) * 52; tooth(x, y, 46 * k2, '#ffd27a', k2 * (0.6 + 0.4 * Math.sin(T * 4 + i))); }
  c.restore();
  c.lineWidth = 8; c.strokeStyle = '#9fe0ff'; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
  c.restore();
}

function lizard(g, x, y, s, T, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
  c.fillStyle = '#5a6a38'; c.strokeStyle = '#2f3a1c'; c.lineWidth = 4;
  c.beginPath(); c.ellipse(0, -50, 120, 36, 0, 0, TAU); c.fill(); c.stroke();          // body
  c.beginPath(); c.moveTo(-110, -52); c.quadraticCurveTo(-220, -30, -300, -60 + 12 * Math.sin(T * 2)); c.lineTo(-296, -48 + 12 * Math.sin(T * 2)); c.quadraticCurveTo(-210, -10, -110, -34); c.closePath(); c.fill(); c.stroke();   // tail
  c.beginPath(); c.moveTo(100, -60); c.quadraticCurveTo(150, -90, 190, -86); c.lineTo(188, -62); c.quadraticCurveTo(150, -52, 112, -36); c.closePath(); c.fill(); c.stroke();    // neck + head
  c.beginPath(); c.ellipse(212, -80, 34, 20, 0.1, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = '#d9382a'; c.lineWidth = 4; const tl = 14 * Math.max(0, Math.sin(T * 5)); c.beginPath(); c.moveTo(244, -78); c.lineTo(262 + tl, -78); c.lineTo(270 + tl, -86); c.moveTo(262 + tl, -78); c.lineTo(270 + tl, -70); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(220, -86, 5, 0, TAU); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(221, -86, 2.4, 0, TAU); c.fill();
  c.strokeStyle = '#2f3a1c'; c.lineWidth = 12;
  for (const lx of [-70, -20, 60, 100]) { c.beginPath(); c.moveTo(lx, -34); c.lineTo(lx + 24 * Math.sin(T * 3 + lx), 4); c.stroke(); }
  c.restore();
}

function b2(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  const seaPhase = 1 - g.p(t, 12.0, 12.8);           // the sea scenes fade out before the line-up
  if (seaPhase > 0) {
    ctx.save(); ctx.globalAlpha = seaPhase;
    // ----- phase A+B: underwater, then up to the surface
    const up = g.p(t, 5.9, 9.0, 'inOutCubic');
    const cam = seaFloor(g, T);
    // water surface line sweeps in from the top while the animal rises
    const surf = -80 + 390 * up;        // y of the water surface (top = sky strip)
    if (up > 0.02) {
      ctx.save(); ctx.beginPath(); ctx.rect(-50, -50, W + 100, surf + 50); ctx.clip();
      aboveSea(g, T, { horizon: 620 });
      ctx.restore();
      ctx.save(); const wl = ctx.createLinearGradient(0, surf - 14, 0, surf + 70); wl.addColorStop(0, 'rgba(255,255,255,0.9)'); wl.addColorStop(0.3, 'rgba(190,240,255,0.5)'); wl.addColorStop(1, 'rgba(120,210,240,0)'); ctx.fillStyle = wl; ctx.fillRect(-50, surf - 14, W + 100, 84); ctx.restore();
    }
    // Mosasaurus: head close-up first, whole animal swimming up later
    const closeK = 1 - g.p(t, 5.4, 6.6);
    const LEN = 3200 * closeK + 1000 * (1 - closeK);
    const MX = -271 * closeK + 760 * (1 - closeK), MY = 525 * closeK + (770 - 430 * up) * (1 - closeK);
    const pose = L.animal(g, 'mosa', { x: MX, y: MY, length: LEN, facing: 'right', t: sm(g, T, 12), tail: { amp: 0.06, hz: 1.0 }, head: { lift: 0.05 + 0.1 * g.p(t, 8.2, 9.0) }, shadow: false });
    underForeground(g, T, cam, { motes: 40, bubbles: 30 });
    // lens: the extra row of teeth
    const lk = g.p(t, 0.5, 1.5) * (1 - g.p(t, 5.2, 6.0));
    if (lk > 0.01) {
      palateLens(g, 520, 540, 330, lk, T, t);
      L.chip(g, 'hàng răng thêm ở vòm miệng', 520, 940 - 70, { alpha: g.p(t, 2.0, 3.0) * lk, border: '#ffb454', size: 36, icon: '🦷' });
      // connector from the real mouth
      ctx.save(); ctx.globalAlpha = lk * 0.8; ctx.strokeStyle = '#9fe0ff'; ctx.lineWidth = 4; ctx.setLineDash([12, 9]);
      ctx.beginPath(); ctx.moveTo(850, 480); ctx.lineTo(pose.mouth.x - 190, pose.mouth.y - 30); ctx.stroke(); ctx.restore();
      L.chip(g, 'giống loài rắn', 780, 170, { alpha: g.p(t, 3.4, 4.4) * lk, border: '#9fe08a', size: 36, icon: '🐍' });
    }
    // breathing: bubbles + lungs + splash
    if (t > 8.4) {
      const k = t - 8.4;
      g.fx.shockwave(pose.mouth.x - 100, surf + 20, g.p(k, 0, 1.8, 'linear'), 320, '#e8fbff', 12);
      g.fx.particles({ seed: 'breath', count: 70, t: k, origin: { x: pose.mouth.x - 120, y: surf + 10 }, originSpread: 40, speed: [100, 380], angle: [-Math.PI * 0.95, -Math.PI * 0.05], life: [0.7, 1.5], size: [3, 8], colors: ['#ffffff', '#cfefff'], gravity: 480, blend: 'lighter', fade: 'out', shape: 'glow', alpha: 0.8 });
    }
    L.chip(g, 'ngoi lên mặt nước để thở', 960, 160, { alpha: g.p(t, 6.4, 7.4) * (1 - g.p(t, 11.2, 12.0)), border: '#9fe0ff', size: 40, icon: '🫁' });
    L.chip(g, 'thở bằng phổi như cá voi', 1360, 700, { alpha: g.p(t, 8.2, 9.2) * (1 - g.p(t, 11.2, 12.0)), border: '#ffb3d1', size: 36 });
    // tail fin (hedged): dashed crescent around the tail tip
    const fk = g.p(t, 10.4, 11.4) * (1 - g.p(t, 12.0, 12.8));
    if (fk > 0) {
      const sc = LEN / 1400;
      const tp = { x: MX + (60 - 700) * sc, y: MY + (150 - 136) * sc };
      ctx.save(); ctx.globalAlpha = fk; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 6; ctx.setLineDash([14, 10]);
      ctx.beginPath(); ctx.ellipse(tp.x + 40, tp.y - 10, 130, 120, 0.6, 0, TAU); ctx.stroke(); ctx.restore();
      L.chip(g, 'đuôi có lẽ có vây', tp.x + 60, tp.y - 190, { alpha: fk, border: '#ffe2a8', size: 38, icon: '🌊' });
    }
    ctx.restore();
  }
  // ----- phase D+E: line-up on a measuring stage
  const lineK = g.p(t, 12.0, 12.8);
  if (lineK > 0) {
    ctx.save(); ctx.globalAlpha = lineK;
    blueprint(g, T, { gx: 960, gy: 700, gr: 1000 });
    const GY = 880, PPM = 70;
    ctx.strokeStyle = 'rgba(255,226,168,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(40, GY); ctx.lineTo(W - 40, GY); ctx.stroke();
    L.animal(g, 'mosa', { x: 600, y: 450, ppm: PPM, facing: 'right', t: sm(g, T, 12), tail: { amp: 0.06, hz: 1.0 }, shadow: false });
    L.dimension(g, 600 - 6 * PPM, 330, 600 + 6 * PPM, 330, '≈ 12 m, có thể hơn', g.p(t, 12.4, 13.2));
    const bp = g.p(t, 13.2, 14.2, 'outCubic');
    if (bp > 0) { ctx.save(); ctx.globalAlpha = bp; L.bus(g, 600 - 6 * PPM + (1 - bp) * 300, GY, 12 * PPM); ctx.restore(); }
    L.dimension(g, 600 - 6 * PPM, GY - 90, 600 + 6 * PPM, GY - 90, 'xe buýt ≈ 12 m', g.p(t, 14.0, 14.8));
    L.chip(g, 'dài cỡ một chiếc xe buýt!', 600, 560, { alpha: g.p(t, 13.6, 14.6), border: '#ffe2a8', size: 38, icon: '🚌' });
    // monitor lizard cousin
    const zk = g.p(t, 17.0, 18.2);
    lizard(g, 1400, GY, 1.1, T, zk);
    if (zk > 0) {
      ctx.save(); ctx.globalAlpha = zk; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 4; ctx.setLineDash([12, 10]);
      ctx.beginPath(); ctx.moveTo(900, 450); ctx.quadraticCurveTo(1150, 450, 1400, 720); ctx.stroke(); ctx.restore();
      L.chip(g, 'kỳ đà: họ hàng xa', 1480, 640, { alpha: zk, border: '#9fe08a', size: 38, icon: '🦎' });
      L.chip(g, 'không phải khủng long', 1480, 130, { alpha: g.p(t, 17.8, 18.8), border: '#ff7a6a', size: 38, icon: '✗', color: '#ffd9d2' });
    }
    ctx.restore();
  }
  g.text.era('Mosasaurus', g.p(t, 0, 1) * (1 - g.p(t, 5, 6)), { sub: 'thằn lằn biển khổng lồ' });
  void H; void bone; void rr; void person;
}

export default {
  id: 'c05s03x3',
  images: { mosa: 'c05/mosasaurus' },
  ambient: { name: 'wind', vol: 0.08 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 12, hint: 'Bấm để xem quái vật ra sao!', hotspot: { x: 1180, y: 640 }, sfx: sfxB1 },
    { id: 'b2', duration: 12, hint: 'Bấm để khám phá tiếp!', hotspot: { x: 960, y: 560 }, sfx: sfxB2 },
  ],
  render(g, b, t) {
    if (b < 0) { b1(g, 0.01); return; }
    if (b === 0) b1(g, t);
    else b2(g, t);
    if (b >= 1) L.wash(g, '#04080f', 0.5 * (1 - g.p(t, 0, 0.5)));
  },
};
