/**
 * scenes/_demo/s01x2.js — engine fixture: second demo explore (iteration 3).
 *
 * Role:      a one-beat explore so the explore end card has a sibling to list and the
 *            demo parent has a target on its LAST beat (shown via "👀 Xem tranh").
 * Inputs:    scene contract (spec §3.1); no images.
 * Outputs:   default export scene module.
 * Invariants: pure, deterministic render.
 * Failure:   none expected; `?check=_demo` covers it.
 */
export default {
  id: '_demox2',
  images: {},
  beats: [
    { id: 'b1', duration: 6, hint: 'Bấm để xem tiếp', hotspot: { x: 960, y: 540 },
      sfx: [{ at: 0.3, name: 'chime', opts: { vol: 0.4 } }] },
  ],
  render(g, b, t) {
    g.fx.starfield({ seed: 'dx2', count: 500, t: g.time, drift: { x: -5, y: 1 }, twinkle: 0.6 });
    const k = b < 0 ? 0.3 : g.p(t, 0, 3, 'outCubic');
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + g.time * 0.2;
      g.fx.glow(960 + Math.cos(a) * 300 * k, 520 + Math.sin(a) * 180 * k, 70, ['#ffb347', '#5fd4ff', '#ff5fa8', '#7be38f', '#fff1c9'][i], 0.8);
    }
    g.text.era('Khám phá · Vòng sao', b < 0 ? 1 : g.p(t, 0, 1));
  },
};
