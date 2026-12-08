/**
 * js/fx/text.js — on-canvas typography (spec §3.2 g.text, §5).
 *
 * Role:      Discovery-style era lower-third, in-scene labels, infographic fact cards.
 *            (Subtitles and UI are HTML, never drawn here.)
 * Inputs:    g + text + progress/options (logical px).
 *   era(g, label, p, o={sub, x=90, y=96})
 *       Top-left title plate (placed at the top so it never collides with the HTML
 *       subtitle band at the bottom). p = 0..1 fade/slide-in progress; pass a falling p to
 *       fade it out (e.g. g.p(t,0,1) * (1 - g.p(t,5,6))).
 *   label(g, text, x, y, o={size=40, color='#fff', alpha=1, align='center', weight=700,
 *         shadow=true, box=false, line=null /* {x,y} leader-line target *\/})
 *   factCard(g, title, lines, p, o={x, y=170, w=720, accent='#ffb347', icon=''})
 *       Glass card that slides in from the right with p (0 hidden .. 1 placed); lines are
 *       word-wrapped. Returns the card rect {x,y,w,h}.
 * Outputs:   draws on g.ctx.
 * Invariants: font stack "Segoe UI", system-ui, sans-serif; text always has a dark
 *            shadow/outline for contrast; ctx state restored.
 * Failure:   empty text or p/alpha <= 0 draws nothing.
 */
import { clamp, rgba, ease } from '../core/anim.js';

const FONT = '"Segoe UI", system-ui, sans-serif';
export const font = (size, weight = 700) => `${weight} ${size}px ${FONT}`;

export function era(g, label, p, o = {}) {
  if (!label || p <= 0) return;
  const ctx = g.ctx;
  const a = clamp(p, 0, 1);
  const e = ease.outCubic(a);
  const x = (o.x ?? 90) - (1 - e) * 40, y = o.y ?? 96;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = font(46, 700);
  const w = ctx.measureText(label).width;
  // backing plate
  const gr = ctx.createLinearGradient(x - 30, 0, x + w + 160, 0);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(x - 30, y - 58, w + 190, o.sub ? 112 : 78);
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(x - 30, y - 58, 8, o.sub ? 112 : 78);
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#fff6e6';
  ctx.fillText(label, x, y);
  if (o.sub) {
    ctx.font = font(28, 500);
    ctx.fillStyle = '#ffd59a';
    ctx.fillText(o.sub, x, y + 40);
  }
  ctx.restore();
}

export function label(g, text, x, y, o = {}) {
  const { size = 40, color = '#ffffff', alpha = 1, align = 'center', weight = 700, shadow = true, box = false, line = null } = o;
  if (!text || alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.font = font(size, weight);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (line) {
    ctx.strokeStyle = rgba(color, 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.6);
    ctx.lineTo(line.x, line.y);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(line.x, line.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (box) {
    const w = ctx.measureText(text).width;
    const bx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    ctx.fillStyle = 'rgba(8,10,20,0.6)';
    roundRect(ctx, bx - size * 0.45, y - size * 0.75, w + size * 0.9, size * 1.5, size * 0.4);
    ctx.fill();
    ctx.strokeStyle = rgba(color, 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (shadow) {
    ctx.lineWidth = Math.max(3, size * 0.14);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeText(text, x, y);
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = size * 0.3;
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function wrap(ctx, text, maxW) {
  const words = String(text).split(/\s+/);
  const out = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test;
  }
  if (line) out.push(line);
  return out;
}

export function factCard(g, title, lines, p, o = {}) {
  if (p <= 0) return null;
  const ctx = g.ctx;
  const w = o.w ?? 720;
  const accent = o.accent ?? '#ffb347';
  const e = ease.outBack(clamp(p, 0, 1));
  const x0 = o.x ?? g.W - w - 80;
  const x = x0 + (1 - e) * (g.W - x0 + 40);
  const y = o.y ?? 170;
  const pad = 36;
  ctx.save();
  ctx.font = font(34, 500);
  const rows = [];
  for (const ln of lines || []) rows.push(...wrap(ctx, ln, w - pad * 2 - 34).map((s, i) => ({ s, bullet: i === 0 })));
  const titleH = 64, rowH = 48;
  const h = pad + titleH + rows.length * rowH + pad * 0.6;
  ctx.globalAlpha = clamp(p * 1.5, 0, 1);
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 30;
  ctx.fillStyle = 'rgba(10,14,28,0.78)';
  roundRect(ctx, x, y, w, h, 26);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = rgba(accent, 0.65);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = accent;
  roundRect(ctx, x, y, 12, h, 6);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = font(44, 800);
  ctx.fillStyle = accent;
  ctx.fillText((o.icon ? o.icon + ' ' : '') + title, x + pad, y + pad + titleH / 2 - 6);
  ctx.font = font(34, 500);
  rows.forEach((r, i) => {
    const ry = y + pad + titleH + i * rowH + rowH / 2;
    const rowP = clamp((p - 0.35 - i * 0.08) / 0.3, 0, 1);
    ctx.globalAlpha = rowP;
    if (r.bullet) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(x + pad + 8, ry, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2f4ff';
    ctx.fillText(r.s, x + pad + 30, ry);
  });
  ctx.restore();
  return { x, y, w, h };
}
