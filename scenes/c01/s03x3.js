/**
 * scenes/c01/s03x3.js — explore c01s03x3 "Kính James Webb đi săn sao đầu tiên" (parent: c01s03).
 *
 * Role:      b1 a rocket lifts off on 25/12/2021, the telescope unfolds like origami: a 5-layer sunshield
 *            (about a tennis court), then 18 gold hexagon mirrors open into a 6,5 m honeycomb; the real
 *            c01/jwst image takes over for the final pose · b2 (REVEAL beat, cover 'fog') under the fog a
 *            Webb deep-field photo (c01/webb_deep_field): infrared light our eyes cannot see, looking far =
 *            looking back in time; one faint orange smudge gets a ring "ánh sáng đã bay hơn 13 tỷ năm" ·
 *            b3 Webb parked ~1,5 triệu km away (≈ 4 × the Moon's distance) behind its shield, icy blue and
 *            colder than −220 °C; a big "?" over the dark: the first stars are still being searched for.
 * Inputs:    scene contract (spec §3.1); images c01/jwst (NASA render, cut-out) and c01/webb_deep_field
 *            (NASA/ESA/CSA/STScI, SMACS 0723). Event times follow the narration of content/explore/c01.json
 *            (mp3 19.9 / 19.2 / 20.4 s). b2 animation starts only after the wipe (reveal contract); the
 *            frame at t = 0 of b2 already shows the photo.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; NEVER says Webb has photographed the first stars (they are still being
 *            searched for); distances/temperatures are "khoảng"; the Earth–Moon–Webb bar is schematic.
 * Failure:   missing images -> engine placeholders; `smoke --check c01s03x3` must PASS without warnings.
 */
import { TAU, rgba, glowAt, backdrop, chip, panel, plate, rrect, win, stepP, dashed, arrow, pop, earthDot, child, drawPhoto, ring, contact } from './_explore_wp1.js';

const DUR = [12, 12, 12];

// ---- b1: launch + unfolding ------------------------------------------------------------------
function rocket(g, x, y, T, thrust) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y);
  // boosters
  for (const sx of [-1, 1]) {
    const bg = ctx.createLinearGradient(sx * 40 - 14, 0, sx * 40 + 14, 0);
    bg.addColorStop(0, '#d8dce8'); bg.addColorStop(1, '#8a90a4');
    ctx.fillStyle = bg;
    rrect(ctx, sx * 40 - 14, -170, 28, 190, 8); ctx.fill();
    ctx.fillStyle = '#c8402e';
    ctx.beginPath(); ctx.moveTo(sx * 40 - 14, -170); ctx.quadraticCurveTo(sx * 40, -214, sx * 40 + 14, -170); ctx.closePath(); ctx.fill();
  }
  // core + fairing
  const cg = ctx.createLinearGradient(-30, 0, 30, 0);
  cg.addColorStop(0, '#f4f6fc'); cg.addColorStop(0.5, '#ffffff'); cg.addColorStop(1, '#a8aec4');
  ctx.fillStyle = cg;
  rrect(ctx, -30, -260, 60, 280, 10); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-30, -250); ctx.quadraticCurveTo(-30, -360, 0, -420); ctx.quadraticCurveTo(30, -360, 30, -250); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a4aa8'; ctx.fillRect(-30, -150, 60, 10);
  ctx.fillStyle = '#1a1a22'; ctx.fillRect(-30, -120, 60, 6);
  ctx.restore();
  // flames
  const f = g.stepped(T, 16);
  for (const [fx, w, h] of [[x - 40, 30, 190], [x, 46, 260], [x + 40, 30, 190]]) {
    const hh = h * thrust * (0.85 + 0.15 * Math.sin(f * 90 + fx));
    if (hh <= 2) continue;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fg = ctx.createLinearGradient(0, y + 20, 0, y + 20 + hh);
    fg.addColorStop(0, 'rgba(255,250,220,0.95)'); fg.addColorStop(0.35, 'rgba(255,170,60,0.8)'); fg.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(fx - w / 2, y + 20); ctx.quadraticCurveTo(fx, y + 20 + hh * 1.1, fx + w / 2, y + 20); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  glowAt(g, x, y + 40, 260 * thrust + 10, '#ffb060', 0.6 * thrust);
}

