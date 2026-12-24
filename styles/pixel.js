/* Pixel: 8-bit video game. Bitmap type, square blocks with stepped corners and hard shadows, a HUD with an energy bar
   as footer, RPG dialog boxes for quotes and menu screens for agendas. Nothing is rounded and nothing is blurred. */
registerStyle(function (api) {
  const { rt, pad, strip, ic, stmtWords } = api;

  // Pixel sprite from a character map: '#' is the current color, 'o' the highlight, anything else is empty
  const sprite = (rows, cls) => `<svg class="px-sp ${cls || ''}" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${
    rows.map((r, y) => [...r].map((ch, x) => (ch === '#' || ch === 'o'
      ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${ch === '#' ? 'currentColor' : 'var(--px-hi)'}"/>` : '')).join('')).join('')}</svg>`;
  const HEART = ['.##.##.', '#o#####', '#######', '.#####.', '..###..', '...#...'];
  const STAR = ['.....#.....', '.....#.....', '....###....', '....#o#....', '####ooo####', '.###ooo###.', '..#######..', '..#######..', '.####.####.', '.##.....##.', '##.......##'];

  // The bitmap face is one em wide per character: size it so the longest word fits the given width
  const fit = (text, max, width) => {
    const longest = Math.max(1, ...strip(String(text ?? '')).split(/\s+/).map(w => w.length));
    return Math.max(28, Math.min(max, Math.floor(width / longest)));
  };

  return {
    label: 'Pixel',
    description: '8-bit video game: bitmap type, square blocks with stepped corners and hard shadows, HUD footer with an energy bar, RPG dialog boxes; for games, tech, education and playful talks',
    theme: 'pixel-arcade',
    transition: 'fade',
    fonts: ['Press+Start+2P', 'Pixelify+Sans:wght@400;500;600;700'],
    themes: {
      'pixel-arcade': { label: 'Arcade', a: '#B13E53', b: '#1A1C2C', vars: {
        '--brand': '#B13E53', '--brand-t': '#FFCD75', '--brand-l': '#EF7D57', '--brand-xl': '#FFE3B0', '--brand-d': '#5D275D', '--brand-rgb': '177,62,83',
        '--ink': '#1A1C2C', '--ink-rgb': '26,28,44', '--sec': '#3B5DC9', '--tint-warm': '#F4EFE1', '--tint-blue': '#DDE6EE' } },
      'pixel-consola': { label: 'Consola', a: '#306230', b: '#0F2A0F', vars: {
        '--brand': '#306230', '--brand-t': '#9BBC0F', '--brand-l': '#5E8C1C', '--brand-xl': '#CADC9F', '--brand-d': '#1B3F1B', '--brand-rgb': '48,98,48',
        '--ink': '#0F2A0F', '--ink-rgb': '15,42,15', '--sec': '#5E7A12', '--tint-warm': '#E6EFC6', '--tint-blue': '#D3E2A8' } }
    },

    header: s => `<header class="hd px-hd">
      ${s.kicker ? `<div class="kicker" data-a="down">${s.kicker}</div>` : ''}
      <h2 data-a="up">${s.title ?? ''}</h2>
      ${s.subtitle ? `<p class="sub" data-a="up">${rt(s.subtitle)}</p>` : ''}
    </header>`,

    // HUD: deck title on the left, a heart, the page counter and a ten-cell energy bar on the right
    chrome: (s, c) => {
      if (c.nofoot) return '';
      const on = Math.max(1, Math.round((c.i + 1) / c.total * 10));
      return `<div class="px-hud-t">${c.logo || c.deckTitle}</div>
        <div class="px-hud-r">${sprite(HEART)}<b>${pad(c.i + 1)}</b><span>/${pad(c.total)}</span>
          <i class="px-bar">${Array.from({ length: 10 }, (_, k) => `<s${k < on ? ' class="on"' : ''}></s>`).join('')}</i></div>`;
    },

    decor: () => '<div class="px-sky"></div>',

    types: {
      cover: { theme: 'dark', render: (s, c) => `
        <div class="px-hero" data-a="fade">${sprite(STAR)}</div>
        <div class="inner mid px-cover">
          ${s.kicker ? `<div class="kicker" data-a="down">${s.kicker}</div>` : ''}
          <h1 class="px-title" data-a="up" style="font-size:${fit(s.title, 84, 1200)}px">${s.title ?? ''}</h1>
          ${s.subtitle ? `<p class="lead" data-a="up">${rt(s.subtitle)}</p>` : ''}
          <div class="px-meta" data-a="up"><i class="px-cur"></i>${[c.meta.author, c.meta.date].filter(Boolean).map(t => `<span>${t}</span>`).join('')}</div>
        </div>` },

      section: { theme: 'orange', render: (s, c) => `
        <div class="inner mid px-section">
          <div class="px-stage" data-a="zoom">${s.number ?? pad(c.sec)}</div>
          <div>
            ${s.kicker ? `<div class="kicker" data-a="down">${s.kicker}</div>` : ''}
            <h2 class="px-title" data-a="up" style="font-size:${fit(s.title, 72, 1050)}px">${s.title ?? ''}</h2>
            ${s.subtitle ? `<p class="lead" data-a="up">${rt(s.subtitle)}</p>` : ''}
          </div>
        </div>` },

      // Menu screen: the list sits in a window and a cursor points at the first entry
      agenda: { render: s => {
        const it = (s.items || []).slice(0, 7);
        return `<div class="inner px-agenda">
          <div class="px-ag-l"><h2 class="px-title" data-a="up" style="font-size:${fit(s.title || 'Agenda', 64, 620)}px">${s.title || 'Agenda'}</h2>
            ${s.subtitle ? `<p class="lead" data-a="up">${rt(s.subtitle)}</p>` : ''}</div>
          <ol class="px-menu px-box" data-a="right">${it.map((k, i) => {
            const o = typeof k === 'string' ? { title: k } : k;
            return `<li><span>${pad(i + 1)}</span><div><h4>${o.title}</h4>${o.desc ? `<p>${o.desc}</p>` : ''}</div></li>`; }).join('')}</ol>
        </div>`; } },

      // Windows with a numbered title bar
      features: { render: s => {
        const cards = (s.cards || []).slice(0, 4);
        return `<div class="inner">${api.hd(s)}<div class="body grid" style="--n:${cards.length || 1}">${cards.map((k, i) => `
          <article class="px-win px-box" data-a="up">
            <div class="px-bar-t"><b>${pad(i + 1)}</b>${k.icon ? ic(k.icon, 'fill') : '<i></i>'}</div>
            <div class="px-win-b"><h3>${k.title}</h3><p>${rt(k.text)}</p></div>
          </article>`).join('')}</div></div>`; } },

      // Score board
      'number-grid': { render: s => {
        const m = (s.metrics || []).slice(0, 6), n = m.length > 4 ? 3 : m.length || 1;
        const w = (1680 - (n - 1) * 44) / n - 88;
        return `<div class="inner">${api.hd(s)}<div class="body grid px-scores" style="--n:${n}">${m.map(k => `
          <article class="px-score px-box" data-a="zoom">
            <div class="px-val" style="font-size:${Math.max(30, Math.min(88, Math.floor(w / Math.max(1, String(k.value).length))))}px"><span class="count" data-count="${k.value}">${k.value}</span></div>
            <i class="px-dash"></i>
            <h3>${k.label ?? ''}</h3>${k.desc ? `<p>${rt(k.desc)}</p>` : ''}
          </article>`).join('')}</div></div>`; } },

      // RPG dialog box: the speaker's name on the frame, a blinking arrow in the corner
      quote: { theme: 'dark', fx: 0, render: s => `
        <div class="inner px-quote">
          <div class="px-dialog px-box" data-a="up">
            ${s.author ? `<div class="px-name">${s.author}${s.role ? `<small>${s.role}</small>` : ''}</div>` : ''}
            <p>${rt(s.text)}</p>
            <i class="px-next"></i>
          </div>
        </div>` },

      statement: { theme: 'orange', render: s => `
        <div class="inner mid px-statement">
          ${s.kicker ? `<div class="kicker" data-a="down">${s.kicker}</div>` : ''}
          <h2 class="px-title" data-a="up" style="font-size:${fit(String(s.text || s.title || '').replace(/\*/g, ''), 68, 1500)}px">${stmtWords(s.text || s.title)}</h2>
          ${s.source || s.author ? `<div class="px-src" data-a="up">${s.source || s.author}</div>` : ''}
        </div>` },

      closing: { theme: 'dark', render: s => {
        const ct = (s.contacts || []).map(k => (typeof k === 'string' ? { text: k } : k));
        return `<div class="inner mid px-closing">
          <div class="px-lives" data-a="fade">${sprite(HEART)}${sprite(HEART)}${sprite(HEART)}</div>
          <h2 class="px-title" data-a="up" style="font-size:${fit(s.title || 'Gracias', 120, 1500)}px">${s.title || 'Gracias'}</h2>
          ${s.subtitle ? `<p class="lead" data-a="up">${rt(s.subtitle)}</p>` : ''}
          ${s.cta ? `<div class="px-cta" data-a="up"><i class="px-cur"></i>${s.cta}</div>` : ''}
          ${ct.length ? `<ul class="px-contacts" data-a="up">${ct.map(k => `<li class="px-box">${k.icon ? ic(k.icon, 'fill') : ''}${k.text}</li>`).join('')}</ul>` : ''}
        </div>`; } }
    },

    css: `
