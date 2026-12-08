/**
 * scenes/c01/s05x3.js — explore "Em được làm từ những gì?" (c01s05x3), parent c01s05.
 *
 * Role:      scene module (spec §3.1). b1 a child silhouette fills from the feet up with coloured bands
 *            like a recipe jar (oxy 65 %, cacbon 18 %, hydro 10 %, nitơ 3 %, canxi 1,5 %, còn lại) while a
 *            legend grows beside it · b2 a blood vessel with tumbling red cells carrying iron ("4 g sắt =
 *            một chiếc đinh nhỏ"), then bones and teeth glow white next to a glass of milk (canxi) ·
 *            b3 the atoms leave the child as tagged sparks and fly to their birthplaces (Vụ Nổ Lớn, a big
 *            star, a supernova, two neutron stars merging) and come home: "già hơn cả Trái Đất".
 * Inputs:    render(g, b, t, S). No image assets (everything is code-drawn).
 *            Times follow the narration sentences (content/explore/c01.json + manifest durations).
 * Outputs:   draws one 1920x1080 frame on g.ctx.
 * Invariants: pure and deterministic (tables from g.rng in init; silhouette + fill baked via g.layer);
 *            t may exceed duration — loops idle; <= ~900 primitives per frame.
 * Failure:   none expected; `?check=c01s05x3` must pass with no warnings.
 */
import { backdrop, withDrift, blazingStar } from './_lib.js';
import { TAU, rgba, glowAt, win, chip, chip2, plate, deepSky, step } from './_explore_wp2.js';

const BANDS = [
  { id: 'O', name: 'Oxy', pct: 65, color: '#4fb0ff', t0: 5.0, t1: 7.0 },
  { id: 'C', name: 'Cacbon', pct: 18, color: '#b9c3d8', t0: 7.1, t1: 9.0 },
  { id: 'H', name: 'Hydro', pct: 10, color: '#ff7ab0', t0: 9.0, t1: 10.8 },
  { id: 'N', name: 'Nitơ', pct: 3, color: '#8a7bff', t0: 10.8, t1: 12.5 },
  { id: 'Ca', name: 'Canxi', pct: 1.5, color: '#f6f2e0', t0: 12.7, t1: 14.2 },
  { id: 'X', name: 'Chất khác', pct: 2.5, color: '#6fe0a0', t0: 14.4, t1: 16.0 },
];
const CH = { w: 400, h: 700, top: 12, bottom: 702 };        // silhouette layer geometry
const PLACE = { x: 520, base: 930, k: 1.1 };                 // b1 placement (feet at base)
const ORIGINS = [
  { id: 'H', x: 330, y: 330, dep: 3.8, label: 'Vụ Nổ Lớn', sub: '13,8 tỷ năm trước' },
  { id: 'CO', x: 800, y: 215, dep: 8.4, label: 'Ngôi sao lớn', sub: 'nấu ra cacbon, oxy' },
  { id: 'FeCa', x: 1270, y: 235, dep: 12.6, label: 'Siêu tân tinh', sub: 'sắt, canxi' },
  { id: 'Au', x: 1660, y: 400, dep: 15.6, label: 'Sao neutron va nhau', sub: 'vàng' },
];
const SPARKS = [
  { tag: 'H', col: '#ff7ab0', o: 0, n: 7 }, { tag: 'C', col: '#b9c3d8', o: 1, n: 5 }, { tag: 'O', col: '#4fb0ff', o: 1, n: 5 },
  { tag: 'Fe', col: '#ff7a4a', o: 2, n: 4 }, { tag: 'Ca', col: '#f6f2e0', o: 2, n: 4 }, { tag: 'Au', col: '#ffd24a', o: 3, n: 5 },
];

function build(S, g) {
  const r = g.rng('c01s05x3');
  S.cells = Array.from({ length: 34 }, (_, i) => ({ u: r(), v: 0.55 + r() * 0.5, lane: (r() - 0.5) * 2, rot: r() * TAU, sp: 0.6 + r() * 0.9, fe: i % 5 === 0, o2: i % 3 === 0 }));
  S.sp = [];
  SPARKS.forEach((q, qi) => {
    for (let i = 0; i < q.n; i++) {
      S.sp.push({ q: qi, i, sx: 80 + r() * 240, sy: 130 + r() * 520, a0: r() * TAU, rr: 24 + r() * 34, bend: (r() - 0.5) * 220, lag: i * 0.09 + r() * 0.1, sz: 4 + r() * 3 });
    }
  });
  S.bg = Array.from({ length: 30 }, () => ({ x: r() * 1920, y: r() * 1080 }));
}

