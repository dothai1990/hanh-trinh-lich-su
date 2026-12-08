/**
 * js/core/recap.js — the engine-drawn "Tóm tắt" recap montage (iteration 5, rule B).
 *
 * Role:      draw the final recap beat of a scene: the held end-frames of the scene's
 *            earlier beats appear one by one as framed photo cards (stop-motion entrance,
 *            slight rotation, 2×1 / 2×2 / 3×2 grid under a title band), each card lights up in
 *            time with the narration sentences, then the frame cross-fades to a
 *            "Tiếp theo: <next title>" plate that keeps idling after the beat ends.
 * Beat API:  a beat declares `recap: { title?: 'Tóm tắt', custom?: false, next?: '...' }`.
 *              custom: true  -> the engine does NOT draw the montage; the scene's own render
 *                               (and render3d for 3D scenes) runs for that beat as usual.
 *              next          -> overrides the plate title (otherwise bundle.recapNext from
 *                               js/core/loader.js: next scene of the chapter, else next chapter).
 *              at            -> { <beatIndex>: seconds }: the moment of beat k that its card shows
 *                               (default: the held end of the beat, d + 1). Use it when the end frame is
 *                               an uninformative fog/silhouette and a better moment exists.
 *              teaser        -> number of FINAL sentences that are the teaser (default: everything
 *                               after the conclusion sentence, see Timing).
 *            The recap beat should be the LAST beat; cards = every earlier non-recap beat
 *            (more than 6 -> 6 picked evenly, always including the first and the last).
 * Inputs:    isRecapBeat(bundle, b); drawRecap(g, bundle, b, t, capture)
 *              capture(k, t, w, h) -> canvas: renders beat k at time t into a w×h canvas
 *              (stage.captureFrame: 2D + composited 3D + vignette/grain, era plate skipped).
 * Timing:    d = beat duration, narration runs over [0.3, d]. Card i enters at
 *            0.35 + 0.42·i s (8 fps stepped drop-in). Sentences are char-weighted like the
 *            subtitles (narrator.sentenceAt). The text is summary sentences, ONE conclusion
 *            sentence (starts "Vậy là / Điều tuyệt vời là / Điều quan trọng là / Thật kỳ diệu /
 *            Điều thú vị là", rule B) and the teaser (every sentence after it, or `teaser`
 *            sentences). The cards light up in order, the cards of summary sentence j while that
 *            sentence is spoken (fewer cards than sentences: one card spans several sentences);
 *            no card is lit during the conclusion. The plate fades in over 1.5 s from
 *            clamp(teaser start, 0.45·d, d − 2) and stays. Text with no conclusion / one sentence
 *            falls back to even slices of the time before the last sentence.
 * Outputs:   pixels on g.ctx (logical 1920×1080); everything stays at y <= ~830 (subtitles).
 * Invariants: pure function of (b, t) (g.time, g.rng, cached cards only). Cards are cached in
 *            bundle.layers under '__recap:<k>:<w>' (w = 640, or 480 when g.quality < 0.75), so
 *            each held frame is rendered once per size (the scene screen pre-bakes them while
 *            "Đang tải…" shows). Works in still/check modes, explores and every quality level.
 * Failure:   a beat whose capture throws becomes a dark "?" card (console.warn once per key);
 *            no earlier beats -> only the title band and the plate.
 */
import { splitSentences } from './narrator.js';
import { makeCanvas } from './canvas.js';
import { clamp } from './anim.js';
import { font } from '../fx/text.js';

export const isRecapBeat = (bundle, b) => {
  const r = b >= 0 ? bundle.beats[b]?.recap : null;
  return !!(r && !r.custom);
};

const MAX_CARDS = 6;
const TOP = 205, BOTTOM = 820, SIDE = 150, GAP = 46;

function pickBeats(bundle, b) {
  const ks = [];
  for (let k = 0; k < b; k++) if (!bundle.beats[k]?.recap) ks.push(k);
  if (ks.length <= MAX_CARDS) return ks;
  const out = [];
  for (let i = 0; i < MAX_CARDS; i++) out.push(ks[Math.round((i * (ks.length - 1)) / (MAX_CARDS - 1))]);
  return [...new Set(out)];
}

