// node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as checks from './checks.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const load = async dir => ({ dir, ...Object.fromEntries(await Promise.all(['config', 'app', 'tools', 'turn', 'fixtures']
  .map(async n => [n, await import(pathToFileURL(join(dir, `${n}.mjs`)).href)]))) });

const real = await load(HERE);
for (const [name, check] of Object.entries(checks)) test(name, () => check(real));

// Planted bugs: break one thing in a copy of the code; the named check must go red.
const BUGS = [
  // permissions
  ['everyone may see everyone', 'app.mjs', "AND (id = :me OR manager_id = :me OR :admin)')", "AND (id = :me OR 1 OR :me OR :admin)')", 'permissionPeople'],
  ['a manager cannot see the team', 'app.mjs', "AND (id = :me OR manager_id = :me OR :admin)')", "AND (id = :me OR :admin)')", 'permissionPeople'],
  ['any warehouse may be asked for', 'app.mjs', 'warehouses.filter(w => w === warehouse)', '[warehouse]', 'permissionWarehouses'],
  ['stock ignores the asker', 'app.mjs', 'warehouse IN (SELECT value FROM json_each(:scope))', ':scope IS NOT NULL', 'permissionWarehouses'],
  ['an unknown person gets another answer', 'app.mjs', '  if (!visible) throw', "  if (!db.prepare('SELECT 1 FROM person WHERE id = ?').get(person)) return null;\n  if (!visible) throw", 'unknownLooksForbidden'],
  ['the role comes from the browser', 'app.mjs', 'return { id: p.id, role: p.role,', 'return { id: p.id, role: session.role ?? p.role,', 'identityFromSession'],
  ['the tool list is read once per turn', 'tools.mjs', 'const me = account(ctx.db, ctx.session);', 'const me = ctx.first;', 'permissionReadLate', ['turn.mjs', 'const ctx = { db,', 'const ctx = { first: me, db,']],
  ['people who left can still ask', 'app.mjs', 'WHERE id = ? AND active = 1', 'WHERE id = ?', 'inactiveAccount'],
  ['leaving during a turn changes nothing', 'turn.mjs', "    me = account(db, session);\n    if (!me) return done('inactive');\n", '', 'inactiveAccount'],
  ['names are given for anyone', 'app.mjs', 'json_each(:ids))\n    AND (id = :me', 'json_each(:ids))\n    AND (:me = :me', 'namesAndTables'],
  ['company totals mix the years', 'app.mjs', 'FROM orders WHERE year = ?`).get(year)', 'FROM orders WHERE ? > 0`).get(year)', 'adminFunctionChecksItself'],
  ['the company function trusts its caller', 'app.mjs', "if (signedIn(db, session).role !== 'admin') throw new NoPermission();", 'signedIn(db, session);', 'adminFunctionChecksItself'],
  ['the connection can write', 'app.mjs', "db.exec('PRAGMA query_only = 1');", '', 'readOnly'],
  // tools
  ['every role gets every tool', 'tools.mjs', '.filter(([, t]) => t.roles.includes(me.role))', '', 'toolList'],
  ['a tool off the list still runs', 'tools.mjs', 'const mine = me ? toolsFor(me, tools) : {};', 'const mine = tools;', 'toolOffTheList'],
  ['inherited names count as tools', 'tools.mjs', 'if (!Object.hasOwn(mine, call.name))', 'if (!(call.name in mine))', 'toolOffTheList'],
  ['arguments are not checked', 'tools.mjs', 'const args = validate(mine[call.name].args, call.args);', 'const args = call.args ?? {};', 'badArguments'],
  ['unknown arguments are let through', 'tools.mjs', '  if (Object.keys(args).some(k => !Object.hasOwn(spec, k))) return null;\n', '', 'badArguments'],
  ['the year has no limits', 'tools.mjs', ' && v >= r.min && v <= r.max', '', 'badArguments'],
  ['the code pattern has no end', 'tools.mjs', 'ADM)\\d{1,3}$/', 'ADM)\\d{1,3}/', 'badArguments'],
  ['a tool writes its own query', 'tools.mjs', 'const s = found(companyOrders(db, session, { year }));', "const s = db.prepare('SELECT count(*) AS received FROM orders WHERE year = ?').get(year);", 'noFreeQuery'],
  ['a tool takes free text', 'tools.mjs', "args: { year: YEAR },", "args: { year: YEAR, where: { type: 'text', max: 200 } },", 'noFreeQuery'],
  // figures
  ['cancelled orders count as open', 'app.mjs', "FILTER (WHERE status = 'open')", "FILTER (WHERE status <> 'delivered')", 'matchesTheScreen'],
  ['a missing period shows as zero', 'app.mjs', "  if (!periodOpen(db, year)) return null;   // \"no data yet\" is not zero\n", '', 'noDataIsNotZero'],
  ['the total adds up the cut list', 'tools.mjs', 'data: { scope, total,', 'data: { scope, total: { lines: rows.length, quantity: rows.reduce((n, r) => n + r.quantity, 0) },', 'longLists'],
  ['nobody says the list was cut', 'tools.mjs', 'cut: total.lines > forModel.length', 'cut: false', 'longLists'],
  ['the year follows the wrong clock', 'turn.mjs', '{ timeZone: cfg.timeZone }', "{ timeZone: 'UTC' }", 'serverClock'],
  // what reaches the model
  ['item names reach the model', 'tools.mjs', '.map(({ item, warehouse, quantity }) => ({ item, warehouse, quantity }))', '', 'payloadIsClean'],
  ['names reach the model', 'turn.mjs', 'return { id, data: r.data, view_id: viewId };', 'return { id, data: r.data, names: displayNames(db, session, [...people]), view_id: viewId };', 'payloadIsClean'],
  ['the question is sent unmasked', 'turn.mjs', "content: mask(question) }", 'content: question }', 'typedIdentifiersAreMasked'],
  ['the history is sent unmasked', 'turn.mjs', 'content: mask(m.content.slice(0, cfg.questionMax))', 'content: m.content.slice(0, cfg.questionMax)', 'typedIdentifiersAreMasked'],
  ['the date is in the system prompt', 'turn.mjs', 'system: SYSTEM,', 'system: SYSTEM + today,', 'promptIsFixed'],
  ['the browser can add system messages', 'turn.mjs', "['user', 'assistant'].includes(m?.role) && ", 'm && ', 'historyIsLimited'],
  ['the history has no limit', 'turn.mjs', '.slice(-cfg.historyTurns)', '', 'historyIsLimited'],
  ['error texts reach the model', 'tools.mjs', ": 'failed' };", ': e.message };', 'errorsStayInside'],
  ['a slow tool is waited for', 'tools.mjs', 'AbortSignal.timeout(ctx.cfg.toolMs)', 'AbortSignal.timeout(60_000)', 'errorsStayInside'],
  ['long card numbers go through', 'turn.mjs', '{8,}/gu', '{8,11}(?!\\p{Nd})/gu', 'typedIdentifiersAreMasked'],
  ['the oldest messages are kept', 'turn.mjs', '.slice(-cfg.historyTurns)', '.slice(0, cfg.historyTurns)', 'historyIsLimited'],
  ['the model can edit the conversation', 'turn.mjs', 'structuredClone(messages)', 'messages', 'modelCannotEditTheTurn'],
  // what the user is told
  ['only the digits 0 to 9 count as figures', 'turn.mjs', '/\\p{N}/u', '/[0-9]/', 'inventedFigures'],
  ['two different refusals are told as one', 'turn.mjs', 'codes.size === 1 && ', '', 'failedLookupIsSaidPlainly'],
  ['an earlier success hides a later failure', 'turn.mjs', 'calls.slice(i + 1).some(', 'calls.some(', 'partialAnswers'],
  ['an empty reply passes as an answer', 'turn.mjs', "      if (!text.trim()) return done('failed');\n", '', 'stopReasons'],
  ['the Stop button does nothing', 'turn.mjs', '...(stop ? [stop] : [])', '', 'capsAndMoney'],
  ['invented figures are shown', 'turn.mjs', "if (!HAS_FIGURE.test(text)) return", 'return', 'inventedFigures'],
  ['the model is reminded for ever', 'turn.mjs', "if (reminded) return done('not_looked_up');", '', 'inventedFigures'],
  ['a refusal is left to the model', 'turn.mjs', '      if (calls.length) {', '      if (false) {', 'failedLookupIsSaidPlainly'],
  ['old figures pass as an answer', 'turn.mjs', 'const ok = calls.some(c => !c.error);', "const ok = calls.some(c => !c.error) || past.some(p => p.role === 'assistant');", 'oldFiguresDoNotCount'],
  ['a missing part is not mentioned', 'turn.mjs', 'unresolved(calls).length ? `${text}\\n${SAY.partial}` : text', 'text', 'partialAnswers'],
  ['any later success hides a failure', 'turn.mjs', "(c.key === f.key || (f.error === 'invalid_argument' && c.step > f.step))", 'true', 'partialAnswers'],
  ['a truncated reply still runs its tools', 'turn.mjs', "if (reply?.stop === 'max_tokens') {", "if (reply?.stop === 'max_tokens' && !reply.calls) {", 'stopReasons', ['turn.mjs', "if (reply?.stop !== 'tool_use' || !Array", 'if (!Array']],
  ['figures in a truncated reply are shown', 'turn.mjs', 'kept && (ok || !(calls.length || HAS_FIGURE.test(kept))) ? kept', 'kept ? kept', 'stopReasons'],
  ['the text of a refusal is shown', 'turn.mjs', "return done('refused');", "return done('refused', text);", 'stopReasons'],
  ['money is set aside after the call', 'turn.mjs', "    if (!await reserve()) return done('quota');   // the money is set aside BEFORE the call\n", '', 'capsAndMoney', ['turn.mjs', '    // The stop reason is read', "    if (!await reserve()) return done('quota');\n    // The stop reason is read"]],
  ['one reply may call any number of tools', 'turn.mjs', 'reply.calls.length > cfg.toolsPerReply || ', '', 'capsAndMoney'],
  ['one turn may call any number of tools', 'turn.mjs', ' || calls.length + reply.calls.length > cfg.toolsPerTurn', '', 'capsAndMoney'],
  ['a hung model is waited for', 'turn.mjs', 'AbortSignal.timeout(cfg.turnMs)', 'AbortSignal.timeout(60_000)', 'capsAndMoney'],
  ['tools run although a question was asked', 'turn.mjs', "    if (asked) return done(", "    if (asked) await Promise.all(reply.calls.map(async c => calls.push({ name: c.name, ...await runTool(ctx, c, tools) })));\n    if (asked) return done(", 'clarifyingQuestion'],
  ['tables of other turns can be opened', 'turn.mjs', 'calls = [], views = {},', 'calls = [], views = (globalThis.oldViews ??= {}),', 'namesAndTables'],
  ['an unknown table id crashes the screen', 'turn.mjs', 'Object.hasOwn(views, id)\n', 'true\n', 'namesAndTables'],
  ['the log keeps the question', 'turn.mjs', 'log: { modelCalls,', 'log: { question, modelCalls,', 'logIsQuiet'],
];
for (const [name, file, from, to, check, second] of BUGS) {
  test(`planted bug: ${name}`, async () => {
    const dir = mkdtempSync(join(tmpdir(), 'core-bug-'));
    try {
      cpSync(HERE, dir, { recursive: true });
      for (const [f, a, b] of [[file, from, to], ...(second ? [second] : [])]) {
        const path = join(dir, f);
        const code = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
        assert.equal(code.split(a).length, 2, 'the line to break was not found exactly once');
        writeFileSync(path, code.replace(a, () => b));
      }
      await assert.rejects(async () => checks[check](await load(dir)), { name: 'AssertionError' }, `${check} did not catch it`);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
}
