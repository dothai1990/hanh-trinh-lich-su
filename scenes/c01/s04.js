/**
 * scenes/c01/s04.js — "Thiên hà" (c01s04).
 *
 * Role:      scene module (spec §3.1). b1 stars gather into orbiting groups · b2 the groups fall
 *            together and sweep into a spiral galaxy (bright core, arms, dust lanes) · b3 two
 *            galaxies meet, pass through each other and throw out tidal tails · b4 zoom out through a
 *            sea of galaxies and reveal the REAL Hubble Ultra Deep Field photo (c01/hubble_udf).
 * Inputs:    render(g, b, t, S) per spec §3.1 (b = -1 intro; t may exceed duration — phases clamp,
 *            rotation/twinkle/pan keep running).
 * Outputs:   draws one 1920×1080 frame on g.ctx.
 * Invariants: pure/deterministic; galaxy tables, cluster centres, tails and the far-galaxy field
 *            are built in init (g.rng); small-galaxy sprites cached through g.layer. The spiral
 *            lives at GC = (960, 520), R = 520 px in b2; merger galaxies are R = 330 px.
 * Failure:   none expected; `?check=c01s04` must pass with no warnings. Needs assets/img/c01/hubble_udf.
 */
import { TAU, rgba, soft, glowAt, backdrop, withDrift, arrow, ring, makeGalaxy, drawGalaxy } from './_lib.js';

const GC = { x: 960, y: 520 };
const ERA = 'Hàng trăm triệu năm sau Vụ Nổ Lớn';

function build(S, g) {
  const r = g.rng('c01s04');
  S.G = makeGalaxy(g, 'big', 1750, { arms: 2, wind: 6.6, clusters: 7 });
  S.GA = makeGalaxy(g, 'mergeA', 800, { arms: 2, wind: 5.6 });
  S.GB = makeGalaxy(g, 'mergeB', 760, { arms: 3, wind: 4.4 });
  S.centers = Array.from({ length: 7 }, (_, k) => {
    const a = (k / 7) * TAU + r() * 0.5, d = 260 + r() * 190;
    return { x: GC.x + Math.cos(a) * d * 1.45, y: GC.y + Math.sin(a) * d * 0.72 };
  });
  const mkTail = (n) => Array.from({ length: n }, () => ({ u: Math.pow(r(), 0.8), lat: (r() + r() - 1), s: 1.0 + r() * 1.6, warm: r() < 0.12, br: 0.4 + 0.6 * r() }));  // tidal tails: 300 dots each keeps b3 under the ~2,500 primitive budget
  S.tailA = mkTail(300);
  S.tailB = mkTail(300);
  S.field = Array.from({ length: 240 }, () => {
    const a = r() * TAU, d = 520 + 12500 * Math.pow(r(), 1.25);
    return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.62, s: 140 + r() * 400, k: Math.floor(r() * 3), rot: r() * Math.PI, sq: 0.35 + r() * 0.6, a: 0.55 + 0.45 * r() };
  });
}

function blueBackdrop(g, t, lit = 0.8) {
  backdrop(g, t, {
    seed: 's04-bg', c0: '#02030b', c1: '#060a1e', stars: 220, starA: 0.7,
    neb: [{ seed: 's03-lit', colors: ['#03040c', '#0e2a6a', '#3a7ad8', '#bfe0ff'], a: 0.28 * lit, density: 0.6, spin: 0.004, x: 800, y: 520 },
      { seed: 's04-n2', colors: ['#040208', '#2a1450', '#6a3a9a'], a: 0.25 * lit, density: 0.55, spin: -0.004, x: 1200, y: 600 }],
  });
}

function clusterPos(g, S, s, tc) {
  const C = S.centers[s.cl];
  const pc = 0.55 * g.p(tc, 0, 22, 'inOutSine');
  const cx = g.lerp(C.x, GC.x, pc), cy = g.lerp(C.y, GC.y, pc);
  const ang = s.cw * tc * 0.55, ca = Math.cos(ang), sa = Math.sin(ang);
  const ox = s.cx * (1 - 0.3 * pc), oy = s.cy * (1 - 0.3 * pc);
  return [cx + ox * ca - oy * sa, cy + ox * sa + oy * ca];
}

/** screen point on a galaxy (rad 0..1 along arm `arm`) — used for leader lines. */
function armPoint(G, o, rad, arm) {
  const th = arm * (TAU / G.arms) + G.wind * rad + o.spin;
  const lx = Math.cos(th) * rad * o.R, ly = Math.sin(th) * rad * o.R * o.tilt;
  const c = Math.cos(o.rot), s = Math.sin(o.rot);
  return { x: o.x + lx * c - ly * s, y: o.y + lx * s + ly * c };
}

