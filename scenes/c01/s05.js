/**
 * scenes/c01/s05.js — "Bụi sao làm nên chúng ta" (c01s05).
 *
 * Role:      scene module (spec §3.1). b1 inside a big star: onion shells (hydro->heli,
 *            heli->cacbon+oxy) · b2 the star swells into a red giant · b3 the iron core collapses
 *            -> SUPERNOVA (flash, shockwave, debris, shake) and the REAL Crab Nebula photo fades in
 *            · b4 star-dust streams (cacbon, oxy, sắt, vàng) + a neutron-star collision inset
 *            · b5 dust gathers into the Sun, Earth (real photo c01/earth) and a CHILD silhouette
 *            made of star-dust particles ("Em được làm từ bụi sao!").
 * Inputs:    render(g, b, t, S) per spec §3.1 (b = -1 intro; t may exceed duration — phases clamp,
 *            boiling/twinkle/sparkle loops keep running).
 * Outputs:   draws one 1920×1080 frame on g.ctx.
 * Invariants: pure/deterministic; all tables built in init (g.rng); the child's particle targets are
 *            sampled once from a code-drawn silhouette layer. The star sits at SC = (700, 540).
 * Failure:   none expected; `?check=c01s05` must pass with no warnings. Needs c01/crab_nebula, c01/earth.
 */
import { TAU, rgba, soft, glowAt, heatColor, backdrop, withDrift, arrow, blazingStar } from './_lib.js';

const SC = { x: 700, y: 540 };
const ERA = 'Hàng tỷ năm sau Vụ Nổ Lớn';
const T_SN = 3.4;

const SHELLS = [
  { f: 1.0, c0: '#ff9a4a', c1: '#c23a1c', name: 'hydro' },
  { f: 0.72, c0: '#ffe070', c1: '#e8962a', name: 'heli' },
  { f: 0.46, c0: '#9af2d6', c1: '#2fa88a', name: 'co' },
  { f: 0.22, c0: '#f0f4ff', c1: '#8a9ab8', name: 'fe' },
];
const ELEM = { C: '#b9c6e0', O: '#6ec8ff', Fe: '#ff7a4a', Au: '#ffd24a' };

