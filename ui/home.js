/* home.js — start page: the decks in data/ with their cover, and the ways to start one. Shown by index.html when no deck is
   asked for and the local server API is available. Resolves to false when it cannot list the decks. */
UI.home = async function () {
  const { el, icon, button, dialog, preview, lazy } = UI;
  let decks; try { decks = (await UI.api('decks')).decks; } catch (e) { console.error(e); return false; }
  const link = (path, edit) => `${location.pathname}?src=${path}${edit ? '&edit' : ''}`;
  const plain = v => strip(v).replace(/\*/g, '').replace(/\s+/g, ' ').trim();
  const titleOf = d => plain(d.meta?.title || d.cover?.title) || d.path.replace(/^data\/|\.json$/g, '');
  const asText = t => t.replace(/</g, '&lt;');          // deck text is HTML; a lone & is fine
  const day = ms => new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' }).format(ms);

  const slug = t => plain(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'presentacion';
  // Saves a new deck under the first free name: x.json, x-2.json…
  async function create(title, deck) {
    for (let n = 1; ; n++) {
      const path = `data/${slug(title)}${n > 1 ? '-' + n : ''}.json`;
      try { return (await UI.sendDeck('POST', { path }, deck)).path; } catch (e) { if (e.status !== 409 || n > 50) throw e; }
    }
  }
  function ask(heading, value, label, make) {
    const err = el('p', { class: 'ui-err', role: 'alert' }), input = el('input', { type: 'text', value, required: true, maxLength: 120, id: 'ui-newtitle' });
    const go = el('button', { type: 'submit', class: 'ui-btn primary' }, icon('check'), label);
    dialog(heading, el('form', { class: 'ui-ask', onsubmit: async e => {
      e.preventDefault(); const t = input.value.trim(); if (!t) return;
      go.disabled = true; err.textContent = '';
      try { location.href = link(await create(t, await make(t)), true); } catch (x) { console.error(x); err.textContent = 'No se pudo crear: ' + x.message; go.disabled = false; }
    } }, el('label', { htmlFor: 'ui-newtitle' }, 'Título'), input, err, go));
    input.focus(); input.select();
  }
  const newDeck = () => ask('Nueva presentación', '', 'Crear y editar', t => {
    const title = asText(t);
    return { meta: { title }, slides: [{ type: 'cover', title, subtitle: 'Subtítulo' }, { type: 'closing', title: 'Gracias' }] };
  });
  const duplicate = d => ask('Duplicar presentación', titleOf(d) + ' (copia)', 'Duplicar y editar', async t => {
    const { deck } = await UI.api('deck?path=' + encodeURIComponent(d.path));
    deck.meta = { ...deck.meta, title: asText(t) }; return deck;
  });

  const cards = decks.map(d => {
    const p = preview(), t = titleOf(d);
    const n = el('li', { class: 'ui-deck' },
      el('a', { href: link(d.path), 'aria-label': 'Abrir ' + t }, d.error ? el('div', { class: 'ui-prev ui-bad' }, icon('warning'), 'El archivo tiene un error') : p.node),
      el('div', { class: 'ui-deckinfo' }, el('b', {}, t), el('small', {}, d.error ? d.path : `${d.count} slide${d.count === 1 ? '' : 's'} · ${day(d.mtime)}`)),
      !d.error && el('div', { class: 'ui-decktools' },
        el('a', { class: 'ui-x', href: link(d.path, true), title: 'Editar', 'aria-label': 'Editar ' + t }, icon('pencil-simple')),
        el('button', { type: 'button', class: 'ui-x', title: 'Duplicar', 'aria-label': 'Duplicar ' + t, onclick: () => duplicate(d) }, icon('copy'))));
    n._find = (t + ' ' + d.path).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    n._draw = () => { if (!d.error) p.show({ deck: { meta: d.meta, slides: [{ ...d.cover, hidden: false }] }, at: { n: 1, total: d.count, sec: 1 }, still: true }); };
    return n;
  });
  const none = el('p', { class: 'ui-none', hidden: true }, 'Ninguna presentación coincide con la búsqueda.');
  const search = decks.length > 6 && el('input', { type: 'search', class: 'ui-search', placeholder: 'Buscar presentación', 'aria-label': 'Buscar presentación', oninput: e => {
    const q = e.target.value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    cards.forEach(c => { c.hidden = !c._find.includes(q); }); none.hidden = cards.some(c => !c.hidden);
  } });
  const root = el('main', { id: 'home' },
    el('header', {}, el('h1', {}, 'Tus presentaciones'), search, el('div', { class: 'ui-actions' },
      button('Abrir archivo', 'folder-open', () => $('#file').click()), button('Pegar JSON', 'clipboard-text', openPaste),
      el('a', { class: 'ui-btn', href: location.pathname + '?demo' }, icon('play'), 'Ver demo'),
      button('Nueva presentación', 'plus', newDeck, 'primary'))),
    el('ul', {}, cards), none);
  document.body.classList.add('home'); document.body.append(root);
  document.title = 'Tus presentaciones';
  lazy(cards, root, n => n._draw());
  return true;
};