:root{--font-head:'Pixelify Sans','Courier New',monospace;--font-body:'Pixelify Sans','Courier New',monospace;--px-font:'Press Start 2P','Courier New',monospace}
#stage{border-radius:0}
#ptrack,#progress{height:12px}
#progress{background:var(--brand);box-shadow:none;transition:transform .4s steps(8)}
.slide *,.slide *::before,.slide *::after{border-radius:0!important}

/* surfaces: flat color and a faint pixel grid, never a soft gradient */
.slide{--px:var(--ink);--px-sh:rgba(var(--ink-rgb),.22);--px-hi:#fff;--card:#fff;--shadow:none;--line:rgba(var(--ink-rgb),.2);--card-bd:var(--ink);--text:var(--ink);--muted:color-mix(in srgb,var(--ink) 66%,var(--tint-warm));--tag-bg:var(--ink);--tag-fg:#fff;
  background:linear-gradient(rgba(var(--ink-rgb),.045) 4px,transparent 4px) 0 0/48px 48px,linear-gradient(90deg,rgba(var(--ink-rgb),.045) 4px,transparent 4px) 0 0/48px 48px,var(--tint-warm)}
.slide.dark{--px:#fff;--px-sh:rgba(0,0,0,.5);--px-hi:#fff;--card:color-mix(in srgb,var(--ink) 86%,#fff);--shadow:none;--line:rgba(255,255,255,.25);--card-bd:#fff;--text:rgba(255,255,255,.9);--muted:rgba(255,255,255,.68);--tag-bg:var(--brand-t);--tag-fg:var(--ink);
  background:var(--ink)}
