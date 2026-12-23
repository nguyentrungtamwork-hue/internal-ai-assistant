// Stands for the software you already have: its database and the functions its own screens call.
// Permissions live HERE (Path B in PROCESS.md, Step 1). The assistant adds no permission rule of its own.
import { DatabaseSync } from 'node:sqlite';

export class NoPermission extends Error {}

const SCHEMA = `
  CREATE TABLE person (id TEXT PRIMARY KEY, name TEXT, phone TEXT, role TEXT, manager_id TEXT, active INTEGER);
  CREATE TABLE period (year INTEGER PRIMARY KEY);
  CREATE TABLE orders (id INTEGER PRIMARY KEY, person_id TEXT, year INTEGER, status TEXT, customer TEXT, note TEXT);
  CREATE TABLE stock (item TEXT, item_name TEXT, warehouse TEXT, quantity INTEGER, cost INTEGER);
  CREATE TABLE warehouse_access (person_id TEXT, warehouse TEXT);`;

export function openApp(seed) {
  const db = new DatabaseSync(':memory:');
  db.exec(SCHEMA);
  seed(db);
  db.exec('PRAGMA query_only = 1');   // the assistant's connection cannot write; in a real system, use an account with read rights only
  return db;
}

// Who is asking. Only the id comes from the signed-in session; role, team and warehouses are read again on every call,
// so a permission that was withdrawn a second ago is already gone.
export function account(db, session) {
  const p = db.prepare('SELECT id, role FROM person WHERE id = ? AND active = 1').get(String(session?.personId ?? ''));
  if (!p) return null;
  const warehouses = p.role === 'admin'
    ? db.prepare('SELECT DISTINCT warehouse FROM stock ORDER BY warehouse').all()
    : db.prepare('SELECT warehouse FROM warehouse_access WHERE person_id = ? ORDER BY warehouse').all(p.id);
  return { id: p.id, role: p.role, warehouses: warehouses.map(w => w.warehouse) };
}
function signedIn(db, session) {
  const me = account(db, session);
  if (!me) throw new NoPermission();
  return me;
}
const periodOpen = (db, year) => Boolean(db.prepare('SELECT 1 FROM period WHERE year = ?').get(year));

const COUNTS = `count(*) AS received, count(*) FILTER (WHERE status = 'delivered') AS delivered,
  count(*) FILTER (WHERE status = 'cancelled') AS cancelled, count(*) FILTER (WHERE status = 'open') AS open`;

// "My team" screen: yourself, your direct reports, or everyone for an admin.
// Someone who does not exist gets the same refusal as someone you may not see, so nobody can probe for valid codes.
export function orderSummary(db, session, { person, year }) {
  const me = signedIn(db, session);
  const visible = db.prepare('SELECT 1 FROM person WHERE id = :person AND (id = :me OR manager_id = :me OR :admin)')
    .get({ person, me: me.id, admin: Number(me.role === 'admin') });
  if (!visible) throw new NoPermission();
  if (!periodOpen(db, year)) return null;   // "no data yet" is not zero
  return { person, year, ...db.prepare(`SELECT ${COUNTS} FROM orders WHERE person_id = ? AND year = ?`).get(person, year) };
}

// "Company" screen: admins only, and the function checks that itself.
export function companyOrders(db, session, { year }) {
  if (signedIn(db, session).role !== 'admin') throw new NoPermission();
  if (!periodOpen(db, year)) return null;
  return { year, ...db.prepare(`SELECT ${COUNTS} FROM orders WHERE year = ?`).get(year) };
}

// "Stock" screen: only the warehouses this person was given. Totals are computed in the database over every matching
// row, never by adding up a list that may have been cut.
export function stockList(db, session, { item = null, warehouse = null, limit }) {
  const { warehouses } = signedIn(db, session);
  const scope = warehouse === null ? warehouses : warehouses.filter(w => w === warehouse);
  if (!scope.length) throw new NoPermission();
  const where = 'FROM stock WHERE warehouse IN (SELECT value FROM json_each(:scope)) AND (:item IS NULL OR item = :item)';
  const args = { scope: JSON.stringify(scope), item };
  const total = db.prepare(`SELECT count(*) AS lines, coalesce(sum(quantity), 0) AS quantity ${where}`).get(args);
  const rows = db.prepare(`SELECT item, item_name, warehouse, quantity ${where} ORDER BY warehouse, item LIMIT :limit`).all({ ...args, limit });
  return { scope, total: { ...total }, rows: rows.map(r => ({ ...r })) };
}

// Names for the screen, only for people the asker may see.
export function displayNames(db, session, ids) {
  const me = signedIn(db, session);
  return Object.fromEntries(db.prepare(`SELECT id, name FROM person WHERE id IN (SELECT value FROM json_each(:ids))
    AND (id = :me OR manager_id = :me OR :admin)`).all({ ids: JSON.stringify(ids), me: me.id, admin: Number(me.role === 'admin') }).map(p => [p.id, p.name]));
}
