// Self-tests for the code in lib/. Usage: node scripts/test.mjs
// The llama-bench text below is a made-up example in the real output format, not a real result.

import assert from 'node:assert/strict';
import { COLUMNS, parseCSV, toCSVLine, recordToRow, checkRow, STANDARD_MODEL } from '../lib/rows.js';
import { parseBench } from '../lib/bench.js';
import { makeSubmission, readSubmission, readSubmissionFile, submissionFileName, submissionText, trimOutput, newFileUrl } from '../lib/submission.js';

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; } catch (e) { console.error(`FAIL ${name}\n  ${e.message}`); process.exitCode = 1; }
}

const SAMPLE = `ggml_vulkan: Found 1 Vulkan devices:
ggml_vulkan: 0 = AMD Radeon(TM) Graphics (AMD proprietary driver) | uma: 1 | fp16: 1 | bf16: 0 | warp size: 64 | shared memory: 32768 | int dot: 1 | matrix cores: none
| model                          |       size |     params | backend    | ngl | fa |            test |                  t/s |
| ------------------------------ | ---------: | ---------: | ---------- | --: | -: | --------------: | -------------------: |
| llama 7B Q4_0                  |   3.56 GiB |     6.74 B | Vulkan     | 100 |  0 |           pp512 |         11.11 ± 0.11 |
| llama 7B Q4_0                  |   3.56 GiB |     6.74 B | Vulkan     | 100 |  0 |           tg128 |          2.22 ± 0.02 |
| llama 7B Q4_0                  |   3.56 GiB |     6.74 B | Vulkan     | 100 |  1 |           pp512 |         33.33 ± 0.33 |
| llama 7B Q4_0                  |   3.56 GiB |     6.74 B | Vulkan     | 100 |  1 |           tg128 |          4.44 ± 0.04 |

build: 5c0eb5ef (6290)
`;

const GOOD = {
  date: '2026-12-09', submitter: 'example-user', device: 'Example Laptop 15', cpu: 'AMD Ryzen 5 7530U',
  gpu: 'AMD Radeon Vega 7', gpu_kind: 'integrated', ram_gb: '16', ram_type: 'DDR4', ram_mts: '3200',
  ram_channels: '2', os: 'Windows 11', backend: 'Vulkan', driver: 'AMD proprietary driver',
  llama_build: '5c0eb5ef (6290)', model: STANDARD_MODEL, ngl: '100', flash_attn: '0',
  pp512: '11.11', tg128: '2.22', notes: 'plugged in, balanced power mode',
};
const TODAY = new Date('2026-12-09T12:00:00Z');

test('parses llama-bench output', () => {
  const r = parseBench(SAMPLE);
  assert.equal(r.build, '5c0eb5ef (6290)');
  assert.equal(r.gpu, 'AMD Radeon(TM) Graphics');
  assert.equal(r.driver, 'AMD proprietary driver');
  assert.equal(r.results.length, 2);
  assert.deepEqual(r.results[0], { model: STANDARD_MODEL, backend: 'Vulkan', ngl: '100', flash_attn: '0', pp512: '11.11', tg128: '2.22' });
  assert.equal(r.results[1].flash_attn, '1');
  assert.equal(r.results[1].tg128, '4.44');
});

test('parses CUDA device line and on/off flash attention', () => {
  const t = `Device 0: NVIDIA GeForce RTX 4060 Laptop GPU, compute capability 8.9, VMM: yes
| model | size | params | backend | ngl | fa | test | t/s |
| --- | --: | --: | --- | --: | -: | --: | --: |
| qwen2 7B Q4_K - Medium | 4.36 GiB | 7.62 B | CUDA | 99 | on | pp512 | 100.5 ± 1 |
| qwen2 7B Q4_K - Medium | 4.36 GiB | 7.62 B | CUDA | 99 | on | tg128 | 40.25 ± 1 |
build: abcdef1 (7000)`;
  const r = parseBench(t);
  assert.equal(r.gpu, 'NVIDIA GeForce RTX 4060 Laptop GPU');
  assert.equal(r.results.length, 1);
  assert.equal(r.results[0].flash_attn, '1');
  assert.equal(r.results[0].model, 'qwen2-7b-q4_k-medium');
});

