// Checks every result file in data/results/ (or the folder given as the first argument).
// Usage: node scripts/check.mjs [folder]
// Exit code 0 = everything fine, 1 = problems found.

import { existsSync } from 'node:fs';
import { loadResults } from './results.mjs';

const { rows, problems } = loadResults(process.argv[2] || 'data/results');
if (existsSync('data/results.csv')) {
  problems.push({ file: 'data/results.csv', msg: 'results are now one file each in data/results/. Use "Add your machine" on the site to make yours.' });
}
for (const { file, msg } of problems) {
  console.log(process.env.GITHUB_ACTIONS ? `::error file=${file},line=1::${msg}` : `${file}: ${msg}`);
}
if (problems.length) {
  console.log(`\n${problems.length} problem(s) found. See CONTRIBUTING.md for help.`);
  process.exit(1);
}
console.log(`OK: ${rows.length} result row(s)`);
