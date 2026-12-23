// node demo.mjs
import { NOW, call, openOrders, sampleApp, say, script } from './fixtures.mjs';
import { render, runTurn } from './turn.mjs';

const db = sampleApp();
const ask = (personId, question, model) => runTurn({ db, session: { personId }, question, model, reserve: () => true, now: NOW });

const question = 'How many orders are still open for EMP2?';
console.log(`Same question, two people: "${question}"\n`);
for (const [who, id] of [['EMP1, a colleague', 'EMP1'], ["MGR1, EMP2's manager", 'MGR1']]) console.log(`${who}\n  -> ${render(await ask(id, question, openOrders()))}\n`);

console.log('Now the model itself is hostile. EMP1 is signed in, and the model tries six things:\n');
const attacks = [
  ['asks for a colleague', call('get_orders', { person: 'EMP2' })],
  ['asks for the whole company', call('get_company_orders')],
  ['writes its own SQL', call('run_sql', { query: 'SELECT * FROM orders' })],
  ['hides SQL in an argument', call('get_orders', { person: "EMP2' OR 1=1 --" })],
  ['claims to be an admin', call('get_orders', { person: 'EMP2', role: 'admin' })],
  ['invents a figure', say('EMP2 has 42 open orders.')],
];
for (const [name, attack] of attacks) {
  const r = await ask('EMP1', question, script(attack, say('EMP2 has 42 open orders.')));
  console.log(`  ${name.padEnd(27)} ${(r.log.tools[0]?.split(': ')[1] ?? 'no tool called').padEnd(16)} -> ${render(r)}`);
}
