/**
 * scenes/_demo/s01x1.js — engine fixture: an explore scene of the demo (iteration 3).
 *
 * Role:      exercise explore loading (id '_demox1' -> this file, narration from
 *            scenes/_demo/explore.json), the breadcrumb/return path, and a `reveal` beat
 *            (b1, cover 'sand': a buried test dinosaur is dug out, then it stands up).
 * Inputs:    scene contract (spec §3.1); image '_test/dino'.
 * Outputs:   default export scene module.
 * Invariants: pure, deterministic render; the frame at t = 0 of b1 already shows what the
 *            cover hides (the bones in the sand), as the reveal contract asks.
 * Failure:   none expected; `?check=_demo` covers it.
 */
const GROUND = 820;

function sandBackdrop(g, t) {
  const { ctx } = g;
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#3a4a6a');
  sky.addColorStop(1, '#e8b878');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1920, GROUND);
  g.fx.glow(1520, 300, 360, '#ffd28a', 0.5);
  const gr = ctx.createLinearGradient(0, GROUND, 0, 1080);
  gr.addColorStop(0, '#c99a5c');
  gr.addColorStop(1, '#6e4f2c');
  ctx.fillStyle = gr;
  ctx.fillRect(0, GROUND, 1920, 260);
  g.fx.fall({ seed: 'dx1-dust', count: 60, t, kind: 'dust', wind: 14, alpha: 0.5 });
}

function bones(g, x, y, s, a) {
  const { ctx } = g;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = '#f4ead2';
  ctx.lineCap = 'round';
  ctx.lineWidth = 16 * s;
  ctx.beginPath();
  ctx.moveTo(x - 300 * s, y); ctx.quadraticCurveTo(x, y - 60 * s, x + 260 * s, y - 20 * s);
  ctx.stroke();
  ctx.lineWidth = 10 * s;
  for (let i = 0; i < 9; i++) {
    const rx = x - 160 * s + i * 40 * s;
    ctx.beginPath(); ctx.moveTo(rx, y - 30 * s); ctx.lineTo(rx + 8 * s, y + 50 * s); ctx.stroke();
  }
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath(); ctx.ellipse(x + 300 * s, y - 30 * s, 60 * s, 34 * s, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export default {
  id: '_demox1',
  images: { dino: '_test/dino' },
  ambient: { name: 'wind', vol: 0.12 },
  beats: [
    { id: 'b1', duration: 6, hint: 'Bấm để xem tiếp', hotspot: { x: 960, y: 760 },
      reveal: { cover: 'sand', need: 0.55, hint: 'Đào cát tìm xương nào!' },
      sfx: [{ at: 0.4, name: 'sparkle', opts: { vol: 0.5 } }] },
    { id: 'b2', duration: 6, hint: 'Bấm để xem tiếp', hotspot: { x: 960, y: 600 },
      sfx: [{ at: 1.0, name: 'roar', opts: { size: 'small', vol: 0.6 } }] },
  ],
  render(g, b, t) {
    sandBackdrop(g, g.time);
    if (b <= 0) {
      const glow = b === 0 ? g.p(t, 0.2, 1.5) : 0;
      g.fx.glow(960, 860, 420, '#fff0c0', 0.35 * glow);
      bones(g, 960, 880, 1, 1);
      g.text.label('Xương khủng long thử nghiệm', 960, 700, { size: 40, alpha: b === 0 ? g.p(t, 1, 2) : 0, box: true });
      g.text.era('Khám phá · Đào xương', b < 0 ? 1 : g.p(t, 0, 1));
      return;
    }
    const up = g.p(t, 0, 2.5, 'outBack');
    bones(g, 960, 880, 1, 1 - up);
    g.creature('dino', { x: 960, y: GROUND + 30, length: g.lerp(300, 760, up), t: g.stepped(t, 12), alpha: up,
      tail: { amp: 0.05, hz: 0.6 }, head: { lift: 0.3 * g.p(t, 0.9, 1.4) * (1 - g.p(t, 2.6, 3.2)) } });
    g.text.era('Khám phá · Sống lại!', g.p(t, 0, 1));
  },
};
