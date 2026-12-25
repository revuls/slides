---
name: extend-engine
description: Modify the slides engine itself (index.html, scripts/, validator): add or change slide types, themes, transitions, UI or runtime APIs safely, keeping docs, validator and demos in sync. Use when a feature or bug requires editing the engine rather than a deck.
---

# Extend the engine

The engine is **one file**, `index.html` (HTML + CSS + vanilla JS, no build). External dependencies are limited to Chart.js, Phosphor Icons, Google Fonts and, only for decks with a `diagram` or `before-after` slide, Mermaid (CDN). Do not add libraries lightly; a 3D library (three.js) was tried and removed because it did not improve on the 2D canvas animations.

## Map of `index.html`

| Area (comment banner) | What lives there |
|---|---|
| `TEMAS GLOBALES` | Theme tokens (`html[data-theme]`). |
| `BACKDROP + STAGE`, `SLIDE BASE + THEMES` | 1920×1080 stage scaled with CSS; slide modes `light` / `dark` / `orange`. |
| `SLIDE TRANSITIONS`, `ENTRANCE ANIMATIONS (data-a)` | Directional wipe/fade/zoom; staggered entrance via `data-a` attributes. |
| `TYPOGRAPHY`, `CARDS + TILT` and per-type CSS | Component styles (use tokens, never hard-coded colors). |
| `UI: DOCK / OVERLAYS`, `MÓVIL`, `PRINT / PDF` | Dock, overview, notes, help, toast; mobile rules (`body.compact` = width ≤ 900 px or height ≤ 520 px: edge-to-edge slide, safe-area insets, responsive dock/modals, ≡ button `#fab` on touch, touch gestures in section 8); print stylesheet (one 1920×1080 page per slide). |
| `1. DATOS POR DEFECTO` | `defaultJSON`: demo deck shown when no deck is loaded. |
| `2. HELPERS` | `ic()`, `words()`, `hd()` (slide header), `cell()` (tilt wrapper), `rt()`, `hl()` code highlighter. |
| `3. TIPOS DE SLIDE` | `TYPES = { name: { theme?, fx?, nofoot?, render(slide, ctx) } }` — one HTML renderer per type. |
| `4. ESTADO + RENDER` | `THEMES`, global state `G`, styles (`registerStyle`, `loadStyle`, `applyStyle`, `G.types`), `slideHTML()`, `fitSlide()` (auto-shrink), `buildPresentation()` (loads the style, may be async) and `renderDeck()`. |
| `5–6b` | Counters, particles (`FX`), full-screen animations (`Anim`, `registerAnimation`). |
| `editor/` (separate files) | Visual editor, loaded on demand by `openEditor()`; shares the engine's globals. Edits `G.source` (never the sanitized `G.deck`), re-renders one slide with `refreshSlide(i)`, and saves through the API in `scripts/serve.mjs`. Any new field in a renderer needs a form field in `editor/schema.js`. |
| `ui/` (separate files) | `openUI(name)` loads `ui.js` + `ui.css` and then `gallery.js`, `home.js`, `presenter.js` or `export-html.js`. Miniatures are this same page in an iframe (`?preview`), which draws the slide posted to it; only a same-origin parent is trusted. |
| `7. GRÁFICOS` | Chart.js wrappers (palette read from CSS variables). |
| `8. NAVEGACIÓN`, `9. CARGA DE JSON`, `10. INICIO`, `11. AUDITORÍA` | Navigation, overview, shortcuts, loading (file/drag-drop/paste/`#d=` link/`?src=`), trust model + `SAFE_SRC`/`SAFE_EMBED` + `sanitizeDeck()`, share links, `Slides.audit()`. |

Public runtime API: `Slides.load(deck, { untrusted: true })` (trusted unless `untrusted`; returns a promise), `Slides.go(n)`, `Slides.next()`, `Slides.prev()`, `await Slides.audit()`, `Slides.setStyle(id)`, `Slides.styles()`.

## Conventions and gotchas (learned the hard way)

