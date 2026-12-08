/**
 * scenes/c01/s02x1.js — explore c01s02x1 "Bên trong một nguyên tử" (parent: c01s02 Hạt và nguyên tử đầu tiên).
 *
 * Role:      b1 a football stadium seen from above at night: the nucleus is a glowing bead on the centre
 *            spot, the electron is a buzzing blue haze far out on the stands; the camera zooms out in
 *            steps so the child feels how EMPTY an atom is · b2 "how small?": a ruler, one 1 mm gap, a
 *            magnified strip of atoms and a ticker up to "10 triệu nguyên tử ≈ 1 mm"; an ant and a grain
 *            of sand look like mountains next to a dot · b3 a glass of water zooms into one H2O molecule
 *            (big oxygen, two small hydrogens); the hydrogen nuclei glow gold ("có từ thời Vụ Nổ Lớn!")
 *            and a pie chip says about 3/4 of ordinary matter is hydrogen.
 * Inputs:    scene contract (spec §3.1); no images. Event times follow the narration of
 *            content/explore/c01.json (mp3 17.9 / 17.7 / 20.8 s). Helpers: ./_explore_wp1.js.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic (tables from g.rng in init); sizes are SCHEMATIC (the stadium is not to
 *            scale with a real atom — the narration says "hãy tưởng tượng"); atoms are never drawn as tiny
 *            solar systems with exact numbers; hydrogen share is "khoảng 3/4 chất thường" (by mass).
 * Failure:   none expected; `python tools/smoke.py --check c01s02x1` must PASS without warnings.
 */
import { TAU, rgba, glowAt, backdrop, chip, plate, rrect, win, stepP, dashed, arrow, pie, pop, contact } from './_explore_wp1.js';

const DUR = [12, 12, 12];

// ---------------------------------------------------------------------------------------
// b1 — the stadium (world coordinates: centre spot at 0,0; x right, y down)
// ---------------------------------------------------------------------------------------
const PITCH = { rx: 560, ry: 350 };
const STAND = { rx: 780, ry: 500, w: 130 };

/** Stepped zoom-out: eased jumps between the plateaus. */
function zoomAt(g, t) {
  const ts = g.stepped(t, 12);
  const keys = [[0, 3.2], [2.8, 3.2], [3.4, 1.75], [6.6, 1.75], [7.2, 1.2], [10.6, 1.2], [11.2, 0.95]];
  if (ts <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (ts <= keys[i][0]) {
      const [t0, z0] = keys[i - 1], [t1, z1] = keys[i];
      if (z0 === z1) return z0;
      const k = (ts - t0) / (t1 - t0);
      return z0 * Math.pow(z1 / z0, k * k * (3 - 2 * k));
    }
  }
  return keys[keys.length - 1][1];
}

