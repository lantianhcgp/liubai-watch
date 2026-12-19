import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const testsDir = path.join(root, 'tests');
const outDir = path.join(root, 'test-logs');
fs.mkdirSync(outDir, { recursive: true });

const files = fs.readdirSync(testsDir).filter((f) => f.endsWith('.test.mjs')).sort();
const summary = {
  generatedAt: new Date().toISOString(),
  node: process.version,
  totals: { files: files.length, tests: 0, pass: 0, fail: 0, skipped: 0 },
  files: [],
};
let log = '';

for (const file of files) {
  const res = spawnSync(process.execPath, ['--experimental-vm-modules', '--test', '--test-reporter=tap', path.join('tests', file)], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const output = (res.stdout || '') + (res.stderr || '');
  log += '===== ' + file + ' (exit ' + res.status + ') =====\n' + output + '\n';

  const entry = { file, exitCode: res.status, tests: 0, pass: 0, fail: 0, skipped: 0, failed: [], skippedTests: [] };
  const failureBlocks = output.split(/\n(?=not ok \d+ - )/);
  const isSubtestLine = (line) => /^\s*(not )?ok \d+ - /.test(line);
  for (const block of failureBlocks) {
    for (const line of block.split('\n')) {
      const m = line.match(/^\s*(not )?ok \d+ - (.+?)(?: # SKIP.*)?$/);
      if (!m) continue;
      const name = m[2].trim();
      const skippedMark = /^\s*ok \d+ - .* # SKIP/.test(line);
      entry.tests += 1;
      if (m[1]) { entry.fail += 1; entry.failed.push(name); }
      else if (skippedMark) { entry.skipped += 1; entry.skippedTests.push(name); }
      else entry.pass += 1;
    }
  }
  if (entry.tests === 0) {
    entry.tests = 1;
    if (res.status === 0) entry.pass = 1;
    else { entry.fail = 1; entry.failed.push(file); }
  }
  summary.totals.tests += entry.tests;
  summary.totals.pass += entry.pass;
  summary.totals.fail += entry.fail;
  summary.totals.skipped += entry.skipped;
  summary.files.push(entry);
  console.log(file + ': tests=' + entry.tests + ' pass=' + entry.pass + ' fail=' + entry.fail + ' skipped=' + entry.skipped + ' exit=' + res.status);
}

fs.writeFileSync(path.join(outDir, 'results.log'), log);
fs.writeFileSync(path.join(outDir, 'results.json'), JSON.stringify(summary, null, 2) + '\n');

function passedByFile(logText) {
  const map = new Map();
  let current = null;
  for (const line of logText.split(/\r?\n/)) {
    const head = line.match(/^===== (.+?) \(exit (\d+)\) =====$/);
    if (head) { current = head[1]; if (!map.has(current)) map.set(current, new Set()); continue; }
    const ok = line.match(/^\s*ok \d+ - (.+?)$/);
    if (ok && current && !/# SKIP/.test(line)) { map.get(current).add(ok[1].trim()); continue; }
    const custom = line.match(/^# PASS (.+)$/);
    if (custom && current) map.get(current).add(custom[1].trim());
  }
  return map;
}

function verifyAcceptanceMatrix(summary, logText) {
  const matrixPath = path.join(root, 'docs/acceptance-matrix.md');
  if (!fs.existsSync(matrixPath)) return [];
  const passed = passedByFile(logText);
  const byFile = new Map(summary.files.map((f) => [f.file, f]));
  const problems = [];
  let verifiedRows = 0, refs = 0;
  for (const line of fs.readFileSync(matrixPath, 'utf8').split(/\r?\n/)) {
    const row = line.match(/^\|\s*(\d+)\s*\|\s*(.+?)\s*\|\s*([^|]+?)\s*\|\s*(.+?)\s*\|$/);
    if (!row || row[3].trim() !== '已验证') continue;
    verifiedRows += 1;
    for (const ref of row[4].matchAll(/`tests\/([A-Za-z0-9._-]+\.test\.mjs)::([^`]+)`/g)) {
      refs += 1;
      const file = ref[1], name = ref[2].trim();
      const entry = byFile.get(file);
      if (!entry) { problems.push(`row ${row[1]}: cited file not executed: ${file}`); continue; }
      if (entry.exitCode !== 0 || entry.fail > 0) problems.push(`row ${row[1]}: cited file failed: ${file}`);
      if (entry.skippedTests.includes(name)) problems.push(`row ${row[1]}: cited test skipped: ${file}::${name}`);
      else if (!passed.get(file) || !passed.get(file).has(name)) problems.push(`row ${row[1]}: cited test did not pass: ${file}::${name}`);
    }
  }
  if (problems.length) {
    console.error('ACCEPTANCE_MATRIX_FAIL\n' + problems.join('\n'));
    return problems;
  }
  console.log(`ACCEPTANCE_MATRIX_OK verified_rows=${verifiedRows} test_refs=${refs}`);
  return [];
}

const matrixProblems = verifyAcceptanceMatrix(summary, log);
console.log('TOTAL tests=' + summary.totals.tests + ' pass=' + summary.totals.pass + ' fail=' + summary.totals.fail + ' skipped=' + summary.totals.skipped);
process.exit(summary.totals.fail || matrixProblems.length ? 1 : 0);