function beatLaunch(g, t, T) {
  const ctx = g.ctx;
  const lift = g.p(t, 1.8, 6.8, 'inCubic');
  const sky = g.p(t, 3.4, 7.2, 'inOutSine');
  // dawn sky fading to black space
  const sg = ctx.createLinearGradient(0, 0, 0, 1080);
  sg.addColorStop(0, g.mix('#2a3a7a', '#01020a', sky));
  sg.addColorStop(0.7, g.mix('#e08a5a', '#03040e', sky));
  sg.addColorStop(1, g.mix('#ffd098', '#06081a', sky));
  ctx.fillStyle = sg; ctx.fillRect(-200, -200, 2320, 1500);
  g.fx.starfield({ seed: 'x3b1-stars', count: 240, t: T, alpha: 0.2 + 0.8 * sky, twinkle: 0.6, drift: { x: -3, y: 4 } });
  // ground + pad scroll downward as the rocket climbs
  const sc = 1560 * lift;
  ctx.save();
  ctx.translate(0, sc);
  const gg = ctx.createLinearGradient(0, 820, 0, 1400);
  gg.addColorStop(0, '#16221a'); gg.addColorStop(1, '#05080a');
  ctx.fillStyle = gg; ctx.fillRect(-200, 820, 2320, 800);
  ctx.fillStyle = '#2a2e38'; ctx.fillRect(520, 800, 360, 30);
  // gantry tower with lights
  ctx.strokeStyle = '#3a3e4a'; ctx.lineWidth = 6;
  ctx.strokeRect(330, 380, 90, 440);
  for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(330, 380 + i * 44); ctx.lineTo(420, 380 + i * 44 + 44); ctx.stroke(); }
  for (let i = 0; i < 4; i++) { glowAt(g, 420, 420 + i * 120, 24, '#ffcf70', 0.6 + 0.3 * Math.sin(T * 3 + i)); }
  // palm-ish silhouettes for a tropical feel
  ctx.fillStyle = '#05080a';
  [[1180, 820, 130], [1300, 820, 190], [1450, 820, 150]].forEach(([x, y, h]) => { ctx.fillRect(x - 5, y - h, 10, h); ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.55; ctx.moveTo(x, y - h); ctx.quadraticCurveTo(x + Math.cos(a) * 60, y - h + Math.sin(a) * 40 - 10, x + Math.cos(a) * 110, y - h + Math.sin(a) * 90 + 26); ctx.lineTo(x + Math.cos(a) * 60, y - h + Math.sin(a) * 40 + 4); ctx.closePath(); } ctx.fill(); });
  // launch smoke on the pad
  const sm = g.p(t, 1.6, 3.0) * (1 - g.p(t, 5.2, 7));
  for (let i = 0; i < 14; i++) {
    const k = ((T * 0.4 + i / 14) % 1);
    const px = 700 + (i % 2 ? 1 : -1) * (80 + 220 * k), py = 800 - 20 * k - (i % 3) * 8;
    glowAt(g, px, py, 70 + 90 * k, '#e8e0d4', 0.35 * sm * (1 - k));
  }
  ctx.restore();
  // rocket
  const ry = 760 - 1700 * lift;
  const thrust = g.p(t, 1.4, 2.2) * (1 - g.p(t, 6.8, 7.4));
  if (ry > -450) rocket(g, 700, ry, T, thrust);
  // little camera shake at lift-off
  chip(g, '25/12/2021 — đúng dịp Giáng Sinh!', 960, 140, { alpha: win(g, t, 0.4, 0.9, 7.6, 0.8), border: '#ff7a5a', size: 42, icon: '🎄' });
  void ctx;
}

