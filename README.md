# Slides

A **JSON-driven web presentation engine**: write a deck as one JSON file and present it in the browser with animated transitions, charts, counters, interchangeable layout styles, color themes, speaker notes, PDF export and **full-screen JavaScript animations**. It ships with a complete set of **AI agents and skills** that work with **Claude Code, GitHub Copilot and Codex**, so an assistant can research, write, animate and review presentations for you.

- **One HTML file, no build.** `index.html` is vanilla HTML/CSS/JS. Open it, or serve the folder.
- **68 slide types** — covers, interactive architecture diagrams from Mermaid code, before/after architectures, decisions (ADR), risk matrices, API endpoints, platform layers, technology radars, service objectives, incident reviews, cost estimates, RACI matrices, customer journeys, scatter plots, long-read articles, quizzes, formulas, KPIs, charts, waterfalls, heatmaps, word clouds, timelines, roadmaps, Gantt, funnels, mind maps, org charts, comparisons, galleries, code, video, technical figures, objective scorecards and more.
- **To present or to read** — short slides for a talk, or full text in columns (`article`) for a handout or report in slide format.
- **Animated by default** — directional transitions, staggered entrances, counters that count up, drawing charts, word-by-word titles, tilt cards.
- **Looping canvas animations** that fill a whole slide, to explain processes, algorithms and systems visually.
- **Layout styles** (`editorial`, `suizo`, `minimal`, `taste`, `pixel`, `sala` or your own): one file in `styles/` changes the markup, grid, type and chrome of a whole deck, without touching its JSON.
- **7 themes** (`classic`, `marino`, `ocean`, `esmeralda`, `violeta`, `carmin`, `masilla`) switchable live.
- **Agent-ready**: skills, agents, validator and an in-browser audit that any AI tool can run.

> The sample decks in `data/` are written in Spanish; the engine, tooling and documentation are in English.

---

## Quick start

```bash
git clone https://github.com/revuls/slides.git
cd slides
npm run serve        # → http://localhost:8765   (Node ≥ 18, no dependencies)
```

Open a sample deck:

```
http://localhost:8765/?src=data/sistema-solar.json
```

No Node? `python3 -m http.server 8765` works too. You can also open `index.html` directly (without a server) and load a deck with the **Load JSON** button or by dragging a `.json` file onto the window; `?src=` requires HTTP.

### Sample decks

| Deck | Topic | Slides | Animations | Theme |
|---|---|---|---|---|
| `data/aprender-guitarra.json` | Learn to play the guitar (beginners, with sound) | 28 | 6 | `classic` |
| `data/electricidad-basica.json` | Basic electricity (technical training showcase) | 29 | 6 | `ocean` |
| `data/sistema-solar.json` | The Solar System | 20 | 4 | `violeta` |
| `data/segunda-guerra-mundial.json` | World War II | 24 | 3 | `marino` |
| `data/llm-wiki-karpathy.json` | Karpathy's "LLM Wiki" pattern | 14 | 2 | `classic` |
| `data/historia-ia-generativa.json` | History of generative AI | 26 | 0 | `violeta` |
| `data/revolucion-francesa.json` | The French Revolution | 29 | 0 | `carmin` |
| `data/catalogo-tipos.json` | **Catalogue**: one example of each of the 68 slide types, labelled with its `type` | 73 | 1 | `classic` |
| `data/demo-lectura.json` | Reading and teaching slides (article, formula, quiz, glossary, references) | 9 | 0 | `ocean` |
| `data/demo-diagramas.json` | Diagrams from Mermaid code: cloud, sequence, C4, infrastructure, data model, states, classes, before/after; the first one opens the detail of its elements | 12 | 0 | `ocean` |
| `data/demo-animaciones.json` | Animation showcase | 5 | 3 | `classic` |
| `data/demo-embed.json` | Embedded HTML pages (`embed` slide, framed and full screen) | 5 | 0 | `classic` |
| `data/demo-estilos.json` | Style showcase: press `S` to compare layouts | 11 | 0 | `papel` (`editorial` style) |
| `data/plantilla-animacion.json` | **Template** for a deck with an animation | 3 | 1 | `classic` |
| `data/llm-wiki.json` | Original sample (LLM Wiki, compiled vs RAG) | 11 | 0 | `classic` |
| `data/coaches.json` | From great coaches to great engineering managers (English) | 29 | 0 | `classic` |
| `data/bloque-ii-materiales-fabricacion.json` | Materials and manufacturing, Bloque II (full course unit) | 102 | 41 | `classic` |

