import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../entry/src/main/js/MainAbility/', import.meta.url));
const pages = ['index', 'read', 'edit', 'menu', 'history', 'day', 'trash'];

function hml(name) {
  return fs.readFileSync(path.join(root, 'pages', name, name + '.hml'), 'utf8');
}

test('approved V3 graphics replace text symbols in editor and navigation controls', () => {
  const edit = hml('edit');
  for (const symbol of ['&#x2022;', '&#x232B;', '&#x21B5;']) {
    assert.ok(!edit.includes(symbol), 'edit.hml must not fake a graphic with ' + symbol);
  }
  assert.match(edit, /\/common\/icons\/dots_gold\.png/, 'editor tools keeps the approved three-dot graphic');
  assert.match(edit, /\/common\/icons\/delete_warm\.png/, 'editor delete keys use the exact delete graphic');
  assert.match(edit, /\/common\/icons\/enter_warm\.png/, 'editor newline key uses the exact enter graphic');
  assert.match(edit, /space\.png/, 'approved V3 space key keeps original graphic');

  const history = hml('history');
  assert.ok(!history.includes('&#x203A;'), 'history.hml must not fake navigation arrows with text');
  assert.match(history, /monthNext[^>]*><image[^>]+right_warm\.png/);
  assert.match(history, /day-next[^>]*right_warm\.png/);

  const trash = hml('trash');
  assert.ok(!trash.includes('&#x2039;'), 'trash.hml must not fake the back arrow with text');
  assert.match(trash, /back_warm\.png/);
});

test('every literal /common image referenced by page HML exists', () => {
  let count = 0;
  for (const name of pages) {
    const source = hml(name);
    for (const m of source.matchAll(/src="(\/common\/[^"{}]+\.png)"/g)) {
      count += 1;
      const file = path.join(root, m[1].slice(1));
      assert.ok(fs.existsSync(file), name + '.hml references missing asset ' + m[1]);
    }
  }
  assert.ok(count > 0, 'expected literal /common image references in page HML');
});
