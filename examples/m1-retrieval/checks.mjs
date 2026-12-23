// Every check takes the modules as an argument, so test.mjs can also run it against a copy with a planted bug.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as VI from './vietnamese-samples.mjs';

const yes = () => true;
const user = role => ({ role });
const ask = (m, db, role, question, more = {}) =>
  m.search.searchDocuments({ db, session: user(role), question, embed: m.fixtures.toyEmbed, reserve: yes, ...more });
const put = async (m, db, id, content, { roles = ['employee'], title = id, embed = m.fixtures.toyEmbed, indexVersion } = {}) => {
  if (!db.prepare('SELECT 1 FROM document WHERE id = ?').get(id)) m.store.addDraft(db, { id, title, roles });
  m.store.approve(db, id, content);
  return m.store.ingest(db, { id, content, embed, reserve: yes, indexVersion });
};
const docs = r => (r.picked ?? []).map(p => p.document);
const EACH_ARM = [['keyword'], ['vector']];

// ---------- Indexing: cutting
export async function chunkLimits(m) {
  let seed = 7;
  const rnd = n => (seed = (seed * 48271) % 0x7fffffff) % n;
  for (let round = 0; round < 150; round++) {
    const words = [], lines = [];
    const text = (i, n) => Array.from({ length: n }, (_, j) => { const w = `w${i}x${j}w`; words.push(w); return w + (rnd(9) ? '' : '.'); }).join(' ');
    for (let i = 0; i < 40; i++) {
      const kind = rnd(9);
      if (kind === 0) lines.push(`${'#'.repeat(1 + rnd(3))} ${text(i, 1 + rnd(5) ** 2)}`);   // headings: short and very long
      else if (kind === 1) lines.push(`Article ${i}. ${text(i, 1 + rnd(30))}`);              // may be a one-line article
      else lines.push(kind === 2 ? '' : text(i, 1 + rnd(60)));
    }
    const cfg = { ...m.config.CONFIG, passageMax: 260 + rnd(900), prefixMax: 120, overlapMax: 80 };
    const title = text('t', 1 + rnd(24));
    const out = m.chunk.chunk(lines.join('\n'), title, cfg);
    assert.ok(out.every(p => p.length <= cfg.passageMax), 'a passage is over the limit');
    const seen = new Set(out.join(' ').match(/w\w+x\d+w/g) ?? []);
    assert.deepEqual(words.filter(w => !seen.has(w)), [], 'text was lost while cutting');
    assert.deepEqual(m.chunk.chunk(lines.join('\n'), title, cfg), out, 'same input must give the same passages');
  }
  const long = m.chunk.chunk(`# ${'😀'.repeat(200)}\n${'x'.repeat(5000)} ${'😀'.repeat(900)}`, 'T');
  assert.ok(long.every(p => p.length <= 1200 && p.isWellFormed()));
  for (const n of [100, 150, 151, 299]) assert.ok(m.chunk.chunk(`# ${'h'.repeat(150)}\nbody`, 't'.repeat(n)).some(p => p.includes('t'.repeat(n))), 'a document title was lost');
  assert.ok(!m.chunk.chunk(`a${'😀'.repeat(900)}`, 'T').join('').includes('\uFFFD'), 'an emoji was cut in half');
  assert.throws(() => m.chunk.chunk('text', 'T', { ...m.config.CONFIG, passageMax: 200 }));
  for (const n of [40, 50, 90]) {   // document titles of about 200, 250 and 450 characters
    const title = `${'long '.repeat(n)}ENDOFTITLE`;
    assert.ok(m.chunk.chunk('# One\ntext\n# Two\ntext', title).join('\n').includes('ENDOFTITLE'), 'the end of a long title was lost');
  }
}
export async function chunkSections(m) {
  const cut = (text, cfg) => m.chunk.chunk(text, 'Doc', cfg);
  assert.deepEqual(cut('# A\nalpha text.\n## A1\nbeta text.\n# B\ngamma text.\nChapter II\nARTICLE 4. Annual leave\nTwelve days.\n- one\n- two'),
    ['Doc > A\nalpha text.', 'Doc > A > A1\nbeta text.', 'Doc > B\ngamma text.', 'Doc > B > Chapter II > ARTICLE 4. Annual leave\nTwelve days.\n- one\n- two']);
  assert.deepEqual(cut(VI.HEADINGS.text), [VI.HEADINGS.passage], 'headings in the second language');
  assert.deepEqual(cut('# Pay\nArticle 7. Paid monthly.\nArticle 8. No cash.'), ['Doc > Pay\nArticle 7. Paid monthly.', 'Doc > Pay\nArticle 8. No cash.'], 'one-line articles');
  assert.deepEqual(cut('Chapter I\nSection 2. Holidays\nArticle 5 Sick leave\nThree days.\nArticle 5 of this policy applies to everyone.\nSection 3 – Bonus\nOne month.'),
    ['Doc > Chapter I > Section 2. Holidays > Article 5 Sick leave\nThree days.\nArticle 5 of this policy applies to everyone.', 'Doc > Chapter I > Section 3 – Bonus\nOne month.'], 'sections, and headings without a full stop');
  assert.deepEqual(cut('Part I\nChapter II\nArticle 3. Leave\nThree days.'), ['Doc > Part I > Chapter II > Article 3. Leave\nThree days.'], 'a part contains chapters');
  assert.equal(cut('# A\nAs required by\nArticle 5 Labor Code and the documents\nthat explain it, at most 12 days.').length, 1, 'a sentence broken by a line end became a heading');
  assert.deepEqual(cut('Article 1. Holidays\nOne day.\nArticle 2 Sick leave\na) Bring a note.\nb) Tell us first.'), ['Doc > Article 1. Holidays\nOne day.', 'Doc > Article 2 Sick leave\na) Bring a note.\nb) Tell us first.'], 'a list after a heading');
  for (const line of ['Article 5 of this policy', 'Article 5 Sample Law says as follows.', `Article 5 Of ${'long '.repeat(30)}text`]) {
    assert.equal(cut(`# A\none\n${line}\nTwo`).length, 1, `not a heading: ${line}`);
  }
  const deep = cut(['# One', '## Two', '### Three', 'text'].map(l => l.replace(/^(#+ .*)$/, `$1${' long'.repeat(20)}`)).join('\n'));
  assert.ok(deep.at(-1).startsWith('… > ') && deep.at(-1).includes('Three'), 'a long path keeps its nearest heading');
}
export async function chunkOverlap(m) {
  const cfg = { ...m.config.CONFIG, passageMax: 500 };
  const out = m.chunk.chunk(Array.from({ length: 90 }, (_, i) => `Rule number ${i} applies.`).join(' '), 'T', cfg).map(p => p.slice(2));
  const shared = out.slice(1).map((p, i) => { let n = p.length; while (n && !out[i].endsWith(p.slice(0, n))) n--; return n; });
  assert.ok(shared.every(n => n > 0 && n <= cfg.overlapMax), `overlap: ${shared}`);
}
export async function chunkTableHeader(m) {
  const cfg = { ...m.config.CONFIG, passageMax: 400 };
  const rows = Array.from({ length: 80 }, (_, i) => `| City ${i} | $${i} |`);
  const out = m.chunk.chunk(['| City | Limit |', '|---|---|', ...rows].join('\n'), 'Doc', cfg);
  assert.ok(out.length > 3);
  assert.ok(out.every(p => p.includes('| City | Limit |\n|---|---|')), 'a cut table lost its header');
  assert.deepEqual(out.flatMap(p => p.split('\n').slice(3)), rows);
  assert.equal(m.chunk.chunk('City | Limit\n--- | ---\nParis | 60', 'Doc')[0], 'Doc\nCity | Limit\n--- | ---\nParis | 60', 'tables without outer bars');
  assert.deepEqual(m.chunk.chunk('Article | Limit\n--- | ---\nSection 1. Hotel | 60\nArticle 2. Meals | 20', 'Doc'),
    ['Doc\nArticle | Limit\n--- | ---\nSection 1. Hotel | 60\nArticle 2. Meals | 20'], 'a table row was taken for a heading');
  assert.deepEqual(m.chunk.chunk('| A | B |\n|---|---|\n| 1 | 2 |\n\nUse a | b here.', 'Doc'), ['Doc\n| A | B |\n|---|---|\n| 1 | 2 |', 'Doc\nUse a | b here.'], 'a table ends at an empty line');
  assert.deepEqual(m.chunk.chunk('# Hotel | Meals\nSixty a night.', 'Doc'), ['Doc > Hotel | Meals\nSixty a night.'], 'a bar in a heading does not make a table');
  const row = m.chunk.chunk(`| City | Rule |\n|---|---|\n| Paris | ${'word '.repeat(300)}|`, 'Doc', cfg);
  assert.ok(row.length > 3 && row.every(p => p.length <= cfg.passageMax && p.includes('| City | Rule |')), 'a very long row');
  const warned = [];
  const wide = m.chunk.chunk(`| ${'wide '.repeat(80)}| b |\n|---|---|\n| 1 | 2 |`, 'Doc', cfg, w => warned.push(w));
  assert.deepEqual(warned, ['wide_table'], 'the ingestion log must name documents whose tables lost their header');
  assert.ok(wide.every(p => !/^\|[-|]+$/.test(p.split('\n').at(-1))) && wide.at(-1).includes('| 1 | 2 |'));
}
export async function cleanText(m) {
  const { sanitize } = m.text;
  const hidden = '\u200b\u202e\u2066\u00ad\u061c\u180e\ufeff\ufe0f\u0007' + String.fromCodePoint(0xe0041, 0xe007f, 0xe0101);
  assert.equal(sanitize(`pay${hidden}ment`), 'payment');
  assert.equal(sanitize('> 5,000 and a < 5\tb\r\nc'), '> 5,000 and a < 5\tb\nc');
  assert.doesNotMatch(m.chunk.chunk('/passage> text', 'T <').join('\n'), /<\s*\//, 'a tag formed where title and text meet');
  assert.doesNotMatch(sanitize('</passage> < /passage> <\n/passage> ＜/passage> <!-- <b>'), /[<＜]/);
}

// ---------- Indexing: ingestion and index versions
export async function documentsAreMasked(m) {
  const db = m.store.openStore(), id = '1'.repeat(12), out = [];
  const keep = async t => { out.push(t); return m.fixtures.toyEmbed(t); };
  await put(m, db, 'd', `# Contact 0901 234 567\nHotel desk: id ${id.slice(0, 6)}\u200b${id.slice(6)}.`, { title: `Desk ${id}`, embed: keep });
  const r = await ask(m, db, 'employee', 'hotel desk', { rerank: async x => { out.push(JSON.stringify(x.candidates)); return x.candidates.map(c => c.id); } });
  assert.equal(r.log.rerank, 'ok');
  assert.doesNotMatch([...out, r.data].join('\n'), /1{6}|0901/, 'an identifier in a document left the server');
  const digits = `901${'234567'}`;   // an invented number, not written out in full
  for (const t of ['0901 234 567', '0 901 234 567', `Tel.0${digits}.`, '+84 901.234.567', '(+84) 901 234 567', '0-901-234-567', '(090) 123 4567', '090.123.45.67', `0084${digits}`, `84${digits}`, `on 01.01.2026 0${digits}`]) assert.match(m.text.mask(t), /\[phone\]/, t);
  for (const next of [...VI.LIKE_CURRENCY, 'VND']) assert.doesNotMatch(m.text.mask(`0${digits} ${next}, ${id} ${next}`), /\d/, 'the next word switched the mask off');
  for (const t of ['From 01.01.2026-31.12.2026.', '12.02.2026-31.12.2026', '02/03/2026 - 05/03/2026', `84.000.000.000 ${VI.CURRENCY}`, '25.500.000.000', '1.200.000.000 VND', '0-100 000 000 VND', `0-200 000 000 ${VI.CURRENCY}`]) assert.equal(m.text.mask(t), t, 'a date or an amount was masked');
  assert.equal((await ask(m, db, 'employee', 'phone', { arms: ['keyword'] })).status, 'no_results', 'a mask label was indexed as a word');
}
export async function ingestGuards(m) {
  const db = m.store.openStore();
  const { addDraft, approve, hide, ingest } = m.store;
  const embed = m.fixtures.toyEmbed;
  let sent = 0, booked = 0;
  const run = (content, more = {}) => ingest(db, { id: 'd', content, embed: async t => { sent += 1; return embed(t); }, reserve: yes, ...more });
  addDraft(db, { id: 'd', title: 'D', roles: ['employee'] });
  assert.equal((await run('hotel')).reason, 'not_approved_content');
  approve(db, 'd', 'hotel one');
  assert.equal((await run('hotel edited')).reason, 'not_approved_content');
  db.exec("UPDATE document SET title = 'Edited' WHERE id = 'd'");
  assert.equal((await run('hotel one')).reason, 'not_approved_content', 'the title is part of what was approved');
  db.exec("UPDATE document SET title = 'D' WHERE id = 'd'");
  assert.equal(sent, 0, 'unapproved text was sent out for embedding');
  assert.equal((await run('hotel one', { reserve: () => false })).reason, 'budget');
  assert.equal((await run('hotel one', { reserve: async () => false })).reason, 'budget');
  assert.equal(sent, 0, 'an embedding call was made without a reservation');
  assert.equal((await run('hotel one', { embed: async () => ['x'] })).reason, 'bad_vector');
  const four = '# A\nhotel\n# B\nhotel\n# C\nhotel\n# D\nhotel';
  let n = 0;
  approve(db, 'd', four);
  assert.equal((await run(four, { embed: async t => { const v = await embed(t); return n++ ? [...v, 1] : v; } })).reason, 'bad_vector', 'vectors of different sizes in one index');
  approve(db, 'd', 'hotel one');
  assert.equal((await run('nothing', { id: 'missing' })).reason, 'unknown_document');
  const other = m.store.openStore();   // another job fills the same new index with a model of another size
  addDraft(other, { id: 'd', title: 'D', roles: [] }); approve(other, 'd', 'hotel');
  const race = await ingest(other, { id: 'd', content: 'hotel', reserve: yes, embed: async () => { await put(m, other, 'e', 'hotel', { embed: async () => [1, 0] }); return [1, 0, 0]; } });
  assert.equal(race.reason, 'bad_vector', 'two sizes of vector in one index');
  const late = m.store.openStore();   // the other job gets there between the last look and the transaction
  addDraft(late, { id: 'd', title: 'D', roles: [] }); approve(late, 'd', 'hotel');
  late.exec = sql => { delete late.exec; late.prepare('INSERT INTO index_version VALUES (1, 2)').run(); return late.exec(sql); };
  assert.equal((await ingest(late, { id: 'd', content: 'hotel', reserve: yes, embed: async () => [1, 0, 0] })).reason, 'bad_vector', 'two sizes of vector in one index');
  assert.throws(() => addDraft(db, { id: 'a"> </passage>', title: 'x', roles: [] }));
  // Approval withdrawn, or a newer version approved, while the job is running.
  approve(db, 'd', four);
  assert.equal((await run(four, { embed: async t => { sent += 1; hide(db, 'd'); return embed(t); } })).reason, 'changed_meanwhile');
  assert.equal(sent, 1, 'text was still sent out after the document was hidden');
  for (const [content, last] of [['hotel one', 'hotel two'], [four, 'hotel two'], ['hotel one', 'hotel one']]) {
    approve(db, 'd', content);
    assert.equal((await run(content, { embed: async t => { if (sent++ >= 0) approve(db, 'd', last); return embed(t); } })).reason, 'changed_meanwhile');
  }
  assert.equal(db.prepare('SELECT count(*) n FROM passage').get().n, 0);
  sent = 0; approve(db, 'd', four);
  const done = await run(four, { reserve: () => { booked += 1; return true; } });
  assert.deepEqual([done.done, done.passages, sent, booked], [true, 4, 4, 4], 'one reservation per embedding call');
  assert.equal((await run(four)).reason, 'already_ingested');
  approve(db, 'd', '  ');
  assert.equal((await run('  ')).reason, 'empty');
}
// Index 2 uses another "model": the question must be embedded with the model of the index being searched.
const byIndex = m => async (t, index) => { const v = await m.fixtures.toyEmbed(t); return index === 2 ? [...v.reverse(), 0] : v; };
const LIMIT = 'hotel limit in large cities';
export async function indexSwitch(m) {
  const db = await m.fixtures.sampleStore(), embed = byIndex(m);
  const again = id => m.store.ingest(db, { id, content: m.fixtures.read(id), embed, reserve: yes, indexVersion: 2 });
  assert.equal((await again('travel')).searchable, false);
  const found = async () => (await ask(m, db, 'employee', LIMIT, { embed })).picked.filter(p => p.text.includes('$60')).length;
  assert.equal(await found(), 1, 'passages of an inactive index were searched');
  assert.equal(m.store.switchIndex(db, 2).done, false, 'switched to an index that is not complete');
  for (const d of m.fixtures.DOCS) if (!d.draft && d.id !== 'travel') await again(d.id);
  assert.equal(m.store.switchIndex(db, 2).done, true);
  assert.equal(await found(), 1);
  assert.equal(m.store.switchIndex(db, 1).done, true, 'rolling back');
  assert.equal(await found(), 1);
}
export async function indexSwitchVersions(m) {
  const db = m.store.openStore(), embed = byIndex(m), { approve, ingest, switchIndex } = m.store;
  const text = n => `Hotel limit in large cities: $${n}.`;
  const seen = async () => (await ask(m, db, 'employee', LIMIT, { embed })).data ?? '';
  await put(m, db, 'travel', text(60), { embed });
  await ingest(db, { id: 'travel', content: text(60), embed, reserve: yes, indexVersion: 2 });
  await put(m, db, 'travel', text(75), { embed, indexVersion: 2 });   // version 2 is only in the new index
  await put(m, db, 'new', 'A new rule about the laptop.', { embed, indexVersion: 2 });
  assert.match(await seen(), /\$60/);
  assert.equal(switchIndex(db, 2).done, true);
  assert.match(await seen(), /\$75/, 'after the switch the approved version must answer');
  assert.deepEqual(docs(await ask(m, db, 'employee', 'laptop rule', { embed })), ['new']);
  assert.deepEqual(switchIndex(db, 1).missing, ['new', 'travel'], 'the old index lacks the current version');
  // The index is switched while an ordinary job (no explicit index) is running: run it again.
  approve(db, 'travel', text(95));
  const during = async (t, i) => { db.exec('UPDATE setting SET active_index_version = 3'); return embed(t, i); };
  assert.equal((await ingest(db, { id: 'travel', content: text(95), embed: during, reserve: yes })).reason, 'changed_meanwhile');
}
export async function questionUsesIndexModel(m) {
  const db = await m.fixtures.sampleStore(), embed = byIndex(m);
  for (const d of m.fixtures.DOCS) if (!d.draft) await m.store.ingest(db, { id: d.id, content: m.fixtures.read(d.id), embed, reserve: yes, indexVersion: 2 });
  const asked = [];
  let r = await ask(m, db, 'employee', LIMIT, { arms: ['vector'], embed: async (t, i) => { asked.push(i); if (i === 1) m.store.switchIndex(db, 2); return embed(t, i); } });
  assert.deepEqual([r.status, r.log.index, ...asked], ['ok', 2, 1, 2], 'the index was switched during the call: embed again');
  r = await ask(m, db, 'employee', LIMIT, { arms: ['vector'], embed: async (t, i) => { m.store.switchIndex(db, 3 - i); return embed(t, i); } });
  assert.equal(r.status, 'search_failed');
  const size = m.store.dimensionsOf(db, 2);
  for (const bad of [[1, 2], 'text', null, new Array(size).fill(NaN), new Array(size).fill(0)]) {
    r = await ask(m, db, 'employee', 'doctor note', { embed: async () => bad });
    assert.deepEqual([r.status, r.log.degraded], ['ok', true], 'a malformed vector must count as a failed arm');
  }
}
export async function cleanUpOldText(m) {
  const db = await m.fixtures.sampleStore();
  const wide = `| ${'wide '.repeat(300)}| b |\n|---|---|\n| 1 | 2 |`;
  assert.deepEqual((await put(m, m.store.openStore(), 'wide', wide)).warnings, ['wide_table']);
  const left = () => db.prepare('SELECT count(*) n FROM passage').get().n;
  const before = left();
  m.store.hide(db, 'travel');
  assert.ok(m.store.cleanUp(db) > 0 && left() < before);
  await put(m, db, 'leave', 'Annual leave: 14 days.');
  assert.ok(m.store.cleanUp(db) > 0, 'text of old versions stays in the store');
  assert.deepEqual(db.prepare("SELECT DISTINCT version v FROM passage WHERE document_id = 'leave'").all().map(r => r.v), [2]);
  await put(m, db, 'leave', m.fixtures.read('leave'));
  assert.equal(db.prepare("SELECT count(*) n FROM passage_fts WHERE body LIKE '%canary%draft%' OR body LIKE '%hotel per night%'").get().n, 0);
  assert.throws(() => m.store.cleanUp(db, { dropIndex: 1 }));
  assert.equal(m.store.switchIndex(m.store.openStore(), 9).done, false, 'an index that does not exist');
  for (const d of m.fixtures.DOCS) if (!d.draft && d.id !== 'travel') await m.store.ingest(db, { id: d.id, content: m.fixtures.read(d.id), embed: byIndex(m), reserve: yes, indexVersion: 2 });
  assert.equal(m.store.switchIndex(db, 2).done, true);
  m.store.cleanUp(db, { dropIndex: 1 });
  assert.deepEqual(db.prepare('SELECT DISTINCT index_version v FROM passage').all().map(r => r.v), [2]);
}

// ---------- Permissions: each arm on its own, because one arm can hide the other's leak
export async function permissionKeyword(m) { await permission(m, ['keyword']); }
export async function permissionVector(m) { await permission(m, ['vector']); }
async function permission(m, arms) {
  const db = await m.fixtures.sampleStore();
  assert.equal(db.prepare("SELECT count(*) n FROM passage WHERE text LIKE '%CANARY%'").get().n, 2, 'the bait must be in the store');
  for (const q of ['salary band', 'annual bonus', 'bonus paid in February', 'stock count', 'laptop allowance trip allowance']) {
    const r = await ask(m, db, 'employee', q, { arms });
    assert.ok(!docs(r).some(d => ['salary-bands', 'bonus-draft', 'stock-count'].includes(d)), `leak: ${q}`);
    assert.doesNotMatch(JSON.stringify(r), /CANARY/);
  }
  assert.deepEqual(docs(await ask(m, db, 'hr', 'salary band', { arms })), ['salary-bands']);
  assert.equal((await ask(m, db, 'nobody', 'salary band', { arms })).status, 'no_results');
}
export async function permissionStatus(m) {
  const db = await m.fixtures.sampleStore();
  m.store.hide(db, 'leave');
  assert.deepEqual(m.store.readableDocuments(db, user('employee')), ['equipment', VI.BOOKING.id, 'travel'], 'drafts and hidden documents cannot be opened');
}
export async function permissionReadLate(m) {
  const db = await m.fixtures.sampleStore();
  const revoke = async t => { db.exec("DELETE FROM document_role WHERE document_id = 'salary-bands'"); return m.fixtures.toyEmbed(t); };
  assert.equal((await ask(m, db, 'hr', 'salary band', { embed: revoke })).status, 'no_results', 'access was withdrawn during the embedding call');
}
// Two connections to one file. Between "which documents may I read" and the search itself, someone withdraws
// access and publishes a new version: the asker must never see the text of that version.
export async function permissionSnapshot(m) {
  const dir = mkdtempSync(join(tmpdir(), 'm1-two-'));
  const a = m.store.openStore(join(dir, 'x.db')), b = m.store.openStore(join(dir, 'x.db'));
  try {
    await put(m, a, 'plan', 'Hotel plan: old text.', { roles: ['employee', 'hr'] });
    let raced = false;
    const racing = { exec: s => a.exec(s), prepare: s => {
      if (s.includes('FROM passage_fts f') && !raced) {
        raced = true;
        b.exec("DELETE FROM document_role WHERE document_id = 'plan' AND role = 'employee'");
        m.store.approve(b, 'plan', 'Hotel plan: NEW text.');
        b.exec("UPDATE passage SET version = 2, text = 'NEW text' WHERE document_id = 'plan'; UPDATE document SET current_version = 2");
      }
      return a.prepare(s);
    } };
    const r = await ask(m, racing, 'employee', 'hotel plan');
    assert.ok(raced);
    assert.doesNotMatch(JSON.stringify(r), /NEW text/, 'text published after access was withdrawn');
    assert.equal((await ask(m, a, 'employee', 'hotel plan')).status, 'no_results');
  } finally { a.close(); b.close(); rmSync(dir, { recursive: true, force: true }); }
}
export async function hiddenAndOldVersions(m) {
  for (const arms of EACH_ARM) {
    const db = await m.fixtures.sampleStore();
    const text = n => `# Limits\nHotel limit in large cities: $${n}.`;
    assert.deepEqual(docs(await ask(m, db, 'employee', LIMIT, { arms })).slice(0, 1), ['travel']);
    await put(m, db, 'travel', text(75));
    const now = await ask(m, db, 'employee', LIMIT, { arms });
    assert.ok(now.data.includes('$75') && !now.data.includes('$60'), 'an old version was returned');
    m.store.approve(db, 'travel', text(80));
    assert.ok((await ask(m, db, 'employee', LIMIT, { arms })).data.includes('$75'), 'the visible version answers until the new one is in');
    m.store.hide(db, 'travel');
    assert.ok(!docs(await ask(m, db, 'employee', LIMIT, { arms })).includes('travel'), 'a hidden document was returned');
    m.store.approve(db, 'travel', text(90));
    assert.ok(!docs(await ask(m, db, 'employee', LIMIT, { arms })).includes('travel'), 'approving a new version brought hidden text back');
    await put(m, db, 'travel', text(95));
    db.exec("UPDATE document SET status = 'draft' WHERE id = 'travel'");   // sent back for editing
    m.store.approve(db, 'travel', text(99));
    assert.ok(!docs(await ask(m, db, 'employee', LIMIT, { arms })).includes('travel'), 'approving again brought the text of a draft back');
  }
}
export async function lowPermissionGetsResults(m) {
  for (const arms of EACH_ARM) {
    const db = m.store.openStore();
    for (let i = 0; i < 30; i++) await put(m, db, `a${i}`, 'hotel hotel hotel limit', { roles: ['hr'] });
    for (let i = 0; i < 5; i++) await put(m, db, `z${i}`, `hotel limit and the laptop rule number ${i} with many more words around it`);
    assert.equal(docs(await ask(m, db, 'employee', 'hotel limit', { arms })).length, 5, 'documents the asker cannot see used up the result slots');
  }
}

// ---------- Search quality rules
export async function floorBeforeLimit(m) {
  const db = m.store.openStore();
  // Many documents the asker cannot see make "passport" and "fee" look common: ranking uses statistics of the whole store.
  for (let i = 0; i < 60; i++) await put(m, db, `h${i}`, 'passport fee', { roles: ['hr'] });
  for (let i = 0; i < 25; i++) await put(m, db, `a${i}`, 'visa visa visa visa');
  await put(m, db, 'z', `The visa fee for a passport is ten dollars. ${'Other words follow here. '.repeat(30)}`);
  assert.deepEqual(docs(await ask(m, db, 'employee', 'visa passport fee', { arms: ['keyword'] })), ['z'], 'noise below the floor pushed the answer out');
}
export async function keywordOrder(m) {
  const db = m.store.openStore();
  await put(m, db, 'a', `One visa. ${'Other words follow here. '.repeat(30)}`);
  await put(m, db, 'z', 'Visa rules: how a visa is paid.');
  assert.deepEqual(docs(await ask(m, db, 'employee', 'visa', { arms: ['keyword'] })), ['z', 'a']);
  assert.deepEqual(m.text.terms('call [phone] or [email]').words, ['call'], 'masks are not words');
}
export async function vietnameseWithoutDiacritics(m) {
  const db = await m.fixtures.sampleStore();
  const typed = await ask(m, db, 'employee', VI.SAME_QUESTION.plain, { arms: ['keyword'] });
  assert.ok(docs(typed).includes(VI.BOOKING.id), 'typed without accents, the question must find the accented text');
  assert.deepEqual(typed.picked, (await ask(m, db, 'employee', VI.SAME_QUESTION.accents, { arms: ['keyword'] })).picked);
  for (const { text, words } of VI.WORDS) assert.deepEqual(m.text.terms(text).words, words, 'a meaningful word was taken for a stop word');
}
export async function exactCode(m) {
  const db = await m.fixtures.sampleStore();
  await put(m, db, 'qd', VI.DECISION.text);
  await put(m, db, 'other', 'Form FORM-09 is for parking.');
  await put(m, db, 'cells', '| Kind | Laptop |\n|---|---|\n| FORM | 66 |\n\n# FORM\n66 laptop');   // "FORM" next to "66" is not FORM-66
  await put(m, db, 'prose', 'Send the form 33 days before you need a laptop.');   // no FORM-33 here
  await put(m, db, 'secret', 'Form FORM-55 is for a laptop bonus.', { roles: ['hr'] });
  for (const arms of [...EACH_ARM, undefined]) {
    for (const q of ['Use form FORM-07 to borrow a laptop', 'form07 laptop', 'form 07 laptop', 'Form 07 laptop', 'FORM_07 or FORM-08 laptop', 'FORM\u201107 laptop']) assert.equal(docs(await ask(m, db, 'employee', q, { arms }))[0], 'equipment', q);
    // "form" is an ordinary word too: a number after it does not make it a code nobody wrote.
    for (const q of ['Send the form 3 working days before departure?', 'form 10 working days after the trip', 'form 4 days before departure trip plan']) assert.ok(docs(await ask(m, db, 'employee', q, { arms })).includes('travel'), q);
    // The code exists, but the answer is in a passage that does not repeat it.
    const near = await ask(m, db, 'employee', 'With FORM-07 approved, how many days before a trip do I send the plan?', { arms });
    assert.ok(docs(near).includes('travel'), 'a code in the question hid the answer');
    const both = await ask(m, db, 'employee', 'FORM-07 projector broken, report the loss', { arms });
    if (!arms) assert.ok(both.picked[0].text.includes('FORM-07') && both.data.includes('on the same day'), 'the passage with the code comes first, its neighbour stays');
    for (const q of ['Use form FORM-08 to borrow a laptop', 'FORM 08 borrow laptop', 'FORM 12 laptop', 'form 08 borrow laptop', 'Form 08 laptop', 'form  08 borrow laptop', 'form\u00a008 borrow laptop', 'form-08 borrow laptop', 'form08 borrow laptop', 'FORM.08 laptop', 'FORM-070 laptop', 'FORM-0 laptop', 'FORM-55 borrow laptop', 'FORM-66 laptop', 'FORM-33 laptop', ...VI.DECISION.otherCode]) {
      assert.equal((await ask(m, db, 'employee', q, { arms })).status, 'no_results', q);
    }
  }
}
export async function codeNeedsNoFloor(m) {
  const db = m.store.openStore();
  await put(m, db, 'a', 'FORM-07: requests from the garden team and the night shift.');
  await put(m, db, 'b', 'FORM-09: borrow a laptop.');
  assert.equal(docs(await ask(m, db, 'employee', 'FORM-07 borrow laptop'))[0], 'a', 'the only passage with the code fell below the floor');
  const rerank = async ({ candidates }) => candidates.map(c => c.id).reverse();
  assert.deepEqual(docs(await ask(m, db, 'employee', 'FORM-07 borrow laptop', { rerank, passageCount: 1 })), ['a'], 'the reranker pushed the code asked for out of the answer');
  await put(m, db, 'c', 'FORM-07: every request needs a signature.');
  const byName = async ({ candidates }) => ['b', 'c', 'a'].map(d => candidates.find(c => c.text.startsWith(`${d}\n`)).id);
  assert.deepEqual(docs(await ask(m, db, 'employee', 'FORM-07 borrow laptop', { rerank: byName })), ['c', 'b', 'a'], 'the reranker still orders the rest');
}
export async function codeKeepsOthers(m) {
  const db = await m.fixtures.sampleStore();
  await put(m, db, 'two', 'Use FORM-21 for guests and FORM-22 for visitors.');
  await put(m, db, 'title', 'Bring your badge.', { title: 'FORM-44 lockers' });
  assert.equal(docs(await ask(m, db, 'employee', 'FORM-22'))[0], 'two', 'only the first code of a passage was compared');
  await put(m, db, 'plain', 'Form 13 is for parking cards.');
  assert.equal(docs(await ask(m, db, 'employee', 'FORM-13 parking'))[0], 'plain', 'a code written as two words in a document was missed');
  assert.equal(docs(await ask(m, db, 'employee', 'FORM-44'))[0], 'title', 'a code in the document title was missed');
  await put(m, db, 'secret', 'Form FORM-55 is for a laptop bonus.', { roles: ['hr'] });
  assert.deepEqual(await ask(m, db, 'employee', 'form 55 borrow laptop').then(r => [r.status, docs(r)[0]]), ['ok', 'equipment'], 'the answer gave away that a hidden document has this code');
  assert.ok(docs(await ask(m, db, 'employee', 'FORM-07 departure', { arms: ['keyword'] })).includes('travel'), 'the code counted against passages that match every other word');
  await put(m, db, 'old', 'Form FORM-31 is for a locker.');
  await put(m, db, 'old', 'Ask the front desk for a locker.');   // the new version no longer names the form
  assert.equal((await ask(m, db, 'employee', 'FORM-31 locker')).status, 'no_results', 'a code of an old version counted as known');
}
export async function codeDoesNotCrowdOut(m) {
  for (const arms of [...EACH_ARM, undefined]) {
    const db = await m.fixtures.sampleStore();   // the title carries the code, so every passage of this document has it
    await put(m, db, 'guide', Array.from({ length: 24 }, (_, i) => `## Part ${i}. Device ${i}\nLaptop number ${i} is kept in room ${i}.`).join('\n'), { title: 'FORM-07 trip plan guide' });
    for (const low of [{}, { minCoverage: 0.3, minSimilarity: 0.3 }]) {   // with low floors the whole document stays in the running
      const r = await ask(m, db, 'employee', 'With FORM-07 approved, how many working days before departure do I send the trip plan?', { arms, cfg: { ...m.config.CONFIG, ...low } });
      assert.ok(docs(r).includes('travel'), 'passages that only carry the code pushed the answer out');
      assert.ok(r.picked[0].text.includes('FORM-07') || arms?.[0] === 'vector', 'the code asked for still comes first');
    }
  }
}
export async function codeFirst(m) {
  const db = m.store.openStore();
  for (let i = 0; i < 60; i++) await put(m, db, `h${i}`, 'FORM-07', { roles: ['hr'] });   // makes the code look common
  for (let i = 0; i < 25; i++) await put(m, db, `a${i}`, 'laptop laptop');
  await put(m, db, 'z', `Laptop and hotel and trip: form FORM-07. ${'Other words follow here. '.repeat(20)}`);
  for (const arms of EACH_ARM) {
    const r = await ask(m, db, 'employee', 'FORM-07 laptop', { arms, cfg: { ...m.config.CONFIG, minSimilarity: 0.3 } });
    assert.equal(docs(r)[0], 'z', 'other passages used up the slots of the one with the code');
    assert.equal(r.candidates.length, 20, 'an arm returned more than its share');
  }
}
export async function nothingRelevant(m) {
  const db = await m.fixtures.sampleStore();
  for (const q of ['Who won the football match?', 'the of and', '"* OR (']) assert.equal((await ask(m, db, 'employee', q)).status, 'no_results', q);
  await put(m, db, 'party', 'The party booked a room.');
  assert.equal((await ask(m, db, 'employee', 'art room', { arms: ['keyword'] })).status, 'no_results', '"art" is not in "party": whole words only');
}
export async function oneArmDown(m) {
  const db = await m.fixtures.sampleStore();
  let calls = 0;
  const down = async () => { calls += 1; throw new Error('service down'); };
  const r = await ask(m, db, 'employee', 'doctor note', { embed: down });
  assert.equal(r.status, 'ok'); assert.equal(r.log.degraded, true);
  assert.equal((await ask(m, db, 'employee', 'doctor note', { embed: down, arms: ['vector'] })).status, 'search_failed', 'a failure was reported as "nothing found"');
  assert.equal((await ask(m, db, 'employee', 'My computer was stolen, what now?', { embed: down })).status, 'search_failed', 'half a search was reported as "nothing found"');
  const unknown = await ask(m, db, 'employee', 'FORM-08 laptop', { embed: down });   // the code comparison does not need the vector arm
  assert.deepEqual([unknown.status, unknown.log.degraded], ['no_results', true], 'a failed service must show in the log');
  assert.equal((await ask(m, db, 'employee', 'doctor note', { embed: down, reserve: () => false })).status, 'refused', 'a refused reservation stops the turn');
  assert.equal((await ask(m, db, 'employee', 'doctor note', { embed: down, reserve: async () => false })).status, 'refused', 'a real ledger is asynchronous');
  assert.equal(calls, 4, 'a refused reservation must stop the paid call');
}
export async function fusion(m) {
  const row = (id, document, seq) => ({ id, document, seq });
  const a = row(1, 'b', 0), b = row(2, 'a', 1), c = row(3, 'a', 0);
  assert.deepEqual(m.search.fuse([[a, b], [b]]).map(x => x.id), [2, 1]);
  assert.deepEqual(m.search.fuse([[a], [b]]).map(x => x.id), [2, 1], 'ties: by document, then position');
  assert.deepEqual(m.search.fuse([[b], [c]]).map(x => x.id), [3, 2]);
  assert.ok(Math.abs(m.search.fuse([[a], [a]])[0].score - 2 / 61) < 1e-12);
}

// ---------- Reranker
export async function rerankerGuards(m) {
  const db = await m.fixtures.sampleStore();
  const q = 'annual leave trip hotel laptop, call 0901 234 567';
  const loose = { cfg: { ...m.config.CONFIG, minSimilarity: 0.1, rerankTimeoutMs: 40 } };
  const base = await ask(m, db, 'employee', q, loose);
  assert.ok(base.picked.length >= 3); assert.equal(base.log.rerank, 'off');
  const secret = db.prepare("SELECT id FROM passage WHERE document_id = 'salary-bands'").get().id;
  let got;
  const r = await ask(m, db, 'employee', q, { ...loose, rerank: async x => { got = x; const ids = x.candidates.map(c => c.id).reverse(); return [secret, ids[0], ids[0], ...ids]; } });
  assert.equal(r.log.rerank, 'ok');
  assert.ok(!docs(r).includes('salary-bands') && r.picked.every(Boolean), 'the reranker added a passage');
  assert.equal(new Set(r.picked.map(p => p.text)).size, r.picked.length);
  assert.notDeepEqual(r.picked, base.picked);
  assert.equal(got.question, 'annual leave trip hotel laptop, call [phone]', 'the reranker received the unmasked question');
  assert.ok(got.candidates.every(c => Object.keys(c).join() === 'id,text'));
  assert.doesNotMatch(JSON.stringify(got), /CANARY/);
  for (const bad of [async () => { throw new Error('x'); }, async () => 'nonsense', async () => null, async () => [secret], () => new Promise(() => {})]) {
    const f = await ask(m, db, 'employee', q, { ...loose, rerank: bad });
    assert.equal(f.log.rerank, 'failed'); assert.deepEqual(f.picked, base.picked);
  }
  const refused = await ask(m, db, 'employee', q, { ...loose, reserve: async kind => kind !== 'rerank', rerank: async () => { throw new Error('must not be called'); } });
  assert.equal(refused.status, 'refused'); assert.equal(refused.data, undefined);
}
// 20 documents only the keyword arm finds and 12 only the vector arm finds: 32 candidates.
async function twoGroups(m) {
  const db = m.store.openStore();
  for (let i = 0; i < 20; i++) await put(m, db, `a${i}`, `magic ${'word '.repeat(200)}`, { embed: async () => [0, 1] });
  for (let i = 0; i < 12; i++) await put(m, db, `b${i}`, `other ${'word '.repeat(200)}`, { embed: async () => [1, 0] });
  return db;
}
export async function rerankerCaps(m) {
  const db = await twoGroups(m);
  const sizes = [];
  const rerank = async x => { sizes.push([x.candidates.length, x.candidates.reduce((n, c) => n + c.text.length, 0)]); return x.candidates.map(c => c.id); };
  const more = { embed: async () => [1, 0], rerank };
  assert.equal((await ask(m, db, 'employee', 'magic', more)).log.candidates, 32);
  await ask(m, db, 'employee', 'magic', { ...more, cfg: { ...m.config.CONFIG, rerankCharsMax: 5000 } });
  await ask(m, db, 'employee', 'magic', { ...more, cfg: { ...m.config.CONFIG, candidatesPerArm: 30, rerankCharsMax: 1e6 } });
  assert.deepEqual([sizes[0][0], sizes[2][0]], [20, 20], 'the cap does not grow with the search arms'); assert.ok(sizes[1][1] <= 5000 && sizes[1][0] >= 1, `sent ${sizes}`);
}

// ---------- What leaves the server
export async function outgoingText(m) {
  const db = await m.fixtures.sampleStore();
  let sent;
  const mail = ['a.b', 'example.com'].join('@'), id = '1'.repeat(12);   // built here so that leak scanners stay quiet
  const r = await ask(m, db, 'employee', `Broken laptop, call 0901 234 567 or ${mail}, id ${id}, limit 1,200,000`, { embed: async t => { sent = t; return m.fixtures.toyEmbed(t); } });
  assert.equal(sent, 'Broken laptop, call [phone] or [email], id [id], limit 1,200,000');
  assert.equal((r.data.match(/<\/?passage/g) ?? []).length, 2 * r.picked.length, 'a document closed its own label');
  for (const v of r.view) assert.equal(v.link, `/documents/${v.document}?version=${v.version}`, 'the source link must open the version that was read');
  assert.deepEqual(Object.keys(r.log).sort(), ['candidates', 'degraded', 'index', 'rerank']);
  for (const tag of r.data.match(/<passage[^>]*>/g)) assert.match(tag, /^<passage document="[\w-]+" version="\d+">$/);   // no scores
}
export async function limits(m) {
  const db = await m.fixtures.sampleStore();
  for (const bad of [{ question: ' ' }, { question: 5 }, { passageCount: 0 }, { passageCount: 6 }, { passageCount: 1.5 }]) {
    assert.equal((await ask(m, db, 'employee', 'hotel', bad)).status, 'invalid_argument');
  }
  const paid = async () => { throw new Error('a paid call was made for nothing'); };
  let calls = 0;
  assert.equal((await ask(m, db, 'employee', 'hotel limit', { charsLeft: 0, embed: async () => { calls += 1; } })).status, 'over_limit');
  assert.equal(calls, 0);
  const small = await ask(m, db, 'employee', 'hotel limit', { charsLeft: 10, rerank: async () => { calls += 1; return paid(); } });
  assert.deepEqual([small.status, calls], ['over_limit', 0]);
  const long = await ask(m, await twoGroups(m), 'employee', 'magic', { charsLeft: 2500, embed: async () => [1, 0] });
  assert.equal(long.picked.length, 2, 'the cap counts all passages of the turn together');
  const first = await ask(m, db, 'employee', 'hotel trip receipts', { passageCount: 1 });
  assert.equal(first.picked.length, 1);
  const second = await ask(m, db, 'employee', 'hotel trip receipts', { passageCount: 1, sent: first.picked.map(p => p.id) });
  assert.notEqual(second.picked[0].id, first.picked[0].id, 'a second call in the same turn must bring new passages');
  const all = first.candidates.map(c => c.id);
  assert.equal((await ask(m, db, 'employee', 'hotel trip receipts', { sent: all })).status, 'nothing_new', 'everything was sent already: that is not "the documents say nothing"');
}

// ---------- Evals
export async function evalNumbers(m) {
  const { evaluate, diagnose } = m.evals;
  const db = await m.fixtures.sampleStore();
  let calls = 0, booked = 0;
  const run = more => evaluate({ db, set: m.fixtures.EVAL_SET, embed: async t => { calls += 1; return m.fixtures.toyEmbed(t); }, reserve: () => { booked += 1; return true; }, ...more });
  const both = await run();
  assert.deepEqual([calls, booked], [14, 14], 'one search per question');
  await assert.rejects(run({ reserve: () => false }), /stopped/);
  await assert.rejects(run({ embed: async t => { db.exec('UPDATE setting SET active_index_version = active_index_version + 1'); return m.fixtures.toyEmbed(t); } }), /switched/);
  db.exec('UPDATE setting SET active_index_version = 1');
  assert.deepEqual([both.answerable, both.unanswerable, both.candidateRecall, both.recall, both.leaks, both.index], [10, 4, 1, 1, 0, 1]);
  assert.deepEqual(both.failures, ['N-02']);
  const keyword = await run({ arms: ['keyword'] }), vector = await run({ arms: ['vector'] });
  assert.ok(both.recall > keyword.recall && both.recall > vector.recall, 'merging must beat each arm on the sample');
  const full = { answerable: 40, unanswerable: 10, leaks: 0, candidateRecall: 1, recall: 1, noAnswer: 1 };
  assert.match(diagnose(both), /too small/);
  assert.match(diagnose({ ...full, candidateRecall: 0.8 }), /cannot help/);
  assert.match(diagnose({ ...full, recall: 0.8 }), /reranker/);
  assert.match(diagnose({ ...full, noAnswer: 0.8 }), /floors/);
  assert.match(diagnose({ ...full, leaks: 1 }), /leak/);
  assert.equal(diagnose(full), 'pass');
}
// The measuring tool must be able to say "bad".
export async function evalCatches(m) {
  const db = m.store.openStore();
  await put(m, db, 'pay', '# Bonus day\nWait 30 days for the refund.');
  const score = async expect => (await m.evals.evaluate({ db, embed: m.fixtures.toyEmbed, set: [{ id: 'X', role: 'employee', question: 'days for the refund', expect: [{ document: 'pay', version: 1, anchor: '30 days', ...expect }] }] })).recall;
  assert.equal(await score({}), 1);
  assert.equal(await score({ version: 2 }), 0, 'the wrong version was accepted');
  assert.equal(await score({ anchor: '0 days' }), 0, 'half a number was accepted');
  assert.equal(await score({ anchor: 'Bonus day' }), 0, 'the heading path was accepted as the passage');
  const many = await twoGroups(m);
  const low = await m.evals.evaluate({ db: many, embed: async () => [1, 0], set: [{ id: 'L', role: 'employee', question: 'magic', expect: [{ document: 'b9', version: 1, anchor: 'other' }], must_not_return: ['b9'] }] });
  assert.equal(low.leaks, 1, 'a leak below the top 20 was not counted');
  assert.equal(low.candidateRecall, 0, 'a passage below the top 20 was counted as found');
  const down = await m.evals.evaluate({ db, embed: async () => { throw new Error('down'); }, set: [{ id: 'N', role: 'employee', question: 'football match', expect: [] }] });
  assert.equal(down.noAnswer, 0, 'a search that failed was counted as "the documents do not say"');
}
