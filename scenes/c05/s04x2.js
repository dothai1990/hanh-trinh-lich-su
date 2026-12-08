/**
 * scenes/c05/s04x2.js — explore c05s04x2 "Tay bé xíu, mũi siêu thính" (parent c05s04, from beat 4 = the last beat).
 *
 * Role:      b1 the arm: three arms side by side (child ~45 cm, adult ~75 cm, T-rex ~1 m with 2 fingers), the arm
 *               curls a dumbbell ("có lẽ khoảng 200 kg"), a stepped funny attempt to scratch its nose that cannot
 *               reach, then "chưa ai biết chắc" (question marks, scientists with a magnifier);
 *            b2 the senses: smell lines waft into the nostrils and a cut-out head shows the big smell part of the
 *               brain, two forward-facing eyes with overlapping vision cones ("đoán khoảng cách giỏi"), a fluffy
 *               hatchling (hedged "có thể"), and a growth chart: teen ≈ +2 kg a day = a small bag of rice.
 * Inputs:    scene contract (spec §3.1); image tyrannosaurus; narration content/explore/c05.json (c05s04x2).
 *            Event times follow the mp3 sentence timing (0.3 s + duration × cumulative character share).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; hedged claims stay hedged ("có lẽ", "có thể", "chưa ai biết chắc"); never says the
 *            arm was useless; adult T-rex is NOT drawn with feathers (only the hatchling gets fuzz, as "có thể").
 * Failure:   missing image -> engine placeholder.
 */
import { L, TAU, W, H, FONT, sm, blueprint, panel, rr, star, bone, person, kid, trexSkull, meadowBack, numberCard } from './_explore_wp3.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const sfxB1 = [
  { at: 0.4, name: 'whoosh', opts: { vol: 0.25 } }, { at: 1.4, name: 'pop', opts: { vol: 0.3 } }, { at: 2.4, name: 'pop', opts: { vol: 0.3, pitch: 1.2 } },
  ...[5.4, 6.4, 7.4, 8.4].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.4 } })),
  { at: 9.9, name: 'whoosh', opts: { vol: 0.2, pitch: 1.4 } }, { at: 11.0, name: 'whoosh', opts: { vol: 0.2, pitch: 1.5 } }, { at: 12.2, name: 'whoosh', opts: { vol: 0.2, pitch: 1.6 } },
  { at: 14.8, name: 'chime', opts: { vol: 0.3, pitch: 0.8 } }, { at: 18.2, name: 'chime', opts: { vol: 0.35 } },
];
const sfxB2 = [
  { at: 0.4, name: 'wind', opts: { dur: 5, vol: 0.2 } }, { at: 2.2, name: 'sparkle', opts: { vol: 0.35 } },
  { at: 5.4, name: 'whoosh', opts: { vol: 0.25 } }, { at: 7.0, name: 'chime', opts: { vol: 0.3 } },
  { at: 10.2, name: 'pop', opts: { vol: 0.35 } }, { at: 13.8, name: 'pop', opts: { vol: 0.3 } }, { at: 14.6, name: 'pop', opts: { vol: 0.3, pitch: 1.1 } }, { at: 15.4, name: 'pop', opts: { vol: 0.3, pitch: 1.2 } },
  { at: 16.2, name: 'thud', opts: { size: 'big', vol: 0.4 } }, { at: 17.8, name: 'chime', opts: { vol: 0.3 } },
];

const SKIN = '#7e9a44', SKIN_D = '#4f6a24', CLAW = '#2a1c10';

/**
 * T-rex arm (2 fingers) with its shoulder at (x,y); the whole arm is about s px long (1 m).
 * pose 'row' = lying along the ground like the human arms next to it; otherwise the upper arm hangs down and
 * `bend` 0..1 curls the forearm up (dumbbell, scratching attempts).
 */