function stadium(g, T, S) {
  const ctx = g.ctx;
  // grass outside + dark apron
  ctx.fillStyle = '#06120c';
  ctx.fillRect(-2600, -1800, 5200, 3600);
  // stands: three concentric seat bands + crowd dots
  const bands = [['#2a3a6a', 0], ['#5a2a3a', 1], ['#3a4a5a', 2]];
  bands.forEach(([col, i]) => {
    ctx.beginPath();
    ctx.ellipse(0, 0, STAND.rx + 40 + i * 44, STAND.ry + 28 + i * 30, 0, 0, TAU);
    ctx.ellipse(0, 0, STAND.rx - 40 + i * 44, STAND.ry - 40 + i * 30, 0, 0, TAU, true);
    ctx.fillStyle = col;
    ctx.fill('evenodd');
  });
  const cs = g.quality < 0.75 ? 2 : 1;           // tablet budget: thin the crowd on the low level
  for (let ci = 0; ci < S.crowd.length; ci += cs) {
    const c = S.crowd[ci];
    const flick = 0.6 + 0.4 * Math.sin(T * c.f + c.ph);
    ctx.fillStyle = c.col;
    ctx.globalAlpha = 0.55 + 0.4 * flick;
    ctx.beginPath(); ctx.arc(Math.cos(c.a) * c.rx, Math.sin(c.a) * c.ry, c.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // pitch with mowing stripes
  ctx.save();
  rrect(ctx, -PITCH.rx, -PITCH.ry, PITCH.rx * 2, PITCH.ry * 2, 40);
  ctx.clip();
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? '#1f6b34' : '#2a8040';
    ctx.fillRect(-PITCH.rx + (i * PITCH.rx * 2) / 14, -PITCH.ry, (PITCH.rx * 2) / 14 + 1, PITCH.ry * 2);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 6;
  ctx.strokeRect(-PITCH.rx + 14, -PITCH.ry + 14, PITCH.rx * 2 - 28, PITCH.ry * 2 - 28);
  ctx.beginPath(); ctx.moveTo(0, -PITCH.ry + 14); ctx.lineTo(0, PITCH.ry - 14); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 78, 0, TAU); ctx.stroke();
  ctx.strokeRect(-PITCH.rx + 14, -150, 170, 300); ctx.strokeRect(PITCH.rx - 184, -150, 170, 300);
  ctx.restore();
  // floodlights from the four corners
  for (const [x, y] of [[-860, -560], [860, -560], [-860, 560], [860, 560]]) {
    glowAt(g, x, y, 420, '#fff2d0', 0.5);
    glowAt(g, x, y, 90, '#ffffff', 0.9);
  }
  glowAt(g, 0, 0, 700, '#cfeaff', 0.12);
}

function nucleusAndHaze(g, T, S, z, t) {
  const ctx = g.ctx;
  // electron haze: a buzzing blue cloud far out on the stands
  const hz = win(g, t, 9.0, 1.5);
  const hs = g.quality < 0.75 ? 2 : 1;
  for (let hi = 0; hi < S.haze.length; hi += hs) {
    const e = S.haze[hi];
    const a = e.a0 + T * e.sp + Math.sin(T * e.f + e.ph) * 0.18;
    const rj = 1 + e.rj * Math.sin(T * e.f * 1.7 + e.ph * 2);
    const x = Math.cos(a) * 810 * rj, y = Math.sin(a) * 530 * rj;
    glowAt(g, x, y, 70 + 40 * e.s, '#58b0ff', 0.28 * hz);
    glowAt(g, x, y, 22, '#cfeaff', 0.7 * hz);
  }
  // the nucleus: a tiny bead — screen-constant ring so it can be found at any zoom
  glowAt(g, 0, 0, 36, '#ffb070', 0.8);
  ctx.fillStyle = '#ffd9a8'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ff7a3a'; ctx.beginPath(); ctx.arc(1.5, 1.5, 3.5, 0, TAU); ctx.fill();
  const ra = win(g, t, 6.8, 0.8);
  if (ra > 0) {
    ctx.save();
    ctx.strokeStyle = rgba(g, '#ffe08a', ra); ctx.lineWidth = 3.5 / z;
    ctx.setLineDash([9 / z, 7 / z]); ctx.lineDashOffset = -T * 12 / z;
    ctx.beginPath(); ctx.arc(0, 0, (40 + 4 * Math.sin(T * 3)) / z, 0, TAU); ctx.stroke();
    ctx.restore();
  }
}

function beatStadium(g, t, T, S) {
  const ctx = g.ctx;
  const z = zoomAt(g, t);
  const drift = 0.5 * Math.sin(T * 0.3);
  ctx.save();
  ctx.translate(960, 540);
  ctx.scale(z, z);
  ctx.rotate(drift * 0.01);
  stadium(g, T, S);
  nucleusAndHaze(g, T, S, z, t);
  ctx.restore();
  const toS = (wx, wy) => [960 + wx * z, 540 + wy * z];
  // captions
  const [bx, by] = toS(0, 0);
  const lb = win(g, t, 7.0, 0.8);
  if (lb > 0) g.text.label('hạt nhân: viên bi nhỏ xíu', bx + 40, by + 110, { size: 38, color: '#ffe0b0', alpha: lb, box: true, line: { x: bx, y: by + 10 } });
  const le = win(g, t, 11.4, 0.8);
  if (le > 0) {
    const [ex, ey] = toS(-720, -330);
    g.text.label('electron: làn sương xanh', ex + 150, ey + 90, { size: 38, color: '#a8dcff', alpha: le, box: true });
  }
  const mt = win(g, t, 15.6, 0.9);
  if (mt > 0) {
    dashed(g, bx + 36, by, bx + 760 * z, by, { alpha: mt * 0.9, color: '#ffffff', t: T, w: 4 });
    chip(g, 'ở giữa gần như chẳng có gì!', 960, 250, { alpha: mt, border: '#ffe08a', size: 46, icon: '🕳️' });
  }
  const st = win(g, t, 3.4, 0.8, 6.4, 0.8);
  chip(g, 'sân bóng đá khổng lồ', 960, 215, { alpha: st, border: '#7aff9a', size: 40, icon: '🏟️' });
}

// ---------------------------------------------------------------------------------------
// b2 — how small?
// ---------------------------------------------------------------------------------------
const RULER = { x0: 130, y: 330, mm: 25 };

function ruler(g, a, t) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const { x0, y, mm } = RULER;
  const len = 38 * mm;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(0, (1 - a) * -30);
  const rg = ctx.createLinearGradient(0, y - 38, 0, y + 50);
  rg.addColorStop(0, '#f0d27a'); rg.addColorStop(1, '#c89a3a');
  ctx.fillStyle = rg;
  rrect(ctx, x0 - 24, y - 38, len + 48, 90, 10); ctx.fill();
  ctx.strokeStyle = '#4a3410'; ctx.fillStyle = '#4a3410';
  for (let i = 0; i <= 38; i++) {
    const x = x0 + i * mm;
    const big = i % 10 === 0, mid = i % 5 === 0;
    ctx.lineWidth = big ? 4 : 2.2;
    ctx.beginPath(); ctx.moveTo(x, y - 38); ctx.lineTo(x, y - 38 + (big ? 46 : mid ? 34 : 22)); ctx.stroke();
    if (big && i > 0) { ctx.font = '700 26px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(i / 10), x, y + 40); }
  }
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('cm', x0 + 10 * mm + 20, y + 40);
  ctx.restore();
  void t;
}

function ant(g, x, y, s, T, a = 1) {
  const ctx = g.ctx;
  const st = g.stepped(T, 8);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = '#1a1210'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // legs: two tripods alternate
  for (let i = 0; i < 3; i++) {
    for (const side of [-1, 1]) {
      const sw = Math.sin(st * 7 + (i + (side > 0 ? 1.5 : 0)) * 2.1) * 10;
      const bx = -22 + i * 26;
      ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + sw, side * 40); ctx.lineTo(bx + sw * 1.4, side * 66); ctx.stroke();
    }
  }
  const body = ctx.createLinearGradient(0, -24, 0, 24);
  body.addColorStop(0, '#5a2a1a'); body.addColorStop(1, '#1e0e08');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(-70, 0, 46, 28, 0, 0, TAU); ctx.fill();   // abdomen
  ctx.beginPath(); ctx.ellipse(-8, 0, 24, 18, 0, 0, TAU); ctx.fill();    // thorax
  ctx.beginPath(); ctx.ellipse(40, 0, 26, 22, 0, 0, TAU); ctx.fill();    // head
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(58, -10); ctx.quadraticCurveTo(84, -42, 110, -34); ctx.moveTo(58, 10); ctx.quadraticCurveTo(84, 42, 110, 34); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(48, -9, 5, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,200,150,0.35)';
  ctx.beginPath(); ctx.ellipse(-76, -12, 30, 7, -0.1, 0, TAU); ctx.fill();
  ctx.restore();
}

