// node demo.mjs
import { EVAL_SET, sampleStore, toyEmbed } from './fixtures.mjs';
import { searchDocuments } from './search.mjs';
import { CONFIG, THRESHOLDS } from './config.mjs';
import { diagnose, evaluate } from './evals.mjs';

const db = await sampleStore();
for (const [role, question] of [['employee', 'My computer was stolen, what now?'], ['employee', 'Where does salary band B start?'], ['hr', 'Where does salary band B start?']]) {
  const r = await searchDocuments({ db, session: { role }, question, embed: toyEmbed, reserve: () => true, passageCount: 1 });
  console.log(`\n[${role}] ${question}\n-> ${r.status}`, r.log);
  if (r.data) console.log(r.data);
}
console.log(`
Retrieval evals on toy data. They show how to measure and say nothing about real quality: the set has 14 questions
instead of ${THRESHOLDS.minAnswerable + THRESHOLDS.minUnanswerable}, and the floor in the last row was raised on these same questions. In a real project, tune on one set and
accept on another, locked one.`);
const small = { ...THRESHOLDS, minAnswerable: 1, minUnanswerable: 1 };
const pct = x => (x === null ? '-' : `${Math.round(x * 100)}%`);
console.table(Object.fromEntries(await Promise.all([['keyword only', ['keyword']], ['vector only', ['vector']], ['both, merged', undefined],
  ['both, higher floor', undefined, { ...CONFIG, minSimilarity: 0.65 }]].map(async ([name, arms, cfg]) => {
  const r = await evaluate({ db, set: EVAL_SET, embed: toyEmbed, arms, cfg });
  return [name, { 'recall in candidates': pct(r.candidateRecall), 'recall in top 5': pct(r.recall), 'no answer': pct(r.noAnswer), leaks: r.leaks, missed: r.failures.join(' ') || '-', next: diagnose(r, small) }];
}))));