function trexArm(g, x, y, s, bend = 0, alpha = 1, pose = 'hang') {
  const c = g.ctx;
  if (alpha <= 0) return { hand: { x, y }, wrist: { x, y }, elbow: { x, y } };
  c.save(); c.globalAlpha *= alpha; c.lineCap = 'round'; c.lineJoin = 'round';
  const upper = s * 0.36, fore = s * 0.32, fing = s * 0.22;
  const row = pose === 'row';
  const a1 = row ? 0.18 : 1.1;
  const e = { x: x + Math.cos(a1) * upper, y: y + Math.sin(a1) * upper };
  const a2 = row ? -0.05 : 0.35 - bend * 1.7;
  const w = { x: e.x + Math.cos(a2) * fore, y: e.y + Math.sin(a2) * fore };
  const limb = (x0, y0, x1, y1, wd) => { c.strokeStyle = SKIN_D; c.lineWidth = wd + 6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = SKIN; c.lineWidth = wd; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  limb(x, y, e.x, e.y, s * 0.13); limb(e.x, e.y, w.x, w.y, s * 0.1);
  for (const da of [-0.22, 0.2]) {
    const fa = a2 + da, f = { x: w.x + Math.cos(fa) * fing, y: w.y + Math.sin(fa) * fing };
    limb(w.x, w.y, f.x, f.y, s * 0.05);
    c.strokeStyle = CLAW; c.lineWidth = s * 0.03; c.beginPath(); c.moveTo(f.x, f.y); c.quadraticCurveTo(f.x + Math.cos(fa) * s * 0.06, f.y + Math.sin(fa) * s * 0.06 + s * 0.03, f.x + Math.cos(fa + 0.9) * s * 0.08, f.y + Math.sin(fa + 0.9) * s * 0.08); c.stroke();
  }
  c.restore();
  return { hand: { x: w.x + Math.cos(a2) * fing, y: w.y + Math.sin(a2) * fing }, wrist: w, elbow: e };
}

/** Plain human arm outline (shoulder at (x,y), horizontal), length s px, colour tint. */
function humanArm(g, x, y, s, color, alpha = 1) {
  const c = g.ctx;
  if (alpha <= 0) return;
  c.save(); c.globalAlpha *= alpha; c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = color; c.lineWidth = s * 0.14; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 0.45, y); c.stroke();
  c.lineWidth = s * 0.11; c.beginPath(); c.moveTo(x + s * 0.45, y); c.lineTo(x + s * 0.8, y); c.stroke();
  c.fillStyle = color; c.beginPath(); c.ellipse(x + s * 0.88, y, s * 0.1, s * 0.07, 0, 0, TAU); c.fill();
  c.lineWidth = s * 0.03; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x + s * 0.94, y - s * 0.05 + i * s * 0.025); c.lineTo(x + s * (1.0 + (i === 0 || i === 4 ? 0 : 0.05)), y - s * 0.06 + i * s * 0.03); c.stroke(); }
  c.restore();
}

function dumbbell(g, x, y, s, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(s, s); c.lineCap = 'round';
  c.strokeStyle = '#3a3f48'; c.lineWidth = 10; c.beginPath(); c.moveTo(-60, 0); c.lineTo(60, 0); c.stroke();
  c.fillStyle = '#6a7380'; c.strokeStyle = '#2a2f38'; c.lineWidth = 4;
  for (const sx of [-1, 1]) { rr(c, sx * 62 - 14, -34, 28, 68, 8); c.fill(); c.stroke(); rr(c, sx * 62 + (sx > 0 ? 14 : -26), -22, 12, 44, 4); c.fill(); c.stroke(); }
  c.restore();
}

function magnifier(g, x, y, s, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(s, s); c.lineCap = 'round';
  c.strokeStyle = '#6a4a28'; c.lineWidth = 9; c.beginPath(); c.moveTo(18, 18); c.lineTo(52, 52); c.stroke();
  c.fillStyle = 'rgba(190,230,255,0.28)'; c.strokeStyle = '#d9e4ee'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 26, 0, TAU); c.fill(); c.stroke();
  c.restore();
}

