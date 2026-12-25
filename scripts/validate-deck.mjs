#!/usr/bin/env node
/**
 * validate-deck.mjs — static validator for presentation decks (no dependencies, Node >= 18).
 *
 *   node scripts/validate-deck.mjs                 # validates every data/*.json
 *   node scripts/validate-deck.mjs data/x.json     # validates specific files
 *   node scripts/validate-deck.mjs --json          # machine-readable output
 *   node scripts/validate-deck.mjs --strict        # warnings also fail (exit 1)
 *
 * Errors  = the deck will not render correctly (unknown type, missing required field, broken animation code…)
 * Warnings = likely quality problems (too many items, long titles, missing speaker notes…)
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { STYLE_ID, listStyles, loadStyle } from './load-style.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const THEMES = ['classic', 'marino', 'ocean', 'esmeralda', 'violeta', 'carmin', 'masilla'];
const MODES = ['light', 'dark', 'orange'];
const TRANSITIONS = ['slide', 'fade', 'zoom'];
const COLORS = ['orange', 'navy', 'blue', 'amber', 'sky', 'gray'];
const CHARTS = ['bar', 'hbar', 'horizontalBar', 'line', 'area', 'radar', 'doughnut', 'pie'];

const isStr = v => typeof v === 'string' && v.trim() !== '';
const isArr = Array.isArray;
const words = v => String(v ?? '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const isUrl = v => /^https?:\/\//i.test(v);
const isLocal = v => !/^[a-z]+:|^\/\//i.test(v) && existsSync(resolve(ROOT, v));   // image file in the repo, relative to index.html

/* Per-type rules.
   req: required string fields · any: at least one of these · arr: { field: [min, max, itemRule] }  (aliases separated by "|") */
const MERMAID_KINDS = /^(flowchart|graph|swimlane|sequenceDiagram|classDiagram|stateDiagram|erDiagram|C4|c4|architecture|block|gitGraph|gantt|journey|timeline|mindmap|pie|quadrantChart|requirement|sankey|xychart|packet|kanban|radar|treemap|treeView|zenuml|venn|usecase|eventmodeling|ishikawa|wardley|cynefin|agentflow|railroad)/;
const R = {
  cover: { req: ['title'] },
  hero: { req: ['title', 'image'], url: ['image'] },
  features: { req: ['title'], arr: { cards: [1, 4, { req: ['title', 'text'], enums: { style: ['orange', 'navy'] } }] } },
  'number-grid': { req: ['title'], arr: { metrics: [1, 4, { req: ['value', 'label'], digits: ['value'] }] } },
  'split-text': { req: ['title'], arr: { columns: [2, 3, { req: ['title', 'text'] }] } },
  quote: { req: ['text', 'author'] },
  'image-text': { req: ['title', 'image', 'text'], url: ['image'], enums: { layout: ['left-image', 'right-image'] } },
  timeline: { req: ['title'], arr: { steps: [2, 6, { req: ['title'] }] } },
  team: { req: ['title'], arr: { members: [1, 4, { req: ['name', 'role', 'image'], url: ['image'] }] } },
  icons: { req: ['title'], arr: { icons: [1, 8, { req: ['icon', 'title'], enums: { color: ['orange', 'navy', 'blue'] } }] } },
  table: { req: ['title'], custom: 'table' },
  charts: { req: ['title'], custom: 'charts' },
  section: { req: ['title'] },
  agenda: { arr: { items: [1, 7, { str: true, req: ['title'] }] } },
  'big-number': { req: ['value', 'label'], digits: ['value'] },
  bullets: { req: ['title'], arr: { items: [1, 8, { str: true }] } },
  versus: { req: ['title'], custom: 'versus' },
  process: { req: ['title'], arr: { steps: [2, 5, { req: ['title'] }] } },
  bars: { req: ['title'], arr: { items: [1, 6, { req: ['label'], num: ['value'] }] } },
  matrix: { req: ['title'], arr: { quadrants: [1, 4, { req: ['title'], enums: { tone: ['orange', 'navy', 'blue'] } }] } },
  gallery: { req: ['title'], arr: { images: [2, 4, { req: ['image'], url: ['image'] }] } },
  code: { req: ['title', 'code'], custom: 'code' },
  closing: {},
  statement: { any: ['text', 'title'] },
  gauges: { req: ['title'], arr: { 'items|metrics': [1, 4, { req: ['value', 'label'], digits: ['value'] }] } },
  funnel: { req: ['title'], arr: { 'stages|items': [2, 6, { req: ['label', 'value'], digits: ['value'] }] } },
  pyramid: { req: ['title'], arr: { 'levels|items': [2, 5, { req: ['title'] }] } },
  cycle: { req: ['title'], arr: { steps: [3, 6, { req: ['title'] }] } },
  venn: { req: ['title'], arr: { 'sets|items': [2, 3, { req: ['title'] }] } },
  org: { req: ['title'], custom: 'org' },
  gantt: { req: ['title'], custom: 'gantt' },
  plans: { req: ['title'], arr: { 'plans|items': [2, 4, { req: ['name', 'price'] }] } },
  checklist: { req: ['title'], arr: { items: [1, 8, { any: ['text', 'title'], enums: { status: ['done', 'progress', 'todo'] } }] } },
  testimonials: { req: ['title'], arr: { 'items|quotes': [1, 3, { req: ['text', 'author'] }] } },
  faq: { req: ['title'], arr: { items: [1, 6, { req: ['q', 'a'] }] } },
  compare: { req: ['title', 'before', 'after'], url: ['before', 'after'] },
  'image-cards': { req: ['title'], arr: { 'cards|items': [2, 4, { req: ['image', 'title'], url: ['image'] }] } },
  video: { req: ['title'], custom: 'video' },
  embed: { req: ['src'], custom: 'embed' },
  diagram: { enums: { stepMode: ['reveal', 'focus'] }, custom: 'diagram' },
  'before-after': { req: ['title'], enums: { layout: ['columns', 'rows'] }, custom: 'before-after' },
  decision: { req: ['title', 'decision'], enums: { status: ['proposed', 'accepted', 'rejected', 'superseded'] }, custom: 'decision' },
  risks: { req: ['title'], arr: { items: [1, 8, { req: ['title'] }] }, custom: 'risks' },
  api: { req: ['title', 'path'], enums: { method: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'WS', 'RPC'] }, custom: 'api' },
  layers: { req: ['title'], arr: { layers: [2, 6, { req: ['title'] }] }, custom: 'layers' },
  'tech-radar': { req: ['title'], arr: { items: [3, 16, { req: ['name', 'ring'], enums: { ring: ['adopt', 'trial', 'assess', 'hold'], moved: ['new', 'in', 'out'] } }] }, custom: 'tech-radar' },
  slo: { req: ['title'], arr: { items: [1, 7, { req: ['name', 'target', 'value'], enums: { status: ['ok', 'risk', 'breached'] } }] }, custom: 'slo' },
  incident: { req: ['title'], arr: { timeline: [2, 8, { req: ['time', 'text'], enums: { type: ['start', 'detect', 'action', 'end'] } }] }, custom: 'incident' },
  estimate: { req: ['title'], arr: { items: [1, 8, { req: ['label'] }] }, custom: 'estimate' },
  responsibilities: { req: ['title'], custom: 'responsibilities' },
  'user-journey': { req: ['title'], arr: { steps: [2, 6, { req: ['title'] }] }, custom: 'user-journey' },
  scatter: { req: ['title'], arr: { items: [2, 14, { req: ['label'] }] }, custom: 'scatter' },
  waterfall: { req: ['title'], arr: { items: [3, 10, { req: ['label'] }] }, custom: 'waterfall' },
  logos: { req: ['title'], arr: { 'items|logos': [1, 8, { str: true }] } },
  animation: { custom: 'animation' },
  aside: { req: ['title'], custom: 'aside' },
  figure: { req: ['title'], custom: 'figure' },
  scorecard: { req: ['title'], arr: { items: [1, 10, { req: ['title'], enums: { status: ['done', 'partial', 'fail', 'na'] } }] } },
  wordcloud: { req: ['title'], arr: { words: [3, 40, { str: true, req: ['text'], enums: { color: ['orange', 'navy', 'blue', 'gray'] } }] }, custom: 'wordcloud' },
  // Reading slides. long: the general limit of the "text" field does not apply (see custom.article)
  article: { req: ['title', 'text'], url: ['image'], long: true, custom: 'article' },
  glossary: { req: ['title'], arr: { items: [2, 12, { req: ['term', 'desc'] }] } },
  references: { req: ['title'], arr: { items: [1, 10, { str: true, req: ['title'] }] } },
  quiz: { req: ['title'], arr: { options: [2, 6, { req: ['text'] }] }, custom: 'quiz' },
  formula: { req: ['title', 'formula'], custom: 'formula' },
  mindmap: { req: ['title', 'center'], arr: { branches: [2, 6, { req: ['title'] }] }, custom: 'mindmap' },
  comparison: { req: ['title'], custom: 'comparison' },
  roadmap: { req: ['title'], arr: { columns: [2, 4, { req: ['title'], arr: { items: [1, 5, { str: true, req: ['title'] }] } }] } },
  heatmap: { req: ['title'], custom: 'heatmap' }
};
export const KNOWN_TYPES = Object.keys(R);
export const RULES = R;