.slide.orange{--px:#fff;--px-sh:rgba(var(--ink-rgb),.45);--px-hi:#fff;--card:var(--brand-d);--shadow:none;--line:rgba(255,255,255,.4);--card-bd:#fff;--text:#fff;--muted:rgba(255,255,255,.86);--tag-bg:#fff;--tag-fg:var(--ink);
  background:repeating-conic-gradient(rgba(var(--ink-rgb),.1) 0 25%,transparent 0 50%) 0 0/24px 24px,var(--brand)}
.inner{padding:104px 120px 132px}

/* starfield on dark slides: one element, many hard squares */
.px-sky{left:0;top:0;width:6px;height:6px;z-index:0;color:#fff;opacity:0;
  box-shadow:140px 90px,420px 210px,760px 70px,1010px 300px,1330px 120px,1620px 240px,1800px 80px,250px 520px,610px 640px,930px 560px,1490px 610px,1750px 480px,90px 860px,480px 940px,860px 880px,1240px 960px,1580px 850px,1850px 990px,330px 330px var(--brand-t),1150px 760px var(--brand-t),1700px 700px var(--brand-t),700px 380px var(--brand-l)}
.dark .px-sky{opacity:.55;animation:px-twinkle 2.4s steps(2) infinite}
@keyframes px-twinkle{50%{opacity:.3}}
@keyframes px-blink{50%{opacity:0}}
@keyframes px-bob{50%{margin-top:12px}}