function fieldSprite(g, k) {
  return g.layer('c01s04:fs' + k, 96, 96, (c) => {
    c.translate(48, 48);
    c.globalCompositeOperation = 'lighter';
    const r = g.rng('fs' + k);
    if (k === 0) {            // elliptical, warm
      const gr = c.createRadialGradient(0, 0, 0, 0, 0, 46);
      gr.addColorStop(0, 'rgba(255,240,205,1)'); gr.addColorStop(0.25, 'rgba(255,200,130,0.7)'); gr.addColorStop(1, 'rgba(255,150,70,0)');
      c.fillStyle = gr; c.fillRect(-48, -48, 96, 96);
    } else if (k === 1) {     // spiral, blue-white
      let gr = c.createRadialGradient(0, 0, 0, 0, 0, 40);
      gr.addColorStop(0, 'rgba(160,190,255,0.55)'); gr.addColorStop(1, 'rgba(100,140,255,0)');
      c.fillStyle = gr; c.fillRect(-48, -48, 96, 96);
      for (let i = 0; i < 160; i++) {
        const rad = 0.08 + 0.92 * Math.pow(r(), 0.8), th = (i % 2) * Math.PI + 4.2 * rad + (r() - 0.5) * 0.45;
        c.fillStyle = `rgba(${rad < 0.3 ? '255,235,200' : '190,215,255'},${0.35 + 0.4 * r()})`;
        c.fillRect(Math.cos(th) * rad * 40, Math.sin(th) * rad * 40, 1.6, 1.6);
      }
      gr = c.createRadialGradient(0, 0, 0, 0, 0, 12);
      gr.addColorStop(0, 'rgba(255,240,210,1)'); gr.addColorStop(1, 'rgba(255,200,140,0)');
      c.fillStyle = gr; c.fillRect(-14, -14, 28, 28);
    } else {                  // edge-on disc
      c.scale(1, 0.22);
      const gr = c.createRadialGradient(0, 0, 0, 0, 0, 46);
      gr.addColorStop(0, 'rgba(255,235,200,1)'); gr.addColorStop(0.4, 'rgba(210,205,255,0.6)'); gr.addColorStop(1, 'rgba(150,150,255,0)');
      c.fillStyle = gr; c.fillRect(-48, -48 * 4, 96, 96 * 4);
    }
  });
}

function farGalaxies(g, S, zoom, alpha, cx, cy) {
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const q of S.field) {
    const px = g.W / 2 + (q.x - 0) * zoom, py = g.H / 2 + (q.y - 0) * zoom;
    const sz = q.s * zoom;
    if (sz < 2.5 || px < -sz || px > g.W + sz || py < -sz || py > g.H + sz) continue;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(q.rot);
    ctx.scale(1, q.k === 2 ? 1 : q.sq);
    ctx.globalAlpha = Math.min(1, alpha * q.a * Math.min(1, sz / 12));
    ctx.drawImage(fieldSprite(g, q.k), -sz / 2, -sz / 2, sz, sz);
    ctx.restore();
  }
  ctx.restore();
}

/** Two galaxies of the merger + tails. Returns the two centres. */
function merger(g, S, t, o = {}) {
  const ctx = g.ctx;
  const p1 = g.p(t, 0, 9, 'inOutSine');
  const late = Math.max(0, t - 9);
  const A = { x: g.lerp(380, 930, p1) + 6 * Math.sin(late * 0.5), y: g.lerp(700, 545, p1) + 110 * Math.sin(Math.PI * p1) };
  const B = { x: g.lerp(1560, 995, p1) - 6 * Math.sin(late * 0.5), y: g.lerp(330, 500, p1) - 110 * Math.sin(Math.PI * p1) };
  const grow = g.p(t, 4.5, 12, 'outCubic');
  const tails = (tab, C, base, curl, col) => {
    if (grow <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const q of tab) {
      const len = 940 * grow * q.u;
      const ang = base + curl * q.u * q.u * grow;
      const lat = q.lat * (26 + 95 * q.u);
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const x = C.x + ca * len - sa * lat, y = C.y + (sa * len + ca * lat) * 0.78;
      ctx.globalAlpha = Math.min(1, (1.0 - 0.55 * q.u) * q.br * Math.min(1, grow * 3));
      ctx.fillStyle = q.warm ? '#ffe3b8' : col;
      ctx.fillRect(x - q.s / 2, y - q.s / 2, q.s, q.s);
      if (q.br > 0.8) { ctx.globalAlpha *= 0.35; const gs = 14 + 10 * q.br; ctx.drawImage(soft(g, '#bcd4ff'), x - gs, y - gs, gs * 2, gs * 2); }
    }
    ctx.restore();
  };
  tails(S.tailA, A, Math.atan2(700 - 545, 380 - 930), -1.15, '#cfe0ff');
  tails(S.tailB, B, Math.atan2(330 - 500, 1560 - 995), -1.15, '#d8d0ff');
  drawGalaxy(g, S.GA, { x: A.x, y: A.y, R: 330, rot: -0.5, tilt: 0.55, spin: 0.12 * g.time });
  drawGalaxy(g, S.GB, { x: B.x, y: B.y, R: 300, rot: 0.6, tilt: 0.5, spin: -0.1 * g.time });
  // bright merging cores
  const mid = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
  glowAt(g, mid.x, mid.y, 180 + 140 * p1, '#ffe2b0', 0.2 + 0.3 * p1);
  return { A, B, p1 };
}

