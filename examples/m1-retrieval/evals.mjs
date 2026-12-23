// RETRIEVAL EVALS: did search find the right passage? Measured apart from "is the answer right" (M1 principle 15).
import { CONFIG, THRESHOLDS } from './config.mjs';
import { searchDocuments } from './search.mjs';
import { searchForm } from './text.mjs';

// The key is document + version + a short anchor phrase, not a passage id: it survives re-chunking.
// The anchor must match whole words in the body; the heading path in the first line does not count.
const body = p => ` ${searchForm(p.text.slice(p.text.indexOf('\n') + 1))} `;
const hit = (passages, e) => passages.some(p => p.document === e.document && p.version === e.version
  && body(p).includes(` ${searchForm(e.anchor)} `));
const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);

export async function evaluate({ db, set, embed, arms, rerank = null, reserve = () => true, cfg = CONFIG }) {
  const candidateRecall = [], recall = [], noAnswer = [], failures = [];
  let leaks = 0, index;
  for (const q of set) {
    // One search per question: candidates and final passages come from the same run.
    const result = await searchDocuments({ db, session: { role: q.role }, question: q.question, embed, reserve, rerank, arms, cfg });
    const { candidates = [], picked: top = [], log } = result;
    if (!log || (index ??= log.index) !== log.index) throw new Error(`${q.id}: run stopped (${log ? 'the index was switched' : result.status})`);
    leaks += [...candidates, ...top].filter(p => (q.must_not_return ?? []).includes(p.document)).length;
    if (q.expect.length) {
      candidateRecall.push(mean(q.expect.map(e => +hit(candidates.slice(0, THRESHOLDS.candidateDepth), e))));
      recall.push(mean(q.expect.map(e => +hit(top, e))));
      if (recall.at(-1) < 1) failures.push(q.id);
    } else {
      noAnswer.push(+(result.status === 'no_results'));
      if (!noAnswer.at(-1)) failures.push(q.id);
    }
  }
  return { answerable: recall.length, unanswerable: noAnswer.length, candidateRecall: mean(candidateRecall), recall: mean(recall),
    noAnswer: mean(noAnswer), leaks, failures, index, cfg, reranked: Boolean(rerank) };   // store all of it with the date
}

// Where to look first when a threshold is missed.
export function diagnose(r, t = THRESHOLDS) {
  if (r.leaks > t.leaks) return 'permission leak: stop and fix the query';
  if (r.answerable < t.minAnswerable || r.unanswerable < t.minUnanswerable) return 'set too small to decide';
  if (r.candidateRecall < t.candidateRecall) return 'not found at all: fix text extraction, chunking or the two arms; a reranker cannot help';
  if (r.recall < t.recall) return 'found but ranked too low: this is the case for a reranker';
  if (r.noAnswer < t.noAnswer) return 'answers questions the documents do not cover: raise the relevance floors';
  return 'pass';
}
