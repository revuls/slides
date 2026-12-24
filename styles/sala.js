/* Sala: art direction derived with the impeccable skill (new-work + craft floor). The world is a temporary exhibition
   in a museum: every chapter is a room with its own painted wall, headings are wall lettering set in Ibarra Real Nova
   (the revival of Joaquín Ibarra's 18th-century Spanish type), and everything small is an object label ("cartela"):
   a hairline, a short title, plain grotesque text. Figures are an inventory, not a dashboard. No cards, tiles, icons
   above headings, gradients, shadows, glows or kickers above titles. */
registerStyle(function (api) {
  const { words, stmtWords, rt, strip, ic } = api;
  const plain = t => String(strip(String(t ?? ''))).trim();
  const ROM = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  const roman = n => { n = Math.floor(Number(n)); if (!(n > 0 && n < 4000)) return ''; let o = ''; for (const [v, r] of ROM) while (n >= v) { o += r; n -= v; } return o; };
  // Room label: an explicit section number wins, otherwise the chapter counter in roman numerals
  const room = (s, c) => (s.number != null && s.number !== '' ? String(s.number) : roman(c.sec));

  // Serif wall lettering: the largest size that keeps a text inside `w` in about `lines` lines
  const fit = (t, lines, max, w = 1728) => {
    const x = plain(t), long = Math.max(1, ...x.split(/\s+/).map(y => y.length));
    const per = lines > 1 ? Math.ceil(x.length / lines) + 3 : x.length;
    return Math.round(Math.min(max, w / (Math.max(per, long, 1) * .5)));
  };
  // Running text: the size that fills `area` px² without going under `min`
  const fill = (t, area, min, max) => Math.round(Math.max(min, Math.min(max, Math.sqrt(area / (Math.max(plain(t).length, 1) * .55)))));
  // A figure on one line
  const fig = (v, w, max) => Math.round(Math.min(max, w / (Math.max(String(v ?? '').length, 1) * .56)));

  // Object labels: a hairline, a title, a short text. The grid follows the count, never a box.
  const labels = (list, head, text) => {
    const n = list.length, cols = n <= 3 ? n : n === 4 ? 2 : 3;
    return `<div class="sa-labels" style="--cols:${Math.max(cols, 1)}">${list.map(k => `
      <div class="sa-label" data-a="up"><h3>${k[head] ?? ''}</h3>${k[text] ? `<p>${rt(k[text])}</p>` : ''}</div>`).join('')}</div>`;
  };

  return {
    label: 'Sala',
    description: 'museum exhibition look made with the impeccable skill: each chapter is a room with its own painted wall, serif wall lettering in Ibarra Real Nova, object labels instead of cards, figures as an inventory list; for cultural, historical, scientific or educational talks',
    theme: 'sala',
    transition: 'fade',
    fonts: ['Ibarra+Real+Nova:ital,wght@0,400..700;1,400..700', 'Hanken+Grotesk:wght@400;500;600;700'],
    safe: { bottom: 1000, right: 1830 },        // 96px side margins

    themes: {
      sala: { label: 'Pompeya', a: '#8E2F2A', b: '#1E1A17', vars: {
        '--brand': '#8E2F2A', '--brand-t': '#E9A897', '--brand-l': '#B5574C', '--brand-xl': '#F1D5CC', '--brand-d': '#5E1D1A', '--brand-rgb': '142,47,42',
        '--ink': '#1E1A17', '--ink-rgb': '30,26,23', '--sec': '#3F5B52', '--tint-warm': '#F2ECE2', '--tint-blue': '#E4E3DA' } },
      'sala-prusia': { label: 'Prusia', a: '#1F3A5F', b: '#15171C', vars: {
        '--brand': '#1F3A5F', '--brand-t': '#A9C1E0', '--brand-l': '#3D5F8A', '--brand-xl': '#D5E0EE', '--brand-d': '#132540', '--brand-rgb': '31,58,95',
        '--ink': '#15171C', '--ink-rgb': '21,23,28', '--sec': '#8C6420', '--tint-warm': '#EFEDE6', '--tint-blue': '#E2E6EA' } }
    },

    // Wall lettering on the left; the kicker hangs on the right like a room sign, never above the heading
    header: s => `<header class="hd sa-hd">
      <div><h2 data-a="fade">${s.title ?? ''}</h2>${s.subtitle ? `<p class="sub" data-a="fade">${rt(s.subtitle)}</p>` : ''}</div>
      ${s.kicker ? `<div class="sa-sign" data-a="fade">${s.kicker}</div>` : ''}
    </header>`,

    chrome: (s, c) => {
      if (c.nofoot) return '';
      const r = c.sec ? roman(c.sec) : '';
      return `<div class="sa-foot">${c.logo || c.deckTitle}</div><div class="sa-pg">${r ? `<span>Sala ${r}</span>` : ''}<b>${c.i + 1}</b></div>`;
    },

    decor: () => '',

    types: {
      // The title wall at the entrance: lettering on paint, the exhibition's dates and credit on a label
      cover: { theme: 'orange', fx: 0, render: (s, c) => `
        <div class="inner sa-cover">
          <div class="sa-row">${s.kicker ? `<span class="sa-sign" data-a="fade">${s.kicker}</span>` : '<span></span>'}${c.logo ? `<span class="sa-logo" data-a="fade">${c.logo}</span>` : ''}</div>
          <div>
            <h1 class="sa-wall" style="--fs:${fit(s.title, 2, 168)}px">${words(s.title)}</h1>
            ${s.subtitle ? `<p class="sa-intro" data-a="fade">${rt(s.subtitle)}</p>` : ''}
          </div>
          <div class="sa-credit" data-a="fade">${c.meta.date ? `<b>${c.meta.date}</b>` : ''}${c.meta.author ? `<span>${c.meta.author}</span>` : ''}</div>
        </div>` },

      // Each chapter is a room: the wall changes colour, the room number is lettered on it
      section: { theme: 'orange', fx: 0, render: (s, c) => `
        <div class="sa-paint ${c.sec % 2 ? '' : 'alt'}"></div>
        <div class="inner sa-room">
          <div class="sa-row"><span class="sa-sign" data-a="fade">${s.kicker || 'Sala'}</span></div>
          <div class="sa-room-b">
            <div class="sa-num" style="--fs:${Math.round(Math.min(260, 560 / (Math.max(room(s, c).length, 1) * .56)))}px" data-a="fade">${room(s, c)}</div>
            <div>
              <h2 class="sa-wall" style="--fs:${fit(s.title, 2, 150, 1180)}px">${words(s.title)}</h2>
              ${s.subtitle ? `<p class="sa-intro" data-a="fade">${rt(s.subtitle)}</p>` : ''}
            </div>
          </div>
        </div>` },

      // The floor plan: rooms in order, numbered because the order is the visit
      agenda: { fx: 0, render: s => {
        const it = (s.items || []).slice(0, 7).map(k => (typeof k === 'string' ? { title: k } : k));
        const fs = it.length <= 4 ? 52 : it.length <= 6 ? 42 : 36;
        return `<div class="inner">${api.hd({ title: s.title || 'Recorrido', subtitle: s.subtitle, kicker: s.kicker })}
          <div class="body"><ol class="sa-plan" style="--fs:${fs}px">${it.map((k, i) => `
            <li data-a="up"><span class="sa-n">${roman(i + 1)}</span><h3>${k.title ?? ''}</h3>${k.desc ? `<p>${rt(k.desc)}</p>` : '<p></p>'}</li>`).join('')}
          </ol></div></div>`; } },

      features: { fx: 0, render: s => `<div class="inner">${api.hd(s)}<div class="body">${labels((s.cards || []).slice(0, 6), 'title', 'text')}</div></div>` },

      // An inventory: figure on the left in lining serif numerals, its label beside it
      'number-grid': { fx: 0, render: s => {
        const m = (s.metrics || []).slice(0, 6), two = m.length > 3;
        const w = two ? 360 : 460, max = two ? 104 : m.length === 1 ? 260 : 150;
        return `<div class="inner">${api.hd(s)}<div class="body"><div class="sa-inv ${two ? 'two' : ''}" style="--fw:${w}px">${m.map(k => `
          <div class="sa-item" data-a="up">
            <div class="sa-fig" style="--fs:${fig(k.value, w, max)}px"><span class="count" data-count="${k.value}">${k.value}</span></div>
            <div class="sa-item-t"><h3>${k.label ?? ''}</h3>${k.desc ? `<p>${rt(k.desc)}</p>` : ''}</div>
          </div>`).join('')}</div></div></div>`; } },

      'big-number': { theme: 'light', fx: 0, render: (s, c) => (s.image ? api.base.types['big-number'].render(s, c) : `
        <div class="inner sa-bign">
          ${s.kicker || s.title ? `<h2 class="sa-bign-h" data-a="fade">${s.kicker || s.title}</h2>` : '<span></span>'}
          <div class="sa-bign-b">
            <div class="sa-fig" style="--fs:${fig(s.value, 1100, 400)}px" data-a="fade"><span class="count" data-count="${s.value}">${s.value}</span></div>
            <div class="sa-card" data-a="up"><h3>${s.label ?? ''}</h3>${s.desc ? `<p>${rt(s.desc)}</p>` : ''}</div>
          </div>
        </div>`) },

      // Lettered on the wall in italic, with the attribution on a label
      quote: { theme: 'light', fx: 0, render: s => `
        <div class="inner sa-quote">
          <blockquote class="sa-q" style="--fs:${fill(s.text, 1500 * 600, 52, 124)}px" data-a="fade">«${s.text ?? ''}»</blockquote>
          <div class="sa-card" data-a="up"><h3>${s.author ?? ''}</h3>${s.role ? `<p>${s.role}</p>` : ''}</div>
        </div>` },

      statement: { theme: 'dark', fx: 0, render: s => `
        <div class="inner sa-state">
          ${s.kicker ? `<div class="sa-sign" data-a="fade">${s.kicker}</div>` : '<span></span>'}
          <h2 class="stmt" style="--fs:${fill(s.text || s.title, 1600 * 600, 60, 136)}px">${stmtWords(s.text || s.title)}</h2>
          ${s.source || s.author ? `<div class="sa-card" data-a="up"><p>${s.source || s.author}</p></div>` : '<span></span>'}
        </div>` },

      // The exit wall: one word, then the practical information on a label
      closing: { theme: 'orange', fx: 0, render: s => {
        const ct = (s.contacts || []).map(k => (typeof k === 'string' ? { text: k } : k));
        return `<div class="inner sa-end">
          <span></span>
          <h2 class="sa-wall" style="--fs:${fit(s.title || 'Gracias', 1, 260)}px">${words(s.title || 'Gracias')}</h2>
          <div class="sa-end-b" data-a="fade">
            <div>${s.subtitle ? `<p>${rt(s.subtitle)}</p>` : ''}${s.cta ? `<p><b>${s.cta}</b> ${ic('arrow-up-right')}</p>` : ''}</div>
            ${ct.length ? `<ul>${ct.map(k => `<li>${k.text}</li>`).join('')}</ul>` : ''}
          </div>
        </div>`; } }
    },

    css: `
:root{--font-head:'Ibarra Real Nova',Georgia,serif;--font-body:'Hanken Grotesk','Helvetica Neue',Arial,sans-serif}
.slide{--wall:color-mix(in srgb,var(--tint-warm) 72%,#fff);--card:transparent;--soft:color-mix(in srgb,var(--tint-blue) 70%,var(--wall));--card-bd:color-mix(in srgb,var(--fg) 22%,transparent);--shadow:none;--text:color-mix(in srgb,var(--ink) 86%,var(--wall));--tag-bg:transparent;--tag-fg:var(--fg);
  background:var(--wall)}
.slide.dark{--card:transparent;--soft:rgba(255,255,255,.06);--card-bd:rgba(255,255,255,.24);--shadow:none;--text:rgba(255,255,255,.86);--tag-bg:transparent;background:var(--ink)}
.slide.orange{--card:transparent;--soft:rgba(255,255,255,.1);--card-bd:rgba(255,255,255,.34);--shadow:none;--text:rgba(255,255,255,.9);--tag-bg:transparent;background:var(--brand)}
.slide ::selection{background:var(--brand);color:#fff}
.slide.orange ::selection,.slide.dark ::selection{background:#fff;color:var(--ink)}
#progress{background:var(--brand);box-shadow:none;height:3px}
.inner{padding:88px 96px 112px}
.body{margin-top:52px}

/* chrome: deck title and room on the skirting */
.sa-foot{left:96px;bottom:44px;font-family:var(--font-body);font-size:18px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
.sa-foot img{height:28px;display:block}
.sa-pg{right:96px;bottom:44px;display:flex;gap:22px;align-items:baseline;font-family:var(--font-body);font-size:18px;color:var(--muted);font-variant-numeric:tabular-nums lining-nums}
.sa-pg span{font-weight:600;letter-spacing:.12em;text-transform:uppercase}
.sa-pg b{font-weight:700;color:var(--fg)}

/* header */
.sa-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:72px;margin:0;padding:0}
.sa-hd h2{font-family:var(--font-head);font-weight:500;font-size:74px;line-height:1.02;letter-spacing:-.018em;color:var(--fg);margin:0;max-width:1380px;text-wrap:balance}
.sa-hd .sub{font-family:var(--font-body);font-size:27px;line-height:1.4;color:var(--text);margin-top:20px;max-width:62ch}
.sa-sign{flex:none;max-width:320px;font-family:var(--font-body);font-size:18px;font-weight:600;line-height:1.35;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);text-align:right;padding-top:14px}

/* inherited parts, flattened into wall and labels */
.mega{font-family:var(--font-head);font-weight:500;letter-spacing:-.02em;line-height:1}
.lead{font-size:30px;color:var(--text)}
.kicker{background:none;padding:0;border-radius:0;font-family:var(--font-body);font-size:18px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
.acc,.mline,.badge,.feat::before,.feat .no,.t-section::before,.t-agenda::before,.t-agenda::after,.media::before,.b-fill::after{display:none}
.tilt{transform:none!important}.tilt::after{display:none}.tilt:hover{box-shadow:none}
.card{background:transparent;border:0;border-top:1px solid var(--card-bd);border-radius:0;box-shadow:none;padding-left:0;padding-right:0}
.card h3,.card h4,.pane h3,.tl-step h4{font-family:var(--font-head);font-weight:600;letter-spacing:-.01em}
.ibub,.ibub.orange,.ibub.navy,.ibub.blue{width:auto;height:auto;background:none;box-shadow:none;border-radius:0;color:var(--accent);justify-content:start;font-size:40px;margin-bottom:12px}
.mv,.bn-v span{background:none;color:var(--fg);filter:none;font-family:var(--font-head);font-weight:500;letter-spacing:-.02em;font-variant-numeric:lining-nums}
.orange .mv{color:#fff}
.pane{background:transparent;border:0;border-top:1px solid var(--card-bd);border-radius:0;box-shadow:none}
.pane.b{background:var(--ink);border:0;box-shadow:none}
.dark .pane.b{background:var(--brand)}
.verdict,.win,.plan,.plan.hot,.media .iw,.tbl,.tl-track{border-radius:0;box-shadow:none}
.plan.hot{background:var(--brand)}
.verdict{background:var(--fg);color:var(--bg);font-weight:600}
.tl-node{border-radius:50%;border-width:0;background:var(--fg);color:var(--bg);font-family:var(--font-head);font-weight:600}
.tl-node::after{display:none}
.tl-fill,.b-fill,.onode.root{background:var(--bc,var(--brand));box-shadow:none}
.tbl{font-variant-numeric:tabular-nums lining-nums}
.tbl th.hl{background:var(--brand)!important}
.disc .d-o{background:var(--brand);box-shadow:none}
.gi,.onode,.cl-list li,.cmp,.cmpw,.vph,.t-video .win{border-radius:0;box-shadow:none}

/* wall lettering */
.sa-wall{font-family:var(--font-head);font-weight:500;font-size:var(--fs);line-height:.98;letter-spacing:-.022em;color:var(--fg);margin:0;text-wrap:balance}
.sa-wall span{display:inline-block}
.sa-intro{font-family:var(--font-head);font-style:italic;font-size:36px;line-height:1.3;color:var(--text);margin:34px 0 0;max-width:56ch;text-wrap:pretty}
.sa-row{display:flex;justify-content:space-between;align-items:flex-start;gap:60px}
.sa-row .sa-sign{text-align:left;padding:0;max-width:none}
.orange .sa-sign,.dark .sa-sign{color:rgba(255,255,255,.72)}

/* object label */
.sa-card{border-top:1px solid var(--card-bd);padding-top:18px;max-width:520px;font-family:var(--font-body)}
.sa-card h3{font-family:var(--font-body);font-size:24px;font-weight:700;line-height:1.25;color:var(--fg);margin:0 0 6px}
.sa-card p{font-size:22px;line-height:1.4;color:var(--text);margin:0}
.body:has(>.sa-labels){display:flex;align-items:center}
.sa-labels{flex:1;display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:64px 64px;align-content:center}
.sa-label{border-top:1px solid var(--card-bd);padding-top:22px;min-width:0}
.sa-label h3{font-family:var(--font-head);font-weight:600;font-size:40px;line-height:1.08;letter-spacing:-.01em;color:var(--fg);margin:0 0 14px;text-wrap:balance}
.sa-label p{font-size:24px;line-height:1.45;color:var(--text);margin:0;max-width:44ch;text-wrap:pretty}

/* cover */
.sa-cover{justify-content:space-between;padding-bottom:88px}
.sa-logo img{height:40px;display:block}
.sa-credit{display:flex;gap:40px;align-items:baseline;border-top:1px solid var(--card-bd);padding-top:20px;font-family:var(--font-body);font-size:22px;color:var(--text)}
.sa-credit b{font-weight:700;color:var(--fg);font-variant-numeric:lining-nums}

/* rooms */
.sa-paint{inset:0;background:var(--brand)}
.sa-paint.alt{background:color-mix(in srgb,var(--sec) 72%,var(--ink))}
.t-section .sa-room{justify-content:space-between;padding-bottom:96px;--fg:#fff;--text:rgba(255,255,255,.88)}
.sa-room-b{display:grid;grid-template-columns:auto minmax(0,1fr);gap:72px;align-items:end}
.sa-num{font-family:var(--font-head);font-style:italic;font-weight:400;font-size:var(--fs);line-height:.8;letter-spacing:-.02em;color:rgba(255,255,255,.9);font-variant-numeric:lining-nums;white-space:nowrap;overflow:hidden}

/* floor plan */
.sa-plan{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.sa-plan li{display:grid;grid-template-columns:120px minmax(0,1.15fr) minmax(0,1fr);gap:48px;align-items:baseline;padding:22px 0;border-top:1px solid var(--card-bd)}
.sa-plan li:last-child{border-bottom:1px solid var(--card-bd)}
.sa-n{font-family:var(--font-head);font-style:italic;font-size:calc(var(--fs)*.8);color:var(--accent)}
.sa-plan h3{font-family:var(--font-head);font-weight:500;font-size:var(--fs);line-height:1.05;letter-spacing:-.015em;color:var(--fg);margin:0}
.sa-plan p{font-size:23px;line-height:1.4;color:var(--text);margin:0}

/* inventory */
.sa-fig{font-family:var(--font-head);font-weight:500;font-size:var(--fs);line-height:.9;letter-spacing:-.02em;color:var(--fg);white-space:nowrap;font-variant-numeric:lining-nums tabular-nums}
.sa-inv{display:flex;flex-direction:column}
.sa-inv.two{display:grid;grid-template-columns:1fr 1fr;column-gap:72px}
.sa-item{display:grid;grid-template-columns:var(--fw) minmax(0,1fr);gap:48px;align-items:baseline;padding:26px 0;border-top:1px solid var(--card-bd)}
.sa-item .sa-fig{text-align:right}
.sa-item-t h3{font-family:var(--font-body);font-size:26px;font-weight:700;line-height:1.25;color:var(--fg);margin:0 0 6px}
.sa-item-t p{font-size:22px;line-height:1.4;color:var(--text);margin:0}
.sa-inv.two .sa-item{gap:32px}
.sa-bign{justify-content:space-between}
.sa-bign-h{font-family:var(--font-head);font-weight:500;font-size:60px;line-height:1.05;letter-spacing:-.015em;color:var(--fg);margin:0;max-width:1300px;text-wrap:balance}
.sa-bign-b{display:flex;justify-content:space-between;align-items:flex-end;gap:72px}
.sa-bign-b .sa-card{flex:0 1 520px}

/* quote and statement */
.sa-quote{justify-content:space-between;padding-bottom:96px}
.sa-q{font-family:var(--font-head);font-style:italic;font-weight:400;font-size:var(--fs);line-height:1.12;letter-spacing:-.01em;color:var(--fg);margin:0;max-width:1500px;text-indent:-.42em;text-wrap:balance}
.sa-quote .sa-card{align-self:flex-end;width:520px}
.sa-state{justify-content:space-between;padding-bottom:96px}
.sa-state>.sa-sign{text-align:left;padding:0;max-width:none}
.sa-state .stmt{font-family:var(--font-head);font-weight:500;font-size:var(--fs);line-height:1.08;letter-spacing:-.018em;color:var(--fg);margin:0;max-width:1560px;text-wrap:balance}
.sa-state .stmt em{font-style:italic;color:var(--brand-t)}
.sa-state .sa-card{width:520px}

/* closing */
.sa-end{justify-content:space-between;padding-bottom:88px}
.sa-end-b{display:flex;justify-content:space-between;align-items:flex-end;gap:80px;border-top:1px solid var(--card-bd);padding-top:24px;font-size:26px;line-height:1.4;color:var(--text)}
.sa-end-b p{margin:0 0 6px}
.sa-end-b b{color:var(--fg)}
.sa-end-b ul{list-style:none;margin:0;padding:0;text-align:right;font-size:24px}
`
  };
});
