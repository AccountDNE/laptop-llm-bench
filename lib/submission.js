// One result = one small JSON file in data/results/.
// It holds the machine details plus what llama-bench printed; the speeds are read from
// that output, so nobody types numbers by hand. Shared by the website and the scripts.

import { STANDARD_MODEL, checkRow } from './rows.js';
import { parseBench } from './bench.js';

// Everything the submitter fills in. The other columns come from the llama-bench output.
export const DETAILS = [
  'submitter', 'date', 'device', 'cpu', 'gpu', 'gpu_kind',
  'ram_gb', 'ram_type', 'ram_mts', 'ram_channels', 'os', 'driver', 'notes',
];
const OUTPUT = 'llama_bench_output';

// Keep only the lines that matter: graphics device, table, build. This also drops the
// "loaded backend from C:\Users\..." lines, which can contain the person's name.
export function trimOutput(text) {
  return String(text).split(/\r?\n/)
    .map(l => l.trim().replace(/\s+/g, ' '))
    .filter(l => /^(\||build:|Device \d+:|ggml_vulkan: \d+ =)/.test(l));
}

export function makeSubmission(details, output) {
  const sub = Object.fromEntries(DETAILS.map(k => [k, String(details[k] ?? '').trim()]));
  sub[OUTPUT] = trimOutput(output);
  return sub;
}

export function submissionText(sub) {
  return JSON.stringify(sub, null, 2) + '\n';
}

const slug = (s, max) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, max).replace(/^-+|-+$/g, '');

export function submissionFileName(sub) {
  const bench = parseBench((sub[OUTPUT] || []).join('\n'));
  const first = bench.results[0] || {};
  return [
    slug(sub.submitter, 39), slug(sub.device, 40), slug(first.backend || '', 10),
    first.model && first.model !== STANDARD_MODEL ? slug(first.model, 40) : '',
    'b' + (bench.build.match(/\((\d+)\)/)?.[1] || '0'),
  ].filter(Boolean).join('-') + '.json';
}

// Returns { rows, problems }. Problems are plain-English strings; none = the result is fine.
export function readSubmission(sub, today = new Date()) {
  if (!sub || typeof sub !== 'object' || Array.isArray(sub)) {
    return { rows: [], problems: ['the file must contain one { ... } block, as made by the site'] };
  }
  const problems = [];
  for (const k of Object.keys(sub)) {
    if (k !== OUTPUT && !DETAILS.includes(k)) problems.push(`"${k}" is not a known field`);
  }
  for (const k of DETAILS) {
    if (sub[k] !== undefined && typeof sub[k] !== 'string') problems.push(`"${k}" must be text in "quotes"`);
  }
  const output = sub[OUTPUT];
  if (!Array.isArray(output) || output.some(l => typeof l !== 'string')) {
    problems.push(`"${OUTPUT}" must be the list of lines llama-bench printed`);
  }
  if (problems.length) return { rows: [], problems };

  const bench = parseBench(output.join('\n'));
  if (!bench.results.length) problems.push('Could not find pp512 and tg128 results in the llama-bench output. Paste everything it printed.');
  if (!bench.build) problems.push('Could not find the "build: …" line at the end of the llama-bench output.');
  const details = Object.fromEntries(DETAILS.map(k => [k, sub[k] ?? '']));
  const rows = bench.results.map(r => ({ ...details, ...r, llama_build: bench.build }));
  // A missing build line is already reported above in friendlier words.
  for (const row of rows) for (const p of checkRow(row, today)) {
    if (!problems.includes(p) && (bench.build || !p.startsWith('"llama_build"'))) problems.push(p);
  }
  return { rows, problems };
}

// Checks one file from data/results/: its name, its JSON and its contents.
export function readSubmissionFile(name, text, today = new Date()) {
  let sub;
  try { sub = JSON.parse(text.replace(/^\ufeff/, '')); } catch (e) {
    return { rows: [], problems: [`this is not valid JSON (${e.message}). Easiest fix: make the file again on the site.`] };
  }
  const { rows, problems } = readSubmission(sub, today);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.json$/.test(name)) {
    problems.push('the file name may only use letters, digits, dots and dashes, and must end in .json');
  } else if (typeof sub?.submitter === 'string' && !name.toLowerCase().startsWith(sub.submitter.toLowerCase() + '-')) {
    problems.push(`the file name must start with your GitHub username: ${sub.submitter}-...`);
  }
  return { rows, problems };
}

// GitHub page that creates the file with everything filled in. Very long links are refused
// by GitHub, so then only the name is filled in and the text has to be pasted.
export function newFileUrl(repo, name, text, maxLength = 7500) {
  const base = `https://github.com/${repo}/new/main?filename=${encodeURIComponent('data/results/' + name)}`;
  const full = `${base}&value=${encodeURIComponent(text)}`;
  return full.length <= maxLength ? full : base;
}
