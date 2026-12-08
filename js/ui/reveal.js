/**
 * js/ui/reveal.js — the "scratch to reveal" beat interaction (iteration-3 design §1, `reveal`).
 *
 * Role:      lay a procedurally textured cover (sand | dust | fog | ash | ice) over the stage;
 *            the child erases it by dragging/rubbing (mouse, pen, touch). When `need` of the
 *            cover is cleared, after 25 s, or on finish() (Tiếp ▶), the cover dissolves and
 *            onDone() fires — the player then starts the beat clock and narration.
 * Inputs:    mountReveal(box, reveal, {onDone, onFirstTouch, interactive=true, timeoutMs=25000})
 *              box     the .stage-box element (cover fills it, above the canvas)
 *              reveal  {cover, need=0.6, hint}
 *            interactive:false = still-mode screenshot: the untouched cover only, no timers.
 * Outputs:   controller {finish(), cancel(), coverage() -> 0..1 cleared, el}
 *            finish() dissolves (~0.7 s) then calls onDone once; cancel() removes at once
 *            without onDone.
 * Invariants: the scene render never sees the pointer (scenes stay pure). The cover is a
 *            960×540 canvas stretched over the stage; coverage is measured on a 96×54 mask
 *            that receives the same brush stamps (cheap; throttled to ~8 Hz). The soft brush
 *            radius is ~6.5 % of the stage width (big enough for small fingers). Pointer
 *            events are captured by the cover (touch-action: none) so rubbing never scrolls
 *            or advances the story. Textures are seeded (same look every time).
 * Failure:   unknown cover names fall back to 'dust'; a missing canvas context makes the
 *            reveal finish immediately (the beat still plays).
 */
import { h } from './dom.js';
import { rng } from '../core/rng.js';

export const COVERS = ['sand', 'dust', 'fog', 'ash', 'ice'];
const CW = 960, CH = 540, MW = 96, MH = 54;
const BRUSH = 0.065 * CW;

const PALETTE = {
  sand: { base: ['#d9b77a', '#c99a5c'], speck: ['#f2d9a6', '#a87a45', '#e8c98e'], alpha: 1 },
  dust: { base: ['#8d7d6a', '#6e604f'], speck: ['#b3a28b', '#4f4537', '#9c8b74'], alpha: 1 },
  fog: { base: ['#c9d6e3', '#9fb2c6'], speck: ['#eef4fb', '#b6c6d6'], alpha: 0.96 },
  ash: { base: ['#4a4a4f', '#2f2f34'], speck: ['#77777e', '#1d1d21', '#8a8580'], alpha: 1 },
  ice: { base: ['#bfe6f5', '#86c3de'], speck: ['#f4fcff', '#9fd3ea'], alpha: 0.97 },
};

function texture(cover) {
  const P = PALETTE[cover] || PALETTE.dust;
  const c = document.createElement('canvas');
  c.width = CW; c.height = CH;
  const x = c.getContext('2d');
  if (!x) return null;
  const r = rng('reveal-' + cover);
  const gr = x.createLinearGradient(0, 0, CW * 0.3, CH);
  gr.addColorStop(0, P.base[0]);
  gr.addColorStop(1, P.base[1]);
  x.fillStyle = gr;
  x.fillRect(0, 0, CW, CH);
  // soft blotches
  for (let i = 0; i < 70; i++) {
    const bx = r() * CW, by = r() * CH, br = 30 + r() * (cover === 'fog' ? 160 : 90);
    const g2 = x.createRadialGradient(bx, by, 0, bx, by, br);
    const col = P.speck[i % P.speck.length];
    g2.addColorStop(0, col);
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    x.globalAlpha = cover === 'fog' ? 0.35 : 0.22;
    x.fillStyle = g2;
    x.beginPath(); x.arc(bx, by, br, 0, Math.PI * 2); x.fill();
  }
  x.globalAlpha = 1;
  // fine grains
  const n = cover === 'fog' ? 500 : 5200;
  for (let i = 0; i < n; i++) {
    x.fillStyle = P.speck[Math.floor(r() * P.speck.length)];
    x.globalAlpha = 0.25 + r() * 0.55;
    const s = cover === 'fog' ? 2 + r() * 3 : 1 + r() * 2.2;
    x.fillRect(r() * CW, r() * CH, s, s);
  }
  x.globalAlpha = 1;
  if (cover === 'sand') { // wind ripples
    x.strokeStyle = 'rgba(120, 85, 40, 0.28)';
    x.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const y0 = (i + r()) * (CH / 26);
      x.beginPath();
      for (let k = 0; k <= 24; k++) {
        const px = k * CW / 24, py = y0 + Math.sin(k * 0.8 + i) * 6;
        if (k) x.lineTo(px, py); else x.moveTo(px, py);
      }
      x.stroke();
    }
  } else if (cover === 'ice') { // cracks + sheen
    x.strokeStyle = 'rgba(255,255,255,0.55)';
    x.lineWidth = 1.6;
    for (let i = 0; i < 16; i++) {
      let px = r() * CW, py = r() * CH;
      x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 6; k++) { px += (r() - 0.5) * 120; py += (r() - 0.5) * 90; x.lineTo(px, py); }
      x.stroke();
    }
    const sh = x.createLinearGradient(0, 0, CW, CH);
    sh.addColorStop(0.35, 'rgba(255,255,255,0)');
    sh.addColorStop(0.5, 'rgba(255,255,255,0.28)');
    sh.addColorStop(0.65, 'rgba(255,255,255,0)');
    x.fillStyle = sh; x.fillRect(0, 0, CW, CH);
  } else if (cover === 'ash') { // a few glowing embers, child-safe and pretty
    for (let i = 0; i < 26; i++) {
      x.fillStyle = `rgba(255, ${120 + Math.floor(r() * 80)}, 60, ${0.35 + r() * 0.4})`;
      x.beginPath(); x.arc(r() * CW, r() * CH, 1.5 + r() * 2, 0, Math.PI * 2); x.fill();
    }
  }
  // edge darkening so it reads as a layer lying on the picture
  const vg = x.createRadialGradient(CW / 2, CH / 2, CH * 0.3, CW / 2, CH / 2, CW * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  x.fillStyle = vg; x.fillRect(0, 0, CW, CH);
  return { canvas: c, alpha: P.alpha };
}