function silhouette(c) {
  c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineCap = 'round';
  c.beginPath(); c.arc(200, 82, 62, 0, TAU); c.fill();
  const line = (x0, y0, x1, y1, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  line(200, 170, 200, 385, 118);
  line(150, 195, 78, 82, 40); line(250, 195, 322, 82, 40);
  c.beginPath(); c.arc(74, 70, 26, 0, TAU); c.fill(); c.beginPath(); c.arc(326, 70, 26, 0, TAU); c.fill();
  line(172, 390, 150, 650, 56); line(228, 390, 250, 650, 56);
  c.beginPath(); c.ellipse(134, 676, 38, 22, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(266, 676, 38, 22, 0, 0, TAU); c.fill();
}

/** The silhouette filled with all the bands at their final heights (revealed from the bottom up). */
function filledLayer(g) {
  return g.layer('c01s05x3:filled', CH.w, CH.h, (c) => {
    silhouette(c);
    c.globalCompositeOperation = 'source-atop';       // paint only where the silhouette is opaque, keep it elsewhere
    let y = CH.bottom;
    for (const b of BANDS) {
      const hh = (CH.bottom - CH.top) * (b.pct / 100);
      const gr = c.createLinearGradient(0, y - hh, 0, y);
      gr.addColorStop(0, b.color); gr.addColorStop(1, g.mix(b.color, '#000000', 0.25));
      c.fillStyle = gr;
      c.fillRect(0, y - hh, CH.w, hh + 1);
      y -= hh;
    }
  });
}
function outlineLayer(g) {
  return g.layer('c01s05x3:outline', CH.w, CH.h, (c) => {
    silhouette(c);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = 'rgba(160,190,255,0.20)'; c.fillRect(0, 0, CH.w, CH.h);
  });
}

function childAt(g, x, base, k, fill, alpha = 1) {
  const ctx = g.ctx;
  const w = CH.w * k, h = CH.h * k, x0 = x - w / 2, y0 = base - h;
  ctx.save();
  ctx.globalAlpha = alpha;
  glowAt(g, x, y0 + h * 0.5, h * 0.8, '#7fa8ff', 0.1 * alpha);
  ctx.drawImage(outlineLayer(g), x0, y0, w, h);
  if (fill > 0) {
    const yCut = y0 + h * (1 - fill);
    ctx.save();
    ctx.beginPath(); ctx.rect(x0 - 4, yCut, w + 8, h - (yCut - y0) + 4); ctx.clip();
    ctx.drawImage(filledLayer(g), x0, y0, w, h);
    ctx.restore();
    ctx.globalAlpha = alpha * 0.8;
    ctx.fillStyle = '#fff'; ctx.fillRect(x0 - 10, yCut - 1.5, w + 20, 3);        // the "liquid level"
  }
  ctx.restore();
  return { x0, y0, w, h };
}

function beat1(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  withDrift(g, T, 's5x3-a', 0.01, () => deepSky(g, T, { seed: 's5x3-sky', stars: 170, lit: 0.5, a: ['#03040c', '#1a1450', '#5a2a9a', '#c85a8a'], b: ['#020509', '#0a2a4a', '#1f6a8a'] }));
  // fill level over the sentences: each band rises while its sentence is spoken
  let level = 0;
  for (const b of BANDS) level += (b.pct / 100) * g.ease.inOutSine(g.p(step(g, t, 12), b.t0, b.t1, 'linear'));
  const a = g.p(t, 0.2, 1.2);
  const c = childAt(g, PLACE.x, PLACE.base, PLACE.k, level, a);
  // jar ticks on the left
  ctx.save();
  ctx.globalAlpha = a * 0.7; ctx.strokeStyle = '#cfe0ff'; ctx.lineWidth = 3; ctx.fillStyle = '#cfe0ff';
  ctx.font = '600 26px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (const p of [0, 25, 50, 75, 100]) {
    const yy = c.y0 + c.h * (1 - p / 100) * ((CH.bottom - CH.top) / CH.h) + (CH.top / CH.h) * c.h * (p === 100 ? 1 : 0.0);
    const y = c.y0 + (CH.top + (CH.bottom - CH.top) * (1 - p / 100)) * (c.h / CH.h);
    void yy;
    ctx.beginPath(); ctx.moveTo(c.x0 - 28, y); ctx.lineTo(c.x0 - 6, y); ctx.stroke();
    ctx.fillText(`${p}%`, c.x0 - 36, y);
  }
  ctx.restore();
  // legend
  BANDS.forEach((b, i) => {
    const ra = g.p(t, b.t0 - 0.2, b.t0 + 0.8);
    if (ra <= 0) return;
    const x = 1010, y = 250 + i * 100;
    const k = g.ease.outCubic(g.p(t, b.t0, b.t1, 'linear'));
    const wBar = Math.max(6, 560 * Math.sqrt(b.pct / 65) * 0.9 * k);
    ctx.save();
    ctx.globalAlpha = ra;
    ctx.fillStyle = 'rgba(8,12,28,0.7)'; ctx.strokeStyle = rgba(g, b.color, 0.8); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(x - 24, y - 38, 780, 76, 20); ctx.fill(); ctx.stroke();
    ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(x + 12, y, 16, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 36px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(b.name, x + 44, y + 1);
    ctx.fillStyle = rgba(g, b.color, 0.9);
    ctx.beginPath(); ctx.roundRect(x + 250, y - 14, wBar * 0.62, 28, 14); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'right';
    ctx.fillText(`${String(b.pct).replace('.', ',')}%`, x + 740, y + 1);
    ctx.restore();
  });
  g.text.label('Em được làm từ những gì?', 960, 120, { size: 52, color: '#eaf1ff', alpha: win(g, t, 0.8, 1.8, 4.6, 5.4), box: true });
  if (t < 1.8) plate(g, 'Em được làm từ gì?', 'công thức của cơ thể', g.p(t, 0.3, 1.0) * (1 - g.p(t, 1.4, 1.8)));
}

function bezier(p0, p1, p2, u) { const m = 1 - u; return m * m * p0 + 2 * m * u * p1 + u * u * p2; }

function bloodCell(g, x, y, s, rot, T, fe, o2) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot * 0.3);
  const sy = 0.38 + 0.62 * Math.abs(Math.cos(rot));
  ctx.scale(1, sy);
  const gr = ctx.createRadialGradient(0, 0, s * 0.1, 0, 0, s);
  gr.addColorStop(0, '#9a1a2e'); gr.addColorStop(0.35, '#c8283c'); gr.addColorStop(1, '#ee4a58');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(0, 0, s, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,170,170,0.55)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.93, 0, TAU); ctx.stroke();
  ctx.restore();
  void T; void fe; void o2;
}

