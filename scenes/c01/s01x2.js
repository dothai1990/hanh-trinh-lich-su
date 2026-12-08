/**
 * scenes/c01/s01x2.js — explore c01s01x2 "Nóng ơi là nóng!" (parent: c01s01 Vụ Nổ Lớn).
 *
 * Role:      b1 a giant glass thermometer: the red column climbs by stop-motion steps past a steaming pot
 *            (100 °C), an oven (250 °C), lava (1.100 °C) and the Sun's surface (5.500 °C) ·
 *            b2 the camera pans up an absurdly long scale (zig-zag "scale break" marks): the Sun's core
 *            (15 triệu °C), then a white flash at "10 tỷ °C — vũ trụ lúc 1 giây tuổi" while atoms shake
 *            and shatter into loose dots · b3 the column slides all the way down: ≈ 3.000 °C at 380.000
 *            năm (first atoms), ≈ −270 °C today, frost grows on the glass, a freezer (−18 °C) for comparison.
 * Inputs:    scene contract (spec §3.1); no images. Event times follow the narration of
 *            content/explore/c01.json (mp3 21.1 / 17.5 / 19.0 s). Helpers: ./_explore_wp1.js.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic (tables from g.rng in init); every beat draws a whole composition;
 *            the thermometer scale is deliberately non-linear (labelled with scale-break marks) so a
 *            child can compare "hot" things; temperatures are all "khoảng" values from the storyboard.
 * Failure:   none expected; `python tools/smoke.py --check c01s01x2` must PASS without warnings.
 */
import { TAU, rgba, glowAt, backdrop, chip, plate, rrect, win, thermometer, scaleBreak, sunDisc, dashed, pop } from './_explore_wp1.js';

const DUR = [12, 12, 12];
const TX = 300, YTOP = 170, YB = 800;                    // thermometer tube x, tube top, bulb centre
const lvlY = (L) => YB - (YB - YTOP - 20) * L;

/** Piece-wise eased level: keys [[t, level], ...] (linear in time, smoothstep between keys). */
function keyed(g, t, keys, fps = 8) {
  const ts = g.stepped(t, fps);
  if (ts <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (ts <= keys[i][0]) {
      const [t0, l0] = keys[i - 1], [t1, l1] = keys[i];
      const k = (ts - t0) / Math.max(1e-6, t1 - t0);
      return l0 + (l1 - l0) * (k * k * (3 - 2 * k));
    }
  }
  return keys[keys.length - 1][1];
}

// ---- icons ---------------------------------------------------------------------------
function iconPot(g, x, y, T) {
  const ctx = g.ctx;
  const st = g.stepped(T, 8);
  ctx.save();
  ctx.translate(x, y + 6);
  const bg = ctx.createLinearGradient(-60, 0, 60, 0);
  bg.addColorStop(0, '#6a7080'); bg.addColorStop(0.5, '#c8ced8'); bg.addColorStop(1, '#5a6070');
  ctx.fillStyle = bg;
  rrect(ctx, -58, -18, 116, 66, 14); ctx.fill();
  ctx.strokeStyle = '#2a2e38'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-58, -2); ctx.lineTo(-84, -10); ctx.moveTo(58, -2); ctx.lineTo(84, -10); ctx.stroke();
  // lid, lifting a little with the boil
  const lift = 3 * Math.sin(st * 14);
  ctx.fillStyle = '#9aa2b0';
  ctx.beginPath(); ctx.ellipse(0, -22 - lift, 62, 12, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3a3e48'; ctx.beginPath(); ctx.arc(0, -36 - lift, 7, 0, TAU); ctx.fill();
  ctx.restore();
  // steam curls
  ctx.save();
  ctx.strokeStyle = 'rgba(235,242,255,0.7)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const ph = ((st * 0.9 + i / 3) % 1);
    const yy = y - 40 - ph * 90, xx = x - 30 + i * 30;
    ctx.globalAlpha = (1 - ph) * 0.8;
    ctx.beginPath();
    ctx.moveTo(xx, yy + 30); ctx.bezierCurveTo(xx - 18, yy + 15, xx + 18, yy, xx, yy - 14); ctx.stroke();
  }
  ctx.restore();
}

