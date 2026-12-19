import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const root = process.cwd();
const acceptance = fs.readFileSync(path.join(root, 'docs/acceptance.md'), 'utf8');
const matrixPath = path.join(root, 'docs/acceptance-matrix.md');
const matrix = fs.readFileSync(matrixPath, 'utf8');

function acceptanceItems() {
  const items = [];
  for (const line of acceptance.split(/\r?\n/)) {
    const m = line.match(/^- \[[ x]\] (.+)$/);
    if (m) items.push(m[1].trim());
  }
  return items;
}

function matrixRows() {
  const rows = [];
  for (const line of matrix.split(/\r?\n/)) {
    const m = line.match(/^\|\s*(\d+)\s*\|\s*(.+?)\s*\|\s*([^|]+?)\s*\|\s*(.+?)\s*\|$/);
    if (m) rows.push({ n: Number(m[1]), item: m[2].trim(), status: m[3].trim(), evidence: m[4].trim() });
  }
  return rows;
}

function testNamesByFile() {
  const out = new Map();
  for (const f of fs.readdirSync(path.join(root, 'tests')).filter((x) => x.endsWith('.test.mjs')).sort()) {
    const src = fs.readFileSync(path.join(root, 'tests', f), 'utf8');
    const names = new Set();
    const re = /test\(\s*(['"])((?:\\.|(?!\1)[^\\])*)\1/g;
    let m;
    while ((m = re.exec(src))) names.add(m[2]);
    out.set(f, names);
  }
  return out;
}

test('acceptance matrix covers every acceptance item exactly once', () => {
  const items = acceptanceItems();
  assert.equal(items.length, 50, 'acceptance checklist item count changed');
  const rows = matrixRows();
  assert.equal(rows.length, items.length, 'matrix row count must match acceptance checklist');
  const byText = new Map();
  for (const item of items) byText.set(item, (byText.get(item) || 0) + 1);
  for (const row of rows) {
    assert.ok(byText.has(row.item), 'matrix item not in acceptance.md: ' + row.item);
    byText.set(row.item, byText.get(row.item) - 1);
  }
  for (const [item, left] of byText) {
    assert.equal(left, 0, 'acceptance item missing or duplicated in matrix: ' + item);
  }
  assert.deepEqual(rows.map((r) => r.n), items.map((_, i) => i + 1), 'matrix row numbers must be sequential 1..50');
});

test('acceptance matrix statuses and evidence are well formed', () => {
  const allowed = new Set(['已验证', '部分', '阻塞', '基线', '不适用']);
  const rows = matrixRows();
  for (const row of rows) {
    assert.ok(allowed.has(row.status), `row ${row.n}: invalid status "${row.status}"`);
    assert.ok(row.evidence.length > 0, `row ${row.n}: empty evidence`);
    if (row.status === '已验证') {
      const hasTestRef = /`tests\/[^`]+\.test\.mjs::[^`]+`/.test(row.evidence);
      const hasCiRef = /CI\s/ .test(row.evidence) || /run \d{6,}/.test(row.evidence);
      assert.ok(hasTestRef || hasCiRef, `row ${row.n}: 已验证 row must cite a real test or CI run`);
    }
  }
});

test('every test reference in the acceptance matrix resolves to an existing test', () => {
  const names = testNamesByFile();
  const refs = [...matrix.matchAll(/`(tests\/[A-Za-z0-9._-]+\.test\.mjs)::([^`]+)`/g)];
  assert.ok(refs.length >= 50, 'matrix should cite concrete tests, got only ' + refs.length);
  for (const m of refs) {
    const file = path.basename(m[1]);
    const name = m[2].trim();
    assert.ok(names.has(file), `referenced test file missing: ${m[1]}`);
    assert.ok(names.get(file).has(name), `referenced test name missing in ${file}: ${name}`);
  }
});

test('verified rows do not reference skipped external-reference test', () => {
  const rows = matrixRows();
  for (const row of rows) {
    if (row.status !== '已验证') continue;
    assert.ok(!row.evidence.includes('flash and keyboard assets match MIT reference copies'),
      `row ${row.n}: skipped external-reference test must not back a 已验证 row`);
  }
});

test('CI build workflow runs the node regression gate before compile and uploads results', () => {
  const build = fs.readFileSync(path.join(root, '.github/workflows/build.yml'), 'utf8');
  const gate = build.indexOf('run: node scripts/run-tests.mjs');
  const compile = build.indexOf('run: bash scripts/build.sh');
  assert.ok(gate > -1, 'build.yml must run node scripts/run-tests.mjs');
  assert.ok(compile > -1, 'build.yml must still run bash scripts/build.sh');
  assert.ok(gate < compile, 'regression gate must run before compile so failures block the build');
  assert.ok(build.includes('liubai-test-logs-${{ github.run_number }}'), 'build.yml must upload test-logs results');
});

test('runner forces TAP reporter so CI Node 24 output stays parseable', () => {
  const runner = fs.readFileSync(path.join(root, 'scripts/run-tests.mjs'), 'utf8');
  assert.ok(runner.includes("'--test-reporter=tap'"),
    'run-tests.mjs must pass --test-reporter=tap; Node 24 defaults to spec and the TAP parser finds no cases');
  const keyboard = fs.readFileSync(path.join(root, 'tests/keyboard.test.mjs'), 'utf8');
  assert.ok(/cache\.set\(id,promise\)/.test(keyboard),
    'keyboard loader must cache in-flight link promises; Node 24 rejects concurrently linked unlinked modules');
});
