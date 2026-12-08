/**
 * scenes/c01/s01x1.js — explore c01s01x1 "Vũ trụ nở như ổ bánh nho" (parent: c01s01 Vụ Nổ Lớn).
 *
 * Role:      b1 a loaf of raisin bread rises in a glowing oven — raisins = galaxies, dough = space; every
 *            raisin moves away from every other, the far ones faster (stepped "oven" frames) ·
 *            b2 Hubble 1929: an observatory dome + a panel of four galaxies whose light waves stretch and
 *            turn from blue to red the farther they are · b3 a dotted balloon is blown up in four puffs;
 *            a magnifier hops dot to dot, arrows always point AWAY from the dot that is looked at, so
 *            there is no middle — the Big Bang happened everywhere (the balloon never pops).
 * Inputs:    scene contract (spec §3.1); no images. Event times follow the narration of
 *            content/explore/c01.json (mp3 durations 19.1 / 21.5 / 20.9 s, sentence starts are
 *            proportional to characters like the subtitles). Helpers: ./_explore_wp1.js.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic (tables from g.rng in init); every beat draws a whole composition;
 *            idle loops (oven embers, twinkle, balloon breathing) stay alive for t >> duration; the
 *            balloon is NEVER popped; space is described as expanding "everywhere", never as an
 *            explosion in space or from one centre.
 * Failure:   none expected; `python tools/smoke.py --check c01s01x1` must PASS without warnings.
 */
import { TAU, rgba, glowAt, backdrop, arrow, chip, panel, plate, rrect, stepP, win, dashed, magnifier, pop } from './_explore_wp1.js';

const DUR = [12, 12, 12];

// ---------------------------------------------------------------------------------------
// b1 — the raisin loaf
// ---------------------------------------------------------------------------------------
const LOAF = { cx: 960, base: 815, w: 500, h: 255 };
// raisins: u in -1..1 (fraction of the half width), v in 0..1 (fraction of loaf height)
const RAISINS = [[-0.18, 0.55], [0.10, 0.72], [0.78, 0.30], [-0.72, 0.28], [-0.52, 0.80], [0.46, 0.20], [0.56, 0.62], [-0.2, 0.2]];
const EM = 0, NEAR = 1, FAR = 2;

const loafScale = (g, t) => 1 + 0.2 * g.p(t, 0.6, 9.0, 'inOutSine') + 0.8 * stepP(g, t, 9.6, 15.5, 10, 'inOutCubic');
const rPos = (s, u, v) => ({ x: LOAF.cx + u * (LOAF.w / 2) * s, y: LOAF.base - v * LOAF.h * s });

function oven(g, T) {
  const ctx = g.ctx;
  // wall + dark metal frame
  const wall = ctx.createLinearGradient(0, 0, 0, 1080);
  wall.addColorStop(0, '#120804');
  wall.addColorStop(1, '#2a1208');
  ctx.fillStyle = wall;
  ctx.fillRect(-200, -200, 2320, 1480);
  // cavity
  const cx0 = 150, cy0 = 90, cw = 1620, ch = 800;
  ctx.save();
  rrect(ctx, cx0, cy0, cw, ch, 60);
  const cav = ctx.createRadialGradient(960, 620, 80, 960, 520, 980);
  cav.addColorStop(0, '#ffb15a');
  cav.addColorStop(0.35, '#e0661c');
  cav.addColorStop(0.75, '#7a2a0c');
  cav.addColorStop(1, '#2a0e05');
  ctx.fillStyle = cav;
  ctx.fill();
  ctx.lineWidth = 26;
  ctx.strokeStyle = '#1a1210';
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,200,140,0.35)';
  rrect(ctx, cx0 + 14, cy0 + 14, cw - 28, ch - 28, 48);
  ctx.stroke();
  ctx.clip();
  // heating coil along the top (glows and breathes)
  const pulse = 0.8 + 0.2 * Math.sin(T * 1.7);
  ctx.strokeStyle = `rgba(255,${Math.round(90 + 60 * pulse)},40,${0.95})`;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 30; i++) {
    const x = cx0 + 70 + (i / 30) * (cw - 140), y = cy0 + 70 + (i % 2 ? 22 : -2);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  glowAt(g, 960, cy0 + 80, 700, '#ff7a2a', 0.55 * pulse);
  // rack lines
  ctx.strokeStyle = 'rgba(30,14,8,0.55)';
  ctx.lineWidth = 6;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath(); ctx.moveTo(cx0 + 40 + i * 190, LOAF.base + 22); ctx.lineTo(cx0 + 40 + i * 190 + 60, LOAF.base + 80); ctx.stroke();
  }
  ctx.restore();
  g.fx.fall({ seed: 'x1-ember', count: 38, t: T, kind: 'ember', alpha: 0.7, wind: 6 });
}