function gridOf(n) {
  const cols = n <= 1 ? 1 : n <= 4 ? 2 : 3;
  const rows = Math.max(1, Math.ceil(n / cols));
  const wByW = (1920 - 2 * SIDE - (cols - 1) * GAP) / cols;
  const wByH = (((BOTTOM - TOP) - (rows - 1) * GAP) / rows) * (16 / 9);
  const w = Math.min(wByW, wByH, 820);
  const h = (w * 9) / 16;
  const x0 = (1920 - (cols * w + (cols - 1) * GAP)) / 2;
  const y0 = TOP + ((BOTTOM - TOP) - (rows * h + (rows - 1) * GAP)) / 2;
  return { cols, rows, w, h, x0, y0 };
}

const warned = new Set();
function card(g, bundle, k, capture, at) {
  const w = g.quality < 0.75 ? 480 : 640, h = (w * 9) / 16;
  const key = `__recap:${k}:${w}`;
  const hit = bundle.layers.get(key);
  if (hit) return hit;
  const d = bundle.beats[k]?.duration || 8;
  let c;
  try {
    c = capture(k, at && Number.isFinite(at[k]) ? at[k] : d + 1, w, h);
  } catch (e) {
    if (!warned.has(key)) { warned.add(key); console.warn(`[recap] ${bundle.id} beat ${k}:`, e); }
    c = makeCanvas(w, h);
    const x = c.getContext('2d');
    x.fillStyle = '#141826'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#56607f'; x.font = font(Math.round(h * 0.4), 800);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', w / 2, h / 2);
  }
  bundle.layers.set(key, c);
  return c;
}

const CONCLUSION = /^(Vậy là|Điều tuyệt vời là|Điều quan trọng là|Thật kỳ diệu|Điều thú vị là)/;

/**
 * Narration structure of a recap text (pure). `bounds[j]` = char-weighted start fraction (0..1) of
 * sentence j (bounds[n] = 1, like narrator.sentenceAt); `summary` = number of summary sentences
 * before the conclusion (0 = unknown -> fallback); `teaser` = start fraction of the teaser.
 */
export function recapPlan(text, teaserN) {
  const s = splitSentences(text);
  const total = s.reduce((a, x) => a + x.length, 0);
  if (!total || s.length < 2) return { bounds: [0, 1], summary: 0, teaser: 0.78 };
  const bounds = [];
  let acc = 0;
  for (const x of s) { bounds.push(acc / total); acc += x.length; }
  bounds.push(1);
  const conc = s.findIndex((x) => CONCLUSION.test(x.trim()));
  let tz = Number.isInteger(teaserN) && teaserN > 0 ? s.length - teaserN : conc >= 0 ? conc + 1 : s.length - 1;
  tz = Math.max(1, Math.min(s.length - 1, tz));
  return { bounds, summary: conc >= 1 ? conc : 0, teaser: bounds[tz] };
}

/** Index of the lit card (0..n-1) at narration fraction f, or -1. Pure. */
export function litCard(plan, f, n) {
  if (!n) return -1;
  const S = plan.summary;
  if (S < 1) return f < plan.teaser ? Math.min(n - 1, Math.floor((f / Math.max(0.05, plan.teaser)) * n)) : -1;
  if (f >= plan.bounds[S]) return -1; // conclusion and teaser: all cards rest
  let j = 0;
  while (j < S - 1 && f >= plan.bounds[j + 1]) j++;
  const i0 = Math.ceil((j * n) / S);
  const i1 = Math.ceil(((j + 1) * n) / S) - 1;
  if (i1 < i0) return Math.min(n - 1, Math.floor((j * n) / S)); // fewer cards than sentences
  const a = plan.bounds[j], z = plan.bounds[j + 1];
  const u = z > a ? clamp((f - a) / (z - a), 0, 0.999) : 0;
  return i0 + Math.floor(u * (i1 - i0 + 1));
}

function wrap(ctx, text, maxW) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

