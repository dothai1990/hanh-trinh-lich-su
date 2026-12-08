/**
 * js/ui/tablet.js — "📱 Mở trên máy tính bảng" panel on the PC home screen
 *                   (iteration-2 spec §1 "PC home screen"; simplified 2026-10-16, single launcher, ADR-0004).
 *
 * Role:      show how to open the app on a tablet. The one server (play.bat) is always reachable
 *            from the LAN: TWO big offline QR codes side by side, "Mạng LAN (IPv4)" and
 *            "IPv6", each with its URL as text, plus 3 kid-simple steps. A side with no usable
 *            address shows a plain message instead of a QR ("Máy chưa có IPv6 dùng được").
 * Inputs:    isHostPC() — true when the page is opened on the PC itself (loopback host);
 *            openTabletPanel(parent, {fetchInfo?}) — fetchInfo() defaults to GET /api/lan-info
 *            (served to loopback clients only), JSON {port, ipv4, ipv6, urls[]} where ipv4 /
 *            ipv6 are full URLs ("http://192.168.1.20:8735/", "http://[2001:db8::1]:8735/") or null.
 * Outputs:   openTabletPanel returns close(); the panel is a modal dialog appended to
 *            `parent` (closes on ✕, Esc or a click on the backdrop) and focuses ✕. When every
 *            QR is drawn, document.body.dataset.qr = 'ready' (used by screenshots).
 *            renderQR(canvas, text, cssSize) draws a crisp QR (quiet zone 4, EC level M).
 * Invariants: no network beyond this server: the QR library is the vendored ES module
 *            vendor/qrcode-generator-2.0.4/qrcode.mjs (MIT, see its LICENSE/SOURCE.txt),
 *            imported lazily only when the panel opens. The QR text is exactly the URL shown.
 * Failure:   lan-info unreachable/404/bad JSON -> a short "restart play.bat" message; QR library or
 *            drawing failure -> the URL is still shown as large text.
 */
import { h } from './dom.js';

const QR_MODULE = '../../vendor/qrcode-generator-2.0.4/qrcode.mjs';

export function isHostPC() {
  const hn = (location.hostname || '').toLowerCase();
  return hn === '127.0.0.1' || hn === 'localhost' || hn === '[::1]' || hn === '::1';
}

async function defaultFetchInfo() {
  const r = await fetch('/api/lan-info', { cache: 'no-store' });
  if (!r.ok) throw new Error('lan-info HTTP ' + r.status);
  return r.json();
}

export async function renderQR(canvas, text, cssSize = 300) {
  const mod = await import(QR_MODULE);
  const qrcode = mod.default || mod.qrcode;
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount(), quiet = 4, total = n + quiet * 2;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const cell = Math.max(2, Math.floor((cssSize * dpr) / total));
  canvas.width = canvas.height = cell * total;
  canvas.style.width = canvas.style.height = Math.round((cell * total) / dpr) + 'px';
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#05060c';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
    }
  }
  return n;
}

const step = (no, text) => h('li', { class: 'tp-step' }, h('span', { class: 'tp-no', text: String(no) }), h('span', { text }));

/** Side-by-side layout needs ~2 columns; on a narrow screen they stack and the QR shrinks. */
export function qrSize(w = window.innerWidth, hgt = window.innerHeight) {
  const stacked = w <= 760;
  const size = stacked ? Math.min(w - 110, 260) : Math.min(280, (Math.min(w, 980) - 150) / 2, hgt * 0.36);
  return Math.max(150, Math.floor(size));
}