function childLayer(g) {
  return g.layer('c01s05:child', 400, 700, (c) => {
    c.fillStyle = '#fff';
    c.strokeStyle = '#fff';
    c.lineCap = 'round';
    c.beginPath(); c.arc(200, 82, 62, 0, TAU); c.fill();                     // head
    const line = (x0, y0, x1, y1, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
    line(200, 170, 200, 385, 118);                                             // torso
    line(150, 195, 78, 82, 40);                                                // arms up (joy)
    line(250, 195, 322, 82, 40);
    c.beginPath(); c.arc(74, 70, 26, 0, TAU); c.fill();
    c.beginPath(); c.arc(326, 70, 26, 0, TAU); c.fill();
    line(172, 390, 150, 650, 56);                                              // legs
    line(228, 390, 250, 650, 56);
    c.beginPath(); c.ellipse(134, 676, 38, 22, 0, 0, TAU); c.fill();           // feet
    c.beginPath(); c.ellipse(266, 676, 38, 22, 0, 0, TAU); c.fill();
  });
}

/** Crab Nebula photo with a soft circular edge (no visible rectangle when added to the sky). */
function crabLayer(g) {
  return g.layer('c01s05:crab', 1024, 1024, (c) => {
    c.drawImage(g.img('crab'), 0, 0, 1024, 1024);
    c.globalCompositeOperation = 'destination-in';
    const gr = c.createRadialGradient(512, 512, 0, 512, 512, 512);
    gr.addColorStop(0, 'rgba(0,0,0,1)');
    gr.addColorStop(0.8, 'rgba(0,0,0,1)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr;
    c.fillRect(0, 0, 1024, 1024);
  });
}

function build(S, g) {
  const r = g.rng('c01s05');
  // onion-shell boiling blobs + fusion flashes
  S.blobs = SHELLS.map((sh, k) => Array.from({ length: k === 0 ? 70 : 46 }, () => ({ a: r() * TAU, d: r(), s: 12 + r() * 20, w: (0.15 + r() * 0.3) * (r() < 0.5 ? -1 : 1), ph: r() * TAU })));
  S.flashes = Array.from({ length: 16 }, () => ({ k: Math.floor(r() * 3), a: r() * TAU, d: 0.15 + r() * 0.8, per: 1.2 + r() * 2, ph: r() * 3 }));
  S.surf = Array.from({ length: 150 }, () => ({ a: r() * TAU, d: Math.sqrt(r()), s: 0.06 + r() * 0.12, w: (0.05 + r() * 0.1) * (r() < 0.5 ? -1 : 1), ph: r() * TAU, warm: r() < 0.5 }));
  // b4: dust streams per element (angle sector, speed)
  S.elems = [
    { k: 'C', a: [-2.7, -1.7], seed: 'dC' }, { k: 'O', a: [-1.5, -0.45], seed: 'dO' },
    { k: 'Fe', a: [0.1, 1.2], seed: 'dFe' }, { k: 'Au', a: [1.6, 2.9], seed: 'dAu' },
  ];
  // b5: dust cloud + child targets
  const cv = childLayer(g);
  const d = cv.getContext('2d').getImageData(0, 0, 400, 700).data;
  const pts = [];
  for (let y = 0; y < 700; y += 10) for (let x = 0; x < 400; x += 10) {   // step 10 (was 7): ~700 dust points, budget m2
    const jx = x + r() * 8, jy = y + r() * 8;
    if (d[((Math.floor(jy) * 400) + Math.floor(jx)) * 4 + 3] > 128) pts.push([jx, jy]);
  }
  const palette = ['Au', 'O', 'Fe', 'C', 'Au', 'O'];
  S.child = pts.map(([x, y]) => ({
    tx: x, ty: y, sx: r() * 1920, sy: r() * 1080, dl: r() * 2.6, e: palette[Math.floor(r() * palette.length)], s: 1.6 + r() * 1.8, ph: r() * TAU, sw: (r() - 0.5) * 380,
  }));
  S.cloud = Array.from({ length: 260 }, () => ({ x: r() * 1920, y: r() * 1080, e: ['Au', 'O', 'Fe', 'C'][Math.floor(r() * 4)], s: 1.5 + r() * 2.5, ph: r() * TAU, f: 0.2 + r() * 0.8, vx: (r() - 0.5) * 30, vy: (r() - 0.5) * 18 }));
}

function nebulaBg(g, t, o = {}) {
  backdrop(g, t, {
    seed: 's05-bg', c0: '#02030b', c1: '#07091f', stars: o.stars ?? 380,
    neb: [{ seed: 's05-n1', colors: ['#03040c', '#1a1450', '#5a2a9a', '#c85a8a'], a: 0.34, density: 0.58, spin: 0.004, x: 1100, y: 500 },
      { seed: 's05-n2', colors: ['#020509', '#0a2a4a', '#1f6a8a'], a: 0.3, density: 0.55, spin: -0.004, x: 700, y: 600 }],
  });
}

/** Onion-shell star cross-section. o: {reveal:[..4] 0..1, iron:bool, collapse:0..1, a} */
function onion(g, S, x, y, R0, t, o = {}) {
  const ctx = g.ctx;
  const { reveal = [1, 1, 1, 1], iron = false, collapse = 0, a = 1 } = o;
  const R = R0 * (1 - 0.86 * collapse);
  glowAt(g, x, y, R * 2.6, '#ff7a30', 0.35 * a);
  const n = iron ? 4 : 3;
  for (let k = 0; k < n; k++) {
    const sh = SHELLS[k];
    const rad = R * sh.f * Math.max(0.001, reveal[k]);
    if (rad < 2) continue;
    ctx.save();
    ctx.globalAlpha = a;
    const gr = ctx.createRadialGradient(x - rad * 0.2, y - rad * 0.25, rad * 0.05, x, y, rad);
    gr.addColorStop(0, sh.c0);
    gr.addColorStop(0.8, sh.c1);
    gr.addColorStop(1, g.mix(sh.c1, '#1a0806', 0.5));
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
    // boiling blobs inside this shell's annulus
    const inner = k + 1 < SHELLS.length ? SHELLS[k + 1].f : 0;
    ctx.globalCompositeOperation = 'lighter';
    for (const q of S.blobs[k]) {
      const ang = q.a + q.w * t;
      const rr = (inner + (sh.f - inner) * (0.1 + 0.8 * q.d)) * R * Math.max(0.001, reveal[k]);
      if (rr > rad) continue;
      const sz = q.s * (R / 330) * (0.8 + 0.4 * Math.sin(t * 1.2 + q.ph));
      ctx.globalAlpha = a * 0.22;
      ctx.drawImage(soft(g, sh.c0), x + Math.cos(ang) * rr - sz, y + Math.sin(ang) * rr - sz, sz * 2, sz * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = a * 0.9;
    ctx.strokeStyle = 'rgba(255,240,210,0.55)';
    ctx.lineWidth = Math.max(2, R * 0.012);
    ctx.shadowColor = sh.c0; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // fusion flashes
  for (const f of S.flashes) {
    if (f.k >= n - (iron ? 1 : 0) || reveal[f.k] < 0.95) continue;
    const u = ((((t + f.ph) % f.per) + f.per) % f.per) / f.per;
    if (u > 0.18) continue;
    const sh = SHELLS[f.k], inner = SHELLS[f.k + 1].f;
    const rr = (inner + (sh.f - inner) * f.d) * R;
    glowAt(g, x + Math.cos(f.a + t * 0.05) * rr, y + Math.sin(f.a + t * 0.05) * rr, R * 0.09 * (1 + u * 3), '#ffffff', (1 - u / 0.18) * 0.9 * a);
  }
  if (!iron) glowAt(g, x, y, R * 0.3, '#ffffff', 0.7 * a);
}

function surface(g, S, x, y, R, t, p) {
  const ctx = g.ctx;
  glowAt(g, x, y, R * 2.4, g.mix('#ffb85a', '#ff3a14', p) , 0.5);
  ctx.save();
  const gr = ctx.createRadialGradient(x - R * 0.15, y - R * 0.2, R * 0.05, x, y, R);
  gr.addColorStop(0, g.mix('#fff0b0', '#ffb070', p));
  gr.addColorStop(0.6, g.mix('#ffb040', '#e0501e', p));
  gr.addColorStop(1, g.mix('#e8701c', '#7a1408', p));
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.clip();
  ctx.fillRect(x - R, y - R, R * 2, R * 2);
  ctx.globalCompositeOperation = 'lighter';
  for (const q of S.surf) {
    const ang = q.a + q.w * t;
    const sz = q.s * R * (0.8 + 0.3 * Math.sin(t * 0.9 + q.ph));
    ctx.globalAlpha = 0.22;
    ctx.drawImage(soft(g, q.warm ? '#ffcf70' : '#ff6a30'), x + Math.cos(ang) * q.d * R * 0.9 - sz, y + Math.sin(ang) * q.d * R * 0.9 - sz, sz * 2, sz * 2);
  }
  ctx.restore();
}

function legend(g, items, x, y, a) {
  const ctx = g.ctx;
  items.forEach(([name, col], i) => {
    ctx.save();
    ctx.globalAlpha = a;
    glowAt(g, x, y + i * 62, 30, col, 0.6 * a);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(x, y + i * 62, 11, 0, TAU); ctx.fill();
    ctx.restore();
    g.text.label(name, x + 34, y + i * 62, { size: 38, align: 'left', alpha: a, color: '#f4f8ff' });
  });
}

function neutronInset(g, t, x, y, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const w = 480, h = 300;
  ctx.save();
  ctx.globalAlpha = Math.min(1, a);
  ctx.fillStyle = 'rgba(8,10,28,0.74)';
  ctx.strokeStyle = 'rgba(255,210,74,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.fill(); ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.clip();
  const cx = x + w / 2, cy = y + 140;
  const u = (((t * 0.17) % 1) + 1) % 1;
  if (u < 0.74) {
    const k = u / 0.74;
    const rad = 105 * Math.pow(1 - k, 0.8) + 7, ang = 7 * k * k + 0.5 * k * 12;
    for (const s of [0, Math.PI]) {
      const px = cx + Math.cos(ang + s) * rad, py = cy + Math.sin(ang + s) * rad * 0.55;
      glowAt(g, px, py, 38, '#9fc8ff', 0.7 * a);
      ctx.fillStyle = '#e8f2ff'; ctx.beginPath(); ctx.arc(px, py, 11, 0, TAU); ctx.fill();
    }
  } else {
    const k = (u - 0.74) / 0.26;
    glowAt(g, cx, cy, 150 * (1 - k) + 60, '#ffffff', 0.9 * (1 - k) * a);
    for (let i = 0; i < 22; i++) {
      const ang = (i / 22) * TAU + 0.4, d = 20 + (90 + (i % 5) * 18) * Math.sqrt(k);
      glowAt(g, cx + Math.cos(ang) * d, cy + Math.sin(ang) * d * 0.62, 12, '#ffd24a', (1 - k * 0.7) * a);
    }
  }
  ctx.restore();
  ctx.restore();
  g.text.label('Hai sao neutron va vào nhau', x + w / 2, y + 34, { size: 30, color: '#dfe8ff', alpha: a });
  g.text.label('→ rất nhiều vàng!', x + w / 2, y + 266, { size: 34, color: '#ffd24a', alpha: a });
}

export default {
  id: 'c01s05',
  explore: [
    { id: 'c01s05x1', from: 2, to: 2, at: { x: 1500, y: 505, r: 120 } },
    { id: 'c01s05x2', from: 3, to: 3, at: { x: 1570, y: 710, r: 150 } },
    { id: 'c01s05x3', from: 4, at: { x: 700, y: 560, r: 170 } },
  ],
  images: { crab: 'c01/crab_nebula', earth: 'c01/earth' },
  ambient: { name: 'hum', vol: 0.15 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 11, hint: 'Bấm để nhìn vào bên trong ngôi sao', hotspot: { x: 700, y: 540 },
      sfx: [{ at: 0.8, name: 'whoosh', opts: { vol: 0.35 } }, { at: 2.4, name: 'pop', opts: { vol: 0.3 } }, { at: 4.2, name: 'pop', opts: { vol: 0.3, pitch: 1.3 } }] },
    { id: 'b2', duration: 11, hint: 'Bấm để ngôi sao già đi', hotspot: { x: 700, y: 540 },
      sfx: [{ at: 0.4, name: 'rumble', opts: { dur: 8, vol: 0.35 } }] },
    { id: 'b3', duration: 11, hint: 'Bấm để lõi sắt sập xuống!', hotspot: { x: 700, y: 540 },
      sfx: [{ at: 1.2, name: 'rumble', opts: { dur: 3, vol: 0.5 } }, { at: T_SN, name: 'boom', opts: { vol: 1 } }, { at: T_SN + 0.2, name: 'rumble', opts: { dur: 4, vol: 0.5 } }, { at: 6.2, name: 'chime', opts: { vol: 0.5 } }] },
    { id: 'b4', duration: 11, hint: 'Bấm để bụi sao bay đi khắp nơi', hotspot: { x: 700, y: 540 },
      sfx: [{ at: 0.2, name: 'whoosh', opts: { vol: 0.5 } }, { at: 5.2, name: 'sparkle', opts: { vol: 0.5 } }] },
    { id: 'b5', duration: 11, hint: 'Bấm để bụi sao gom lại', hotspot: { x: 960, y: 540 },
      sfx: [{ at: 1.0, name: 'whoosh', opts: { vol: 0.35 } }, { at: 4.0, name: 'sparkle', opts: { vol: 0.5 } }, { at: 8.8, name: 'chime', opts: { vol: 0.9 } }, { at: 9.2, name: 'sparkle', opts: { vol: 0.6 } }] },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    const ctx = g.ctx;
    const { x: X, y: Y } = SC;

    // ====================== intro + b1: onion shells ======================
    if (b <= 0) {
      const tt = b < 0 ? 0 : t;
      const cut = b < 0 ? 0 : g.p(tt, 0.7, 2.0, 'inOutCubic');
      withDrift(g, g.time, 'c01s05-a', 0.03, () => {
        nebulaBg(g, g.time);
        if (cut < 1) blazingStar(g, X, Y, 190, { t: g.time, rays: 0.5, flare: 0.5, halo: 0.4 * (1 - cut) });
        if (cut > 0) {
          const rv = [0, 1, 2, 3].map((k) => g.p(tt, 1.0 + k * 0.9, 2.4 + k * 0.9, 'outCubic'));
          onion(g, S, X, Y, 250 + 70 * (1 - cut) * 0, g.time, { reveal: [Math.max(cut, rv[0]), rv[1], rv[2], 0], a: cut });
        }
      });
      if (b < 0) { g.text.era(ERA, g.p(t, 0.4, 1.6), { sub: 'Bụi sao làm nên chúng ta' }); return; }
      g.text.era(ERA, g.p(t, 0, 0.8) * (1 - g.p(t, 5, 6)), { sub: 'Bụi sao làm nên chúng ta' });
      g.text.label('Chiếc lò rèn khổng lồ', 1250, 130, { size: 54, color: '#fff2d8', alpha: g.p(t, 0.8, 1.8), box: true });
      const R = 250, lx = 1130;
      const anchors = [
        { txt: 'Lớp ngoài: hydro → heli', col: '#ffc08a', pt: [X + R * 0.86 * Math.cos(-0.75), Y + R * 0.86 * Math.sin(-0.75)], y: 300, t0: 2.6 },
        { txt: 'Lớp giữa: heli → cacbon + oxy', col: '#ffe9a0', pt: [X + R * 0.6 * Math.cos(0.1), Y + R * 0.6 * Math.sin(0.1)], y: 460, t0: 3.8 },
        { txt: 'Trong cùng: cacbon và oxy', col: '#aef5dc', pt: [X + R * 0.28 * Math.cos(0.9), Y + R * 0.28 * Math.sin(0.9)], y: 620, t0: 5.0 },
      ];
      for (const an of anchors) g.text.label(an.txt, lx, an.y, { size: 40, color: an.col, align: 'left', alpha: g.p(t, an.t0, an.t0 + 1), line: { x: an.pt[0], y: an.pt[1] }, box: true });
      // chips: C and O are in our body
      const ca = g.p(t, 7.2, 8.4);
      if (ca > 0) {
        for (const [i, [sym, col]] of [['C', '#aef5dc'], ['O', '#6ec8ff']].entries()) {
          const cx = 770 + i * 120, cy = 790;
          glowAt(g, cx, cy, 70, col, 0.5 * ca);
          ctx.save(); ctx.globalAlpha = ca; ctx.fillStyle = 'rgba(8,12,30,0.8)'; ctx.strokeStyle = col; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(cx, cy, 44, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
          g.text.label(sym, cx, cy + 2, { size: 52, color: col, alpha: ca });
        }
        g.text.label('cũng có trong cơ thể em!', 900, 790, { size: 38, color: '#f4f8ff', alpha: ca, align: 'left' });
      }
      return;
    }

    // ====================== b2: red giant ======================
    if (b === 1) {
      const sw = g.p(t, 0.8, 10, 'inOutSine');
      const R = 200 + 340 * sw;
      const col = g.p(t, 0.6, 9, 'inOutSine');
      withDrift(g, g.time, 'c01s05-b', 0.025, () => {
        nebulaBg(g, g.time, { stars: 300 });
        surface(g, S, X, Y, R, g.time, col);
        if (t < 1.2) onion(g, S, X, Y, 250, g.time, { a: 1 - g.p(t, 0, 1.2) });
      });
      // dotted ring: original size
      const ra = g.p(t, 2.8, 3.8);
      if (ra > 0) {
        ctx.save();
        ctx.globalAlpha = 0.85 * ra;
        ctx.setLineDash([12, 10]);
        ctx.strokeStyle = '#fff2d8'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(X, Y, 200, 0, TAU); ctx.stroke();
        ctx.restore();
        g.text.label('Kích thước ban đầu', X + 150, Y - 250, { size: 36, color: '#fff2d8', alpha: ra, line: { x: X + 141, y: Y - 142 }, box: true });
      }
      g.text.label('Sao khổng lồ đỏ', 1480, 300, { size: 58, color: '#ffd0b0', alpha: g.p(t, 4.5, 5.6), box: true });
      g.text.label('Nhiên liệu sắp hết,', 1480, 400, { size: 40, color: '#ffe9d8', alpha: g.p(t, 5.6, 6.6) });
      g.text.label('ngôi sao phình to ra mãi...', 1480, 456, { size: 40, color: '#ffe9d8', alpha: g.p(t, 6.0, 7) });
      return;
    }

    // ====================== b3: SUPERNOVA ======================
    if (b === 2) {
      const sh = g.shake(t, T_SN, 0.6, 18, 'c01s05-sn');
      const pre = t < T_SN;
      const tt = t - T_SN;
      const quake = pre ? 5 * g.p(t, 1.4, T_SN, 'inQuad') : 0;
      g.camera({ x: 960 - sh.x + Math.sin(t * 61) * quake, y: 540 - sh.y + Math.cos(t * 47) * quake }, () => {
        nebulaBg(g, g.time, { stars: 300 });
        if (pre) {
          const swell = 1 - g.p(t, 0.5, 1.7);
          if (swell > 0) surface(g, S, X, Y, 540, g.time, 1);
          const col = g.p(t, 0.5, 1.7);
          const collapse = g.p(t, 2.0, T_SN, 'inCubic');
          onion(g, S, X, Y, 540, g.time, { reveal: [1, 1, 1, 1], iron: true, collapse, a: col });
          glowAt(g, X, Y, 200 + 400 * collapse, '#ffffff', 0.5 * collapse);
          return;
        }
        // crab nebula (real photo) grows in behind the blast
        const cp = g.p(tt, 1.8, 5.5, 'inOutSine');
        if (cp > 0) {
          const img = crabLayer(g);
          const sz = 1060 * (0.85 + 0.15 * cp) * (1 + 0.01 * Math.max(0, tt - 6));
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.95 * cp;
          ctx.drawImage(img, X - sz / 2, Y - sz / 2, sz, sz);
          ctx.restore();
        }
        const fb = g.p(tt, 0, 3.2, 'outExpo');
        const gr = ctx.createRadialGradient(X, Y, 0, X, Y, 60 + 1200 * fb);
        gr.addColorStop(0, 'rgba(255,250,235,0.95)'); gr.addColorStop(0.3, 'rgba(255,205,120,0.75)');
        gr.addColorStop(0.7, 'rgba(255,110,40,0.4)'); gr.addColorStop(1, 'rgba(160,30,10,0)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1 - g.p(tt, 1.2, 4.5);
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(X, Y, 60 + 1200 * fb, 0, TAU); ctx.fill();
        ctx.restore();
        g.fx.shockwave(X, Y, g.p(tt, 0, 2.8, 'linear'), 1700, '#fff0d0', 56);
        g.fx.shockwave(X, Y, g.p(tt, 0.3, 3.6, 'linear'), 1200, '#ff9a5a', 36);
        g.fx.particles({ seed: 'sn-debris', count: 650, t: tt, origin: { x: X, y: Y }, speed: [250, 1500], life: [2, 5], size: [1.5, 4.5], colors: ['#ffffff', '#ffe0a0', '#ff9a4a', '#ff5a2a', '#9ad0ff'], drag: 0.8, shape: 'spark' });
        glowAt(g, X, Y, 260 + 500 * (1 - g.p(tt, 0, 2.5)), '#ffd9a0', 0.8 * (1 - g.p(tt, 0.4, 4)));
      });
      const fa = pre ? 0 : 1 - g.p(t, T_SN, T_SN + 0.8, 'outQuad');
      if (fa > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const fg = ctx.createRadialGradient(X, Y, 0, X, Y, 1300);
        fg.addColorStop(0, `rgba(255,252,244,${fa})`); fg.addColorStop(0.45, `rgba(255,226,180,${fa * 0.55})`); fg.addColorStop(1, `rgba(255,170,120,${fa * 0.15})`);
        ctx.fillStyle = fg; ctx.fillRect(0, 0, g.W, g.H);
        ctx.restore();
      }
      if (pre) {
        g.text.label('Lõi sắt', X + 330, Y - 280, { size: 46, color: '#e8f0ff', alpha: g.p(t, 1.4, 2.2) * (1 - g.p(t, 2.8, 3.3)), line: { x: X + 12, y: Y - 8 }, box: true });
        g.text.label('Sắt không làm ra thêm năng lượng được nữa!', 1300, 150, { size: 44, color: '#fff2d8', alpha: g.p(t, 1.4, 2.4), box: true });
      } else {
        g.text.label('SIÊU TÂN TINH!', 1400, 200, { size: 72, color: '#fff6e6', alpha: g.p(t, T_SN + 0.4, T_SN + 1.4) });
        g.text.label('Tinh vân Con Cua', 1500, 470, { size: 46, color: '#ffe0b0', alpha: g.p(t, T_SN + 3.2, T_SN + 4.2), box: true });
        g.text.label('(ảnh thật, tàn dư của một siêu tân tinh)', 1500, 540, { size: 28, color: '#dfe8ff', alpha: g.p(t, T_SN + 3.6, T_SN + 4.6) });
        g.text.label('Sáng ngang cả một thiên hà', 1500, 690, { size: 42, color: '#fff2d8', alpha: g.p(t, T_SN + 4.2, T_SN + 5.2), box: true });
        g.text.label('trong nhiều tuần liền!', 1500, 748, { size: 42, color: '#fff2d8', alpha: g.p(t, T_SN + 4.5, T_SN + 5.5) });
      }
      return;
    }

    // ====================== b4: star-dust streams ======================
    if (b === 3) {
      withDrift(g, g.time, 'c01s05-d', 0.025, () => {
        nebulaBg(g, g.time, { stars: 300 });
        const img = crabLayer(g);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.5;
        const sz = 1100 + 8 * g.time;
        ctx.drawImage(img, X - sz / 2, Y - sz / 2, sz, sz);
        ctx.restore();
        glowAt(g, X, Y, 260, '#ffd9a0', 0.25);
        for (const e of S.elems) {
          g.fx.particles({ seed: e.seed, count: 120, t: g.time, origin: { x: X, y: Y }, originSpread: 90, speed: [90, 300], angle: e.a, life: [5, 9], size: [3.5, 8], colors: [ELEM[e.k]], loop: true, shape: 'glow', fade: 'inout', alpha: 0.95 });
        }
      });
      const la = g.p(t, 1.5, 2.6);
      legend(g, [['Cacbon', ELEM.C], ['Oxy', ELEM.O], ['Sắt', ELEM.Fe], ['Vàng', ELEM.Au]], 1360, 250, la);
      g.text.label('Bụi sao bay khắp không gian', 960, 120, { size: 52, color: '#fff2d8', alpha: g.p(t, 0.3, 1.3), box: true });
      g.text.label('Được tạo ra trong sao và siêu tân tinh', 1360, 190, { size: 30, color: '#dfe8ff', alpha: la * (1 - g.p(t, 9, 10)), align: 'left' });
      neutronInset(g, t, 1330, 560, g.p(t, 3.6, 4.8));
      return;
    }

    // ====================== b5: the dust becomes the Sun, the Earth and YOU ======================
    {
      const ox = 540, oy = 280, K = 0.8;
      const sunP = g.p(t, 1.2, 4, 'outCubic');
      const earthP = g.p(t, 1.8, 5, 'outCubic');
      const done = g.p(t, 8.2, 9.6);
      withDrift(g, g.time, 'c01s05-e', 0.025, () => {
        nebulaBg(g, g.time, { stars: 300 });
        // ambient dust cloud
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const c of S.cloud) {
          const x = (((c.x + c.vx * g.time) % 2000) + 2000) % 2000 - 40, y = (((c.y + c.vy * g.time) % 1160) + 1160) % 1160 - 40;
          const sz = 5 + c.s * 1.6;
          ctx.globalAlpha = (0.35 + 0.3 * Math.sin(g.time * c.f + c.ph)) * (1 - 0.5 * done);
          ctx.drawImage(soft(g, ELEM[c.e]), x - sz, y - sz, sz * 2, sz * 2);
        }
        ctx.restore();
        // Sun
        if (sunP > 0) {
          glowAt(g, 190, 250, 330 * sunP, '#ffb040', 0.5);
          glowAt(g, 190, 250, 120 * sunP, '#fff0b0', 0.9);
          ctx.save();
          const sg = ctx.createRadialGradient(190, 250, 0, 190, 250, 62 * sunP);
          sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.6, '#ffe58a'); sg.addColorStop(1, '#ffa81c');
          ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(190, 250, 62 * sunP, 0, TAU); ctx.fill();
          ctx.restore();
        }
        // Earth (real photo) with lit side toward the Sun
        if (earthP > 0) {
          const img = g.img('earth');
          const er = 205 * earthP, ex = 1440, ey = 540;
          const ag = ctx.createRadialGradient(ex, ey, er * 0.9, ex, ey, er * 1.3);
          ag.addColorStop(0, 'rgba(120,180,255,0.55)'); ag.addColorStop(1, 'rgba(80,140,255,0)');
          ctx.save();
          ctx.globalAlpha = earthP;
          ctx.fillStyle = ag;
          ctx.beginPath(); ctx.arc(ex, ey, er * 1.3, 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); ctx.clip();
          ctx.translate(ex, ey); ctx.rotate(0.01 * g.time);
          ctx.drawImage(img, -er, -er, er * 2, er * 2);
          ctx.rotate(-0.01 * g.time); ctx.translate(-ex, -ey);
          const sd = ctx.createRadialGradient(ex - er * 0.5, ey - er * 0.35, er * 0.4, ex + er * 0.3, ey + er * 0.2, er * 1.4);
          sd.addColorStop(0, 'rgba(0,0,0,0)'); sd.addColorStop(1, 'rgba(0,0,10,0.62)');
          ctx.fillStyle = sd; ctx.fillRect(ex - er, ey - er, er * 2, er * 2);
          ctx.restore();
        }
      });
      g.text.label('Mặt Trời', 190, 360, { size: 34, color: '#ffe9b0', alpha: g.p(t, 3.2, 4.2) * (1 - 0.0) });
      g.text.label('Trái Đất', 1440, 790, { size: 40, color: '#cfe6ff', alpha: g.p(t, 4.2, 5.2) });
      // the child, made of star-dust particles
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const cvs = childLayer(g);
      if (done > 0) {
        ctx.globalAlpha = 0.18 * done;
        ctx.drawImage(cvs, ox, oy, 400 * K, 700 * K);
        ctx.globalAlpha = 1;
        glowAt(g, ox + 200 * K, oy + 350 * K, 520, '#ffd9a0', 0.22 * done);
      }
      for (const c of S.child) {
        const u = g.p(t, 3.8 + c.dl, 3.8 + c.dl + 2.8, 'inOutCubic');
        const tx = ox + c.tx * K, ty = oy + c.ty * K;
        const x = g.lerp(c.sx, tx, u) + c.sw * Math.sin(Math.PI * u) * 0.5, y = g.lerp(c.sy, ty, u) - c.sw * Math.sin(Math.PI * u) * 0.35;
        const tw = u >= 1 ? 0.65 + 0.35 * Math.sin(g.time * 3 + c.ph) : 0.9;
        const sz = 5.2 + c.s * 2.6;
        ctx.globalAlpha = (u > 0 ? 0.55 : 0.25) * tw;
        ctx.drawImage(soft(g, ELEM[c.e]), x - sz, y - sz, sz * 2, sz * 2);
        ctx.globalAlpha = Math.min(1, 0.9 * tw);
        ctx.fillStyle = u >= 1 ? '#fff6e0' : '#ffffff';
        ctx.fillRect(x - c.s * 0.5, y - c.s * 0.5, c.s, c.s);
      }
      ctx.restore();
      g.text.label('Bụi sao gom lại thành Mặt Trời, Trái Đất... và cả em!', 960, 110, { size: 46, color: '#fff2d8', alpha: g.p(t, 0.4, 1.4) * (1 - g.p(t, 6, 7)), box: true });
      g.text.label('Em được làm từ bụi sao!', 960, 110, { size: 70, color: '#fff6e0', alpha: g.p(t, 8.6, 9.8) });
      g.text.label('Tiếp theo: Mặt Trời và Trái Đất ra đời thế nào?', 960, 198, { size: 38, color: '#ffd9a0', alpha: g.p(t, 9.8, 11), box: true });
    }
  },
};