With `npm run serve` and no `?src=` you get **your decks**: every file in `data/` with its cover, to open, edit or duplicate, and a button to create a new one. Elsewhere (GitHub Pages, `file://`) the engine shows a built-in demo deck (68 slides, 63 of the types), also at `?demo`.

---

## Present

| Key | Action |
|---|---|
| `→` `Space` `Enter` `PageDown` / `←` `Backspace` `PageUp` | Next / previous slide (swipe on touch) |
| `Home` / `End` | First / last slide |
| `G` | Overview grid |
| `F` | Full screen |
| `T` | Dark mode for light slides |
| `S` | Cycle presentation styles (the palette button opens the gallery) |
| `C` | Cycle color themes |
| `N` | Speaker notes |
| `P` | Presenter view in a second window |
| `B` | Back to the diagram, after opening the detail of an element |
| `R` | Pointer |
| `D` | Draw on the slide (`Z` undo, `X` clear, `Shift` straight lines) |
| `M` | Mute / unmute animation sound (remembered in this browser) |
| `?` | Shortcut help · `Esc` closes panels |

The control dock stays out of the way while you navigate: move the mouse to the bottom edge to reveal it (Load JSON, PDF, themes, full screen…).

**On a phone**: use landscape. Swipe or tap the left/right quarter of the slide to change slide, and the ≡ button at the top opens the menu (overview, themes, paste JSON, share link…). The slide fills the screen (no frame, notch-safe); in portrait a banner suggests rotating, since a 1920×1080 canvas is too small to read in portrait. On iPhone, *Share → Add to Home Screen* gives a full-screen app (Safari has no Fullscreen API). Heavy effects (glass blur) are turned off on touch devices.

**Point and draw**: `R` turns the mouse into a pointer the audience can follow. `D` opens three pens (two colors and a highlighter) to draw on the slide. In the presenter view, use *Puntero* and *Dibujar* on the miniature and it shows on the projected slide. Drawings stay on their slide while you present, and are never saved or exported. On a phone, both are in the menu.

**Presenter view** (`P`, or its button in the dock): a second window with the slide on screen, what the next click brings, your notes (adjustable text size), the elapsed time and the clock. Move with the keyboard, a clicker or the buttons from either window. Put the deck on the projector and press `F` there; keep the other window on your screen. The browser must allow pop-ups for the page. Not available on phones or in a deck exported to one HTML file.

**Style gallery** (palette button in the dock, or *Presentación → Estilo y colores* in the editor): every style drawn with the slide you are at, with its colors. *Solo probar* changes only what you see; *Usar en esta presentación* writes `meta.style` and `meta.theme` to the deck's file (with `npm run serve`). Links and exports always carry the style, colors and mode you are viewing.

## Edit a presentation

Press `E` (or the pencil in the dock) to edit the open deck: slides on the left, live preview in the middle, a form with every field of the slide on the right.