// 18 mirror hexagons: inner ring of 6 + outer ring of 12 (pointy-top axial coordinates)
const HEXQ = (() => {
  const inner = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const outer = [[2, 0], [2, -1], [2, -2], [1, -2], [0, -2], [-1, -1], [-2, 0], [-2, 1], [-2, 2], [-1, 2], [0, 2], [1, 1]];
  const R = 50;
  const to = ([q, r]) => ({ x: R * Math.sqrt(3) * (q + r / 2), y: R * 1.5 * r });
  const all = [...inner, ...outer].map(to);
  return all.map((p, i) => ({ ...p, a: Math.atan2(p.y, p.x), i })).sort((a, b) => a.a - b.a);
})();

function hexPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  ctx.closePath();
}

function drawShield(g, cx, cy, T, t) {
  const ctx = g.ctx;
  for (let i = 0; i < 5; i++) {
    const k = g.p(g.stepped(t, 10), 11.1 + i * 0.35, 12.4 + i * 0.35, 'outCubic');
    const hw = 90 + 300 * k, hh = 40 + 140 * k;
    ctx.save();
    ctx.translate(cx, cy + 150 - i * 11);
    ctx.beginPath(); ctx.moveTo(-hw, 0); ctx.lineTo(0, -hh); ctx.lineTo(hw, 0); ctx.lineTo(0, hh); ctx.closePath();
    const sg = ctx.createLinearGradient(-hw, -hh, hw, hh);
    sg.addColorStop(0, '#f2f0ff'); sg.addColorStop(0.5, '#b8b4e4'); sg.addColorStop(1, '#8a86c8');
    ctx.fillStyle = sg; ctx.fill();
    ctx.strokeStyle = 'rgba(40,36,90,0.6)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  void T;
}

function drawMirror(g, cx, cy, T, t) {
  const ctx = g.ctx;
  // struts first
  const sa = g.p(t, 14.4, 15.2);
  if (sa > 0) {
    ctx.strokeStyle = `rgba(30,34,70,${sa})`; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 160, cy + 150); ctx.lineTo(cx - 40, cy + 70); ctx.moveTo(cx + 160, cy + 150); ctx.lineTo(cx + 40, cy + 70); ctx.stroke();
  }
  HEXQ.forEach((h, n) => {
    const k = g.p(g.stepped(t, 10), 15.0 + n * 0.14, 15.5 + n * 0.14, 'outBack');
    if (k <= 0) return;
    const gr = ctx.createLinearGradient(cx + h.x - 40, cy + h.y - 40, cx + h.x + 40, cy + h.y + 40);
    gr.addColorStop(0, '#fff0a0'); gr.addColorStop(0.5, '#e8b830'); gr.addColorStop(1, '#a87a10');
    ctx.fillStyle = gr;
    hexPath(ctx, cx + h.x, cy + h.y, 47 * k);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,6,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  });
  void T;
}