- **Entrance animations** use the individual `translate`/`scale`/`opacity` properties via `data-a="up|left|right|zoom|pop|blur|grow|reveal|fade"`. Never position an element with `translate` or `scale` if it carries `data-a`; use `left/top/margin`. Tilt cards use `transform`, so wrap them with `cell(...)` (the wrapper owns `data-a`).
- **Canvas memory**: every `<canvas>` keeps its backing store (1920×1080×r×4 bytes) until its size is reset. `FX`/`Anim` call `release()` (width=height=0) one second after the slide is left (and the overview grid is emptied on close); anything new that allocates a big canvas per slide must do the same, or iOS Safari kills the tab after a few slides ("No se puede abrir la página"). Check with the sum of `canvas.width*height*4` after walking a whole deck.
- **Scope CSS to direct children** (`.thumb>span`, not `.thumb span`): descendant selectors leak into slide content (this broke overview thumbnails once; `.thumb.cur` also collided with the typewriter `.cur`).
- **Unique class names**: a generic class like `.on` once collided with the dock's active state. Prefix new component classes with the type (`.vn-`, `.gt-`, `.cl-`…).
- **CSS custom properties registered with `@property`** (`--p` for the compare slider) become typed: never reuse such a name for another purpose (the progress bar silently broke once; it now uses `--prog`).
- **Looping CSS animations are paused on hidden slides** (`.slide:not(.is-active,.is-leaving) *{animation-play-state:paused}`): every slide stays in the DOM, so never rely on an animation advancing while its slide is off screen. Draw soft glows with `radial-gradient`, not an animated `filter:blur()`.
- **Chart.js loads `async`** so the first paint never waits for the CDN: `makeChart()` returns `null` until it arrives and `window.__chartReady` then mounts the charts. Anything new that needs `Chart` must tolerate it being undefined.
- **App UI is keyboard-operable**: dock buttons get their `aria-label` from `data-tip`, controls show a `:focus-visible` ring, and Space/Enter on a focused control must not also change slide (see the `keydown` handler).
- **Answers** (`quiz`): elements marked `data-reveal` (they also need `data-a`) form one extra last step, added in `wireSlide()` after the slide's own `build`; `buildables()` skips them.
- **Diagrams** (`diagram`): `dgDraw()` renders Mermaid **synchronously** (`mermaid.renderSync`) inside the renderer, so thumbnails, the editor, the presenter view and print share one path. What cannot be drawn yet (library, font or diagram module still loading) is left as `[data-wait]` and filled by `dgLoad()`; anything that needs finished slides must `await dgDone()`. Colors are `--mermaid-*` variables set on `.dg` from theme tokens, so themes and dark mode need no redraw. `dgClean()` is a second barrier over Mermaid's own sanitizing: do not remove it, and keep `securityLevel` at `strict` (`stricter` for untrusted decks). Steps and highlighting read the `data-ast` attributes of the SVG (`dgParts()`). To upgrade Mermaid, change `MERMAID.src` and `MERMAID.integrity` together (`openssl dgst -sha384 -binary mermaid.min.js | openssl base64 -A`) and check every slide of `data/demo-diagramas.json`.
- **Diagram links and code steps**: `dgLinks()` marks the linked elements, `follow()` jumps by slide `id` and pushes `{ from, step, to }` on `G.trail`, `goBack()` pops it; from a hidden detail slide, next/previous also return. `stepsOf()` chooses the click-by-click steps of a slide by type (`diagram`, `code`). `before-after` compares two drawn diagrams with `dgDiff()`, by element id.
- **Pointer and pen** (`Ink`): strokes are an SVG (`.ink`) added to the live slide element, in 1920×1080 coordinates and theme tokens; they are never saved, printed or exported, and a slide that is rendered again loses them. The presenter view drives the same functions from its miniature and repaints through `G.onInk`. While drawing, `body.pen` turns off pointer events inside the slides.
- **Figures worked out by the engine**: `amount()` reads a field as a number, `sloBudget()` the error budget, `niceAxis()` the ticks of `scatter`. The validator repeats the `slo` rule: change both together.
- **Formulas**: `texMath()` turns the LaTeX subset into MathML and escapes every token; keep it that way, it receives deck text.
- **Hidden slides** (`slide.hidden`; a diagram link can still open one): move with `beside(±1)`, number with `G.num[i]` / `G.shown` (what `chrome` gets as `c.i` / `c.total`), never with the raw index.
- **Presenter view** (`ui/presenter.js`): built and driven from this page, in a window opened by `openPresenter()`. It follows the deck through `G.onMove`, called by `setStep()`, `setTheme()` and `toggleTheme()`: anything else that changes what is on screen must call it too.
- **Single-file export** (`ui/export-html.js`) rewrites `index.html`: every external stylesheet or script tag must stay in the form it recognizes, and engine code that loads a file at run time must first look for its embedded copy (`ownFile()`, `animReg`, `SLIDES_PAGES`). After touching either, export a deck and open it offline.
- **Chart.js** canvases are sized in layout pixels (not CSS-scaled) and re-created when the stage scale changes.
- Colors only via tokens (`var(--brand)`, `var(--ink)`, `rgba(var(--brand-rgb), .2)`); text on `--brand` is white.
- Text fields accept inline HTML; titles can be split word-by-word by `words()` (plain text only).
- Slides must keep working in `static` mode (overview thumbnails, print): do not depend on running timers for visibility.
- Escape nothing twice. Trusted decks (same-origin `?src=`, `Slides.load()`) are rendered as-is (inline HTML, animation JS). **Untrusted decks** (upload, drop, paste, `#d=` link, cross-origin `?src=`) go through `sanitizeDeck()` (section 9) and `G.animOK=false`: any new field that is rendered inside an HTML attribute or as a URL must stay safe after sanitizing (double quotes become `”`, URL-like strings are percent-encoded); never add `href`, `iframe src`, `innerHTML` or event-handler sinks fed by deck data without extending the sanitizer and testing a hostile deck.
- **Frames** (`video`, `embed`): put the URL in `data-src`, never `src`; `go()` sets `src` when the slide becomes active and resets it to `about:blank` on leave, so pages and players do not run (or play sound) off-screen and thumbnails stay static. `embed` is the one deck-fed iframe for local pages: `SAFE_EMBED` (only `embeds/**/*.html`, no `..`, no URLs), `sandbox` **without** `allow-same-origin` (otherwise a same-origin page could reach the engine and the editor's save API), placeholder in static mode, print and safe mode, and the `mouseout` handler that hands the keyboard back to the deck. Keep all four when changing it.
- **Look lives in `styles/`**: a new layout is a style (`create-style` skill), not engine code. Renderers must look types up in `G.types`, not `TYPES`, and call `hd()`, so styles can replace them. A style helper that must be reachable from style files goes in `styleAPI()`. Deck data picks a style only through `STYLE_ID`-checked ids: keep it that way.
- Keep the UI strings in English; deck content is the author's language. (Some legacy UI strings are Spanish; leave them unless asked.)

## Add a slide type — checklist

1. **Renderer** in `TYPES`: set `theme` (default mode) and `nofoot`/`fx` when needed; use `hd(s)` for the standard header, `cell()` for tilt cards, `data-a` for entrance.
2. **CSS** under a type prefix, using tokens; check dark and orange modes (`.dark`, `.orange` overrides when needed).
3. **Limits**: slice arrays to the supported maximum; consider `fitSlide()` (it shrinks `.body` children when content overflows).
4. **Static/print**: verify the overview thumbnail and print preview.
5. **Validator**: add the type to `scripts/validate-deck.mjs` (`R` table, plus a `custom` function for cross-field rules).
6. **Docs**: add the type to `.agents/skills/create-presentation/references/slide-types.md` and the selection table in the `create-presentation` skill; update the type counts and tables in `README.md` and `AGENTS.md`.
7. **Editor**: add the type's form and a `sample` to `editor/schema.js` (`npm run check:editor` checks it against the validator), and to the hand-written Spanish `prompt.md` (the same command fails if a prompt misses a type, field or style).
8. **Demo**: add an example to `data/catalogo-tipos.json` (one of every type, with the type name as `kicker`) and to `defaultJSON`.
9. **Test**: `npm run validate`; `npm run serve`; `await Slides.audit()`; overview (`G`), dark mode (`T`), every theme (`C`), a narrow window and a phone-landscape viewport (812×375), PDF export.
10. Regenerate agent files if you touched `.agents/` (`npm run sync`), then `npm run check`.

## Other changes

- **New look**: see the `create-style` skill.
- **New theme**: see the `theming` skill.
- **New shortcut/UI**: add to the `keydown` handler and the help overlay (`#help`); keep the dock hidden unless the mouse approaches the bottom edge.
- **New animation helper**: add to `animHelpers`/`Anim.api()` and document it in `.agents/skills/create-animation/references/api.md`.
- **Breaking JSON changes**: avoid; if unavoidable, support the old field as an alias and update the validator.

## Verify before finishing

`npm run validate` → 0 errors · `npm run check` → agent files in sync · browser: no console errors, `Slides.audit()` ok on at least `data/sistema-solar.json` and `data/segunda-guerra-mundial.json`.