function iconOven(g, x, y, T) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#3a3c46';
  rrect(ctx, -66, -56, 132, 112, 12); ctx.fill();
  ctx.fillStyle = '#23252d';
  ctx.fillRect(-66, -56, 132, 18);
  ctx.fillStyle = '#ffb36a'; ctx.beginPath(); ctx.arc(-40, -47, 5, 0, TAU); ctx.arc(-18, -47, 5, 0, TAU); ctx.fill();
  const wg = ctx.createRadialGradient(0, 8, 6, 0, 8, 56);
  wg.addColorStop(0, '#ffe08a'); wg.addColorStop(0.55, '#ff8a2a'); wg.addColorStop(1, '#8a2a0c');
  ctx.fillStyle = wg;
  rrect(ctx, -50, -32, 100, 70, 8); ctx.fill();
  // a little loaf inside
  ctx.fillStyle = '#d9954a';
  ctx.beginPath(); ctx.moveTo(-26, 34); ctx.bezierCurveTo(-30, 4, 30, 4, 26, 34); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#e8e8f0'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-40, 48); ctx.lineTo(40, 48); ctx.stroke();
  ctx.restore();
  glowAt(g, x, y + 8, 110, '#ff8a2a', 0.35 + 0.1 * Math.sin(T * 3));
}

function iconLava(g, x, y, T) {
  const ctx = g.ctx;
  const st = g.stepped(T, 8);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#2a1c1a';
  ctx.beginPath(); ctx.moveTo(-78, 52); ctx.lineTo(-40, 6); ctx.lineTo(-10, -22); ctx.lineTo(18, -22); ctx.lineTo(48, 8); ctx.lineTo(80, 52); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ff7a2a'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = '#ff7a2a'; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(2, -20); ctx.lineTo(-6, 4); ctx.lineTo(10, 20); ctx.lineTo(-2, 50); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(18, -18); ctx.lineTo(34, 10); ctx.lineTo(30, 50); ctx.stroke();
  ctx.shadowBlur = 0;
  // the drip
  const ph = (st * 0.7) % 1;
  ctx.fillStyle = '#ffb23a';
  ctx.beginPath(); ctx.ellipse(-2, 52 + ph * 20 - 8, 8, 12 + ph * 6, 0, 0, TAU); ctx.fill();
  ctx.restore();
  glowAt(g, x, y, 120, '#ff6a1a', 0.4 + 0.1 * Math.sin(T * 4));
}

function iconAtom(g, x, y, r, T, o = {}) {
  const { shake = 0, alpha = 1 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  const st = g.stepped(T, 14);
  const jx = shake * Math.sin(st * 90) * 6, jy = shake * Math.cos(st * 77) * 6;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + jx, y + jy);
  glowAt(g, 0, 0, r * 1.5, '#ff9a5a', 0.4);
  ctx.strokeStyle = 'rgba(160,220,255,0.8)'; ctx.lineWidth = 3;
  for (let k = 0; k < 2; k++) {
    ctx.save(); ctx.rotate(k * 1.1 + 0.4); ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.42, 0, 0, TAU); ctx.stroke();
    const a = T * (2 + k) + k * 2;
    ctx.fillStyle = '#9fe8ff';
    ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r * 0.42, r * 0.1, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#ffb070';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, TAU); ctx.fill();
  ctx.restore();
}

// ---- rungs -----------------------------------------------------------------------------
function rung(g, y, name, value, a, o = {}) {
  const { icon = null, color = '#ffe2a8', x = TX, ix = 640, sc = 1.25 } = o;
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = Math.min(1, a);
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 34, y); ctx.lineTo(x + 62, y); ctx.stroke();
  ctx.restore();
  dashed(g, x + 66, y, ix - 70 * sc, y, { alpha: a * 0.5, color, t: 0, w: 2.5 });
  if (icon) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, a);
    ctx.translate(ix, y); ctx.scale(sc, sc);
    icon(g, 0, 0);
    ctx.restore();
  }
  chip(g, value, ix + 100 * sc, y - 22, { alpha: a, align: 'left', border: color, size: 44, color: '#fff' });
  g.text.label(name, ix + 100 * sc + 10, y + 36, { size: 32, color, align: 'left', alpha: a });
}