function beatUnfold(g, t, T) {
  const ctx = g.ctx;
  const launch = 1 - g.p(t, 7.2, 8.6, 'inOutSine');
  if (launch > 0.001) {
    ctx.save(); ctx.globalAlpha = launch;
    beatLaunch(g, Math.min(t, 8.4), T);
    ctx.restore();
  }
  const space = g.p(t, 7.2, 8.8);
  if (space > 0) {
    ctx.save(); ctx.globalAlpha = space;
    backdrop(g, T, {
      seed: 'x3b1sp', c0: '#01020a', c1: '#06081c', stars: 320,
      neb: [{ seed: 'x3b1-n', colors: ['#03030c', '#141a52', '#2a3a9a'], a: 0.45, density: 0.58, spin: 0.003, x: 900, y: 500 }],
    });
    ctx.restore();
    const cx = 960, cy = 470;
    const fin = g.p(t, 17.4, 18.6, 'inOutSine');
    ctx.save();
    ctx.globalAlpha = space * (1 - fin);
    // folded block first (8.8 - 11)
    const fold = 1 - g.p(t, 10.4, 11.4);
    if (fold > 0) {
      ctx.save(); ctx.globalAlpha *= fold;
      const fg = ctx.createLinearGradient(cx - 60, 0, cx + 60, 0);
      fg.addColorStop(0, '#c8a030'); fg.addColorStop(1, '#8a6a14');
      ctx.fillStyle = fg; rrect(ctx, cx - 62, cy - 120, 124, 240, 12); ctx.fill();
      ctx.fillStyle = '#c8c4e8'; ctx.fillRect(cx - 62, cy + 110, 124, 24);
      ctx.restore();
    }
    drawShield(g, cx, cy, T, t);
    // tennis court for scale
    const tc = win(g, t, 11.6, 0.8, 14.8, 0.8);
    if (tc > 0) {
      ctx.save(); ctx.globalAlpha = tc * 0.8;
      ctx.strokeStyle = '#7aff9a'; ctx.lineWidth = 4; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -T * 16;
      ctx.strokeRect(cx - 395, cy + 150 - 150, 790, 300);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + 300); ctx.stroke();
      ctx.restore();
      chip(g, 'to bằng sân quần vợt', cx, cy + 340, { alpha: tc, border: '#7aff9a', size: 40, icon: '🎾' });
    }
    drawMirror(g, cx, cy - 20, T, t);
    ctx.restore();
    // final pose: the real picture
    if (fin > 0) {
      const im = g.img('jwst'), m = g.meta('jwst');
      const h = 700, w = h * (m.w / m.h);
      ctx.save();
      ctx.globalAlpha = fin * space;
      glowAt(g, cx, cy, 520, '#9fb4ff', 0.2 * fin);
      ctx.drawImage(im, cx - w / 2, cy - h / 2 - 10 + 4 * Math.sin(T * 0.8), w, h);
      ctx.restore();
    }
    const mc = win(g, t, 15.4, 0.8);
    chip(g, '18 mảnh gương mạ vàng', cx + 330, 200, { alpha: mc, border: '#e8b830', size: 38, icon: '🪞' });
    const dm = win(g, t, 17.0, 0.8);
    if (dm > 0) {
      dashed(g, cx - 235, 790, cx + 235, 790, { alpha: dm, color: '#ffe08a', t: T, w: 4 });
      chip(g, 'rộng 6,5 mét', cx, 790, { alpha: dm, border: '#ffe08a', size: 40, icon: '↔️' });
    }
    chip(g, 'mở ra như tờ giấy gấp', 400, 180, { alpha: win(g, t, 8.9, 0.8, 11.0, 0.8), border: '#9fb4ff', size: 38, icon: '📄' });
  }
  void rgba; void panel; void stepP; void arrow; void pop; void earthDot; void child; void drawPhoto; void ring; void contact;
}

// ---- b2: deep field under the fog ------------------------------------------------------------------
const TARGET = { u: 1380 / 1920, v: 1110 / 1959 };

