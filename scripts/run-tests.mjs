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
  const res = spawnSync(process.execPath, ['--experimental-vm-modules', '--test', path.join('tests', file)], {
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
console.log('TOTAL tests=' + summary.totals.tests + ' pass=' + summary.totals.pass + ' fail=' + summary.totals.fail + ' skipped=' + summary.totals.skipped);
process.exit(summary.totals.fail ? 1 : 0);
