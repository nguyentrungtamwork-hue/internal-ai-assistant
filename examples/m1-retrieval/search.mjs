// QUERY CONSTRUCTION + RETRIEVAL: hybrid search. Two arms, one permission rule, one merged list (M1 principle 13).
import { CONFIG } from './config.mjs';
import { activeIndex, dimensionsOf, isVector, readableDocuments, snapshot } from './store.mjs';
import { applyRerank } from './rerank.mjs';
import { mask, terms } from './text.mjs';

// Both arms carry this condition INSIDE their query. Never fetch the best rows first and filter afterwards:
// someone with few permissions would lose results to documents they cannot even see.
const PERMITTED = `p.document_id IN (SELECT value FROM json_each(:readable))
  AND d.status = 'approved'
  AND p.version = d.current_version
  AND p.index_version = (SELECT active_index_version FROM setting)`;
// The passage contains a form or reference number of the question. Similar numbers look alike to a vector.
const HAS_CODE = 'shares(p.codes, :codes)';
const FROM = 'FROM passage_fts f JOIN passage p ON p.id = f.rowid JOIN document d ON d.id = p.document_id';
const COLUMNS = 'p.id, p.document_id AS document, p.version, p.seq, p.text, d.title';

// The relevance floors are inside the queries too: filtering after LIMIT would let noise push the answer out.
// Each arm runs its query twice when the question names a code: first for the few best passages with that code, then
// for everything relevant. More than a few would crowd out the answer: a document with the code in its title has it
// in every passage.
function codedFirst(codes, cfg, run) {
  const coded = codes.length ? run(1, cfg.codeFirst) : [];
  return [...coded, ...run(0, cfg.candidatesPerArm).filter(r => !coded.some(c => c.id === r.id))].slice(0, cfg.candidatesPerArm);
}

// Passages picked for their code need no floor in this arm: finding codes is what it is for.
function keywordArm(db, { codes, words, others }, readable, cfg) {
  if (!words.length) return [];
  const match = words.map(w => `"${w}"`).join(' OR ');   // quoted words only: no search operators from the user
  const query = db.prepare(`SELECT ${COLUMNS}, ${HAS_CODE} AS has_code ${FROM}
    WHERE passage_fts MATCH :match AND ${PERMITTED}
      AND CASE WHEN :coded THEN has_code ELSE max(coverage(f.body, :words), coverage(f.body, :others)) >= :min END
    ORDER BY bm25(passage_fts), p.document_id, p.seq LIMIT :n`);
  return codedFirst(codes, cfg, (coded, n) => query.all({ match, readable, coded, n, min: cfg.minCoverage,
    codes: JSON.stringify(codes), words: JSON.stringify(words), others: JSON.stringify(others) }));
}

function vectorArm(db, { codes }, vector, readable, cfg) {
  const query = db.prepare(`SELECT ${COLUMNS}, cosine(p.vector, :vector) AS similarity, ${HAS_CODE} AS has_code ${FROM}
    WHERE ${PERMITTED} AND similarity >= :min AND (has_code OR NOT :coded)
    ORDER BY similarity DESC, p.document_id, p.seq LIMIT :n`);
  return codedFirst(codes, cfg, (coded, n) => query.all({ vector: JSON.stringify(vector), readable, coded, n,
    min: cfg.minSimilarity, codes: JSON.stringify(codes) }));
}

// Does any passage the asker may read contain one of these codes?
const codeExists = (db, codes, readable) => Boolean(db.prepare(
  `SELECT 1 ${FROM} WHERE ${PERMITTED} AND ${HAS_CODE} LIMIT 1`).get({ readable, codes: JSON.stringify(codes) }));

// Reciprocal rank fusion (RRF): add up 1 / (k + rank). Ranks are comparable between arms; raw scores are not.
// The best few passages with a code of the question go first; the answer may be next door, so the others follow.
export function fuse(lists, cfg = CONFIG) {
  const byId = new Map();
  for (const list of lists) {
    list.forEach((row, i) => {
      const c = byId.get(row.id) ?? { ...row, score: 0 };
      c.score += 1 / (cfg.rrfK + i + 1);
      byId.set(row.id, c);
    });
  }
  const all = [...byId.values()].sort((a, b) => b.score - a.score
    || (a.document < b.document ? -1 : a.document > b.document ? 1 : a.seq - b.seq));
  const coded = all.filter(c => c.has_code).slice(0, cfg.codeFirst);
  return [...coded, ...all.filter(c => !coded.includes(c))];
}