// ---------------------------------------------------------------- b1
function b1(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  // ---- part 1+2 on a blueprint, part 3 on the meadow
  const toMeadow = g.p(t, 9.0, 10.0);
  if (toMeadow < 1) {
    ctx.save(); ctx.globalAlpha = 1 - toMeadow;
    blueprint(g, T, { gx: 900, gy: 480, gr: 1000 });
    // three arms side by side (1 m = 470 px)
    const PM = 470, X0 = 400;
    const rows = [['tay em', 0.45, '#ffd9b0', 280], ['tay người lớn', 0.75, '#e8c090', 420]];
    const ka = g.p(t, 0.3, 1.2);
    // the T-rex arm row first (1 m)
    const ra = g.p(t, 0.5, 1.5);
    const row = (label, m, col, y, k0, isT) => {
      const k = k0 * (1 - g.p(t, 4.4, 5.2));
      if (k <= 0) return;
      ctx.save(); ctx.globalAlpha = k;
      ctx.fillStyle = 'rgba(255,226,168,0.9)'; ctx.font = `700 34px ${FONT}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(label, X0 - 30, y);
      ctx.restore();
      if (isT) trexArm(g, X0, y - 10, PM * m * 0.95, 0, k, 'row');
      else humanArm(g, X0, y, PM * m * 0.88, col, k);
      // end tick
      ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.moveTo(X0 + PM * m, y - 50); ctx.lineTo(X0 + PM * m, y + 60); ctx.stroke(); ctx.restore();
    };
    row('tay T-rex', 1.0, SKIN, 600, ra, true);
    row('tay người lớn', 0.75, '#e8c090', 440, g.p(t, 1.2, 2.2), false);
    row('tay em', 0.45, '#ffd9b0', 290, g.p(t, 1.8, 2.8), false);
    ctx.save(); ctx.globalAlpha = ra * (1 - g.p(t, 4.2, 4.8));
    L.dimension(g, X0, 720, X0 + PM, 720, 'khoảng 1 m', ra);
    ctx.restore();
    L.chip(g, 'chỉ có 2 ngón', 1120, 600, { alpha: g.p(t, 2.6, 3.6) * (1 - g.p(t, 4.2, 4.8)), border: '#ff9a6a', size: 40, icon: '✌️' });
    // small T-rex with the arm ringed: "tiny next to the body"
    const sk = g.p(t, 3.0, 4.0) * (1 - g.p(t, 4.2, 4.8));
    L.animal(g, 'trex', { x: 1560, y: 470, length: 560, facing: 'right', t: sm(g, T, 10), tail: { amp: 0.02, hz: 0.4 }, alpha: sk, shadow: false });
    if (sk > 0) { ctx.save(); ctx.globalAlpha = sk; ctx.strokeStyle = '#ff9a6a'; ctx.lineWidth = 5; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.arc(1560 + (1065 - 700) * (560 / 1400), 470 + (245 - 485 * 0.99) * (560 / 1400), 38, 0, TAU); ctx.stroke(); ctx.restore(); }
    // ---- dumbbell curl (4.6 – 9.5)
    const kd = g.p(t, 4.6, 5.4) * (1 - g.p(t, 9.0, 9.6));
    if (kd > 0.01) {
      panel(g, 120, 130, 1680, 760, 0.9 * kd, '#ffb347');
      const stepT = Math.floor(Math.max(0, t - 5.4) * 2) / 2;
      const curl = 0.5 + 0.5 * Math.sin(stepT * Math.PI * 1.0 - 1.57);
      const arm = (() => { ctx.save(); ctx.globalAlpha = kd; const r = trexArm(g, 560, 330, 700, curl, 1); ctx.restore(); return r; })();
      dumbbell(g, arm.hand.x + 30, arm.hand.y - 6, 1.4, kd);
      numberCard(g, 1420, 400, 460, '200 kg', 'có lẽ nâng nổi', g.p(t, 5.0, 6.0) * kd, { h: 200, bigSize: 96, border: '#ff9a6a' });
      L.chip(g, 'bé tí nhưng rất khỏe!', 780, 790, { alpha: g.p(t, 5.2, 6.2) * kd, border: '#ffe2a8', size: 40, icon: '💪' });
    }
    ctx.restore();
  }
  // ---- part 2b+3 on the meadow
  if (toMeadow > 0) {
    ctx.save(); ctx.globalAlpha = toMeadow;
    const f = meadowBack(g, T, { ax: 10, dim: 0.25 });
    const O = { x: 470, y: 1010, len: 2000 };
    const sc = O.len / 1400;
    const scr = (px, py) => ({ x: O.x + (px - 700) * sc, y: O.y + (py - 485 * 0.99) * sc });
    L.animal(g, 'trex', { x: O.x, y: O.y, length: O.len, facing: 'right', t: sm(g, T, 12), tail: { amp: 0.03, hz: 0.45 }, head: { lift: 0.05 }, shadowScale: 0.8 });
    const sh = scr(1050, 205);                                  // shoulder
    // reach circle (arm length ≈ 1 m = 108 px) and the nose far away
    const reach = O.len / 12 * 1.05;
    const nose = scr(1372, 70);
    const kr = g.p(t, 9.8, 10.8);
    // stepped attempts: the arm lifts toward the nose, never gets there
    const att = Math.floor(Math.max(0, t - 10.2) * 3) / 3;
    const lift = 0.5 + 0.5 * Math.sin(att * 5.2);
    if (kr > 0) {
      ctx.save(); ctx.globalAlpha = kr * (1 - g.p(t, 14.2, 14.8)); ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 4; ctx.setLineDash([12, 9]);
      ctx.beginPath(); ctx.arc(sh.x, sh.y, reach * 1.05, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#ff7a6a'; ctx.beginPath(); ctx.moveTo(sh.x + reach * 1.05, sh.y - 20); ctx.lineTo(nose.x - 20, nose.y + 40); ctx.stroke();
      ctx.restore();
      ctx.save(); ctx.globalAlpha = kr * (1 - g.p(t, 14.2, 14.8)); trexArm(g, sh.x, sh.y, reach, 0.1 + 0.6 * lift, 1); ctx.restore();
      ctx.save(); ctx.globalAlpha = kr * (1 - g.p(t, 14.2, 14.8)); ctx.strokeStyle = '#ff7a6a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(nose.x, nose.y, 22 + 4 * Math.sin(T * 5), 0, TAU); ctx.stroke(); ctx.restore();
      L.chip(g, 'không với tới mũi!', 960, 200, { alpha: g.p(t, 11.0, 12.0) * (1 - g.p(t, 14.2, 14.8)), border: '#ff7a6a', size: 40, icon: '🤷' });
      L.chip(g, 'gãi mũi cũng không được', 960, 275, { alpha: g.p(t, 12.2, 13.2) * (1 - g.p(t, 14.2, 14.8)), border: '#ffb347', size: 34 });
    }
    // ---- unknown purpose: question marks + scientists
    const uq = g.p(t, 14.5, 15.5);
    if (uq > 0) {
      for (let i = 0; i < 4; i++) {
        const a = uq * (0.5 + 0.5 * Math.sin(T * 2 + i));
        ctx.save(); ctx.globalAlpha = uq * (0.6 + 0.4 * Math.sin(T * 2 + i)); ctx.fillStyle = '#ffe2a8'; ctx.font = `800 ${70 + i * 8}px ${FONT}`; ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 8;
        ctx.fillText('?', sh.x - 120 + i * 80, sh.y - 120 - 30 * Math.sin(T * 1.6 + i) - i * 24); ctx.restore();
        void a;
      }
      L.chip(g, 'tay để làm gì? chưa ai biết chắc', 960, 150, { alpha: uq, border: '#ffe2a8', size: 42, icon: '❓' });
      person(g, 360, 930, 340, { kind: 'man', hat: false, t: T, alpha: g.p(t, 17.8, 18.8) });
      magnifier(g, 430, 740, 1.7, g.p(t, 18.0, 19.0));
      person(g, 1500, 940, 330, { kind: 'woman', hat: false, t: T + 1, alpha: g.p(t, 17.9, 18.9) });
      magnifier(g, 1440, 740, 1.7, g.p(t, 18.0, 19.0));
      L.chip(g, 'các nhà khoa học vẫn đang tìm hiểu', 960, 230, { alpha: g.p(t, 19.6, 20.6), border: '#6fbf6a', size: 38, icon: '🔬' });
    }
    f.done();
    ctx.restore();
  }
  g.text.era('Cánh tay T-rex', g.p(t, 0, 1) * (1 - g.p(t, 4, 5)), { sub: 'bé tí nhưng rất khỏe' });
  void W; void H; void bone; void kid; void star;
}

// ---------------------------------------------------------------- b2
function brainSkull(g, cx, cy, len, glow, T) {
  const c = g.ctx;
  trexSkull(g, cx, cy, len, { alpha: 0.9, jaw: 0.05, color: '#c9d6e0', edge: 'rgba(160,200,230,0.8)', shade: false });
  c.save(); c.translate(cx, cy); c.scale(len, len); c.lineJoin = 'round';
  // brain: big smell region (front) glowing orange, rest soft pink
  const bg = c.createRadialGradient(-0.12, -0.08, 0.01, -0.08, -0.06, 0.18);
  bg.addColorStop(0, `rgba(255,200,90,${0.95})`); bg.addColorStop(1, 'rgba(255,140,60,0.2)');
  c.fillStyle = bg; c.strokeStyle = '#d96a2a'; c.lineWidth = 0.006;
  c.beginPath(); c.ellipse(-0.14, -0.07, 0.085, 0.05, -0.2, 0, TAU); c.fill(); c.stroke();           // smell part (big)
  c.fillStyle = 'rgba(255,170,190,0.9)'; c.strokeStyle = '#b84a6a';
  c.beginPath(); c.ellipse(0.0, -0.1, 0.1, 0.07, 0.1, 0, TAU); c.fill(); c.stroke();                 // rest of the brain
  c.fillStyle = 'rgba(255,170,190,0.9)'; c.beginPath(); c.ellipse(0.14, -0.05, 0.05, 0.035, 0.3, 0, TAU); c.fill(); c.stroke();
  c.restore();
  g.fx.glow(cx - 0.14 * len, cy - 0.07 * len, 0.12 * len, '#ffb454', glow * (0.5 + 0.2 * Math.sin(T * 4)));
}

function eyesTop(g, cx, cy, s, k, T) {
  if (k <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha = k; c.translate(cx, cy); c.scale(s, s);
  // two cones forward (to the right)
  const cone = (ey, a0, a1, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, ey); c.lineTo(Math.cos(a0) * 560, ey + Math.sin(a0) * 560); c.lineTo(Math.cos(a1) * 560, ey + Math.sin(a1) * 560); c.closePath(); c.fill(); };
  cone(-34, -0.55, 0.3, 'rgba(255,214,120,0.30)');
  cone(34, -0.3, 0.55, 'rgba(120,200,255,0.30)');
  // overlap = the region both eyes see
  c.fillStyle = `rgba(150,255,170,${0.35 + 0.1 * Math.sin(T * 3)})`;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(-0.3) * 560, -34 + Math.sin(-0.3) * 560 + 34 + 34); c.lineTo(Math.cos(0.3) * 560, 34 + Math.sin(0.3) * 560 - 34 - 34); c.closePath(); c.fill();
  // head from above
  c.fillStyle = SKIN; c.strokeStyle = SKIN_D; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-150, -70); c.quadraticCurveTo(-30, -96, 70, -36); c.lineTo(150, -22); c.lineTo(150, 22); c.lineTo(70, 36); c.quadraticCurveTo(-30, 96, -150, 70); c.closePath(); c.fill(); c.stroke();
  for (const ey of [-34, 34]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(30, ey, 17, 0, TAU); c.fill(); c.fillStyle = '#d99a2a'; c.beginPath(); c.arc(38, ey, 11, 0, TAU); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(41, ey, 6, 0, TAU); c.fill(); }
  c.restore();
}

function riceBag(g, x, y, s, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#fff6e0'; c.strokeStyle = '#8a7a58'; c.lineWidth = 4; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-50, -80); c.quadraticCurveTo(-64, -10, -52, 60); c.lineTo(52, 60); c.quadraticCurveTo(64, -10, 50, -80); c.quadraticCurveTo(0, -96, -50, -80); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = '#8a7a58'; c.lineWidth = 3; c.beginPath(); c.moveTo(-50, -66); c.quadraticCurveTo(0, -48, 50, -66); c.stroke();
  c.fillStyle = '#c9a15a'; c.font = `800 30px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GẠO', 0, -4);
  c.restore();
}

function fluffBaby(g, x, y, len, T, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha = a;
  g.fx.glow(x, y - len * 0.2, len * 0.9, '#ffe9a0', 0.35);
  L.animal(g, 'trex', { x, y, length: len, facing: 'right', t: sm(g, T, 10), tint: '#e8c880', tail: { amp: 0.04, hz: 0.8 }, head: { lift: 0.1 }, shadowScale: 0.8 });
  // fluffy tufts around the silhouette (a hedged "có thể")
  const r = g.rng('fluff');
  c.strokeStyle = 'rgba(255,230,150,0.85)'; c.lineWidth = 3; c.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const u = r(), px = x - len * 0.45 + u * len * 0.9, py = y - len * (0.18 + 0.22 * Math.sin(u * 3.1) * (u < 0.9 ? 1 : 0.4)) + (r() - 0.5) * len * 0.05;
    const ang = -Math.PI / 2 + (r() - 0.5) * 1.2 + 0.2 * Math.sin(T * 2 + i);
    c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(ang) * len * 0.06, py + Math.sin(ang) * len * 0.06); c.stroke();
  }
  c.restore();
}

