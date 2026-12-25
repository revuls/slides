/* editor.js — visual deck editor. Loaded on demand by openEditor() in index.html; it shares the engine's globals (G, slideHTML, refreshSlide…).
   It edits G.source, the deck as it was loaded, so sanitized text never reaches the saved file. The form comes from editor/schema.js.
   Saving: through the API of scripts/serve.mjs for a same-origin data/*.json deck (autosave); otherwise to a file the user picks, or a download. */
(function () {
  const S = window.SLIDE_SCHEMA;
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (v == null || (v === false && k !== 'spellcheck')) return;
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k === 'class') n.className = v;
      else if (k === 'html') n.innerHTML = v;
      else if (k in n && k !== 'list') n[k] = v;
      else n.setAttribute(k, v === true ? '' : v);
    });
    kids.flat().forEach(c => { if (c != null && c !== false) n.append(c); });
    return n;
  };
  const icon = name => el('i', { class: name.startsWith('fill:') ? `ph-fill ph-${name.slice(5)}` : `ph ph-${name}`, 'aria-hidden': 'true' });
  const btn = (name, title, fn, o = {}) => el('button', { type: 'button', class: o.class || 've-ib', title, 'aria-label': title, disabled: o.disabled, onclick: fn }, icon(name), o.text);
  const clone = o => JSON.parse(JSON.stringify(o));
  const plain = v => String(v ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const debounce = (fn, ms) => { let t; const d = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; d.flush = (...a) => { clearTimeout(t); t = null; fn(...a); }; d.cancel = () => { clearTimeout(t); t = null; }; return d; };
  const typeOf = s => S.types[s?.type];

  const state = { sel: new Set(), anchor: 0, inline: null, open: false, pick: false, tab: 'slide', raw: false, past: [], future: [], snapshot: '', coalesce: null, coalesceAt: 0, closed: new Set(), issues: [], source: null };
  const save = { mode: 'none', hash: '', dirty: false, busy: false, again: false, handle: null, backedUp: false, status: 'saved', animations: [] };
  const refs = {};
  let thumbObserver = null;

  /* ---------- deck edits ---------- */
  const slides = () => G.source.slides;
  const current = () => slides()[G.cur];
  // Every edit goes through here: history → preview → autosave
  function commit(scope = 'slide', key = null) {
    const snap = JSON.stringify(G.source);
    if (snap === state.snapshot) return;
    const now = Date.now();
    if (!(key && key === state.coalesce && now - state.coalesceAt < 1500)) { state.past.push(state.snapshot); if (state.past.length > 200) state.past.shift(); }
    state.coalesce = key; state.coalesceAt = now;
    state.future = []; state.snapshot = snap; G.json = snap;
    markDirty(); updateUndo();
    if (scope !== 'slide') rebuild(scope === 'style');
    else if (state.tab === 'deck') softRebuild();
    else livePreview();
  }
  const livePreview = debounce(() => {
    const i = G.cur; if (state.inline || !G.source || !slides()[i]) return;   // the text being typed on the slide is that preview: rendering would drop the caret
    G.deck.slides[i] = G.untrusted ? sanitizeDeck(slides()[i]) : slides()[i];
    const node = refreshSlide(i); if (node) node.classList.add('static');
    drawThumb(i); updateSlideNotice(); drawBuild();
  }, 140);
  // Deck text (title, date…) appears on every slide: re-render them all but leave the form, which is being typed in, alone
  const softRebuild = debounce(() => {
    if (state.inline) return softRebuild();
    renderDeck(G.source, { untrusted: G.untrusted, animOK: G.animOK, share: G.share, slide: G.cur });
    markStatic(); buildRail(); updateCounter(); updateTitle(); drawBuild();
  }, 400);
  const updateTitle = () => { refs.title.textContent = plain(G.source.meta?.title || slides()[0]?.title || fileName()); };
  // Whole deck re-render: after adding, removing or moving slides, and for deck settings
  function rebuild(newStyle = false, slide = G.cur) {
    livePreview.cancel(); softRebuild.cancel();
    const n = Math.max(0, Math.min(slide, slides().length - 1));
    const done = () => { markStatic(); buildRail(); buildPanel(); updateCounter(); updateTitle(); drawBuild(); };
    const opts = { untrusted: G.untrusted, animOK: G.animOK, share: G.share, slide: n };
    if (newStyle) {
      const u = new URL(location.href);
      if (u.searchParams.has('style') || u.searchParams.has('theme')) { u.searchParams.delete('style'); u.searchParams.delete('theme'); history.replaceState(null, '', u); }   // the deck's own setting must win over the URL
      return buildPresentation(G.source, opts).then(done);
    }
    renderDeck(G.source, opts); done();
  }
  const markStatic = () => G.els.forEach(n => { n.classList.add('static'); settleCounters(n); });
  function goTo(i, keepSel) {
    if (i < 0 || i >= slides().length) return;
    endInline(true);
    if (!keepSel) { state.sel.clear(); state.anchor = i; }
    if (i === G.cur) return paintSel();
    livePreview.flush();
    go(i, true); G.els[i].classList.add('static');
    state.raw = false;
    paintSel();
    $$('.ve-th', refs.rail)[i]?.scrollIntoView({ block: 'nearest' });
    updateCounter(); buildPanel(); drawBuild();
  }
  function restore(snap, pushTo) {
    endInline(true); state.sel.clear();
    pushTo.push(state.snapshot);
    const style = G.source.meta?.style;
    state.snapshot = snap; G.source = JSON.parse(snap); G.json = snap; state.source = G.source; state.coalesce = null;
    markDirty(); updateUndo();
    rebuild(style !== G.source.meta?.style);
  }
  const undo = () => { if (state.past.length) restore(state.past.pop(), state.future); };
  const redo = () => { if (state.future.length) restore(state.future.pop(), state.past); };

  /* slide operations */
  function addSlide(type) {
    const s = clone(S.types[type].sample), at = G.cur + 1;
    slides().splice(at, 0, s); G.cur = at; closeModal();
    commit('deck');
    setTimeout(() => { const first = $('input[type=text],textarea', refs.form); first?.focus(); first?.select(); }, 60);
  }
  // Operations act on the selected slides: several (⌘/Ctrl or Shift + click in the rail) or just the current one
  const picked = () => (state.sel.size > 1 ? [...state.sel].filter(i => i < slides().length).sort((a, b) => a - b) : [G.cur]);
  const many = (n, one, more) => (n === 1 ? one : `${n} ${more}`);
  function select(i, e) {
    if (e?.shiftKey) { const [a, b] = [Math.min(state.anchor, i), Math.max(state.anchor, i)]; state.sel = new Set(Array.from({ length: b - a + 1 }, (_, k) => a + k)); return goTo(i, true); }
    if (e?.metaKey || e?.ctrlKey) {
      if (!state.sel.size) state.sel.add(G.cur);
      if (state.sel.has(i) && state.sel.size > 1) { state.sel.delete(i); return goTo(i === G.cur ? picked()[0] : G.cur, true); }
      state.sel.add(i); state.anchor = i; return goTo(i, true);
    }
    goTo(i);
  }
  function selectAll() { state.sel = new Set(slides().map((_, i) => i)); paintSel(); }
  function paintSel() {
    const on = picked();
    $$('.ve-th', refs.rail).forEach((t, k) => { t.classList.toggle('on', k === G.cur); t.classList.toggle('sel', on.length > 1 && on.includes(k)); t.setAttribute('aria-pressed', on.includes(k)); });
    updateCounter();
  }
  // Puts copies of the given slides after the selection, and leaves them selected
  function insertSlides(list) {
    endInline(true);
    list.forEach(s => { if (s.id != null && slides().some(x => x.id === s.id)) delete s.id; });   // an id names one slide: the copy goes without
    const at = picked().at(-1) + 1; slides().splice(at, 0, ...list);
    G.cur = at; state.anchor = at; state.sel = new Set(list.length > 1 ? list.map((_, k) => at + k) : []);
    commit('deck');
  }
  const duplicateSlides = () => insertSlides(picked().map(i => clone(slides()[i])));
  function deleteSlides() {
    const gone = picked(); endInline(true);
    if (gone.length >= slides().length) return toast('La presentación necesita al menos un slide', true);
    const keep = slides().filter((_, i) => !gone.includes(i)), next = Math.min(gone[0], keep.length - 1);
    slides().splice(0, slides().length, ...keep); G.cur = next; state.sel.clear(); state.anchor = next;
    commit('deck'); toast(many(gone.length, 'Slide eliminado', 'slides eliminados') + ' · ⌘/Ctrl+Z para deshacer');
  }
  // before: position in the current order (0 … length) where the slides go
  function moveSlides(list, before) {
    endInline(true);
    const cur = slides()[G.cur], group = list.map(i => slides()[i]), rest = slides().filter((_, i) => !list.includes(i));
    const at = slides().filter((_, i) => i < before && !list.includes(i)).length;
    rest.splice(at, 0, ...group); slides().splice(0, rest.length, ...rest);
    G.cur = slides().indexOf(cur); state.anchor = G.cur; state.sel = new Set(list.length > 1 ? list.map((_, k) => at + k) : []);
    commit('deck');
  }
  function nudge(d) {
    const l = picked(); if (d < 0 ? l[0] === 0 : l.at(-1) === slides().length - 1) return;
    moveSlides(l, d < 0 ? l[0] - 1 : l.at(-1) + 2);
  }
  function toggleHidden() {
    const l = picked().map(i => slides()[i]), hide = l.some(s => s.hidden !== true);
    if (hide && slides().every(s => s.hidden === true || l.includes(s))) return toast('Tiene que quedar al menos un slide visible', true);
    endInline(true);
    l.forEach(s => { if (hide) s.hidden = true; else delete s.hidden; });
    commit('deck'); toast(hide ? many(l.length, 'Slide oculto', 'slides ocultos') + ' al presentar y en el PDF' : many(l.length, 'Slide visible', 'slides visibles'));
  }

  /* Copy and paste slides, also between decks and tabs. They travel as {"slides":[…]}, the same JSON a chat returns.
     localStorage says which text this app copied from a trusted deck: only that is pasted as is, anything else is sanitized first,
     because what is pasted gets saved and will then be trusted. */
  const CLIP = 'slides-clip';
  function copySlides() {
    const l = picked(), text = JSON.stringify({ slides: l.map(i => slides()[i]) }, null, 2);
    try { localStorage.setItem(CLIP, JSON.stringify({ text, trusted: !G.untrusted })); } catch (e) { try { localStorage.removeItem(CLIP); } catch (x) { /* storage unavailable */ } }
    toast(many(l.length, 'Slide copiado', 'slides copiados') + ' · pégalo aquí o en otra presentación');
    return text;
  }
  const readClip = () => { try { return JSON.parse(localStorage.getItem(CLIP)); } catch (e) { return null; } };
  function pasteSlides(text) {
    let list; try { list = parseDeckText(text).slides; } catch (e) { return false; }
    if (!Array.isArray(list)) return false;
    list = list.filter(s => s && typeof s === 'object' && typeof s.type === 'string'); if (!list.length) return false;
    const clip = readClip();
    if (!(clip?.trusted && clip.text.trim() === text.replace(/\r\n/g, '\n').trim())) {
      list = sanitizeDeck(list);
      list.forEach(s => { if (s.type !== 'animation') return; delete s.code; if (!SAFE_SRC.test(String(s.src))) delete s.src; });
    }
    insertSlides(list); toast(many(list.length, 'Slide pegado', 'slides pegados'));
    return true;
  }
  function onClipboard(e) {
    if (!state.open || refs.modal || $('dialog[open]') || e.target.closest?.('input,textarea,select,[contenteditable=true]')) return;
    if (e.type === 'paste') { if (pasteSlides(e.clipboardData.getData('text'))) e.preventDefault(); return; }
    if (String(getSelection())) return;
    e.preventDefault(); e.clipboardData.setData('text/plain', copySlides());
    if (e.type === 'cut') deleteSlides();
  }
  const copyButton = () => navigator.clipboard?.writeText(copySlides()).catch(() => {});
  // Keeps what both types share: header, notes and the items of the main list
  /* Splits an article that does not fit into as many slides as it needs, measured with the real layout and the active style.
     A heading never ends a part; a paragraph longer than a whole slide is cut between sentences. */
  function splitArticle() {
    endInline(true);
    const s = current(), cols = articleCols(s), lines = String(s.text ?? '').split(/\r?\n/), units = [];
    lines.forEach((l, i) => { if (!l.trim()) return; units.push({ t: l, sep: i && lines[i - 1].trim() ? '\n' : '\n\n' }); });
    const join = u => u.map((x, i) => (i ? x.sep : '') + x.t).join('');
    const make = (u, k) => { const o = { ...clone(s), text: join(u), columns: cols, part: '9/9' }; if (k) ['id', 'subtitle', 'image', 'caption', 'notes'].forEach(f => delete o[f]); return o; };
    const fits = (u, k) => {
      const box = document.createElement('div'), o = make(u, k); box.innerHTML = slideHTML(G.untrusted ? sanitizeDeck(o) : o, G.cur, true);
      const n = box.firstElementChild; G.els[G.cur].parentElement.append(n);
      const ok = !overflows($('.body', n), 2); n.remove(); return ok;
    };
    const parts = [];
    while (units.length) {
      const k = parts.length; let n = 0; while (n < units.length && fits(units.slice(0, n + 1), k)) n++;
      if (n < units.length) {
        while (n > 1 && /^\s*#{2,3}\s/.test(units[n - 1].t)) n--;
        const lead = n === 1 && /^\s*#{2,3}\s/.test(units[0].t) ? 1 : 0;       // only a heading fits before a long paragraph: keep both together
        if (!n || lead) {
          const u = units[lead], bits = u.t.match(/[^.!?…]+(?:[.!?…]+["»”)]*\s*|$)/g) || [u.t], head = units.slice(0, lead);
          let m = 0; while (m < bits.length - 1 && fits([...head, { ...u, t: bits.slice(0, m + 1).join('').trim() }], k)) m++;
          if (!m || /<[a-z]/i.test(u.t)) n = lead + 1;                          // one endless sentence, or HTML that a cut could break: leave it whole
          else { units.splice(lead, 1, { ...u, t: bits.slice(0, m).join('').trim() }, { t: bits.slice(m).join('').trim(), sep: '\n\n' }); n = lead + 1; }
        }
      }
      parts.push(make(units.splice(0, n), k));
    }
    if (parts.length < 2) return toast('Este texto no se puede dividir más', true);
    const at = G.cur, was = s.part, list = slides(), same = x => x?.type === 'article' && x.part && x.title === s.title;
    list.splice(at, 1, ...parts);
    let a = at, b = at + parts.length;                                           // splitting one part again renumbers the whole run
    if (was) { while (same(list[a - 1])) a--; while (same(list[b])) b++; }
    list.slice(a, b).forEach((x, i) => { x.part = `${i + 1}/${b - a}`; });
    state.sel.clear(); state.anchor = at; commit('deck');
    toast(`Texto dividido en ${parts.length} slides · ⌘/Ctrl+Z para deshacer`);
  }

  function changeType(type) {
    const old = current(), T = S.types[type], next = clone(T.sample);
    const hasField = k => T.fields.some(f => f.k === k);
    ['id', 'notes', 'theme', 'chrome', 'hidden'].forEach(k => { if (old[k] != null) next[k] = old[k]; });
    ['kicker', 'title', 'subtitle', 'image', 'text'].forEach(k => { if (old[k] != null && hasField(k)) next[k] = old[k]; });
    if (old.title && !hasField('title') && hasField('text')) next.text = old.title;
    if (old.text && !old.title && hasField('title')) next.title = plain(old.text);
    const oldList = typeOf(old)?.fields.find(f => f.kind === 'list' && listKey(old, f)), newList = T.fields.find(f => f.kind === 'list');
    if (oldList && newList) {
      const items = old[listKey(old, oldList)].map(it => typeof it === 'string' ? { [oldList.str || 'title']: it } : it), keys = newList.fields.map(f => f.k), main = newList.fields.find(f => f.req && ['text', 'area'].includes(f.kind))?.k;
      next[newList.k] = items.slice(0, newList.max).map((it, n) => {
        const o = clone(next[newList.k]?.[n % (next[newList.k].length || 1)] || {});
        Object.keys(it).forEach(k => { if (keys.includes(k)) o[k] = it[k]; });
        const first = it.title ?? it.name ?? it.label ?? it.text ?? it.q; if (main && first != null && !Object.keys(it).includes(main)) o[main] = first;
        const body = it.text ?? it.desc; ['text', 'desc'].forEach(k => { if (keys.includes(k) && o[k] === undefined && body != null) o[k] = body; });
        return o;
      });
      while (next[newList.k].length < newList.min) next[newList.k].push(clone(T.sample[newList.k][next[newList.k].length % T.sample[newList.k].length]));
    }
    const grid = x => x?.fields.some(f => f.kind === 'table');                      // table, comparison and heatmap share headers + rows
    if (grid(typeOf(old)) && grid(T) && old.rows) { next.headers = old.headers; next.rows = old.rows; delete next.highlight; }
    slides()[G.cur] = next; commit('deck');
  }

  /* ---------- form: values ---------- */
  const listKey = (o, f) => [f.k, ...(f.alias || [])].find(k => Array.isArray(o?.[k])) || null;
  const scalarKey = (o, f) => (f.alt && o[f.k] == null && o[f.alt] != null ? f.alt : f.k);
  // Empty optional values drop the key, so saved decks stay as clean as hand-written ones
  function setValue(o, f, v) {
    const k = scalarKey(o, f);
    if (v === undefined || v === '' || v === null || v === f.def) { if (f.req && v !== f.def) o[k] = ''; else delete o[k]; }
    else o[k] = v;
  }
  const change = (f, o, v, key) => { setValue(o, f, v); commit(f.deck ? 'deck' : 'slide', key); if (f.redraw) buildPanel(); };
  // Keeps numbers as numbers when a text box edits them (e.g. "number": 3)
  const keepType = (old, raw) => (typeof old === 'number' && raw.trim() !== '' && !isNaN(Number(raw.replace(',', '.'))) ? Number(raw.replace(',', '.')) : raw);
  const fieldId = { n: 0 };

  function wrap(f, control, o = {}) {
    const id = control.id || (control.id = 've-f' + ++fieldId.n);
    return el('div', { class: 've-field' + (o.cls ? ' ' + o.cls : '') },
      f.label && el('label', { htmlFor: id }, f.label, f.req && el('span', { class: 've-req', title: 'Obligatorio' }, ' *')),
      o.before, control, o.after, f.hint && el('small', {}, f.hint));
  }
  function strongShortcut(e) {
    if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'b') return;
    const t = e.target, a = t.selectionStart, b = t.selectionEnd; if (a === b) return;
    e.preventDefault(); t.setRangeText(`<strong>${t.value.slice(a, b)}</strong>`, a, b, 'select'); t.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const autosize = t => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 420) + 'px'; };

  const CONTROLS = {
    text(f, o, path) {
      const inp = el('input', { type: 'text', value: o[scalarKey(o, f)] ?? '', placeholder: f.ph, onkeydown: strongShortcut, oninput: e => change(f, o, keepType(o[scalarKey(o, f)], e.target.value), path) });
      return wrap(f, inp);
    },
    area(f, o, path) {
      const t = el('textarea', { rows: f.rows || 2, value: o[scalarKey(o, f)] ?? '', placeholder: f.ph, onkeydown: strongShortcut, oninput: e => { autosize(e.target); change(f, o, e.target.value, path); } });
      requestAnimationFrame(() => autosize(t));
      return wrap(f, t);
    },
    code(f, o, path) {
      const val = o[f.k], asLines = f.lines && (Array.isArray(val) || val == null);
      const t = el('textarea', { class: 've-mono', rows: f.rows || 8, spellcheck: false, value: Array.isArray(val) ? val.join('\n') : val ?? '', oninput: e => change(f, o, e.target.value === '' ? (f.req ? '' : undefined) : asLines ? e.target.value.split('\n') : e.target.value, path) });
      const node = wrap(f, t);
      if (!f.closed || val != null) return node;
      return el('details', { class: 've-group' }, el('summary', {}, f.label), node);
    },
    number(f, o, path) {
      const shift = f.base1 ? 1 : 0, cur = o[f.k];
      const inp = el('input', { type: 'number', step: 'any', min: f.min, max: f.max, value: cur == null || cur === '' ? '' : Number(String(cur).replace(',', '.')) + shift, placeholder: f.ph, oninput: e => { const raw = e.target.value; change(f, o, raw === '' ? (f.req ? 0 : undefined) : Number(raw) - shift, path); } });
      return wrap(f, inp);
    },
    bool(f, o) {
      const on = o[f.k] ?? f.def;
      return el('label', { class: 've-check' }, el('input', { type: 'checkbox', checked: !!on, onchange: e => change(f, o, e.target.checked) }), el('span', {}, f.label), f.hint && el('small', {}, f.hint));
    },
    select(f, o) {
      const opts = dynOptions(f), cur = o[f.k] ?? f.def ?? '', all = opts.some(x => String(x[0]) === String(cur)) ? opts : [...opts, [cur, String(cur)]];
      const sel = el('select', { onchange: e => { const v = all.find(x => String(x[0]) === e.target.value)?.[0]; setValue(o, f, v === '' ? undefined : v); commit(f.rebuild ? 'style' : 'slide'); if (f.redraw && !f.rebuild) buildPanel(); } }, all.map(([v, l]) => el('option', { value: String(v), selected: String(v) === String(cur) }, l)));
      return wrap(f, sel);
    },
    // Another slide, by its "id". Choosing a slide that has none gives it one, made from its title
    slide(f, o) {
      const cur = o[f.k] ?? '', all = slides(), known = all.some(s => s.id != null && String(s.id) === String(cur));
      const sel = el('select', { onchange: e => {
        const s = all[+e.target.value]; if (!s) return;
        if (s.id == null || s.id === '') {
          const base = plain(s.title || s.type).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'slide';
          let id = base, k = 2; while (all.some(x => x.id === id)) id = `${base}-${k++}`; s.id = id;
        }
        setValue(o, f, s.id); commit('deck');
      } }, !known && el('option', { value: '', selected: true }, cur ? `No existe: ${cur}` : 'Elige un slide'),
      all.map((s, i) => s !== current() && el('option', { value: String(i), selected: known && String(s.id) === String(cur) }, `${i + 1}. ${plain(s.title || s.text || s.type).slice(0, 50)}${s.hidden === true ? ' (oculto)' : ''}`)));
      return wrap(f, sel);
    },
    // Fixed options plus a free value (a custom word for the connector, a #hex colour…)
    combo(f, o, path) {
      const OTHER = '__other', cur = o[f.k], known = f.options.some(x => x[0] === (cur ?? ''));
      const free = el('input', { type: 'text', value: known ? '' : cur ?? '', placeholder: 'Escribe el valor', hidden: known, oninput: e => { setValue(o, f, e.target.value || undefined); commit('slide', path); } });
      const sel = el('select', { onchange: e => {
        const other = e.target.value === OTHER; free.hidden = !other;
        if (other) { free.focus(); return; }
        const v = f.options.find(x => String(x[0]) === e.target.value)?.[0]; setValue(o, f, v === '' ? undefined : v); commit('slide');
      } }, f.options.map(([v, l]) => el('option', { value: String(v), selected: known && v === (cur ?? '') }, l)), el('option', { value: OTHER, selected: !known }, 'Otro…'));
      return wrap(f, sel, { after: free });
    },
    icon(f, o, path) {
      const prev = el('i', { class: 've-iprev' });
      const paint = () => { const v = String(o[f.k] ?? ''); prev.className = 've-iprev ph ' + (v ? (v.startsWith('ph-') ? v : 'ph-' + v) : 'ph-circle-dashed'); };
      const inp = el('input', { type: 'text', value: o[f.k] ?? '', placeholder: 'ph-star', spellcheck: false, oninput: e => { change(f, o, e.target.value.trim(), path); paint(); } });
      const pick = el('button', { type: 'button', class: 've-swatch', title: 'Elegir icono', 'aria-label': 'Elegir icono', onclick: () => iconPicker(v => { inp.value = v; change(f, o, v, null); paint(); }) }, prev);
      paint();
      return wrap(f, inp, { before: pick, cls: 've-inline' });
    },
    image(f, o, path) {
      const prev = el('img', { alt: '', onerror: e => { e.target.hidden = true; } });
      const paint = () => { const v = o[f.k]; prev.hidden = !v; if (v) prev.src = v; };
      const inp = el('input', { type: 'text', value: o[f.k] ?? '', placeholder: 'https://… o assets/…', spellcheck: false, oninput: e => { change(f, o, e.target.value.trim(), path); paint(); } });
      const apply = v => { inp.value = v; change(f, o, v, null); paint(); };
      const upload = async file => {
        if (!file) return;
        if (!file.type.startsWith('image/')) return toast('Ese archivo no es una imagen', true);
        box.classList.add('busy');
        try { apply(await uploadImage(file)); } catch (e) { toast('No se pudo subir: ' + e.message, true); }
        box.classList.remove('busy');
      };
      const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif,image/avif', hidden: true, onchange: e => { upload(e.target.files[0]); e.target.value = ''; } });
      const up = save.mode === 'server' && el('button', { type: 'button', class: 've-btn', onclick: () => file.click() }, icon('upload-simple'), 'Subir imagen');
      const box = el('div', { class: 've-img', ondragover: e => { e.preventDefault(); e.stopPropagation(); box.classList.add('over'); }, ondragleave: () => box.classList.remove('over'), ondrop: e => { e.preventDefault(); e.stopPropagation(); box.classList.remove('over'); if (save.mode === 'server') upload(e.dataTransfer.files[0]); else toast('Para subir imágenes, abre el deck con npm run serve', true); } }, prev, el('div', {}, inp, up, file));
      paint();
      inp.id = 've-f' + ++fieldId.n;
      return el('div', { class: 've-field' }, el('label', { htmlFor: inp.id }, f.label, f.req && el('span', { class: 've-req', title: 'Obligatorio' }, ' *')), box, f.hint && el('small', {}, f.hint));
    },
    anim(f, o, path) {
      const opts = save.animations, cur = o[f.k] ?? '';
      if (!opts.length) return wrap(f, el('input', { type: 'text', value: cur, placeholder: 'animations/…js', spellcheck: false, oninput: e => { change(f, o, e.target.value.trim(), path); } }));
      const all = opts.includes(cur) || !cur ? opts : [cur, ...opts];
      return wrap(f, el('select', { onchange: e => { change(f, o, e.target.value); } }, !cur && el('option', { value: '', selected: true }, 'Ninguna'), all.map(a => el('option', { value: a, selected: a === cur }, a.replace(/^animations\//, '').replace(/\.js$/, '')))));
    },
    nums(f, o, path) {
      const inp = el('input', { type: 'text', value: (o[f.k] || []).join(', '), placeholder: f.ph, oninput: e => { const v = e.target.value.split(/[\s,;]+/).map(Number).filter(n => Number.isInteger(n) && n > 0); change(f, o, v.length ? v : undefined, path); } });
      return wrap(f, inp);
    },
    json(f, o, path) {
      const msg = el('small', { class: 've-err', hidden: true });
      const t = el('textarea', { class: 've-mono', rows: 4, spellcheck: false, value: o[f.k] != null ? JSON.stringify(o[f.k], null, 2) : '', placeholder: '{ }', oninput: e => {
        const v = e.target.value.trim();
        try { const parsed = v ? JSON.parse(v) : undefined; if (parsed !== undefined && (typeof parsed !== 'object' || Array.isArray(parsed))) throw new Error('Debe ser un objeto { … }'); msg.hidden = true; change(f, o, parsed, path); }
        catch (err) { msg.textContent = err.message; msg.hidden = false; }
      } });
      return wrap(f, t, { after: msg });
    },
    strings(f, o, path) { return stringList(f, o, path); },
    group(f, o, path) {
      const kid = o[f.k] && typeof o[f.k] === 'object' ? o[f.k] : {}, attach = () => { if (o[f.k] !== kid) o[f.k] = kid; };
      const prune = () => { if (!f.req && !Object.keys(kid).length) delete o[f.k]; };
      const proxy = new Proxy(kid, { set(t, k, v) { t[k] = v; attach(); return true; }, deleteProperty(t, k) { delete t[k]; prune(); return true; } });   // creates the object on the first value and removes it when emptied
      const key = path + '/' + f.k, open = !f.closed && (f.req || Object.keys(kid).length > 0 || !state.closed.has(key));
      return el('details', { class: 've-group', open, ontoggle: e => toggleClosed(key, !e.target.open) }, el('summary', {}, f.label), fieldsFor(f.fields, proxy, key));
    },
    list(f, o, path) { return listField(f, o, path); },
    table(f, o) { return tableField(o, f); },
    chart(f, o) { return chartField(o); }
  };
  const toggleClosed = (key, closed) => { closed ? state.closed.add(key) : state.closed.delete(key); };
  function dynOptions(f) {
    if (f.dyn === 'styles') return [['', 'Base'], ...(window.SLIDES_STYLES || []).map(x => [x.id, x.label])];
    if (f.dyn === 'themes') return [['', 'Por defecto'], ...Object.entries(THEMES).map(([k, t]) => [k, t.label])];
    return f.options;
  }
  function fieldsFor(fields, o, path) {
    const T = (G.types || TYPES)[current()?.type];        // engine definition: tells whether the type has particles
    return fields.filter(f => !f.when || f.when(o, T)).map(f => CONTROLS[f.kind](f, o, `${path}/${f.k}`));
  }

  /* ---------- form: lists ---------- */
  // Drag to reorder (slides in the rail, items in a list). The handle is what is draggable, so text fields keep normal selection.
  function sortable(root, itemSel, handleSel, onMove) {
    let from = -1;
    const items = () => $$(':scope > ' + itemSel, root);
    root.addEventListener('dragstart', e => {
      const h = e.target.closest?.(handleSel), it = h?.closest(itemSel); if (!it || it.parentElement !== root) return;
      e.stopPropagation(); from = items().indexOf(it); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(from));
      if (e.dataTransfer.setDragImage) e.dataTransfer.setDragImage(it, 20, 20);
      it.classList.add('ve-dragging');
    });
    root.addEventListener('dragover', e => {
      if (from < 0) return; e.preventDefault(); e.stopPropagation();
      items().forEach(n => n.classList.remove('ve-before', 've-after'));
      const over = e.target.closest?.(itemSel); if (!over || over.parentElement !== root) return;
      const r = over.getBoundingClientRect();
      over.classList.add(e.clientY < r.top + r.height / 2 ? 've-before' : 've-after');
    });
    root.addEventListener('drop', e => {
      if (from < 0) return; e.preventDefault(); e.stopPropagation();
      const list = items(), over = e.target.closest?.(itemSel); let to = list.indexOf(over);
      if (to >= 0) { if (over.classList.contains('ve-after')) to++; if (from < to) to--; if (to !== from) onMove(from, to); }
      from = -1;
    });
    root.addEventListener('dragend', () => { from = -1; items().forEach(n => n.classList.remove('ve-before', 've-after', 've-dragging')); });
  }
  const arrMove = (a, from, to) => { const [x] = a.splice(from, 1); a.splice(to, 0, x); };
  const blankItem = (f, arr) => {
    const o = {}, label = f.item || 'Elemento';
    f.fields.forEach(x => {
      if (x.kind === 'list' || x.kind === 'group' || x.kind === 'bool' || x.kind === 'chart') return;
      if (x.req) o[x.k] = x.kind === 'number' ? 0 : x.kind === 'icon' ? 'ph-star' : x.kind === 'image' ? 'https://placehold.co/800x600?text=Imagen' : x.kind === 'select' ? x.options[0][0] : x.k === 'value' ? '0' : label;
    });
    if (!Object.keys(o).length) { const first = f.fields.find(x => x.kind === 'text' || x.kind === 'area'); if (first) o[first.k] = label; }
    const seed = arr[arr.length - 1];                    // a chart needs its grid; copy its shape from the previous one
    if (f.fields.some(x => x.kind === 'chart')) Object.assign(o, clone(seed && typeof seed === 'object' ? seed : { type: 'bar', labels: ['A', 'B'], datasets: [{ label: 'Serie', data: [1, 2] }] }));
    return o;
  };
  function listField(f, o, path) {
    const key = listKey(o, f) || f.k, arr = Array.isArray(o[key]) ? o[key] : [];
    const self = f.fields === 'self' ? { ...f, fields: orgFields() } : f;
    const redraw = () => { commit('slide'); buildPanel(); };
    const atMax = f.max != null && arr.length >= f.max, atMin = arr.length <= (f.min ?? 0);
    const items = el('div', { class: 've-items' }, arr.map((raw, n) => {
      const isStr = typeof raw === 'string';
      // A plain-string item is edited as an object and saved back as a string while it only has that one field
      const obj = isStr ? { [f.str]: raw } : raw;
      const sync = new Proxy(obj, { set(t, k, v) { t[k] = v; push(); return true; }, deleteProperty(t, k) { delete t[k]; push(); return true; } });
      function push() { const keys = Object.keys(obj); arr[n] = f.str && keys.length === 1 && keys[0] === f.str && isStr ? obj[f.str] : obj; }
      const summaryText = () => plain(obj.title ?? obj.name ?? obj.label ?? obj.text ?? obj.q ?? obj.value ?? obj.image ?? '') || `${f.item} ${n + 1}`;
      const label = el('span', { class: 've-sumtxt' }, summaryText());
      const itemKey = `${path}/${n}`, open = arr.length <= 4 ? !state.closed.has(itemKey) : state.closed.has('!' + itemKey);
      const body = el('div', { class: 've-itembody', oninput: () => { label.textContent = summaryText(); } }, fieldsFor(self.fields, sync, itemKey));
      return el('details', { class: 've-item', open, ontoggle: e => { if (arr.length <= 4) toggleClosed(itemKey, !e.target.open); else toggleClosed('!' + itemKey, e.target.open); } },
        el('summary', {},
          el('span', { class: 've-grip', draggable: true, title: 'Arrastra para ordenar' }, icon('dots-six-vertical')), label,
          el('span', { class: 've-tools', onclick: e => e.preventDefault() },
            btn('caret-up', 'Subir', () => { arrMove(arr, n, n - 1); redraw(); }, { disabled: n === 0 }),
            btn('caret-down', 'Bajar', () => { arrMove(arr, n, n + 1); redraw(); }, { disabled: n === arr.length - 1 }),
            btn('copy', 'Duplicar', () => { arr.splice(n + 1, 0, clone(raw)); redraw(); }, { disabled: atMax }),
            btn('trash', atMin ? `Mínimo ${f.min}` : 'Eliminar', () => { arr.splice(n, 1); if (!arr.length && !f.min) delete o[key]; redraw(); }, { disabled: atMin }))),
        body);
    }));
    sortable(items, '.ve-item', '.ve-grip', (from, to) => { arrMove(arr, from, to); redraw(); });
    const add = el('button', { type: 'button', class: 've-btn ve-add', disabled: atMax, title: atMax ? `Este tipo admite hasta ${f.max}` : '', onclick: () => {
      const it = blankItem(self, arr); if (!Array.isArray(o[key])) o[key] = arr; arr.push(it);
      commit('slide'); state.closed.add('!' + `${path}/${arr.length - 1}`); buildPanel();
    } }, icon('plus'), `Añadir ${(f.item || 'elemento').toLowerCase()}`);
    return el('div', { class: 've-list' }, el('div', { class: 've-listhd' }, el('b', {}, f.label), f.max != null && el('span', {}, `${arr.length} de ${f.max}`)), items, add);
  }
  const orgFields = () => S.types.org.fields.find(f => f.k === 'root').fields;

  function stringList(f, o, path) {
    const arr = Array.isArray(o[f.k]) ? o[f.k] : [];
    const redraw = () => { commit('slide'); buildPanel(); };
    const min = f.min ?? 0, atMax = f.max != null && arr.length >= f.max;
    const rows = el('div', { class: 've-strs' }, arr.map((v, n) => el('div', { class: 've-str' },
      el('span', { class: 've-grip', draggable: true, title: 'Arrastra para ordenar' }, icon('dots-six-vertical')),
      el('input', { type: 'text', value: v ?? '', 'aria-label': `${f.label} ${n + 1}`, onkeydown: e => {
        strongShortcut(e);
        if (e.key === 'Enter' && !atMax) { e.preventDefault(); arr.splice(n + 1, 0, ''); commit('slide'); buildPanel(); const inputs = $$(`[data-strs="${CSS.escape(path)}"] input`, refs.form); inputs[n + 1]?.focus(); }
      }, oninput: e => { arr[n] = e.target.value; commit('slide', `${path}/${n}`); } }),
      btn('x', arr.length <= min ? `Mínimo ${min}` : 'Quitar', () => { arr.splice(n, 1); if (!arr.length && !min) delete o[f.k]; redraw(); }, { disabled: arr.length <= min }))));
    sortable(rows, '.ve-str', '.ve-grip', (from, to) => { arrMove(arr, from, to); redraw(); });
    const add = el('button', { type: 'button', class: 've-btn ve-add', disabled: atMax, onclick: () => { if (!Array.isArray(o[f.k])) o[f.k] = arr; arr.push(''); commit('slide'); buildPanel(); const inputs = $$(`[data-strs="${CSS.escape(path)}"] input`, refs.form); inputs[inputs.length - 1]?.focus(); } }, icon('plus'), 'Añadir');
    return el('div', { class: 've-list', 'data-strs': path }, el('div', { class: 've-listhd' }, el('b', {}, f.label), f.max != null && el('span', {}, `${arr.length} de ${f.max}`)), f.hint && el('small', {}, f.hint), rows, add);
  }

  /* ---------- form: tables and chart data ---------- */
  function gridButton(name, title, fn, disabled) { return btn(name, title, fn, { disabled, class: 've-ib sm' }); }
  function tableField(o, f = {}) {
    if (!Array.isArray(o.headers)) o.headers = [];
    if (!Array.isArray(o.rows)) o.rows = [];
    const redraw = () => { commit('slide'); buildPanel(); };
    const cols = o.headers.length;
    const cell = (v, set, label) => el('input', { type: 'text', value: v ?? '', 'aria-label': label, oninput: e => { set(keepType(v, e.target.value)); commit('slide', label); } });
    const head = el('tr', {}, o.headers.map((h, c) => el('th', {},
      cell(h, v => { o.headers[c] = v; }, `Cabecera ${c + 1}`),
      el('div', { class: 've-coltools' },
        !f.plain && gridButton(o.highlight === c ? 'fill:star' : 'star', o.highlight === c ? 'Quitar resaltado' : 'Resaltar columna', () => { if (o.highlight === c) delete o.highlight; else o.highlight = c; redraw(); }),
        gridButton('x', 'Quitar columna', () => { o.headers.splice(c, 1); o.rows.forEach(r => r.splice(c, 1)); if (o.highlight === c) delete o.highlight; else if (o.highlight > c) o.highlight--; redraw(); }, cols <= 2)))), el('th', {}));
    const body = o.rows.map((r, n) => el('tr', {}, o.headers.map((_, c) => el('td', {}, cell(r[c], v => { r[c] = v; }, `Fila ${n + 1}, columna ${c + 1}`))), el('td', { class: 've-rowtools' },
      gridButton('caret-up', 'Subir fila', () => { arrMove(o.rows, n, n - 1); redraw(); }, n === 0),
      gridButton('x', 'Quitar fila', () => { o.rows.splice(n, 1); redraw(); }, o.rows.length <= 1))));
    return el('div', { class: 've-list' }, el('div', { class: 've-listhd' }, el('b', {}, 'Tabla'), el('span', {}, `${o.rows.length} filas · máx. ${f.max || 8} recomendado`)), f.hint && el('small', {}, f.hint),
      el('div', { class: 've-gridwrap' }, el('table', { class: 've-grid' }, el('thead', {}, head), el('tbody', {}, body))),
      el('div', { class: 've-row' },
        el('button', { type: 'button', class: 've-btn', onclick: () => { o.rows.push(o.headers.map(() => '')); redraw(); } }, icon('plus'), 'Fila'),
        el('button', { type: 'button', class: 've-btn', onclick: () => { o.headers.push(`Columna ${cols + 1}`); o.rows.forEach(r => r.push('')); redraw(); } }, icon('plus'), 'Columna')));
  }
  function chartField(c) {
    if (!Array.isArray(c.labels)) c.labels = [];
    const flat = ['doughnut', 'pie'].includes(c.type);
    const redraw = () => { commit('slide'); buildPanel(); };
    const sets = () => c.datasets ?? (c.datasets === undefined && c.data ? [c] : []);
    const series = sets();
    if (!series.length) { c.datasets = [{ label: 'Serie', data: c.labels.map(() => 0) }]; series.push(c.datasets[0]); }
    const shown = flat ? series.slice(0, 1) : series;
    const parse = raw => { const n = Number(String(raw).replace(',', '.')); return raw === '' || isNaN(n) ? null : n; };
    const lab = (v, set, label) => el('input', { type: 'text', value: v ?? '', 'aria-label': label, oninput: e => { set(e.target.value); commit('slide', label); } });
    const head = el('tr', {}, el('th', {}, 'Etiqueta'), shown.map((d, j) => el('th', {},
      flat ? 'Valor' : d === c ? 'Valor' : lab(d.label, v => { d.label = v; }, `Serie ${j + 1}`),
      !flat && d !== c && el('div', { class: 've-coltools' },
        el('select', { class: 've-mini', title: 'Color de la serie', 'aria-label': 'Color de la serie', onchange: e => { if (e.target.value) d.color = e.target.value; else delete d.color; commit('slide'); } }, [['', 'Auto'], ['orange', 'Marca'], ['navy', 'Oscuro'], ['blue', 'Secund.'], ['amber', 'Claro'], ['sky', 'Suave'], ['gray', 'Gris']].concat(d.color && !['orange', 'navy', 'blue', 'amber', 'sky', 'gray'].includes(d.color) ? [[d.color, d.color]] : []).map(([v, l]) => el('option', { value: v, selected: (d.color ?? '') === v }, l))),
        gridButton('x', 'Quitar serie', () => { c.datasets.splice(j, 1); redraw(); }, shown.length <= 1)))), el('th', {}));
    const body = c.labels.map((l, n) => el('tr', {}, el('td', {}, lab(l, v => { c.labels[n] = v; }, `Etiqueta ${n + 1}`)),
      shown.map((d, j) => el('td', {}, el('input', { type: 'number', step: 'any', value: d.data?.[n] ?? '', 'aria-label': `Valor ${n + 1}, serie ${j + 1}`, oninput: e => { d.data[n] = parse(e.target.value); commit('slide', `d${j}/${n}`); } }))),
      el('td', { class: 've-rowtools' }, gridButton('x', 'Quitar fila', () => { c.labels.splice(n, 1); series.forEach(d => d.data?.splice(n, 1)); redraw(); }, c.labels.length <= 1))));
    return el('div', { class: 've-list' }, el('div', { class: 've-listhd' }, el('b', {}, 'Datos')),
      el('div', { class: 've-gridwrap' }, el('table', { class: 've-grid' }, el('thead', {}, head), el('tbody', {}, body))),
      el('div', { class: 've-row' },
        el('button', { type: 'button', class: 've-btn', onclick: () => { c.labels.push(`Dato ${c.labels.length + 1}`); series.forEach(d => { (d.data = d.data || []).push(0); }); redraw(); } }, icon('plus'), 'Fila'),
        !flat && el('button', { type: 'button', class: 've-btn', onclick: () => {
          if (!c.datasets) { c.datasets = [{ label: c.title || 'Serie 1', data: c.data || [] }]; delete c.data; }
          c.datasets.push({ label: `Serie ${c.datasets.length + 1}`, data: c.labels.map(() => 0) }); redraw();
        } }, icon('plus'), 'Serie')));
  }

  /* ---------- panels ---------- */
  function buildPanel() {
    if (!state.open) return;
    const scroll = refs.form.scrollTop;
    refs.form.replaceChildren(state.tab === 'deck' ? deckForm() : state.raw ? rawForm() : slideForm());
    refs.form.scrollTop = scroll;
    $$('.ve-tab', refs.panel).forEach(b => b.classList.toggle('on', b.dataset.tab === state.tab));
    updateSlideNotice();
  }
  function slideForm() {
    const s = current(), T = typeOf(s), frag = document.createDocumentFragment();
    T?.migrate?.(s);
    const types = Object.entries(S.types), groups = [...new Set(types.map(([, t]) => t.group))];
    frag.append(el('div', { class: 've-field' }, el('label', { htmlFor: 've-type' }, 'Tipo de slide'),
      el('select', { id: 've-type', onchange: e => changeType(e.target.value) },
        !T && el('option', { selected: true, value: s.type }, s.type),
        groups.map(g => el('optgroup', { label: g }, types.filter(([, t]) => t.group === g).map(([k, t]) => el('option', { value: k, selected: k === s.type }, t.label)))))));
    frag.append(refs.notice = el('div', { class: 've-notice', hidden: true }));
    if (T) frag.append(...fieldsFor(T.fields, s, ''));
    else frag.append(el('p', { class: 've-empty' }, `El tipo «${s.type}» no tiene formulario. Edítalo como JSON.`));
    frag.append(CONTROLS.area({ k: 'notes', label: 'Notas del orador', rows: 3 }, s, '/notes'));
    frag.append(buildForm(s));
    frag.append(el('details', { class: 've-group', ontoggle: e => toggleClosed('!look', e.target.open), open: state.closed.has('!look') }, el('summary', {}, 'Aspecto'), fieldsFor(S.common, s, '')));
    frag.append(el('button', { type: 'button', class: 've-btn ve-rawbtn', onclick: () => { state.raw = true; buildPanel(); } }, icon('brackets-curly'), 'Ver como JSON'));
    return frag;
  }
  /* ---------- build steps: elements that appear one click at a time (slide.build, see buildSteps() in index.html) ---------- */
  // The slide's steps as arrays of element indexes, whatever form slide.build has (true, numbers, groups)
  const buildIndexes = (s, node = G.els[G.cur]) => { const all = buildables(node); return buildSteps(node, s).map(g => g.map(n => all.indexOf(n))); };
  function setBuild(s, steps) {
    steps = steps.filter(g => g.length).map(g => (g.length === 1 ? g[0] : g));
    if (steps.length) s.build = steps; else delete s.build;
    commit('slide'); buildPanel();
  }
  const elLabel = n => plain(n.textContent).slice(0, 60) || ($('img', n) ? 'Imagen' : $('canvas', n) ? 'Gráfico' : 'Elemento');
  function togglePick(on = !state.pick) {
    state.pick = on; document.body.classList.toggle('ve-picking', on);
    if (state.open) { buildPanel(); drawBuild(); }
  }
  function buildForm(s) {
    const node = G.els[G.cur], all = node ? buildables(node) : [], steps = node ? buildIndexes(s, node) : [];
    const body = [el('small', { class: 've-lead' }, 'Como en PowerPoint: los elementos elegidos aparecen uno a uno al pulsar → o espacio. ← los vuelve a ocultar.')];
    body.push(el('div', { class: 've-row' },
      el('button', { type: 'button', class: 've-btn' + (state.pick ? ' primary' : ''), onclick: () => togglePick() }, icon(state.pick ? 'check' : 'cursor-click'), state.pick ? 'Terminar' : 'Elegir en el slide'),
      el('button', { type: 'button', class: 've-btn', disabled: s.build === true, title: 'Todo el contenido (sin el título), un elemento o grupo por clic', onclick: () => { s.build = true; commit('slide'); buildPanel(); } }, icon('list-numbers'), 'Todo, uno a uno'),
      s.build ? el('button', { type: 'button', class: 've-btn', onclick: () => setBuild(s, []) }, icon('x'), 'Quitar') : null));
    // build: N → the automatic sequence, N elements appearing together on each click
    const per = Number.isInteger(s.build) ? s.build : s.build === true ? 1 : '';
    body.push(el('label', { class: 've-row ve-per' }, el('span', {}, 'Elementos a la vez por clic'),
      el('input', { type: 'number', min: 1, max: 12, value: per, placeholder: '—', title: 'Automático: todo el contenido, de N en N', onchange: e => {
        const n = Math.round(+e.target.value); if (n >= 1) s.build = n === 1 ? true : n; else delete s.build; commit('slide'); buildPanel(); } })));
    if (state.pick) body.push(el('small', { class: 've-lead ve-pickhint' }, 'Haz clic en los elementos del slide en el orden en que deben aparecer. Mayús+clic: aparece a la vez que el anterior. Clic en uno numerado: lo quita. Esc para terminar.'));
    if (s.build === true || Number.isInteger(s.build)) body.push(el('small', { class: 've-lead' }, `Automático: ${steps.length} clics. Sigue funcionando si añades o quitas puntos. Elige en el slide para personalizar el orden.`));
    if (steps.length) body.push(el('ol', { class: 've-steps' }, steps.map((g, k) => el('li', {},
      el('b', {}, k + 1),
      el('span', { title: g.map(i => elLabel(all[i])).join(' + ') }, g.map(i => elLabel(all[i])).join(' + ')),
      el('span', { class: 've-tools' },
        k > 0 ? btn('link', 'Que aparezca a la vez que el anterior', () => { const a = buildIndexes(s); a[k - 1].push(...a[k]); a.splice(k, 1); setBuild(s, a); }) : null,
        g.length > 1 ? btn('link-break', 'Separar: un clic por elemento', () => { const a = buildIndexes(s); a.splice(k, 1, ...a[k].map(i => [i])); setBuild(s, a); }) : null,
        btn('caret-up', 'Antes', () => { const a = buildIndexes(s); [a[k - 1], a[k]] = [a[k], a[k - 1]]; setBuild(s, a); }, { disabled: k === 0 }),
        btn('caret-down', 'Después', () => { const a = buildIndexes(s); [a[k + 1], a[k]] = [a[k], a[k + 1]]; setBuild(s, a); }, { disabled: k === steps.length - 1 }),
        btn('x', 'Quitar de la secuencia', () => { const a = buildIndexes(s); a.splice(k, 1); setBuild(s, a); }))))));
    const open = !!s.build || state.pick || state.closed.has('!build');
    return el('details', { class: 've-group', open, ontoggle: e => toggleClosed('!build', e.target.open) },
      el('summary', {}, 'Aparición al hacer clic', steps.length ? el('span', { class: 've-badge' }, `${steps.length} clic${steps.length > 1 ? 's' : ''}`) : null), body);
  }
  // Click on the preview while picking: add the element as the next click (Shift: with the previous one) or take it out
  function pick(e) {
    e.preventDefault();
    const s = current(), node = G.els[G.cur], all = buildables(node), hit = all.find(n => n.contains(e.target));
    if (!hit) return toast('Ese elemento no puede aparecer por separado');
    const k = all.indexOf(hit), a = buildIndexes(s), at = a.findIndex(g => g.includes(k));
    if (at >= 0) a[at] = a[at].filter(x => x !== k);
    else if (e.shiftKey && a.length) a[a.length - 1].push(k);
    else a.push([k]);
    setBuild(s, a);
  }
  // Numbered boxes over the preview: which element appears on which click (and, while picking, what can be picked)
  function drawBuild() {
    $$('.ve-bl', stage).forEach(n => n.remove());
    const node = G.els[G.cur], s = current(); if (!state.open || !node || !s) return;
    const all = buildables(node), steps = buildSteps(node, s);
    if (!steps.length && !state.pick) return;
    const r0 = node.getBoundingClientRect(), z = r0.width / 1920 || 1, layer = el('div', { class: 've-bl' }), on = new Map();
    steps.forEach((g, k) => g.forEach(n => on.set(n, k + 1)));
    all.forEach(n => {
      if (!on.has(n) && !state.pick) return;
      const r = n.getBoundingClientRect(); if (!r.width && !r.height) return;
      layer.append(el('div', { class: 've-bx' + (on.has(n) ? ' on' : ''), style: `left:${(r.left - r0.left) / z}px;top:${(r.top - r0.top) / z}px;width:${r.width / z}px;height:${r.height / z}px` }, on.has(n) ? el('b', {}, on.get(n)) : null));
    });
    node.append(layer);
  }

  function rawForm() {
    const msg = el('small', { class: 've-err', hidden: true });
    const t = el('textarea', { class: 've-mono ve-raw', spellcheck: false, value: JSON.stringify(current(), null, 2), oninput: e => {
      try {
        const v = JSON.parse(e.target.value);
        if (!v || typeof v !== 'object' || Array.isArray(v) || !v.type) throw new Error('El slide debe ser un objeto con "type"');
        msg.hidden = true; slides()[G.cur] = v; commit('slide', 'raw');
      } catch (err) { msg.textContent = err.message; msg.hidden = false; }
    } });
    return el('div', { class: 've-rawbox' }, el('button', { type: 'button', class: 've-btn', onclick: () => { state.raw = false; buildPanel(); } }, icon('arrow-left'), 'Volver al formulario'), t, msg);
  }
  function deckForm() {
    if (!G.source.meta) G.source.meta = {};
    const m = G.source.meta;
    const form = el('div', { class: 've-deckform' }, lookCard(), S.meta.filter(f => !['style', 'theme'].includes(f.k)).map(f => CONTROLS[f.kind](f, m, `/meta/${f.k}`)));
    return el('div', {}, el('p', { class: 've-lead' }, 'Estos ajustes se aplican a toda la presentación.'), form, deckStats());
  }
  // Style and colours are chosen by looking at them (ui/gallery.js)
  function lookCard() {
    const style = styleList().find(x => x.id === G.styleId)?.label, t = THEMES[G.theme];
    return el('button', { type: 'button', class: 've-look', onclick: () => openUI('gallery', { onUse: ({ style, theme }) => {
      const m = G.source.meta = G.source.meta || {};
      if (style === 'default') delete m.style; else m.style = style;
      if (theme) m.theme = theme; else delete m.theme;
      commit('style');
    } }) }, el('i', { class: 've-lookdot', style: `--a:${t.a};--b:${t.b}` }), el('span', {}, el('small', {}, 'Estilo y colores'), `${style} · ${t.label}`), icon('caret-right'));
  }
  function deckStats() {
    const n = slides().length, an = slides().filter(s => s.type === 'animation').length;
    return el('p', { class: 've-stats' }, `${n} slides${an ? ` · ${an} animaciones` : ''}`);
  }
  function updateSlideNotice() {
    if (!refs.notice?.isConnected) return;
    const here = state.issues.filter(x => x.slide === G.cur + 1), zoom = $$('.body > *', G.els[G.cur]).map(c => c.style.zoom).find(Boolean);
    const lines = here.map(x => el('div', { class: x.severity }, icon(x.severity === 'error' ? 'warning-octagon' : 'warning'), x.message));
    if (zoom) lines.unshift(el('div', { class: 'warning' }, icon('warning'), current().type === 'article' ? 'El texto no cabe y se ha reducido.' : 'El contenido no cabe y se ha reducido: acorta el texto o divide el slide.',
      current().type === 'article' && el('button', { type: 'button', class: 've-btn', onclick: splitArticle }, icon('scissors'), 'Dividir en varios slides')));
    refs.notice.replaceChildren(...lines); refs.notice.hidden = !lines.length;
  }
  function updateCounter() {
    const l = picked(), n = slides().length, hid = l.every(i => slides()[i]?.hidden === true);
    refs.counter.textContent = l.length > 1 ? `${l.length} slides seleccionados` : `Slide ${G.cur + 1} de ${n}`;
    refs.moveUp.disabled = l[0] === 0; refs.moveDown.disabled = l.at(-1) === n - 1; refs.del.disabled = refs.cut.disabled = l.length >= n;
    const t = hid ? 'Volver a mostrar (H)' : 'Ocultar al presentar (H)'; refs.hide.title = t; refs.hide.setAttribute('aria-label', t); refs.hide.replaceChildren(icon(hid ? 'eye' : 'eye-slash'));
  }
  function updateUndo() { refs.undo.disabled = !state.past.length; refs.redo.disabled = !state.future.length; }

  /* ---------- thumbnails ---------- */
  const thumbLabel = (s, i) => `${i + 1}. ${plain(s.title || s.text || s.value || typeOf(s)?.label || s.type).replace(/\*/g, '').slice(0, 60)}`;
  function killThumb(tv) {
    (tv._charts || []).forEach(c => c.destroy()); tv._charts = null;
    tv._anim?.release(); tv._anim = null;
    tv.replaceChildren();
  }
  // Paints a slide in a box. The rail passes the deck index (charts read their data from the deck); the type picker passes the sample itself.
  function paintThumb(tv, s, i, standalone) {
    killThumb(tv);
    tv.innerHTML = slideHTML(s, i, true);
    const slide = tv.firstElementChild; if (!slide) return;
    fitSlide(slide);
    if ($('.an-cv', slide)) { tv._anim = new Anim(slide, s, i); tv._anim.start({ static: true, thumb: true }); }
    if (standalone) { tv._charts = $$('canvas[data-ci]', slide).map((cv, j) => s.charts?.[j] && makeChart(cv, s.charts[j], slide.classList.contains('dark'), false, 1)).filter(Boolean); }
    else tv._charts = mountCharts(tv, false, 1);
  }
  const drawThumb = debounce(i => { const th = $$('.ve-th', refs.rail)[i]; if (!th) return; const tv = $('.ve-tv', th); tv.dataset.done = '1'; paintThumb(tv, G.deck.slides[i], i); $('.ve-thlab', th).textContent = thumbLabel(slides()[i], i); }, 300);
  function lazyThumbs(root) {
    thumbObserver?.disconnect();
    thumbObserver = new IntersectionObserver(entries => entries.forEach(e => {
      const tv = e.target; if (!e.isIntersecting || tv.dataset.done) return;
      tv.dataset.done = '1'; tv._paint();
    }), { root, rootMargin: '400px' });
  }
  function buildRail() {
    $$('.ve-tv', refs.rail).forEach(killThumb);
    lazyThumbs(refs.railList);
    refs.railList.replaceChildren(...slides().map((s, i) => {
      const tv = el('div', { class: 've-tv' }); tv._paint = () => paintThumb(tv, G.deck.slides[i], i);
      thumbObserver.observe(tv);
      return el('div', { class: 've-th' + (s.hidden === true ? ' hid' : ''), role: 'button', tabIndex: 0, 'aria-label': thumbLabel(s, i) + (s.hidden === true ? ' (oculto)' : ''), onclick: e => select(i, e), onkeydown: e => { if (e.key === 'Enter') select(i, e); } },
        el('div', { class: 've-thbox', draggable: true }, tv, el('span', { class: 've-no' }, i + 1), s.hidden === true && el('span', { class: 've-hid' }, icon('eye-slash'))), el('span', { class: 've-thlab' }, thumbLabel(s, i)));
    }));
    paintSel();
    setTimeout(() => $('.ve-th.on', refs.railList)?.scrollIntoView({ block: 'nearest' }), 30);
  }

  /* ---------- modals ---------- */
  function modal(title, body, cls = '') {
    closeModal();
    refs.modal = el('div', { class: 've-modal ' + cls, onclick: e => { if (e.target === refs.modal) closeModal(); } },
      el('div', { class: 've-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, el('header', {}, el('h3', {}, title), btn('x', 'Cerrar', closeModal)), body));
    refs.root.append(refs.modal);
  }
  function closeModal() { if (!refs.modal) return false; $$('.ve-tv', refs.modal).forEach(killThumb); refs.modal.remove(); refs.modal = null; return true; }
  function typePicker() {
    const types = Object.entries(S.types), groups = [...new Set(types.map(([, t]) => t.group))];
    const body = el('div', { class: 've-pick' }, groups.map(g => el('section', {}, el('h4', {}, g), el('div', { class: 've-pickgrid' }, types.filter(([, t]) => t.group === g).map(([k, t]) => {
      const tv = el('div', { class: 've-tv' }); tv._paint = () => paintThumb(tv, { ...clone(t.sample), ...(k === 'section' ? { number: '01' } : {}) }, G.deck.slides.length, true);
      return el('button', { type: 'button', class: 've-pickitem', onclick: () => addSlide(k) }, tv, el('span', {}, icon(t.icon), t.label));
    })))));
    modal('Añadir slide', body, 've-wide');
    const obs = new IntersectionObserver(es => es.forEach(e => { const tv = e.target; if (e.isIntersecting && !tv.dataset.done) { tv.dataset.done = '1'; tv._paint(); } }), { root: body, rootMargin: '200px' });
    $$('.ve-tv', body).forEach(t => obs.observe(t));
  }
  function iconPicker(pick) {
    const grid = el('div', { class: 've-icons' });
    const paint = q => grid.replaceChildren(...S.ICONS.filter(n => n.includes(q)).map(n => el('button', { type: 'button', title: n, 'aria-label': n, onclick: () => { pick('ph-' + n); closeModal(); } }, icon(n))));
    const search = el('input', { type: 'search', placeholder: 'Buscar (en inglés): star, chart…', oninput: e => paint(e.target.value.trim().toLowerCase()) });
    paint('');
    modal('Elegir icono', el('div', {}, search, grid, el('p', { class: 've-lead' }, 'Hay miles más en ', el('a', { href: 'https://phosphoricons.com', target: '_blank', rel: 'noopener' }, 'phosphoricons.com'), ': escribe su nombre en el campo.')));
    search.focus();
  }

  /* ---------- saving ---------- */
  const serialized = () => JSON.stringify(G.source, null, 2) + '\n';
  const fileName = () => (G.srcPath || 'presentacion.json').split('/').pop();
  const deckSlug = () => fileName().replace(/\.json$/, '');
  function setStatus(status, msg) {
    save.status = status;
    const LABEL = { saved: ['check-circle', 'Guardado'], saving: ['circle-notch', 'Guardando…'], dirty: ['pencil-simple', save.mode === 'server' || save.handle ? 'Guardando…' : 'Sin guardar'], error: ['warning', 'No guardado'], conflict: ['warning', 'Conflicto'] }[status];
    refs.status.className = 've-status ' + status; refs.status.replaceChildren(icon(LABEL[0]), msg || LABEL[1]);
    refs.saveBtn.hidden = !(status === 'error' || status === 'conflict' || (status === 'dirty' && save.mode !== 'server' && !save.handle));
    refs.saveBtn.lastChild.textContent = save.mode === 'server' ? 'Reintentar' : save.mode === 'file' ? 'Guardar…' : 'Descargar';
  }
  function markDirty() { save.dirty = true; setStatus('dirty'); if (save.mode === 'server' || save.handle) autosave(); }
  const autosave = debounce(() => saveNow(), 900);
  async function saveNow(opts = {}) {
    if (!save.dirty && !opts.force) return;
    if (save.busy) { save.again = true; return; }
    if (save.mode === 'server') return saveServer(opts);
    if (save.mode === 'file') return saveFile();
    return saveDownload();
  }
  async function saveServer({ force } = {}) {
    save.busy = true; setStatus('saving');
    const sent = state.snapshot;
    try {
      const q = new URLSearchParams({ path: G.srcPath }); if (!force) q.set('base', save.hash); if (!save.backedUp) q.set('backup', '1');
      const r = await fetch('api/deck?' + q, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: serialized() });
      const j = await r.json().catch(() => ({}));
      if (r.status === 409) { save.busy = false; save.again = false; return conflict(); }
      if (!r.ok) throw new Error(j.error || r.status);
      save.hash = j.hash; save.backedUp = true; state.issues = j.issues || [];
      if (sent === state.snapshot) { save.dirty = false; setStatus('saved'); }
      updateSlideNotice();
    } catch (e) { console.error(e); setStatus('error'); toast('No se pudo guardar: ' + e.message, true); }
    save.busy = false;
    if (save.again || (save.dirty && save.status !== 'error')) { save.again = false; if (save.dirty) autosave(); }
  }
  function conflict() {
    setStatus('conflict');
    modal('El archivo ha cambiado', el('div', {},
      el('p', { class: 've-lead' }, `Alguien más ha modificado ${fileName()} mientras editabas (otra pestaña, un editor de texto o un agente).`),
      el('div', { class: 've-row' },
        el('button', { type: 'button', class: 've-btn primary', onclick: () => { closeModal(); saveNow({ force: true }); } }, icon('floppy-disk'), 'Guardar mi versión encima'),
        el('button', { type: 'button', class: 've-btn', onclick: () => { save.dirty = false; location.reload(); } }, icon('arrow-clockwise'), 'Descartar y cargar la del archivo'))));
  }
  async function saveFile() {
    try {
      if (!save.handle) save.handle = await window.showSaveFilePicker({ suggestedName: fileName(), types: [{ description: 'Presentación JSON', accept: { 'application/json': ['.json'] } }] });
      save.busy = true; setStatus('saving');
      const sent = state.snapshot, w = await save.handle.createWritable();
      await w.write(serialized()); await w.close();
      if (sent === state.snapshot) { save.dirty = false; setStatus('saved', `Guardado en ${save.handle.name}`); }
    } catch (e) {
      if (e.name !== 'AbortError') { console.error(e); save.handle = null; toast('No se pudo guardar: ' + e.message, true); setStatus('error'); }
    }
    save.busy = false;
    if (save.again) { save.again = false; autosave(); }
  }
  function saveDownload() {
    const url = URL.createObjectURL(new Blob([serialized()], { type: 'application/json' }));
    el('a', { href: url, download: fileName() }).click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    save.dirty = false; setStatus('saved', 'Descargado');
    toast(`Descargado ${fileName()}: sustituye con él tu archivo original`);
  }
  async function uploadImage(file) {
    const q = new URLSearchParams({ deck: deckSlug(), name: file.name });
    const r = await fetch('api/asset?' + q, { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || r.status);
    return j.path;
  }
  // Where edits go: decided every time a different deck enters the editor
  async function connectSave() {
    save.mode = window.showSaveFilePicker ? 'file' : 'download'; save.handle = null; save.backedUp = false; save.animations = []; state.issues = [];
    if (!G.srcPath || G.untrusted || !/^data\/[^/]+\.json$/.test(G.srcPath)) return;
    try {
      const r = await fetch('api/deck?path=' + encodeURIComponent(G.srcPath)); if (!r.ok) return;
      const j = await r.json();
      save.mode = 'server'; save.hash = j.hash; save.animations = j.animations || []; state.issues = j.issues || [];
      if (JSON.stringify(j.deck) !== G.json) { G.source = j.deck; G.json = JSON.stringify(j.deck); toast('Cargada la última versión del archivo'); return 'reloaded'; }
    } catch (e) { /* no editor API here (static hosting, file://): fall back to file or download */ }
  }

  /* ---------- click on a text of the preview → write there; its field in the form follows ---------- */
  const norm = v => plain(v).replace(/[\s*]/g, '');
  function locate(e) {
    if (state.open && state.pick) return pick(e);
    if (!state.open || state.inline?.host.contains(e.target) || e.target.closest('button,a,video,iframe,.cmp,.chrome')) return;
    e.preventDefault(); endInline();
    if (state.raw || state.tab !== 'slide') { state.raw = false; state.tab = 'slide'; buildPanel(); }
    const slide = G.els[G.cur], fields = $$('input[type=text],textarea', refs.form).filter(i => !i.closest('.ve-img') && i.value);
    for (let n = e.target; n && n !== slide; n = n.parentElement) {
      const txt = norm(n.textContent); if (!txt || txt.length > 1500) continue;
      const hits = fields.filter(i => norm(i.value) === txt); if (!hits.length) continue;
      // The same text may be in several fields: pair them with its appearances on the slide, in order
      const same = $$('*', slide).filter(x => norm(x.textContent) === txt && !x.closest('.chrome') && ![...x.children].some(c => norm(c.textContent) === txt));
      const hit = hits[Math.min(Math.max(0, same.findIndex(x => n.contains(x))), hits.length - 1)];
      for (let d = hit.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
      hit.scrollIntoView({ block: 'center' });
      const f = hit.closest('.ve-field,.ve-str,td,th'); f?.classList.add('ve-flash'); setTimeout(() => f?.classList.remove('ve-flash'), 1100);
      if (!startInline(n, hit, e)) { hit.focus(); hit.select?.(); }
      return;
    }
  }
  const INLINE = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'MARK', 'SMALL', 'SUB', 'SUP', 'BR', 'SPAN', 'CODE', 'KBD']);
  // Only text with basic formatting is edited on the slide; richer HTML (links, inline styles…) stays in its field, so nothing is lost
  function startInline(n, input, e) {
    const value = input.value, doc = new DOMParser().parseFromString(value, 'text/html').body;
    if ([...doc.querySelectorAll('*')].some(x => !INLINE.has(x.tagName) || [...x.attributes].some(a => a.name !== 'class'))) return false;
    for (;;) {                                           // the innermost box that holds the whole text (not its icon, nor a single word of an animated title)
      const c = [...n.children].find(x => norm(x.textContent) === norm(n.textContent));
      if (!c || c.matches('.w') || (INLINE.has(c.tagName) && c.tagName !== 'SPAN')) break;
      n = c;
    }
    const lines = value.includes('\n') && !/<br/i.test(value) ? '\n' : '<br>', nbsp = /\u00a0|&nbsp;/.test(value);
    const read = box => [...box.childNodes].map((c, k) => {
      if (c.nodeType === 3) return (nbsp ? c.nodeValue : c.nodeValue.replace(/\u00a0/g, ' ')).replace(/&(?=#?\w+;)/g, '&amp;').replace(/</g, '&lt;');
      if (c.nodeType !== 1) return '';
      if (c.tagName === 'BR') return lines;
      if (/^(DIV|P)$/.test(c.tagName)) return (k ? lines : '') + read(c);
      const t = { B: 'strong', I: 'em' }[c.tagName] || c.tagName.toLowerCase(), cls = c.getAttribute('class');
      return INLINE.has(c.tagName) && (t !== 'span' || cls) ? `<${t}${cls ? ` class="${cls.replace(/"/g, '')}"` : ''}>${read(c)}</${t}>` : read(c);
    }).join('');
    doc.querySelectorAll('*').forEach(x => { if (x.hasAttribute('class') && !x.className) x.removeAttribute('class'); });
    n.innerHTML = doc.innerHTML.replace(/\n/g, '<br>');
    n.contentEditable = 'true'; n.spellcheck = false; n.classList.add('ve-live');
    n.setAttribute('role', 'textbox'); n.setAttribute('aria-label', 'Texto del slide');
    const on = {
      input: () => { const v = read(n); input.value = v.endsWith(lines) && !value.endsWith(lines) ? v.slice(0, -lines.length) : v; input.dispatchEvent(new Event('input', { bubbles: true })); },
      keydown: k => {
        const mod = k.metaKey || k.ctrlKey; if (mod && k.key.toLowerCase() === 's') return;
        k.stopPropagation();
        if (mod && k.key.toLowerCase() === 'a') { k.preventDefault(); getSelection().selectAllChildren(n); return; }
        if (k.key === 'Escape' || (k.key === 'Enter' && !k.shiftKey && !k.isComposing)) { k.preventDefault(); endInline(true); }
        else if (k.key === 'Enter' && !k.isComposing) { k.preventDefault(); document.execCommand('insertLineBreak'); }
      },
      paste: p => { p.preventDefault(); p.stopPropagation(); document.execCommand('insertText', false, p.clipboardData.getData('text/plain').replace(/\s*\n\s*/g, ' ')); },
      drop: d => d.preventDefault(),
      blur: () => endInline()
    };
    Object.entries(on).forEach(([k, f]) => n.addEventListener(k, f));
    state.inline = { host: n, on };
    n.focus({ preventScroll: true });
    const at = document.caretRangeFromPoint?.(e.clientX, e.clientY) || (p => { if (!p) return null; const q = document.createRange(); q.setStart(p.offsetNode, p.offset); return q; })(document.caretPositionFromPoint?.(e.clientX, e.clientY));
    const g = getSelection(), end = document.createRange(); end.selectNodeContents(n); end.collapse(false);
    g.removeAllRanges(); g.addRange(at && n.contains(at.startContainer) ? at : end);
    return true;
  }
  // now: render at once. Otherwise a little later, so that a click that goes from one text straight to another still finds it in place
  function endInline(now) {
    const x = state.inline; if (!x) return; state.inline = null;
    Object.entries(x.on).forEach(([k, f]) => x.host.removeEventListener(k, f));
    x.host.removeAttribute('contenteditable'); x.host.classList.remove('ve-live');
    if (now) { x.host.blur(); livePreview.flush(); } else setTimeout(livePreview, 300);
  }

  /* ---------- version history: the copies of data/.backups/ (one per editing session) ---------- */
  async function showHistory() {
    if (save.mode !== 'server') return toast('El historial está disponible con npm run serve y una presentación de data/', true);
    const { el: h, button, dialog, preview, api } = UI, q = 'backups?path=' + encodeURIComponent(G.srcPath);
    let versions; try { versions = (await api(q)).versions; } catch (e) { return toast('No se pudo leer el historial: ' + e.message, true); }
    const day = d => new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(d));
    const p = preview(), pos = h('span', {}), list = h('ol', {});
    let deck = null, at = 0, asked = 0;
    const show = () => { p.show({ deck, slide: at, still: true }); pos.textContent = `Slide ${at + 1} de ${deck.slides.length}`; };
    const step = d => { if (!deck) return; at = Math.max(0, Math.min(deck.slides.length - 1, at + d)); show(); };
    const use = button('Restaurar esta versión', 'clock-counter-clockwise', () => {
      d.close(); endInline(true); state.sel.clear();
      G.source = clone(deck); state.source = G.source; G.cur = 0; state.raw = false;
      save.backedUp = false;                             // the version being replaced is kept too
      commit('style'); toast('Versión restaurada · ⌘/Ctrl+Z para deshacer');
    }, 'primary');
    const pickVersion = async (v, b) => {
      const n = ++asked; $$('button', list).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      try { const r = await api(q + '&id=' + encodeURIComponent(v.id)); if (n !== asked) return; deck = r.deck; at = Math.min(at, deck.slides.length - 1); show(); }
      catch (e) { toast('No se pudo abrir esa versión: ' + e.message, true); }
    };
    list.append(...versions.map(v => { const b = h('button', { type: 'button', onclick: () => pickVersion(v, b) }, day(v.date)); return h('li', {}, b); }));
    const keep = button('Guardar una versión ahora', 'floppy-disk', async () => {
      d.close(); autosave.cancel(); await saveNow();     // first the pending changes, then a copy of the result
      save.backedUp = false; await saveNow({ force: true });
      if (save.status === 'saved') toast('Versión guardada en el historial');
    });
    const body = versions.length
      ? h('div', { class: 'ui-hist' }, h('div', {}, list, keep), h('div', {}, p.node, h('div', { class: 'ui-histbar' }, button('Anterior', 'caret-left', () => step(-1)), pos, button('Siguiente', 'caret-right', () => step(1)), use)))
      : h('div', { class: 'ui-ask' }, h('p', {}, 'Todavía no hay versiones. Se guarda una al empezar cada sesión de edición, y se conservan las 10 últimas.'), keep);
    const d = dialog('Historial de versiones', body, { cls: versions.length ? 'ui-history' : '' });
    if (versions.length) $('button', list).click();
  }

  /* ---------- shortcuts ---------- */
  function onKey(e) {
    if (!state.open) return;
    const mod = e.metaKey || e.ctrlKey, inField = e.target.closest?.('input,textarea,select,[contenteditable=true]'), key = e.key.toLowerCase();
    if (mod && key === 's') { e.preventDefault(); autosave.cancel(); saveNow(); return; }
    if (mod && key === 'z' && !inField) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if (mod && key === 'y' && !inField) { e.preventDefault(); redo(); return; }
    if (mod && key === 'd') { e.preventDefault(); duplicateSlides(); return; }
    if (mod && key === 'a' && !inField && !refs.modal) { e.preventDefault(); selectAll(); return; }
    if (e.key === 'Escape') { if (closeModal()) return; if (state.pick && !inField) { togglePick(false); return; } if (inField) { e.target.blur(); return; } if (state.sel.size > 1) { goTo(G.cur); return; } close(); return; }
    if (inField || refs.modal || mod) return;
    if (e.altKey && e.key === 'ArrowUp') { e.preventDefault(); nudge(-1); return; }
    if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); nudge(1); return; }
    if (e.shiftKey && ['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); const to = G.cur + (e.key === 'ArrowDown' ? 1 : -1); if (slides()[to]) select(to, { shiftKey: true }); return; }
    if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); goTo(G.cur + 1); }
    else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); goTo(G.cur - 1); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSlides(); }
    else if (key === 'h') { e.preventDefault(); toggleHidden(); }
    else if (key === 'n') { e.preventDefault(); typePicker(); }
  }

  /* ---------- open / close ---------- */
  function buildShell() {
    refs.status = el('span', { class: 've-status saved', role: 'status' });
    refs.saveBtn = el('button', { type: 'button', class: 've-btn primary', hidden: true, onclick: () => { autosave.cancel(); saveNow(); } }, icon('floppy-disk'), 'Guardar');
    refs.undo = btn('arrow-counter-clockwise', 'Deshacer (⌘/Ctrl+Z)', undo);
    refs.redo = btn('arrow-clockwise', 'Rehacer (⇧⌘/Ctrl+Z)', redo);
    refs.counter = el('span', { class: 've-count' });
    refs.title = el('b', { class: 've-title' });
    const bar = el('header', { class: 've-bar' },
      el('button', { type: 'button', class: 've-btn', onclick: close, title: 'Salir del editor (Esc)' }, icon('play'), 'Presentar'),
      document.body.classList.contains('has-api') && btn('house', 'Tus presentaciones', async () => { livePreview.flush(); autosave.cancel(); await saveNow(); goHome(); }),
      refs.title, refs.counter, el('i', { class: 've-sp' }),
      refs.status, refs.saveBtn, refs.undo, refs.redo, btn('clock-counter-clockwise', 'Historial de versiones', showHistory),
      btn('download-simple', 'Descargar una copia del JSON', () => { const dirty = save.dirty, status = save.status; saveDownload(); save.dirty = dirty; setStatus(status); }));
    refs.moveUp = btn('caret-up', 'Subir (Alt+↑)', () => nudge(-1));
    refs.moveDown = btn('caret-down', 'Bajar (Alt+↓)', () => nudge(1));
    refs.del = btn('trash', 'Eliminar (Supr)', () => deleteSlides());
    refs.hide = btn('eye-slash', 'Ocultar al presentar (H)', toggleHidden);
    refs.cut = btn('scissors', 'Cortar (⌘/Ctrl+X)', () => { copyButton(); deleteSlides(); });
    refs.railList = el('div', { class: 've-thumbs' });
    sortable(refs.railList, '.ve-th', '.ve-thbox', (from, to) => { const l = picked().includes(from) ? picked() : [from]; moveSlides(l, to > from ? to + 1 : to); });
    refs.rail = el('aside', { class: 've-rail', 'aria-label': 'Slides' },
      el('button', { type: 'button', class: 've-btn primary ve-new', onclick: typePicker, title: 'Añadir slide (N)' }, icon('plus'), 'Añadir slide'),
      refs.railList,
      el('div', { class: 've-railtools' }, refs.moveUp, refs.moveDown, btn('stack-plus', 'Duplicar (⌘/Ctrl+D)', duplicateSlides), refs.del,
        refs.hide, btn('copy', 'Copiar (⌘/Ctrl+C)', copyButton), refs.cut, btn('clipboard', 'Pegar (⌘/Ctrl+V)', () => { const c = readClip(); if (!c || !pasteSlides(c.text)) toast('Copia antes uno o varios slides', true); })));
    refs.form = el('div', { id: 've-form', class: 've-form' });
    const tab = (id, label) => el('button', { type: 'button', class: 've-tab', 'data-tab': id, onclick: () => { state.tab = id; state.raw = false; buildPanel(); } }, label);
    refs.panel = el('aside', { class: 've-panel', 'aria-label': 'Propiedades' }, el('nav', { class: 've-tabs' }, tab('slide', 'Este slide'), tab('deck', 'Presentación')), refs.form);
    refs.root = el('div', { id: 've' }, bar, refs.rail, refs.panel);
    document.body.append(refs.root);
    document.addEventListener('keydown', onKey);
    stage.addEventListener('click', locate);
    ['copy', 'cut', 'paste'].forEach(k => document.addEventListener(k, onClipboard));
    addEventListener('beforeunload', e => { if (save.dirty) { e.preventDefault(); e.returnValue = ''; } });
  }
  async function open() {
    if (state.open || !G.source) return;
    if (!refs.root) buildShell();
    if (state.source !== G.source) {
      state.past = []; state.future = []; state.closed.clear(); state.tab = 'slide'; state.raw = false; save.dirty = false;
      if (await connectSave() === 'reloaded') await buildPresentation(G.source, { slide: Math.max(0, G.cur) });
      state.source = G.source; state.snapshot = JSON.stringify(G.source);
    }
    state.open = true;
    document.body.classList.add('editing');
    updateTitle();
    fit(); markStatic(); resetCharts(false);
    buildRail(); buildPanel(); updateCounter(); updateUndo();
    (document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(drawBuild));
    setStatus(save.dirty ? 'dirty' : 'saved', !save.dirty && save.mode !== 'server' ? 'Sin cambios' : undefined);
    if (save.mode !== 'server' && !hintShown()) toast(G.untrusted ? 'Este deck no viene de data/: al terminar, guárdalo en un archivo' : 'Sin servidor de edición: abre con npm run serve para guardar automáticamente');
  }
  function hintShown() { try { if (sessionStorage.getItem('ve-hint')) return true; sessionStorage.setItem('ve-hint', '1'); } catch (e) { /* storage unavailable */ } return false; }
  function close() {
    closeModal(); endInline(); state.sel.clear();
    livePreview.flush(); drawThumb.cancel();
    if (state.tab === 'deck') softRebuild.flush();
    if (save.dirty && (save.mode === 'server' || save.handle)) { autosave.cancel(); saveNow(); }
    else if (save.dirty) toast('Hay cambios sin guardar: guárdalos antes de cerrar la pestaña', true);
    state.open = false; state.pick = false;
    document.body.classList.remove('editing', 've-picking');
    $$('.ve-bl', stage).forEach(n => n.remove());
    thumbObserver?.disconnect();
    $$('.ve-tv', refs.rail).forEach(killThumb);
    G.els.forEach(n => n.classList.remove('static'));
    fit(); resetCharts(false);
  }

  // The gallery saved a new style from outside the editor: take that file version as the known one
  function synced(hash) { if (state.source === G.source) { state.snapshot = G.json = JSON.stringify(G.source); save.hash = hash; } }
  window.Editor = { open, close, synced, unsaved: () => save.dirty };
})();