// `question` is what the person typed, not an argument written by the model.
// `reserve(kind, text)` books the cost of one paid call for this turn. Refused (out of budget, switched off,
// access withdrawn) means the turn must stop, so it is reported as such and never worked around.
export async function findCandidates({ db, session, question, embed, reserve, arms = ['keyword', 'vector'], cfg = CONFIG }) {
  const masked = mask(question);
  for (let attempt = 0; ; attempt++) {
    const index = activeIndex(db);
    let vector = null;
    if (arms.includes('vector')) {
      if (!await reserve('embedding', masked)) return { refused: true };
      try { vector = await embed(masked, index); } catch { /* one arm down: keep going */ }
      if (!isVector(vector) || vector.length !== (dimensionsOf(db, index) ?? vector.length)) vector = null;
    }
    // After the slow call, one read transaction: permissions, index version and both searches see the same moment.
    const found = snapshot(db, () => {
      if (vector && activeIndex(db) !== index) {   // the index was switched: a vector of the old model is useless
        if (attempt === 0) return null;            // embed again, once
        vector = null;
      }
      const readable = JSON.stringify(readableDocuments(db, session));
      const wanted = terms(masked, code => codeExists(db, [code], readable));
      if (wanted.codes.length && !codeExists(db, wanted.codes, readable)) {   // it names a code nobody wrote: nothing to find
        return { masked, index: activeIndex(db), failed: false, degraded: arms.includes('vector') && !vector, candidates: [] };   // certain without the vector arm
      }
      const run = fn => { try { return fn(); } catch { return null; } };
      const lists = arms.map(a => (a === 'keyword' ? run(() => keywordArm(db, wanted, readable, cfg))
        : vector && run(() => vectorArm(db, wanted, vector, readable, cfg))));
      const alive = lists.filter(Boolean);
      const degraded = alive.length < arms.length, candidates = fuse(alive, cfg);
      // Half a search that finds nothing has not shown that the documents say nothing.
      return { masked, index: activeIndex(db), failed: degraded && !candidates.length, degraded, candidates };
    });
    if (found) return found;
  }
}

// `sent`: ids of passages already given to the model in this turn, so that a second call brings new ones.
// `charsLeft` and `sent` belong to the turn: run the calls of one turn one after another, never in parallel.
export async function searchDocuments({ db, session, question, passageCount = CONFIG.passagesPerCall, embed, reserve,
  rerank = null, charsLeft = CONFIG.charsPerTurn, sent = [], arms, cfg = CONFIG }) {
  if (typeof question !== 'string' || !question.trim() || !Number.isInteger(passageCount)
    || passageCount < 1 || passageCount > cfg.passagesPerCall) return { status: 'invalid_argument' };
  if (charsLeft <= 0) return { status: 'over_limit' };            // before any paid call
  const found = await findCandidates({ db, session, question, embed, reserve, arms, cfg });
  if (found.refused) return { status: 'refused' };                // the route closes the turn
  const { candidates } = found;                                   // for the evals; never sent to the model or the page
  const log = { candidates: candidates.length, degraded: found.degraded, rerank: 'off', index: found.index };   // counts only, no text
  if (found.failed) return { status: 'search_failed', log, candidates };      // could not search: not the same as "nothing found"
  let order = candidates.filter(c => !sent.includes(c.id));
  if (!order.length) return { status: candidates.length ? 'nothing_new' : 'no_results', log, candidates };   // nothing_new: all sent earlier in this turn
  if (order.every(c => c.text.length > charsLeft)) return { status: 'over_limit', log, candidates };
  if (rerank) {
    const r = await applyRerank({ question: found.masked, candidates: order, call: rerank, reserve, cfg });
    if (r.state === 'refused') return { status: 'refused' };
    order = r.order; log.rerank = r.state;
    const coded = order.findIndex(c => c.has_code);               // whatever the service says, the code asked for stays on top
    if (coded > 0) order = [order[coded], ...order.filter((_, i) => i !== coded)];
  }
  const picked = [];
  let left = charsLeft;
  for (const c of order) {
    if (picked.length === passageCount) break;
    if (c.text.length <= left) { picked.push(c); left -= c.text.length; }
  }
  return {
    status: 'ok', log, candidates, picked,
    // To the model: labelled data. Scores stay on the server.
    data: picked.map(c => `<passage document="${c.document}" version="${c.version}">\n${c.text}\n</passage>`).join('\n'),
    // To the screen: the source list, built by the server. The title is plain text: the page must escape it.
    view: [...new Map(picked.map(c => [`${c.document}@${c.version}`,
      { document: c.document, version: c.version, title: c.title, link: `/documents/${c.document}?version=${c.version}` }])).values()],
  };
}
