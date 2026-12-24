// Builds the website into _site/, including data/results.csv made from data/results/*.json.
// Usage: node scripts/build.mjs   (GitHub runs this after every merge)

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { loadResults, resultsCSV } from './results.mjs';

const { rows, problems } = loadResults('data/results');
if (problems.length) {
  console.error('Not building: run "node scripts/check.mjs" and fix the problems first.');
  process.exit(1);
}
rmSync('_site', { recursive: true, force: true });
mkdirSync('_site/data', { recursive: true });
for (const f of ['index.html', 'app.js', 'style.css', 'lib']) cpSync(f, `_site/${f}`, { recursive: true });
writeFileSync('_site/data/results.csv', resultsCSV(rows));
console.log(`Built _site/ with ${rows.length} result row(s)`);
