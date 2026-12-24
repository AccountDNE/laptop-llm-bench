// Reads every result file in data/results/. Used by check.mjs, build.mjs and serve.mjs.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { COLUMNS, rowKey, toCSVLine } from '../lib/rows.js';
import { readSubmissionFile } from '../lib/submission.js';

// Returns { rows, problems: [{ file, msg }] }.
export function loadResults(dir, today = new Date()) {
  const rows = [], problems = [], seen = new Map();
  for (const name of readdirSync(dir).sort()) {
    const file = `data/results/${name}`;
    if (!name.endsWith('.json')) { problems.push({ file, msg: 'only .json result files belong in this folder' }); continue; }
    const r = readSubmissionFile(name, readFileSync(join(dir, name), 'utf8'), today);
    for (const msg of r.problems) problems.push({ file, msg });
    for (const row of r.rows) {
      const key = rowKey(row);
      if (seen.has(key)) problems.push({ file, msg: `this result is already in ${seen.get(key)}` });
      else seen.set(key, file);
    }
    if (!r.problems.length) rows.push(...r.rows);
  }
  rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return { rows, problems };
}

export function resultsCSV(rows) {
  return [COLUMNS.join(','), ...rows.map(r => toCSVLine(COLUMNS.map(c => r[c])))].join('\n') + '\n';
}