function beatDeep(g, t, T) {
  const ctx = g.ctx;
  const zk = g.p(t, 11.0, 19.0, 'inOutSine');
  const im = g.img('deep');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1920, 1080);
  const info = drawPhoto(g, im, { u: 0.5 + (TARGET.u - 0.5) * zk * 0.75, v: 0.531 + (TARGET.v - 0.531) * zk, zoom: 1 + 0.55 * zk });
  // gentle twinkle of the bright foreground stars
  glowAt(g, info.dx + 820 * info.sc, info.dy + 740 * info.sc, 120 + 12 * Math.sin(T * 2), '#cfd8ff', 0.25);
  const tx = info.dx + 1380 * info.sc, ty = info.dy + 1110 * info.sc;
  // sentence 2 (3.8 s): infrared strip
  const ir = win(g, t, 3.8, 0.9);
  if (ir > 0) {
    panel(g, 1170, 110, 700, 250, { alpha: ir * 0.92, border: '#ff7a5a' });
    ctx.save();
    ctx.globalAlpha = ir;
    const rg = ctx.createLinearGradient(1210, 0, 1830, 0);
    ['#9a3aff', '#2a6aff', '#3aff6a', '#ffe82a', '#ff9a2a', '#ff2a2a'].forEach((c, i) => rg.addColorStop(i / 5 * 0.62, c));
    rg.addColorStop(0.62, '#ff2a2a'); rg.addColorStop(0.64, 'rgba(120,10,10,0.9)'); rg.addColorStop(1, 'rgba(60,0,0,0.9)');
    ctx.fillStyle = rg; rrect(ctx, 1210, 205, 620, 56, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.0)';
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(1210, 280); ctx.lineTo(1210, 296); ctx.lineTo(1210 + 620 * 0.62, 296); ctx.lineTo(1210 + 620 * 0.62, 280); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1210 + 620 * 0.66, 280); ctx.lineTo(1210 + 620 * 0.66, 296); ctx.lineTo(1830, 296); ctx.lineTo(1830, 280); ctx.stroke();
    ctx.restore();
    g.text.label('mắt ta thấy', 1210 + 620 * 0.31, 322, { size: 30, color: '#e8f0ff', alpha: ir });
    g.text.label('hồng ngoại', 1210 + 620 * 0.83, 322, { size: 30, color: '#ff9a8a', alpha: ir });
    g.text.label('Webb nhìn bằng ánh sáng hồng ngoại', 1520, 160, { size: 34, color: '#fff2d8', alpha: ir });
  }
  chip(g, 'Em có biết không?', 960, 130, { alpha: win(g, t, 10.1, 0.6, 11.5, 0.5), border: '#ffe08a', size: 40, icon: '💡' });
  // sentence 4 (11.4 s): looking far = looking back in time
  const bk = win(g, t, 11.5, 0.9);
  if (bk > 0) {
    chip(g, 'nhìn càng xa = nhìn về quá khứ xưa hơn', 700, 840, { alpha: bk, border: '#ffcf8a', size: 38, icon: '⏪' });
  }
  // sentence 5 (14.7 s): the smudge
  const rn = win(g, t, 14.7, 0.9);
  if (rn > 0) {
    ring(g, tx, ty, 78 + 8 * Math.sin(T * 3), { color: '#ffe08a', alpha: rn, t: T, w: 4, dash: [12, 9] });
    glowAt(g, tx, ty, 90, '#ff8a4a', 0.3 * rn);
    chip(g, 'ánh sáng đã bay hơn 13 tỷ năm!', tx - 160, ty + 150, { alpha: rn, border: '#ffe08a', size: 38, icon: '🕰️' });
    dashed(g, tx - 70, ty + 118, tx - 20, ty + 82, { alpha: rn, color: '#ffe08a', t: T });
  }
}

// ---- b3: parked far away ----------------------------------------------------------------------------
const EARTH_P = { x: 170, y: 560 };
const UNIT = 270;           // px per Earth-Moon distance (schematic)

