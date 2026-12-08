/**
 * js/core/targets.js — engine-drawn "Khám phá thêm" targets over a scene frame
 *                      (iteration-3 design §1, entry point 1).
 *
 * Role:      draw a soft pulsing ring + a small 🔍 badge at each explore target, on top of a
 *            frame that drawFrame() has already painted. Scenes stay pure: they never see
 *            targets; the player (live) and still mode (&targets=1) call this.
 * Inputs:    drawTargets(g, targets, clock, {badge=true, labels=false})
 *              targets  entries {id, at:{x, y, r}} (logical 1920×1080 px)
 *              clock    seconds of UI wall time (drives the pulse only; not scene time)
 *              labels   still-mode debugging aid: writes the explore id under the ring
 * Outputs:   pixels on g.ctx; the context transform/alpha/composite are restored.
 * Invariants: drawing is cheap (no allocations per frame beyond one gradient per ring);
 *            the pulse never covers more than ~1.25 r.
 * Failure:   entries without `at` are skipped; never throws for bad numbers.
 */
const TAU = Math.PI * 2;

export function drawTargets(g, targets, clock = 0, { badge = true, labels = false } = {}) {
  if (!targets || !targets.length) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.setTransform(g.scale, 0, 0, g.scale, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  targets.forEach((e, i) => {
    const a = e && e.at;
    if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.y)) return;
    const r = Math.max(30, Number(a.r) || 100);
    const ph = ((clock * 0.6) + i * 0.37) % 1;          // 0..1 expanding pulse
    const breathe = 0.5 + 0.5 * Math.sin(clock * 2.4 + i);
    // soft inner glow
    const gr = ctx.createRadialGradient(a.x, a.y, r * 0.2, a.x, a.y, r * 1.05);
    gr.addColorStop(0, 'rgba(120, 220, 255, 0)');
    gr.addColorStop(0.75, `rgba(120, 220, 255, ${0.10 + 0.08 * breathe})`);
    gr.addColorStop(1, 'rgba(120, 220, 255, 0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(a.x, a.y, r * 1.05, 0, TAU); ctx.fill();
    // steady dashed ring
    ctx.lineWidth = 5;
    ctx.setLineDash([22, 14]);
    ctx.lineDashOffset = -clock * 30;
    ctx.strokeStyle = `rgba(170, 236, 255, ${0.75 + 0.2 * breathe})`;
    ctx.shadowColor = 'rgba(95, 212, 255, 0.9)';
    ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(a.x, a.y, r, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    // expanding pulse ring
    ctx.lineWidth = 4 * (1 - ph) + 1;
    ctx.strokeStyle = `rgba(200, 245, 255, ${0.7 * (1 - ph)})`;
    ctx.beginPath(); ctx.arc(a.x, a.y, r * (0.85 + 0.4 * ph), 0, TAU); ctx.stroke();
    ctx.shadowBlur = 0;
    if (badge) {
      const bx = a.x + r * 0.72, by = a.y - r * 0.72, br = 34 + 3 * breathe;
      ctx.fillStyle = 'rgba(10, 18, 36, 0.92)';
      ctx.strokeStyle = 'rgba(170, 236, 255, 0.95)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.font = '36px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('🔍', bx, by + 2);
    }
    if (labels) {
      ctx.font = 'bold 26px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(e.id, a.x, a.y + r + 10);
      ctx.fillStyle = '#bff0ff';
      ctx.fillText(e.id, a.x, a.y + r + 10);
    }
  });
  ctx.restore();
}