export function validateDeck(deck, file) {
  const out = [];
  const E = (slide, msg) => out.push({ severity: 'error', slide, message: msg });
  const W = (slide, msg) => out.push({ severity: 'warning', slide, message: msg });

  if (!deck || typeof deck !== 'object') { E(0, 'Deck must be a JSON object'); return out; }
  const meta = deck.meta ?? {};
  if (!isArr(deck.slides) || !deck.slides.length) { E(0, '"slides" must be a non-empty array'); return out; }
  // meta.style: the style file may add palettes and slide types (or replace the rules of a built-in type)
  let style = null;
  if (meta.style != null && meta.style !== 'default') {
    if (!STYLE_ID.test(String(meta.style))) E(0, `meta.style "${meta.style}" is not a valid style id (lowercase letters, digits and dashes)`);
    else {
      const r = loadStyle(meta.style);
      if (r.error) E(0, `meta.style "${meta.style}": ${r.error}. Available: default, ${listStyles().join(', ')}`);
      else style = r.def;
    }
  }
  const rules = { ...R };
  Object.entries(style?.types ?? {}).forEach(([k, t]) => { if (t.rules || !rules[k]) rules[k] = t.rules ?? {}; });
  const themes = [...THEMES, ...Object.keys(style?.themes ?? {})];
  if (meta.theme && !themes.includes(meta.theme)) E(0, `meta.theme "${meta.theme}" is not one of: ${themes.join(', ')}`);
  if (meta.mode && !['light', 'dark'].includes(meta.mode)) E(0, `meta.mode "${meta.mode}" must be "light" or "dark"`);
  if (meta.stagger != null && typeof meta.stagger !== 'boolean') E(0, 'meta.stagger must be true or false (false: the content of every slide appears at once)');
  if (meta.transition && !TRANSITIONS.includes(meta.transition)) E(0, `meta.transition "${meta.transition}" is not one of: ${TRANSITIONS.join(', ')}`);
  if (!meta.title) W(0, 'meta.title is missing (used in the footer and the browser tab)');

  const slides = deck.slides, n = slides.length;
  const types = slides.map(s => s?.type);
  if (types[0] !== 'cover') W(1, 'The first slide is usually a "cover"');
  if (types[n - 1] !== 'closing') W(n, 'The last slide is usually a "closing"');
  if (n > 40) W(0, `Deck has ${n} slides; consider splitting it`);
  const anims = types.filter(t => t === 'animation').length;
  if (anims > 4) W(0, `${anims} animation slides: use animations sparingly (1–3 per deck)`);

  const ids = new Map();                                 // slide.id: what the links of a diagram point to
  slides.forEach((s, k) => { if (s?.id == null) return; const id = String(s.id); if (!id.trim()) return E(k + 1, '"id" is empty'); if (ids.has(id)) E(k + 1, `"id" "${id}" is already used by slide ${ids.get(id)}`); else ids.set(id, k + 1); });
  slides.forEach((s, idx) => {
    const i = idx + 1;
    if (!s || typeof s !== 'object') return E(i, 'Slide must be an object');
    const T = rules[s.type];
    if (!T) return E(i, `Unknown slide type "${s.type}". Known types: ${Object.keys(rules).join(', ')}`);
    if (s.theme && !MODES.includes(s.theme)) E(i, `theme "${s.theme}" must be one of: ${MODES.join(', ')}`);
    if (s.type !== 'animation' && s.type !== 'section' && s.type !== 'cover' && s.type !== 'closing' && !s.notes) { /* notes optional */ }
    if (s.hidden != null && typeof s.hidden !== 'boolean') E(i, '"hidden" must be true or false (true: the slide is skipped when presenting and exporting)');
    if (s.stagger != null && typeof s.stagger !== 'boolean') E(i, '"stagger" must be true or false (false: all the content appears at once)');
    if (Number.isInteger(s.build)) { if (s.build < 1) E(i, '"build" as a number is how many elements appear per click: use 1 or more'); }
    else if (s.build != null && s.build !== false && s.build !== true) {
      const okIdx = k => Number.isInteger(k) && k >= 0;
      if (!Array.isArray(s.build) || !s.build.every(x => okIdx(x) || (Array.isArray(x) && x.length && x.every(okIdx))))
        E(i, '"build" must be true, a number of elements per click (e.g. 2) or an array of element indexes (an inner array appears in one click), e.g. [0, [1, 2], 3]');
      else if (s.build.length > 12) W(i, `"build" has ${s.build.length} clicks: consider splitting the slide`);
    } else if (s.build === true && s.type === 'animation') W(i, '"build" on an animation slide only affects its text box');
    if (idx > 0 && types[idx - 1] === s.type && s.type !== 'section' && s.type !== 'diagram' && !(s.type === 'article' && s.part)) W(i, `Same slide type "${s.type}" twice in a row: vary the rhythm`);
    if (s.title && words(s.title) > 10) W(i, `Title has ${words(s.title)} words (aim for ≤ 8)`);
    if (s.subtitle && words(s.subtitle) > 28) W(i, `Subtitle has ${words(s.subtitle)} words (aim for ≤ 20)`);

    checkRule(s, T, i, E, W);
    if (T.custom) custom[T.custom](s, i, E, W);
    if (s.type === 'diagram' && isArr(s.links)) s.links.forEach((k, j) => { if (isStr(k?.to) || typeof k?.to === 'number') { const t = ids.get(String(k.to)); if (!t) E(i, `links[${j}].to: no slide has the "id" "${k.to}"`); else if (t === i) W(i, `links[${j}] points to its own slide`); } });
  });
  return out;
}

