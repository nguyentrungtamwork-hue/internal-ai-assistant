// The fixed set of buttons the AI may press (templates/02). A tool calls the function the screen calls and passes the
// asker's session along. This file contains no query, and no argument accepts SQL, a table, a column, a URL or a path.
import { NoPermission, account, companyOrders, orderSummary, stockList } from './app.mjs';
import { LIMITS } from './config.mjs';

export class ToolError extends Error { constructor(code) { super(code); this.code = code; } }

const PERSON = { type: 'code', pattern: /^(?:EMP|MGR|WHS|ADM)\d{1,3}$/, hint: 'person code such as EMP1; leave out for the asker' };
const YEAR = { type: 'integer', min: LIMITS.minYear, max: LIMITS.maxYear, hint: 'leave out for the current year' };
const found = s => { if (!s) throw new ToolError('no_data_yet'); return s; };
const table = (columns, rows) => ({ columns, rows: rows.map(r => columns.map(c => r[c])) });
const ORDER_COLUMNS = ['received', 'delivered', 'cancelled', 'open'];

// `data` goes to the model: figures and codes only, no names and no free text. `view` is a table the server builds for
// the screen. `people` are the codes whose names the screen may show.
export const TOOLS = {
  get_orders: {
    purpose: "Number of orders received, delivered, cancelled and still open for ONE person in one year. Not for stock levels.",
    roles: ['employee', 'warehouse', 'admin'], args: { person: PERSON, year: YEAR },
    run({ db, session, me, year: thisYear }, { person = me.id, year = thisYear }) {
      const s = found(orderSummary(db, session, { person, year }));
      return { data: s, view: table(['person', 'year', ...ORDER_COLUMNS], [s]), people: [person] };
    },
  },
  get_company_orders: {
    purpose: 'Order counts for the whole company in one year. Not for one person.',
    roles: ['admin'], args: { year: YEAR },
    run({ db, session, year: thisYear }, { year = thisYear }) {
      const s = found(companyOrders(db, session, { year }));
      return { data: s, view: table(['year', ...ORDER_COLUMNS], [s]) };
    },
  },
  get_stock: {
    purpose: 'Stock levels in the warehouses the asker may see. `total` covers every matching line, even when `rows` is cut. Say which warehouses are in `scope`.',
    roles: ['warehouse', 'admin'],
    args: {
      item: { type: 'code', pattern: /^ITEM\d{1,4}$/, hint: 'item code such as ITEM1; leave out for all items' },
      warehouse: { type: 'code', pattern: /^WH-[A-Z]{1,10}$/, hint: 'warehouse code such as WH-NORTH; leave out for all of the asker\'s' },
    },
    run({ db, session, cfg }, args) {
      const { scope, total, rows } = stockList(db, session, { ...args, limit: cfg.rowsToView });
      const forModel = rows.slice(0, cfg.rowsToModel).map(({ item, warehouse, quantity }) => ({ item, warehouse, quantity }));
      return { data: { scope, total, rows: forModel, cut: total.lines > forModel.length }, view: table(['item', 'item_name', 'warehouse', 'quantity'], rows) };
    },
  },
  ask_user: {
    purpose: 'Ask one short clarifying question when the request is ambiguous. Ends the turn.',
    roles: ['employee', 'warehouse', 'admin'],
    args: { question: { type: 'text', max: 200, required: true }, options: { type: 'texts', maxItems: 3, max: 80, required: true } },
  },
};

const isText = (v, max) => typeof v === 'string' && v.trim() !== '' && v.length <= max;
const TYPES = {
  code: (v, r) => { const c = typeof v === 'string' ? v.trim().toUpperCase() : ''; return r.pattern.test(c) ? c : undefined; },
  integer: (v, r) => (Number.isInteger(v) && v >= r.min && v <= r.max ? v : undefined),
  text: (v, r) => (isText(v, r.max) ? v.trim() : undefined),
  texts: (v, r) => (Array.isArray(v) && v.length > 0 && v.length <= r.maxItems && v.every(x => isText(x, r.max)) ? v.map(x => x.trim()) : undefined),
};

// The server checks every argument itself. The provider's "strict" mode only reduces formatting mistakes.
// Returns clean arguments, or null when anything is missing, unknown, out of range or of the wrong type.
export function validate(spec, args) {
  if (args === null || typeof args !== 'object' || Array.isArray(args)) return null;
  if (Object.keys(args).some(k => !Object.hasOwn(spec, k))) return null;
  const out = {};
  for (const [name, rule] of Object.entries(spec)) {
    const given = Object.hasOwn(args, name) ? args[name] : undefined;
    if (given === undefined || given === null) { if (rule.required) return null; continue; }
    const clean = TYPES[rule.type](given, rule);
    if (clean === undefined) return null;
    out[name] = clean;
  }
  return out;
}

// The tool list IS the permission scope. It is chosen from the role the server just read, never from what the browser says.
export const toolsFor = (me, tools = TOOLS) => Object.fromEntries(Object.entries(tools).filter(([, t]) => t.roles.includes(me.role)));

const JSON_TYPE = {
  code: r => ({ type: 'string', description: r.hint }), integer: r => ({ type: 'integer', description: `${r.min} to ${r.max}; ${r.hint}` }),
  text: r => ({ type: 'string', description: `at most ${r.max} characters` }),
  texts: r => ({ type: 'array', items: { type: 'string' }, description: `at most ${r.maxItems} short options` }),
};
export const describe = tools => Object.entries(tools).map(([name, t]) => ({
  name, description: t.purpose,
  input_schema: {
    type: 'object', additionalProperties: false,
    properties: Object.fromEntries(Object.entries(t.args).map(([k, r]) => [k, JSON_TYPE[r.type](r)])),
    required: Object.entries(t.args).filter(([, r]) => r.required).map(([k]) => k),
  },
}));

export function within(promise, signal) {
  return new Promise((resolve, reject) => {
    const stop = () => reject(signal.reason);
    if (signal.aborted) { promise.catch(() => {}); return stop(); }
    signal.addEventListener('abort', stop, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', stop));
  });
}

// One call from the model. Whatever goes wrong, the model gets a fixed code, never an error text from inside the server.
export async function runTool(ctx, call, tools = TOOLS) {
  const me = account(ctx.db, ctx.session);   // read again: the model call before this may have taken a minute
  const mine = me ? toolsFor(me, tools) : {};
  if (!Object.hasOwn(mine, call.name)) return { error: 'not_on_the_list' };
  const args = validate(mine[call.name].args, call.args);
  if (!args) return { error: 'invalid_argument' };
  const key = JSON.stringify(args);
  const signal = AbortSignal.any([ctx.signal, AbortSignal.timeout(ctx.cfg.toolMs)]);
  try {
    return { key, ...await within(Promise.resolve().then(() => mine[call.name].run({ ...ctx, me, signal }, args)), signal) };
  } catch (e) {
    return { key, error: e instanceof NoPermission ? 'no_permission' : e instanceof ToolError ? e.code : signal.aborted ? 'timed_out' : 'failed' };
  }
}