test('a good row passes', () => {
  assert.deepEqual(checkRow(GOOD, TODAY), []);
});

test('bad rows are caught', () => {
  const bad = { ...GOOD, date: '2027-05-01', gpu_kind: 'igpu', ram_mts: '', backend: 'vulkan', pp512: 'fast', submitter: 'bad name' };
  const p = checkRow(bad, TODAY).join('\n');
  for (const word of ['date', 'gpu_kind', 'backend', 'pp512', 'submitter']) assert.match(p, new RegExp(`"${word}"`));
});

test('RAM details required only for shared-memory runs', () => {
  const discrete = { ...GOOD, gpu_kind: 'discrete', ram_type: '', ram_mts: '' };
  assert.deepEqual(checkRow(discrete, TODAY), []);
  assert.match(checkRow({ ...GOOD, ram_mts: '' }, TODAY).join(), /ram_mts/);
});

test('CSV round trip with commas and quotes', () => {
  const values = COLUMNS.map(c => GOOD[c]);
  values[COLUMNS.indexOf('notes')] = 'fan on "max", plugged in';
  const text = COLUMNS.join(',') + '\r\n' + toCSVLine(values) + '\r\n\r\n';
  const recs = parseCSV(text);
  assert.equal(recs.length, 2);
  assert.equal(recs[1].line, 2);
  assert.equal(recordToRow(recs[1].fields).notes, 'fan on "max", plugged in');
});

// GOOD also has columns that come from the output; makeSubmission ignores those.
const NOISY = 'load_backend: loaded Vulkan backend from C:\\Users\\Some Name\\ggml-vulkan.dll\r\n' + SAMPLE.replace(/\n/g, '\r\n');
const SUB = makeSubmission(GOOD, NOISY);

test('trimming keeps the numbers and drops private paths', () => {
  assert.deepEqual(parseBench(trimOutput(NOISY).join('\n')), parseBench(SAMPLE));
  assert.doesNotMatch(submissionText(SUB), /Some Name/);
});

test('a result file survives the trip through the GitHub link', () => {
  const name = submissionFileName(SUB), text = submissionText(SUB);
  assert.equal(name, 'example-user-example-laptop-15-vulkan-b6290.json');
  const url = new URL(newFileUrl('o/r', name, text));
  assert.equal(url.searchParams.get('filename'), 'data/results/' + name);
  assert.equal(url.searchParams.get('value'), text);
  const { rows, problems } = readSubmissionFile(name, url.searchParams.get('value'), TODAY);
  assert.deepEqual(problems, []);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], GOOD);
});

test('very long results fall back to a link without the text', () => {
  const url = new URL(newFileUrl('o/r', 'a.json', 'x'.repeat(9000)));
  assert.equal(url.searchParams.get('value'), null);
  assert.equal(url.searchParams.get('filename'), 'data/results/a.json');
});

test('broken result files are caught', () => {
  const name = submissionFileName(SUB);
  const problems = (n, t) => readSubmissionFile(n, t, TODAY).problems.join('\n');
  assert.match(problems(name, ''), /not valid JSON/);
  assert.match(problems(name, '[]'), /one \{/);
  assert.match(problems(name, 'null'), /one \{/);
  assert.match(problems('someone-else.json', submissionText(SUB)), /must start with your GitHub username/);
  assert.match(problems(name, submissionText({ ...SUB, tg128: '999' })), /"tg128" is not a known field/);
  assert.match(problems(name, submissionText({ ...SUB, ram_gb: 16 })), /"ram_gb" must be text/);
  assert.match(problems(name, submissionText({ ...SUB, llama_bench_output: 'text' })), /must be the list/);
  assert.match(problems(name, submissionText({ ...SUB, ram_mts: '' })), /ram_mts/);
  const noBuild = readSubmission(makeSubmission(GOOD, SAMPLE.replace(/build:.*/, '')), TODAY).problems;
  assert.equal(noBuild.length, 1);
  assert.match(noBuild[0], /build: …/);
});

console.log(process.exitCode ? 'Some tests failed.' : `All ${passed} tests passed.`);