/** One QR column: caption, QR + URL text, or a plain "not available" box. */
function qrColumn(kind, caption, url, offText, size, pending) {
  if (!url) {
    return h('section', { class: 'tp-col off tp-' + kind },
      h('h3', { class: 'tp-cap', text: caption }),
      h('div', { class: 'tp-qr-box tp-off', style: { width: size + 'px', minHeight: Math.round(size * 0.6) + 'px' } },
        h('p', { text: offText })));
  }
  const qrCanvas = h('canvas', { class: 'tp-qr', role: 'img', 'aria-label': 'Mã QR ' + caption + ': ' + url });
  const qrBox = h('div', { class: 'tp-qr-box' }, qrCanvas);
  pending.push(renderQR(qrCanvas, url, size).then(
    () => { qrBox.classList.add('ready'); },
    (e) => { console.warn('QR failed', e); qrBox.replaceChildren(h('div', { class: 'tp-qr-fail', text: 'Không vẽ được mã QR — hãy gõ địa chỉ bên dưới.' })); }));
  return h('section', { class: 'tp-col tp-' + kind },
    h('h3', { class: 'tp-cap', text: caption }),
    qrBox,
    h('div', { class: 'tp-url', text: url }));
}

function lanBody(info) {
  const v4 = info.ipv4 || null, v6 = info.ipv6 || null;
  if (!v4 && !v6) {
    return h('div', { class: 'tp-body tp-single' },
      h('p', { class: 'tp-lead', text: 'Máy tính chưa kết nối mạng Wi-Fi nào.' }),
      h('p', { text: 'Hãy kết nối Wi-Fi của gia đình, rồi đóng cửa sổ máy chủ đen và mở lại play.bat.' }));
  }
  const size = qrSize();
  const pending = [];
  const cols = h('div', { class: 'tp-cols' },
    qrColumn('v4', 'Mạng LAN (IPv4)', v4, 'Máy chưa kết nối mạng LAN', size, pending),
    qrColumn('v6', 'IPv6', v6, 'Máy chưa có IPv6 dùng được', size, pending));
  Promise.all(pending).then(() => {
    // one code can have more modules than the other: give both white cards the same size
    const boxes = [...cols.querySelectorAll('.tp-qr-box:not(.tp-off)')];
    const m = Math.max(0, ...boxes.map((b) => parseFloat((b.firstChild.style || {}).width) || 0));
    if (m) boxes.forEach((b) => { b.style.width = m + 'px'; b.style.height = m + 'px'; });
    document.body.dataset.qr = 'ready';
  });
  return h('div', { class: 'tp-body tp-stack' },
    cols,
    h('ol', { class: 'tp-steps' },
      step(1, 'Máy tính bảng dùng chung Wi-Fi với máy tính này.'),
      step(2, 'Mở Máy ảnh (Camera), hướng vào một mã QR.'),
      step(3, 'Chạm vào đường link hiện ra. Xong rồi!')),
    h('p', { class: 'tp-note', text: 'Quét mã bên trái trước. Không mở được thì thử mã IPv6. Giữ cửa sổ máy chủ mở trong khi xem; chỉ dùng ở Wi-Fi gia đình.' }));
}

function errorBody() {
  return h('div', { class: 'tp-body tp-single' },
    h('p', { class: 'tp-lead', text: 'Chưa lấy được địa chỉ của máy tính.' }),
    h('p', { text: 'Hãy đóng cửa sổ máy chủ đen rồi mở lại bằng play.bat.' }));
}

export function openTabletPanel(parent, { fetchInfo = defaultFetchInfo } = {}) {
  const body = h('div', { class: 'tp-body tp-single' }, h('div', { class: 'spinner' }));
  const close = () => {
    document.removeEventListener('keydown', onKey, true);
    dlg.remove();
  };
  const bClose = h('button', { class: 'tp-close', type: 'button', 'aria-label': 'Đóng', onClick: close }, '✕');
  const card = h('div', { class: 'tp-card' },
    h('header', { class: 'tp-head' }, h('h2', { text: '📱 Mở trên máy tính bảng' }), bClose),
    body);
  const dlg = h('div', { class: 'tp-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Mở trên máy tính bảng' }, card);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  document.addEventListener('keydown', onKey, true);
  parent.appendChild(dlg);
  bClose.focus({ preventScroll: true });
  Promise.resolve().then(fetchInfo).then(
    (info) => body.replaceWith(info && typeof info === 'object' ? lanBody(info) : errorBody()),
    () => body.replaceWith(errorBody()));
  return close;
}
