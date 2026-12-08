/**
 * scenes/c02/_lib.js — chapter-2 ("Mặt Trời & Trái Đất") helpers shared by c02s01..c02s05.
 *
 * Role:      code-drawn space and young-Earth art: cached glow sprites, cosmic backdrop, lit
 *            sphere planets (drawn + photo with terminator), the Sun photo disc, a rotating
 *            magma globe (pre-baked tileable lava texture, strip-mapped onto a sphere), lumpy
 *            rocks / planet embryos, meteors, volcano silhouettes, a lava plain with crust
 *            plates, chips, arrows. Helpers marked "(from c01)" / "(from c05)" are COPIES of
 *            the approved chapter-1 / chapter-5 helpers (never imported, never edited there).
 * Inputs:    the render API `g` (spec §3.2) and plain numbers/colours in logical 1920×1080 px.
 *            Table builders take seeds and are called from a scene's init(S, g) or lazily
 *            (memoised, read-only after creation).
 * Outputs:   draws on g.ctx; builders return plain arrays/objects.
 * Invariants: pure and deterministic (seeded rng only — no Math.random / Date / DOM except
 *            offscreen canvases); every draw restores the ctx state it changes; static art is
 *            baked through g.layer (one build per scene bundle); counts are kept so one frame
 *            stays under ~2,000 drawn particles (thin your own loops with g.quality).
 * Failure:   alpha <= 0 / radius <= 0 draws nothing; unknown colours fall back to white (the
 *            engine's parser decides); missing planet photos are the engine's placeholder.
 */
import { rng } from '../../js/core/rng.js';

export const TAU = Math.PI * 2;
export const W = 1920, H = 1080;
export const FONT = '"Segoe UI", system-ui, sans-serif';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sm = (x) => x * x * (3 - 2 * x);

/** css rgba() from any colour the engine understands (from c01). */
export function rgba(g, color, a = 1) {
  return g.mix(color, color, 0).replace('rgb(', 'rgba(').replace(')', `,${a})`);
}

/** Cached 64 px soft glow sprite for `color` (from c01). */
export function soft(g, color = '#ffffff') {
  return g.layer('c02:soft:' + color, 64, 64, (c) => {
    const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba(g, color, 1));
    gr.addColorStop(0.22, rgba(g, color, 0.6));
    gr.addColorStop(0.55, rgba(g, color, 0.14));
    gr.addColorStop(1, rgba(g, color, 0));
    c.fillStyle = gr;
    c.fillRect(0, 0, 64, 64);
  });
}

/** Cached 64 px soft DARK blob (source-over) — used to dim stars behind a dark cloud. */
export function dark(g, color = '#03040a') {
  return g.layer('c02:dark:' + color, 64, 64, (c) => {
    const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba(g, color, 1));
    gr.addColorStop(0.5, rgba(g, color, 0.55));
    gr.addColorStop(1, rgba(g, color, 0));
    c.fillStyle = gr;
    c.fillRect(0, 0, 64, 64);
  });
}

/** Cached 96 px soft smoke puff (source-over, gentle falloff, no bright core). */
export function puffSprite(g, color = '#d8d4d8') {
  return g.layer('c02:puff:' + color, 96, 96, (c) => {
    const gr = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    gr.addColorStop(0, rgba(g, color, 0.55));
    gr.addColorStop(0.45, rgba(g, color, 0.32));
    gr.addColorStop(1, rgba(g, color, 0));
    c.fillStyle = gr;
    c.fillRect(0, 0, 96, 96);
  });
}