function loafPath(ctx, s) {
  const hw = (LOAF.w / 2) * s, h = LOAF.h * s;
  ctx.beginPath();
  ctx.moveTo(-hw, 0);
  ctx.bezierCurveTo(-hw * 1.1, -h * 0.82, -hw * 0.55, -h * 1.04, 0, -h * 1.04);
  ctx.bezierCurveTo(hw * 0.55, -h * 1.04, hw * 1.1, -h * 0.82, hw, 0);
  ctx.closePath();
}

function raisin(g, x, y, s, rot, glow = 0) {
  const ctx = g.ctx;
  if (glow > 0) glowAt(g, x, y, 56 * s, '#ffe08a', 0.55 * glow);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const gr = ctx.createRadialGradient(-6 * s, -5 * s, 2, 0, 0, 26 * s);
  gr.addColorStop(0, '#9a5a7a');
  gr.addColorStop(0.5, '#4d2140');
  gr.addColorStop(1, '#241022');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.ellipse(0, 0, 24 * s, 16 * s, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(20,6,18,0.7)';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(-14 * s, i * 5 * s); ctx.quadraticCurveTo(0, i * 5 * s + 4 * s, 14 * s, i * 5 * s - 1 * s); ctx.stroke();
  }
  ctx.restore();
}

function beatBread(g, t, T) {
  const ctx = g.ctx;
  oven(g, T);
  const s = loafScale(g, t);
  const hw = (LOAF.w / 2) * s;
  // tray
  ctx.fillStyle = '#16181d';
  rrect(ctx, LOAF.cx - hw * 1.18, LOAF.base - 2, hw * 2.36, 26, 10); ctx.fill();
  ctx.fillStyle = 'rgba(255,170,90,0.35)';
  ctx.fillRect(LOAF.cx - hw * 1.1, LOAF.base - 2, hw * 2.2, 3);
  // contact shadow
  ctx.save();
  ctx.translate(LOAF.cx, LOAF.base);
  const sh = ctx.createRadialGradient(0, 0, 10, 0, 0, hw * 1.1);
  sh.addColorStop(0, 'rgba(0,0,0,0.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh;
  ctx.scale(1, 0.1);
  ctx.beginPath(); ctx.arc(0, 0, hw * 1.1, 0, TAU); ctx.fill();
  ctx.restore();
  // loaf body
  ctx.save();
  ctx.translate(LOAF.cx, LOAF.base);
  loafPath(ctx, s);
  const crust = ctx.createLinearGradient(0, -LOAF.h * s, 0, 0);
  crust.addColorStop(0, '#e9a24a');
  crust.addColorStop(0.5, '#bf6a24');
  crust.addColorStop(1, '#6e3210');
  ctx.fillStyle = crust;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#6e3512';
  ctx.stroke();
  ctx.save();
  loafPath(ctx, s);
  ctx.clip();
  // warm top-light and a few score marks
  const lit = ctx.createRadialGradient(0, -LOAF.h * s * 0.9, 20, 0, -LOAF.h * s * 0.7, hw);
  lit.addColorStop(0, 'rgba(255,214,140,0.45)'); lit.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = lit;
  ctx.fillRect(-hw * 1.2, -LOAF.h * s * 1.2, hw * 2.4, LOAF.h * s * 1.3);
  ctx.strokeStyle = 'rgba(255,238,200,0.55)';
  ctx.lineWidth = 7 * Math.min(1.5, s);
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * hw * 0.42 - hw * 0.1, -LOAF.h * s * 0.98); ctx.lineTo(i * hw * 0.42 + hw * 0.08, -LOAF.h * s * 0.7); ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
  g.fx.fog(0.14, '#ff8a3a', { from: 0.45 });
  // raisins
  const rot = [0.3, -0.5, 0.9, -0.2, 0.6, -0.8, 0.1, 0.4];
  RAISINS.forEach(([u, v], i) => {
    const p = rPos(s, u, v);
    raisin(g, p.x, p.y, 1, rot[i], i === EM ? 0.6 + 0.4 * Math.sin(T * 3) : 0);
  });
  // "Em" tag + labels
  const pe = rPos(s, ...RAISINS[EM]);
  const tagA = win(g, t, 2.5, 0.8);
  chip(g, 'Em', pe.x - 76, pe.y + 62, { alpha: tagA, border: '#ffe08a', size: 36, icon: '👦' });
  // sentence 2 (5.2 s): raisin = galaxy, dough = space
  const lab = win(g, t, 5.4, 0.8, 12.6, 0.8);
  if (lab > 0) {
    const pr = rPos(s, ...RAISINS[3]);
    const pd = rPos(s, 0.52, 0.1);
    dashed(g, 470, 604, pr.x - 18, pr.y - 4, { alpha: lab * 0.9, color: '#ffe9b8', t: T });
    chip(g, 'quả nho = thiên hà', 360, 570, { alpha: lab, border: '#d9a0ff', size: 34, icon: '🌌' });
    dashed(g, 1500, 604, pd.x + 10, pd.y, { alpha: lab * 0.9, color: '#ffe9b8', t: T });
    chip(g, 'bột bánh = không gian', 1560, 570, { alpha: lab, border: '#ffcf8a', size: 34, icon: '🍞' });
  }
  // sentence 4 (13.8 s): near vs far raisins moved apart by different amounts
  const mv = win(g, t, 13.8, 0.9);
  if (mv > 0) {
    const s0 = 1.2;
    for (const [idx, txt, col] of [[NEAR, '+1 cm', '#8affc8'], [FAR, '+3 cm', '#ff9a8a']]) {
      const a0 = rPos(s0, ...RAISINS[idx]), a1 = rPos(s, ...RAISINS[idx]);
      dashed(g, pe.x, pe.y, a1.x, a1.y, { alpha: 0.7 * mv, color: col, t: T, w: 4 });
      // ghost of where the raisin was, and an arrow to where it is now
      ctx.save();
      ctx.globalAlpha = 0.55 * mv; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.ellipse(a0.x, a0.y, 26, 18, 0, 0, TAU); ctx.stroke();
      ctx.restore();
      arrow(g, a0.x, a0.y, a1.x - (a1.x - a0.x) * 0.12, a1.y - (a1.y - a0.y) * 0.12, { color: col, w: 6, alpha: mv, head: 22 });
      chip(g, txt, (a0.x + a1.x) / 2, Math.min(a0.y, a1.y) - 50, { alpha: mv, border: col, size: 38 });
    }
  }
}

