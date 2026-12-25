/* export-html.js — the open deck as ONE .html file that works offline and without a server: the engine, the deck, its style, animations,
   images, fonts, icons and (if it has them) Chart.js and Mermaid, all inside. UI.exportHTML() asks for options and downloads it;
   UI.exportHTML({ silent: true, notes, hidden }) returns { html, missing } (for tests and scripts). */
UI.exportHTML = function (opts) {
  const { el, icon, dialog } = UI;
  if (!G.source) return;
  if (opts?.silent) return build(opts);
  if (location.protocol === 'file:') return toast('Para descargar en un solo HTML, abre la app con npm run serve', true);
  const hid = G.source.slides.filter(s => s.hidden === true).length, withNotes = G.source.slides.some(s => s.notes);
  const check = (label, checked) => { const i = el('input', { type: 'checkbox', checked }); return { i, node: el('label', { class: 'ui-check' }, i, label) }; };
  const notes = check('Incluir las notas del orador', false), hidden = check(`Incluir ${hid === 1 ? 'el slide oculto' : `los ${hid} slides ocultos`}`, false);
  const msg = el('p', { class: 'ui-msg', role: 'status' });
  const go = el('button', { type: 'button', class: 'ui-btn primary', onclick: async () => {
    go.disabled = true; msg.textContent = 'Preparando el archivo…';
    try {
      const { html, missing } = await build({ notes: notes.i.checked, hidden: hidden.i.checked }), blob = new Blob([html], { type: 'text/html' }), url = URL.createObjectURL(blob);
      const file = ((G.srcPath || '').split('/').pop().replace(/\.json$/, '') || 'presentacion') + '.html';
      el('a', { href: url, download: file }).click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
      msg.replaceChildren(`Descargado ${file} (${(blob.size / 1048576).toFixed(1)} MB).`);
      if (missing.length) msg.append(el('br'), 'Esto seguirá necesitando internet:', el('ul', {}, missing.map(m => el('li', {}, m))));
    } catch (e) { console.error(e); msg.textContent = 'No se pudo crear el archivo: ' + e.message; }
    go.disabled = false;
  } }, icon('download-simple'), 'Descargar');
  dialog('Descargar en un solo HTML', el('div', { class: 'ui-ask' },
    el('p', {}, 'Un archivo que se abre con doble clic en cualquier navegador, sin conexión ni instalación. Lleva el estilo y los colores que estás viendo.'),
    withNotes && notes.node, hid > 0 && hidden.node, msg, go));

  async function build({ notes = false, hidden = false } = {}) {
    const missing = new Set(), cache = new Map(), MAX = 60 << 20;
    const get = url => {                                 // → Response, once per URL
      const abs = new URL(url, location.href).href;
      if (!cache.has(abs)) cache.set(abs, fetch(abs).then(r => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r; }));
      return cache.get(abs).then(r => r.clone());
    };
    const text = url => get(url).then(r => r.text());
    const dataURI = async url => {
      const b = await get(url).then(r => r.blob()); if (b.size > MAX) throw new Error('Too large');
      return new Promise((ok, ko) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = ko; f.readAsDataURL(b); });
    };
    const swap = async (str, re, fn) => { const hits = [...str.matchAll(re)], out = await Promise.all(hits.map(m => fn(...m))); let k = 0; return str.replace(re, () => out[k++]); };
    // Code inside <script>: nothing in it may look like the end of the element or open an HTML comment
    const safeJS = js => js.replace(/<\/(?=script)/gi, '<\\/').replace(/<!--/g, '<\\!--');
    const inlineURLs = (css, from) => swap(css, /url\(\s*(['"]?)([^'")]+)\1\s*\)/g, async (all, q, u) => {
      if (/^(data:|#)/.test(u)) return all;
      const abs = new URL(u, from).href;
      try { return `url("${await dataURI(abs)}")`; } catch (e) { missing.add(u.slice(0, 120)); return `url("${abs}")`; }
    });

    /* deck: what is on screen, without what the audience should not get */
    const deck = viewedDeck();
    if (!hidden && !G.hid.every(h => !h)) {   // hidden slides stay out, except the ones a diagram links to
      const keep = new Set(deck.slides.filter((s, i) => !G.hid[i]));
      for (const s of keep) (Array.isArray(s.links) ? s.links : []).forEach(k => { const t = deck.slides.find(x => x.id != null && String(x.id) === String(k?.to)); if (t) keep.add(t); });
      deck.slides = deck.slides.filter(s => keep.has(s));
    }
    if (!notes) deck.slides.forEach(s => delete s.notes);
    const IMG_KEY = /^(image|poster|before|after|logo)$/, isFile = u => /\.(png|jpe?g|gif|webp|avif|svg|mp4|webm)(?:[?#].*)?$/i.test(u);
    async function media(v, key, type) {
      if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) v[i] = await media(v[i], key, type); return v; }
      if (v && typeof v === 'object') { for (const k of Object.keys(v)) if (k !== 'params' && k !== 'code') v[k] = await media(v[k], k, v.type || type); return v; }
      if (typeof v !== 'string' || !v || key === 'code') return v;
      if (/<img\b/i.test(v)) return swap(v, /(<img\b[^>]*?\bsrc=)(["'])([^"']+)\2/gi, async (all, a, q, u) => { try { return a + q + await dataURI(u) + q; } catch (e) { missing.add(u); return all; } });
      if (/^data:/.test(v) || !(IMG_KEY.test(key) || (key === 'src' && type === 'video' && isFile(v)))) return v;
      if (/\s/.test(v.trim()) || !/[./]/.test(v)) return v;   // "before"/"after" may be plain text in other types
      if (key !== 'src' && !isFile(v) && !/^https?:/.test(v)) return v;
      try { return await dataURI(v); } catch (e) { missing.add(v); return v; }
    }
    const scripts = [], pages = {};
    const addFile = async path => scripts.push(`<script data-file="${path}">${safeJS(await text(path))}</script>`);
    for (const src of new Set(deck.slides.filter(s => s.type === 'animation' && s.code == null && s.src).map(s => String(s.src)))) {
      if (!SAFE_SRC.test(src)) { missing.add(src); continue; }
      const code = await text(src);
      if (/registerAnimation\s*\(/.test(code)) await addFile(src); else scripts.push(`<script data-file="${src}">registerAnimation(function (api) {${safeJS(code)}\n});</script>`);
    }
    if (deck.slides.some(s => s.type === 'diagram' || s.type === 'before-after')) {
      try { scripts.push(`<script>${safeJS(await text(MERMAID.src))}</script>`, '<script>mermaid.initialize({ startOnLoad: false })</script>'); } catch (e) { missing.add('Los diagramas'); }
    }
    if (deck.meta.style) await addFile(`styles/${deck.meta.style}.js`);
    for (const s of deck.slides) {
      if (s.type === 'video' && s.src && !isFile(s.src)) missing.add('Vídeo: ' + s.src);
      if (s.type === 'embed' && !G.untrusted && SAFE_EMBED.test(String(s.src))) {
        const path = String(s.src).split('#')[0]; if (path in pages) continue;
        pages[path] = await embedPage(path);
      }
    }
    await media(deck, '', '');

    async function embedPage(path) {                     // a local page of embeds/, with its own files inside
      const from = new URL(path, location.href).href, doc = new DOMParser().parseFromString(await text(path), 'text/html');
      const each = (q, fn) => Promise.all([...doc.querySelectorAll(q)].map(n => fn(n).catch(() => missing.add(`${path}: ${n.getAttribute('src') || n.getAttribute('href')}`))));
      await each('link[rel~=stylesheet][href]', async n => { const u = new URL(n.getAttribute('href'), from).href, st = doc.createElement('style'); st.textContent = await inlineURLs(await text(u), u); n.replaceWith(st); });
      await each('script[src]', async n => { const code = safeJS(await text(new URL(n.getAttribute('src'), from).href)); n.removeAttribute('src'); n.textContent = code; });
      await each('img[src],video[src],audio[src],source[src]', async n => { if (!/^data:/.test(n.getAttribute('src'))) n.setAttribute('src', await dataURI(new URL(n.getAttribute('src'), from).href)); });
      return '<!DOCTYPE html>' + doc.documentElement.outerHTML;
    }

    /* fonts: only the alphabets the deck uses */
    const chars = new Set([...JSON.stringify(deck.slides, (k, v) => (typeof v === 'string' && v.startsWith('data:') ? '' : v)), ...JSON.stringify({ ...deck.meta, logo: '' })].map(c => c.codePointAt(0)));
    for (let c = 32; c < 256; c++) chars.add(c);
    const needed = range => range.split(',').some(p => {
      const m = p.trim().match(/^U\+([\dA-F?]+)(?:-([\dA-F]+))?$/i); if (!m) return true;
      const a = parseInt(m[1].replace(/\?/g, '0'), 16), b = parseInt(m[2] || m[1].replace(/\?/g, 'F'), 16);
      for (const c of chars) if (c >= a && c <= b) return true;
      return false;
    });
    async function sheet(url) {
      let css = await text(url);
      css = css.replace(/@font-face\s*{[^}]*}/g, f => {
        const r = f.match(/unicode-range:\s*([^;}]+)/); if (r && !needed(r[1])) return '';
        const w2 = f.match(/url\([^)]+\)\s*format\(["']woff2["']\)/); return w2 ? f.replace(/src:[^;}]+/, 'src:' + w2[0]) : f;   // icon fonts list four formats: one is enough
      });
      return `<style>${(await inlineURLs(css, new URL(url, location.href).href)).replace(/<\//g, '<\\/')}</style>`;
    }

    /* page: index.html with every outside file replaced by its content */
    let page = await text(location.pathname.replace(/[^/]*$/, '') + 'index.html');
    page = page.replace(/<link rel="preconnect"[^>]*>\n?/g, '');
    page = await swap(page, /<link\b[^>]*rel="stylesheet"[^>]*>/g, async tag => {
      const url = tag.match(/href="([^"]+)"/)[1].replace(/&amp;/g, '&');
      try { return await sheet(url); } catch (e) { console.error(e); missing.add(url.includes('fonts.googleapis') ? 'Las tipografías' : 'Los iconos'); return tag; }
    });
    const charts = /"charts"/.test(JSON.stringify(deck.slides.map(s => Object.keys(s))));
    page = await swap(page, /<script async src="([^"]+)"[^>]*><\/script>/g, async (tag, url) => {
      if (!charts) return '';
      try { return `<script>${safeJS(await text(url))}</script>`; } catch (e) { missing.add('Los gráficos'); return tag; }
    });
    const label = styleList().find(x => x.id === G.styleId)?.label || G.styleId;
    page = page.replace('<script src="styles/index.js"></script>', () => (deck.meta.style ? `<script>window.SLIDES_STYLES=${JSON.stringify([{ id: G.styleId, label }]).replace(/</g, '\\u003c')};</script>` : ''));
    const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
    const fonts = G.style?.fonts?.length ? await sheet($('#style-fonts').href).catch(() => { missing.add('Las tipografías del estilo'); return ''; }) : '';
    const data = `${fonts}<script type="application/json" id="deck-data"${G.untrusted ? ' data-untrusted' : ''}>${json(deck)}</script>\n`
      + (Object.keys(pages).length ? `<script>window.SLIDES_PAGES=${json(pages)};</script>\n` : '') + scripts.join('\n') + '\n';
    const end = page.lastIndexOf('</body>');
    page = page.slice(0, end) + data + page.slice(end);
    page = page.replace(/<html\b/, '<html data-export').replace(/<title>[^<]*<\/title>/, () => `<title>${escText(strip(deck.meta.title || 'Presentación'))}</title>`);
    return { html: page, missing: [...missing] };
  }
};
