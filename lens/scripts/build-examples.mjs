// Bundles every decision example in examples/<function>/<id>.json into one file the
// static showcase can load: demo/examples.json, sorted by function and then id. Each example
// is carried whole: its checks, its statistics and estimates, and its limits.
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'examples');
const target = join(root, 'demo', 'examples.json');

const FUNCTIONS = ['finance', 'sales', 'supply-chain', 'customer-operations', 'product-growth', 'people', 'marketing'];

function find(directory) {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) return find(path);
    return entry.endsWith('.json') ? [path] : [];
  });
}

const examples = find(source)
  .map((file) => JSON.parse(readFileSync(file, 'utf8')))
  .sort((a, b) => FUNCTIONS.indexOf(a.function) - FUNCTIONS.indexOf(b.function) || a.id.localeCompare(b.id));

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify({ version: 1, functions: FUNCTIONS, examples })}\n`);

// The three kinds of case, counted as the site states them: checks, statistics and estimates
// (the example's `estimates`, each labelled Statistic or Estimate), and limits.
const count = (key) => examples.reduce((sum, example) => sum + (example[key]?.length ?? 0), 0);
const checks = count('checks');
const estimates = count('estimates');
const limits = count('limits');
console.log(`examples.json     ${examples.length} examples, ${checks + estimates + limits} cases (${checks} checks, ${estimates} statistics and estimates, ${limits} limits)`);
