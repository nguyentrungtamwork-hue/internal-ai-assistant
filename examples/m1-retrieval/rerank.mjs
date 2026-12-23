// RERANKING, off by default (M1 principle 14). Turn it on only when the retrieval evals show
// that the right passage is found but ranked too low.
// `call` receives { question, candidates: [{ id, text }], signal } and returns ids, best first.
// A hosted reranker is one more recipient of document text: written approval, own key, cost reservation.
export async function applyRerank({ question, candidates, call, reserve, cfg }) {
  const input = [];
  let chars = 0;
  for (const c of candidates.slice(0, cfg.rerankMax)) {
    if (chars + c.text.length > cfg.rerankCharsMax) break;
    input.push({ id: c.id, text: c.text });
    chars += c.text.length;
  }
  const byId = new Map(candidates.slice(0, input.length).map(c => [c.id, c]));
  const stop = new AbortController();
  let timer;
  try {
    if (!await reserve('rerank', question + input.map(c => c.text).join(''))) return { state: 'refused' };   // the turn stops
    const ids = await Promise.race([
      call({ question, candidates: input, signal: stop.signal }),
      new Promise((_, no) => { timer = setTimeout(() => no(new Error('timeout')), cfg.rerankTimeoutMs); }),
    ]);
    if (!Array.isArray(ids)) throw new Error('malformed');
    // It may reorder what it was given. It can never add a passage.
    const best = [...new Set(ids)].filter(id => byId.has(id)).map(id => byId.get(id));
    if (!best.length) throw new Error('no usable ids');
    return { state: 'ok', order: [...best, ...candidates.filter(c => !best.includes(c))] };
  } catch {
    return { state: 'failed', order: candidates };   // keep the merged order; never fail the turn
  } finally {
    clearTimeout(timer);
    stop.abort();
  }
}