function checkRule(obj, rule, slide, E, W, path = '') {
  const label = f => (path ? `${path}.` : '') + f;
  (rule.req ?? []).forEach(f => { if (!isStr(obj[f]) && typeof obj[f] !== 'number') E(slide, `Missing required field "${label(f)}"`); });
  if (rule.any && !rule.any.some(f => isStr(obj[f]))) E(slide, `One of ${rule.any.map(label).join(' / ')} is required`);
  (rule.url ?? []).forEach(f => { if (isStr(obj[f]) && !isUrl(obj[f]) && !isLocal(obj[f])) W(slide, `"${label(f)}" should be an absolute http(s) URL or an existing file relative to index.html`); });
  Object.entries(rule.enums ?? {}).forEach(([f, vals]) => { if (obj[f] != null && !vals.includes(obj[f])) E(slide, `"${label(f)}" must be one of: ${vals.join(', ')} (got "${obj[f]}")`); });
  (rule.digits ?? []).forEach(f => { if (isStr(obj[f]) && !/\d/.test(obj[f])) W(slide, `"${label(f)}" ("${obj[f]}") has no digit: it will not animate as a counter`); });
  (rule.num ?? []).forEach(f => { if (obj[f] == null || isNaN(parseFloat(String(obj[f]).replace(',', '.')))) E(slide, `"${label(f)}" must be a number`); });
  Object.entries(rule.arr ?? {}).forEach(([names, [min, max, item]]) => {
    const key = names.split('|').find(k => isArr(obj[k]));
    if (!key) return E(slide, `Missing array "${names.split('|')[0]}"${names.includes('|') ? ` (or ${names.split('|').slice(1).join('/')})` : ''}`);
    const arr = obj[key];
    if (arr.length < min) E(slide, `"${key}" needs at least ${min} item(s) (has ${arr.length})`);
    if (arr.length > max) W(slide, `"${key}" has ${arr.length} items; the layout supports up to ${max} (extra items are cut or shrink the slide)`);
    arr.forEach((it, k) => {
      if (typeof it === 'string') { if (!item.str) E(slide, `"${key}[${k}]" must be an object`); return; }
      if (!it || typeof it !== 'object') return E(slide, `"${key}[${k}]" must be an object`);
      checkRule(it, item, slide, E, W, `${key}[${k}]`);
      ['text', 'desc'].forEach(f => { if (words(it[f]) > 55) W(slide, `"${key}[${k}].${f}" has ${words(it[f])} words (aim for ≤ 40)`); });
    });
  });
  ['text', 'subtitle'].forEach(f => { const long = f === 'text' && rule.long; if (!path && !long && words(obj[f]) > 80) W(slide, `"${f}" has ${words(obj[f])} words (aim for ≤ 60)`); });
}

