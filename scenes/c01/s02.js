/**
 * scenes/c01/s02.js — "Hạt và nguyên tử đầu tiên" (c01s02).
 *
 * Role:      scene module (spec §3.1). b1 protons+neutrons snap into hydrogen/helium nuclei ·
 *            b2 380,000 years: electrons are caught, atoms form, the glowing fog lifts and light
 *            escapes · b3 the cosmic microwave background map (code-drawn Mollweide-like oval)
 *            plus an old-TV static comparison · b4 the Dark Ages: dim gas clouds, a faint
 *            cosmic web tightening under gravity.
 * Inputs:    render(g, b, t, S) per spec §3.1 (b = -1 intro; t may exceed duration — phases clamp
 *            and idle loops keep going).
 * Outputs:   draws one 1920×1080 frame on g.ctx.
 * Invariants: pure/deterministic; all tables built in init from g.rng; the CMB map and TV-noise
 *            frames are built once through g.layer (seeded noise, no Math.random).
 * Failure:   none expected; `?check=c01s02` must pass with no warnings.
 */
import { TAU, rgba, soft, glowAt, heatQ, backdrop, withDrift, arrow, ring } from './_lib.js';

// ---- 3-D value noise for the CMB map ----------------------------------------------------
function makeNoise3(r) {
  const P = 32;
  const v = new Float32Array(P * P * P);
  for (let i = 0; i < v.length; i++) v[i] = r();
  const sm = (x) => x * x * (3 - 2 * x);
  const at = (x, y, z) => v[(x & 31) + P * ((y & 31) + P * (z & 31))];
  return (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    const l = (a, b, k) => a + (b - a) * k;
    return l(
      l(l(at(xi, yi, zi), at(xi + 1, yi, zi), xf), l(at(xi, yi + 1, zi), at(xi + 1, yi + 1, zi), xf), yf),
      l(l(at(xi, yi, zi + 1), at(xi + 1, yi, zi + 1), xf), l(at(xi, yi + 1, zi + 1), at(xi + 1, yi + 1, zi + 1), xf), yf),
      zf);
  };
}

const CMB_STOPS = [[0, 14, 28, 120], [0.18, 40, 100, 220], [0.36, 140, 205, 238], [0.5, 245, 240, 216], [0.66, 255, 198, 90], [0.82, 232, 82, 42], [1, 130, 22, 8]];
function cmbColor(v) {
  v = Math.max(0, Math.min(1, v));
  for (let i = 1; i < CMB_STOPS.length; i++) {
    if (v <= CMB_STOPS[i][0]) {
      const a = CMB_STOPS[i - 1], b = CMB_STOPS[i], k = (v - a[0]) / (b[0] - a[0]);
      return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
    }
  }
  return [130, 22, 8];
}

const MAP_W = 1100, MAP_H = 550, MAP_CX = 1090, MAP_CY = 440;

function cmbLayer(g) {
  return g.layer('c01s02:cmb', MAP_W, MAP_H, (c) => {
    const w = 880, h = 440;
    const tmp = c.canvas.ownerDocument.createElement('canvas');
    tmp.width = w; tmp.height = h;
    const tc = tmp.getContext('2d');
    const img = tc.createImageData(w, h);
    const n1 = makeNoise3(g.rng('cmb1'));
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const X = ((i + 0.5) / w - 0.5) * 2 * 2 * Math.SQRT2;   // -2√2 .. 2√2
        const Y = (0.5 - (j + 0.5) / h) * 2 * Math.SQRT2;       // -√2 .. √2
        const sT = Y / Math.SQRT2;
        const idx = (j * w + i) * 4;
        const e = (X * X) / 8 + (Y * Y) / 2;
        if (e >= 1 || Math.abs(sT) >= 1) { img.data[idx + 3] = 0; continue; }
        const th = Math.asin(sT);
        const lat = Math.asin((2 * th + Math.sin(2 * th)) / Math.PI);
        const cth = Math.cos(th);
        const lon = cth < 1e-6 ? 0 : (Math.PI * X) / (2 * Math.SQRT2 * cth);
        const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
        let s = 0, a = 0.5, f = 3.0, nrm = 0;
        for (let o = 0; o < 5; o++) { s += a * n1(x * f + 7, y * f + 3, z * f + 11); nrm += a; a *= 0.62; f *= 2.05; }
        const v = (s / nrm - 0.5) * 2.7 + 0.5;
        const [r, gg, b] = cmbColor(v);
        img.data[idx] = r; img.data[idx + 1] = gg; img.data[idx + 2] = b;
        img.data[idx + 3] = Math.min(255, (1 - e) * 255 * 40);   // 1-px soft edge
      }
    }
    tc.putImageData(img, 0, 0);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(tmp, 0, 0, MAP_W, MAP_H);
  });
}

