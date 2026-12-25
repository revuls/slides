# Slide type catalog

Every slide is an object with a `type` and the fields below. Inline HTML (`<strong>`, `<br>`) is allowed in text fields. `\n` becomes a line break (and `\n\n` a paragraph break in `image-text`).

**Fields valid on every slide**

| Field | Meaning |
|---|---|
| `notes` | Speaker notes (shown with the `N` key and in the presenter view, `P`). |
| `kicker` | Short label above the title (slides with a header, `cover`, `hero`, `section`, `animation`). |
| `theme` | Slide mode: `"light"`, `"dark"` or `"orange"` (filled with the deck's brand color). Each type has a default (see *Default modes*). |
| `chrome` | `false` hides the logo, footer and page number. |
| `stagger` | How the content appears on entry: `false` all at once (right after the title), `true` one element after another. Omitted: the deck's `meta.stagger` (one after another if that is omitted too). |
| `id` | Optional unique name of the slide (`"orders-detail"`), the target of a `diagram`'s `links`. |
| `hidden` | `true` keeps the slide in the deck but skips it when presenting, in the page numbers and in the exports. |
| `build` | Click-by-click reveal, like PowerPoint builds. `true`: every content element (not the title block) appears one per click (→ / space), grouped by item. A number `n` (e.g. `2`): the same elements, `n` appearing together on each click. Or an array of element indexes, one entry per click, an inner array appearing together: `[0, [1, 2], 3]`. Indexes count the slide's outermost animated elements in DOM order, title included, so they depend on the style: prefer `true`, or pick them in the editor (*Aparición al hacer clic*). `←` hides the last step; going back from the next slide shows it fully built; overview, editor and PDF show everything. Use it for a few slides where the order of ideas matters, not on every slide. |

**Deck object**

```json
{
  "meta": {
    "title": "Short title (footer and browser tab)", "date": "Month Year", "author": "Name or team",
    "style": "optional layout style: a file name in styles/, e.g. editorial | suizo | minimal (omit for the default look)",
    "theme": "classic | marino | ocean | esmeralda | violeta | carmin | masilla (omit it to keep the palette of the chosen style)",
    "mode": "light | dark (optional: default mode of every light slide; T toggles)",
    "transition": "slide | fade | zoom",
    "stagger": "false = the content of every slide appears at once (true or omitted: one element after another); a slide's own stagger wins",
    "brand": "Text shown as the logo (none by default)", "logo": "https://… image URL"
  },
  "slides": [ ]
}
```

**Writing rules (apply to every type)**: titles ≤ 8 words, text blocks ≤ 40 words (except the reading slides `article` and `glossary`), sentence case. Numeric values carry their unit inside the string (`"+15%"`, `"2.4M"`, `"120M€"`, `"≈27M"`) because the engine animates them counting up from zero. Icons are [Phosphor](https://phosphoricons.com) names with or without the `ph-` prefix (`"ph-rocket-launch"`). Images are absolute `https://` URLs (Unsplash `https://images.unsplash.com/photo-…` or `https://placehold.co/…`) or the author's own files under `assets/<deck>/`, relative to `index.html` (the validator checks they exist); a failing image is replaced by a placeholder automatically. Colors by keyword: `orange` (brand), `navy` (ink), `blue` (secondary), plus `amber`, `sky`, `gray` in charts.

**Required fields**: `title` on every type except `agenda`, `closing`, `big-number`, `quote` and `statement`; `subtitle`, `kicker`, `desc` and `notes` are always optional: leave out the ones you do not need instead of filling them with empty text. Every array has a minimum as well as a maximum number of items, given in each heading.

**Built-in labels are Spanish**. In a deck in another language set them yourself: `title` of `agenda` and `closing`, `labels` of `checklist`, `scorecard`, `before-after`, `decision`, `risks`, `api`, `tech-radar`, `slo`, `incident`, `estimate`, `responsibilities` and `user-journey`, `todayLabel` of `gantt`, `beforeLabel`/`afterLabel` of `compare`, `tag` of a highlighted plan.

**Default modes**: `cover`, `section`, `closing` → dark · `statement` → orange · `hero`, `quote`, `big-number`, `animation` → dark · everything else → light.

---

## Opening, structure and closing

### `cover` — opening slide
```json
{"type":"cover","kicker":"Optional label","title":"…","subtitle":"…"}
```
Uses `meta.date` and `meta.author` automatically. One per deck, first.

### `section` — chapter divider
```json
{"type":"section","title":"…","subtitle":"…","number":"01"}
```
Auto-numbers (01, 02, …) when `number` is omitted. Use to split a deck into 3–5 blocks.

### `agenda` — numbered list (≤ 7 items)
```json
{"type":"agenda","title":"Agenda","subtitle":"…","items":[{"title":"…","desc":"…"}]}
```
Items may also be plain strings.

### `closing` — final slide
```json
{"type":"closing","title":"Thank you","subtitle":"…","contacts":[{"icon":"ph-envelope-simple","text":"name@example.com"}],"cta":"Button text"}
```

## Impact

### `hero` — full-bleed image with a headline
```json
{"type":"hero","kicker":"…","title":"…","subtitle":"…","image":"https://…"}
```

### `statement` — one big sentence on the brand color
```json
{"type":"statement","kicker":"…","text":"Make banking so *simple* that people stop *noticing* it.","source":"Optional attribution (`author` also works)"}
```
Wrap words in `*asterisks*` to emphasize them.

### `big-number` — one hero figure with a counter
```json
{"type":"big-number","kicker":"…","value":"2.4M","label":"new customers","desc":"One or two sentences of context.","image":"https://… (optional faded background)"}
```
Without `kicker`, an optional `title` is shown in its place.

### `quote` — highlighted quotation
```json
{"type":"quote","text":"…","author":"Name","role":"Role or source (optional)"}
```
Keep real quotations short and attribute them; flag translations in `role` ("translated").

## Cards, lists and comparisons

### `features` — 3 cards (max 4)
```json
{"type":"features","title":"…","subtitle":"…","cards":[{"icon":"ph-rocket-launch","title":"…","text":"…","style":"orange | navy"}]}
```

### `icons` — icon catalog (≤ 4 = large cards with description · 5–8 = compact grid)
```json
{"type":"icons","title":"…","subtitle":"…","icons":[{"icon":"ph-wallet","title":"…","desc":"…","color":"orange | navy | blue"}]}
```

### `bullets` — key points (≤ 8; two columns above 4 without image)
```json
{"type":"bullets","title":"…","subtitle":"…","numbered":false,"image":"https://… (optional side image)","items":[{"icon":"ph-check","title":"…","text":"…"}]}
```
Items may be plain strings. `numbered: true` shows 1, 2, 3 instead of icons.

### `split-text` — two columns (before/after, challenge/solution)
```json
{"type":"split-text","title":"…","subtitle":"…","connector":"arrow | VS | false","columns":[{"title":"…","icon":"ph-warning-circle","text":"…"}]}
```
The second column is highlighted. 2 columns get the connector badge; up to 3 columns allowed.

### `versus` — two opposed panels (3–5 points each) with optional verdict
```json
{"type":"versus","title":"…","subtitle":"…","verdict":"Key takeaway (optional)",
 "left":{"title":"…","icon":"ph-minus-circle","items":["…","…"]},
 "right":{"title":"…","icon":"ph-check-circle","items":["…","…"]}}
```

### `comparison` — options (columns, ≤ 5) against criteria (rows, ≤ 8)
```json
{"type":"comparison","title":"…","subtitle":"…","highlight":2,"headers":["Criterion","Option A","Option B"],"rows":[["Works offline","no","yes"],["Price","Low","Medium"],["Support","partial","yes"]]}
```
Same shape as `table`. The cells `yes`, `no` and `partial` become icons; any other text is shown as is. `highlight` marks the recommended option (column index, from 1). Use `versus` for two options argued in prose and `table` for figures.

### `matrix` — 2×2 (SWOT, prioritization). Order: top-left, top-right, bottom-left, bottom-right
```json
{"type":"matrix","title":"…","subtitle":"…","axes":{"x":"Horizontal label","y":"Vertical label"},
 "quadrants":[{"title":"…","icon":"ph-barbell","tone":"orange | navy | blue","items":["…"]}]}
```
A quadrant may use `"text"` instead of `"items"`.

### `responsibilities` — RACI matrix: who does what (≤ 9 tasks, ≤ 8 roles)
```json
{"type":"responsibilities","title":"…","subtitle":"optional","headers":["Task","Architecture","Development"],"rows":[["Design the solution","R/A","C"],["Build it","A","R"]],"labels":{"r":"Does it","a":"Approves and answers for it","c":"Is consulted","i":"Is informed"}}
```
Same shape as `table`. Cells: `R`, `A`, `C`, `I`, a combination (`R/A`) or an empty text. Exactly one `A` per task.

### `plans` — 2–4 pricing/option cards
```json
{"type":"plans","title":"…","subtitle":"…","plans":[{"name":"Plus","price":"9€","period":"/month","desc":"…","highlight":true,"tag":"Recommended","features":["…","…"]}]}
```

### `testimonials` — ≤ 3 customer quotes
```json
{"type":"testimonials","title":"…","subtitle":"…","items":[{"text":"…","author":"…","role":"…","rating":5,"image":"https://… (optional)"}]}
```

### `faq` — ≤ 6 questions
```json
{"type":"faq","title":"…","subtitle":"…","items":[{"q":"…","a":"…"}]}
```

### `checklist` — task list with status (≤ 8; two columns above 4)
```json
{"type":"checklist","title":"…","subtitle":"…","items":[{"text":"…","status":"done | progress | todo","owner":"…","date":"…","label":"optional custom pill"}],
 "labels":{"done":"Hecho","progress":"En curso","todo":"Pendiente","summary":"{done} de {total} completadas"}}
```
Shows a summary line and a progress bar computed from the `done` items. `title` is accepted instead of `text`. Default texts are Spanish; override them with `labels` (`{done}` and `{total}` become the numbers, e.g. `"{done} of {total} completed"`), or one pill with `label`.

## Numbers and data

### `number-grid` — KPI cards (≤ 4)
```json
{"type":"number-grid","title":"…","subtitle":"…","metrics":[{"value":"+15%","label":"Gross margin","desc":"vs. last year"}]}
```
Long values shrink automatically (`"≈300.000"`).

### `gauges` — circular progress rings (≤ 4); optional `"max"` per item (default 100)
```json
{"type":"gauges","title":"…","subtitle":"…","items":[{"value":"92%","label":"…","desc":"…","color":"orange | navy | blue"}]}
```

### `bars` — animated progress bars (≤ 6); `value` 0–100, or set `"max"` and `"unit"` on the slide
```json
{"type":"bars","title":"…","subtitle":"…","unit":"%","max":100,"items":[{"label":"…","note":"…","value":75,"color":"orange"}]}
```

### `wordcloud` — word cloud (3–40 words; 12–30 read best)
```json
{"type":"wordcloud","title":"…","subtitle":"…","rotate":false,"caption":"optional source or note","words":[{"text":"speed","weight":96},{"text":"app","weight":88,"color":"orange | navy | blue | gray"},"plain string"]}
```
Size follows `weight` (any positive number, e.g. mentions); without weights the order sets the size (first = largest). Color comes from the weight unless `color` is set. `rotate: true` turns some small words vertical. The layout is deterministic, so the overview and PDF match. Use real counts or say they are illustrative.

### `heatmap` — table coloured by intensity (2–10 rows, 2–12 value columns)
```json
{"type":"heatmap","title":"…","subtitle":"…","headers":["Slot","Mon","Tue","Wed"],"rows":[["Morning",12,18,25],["Evening",30,34,null]],"min":0,"max":50,"showValues":true,"caption":"optional source or note"}
```
Same shape as `table`: the first cell of each row is its label, the rest are numbers (or strings with a unit such as `"45%"`); `null` = no data. The scale goes from the lowest to the highest value unless `min`/`max` are set. `showValues: false` leaves only the colour.

### `waterfall` — how one figure becomes another (3–10 bars)
```json
{"type":"waterfall","title":"…","subtitle":"optional","unit":"k€","items":[{"label":"Today","value":420,"total":true},{"label":"Licences","value":-70},{"label":"Cloud","value":95},{"label":"Target","total":true}],"caption":"optional source"}
```
`value` is a plain number: positive adds, negative subtracts. `total: true` draws a full bar from zero; without `value` it is computed. A total with a `value` must match the sum.

### `estimate` — cost by item, with monthly and yearly totals (≤ 8)
```json
{"type":"estimate","title":"…","subtitle":"optional","currency":"€","items":[{"label":"Servers","desc":"optional","monthly":1800},{"label":"Migration","once":12000}],"caption":"optional source or assumptions",
 "labels":{"item":"Item","once":"One-off","monthly":"Per month","annual":"Per year","first":"First year"}}
```
Plain numbers, without the currency. Totals are computed: never write them yourself. With a `once` amount the yearly total is that of the first year. Say in the subtitle or `caption` when the prices are assumptions.

### `scatter` — options placed on two axes (2–14 points)
```json
{"type":"scatter","title":"…","subtitle":"optional","axes":{"x":"Effort (weeks)","y":"Value (1–10)"},"items":[{"label":"Search","x":8,"y":7,"size":20,"highlight":true}],"zones":["Do now","Plan","If time allows","Discard"]}
```
`x`, `y` and `size` are numbers; the scale is chosen for you and labels avoid each other. `size` (optional) draws a third magnitude. `zones` (optional): exactly 4 texts, top left, top right, bottom left, bottom right. Without figures, use `matrix`.

### `funnel` — descending stages (2–6; numeric values; conversion % is computed)
```json
{"type":"funnel","title":"…","subtitle":"…","stages":[{"label":"Visits","value":"120.000","desc":"optional"}]}
```

### `table` — data table (≤ 8 rows; ≤ 6 reads best)
```json
{"type":"table","title":"…","subtitle":"…","highlight":1,"headers":["Name","Q1","Q2"],"rows":[["A","450","485"]]}
```
Every row must have as many cells as `headers`. `highlight` is an optional column index. Cells like `+7.7%`/`-3.1%` and words like `Positive`, `Stable`, `Excellent` get colored chips.

### `charts` — 1–3 charts per slide
```json
{"type":"charts","title":"…","subtitle":"…","charts":[
 {"type":"bar","title":"…","labels":["Q1","Q2"],"datasets":[{"label":"A","data":[12,19],"color":"orange"},{"label":"B","data":[5,8],"color":"navy"}]},
 {"type":"doughnut","title":"…","labels":["A","B","C"],"data":[50,30,20],"center":{"value":"100%","label":"Total"}}
]}
```
Chart types: `bar`, `hbar`, `line`, `area`, `radar`, `doughnut`, `pie`. Every dataset's `data` length must equal `labels` length. Doughnut/pie take a flat `data` array, and optionally `colors` (one keyword per slice) and `legend` (`"right"` by default, `"bottom"`, `"top"`, `"left"`). `center` is only for `doughnut`. `data` holds plain numbers, without units.

## Processes, time and structure

### `timeline` — 2–6 dated steps
```json
{"type":"timeline","title":"…","subtitle":"…","steps":[{"date":"Q1 2026","title":"…","desc":"…"}]}
```

### `roadmap` — horizons side by side: now, next, later (2–4 columns, ≤ 5 items each)
```json
{"type":"roadmap","title":"…","subtitle":"…","columns":[{"title":"Now","when":"Q1 (optional)","items":[{"title":"…","text":"optional detail"},"plain string"]},{"title":"Next","items":["…"]},{"title":"Later","items":["…"]}]}
```
For priorities without exact dates. With dates use `timeline`; with durations that overlap, `gantt`.

### `user-journey` — steps of a customer, how they feel and where it fails (2–6)
```json
{"type":"user-journey","title":"…","subtitle":"optional","persona":"optional: who they are","steps":[{"title":"Search","action":"What they do","feeling":4,"pain":"optional: what goes wrong"}],"labels":{"action":"Does","feeling":"Feels","pain":"Pain point"}}
```
`feeling` is an integer from 1 (bad) to 5 (good) and draws the curve. Texts of ≤ 10 words. If it does not come from research with customers, say it is a hypothesis.

### `mindmap` — central idea with 2–6 branches (≤ 4 short ideas each)
```json
{"type":"mindmap","title":"…","subtitle":"…","center":"Central idea","branches":[{"icon":"ph-lightbulb","title":"…","items":["…","…"]}]}
```
The first half of the branches goes on the left, the rest on the right.

### `process` — chevron flow (2–5 steps)
```json
{"type":"process","title":"…","subtitle":"…","steps":[{"icon":"ph-magnifying-glass","title":"…","desc":"…"}]}
```

### `cycle` — circular loop (3–6 steps), `center` = label in the middle
```json
{"type":"cycle","title":"…","subtitle":"…","center":"Continuous improvement","steps":[{"icon":"ph-magnifying-glass","title":"…","desc":"…"}]}
```

### `gantt` — schedule (≤ 7 rows). `start`/`end` are 0-based, inclusive period indexes; `today` is a decimal position of the "Today" marker
```json
{"type":"gantt","title":"…","subtitle":"…","periods":["Q1","Q2","Q3","Q4"],"today":2.4,
 "rows":[{"label":"Cloud migration","note":"Platform","start":0,"end":1,"color":"orange","text":"60% done"}]}
```
A row may use `"span"` instead of `"end"`. `"todayLabel"` changes the marker text (default `Hoy`).

### `pyramid` — hierarchy (2–5 levels, top to bottom)
```json
{"type":"pyramid","title":"…","subtitle":"…","levels":[{"title":"…","desc":"…"}]}
```

### `venn` — 2–3 overlapping sets; `center` labels the intersection
```json
{"type":"venn","title":"…","subtitle":"…","center":"Advantage","sets":[{"title":"…","desc":"…"}]}
```

### `org` — org chart (≤ 3 levels; ≤ 4 children per node, ≤ 3 grandchildren)
```json
{"type":"org","title":"…","subtitle":"…","root":{"name":"…","role":"…","image":"https://… (optional)","children":[{"name":"…","role":"…","children":[]}]}}
```

### `diagram` — a diagram drawn from Mermaid code (architecture, sequences, C4, data models, states)
```json
{"type":"diagram","title":"…","subtitle":"…","caption":"optional source or note",
 "code":["flowchart LR","  user((User)) -->|HTTPS| gw[API Gateway]","  subgraph cloud[Private network]","    gw --> svc[Orders]","    svc --> db[(PostgreSQL)]","  end"],
 "steps":[{"show":"user, gw","text":"What this part does"},{"show":"svc, db, gw>svc","text":"…"}],"stepMode":"reveal | focus"}
```
`code` is Mermaid (an array of lines, or one string with `\n`): `flowchart`, `sequenceDiagram`, `C4Context`/`C4Container`, `architecture-beta`, `classDiagram`, `erDiagram`, `stateDiagram-v2`, `block-beta`, `gitGraph`, `requirementDiagram`… Escape double quotes in labels (`\"`). No PlantUML, no `click` callbacks (use `links`), no theme settings (the slide's colors are applied). Prefer `LR` (slides are wide), short labels and ≤ ≈ 12 elements; split bigger diagrams into several slides. The audience can click an element to see its connections, zoom and drag.
`steps` (optional, ≤ 12, one click each): `show` lists ids of the code, separated by commas, and `a>b` for a connection (in a sequence, also the number of the message); a connection appears with its second end unless you name it. What no step names is visible from the start; repeating something already shown highlights it. `"stepMode":"focus"`: everything is visible and each step highlights its part. Without `steps`, `"build": true` reveals the elements in the order of the code (messages, in a sequence). The PDF shows the whole diagram and the numbered texts.
`links` (optional): `[{"node":"ord","to":"orders-detail"}]` turns an element into a door to the slide whose `id` is `to` (C4: context → container → component). The element gets an arrow badge; the *Volver* button or `B` returns to where the presenter was. Give the detail slide `"hidden": true` to reach it only from the diagram: it is not printed in the PDF, but the HTML export keeps it.

### `before-after` — two Mermaid diagrams, today and target, with the changes marked
```json
{"type":"before-after","title":"…","subtitle":"optional","before":{"title":"Today","code":["flowchart LR","  web[Web] --> app[Monolith]"]},
 "after":{"title":"Target","code":["flowchart LR","  web[Web] --> gw[Gateway]","  gw --> ord[Orders]"]},"layout":"rows","caption":"optional","labels":{"added":"New","changed":"Changed","removed":"Removed"}}
```
The engine compares both by id: use the **same id for the same element** in the two codes. New elements are filled, changed labels outlined, removed ones dashed. `layout` (`columns` | `rows`) is chosen automatically when omitted. Keep each side to ≤ ≈ 8 elements. Not the same as `compare`, which compares two images.

### `decision` — an architecture decision record (ADR): context, options, choice, consequences
```json
{"type":"decision","title":"…","subtitle":"optional","number":"ADR-007","status":"accepted","date":"…","owner":"…","context":"Why a decision is needed",
 "options":[{"title":"…","text":"…"},{"title":"…","text":"…","chosen":true}],"decision":"What was decided, in one sentence",
 "consequences":[{"text":"…","type":"good"},{"text":"…","type":"bad"},{"text":"…","type":"neutral"}],"labels":{"context":"Context","options":"Options","decision":"Decision","consequences":"Consequences","accepted":"Accepted"}}
```
`status`: `proposed` | `accepted` | `rejected` | `superseded`. ≤ 4 options, ≤ 6 consequences. Never invent an ADR number, date or owner. `labels` translates the fixed words.

### `risks` — 5×5 matrix of probability and impact, with the mitigation of each risk (≤ 8; ≤ 6 reads best)
```json
{"type":"risks","title":"…","items":[{"title":"…","probability":4,"impact":5,"mitigation":"…","owner":"…"}],"labels":{"probability":"Probability","impact":"Impact","high":"High","medium":"Medium","low":"Low"}}
```
Both scales are integers from 1 to 5. The level is their product: high from 15, medium from 6. If the scores are your estimate, say so in the subtitle.

### `api` — one endpoint: parameters, request, response and errors
```json
{"type":"api","title":"…","subtitle":"optional","method":"POST","path":"/v1/orders","auth":"OAuth 2.0","params":[{"name":"customer_id","type":"string","required":true,"desc":"…"}],
 "request":{"code":["{","  \"customer_id\": \"C-81\"","}"]},"response":{"status":"201 Created","code":["{ \"id\": \"P-1\" }"]},"errors":[{"status":"400","text":"…"}],"labels":{"params":"Parameters","required":"Required.","request":"Request","response":"Response","errors":"Errors"}}
```
≤ 6 parameters, ≤ 5 errors, ≤ 9 between both, and ≈ 16 lines of code in total. Never put real keys, tokens or customer data in the examples.

### `layers` — a platform by layers (2–6, top to bottom) with the pieces of each one
```json
{"type":"layers","title":"…","subtitle":"optional","layers":[{"title":"Channels","text":"optional","items":["Web",{"title":"App","icon":"ph-device-mobile","highlight":true}]}],"across":["Security",{"title":"Observability","icon":"ph-pulse"}]}
```
≤ 6 pieces per layer. `across` (≤ 3): what affects every layer, drawn as vertical columns.

### `tech-radar` — technologies in rings: adopt, trial, assess, hold (3–16)
```json
{"type":"tech-radar","title":"…","subtitle":"optional","quadrants":["Languages","Platforms","Tools","Practices"],"items":[{"name":"Kubernetes","ring":"adopt","quadrant":2,"moved":"in","text":"optional reason"}],
 "labels":{"adopt":"Adopt","trial":"Trial","assess":"Assess","hold":"Hold","new":"New","in":"Moved in","out":"Moved out"}}
```
`ring`: `adopt` | `trial` | `assess` | `hold`. `quadrants` is optional: exactly 4 names, clockwise from the top right; then every item needs its `quadrant` (1–4). `moved` (optional): `new` | `in` | `out`. `text` shows with ≤ 9 items. The classification is a decision of the team: take it from the source.

### `slo` — service level objectives and the error budget left (≤ 7; ≤ 5 reads best)
```json
{"type":"slo","title":"…","subtitle":"Last 30 days","items":[{"name":"Orders API","desc":"Availability","target":"99.9%","value":"99.95%"},{"name":"Alerts","desc":"Mean delay","target":"< 5 min","value":"2 min","status":"ok"}],"caption":"optional source",
 "labels":{"name":"Service","target":"Target","value":"Actual","budget":"Error budget left","ok":"Met","risk":"At risk","breached":"Missed"}}
```
With two percentages the budget left and the status are worked out (99.9% and 99.95% → 50% left; under 25% is at risk; below zero, missed). For other measures give `status` (`ok` | `risk` | `breached`) and, if known, `budget` (% left).

### `incident` — analysis of an outage: timeline, impact, cause and actions
```json
{"type":"incident","title":"…","subtitle":"optional","severity":"High severity","date":"…","duration":"47 min","timeline":[{"time":"10:02","text":"…","type":"start"},{"time":"10:09","text":"…","type":"detect"},{"time":"10:21","text":"…","type":"action"},{"time":"10:49","text":"…","type":"end"}],
 "impact":"Who was affected and how much","cause":"Why it happened","actions":[{"text":"What will change","owner":"Team","date":"…"}],"labels":{"timeline":"What happened","impact":"Impact","cause":"Cause","actions":"So it does not happen again"}}
```
2–8 moments (≤ 6 reads best), ≤ 5 actions. Name teams, not people to blame. Never invent times, causes or figures: if the cause is unknown, say it is under investigation.

## People, images and media

### `team` — ≤ 4 members
```json
{"type":"team","title":"…","subtitle":"…","members":[{"name":"…","role":"…","image":"https://…","desc":"…"}]}
```
`name`, `role` and `image` are required for each member.

### `image-text` — image beside text
```json
{"type":"image-text","title":"…","subtitle":"…","image":"https://…","text":"Paragraph one.\n\nParagraph two.","layout":"left-image | right-image"}
```

### `gallery` — 2–4 images with captions
```json
{"type":"gallery","title":"…","subtitle":"…","images":[{"image":"https://…","title":"…","caption":"…"}]}
```

### `image-cards` — 2–4 cards with a top image
```json
{"type":"image-cards","title":"…","subtitle":"…","cards":[{"image":"https://…","tag":"Label","title":"…","text":"…"}]}
```

### `compare` — before/after image slider (draggable)
```json
{"type":"compare","title":"…","subtitle":"…","before":"https://…","after":"https://…","beforeLabel":"Before","afterLabel":"After"}
```

### `video` — YouTube, Vimeo or MP4 (empty `src` shows a poster with a play button)
```json
{"type":"video","title":"…","subtitle":"…","src":"https://www.youtube.com/watch?v=…","poster":"https://…","caption":"optional"}
```

### `embed` — a local HTML page (another HTML presentation, a demo, a widget) in a sandboxed frame
```json
{"type":"embed","title":"…","subtitle":"…","src":"embeds/<folder>/index.html","full":false,"poster":"https://… or assets/…","caption":"optional"}
```
Copy the page (with its assets) into `embeds/<folder>/`; `src` must be a local `.html` under `embeds/` (no URLs, no `..`; a `#hash` such as `#/3` is kept). `full: true` fills the whole slide (no header, caption or footer). The page runs in a sandboxed iframe without same-origin access: its scripts, links, forms and CDN assets work, but `fetch()` to this server, cookies and `localStorage` do not. Clicking inside gives it the keyboard; moving the pointer out returns ←/→ to the deck. Overview, PDF and untrusted (safe-mode) decks show `poster` (or a placeholder) instead. Prefer converting the content to native slide types when it will be edited or reused. Use `embed` only for a page that already exists in `embeds/` (or that you add there): never invent a path.

### `logos` — partner/customer grid (≤ 8); items are names or objects
```json
{"type":"logos","title":"…","subtitle":"…","items":[{"name":"Acme","icon":"ph-flask"},{"name":"Globex","image":"https://… logo"}]}
```
Use text names or generic icons; never fabricate real third-party logos.

### `code` — code window with syntax highlighting (≤ 14 lines)
```json
{"type":"code","title":"…","subtitle":"…","file":"app.py","code":"line 1\nline 2","highlight":[2],"caption":"optional"}
```
`highlight` holds 1-based line numbers.
`steps` (optional, ≤ 8, one click each): `[{"lines":"1-3, 5","text":"What these lines do"}]` highlights those lines and dims the rest. The PDF shows the whole code with the numbered texts. Use it instead of `highlight` to walk through code.

## Reading slides (decks that are read, not presented)

### `article` — long text in 1–3 columns (up to ≈ 260 words; ≈ 190 with an image, ≈ 150 in one column; more if it has few subheadings)
```json
{"type":"article","title":"…","subtitle":"…","text":"First paragraph.\n\n## Subheading\n\nSecond paragraph.\n\n- List item\n- List item\n\n> Pull quote","columns":2,"image":"https://… (optional side image)","caption":"optional image caption","source":"optional source line","part":"1/3"}
```
`text` is one string. A blank line starts a paragraph; at the start of a line, `## ` is a subheading, `- ` a list item and `> ` a pull quote. Omit `columns` (1, 2 or 3; at most 2 with an image) to choose by length. Longer text: continue in more `article` slides with the same `title` and `part` `"1/3"`, `"2/3"`…, cut between paragraphs; never shorten by cramming. In the editor, *Dividir en varios slides* does it. Use it when the deck will be read on its own (handout, report, study notes); for a talk, keep the text in `notes`.

### `glossary` — terms and definitions (2–12; two columns above 3, three above 8)
```json
{"type":"glossary","title":"…","subtitle":"…","items":[{"term":"…","desc":"Definition in one or two sentences."}]}
```

### `references` — numbered bibliography (1–10; two columns above 5)
```json
{"type":"references","title":"…","subtitle":"…","items":[{"author":"Surname, N.","year":"2024","title":"…","source":"Journal or publisher","url":"https://…"},"Plain string with the whole reference"]}
```
Only `title` is required. `url` is shown as text. List only sources that exist and that you used.

## Teaching slides

### `quiz` — question with 2–6 options; one more click reveals the answer
```json
{"type":"quiz","title":"The question?","subtitle":"…","options":[{"text":"…"},{"text":"…","correct":true}],"explanation":"Why (optional, shown with the answer)"}
```
At least one option needs `"correct": true` (several are allowed). The overview, the editor and the PDF show the answer.

### `formula` — one equation and the meaning of its symbols
```json
{"type":"formula","title":"…","subtitle":"…","formula":"x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}","text":"What it says, in one sentence (optional)","terms":[{"symbol":"v_0","text":"Initial speed","unit":"m/s"}]}
```
`formula` and `symbol` take a LaTeX subset (double every backslash in JSON): `^`, `_`, `{ }`, `\frac`, `\sqrt[n]{}`, `\text{}`, `\vec`, `\bar`, `\hat`, `\left( \right)`, Greek letters, `\cdot \times \pm \leq \geq \neq \approx \infty \to \sum \prod \int \lim \partial \nabla`, and function names such as `\sin`. No matrices or environments. Separate one-letter variables with spaces (`a b c`): three letters or more in a row are read as one word. `terms` ≤ 6.

## Technical and academic slides

### `aside` — main content + labelled side column (template-style brief)
```json
{"type":"aside","kicker":"…","title":"…","subtitle":"…","text":"Lead paragraph (optional)","numbered":false,
 "items":[{"icon":"ph-check-circle","title":"…","text":"…"}],
 "card":{"title":"LABEL","text":"Highlighted box under the list (optional)"},
 "side":[{"label":"LABEL","value":"2 min","text":"…"},{"label":"LABEL","items":["…","…"]}]}
```
Main column needs `text`, `items` (≤ 8; strings allowed; two columns above 4 when there is no `card`) or `card`. Without `side` the main column takes the full width. `side` holds ≤ 4 blocks, each with `value` (big counter), `text` and/or `items`.

### `figure` — 1–3 whole images (plans, schematics, screenshots, own photos) + numbered annotations
```json
{"type":"figure","title":"…","subtitle":"…","images":[{"image":"assets/deck/plan.jpg","caption":"…","span":2,"bg":"dark","fit":"cover"}],
 "source":"Own work · scale 1:1","points":[{"title":"…","text":"…","icon":"ph-lightning (optional; numbers otherwise)"}]}
```
Images are shown whole (`object-fit: contain`) on a white frame; `bg:"dark"` uses a panel frame for photos, `fit:"cover"` fills the frame. `span` weights the width of each image. `points` (≤ 5) form a side column. A single `"image"` + `"caption"` also works.

### `scorecard` — objectives vs results with status and evidence (≤ 10)
```json
{"type":"scorecard","title":"…","subtitle":"…","items":[{"title":"Stable flight","status":"done | partial | fail | na","evidence":"…","label":"optional custom pill"}],
 "labels":{"done":"Conseguido","partial":"Parcial","fail":"No conseguido","na":"No evaluado"}}
```
Shows a tally per status and a stacked bar; more than 5 items flow in two columns (top to bottom). Default labels are Spanish; override them with `labels`.

`table` cells also colour status words: `Conseguido`/`Achieved` (green), `Parcial`/`No evaluado`/`Pending` (amber), `No conseguido`/`Failed` (red).

## Full-screen animation

### `animation` — looping canvas animation that fills the slide
```json
{"type":"animation","kicker":"Optional","title":"Optional title","caption":"One didactic sentence.",
 "params":{"speed":1},"overlay":true,"chrome":true,"theme":"dark",
 "src":"animations/red-neuronal.js"}
```
Provide **either** `"code"` (array of JavaScript lines: only the *body* of the function) **or** `"src"` (path relative to `index.html` to a file that wraps its code in `registerAnimation(function (api) { … })`). `params` is a free object read as `api.params`. `overlay:false` hides the title card; `chrome:false` hides logo/footer/page number for a pure full-screen scene. See the `create-animation` skill for the API.

Bundled animations: `animations/_plantilla.js` (interactive particles, template), `red-neuronal.js` (params `layers`, `names`, `outputs`), `ordenacion.js` (`count`, `speed`), `llm-wiki-compilar.js`, `llm-wiki-lint.js`, `ww2-bandos.js`, `ww2-frente-oriental.js`, `ww2-dday.js`, `sol-nacimiento.js`, `sol-orbitas.js`, `sol-escala.js`, `luna-fases.js`, `guitarra-cuerda.js`, `guitarra-afinar.js`, `guitarra-tablatura.js`, `guitarra-acordes.js` (`chords`, `mode`, `bpm`), `guitarra-rasgueo.js` (`pattern`, `bpm`) — the guitar ones play synthesized sound (muted with `M`); electricity: `elec-circuito.js`, `elec-ohm.js`, `elec-serie-paralelo.js`, `elec-alterna.js`, `elec-trifasica.js`, `elec-transformador.js` (`at`); materials (Spanish labels): `mat-enlaces.js`, `mat-estados.js` (`modo`), `mat-agua.js`, `mat-celdilla.js` (`tipo`), `mat-hierro.js`, `mat-esfuerzos.js`, `mat-comportamiento.js`, `mat-traccion.js` (`vista`), `mat-curvas.js`, `mat-dureza.js` (`metodo`), `mat-charpy.js`, `mat-fatiga.js`, `mat-tecnologicos.js` (`ensayo`), `mat-equilibrio.js` (`modo`), `mat-fec.js` (`secuencia`), `mat-fundiciones.js`. See `create-animation/references/examples.md` for what each one shows.