function nail(g, x, y, len, rot, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.rotate(rot);
  glowAt(g, 0, 0, len * 0.9, '#ffb98a', 0.22);
  const gr = ctx.createLinearGradient(0, -8, 0, 8);
  gr.addColorStop(0, '#e6ebf3'); gr.addColorStop(0.5, '#9aa4b4'); gr.addColorStop(1, '#5c6575');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.moveTo(-len / 2 + 14, -8); ctx.lineTo(len / 2 - 26, -8); ctx.lineTo(len / 2, 0); ctx.lineTo(len / 2 - 26, 8); ctx.lineTo(-len / 2 + 14, 8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-len / 2 + 8, 0, 8, 26, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

function beat2(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  withDrift(g, T, 's5x3-b', 0.01, () => deepSky(g, T, { seed: 's5x3-sky', stars: 100, lit: 0.3, c0: '#10040a', c1: '#240a14', a: ['#100408', '#4a0a18', '#8a1a2a'], b: ['#0a0408', '#2a0a14'] }));
  const va = 1 - g.p(t, 11.6, 12.6);
  if (va > 0) {
    // the vessel: a wide soft-edged tube
    const P0 = { x: -120, y: 640 }, P1 = { x: 900, y: 120 }, P2 = { x: 2050, y: 560 };
    const at = (u, lane = 0) => {
      const x = bezier(P0.x, P1.x, P2.x, u), y = bezier(P0.y, P1.y, P2.y, u);
      const dx = 2 * (1 - u) * (P1.x - P0.x) + 2 * u * (P2.x - P1.x), dy = 2 * (1 - u) * (P1.y - P0.y) + 2 * u * (P2.y - P1.y);
      const l = Math.hypot(dx, dy) || 1;
      return { x: x - dy / l * lane, y: y + dx / l * lane };
    };
    ctx.save();
    ctx.globalAlpha = va;
    for (const [w, col] of [[330, '#5c1020'], [300, '#7a1426'], [262, '#3d0a14']]) {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(P0.x, P0.y); ctx.quadraticCurveTo(P1.x, P1.y, P2.x, P2.y); ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = va;
    for (const q of S.cells) {
      const u = (((q.u + T * 0.05 * q.sp) % 1) + 1) % 1;
      const p = at(u, q.lane * 92);
      bloodCell(g, p.x, p.y, 40 * q.v, q.rot + T * 1.1 * q.sp, T, q.fe, q.o2);
      const tagA = g.p(t, 5.2, 6.2);
      if (q.fe && tagA > 0) {
        ctx.save(); ctx.globalAlpha = va * tagA;
        glowAt(g, p.x, p.y - 4, 34, '#ff9a4a', 0.5);
        ctx.fillStyle = '#fff'; ctx.font = '700 28px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('Fe', p.x, p.y);
        ctx.restore();
      }
      if (q.o2 && !q.fe) {
        ctx.save(); ctx.globalAlpha = va * g.p(t, 1.2, 2.2);
        ctx.fillStyle = '#6fc8ff'; ctx.beginPath(); ctx.arc(p.x + 26, p.y - 24, 9, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
    g.text.label('Hạt tròn đỏ chở oxy đi khắp người', 960, 130, { size: 46, color: '#ffe9e0', alpha: va * win(g, t, 0.8, 1.8, 4.6, 5.4), box: true });
    g.text.label('Trong chúng có sắt (Fe)', 960, 130, { size: 46, color: '#ffd0a0', alpha: va * g.p(t, 5.2, 6.2), box: true });
    // the nail
    const na = g.p(t, 7.8, 9.0) * va;
    if (na > 0) {
      nail(g, 1450, 760, 330, -0.35, na);
      chip2(g, 'Người lớn có khoảng 4 gam sắt', 'đủ làm một chiếc đinh nhỏ!', 1380, 600, { size: 36, alpha: na, border: '#ffb070' });
    }
  }
  // 12.4: bones, teeth and a glass of milk
  const ba = g.p(t, 12.2, 13.4);
  if (ba > 0) {
    ctx.save();
    ctx.globalAlpha = ba;
    glowAt(g, 520, 500, 380, '#fff4d8', 0.22);
    ctx.translate(520, 480); ctx.rotate(-0.5);                                 // a bone
    ctx.fillStyle = '#f4ead2'; ctx.strokeStyle = '#d6c8a2'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-210, -22, 420, 44, 22); ctx.fill();
    for (const [bx, by] of [[-215, -26], [-215, 26], [215, -26], [215, 26]]) { ctx.beginPath(); ctx.arc(bx, by, 36, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = ba;
    ctx.translate(780, 640);                                                    // a tooth
    ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#d8d0c0'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-60, -60); ctx.quadraticCurveTo(-70, -110, -20, -100); ctx.quadraticCurveTo(0, -92, 20, -100); ctx.quadraticCurveTo(70, -110, 60, -60);
    ctx.quadraticCurveTo(58, 0, 38, 70); ctx.quadraticCurveTo(26, 90, 20, 40); ctx.quadraticCurveTo(0, 20, -20, 40); ctx.quadraticCurveTo(-26, 90, -38, 70); ctx.quadraticCurveTo(-58, 0, -60, -60);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    glowAt(g, 780, 600, 150, '#ffffff', 0.35 * ba * (0.7 + 0.3 * Math.sin(T * 3)));
    // glass of milk
    ctx.save();
    ctx.globalAlpha = ba;
    ctx.translate(1380, 700);
    ctx.fillStyle = 'rgba(210,230,255,0.28)'; ctx.strokeStyle = 'rgba(220,235,255,0.9)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-90, -230); ctx.lineTo(90, -230); ctx.lineTo(70, 100); ctx.quadraticCurveTo(0, 120, -70, 100); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fffdf6';
    ctx.beginPath(); ctx.moveTo(-84, -170 + 5 * Math.sin(T * 2)); ctx.quadraticCurveTo(0, -182 + 5 * Math.sin(T * 2 + 1), 84, -170); ctx.lineTo(68, 96); ctx.quadraticCurveTo(0, 114, -68, 96); ctx.closePath(); ctx.fill();
    ctx.restore();
    chip(g, 'Canxi (Ca)', 1380, 410, { size: 38, alpha: ba, border: '#f6f2e0', icon: '🥛' });
    chip2(g, 'Xương và răng trắng, cứng', 'nhờ canxi — như trong ly sữa', 960, 215, { size: 38, alpha: g.p(t, 12.6, 13.8), border: '#f6f2e0' });
  }
}

function origin(g, o, T, a, t) {
  if (a <= 0) return;
  const ctx = g.ctx;
  if (o.id === 'H') {
    const p = 1 + 0.08 * Math.sin(T * 3);
    glowAt(g, o.x, o.y, 200 * p, '#ffffff', 0.45 * a); glowAt(g, o.x, o.y, 90, '#fff4d0', 0.9 * a);
    g.fx.rays(o.x, o.y, { count: 14, length: 220, alpha: 0.18 * a, t: T * 0.2, color: '#fff2c8', spread: 0.05, seed: 3 });
  } else if (o.id === 'CO') {
    blazingStar(g, o.x, o.y, 22 * a, { color: '#9fd0ff', t: T, rays: 0.5 * a, flare: 0.6 * a, halo: a });
  } else if (o.id === 'FeCa') {
    const k = (T * 0.25) % 1;
    glowAt(g, o.x, o.y, 150, '#ff7a30', 0.35 * a);
    ctx.save(); ctx.globalAlpha = a * (1 - k) * 0.9; ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 7 * (1 - k) + 2;
    ctx.beginPath(); ctx.arc(o.x, o.y, 28 + 90 * k, 0, TAU); ctx.stroke(); ctx.restore();
    glowAt(g, o.x, o.y, 54, '#ffffff', 0.8 * a);
  } else {
    const ang = T * 3;
    glowAt(g, o.x, o.y, 130, '#8fb8ff', 0.28 * a);
    for (const s of [1, -1]) neutronBall(g, o.x + Math.cos(ang) * 40 * s, o.y + Math.sin(ang) * 40 * s, 13, a);
    const f = Math.max(0, Math.sin(T * 2.2));
    glowAt(g, o.x, o.y, 90 * f, '#ffffff', 0.5 * f * a);
  }
  void t;
}

function neutronBall(g, x, y, r, a) {
  glowAt(g, x, y, r * 2.8, '#7fb0ff', 0.5 * a);
  const ctx = g.ctx;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#eaf4ff'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
}

function beat3(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  withDrift(g, T, 's5x3-c', 0.008, () => deepSky(g, T, { seed: 's5x3-sky', stars: 190, lit: 0.55, a: ['#03040c', '#1a1450', '#5a2a9a', '#c85a8a'], b: ['#020509', '#0a2a4a', '#1f6a8a'] }));
  const home = g.p(t, 18.8, 20.6);
  const away = ORIGINS.map((o) => g.p(t, o.dep, o.dep + 1.6));
  const gone = away.reduce((s, v) => s + v, 0) / 4;
  const k = 0.78, cx = 960, base = 1010;
  const a = g.p(t, 0.2, 1.0);
  const body = childAt(g, cx, base, k, 1, a * (1 - 0.4 * gone * (1 - home)));
  // origins with their labels
  ORIGINS.forEach((o, i) => {
    const oa = g.p(t, o.dep - 0.2, o.dep + 1.0) * (1 - 0.5 * home);
    origin(g, o, T, oa, t);
    if (oa > 0) {
      const ly = o.id === 'H' ? o.y + 120 : o.y + 100;
      chip2(g, o.label, o.sub, o.x, ly, { size: 30, alpha: oa, border: '#ffd9a0' });
    }
  });
  // the sparks
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const stride = g.quality < 0.75 ? 2 : 1;
  S.sp.forEach((q, idx) => {
    if (idx % stride && q.i !== 0) return;
    const def = SPARKS[q.q], o = ORIGINS[def.o];
    const sx = body.x0 + (q.sx / CH.w) * body.w, sy = body.y0 + (q.sy / CH.h) * body.h;
    const orb = (tt) => ({ x: o.x + Math.cos(q.a0 + tt * 1.6) * q.rr, y: o.y + Math.sin(q.a0 + tt * 1.6) * q.rr * 0.8 });
    const fly = (u, from, to, bend) => ({ x: bezier(from.x, (from.x + to.x) / 2 + bend, to.x, u), y: bezier(from.y, Math.min(from.y, to.y) - 160, to.y, u) });
    const dep = o.dep + q.lag;
    const out = g.ease.inOutCubic(g.p(t, dep, dep + 1.5, 'linear'));
    const back = g.ease.inOutCubic(g.p(t, 18.8 + q.lag * 0.6, 20.3 + q.lag * 0.6, 'linear'));
    if (t < dep) return;
    let p;
    if (back > 0) p = fly(1 - back, { x: sx, y: sy }, orb(t), q.bend);
    else p = out < 1 ? fly(out, { x: sx, y: sy }, orb(t), q.bend) : orb(t);
    const al = back >= 1 ? 0 : 1;
    if (!al) return;
    glowAt(g, p.x, p.y, q.sz * 4, def.col, 0.8);
    ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.fillRect(p.x - q.sz * 0.45, p.y - q.sz * 0.45, q.sz * 0.9, q.sz * 0.9);
    if (q.i === 0 && out >= 0.2 && !(back > 0.5)) {                       // one tagged spark per element
      ctx.save(); ctx.globalCompositeOperation = 'source-over';
      ctx.font = '800 30px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,20,0.85)'; ctx.strokeText(def.tag, p.x, p.y - 26);
      ctx.fillStyle = def.col; ctx.fillText(def.tag, p.x, p.y - 26);
      ctx.restore();
    }
  });
  ctx.restore();
  g.text.label('Mỗi nguyên tử đều có quê hương', 960, 110, { size: 50, color: '#eaf1ff', alpha: win(g, t, 0.6, 1.6, 3.6, 4.4), box: true });
  g.text.label('Hydro sinh ra ngay sau Vụ Nổ Lớn', 960, 110, { size: 46, color: '#ffd0e4', alpha: win(g, t, 4.0, 4.8, 8.2, 9.0), box: true });
  if (home > 0) {
    glowAt(g, cx, body.y0 + body.h * 0.5, 320 * home * (1 - home * 0.5), '#fff2c8', 0.35 * (1 - home) + 0.12);
    chip(g, 'Gần như mọi nguyên tử trong em đều già hơn Trái Đất!', 960, 880 - 48, { size: 40, alpha: g.p(t, 19.0, 20.0), border: '#ffe9a0', icon: '✨' });
  }
  void backdrop; void rgba;
}

export default {
  id: 'c01s05x3',
  images: {},
  ambient: { name: 'hum', vol: 0.08 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 12, hint: 'Bấm để chui vào trong máu', hotspot: { x: 520, y: 640 },
      sfx: [{ at: 0.4, name: 'sparkle', opts: { vol: 0.3 } }, { at: 5.1, name: 'pop', opts: { vol: 0.35 } }, { at: 7.2, name: 'pop', opts: { vol: 0.3 } }, { at: 9.2, name: 'pop', opts: { vol: 0.3 } }, { at: 10.9, name: 'pop', opts: { vol: 0.3 } }, { at: 12.8, name: 'chime', opts: { vol: 0.35 } }] },
    { id: 'b2', duration: 11, hint: 'Bấm để xem quê hương của các nguyên tử', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 0.5, name: 'hum', opts: { dur: 4, vol: 0.25, pitch: 0.7 } }, { at: 7.8, name: 'chime', opts: { vol: 0.4 } }, { at: 12.4, name: 'sparkle', opts: { vol: 0.4 } }] },
    { id: 'b3', duration: 12, hint: 'Bấm để quay về', hotspot: { x: 960, y: 760 },
      sfx: [{ at: 3.8, name: 'whoosh', opts: { vol: 0.35 } }, { at: 4.8, name: 'boom', opts: { vol: 0.25 } }, { at: 8.5, name: 'whoosh', opts: { vol: 0.3 } }, { at: 12.7, name: 'whoosh', opts: { vol: 0.3 } }, { at: 15.7, name: 'whoosh', opts: { vol: 0.3 } }, { at: 18.9, name: 'sparkle', opts: { vol: 0.5 } }, { at: 20.2, name: 'chime', opts: { vol: 0.6 } }] },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    if (b < 0) { beat1(g, S, 0); plate(g, 'Em được làm từ gì?', 'công thức của cơ thể', g.p(t, 0.3, 1.2)); return; }
    if (b === 0) { beat1(g, S, t); return; }
    if (b === 1) { beat2(g, S, t); return; }
    beat3(g, S, t);
  },
};
