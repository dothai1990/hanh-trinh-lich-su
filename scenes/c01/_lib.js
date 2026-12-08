/**
 * scenes/c01/_lib.js — chapter-1 helpers shared by c01s01..c01s05 (cosmic, code-drawn).
 *
 * Role:      small drawing helpers that only chapter 1 needs: cached soft-glow sprites, a
 *            composed cosmic backdrop (gradient + nebula layers + starfield), heat colours,
 *            arrows/brackets, a blazing star, a procedural spiral galaxy (stars + haze
 *            sprite + dust lanes) and a star-field "gas swirl".
 * Inputs:    the render API `g` (spec §3.2) and plain numbers/colours in logical 1920×1080 px.
 *            Table builders (makeGalaxy, makeGas) take `g.rng` seeds and are meant to be called
 *            from a scene's init(S, g); the draw functions are pure in (g, tables, t).
 * Outputs:   draws on g.ctx; builders return plain arrays/objects (read-only after init).
 * Invariants: no Math.random / Date / DOM mutation; every draw function saves + restores the
 *            ctx state it changes; static sprites are cached through g.layer (one build per
 *            scene bundle). Counts are kept so a frame stays under ~2,500 drawn particles.
 * Failure:   alpha <= 0 or radius <= 0 draws nothing; unknown colours fall back to white
 *            (the engine's colour parser decides).
 */

export const TAU = Math.PI * 2;

/** css rgba() from any colour the engine understands, with alpha a. */
export function rgba(g, color, a = 1) {
  return g.mix(color, color, 0).replace('rgb(', 'rgba(').replace(')', `,${a})`);
}

/** Cached 64 px soft glow sprite for `color`. */
export function soft(g, color = '#ffffff') {
  return g.layer('c01:soft:' + color, 64, 64, (c) => {
    const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba(g, color, 1));
    gr.addColorStop(0.22, rgba(g, color, 0.6));
    gr.addColorStop(0.55, rgba(g, color, 0.14));
    gr.addColorStop(1, rgba(g, color, 0));
    c.fillStyle = gr;
    c.fillRect(0, 0, 64, 64);
  });
}

