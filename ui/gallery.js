/* gallery.js — style and colour picker that shows them on the slide you are at.
   UI.gallery()              from the presentation: try a look, or keep it in the deck (saved to its file when the local server is there).
   UI.gallery({ onUse })     from the editor: onUse({ style, theme }) changes the deck there (undo and autosave are the editor's). */
UI.gallery = async function ({ onUse } = {}) {
  const { el, icon, button, dialog, preview } = UI;
  if (!G.source || $('.ui-gallery')) return;
  if (document.body.classList.contains('ov')) closeOverview();
  const base = Object.fromEntries(Object.entries(THEMES).filter(([k]) => !G.styleThemes.includes(k)));
  const styles = styleList(), defs = { default: null };
  await Promise.all(styles.filter(s => s.id !== 'default').map(s => loadStyle(s.id).then(d => { defs[s.id] = d; }, () => {})));
  const usable = styles.filter(s => s.id in defs);
  const themesOf = id => ({ ...base, ...defs[id]?.themes });
  const ownTheme = id => defs[id]?.theme || 'classic';
  const themeFor = (id, t) => (t && themesOf(id)[t] ? t : ownTheme(id));
  // theme '' = the style's own colours
  const sel = { style: G.styleId in defs ? G.styleId : 'default', theme: G.theme === ownTheme(G.styleId) ? '' : G.theme };

  const i = G.cur, slide = G.source.slides[i];
  const message = (style, theme, still) => ({
    deck: { meta: { ...G.source.meta, style, theme: themeFor(style, theme), mode: G.forceDark ? 'dark' : 'light' }, slides: [{ ...slide, hidden: false }] },
    at: { n: G.num[i], total: G.shown, sec: G.secNo[i] }, untrusted: G.untrusted, still
  });

  const big = preview('ui-big'), name = el('strong'), themesBox = el('div', { class: 'ui-themes', role: 'group', 'aria-label': 'Colores' });
  let shown = '', timer;
  const showBig = (style, theme, wait = 0) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const key = style + '|' + themeFor(style, theme); if (key === shown) return; shown = key;
      name.textContent = usable.find(s => s.id === style).label + ' · ' + themesOf(style)[themeFor(style, theme)].label;
      big.show(message(style, theme, slide.type !== 'animation'));
    }, wait);
  };
  const back = () => showBig(sel.style, sel.theme, 160);

  const cards = usable.map(s => {
    const p = preview();
    const b = el('button', { type: 'button', class: 'ui-card', onclick: () => { sel.style = s.id; if (sel.theme && !themesOf(s.id)[sel.theme]) sel.theme = ''; paint(); },
      onpointerenter: () => showBig(s.id, sel.theme, 160), onpointerleave: back }, p.node, el('span', {}, s.label, el('i', { class: 'ph-fill ph-check-circle ui-tick', 'aria-hidden': 'true' })));
    return { id: s.id, b, p, theme: null };
  });
  function paint() {
    cards.forEach(c => {
      c.b.classList.toggle('on', c.id === sel.style); c.b.setAttribute('aria-pressed', c.id === sel.style);
      const t = themeFor(c.id, sel.theme); if (t !== c.theme) { c.theme = t; c.p.show(message(c.id, sel.theme, true)); }
    });
    const T = themesOf(sel.style), own = ownTheme(sel.style);
    themesBox.replaceChildren(...Object.entries(T).map(([k, t]) => {
      const on = k === themeFor(sel.style, sel.theme);
      return el('button', { type: 'button', class: 'ui-theme' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => { sel.theme = k === own ? '' : k; paint(); $('.ui-theme.on', themesBox)?.focus(); },
        onpointerenter: () => showBig(sel.style, k, 160), onpointerleave: back }, el('i', { style: `--a:${t.a};--b:${t.b}` }), t.label);
    }));
    showBig(sel.style, sel.theme);
  }

  const canSave = !onUse && !G.untrusted && document.body.classList.contains('has-api') && /^data\/[^/]+\.json$/.test(G.srcPath || '');
  const d = dialog('Estilo y colores', el('div', { class: 'ui-gal' },
    el('div', { class: 'ui-galmain' }, big.node, el('p', { class: 'ui-galname' }, name), themesBox),
    el('div', { class: 'ui-cards', role: 'group', 'aria-label': 'Estilos' }, cards.map(c => c.b)),
    el('footer', {}, el('p', {}, onUse || canSave ? 'La vista previa usa tu slide actual.' : 'Se aplica aquí y en lo que compartas o descargues.'),
      !onUse && canSave && button('Solo probar', 'eye', () => { d.close(); apply(false); }),
      button('Usar en esta presentación', 'check', () => { d.close(); onUse ? onUse({ ...sel }) : apply(true); }, 'primary'))), { cls: 'ui-gallery', onclose: () => clearTimeout(timer) });
  paint();

  async function apply(keep) {
    const theme = themeFor(sel.style, sel.theme), set = m => { if (sel.style === 'default') delete m.style; else m.style = sel.style; if (sel.theme) m.theme = sel.theme; else delete m.theme; };
    const before = G.json, dark = G.forceDark;
    if (keep) { set(G.source.meta = G.source.meta || {}); }
    const u = new URL(location.href);                    // the choice must win over ?style= and ?theme=
    if (u.searchParams.has('style') || u.searchParams.has('theme')) { u.searchParams.delete('style'); u.searchParams.delete('theme'); history.replaceState(null, '', u); }
    await buildPresentation(G.source, { untrusted: G.untrusted, animOK: G.animOK, share: G.share, style: sel.style, slide: i });
    if (G.theme !== theme) setTheme(theme, true);
    if (dark !== G.forceDark) toggleTheme();
    if (!keep) return toast('Solo para probar: al recargar vuelve el estilo guardado');
    if (!canSave) return toast('Aplicado: viaja en el enlace y en el HTML que descargues');
    try {
      // Only the look is written, over what the file has now: edits made elsewhere are not lost
      const cur = await UI.api('deck?path=' + encodeURIComponent(G.srcPath)), same = JSON.stringify(cur.deck) === before;
      set(cur.deck.meta = cur.deck.meta || {});
      const r = await UI.sendDeck('PUT', { path: G.srcPath, base: cur.hash, backup: '1' }, cur.deck);
      if (same) window.Editor?.synced(r.hash);
      toast('Guardado en ' + G.srcPath);
    } catch (e) { console.error(e); toast('Aplicado, pero no se pudo guardar: ' + e.message, true); }
  }
};
