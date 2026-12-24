/* ui.js — shared pieces of the on-demand screens in ui/ (style gallery, home, presenter view, HTML export) and of the editor's version history.
   Loaded by loadUI() in index.html; it uses the engine's globals (G, THEMES, loadStyle…). Class prefix: "ui-". */
window.UI = (function () {
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k === 'class') n.className = v;
      else if (k in n && k !== 'list') n[k] = v;
      else n.setAttribute(k, v === true ? '' : v);
    });
    kids.flat().forEach(c => { if (c != null && c !== false) n.append(c); });
    return n;
  };
  const icon = name => el('i', { class: 'ph ph-' + name, 'aria-hidden': 'true' });
  const button = (label, ico, fn, cls = '') => el('button', { type: 'button', class: 'ui-btn ' + cls, onclick: fn }, ico && icon(ico), label);

  // Native modal dialog: the browser handles focus and Esc. Keys pressed inside never reach the engine's shortcuts.
  function dialog(title, body, o = {}) {
    const d = el('dialog', { class: 'ui-dialog ' + (o.cls || ''), 'aria-label': title, onkeydown: e => e.stopPropagation(), onclick: e => { if (e.target === d) d.close(); }, onclose: () => { d.remove(); o.onclose?.(); } },
      el('div', { class: 'ui-box' }, el('header', {}, el('h2', {}, title), el('button', { type: 'button', class: 'ui-x', 'aria-label': 'Cerrar', onclick: () => d.close() }, icon('x'))), body));
    document.body.append(d); d.showModal();
    return d;
  }

  /* A live miniature: this same page in an iframe (?preview), which draws the slide it is sent. Each one has its own style and theme. */
  const ready = new WeakMap();
  const hear = e => { if (e.data?.slidesPreviewReady) ready.get(e.source)?.(); };
  addEventListener('message', hear);
  // post: how to send, for a miniature that lives in another window (presenter.js)
  function preview(cls = '', post = (win, m, origin) => win.postMessage(m, origin)) {
    const f = el('iframe', { class: 'ui-frame', tabIndex: -1, 'aria-hidden': 'true' }), box = el('div', { class: 'ui-prev ' + cls }, f);
    let on = false, last = null;
    const send = () => { if (on && last) post(f.contentWindow, { slidesPreview: last }, location.protocol === 'file:' ? '*' : location.origin); };
    const start = () => { if (f.src) return; f.addEventListener('load', () => { ready.set(f.contentWindow, () => { on = true; send(); }); }, { once: true }); f.src = location.pathname + '?preview'; };
    // the frame says "ready" from its own load event, just before ours: register as soon as its window exists
    const show = msg => { last = msg; if (!f.src) { start(); if (f.contentWindow) ready.set(f.contentWindow, () => { on = true; send(); }); } send(); };
    return { node: box, show };
  }
  // Runs fn the first time each node gets near the visible part of root
  function lazy(nodes, root, fn) {
    const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); fn(e.target); } }), { root, rootMargin: '300px' });
    nodes.forEach(n => o.observe(n)); return o;
  }

  const api = async (path, opts) => {
    const r = await fetch('api/' + path, opts), j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || r.status), { status: r.status });
    return j;
  };
  const sendDeck = (method, query, deck) => api('deck?' + new URLSearchParams(query), { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(deck, null, 2) + '\n' });

  return { el, icon, button, dialog, preview, hear, lazy, api, sendDeck };
})();
