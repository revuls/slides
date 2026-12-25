---
applyTo: "data/**/*.json"
description: Rules for presentation deck files
---
- A deck is `{ "meta": {...}, "slides": [...] }`. Every slide has a `type` from `.agents/skills/create-presentation/references/slide-types.md`.
- Titles ≤ 8 words, text blocks ≤ 40 words (except `article` and `glossary`), sentence case. Numeric values include units inside the string (`"+15%"`, `"2.4M"`).
- Open with `cover`, close with `closing`, separate blocks with `section`, vary slide types, use 1–3 `animation` slides only where motion teaches.
- Decks meant to be read keep the full text in `article` slides (≈ 260 words each; longer text in numbered parts). `data/catalogo-tipos.json` has an example of every type.
- Architecture decks: `diagram` and `before-after` take Mermaid code; `links` of a `diagram` point to the `id` of another slide (unique in the deck). `decision`, `risks`, `api`, `layers`, `tech-radar`, `slo`, `incident`, `estimate` and `responsibilities` hold only what the source says: no invented ADR numbers, scores, owners, keys or customer data.
- Images are absolute `https://` URLs (Unsplash / placehold.co) or the author's files under `assets/<deck>/`. Never invent statistics, quotes, sources or third-party logos; mark estimates with `≈`.
- After editing run `node scripts/validate-deck.mjs <file>` and fix all errors.
- Use the `create-presentation` and `review-presentation` skills.