export default {
  id: 'c01s04',
  explore: [
    { id: 'c01s04x1', from: 1, to: 1, at: { x: 1500, y: 260, r: 120 } },
    { id: 'c01s04x2', from: 2, to: 2, at: { x: 1480, y: 800, r: 130 } },
    { id: 'c01s04x3', from: 3, at: { x: 960, y: 470, r: 170 } },
  ],
  images: { udf: 'c01/hubble_udf' },
  ambient: { name: 'hum', vol: 0.14 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 10, hint: 'Bấm để các ngôi sao rủ nhau', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.25 } }] },
    { id: 'b2', duration: 11, hint: 'Bấm để thiên hà xoắn ốc hiện ra', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 0.3, name: 'rumble', opts: { dur: 6, vol: 0.3 } }, { at: 6.5, name: 'chime', opts: { vol: 0.6 } }] },
    { id: 'b3', duration: 11, hint: 'Bấm để hai thiên hà gặp nhau', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.5 } }, { at: 5.5, name: 'rumble', opts: { dur: 5, vol: 0.45 } }] },
    { id: 'b4', duration: 11, hint: 'Bấm để lùi ra thật xa', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 0.2, name: 'whoosh', opts: { vol: 0.55, pitch: 0.8 } }, { at: 5.2, name: 'chime', opts: { vol: 0.7 } }, { at: 5.4, name: 'sparkle', opts: { vol: 0.5 } }] },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    const ctx = g.ctx;

    // ====================== intro + b1: groups of stars orbit each other ======================
    if (b <= 0) {
      withDrift(g, g.time, 'c01s04-a', 0.03, () => {
        blueBackdrop(g, g.time);
        // soft glows at the cluster centres
        S.centers.forEach((C, k) => {
          const pc = 0.55 * g.p(g.time, 0, 22, 'inOutSine');
          glowAt(g, g.lerp(C.x, GC.x, pc), g.lerp(C.y, GC.y, pc), 150, '#6a8cff', 0.16);
        });
        drawGalaxy(g, S.G, { x: GC.x, y: GC.y, R: 520, f: 0, spriteA: 0, sizeK: 1.7, from: (i, s) => clusterPos(g, S, s, g.time) });
      });
      if (b < 0) { g.text.era(ERA, g.p(t, 0.4, 1.6), { sub: 'Thiên hà' }); return; }
      g.text.era(ERA, g.p(t, 0, 0.8) * (1 - g.p(t, 1.0, 1.6)), { sub: 'Thiên hà' });   // gone before the label (y=110) arrives at 1.5 s
      g.text.label('Các ngôi sao rủ nhau thành từng nhóm', 960, 110, { size: 50, color: '#eaf1ff', alpha: g.p(t, 1.5, 2.8) * (1 - g.p(t, 8.5, 9.5)), box: true });
      return;
    }

    // ====================== b2: a spiral galaxy forms ======================
    if (b === 1) {
      const f = g.p(t, 0.5, 9, 'inOutCubic');
      const opt = { x: GC.x, y: GC.y, R: 520, rot: -0.35, tilt: 0.56, spin: 0.045 * g.time };
      withDrift(g, g.time, 'c01s04-b', 0.03, () => {
        blueBackdrop(g, g.time);
        glowAt(g, GC.x, GC.y, 620 * f, '#6a8cff', 0.14 * f);
        drawGalaxy(g, S.G, { ...opt, f, sizeK: 1.9 - 0.2 * f, from: (i, s) => clusterPos(g, S, s, g.time) });
      });
      const la = g.p(t, 7.6, 8.6);
      if (la > 0) {
        const arm = armPoint(S.G, opt, 0.72, 0);
        const core = { x: GC.x, y: GC.y };
        g.text.label('Lõi sáng', 520, 250, { size: 48, color: '#ffe9c0', alpha: la, line: core, box: true });
        g.text.label('Cánh tay xoắn', 1500, 250, { size: 48, color: '#cfe0ff', alpha: la, line: arm, box: true });
      }
      g.text.label('Thiên hà xoắn ốc, đẹp như bông hoa ánh sáng', 960, 940 - 90, { size: 44, color: '#eaf1ff', alpha: g.p(t, 4, 5.2) * (1 - g.p(t, 7.4, 8.2)), box: true });
      g.text.label('Dải Ngân Hà của chúng ta cũng có hình dạng như thế', 960, 130, { size: 44, color: '#fff2d8', alpha: g.p(t, 9, 10.2), box: true });
      return;
    }

    // ====================== b3: two galaxies meet ======================
    if (b === 2) {
      let info;
      withDrift(g, g.time, 'c01s04-c', 0.03, () => {
        blueBackdrop(g, g.time, 0.9);
        info = merger(g, S, t);
      });
      g.text.label('Hai thiên hà từ từ lại gần nhau...', 960, 130, { size: 50, color: '#eaf1ff', alpha: g.p(t, 0.8, 2) * (1 - g.p(t, 5, 6)), box: true });
      g.text.label('Chúng xuyên qua nhau và hòa làm một', 960, 130, { size: 50, color: '#fff2d8', alpha: g.p(t, 6, 7.2), box: true });
      g.text.label('Những dải sao dài lấp lánh', 1480, 840 - 40, { size: 40, color: '#cfe0ff', alpha: g.p(t, 8.5, 9.7), box: true });
      return;
    }

    // ====================== b4: zoom out to the Hubble Ultra Deep Field ======================
    {
      const z = Math.exp(g.lerp(0, Math.log(0.045), g.p(t, 0, 5.5, 'inOutSine')));
      const photoA = g.p(t, 4.2, 7.6, 'inOutSine');
      const sc = 1.22 - 0.22 * g.p(t, 4.2, 11, 'outCubic') + 0.004 * Math.max(0, t - 11);
      // procedural zoom-out part
      if (photoA < 1) {
        blueBackdrop(g, g.time, 0.9);
        farGalaxies(g, S, z * 1.0, 1 - photoA);
        ctx.save();
        ctx.globalAlpha = 1 - photoA;
        g.camera({ x: GC.x, y: GC.y, zoom: z }, () => {
          // the merged galaxy pair in its end state (stars + haze)
          const spin = 0.12 * g.time;
          drawGalaxy(g, S.GA, { x: 930, y: 545, R: 330, rot: -0.5, tilt: 0.55, spin, sizeK: 1 / Math.max(z, 0.3) });
          drawGalaxy(g, S.GB, { x: 995, y: 500, R: 300, rot: 0.6, tilt: 0.5, spin: -spin, sizeK: 1 / Math.max(z, 0.3) });
          glowAt(g, 960, 520, 520, '#ffe2b0', 0.45);
        });
        glowAt(g, g.W / 2, g.H / 2, 70 + 400 * z, '#ffe2b0', 0.55 * (1 - photoA));
        ctx.restore();
      }
      if (photoA > 0) {
        const img = g.img('udf');
        const ix = 960, iy = 880;
        ctx.save();
        ctx.fillStyle = '#000';
        ctx.globalAlpha = photoA;
        ctx.fillRect(0, 0, g.W, g.H);
        ctx.globalAlpha = photoA;
        ctx.translate(960, 540);
        ctx.scale(sc, sc);
        ctx.drawImage(img, -ix, -iy);
        ctx.restore();
      }
      const ta = g.p(t, 6.8, 8);
      if (ta > 0) {
        const rx = 960 + (220 - 960) * sc, ry = 540 + (825 - 880) * sc;
        ring(g, rx, ry, 70 * sc, { color: '#ffe9a0', w: 4, alpha: ta, t: g.time });
        g.text.label('Một thiên hà xoắn ốc, như Ngân Hà của chúng ta', rx + 110, ry - 130, { size: 38, color: '#ffe9c0', alpha: ta, line: { x: rx + 40, y: ry - 52 }, box: true, align: 'left' });
        g.text.label('Mỗi đốm sáng là cả một thiên hà!', 960, 130, { size: 56, color: '#ffffff', alpha: ta, box: true });
      }
      g.text.label('Hàng trăm tỷ thiên hà, có thể còn nhiều hơn!', 960, 810, { size: 48, color: '#fff2d8', alpha: g.p(t, 9, 10.2), box: true });
      g.text.label('Ảnh thật: kính viễn vọng Hubble (NASA/ESA)', 1560, 56, { size: 26, color: '#dfe8ff', alpha: g.p(t, 7.4, 8.4) * 0.9 });
    }
  },
};