function b2(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  // ---- A: smell (0.3 – 5.2)
  const aOut = 1 - g.p(t, 5.0, 5.6);
  if (aOut > 0) {
    ctx.save(); ctx.globalAlpha = aOut;
    const f = meadowBack(g, T, { ax: 10, dim: 0.2 });
    const O = { x: -100, y: 1330, len: 2900 };
    L.animal(g, 'trex', { x: O.x, y: O.y, length: O.len, facing: 'right', t: sm(g, T, 10), head: { lift: 0.08 + 0.05 * Math.sin(T * 1.2) }, tail: { amp: 0.0, hz: 0.2 }, shadow: false });
    const sc = O.len / 1400;
    const nose = { x: O.x + (1370 - 700) * sc, y: O.y + (62 - 485 * 0.99) * sc };
    // smell lines: wavy streams drifting from the far left into the nostril
    ctx.save(); ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const y0 = nose.y - 120 + i * 46, ph = T * 1.2 + i * 0.9;
      ctx.strokeStyle = i % 2 ? 'rgba(255,170,220,0.7)' : 'rgba(160,230,255,0.7)'; ctx.lineWidth = 8; ctx.setLineDash([26, 22]); ctx.lineDashOffset = -T * 90;
      ctx.beginPath();
      for (let s = 0; s <= 40; s++) {
        const u = s / 40, x = 120 + u * (nose.x - 120 - 30), y = y0 + (nose.y - y0) * Math.pow(u, 2.2) + 22 * Math.sin(u * 14 + ph) * (1 - u * 0.7);
        if (s) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.globalAlpha = g.p(t, 0.4, 1.4) * 0.9; ctx.stroke();
    }
    ctx.restore();
    // brain cut-out
    const bk = g.p(t, 1.8, 2.8);
    if (bk > 0) {
      panel(g, 110, 150, 560, 380, 0.88 * bk, '#ffb454');
      ctx.save(); ctx.globalAlpha = bk;
      brainSkull(g, 390, 350, 420, g.p(t, 2.2, 3.4), T);
      ctx.restore();
      L.chip(g, 'vùng não ngửi mùi rất lớn', 390, 560, { alpha: g.p(t, 2.6, 3.6), border: '#ffb454', size: 34, icon: '👃' });
    }
    L.chip(g, 'mũi cực thính!', 960, 880, { alpha: g.p(t, 0.5, 1.5), border: '#9fe0ff', size: 44, icon: '👃' });
    f.done();
    ctx.restore();
  }
  // ---- B: eyes forward (5.2 – 10.0)
  const bk2 = g.p(t, 5.2, 6.0) * (1 - g.p(t, 9.8, 10.4));
  if (bk2 > 0.01) {
    ctx.save(); ctx.globalAlpha = bk2;
    blueprint(g, T, { gx: 900, gy: 500, gr: 900 });
    eyesTop(g, 600, 540, 1.4, 1, T);
    L.chip(g, 'hai mắt nhìn thẳng phía trước', 960, 150, { alpha: g.p(t, 5.6, 6.6), border: '#9fe0ff', size: 40, icon: '👀' });
    L.chip(g, 'chỗ hai mắt cùng thấy', 1150, 540, { alpha: g.p(t, 6.8, 7.8), border: '#9fe08a', size: 36 });
    L.chip(g, 'đoán khoảng cách giỏi', 1260, 760, { alpha: g.p(t, 7.6, 8.6), border: '#ffe2a8', size: 40, icon: '📏' });
    // human eyes comparison (two small eyes)
    const hk = g.p(t, 8.4, 9.4);
    if (hk > 0) {
      ctx.save(); ctx.globalAlpha = hk; ctx.translate(1560, 300);
      ctx.fillStyle = '#ffd9b0'; ctx.beginPath(); ctx.ellipse(0, 0, 150, 120, 0, 0, TAU); ctx.fill();
      for (const ex of [-52, 52]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, -10, 30, 22, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#4a6fa8'; ctx.beginPath(); ctx.arc(ex + 4, -10, 13, 0, TAU); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(ex + 4, -10, 6, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#a0663a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 40, 36, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.restore();
      L.chip(g, 'giống mắt người', 1560, 470, { alpha: hk, border: '#ffe2a8', size: 34 });
    }
    ctx.restore();
  }
  // ---- C: fluffy hatchling (10.0 – 13.6)
  const ck = g.p(t, 10.0, 10.8) * (1 - g.p(t, 13.2, 13.8));
  if (ck > 0.01) {
    ctx.save(); ctx.globalAlpha = ck;
    const f = meadowBack(g, T, { ax: 8, dim: 0.35 });
    fluffBaby(g, 960 + (1 - g.p(t, 10.0, 11.0)) * -300, 900, 760, T, 1);
    L.chip(g, 'lúc mới nở', 960, 190, { alpha: g.p(t, 10.4, 11.4), border: '#ffe9a0', size: 46, icon: '🐣' });
    L.chip(g, 'có thể có lớp lông tơ mịn', 960, 270, { alpha: g.p(t, 11.2, 12.2), border: '#ffe9a0', size: 38 });
    f.done();
    ctx.restore();
  }
  // ---- D: growth chart (13.6 – end)
  const dk = g.p(t, 13.6, 14.4);
  if (dk > 0) {
    ctx.save(); ctx.globalAlpha = dk;
    blueprint(g, T, { gx: 960, gy: 700, gr: 1100 });
    const GY = 880;
    ctx.strokeStyle = 'rgba(255,226,168,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(80, GY); ctx.lineTo(W - 80, GY); ctx.stroke();
    const sizes = [50, 110, 200, 320, 470];
    let x = 100;
    sizes.forEach((len, i) => {
      const k = g.p(t, 14.0 + i * 0.8, 14.6 + i * 0.8, 'outBack');
      if (k > 0) L.animal(g, 'trex', { x: x + len / 2, y: GY, length: len * k, facing: 'right', t: sm(g, T, 12), alpha: Math.min(1, k * 1.5), tail: { amp: 0.03, hz: 0.5 }, shadowScale: 0.7, tint: i === 0 ? '#e8c880' : undefined });
      x += len * 0.82 + 50;
    });
    L.chip(g, 'tuổi thiếu niên', 1500, 230, { alpha: g.p(t, 15.4, 16.4), border: '#ffe2a8', size: 40, icon: '📈' });
    // +2 kg a day = a small bag of rice
    const kk = g.p(t, 16.4, 17.4, 'outBack');
    if (kk > 0) {
      numberCard(g, 1560, 400, 360, '+2 kg', 'mỗi ngày (có thể)', Math.min(1, kk), { h: 180, bigSize: 80, border: '#ff9a6a' });
      g.text.label('=', 1560, 540, { size: 70, color: '#ffe2a8', alpha: g.p(t, 17.0, 17.8) });
      riceBag(g, 1560, 660, 1.5, g.p(t, 17.0, 17.8, 'outBack'));
      L.chip(g, 'một túi gạo nhỏ!', 1560, 790, { alpha: g.p(t, 17.6, 18.4), border: '#ffe2a8', size: 36, icon: '🍚' });
    }
    ctx.restore();
  }
  g.text.era('Giác quan của T-rex', g.p(t, 0, 1) * (1 - g.p(t, 5, 5.6)), { sub: 'mũi, mắt và tuổi lớn' });
  void H; void bone; void rr; void kid; void person; void star;
}

export default {
  id: 'c05s04x2',
  images: { trex: 'c05/tyrannosaurus' },
  ambient: { name: 'wind', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 12, hint: 'Bấm để khám phá mũi và mắt!', hotspot: { x: 760, y: 520 }, sfx: sfxB1 },
    { id: 'b2', duration: 12, hint: 'Bấm để khám phá tiếp!', hotspot: { x: 960, y: 560 }, sfx: sfxB2 },
  ],
  render(g, b, t) {
    if (b < 0) { b1(g, 0.01); return; }
    if (b === 0) b1(g, t);
    else b2(g, t);
    if (b >= 1) L.wash(g, '#04080f', 0.5 * (1 - g.p(t, 0, 0.5)));
  },
};