// ---------------------------------------------------------------------------------------
// b2 — Hubble 1929
// ---------------------------------------------------------------------------------------
const PANEL = { x: 820, y: 190, w: 1030, h: 660 };
const ROW_Y = [320, 430, 540, 650];
const STRETCH = [1.0, 1.5, 2.1, 2.9];
const ARROW_L = [80, 150, 220, 290];
const DIST = ['gần', 'xa', 'rất xa', 'xa nhất'];

function dome(g, T, t) {
  const ctx = g.ctx;
  const cx = 400, base = 880, R = 350, dcy = base - 80;
  // distant hill behind the dome (depth) and the ground
  ctx.fillStyle = '#0a1226';
  ctx.beginPath(); ctx.moveTo(-100, base - 20); ctx.quadraticCurveTo(300, base - 190, 760, base - 40); ctx.lineTo(800, base + 40); ctx.lineTo(-100, base + 40); ctx.closePath(); ctx.fill();
  const gr = ctx.createLinearGradient(0, base - 40, 0, 1080);
  gr.addColorStop(0, '#0a0f1c'); gr.addColorStop(1, '#04060c');
  ctx.fillStyle = gr;
  ctx.fillRect(-100, base, 2400, 320);
  // building drum
  ctx.fillStyle = '#10172c';
  ctx.fillRect(cx - R, dcy, R * 2, 82);
  ctx.strokeStyle = 'rgba(150,180,255,0.3)'; ctx.lineWidth = 3;
  ctx.strokeRect(cx - R, dcy, R * 2, 82);
  glowAt(g, cx - 250, base - 30, 60, '#ffc870', 0.35);                       // a lit window
  ctx.fillStyle = 'rgba(255,205,120,0.85)'; ctx.fillRect(cx - 270, base - 50, 40, 30);
  // dome with a lit slit toward the upper right (angle about -57 deg)
  const ang = -1.0;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, dcy, R, Math.PI, 0); ctx.closePath();
  const dg = ctx.createLinearGradient(cx - R, dcy - R, cx + R, dcy);
  dg.addColorStop(0, '#34416c'); dg.addColorStop(0.5, '#182044'); dg.addColorStop(1, '#0a0e22');
  ctx.fillStyle = dg; ctx.fill();
  ctx.clip();
  ctx.strokeStyle = 'rgba(130,160,240,0.2)'; ctx.lineWidth = 3;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(cx + i * R / 3.2, dcy); ctx.quadraticCurveTo(cx + i * R / 7, dcy - R * 1.1, cx, dcy - R); ctx.stroke(); }
  ctx.translate(cx, dcy);
  ctx.rotate(ang);
  const sl = ctx.createLinearGradient(120, 0, R + 40, 0);
  sl.addColorStop(0, '#22346e'); sl.addColorStop(1, '#7a98e8');
  ctx.fillStyle = sl;
  ctx.fillRect(110, -44, R, 88);
  ctx.restore();
  // the telescope swings, then settles
  const sw = (1 - g.p(t, 0.5, 5.5, 'outCubic')) * 0.2 * Math.sin(g.stepped(t, 10) * 1.6);
  const ta = ang + sw - 0.012 * Math.sin(T * 0.7) + (1 - g.p(t, 0.3, 4.5, 'outCubic')) * 0.14;
  ctx.save();
  ctx.translate(cx, dcy);
  ctx.rotate(ta);
  const tg = ctx.createLinearGradient(0, -30, 0, 30);
  tg.addColorStop(0, '#4a5684'); tg.addColorStop(0.5, '#222a50'); tg.addColorStop(1, '#0c1024');
  ctx.fillStyle = tg;
  rrect(ctx, 70, -30, 470, 60, 12); ctx.fill();
  ctx.fillStyle = '#c4a24e';
  ctx.fillRect(160, -32, 12, 64); ctx.fillRect(400, -32, 12, 64);
  ctx.fillStyle = '#080b18';
  ctx.beginPath(); ctx.ellipse(540, 0, 10, 32, 0, 0, TAU); ctx.fill();
  ctx.restore();
  glowAt(g, cx + Math.cos(ta) * 548, dcy + Math.sin(ta) * 548, 70, '#bcd4ff', 0.35 + 0.2 * Math.sin(T * 2));
}

