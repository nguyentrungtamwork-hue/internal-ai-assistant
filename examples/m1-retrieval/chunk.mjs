// INDEXING, step 1: cut one approved document into passages (chunking, M1 principle 12).
// Same text + same settings = same passages. Never crosses a section, a document or a version, never drops text.
import { CONFIG } from './config.mjs';
import { mask, sanitize } from './text.mjs';
import { VIETNAMESE } from './vietnamese.mjs';

// Markdown headings, plus the numbered parts common in policies ("Chapter II", "Section 2.", "Article 4 Annual leave").
// Order, from the top: part, chapter, section, article, as in Vietnamese legal texts; "Article 4 / Section 2" is not covered.
// "Article 4 of this policy applies." is a sentence: without punctuation, a heading is short, goes on with a capital,
// and the next line does not carry on in lower case (a sentence broken by a line end; "a) ..." starts a list).
const { part: PT, chapter: CH, section: SE, article: AR } = VIETNAMESE.headings;
const PART = new RegExp(`^(?:(part|${PT})|(chapter|${CH})|(section|${SE})|(article|${AR}))\\s+[\\dIVXLC]+(?![\\p{L}\\p{N}])(.*)$`, 'iu');
function heading(line, next = '') {
  const md = /^(#{1,6})\s+(.+)$/.exec(line);
  if (md) return { level: md[1].length, text: md[2].trim() };
  const text = line.trim(), part = PART.exec(text);
  if (part && (/^\s*([.:]|$)/.test(part[5]) || (text.length <= 120 && /^[\s–-]+\p{Lu}/u.test(part[5]) && !/[.;,]$/.test(text) && !/^\s*\p{Ll}(?![.)])/u.test(next)))) {
    return { level: 7 + [1, 2, 3, 4].findIndex(i => part[i]), text };
  }
  return null;
}

// Split a piece that is longer than the budget: at spaces if possible, otherwise by length.
function hardSplit(s, max) {
  const out = [];
  let rest = s;
  while (rest.length > max) {
    let cut = rest.lastIndexOf(' ', max);
    if (cut < max / 2) cut = max;
    if (/[\uD800-\uDBFF]/.test(rest[cut - 1])) cut -= 1;   // never cut a surrogate pair in half
    out.push(rest.slice(0, cut).trimEnd());
    rest = rest.slice(cut).trimStart();
  }
  if (rest) out.push(rest);
  return out;
}

const shorten = (s, max) => (s.length > max ? `${hardSplit(s, max - 1)[0]}…` : s);

// Title > chapter > article. Too long: drop from the front, keep the nearest heading.
function headingPath(parts, cfg) {
  let kept = parts.filter((p, i) => p !== parts[i - 1]);
  const join = () => kept.join(' > ');
  if (join().length <= cfg.prefixMax) return join();
  kept = kept.map(p => shorten(p, cfg.prefixMax / 2));
  if (join().length <= cfg.prefixMax) return join();
  while (kept.length > 1 && join().length + 4 > cfg.prefixMax) kept.shift();
  return `… > ${join()}`;
}

function sections(text, title, cfg) {
  const all = [];
  let path = [];
  let cur = { path: [], lines: [] };
  const lines = text.split('\n'), table = tableLines(lines);
  for (const [i, line] of lines.entries()) {
    const h = table[i] ? null : heading(line, lines[i + 1]);   // "Article 2 | 60" inside a table is a row, not a heading
    if (!h) { cur.lines.push(line); continue; }
    all.push(cur);
    path = [...path.filter(p => p.level < h.level), h];
    cur = { path: path.map(p => p.text), lines: [] };
  }
  all.push(cur);
  const out = [];
  all.forEach((s, i) => {
    const own = s.path.at(-1), empty = !s.lines.some(l => l.trim()), child = all[i + 1];
    if (!own) { if (!empty) out.push({ prefix: headingPath([title], cfg), lines: s.lines }); return; }
    const isParent = child?.path.length > s.path.length;
    // The heading is in the prefix of what follows it, unless it is too long, or nothing follows it (one-line articles).
    const prefixCarriesIt = own.length <= cfg.prefixMax / 2
      && (!empty || (isParent && !headingPath([title, ...child.path], cfg).startsWith('…')));
    if (prefixCarriesIt && empty) return;
    out.push(prefixCarriesIt ? { prefix: headingPath([title, ...s.path], cfg), lines: s.lines }
      : { prefix: headingPath([title, ...s.path.slice(0, empty ? -1 : undefined)], cfg), lines: [own, '', ...s.lines] });
  });
  // No path had room for the whole document title: it gets a passage of its own.
  if (out.length && !out.some(s => s.prefix.includes(title))) out.unshift({ prefix: headingPath([title], cfg), lines: [title] });
  return out;
}

