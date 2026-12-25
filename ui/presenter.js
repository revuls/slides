/* presenter.js — presenter view: a second window with the current slide, what the next click brings, the notes and the time.
   The window has no code of its own: this page builds it and drives it, so both always show the same position.
   openPresenter() in index.html opens the window inside the click or key press (popup blockers) and calls UI.presenter(w). */
UI.presenter = function (w) {
  const { el, icon, button, preview } = UI, d = w.document;
  if (w._sync) { w.focus(); return w._sync(); }          // already open

  d.documentElement.lang = 'es'; d.title = 'Vista de presentador';
  document.querySelectorAll('link[rel=stylesheet]').forEach(l => d.head.append(el('link', { rel: 'stylesheet', href: l.href })));
  // The miniatures only listen to the window that holds them, so messages must leave from a function of that window
  const sc = d.createElement('script'); sc.textContent = 'function relay(f, m, o) { f.postMessage(m, o); }'; d.head.append(sc);
  w.addEventListener('message', UI.hear);

  const now = preview('', w.relay), after = preview('', w.relay);
  const step = el('span'), end = el('p', { class: 'ui-pend' }, 'Fin de la presentación'), notes = el('div', { class: 'ui-pnotes', tabIndex: 0, role: 'region', 'aria-label': 'Notas del orador' });
  const board = el('div', { class: 'ui-ink' }); now.node.append(board);   // point and draw on the miniature: it happens on the real slide
  const count = el('b'), time = el('b', { class: 'ui-ptime' }), clock = el('span'), nextName = el('h2', {}, 'A continuación');

  /* time since the window was opened */
  let from = Date.now(), held = 0;                       // held: elapsed ms while paused, 0 = running
  const two = n => String(n).padStart(2, '0');
  const tick = () => {
    const s = Math.floor((held || Date.now() - from) / 1000), h = Math.floor(s / 3600);
    time.textContent = (h ? h + ':' : '') + two(Math.floor(s / 60) % 60) + ':' + two(s % 60);
    clock.textContent = new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  };
  const pause = button('Pausar', 'pause', () => {
    if (held) { from = Date.now() - held; held = 0; } else held = Math.max(1, Date.now() - from);
    pause.replaceChildren(icon(held ? 'play' : 'pause'), held ? 'Seguir' : 'Pausar'); tick();
  });
  const reset = button('Reiniciar', 'arrow-counter-clockwise', () => { from = Date.now(); if (held) held = 1; tick(); });

  const tools = [['laser', 'Puntero', 'cursor-click'], ['pen', 'Dibujar', 'scribble-loop']].map(([t, label, ico]) => { const b = button(label, ico, () => Ink.set(t)); b._t = t; return b; });
  const edits = [button('Deshacer', 'arrow-counter-clockwise', Ink.undo), button('Borrar', 'trash', Ink.clear)];
  const place = e => { const r = board.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1920, (e.clientY - r.top) / r.height * 1080]; };
  board.addEventListener('pointerdown', e => { if (e.button) return; if (Ink.tool === 'pen') { e.preventDefault(); board.setPointerCapture(e.pointerId); Ink.down(...place(e)); } else Ink.point(...place(e)); });
  board.addEventListener('pointermove', e => { if (Ink.tool === 'laser') Ink.point(...place(e)); else if (e.buttons) Ink.move(...place(e), e.shiftKey); });
  ['pointerup', 'pointercancel'].forEach(t => board.addEventListener(t, Ink.up));
  board.addEventListener('pointerleave', () => { if (Ink.tool === 'laser') Ink.point(-1); });
  const ink = () => {
    const v = Ink.svg(), cs = G.els[G.cur] && getComputedStyle(G.els[G.cur]);
    board.innerHTML = (v ? v.outerHTML : '') + (Ink.x >= 0 ? `<i style="left:${Ink.x / 19.2}%;top:${Ink.y / 10.8}%"></i>` : '');
    ['--accent', '--fg', '--brand'].forEach(k => cs && board.style.setProperty(k, cs.getPropertyValue(k)));
    board.dataset.tool = Ink.tool; tools.forEach(b => b.setAttribute('aria-pressed', b._t === Ink.tool)); edits.forEach(b => { b.hidden = !v; });
  };

  let size = 24; try { size = +localStorage.getItem('slides-notes-size') || 24; } catch (e) { /* storage blocked */ }
  const zoom = by => { size = Math.max(16, Math.min(48, size + by)); notes.style.fontSize = size + 'px'; try { localStorage.setItem('slides-notes-size', size); } catch (e) { /* storage blocked */ } };
  const sizer = (label, ico, by) => el('button', { type: 'button', class: 'ui-x', title: label, 'aria-label': label, onclick: () => zoom(by) }, icon(ico));

  const move = fn => { if (document.body.classList.contains('ov')) closeOverview(); fn(); };
  d.body.className = 'ui-pres';
  d.body.append(
    el('header', {}, time, pause, reset, ...tools, ...edits, el('div', { class: 'ui-pclock' }, icon('clock'), clock)),
    el('section', { class: 'ui-pnow' }, el('div', { class: 'ui-phead' }, el('h2', {}, 'En pantalla'), step), now.node,
      el('nav', { 'aria-label': 'Mover la presentación' }, button('Anterior', 'caret-left', () => move(prev)), count, button('Siguiente', 'caret-right', () => move(next), 'primary'))),
    el('section', { class: 'ui-pside' }, nextName, el('div', { class: 'ui-pnext' }, after.node, end),
      el('div', { class: 'ui-phead' }, el('h2', {}, 'Notas'), el('div', {}, sizer('Letra más pequeña', 'minus', -4), sizer('Letra más grande', 'plus', 4))), notes));
  zoom(0); tick();

  /* what each miniature shows; it is only sent again when it changes */
  const sent = new Map();
  const show = (p, i, k) => {
    const m = { deck: { meta: { ...G.source.meta, style: G.styleId, theme: G.theme, mode: G.forceDark ? 'dark' : 'light' }, slides: [{ ...G.source.slides[i], hidden: false }] },
      at: { n: G.num[i], total: G.shown, sec: G.secNo[i] }, untrusted: G.untrusted, still: true, step: k };
    const key = JSON.stringify(m); if (sent.get(p) !== key) { sent.set(p, key); p.show(m); }
  };
  let queued = false;
  const sync = () => {
    if (queued) return; queued = true;
    queueMicrotask(() => {                               // go() and setStep() call this half way: wait until they finish
      queued = false; if (w.closed || !G.els.length || G.cur < 0) return;
      const i = G.cur, steps = G.els[i]._steps.length, more = G.step < steps, back = !more && G.hid[i] && atDetail(), k = more ? i : back ? G.trail.at(-1).from : beside(1), last = !more && k === i;
      show(now, i, G.step);
      after.node.hidden = last; end.hidden = !last; if (!last) show(after, k, more ? G.step + 1 : back ? G.trail.at(-1).step : 0);
      nextName.textContent = more ? 'Al siguiente clic' : 'A continuación';
      step.textContent = steps ? `Clic ${G.step} de ${steps}` : '';
      count.textContent = `${G.num[i]} / ${G.shown}`;
      const text = String(G.deck.slides[i].notes || '');
      if (notes._text !== text) { notes._text = text; notes.textContent = text || 'Sin notas para este slide.'; notes.classList.toggle('none', !text); notes.scrollTop = 0; }
      d.title = 'Presentador · ' + document.title;
    });
  };

  w.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if ((e.key === ' ' || e.key === 'Enter') && e.target.closest?.('button')) return;
    const scrolls = e.target === notes && notes.scrollHeight > notes.clientHeight;
    const fn = { ArrowRight: next, PageDown: next, ' ': next, Enter: next, ArrowLeft: prev, PageUp: prev, Backspace: prev, Home: () => go(G.hid.indexOf(false)), End: () => go(G.hid.lastIndexOf(false)), ...(scrolls ? {} : { ArrowDown: next, ArrowUp: prev }) }[e.key];
    if (fn) { e.preventDefault(); return move(fn); }
    ({ r: () => Ink.set('laser'), d: () => Ink.set('pen'), z: Ink.undo, x: Ink.clear, Escape: () => Ink.set('') })[e.key.length > 1 ? e.key : e.key.toLowerCase()]?.();
  });
  w.setInterval(tick, 500);                              // its own timer: this page may be hidden behind it, and then it is slowed down
  const close = () => w.close();
  addEventListener('pagehide', close);
  w.addEventListener('pagehide', () => { if (G.onMove === sync) G.onMove = G.onInk = null; removeEventListener('pagehide', close); });
  G.onMove = w._sync = sync; G.onInk = ink; ink();
  w.focus(); sync();
};