// ---- b1 -------------------------------------------------------------------------------
const R1 = [
  { L: 0.18, t: 4.6, ix: 560, name: 'nồi nước sôi', v: '100 °C', col: '#bfe6ff', icon: iconPot },
  { L: 0.40, t: 7.9, ix: 720, name: 'lò nướng bánh', v: '250 °C', col: '#ffd08a', icon: iconOven },
  { L: 0.62, t: 11.2, ix: 880, name: 'dung nham núi lửa', v: '1.100 °C', col: '#ff9a5a', icon: iconLava },
  { L: 0.86, t: 15.2, ix: 1040, name: 'bề mặt Mặt Trời', v: '5.500 °C', col: '#ffe08a', icon: (g, x, y) => sunDisc(g, x, y, 46, { t: 0, corona: 0.8 }) },
];

function beatClimb(g, t, T, S) {
  const ctx = g.ctx;
  const heat = g.p(t, 0, 19, 'inOutSine');
  backdrop(g, T, {
    seed: 'x2b1', c0: g.mix('#0a0406', '#1c0604', heat), c1: g.mix('#1a0a06', '#3a0e06', heat), stars: 140, starA: 0.5,
    neb: [{ seed: 'x2b1-n', colors: ['#060203', '#4a0e08', '#b83a12', '#ffb04a'], a: 0.3 + 0.3 * heat, density: 0.6, spin: 0.004, x: 1100, y: 600 }],
  });
  const keys = [[0, 0.04], [4.0, 0.04], [5.4, 0.22], [7.3, 0.22], [8.6, 0.42], [10.6, 0.42], [11.9, 0.64], [14.6, 0.64], [16.0, 0.88], [18.8, 0.88], [21.0, 0.99]];
  const lv = keyed(g, t, keys);
  const th = thermometer(g, TX, YTOP, YB, lv, { color: '#ff3b2a' });
  glowAt(g, TX, th.yLevel, 90, '#ff4a2a', 0.45);
  glowAt(g, TX, YB, 120, '#ff4a2a', 0.35);
  R1.forEach((r, i) => {
    const y = lvlY(r.L);
    const a = win(g, t, r.t - 0.4, 0.7);
    rung(g, y, r.name, r.v, a, { color: r.col, ix: r.ix, icon: (gg, x, yy) => r.icon(gg, x, yy, T) });
    pop(g, TX + 48, y, t - (r.t + 0.9), r.col, 28);
    pop(g, r.ix, y, t - (r.t + 1.4), r.col, 50);
  });
  // "the column keeps climbing and climbing" (sentence 8, 19.3 s)
  const up = win(g, t, 19.3, 0.8);
  if (up > 0) {
    for (let i = 0; i < 3; i++) arrow(g, TX + 110, 200 - ((T * 60 + i * 40) % 120) * 0.2, TX + 110, 150 - ((T * 60 + i * 40) % 120) * 0.2 - 30, { color: '#ffd0a0', w: 6, alpha: up * 0.8 });
    chip(g, 'Cột đỏ cứ leo lên mãi!', TX + 330, 215, { alpha: up, align: 'left', border: '#ff7a5a', size: 34 });
  }
  void S;
}
// arrow helper kept local so the import list stays short
function arrow(g, x0, y0, x1, y1, o) {
  const ctx = g.ctx;
  ctx.save(); ctx.globalAlpha = o.alpha ?? 1; ctx.strokeStyle = o.color; ctx.fillStyle = o.color; ctx.lineWidth = o.w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1 - 14); ctx.lineTo(x1 - 14, y1 + 8); ctx.lineTo(x1 + 14, y1 + 8); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ---- b2 -------------------------------------------------------------------------------
const WRUNG = [
  { y: 275, ix: 1040, name: 'bề mặt Mặt Trời', v: '5.500 °C', col: '#ffe08a' },
  { y: -430, ix: 900, name: 'tâm Mặt Trời', v: '15 triệu °C', col: '#fff2c4' },
  { y: -1330, ix: 640, name: '1 giây tuổi', v: '10 tỷ °C', col: '#ffffff' },
];
const BREAKS = [-60, -900];