function background(g) {
  const { ctx } = g;
  const bg = ctx.createRadialGradient(960, 470, 80, 960, 540, 1150);
  bg.addColorStop(0, '#2b2131');
  bg.addColorStop(0.55, '#141222');
  bg.addColorStop(1, '#05060c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1920, 1080);
  g.fx.glow(560 + 60 * g.wave(g.time, 0.05), 380, 620, '#ff9a4a', 0.16);
  g.fx.glow(1400 - 60 * g.wave(g.time, 0.04, 1), 640, 680, '#4a7dff', 0.12);
  g.fx.particles({
    seed: 'recap-dust', count: 70, t: g.time, origin: { x: 960, y: 540 }, originSpread: 1100,
    speed: [4, 16], life: [5, 9], size: [1, 2.6], colors: ['#ffe2b0', '#a8c8ff'],
    loop: true, shape: 'glow', fade: 'inout', alpha: 0.5,
  });
}

function titleBand(g, title, sub, a) {
  const { ctx } = g;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(0,0,0,.85)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffd27a';
  ctx.font = font(64, 800);
  ctx.fillText(title, 960, 112);
  if (sub) {
    ctx.fillStyle = '#d9def5';
    ctx.font = font(30, 600);
    ctx.fillText(sub, 960, 158);
  }
  ctx.shadowBlur = 0;
  const lw = 220 * a;
  const gr = ctx.createLinearGradient(960 - lw, 0, 960 + lw, 0);
  gr.addColorStop(0, 'rgba(255,210,122,0)');
  gr.addColorStop(0.5, 'rgba(255,210,122,.8)');
  gr.addColorStop(1, 'rgba(255,210,122,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(960 - lw, 128, 2 * lw, 3);
  ctx.restore();
}

function drawCard(g, img, cx, cy, w, h, rot, scale, alpha, lit, n) {
  const { ctx } = g;
  if (alpha <= 0) return;
  const bw = Math.max(8, w * 0.022);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  if (lit > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    g.fx.glow(0, 0, w * 0.75, '#ffb347', 0.35 * lit);
    ctx.restore();
  }
  ctx.shadowColor = 'rgba(0,0,0,.7)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = lit > 0.5 ? '#ffe7b0' : '#e9e1cf';
  ctx.fillRect(-w / 2 - bw, -h / 2 - bw, w + 2 * bw, h + 2 * bw);
  ctx.shadowColor = 'transparent';
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  const dim = 0.5 * (1 - lit);
  if (dim > 0.01) { ctx.fillStyle = `rgba(6,7,14,${dim})`; ctx.fillRect(-w / 2, -h / 2, w, h); }
  if (lit > 0) {
    ctx.strokeStyle = `rgba(255,200,100,${0.9 * lit})`;
    ctx.lineWidth = bw * 0.6;
    ctx.strokeRect(-w / 2 - bw / 2, -h / 2 - bw / 2, w + bw, h + bw);
  }
  // number badge
  const r = Math.max(20, w * 0.055);
  ctx.beginPath();
  ctx.arc(-w / 2 + r * 0.9, -h / 2 + r * 0.9, r, 0, Math.PI * 2);
  ctx.fillStyle = lit > 0.5 ? '#ffb347' : 'rgba(20,22,38,.88)';
  ctx.fill();
  ctx.fillStyle = lit > 0.5 ? '#1a1206' : '#ffe0a8';
  ctx.font = font(Math.round(r * 1.15), 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(n), -w / 2 + r * 0.9, -h / 2 + r * 0.95);
  ctx.restore();
}

function nextPlate(g, info, a) {
  if (a <= 0) return;
  const { ctx } = g;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(5,6,12,0.62)';
  ctx.fillRect(0, 0, 1920, 1080);
  const pulse = 0.5 + 0.5 * g.wave(g.time, 0.35);
  ctx.globalCompositeOperation = 'lighter';
  g.fx.glow(960, 470, 560 + 40 * pulse, '#ff9a4a', 0.22);
  ctx.globalCompositeOperation = 'source-over';
  // panel
  const pw = 1240, ph = info.kicker ? 400 : 320, px = 960 - pw / 2, py = 470 - ph / 2;
  ctx.fillStyle = 'rgba(14,16,30,0.88)';
  ctx.strokeStyle = 'rgba(255,190,100,0.75)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 36);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(0,0,0,.8)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffb347';
  ctx.font = font(40, 800);
  ctx.fillText('Tiếp theo ▶', 960, py + 92);
  ctx.fillStyle = '#fff4dc';
  let size = 72;
  ctx.font = font(size, 800);
  let lines = wrap(ctx, info.title, pw - 120);
  if (lines.length > 2) { size = 56; ctx.font = font(size, 800); lines = wrap(ctx, info.title, pw - 120).slice(0, 3); }
  const lh = size * 1.18;
  const yMid = py + (info.kicker ? 210 : 200) + size * 0.35;
  lines.forEach((l, i) => ctx.fillText(l, 960, yMid + (i - (lines.length - 1) / 2) * lh));
  if (info.kicker) {
    ctx.fillStyle = '#b9c2e6';
    ctx.font = font(32, 600);
    ctx.fillText(info.kicker, 960, py + ph - 42);
  }
  ctx.restore();
}

export function drawRecap(g, bundle, b, t, capture) {
  const beat = bundle.beats[b];
  const rc = beat.recap || {};
  const d = beat.duration || 8;
  background(g);
  const ks = pickBeats(bundle, b);
  const G = gridOf(ks.length);
  const plan = recapPlan(beat.text, rc.teaser);
  const teaser = plan.teaser;
  const span = Math.max(0.5, d - 0.3);
  const f = clamp((t - 0.3) / span, 0, 1);
  const plateAt = clamp(0.3 + span * teaser, d * 0.45, Math.max(d * 0.45, d - 2));
  const plateA = g.p(t, plateAt, plateAt + 1.5, 'inOutCubic');
  const enterEnd = 0.35 + 0.42 * ks.length + 0.5;
  // which card is lit: summary progress (0..teaser) spread over the cards, after the entrance
  let litIdx = -1;
  if (ks.length && t > enterEnd * 0.8 && f < teaser) litIdx = litCard(plan, f, ks.length);
  const st = g.stepped(t, 8);
  const r = g.rng(`recap-${bundle.id}`);
  titleBand(g, rc.title || 'Tóm tắt', bundle.title || '', g.p(t, 0, 0.8));
  ks.forEach((k, i) => {
    const rot = (r() - 0.5) * 0.09;
    const jx = (r() - 0.5) * 18, jy = (r() - 0.5) * 14;
    const col = i % G.cols, row = Math.floor(i / G.cols);
    const inRow = Math.min(G.cols, ks.length - row * G.cols);
    const rowX0 = G.x0 + ((G.cols - inRow) * (G.w + GAP)) / 2;
    const cx = rowX0 + col * (G.w + GAP) + G.w / 2 + jx;
    const cy = G.y0 + row * (G.h + GAP) + G.h / 2 + jy;
    const tin = 0.35 + 0.42 * i;
    const e = g.p(st, tin, tin + 0.38, 'outCubic');
    if (e <= 0) return;
    const litTarget = i === litIdx ? 1 : 0;
    // stepped light-up: full brightness while lit, a short fade (stop-motion step) otherwise
    const lit = litTarget * g.p(st, Math.max(enterEnd * 0.8, 0), Math.max(enterEnd * 0.8, 0) + 0.25);
    const wob = (1 - e) * 0.25 * (i % 2 ? 1 : -1);
    const sc = (1.18 - 0.18 * e) * (1 + 0.04 * lit) * (1 - 0.06 * plateA);
    drawCard(g, card(g, bundle, k, capture, rc.at), cx, cy - (1 - e) * 60, G.w, G.h, rot + wob, sc, e * (1 - 0.35 * plateA), lit, i + 1);
  });
  const info = rc.next ? { title: rc.next, kicker: '' } : bundle.recapNext || { title: 'Hành trình còn tiếp tục…', kicker: '' };
  nextPlate(g, info, plateA);
}
