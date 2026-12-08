/**
 * js/ui/chapter.js — chapter screen: grid of scene cards with live thumbnails (spec §4).
 *
 * Role:      list the scenes of one chapter; each card shows a thumbnail rendered from the
  *            scene's own render(-1, 1) (animated while hovered/focused), its title and era
 *            from the narration JSON, and ⭐ when done.
 *            Under each card: small chips for the scene's explore scenes (iteration 3; order
 *            and titles from content/explore/cXX.json), ✓ when seen; a chip click remembers
 *            "came from the chapter page" so the explore's ← returns here.
 * Inputs:    mountChapter(app, chapterId)
 * Outputs:   returns unmount() (stops hover animations, abandons pending thumbnail loads).
 * Invariants: thumbnails load one scene at a time (keeps the UI responsive), are drawn with
 *            g.thumb (no era plate) and free their baked layers after the first draw; a scene that
 *            fails to load shows "Đang xây dựng" but stays clickable (the scene screen
 *            explains the problem).
 *            3D scenes (mode '3d', iteration 5): the thumbnail is rendered once through a
 *            temporary offscreen js/core/three3d.js host (composited), which is disposed right
 *            after the snapshot; there is no live hover preview for them (one WebGL context
 *            per hovered card would be too heavy on tablets).
 * Failure:   unknown/disabled chapter -> friendly message + back link; missing narration
 *            -> titles fall back to "Phần N".
 */
import { h } from './dom.js';
import { chapterById } from '../content/chapters.js';
import { isDone, isSeen } from '../core/store.js';
import { loadExploreData, setReturn } from '../core/explore.js';
import { loadScene, loadNarration } from '../core/loader.js';
import { makeG, drawFrame, ensureInit } from '../core/stage.js';
import { createThree, is3d } from '../core/three3d.js';

export async function mountChapter(app, chapterId, opts = {}) {
  const ch = chapterById(chapterId);
  const back = h('a', { class: 'btn btn-back', href: '#/', text: '← Trang chủ' });
  if (!ch || !ch.enabled) {
    app.root.appendChild(h('section', { class: 'screen chapter-screen' },
      h('header', { class: 'ch-head' }, back, h('h1', { text: ch ? ch.title : 'Không tìm thấy chương' })),
      h('p', { class: 'ch-empty', text: 'Chương này sắp ra mắt. Em quay lại sau nhé!' })));
    return () => {};
  }
  document.title = `${ch.title} — Hành Trình Lịch Sử`;
  const [{ data: narr }, { data: xdata }] = await Promise.all([loadNarration(ch.id), loadExploreData(ch.id)]);
  if (opts.stale?.()) return () => {}; // router moved on while loading: add nothing to the DOM
  const nScene = (id) => narr?.scenes?.find((s) => s.id === id);

  const cards = ch.scenes.map((id, i) => {
    const ns = nScene(id);
    const thumb = h('canvas', { class: 'sc-thumb', width: 480, height: 270 });
    const card = h('a', { class: 'sc-card loading' + (isDone(id) ? ' done' : ''), href: `#/s/${id}`, onClick: () => app.unlockAudio() },
      h('div', { class: 'sc-media' }, thumb, h('div', { class: 'sc-play', text: '▶' }), isDone(id) ? h('div', { class: 'sc-star', text: '⭐' }) : null),
      h('div', { class: 'sc-body' },
        h('div', { class: 'sc-no', text: `Phần ${i + 1}` }),
        h('div', { class: 'sc-title', text: ns?.title || `Phần ${i + 1}` }),
        ns?.era ? h('div', { class: 'sc-era', text: ns.era }) : null));
    const xs = (xdata?.scenes || []).filter((x) => x.parent === id);
    const chips = xs.length ? h('div', { class: 'xp-chips', role: 'list', 'aria-label': 'Khám phá thêm' },
      xs.map((x) => h('a', {
        class: 'xp-chip' + (isSeen(x.id) ? ' seen' : ''), href: `#/s/${x.id}`, role: 'listitem', title: x.title,
        onClick: () => { app.unlockAudio(); setReturn({ explore: x.id, parent: id, beat: -1, from: 'chapter' }); },
      }, h('span', { class: 'xp-chip-icon', 'aria-hidden': 'true', text: x.icon || '🔍' }), h('span', { class: 'xp-chip-t', text: x.title || x.id }),
      isSeen(x.id) ? h('span', { class: 'xp-chip-ok', text: '✓' }) : null))) : null;
    return { id, card, thumb, cell: h('div', { class: 'sc-cell' }, card, chips) };
  });

  const screen = h('section', { class: 'screen chapter-screen' },
    h('header', { class: 'ch-head' },
      back,
      h('div', { class: 'ch-titles' },
        h('div', { class: 'ch-kicker', text: `Chương ${ch.no} · ${narr?.era || ch.era}` }),
        h('h1', { text: narr?.title || ch.title }))),
    h('div', { class: 'sc-grid' }, cards.map((c) => c.cell)));
  app.root.appendChild(screen);

  let dead = false;
  const stops = [];
  (async () => {
    for (const c of cards) {
      if (dead) return;
      try {
        const bundle = await loadScene(c.id);
        if (dead) return;
        const ctx = c.thumb.getContext('2d');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        c.thumb.width = Math.round(480 * dpr); c.thumb.height = Math.round(270 * dpr);
        const g = makeG(ctx, bundle, c.thumb.width / 1920, { thumb: true });
        const three = is3d(bundle);
        if (three) {
          bundle.three = await createThree(bundle, { width: c.thumb.width, height: c.thumb.height });
          if (dead) { bundle.three.dispose(); return; }
        }
        ensureInit(bundle, g);
        try {
          drawFrame(g, bundle, -1, 1, { composite: true });
        } finally {
          if (three) { bundle.three.dispose(); bundle.three = null; }
        }
        // keep a snapshot of the still card and free the baked full-size layers (a c04 chapter page
        // would otherwise hold ~115 MB of canvases before the scene itself loads; iteration-2 review m4)
        const snap = document.createElement('canvas');
        snap.width = c.thumb.width; snap.height = c.thumb.height;
        snap.getContext('2d').drawImage(c.thumb, 0, 0);
        bundle.layers.clear();
        const still = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(snap, 0, 0); };
        c.card.classList.remove('loading');
        if (three) { await new Promise((r) => setTimeout(r, 0)); continue; }
        // gentle live preview while hovered / focused (layers re-bake lazily and are freed again afterwards)
        let raf = 0, t0 = 0;
        const loop = () => {
          try { drawFrame(g, bundle, -1, 1 + (performance.now() - t0) / 1000); } catch (_) { return; }
          raf = requestAnimationFrame(loop);
        };
        const on = () => { if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(loop); } };
        const off = () => { cancelAnimationFrame(raf); raf = 0; try { still(); bundle.layers.clear(); } catch (_) { /* */ } };
        c.card.addEventListener('pointerenter', on);
        c.card.addEventListener('focus', on);
        c.card.addEventListener('pointerleave', off);
        c.card.addEventListener('blur', off);
        stops.push(() => cancelAnimationFrame(raf));
      } catch (e) {
        console.warn(`thumbnail ${c.id}:`, e);
        c.card.classList.remove('loading');
        c.card.classList.add('broken');
        c.card.querySelector('.sc-media').appendChild(h('div', { class: 'sc-wip', text: 'Đang xây dựng' }));
      }
      await new Promise((r) => setTimeout(r, 0));
    }
  })();

  return () => { dead = true; stops.forEach((f) => f()); };
}