const custom = {
  wordcloud(s, i, E, W) {
    if (!isArr(s.words)) return;
    s.words.forEach((w, k) => { if (w && typeof w === 'object' && w.weight != null && !(parseFloat(String(w.weight).replace(',', '.')) > 0)) E(i, `"words[${k}].weight" must be a positive number`); });
    if (s.words.length > 30) W(i, `${s.words.length} words: a cloud reads best with 12–30`);
    if (s.rotate != null && typeof s.rotate !== 'boolean') E(i, '"rotate" must be true or false');
  },
  table(s, i, E, W) {
    if (!isArr(s.headers) || s.headers.length < 2) return E(i, '"headers" must be an array with at least 2 columns');
    if (!isArr(s.rows) || !s.rows.length) return E(i, '"rows" must be a non-empty array');
    if (s.rows.length > 8) W(i, `Table has ${s.rows.length} rows (max 8 recommended)`);
    s.rows.forEach((r, k) => { if (!isArr(r) || r.length !== s.headers.length) E(i, `rows[${k}] must have ${s.headers.length} cells`); });
    if (s.highlight != null && !(Number.isInteger(s.highlight) && s.highlight >= 0 && s.highlight < s.headers.length)) E(i, '"highlight" must be a valid column index');
  },
  charts(s, i, E, W) {
    if (!isArr(s.charts) || !s.charts.length) return E(i, '"charts" must be a non-empty array');
    if (s.charts.length > 3) W(i, 'More than 3 charts do not fit');
    s.charts.forEach((c, k) => {
      if (!CHARTS.includes(c.type)) E(i, `charts[${k}].type must be one of: ${CHARTS.join(', ')}`);
      if (!isArr(c.labels) || !c.labels.length) E(i, `charts[${k}].labels is required`);
      const sets = c.datasets ?? (c.data ? [{ data: c.data }] : null);
      if (!sets) E(i, `charts[${k}] needs "datasets" or "data"`);
      else sets.forEach((d, j) => { if (!isArr(d.data) || (c.labels && d.data.length !== c.labels.length)) E(i, `charts[${k}] dataset ${j}: data length must match labels (${c.labels?.length})`); if (d.color && !COLORS.includes(d.color) && !/^#/.test(d.color)) W(i, `charts[${k}] color "${d.color}" is not a known keyword (${COLORS.join(', ')})`); });
    });
  },
  versus(s, i, E, W) {
    const [l, r] = s.left ? [s.left, s.right] : (s.columns ?? []);
    [['left', l], ['right', r]].forEach(([n, side]) => {
      if (!side || !isStr(side.title)) return E(i, `"${n}" needs a title (use left/right or columns)`);
      if (!isArr(side.items) || side.items.length < 2) E(i, `"${n}.items" needs at least 2 items`);
      else if (side.items.length > 5) W(i, `"${n}.items" has ${side.items.length} items (3–5 recommended)`);
    });
  },
  article(s, i, E, W) {
    if (s.columns != null && ![1, 2, 3].includes(s.columns)) E(i, '"columns" must be 1, 2 or 3 (omit it to choose by length)');
    if (s.image && s.columns === 3) W(i, 'With an "image" the text has at most 2 columns');
    // Measured in the browser: every paragraph, subheading or list item costs about 10 words of room, and a subtitle about 40
    const n = words(s.text), room = s.image ? 310 : s.columns === 1 ? 250 : 440, used = String(s.text).split('\n').filter(l => l.trim()).length * 10 + (s.subtitle ? 40 : 0);
    if (n + used > room) W(i, `"text" has ${n} words (about ${Math.max(0, room - used)} fit with this structure and layout): split it into several article slides (the editor has a button), numbered with "part"`);
  },
  mindmap(s, i, E, W) {
    (isArr(s.branches) ? s.branches : []).forEach((b, k) => {
      if (b?.items != null && (!isArr(b.items) || b.items.some(x => typeof x !== 'string'))) E(i, `branches[${k}].items must be an array of strings`);
      else if ((b?.items ?? []).length > 4) W(i, `branches[${k}].items has ${b.items.length} items (max 4; the rest are cut)`);
    });
  },
  comparison(s, i, E, W) {
    custom.table(s, i, E, W);
    if (isArr(s.headers) && s.headers.length > 6) W(i, `comparison has ${s.headers.length - 1} options (max 5 recommended)`);
    if (s.highlight === 0) W(i, '"highlight" 0 is the criteria column: use 1 for the first option');
  },
  heatmap(s, i, E, W) {
    if (!isArr(s.headers) || s.headers.length < 3) return E(i, '"headers" must have the row title plus at least 2 columns');
    if (!isArr(s.rows) || s.rows.length < 2) return E(i, '"rows" needs at least 2 rows');
    if (s.headers.length > 13) W(i, `heatmap has ${s.headers.length - 1} columns (max 12; the rest are cut)`);
    if (s.rows.length > 10) W(i, `heatmap has ${s.rows.length} rows (max 10; the rest are cut)`);
    s.rows.forEach((r, k) => { if (!isArr(r) || r.length !== s.headers.length) E(i, `rows[${k}] must have ${s.headers.length} cells`); });
    if (!s.rows.some(r => isArr(r) && r.slice(1).some(v => /\d/.test(String(v))))) E(i, 'heatmap cells need numbers');
    ['min', 'max'].forEach(k => { if (s[k] != null && typeof s[k] !== 'number') E(i, `"${k}" must be a number`); });
  },
  quiz(s, i, E, W) {
    const o = isArr(s.options) ? s.options : [];
    o.forEach((k, j) => { if (k?.correct != null && typeof k.correct !== 'boolean') E(i, `options[${j}].correct must be true or false`); });
    if (!o.some(k => k?.correct === true)) E(i, 'quiz needs at least one option with "correct": true');
  },
  // Mermaid text of a diagram, checked; returns the code without comments and front matter, or null
  mermaid(o, i, E, W, at = '') {
    if (!(typeof o?.code === 'string' || (isArr(o?.code) && o.code.every(l => typeof l === 'string')))) return E(i, `"${at}code" (Mermaid text, or an array of lines) is required`), null;
    const src = (isArr(o.code) ? o.code.join('\n') : o.code).replace(/^\s*```\s*(?:mermaid)?[^\S\n]*\n/, '').replace(/^\s*---\n[\s\S]*?\n\s*---\s*\n/, '').replace(/%%[^\n]*/g, '').trim(), kind = src.split(/\s/)[0];
    if (!src) return E(i, `"${at}code" is empty`), null;
    if (/^@start/.test(kind)) return E(i, 'PlantUML is not supported: write the diagram in Mermaid'), null;
    if (!MERMAID_KINDS.test(kind)) W(i, `The diagram code starts with "${kind.slice(0, 30)}", which is not a known Mermaid diagram type`);
    if (src.split('\n').filter(l => l.trim()).length > (at ? 25 : 40)) W(i, `The diagram has more than ${at ? 25 : 40} lines: its text may be too small to read; split it`);
    return src;
  },
  'before-after'(s, i, E, W) {
    const kinds = ['before', 'after'].map(k => (s[k] && typeof s[k] === 'object' ? custom.mermaid(s[k], i, E, W, k + '.') : (E(i, `"${k}" must be an object with "code" (Mermaid)`), null))?.split(/\s/)[0]);
    if (kinds[0] && kinds[1] && kinds[0].replace('graph', 'flowchart') !== kinds[1].replace('graph', 'flowchart')) W(i, 'before and after use different kinds of diagram: what changes cannot be marked');
  },
  decision(s, i, E, W) {
    const op = s.options ?? [], ef = s.consequences ?? [];
    if (!isArr(op) || !isArr(ef)) return E(i, '"options" and "consequences" must be arrays');
    if (op.length > 4) W(i, `"options" has ${op.length} items (max 4; the rest are cut)`);
    if (ef.length > 6) W(i, `"consequences" has ${ef.length} items (max 6; the rest are cut)`);
    op.forEach((k, j) => { if (!isStr(k?.title)) E(i, `options[${j}].title is required`); });
    if (op.length && op.filter(k => k?.chosen === true).length !== 1 && s.status !== 'rejected' && s.status !== 'proposed') W(i, 'Mark the option that was chosen with "chosen": true (only one)');
    ef.forEach((k, j) => { if (!isStr(k) && !isStr(k?.text)) E(i, `consequences[${j}] needs "text"`); if (k?.type != null && !['good', 'bad', 'neutral'].includes(k.type)) E(i, `consequences[${j}].type must be one of: good, bad, neutral`); });
    if (ef.length && !ef.some(k => k?.type === 'bad')) W(i, 'No consequence is marked "bad": a decision record should also say what it costs');
  },
  risks(s, i, E, W) {
    (isArr(s.items) ? s.items : []).forEach((k, j) => {
      ['probability', 'impact'].forEach(f => { if (!(Number.isInteger(k?.[f]) && k[f] >= 1 && k[f] <= 5)) E(i, `items[${j}].${f} must be a whole number from 1 to 5`); });
      if (!isStr(k?.mitigation)) W(i, `items[${j}] has no "mitigation"`);
    });
  },
  api(s, i, E, W) {
    const text = k => k == null || typeof k.code === 'string' || (isArr(k.code) && k.code.every(l => typeof l === 'string'));
    ['request', 'response'].forEach(f => { if (!text(s[f])) E(i, `"${f}.code" must be text or an array of lines`); });
    const n = f => (s[f]?.code == null ? 0 : (isArr(s[f].code) ? s[f].code.join('\n') : String(s[f].code)).trimEnd().split('\n').length);
    if (n('request') + n('response') > 22) W(i, `request and response have ${n('request') + n('response')} lines together (aim for ≤ 22)`);
    [['params', 'name', 6], ['errors', 'status', 5]].forEach(([f, req, max]) => {
      if (s[f] == null) return; if (!isArr(s[f])) return E(i, `"${f}" must be an array`);
      if (s[f].length > max) W(i, `"${f}" has ${s[f].length} items (max ${max}; the rest are cut)`);
      s[f].forEach((k, j) => { if (!isStr(k?.[req]) && typeof k?.[req] !== 'number') E(i, `${f}[${j}].${req} is required`); });
    });
    if ((s.params?.length ?? 0) + (s.errors?.length ?? 0) > 9) W(i, 'More than 9 parameters and errors together are hard to read: split the endpoint in two slides');
    if (!s.request && !s.response && !s.params?.length) W(i, 'The endpoint shows neither "params", "request" nor "response"');
  },
  layers(s, i, E, W) {
    (isArr(s.layers) ? s.layers : []).forEach((k, j) => { if (k?.items != null && !isArr(k.items)) E(i, `layers[${j}].items must be an array`); else if (k?.items?.length > 6) W(i, `layers[${j}].items has ${k.items.length} items (max 6; the rest are cut)`); else (k?.items ?? []).forEach((t, n) => { if (!isStr(t) && !isStr(t?.title)) E(i, `layers[${j}].items[${n}] needs "title"`); }); });
    if (s.across != null && !isArr(s.across)) E(i, '"across" must be an array'); else if (s.across?.length > 3) W(i, `"across" has ${s.across.length} items (max 3; the rest are cut)`);
  },
  waterfall(s, i, E, W) {
    const num = v => { const t = String(v ?? '').trim(), m = t.match(/\d[\d.,]*/); if (!m) return null; const d = m[0].replace(/[.,]+$/, ''); const n = /^\d{1,3}([.,]\d{3})+$/.test(d) ? +d.replace(/[.,]/g, '') : parseFloat(d.replace(',', '.')); return /^[-−–]/.test(t) ? -n : n; };
    let sum = 0; const it = isArr(s.items) ? s.items : [];
    it.forEach((k, j) => {
      const v = num(k?.value);
      if (k?.total != null && typeof k.total !== 'boolean') E(i, `items[${j}].total must be true or false`);
      if (v == null && !k?.total) return E(i, `items[${j}].value must be a number, or text with one ("−12 M€")`);
      if (v == null && !j) return E(i, 'items[0].value is required: it is the starting amount');
      if (k?.total && j && v != null && Math.abs(v - sum) > Math.max(Math.abs(sum), 1) * .005) E(i, `items[${j}] ("${k.label}") says ${k.value}, but the steps before it add up to ${+sum.toFixed(2)}`);
      sum = k?.total ? v ?? sum : sum + v;
    });
    if (it.length && !it[0]?.total) W(i, 'The first item is usually the starting amount: add "total": true');
  },
  'tech-radar'(s, i, E, W) {
    const q = s.quadrants, named = isArr(q) && q.length > 0;
    if (q != null && (!isArr(q) || (q.length && q.length !== 4) || !q.every(isStr))) E(i, '"quadrants" must be an array of exactly 4 names (or leave it out)');
    (isArr(s.items) ? s.items : []).forEach((k, j) => {
      if (named && !(Number.isInteger(k?.quadrant) && k.quadrant >= 1 && k.quadrant <= 4)) E(i, `items[${j}].quadrant must be a whole number from 1 to 4 (its place in "quadrants")`);
      if (!named && k?.quadrant != null) W(i, `items[${j}].quadrant is ignored without "quadrants"`);
    });
    if (s.items?.length > 9 && s.items.some(k => k?.text)) W(i, 'With more than 9 items the "text" of each one is not shown');
  },
  slo(s, i, E, W) {
    const pct = v => { const m = String(v ?? '').replace(',', '.').match(/\d+(?:\.\d+)?/); return m && /%/.test(v) ? +m[0] : null; };
    (isArr(s.items) ? s.items : []).forEach((k, j) => {
      const t = pct(k?.target), v = pct(k?.value);
      if (t > 100 || v > 100) E(i, `items[${j}]: a percentage over 100 is not a service level`);
      if (k?.budget != null && k.budget !== '' && !/\d/.test(String(k.budget))) E(i, `items[${j}].budget must be a number: the % of error budget left`);
      const worked = t != null && v != null && t < 100 && !/[<≤]/.test(k.target), left = k?.budget != null && k.budget !== '' ? parseFloat(String(k.budget).replace(',', '.').replace('−', '-')) : worked ? (1 - (100 - v) / (100 - t)) * 100 : null;
      if (left == null && !k?.status) W(i, `items[${j}]: the error budget cannot be worked out from "${k?.target}" and "${k?.value}"; add "status" (ok, risk, breached)`);
      if (left != null && ((k?.status === 'ok' && left < 0) || (k?.status === 'breached' && left >= 0))) W(i, `items[${j}].status "${k.status}" contradicts its figures (${Math.round(left)}% of the budget left)`);
    });
  },
  incident(s, i, E, W) {
    if (s.actions != null && !isArr(s.actions)) E(i, '"actions" must be an array');
    (isArr(s.actions) ? s.actions : []).forEach((k, j) => { if (!isStr(k) && !isStr(k?.text)) E(i, `actions[${j}] needs "text"`); });
    if (s.actions?.length > 5) W(i, `"actions" has ${s.actions.length} items (max 5; the rest are cut)`);
    if (!isStr(s.cause)) W(i, 'The incident has no "cause": say it is under investigation if it is not known yet');
    if (!s.actions?.length) W(i, 'The incident has no "actions" to prevent it from happening again');
    if (words(s.impact) + words(s.cause) > 70) W(i, `impact and cause have ${words(s.impact) + words(s.cause)} words together (aim for ≤ 50)`);
  },
  estimate(s, i, E, W) {
    const bad = v => v != null && v !== '' && (typeof v === 'number' ? !Number.isFinite(v) : !/\d/.test(String(v)));
    (isArr(s.items) ? s.items : []).forEach((k, j) => {
      ['monthly', 'once'].forEach(f => { if (bad(k?.[f])) E(i, `items[${j}].${f} must be a number`); });
      if ((k?.monthly == null || k.monthly === '') && (k?.once == null || k.once === '')) E(i, `items[${j}] needs "monthly" or "once"`);
    });
  },
  responsibilities(s, i, E, W) {
    if (!isArr(s.headers) || s.headers.length < 3) return E(i, '"headers" must be an array: the task column and at least 2 roles');
    if (!isArr(s.rows) || !s.rows.length) return E(i, '"rows" must be a non-empty array');
    if (s.headers.length > 9) W(i, `${s.headers.length} columns (max 9; the rest are cut)`);
    if (s.rows.length > 9) W(i, `${s.rows.length} rows (max 9; the rest are cut)`);
    s.rows.forEach((r, j) => {
      if (!isArr(r)) return E(i, `rows[${j}] must be an array`);
      if (r.length !== s.headers.length) E(i, `rows[${j}] has ${r.length} cells but there are ${s.headers.length} headers`);
      const cells = r.slice(1).map(c => String(c ?? '').trim().toUpperCase()), odd = cells.find(c => c && !/^[RACI](\s*[\/,+ ]\s*[RACI])*$/.test(c));
      if (odd) W(i, `rows[${j}] has "${odd.slice(0, 20)}": use R, A, C, I, a combination such as R/A, or an empty text`);
      const n = l => cells.filter(c => /^[RACI\s\/,+]*$/.test(c) && c.includes(l)).length;
      if (n('A') !== 1) W(i, `rows[${j}] ("${r[0]}") has ${n('A')} roles with A: one role, and only one, should be accountable`);
      if (!n('R')) W(i, `rows[${j}] ("${r[0]}") has nobody with R (who does the work)`);
    });
  },
  'user-journey'(s, i, E, W) {
    (isArr(s.steps) ? s.steps : []).forEach((k, j) => {
      if (!(Number.isInteger(k?.feeling) && k.feeling >= 1 && k.feeling <= 5)) E(i, `steps[${j}].feeling must be a whole number from 1 (bad) to 5 (good)`);
      ['action', 'pain'].forEach(f => { if (words(k?.[f]) > 16) W(i, `steps[${j}].${f} has ${words(k[f])} words (aim for ≤ 10)`); });
    });
  },
  scatter(s, i, E, W) {
    const ok = v => (typeof v === 'number' ? Number.isFinite(v) : /\d/.test(String(v ?? '')));
    (isArr(s.items) ? s.items : []).forEach((k, j) => { ['x', 'y'].forEach(f => { if (!ok(k?.[f])) E(i, `items[${j}].${f} must be a number`); }); if (k?.size != null && k.size !== '' && !ok(k.size)) E(i, `items[${j}].size must be a number`); });
    if (!isStr(s.axes?.x) || !isStr(s.axes?.y)) W(i, 'Name both axes: "axes": { "x": "…", "y": "…" }');
    if (s.zones != null && (!isArr(s.zones) || (s.zones.length && s.zones.length !== 4))) E(i, '"zones" must be an array of exactly 4 texts (top left, top right, bottom left, bottom right)');
  },
  diagram(s, i, E, W) {
    const src = custom.mermaid(s, i, E, W); if (src == null) return;
    if (s.links != null && !isArr(s.links)) E(i, '"links" must be an array');
    (isArr(s.links) ? s.links : []).forEach((k, j) => {
      if (!isStr(k?.node) || !(isStr(k?.to) || typeof k?.to === 'number')) return E(i, `links[${j}] needs "node" (an id of the diagram) and "to" (the "id" of a slide)`);
      k.node.split(/\s*[-=.]*>+\s*/).map(x => x.trim()).filter(Boolean).forEach(x => { if (!src.includes(x)) E(i, `links[${j}].node: "${x}" is not in the diagram code`); });
    });
    if (s.steps != null && !isArr(s.steps)) E(i, '"steps" must be an array');
    if (s.steps?.length > 12) W(i, `"steps" has ${s.steps.length} items (aim for ≤ 12)`);
    (isArr(s.steps) ? s.steps : []).forEach((k, j) => {
      const ids = isArr(k?.show) ? k.show : String(k?.show ?? '').split(',');
      if (!k?.text && !ids.some(x => String(x).trim())) E(i, `steps[${j}] needs "show" (ids of the diagram) or "text"`);
      ids.flatMap(x => String(x).split(/\s*[-=.]*>+\s*/)).map(x => x.replace(/#\d+$/, '').trim()).filter(x => x && !/^\d+$/.test(x)).forEach(x => { if (!src.includes(x)) E(i, `steps[${j}].show: "${x}" is not in the diagram code`); });
    });
    if (s.steps?.length && s.build) W(i, '"build" is ignored when the diagram has "steps"');
  },
  formula(s, i, E, W) {
    const bal = v => { let d = 0; for (const c of String(v ?? '').replace(/\\[{}]/g, '')) { if (c === '{') d++; if (c === '}' && --d < 0) return false; } return d === 0; };
    if (!bal(s.formula)) E(i, '"formula" has unbalanced braces { }');
    if (/\\(begin|end|matrix|cases)\b/.test(String(s.formula))) W(i, '"formula" uses LaTeX environments (matrices, cases), which are not supported');
    if (s.terms != null && !isArr(s.terms)) return E(i, '"terms" must be an array');
    if ((s.terms ?? []).length > 6) W(i, `"terms" has ${s.terms.length} items (max 6)`);
    (s.terms ?? []).forEach((k, j) => { if (!isStr(k?.symbol) || !isStr(k?.text)) E(i, `terms[${j}] needs "symbol" and "text"`); else if (!bal(k.symbol)) E(i, `terms[${j}].symbol has unbalanced braces { }`); });
  },
  code(s, i, E, W) {
    const lines = String(s.code).split('\n').length;
    if (lines > 14) W(i, `Code has ${lines} lines (max 14 recommended)`);
    if (s.steps != null && !isArr(s.steps)) return E(i, '"steps" must be an array');
    if (s.steps?.length > 8) W(i, `"steps" has ${s.steps.length} items (aim for ≤ 8)`);
    (s.steps ?? []).forEach((k, j) => {
      const ls = (isArr(k?.lines) ? k.lines : String(k?.lines ?? '').split(',')).map(x => String(x).trim()).filter(Boolean);
      if (!ls.length && !k?.text) E(i, `steps[${j}] needs "lines" (e.g. "2-4, 7") or "text"`);
      ls.forEach(x => { const m = /^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(x); if (!m || +m[1] < 1 || +(m[2] ?? m[1]) > lines || +(m[2] ?? m[1]) < +m[1]) E(i, `steps[${j}].lines: "${x}" is not a line or range within 1–${lines}`); });
    });
    if (s.steps?.length && s.build) W(i, '"build" is ignored when the code has "steps"');
    (s.highlight ?? []).forEach(h => { if (!Number.isInteger(h) || h < 1 || h > lines) E(i, `highlight line ${h} is outside 1–${lines}`); });
  },
  org(s, i, E, W) {
    if (!s.root || !isStr(s.root.name)) return E(i, '"root.name" is required');
    const walk = (n, d) => { if (d > 3) return W(i, 'Org chart deeper than 3 levels'); const k = n.children ?? []; if (k.length > (d === 1 ? 4 : 3)) W(i, `"${n.name}" has ${k.length} children (max ${d === 1 ? 4 : 3} recommended)`); k.forEach(c => { if (!isStr(c.name)) E(i, 'Every org node needs a name'); else walk(c, d + 1); }); };
    walk(s.root, 1);
  },
  gantt(s, i, E, W) {
    if (!isArr(s.periods) || s.periods.length < 2) return E(i, '"periods" needs at least 2 entries');
    if (!isArr(s.rows) || !s.rows.length) return E(i, '"rows" must be a non-empty array');
    if (s.rows.length > 7) W(i, 'More than 7 gantt rows do not fit');
    const n = s.periods.length;
    s.rows.forEach((r, k) => {
      if (!isStr(r.label)) E(i, `rows[${k}].label is required`);
      const st = r.start ?? 0, en = r.end ?? (r.span ? st + r.span - 1 : st);
      if (!Number.isInteger(st) || st < 0 || st >= n) E(i, `rows[${k}].start must be an index 0–${n - 1}`);
      if (!Number.isInteger(en) || en < st || en >= n) E(i, `rows[${k}].end must be an index ${st}–${n - 1}`);
    });
    if (s.today != null && !(s.today >= 0 && s.today <= n)) W(i, `"today" should be between 0 and ${n}`);
  },
  aside(s, i, E, W) {
    if (!s.text && !(s.items ?? []).length && !s.card) E(i, 'aside needs "text", "items" or "card" in the main column');
    if ((s.side ?? []).length > 4) W(i, `"side" has ${s.side.length} blocks (max 4)`);
    (s.side ?? []).forEach((b, k) => { if (!b || typeof b !== 'object' || !(b.value || b.text || isArr(b.items))) E(i, `side[${k}] needs "value", "text" or "items"`); });
  },
  figure(s, i, E, W) {
    const im = s.images ?? (s.image ? [{ image: s.image }] : []);
    if (!isArr(im) || !im.length) return E(i, 'figure needs "image" or "images" (1–3)');
    if (im.length > 3) W(i, `"images" has ${im.length} items (max 3)`);
    im.forEach((k, j) => { if (!isStr(k?.image)) E(i, `images[${j}].image is required`); else if (!isUrl(k.image) && !isLocal(k.image)) W(i, `images[${j}].image "${k.image}" is neither an http(s) URL nor an existing file`); });
    if ((s.points ?? []).length > 5) W(i, `"points" has ${s.points.length} items (max 5)`);
    (s.points ?? []).forEach((p, k) => { if (!isStr(p?.title)) E(i, `points[${k}].title is required`); });
  },
  embed(s, i, E, W) {
    const u = String(s.src ?? '');
    if (!/^embeds\/(?:[\w-]+\/)*[\w-][\w.-]*\.html?(?:#[\w\/.-]*)?$/.test(u)) return E(i, `"src" must be a local page under embeds/ ending in .html (got "${u}"); URLs and ".." are not allowed`);
    if (!existsSync(resolve(ROOT, u.split('#')[0]))) E(i, `"src" "${u}" does not exist`);
    if (s.full && (s.subtitle || s.caption)) W(i, '"full": true hides the header and caption; "subtitle"/"caption" will not be shown');
    if (!s.title) W(i, 'Add a "title": it names the slide in the overview, the placeholder and screen readers');
    if (s.poster && !isUrl(s.poster) && !isLocal(s.poster)) W(i, `"poster" "${s.poster}" is neither an http(s) URL nor an existing file`);
  },
  video(s, i, E, W) { if (!s.src && !s.poster) W(i, 'Video has neither "src" nor "poster": it will show an empty placeholder'); },
  animation(s, i, E, W) {
    if (s.libs) W(i, '"libs" is not supported by this engine version (three.js support was removed)');
    if (s.params != null && (typeof s.params !== 'object' || isArr(s.params))) E(i, '"params" must be an object');
    let code = null;
    if (s.code != null) {
      if (!isArr(s.code) && typeof s.code !== 'string') return E(i, '"code" must be an array of lines (or a string)');
      if (isArr(s.code) && s.code.some(l => typeof l !== 'string')) return E(i, 'Every entry of "code" must be a string');
      code = isArr(s.code) ? s.code.join('\n') : s.code;
      try { new vm.Script(`(function(api){'use strict';\n${code}\n})`); } catch (e) { E(i, `Animation code has a syntax error: ${e.message}`); }
    } else if (s.src) {
      const p = resolve(ROOT, s.src);
      if (!existsSync(p)) E(i, `Animation file not found: ${s.src} (path is relative to index.html)`);
      else {
        code = readFileSync(p, 'utf8');
        if (!/registerAnimation\s*\(/.test(code)) E(i, `${s.src} must wrap its code in registerAnimation(function (api) { ... })`);
        try { new vm.Script(code, { filename: s.src }); } catch (e) { E(i, `${s.src} has a syntax error: ${e.message}`); }
      }
    } else E(i, 'Animation slides need "code" or "src"');
    if (code) {
      if (!/return\s*\{?\s*frame|return\s+[a-zA-Z_$][\w$]*\s*;?\s*$|return\s*\(?\s*function/m.test(code) && !/return\s*\{[^}]*frame/.test(code)) W(i, 'The animation should end with `return { frame }` (frame(dt, t) draws each frame)');
      if (/\b(fetch|XMLHttpRequest|WebSocket|eval|importScripts)\s*\(/.test(code)) W(i, 'Animation code uses network/eval APIs: avoid them (security and portability)');
      if (/\bdocument\.(cookie|location)|localStorage|sessionStorage/.test(code)) W(i, 'Animation code touches cookies/storage: avoid it');
      if (/\b(AudioContext|webkitAudioContext|new\s+Audio)\b/.test(code)) W(i, 'Animation creates its own audio: use api.sound (shared context, mute key M, stops when leaving the slide)');
      if (/#[0-9a-fA-F]{6}\b/.test(code) && !/colors/.test(code)) W(i, 'Hard-coded colors found: prefer api.colors so the animation follows the active theme');
    }
    if (!s.title && !s.caption && s.overlay !== false) { /* pure full-screen is fine */ }
  }
};

/* Style files: they must load, and everything a deck can reach through them must exist */
function validateStyle(id) {
  const out = [], E = message => out.push({ severity: 'error', slide: 0, message }), W = message => out.push({ severity: 'warning', slide: 0, message });
  if (!STYLE_ID.test(id)) E(`The file name "${id}" is not a valid style id (lowercase letters, digits and dashes)`);
  const { def, error } = loadStyle(id);
  if (error) { E(error); return out; }
  if (!isStr(def.label)) E('The style needs a "label" (shown in the style picker)');
  if (!isStr(def.description)) W('The style should have a "description" (shown to the AI in the chat prompts)');
  const themes = [...THEMES, ...Object.keys(def.themes ?? {})];
  if (def.theme && !themes.includes(def.theme)) E(`"theme" must be one of: ${themes.join(', ')} (got "${def.theme}")`);
  if (def.mode && !['light', 'dark'].includes(def.mode)) E('"mode" must be "light" or "dark"');
  Object.entries(def.themes ?? {}).forEach(([k, t]) => { ['label', 'a', 'b'].forEach(f => { if (!isStr(t[f])) E(`themes.${k}.${f} is required`); }); if (!t.vars?.['--brand'] || !t.vars?.['--ink']) E(`themes.${k}.vars needs at least --brand and --ink`); });
  Object.entries(def.types ?? {}).forEach(([k, t]) => {
    if (!R[k] && typeof t.render !== 'function') E(`types.${k} is a new slide type, so it needs a render(s, c) function`);
    if (!R[k] && !t.rules) W(`types.${k} has no "rules": the validator cannot check its fields`);
    if (t.theme && !MODES.includes(t.theme)) E(`types.${k}.theme must be one of: ${MODES.join(', ')}`);
  });
  ['header', 'chrome', 'decor'].forEach(h => { if (def[h] != null && typeof def[h] !== 'function') E(`"${h}" must be a function`); });
  const css = String(def.css ?? '');
  if (/@import/.test(css)) E('css must not use @import: list web fonts in "fonts"');
  if (css.match(/#[\w-]+/g)?.some(m => /^#[0-9a-fA-F]{3,8}$/.test(m) && !/^#f{3}(f{3})?$/i.test(m))) W('css has hard-coded colors: use theme tokens (var(--brand)…) and put palettes in "themes"');
  return out;
}

/* ---------- CLI ---------- */
function collect(args) {
  const files = [];
  const add = p => { const abs = resolve(process.cwd(), p); const st = existsSync(abs) && statSync(abs); if (!st) { console.error(`Not found: ${p}`); process.exitCode = 2; return; } if (st.isDirectory()) readdirSync(abs).filter(f => f.endsWith('.json')).sort().forEach(f => files.push(join(abs, f))); else files.push(abs); };
  (args.length ? args : [join(ROOT, 'data')]).forEach(add);
  return files;
}
function main() {
  const argv = process.argv.slice(2), flags = argv.filter(a => a.startsWith('--')), json = flags.includes('--json'), strict = flags.includes('--strict');
  const files = collect(argv.filter(a => !a.startsWith('--')));
  const report = []; let errors = 0, warnings = 0;
  for (const f of files) {
    let issues;
    try { issues = validateDeck(JSON.parse(readFileSync(f, 'utf8')), f); }
    catch (e) { issues = [{ severity: 'error', slide: 0, message: `Invalid JSON: ${e.message}` }]; }
    errors += issues.filter(x => x.severity === 'error').length; warnings += issues.filter(x => x.severity === 'warning').length;
    report.push({ file: relative(ROOT, f), issues });
  }
  if (!argv.some(a => !a.startsWith('--'))) for (const id of listStyles()) {
    const issues = validateStyle(id);
    errors += issues.filter(x => x.severity === 'error').length; warnings += issues.filter(x => x.severity === 'warning').length;
    report.push({ file: `styles/${id}.js`, issues });
  }
  if (json) console.log(JSON.stringify({ ok: errors === 0 && (!strict || warnings === 0), errors, warnings, files: report }, null, 2));
  else {
    for (const r of report) {
      const e = r.issues.filter(x => x.severity === 'error').length, w = r.issues.length - e;
      console.log(`${e ? '✗' : '✓'} ${r.file}  ${e} error(s), ${w} warning(s)`);
      r.issues.sort((a, b) => a.slide - b.slide).forEach(x => console.log(`    ${x.severity === 'error' ? 'ERROR  ' : 'warning'}  ${x.slide ? `slide ${x.slide}: ` : ''}${x.message}`));
    }
    console.log(`\n${report.length} file(s) · ${errors} error(s) · ${warnings} warning(s)`);
  }
  if (errors || (strict && warnings)) process.exitCode = 1;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