function beatBoil(g, t, T, S) {
  const ctx = g.ctx;
  const P = 1590 * g.p(t, 0.5, 9.0, 'inOutCubic');
  const hot = g.p(t, 5, 9.2, 'inCubic');
  const fl = g.p(t, 8.9, 9.3, 'outQuad') * (1 - g.p(t, 9.3, 10.4, 'inOutCubic'));
  backdrop(g, T, {
    seed: 'x2b2', c0: g.mix('#1c0604', '#4a1408', hot), c1: g.mix('#3a0e06', '#8a2a0c', hot), stars: 90, starA: 0.4,
    neb: [{ seed: 'x2b1-n', colors: ['#060203', '#6a1a0a', '#e05a1a', '#ffe0a0'], a: 0.35 + 0.5 * hot, density: 0.62, spin: 0.006, x: 1100, y: 600 }],
  });
  // tube: very tall (the bulb slides away as the camera climbs)
  const th = thermometer(g, TX, YB + P - 3300, YB + P, 1, { color: g.mix('#ff3b2a', '#ffd0a0', hot) });
  void th;
  BREAKS.forEach((wy) => scaleBreak(g, TX, wy + P, 54, 1, '#fff2d8'));
  WRUNG.forEach((r, i) => {
    const y = r.y + P;
    if (y < -80 || y > 1000) return;
    const a = i === 0 ? 1 : win(g, t, i === 1 ? 2.2 : 7.4, 0.6);
    rung(g, y, r.name, r.v, a, {
      color: r.col, ix: r.ix,
      icon: (gg, x, yy) => {
        if (i === 0) sunDisc(gg, x, yy, 46, { corona: 0.8 });
        else if (i === 1) { sunDisc(gg, x, yy, 56, { core: '#ffffff', rim: '#ffd07a', corona: 1 }); glowAt(gg, x, yy, 160, '#fff6d8', 0.45); }
        else glowAt(gg, x, yy, 130, '#ffffff', 0.8);
      },
    });
  });
  // "Em có biết không?" (sentence 2)
  chip(g, 'Em có biết không?', 1480, 200, { alpha: win(g, t, 4.8, 0.7, 6.8, 0.6), border: '#ffe08a', size: 42, icon: '💡' });
  // the big claim
  const big = win(g, t, 8.9, 0.8);
  g.text.label('Vũ trụ lúc 1 giây tuổi:', 1480, 250, { size: 46, color: '#fff2d8', alpha: big });
  g.text.label('khoảng 10 tỷ °C!', 1480, 330, { size: 78, color: '#ffffff', alpha: big, weight: 800 });
  glowAt(g, 1480, 330, 460, '#ffd08a', 0.25 * big);
  // atoms shake and shatter (sentence 4, 10.6 s)
  const atomA = win(g, t, 9.9, 0.7);
  const sh = g.p(t, 10.6, 12.6, 'inQuad');
  const burst = t - 12.9;
  S.atoms.forEach((a, i) => {
    const gone = burst > a.dl;
    if (!gone) iconAtom(g, a.x, a.y, a.r, T, { shake: sh, alpha: atomA });
    else {
      // loose dots fly apart, then drift
      const age = burst - a.dl;
      for (let k = 0; k < S.bits[i].length; k++) {
        const q = S.bits[i][k];
        const d = 1 - Math.exp(-age * q.v);
        const px = a.x + Math.cos(q.a) * q.s * d + Math.sin(T * q.f + q.p) * 6;
        const py = a.y + Math.sin(q.a) * q.s * d * 0.8 + Math.cos(T * q.f + q.p) * 6;
        glowAt(g, px, py, q.r * 3.2, q.c, 0.75);
        ctx.fillStyle = q.c;
        ctx.beginPath(); ctx.arc(px, py, q.r, 0, TAU); ctx.fill();
      }
      pop(g, a.x, a.y, age, '#ffe9c0', 70);
    }
  });
  if (burst > 0.2) chip(g, 'nóng thế này, nguyên tử cũng sẽ vỡ ra!', 1380, 440, { alpha: g.p(t, 13.1, 14.0), border: '#ff9a5a', size: 34 });
  if (fl > 0) g.fx.flash(0.85 * fl, '#fff6e0');
}

// ---- b3 -------------------------------------------------------------------------------
function frostCrystal(g, x, y, s, a, rot) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.globalAlpha = a;
  ctx.strokeStyle = 'rgba(225,244,255,0.9)'; ctx.lineWidth = Math.max(1.5, s * 0.07); ctx.lineCap = 'round';
  for (let k = 0; k < 6; k++) {
    ctx.save(); ctx.rotate(k * TAU / 6);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s, 0);
    ctx.moveTo(s * 0.5, 0); ctx.lineTo(s * 0.72, s * 0.2); ctx.moveTo(s * 0.5, 0); ctx.lineTo(s * 0.72, -s * 0.2); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function iconFreezer(g, x, y, T) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y);
  const bg = ctx.createLinearGradient(-60, 0, 60, 0);
  bg.addColorStop(0, '#dfe8f4'); bg.addColorStop(1, '#a8b8d0');
  ctx.fillStyle = bg;
  rrect(ctx, -62, -96, 124, 192, 12); ctx.fill();
  ctx.strokeStyle = '#6a7a96'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-62, -20); ctx.lineTo(62, -20); ctx.stroke();
  ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(40, -74); ctx.lineTo(40, -38); ctx.moveTo(40, 4); ctx.lineTo(40, 46); ctx.stroke();
  frostCrystal(g, -6, -58, 22, 0.9, T * 0.2);
  ctx.restore();
}