export function mountReveal(box, reveal = {}, { onDone, onFirstTouch, interactive = true, timeoutMs = 25000 } = {}) {
  const cover = COVERS.includes(reveal.cover) ? reveal.cover : 'dust';
  const need = Math.min(0.98, Math.max(0.05, Number(reveal.need) || 0.6));
  const tex = texture(cover);
  const cv = h('canvas', { class: 'reveal-cover', width: CW, height: CH });
  const hint = h('div', { class: 'reveal-hint' },
    h('span', { class: 'reveal-hand', 'aria-hidden': 'true', text: '👆' }),
    h('span', { text: reveal.hint || 'Lau đi nào!' }));
  const bar = h('i');
  const meter = h('div', { class: 'reveal-meter', 'aria-hidden': 'true' }, bar);
  const el = h('div', { class: 'reveal reveal-' + cover, role: 'application', 'aria-label': reveal.hint || 'Lau đi nào!' }, cv, hint, meter);
  box.appendChild(el);
  const ctx = cv.getContext('2d');
  let dead = false, finished = false, cleared = 0, last = null, touched = false, timer = 0, measureT = 0;
  const ctl = { el, coverage: () => cleared, finish, cancel };
  if (!ctx || !tex) { setTimeout(() => finish(), 0); return ctl; }
  ctx.globalAlpha = tex.alpha;
  ctx.drawImage(tex.canvas, 0, 0);
  ctx.globalAlpha = 1;
  if (!interactive) { el.classList.add('static'); return ctl; }

  const mask = document.createElement('canvas');
  mask.width = MW; mask.height = MH;
  const mctx = mask.getContext('2d', { willReadFrequently: true });
  mctx.fillStyle = '#fff';
  mctx.fillRect(0, 0, MW, MH);

  const stamp = (x, y) => {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const g = ctx.createRadialGradient(x, y, BRUSH * 0.25, x, y, BRUSH);
    g.addColorStop(0, 'rgba(0,0,0,0.9)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, BRUSH, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    mctx.save();
    mctx.globalCompositeOperation = 'destination-out';
    mctx.fillStyle = 'rgba(0,0,0,0.75)';
    mctx.beginPath(); mctx.arc(x * MW / CW, y * MH / CH, BRUSH * 0.8 * MW / CW, 0, Math.PI * 2); mctx.fill();
    mctx.restore();
  };
  const measure = () => {
    measureT = 0;
    const d = mctx.getImageData(0, 0, MW, MH).data;
    let clear = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 110) clear++;
    cleared = clear / (MW * MH);
    bar.style.width = Math.min(100, (100 * cleared) / need) + '%';
    if (cleared >= need) finish();
  };
  const toCover = (e) => {
    const r = cv.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / Math.max(1, r.width)) * CW, y: ((e.clientY - r.top) / Math.max(1, r.height)) * CH };
  };
  const stroke = (p) => {
    if (last) {
      const dx = p.x - last.x, dy = p.y - last.y, dist = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.ceil(dist / (BRUSH * 0.3)));
      for (let i = 1; i <= steps; i++) stamp(last.x + (dx * i) / steps, last.y + (dy * i) / steps);
    } else stamp(p.x, p.y);
    last = p;
    if (!measureT) measureT = setTimeout(measure, 120);
  };
  let down = false;
  const onDown = (e) => {
    if (finished) return;
    e.preventDefault(); e.stopPropagation();
    down = true; last = null;
    try { cv.setPointerCapture(e.pointerId); } catch (_) { /* */ }
    if (!touched) { touched = true; el.classList.add('touched'); onFirstTouch?.(); }
    stroke(toCover(e));
  };
  // mouse users may "rub" without holding the button; touch/pen need contact
  const onMove = (e) => {
    if (finished) return;
    if (!down && e.pointerType !== 'mouse') return;
    if (!down && !touched) { touched = true; el.classList.add('touched'); onFirstTouch?.(); }
    stroke(toCover(e));
  };
  const onUp = () => { down = false; last = null; };
  const swallow = (e) => { e.stopPropagation(); };
  cv.addEventListener('pointerdown', onDown);
  cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerup', onUp);
  cv.addEventListener('pointercancel', onUp);
  cv.addEventListener('pointerleave', () => { last = null; });
  el.addEventListener('click', swallow);
  timer = setTimeout(() => finish(), timeoutMs);

  function cleanup() {
    clearTimeout(timer); clearTimeout(measureT);
  }
  function finish() {
    if (finished || dead) return;
    finished = true;
    cleanup();
    el.classList.add('dissolve');
    setTimeout(() => {
      if (dead) return;
      dead = true;
      el.remove();
      onDone?.();
    }, 700);
  }
  function cancel() {
    if (dead) return;
    dead = true; finished = true;
    cleanup();
    el.remove();
  }
  return ctl;
}