- **Slides**: add from a gallery of all types (`N`), duplicate (`Ctrl/Cmd+D`), delete (`Del`), drag to reorder (or `Alt+↑/↓`), change a slide's type keeping its text.
- **Long text**: when an `article` does not fit, *Dividir en varios slides* spreads it over as many numbered slides as it needs (1/3, 2/3…), cutting between paragraphs or sentences.
- **Several slides at once**: `Ctrl/Cmd` or `Shift` + click (or `Shift+↑/↓`, `Ctrl/Cmd+A`) selects them; then move, duplicate, delete, hide, copy or cut. `Ctrl/Cmd+C` and `Ctrl/Cmd+V` also work between decks and tabs, and pasting slides as JSON from a chat works too.
- **Hidden slides** (`H`): kept in the deck but skipped when presenting, in the page numbers and in the PDF. A diagram can still open them as the detail of one of its elements.
- **Diagram links**: in a `diagram`, *Enlaces a otros slides* connects an element with the slide that explains it.
- **Write on the slide**: click any text in the preview and type; `Enter` finishes, `Shift+Enter` breaks the line. Its field in the form follows. Text with links or inline styles is edited in the form.
- **Version history** (clock button): look at the previous versions in `data/.backups/`, restore one, or save one now.
- **Content**: lists with add, remove, duplicate and drag; spreadsheet-style grids for tables and chart data; icon picker; image upload (click or drop). `Ctrl/Cmd+B` makes the selection bold.
- **Click-by-click reveal** (*Aparición al hacer clic*, like PowerPoint builds): *Elegir en el slide*, then click the elements in the order they should appear (`Shift`+click: together with the previous one; click a numbered one to take it out), or *Todo, uno a uno* for every content element. *Elementos a la vez por clic* makes the automatic sequence reveal several at once (`build: 2`), and *Aparición de los elementos* in the Presentation tab (`meta.stagger: false`, overridable per slide in *Aspecto*) shows each slide's content all at once on entry. While presenting, `→`/space reveals the next one before moving on and `←` hides it again. Stored as the slide's `build` field.
- **Presentation** tab: title, date, author, style, colors, mode, transition, logo.
- `Ctrl/Cmd+Z` undoes, and anything without a form (a field added by a style) can be edited with *Ver como JSON*.

**Where changes are saved**: with `npm run serve` and a deck opened from `data/` (`?src=data/x.json`), every change is written to that JSON file about a second later, and the previous version is kept in `data/.backups/` (last 10 per deck, one per editing session). The first save rewrites the file with standard 2-space JSON. If the file changes on disk while you edit (another tab, a text editor, an agent), the editor asks before overwriting. Saving only works from the machine running the server; other devices on the network can present but not save. Anywhere else (GitHub Pages, `file://`, uploaded, pasted or linked decks) the editor still works and saves to a file you choose, or as a download.

URL options: `?src=data/x.json` · `&edit` (open in the editor) · `&style=editorial` · `&theme=ocean` · `#5` (open on slide 5).