function beatCool(g, t, T, S) {
  const ctx = g.ctx;
  const lv = keyed(g, t, [[0, 1], [0.8, 1], [6.8, 0.66], [10.4, 0.66], [14.0, 0.04], [30, 0.04]]);
  const cold = 1 - g.p(g.stepped(t, 8), 0.8, 14.0, 'inOutSine');
  const k = 1 - cold;
  backdrop(g, T, {
    seed: 'x2b3', c0: g.mix('#3a0e06', '#02040e', k), c1: g.mix('#8a2a0c', '#0a1430', k), stars: 200, starA: 0.25 + 0.6 * k,
    neb: [{ seed: 'x2b3-n', colors: ['#050208', g.mix('#6a1a0a', '#0a1a4a', k), g.mix('#e05a1a', '#2a5ac8', k)], a: 0.5, density: 0.6, spin: 0.004, x: 1100, y: 600 }],
  });
  if (k > 0.2) g.fx.fall({ seed: 'x2b3-snow', count: 70, t: T, kind: 'snow', alpha: 0.7 * Math.min(1, (k - 0.2) * 1.5), wind: -10 });
  const liq = g.mix('#ff3b2a', '#5ab4ff', k);
  const th = thermometer(g, TX, YTOP, YB, lv, { color: liq });
  glowAt(g, TX, th.yLevel, 90, liq, 0.4);
  glowAt(g, TX, YB, 120, liq, 0.3);
  // top rung: the early universe
  const top = win(g, t, 0.2, 0.7, 4.0, 0.9);
  rung(g, lvlY(0.97) + 12, 'vũ trụ lúc 1 giây tuổi', '10 tỷ °C', top, { color: '#ffffff' });
  // 380,000 years: first atoms
  const a3 = win(g, t, 6.0, 0.7, 11.8, 0.9);
  const y3 = lvlY(0.66);
  rung(g, y3, 'sau 380.000 năm', '≈ 3.000 °C', a3, { color: '#ffb36a' });
  for (let i = 0; i < 3; i++) {
    const ia = win(g, t, 6.8 + i * 0.5, 0.5, 11.8, 0.9);
    iconAtom(g, 1120 + i * 150, y3 + 8 - (i % 2) * 8, 52, T, { alpha: ia });
    pop(g, 1120 + i * 150, y3, t - (6.8 + i * 0.5), '#ffd08a', 32);
  }
  chip(g, 'những nguyên tử đầu tiên ra đời!', 1270, y3 - 90, { alpha: win(g, t, 7.6, 0.7, 11.8, 0.9), border: '#ffb36a', size: 34 });
  // today
  const a4 = win(g, t, 11.0, 0.8);
  rung(g, lvlY(0.04) - 10, 'hôm nay, giữa các vì sao', '≈ −270 °C', a4, { color: '#9fe0ff', ix: 640 });
  // frost on the glass (grows from the bulb up while the column falls)
  const fr = g.p(t, 12.0, 16.5, 'outCubic');
  S.frost.forEach((c) => {
    const grow = g.clamp((fr - c.d) / 0.35, 0, 1);
    if (grow > 0) frostCrystal(g, TX + c.dx, YB + c.dy, c.s * grow, 0.5 + 0.4 * grow, c.rot);
  });
  glowAt(g, TX, YB, 160, '#bfeaff', 0.25 * fr);
  // freezer (sentence 6, 15.7 s)
  const fz = win(g, t, 15.7, 0.8);
  if (fz > 0) {
    ctx.save(); ctx.globalAlpha = fz;
    iconFreezer(g, 1450, 620, T);
    ctx.restore();
    chip(g, 'tủ đá nhà em: −18 °C', 1450, 760, { alpha: fz, border: '#bfe6ff', size: 34 });
    const y18 = lvlY(0.12);
    dashed(g, TX + 66, y18, 1330, 640, { alpha: fz * 0.55, color: '#bfe6ff', t: T });
    chip(g, '−18 °C', TX + 160, y18 - 4, { alpha: fz, border: '#bfe6ff', size: 32 });
  }
}

