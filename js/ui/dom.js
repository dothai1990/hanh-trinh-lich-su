/**
 * js/ui/dom.js — minimal DOM builder used by the screens.
 *
 * Role:      h(tag, props, ...children) -> Element. props: class, text, html (trusted
 *            literals only), style (object), dataset (object), on<Event> handlers, any
 *            other attribute. Children: Nodes, strings (as text), arrays, null/false skipped.
 * Outputs:   Element.
 * Invariants: strings are always inserted as text (no HTML injection) unless `html` is used.
 * Failure:   none (bad props are set as attributes).
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  const add = (c) => {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(add);
    else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  };
  children.forEach(add);
  return el;
}