function sandGrain(g, x, y, r, a = 1) {
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.beginPath();
  const pts = [[-1, 0.1], [-0.6, -0.72], [0.1, -0.95], [0.8, -0.5], [0.98, 0.18], [0.55, 0.8], [-0.2, 0.92], [-0.8, 0.6]];
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px * r, py * r) : ctx.moveTo(px * r, py * r)));
  ctx.closePath();
  const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 1.1);
  gr.addColorStop(0, '#f2dba8'); gr.addColorStop(0.6, '#c9a468'); gr.addColorStop(1, '#7a5a30');
  ctx.fillStyle = gr; ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.6)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,200,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.4); ctx.lineTo(r * 0.1, -r * 0.1); ctx.lineTo(r * 0.5, r * 0.5); ctx.moveTo(r * 0.1, -r * 0.1); ctx.lineTo(r * 0.55, -r * 0.55); ctx.stroke();
  ctx.restore();
}

const COUNT_KEYS = [[0, '0'], [5.4, '10'], [6.5, '1.000'], [7.7, '100.000'], [8.9, '10.000.000']];

function beatSmall(g, t, T, S) {
  const ctx = g.ctx;
  backdrop(g, T, {
    seed: 'x1s2b2', c0: '#041418', c1: '#082a34', stars: 120, starA: 0.4,
    neb: [{ seed: 'x1s2b2-n', colors: ['#031014', '#0a3a4a', '#2a8aa8', '#9ae0e8'], a: 0.3, density: 0.58, spin: 0.003, x: 900, y: 500 }],
  });
  ruler(g, win(g, t, 0.3, 0.8), t);
  // sentence 2 (2.4 s): the 1 mm gap
  const gx0 = RULER.x0 + 8 * RULER.mm, gx1 = gx0 + RULER.mm;
  const br = win(g, t, 2.6, 0.8);
  if (br > 0) {
    ctx.save();
    ctx.globalAlpha = br; ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(gx0, RULER.y - 38, RULER.mm, 90);
    ctx.strokeStyle = '#ff6a4a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(gx0, RULER.y + 78); ctx.lineTo(gx1, RULER.y + 78); ctx.moveTo(gx0, RULER.y + 66); ctx.lineTo(gx0, RULER.y + 90); ctx.moveTo(gx1, RULER.y + 66); ctx.lineTo(gx1, RULER.y + 90); ctx.stroke();
    ctx.restore();
    chip(g, '1 mm', (gx0 + gx1) / 2, RULER.y + 128, { alpha: br, border: '#ff8a6a', size: 36 });
  }
  // magnified strip of atoms
  const ms = win(g, t, 3.4, 0.9);
  const strip = { x: 200, y: 640, w: 900, h: 110 };
  if (ms > 0) {
    ctx.save();
    ctx.globalAlpha = ms * 0.9;
    ctx.strokeStyle = '#ffcf8a'; ctx.lineWidth = 3; ctx.setLineDash([12, 9]); ctx.lineDashOffset = -T * 20;
    ctx.beginPath(); ctx.moveTo(gx0, RULER.y + 90); ctx.lineTo(strip.x, strip.y); ctx.moveTo(gx1, RULER.y + 90); ctx.lineTo(strip.x + strip.w, strip.y); ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = ms;
    ctx.fillStyle = 'rgba(8,24,32,0.8)'; rrect(ctx, strip.x - 10, strip.y, strip.w + 20, strip.h, 18); ctx.fill();
    ctx.strokeStyle = '#ffcf8a'; ctx.lineWidth = 3; ctx.setLineDash([]); ctx.stroke();
    ctx.restore();
    // atoms fill the strip from the left
    const n = 30, fill = g.p(g.stepped(t, 10), 4.6, 9.4, 'linear');
    for (let i = 0; i < n; i++) {
      if (i / n > fill) break;
      const ax = strip.x + 22 + i * ((strip.w - 44) / (n - 1)), ay = strip.y + strip.h / 2 + Math.sin(T * 3 + i) * 3;
      glowAt(g, ax, ay, 28, '#ffa060', 0.45);
      ctx.fillStyle = '#ffd0a0'; ctx.beginPath(); ctx.arc(ax, ay, 12, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ff8a3a'; ctx.beginPath(); ctx.arc(ax + 2, ay + 2, 5, 0, TAU); ctx.fill();
    }
    if (fill > 0.99) {
      g.text.label('···', strip.x + strip.w + 36, strip.y + strip.h / 2, { size: 54, color: '#ffe0b0', alpha: ms });
    }
  }
  // ticker (sentence 3, 5.4 s)
  const ta = win(g, t, 5.2, 0.7);
  if (ta > 0) {
    const ts = g.stepped(t, 10);
    let txt = '0';
    for (const [k, v] of COUNT_KEYS) if (ts >= k) txt = v;
    chip(g, txt, 650, 570, { alpha: ta, size: 74, border: '#ffcf8a', color: '#fff2d8' });
    g.text.label('nguyên tử xếp hàng ≈ 1 mm', 650, 800, { size: 38, color: '#ffe0b0', alpha: ta });
    for (let i = 1; i < COUNT_KEYS.length; i++) pop(g, 650, 570, t - COUNT_KEYS[i][0], '#ffe9a8', 54);
  }
  // sentence 4 (10 s): the ant and the sand grain are mountains next to a dot
  const sa = win(g, t, 10.0, 1.0);
  if (sa > 0) {
    contact(g, 1560, 800, 260, 0.5 * sa);
    sandGrain(g, 1430, 450, 125, sa);
    ant(g, 1690, 700, 1.0, T, sa);
    chip(g, 'hạt cát', 1430, 600, { alpha: sa, border: '#e8c888', size: 32 });
    chip(g, 'con kiến', 1690, 800, { alpha: sa, border: '#c89a7a', size: 32 });
    // one tiny atom row beside them
    for (let i = 0; i < 4; i++) { ctx.fillStyle = `rgba(255,200,150,${sa})`; ctx.beginPath(); ctx.arc(1330 + i * 8, 790, 3, 0, TAU); ctx.fill(); }
    glowAt(g, 1346, 790, 30, '#ffa060', 0.7 * sa);
    arrow(g, 1346, 742, 1346, 778, { color: '#ffd08a', w: 4, head: 14, alpha: sa });
    chip(g, 'nguyên tử', 1346, 716, { alpha: sa, border: '#ffa060', size: 28 });
    chip(g, 'to như núi!', 1600, 270, { alpha: win(g, t, 11.0, 0.8, 14.3, 0.6), border: '#ffe08a', size: 44, icon: '⛰️' });
  }
  // sentence 5 (14.4 s): countless atoms inside one grain
  const cl = win(g, t, 14.5, 1.0);
  if (cl > 0) {
    for (const d of S.sand) {
      const x = 1430 + d.x * 110, y = 450 + d.y * 90;
      const tw = 0.5 + 0.5 * Math.sin(T * d.f + d.ph);
      glowAt(g, x, y, 16, '#ffd08a', 0.7 * cl * tw);
    }
    chip(g, 'vô kể nguyên tử!', 1430, 300, { alpha: cl, border: '#ffcf8a', size: 36, icon: '✨' });
  }
}

// ---------------------------------------------------------------------------------------
// b3 — a glass of water, an H2O molecule
// ---------------------------------------------------------------------------------------
const MOL = { x: 960, y: 500 };

function glassOfWater(g, x, y, T, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  const top = -180, bot = 180, wt = 130, wb = 100;
  // water
  const lvl = -110;
  ctx.beginPath();
  ctx.moveTo(-(wt - 8) + (lvl - top) * 0.1, lvl); ctx.lineTo((wt - 8) - (lvl - top) * 0.1, lvl); ctx.lineTo(wb - 6, bot - 8); ctx.lineTo(-wb + 6, bot - 8); ctx.closePath();
  const wg = ctx.createLinearGradient(0, lvl, 0, bot);
  wg.addColorStop(0, 'rgba(120,200,255,0.75)'); wg.addColorStop(1, 'rgba(40,120,220,0.85)');
  ctx.fillStyle = wg; ctx.fill();
  ctx.fillStyle = 'rgba(200,240,255,0.7)';
  ctx.beginPath(); ctx.ellipse(0, lvl, wt - 18, 16, 0, 0, TAU); ctx.fill();
  // glass body
  ctx.strokeStyle = 'rgba(225,240,255,0.9)'; ctx.lineWidth = 6; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-wt, top); ctx.lineTo(-wb, bot); ctx.lineTo(wb, bot); ctx.lineTo(wt, top); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, top, wt, 18, 0, 0, TAU); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-wt + 22, top + 20, 10, 250);
  // bubbles
  for (let i = 0; i < 7; i++) {
    const ph = ((T * 0.25 + i * 0.141) % 1), bx = -60 + ((i * 47) % 120) + Math.sin(T * 2 + i) * 5, by = bot - 30 - ph * (bot - lvl - 40);
    ctx.strokeStyle = `rgba(230,248,255,${0.8 * (1 - ph)})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(bx, by, 5 + (i % 3) * 3, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

function molecule(g, S, T, t, k, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const st = g.stepped(T, 10);
  const rot = 0.07 * Math.sin(st * 1.3);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(MOL.x, MOL.y); ctx.rotate(rot); ctx.scale(k, k);
  const O = { x: 0, y: 0, r: 135 };
  const Hs = [{ x: -230, y: 175, r: 80 }, { x: 230, y: 175, r: 80 }];
  glowAt(g, 0, 90, 520, '#58b0ff', 0.2);
  // bonds
  ctx.lineCap = 'round';
  for (const h of Hs) {
    ctx.strokeStyle = 'rgba(190,220,255,0.55)'; ctx.lineWidth = 46;
    ctx.beginPath(); ctx.moveTo(O.x, O.y); ctx.lineTo(h.x, h.y); ctx.stroke();
  }
  // oxygen
  const og = ctx.createRadialGradient(-O.r * 0.35, -O.r * 0.4, O.r * 0.1, 0, 0, O.r);
  og.addColorStop(0, '#ff9a8a'); og.addColorStop(0.6, '#e03a3a'); og.addColorStop(1, '#8a1a24');
  ctx.fillStyle = og; ctx.beginPath(); ctx.arc(0, 0, O.r, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-O.r * 0.35, -O.r * 0.42, O.r * 0.2, O.r * 0.12, -0.5, 0, TAU); ctx.fill();
  for (const h of Hs) {
    const hg = ctx.createRadialGradient(h.x - h.r * 0.3, h.y - h.r * 0.35, h.r * 0.1, h.x, h.y, h.r);
    hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.6, '#cfe0ff'); hg.addColorStop(1, '#7a98d8');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.fill();
  }
  // nuclei: tiny dots in the middle of each hydrogen glow gold
  const gold = win(g, t, 11.8, 0.9);
  for (const h of Hs) {
    glowAt(g, h.x, h.y, 140 * gold + 30, '#ffd04a', 0.9 * gold);
    ctx.fillStyle = gold > 0.5 ? '#ffc820' : '#9ab0d8'; ctx.beginPath(); ctx.arc(h.x, h.y, 16, 0, TAU); ctx.fill();
  }
  ctx.restore();
  void S;
}

function beatWater(g, t, T, S) {
  const ctx = g.ctx;
  backdrop(g, T, {
    seed: 'x1s2b3', c0: '#030a1c', c1: '#0a1a3c', stars: 160, starA: 0.5,
    neb: [{ seed: 'x1s2b3-n', colors: ['#030816', '#0a2a6a', '#2a7ad8', '#9ae0ff'], a: 0.38, density: 0.58, spin: 0.004, x: 960, y: 500 }],
  });
  // zoom from the glass into the molecule (sentence 2: 2.1 – 9 s)
  const zi = g.p(t, 2.2, 6.0, 'inOutCubic');
  const gl = 1 - g.p(t, 4.2, 6.0, 'inOutCubic');
  if (gl > 0) {
    ctx.save();
    ctx.translate(960, 560); ctx.scale(1 + zi * 9, 1 + zi * 9); ctx.translate(-960, -560 - 30 * zi);
    glassOfWater(g, 960, 560, T, gl);
    ctx.restore();
    g.text.label('ly nước', 960, 800, { size: 44, color: '#d8eeff', alpha: gl * win(g, t, 0.5, 0.7), box: true });
  }
  const mk = g.p(t, 4.6, 6.8, 'outCubic');
  molecule(g, S, T, t, 0.25 + 0.75 * mk, g.p(t, 4.6, 6.0));
  // labels
  g.text.label('oxy', 960, 330, { size: 52, color: '#ffc0b8', alpha: win(g, t, 6.9, 0.7), box: true });
  g.text.label('hydro', 730, 760, { size: 52, color: '#dfeaff', alpha: win(g, t, 8.3, 0.7), box: true });
  g.text.label('hydro', 1190, 760, { size: 52, color: '#dfeaff', alpha: win(g, t, 8.3, 0.7), box: true });
  g.text.label('phân tử nước: H₂O', 960, 160, { size: 54, color: '#fff2d8', alpha: win(g, t, 5.8, 0.8) });
  chip(g, 'Em có biết không?', 1500, 330, { alpha: win(g, t, 10.1, 0.6, 12.0, 0.6), border: '#ffe08a', size: 40, icon: '💡' });
  const gd = win(g, t, 11.8, 0.8);
  chip(g, 'có từ thời Vụ Nổ Lớn!', 1480, 330, { alpha: gd, border: '#ffd04a', size: 42, icon: '✨' });
  dashed(g, 1300, 350, 1200, 640, { alpha: gd * 0.8, color: '#ffd04a', t: T, w: 3 });
  // pie chip (sentence 5: 15.6 s)
  const pa = win(g, t, 15.7, 0.9);
  pie(g, 1540, 640, 120, 0.75, '#ffd04a', '#5a7ae0', pa, { title: '3/4 chất thường là hydro', s1: 'hydro', s2: 'chất khác', size: 30 });
  void ctx;
}

// ---------------------------------------------------------------------------------------
export default {
  id: 'c01s02x1',
  images: {},
  ambient: { name: 'hum', vol: 0.08 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào chiếc nguyên tử lớn!', hotspot: { x: 960, y: 540 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.4 } }, { at: 3.1, name: 'whoosh', opts: { vol: 0.4, pitch: 0.9 } }, { at: 3.4, name: 'hum', opts: { dur: 6, vol: 0.25, pitch: 0.7 } }, { at: 7.0, name: 'whoosh', opts: { vol: 0.3, pitch: 0.8 } }, { at: 11.2, name: 'whoosh', opts: { vol: 0.35, pitch: 0.7 } }, { at: 15.8, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào vạch 1 mm!', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.3 } }, ...COUNT_KEYS.slice(1).map(([at]) => ({ at, name: 'pop', opts: { vol: 0.4, pitch: 0.9 + at * 0.03 } })), { at: 10.2, name: 'whoosh', opts: { vol: 0.35 } }, { at: 14.6, name: 'sparkle', opts: { vol: 0.35 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào ly nước!', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 0.3, name: 'splash', opts: { vol: 0.3 } }, { at: 2.4, name: 'whoosh', opts: { vol: 0.5, pitch: 0.7 } }, { at: 6.1, name: 'pop', opts: { vol: 0.35 } }, { at: 11.9, name: 'chime', opts: { vol: 0.5 } }, { at: 15.8, name: 'sparkle', opts: { vol: 0.35 } }] },
  ],
  init(S, g) {
    const r = g.rng('c01s02x1');
    S.crowd = Array.from({ length: 520 }, () => {
      const band = Math.floor(r() * 3);
      const a = r() * TAU, k = 0.35 + 0.65 * r();
      return { a, rx: STAND.rx + 10 + band * 44 + k * 30, ry: STAND.ry + 4 + band * 30 + k * 24, r: 2 + r() * 2.4, f: 1 + r() * 3, ph: r() * TAU,
        col: ['#ffd27a', '#ff8a8a', '#a8c8ff', '#ffffff', '#9affc0'][Math.floor(r() * 5)] };
    });
    S.haze = Array.from({ length: 56 }, () => ({ a0: r() * TAU, sp: (0.25 + r() * 0.5) * (r() < 0.5 ? -1 : 1), f: 2 + r() * 5, ph: r() * TAU, rj: 0.02 + r() * 0.06, s: r() }));
    S.sand = Array.from({ length: 36 }, () => { const a = r() * TAU, d = Math.sqrt(r()) * 0.85; return { x: Math.cos(a) * d, y: Math.sin(a) * d, f: 2 + r() * 4, ph: r() * TAU }; });
  },
  render(g, b, t, S) {
    const T = g.time;
    const tt = b < 0 ? 0 : t;
    if (b <= 0) beatStadium(g, tt, T, S);
    else if (b === 1) {
      const d = g.drift(T, 'x4', 0.012);
      g.camera({ x: d.x, y: d.y, zoom: d.zoom }, () => beatSmall(g, tt, T, S));
    } else {
      const d = g.drift(T, 'x5', 0.012);
      g.camera({ x: d.x, y: d.y, zoom: d.zoom }, () => beatWater(g, tt, T, S));
    }
    if (b <= 0) plate(g, b, t, 'Bên trong nguyên tử', 'Gần như trống rỗng', 6);
    else if (b === 1) plate(g, b, t, 'Nhỏ cỡ nào?', '10 triệu nguyên tử ≈ 1 mm', 5);
    else plate(g, b, t, 'Giọt nước', 'Phân tử nước H₂O', 5);
  },
};
