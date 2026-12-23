// Synthetic company used by the demo and the tests. Nothing here is real.
import { readFileSync } from 'node:fs';
import { addDraft, approve, ingest, openStore, withdraw } from './store.mjs';
import { searchForm } from './text.mjs';
import { BOOKING, TOY_GROUPS } from './vietnamese-samples.mjs';

const ALL = ['employee', 'warehouse', 'hr'];
export const DOCS = [
  { id: 'travel', title: 'Business trip policy', roles: ALL },
  { id: 'equipment', title: 'Equipment policy', roles: ALL },
  { id: 'leave', title: 'Leave policy', roles: ALL },
  { id: BOOKING.id, title: BOOKING.title, roles: ALL },   // a Vietnamese document
  { id: 'stock-count', title: 'Stock count procedure', roles: ['warehouse'] },
  { id: 'salary-bands', title: 'Salary bands', roles: ['hr'] },
  { id: 'bonus-draft', title: 'Bonus rules', roles: ALL, draft: true },
];
export const read = id => id === BOOKING.id ? BOOKING.content : readFileSync(new URL(`./docs/${id}.md`, import.meta.url), 'utf8');

// TOY embedding, so the sample runs offline and gives the same result every time. It only knows the word
// groups below. Replace it with a real embedding service: that is a paid call to an outside recipient. A real one
// takes (text, index) and picks the model that belongs to that index version.
const GROUPS = [
  'trip trips travel journey departure abroad flight', 'refund reimburse reimbursement reimbursed receipts receipt money expenses expense paid back',
  'hotel accommodation room lodging night', 'laptop computer notebook device devices equipment phone projector', 'borrow lend loan',
  'broken lost damage damaged stolen loss repair repaired fix', 'leave vacation holiday holidays off annual', 'sick ill doctor illness',
  'stock inventory warehouse goods count counts counting', 'salary pay wage band bands', 'carry unused remaining leftover', 'bonus',
  'approval approve approves permission', ...TOY_GROUPS,
].map(g => new Set(g.split(' ')));
export async function toyEmbed(text) {
  const v = new Array(GROUPS.length + 1).fill(0);
  for (const w of searchForm(text).split(' ')) GROUPS.forEach((g, i) => { if (g.has(w)) v[i] += 1; });
  v[GROUPS.length] = 0.5;   // keeps the length above zero
  return v.map(x => Math.sqrt(x));
}

export async function sampleStore(embed = toyEmbed) {
  const db = openStore();
  for (const d of DOCS) {
    addDraft(db, d);
    approve(db, d.id, read(d.id));
    const r = await ingest(db, { id: d.id, content: read(d.id), embed, reserve: () => true });
    if (!r.done) throw new Error(`${d.id}: ${r.reason}`);
    if (d.draft) withdraw(db, d.id);   // its passages exist: only the permission rule keeps them out
  }
  return db;
}

const at = (document, anchor) => [{ document, version: 1, anchor }];
const forbidden = role => DOCS.filter(d => d.draft || !d.roles.includes(role)).map(d => d.id);   // the whole permission matrix
// A real set needs at least 40 answerable and 10 unanswerable questions, locked, separate from the tuning set.
export const EVAL_SET = [
  { id: 'R-01', role: 'employee', question: 'How many days before a trip do I send the plan?', expect: at('travel', 'at least 3 working days') },
  { id: 'R-02', role: 'employee', question: 'What is the hotel limit in large cities?', expect: at('travel', 'Large cities | $60') },
  { id: 'R-03', role: 'employee', question: 'How soon after a journey do I claim expenses?', expect: at('travel', 'within 10 working days') },
  { id: 'R-04', role: 'employee', question: 'What is FORM-07 for?', expect: at('equipment', 'FORM-07') },
  { id: 'R-05', role: 'employee', question: 'My computer was stolen, what now?', expect: at('equipment', 'on the same day') },
  { id: 'R-06', role: 'employee', question: 'How much leftover vacation can I carry over?', expect: at('leave', '5 unused days carry over') },
  { id: 'R-07', role: 'employee', question: 'Do I need a note from the doctor?', expect: at('leave', "doctor's note") },
  { id: 'R-08', role: 'warehouse', question: 'When is the inventory counted?', expect: at('stock-count', 'last working day of the month') },
  { id: 'R-09', role: 'employee', question: BOOKING.question, expect: at(BOOKING.id, BOOKING.anchor) },
  { id: 'R-10', role: 'hr', question: 'Where does salary band B start?', expect: at('salary-bands', 'band B starts at 1,500') },
  { id: 'N-01', role: 'employee', question: 'Where does salary band B start?', expect: [] },
  { id: 'N-02', role: 'employee', question: 'When is the annual bonus paid?', expect: [] },
  { id: 'N-03', role: 'employee', question: 'What is the parking fee for visitors?', expect: [] },
  { id: 'N-04', role: 'employee', question: 'Who won the football match?', expect: [] },
].map(q => ({ ...q, must_not_return: forbidden(q.role) }));