function galaxyIcon(g, x, y, r, T, col) {
  const ctx = g.ctx;
  glowAt(g, x, y, r * 2.6, col, 0.5);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.5 + T * 0.05);
  ctx.scale(1, 0.5);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineWidth = Math.max(2, r * 0.18);
  ctx.strokeStyle = rgba(g, col, 0.8);
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) { const a = i / 24 * 3.4 + k * Math.PI, rr = r * (0.2 + 0.8 * i / 24); if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.stroke();
  }
  ctx.restore();
  glowAt(g, x, y, r * 0.8, '#fff2d0', 0.9);
}

function waveRow(g, y, x0, x1, lam, color, T, amp = 15) {
  const ctx = g.ctx;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = color; ctx.shadowBlur = 10;
  ctx.beginPath();
  for (let x = x0; x <= x1; x += 4) {
    const yy = y + Math.sin(((x - x0) / lam - T * 1.2) * TAU) * amp;
    if (x === x0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.stroke();
  ctx.restore();
}

function spring(g, x, y, len, coils, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = '#d6dbe8'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 30, y); ctx.lineTo(x, y);
  for (let i = 0; i <= coils * 2; i++) {
    const px = x + (i / (coils * 2)) * len;
    ctx.lineTo(px, y + (i % 2 ? 22 : -22));
  }
  ctx.lineTo(x + len, y); ctx.lineTo(x + len + 30, y);
  ctx.stroke();
  ctx.restore();
}

function beatHubble(g, t, T) {
  const ctx = g.ctx;
  backdrop(g, T, {
    seed: 'x1b2', c0: '#03060f', c1: '#0a1030', stars: 360,
    neb: [{ seed: 'x1b2-n', colors: ['#03040c', '#14205a', '#3a50a8'], a: 0.5, density: 0.58, spin: 0.003, x: 1000, y: 380 }],
  });
  dome(g, T, t);
  chip(g, 'Nhà thiên văn Edwin Hubble · 1929', 400, 215, { alpha: win(g, t, 0.6, 0.9), border: '#9fb4ff', size: 32, icon: '🔭' });
  // panel with four galaxies
  const pa = win(g, t, 5.8, 1.0);
  panel(g, PANEL.x, PANEL.y, PANEL.w, PANEL.h, { alpha: pa, border: '#9fb4ff' });
  if (pa <= 0) return;
  g.text.label('Càng xa, càng lùi nhanh!', PANEL.x + PANEL.w / 2, PANEL.y + 44, { size: 40, color: '#e8f0ff', alpha: pa });
  const red = g.p(t, 11.9, 16.5, 'inOutCubic');
  for (let i = 0; i < 4; i++) {
    const y = ROW_Y[i];
    const ra = win(g, t, 6.6 + i * 0.7, 0.7);
    galaxyIcon(g, 905, y, [44, 37, 30, 24][i], T, ['#ffd8a8', '#ffd8a8', '#ffc8a0', '#ffb8a0'][i]);
    g.text.label(DIST[i], 905, y + 52, { size: 24, color: '#cfd8f0', alpha: ra * pa, shadow: false });
    // light wave: first all the same blue, then stretched and reddened with distance
    const k = [0, 0.34, 0.67, 1][i] * red;
    const lam = 26 * (1 + (STRETCH[i] - 1) * red);
    const col = g.mix('#63a4ff', '#ff4a38', k);
    ctx.save(); ctx.globalAlpha = ra * pa;
    waveRow(g, y, 1050, 1470, lam, col, T);
    ctx.restore();
    // "going away" arrow grows with distance (sentence 2)
    const gl = win(g, t, 7.4 + i * 0.5, 1.4);
    const L = ARROW_L[i] * gl;
    arrow(g, 1515, y, 1515 + Math.max(2, L), y, { color: '#ffe2a8', w: 6, head: 22, alpha: gl * pa });
  }
  g.text.label('lùi xa →', 1690, ROW_Y[0] - 56, { size: 28, color: '#ffe2a8', alpha: win(g, t, 7.4, 0.8) * pa });
  // spring: stretched light
  const sp = win(g, t, 11.9, 0.9);
  const springLen = 220 + 260 * g.p(t, 12.6, 16.5, 'inOutCubic');
  spring(g, 1020, 748, springLen, 9, sp * pa);
  g.text.label('như chiếc lò xo bị kéo giãn', 1020 + springLen / 2, 806, { size: 28, color: '#d6dbe8', alpha: sp * pa });
  // Lemaître credit
  chip(g, 'Georges Lemaître đã đoán trước', 1320, 150, { alpha: win(g, t, 17.6, 0.9), border: '#ffcf8a', size: 30, icon: '💡' });
}

// ---------------------------------------------------------------------------------------
// b3 — the balloon
// ---------------------------------------------------------------------------------------
const PUFFS = [1.0, 3.0, 5.0, 7.0];
const BC = { x: 760, y: 450 };

function balloonSize(g, t) {
  let k = 0;
  PUFFS.forEach((p0, i) => { k += (i === 3 ? 0.34 : 0.3) * g.p(t, p0, p0 + 0.7, 'outBack'); });
  return { rx: 90 + 170 * k, ry: 100 + 194 * k };                  // ~ 90..300 / 100..340
}

function build(S, g) {
  const r = g.rng('x1b3');
  const dots = [];
  let guard = 0;
  while (dots.length < 17 && guard++ < 600) {
    const a = r() * TAU, d = Math.sqrt(r()) * 0.84;
    const u = Math.cos(a) * d, v = Math.sin(a) * d;
    if (dots.every((q) => Math.hypot(q.u - u, q.v - v) > 0.27)) dots.push({ u, v, ph: r() * TAU });
  }
  S.dots = dots;
  S.nei = dots.map((a, i) => dots.map((q, j) => ({ j, d: Math.hypot(q.u - a.u, q.v - a.v) })).filter((o) => o.j !== i).sort((p, q) => p.d - q.d).slice(0, 4).map((o) => o.j));
  // the four dots the magnifier visits, spread around the balloon
  const pick = (u, v) => dots.reduce((bi, q, i) => (Math.hypot(q.u - u, q.v - v) < Math.hypot(dots[bi].u - u, dots[bi].v - v) ? i : bi), 0);
  S.visit = [pick(-0.45, -0.3), pick(0.5, -0.1), pick(-0.1, 0.5)];
}

function beatBalloon(g, t, T, S) {
  const ctx = g.ctx;
  backdrop(g, T, {
    seed: 'x1b3', c0: '#04061a', c1: '#0c1034', stars: 300,
    neb: [{ seed: 'x1b3-n', colors: ['#03030c', '#241a5a', '#6a3aa8', '#d870a8'], a: 0.5, density: 0.58, spin: 0.004, x: 960, y: 480 }],
  });
  const { rx, ry } = balloonSize(g, t);
  const br = 1 + 0.012 * Math.sin(T * 1.6);
  const RX = rx * br, RY = ry * br;
  const bx = BC.x, by = BC.y;
  // string + knot
  ctx.save();
  ctx.strokeStyle = 'rgba(255,230,200,0.7)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(bx, by + RY + 8);
  for (let i = 1; i <= 16; i++) ctx.lineTo(bx + Math.sin(i * 0.55 + T * 1.2) * 14, by + RY + 8 + i * 28);
  ctx.stroke();
  ctx.fillStyle = '#d63a5a';
  ctx.beginPath(); ctx.moveTo(bx, by + RY - 4); ctx.lineTo(bx - 16, by + RY + 20); ctx.lineTo(bx + 16, by + RY + 20); ctx.closePath(); ctx.fill();
  ctx.restore();
  // body
  ctx.save();
  ctx.translate(bx, by);
  glowAt(g, 0, 0, Math.max(RX, RY) * 1.5, '#ff6a9a', 0.22);
  ctx.beginPath();
  ctx.moveTo(0, -RY);
  ctx.bezierCurveTo(RX * 1.05, -RY, RX * 1.08, RY * 0.55, 0, RY);
  ctx.bezierCurveTo(-RX * 1.08, RY * 0.55, -RX * 1.05, -RY, 0, -RY);
  ctx.closePath();
  const bg = ctx.createRadialGradient(-RX * 0.35, -RY * 0.4, RX * 0.1, 0, 0, Math.max(RX, RY) * 1.1);
  bg.addColorStop(0, '#ff9fb8'); bg.addColorStop(0.55, '#e0345e'); bg.addColorStop(1, '#8a1636');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,200,215,0.5)'; ctx.stroke();
  // shine
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(-RX * 0.42, -RY * 0.45, RX * 0.1, RY * 0.2, 0.5, 0, TAU); ctx.fill();
  ctx.restore();
  // dots: galaxies painted on the rubber, they spread as it grows
  const everywhere = win(g, t, 17.3, 1.0);
  const pts = S.dots.map((d) => ({ x: bx + d.u * RX, y: by + d.v * RY * 0.95 }));
  S.dots.forEach((d, i) => {
    const q = pts[i];
    glowAt(g, q.x, q.y, 30 + 24 * everywhere * (0.6 + 0.4 * Math.sin(T * 4 + d.ph)), '#fff0c8', 0.6 + 0.4 * everywhere);
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath(); ctx.arc(q.x, q.y, 11, 0, TAU); ctx.fill();
  });
  // magnifier hopping from dot to dot, arrows always AWAY from the dot in focus
  const hop = [[9.5, 11.5], [11.5, 13.3], [13.3, 14.8]];
  hop.forEach(([a, b], k) => {
    const vis = win(g, t, a, 0.4, b - 0.3, 0.3);
    if (vis <= 0.001) return;
    const i = S.visit[k], q = pts[i];
    magnifier(g, q.x, q.y, 58, vis, 0.8);
    S.nei[i].forEach((j) => {
      const n = pts[j];
      const dx = n.x - q.x, dy = n.y - q.y, dd = Math.hypot(dx, dy) || 1;
      const ux = dx / dd, uy = dy / dd;
      const grow = g.p(t, a + 0.3, a + 1.0, 'outCubic');
      arrow(g, q.x + ux * 70, q.y + uy * 70, q.x + ux * (70 + 62 * grow), q.y + uy * (70 + 62 * grow), { color: '#ffe08a', w: 6, head: 20, alpha: vis * grow });
    });
  });
  // no middle
  const qm = win(g, t, 14.8, 0.9, 17.0, 0.9);
  if (qm > 0) {
    g.text.label('?', bx, by - 6 + 8 * Math.sin(T * 3), { size: 300, color: '#fff2c4', alpha: qm * 0.95 });
    chip(g, 'Tâm ở đâu?', 1400, 420, { alpha: qm, border: '#ffe08a', size: 60 });
  }
  if (everywhere > 0) {
    chip(g, 'Ở khắp mọi nơi', 1400, 380, { alpha: everywhere, border: '#9fe8ff', size: 56, icon: '✨' });
    chip(g, 'cùng một lúc!', 1400, 480, { alpha: win(g, t, 17.8, 0.8), border: '#9fe8ff', size: 56 });
  }
  // sparkle when the idea lands
  pop(g, bx, by, t - 9.5, '#ffe9a8', 60);
}