// ---------------------------------------------------------------------------------------
export default {
  id: 'c01s01x2',
  images: {},
  ambient: { name: 'hum', vol: 0.08 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào chiếc nhiệt kế!', hotspot: { x: TX, y: 560 },
      sfx: [{ at: 5.0, name: 'pop', opts: { vol: 0.35 } }, { at: 8.3, name: 'pop', opts: { vol: 0.35, pitch: 1.1 } },
        { at: 11.6, name: 'fire', opts: { dur: 3, vol: 0.4 } }, { at: 11.7, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } },
        { at: 15.6, name: 'pop', opts: { vol: 0.4, pitch: 1.3 } }, { at: 19.4, name: 'whoosh', opts: { vol: 0.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào cột nhiệt kế đỏ!', hotspot: { x: TX, y: 300 },
      sfx: [{ at: 0.6, name: 'rumble', opts: { dur: 5, vol: 0.35 } }, { at: 2.6, name: 'pop', opts: { vol: 0.35 } }, { at: 4.9, name: 'chime', opts: { vol: 0.35 } },
        { at: 8.9, name: 'boom', opts: { vol: 0.5 } }, { at: 12.9, name: 'impact', opts: { vol: 0.35 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào cột nhiệt kế đang hạ xuống!', hotspot: { x: 1480, y: 330 },
      sfx: [{ at: 0.6, name: 'wind', opts: { dur: 4, vol: 0.3 } }, { at: 7.0, name: 'pop', opts: { vol: 0.3 } }, { at: 11.0, name: 'wind', opts: { dur: 4, vol: 0.3, pitch: 0.7 } }, { at: 13.4, name: 'chime', opts: { vol: 0.3, pitch: 1.3 } }, { at: 15.9, name: 'chime', opts: { vol: 0.3, pitch: 0.9 } }] },
  ],
  init(S, g) {
    const r = g.rng('x1x2');
    S.atoms = [{ x: 1090, y: 560, r: 80, dl: 0 }, { x: 1500, y: 540, r: 74, dl: 0.25 }, { x: 1190, y: 780, r: 70, dl: 0.5 }, { x: 1580, y: 770, r: 78, dl: 0.12 }];
    const cols = ['#9fe8ff', '#ffb070', '#fff0c8', '#ff9ab8'];
    S.bits = S.atoms.map(() => Array.from({ length: 34 }, () => ({ a: r() * TAU, s: 90 + r() * 260, v: 0.9 + r() * 1.6, r: 3 + r() * 4, c: cols[Math.floor(r() * 4)], f: 1 + r() * 3, p: r() * TAU })));
    S.frost = Array.from({ length: 26 }, (_, i) => {
      const onBulb = i < 14;
      const a = r() * TAU;
      return onBulb
        ? { dx: Math.cos(a) * 62, dy: Math.sin(a) * 62, s: 18 + r() * 22, rot: r() * TAU, d: r() * 0.55 }
        : { dx: (r() < 0.5 ? -1 : 1) * 30, dy: -90 - r() * 400, s: 14 + r() * 14, rot: r() * TAU, d: 0.3 + r() * 0.6 };
    });
  },
  render(g, b, t, S) {
    const T = g.time;
    const tt = b < 0 ? 0 : t;
    const d = g.drift(T, 'x2', 0.012);
    g.camera({ x: d.x, y: d.y, zoom: d.zoom }, () => {
      if (b <= 0) beatClimb(g, tt, T, S);
      else if (b === 1) beatBoil(g, tt, T, S);
      else beatCool(g, tt, T, S);
    });
    if (b <= 0) plate(g, b, t, 'Nóng ơi là nóng!', 'Từ nồi nước sôi đến Mặt Trời', 6);
    else if (b === 1) plate(g, b, t, 'Nóng hơn nữa!', 'Tâm Mặt Trời và vũ trụ sơ sinh', 4);
    else plate(g, b, t, 'Nguội dần', 'Vũ trụ lạnh đi theo năm tháng', 4);
  },
};
