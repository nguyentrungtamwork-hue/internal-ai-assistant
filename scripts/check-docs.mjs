// Fails when a document says something the repository no longer does: broken links and anchors, wrong counts, or quoted
// demo output that the demo does not print. node scripts/check-docs.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8').replace(/\r\n/g, '\n');
const problems = [];

// Links. Headings become anchors the way GitHub does it.
const documents = readdirSync(root, { recursive: true }).filter(f => f.endsWith('.md') && !f.split(sep).includes('.git'));
const outsideCode = s => s.replace(/^(`{3,}).*?^\1/gms, '').replace(/`[^`\n]*`/g, m => ' '.repeat(m.length));
const anchors = path => {
  const seen = new Map();
  return new Set(read(path).replace(/^(`{3,}).*?^\1/gms, '').split('\n').flatMap(l => {
    const title = l.match(/^#{1,6} (.*)$/)?.[1];
    if (title === undefined) return [];
    const slug = title.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}_\- ]/gu, '').replace(/ /g, '-');
    const n = seen.get(slug) ?? 0;
    seen.set(slug, n + 1);
    return [n ? `${slug}-${n}` : slug];
  }));
};
let links = 0;
for (const doc of documents) for (const [, target] of outsideCode(read(doc)).matchAll(/\]\(([^)\s]+)\)/g)) {
  if (/^[a-z]+:/i.test(target)) continue;
  links += 1;
  const [path, anchor] = target.split('#');
  const file = path ? join(dirname(doc), decodeURIComponent(path)) : doc;
  if (relative(root, join(root, file)).startsWith('..') || !existsSync(join(root, file))) problems.push(`${doc}: ${target} does not exist`);
  else if (anchor && !anchors(file).has(anchor)) problems.push(`${doc}: ${target} has no such heading`);
}

// Counts: every number a document states about the repository.
const count = (path, pattern) => read(path).match(pattern)?.length ?? 0;
const sample = dir => ({ checks: count(`examples/${dir}/checks.mjs`, /^export (async )?function /gm), bugs: count(`examples/${dir}/test.mjs`, /^ {2}\['/gm) });
const core = sample('core-lookup'), m1 = sample('m1-retrieval');
const gates = count('PROCESS.md', /^## Step \d\. /gm), templates = readdirSync(join(root, 'templates')).length;
for (const [path, ...sentences] of [
  ['README.md', `**${gates} gates**`, `## The ${gates} gates`, `**${templates} fill-in templates**`, `| ${templates} templates to fill in`, `${core.checks} checks, and ${core.bugs} planted bugs`, `${m1.checks} checks and ${m1.bugs} planted bugs`],
  ['examples/core-lookup/README.md', `${core.checks} checks, plus ${core.bugs} planted bugs`],
  ['examples/m1-retrieval/README.md', `${m1.checks} checks, plus ${m1.bugs} planted bugs`],
  ['CHANGELOG.md', `${templates} fill-in templates`],
]) for (const s of sentences) if (!read(path).includes(s)) problems.push(`${path}: expected to read "${s}"`);

// Quoted output.
const demo = execFileSync(process.execPath, ['--no-warnings', 'demo.mjs'], { cwd: join(root, 'examples/core-lookup'), encoding: 'utf8' }).replace(/\r\n/g, '\n');
const quoted = read('README.md').match(/```text\n( {2}asks for a colleague.*?)```/s)?.[1];
if (!quoted || !demo.includes(quoted)) problems.push('README.md: the quoted demo output is not what the demo prints');
const picture = read('assets/two-people.svg');
for (const [said, shown] of [["You don't have permission to view this.", "You don't have permission to view this."], ['9 open orders', '9 open orders']]) if (!demo.includes(said) || !picture.includes(shown.replaceAll("'", '&#x27;'))) problems.push(`assets/two-people.svg: "${shown}" does not match the demo`);

// One version everywhere.
const { version } = JSON.parse(read('.claude-plugin/plugin.json'));
for (const [path, text] of [['PROCESS.md', `Version ${version},`], ['README.md', `**Status: ${version}.**`], ['CHANGELOG.md', `## ${version} `], ['skills/internal-ai-assistant/SKILL.md', `**Version ${version} `]]) if (!read(path).includes(text)) problems.push(`${path}: version is not ${version}`);

if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; } else console.log(`${documents.length} documents, ${links} links, counts, quoted output and version ${version}: all match`);