/* the block: stepped corners drawn with shadows, plus a hard drop shadow */
.px-box,.card,.pane,.tbl,.verdict,.media .iw,.win{border:0;
  box-shadow:-6px 0 0 0 var(--px),6px 0 0 0 var(--px),0 -6px 0 0 var(--px),0 6px 0 0 var(--px),6px 14px 0 0 var(--px-sh),14px 6px 0 0 var(--px-sh)}
.px-sp{display:block;flex:none}

/* HUD */
.px-hud-t{left:120px;bottom:46px;font-family:var(--px-font);font-size:14px;line-height:1.4;color:var(--muted);text-transform:uppercase;max-width:900px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.px-hud-t img{height:30px;display:block}
.px-hud-r{right:120px;bottom:42px;display:flex;align-items:center;gap:14px;font-family:var(--px-font);font-size:16px;color:var(--muted)}
.px-hud-r b{color:var(--fg);font-weight:400;margin-right:-10px}
.px-hud-r .px-sp{width:28px;color:var(--accent)}
.orange .px-hud-r .px-sp{color:var(--ink);--px-hi:var(--brand-t)}
.px-bar{display:flex;gap:4px;margin-left:10px;padding:4px;box-shadow:0 0 0 4px var(--px)}
.px-bar s{width:12px;height:16px;background:var(--line)}
.px-bar s.on{background:var(--accent)}
.orange .px-bar s.on{background:#fff}

/* type */
.px-hd{margin-bottom:48px}
.px-hd h2{font-family:var(--px-font);font-weight:400;font-size:42px;line-height:1.38;letter-spacing:0;text-transform:uppercase;margin:0 0 20px;text-wrap:balance;text-shadow:4px 4px 0 var(--px-sh)}
.px-hd .sub{font-size:32px;line-height:1.3;color:var(--muted)}
.px-title{font-family:var(--px-font);font-weight:400;line-height:1.3;letter-spacing:0;text-transform:uppercase;color:var(--fg);margin:0 0 40px;text-shadow:.06em .06em 0 var(--brand),.12em .12em 0 var(--brand-d)}
.light .px-title,.slide:not(.dark):not(.orange) .px-title{text-shadow:.06em .06em 0 var(--brand-l),.12em .12em 0 var(--px-sh)}
.orange .px-title{text-shadow:.07em .07em 0 var(--ink)}
.mega{font-weight:700;letter-spacing:0;line-height:1.02}
.lead{font-weight:400;font-size:40px;line-height:1.3}
.kicker{font-family:var(--px-font);font-size:16px;font-weight:400;letter-spacing:.04em;line-height:1.4;padding:14px 20px 12px;box-shadow:6px 6px 0 0 var(--px-sh)}
.acc{width:96px;height:12px;background:repeating-linear-gradient(90deg,var(--accent) 0 12px,transparent 12px 24px)}
strong{font-weight:700}
.px-cur{display:inline-block;width:.6em;height:1em;background:var(--accent);animation:px-blink 1s steps(1) infinite;flex:none}

/* inherited components, squared and outlined */
.tilt{transform:none!important;transition:none}.tilt::after{display:none}
.tilt:hover,.dark .tilt:hover{box-shadow:-6px 0 0 0 var(--px),6px 0 0 0 var(--px),0 -6px 0 0 var(--px),0 6px 0 0 var(--px),6px 14px 0 0 var(--accent),14px 6px 0 0 var(--accent)}
.grid,.ic-grid{gap:44px}.ic-grid.compact{gap:36px}
.card h3,.card h4,.pane h3,.tl-step h4{letter-spacing:0;font-weight:700}
.feat::before{height:12px}.feat .no{opacity:.12;font-family:var(--px-font);font-size:56px;font-weight:400;top:36px}
.ibub,.ibub.orange,.ibub.navy,.ibub.blue{box-shadow:0 0 0 6px var(--px),8px 8px 0 6px var(--px-sh)}
.ibub.orange{background:var(--brand)}
.mv{font-family:var(--px-font);font-weight:400;letter-spacing:0;background:none;-webkit-background-clip:border-box;background-clip:border-box;color:var(--accent);font-size:calc(var(--fs,112px)*.55)}
.mline{height:8px;background:repeating-linear-gradient(90deg,var(--accent) 0 8px,transparent 8px 16px);transition:none}
.pane.b,.dark .pane.b{background:var(--ink);box-shadow:-6px 0 0 0 var(--px),6px 0 0 0 var(--px),0 -6px 0 0 var(--px),0 6px 0 0 var(--px),6px 14px 0 0 var(--brand),14px 6px 0 0 var(--brand)}
.dark .pane.b{background:var(--brand)}
.pane.b .pi,.pane.b .vs-list li i{color:var(--brand-t)}
.badge{font-family:var(--px-font);font-size:22px;font-weight:400;box-shadow:0 0 0 6px var(--px),0 0 0 16px var(--bg)}
.verdict{font-weight:700}
.media::before{background:var(--brand);opacity:1}
.tl-track{height:8px;background:repeating-linear-gradient(90deg,var(--line) 0 8px,transparent 8px 16px)}
.tl-fill{background:var(--brand)}
.tl-node{border:0;background:var(--card);box-shadow:0 0 0 6px var(--px),8px 8px 0 6px var(--px-sh);font-family:var(--px-font);font-weight:400;font-size:22px}
.tl-node::after{display:none}
.tl-date{font-family:var(--px-font);font-size:15px;font-weight:400;letter-spacing:.04em}
.tm-av::before{animation:none;background:var(--px);inset:-6px}
.tm-av img{border:0}
.tm .role{font-family:var(--px-font);font-size:13px;font-weight:400;letter-spacing:.04em;line-height:1.5}
.tbl th{font-family:var(--px-font);font-size:.6em;font-weight:400;letter-spacing:.02em;line-height:1.5}
.tbl th.hl{background:var(--brand)!important}
.tbl td{border-bottom:4px dotted var(--line)}
.qmark{font-family:var(--px-font)}
.t-agenda::before,.t-agenda::after,.t-section::before{display:none}
.t-agenda .px-hud-t{color:var(--muted)}

/* cover */
.px-cover{padding-right:620px}
.px-cover .lead{max-width:1000px}
.px-hero{right:150px;top:270px;width:400px;z-index:1;color:var(--brand-t);--px-hi:#fff;filter:drop-shadow(16px 16px 0 var(--brand))}
.slide:is(.is-active,.is-leaving) .px-hero{animation:px-bob 1.6s steps(2) infinite}
.px-meta{display:flex;align-items:center;gap:28px;margin-top:64px;font-family:var(--px-font);font-size:18px;line-height:1.5;color:var(--muted);text-transform:uppercase}
.px-meta span+span::before{content:"/";margin-right:28px;color:var(--accent)}

/* section */
.px-section{flex-direction:row;align-items:center;justify-content:flex-start;gap:90px}
.px-stage{flex:none;min-width:360px;padding:60px 44px 50px;text-align:center;font-family:var(--px-font);font-size:150px;line-height:1;color:var(--ink);background:#fff;
  box-shadow:-10px 0 0 0 var(--ink),10px 0 0 0 var(--ink),0 -10px 0 0 var(--ink),0 10px 0 0 var(--ink),10px 26px 0 0 rgba(var(--ink-rgb),.45),26px 10px 0 0 rgba(var(--ink-rgb),.45)}
.px-section .px-title{margin-bottom:28px}
.px-section .lead{max-width:1000px}

/* agenda */
.px-agenda{flex-direction:row;align-items:center;gap:100px}
.px-ag-l{flex:0 0 640px}
.px-ag-l .lead{font-size:34px}
.px-menu{flex:1;min-width:0;list-style:none;margin:0;padding:34px 44px;background:var(--card);display:grid;gap:0}
.px-menu li{display:grid;grid-template-columns:auto 1fr;gap:28px;align-items:baseline;padding:18px 0 18px 52px;border-bottom:4px dotted var(--line);position:relative}
.px-menu li:last-child{border-bottom:0}
.px-menu li:first-child::before{content:"";position:absolute;left:4px;top:26px;border:14px solid transparent;border-left:22px solid var(--accent);border-right:0;animation:px-blink 1s steps(1) infinite}
.px-menu span{font-family:var(--px-font);font-size:20px;color:var(--accent)}
.px-menu h4{font-size:38px;line-height:1.15;font-weight:700;color:var(--fg);margin:0}
.px-menu p{font-size:26px;line-height:1.3;color:var(--muted);margin:6px 0 0}

/* features */
.px-win{background:var(--card);display:flex;flex-direction:column;height:100%;min-height:0}
.px-bar-t{display:flex;justify-content:space-between;align-items:center;padding:18px 26px;background:var(--px);color:var(--bg);font-size:38px}
.px-bar-t b{font-family:var(--px-font);font-weight:400;font-size:22px}
.px-bar-t>i:empty{width:54px;height:12px;background:repeating-linear-gradient(90deg,currentColor 0 12px,transparent 12px 21px)}
.px-win-b{padding:40px 36px 44px}
.px-win h3{font-size:42px;line-height:1.1;font-weight:700;color:var(--fg);margin:0 0 18px}
.px-win p{font-size:29px;line-height:1.35;color:var(--text);margin:0}

/* number grid */
.px-score{background:var(--card);padding:48px 44px;display:flex;flex-direction:column;justify-content:center;height:100%;min-height:0}
.px-val{font-family:var(--px-font);line-height:1.2;color:var(--accent);white-space:nowrap;text-shadow:.07em .07em 0 var(--px-sh)}
.px-dash{display:block;height:8px;margin:26px 0 24px;background:repeating-linear-gradient(90deg,var(--px) 0 8px,transparent 8px 16px);opacity:.5}
.px-score h3{font-size:34px;line-height:1.15;font-weight:700;color:var(--fg);margin:0 0 8px}
.px-score p{font-size:25px;line-height:1.3;color:var(--muted);margin:0}

/* quote */
.px-quote{justify-content:flex-end;padding-bottom:150px}
.px-dialog{position:relative;background:var(--card);padding:76px 70px 70px}
.px-dialog p{font-size:58px;line-height:1.22;font-weight:500;color:var(--fg);margin:0;text-wrap:balance}
.px-name{position:absolute;left:48px;top:-34px;padding:18px 24px 14px;background:var(--brand-t);color:var(--ink);font-family:var(--px-font);font-size:20px;line-height:1.4;text-transform:uppercase;box-shadow:0 0 0 6px var(--px);max-width:calc(100% - 96px)}
.px-name small{font-family:var(--font-body);font-size:24px;font-weight:600;text-transform:none;margin-left:20px}
.px-next{position:absolute;right:40px;bottom:30px;border:14px solid transparent;border-top:20px solid var(--accent);border-bottom:0;animation:px-blink 1s steps(1) infinite}

/* statement */
.px-statement .px-title{margin:0;max-width:1680px;text-wrap:balance;line-height:1.42}
.px-title .w{overflow:visible;padding:0;margin:0}.px-title .w>span{translate:none!important;transition:none!important}
.px-statement .px-title em,.px-statement .px-title strong{font-style:normal;font-weight:400;color:var(--brand-t)}
.px-src{margin-top:48px;font-size:32px;font-weight:600;color:#fff}
.px-src::before{content:"> "}

/* closing */
.px-closing{align-items:center;text-align:center}
.px-lives{display:flex;gap:22px;margin-bottom:56px;color:var(--brand-l)}
.px-lives .px-sp{width:84px}
.px-closing .px-title{margin-bottom:36px}
.px-closing .lead{max-width:1300px}
.px-cta{display:flex;align-items:center;gap:20px;margin-top:40px;font-family:var(--px-font);font-size:24px;line-height:1.5;color:var(--accent);text-transform:uppercase}
.px-contacts{list-style:none;display:flex;flex-wrap:wrap;justify-content:center;gap:34px;margin:64px 0 0;padding:0}
.px-contacts li{display:flex;align-items:center;gap:14px;padding:18px 28px;background:var(--card);font-size:30px;font-weight:600;color:var(--fg)}
.px-contacts i{color:var(--accent);font-size:34px}
`
  };
});