**Open a deck without a server** (e.g. from an AI chat): press `Ctrl/Cmd+V` anywhere on the page, or use the clipboard button in the dock, and paste the JSON (a ```json fenced block copied from a chat works). Everything happens in the browser; nothing is uploaded.

**Share a deck as a link**: `L` (or the link button) copies `…/index.html#d=<compressed deck>`: no server or account needed, the recipient just opens it (a 100-slide deck is ~20 KB). Very long links (>30 KB) may be cut by chat apps; host the JSON and share `?src=<url>` instead.

**Export to one HTML file**: the HTML button in the dock downloads the deck as a single `.html` that opens with a double click, offline and without a server: engine, style, animations, images, fonts, icons and charts included (usually 1.5–4 MB). Speaker notes and hidden slides are left out unless you tick them (a hidden slide that a diagram links to is always kept). It tells you what still needs the internet (YouTube, images that refuse to be copied). It needs the app open over HTTP.

**Export to PDF**: open the deck in Chrome/Edge → printer button in the dock (or `Ctrl/Cmd+P`) → *Save as PDF* → Landscape, margins *None*, *Background graphics* on. One 1920×1080 page per slide; animation slides print as a still frame, and `quiz` slides show their answer.

**Without the print dialog**: `npm run export:pdf -- data/<deck>.json [out.pdf]` (headless Chrome/Edge/Chromium, no dependencies; set `CHROME_PATH` if it is not found, `--theme=ocean` or `--style=editorial` to override them).

---

## Write a deck

A deck is a JSON file with `meta` and `slides`:

```json
{
  "meta": { "title": "Quarterly review", "date": "October 2026", "author": "Finance", "theme": "ocean", "transition": "slide" },
  "slides": [
    { "type": "cover", "title": "Quarterly review", "subtitle": "Results and outlook" },
    { "type": "number-grid", "title": "Key figures", "metrics": [
      { "value": "+15%", "label": "Gross margin", "desc": "vs. last year" },
      { "value": "2.4M", "label": "New users", "desc": "100% digital" }
    ]},
    { "type": "animation", "title": "How the pipeline works", "src": "animations/red-neuronal.js" },
    { "type": "closing", "title": "Thank you" }
  ]
}
```

Numbers keep their unit inside the string (`"+15%"`, `"2.4M"`) so they animate counting up. Inline HTML is allowed in text. Add `notes` to any slide for speaker notes.

**Every slide type, with fields, limits and examples:** [`.agents/skills/create-presentation/references/slide-types.md`](.agents/skills/create-presentation/references/slide-types.md)

| Category | Types |
|---|---|
| Opening & structure | `cover` `section` `agenda` `closing` |
| Impact | `hero` `statement` `big-number` `quote` |
| Cards & lists | `features` `icons` `bullets` `split-text` `versus` `matrix` `comparison` `responsibilities` `plans` `testimonials` `faq` `checklist` `aside` `scorecard` |
| Numbers & data | `number-grid` `gauges` `bars` `wordcloud` `funnel` `table` `heatmap` `waterfall` `estimate` `scatter` `charts` (bar, hbar, line, area, radar, doughnut, pie) |
| Process & time | `timeline` `roadmap` `process` `cycle` `gantt` `pyramid` `venn` `mindmap` `org` `user-journey` |
| Software architecture | `diagram` `before-after` `layers` `decision` `risks` `api` `tech-radar` `slo` `incident` |
| Reading & teaching | `article` `glossary` `references` `quiz` `formula` |
| People & media | `team` `image-text` `gallery` `image-cards` `compare` `video` `embed` `logos` `code` `figure` |
| Motion | `animation` |

**A deck to be read.** Use `article` for full text: a blank line starts a paragraph and, at the start of a line, `## ` is a subheading, `- ` a list item and `> ` a pull quote. About 260 words fit in one slide (190 with an image). Ask an agent, or the chat prompt, for a document "in slide format, with the full text" and it keeps the wording instead of summarizing it. See `data/demo-lectura.json`.

**Diagrams from code** (`diagram`): paste [Mermaid](https://mermaid.js.org/) code as it is in your docs (`flowchart`, `sequenceDiagram`, `C4Container`, `architecture-beta`, `classDiagram`, `erDiagram`, `stateDiagram-v2`…) and the slide draws it in the colors of the theme:

```json
{ "type": "diagram", "title": "Orders",
  "code": ["flowchart LR", "  user((User)) --> gw[API Gateway]", "  gw --> svc[Orders]", "  svc --> db[(PostgreSQL)]"],
  "steps": [ { "show": "user, gw", "text": "Everything enters through the gateway." }, { "show": "svc, db", "text": "Orders checks and stores it." } ] }
```

While presenting: click an element to highlight its connections, zoom with the wheel, a pinch or the buttons, drag to move, and expand it to the whole slide (`Esc` returns). `steps` tells the diagram click by click (`"stepMode": "focus"` highlights parts of a diagram that is already visible); `"build": true` reveals it element by element, or message by message in a sequence. The PDF shows the whole diagram with the numbered explanations. A mistake in the code shows the line and column. Mermaid (≈ 2.7 MB, pinned version) is downloaded only by decks with diagrams; your code never leaves the browser. PlantUML is not supported.

**From a diagram to its detail.** Give a slide an `"id"` and link an element of the diagram to it:

```json
{ "type": "diagram", "title": "The shop", "code": ["flowchart LR", "  gw[Gateway] --> ord[Orders]"], "links": [ { "node": "ord", "to": "orders-detail" } ] },
{ "type": "diagram", "id": "orders-detail", "hidden": true, "title": "Orders inside", "code": ["flowchart LR", "  api[API] --> db[(Orders)]"] }
```

Linked elements show an arrow; clicking one opens its slide, and the *Volver* button or `B` returns to the same point. With `"hidden": true` the detail is reached only from the diagram: it is not printed in the PDF. In the editor, choose the target slide from a list and the `id` is written for you.

**Architecture reviews** have their own types:

| Type | Shows |
|---|---|
| `before-after` | Two Mermaid diagrams, today and target. Use the same id for the same element in both and the slide marks what is new, what changes and what disappears. |
| `layers` | A platform from top to bottom (2–6 layers), plus columns for what affects all of them, such as security. |
| `decision` | A decision record (ADR): status, context, options, choice and consequences. |
| `risks` | A 5×5 matrix of probability and impact, with the mitigation of each risk (up to 8; 6 read best). |
| `api` | One endpoint: parameters, request, response and errors. |
| `tech-radar` | Technologies in four rings: adopt, trial, assess, hold. |
| `slo` | Service objectives against the real figures. The error budget left and the status are worked out from the percentages. |
| `incident` | What failed: timeline, impact, cause and the actions to prevent it. |

Ask an agent for an "architecture review" and it combines them. `data/demo-diagramas.json` and `data/catalogo-tipos.json` have examples.

**Code step by step**: in a `code` slide, `"steps": [ { "lines": "4-5", "text": "Why these lines matter" } ]` highlights some lines and explains them on each click. The PDF shows the whole code with the numbered explanations.

**From one figure to another** (`waterfall`): each item adds or subtracts, and an item with `"total": true` and no value is computed for you.

**More for planning**: `estimate` adds up costs by item, per month and per year; `responsibilities` is a RACI matrix (the validator checks that each task has one accountable role); `user-journey` draws how a customer feels at each step; `scatter` places options on two numeric axes, with four optional zones.

**Equations** (`formula`) use a subset of LaTeX (`\\frac{a}{b}`, `x^2`, `\\sqrt{x}`, Greek letters; every backslash doubled in JSON), drawn by the browser without extra libraries.

**HTML presentations someone sent you.** Rebuilding the content as slides (ask an agent to convert the `.html` into a deck) gives you styles, themes, the editor and a real PDF. To show a page exactly as it is (an interactive demo, a talk you will not edit), copy it with its assets into `embeds/<folder>/` and add an `embed` slide:

```json
{ "type": "embed", "title": "Ana's talk", "src": "embeds/ana-talk/index.html", "poster": "assets/my-deck/ana-talk.jpg" }
```

`"full": true` fills the whole slide. Click inside the page to use its own navigation; move the pointer out and ←/→ drive the deck again. The overview and the PDF show the `poster`. The page runs sandboxed: its scripts, links and CDN assets work, but `fetch()` to this server, cookies and `localStorage` do not. Try it with `?src=data/demo-embed.json`.

Validate before presenting:

```bash
npm run validate                  # every deck in data/
node scripts/validate-deck.mjs data/my-deck.json
```

### Styles

`meta.style` sets the layout of the whole deck: `editorial` (printed magazine, sidebar spreads) `suizo` (poster type on a hard grid) `minimal` (white page, square corners, hairlines), `taste` (black capitals in Red Hat, flat colour fields, one figure per screen; defaults to the `masilla` theme), `sala` (museum exhibition, each chapter is a room; brings the `sala` and `sala-prusia` themes) or `pixel` (8-bit video game: bitmap type, stepped blocks with hard shadows, HUD footer; brings the `pixel-arcade` and `pixel-consola` themes). Without it, the deck uses the engine's own look. A style is one file that can replace the markup of any slide type, the header, the footer and the CSS; types it does not replace are inherited, so every deck works in every style.

To make one, copy the template and register it:

```bash
cp styles/_plantilla.js styles/my-style.js
npm run sync
```

Then open `?src=data/demo-estilos.json&style=my-style`. Full guide: the `create-style` skill, or ask an assistant to create one from a description or a reference.

### Themes

`meta.theme`: `classic` (default: orange + ink) · `marino` (orange + navy) · `ocean` (blue) · `esmeralda` (green) · `violeta` (purple) · `carmin` (crimson) · `masilla` (putty + black + teal, flat). `meta.mode: "dark"` makes every slide dark by default (`T` still toggles). A slide can also set its own mode (`"theme": "light" | "dark" | "orange"`). No theme shows a logo by default: set `meta.brand` (text) or `meta.logo` (image URL). Details and how to add a theme: the `theming` skill.

---

## Full-screen animations

An `animation` slide runs your code on a 1920×1080 canvas in a loop, only while the slide is visible:

```json
{ "type": "animation", "title": "Bubble sort", "caption": "Compare neighbors and swap if out of order.",
  "src": "animations/ordenacion.js", "params": { "count": 26, "speed": 1 } }
```

Write the code inline (`"code": ["line 1", "line 2"]`) or in a file wrapped in `registerAnimation(function (api) { … })`:

```js
registerAnimation(function (api) {
  const { ctx, W, H, colors: C, text, TAU } = api;
  function frame(dt, t) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = C.brand;
    ctx.beginPath(); ctx.arc(W / 2 + Math.sin(t * 2) * 300, H / 2, 40, 0, TAU); ctx.fill();
    text('Hello', W / 2, H - 200, { size: 48, align: 'center' });
  }
  return { frame };
});
```

`api` provides the canvas context, theme-aware colors, slide `params`, pointer position, synthesized sound (`api.sound.pluck`, `strum`, `click`, `tone`; muted with `M`), helpers (`rand`, `lerp`, `ease`, `hexA`, `mix`, `text`…) and a DOM root for SVG/HTML animations. Start from [`animations/_plantilla.js`](animations/_plantilla.js); the full API, recipes and the bundled examples are documented in the `create-animation` skill.

Bundled animations: guitar (vibrating string, tuner, tablature, chords, strumming — with sound), neural network, bubble sort, LLM-wiki compile/lint, WWII alliances/Eastern Front/D-Day, solar-system formation/orbits/sizes, Moon phases, basic electricity (circuit, Ohm's law, series/parallel, AC, three-phase, transformer) and materials science (bonds, states, unit cells, iron allotropy, stresses, tensile/hardness/Charpy/fatigue tests, phase diagrams, Fe-C, cast irons).

> **Security**: animation slides can execute JavaScript from the deck, so decks are **trusted only when loaded with `?src=` from the same origin as the page** (you host them) or through `Slides.load()`. Anything else (uploaded, dragged, pasted, `#d=` links, `?src=` from another domain) runs in **safe mode**: text is sanitized (only basic inline HTML, no attributes/scripts), animations with inline `code` or a `src` outside `animations/*.js` are disabled until the viewer clicks *Activar animaciones…*. Animations in `animations/` referenced by name keep working in safe mode, so prefer `src` over `code` for decks you plan to share. `embed` slides only load local `embeds/**/*.html` pages, in an iframe sandboxed without same-origin access, and show a placeholder in safe mode. Never put a deck you did not review in your own `data/` folder.

---

## AI agents and skills (Claude Code · GitHub Copilot · Codex)

The repository is set up so an AI assistant knows how to use the engine at full power. The knowledge lives **once**, in tool-neutral files, and is exposed to each tool in the format it reads.

```
AGENTS.md                      ← shared guide (Codex, Copilot; Claude via CLAUDE.md)
.agents/
  skills/<skill>/SKILL.md      ← Agent Skills (open standard) — SOURCE OF TRUTH
  agents/<agent>.md            ← neutral agent definitions   — SOURCE OF TRUTH
scripts/sync-agents.mjs        ← generates everything below from the sources
.claude/skills → ../.agents/skills        Claude Code (skills)
.claude/agents/*.md                       Claude Code subagents      (generated)
.github/agents/*.agent.md                 Copilot custom agents      (generated)
.codex/agents/*.toml                      Codex custom agents        (generated)
.github/copilot-instructions.md, instructions/, prompts/   Copilot instructions and prompt files
prompt.en.md, prompt-animations.en.md,
prompt.en.js                              prompts for any chat LLM   (generated; the .js feeds the app's Copiar prompt button, also on file://)
```

### Skills (the knowledge)

| Skill | What it does |
|---|---|
| `create-presentation` | Brief → storyline → slide types → deck JSON → validate → preview. Includes the full slide catalog. |
| `create-animation` | Designs and writes looping canvas animations (API, recipes, safe zones, testing). |
| `review-presentation` | QA: validator + in-browser `Slides.audit()` + content, facts and accessibility checklist, with a report format. |
| `create-style` | Creating presentation styles: layout, markup, type and chrome for a whole deck. |
| `theming` | Choosing and creating themes, slide modes, logos, contrast checks. |
| `research-topic` | Verified, sourced fact packs before writing factual decks. |
| `extend-engine` | Safe changes to `index.html`, validator and docs (architecture map, gotchas, checklists). |
| `run-and-export` | Serve, present, export to PDF, publish to GitHub Pages, troubleshooting. |

### Agents (the roles)

| Agent | Role | Edits files |
|---|---|---|
| `presentation-architect` | Turns a topic or document into a finished, validated deck | `data/`, `animations/` |
| `content-researcher` | Verifies facts and returns a fact pack with sources | no |
| `animation-engineer` | Creates and debugs animations | `animations/`, decks |
| `presentation-reviewer` | Independent QA report with prioritized findings | no |
| `engine-developer` | Evolves the engine, validator and docs | `index.html`, `scripts/`, docs |

### Using them

**Claude Code** — run `claude` in the repo. Skills load automatically (or run `/create-presentation`, `/create-animation`, `/review-presentation`…). Delegate to subagents by name:

> *Use the content-researcher agent to gather verified facts about the Apollo program, then the presentation-architect agent to create a 15-slide deck with two animations, and finish with the presentation-reviewer agent.*

**GitHub Copilot** (VS Code and the Copilot coding agent) — skills in `.agents/skills` are discovered automatically; pick a custom agent from the agent picker (`presentation-architect`, …); in VS Code use the prompt files `/new-presentation`, `/new-animation` and `/review-presentation`. Repository and per-path instructions apply automatically.

**Codex** (CLI / IDE) — Codex reads `AGENTS.md` and the skills in `.agents/skills`; mention a skill by name (e.g. *"use the create-presentation skill to…"*) or just describe the task. Project agents are defined in `.codex/agents/*.toml`, e.g. *"Spawn the presentation-reviewer agent on data/sistema-solar.json."*

**Any other chat LLM** — paste [`prompt.en.md`](prompt.en.md), add your content at the end, then paste the JSON it returns into the app (`Ctrl/Cmd+V`) or save it into `data/`. In the app, the clipboard button opens a dialog with **Copiar prompt** (copies `prompt.en.md`) and a box to paste the result. The prompt is written in English but tells the model to write the slides in the language of your content. `prompt.en.md` has no animation slides (safe for shared decks); use [`prompt-animations.en.md`](prompt-animations.en.md) when you will open the deck on your own machine or server. [`prompt.md`](prompt.md) is the hand-written Spanish version (with animations); `npm run check:editor` fails if any prompt misses a slide type, field or style.

### Tools the agents (and you) can run

| Tool | What it gives you |
|---|---|
| `npm run validate` | Static checks for every deck: unknown types, missing fields, wrong array lengths, bad enums, animation syntax, risky APIs, style warnings. `--json` for machines, `--strict` to fail on warnings. |
| `await Slides.audit()` (browser console) | Rendered checks: render errors, content that overflowed and auto-shrank, broken images, animations that fail. |
| `npm run serve` | Dependency-free static server on port 8765. |
| `npm run sync` / `npm run check` | Regenerate / verify the per-tool agent files. CI runs `check` and `validate` on every push. |

### Changing skills or agents

Edit the **sources** (`.agents/skills/**`, `.agents/agents/*.md`, `scripts/prompt-header.en.md`), then:

```bash
npm run sync      # regenerate Claude, Copilot and Codex files + prompt.en.md
npm run check     # verify; CI fails if the generated files drift
```

Never edit the generated files by hand. On Windows without symlink support run `npm run sync:copy` to copy skills into `.claude/skills`.

To add a skill: create `.agents/skills/<name>/SKILL.md` with `name` (equal to the folder) and `description` frontmatter; keep it focused and put long material in `references/`. To add an agent: create `.agents/agents/<name>.md` with `name`, `description`, `tools` (`read`, `edit`, `search`, `run`, `web` or `inherit`), `sandbox` (`read-only` | `workspace-write`) and `skills`.

---

## Repository structure

```
index.html            the engine (single file)
data/                 decks (JSON)
animations/           full-screen animations (JS)
embeds/               HTML pages shown by embed slides
styles/               presentation styles (JS)
scripts/              validate-deck, serve, sync-agents
.agents/              skills + agents (sources)
.claude/ .codex/ .github/   generated and tool-specific files, CI
AGENTS.md CLAUDE.md   agent instructions
prompt.md prompt.en.md      chat prompts (ES / EN)
```

## Requirements and notes

- A modern evergreen browser (developed and tested in Chromium). Fonts (Inter, JetBrains Mono), Phosphor Icons, Chart.js and (only in decks with diagrams) Mermaid load from CDNs; the first load needs internet access.
- Node ≥ 18 only for the optional scripts (server, validator, sync); the engine itself needs no tooling.
- Some built-in UI strings (toasts, tooltips) are still in Spanish; deck content can be in any language.
- This repository does not include a license file yet.