/** Additive glow blob (uses the cached sprite; cheap enough for hundreds per frame). */
export function glowAt(g, x, y, r, color = '#ffffff', a = 1) {
  if (a <= 0 || r <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(soft(g, color), x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

const HEAT = ['#1a0402', '#6e1206', '#d8421a', '#ff9a3c', '#ffe3a0', '#ffffff'];
/** Colour of the early universe: heat 0 (dull dark red) .. 1 (white-hot). */
export function heatColor(g, h) {
  const x = Math.max(0, Math.min(1, h)) * (HEAT.length - 1);
  const i = Math.min(HEAT.length - 2, Math.floor(x));
  return g.mix(HEAT[i], HEAT[i + 1], x - i);
}

/** heatColor quantised to 1/16 steps — use this one with soft()/glowAt() so the sprite cache stays small. */
export function heatQ(g, h) { return heatColor(g, Math.round(Math.max(0, Math.min(1, h)) * 16) / 16); }

/** Draw fn through the documentary camera drift (±2 %/10 s by default). */
export function withDrift(g, t, seed, amp, fn) {
  const d = g.drift(t, seed, amp);
  g.camera({ x: d.x, y: d.y, zoom: d.zoom }, fn);
}

/**
 * Composed cosmic backdrop (never an empty black frame): vertical gradient, additive
 * nebula layers and a twinkling starfield. Draws in the CURRENT transform and over-fills the
 * screen so a camera drift never reveals an edge.
 * o: {seed, c0, c1, neb:[{seed,colors,a,x,y,dw,dh,rot,spin,density,scale,warp,vx}], stars,
 *     starA, drift:{x,y}, twinkle, starColor}
 */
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

/** Straight arrow with a head at (x1,y1). */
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

/** Ring highlight (dashed circle) around a point. */
export function ring(g, x, y, r, o = {}) {
  const { color = '#ffffff', w = 3, alpha = 1, dash = [10, 8], t = 0 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.setLineDash(dash);
  ctx.lineDashOffset = -t * 18;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

/**
 * A blazing hot star: layered halo, limb-darkened disc, rotating rays and a soft cross flare.
 * o: {color:'#9fd0ff' (halo), core:'#ffffff', t, rays:0..1, flare:0..1, halo:1}
 */
export function blazingStar(g, x, y, r, o = {}) {
  const { color = '#9fd0ff', core = '#ffffff', t = 0, rays = 1, flare = 1, halo = 1 } = o;
  if (r <= 0) return;
  glowAt(g, x, y, r * 11, color, 0.28 * halo);
  glowAt(g, x, y, r * 5.5, color, 0.45 * halo);
  glowAt(g, x, y, r * 2.8, core, 0.7 * halo);
  if (rays > 0) g.fx.rays(x, y, { count: 12, length: r * 16, alpha: 0.22 * rays, t, color, spread: 0.05, seed: 11 });
  const ctx = g.ctx;
  ctx.save();
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, core);
  gr.addColorStop(0.7, g.mix(core, color, 0.55));
  gr.addColorStop(1, g.mix(color, '#2a4a8a', 0.5));
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  if (flare > 0) {
    ctx.globalCompositeOperation = 'lighter';
    const L = r * 14 * flare;
    const hg = ctx.createLinearGradient(x - L, y, x + L, y);
    hg.addColorStop(0, rgba(g, color, 0));
    hg.addColorStop(0.5, rgba(g, core, 0.8 * flare));
    hg.addColorStop(1, rgba(g, color, 0));
    ctx.fillStyle = hg;
    ctx.fillRect(x - L, y - 2.5, L * 2, 5);
    const vg = ctx.createLinearGradient(x, y - L * 0.8, x, y + L * 0.8);
    vg.addColorStop(0, rgba(g, color, 0));
    vg.addColorStop(0.5, rgba(g, core, 0.6 * flare));
    vg.addColorStop(1, rgba(g, color, 0));
    ctx.fillStyle = vg;
    ctx.fillRect(x - 2, y - L * 0.8, 4, L * 1.6);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// Procedural spiral galaxy
// ---------------------------------------------------------------------------------------

const gauss = (r) => (r() + r() + r() - 1.5) / 1.5;

/**
 * Star table for a spiral galaxy. Each star: {rad 0..1, th (arm angle), s size, k colour class,
 * br brightness, big, cl cluster id, cx, cy (offset inside its cluster), cw (orbit dir/speed)}.
 * o: {arms=2, wind=5, clusters=0}
 */
export function makeGalaxy(g, seed, n, o = {}) {
  const r = g.rng('gal:' + seed);
  const arms = o.arms ?? 2, wind = o.wind ?? 5, nCl = o.clusters ?? 0;
  const stars = [];
  for (let i = 0; i < n; i++) {
    const kind = r();
    let rad, th, k;
    if (kind < 0.24) { rad = Math.pow(r(), 1.6) * 0.34; th = r() * TAU; k = 0; }
    else if (kind < 0.38) { rad = 0.1 + 0.9 * Math.pow(r(), 0.7); th = r() * TAU; k = 1; }
    else {
      rad = 0.06 + 0.94 * Math.pow(r(), 0.85);
      th = Math.floor(r() * arms) * (TAU / arms) + wind * rad + gauss(r) * (0.3 + 0.36 * rad);
      k = r() < 0.12 ? 3 : 2;
    }
    const br = 0.4 + 0.6 * r();
    stars.push({
      rad, th, k, br, s: 0.8 + r() * 1.4, big: br > 0.93 && rad > 0.15,
      cl: nCl ? Math.floor(r() * nCl) : 0, cx: gauss(r) * 90, cy: gauss(r) * 90, cw: (0.25 + r() * 0.6) * (r() < 0.5 ? -1 : 1),
    });
  }
  const groups = [[], [], [], []];
  stars.forEach((s, i) => groups[s.k].push(i));
  return { stars, groups, arms, wind, seed };
}

const STAR_COL = ['#ffe9c4', '#e6ecff', '#c4d8ff', '#ffb6dc'];

function gxSprite(g, G) {
  const S = 760, C = S / 2, RR = 285;
  return g.layer(`c01:galsprite:${G.seed}`, S, S, (c) => {
    c.translate(C, C);
    const r = g.rng('haze:' + G.seed);
    c.globalCompositeOperation = 'lighter';
    let gr = c.createRadialGradient(0, 0, 0, 0, 0, RR * 1.05);
    gr.addColorStop(0, 'rgba(150,170,255,0.16)');
    gr.addColorStop(0.5, 'rgba(90,110,220,0.07)');
    gr.addColorStop(1, 'rgba(60,80,200,0)');
    c.fillStyle = gr;
    c.fillRect(-C, -C, S, S);
    for (let i = 0; i < 760; i++) {
      const rad = 0.05 + 0.95 * Math.pow(r(), 0.85);
      const arm = i % G.arms;
      const th = arm * (TAU / G.arms) + G.wind * rad + (r() - 0.5) * 0.3;
      const px = Math.cos(th) * rad * RR, py = Math.sin(th) * rad * RR;
      const sz = 22 + r() * 44 * (0.4 + rad);
      const col = rad < 0.35 ? '255,225,170' : (r() < 0.2 ? '255,170,215' : '150,185,255');
      const gg = c.createRadialGradient(px, py, 0, px, py, sz);
      gg.addColorStop(0, `rgba(${col},${0.075 - rad * 0.03})`);
      gg.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = gg;
      c.fillRect(px - sz, py - sz, sz * 2, sz * 2);
    }
    // bright warm bulge + core
    gr = c.createRadialGradient(0, 0, 0, 0, 0, RR * 0.42);
    gr.addColorStop(0, 'rgba(255,244,214,1)');
    gr.addColorStop(0.25, 'rgba(255,214,150,0.55)');
    gr.addColorStop(1, 'rgba(255,170,90,0)');
    c.fillStyle = gr;
    c.fillRect(-C, -C, S, S);
    // dust lanes: soft dark bands hugging the inner edge of each arm (several passes = soft edge)
    c.globalCompositeOperation = 'source-over';
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (let a = 0; a < G.arms; a++) {
      for (let pass = 0; pass < 5; pass++) {
        c.beginPath();
        for (let q = 0; q <= 70; q++) {
          const rad = 0.15 + 0.76 * (q / 70);
          const th = a * (TAU / G.arms) + G.wind * rad - 0.34;
          const px = Math.cos(th) * rad * RR, py = Math.sin(th) * rad * RR;
          if (q === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.strokeStyle = 'rgba(5,3,12,0.09)';
        c.lineWidth = 34 - pass * 6;
        c.stroke();
      }
    }
  });
}

/**
 * Draw a spiral galaxy.
 * o: {x, y, R (px, galaxy radius), rot, tilt (y squash 0..1), spin (rad, rigid), f (0..1
 *     formation: 0 = stars at `from(i)` positions, 1 = full spiral), from:(i,star)=>[x,y],
 *     alpha, spriteA, sizeK (star size multiplier), stride (draw every n-th star)}
 */
export function drawGalaxy(g, G, o) {
  const { x, y, R, rot = 0, tilt = 0.5, spin = 0, f = 1, from = null, alpha = 1, sizeK = 1, stride = 1 } = o;
  const spriteA = o.spriteA ?? f * f;
  if (alpha <= 0 || R <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  if (spriteA > 0.01) {
    const sp = gxSprite(g, G);
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha * spriteA);
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(1, tilt);
    ctx.rotate(spin);
    const k = R / 285;
    ctx.drawImage(sp, -380 * k, -380 * k, 760 * k, 760 * k);
    ctx.restore();
  }
  const cr = Math.cos(rot), sr = Math.sin(rot);
  ctx.globalCompositeOperation = 'lighter';
  const big = [];
  for (let k = 0; k < 4; k++) {
    ctx.fillStyle = STAR_COL[k];
    const grp = G.groups[k];
    for (let j = 0; j < grp.length; j += stride) {
      const i = grp[j];
      const s = G.stars[i];
      const ang = s.th + spin;
      const lx = Math.cos(ang) * s.rad * R, ly = Math.sin(ang) * s.rad * R * tilt;
      let px = x + lx * cr - ly * sr, py = y + lx * sr + ly * cr;
      if (f < 1 && from) {
        const [sx, sy] = from(i, s);
        px = sx + (px - sx) * f;
        py = sy + (py - sy) * f;
      }
      const sz = s.s * sizeK;
      ctx.globalAlpha = Math.min(1, alpha * (0.45 + 0.55 * s.br));
      ctx.fillRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
      if (s.big) big.push(px, py, s.k);
    }
  }
  ctx.restore();
  for (let i = 0; i < big.length; i += 3) glowAt(g, big[i], big[i + 1], 9 * sizeK + 5, STAR_COL[big[i + 2]], 0.5 * alpha);
}

// ---------------------------------------------------------------------------------------
// Gas swirl (star birth)
// ---------------------------------------------------------------------------------------

/** Table of gas wisps for gasSwirl: {r0, a0, s (blob size), c (class), br, ph, sp}. */
export function makeGas(g, seed, n) {
  const r = g.rng('gas:' + seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({
      r0: 0.08 + 0.92 * Math.pow(r(), 0.75), a0: r() * TAU, s: 14 + r() * 38,
      c: Math.floor(r() * 3), br: 0.35 + 0.65 * r(), ph: r() * TAU, sp: 0.7 + r() * 0.6, z: (r() - 0.5) * 0.55,
    });
  }
  return out;
}

const GAS_COL = [['#6a7cff', '#a98cff', '#ffb0a0'], ['#4a5cd0', '#8a6ad8', '#e09a8a']];

/**
 * Swirling cloud of gas. o: {cx, cy, R, t, collapse (0..1: 0 = wide thin cloud, 1 = tight ball),
 * alpha, heat (0..1, tints the middle toward red/orange), spin (rad/s)}
 */
export function gasSwirl(g, G, o) {
  const { cx, cy, R, t, collapse = 0, alpha = 1, heat = 0, spin = 0.22 } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const sq = 0.62; // viewing squash so the cloud reads as a disc
  const shrink = 1 - 0.7 * collapse;
  for (const q of G) {
    const rr = q.r0 * R * shrink * (1 - 0.18 * Math.sin(t * 0.5 + q.ph) * (1 - collapse));
    const w = spin * (1.6 / (0.25 + q.r0 * shrink)) * (0.5 + collapse * 1.6);
    const ang = q.a0 + w * t * q.sp;
    const px = cx + Math.cos(ang) * rr, py = cy + Math.sin(ang) * rr * sq + q.z * rr * 0.4;
    // colour is quantised (1/4 steps) so the sprite cache stays tiny
    const hq = heat > 0.02 && q.r0 * shrink < 0.5 ? Math.round(heat * (1 - q.r0) * 4) / 4 : 0;
    const col = hq > 0 ? g.mix(GAS_COL[0][q.c], '#ff7a30', hq) : GAS_COL[0][q.c];
    const size = q.s * (0.45 + 0.55 * shrink) * (1 + 0.25 * Math.sin(t * 0.8 + q.ph));
    ctx.globalAlpha = Math.min(1, alpha * q.br * (0.14 + 0.16 * collapse));
    ctx.drawImage(soft(g, col), px - size, py - size, size * 2, size * 2);
  }
  ctx.restore();
}