function beatParked(g, t, T) {
  const ctx = g.ctx;
  backdrop(g, T, {
    seed: 'x3b3', c0: '#01020a', c1: '#05071a', stars: 360,
    neb: [{ seed: 'x3b3-n', colors: ['#03030c', '#0a1a4a', '#2a4aa8', '#6ab0ff'], a: 0.45, density: 0.6, spin: 0.003, x: 1500, y: 450 }],
  });
  // Earth and the Moon, then Webb 4 units away
  earthDot(g, EARTH_P.x, EARTH_P.y, 78, { alpha: win(g, t, 0.2, 0.8) });
  g.text.label('Trái Đất', EARTH_P.x, EARTH_P.y + 120, { size: 30, color: '#9fd8ff', alpha: win(g, t, 0.4, 0.8) });
  const mx = EARTH_P.x + UNIT, wx = EARTH_P.x + UNIT * 4;
  const bar = g.p(t, 0.8, 4.6, 'inOutSine');
  ctx.save();
  ctx.globalAlpha = win(g, t, 0.6, 0.8);
  ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 4; ctx.setLineDash([12, 10]); ctx.lineDashOffset = -T * 14;
  ctx.beginPath(); ctx.moveTo(EARTH_P.x + 90, EARTH_P.y); ctx.lineTo(EARTH_P.x + 90 + (wx - EARTH_P.x - 90 - 200) * bar, EARTH_P.y); ctx.stroke();
  ctx.restore();
  // moon marker
  const ma = win(g, t, 1.2, 0.8);
  glowAt(g, mx, EARTH_P.y, 40, '#dfe4f0', 0.4 * ma);
  ctx.fillStyle = `rgba(222,226,236,${ma})`; ctx.beginPath(); ctx.arc(mx, EARTH_P.y, 20, 0, TAU); ctx.fill();
  g.text.label('Mặt Trăng', mx, EARTH_P.y + 52, { size: 28, color: '#dfe4f0', alpha: ma });
  // webb: the picture is rotated so the sunshield faces Earth/Sun (left) and the mirror looks into the dark
  const im = g.img('jwst'), m = g.meta('jwst');
  const wa = win(g, t, 3.2, 1.0);
  const h = 520, w = h * (m.w / m.h);
  const wy = 540 + 6 * Math.sin(T * 0.7);
  ctx.save();
  ctx.globalAlpha = wa;
  ctx.translate(wx, wy);
  ctx.rotate(Math.PI / 2);
  // icy glow on the dark side
  glowAt(g, 0, -150, 440, '#6ab8ff', 0.35 * g.p(t, 7.4, 9.0));
  ctx.drawImage(im, -w / 2, -h / 2, w, h);
  ctx.restore();
  chip(g, 'Kính James Webb', wx, 190, { alpha: wa, border: '#9fb4ff', size: 36, icon: '🔭' });
  // distance chips (sentence 1: 0.3 s)
  chip(g, 'khoảng 1,5 triệu km', 640, 690, { alpha: win(g, t, 2.6, 0.9), border: '#ffe08a', size: 44 });
  chip(g, '≈ 4 lần xa hơn Mặt Trăng', 640, 760, { alpha: win(g, t, 4.2, 0.9), border: '#ffe08a', size: 36 });
  // cold behind the shield (sentence 2: 7.4 s)
  const cd = win(g, t, 7.6, 0.9);
  if (cd > 0) {
    chip(g, 'lạnh hơn −220 °C', wx + 330, 760, { alpha: cd, border: '#6ab8ff', size: 42, icon: '🧊' });
    g.text.label('nấp sau tấm che nắng', wx - 330, 330, { size: 30, color: '#d8d4f8', alpha: cd, box: true, line: { x: wx - 160, y: wy - 20 } });
  }
  // the big question (sentence 3: 11.5 s)
  const q = win(g, t, 11.6, 0.9);
  if (q > 0) {
    g.text.label('?', 1730, 330 + 10 * Math.sin(T * 2.4), { size: 260, color: '#fff2c4', alpha: q * 0.95 });
    chip(g, 'những ngôi sao đầu tiên', 1690, 500, { alpha: win(g, t, 12.2, 0.8), border: '#ffe08a', size: 28, icon: '⭐' });
    chip(g, 'vẫn đang được tìm kiếm', 1690, 556, { alpha: win(g, t, 12.8, 0.8), border: '#ffe08a', size: 28 });
  }
  // scanning sparkles (sentence 4: 14.5 s)
  const sc = win(g, t, 14.5, 0.8);
  for (let i = 0; i < 9; i++) {
    const ph = ((T * 0.3 + i * 0.113) % 1);
    const x = wx + 260 + ph * 230 + Math.sin(i * 3.1) * 40, y = wy - 220 + Math.sin(i * 2.3) * 200 - ph * 40;
    glowAt(g, x, y, 22, '#fff2c4', 0.7 * sc * Math.sin(ph * Math.PI));
  }
  // a child looks up at the sky (sentence 5: 17.5 s)
  const ch = win(g, t, 16.8, 0.9);
  if (ch > 0) {
    child(g, 150, 880, 120, { t: T, alpha: ch, wave: true });
    chip(g, 'Biết đâu một ngày em sẽ góp tay tìm ra!', 640, 860, { alpha: win(g, t, 17.6, 0.9), border: '#9fe8ff', size: 36, icon: '🌟' });
  }
  void rgba; void panel; void stepP; void arrow; void pop; void ring; void contact; void drawPhoto;
}

