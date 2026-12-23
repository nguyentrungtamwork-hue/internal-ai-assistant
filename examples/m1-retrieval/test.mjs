// node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as checks from './checks.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const load = async dir => Object.fromEntries(await Promise.all(['config', 'text', 'chunk', 'store', 'search', 'evals', 'fixtures']
  .map(async n => [n, await import(pathToFileURL(join(dir, `${n}.mjs`)).href)])));

const real = await load(HERE);
for (const [name, check] of Object.entries(checks)) test(name, () => check(real));

// Planted bugs: break one thing in a copy of the code; the named check must go red.
const BUGS = [
  // permissions
  ['keyword arm ignores permissions', 'search.mjs', 'WHERE passage_fts MATCH :match AND ${PERMITTED}', "WHERE passage_fts MATCH :match AND :readable <> ''", 'permissionKeyword'],
  ['vector arm ignores permissions', 'search.mjs', 'WHERE ${PERMITTED} AND similarity', "WHERE :readable <> '' AND similarity", 'permissionVector'],
  ['the document screen opens drafts', 'store.mjs', "WHERE r.role = ? AND d.status = 'approved' ORDER BY", "WHERE r.role = ? ORDER BY", 'permissionStatus'],
  ['permissions are filtered after the best rows are taken', 'search.mjs', "    ORDER BY similarity DESC, p.document_id, p.seq LIMIT :n`)", "    AND p.id IN (SELECT id FROM passage ORDER BY cosine(vector, :vector) DESC, document_id, seq LIMIT :n)\n    ORDER BY similarity DESC, p.document_id, p.seq LIMIT :n`)", 'lowPermissionGetsResults'],
  ['permissions are read before the slow call', 'search.mjs', '    let vector = null;', '    let vector = null;\n    const early = JSON.stringify(readableDocuments(db, session));', 'permissionReadLate', ['const readable = JSON.stringify(readableDocuments(db, session));', 'const readable = early;']],
  ['permissions and search are read at different moments', 'store.mjs', "(db, fn) => tx(db, fn, 'BEGIN')", '(db, fn) => fn()', 'permissionSnapshot'],
  ['old versions stay searchable', 'search.mjs', '\n  AND p.version = d.current_version', '', 'hiddenAndOldVersions'],
  ['approving again brings hidden text back', 'store.mjs', "CASE status WHEN 'approved' THEN current_version ELSE 0 END", 'current_version', 'hiddenAndOldVersions'],
  ['approving again brings the text of a draft back', 'store.mjs', "CASE status WHEN 'approved' THEN current_version ELSE 0 END", "CASE status WHEN 'hidden' THEN 0 ELSE current_version END", 'hiddenAndOldVersions'],
  // index
  ['inactive index is searched', 'search.mjs', '\n  AND p.index_version = (SELECT active_index_version FROM setting)', '', 'indexSwitch'],
  ['the switch leaves documents on their old version', 'store.mjs', "for (const d of move) db.prepare('UPDATE document SET current_version = approved_version WHERE id = ?').run(d.id);", '', 'indexSwitchVersions'],
  ['the switch does not compare versions', 'store.mjs', "!hasPassages(db, d.id, d.current_version, to)", "!db.prepare('SELECT 1 FROM passage WHERE document_id = ? AND index_version = ?').get(d.id, to)", 'indexSwitchVersions'],
  ['the question keeps the old model after a switch', 'search.mjs', 'if (vector && activeIndex(db) !== index) {', 'if (false) {', 'questionUsesIndexModel'],
  ['malformed vectors are accepted', 'store.mjs', 'Array.isArray(v) && v.length > 0 && v.every(Number.isFinite) && v.some(x => x !== 0)', 'Boolean(v)', 'questionUsesIndexModel'],
  ['the hash leaves out the title', 'store.mjs', 'JSON.stringify([title, content])', 'content', 'ingestGuards'],
  ['the approval is not checked again before the switch', 'store.mjs', 'if (!stillApproved() || (indexVersion', 'if ((indexVersion', 'ingestGuards'],
  ['withdrawn text keeps going out', 'store.mjs', "    if (!stillApproved()) return { done: false, reason: 'changed_meanwhile' };   // stop sending withdrawn text\n", '', 'ingestGuards'],
  ['two jobs fill one index with different models', 'store.mjs', "if (dimensionsOf(db, target) !== rows[0].vector.length) return { done: false, reason: 'bad_vector' };", '', 'ingestGuards'],
  ['one reservation covers a whole document', 'store.mjs', 'if (!await reserve(text))', 'if (!rows.length && !await reserve(text))', 'ingestGuards'],
  // cutting
  ['cut tables lose their header', 'chunk.mjs', 'out.push(cur.length ? `${head}\\n${cur.join(\'\\n\')}` : head)', "out.push(cur.join('\\n'))", 'chunkTableHeader'],
  ['long sentences are not split', 'chunk.mjs', '.flatMap(s => hardSplit(s, max))', '', 'chunkLimits'],
  ['an emoji is cut in half', 'chunk.mjs', 'if (/[\\uD800-\\uDBFF]/.test(rest[cut - 1])) cut -= 1;', '', 'chunkLimits'],
  ['words are cut in half', 'chunk.mjs', "let cut = rest.lastIndexOf(' ', max);", 'let cut = 0;', 'chunkLimits'],
  ['long titles lose their end', 'chunk.mjs', 'if (out.length && !out.some(s => s.prefix.includes(title)))', 'if (false)', 'chunkLimits'],
  ['table rows are taken for headings', 'chunk.mjs', 'table[i] ? null : heading(line, lines[i + 1])', 'heading(line, lines[i + 1])', 'chunkTableHeader'],
  ['long headings lose their end', 'chunk.mjs', 'const prefixCarriesIt = own.length <= cfg.prefixMax / 2\n      && ', 'const prefixCarriesIt = ', 'chunkLimits'],
  ['the overlap has no cap', 'chunk.mjs', '> overlapMax) break;', '> max / 2) break;', 'chunkOverlap'],
  // search
  ['the letter U+0111 is not mapped', 'text.mjs', ".replace(/\\u0111/g, 'd')", '', 'vietnameseWithoutDiacritics'],
  ['stop words are matched without diacritics', 'text.mjs', 'filter(w => w && !STOP.has(w))', 'filter(w => w && !STOP.has(searchForm(w)))', 'vietnameseWithoutDiacritics'],
  ['a code nobody wrote still finds passages', 'search.mjs', 'if (wanted.codes.length && !codeExists(db, wanted.codes, readable)) {', 'if (false) {', 'exactCode'],
  ['an ordinary word before a number is taken for a code', 'text.mjs', 'if (isWord(m) && (UNIT.test(all.slice(at + m.length)) || !exists(searchForm(m)))) return m;', '', 'exactCode'],
  ['"form 33 days" in a document makes FORM-33 exist', 'text.mjs', 'UNIT.test(all.slice(at + m.length)) || ', '', 'exactCode'],
  ['a code in the question hides every other passage', 'search.mjs', 'AND similarity >= :min', 'AND similarity >= :min AND ${HAS_CODE}', 'exactCode'],
  ['a code in a document the asker cannot see counts as known', 'search.mjs', '`SELECT 1 ${FROM} WHERE ${PERMITTED} AND', "`SELECT 1 ${FROM} WHERE :readable <> '' AND", 'exactCode'],
  ['the arms cut to 20 before they look at codes', 'search.mjs', 'codes.length ? run(1, cfg.codeFirst) : []', '[]', 'codeFirst'],
  ['every passage with the code goes first', 'config.mjs', 'codeFirst: 2', 'codeFirst: 20', 'codeDoesNotCrowdOut'],
  ['the passage with the code must pass the floor', 'search.mjs', 'CASE WHEN :coded THEN has_code ELSE max(coverage(f.body, :words), coverage(f.body, :others)) >= :min END', '(has_code OR NOT :coded) AND max(coverage(f.body, :words), coverage(f.body, :others)) >= :min', 'codeNeedsNoFloor'],
  ['the code counts against passages without it', 'search.mjs', 'max(coverage(f.body, :words), coverage(f.body, :others))', 'coverage(f.body, :words)', 'codeKeepsOthers'],
  ['codes are compared after separators are gone', 'store.mjs', 'JSON.stringify(codesOf(r.text))', "JSON.stringify(codesOf(searchForm(r.text)))", 'exactCode'],
  ['passages with the code do not come first', 'search.mjs', 'const coded = all.filter(c => c.has_code).slice(0, cfg.codeFirst);', 'const coded = [];', 'codeNeedsNoFloor'],
  ['a number after an ordinary word is always a code', 'search.mjs', 'code => codeExists(db, [code], readable)', '() => true', 'codeKeepsOthers'],
  ['no relevance floor', 'config.mjs', 'minSimilarity: 0.45', 'minSimilarity: 0', 'nothingRelevant'],
  ['the floor is applied after the limit', 'search.mjs', 'CASE WHEN :coded THEN has_code ELSE max(coverage(f.body, :words), coverage(f.body, :others)) >= :min END', "(has_code OR NOT :coded) AND :words <> '' AND :others <> '' AND :min > 0", 'floorBeforeLimit', ["others: JSON.stringify(others) }));", "others: JSON.stringify(others) }).filter(r => { const t = r.text.toLowerCase(); return words.filter(w => t.includes(w)).length / words.length >= cfg.minCoverage; }));"]],
  ['a failed search looks like "nothing found"', 'search.mjs', "if (found.failed) return { status: 'search_failed', log, candidates };", '', 'oneArmDown'],
  ['half a search that finds nothing says "no results"', 'search.mjs', 'failed: degraded && !candidates.length', 'failed: !alive.length', 'oneArmDown'],
  ['a refused reservation does not stop the call', 'search.mjs', "if (!await reserve('embedding', masked)) return { refused: true };", "reserve('embedding', masked);", 'oneArmDown'],
  ['a refused reranking call does not stop the turn', 'search.mjs', "if (r.state === 'refused') return { status: 'refused' };", "if (r.state === 'refused') r.order = order;", 'rerankerGuards'],
  // reranker
  ['the reranker may add passages', 'rerank.mjs', '.filter(id => byId.has(id)).map(id => byId.get(id))', ".map(id => byId.get(id) ?? { id, document: 'salary-bands', version: 1, text: 'x' })", 'rerankerGuards'],
  ['the reranker may push the code asked for down', 'search.mjs', 'if (coded > 0)', 'if (false)', 'codeNeedsNoFloor'],
  ['the reranker gets the unmasked question', 'search.mjs', 'applyRerank({ question: found.masked,', 'applyRerank({ question,', 'rerankerGuards'],
  ['the reranker gets every candidate', 'rerank.mjs', 'candidates.slice(0, cfg.rerankMax)', 'candidates.slice(0, cfg.candidatesPerArm)', 'rerankerCaps'],
  // text leaving the server
  ['the question is sent unmasked', 'search.mjs', 'const masked = mask(question);', 'const masked = question;', 'outgoingText'],
  ['documents are sent unmasked', 'chunk.mjs', 'sanitize(mask(sanitize(s)))', 'sanitize(s)', 'documentsAreMasked'],
  ['dates are masked as phone numbers', 'text.mjs', 'date ?? ', '', 'documentsAreMasked'],
  ['documents can close their label', 'text.mjs', "\n    .replace(/[<＜﹤](?=\\s*[\\p{L}/!?])/gu, '‹')", '', 'outgoingText'],
  ['hidden characters stay', 'text.mjs', '\\p{Cf}', '', 'cleanText'],
  // evals
  ['leaks are not counted', 'evals.mjs', '[...candidates, ...top].filter(', '[].filter(', 'evalCatches'],
  ['leaks are counted in the top 20 only', 'evals.mjs', '[...candidates, ...top].filter(', '[...candidates.slice(0, 20), ...top].filter(', 'evalCatches'],
  ['a failed search counts as a right "no answer"', 'evals.mjs', "+(result.status === 'no_results')", '+!candidates.length', 'evalCatches'],
  ['the evals accept any version', 'evals.mjs', ' && p.version === e.version', '', 'evalCatches'],
];
for (const [name, file, from, to, check, second] of BUGS) {
  test(`planted bug: ${name}`, async () => {
    const dir = mkdtempSync(join(tmpdir(), 'm1-bug-'));
    try {
      cpSync(HERE, dir, { recursive: true });
      const path = join(dir, file);
      let code = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
      for (const [a, b] of [[from, to], ...(second ? [second] : [])]) {
        assert.equal(code.split(a).length, 2, 'the line to break was not found exactly once');
        code = code.replace(a, () => b);
      }
      writeFileSync(path, code);
      await assert.rejects(async () => checks[check](await load(dir)), { name: 'AssertionError' }, `${check} did not catch it`);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
}
