// Generates skills/internal-ai-assistant/references/ from PROCESS.md, SOURCES.md and templates/.
// node scripts/sync-skill.mjs           write the files
// node scripts/sync-skill.mjs --check   change nothing, fail if a file is out of date
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const out = new URL('skills/internal-ai-assistant/references/', root);
const read = path => readFileSync(new URL(path, root), 'utf8').replace(/\r\n/g, '\n');
const OWNER = '`references/00-for-the-project-owner.md`';
const SECTIONS = { 5: 'Cost and time', 6: 'Decisions the project owner must make', 7: 'What changes when you turn on a module' };

// Inside the skill the files sit side by side, so every pointer has to name the copy in references/.
const relink = s => s
  .replace(/templates\/(0\d-[a-z0-9-]+\.md)/g, 'references/$1')
  .replace(/templates\/(0\d)/g, 'references/$1')
  .replaceAll('`templates/`', '`references/`').replaceAll('`SOURCES.md`', '`references/SOURCES.md`')
  .replace(/PROCESS (?=(M\d|IV\.\d|`S\d-T\d+`|Step \d))/g, '`references/detailed-process.md` ')
  .replace(/^# references\/(0\d): /gm, '# Template $1: ')
  .replaceAll('(how to estimate: Part I, section I.5)', `(how to estimate: ${OWNER}, section "Cost and time")`)
  .replaceAll('(I.6 of the process)', `(${OWNER})`)
  .replace(/\(table I\.7\)/g, `(table "${SECTIONS[7]}", ${OWNER})`)
  .replace(/\btable I\.7\b/g, `the table "${SECTIONS[7]}" (${OWNER})`)
  .replace(/\bin I\.([56])\b/g, (_, n) => `in ${OWNER}, section "${SECTIONS[n]}"`)
  .replace(/\(I\.([56])\)/g, (_, n) => `(${OWNER}, "${SECTIONS[n]}")`)
  .replaceAll('## II.0 How to use this part', '## How to use this part');

const files = {};
for (const f of readdirSync(new URL('templates/', root)).filter(f => /^0.*\.md$/.test(f))) files[f] = relink(read(`templates/${f}`));
files['SOURCES.md'] = relink(read('SOURCES.md'));

const text = read('PROCESS.md');
const [, version, date] = text.match(/Version (\d+\.\d+(?:\.\d+)?), (\d{4}-\d\d-\d\d)/);

const body = relink(text.slice(text.indexOf('# PART II. TECHNICAL')));
const head = `# Detailed process: Parts II to IV

Extracted from the full process document (version ${version}, ${date}). Part I (for the project owner): the tables the AI session needs are copied in ${OWNER}. The † mark = a rule added during review; it does not describe any running system, and a rule without † is not necessarily proven either.

## Contents (line numbers in this file)

`;
const isHeading = l => /^#{1,2} /.test(l);
const before = head.split('\n').length - 1 + body.split('\n').filter(isHeading).length + 1;   // lines above the body
const contents = body.split('\n').flatMap((l, i) => (isHeading(l) ? [`${l.startsWith('## ') ? '  ' : ''}- ${l.replace(/^#+/, '').trim()} — line ${before + i + 1}`] : []));
files['detailed-process.md'] = `${head}${contents.join('\n')}\n\n${body}`;

let owner = text.slice(text.indexOf('## I.5 '), text.indexOf('## I.8 '));
for (const [n, title] of Object.entries(SECTIONS)) owner = owner.replaceAll(`## I.${n} ${title}`, `## ${title}`);
owner = relink(owner.replaceAll('read table I.7 before turning on a module', `read the table "${SECTIONS[7]}" (below) before turning on a module`))
  .split('\n').filter(l => !l.startsWith('| 12 | Whether to install')).join('\n').trimEnd();   // the skill is installed already
files['00-for-the-project-owner.md'] = `# For the project owner: cost, decisions, turning on modules

Copied verbatim from Part I of the full process document (version ${version}, ${date}) so the AI session can present it to the project owner without any file outside the skill.

${owner}
`;

for (const [name, content] of Object.entries(files)) {
  const lost = content.match(/(?<![\w-])(?:I\.[5-8]\b|PROCESS\b|templates\/)/);
  if (lost) { console.error(`${name}: "${lost[0]}" points outside the skill`); process.exitCode = 1; }
}
const extra = existsSync(out) ? readdirSync(out).filter(f => !Object.hasOwn(files, f)) : [];
if (process.argv.includes('--check')) {
  const stale = Object.keys(files).filter(f => !existsSync(new URL(f, out)) || readFileSync(new URL(f, out), 'utf8').replace(/\r\n/g, '\n') !== files[f]);
  for (const f of [...stale, ...extra]) console.error(`out of date: ${fileURLToPath(new URL(f, out))}`);
  if (stale.length + extra.length) { console.error('Run: node scripts/sync-skill.mjs'); process.exitCode = 1; } else console.log(`skill references: ${Object.keys(files).length} files up to date`);
} else {
  mkdirSync(out, { recursive: true });
  for (const [f, content] of Object.entries(files)) writeFileSync(new URL(f, out), content);
  console.log(`wrote ${Object.keys(files).length} files`);
  if (extra.length) console.error(`not generated, delete by hand if unused: ${extra.join(', ')}`);
}