// ---------------------------------------------------------------------------------------
export default {
  id: 'c01s03x3',
  images: { jwst: 'c01/jwst', deep: 'c01/webb_deep_field' },
  ambient: { name: 'hum', vol: 0.07 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào tên lửa!', hotspot: { x: 700, y: 600 },
      sfx: [{ at: 1.6, name: 'rumble', opts: { dur: 3, vol: 0.5 } }, { at: 2.0, name: 'boom', opts: { vol: 0.4 } }, { at: 5.0, name: 'whoosh', opts: { vol: 0.5 } }, { at: 11.2, name: 'whoosh', opts: { vol: 0.3, pitch: 1.3 } }, { at: 15.0, name: 'sparkle', opts: { vol: 0.45 } }, { at: 17.6, name: 'chime', opts: { vol: 0.4 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào chiếc kính vừa mở ra!', hotspot: { x: 960, y: 470 },
      reveal: { cover: 'fog', need: 0.6, hint: 'Lau kính cho sạch nào!' },
      sfx: [{ at: 1.0, name: 'chime', opts: { vol: 0.35 } }, { at: 1.2, name: 'hum', opts: { dur: 8, vol: 0.2, pitch: 1.5 } }, { at: 4.0, name: 'sparkle', opts: { vol: 0.3 } }, { at: 14.8, name: 'chime', opts: { vol: 0.4, pitch: 0.8 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào đốm sáng màu cam!', hotspot: { x: 1120, y: 540 },
      sfx: [{ at: 0.5, name: 'hum', opts: { dur: 7, vol: 0.25, pitch: 0.8 } }, { at: 7.8, name: 'sparkle', opts: { vol: 0.35 } }, { at: 11.8, name: 'chime', opts: { vol: 0.3, pitch: 0.7 } }, { at: 17.8, name: 'sparkle', opts: { vol: 0.4 } }] },
  ],
  render(g, b, t) {
    const T = g.time;
    const tt = b < 0 ? 0 : t;
    if (b <= 0) {
      g.camera({ x: g.W / 2, y: g.H / 2, zoom: 1 }, () => beatUnfold(g, tt, T));
    } else if (b === 1) {
      beatDeep(g, tt, T);
    } else {
      const d = g.drift(T, 'x10', 0.012);
      g.camera({ x: d.x, y: d.y, zoom: d.zoom }, () => beatParked(g, tt, T));
    }
    if (b <= 0) plate(g, b, t, 'Kính James Webb', 'Chiếc kính săn sao đầu tiên', 5);
    else if (b === 1) plate(g, b, t, 'Nhìn về quá khứ', 'Ảnh của kính James Webb', 5);
    else plate(g, b, t, 'Webb đậu ở đâu?', 'Rất xa Trái Đất', 5);
  },
};
