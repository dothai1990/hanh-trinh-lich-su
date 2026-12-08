/**
 * js/ui/scene.js — the scene screen: stage + hotspot/hint + subtitles + controls + end card
 *                  (spec §4), and the still-frame mode used for screenshots (spec §3.9).
 *
 * Role:      mount a scene by id, wire the Player to the DOM, keyboard and touch.
 * Inputs:    mountScene(app, sceneId, {still?: {beat, t, subs, ui, targets, reveal},
 *                                   stale?: () => boolean, at?: k})
 *            stale() true = the router already moved on: load/start are skipped.
 *            at = k (route #/s/<id>?at=k): start at the held end of beat k (return path).
 *            sceneId may be an explore scene 'cXXsYYxN' (iteration-3 design §1).
 *            app = {root, navigate, unlockAudio, settings, setSetting} from main.js
 * Outputs:   returns unmount() (stops player, narration, ambience, listeners).
 *            Still mode draws exactly one frame and sets document.title = 'STILL READY'
 *            ('STILL ERROR' if the scene failed to load/render).
 * Controls:  ← Về chương, ⟲ xem lại nhịp, ◀ nhịp trước, Tiếp ▶, 🔊/🔇, CC, Tự chạy,
 *            ⛶ toàn màn hình (only where the Fullscreen API exists, js/core/compat.js).
 *            Keys: Space/Enter/→ next · ← previous · R replay · M mute · Esc back.
 *            Click/tap anywhere on the stage = next, except inside an explore target ring
 *            (drawn by the player while it waits for a tap) = open that explore scene.
 * Explore:   (iteration 3) parent scenes: targets, end card "🔍 Khám phá thêm" list; the
 *            return point {explore, parent, beat} goes to sessionStorage (js/core/explore.js).
 *            Explore scenes: breadcrumb "Parent › Explore" in the title area (parent part is a
 *            button), ← / Esc go back to the parent at the held beat; end card "← Quay lại:
 *            <parent>" + sibling explores. `seen` is stored when any beat starts.
 *            Reveal beats (beat.reveal): js/ui/reveal.js cover, then the beat starts.
 *            Cards: finishing a beat named in a card's unlock (or the end of an explore that
 *            lists cards) collects it: toast "✨ Em nhận được thẻ mới: …" + chime.
 *            Still mode extras: &targets=1 draws the targets of (beat) with their ids;
 *            &reveal=1 lays the untouched reveal cover of that beat.
 * Invariants: the stage is a 16:9 letterbox inside the free area, HiDPI capped by the quality
 *            level (stage.js fitCanvas + js/core/quality.js); overlay sizes scale with the
 *            stage width via the --sw CSS variable.
 *            Loading: while "Đang tải…" shows, every beat's first frame (t = 0.2 s) is drawn
 *            once so lazily baked layers are ready before the click (review m1; ≤ ~4 s,
 *            skipped in still mode).
 *            Quality: a FrameGovernor watches frame intervals (auto mode) and steps the
 *            level down; the canvas is then re-fitted with the new caps (no flapping).
 *            A non-blocking "Xoay ngang máy để xem to hơn" hint shows in portrait (CSS).
 * 3D:        (iteration 5) a scene with mode '3d' gets a second <canvas class="stage-canvas3d">
 *            UNDER the 2D canvas, driven by a js/core/three3d.js host created after the bundle
 *            loads (bundle.three) and before the pre-bake; it follows the 2D backing size
 *            (resize, quality governor: same caps, shadows off on low) and is disposed with
 *            its canvas on unmount (no GPU leaks between scenes). No WebGL -> the stage
 *            draws the friendly fallback frame; narration and controls keep working.
 *            Recap beats (beat.recap) are drawn by the stage (js/core/recap.js) like any beat.
 * Failure:   load errors show a friendly panel with a back button; render errors show a
 *            small banner (the player keeps running).
 */
import { h } from './dom.js';
import { loadScene } from '../core/loader.js';
import { makeG, drawFrame, ensureInit, fitCanvas } from '../core/stage.js';
import { Player } from '../core/player.js';
import { Narrator, splitSentences, sentenceAt } from '../core/narrator.js';
import * as sfx from '../core/sfx.js';
import { chapterById, nextSceneId } from '../content/chapters.js';
import { isExploreId, parentOf, targetsFor, hitTarget, setReturn, getReturn, returnHash } from '../core/explore.js';
import { drawTargets } from '../core/targets.js';
import { isSeen, markSeen } from '../core/store.js';
import { loadCards, unlocksFor, cardById, collect } from '../core/cards.js';
import { mountReveal } from './reveal.js';
import { showToast } from './toast.js';
import { FrameGovernor, applyToG, currentLevel } from '../core/quality.js';
import { createThree, is3d } from '../core/three3d.js';
import { CAPS, toggleFullscreen, isFullscreen } from '../core/compat.js';