function packText(lines, max, overlapMax) {
  const units = lines.flatMap(l => l.split(/(?<=[.!?…;:])\s+/).filter(Boolean)
    .flatMap(s => hardSplit(s, max)).map((s, i) => ({ s, sep: i ? ' ' : '\n' })));
  const text = a => a.map((u, i) => (i ? u.sep : '') + u.s).join('');
  const out = [];
  let cur = [];
  for (const u of units) {
    if (cur.length && text([...cur, u]).length > max) {
      out.push(text(cur));
      const keep = [];
      for (const t of [...cur].reverse()) {
        if (text([t, ...keep]).length > overlapMax) break;
        keep.unshift(t);
      }
      cur = keep.length && text([...keep, u]).length <= max ? keep : [];
    }
    cur.push(u);
  }
  if (cur.length) out.push(text(cur));
  return out;
}

const RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;   // the |---|---| line under a table header

// Every piece of a cut table repeats the header rows, so a number never loses its column name.
function packTable(rows, max, warn) {
  const headRows = rows.length > 1 && RULE.test(rows[1]) ? 2 : 1;
  const head = rows.slice(0, headRows).join('\n');
  const room = max - head.length - 1;
  if (room < 80) {   // header too wide to repeat: keep every word, and tell the ingestion log
    warn('wide_table');
    return packText(rows.filter(r => !RULE.test(r)), max, 0);
  }
  const out = [];
  let cur = [];
  for (const r of rows.slice(headRows).flatMap(x => hardSplit(x, room))) {
    if (cur.length && [...cur, r].join('\n').length > room) { out.push(`${head}\n${cur.join('\n')}`); cur = []; }
    cur.push(r);
  }
  if (cur.length || !out.length) out.push(cur.length ? `${head}\n${cur.join('\n')}` : head);
  return out;
}

// Which lines belong to a table: from a line that starts with "|", or that has a |---| line under it, as long as "|" goes on.
function tableLines(lines) {
  const t = lines.map(l => l.trim()), out = [];
  t.forEach((l, i) => {
    out[i] = l.includes('|') && (Boolean(out[i - 1]) || l.startsWith('|') || ((t[i + 1] ?? '').includes('|') && RULE.test(t[i + 1])));
  });
  return out;
}

export function chunk(content, title, cfg = CONFIG, warn = () => {}) {
  if (cfg.passageMax < cfg.prefixMax + 100) throw new Error('passageMax leaves no room for text');
  const out = [];
  const clean = s => sanitize(mask(sanitize(s)));   // cleaned first, so hidden characters cannot break up an identifier
  for (const { prefix, lines: raw } of sections(clean(content), clean(title), cfg)) {
    const max = cfg.passageMax - prefix.length - 1;
    const lines = raw.map(l => l.trim()), table = tableLines(lines);
    const blocks = [];
    lines.forEach((line, i) => {
      const last = blocks.at(-1);
      const kind = line ? (table[i] ? 'table' : 'text') : null;
      if (kind && last?.kind === kind) last.lines.push(line);
      else if (kind) blocks.push({ kind, lines: [line] });
      else if (last?.kind === 'table') blocks.push({ kind: null, lines: [] });   // a blank line ends a table
    });
    for (const b of blocks.filter(x => x.kind)) {
      const parts = b.kind === 'table' ? packTable(b.lines, max, warn) : packText(b.lines, max, cfg.overlapMax);
      for (const p of parts) out.push(sanitize(`${prefix}\n${p}`));   // once more: a tag must not form across the join
    }
  }
  return out;
}
