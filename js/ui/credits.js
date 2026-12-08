/**
 * js/ui/credits.js — "Nguồn ảnh & âm thanh" screen (spec §4, §3.5 credits.json).
 *
 * Role:      list every shipped image credit from assets/credits.json, plus how the
 *            narration voice, sound effects and drawn graphics were made.
 * Inputs:    mountCredits(app); assets/credits.json = [{id, title, author, license,
 *            licenseUrl, source, changes}]
 * Outputs:   returns unmount() (no-op).
 * Invariants: all values inserted as text (credits come from third-party metadata);
 *            links only when the URL is http(s).
 * Failure:   missing/invalid credits.json -> a friendly "chưa có danh sách" line.
 */
import { h } from './dom.js';
import { fetchJSON } from '../core/assets.js';

const safeUrl = (u) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? u : null);
const link = (u, text) => (safeUrl(u) ? h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text }) : h('span', { text }));

export async function mountCredits(app, opts = {}) {
  document.title = 'Nguồn ảnh & âm thanh — Hành Trình Lịch Sử';
  let items = null, err = null;
  try {
    items = await fetchJSON('assets/credits.json', { cache: false });
    if (!Array.isArray(items)) throw new Error('credits.json is not an array');
  } catch (e) { err = e; }
  if (opts.stale?.()) return () => {}; // router moved on while loading

  const list = items && items.length
    ? h('ul', { class: 'cr-list' }, items.map((c) => h('li', { class: 'cr-item' },
      h('div', { class: 'cr-title', text: c.title || c.id }),
      h('div', { class: 'cr-meta' },
        c.author ? h('span', {}, 'Tác giả: ', h('b', { text: String(c.author) })) : null,
        c.license ? h('span', {}, 'Giấy phép: ', link(c.licenseUrl, String(c.license))) : null,
        c.source ? h('span', {}, link(c.source, 'Xem nguồn gốc')) : null),
      c.changes ? h('div', { class: 'cr-changes', text: 'Chỉnh sửa: ' + c.changes } ) : null)))
    : h('p', { class: 'cr-empty', text: err ? 'Chưa có danh sách nguồn ảnh.' : 'Chưa dùng ảnh nào.' });

  app.root.appendChild(h('section', { class: 'screen credits-screen' },
    h('header', { class: 'ch-head' }, h('a', { class: 'btn btn-back', href: '#/', text: '← Trang chủ' }),
      h('div', { class: 'ch-titles' }, h('div', { class: 'ch-kicker', text: 'Cảm ơn các tác giả' }), h('h1', { text: 'Nguồn ảnh & âm thanh' }))),
    h('div', { class: 'cr-wrap' },
      h('section', { class: 'cr-block' },
        h('h2', { text: 'Hình ảnh' }),
        h('p', { class: 'cr-note', text: 'Ảnh sinh vật và ảnh vũ trụ lấy từ Wikimedia Commons và NASA/ESA, chỉ dùng giấy phép tự do (Public Domain, CC0, CC BY, CC BY-SA). Ảnh đã được tách nền để làm hoạt hình.' }),
        list),
      h('section', { class: 'cr-block' },
        h('h2', { text: 'Âm thanh & giọng đọc' }),
        h('ul', { class: 'cr-list plain' },
          h('li', { text: 'Giọng đọc: giọng tiếng Việt tổng hợp (Microsoft Edge TTS, vi-VN-HoaiMyNeural), tạo sẵn thành tệp mp3.' }),
          h('li', { text: 'Hiệu ứng âm thanh: tổng hợp trực tiếp bằng WebAudio trong trình duyệt — không dùng tệp ghi âm.' }),
          h('li', { text: 'Vũ trụ, ánh sáng, bụi, lửa, phong cảnh: vẽ bằng mã (Canvas 2D).' }))))));
  return () => {};
}