function tvFrame(g, k) {
  return g.layer(`c01s02:tv${k}`, 80, 60, (c) => {
    const r = g.rng('tv' + k);
    const img = c.createImageData(80, 60);
    for (let i = 0; i < 80 * 60; i++) {
      const v = Math.floor(30 + r() * r() * 255 * 1.0 + (r() < 0.04 ? 120 : 0));
      img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = Math.min(255, v + 8); img.data[i * 4 + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  });
}

// ---- tables -----------------------------------------------------------------------------
function build(S, g) {
  const r = g.rng('c01s02');
  // b1: free nucleons floating in the background (depth)
  S.free = Array.from({ length: 34 }, () => ({
    x: r() * 1920, y: r() * 1080, r: 9 + r() * 15, type: r() < 0.5 ? 0 : 1, ph: r() * TAU, f: 0.15 + r() * 0.3, vx: (r() - 0.5) * 16, a: 0.3 + r() * 0.35,
  }));
  const heliumShape = [[-27, -22, 0], [27, -20, 1], [-22, 27, 1], [28, 24, 0]];
  S.he = [{ x: 600, y: 480, t0: 1.6 }, { x: 1290, y: 560, t0: 4.4 }].map((h, k) => ({
    ...h, parts: heliumShape.map(([dx, dy, type], i) => {
      const a = r() * TAU, d = 380 + r() * 260;
      return { dx, dy, type, sx: h.x + Math.cos(a) * d, sy: h.y + Math.sin(a) * d * 0.7, dl: i * 0.22 };
    }),
  }));
  S.hydro = { x: 960, y: 760 };
  // b2
  S.photons = Array.from({ length: 170 }, () => ({
    x: r() * 1920, y: 80 + r() * 840, f1: 2 + r() * 5, f2: 2 + r() * 5, p1: r() * TAU, p2: r() * TAU, a: r() * TAU, v: 500 + r() * 700,
  }));
  S.elec = Array.from({ length: 110 }, () => ({
    x: r() * 1920, y: 80 + r() * 840, f1: 1.5 + r() * 3, f2: 1.5 + r() * 3, p1: r() * TAU, p2: r() * TAU, dl: r() * 2.4, orb: r() * TAU,
  }));
  S.atoms = Array.from({ length: 38 }, () => ({ x: 120 + r() * 1680, y: 110 + r() * 760, dl: r() * 2.2, rr: 17 + r() * 9, tilt: r() * Math.PI, sp: 1.4 + r() * 1.8 }));
  // b3: sparkles in the echo
  S.echo = Array.from({ length: 90 }, () => ({ a: r() * TAU, d: 0.35 + r() * 0.65, ph: r() * TAU, s: 1.5 + r() * 2.5 }));
  // b4: cosmic web
  S.nodes = Array.from({ length: 30 }, () => ({ x: 160 + r() * 1600, y: 140 + r() * 700, m: 0.6 + r() * 0.8, ph: r() * TAU }));
  S.edges = [];
  S.nodes.forEach((n, i) => {
    const near = S.nodes.map((m, j) => ({ j, d: Math.hypot(m.x - n.x, m.y - n.y) })).filter((o) => o.j !== i && o.d < 360).sort((a, b) => a.d - b.d).slice(0, 3);
    near.forEach((o) => { if (!S.edges.some(([a, b]) => (a === i && b === o.j) || (a === o.j && b === i))) S.edges.push([i, o.j]); });
  });
  S.dust = Array.from({ length: 220 }, () => ({ x: r() * 1920, y: r() * 1080, f: 0.3 + r() * 1.2, ph: r() * TAU, s: 1 + r() * 1.6 }));
}

// ---- b1 helpers -------------------------------------------------------------------------
function nucleon(g, x, y, r, type, a = 1, wob = 0) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const hi = type === 0 ? ['#ffc9b8', '#e8452e', '#7a1208'] : ['#dbe8ff', '#6f8fd6', '#25397c'];
  glowAt(g, x, y, r * 2.6, type === 0 ? '#ff7a5a' : '#7ea6ff', 0.4 * a);
  ctx.save();
  ctx.globalAlpha = Math.min(1, a);
  const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  gr.addColorStop(0, hi[0]); gr.addColorStop(0.55, hi[1]); gr.addColorStop(1, hi[2]);
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(x + wob, y, r, 0, TAU);
  ctx.fill();
  if (r > 20) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = `800 ${r * 0.95}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (type === 0) ctx.fillText('+', x + wob, y + 1);
  }
  ctx.restore();
}

function earlyBg(g, t, heat) {
  backdrop(g, t, {
    seed: 's02-bg', c0: '#0a0203', c1: '#150403', stars: 0,
    neb: [{ seed: 's02-early', colors: ['#0a0100', '#4a0c05', '#b3260c', '#e65a1e'], a: 0.65 * heat + 0.2, density: 0.7, spin: 0.01 },
      { seed: 's02-early2', colors: ['#0a0100', '#4a0c05', '#b3260c', '#e65a1e'], a: 0.4 * heat + 0.1, density: 0.55, spin: -0.012, x: 1200, y: 400 }],
  });
}

// ---- b2 helpers -------------------------------------------------------------------------
function atomIcon(g, x, y, r, t, tilt, sp, a, nucleus = '#ff9a5a') {
  if (a <= 0) return;
  const ctx = g.ctx;
  glowAt(g, x, y, r * 2.4, '#ffb070', 0.35 * a);
  ctx.save();
  ctx.globalAlpha = Math.min(1, a);
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.strokeStyle = 'rgba(190,230,255,0.75)';
  ctx.lineWidth = Math.max(1.5, r * 0.07);
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.42, 0, 0, TAU);
  ctx.stroke();
  const ng = ctx.createRadialGradient(-r * 0.05, -r * 0.05, 0, 0, 0, r * 0.2);
  ng.addColorStop(0, '#ffe6c8'); ng.addColorStop(1, nucleus);
  ctx.fillStyle = ng;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, TAU);
  ctx.fill();
  const ea = t * sp;
  const ex = Math.cos(ea) * r, ey = Math.sin(ea) * r * 0.42;
  ctx.restore();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.globalAlpha = Math.min(1, a);
  ctx.fillStyle = '#7fe0ff';
  ctx.shadowColor = '#7fe0ff';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(ex, ey, Math.max(3, r * 0.14), 0, TAU);
  ctx.fill();
  ctx.restore();
}

// ---- b3 helpers -------------------------------------------------------------------------
function oval(g, a) {
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.5;
  const A = MAP_W / 2, B = MAP_H / 2;
  ctx.translate(MAP_CX, MAP_CY);
  for (const k of [-2 / 3, -1 / 3, 1 / 3, 2 / 3]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, A * Math.abs(k), B, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, -B); ctx.lineTo(0, B); ctx.moveTo(-A, 0); ctx.lineTo(A, 0); ctx.stroke();
  for (const phi of [Math.PI / 6, Math.PI / 3]) {
    let th = phi;
    for (let i = 0; i < 12; i++) th -= (2 * th + Math.sin(2 * th) - Math.PI * Math.sin(phi)) / (2 + 2 * Math.cos(2 * th));
    const y = B * Math.sin(th), hw = A * Math.cos(th);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-hw, s * y); ctx.lineTo(hw, s * y); ctx.stroke(); }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, A, B, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

function oldTV(g, t, x, y, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = Math.min(1, a);
  // antenna
  ctx.strokeStyle = '#b8a890'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 180, y + 8); ctx.lineTo(x + 110, y - 90); ctx.moveTo(x + 180, y + 8); ctx.lineTo(x + 250, y - 90); ctx.stroke();
  // body
  const bg = ctx.createLinearGradient(x, y, x, y + 250);
  bg.addColorStop(0, '#7a5a3a'); bg.addColorStop(1, '#46301c');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(x, y, 360, 250, 30); ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,190,0.35)'; ctx.lineWidth = 3; ctx.stroke();
  // screen with static
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 22, y + 24, 250, 202, 24); ctx.clip();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tvFrame(g, Math.floor(t * 12) % 6), x + 22, y + 24, 250, 202);
  const sg = ctx.createRadialGradient(x + 147, y + 125, 40, x + 147, y + 125, 170);
  sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = sg; ctx.fillRect(x + 22, y + 24, 250, 202);
  ctx.restore();
  // knobs
  ctx.fillStyle = '#d8c8a8';
  for (const ky of [60, 120]) { ctx.beginPath(); ctx.arc(x + 316, y + ky, 22, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#4a3220';
  for (let i = 0; i < 4; i++) ctx.fillRect(x + 296, y + 168 + i * 12, 40, 4);
  ctx.restore();
  glowAt(g, x + 147, y + 125, 260, '#bcd4ff', 0.18 * a);
}

export default {
  id: 'c01s02',
  explore: [
    { id: 'c01s02x3', from: 0, to: 0, at: { x: 600, y: 480, r: 100 } },
    { id: 'c01s02x1', from: 1, to: 1, at: { x: 1380, y: 560, r: 170 } },
    { id: 'c01s02x2', from: 2, to: 2, at: { x: 270, y: 625, r: 150 } },
  ],
  images: {},
  ambient: { name: 'hum', vol: 0.16 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 11, hint: 'Bấm vào các hạt nhỏ', hotspot: { x: 960, y: 640 },
      sfx: [{ at: 4.6, name: 'pop', opts: { vol: 0.7 } }, { at: 7.6, name: 'pop', opts: { vol: 0.7 } }, { at: 1.2, name: 'sparkle', opts: { vol: 0.25 } }] },
    { id: 'b2', duration: 11, hint: 'Bấm để thấy sương tan', hotspot: { x: 1290, y: 560 },
      sfx: [{ at: 3.2, name: 'sparkle', opts: { vol: 0.4 } }, { at: 6.4, name: 'chime', opts: { vol: 0.8 } }, { at: 6.5, name: 'whoosh', opts: { vol: 0.35 } }] },
    { id: 'b3', duration: 11, hint: 'Bấm để nghe tiếng vang ánh sáng', hotspot: { x: 960, y: 480 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.3 } }, { at: 3.0, name: 'chime', opts: { vol: 0.6 } }, { at: 6.6, name: 'pop', opts: { vol: 0.4 } }] },
    { id: 'b4', duration: 11, hint: 'Bấm vào bóng tối', hotspot: { x: 1090, y: 440 },
      sfx: [{ at: 0.2, name: 'hum', opts: { dur: 8, vol: 0.2 } }] },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    const ctx = g.ctx;

    // ====================== intro + b1: nuclei form ======================
    if (b <= 0) {
      const tt = b < 0 ? t * 0.5 : t;           // intro: gentle, nothing snaps yet
      withDrift(g, g.time, 'c01s02-b1', 0.03, () => {
        earlyBg(g, g.time, 0.55);
        // free nucleons in depth (blurred feel through low alpha + big halos)
        for (const q of S.free) {
          const x = (((q.x + q.vx * g.time) % 2000) + 2000) % 2000 - 40, y = q.y + Math.sin(g.time * q.f + q.ph) * 26;
          nucleon(g, x, y, q.r, q.type, q.a * 0.8);
        }
      });
      g.fx.fall({ seed: 's02-ember', count: 70, t: g.time, kind: 'ember', alpha: 0.45 });
      // hydrogen = one proton
      const hp = b < 0 ? 0 : g.p(t, 0.4, 1.4, 'outBack');
      const hy = S.hydro.y + Math.sin(g.time * 1.1) * 8;
      if (b < 0) nucleon(g, S.hydro.x, hy, 34, 0, 1);
      else {
        nucleon(g, S.hydro.x, hy, 34 * (0.6 + 0.4 * hp), 0, 1);
      }
      // helium nuclei assemble
      S.he.forEach((h, k) => {
        h.parts.forEach((q, i) => {
          const pp = b < 0 ? 0 : g.p(t, h.t0 + q.dl, h.t0 + q.dl + 2.4, 'inOutCubic');
          const done = g.p(t, h.t0 + 2.4 + 0.66, h.t0 + 3.1);
          const wob = Math.sin(g.time * 3 + i * 1.7) * 2.2 * done;
          nucleon(g, g.lerp(q.sx, h.x + q.dx, pp) + wob, g.lerp(q.sy, h.y + q.dy, pp), 30, q.type, 1);
        });
        const snap = h.t0 + 3.1;
        if (b === 0 && t >= snap) {
          const sp = (t - snap) / 1.2;
          g.fx.shockwave(h.x, h.y, sp, 220, '#ffe0b0', 20);
          glowAt(g, h.x, h.y, 150 * (1 - Math.min(1, sp)) + 90, '#ffd9a0', 0.7 * (1 - Math.min(1, sp * 0.8)));
        }
      });
      if (b < 0) {
        // intro: the two clusters hint at the story (not yet formed) + title
        g.text.era('Vài phút sau Vụ Nổ Lớn', g.p(t, 0.4, 1.6), { sub: 'Hạt và nguyên tử đầu tiên' });
        return;
      }
      g.text.era('Vài phút sau Vụ Nổ Lớn', g.p(t, 0, 0.8) * (1 - g.p(t, 5, 6)), { sub: 'Hạt và nguyên tử đầu tiên' });
      // legend
      const la = g.p(t, 0.6, 1.6);
      if (la > 0) {
        nucleon(g, 1560, 118, 22, 0, la); nucleon(g, 1560, 176, 22, 1, la);
        g.text.label('proton', 1600, 118, { size: 36, align: 'left', alpha: la });
        g.text.label('neutron', 1600, 176, { size: 36, align: 'left', alpha: la });
      }
      g.text.label('Hạt nhân hydro: 1 proton', S.hydro.x, S.hydro.y + 78, { size: 38, color: '#ffd9c8', alpha: g.p(t, 1.2, 2.2), box: true });
      const he1 = S.he[0], he2 = S.he[1];
      g.text.label('Hạt nhân heli: 2 proton + 2 neutron', he1.x, he1.y - 108, { size: 38, color: '#ffe9c0', alpha: g.p(t, he1.t0 + 3.2, he1.t0 + 4.2), box: true });
      g.text.label('Lại thêm một hạt nhân heli!', he2.x, he2.y - 108, { size: 38, color: '#ffe9c0', alpha: g.p(t, he2.t0 + 3.2, he2.t0 + 4.2), box: true });
      return;
    }

    // ====================== b2: 380,000 years — atoms and the first light ======================
    if (b === 1) {
      const fog = 1 - g.p(t, 6.0, 9.2, 'inOutSine');
      const lf = g.p(t, 6.0, 8.2, 'inOutCubic');                    // light freedom
      withDrift(g, g.time, 'c01s02-b2', 0.03, () => {
        backdrop(g, g.time, { seed: 's02-b2', c0: '#0a0305', c1: '#12060a', stars: 0,
          neb: [{ seed: 's02-early', colors: ['#0a0100', '#4a0c05', '#b3260c', '#e65a1e'], a: 0.5 * fog + 0.2, density: 0.7, spin: 0.01 }] });
        // atoms (appear from 3 s, captured electrons orbit them)
        for (const a of S.atoms) {
          const ap = g.p(t, 3 + a.dl, 3 + a.dl + 1.2, 'outBack');
          if (ap > 0) atomIcon(g, a.x, a.y + Math.sin(g.time * 0.6 + a.dl * 3) * 6, a.rr * ap, g.time, a.tilt, a.sp, 0.9);
        }
      });
      // free electrons (before capture) streak around, then fly into atoms
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#7fe0ff';
      ctx.globalAlpha = 0.85 * (1 - g.p(t, 2.6, 4.6));
      ctx.beginPath();
      for (const e of S.elec) {
        if (e.dl > t - 2.2 + 2.6) { /* all free before 2.6 s */ }
        const ex = e.x + Math.sin(t * e.f1 + e.p1) * 90, ey = e.y + Math.cos(t * e.f2 + e.p2) * 70;
        const px = e.x + Math.sin((t - 0.07) * e.f1 + e.p1) * 90, py = e.y + Math.cos((t - 0.07) * e.f2 + e.p2) * 70;
        ctx.moveTo(px, py); ctx.lineTo(ex, ey);
      }
      ctx.stroke();
      ctx.restore();
      // photons: zig-zag trapped inside the fog, then stream out
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (const ph of S.photons) {
        const jit = 1 - lf;
        const dx = Math.cos(ph.a) * ph.v * Math.max(0, t - 6.0) * lf, dy = Math.sin(ph.a) * ph.v * Math.max(0, t - 6.0) * lf;
        const x1 = ph.x + Math.sin(t * ph.f1 + ph.p1) * 38 * jit + dx, y1 = ph.y + Math.cos(t * ph.f2 + ph.p2) * 38 * jit + dy;
        const len = 0.06 + lf * 0.35;
        const x0 = x1 - Math.cos(ph.a) * ph.v * len * lf - Math.sin((t - 0.06) * ph.f1 + ph.p1) * 0 + (Math.sin((t - 0.06) * ph.f1 + ph.p1) - Math.sin(t * ph.f1 + ph.p1)) * 38 * jit;
        const y0 = y1 - Math.sin(ph.a) * ph.v * len * lf + (Math.cos((t - 0.06) * ph.f2 + ph.p2) - Math.cos(t * ph.f2 + ph.p2)) * 38 * jit;
        ctx.globalAlpha = 0.85 * Math.min(1, 0.55 + lf);
        ctx.strokeStyle = lf > 0.5 ? '#fff4d0' : '#ffd890';
        ctx.lineWidth = 2 + lf * 1.2;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
      ctx.restore();
      // the glowing fog (veil)
      if (fog > 0.01) {
        const cv = g.fx.nebula('s02-fog', { w: 1024, h: 768, colors: ['#3a1204', '#d8741e', '#ffd890', '#fff8ea'], density: 0.85, scale: 1.3, warp: 1 });
        ctx.save();
        ctx.fillStyle = `rgba(255,170,90,${0.42 * fog})`;
        ctx.fillRect(0, 0, g.W, g.H);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.85 * fog;
        ctx.translate(960, 540);
        ctx.rotate(0.03 * g.time);
        ctx.drawImage(cv, -1400, -900, 2800, 1800);
        ctx.restore();
      }
      // freed light: rays + glow
      if (lf > 0) {
        g.fx.rays(960, 540, { count: 18, length: 1500, alpha: 0.2 * lf * (1 - 0.4 * g.p(t, 9, 11)), t: g.time, color: '#fff0c8', spread: 0.04, seed: 5 });
        glowAt(g, 960, 540, 700, '#ffcf8a', 0.25 * lf);
      }
      // featured big atom
      const bp = g.p(t, 4.6, 5.8, 'outBack');
      if (bp > 0) {
        const bx = 1360, by = 560;
        ctx.save();
        ctx.fillStyle = `rgba(6,8,20,${0.62 * Math.min(1, bp)})`;
        ctx.beginPath(); ctx.arc(bx, by, 250 * bp, 0, TAU); ctx.fill();
        ctx.strokeStyle = `rgba(255,214,150,${0.6 * Math.min(1, bp)})`; ctx.lineWidth = 3; ctx.stroke();
        ctx.restore();
        atomIcon(g, bx, by, 190 * bp, g.time, -0.3, 2.4, Math.min(1, bp));
        g.text.label('Nguyên tử đầu tiên!', bx, by - 290, { size: 48, color: '#ffe9c0', alpha: g.p(t, 5.2, 6.2) });
        g.text.label('electron', bx + 100, by + 140, { size: 32, color: '#9fe8ff', alpha: g.p(t, 6, 7), line: { x: bx + 40, y: by + 60 } });
        g.text.label('hạt nhân', bx - 210, by + 130, { size: 32, color: '#ffc890', alpha: g.p(t, 6, 7), line: { x: bx - 8, y: by + 6 } });
      }
      g.text.label('Sau 380.000 năm', 560, 150, { size: 60, color: '#fff2d8', alpha: g.p(t, 0.3, 1.3) });
      g.text.label('Màn sương sáng: ánh sáng bị mắc kẹt', 560, 222, { size: 40, color: '#ffd9a8', alpha: g.p(t, 1.2, 2.2) * (1 - g.p(t, 4.8, 5.6)), align: 'center' });
      g.text.label('Ánh sáng lần đầu bay đi tự do!', 560, 224, { size: 46, color: '#ffffff', alpha: g.p(t, 7.2, 8.4), box: true });
      g.fx.flash(0.5 * (1 - g.p(t, 6.0, 6.8, 'outQuad')) * g.p(t, 5.9, 6.0, 'linear'), '#fff3d0');
      return;
    }

    // ====================== b3: the cosmic microwave background ======================
    if (b === 2) {
      withDrift(g, g.time, 'c01s02-b3', 0.02, () => {
        backdrop(g, g.time, { seed: 's02-b3', c0: '#02030a', c1: '#070920', stars: 260,
          neb: [{ seed: 's02-cmbneb', colors: ['#02030a', '#10163a', '#2a2a6a'], a: 0.5, density: 0.55, spin: 0.004 }] });
      });
      // echo waves converge on the viewer
      const ep = g.p(t, 0, 3.6, 'inOutSine');
      if (ep < 1) {
        for (let k = 0; k < 4; k++) {
          const u = ((ep * 1.2 + k * 0.25) % 1);
          const r = 1300 * (1 - u) + 40;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.sin(Math.PI * u) * 0.55 * (1 - ep * 0.5);
          ctx.strokeStyle = '#ffd890';
          ctx.lineWidth = 6 * (1 - u) + 1.5;
          ctx.beginPath(); ctx.ellipse(MAP_CX, MAP_CY, r, r * 0.62, 0, 0, TAU); ctx.stroke();
          ctx.restore();
        }
        for (const s of S.echo) {
          const u = 1 - ((ep * 1.1 + s.d) % 1);
          const x = MAP_CX + Math.cos(s.a) * 1200 * u, y = MAP_CY + Math.sin(s.a) * 720 * u;
          glowAt(g, x, y, 10 * s.s, '#ffe0a0', 0.8 * (1 - ep * 0.6));
        }
      }
      // reveal the map (circular wipe grows from the centre)
      const rv = g.p(t, 2.4, 5.0, 'outCubic');
      if (rv > 0) {
        const map = cmbLayer(g);
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(MAP_CX, MAP_CY, (MAP_W / 2 + 80) * rv, (MAP_H / 2 + 80) * rv, 0, 0, TAU);
        ctx.clip();
        ctx.globalAlpha = Math.min(1, rv * 1.6);
        ctx.drawImage(map, MAP_CX - MAP_W / 2, MAP_CY - MAP_H / 2);
        ctx.restore();
        glowAt(g, MAP_CX, MAP_CY, 760, '#6a8cff', 0.12 * rv);
        oval(g, g.p(t, 3.4, 4.6));
      }
      g.text.label('Bản đồ ánh sáng đầu tiên của vũ trụ', MAP_CX, 112, { size: 48, color: '#fff2d8', alpha: g.p(t, 3.4, 4.4) });
      const la = g.p(t, 4.6, 5.6);
      if (la > 0) {
        ctx.save();
        ctx.globalAlpha = la;
        for (const [x, col] of [[560, '#2f6bd9'], [1100, '#ffc65a']]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, 800, 14, 0, TAU); ctx.fill(); }
        ctx.restore();
        g.text.label('đốm xanh: hơi lạnh hơn', 584, 800, { size: 34, align: 'left', alpha: la });
        g.text.label('đốm cam đỏ: hơi nóng hơn', 1124, 800, { size: 34, align: 'left', alpha: la });
      }
      // old TV + static
      const tp = g.p(t, 6.2, 7.4, 'outCubic');
      if (tp > 0) {
        const tx = -420 + 510 * tp;
        oldTV(g, g.time, tx, 500, tp);
        g.text.label('Nhiễu tivi cũ', tx + 180, 790, { size: 38, color: '#e8dcc0', alpha: g.p(t, 7.2, 8.2), box: true });
        arrow(g, tx + 380, 520, 560, 430, { color: '#ffe0a0', alpha: g.p(t, 8.2, 9.2) * 0.9, w: 5, head: 22 });
      }
      return;
    }

    // ====================== b4: the Dark Ages ======================
    {
      const pull = g.p(t, 0, 14, 'inOutSine') * 0.1 + 0.002 * Math.max(0, t - 14);
      withDrift(g, g.time, 'c01s02-b4', 0.025, () => {
        backdrop(g, g.time, { seed: 's02-b4', c0: '#010108', c1: '#050412', stars: 0,
          neb: [{ seed: 's02-dk1', colors: ['#03020a', '#1a1038', '#3a2466', '#6a4a9a'], a: 0.55, density: 0.62, spin: 0.006, x: 800, y: 500 },
            { seed: 's02-dk2', colors: ['#02050a', '#0c2430', '#1d4a58', '#3a7a86'], a: 0.42, density: 0.6, spin: -0.005, x: 1250, y: 600 },
            { seed: 's02-dk3', colors: ['#050208', '#2a1430', '#5a2a56'], a: 0.3, density: 0.5, spin: 0.003, x: 900, y: 250 }] });
        // dim speckles
        ctx.save();
        ctx.fillStyle = '#9a8cff';
        for (const d of S.dust) {
          const k = 0.5 + 0.5 * Math.sin(g.time * d.f + d.ph);
          ctx.globalAlpha = 0.28 * k * k;
          ctx.fillRect(d.x, d.y, d.s, d.s);
        }
        ctx.restore();
      });
      // cosmic web: nodes drift toward the centre of mass, filaments brighten
      const cx = 960, cy = 480;
      const pos = S.nodes.map((n) => ({ x: n.x + (cx - n.x) * pull * n.m, y: n.y + (cy - n.y) * pull * n.m + Math.sin(g.time * 0.4 + n.ph) * 6, m: n.m }));
      const wa = g.p(t, 1.5, 6);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      // soft wispy filaments (not straight polylines): each edge is an S-shaped cubic with a slow sway,
      // drawn as three stacked strokes (wide haze, mid glow, thin bright core)
      let ek = 0;
      for (const [i, j] of S.edges) {
        ek++;
        const dx = pos[j].x - pos[i].x, dy = pos[j].y - pos[i].y;
        const len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
        const sway = Math.sin(g.time * 0.35 + ek * 1.7);
        const o1 = len * (0.09 + 0.04 * sway) * (((i * 7 + j * 3) % 2) ? 1 : -1);
        const o2 = -o1 * 0.8;
        const c1x = pos[i].x + dx * 0.33 + nx * o1, c1y = pos[i].y + dy * 0.33 + ny * o1;
        const c2x = pos[i].x + dx * 0.68 + nx * o2, c2y = pos[i].y + dy * 0.68 + ny * o2;
        const path = () => { ctx.beginPath(); ctx.moveTo(pos[i].x, pos[i].y); ctx.bezierCurveTo(c1x, c1y, c2x, c2y, pos[j].x, pos[j].y); ctx.stroke(); };
        ctx.lineCap = 'butt';
        ctx.strokeStyle = `rgba(120,100,230,${0.05 * wa})`; ctx.lineWidth = 30; path();
        ctx.strokeStyle = `rgba(150,130,255,${0.08 * wa})`; ctx.lineWidth = 11; path();
        ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(210,200,255,${0.17 * wa})`; ctx.lineWidth = 1.6; path();
      }
      ctx.restore();
      pos.forEach((q, i) => glowAt(g, q.x, q.y, 70 + 50 * q.m, i % 3 === 0 ? '#4aa8b8' : '#8a6ad8', 0.22 + 0.2 * wa * q.m));
      g.text.era('Thời kỳ Tối Tăm', g.p(t, 0, 1) * (1 - g.p(t, 6, 7)), { sub: 'Chưa có ngôi sao nào' });
      const lab = (txt, q, dy, col, t0) => {
        const lx = Math.max(300, Math.min(1620, q.x)), ly = Math.max(300, Math.min(820, q.y + dy));
        g.text.label(txt, lx, ly, { size: 38, color: col, alpha: g.p(t, t0, t0 + 1) * (1 - g.p(t, 8, 9)), line: { x: q.x, y: q.y }, box: true });
      };
      lab('đám mây khí hydro', pos[2], -120, '#d4c8ff', 2.2);
      lab('đám mây khí heli', pos[11], 130, '#bdf0f4', 3.2);
      const ga = g.p(t, 6, 7.2);
      if (ga > 0) {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + 0.5;
          arrow(g, cx + Math.cos(a) * 520, cy + Math.sin(a) * 340, cx + Math.cos(a) * 380, cy + Math.sin(a) * 248, { color: '#d8ccff', alpha: 0.7 * ga, w: 5, head: 22 });
        }
        g.text.label('Lực hấp dẫn kéo các đám mây lại gần nhau', 960, 170, { size: 46, color: '#efe8ff', alpha: ga, box: true });
      }
    }
  },
};