const btn = (cls, label, title, onClick) =>
  h('button', { class: 'cbtn ' + cls, type: 'button', title, 'aria-label': title, onClick }, label);

export async function mountScene(app, id, opts = {}) {
  const still = opts.still || null;
  const S = app.settings;
  const isExplore = isExploreId(id);
  const chapter = id.startsWith('_demo') ? null : chapterById(id.slice(0, 3));
  const backHash = isExplore ? returnHash(id) : chapter ? `#/c/${chapter.id}` : '#/';

  // ---- DOM ---------------------------------------------------------------
  const canvas = h('canvas', { class: 'stage-canvas' });
  const hintText = h('div', { class: 'hint' });
  const hotspot = h('div', { class: 'hotspot hidden', 'aria-hidden': 'true' },
    h('span', { class: 'ring' }), h('span', { class: 'ring ring2' }), h('span', { class: 'dot' }), hintText);
  const subsText = h('span');
  const subs = h('div', { class: 'subs hidden', 'aria-live': 'polite' }, subsText);
  const endCard = h('div', { class: 'endcard hidden', role: 'dialog' });
  const errBanner = h('div', { class: 'stage-error hidden' });
  const loading = h('div', { class: 'stage-loading' }, h('div', { class: 'spinner' }), h('div', { text: 'Đang tải…' }));
  const box = h('div', { class: 'stage-box' }, canvas, hotspot, subs, endCard, errBanner, loading);
  const wrap = h('div', { class: 'stage-wrap' }, box);

  const titleEl = h('div', { class: 'ctitle' });
  const dots = h('div', { class: 'beat-dots', 'aria-hidden': 'true' });
  const bBack = btn('c-back', '←', isExplore ? 'Quay lại (Esc)' : 'Về chương (Esc)', () => app.navigate(backHash));
  const bReplay = btn('c-replay', '⟲', 'Xem lại nhịp này (R)', () => player?.replay());
  const bPrev = btn('c-prev', '◀', 'Nhịp trước (←)', () => player?.prev());
  const bNext = btn('c-next', 'Tiếp ▶', 'Tiếp (Space, Enter, →)', () => { app.unlockAudio(); player?.skip(); });
  const bMute = btn('c-mute toggle', '🔊', 'Tắt/bật tiếng (M)', () => ready && setMuted(!S.muted));
  const bSubs = btn('c-subs toggle', 'CC', 'Phụ đề', () => ready && setSubs(!S.subs));
  const bAuto = btn('c-auto toggle', 'Tự chạy', 'Tự chạy sang nhịp tiếp', () => ready && setAuto(!S.auto));
  const bFull = CAPS.fullscreen && !still
    ? btn('c-full', '⛶', 'Toàn màn hình', () => { toggleFullscreen(document.documentElement); })
    : null;
  const controls = h('nav', { class: 'controls' },
    h('div', { class: 'cgroup left' }, bBack, h('div', { class: 'cinfo' }, titleEl, dots)),
    h('div', { class: 'cgroup right' }, bReplay, bPrev, bNext, bMute, bSubs, bAuto, bFull));
  const rotateHint = still ? null : h('div', { class: 'rotate-hint', role: 'status' },
    h('span', { class: 'rotate-icon', 'aria-hidden': 'true', text: '📱↻' }),
    h('span', { text: 'Xoay ngang máy để xem to hơn' }),
    h('button', { class: 'rotate-close', type: 'button', 'aria-label': 'Đóng', onClick: () => rotateHint.remove() }, '✕'));
  const screen = h('section', { class: 'screen scene-screen' + (still ? ' still' : '') }, wrap, controls, rotateHint);
  app.root.appendChild(screen);

  let player = null, g = null, bundle = null, dead = false, canvas3d = null;
  let ready = false;   // true once the player + toggles exist (clicks during "Đang tải…" are ignored)
  const cleanups = [];
  const gov = new FrameGovernor({
    onChange: (level, avg) => {
      console.info(`[quality] ${id}: avg frame ${avg.toFixed(1)} ms -> ${level}`);
      if (g) applyToG(g);
      bundle?.three?.applyQuality?.(currentLevel());
      fit = resize();
    },
  });
  gov.hold(1500);
  if (bFull) {
    const onFs = () => { bFull.textContent = isFullscreen() ? '🗗' : '⛶'; bFull.title = isFullscreen() ? 'Thoát toàn màn hình' : 'Toàn màn hình'; };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    cleanups.push(() => { document.removeEventListener('fullscreenchange', onFs); document.removeEventListener('webkitfullscreenchange', onFs); });
  }

  // ---- sizing ---------------------------------------------------------------
  const resize = () => {
    const r = wrap.getBoundingClientRect();
    const f = fitCanvas(canvas, { w: Math.max(160, r.width), h: Math.max(90, r.height) });
    box.style.width = f.cssW + 'px';
    box.style.height = f.cssH + 'px';
    box.style.setProperty('--sw', f.cssW + 'px');
    if (g) g.scale = f.scale;
    if (canvas3d && bundle?.three?.ok) bundle.three.resize(canvas.width, canvas.height);
    if (still && g) drawStill();
    gov.hold(800);
    return f;
  };
  let fit = resize();
  // still mode observes too: headless browsers may settle the viewport after load, and a
  // still frame must always match the final viewport (resize() redraws it).
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => { fit = resize(); });
    ro.observe(wrap);
    cleanups.push(() => ro.disconnect());
  } else {
    window.addEventListener('resize', resize);
    cleanups.push(() => window.removeEventListener('resize', resize));
  }

  const unmount = () => {
    dead = true;
    player?.destroy();
    cleanups.forEach((f) => f());
    if (bundle?.three) { bundle.three.dispose(); bundle.three = null; }
    if (canvas3d) { canvas3d.remove(); canvas3d = null; }
  };

  // ---- load -----------------------------------------------------------------
  try {
    bundle = await loadScene(id);
  } catch (e) {
    loading.remove();
    box.appendChild(h('div', { class: 'stage-fail' },
      h('h2', { text: 'Phần này đang được xây dựng' }),
      h('p', { text: 'Em quay lại sau nhé!' }),
      h('pre', { text: String(e.message || e) }),
      h('a', { class: 'btn btn-primary', href: backHash, text: '← Quay lại' })));
    if (still) document.title = 'STILL ERROR';
    console.error(e);
    return unmount;
  }
  if (dead || opts.stale?.()) { unmount(); return unmount; }
  if (is3d(bundle)) {
    canvas3d = h('canvas', { class: 'stage-canvas3d', 'aria-hidden': 'true' });
    box.insertBefore(canvas3d, canvas);
    box.classList.add('has-3d');
    bundle.three = await createThree(bundle, { canvas: canvas3d, width: canvas.width, height: canvas.height, level: currentLevel() });
    if (!bundle.three.ok) { console.warn(`[scene ${id}] 3D unavailable (${bundle.three.reason}): ${bundle.three.error}`); canvas3d.remove(); canvas3d = null; }
    if (bundle.three.reason === 'init') bundle.errors.push(bundle.three.error);
    if (dead || opts.stale?.()) { unmount(); return unmount; }
  }
  if (still) loading.remove();
  if (bundle.errors.length) console.warn(`[scene ${id}]`, bundle.errors);

  const sceneNo = chapter ? chapter.scenes.indexOf(isExplore ? parentOf(id) : id) + 1 : 0;
  if (isExplore) {
    // breadcrumb "Parent › Explore"; the parent part goes back (same as ← / Esc)
    titleEl.append(
      h('span', { class: 'ckicker crumb' },
        h('button', { class: 'crumb-parent', type: 'button', title: 'Quay lại', onClick: () => app.navigate(backHash) },
          bundle.explore?.parentTitle || parentOf(id)),
        h('span', { class: 'crumb-sep', 'aria-hidden': 'true', text: ' › ' }),
        h('span', { text: '🔍 Khám phá thêm' })),
      h('span', { class: 'cname', text: `${bundle.explore?.icon || '🔍'} ${bundle.title}` }));
  } else {
    titleEl.append(
      h('span', { class: 'ckicker', text: chapter ? `Chương ${chapter.no} · Phần ${sceneNo}` : 'Kiểm tra engine' }),
      h('span', { class: 'cname', text: bundle.title }));
  }
  document.title = still ? document.title : `${bundle.title} — Hành Trình Lịch Sử`;
  const dotEls = bundle.beats.map(() => h('i'));
  dots.append(...dotEls);
  g = makeG(canvas.getContext('2d'), bundle, fit.scale);

  // review m1: bake each beat's first frame now (hidden under "Đang tải…"), not on the click
  async function prebake() {
    const t0 = performance.now();
    try { ensureInit(bundle, g); } catch (_) { return; } // the player reports init errors
    for (let b = 0; b < bundle.beats.length; b++) {
      if (dead || opts.stale?.()) return;
      try { drawFrame(g, bundle, b, 0.2); } catch (_) { /* reported by the player later */ }
      if (performance.now() - t0 > 4000) return;
      await new Promise((r) => setTimeout(r, 0)); // let the spinner breathe
    }
  }

  // ---- overlay helpers --------------------------------------------------------
  const showHint = (beat) => {
    if (!beat || !beat.hotspot) { hotspot.classList.add('hidden'); return; }
    const { x, y } = beat.hotspot;
    hotspot.style.left = (x / 19.2) + '%';
    hotspot.style.top = (y / 10.8) + '%';
    hotspot.classList.toggle('below', y < 330);
    hotspot.classList.toggle('to-left', x > 1480);
    hotspot.classList.toggle('to-right', x < 440);
    hintText.textContent = beat.hint || 'Bấm để xem tiếp';
    hotspot.classList.remove('hidden');
  };
  const setSubtitle = (text) => {
    subsText.textContent = text || '';
    subs.classList.toggle('hidden', !text || !S.subs);
  };
  const setDots = (k, phase) => {
    dotEls.forEach((d, i) => {
      d.className = i < k || (i === k && (phase === 'done' || phase === 'end')) ? 'done' : i === k ? 'now' : '';
    });
  };

  function drawStill() {
    const b = Math.max(-1, Math.min(bundle.beats.length - 1, Number.isFinite(still.beat) ? still.beat : -1));
    const t = Number.isFinite(still.t) ? still.t : 1;
    try {
      ensureInit(bundle, g);
      drawFrame(g, bundle, b, t);
    } catch (e) {
      errBanner.textContent = 'Lỗi vẽ: ' + e.message;
      errBanner.classList.remove('hidden');
      console.error(e);
      return false;
    }
    if (b >= 0 && still.subs) {
      const sents = splitSentences(bundle.beats[b].text);
      const i = sentenceAt(sents, Math.min(0.999, t / (bundle.beats[b].duration || 8)));
      subsText.textContent = sents[i] || '';
      subs.classList.toggle('hidden', !sents.length);
    }
    if (still.ui) { showHint(b < 0 ? bundle.beats[0] : null); setDots(b, 'playing'); }
    if (still.targets) {
      try { drawTargets(g, targetsFor(bundle.mod, b, bundle.beats.length), 0.4, { labels: true }); } catch (e) { console.error(e); }
    }
    if (still.reveal && b >= 0 && bundle.beats[b].reveal && !box.querySelector('.reveal')) {
      mountReveal(box, bundle.beats[b].reveal, { interactive: false });
    }
    return true;
  }

  if (still) {
    // wait for the stylesheet/layout to settle (no-ui hides the controls) before measuring
    if (document.readyState !== 'complete') await new Promise((r) => window.addEventListener('load', r, { once: true }));
    fit = resize();
    g.scale = fit.scale;
    const ok = drawStill();
    requestAnimationFrame(() => requestAnimationFrame(() => { document.title = ok ? 'STILL READY' : 'STILL ERROR'; }));
    return unmount;
  }

  // ---- live player ------------------------------------------------------------
  await prebake();
  if (dead || opts.stale?.()) { if (!dead) unmount(); return unmount; }
  loading.remove();
  const narrator = new Narrator({ manifest: bundle.manifest });
  const setMuted = (m) => {
    app.setSetting('muted', m);
    sfx.setMuted(m);
    narrator.setMuted(m);
    bMute.textContent = m ? '🔇' : '🔊';
    bMute.setAttribute('aria-pressed', String(m));
  };
  const setSubs = (on) => {
    app.setSetting('subs', on);
    bSubs.classList.toggle('on', on);
    bSubs.setAttribute('aria-pressed', String(on));
    subs.classList.toggle('hidden', !on || !subsText.textContent);
  };
  const setAuto = (on) => {
    app.setSetting('auto', on);
    bAuto.classList.toggle('on', on);
    bAuto.setAttribute('aria-pressed', String(on));
    player?.setAuto(on);
  };
  setMuted(!!S.muted); setSubs(S.subs !== false); setAuto(!!S.auto);

  // ---- explores: open one, list them as big cards ------------------------------
  const openExplore = (xid, beat) => {
    app.unlockAudio();
    if (isExplore) {
      const r = getReturn();
      setReturn(r && r.parent === parentOf(id) ? { ...r, explore: xid } : { explore: xid, parent: parentOf(id), beat: -1, from: 'chapter' });
    } else {
      setReturn({ explore: xid, parent: id, beat, from: 'scene' });
    }
    app.navigate(`#/s/${xid}`);
  };
  const xpCard = (x, beat) => h('button', {
    class: 'xp-card' + (isSeen(x.id) ? ' seen' : ''), type: 'button', onClick: () => openExplore(x.id, beat),
  },
  h('span', { class: 'xp-icon', 'aria-hidden': 'true', text: x.icon || '🔍' }),
  h('span', { class: 'xp-title', text: x.title || x.id }),
  isSeen(x.id) ? h('span', { class: 'xp-seen', text: '✓' }) : null);

  // Element.append(null) would insert the text "null": skip empty slots
  const appendAll = (el, ...kids) => el.append(...kids.filter((k) => k != null && k !== false));
  let endHidden = false;
  const hideEnd = () => { endHidden = true; endCard.classList.add('hidden'); };
  const showEnd = () => {
    endHidden = false;
    endCard.innerHTML = '';
    const last = bundle.beats.length - 1;
    if (isExplore) {
      const sibs = (bundle.explore?.siblings || []).filter((x) => x.id !== id);
      const toChapter = backHash.startsWith('#/c/');
      appendAll(endCard,
        h('div', { class: 'end-star', text: bundle.explore?.icon || '🔍' }),
        h('h2', {}, 'Em đã khám phá: ', h('span', { text: bundle.title })),
        sibs.length ? h('p', { class: 'xp-label', text: '🔍 Khám phá thêm' }) : null,
        sibs.length ? h('div', { class: 'xp-list' }, sibs.map((x) => xpCard(x, last))) : null,
        h('div', { class: 'end-actions' },
          h('button', { class: 'btn btn-primary', type: 'button', onClick: () => app.navigate(backHash) },
            toChapter ? '← Về chương' : `← Quay lại: ${bundle.explore?.parentTitle || ''}`),
          h('button', { class: 'btn', type: 'button', onClick: () => { endCard.classList.add('hidden'); player.restart(); } }, '⟲ Xem lại')));
    } else {
      const nxt = id.startsWith('_demo') ? null : nextSceneId(id);
      const xs = bundle.explores || [];
      appendAll(endCard,
        h('div', { class: 'end-star', text: '⭐' }),
        h('h2', {}, 'Hoàn thành: ', h('span', { text: bundle.title })),
        nxt || xs.length ? null : h('p', { text: chapter ? 'Em đã xem hết chương này rồi. Giỏi quá!' : 'Hết phần kiểm tra.' }),
        xs.length ? h('p', { class: 'xp-label', text: '🔍 Khám phá thêm' }) : null,
        xs.length ? h('div', { class: 'xp-list' }, xs.map((x) => xpCard(x, last))) : null,
        h('div', { class: 'end-actions' },
          h('button', { class: 'btn', type: 'button', onClick: () => { endCard.classList.add('hidden'); player.restart(); } }, '⟲ Xem lại'),
          targetsFor(bundle.mod, last, bundle.beats.length).length
            ? h('button', { class: 'btn', type: 'button', onClick: hideEnd }, '👀 Xem tranh') : null,
          nxt ? h('button', { class: 'btn btn-primary', type: 'button', onClick: () => app.navigate(`#/s/${nxt}`) }, 'Chương nhỏ tiếp theo ▶') : null,
          h('button', { class: 'btn' + (nxt ? '' : ' btn-primary'), type: 'button', onClick: () => app.navigate(backHash) }, chapter ? 'Về chương' : 'Về trang chủ')));
    }
    endCard.classList.remove('hidden');
    endCard.querySelector('.btn-primary')?.focus({ preventScroll: true });
  };

  // ---- cards: unlock on beat finish / explore end ----------------------------------
  let cards = [];
  loadCards().then((r) => { cards = r.cards; });
  const award = (list) => {
    for (const c of list) {
      if (!c || !collect(c.id, id)) continue;
      showToast(`✨ Em nhận được thẻ mới: ${c.nick || c.name}!`, {
        href: `#/cards/${c.id}`,
        onShow: () => sfx.play('chime', { vol: 0.55, pitch: 1.25 }),
      });
    }
  };
  const onBeatFinished = (k) => {
    award(unlocksFor(cards, id, bundle.beats[k]?.id));
    if (isExplore && k === bundle.beats.length - 1) award((bundle.explore?.cards || []).map((cid) => cardById(cards, cid)));
  };

  // ---- reveal beats ------------------------------------------------------------------
  const onReveal = (rv, k, done) => mountReveal(box, rv, {
    onDone: () => { sfx.play('sparkle', { vol: 0.5 }); done(); },
    onFirstTouch: () => app.unlockAudio(),
  });

  player = new Player({
    bundle, g, sfx, narrator, auto: !!S.auto,
    startAt: Number.isFinite(opts.at) ? { beat: opts.at, held: true } : null,
    reveal: true, targets: true,
    ui: {
      onBeatFinished,
      onReveal,
      endHidden: () => endHidden,
      onPhase: (phase, k) => {
        setDots(k, phase);
        screen.dataset.phase = phase;
        bPrev.disabled = k < 0;
        bReplay.disabled = k < 0;
        if (phase !== 'end') endCard.classList.add('hidden');
        if (phase === 'playing' && isExplore) markSeen(id); // any beat start counts (a card's 'Xem cảnh' may open mid-way)
      },
      onHint: (beat) => showHint(beat),
      onSubtitle: setSubtitle,
      onEnd: showEnd,
      onBusyClick: () => { box.classList.remove('busy'); void box.offsetWidth; box.classList.add('busy'); },
      onFrame: (dt) => gov.sample(dt),
      onBeatStart: () => gov.hold(1200),
      onRenderError: (msg) => {
        errBanner.textContent = 'Cảnh này đang gặp lỗi vẽ: ' + msg;
        errBanner.classList.remove('hidden');
      },
    },
  });

  // ---- input ------------------------------------------------------------------
  const onStageClick = (e) => {
    if (e.target.closest('.endcard, .stage-error, .reveal')) return;
    app.unlockAudio();
    const tg = player.targetsNow();
    if (tg.length) {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / Math.max(1, r.width)) * 1920, y = ((e.clientY - r.top) / Math.max(1, r.height)) * 1080;
      const hit = hitTarget(tg, x, y);
      if (hit) { openExplore(hit.id, player.phase === 'intro' ? -1 : player.beat); return; }
    }
    if (player.phase === 'end') { if (endHidden) showEnd(); return; }
    if (player.phase === 'playing') spark(e);
    player.next();
  };
  box.addEventListener('click', onStageClick);
  function spark(e) {
    const r = box.getBoundingClientRect();
    const s = h('span', { class: 'tap-spark', style: { left: (e.clientX - r.left) + 'px', top: (e.clientY - r.top) + 'px' } });
    box.appendChild(s);
    setTimeout(() => s.remove(), 700);
  }
  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    let handled = true;
    if (k === ' ' || k === 'Enter' || k === 'ArrowRight') {
      if (!endCard.classList.contains('hidden') && k === 'Enter' && document.activeElement?.closest('.endcard')) return; // let the focused button act
      app.unlockAudio(); player.next();
    } else if (k === 'ArrowLeft') player.prev();
    else if (k === 'r' || k === 'R') player.replay();
    else if (k === 'm' || k === 'M') setMuted(!S.muted);
    else if (k === 'Escape') app.navigate(backHash);
    else handled = false;
    if (handled) { e.preventDefault(); if (document.activeElement?.blur && document.activeElement.closest?.('.controls')) document.activeElement.blur(); }
  };
  window.addEventListener('keydown', onKey);
  cleanups.push(() => window.removeEventListener('keydown', onKey));

  if (bundle.errors.length && id !== '_demo') {
    errBanner.textContent = 'Cảnh này còn thiếu nội dung: ' + bundle.errors[0];
    errBanner.classList.remove('hidden');
    setTimeout(() => errBanner.classList.add('hidden'), 6000);
  }
  if (opts.stale?.()) { unmount(); return unmount; } // navigated away while loading
  ready = true;
  player.start();
  return unmount;
}