/** Additive glow blob (from c01). */
export function glowAt(g, x, y, r, color = '#ffffff', a = 1) {
  if (a <= 0 || r <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(soft(g, color), x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** Draw fn through the documentary camera drift (from c01). */
export function withDrift(g, t, seed, amp, fn) {
  const d = g.drift(t, seed, amp);
  g.camera({ x: d.x, y: d.y, zoom: d.zoom }, fn);
}

/** Cosmic backdrop: gradient + additive nebula layers + twinkling stars (from c01). */
export function backdrop(g, t, o = {}) {
  const { seed = 'bg', c0 = '#02030a', c1 = '#070a1f', neb = [], stars = 420, starA = 1,
    drift = { x: -6, y: 1.5 }, twinkle = 0.6, starColor = '#ffffff' } = o;
  const ctx = g.ctx;
  const gr = ctx.createLinearGradient(0, -200, 0, g.H + 200);
  gr.addColorStop(0, c0);
  gr.addColorStop(1, c1);
  ctx.fillStyle = gr;
  ctx.fillRect(-500, -400, g.W + 1000, g.H + 800);
  for (const n of neb) {
    const cv = g.fx.nebula(n.seed, { w: 1024, h: 768, colors: n.colors, density: n.density ?? 0.6, scale: n.scale ?? 1, warp: n.warp ?? 1 });
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = n.a ?? 0.5;
    ctx.translate(n.x ?? g.W / 2, n.y ?? g.H / 2);
    if (n.rot || n.spin) ctx.rotate((n.rot || 0) + (n.spin || 0) * t);
    const dw = n.dw || 2600, dh = n.dh || 1700;
    ctx.drawImage(cv, -dw / 2 + (n.vx || 0) * t, -dh / 2, dw, dh);
    ctx.restore();
  }
  if (stars > 0 && starA > 0) {
    g.fx.starfield({ seed, count: stars, t, drift, twinkle, alpha: starA, depth: 1, color: starColor,
      area: { x: -300, y: -200, w: g.W + 600, h: g.H + 400 } });
  }
}

/** Straight arrow with a head at (x1,y1) (from c01). */
export function arrow(g, x0, y0, x1, y1, o = {}) {
  const { color = '#ffffff', w = 4, alpha = 1, head = 16 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - Math.cos(a) * head * 0.6, y1 - Math.sin(a) * head * 0.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - Math.cos(a - 0.45) * head, y1 - Math.sin(a - 0.45) * head);
  ctx.lineTo(x1 - Math.cos(a + 0.45) * head, y1 - Math.sin(a + 0.45) * head);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Pill-shaped chip with text (from c05, icon prefix optional). */
export function chip(g, text, x, y, o = {}) {
  const { size = 34, color = '#fff', bg = 'rgba(8,12,24,0.66)', border = '#ffb347', alpha = 1, align = 'center', icon = '' } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.font = `700 ${size}px ${FONT}`;
  const label = (icon ? icon + ' ' : '') + text;
  const w = ctx.measureText(label).width + size * 1.1;
  const h = size * 1.55;
  const bx = align === 'center' ? x - w / 2 : align === 'left' ? x : x - w;
  ctx.fillStyle = bg;
  ctx.strokeStyle = rgba(g, border, 0.8);
  ctx.lineWidth = 2.5;
  const rr = h / 2;
  ctx.beginPath();
  ctx.moveTo(bx + rr, y - h / 2);
  ctx.arcTo(bx + w, y - h / 2, bx + w, y + h / 2, rr);
  ctx.arcTo(bx + w, y + h / 2, bx, y + h / 2, rr);
  ctx.arcTo(bx, y + h / 2, bx, y - h / 2, rr);
  ctx.arcTo(bx, y - h / 2, bx + w, y - h / 2, rr);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + w / 2, y + 1);
  ctx.restore();
  return w;
}

/** Glass card (rounded rect) used for insets. */
export function card(g, x, y, w, h, o = {}) {
  const { alpha = 1, border = '#ffb347', fill = 'rgba(8,10,28,0.74)', r = 24 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.fillStyle = fill;
  ctx.strokeStyle = rgba(g, border, 0.7);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// tileable value noise (module-level, deterministic; no tables to keep)
// ---------------------------------------------------------------------------------------
function hash2(i, j, s) {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(s | 0, 1103515245);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Value noise, periodic in u (u in 0..1 wraps after fx cells). */
function vnoise(u, v, fx, fy, s) {
  const x = u * fx, y = v * fy;
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = sm(x - xi), yf = sm(y - yi);
  const x0 = ((xi % fx) + fx) % fx, x1 = (x0 + 1) % fx;
  const a = hash2(x0, yi, s), b = hash2(x1, yi, s), c = hash2(x0, yi + 1, s), d = hash2(x1, yi + 1, s);
  return (a + (b - a) * xf) * (1 - yf) + (c + (d - c) * xf) * yf;
}

/** Tileable fBm in u. px,py = cells of the first octave. */
export function tfbm(u, v, px, py, oct, s) {
  let sum = 0, amp = 0.5, norm = 0;
  for (let o = 0; o < oct; o++) {
    sum += amp * vnoise(u, v, px << o, py << o, s + o * 17);
    norm += amp;
    amp *= 0.5;
  }
  return sum / norm;
}

const smooth = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1));

// ---------------------------------------------------------------------------------------
// magma globe (young Earth): baked crust + emissive lava textures, strip-mapped on a sphere
// ---------------------------------------------------------------------------------------
const TW = 1024;

/** One 1536×1024 canvas: crust albedo on the top half, emissive lava on the bottom half (tile repeated 1.5×). */
export function magmaTex(g) {
  const th = g.quality < 0.6 ? 256 : 384;           // texture height (low quality bakes a smaller map)
  return g.layer('c02:magmaTex:' + th, TW + 512, th * 2, (c) => bakeMagma(c, th));
}

function bakeMagma(c, TH) {
  const doc = c.canvas.ownerDocument;
  const tile = doc.createElement('canvas');
  tile.width = TW; tile.height = TH * 2;
  const tc = tile.getContext('2d');
  const img = tc.createImageData(TW, TH * 2);
  const d = img.data;
  for (let y = 0; y < TH; y++) {
    const v = y / TH;
    for (let x = 0; x < TW; x++) {
      const u = x / TW;
      const n1 = tfbm(u, v, 4, 2, 3, 11);            // large provinces
      const n2 = tfbm(u, v, 8, 4, 3, 23);            // main cracks
      const n3 = tfbm(u, v, 16, 8, 3, 41);           // fine detail
      const n4 = tfbm(u, v, 24, 12, 3, 77);          // fine cracks
      const ridge = 1 - Math.abs(2 * n2 - 1);
      const ridge2 = 1 - Math.abs(2 * n4 - 1);
      const crack = Math.max(smooth(0.84, 0.95, ridge), 0.7 * smooth(0.9, 0.97, ridge2));
      const sea = smooth(0.37, 0.29, n1) * (0.5 + 0.5 * smooth(0.3, 0.6, n3)); // lava lakes with skin patches
      const i = (y * TW + x) * 4;
      // crust (top half)
      const k = clamp(0.05 + 1.1 * n1 + 0.9 * (n3 - 0.5), 0, 1);
      d[i] = 18 + 70 * k; d[i + 1] = 9 + 34 * k; d[i + 2] = 6 + 24 * k; d[i + 3] = 255;
      // emissive lava (bottom half): deep red -> orange -> a little yellow only in the hottest cores
      const m = clamp(Math.max(crack, sea * 0.92), 0, 1);
      const hot = clamp(0.25 + 0.75 * Math.max(sea, crack * 0.8) * (0.5 + 0.9 * n3), 0, 1);
      const j = ((y + TH) * TW + x) * 4;
      d[j] = 190 + 65 * hot;
      d[j + 1] = 30 + 150 * Math.pow(hot, 2.4);
      d[j + 2] = 8 + 50 * Math.pow(hot, 4);
      d[j + 3] = m * 255;
    }
  }
  tc.putImageData(img, 0, 0);
  c.drawImage(tile, 0, 0);
  c.drawImage(tile, 0, 0, 512, TH * 2, TW, 0, 512, TH * 2);
}

/**
 * Rotating molten globe. o: {spin (turns/s, default 0.012), phase (0..1), lava (0..1 emissive
 * strength), glow (0..1 halo), light:[lx,ly] (unit-ish vector TO the light, default upper-left),
 * alpha}
 */
export function magmaGlobe(g, x, y, r, t, o = {}) {
  const { spin = 0.012, phase = 0, lava = 1, glow = 1, light = [-0.55, -0.45], alpha = 1 } = o;
  if (r <= 1 || alpha <= 0) return;
  const ctx = g.ctx;
  const tex = magmaTex(g);
  const TH = tex.height / 2;
  const off = (((phase + spin * t) % 1) + 1) % 1;
  if (glow > 0) {
    glowAt(g, x, y, r * 2.1, '#ff5a14', 0.34 * glow * alpha);
    glowAt(g, x, y, r * 1.45, '#ff7a22', 0.3 * glow * alpha);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.clip();
  const N = g.quality < 0.8 ? 28 : 48;
  const sc = g.scale || 1;
  // strips share exact device-pixel boundaries: no gaps (source-over) and no doubled light (lighter)
  const edge = (n) => Math.round((x + n * r) * sc) / sc;
  const strips = (sy, a, pad) => {
    ctx.globalAlpha = alpha * a;
    for (let i = 0; i < N; i++) {
      const n0 = -1 + (2 * i) / N, n1 = -1 + (2 * (i + 1)) / N;
      const a0 = Math.asin(n0), a1 = Math.asin(n1);
      const sx = ((off + a0 / TAU) * TW + TW + TW / 4) % TW;
      const sw = ((a1 - a0) / TAU) * TW;
      const dx0 = edge(n0), dx1 = edge(n1);
      ctx.drawImage(tex, sx, sy, sw, TH, dx0, y - r, dx1 - dx0 + pad, r * 2);
    }
  };
  strips(0, 1, 1 / sc);
  // terminator shading on the crust (dark away from the light)
  const lx = light[0], ly = light[1];
  ctx.globalAlpha = alpha;
  const sh = ctx.createRadialGradient(x + lx * r * 0.45, y + ly * r * 0.45, r * 0.1, x, y, r * 1.12);
  sh.addColorStop(0, 'rgba(0,0,0,0)');
  sh.addColorStop(0.55, 'rgba(0,0,0,0.18)');
  sh.addColorStop(1, 'rgba(0,0,0,0.78)');
  ctx.fillStyle = sh;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalCompositeOperation = 'lighter';
  strips(TH, lava, 0);
  ctx.globalCompositeOperation = 'source-over';
  // limb darkening
  ctx.globalAlpha = alpha;
  const lm = ctx.createRadialGradient(x, y, r * 0.7, x, y, r);
  lm.addColorStop(0, 'rgba(20,4,0,0)');
  lm.addColorStop(1, `rgba(20,4,0,${0.55 - 0.25 * lava})`);
  ctx.fillStyle = lm;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
  if (glow > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.45 * glow * alpha;
    const rim = ctx.createRadialGradient(x, y, r * 0.86, x, y, r * 1.08);
    rim.addColorStop(0, 'rgba(255,90,20,0)');
    rim.addColorStop(0.7, 'rgba(255,110,30,0.55)');
    rim.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.08, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------------------
// planets
// ---------------------------------------------------------------------------------------

/** Drawn planets (no photo available): palette + feature kind. Lit from the left. */
const DRAWN = {
  mercury: { c0: '#d2c9bd', c1: '#7a736b', c2: '#3f3a35', craters: 26 },
  venus: { c0: '#fbe6b0', c1: '#d9a54e', c2: '#7a5222', bands: ['#f4cf86', '#e8b868', '#fbe9c0'] },
  uranus: { c0: '#d4f6f6', c1: '#6fc0cc', c2: '#285f6e', bands: ['#bfeaee', '#8fd0da'] },
  neptune: { c0: '#8fb4ff', c1: '#2f58d0', c2: '#0e1e66', bands: ['#4a78e8', '#7aa0ff'], spot: true },
};

/** 256 px sprite of a drawn planet, lit from the left, cached through g.layer. */
function planetSprite(g, name) {
  const P = DRAWN[name];
  return g.layer('c02:planet:' + name, 256, 256, (c) => {
    const R = 124, C = 128;
    const r = g.rng('planet:' + name);
    c.save();
    c.beginPath(); c.arc(C, C, R, 0, TAU); c.clip();
    let gr = c.createRadialGradient(C - 40, C - 30, 6, C, C, R);
    gr.addColorStop(0, P.c0); gr.addColorStop(0.55, P.c1); gr.addColorStop(1, P.c2);
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    if (P.bands) {
      for (let i = 0; i < 9; i++) {
        const y = 20 + r() * 216, h = 6 + r() * 18;
        c.fillStyle = rgbaRaw(P.bands[i % P.bands.length], 0.22 + r() * 0.15);
        c.fillRect(0, y, 256, h);
      }
    }
    if (P.craters) {
      for (let i = 0; i < P.craters; i++) {
        const a = r() * TAU, d = Math.sqrt(r()) * R * 0.85, cr = 3 + r() * r() * 17;
        const cx = C + Math.cos(a) * d, cy = C + Math.sin(a) * d;
        const sq = Math.max(0.35, 1 - (d / R) ** 2);
        c.fillStyle = 'rgba(40,35,30,0.4)';
        c.beginPath(); c.ellipse(cx, cy, cr * Math.sqrt(sq), cr, 0, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(255,248,235,0.28)'; c.lineWidth = 1.5;
        c.beginPath(); c.ellipse(cx - 1, cy - 1, cr * Math.sqrt(sq), cr, 0, Math.PI * 0.9, Math.PI * 1.9); c.stroke();
      }
    }
    if (P.spot) {
      c.fillStyle = 'rgba(10,20,90,0.5)';
      c.beginPath(); c.ellipse(C + 20, C + 24, 20, 11, 0, 0, TAU); c.fill();
    }
    // terminator: dark on the right (light comes from the left / the Sun)
    gr = c.createRadialGradient(C - 52, C - 28, 20, C + 10, C + 6, R * 1.25);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(0.55, 'rgba(0,0,6,0.22)');
    gr.addColorStop(1, 'rgba(0,0,10,0.86)');
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    c.restore();
  });
}

function rgbaRaw(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** Draw a drawn planet (mercury|venus|uranus|neptune) lit from the left, with a soft atmosphere. */
export function drawnPlanet(g, name, x, y, r, o = {}) {
  const { alpha = 1, atmo = null } = o;
  if (alpha <= 0 || r <= 0) return;
  const ctx = g.ctx;
  if (atmo) glowAt(g, x, y, r * 1.7, atmo, 0.35 * alpha);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(planetSprite(g, name), x - r * 1.033, y - r * 1.033, r * 2.066, r * 2.066);
  ctx.restore();
}

/**
 * Draw a photo planet (square image with transparent corners: jupiter, mars, moon, earth) with a
 * terminator shade. o: {light:[-0.7,-0.25] vector TO the light, shade 0..1, atmo colour, alpha, rot}
 */
export function photoPlanet(g, key, x, y, r, o = {}) {
  const { light = [-0.7, -0.25], shade = 0.8, atmo = null, alpha = 1, rot = 0 } = o;
  if (alpha <= 0 || r <= 0) return;
  const ctx = g.ctx;
  if (atmo) {
    glowAt(g, x, y, r * 1.35, atmo, 0.45 * alpha);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  if (rot) { ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(g.img(key), -r, -r, r * 2, r * 2); ctx.rotate(-rot); ctx.translate(-x, -y); }
  else ctx.drawImage(g.img(key), x - r, y - r, r * 2, r * 2);
  if (shade > 0) {
    const sh = ctx.createRadialGradient(x + light[0] * r * 0.5, y + light[1] * r * 0.5, r * 0.18, x, y, r * 1.18);
    sh.addColorStop(0, 'rgba(0,0,0,0)');
    sh.addColorStop(0.6, `rgba(0,0,8,${0.2 * shade})`);
    sh.addColorStop(1, `rgba(0,0,10,${0.9 * shade})`);
    ctx.fillStyle = sh;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}

/**
 * The Sun (SDO photo, black background drawn additively) with corona. The disc fills ~80 % of the
 * image width. o: {rot, alpha, corona}
 */
export function sunDisc(g, x, y, r, t, o = {}) {
  const { alpha = 1, corona = 1 } = o;
  if (r <= 1 || alpha <= 0) return;
  const ctx = g.ctx;
  glowAt(g, x, y, r * 4.2, '#ff8a2a', 0.3 * corona * alpha);
  glowAt(g, x, y, r * 2.3, '#ffb347', 0.5 * corona * alpha);
  const img = g.img('sun');
  const k = (r * 2) / 0.8 / img.width;
  const w = img.width * k, h = img.height * k;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(0.012 * t);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
  glowAt(g, x, y, r * 1.3, '#fff2c0', 0.55 * alpha);
}

// ---------------------------------------------------------------------------------------
// rocks and embryos
// ---------------------------------------------------------------------------------------
const rockMemo = new Map();
function rockShape(seed, n = 11, jag = 0.24) {
  const key = seed + ':' + n + ':' + jag;
  let s = rockMemo.get(key);
  if (s) return s;
  const r = rng('rock:' + key);
  s = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (r() - 0.5) * 0.25;
    const d = 1 - jag + r() * jag * 1.3;
    s.push([Math.cos(a) * d, Math.sin(a) * d]);
  }
  if (rockMemo.size > 200) rockMemo.delete(rockMemo.keys().next().value);
  rockMemo.set(key, s);
  return s;
}

/**
 * Lumpy rock. o: {seed, rot, color:'#8a7a6a' (mid), light:'#d6c5aa', dark:'#3a322c', alpha, glow
 * (0..1 heat rim), glowColor, jag, metal (bool: silvery, blue-grey)}
 */
export function drawRock(g, x, y, r, o = {}) {
  const { seed = 1, rot = 0, color = '#8a7a6a', light = '#d6c5aa', dark = '#3a322c', alpha = 1, glow = 0, glowColor = '#ff7a30', jag = 0.24 } = o;
  if (r <= 0 || alpha <= 0) return;
  const ctx = g.ctx;
  if (r < 2.2) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
    return;
  }
  if (glow > 0) glowAt(g, x, y, r * 2.6, glowColor, 0.55 * glow * alpha);
  const pts = rockShape(seed, r > 12 ? 13 : 9, jag);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const mx = ((a[0] + b[0]) / 2) * r, my = ((a[1] + b[1]) / 2) * r;
    if (i === 0) ctx.moveTo(mx, my);
    ctx.quadraticCurveTo(b[0] * r, b[1] * r, ((b[0] + pts[(i + 2) % pts.length][0]) / 2) * r, ((b[1] + pts[(i + 2) % pts.length][1]) / 2) * r);
  }
  ctx.closePath();
  const gr = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.15);
  gr.addColorStop(0, light); gr.addColorStop(0.5, color); gr.addColorStop(1, dark);
  ctx.fillStyle = gr;
  ctx.fill();
  if (r > 9) {
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = Math.max(1, r * 0.04); ctx.stroke();
    // a couple of pits
    const rr = rng('pit:' + seed);
    for (let i = 0; i < 3; i++) {
      const a = rr() * TAU, d = rr() * r * 0.5, pr = r * (0.08 + rr() * 0.1);
      ctx.fillStyle = 'rgba(20,14,10,0.32)';
      ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, pr, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
}

/** A planet embryo: rocky sphere with a hot glowing rim. o: {heat 0..1, alpha, seed} */
export function embryo(g, x, y, r, o = {}) {
  const { heat = 0.6, alpha = 1, seed = 1, c0 = '#c9a47c', c1 = '#6a4630', c2 = '#2a1a12' } = o;
  if (r <= 0 || alpha <= 0) return;
  const ctx = g.ctx;
  glowAt(g, x, y, r * 2.4, '#ff7a30', 0.5 * heat * alpha);
  ctx.save();
  ctx.globalAlpha = alpha;
  const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  gr.addColorStop(0, c0); gr.addColorStop(0.6, c1); gr.addColorStop(1, c2);
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  if (heat > 0) {
    ctx.globalCompositeOperation = 'lighter';
    const rm = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 1.02);
    rm.addColorStop(0, 'rgba(255,100,20,0)');
    rm.addColorStop(1, `rgba(255,130,40,${0.5 * heat})`);
    ctx.fillStyle = rm;
    ctx.beginPath(); ctx.arc(x, y, r * 1.02, 0, TAU); ctx.fill();
  }
  if (r > 12) {
    ctx.globalCompositeOperation = 'source-over';
    const rr = rng('emb:' + seed);
    for (let i = 0; i < 5; i++) {
      const a = rr() * TAU, d = Math.sqrt(rr()) * r * 0.7;
      ctx.fillStyle = 'rgba(30,18,10,0.3)';
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.06 + rr() * 0.1), 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// meteors, volcano silhouettes, lava plain
// ---------------------------------------------------------------------------------------

/** Meteor / comet from (x0,y0) to (x1,y1); p 0..1 along the path. o: {size, alpha, color (head glow), tail (fraction of path), tint:[r,g,b] trail colour (default fiery)} */
export function meteor(g, x0, y0, x1, y1, p, o = {}) {
  const { size = 9, alpha = 1, color = '#ffd9a0', tail = 0.22, tint = [255, 150, 60] } = o;
  if (p <= 0 || p >= 1 || alpha <= 0) return;
  const ctx = g.ctx;
  const x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p;
  const tx = x0 + (x1 - x0) * Math.max(0, p - tail), ty = y0 + (y1 - y0) * Math.max(0, p - tail);
  const [r, gg, b] = tint;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  const gr = ctx.createLinearGradient(tx, ty, x, y);
  gr.addColorStop(0, `rgba(${r},${gg},${b},0)`);
  gr.addColorStop(0.7, `rgba(${r},${gg},${b},0.55)`);
  gr.addColorStop(1, 'rgba(255,245,215,0.95)');
  ctx.strokeStyle = gr;
  ctx.lineWidth = size * 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
  ctx.lineWidth = size * 0.55;
  ctx.strokeStyle = 'rgba(255,255,235,0.9)';
  ctx.beginPath(); ctx.moveTo(tx + (x - tx) * 0.5, ty + (y - ty) * 0.5); ctx.lineTo(x, y); ctx.stroke();
  ctx.restore();
  glowAt(g, x, y, size * 4, color, 0.85 * alpha);
}

/** Volcano cone silhouette baked into a layer context c. o: {col, glow, crater (0..1 width)} */
export function volcanoShape(c, x, baseY, w, h, o = {}) {
  const { col = '#1a0e0a', rim = '#ff7a30', crater = 0.16, seed = 3 } = o;
  const r = rng('volc:' + seed + ':' + x);
  c.save();
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(x - w / 2, baseY);
  const top = baseY - h, cw = w * crater / 2;
  const jit = () => (r() - 0.5) * h * 0.05;
  c.bezierCurveTo(x - w * 0.34, baseY - h * 0.2 + jit(), x - w * 0.14 - cw, top + h * 0.2 + jit(), x - cw, top);
  c.lineTo(x - cw * 0.55, top + h * 0.05);
  c.lineTo(x + cw * 0.55, top + h * 0.05);
  c.lineTo(x + cw, top);
  c.bezierCurveTo(x + w * 0.14 + cw, top + h * 0.2 + jit(), x + w * 0.34, baseY - h * 0.2 + jit(), x + w / 2, baseY);
  c.closePath();
  c.fill();
  // glowing lava streams down the slopes
  c.strokeStyle = rim;
  c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const sx = x + (r() - 0.5) * cw * 1.6;
    c.globalAlpha = 0.5 + r() * 0.4;
    c.lineWidth = 2 + r() * 3;
    c.beginPath();
    c.moveTo(sx, top + h * 0.06);
    let px = sx, py = top + h * 0.06;
    const dir = sx < x ? -1 : 1;
    for (let k = 0; k < 5; k++) {
      px += dir * (w * 0.03 + r() * w * 0.04);
      py += h * (0.12 + r() * 0.1);
      c.lineTo(px, py);
    }
    c.stroke();
  }
  c.restore();
}

/**
 * Lava plain from y=y0 down to the bottom of the screen: baked dark crust blobs + bright cracks,
 * drawn twice with small different offsets and alpha wobble so the lava seems to flow.
 * `cool` (0..1) lays a cracked dark crust over it. Uses 2 layers baked once per scene.
 */
export function lavaPlain(g, t, y0, o = {}) {
  const { cool = 0, flow = 1, heat = 1 } = o;
  const ctx = g.ctx;
  const h = H - y0 + 40;
  const base = g.layer('c02:lavaBase:' + y0, W + 200, h, (c) => {
    const r = g.rng('lava:' + y0);
    let gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#ff5a14'); gr.addColorStop(0.35, '#d9300c'); gr.addColorStop(1, '#6a1406');
    c.fillStyle = gr; c.fillRect(0, 0, W + 200, h);
    // hot swirls
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 70; i++) {
      const y = r() * h, depth = y / h;
      const rx = 40 + r() * 130 * (0.4 + depth), ry = rx * (0.12 + 0.1 * (1 - depth));
      const cx = r() * (W + 200);
      const rg = c.createRadialGradient(cx, y, 0, cx, y, rx);
      rg.addColorStop(0, `rgba(255,${190 + (r() * 50) | 0},90,${0.3 + r() * 0.3})`);
      rg.addColorStop(1, 'rgba(255,100,20,0)');
      c.fillStyle = rg;
      c.save(); c.translate(cx, y); c.scale(1, ry / rx); c.translate(-cx, -y);
      c.beginPath(); c.arc(cx, y, rx, 0, TAU); c.fill(); c.restore();
    }
    // dark skin plates drifting on the lava
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 26; i++) {
      const y = r() * h, depth = y / h;
      const rx = 30 + r() * 120 * (0.4 + depth), ry = rx * (0.14 + 0.1 * (1 - depth));
      const cx = r() * (W + 200);
      c.fillStyle = `rgba(${22 + (r() * 20) | 0},10,6,${0.5 + r() * 0.25})`;
      c.beginPath();
      c.ellipse(cx, y, rx, ry, 0, 0, TAU);
      c.fill();
      c.strokeStyle = 'rgba(255,120,40,0.35)'; c.lineWidth = 2;
      c.stroke();
    }
  });
  const crust = g.layer('c02:lavaCrust:' + y0, W + 200, h, (c) => {
    const r = g.rng('crust:' + y0);
    c.fillStyle = '#1b0f0a';
    c.fillRect(0, 0, W + 200, h);
    // lighter plates
    for (let i = 0; i < 200; i++) {
      const y = r() * h, depth = y / h;
      const rx = 30 + r() * 110 * (0.35 + depth), ry = rx * (0.15 + 0.12 * (1 - depth));
      const cx = r() * (W + 200);
      c.fillStyle = `rgba(${48 + (r() * 36) | 0},${28 + (r() * 18) | 0},${18 + (r() * 12) | 0},0.7)`;
      c.beginPath(); c.ellipse(cx, y, rx, ry, 0, 0, TAU); c.fill();
    }
    // cracks revealing the lava below: cut transparent zig-zag lines
    c.globalCompositeOperation = 'destination-out';
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < 38; i++) {
      let x = r() * (W + 200), y = r() * h;
      const depth = y / h;
      c.lineWidth = (2 + r() * 5) * (0.5 + depth);
      c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 9; k++) {
        x += (r() - 0.5) * 200 * (0.4 + depth);
        y += (r() - 0.5) * 36 * (0.4 + depth);
        c.lineTo(x, y);
      }
      c.stroke();
    }
  });
  const wob = 0.82 + 0.18 * Math.sin(t * 0.9);
  ctx.save();
  ctx.translate(0, y0);
  ctx.globalAlpha = clamp(heat, 0, 1);
  ctx.drawImage(base, -100 + Math.sin(t * 0.13 * flow) * 22, 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.34 * wob * clamp(heat, 0, 1);
  ctx.drawImage(base, -100 + Math.cos(t * 0.17 * flow + 1) * 34, Math.sin(t * 0.3 * flow) * 4);
  ctx.globalCompositeOperation = 'source-over';
  if (cool > 0) {
    ctx.globalAlpha = clamp(cool, 0, 1);
    ctx.drawImage(crust, -100, 0);
  }
  ctx.restore();
}

/** Vertical gradient sky from a list of [stop, colour] (over-filled so a camera drift shows no edge). */
export function sky(g, stops, y1 = 760) {
  const ctx = g.ctx;
  const gr = ctx.createLinearGradient(0, -300, 0, y1);
  for (const [s, c] of stops) gr.addColorStop(s, c);
  ctx.fillStyle = gr;
  ctx.fillRect(-300, -300, W + 600, y1 + 340);
}

/** Heat shimmer / haze band along the horizon. */
export function hazeBand(g, y, h, color, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const gr = ctx.createLinearGradient(0, y - h, 0, y + h);
  gr.addColorStop(0, rgba(g, color, 0));
  gr.addColorStop(0.5, rgba(g, color, a));
  gr.addColorStop(1, rgba(g, color, 0));
  ctx.fillStyle = gr;
  ctx.fillRect(-300, y - h, W + 600, h * 2);
}

/** Rising smoke/steam puffs above (x,y). o: {h (rise px), a (alpha), wind, steam (0 ash .. 1 white steam)} */
export function plume(g, x, y, t, seed, o = {}) {
  const { h = 420, a = 1, wind = 40, steam = 0, n = 12 } = o;
  if (a <= 0.01) return;
  const ctx = g.ctx;
  const r = g.rng('plume:' + seed);
  const col = steam > 0.5 ? '#b8b0b0' : '#1c0e0b';
  const spr = steam > 0.5 ? puffSprite(g, '#d8d4d8') : dark(g, col);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const per = 7 + r() * 3, off = r();
    const u = ((t / per + off + i / n) % 1 + 1) % 1;
    const px = x + wind * u * (1 + u) + Math.sin(u * 6 + i) * 22 * u, py = y - h * u;
    const sz = steam > 0.5 ? 24 + 40 * u + 110 * u * u * u : 34 + 150 * u;
    const al = steam > 0.5 ? Math.min(1, u * 5) * (1 - u * u * u) * 0.5 * a : Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.9 * a;
    ctx.globalAlpha = al;
    ctx.drawImage(spr, px - sz, py - sz, sz * 2, sz * 2);
  }
  ctx.restore();
}