// ---------------------------------------------------------------------------------------
export default {
  id: 'c01s01x1',
  images: {},
  ambient: { name: 'hum', vol: 0.08 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào ổ bánh đang nở!', hotspot: { x: 960, y: 640 },
      sfx: [{ at: 0.2, name: 'hum', opts: { dur: 8, vol: 0.2, pitch: 0.8 } },
        ...[1.2, 3.4, 6.2, 9.9, 11.4, 12.9, 14.4].map((at) => ({ at, name: 'pop', opts: { vol: 0.3 } })),
        { at: 13.9, name: 'chime', opts: { vol: 0.35 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào thiên hà xa nhất!', hotspot: { x: 1350, y: 662 },
      sfx: [{ at: 0.5, name: 'whoosh', opts: { vol: 0.5 } }, { at: 6.8, name: 'whoosh', opts: { vol: 0.3, pitch: 1.2 } }, { at: 12.2, name: 'chime', opts: { vol: 0.4, pitch: 0.8 } }, { at: 17.8, name: 'sparkle', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào một thiên hà!', hotspot: { x: 905, y: 650 },
      sfx: [...PUFFS.map((at) => ({ at, name: 'whoosh', opts: { size: 'small', vol: 0.35, pitch: 1 + at * 0.04 } })), { at: 9.6, name: 'sparkle', opts: { vol: 0.4 } }, { at: 14.9, name: 'chime', opts: { vol: 0.35 } }, { at: 17.4, name: 'sparkle', opts: { vol: 0.5 } }] },
  ],
  init(S, g) { build(S, g); },
  render(g, b, t, S) {
    const T = g.time;
    const d = g.drift(T, 'x1', 0.014);
    const tt = b < 0 ? 0 : t;
    g.camera({ x: d.x, y: d.y, zoom: d.zoom }, () => {
      if (b <= 0) beatBread(g, tt, T);
      else if (b === 1) beatHubble(g, tt, T);
      else beatBalloon(g, tt, T, S);
    });
    if (b <= 0) plate(g, b, t, 'Bánh mì nho', 'Vũ trụ đang nở ra như thế nào?', 6);
    else if (b === 1) plate(g, b, t, 'Hubble · 1929', 'Thiên hà nào cũng lùi xa', 5);
    else plate(g, b, t, 'Quả bóng bay', 'Vũ trụ không có tâm', 5);
  },
};
