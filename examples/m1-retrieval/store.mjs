// Documents, permissions and the index. SQLite from Node's standard library: nothing to install.
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { chunk } from './chunk.mjs';
import { CONFIG } from './config.mjs';
import { codesOf, searchForm } from './text.mjs';

export const hashOf = (title, content) => createHash('sha256').update(JSON.stringify([title, content])).digest('hex');

export function openStore(path = ':memory:') {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL');   // readers keep one consistent picture while the ingestion job writes
  db.exec(`
    CREATE TABLE IF NOT EXISTS document (
      id TEXT PRIMARY KEY, title TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('draft', 'approved', 'hidden')),
      approved_version INTEGER NOT NULL DEFAULT 0, approved_hash TEXT,
      current_version INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS document_role (
      document_id TEXT NOT NULL REFERENCES document(id), role TEXT NOT NULL, PRIMARY KEY (document_id, role));
    CREATE TABLE IF NOT EXISTS index_version (version INTEGER PRIMARY KEY, dimensions INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS passage (
      id INTEGER PRIMARY KEY, document_id TEXT NOT NULL REFERENCES document(id),
      version INTEGER NOT NULL, index_version INTEGER NOT NULL REFERENCES index_version(version), seq INTEGER NOT NULL,
      text TEXT NOT NULL, codes TEXT NOT NULL, vector TEXT NOT NULL,
      UNIQUE (document_id, version, index_version, seq));
    CREATE VIRTUAL TABLE IF NOT EXISTS passage_fts USING fts5(body, tokenize = 'unicode61');
    CREATE TABLE IF NOT EXISTS setting (one INTEGER PRIMARY KEY CHECK (one = 1), active_index_version INTEGER NOT NULL);
    INSERT OR IGNORE INTO setting VALUES (1, 1);`);
  db.function('cosine', { deterministic: true }, (a, b) => {
    const x = JSON.parse(a), y = JSON.parse(b);
    let dot = 0, nx = 0, ny = 0;
    for (let i = 0; i < x.length; i++) { dot += x[i] * y[i]; nx += x[i] ** 2; ny += y[i] ** 2; }
    return nx && ny ? dot / Math.sqrt(nx * ny) : 0;
  });
  // Share of `words` (a JSON list) present in a normalized passage as whole words.
  db.function('coverage', { deterministic: true }, (body, words) => {
    const list = JSON.parse(words);
    return list.length ? list.filter(w => ` ${body} `.includes(` ${w} `)).length / list.length : 0;
  });
  db.function('shares', { deterministic: true }, (a, b) => Number(JSON.parse(a).some(x => JSON.parse(b).includes(x))));
  return db;
}

function tx(db, fn, begin = 'BEGIN IMMEDIATE') {
  db.exec(begin);
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}

export const snapshot = (db, fn) => tx(db, fn, 'BEGIN');   // every read inside sees the same moment
export const activeIndex = db => db.prepare('SELECT active_index_version v FROM setting').get().v;
export const dimensionsOf = (db, index) => db.prepare('SELECT dimensions d FROM index_version WHERE version = ?').get(index)?.d;
export const isVector = v => Array.isArray(v) && v.length > 0 && v.every(Number.isFinite) && v.some(x => x !== 0);
const getDoc = (db, id) => db.prepare('SELECT * FROM document WHERE id = ?').get(id);

export function addDraft(db, { id, title, roles }) {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) throw new Error('bad document id');   // the id is printed inside the passage label
  tx(db, () => {
    db.prepare("INSERT INTO document (id, title, status) VALUES (?, ?, 'draft')").run(id, title);
    for (const r of roles) db.prepare('INSERT INTO document_role VALUES (?, ?)').run(id, r);
  });
}
// Approval pins the exact title and content that were read by the approver. While a new version of a visible
// document is being ingested, the old one keeps answering; a hidden document must not come back that way.
export function approve(db, id, content) {
  db.prepare(`UPDATE document SET current_version = CASE status WHEN 'approved' THEN current_version ELSE 0 END,
              status = 'approved', approved_version = approved_version + 1, approved_hash = ?
              WHERE id = ?`).run(hashOf(getDoc(db, id).title, content), id);
}
export const hide = (db, id) => db.prepare("UPDATE document SET status = 'hidden' WHERE id = ?").run(id);
export const withdraw = (db, id) => db.prepare("UPDATE document SET status = 'draft' WHERE id = ?").run(id);

// THE permission rule. The screen that opens a document and the search both call this function (Path B),
// so the assistant can never read a document the screen would refuse to open.
export function readableDocuments(db, session) {
  return db.prepare(`SELECT d.id FROM document d JOIN document_role r ON r.document_id = d.id
                     WHERE r.role = ? AND d.status = 'approved' ORDER BY d.id`).all(session.role).map(r => r.id);
}

