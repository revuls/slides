---
name: review-presentation
description: Review and quality-check a presentation deck. Validates the JSON, audits the rendered slides (overflow, broken images, animation errors), and checks story, facts, density, accessibility and consistency, returning a prioritized findings list. Use before presenting or publishing a deck, or when asked to review, check, proofread or improve one.
---

# Review a presentation

Default stance: **report, don't rewrite**. Return findings with concrete fixes; only edit files if the user asked you to apply them.

## Pass 1 — Static validation (always)

```bash
node scripts/validate-deck.mjs data/<deck>.json        # add --json for machine-readable output
```
Errors must be fixed. Warnings are judgment calls: fix them unless there is a reason not to.

## Pass 2 — Rendered audit (when a browser is available)

1. `npm run serve` (or any static server on the repo root).
2. Open `http://localhost:8765/?src=data/<deck>.json`.
3. In the page console run:
   ```js
   await Slides.audit()      // → { ok, slides, theme, issues: [{ slide, type, severity, message }] }
   ```
   It reports render errors, content that overflowed and was auto-shrunk, content outside the safe area, images replaced by placeholders and animations that fail or do not run. Slides with `zoom` shrinking are usually too dense: shorten or split.
4. Visual spot-check (screenshots if you can): cover, the densest slide, every `animation`, every `table`/`charts`/`heatmap`/`figure`/`scorecard`/`article`/`formula`/`diagram`/`before-after`/`api`/`risks`/`scatter`/`incident`, every `links` target (click it and come back with `B`), the closing slide. Look for text over busy areas, clipped labels, low contrast, awkward empty space.
5. Press `G` (overview) to see the rhythm of the whole deck, `T` for dark mode, `C` to cycle themes. If the deck sets `meta.style`, the audit result reports it in `style`; an error at slide 0 means the style failed to load.

No browser? Say so, run Pass 1 and review the JSON by reading it; ask the user to run `await Slides.audit()` and paste the result.

## Pass 3 — Content review checklist

**Story**: clear hook, logical sections, one idea per slide, a takeaway at the end, `cover` first and `closing` last. Length fits the time (≈ 1 slide/minute).
**Density**: titles ≤ 8 words; blocks ≤ 40 words; ≤ 4–5 items per list; no wall-of-text slides, except `article` in decks meant to be read (≤ ≈ 260 words each, never auto-shrunk).
**Rhythm**: slide types vary (no three in a row); visual slides (`big-number`, `charts`, `hero`, `animation`) are spread out.
**Numbers**: units inside the strings; consistent formatting; ranges and `≈` for estimates; totals add up; chart `data` length equals `labels`.
**Facts**: every date, figure, name and causal claim is correct and sourced; dated knowledge is flagged; nothing invented. Spot-check at least five claims (the most striking ones first) and use the `research-topic` skill for doubtful ones.
**Sensitive topics**: respectful, factual wording; no sensationalism; quotations short, attributed and translations flagged.
**Notes**: key slides have `notes` (sources, caveats, what to say).
**Images & logos**: no fabricated third-party logos; placeholders replaced or acknowledged; alt-worthy context in captions. Local images (`assets/<deck>/…`) exist and are the author's own or credited in `source`; drawings and schematics use `figure` (never a cropping type such as `image-text` or `hero`).
**Technical / academic decks**: `scorecard` statuses agree with their `evidence` and with the results slides; `aside` side columns hold ≤ 4 short blocks; claims about what works are backed by a test or capture.
**Reading and teaching slides**: the parts of a long `article` share the title and are numbered in order, with nothing lost between them; each `quiz` marks the right option and its `explanation` agrees (the PDF shows the answer); every symbol of a `formula` is explained in `terms`; `references` exist and are used in the deck.
**Diagrams**: the audit reports code that does not draw (with its line), text that ends up too small and `steps` that name something missing. Check that the direction of every arrow is right, that names match the rest of the deck, and click through the steps. Every `links` target must be the right detail, and a detail that is hidden must not hold anything the PDF needs. In `before-after`, an element that did not change must have the same id on both sides: otherwise it is marked as removed and new.
**Architecture reviews**: each `decision` has a chosen option that matches its text and lists its drawbacks too; `risks` scores are sourced or labelled as estimates and every high risk has a mitigation; `api` examples hold no real keys or customer data; `waterfall` steps add up to the total; `slo` figures and period match the source; `incident` states a cause (or that it is being investigated), blames no person and has actions with an owner; `estimate` says which prices are assumptions; every task of `responsibilities` has exactly one A; the feelings of a `user-journey` and the values of a `scatter` come from data or are labelled as a hypothesis.
**Comparisons**: `comparison` and `heatmap` cells are sourced or labelled as examples; the highlighted option follows from the criteria shown.
**Language**: consistent language and sentence case; no typos; terminology consistent.

## Pass 4 — Animation review

Purpose clear (one idea)? Loop obvious and smooth (fade at the end)? Labels ≥ 22 px and not under the title card or logo? Colors from `api.colors`? Illustrative parts disclosed? Works in dark mode and in at least two themes? Thumbnail (`api.static`) informative? No console errors.

## Pass 5 — Embedded pages (`embed`)

`src` exists under `embeds/` (the audit reports a missing page as an error) and the folder holds every asset the page uses. A `poster` is set, since the overview and PDF show it instead of the page. The page fits the frame (or `full: true` for a 16:9 deck), works after a click and returns ←/→ to the deck when the pointer leaves it. Its content meets the same fact and language checks as the rest; if it will be edited or reused, recommend rebuilding it as native slides. Remember it is disabled in safe mode (shared links, pasted or uploaded decks).

## Accessibility

Contrast: text on brand color must reach ≥ 4.5:1 (white on the theme's `--brand`); small gray text on tinted backgrounds must stay readable. Minimum visible text ≈ 20 px at 1920 wide. Motion: the engine honors `prefers-reduced-motion`; avoid flashing > 3 times per second.

## Report format

```
## Verdict: <ready | ready with fixes | needs work>
Validator: X errors, Y warnings · Audit: ok/not run · Slides: N · Animations: M

### Blockers
- Slide 7 (table): row 3 has 4 cells but 5 headers → add the missing cell.
### Major
- …
### Minor / polish
- …
### What works well
- …
```
Order findings by severity, cite the slide number and type, and give the exact fix (field and new value). Keep it short enough to act on.