// Background ingestion job for one document. `reserve(text)` books the cost of one embedding call against the
// job's own budget and returns false when the budget is gone. `embed(text, index)` uses that index's model.
// While two index versions exist side by side, run it once for each.
export async function ingest(db, { id, content, embed, reserve, indexVersion }) {
  const target = indexVersion ?? activeIndex(db);
  const before = getDoc(db, id);
  if (!before) return { done: false, reason: 'unknown_document' };
  const stillApproved = () => {
    const d = getDoc(db, id);
    return d.status === 'approved' && d.approved_hash === hashOf(d.title, content) && d.approved_version === before.approved_version;
  };
  if (!stillApproved()) return { done: false, reason: 'not_approved_content' };
  const rows = [], warnings = new Set();   // for the job log, e.g. a table whose header is too wide to repeat
  for (const text of chunk(content, before.title, CONFIG, w => warnings.add(w))) {
    if (!stillApproved()) return { done: false, reason: 'changed_meanwhile' };   // stop sending withdrawn text
    if (!await reserve(text)) return { done: false, reason: 'budget' };
    const vector = await embed(text, target);
    if (!isVector(vector) || vector.length !== (dimensionsOf(db, target) ?? rows[0]?.vector.length ?? vector.length)) return { done: false, reason: 'bad_vector' };
    rows.push({ text, vector });
  }
  if (!rows.length) return { done: false, reason: 'empty' };
  // One transaction: readers see the old version or the new one, never a mix.
  return tx(db, () => {
    if (!stillApproved() || (indexVersion === undefined && activeIndex(db) !== target)) return { done: false, reason: 'changed_meanwhile' };
    const version = before.approved_version;
    db.prepare('INSERT OR IGNORE INTO index_version VALUES (?, ?)').run(target, rows[0].vector.length);
    if (dimensionsOf(db, target) !== rows[0].vector.length) return { done: false, reason: 'bad_vector' };
    if (hasPassages(db, id, version, target)) return { done: false, reason: 'already_ingested' };
    rows.forEach((r, seq) => {
      const { lastInsertRowid } = db.prepare(`INSERT INTO passage (document_id, version, index_version, seq, text, codes, vector)
        VALUES (?, ?, ?, ?, ?, ?, ?)`).run(id, version, target, seq, r.text, JSON.stringify(codesOf(r.text)), JSON.stringify(r.vector));
      db.prepare('INSERT INTO passage_fts (rowid, body) VALUES (?, ?)').run(lastInsertRowid, searchForm(r.text));
    });
    const searchable = target === activeIndex(db);
    if (searchable) db.prepare('UPDATE document SET current_version = ? WHERE id = ?').run(version, id);
    return { done: true, version, searchable, passages: rows.length, warnings: [...warnings] };
  });
}
const hasPassages = (db, id, version, index) => Boolean(db.prepare(
  'SELECT 1 FROM passage WHERE document_id = ? AND version = ? AND index_version = ?').get(id, version, index));

// A new way of cutting or a new embedding model gets a new index version, filled next to the old one. Run the
// evals on it first, on a copy. The switch is one transaction: it refuses if any searchable document would be
// lost, and moves each document to its approved version when the new index has it. Rolling back = switching back.
export function switchIndex(db, to) {
  return tx(db, () => {
    const missing = [], move = [];
    for (const d of db.prepare("SELECT * FROM document WHERE status = 'approved' ORDER BY id").all()) {
      if (hasPassages(db, d.id, d.approved_version, to)) move.push(d);
      else if (d.current_version > 0 && !hasPassages(db, d.id, d.current_version, to)) missing.push(d.id);
    }
    if (missing.length || !dimensionsOf(db, to)) return { done: false, missing };
    for (const d of move) db.prepare('UPDATE document SET current_version = approved_version WHERE id = ?').run(d.id);
    db.prepare('UPDATE setting SET active_index_version = ?').run(to);
    return { done: true };
  });
}

// Housekeeping, run by the ingestion account: drop an inactive index once no rollback to it is wanted,
// and, in every index, old versions and the text of documents that are no longer approved.
export function cleanUp(db, { dropIndex = null } = {}) {
  return tx(db, () => {
    if (dropIndex === activeIndex(db)) throw new Error('that index is in use');
    const old = db.prepare(`SELECT p.id FROM passage p JOIN document d ON d.id = p.document_id
      WHERE p.index_version = ? OR d.status <> 'approved' OR p.version < d.current_version`).all(dropIndex ?? -1);
    for (const { id } of old) {
      db.prepare('DELETE FROM passage WHERE id = ?').run(id);
      db.prepare('DELETE FROM passage_fts WHERE rowid = ?').run(id);
    }
    return old.length;
  });
}
