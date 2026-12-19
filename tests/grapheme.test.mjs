import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const common = fileURLToPath(new URL('../entry/src/main/js/MainAbility/common/', import.meta.url));
function loadFile(name, imports) {
  let result;
  const code = fs.readFileSync(common + name, 'utf8')
    .replace(/^import (\w+) from ['"]([^'"]+)['"];?$/gm, (_, n, p) => 'var ' + n + '=imports[' + JSON.stringify(p) + '];')
    .replace('export default', 'result=');
  const c = {imports, result, console, setTimeout, clearTimeout, Date, Math, JSON};
  vm.runInNewContext(code, c);
  return c.result;
}
const utf8 = loadFile('utf8.js', {});
const grapheme = loadFile('grapheme.js', {'./utf8': utf8});
const segmenter = new Intl.Segmenter('en', {granularity: 'grapheme'});

test('shared grapheme module matches Intl.Segmenter cluster boundaries', () => {
  const samples = [
    'a\u0301中👩🏽‍💻🇨🇳1️⃣👨‍👩‍👧‍👦क\u093f✈️',
    'a\n\u0301b',
    'a\r\n\u0301b',
    'a\r\u0301b',
    'a\u200d\nb',
    'a\u200d\r\nb',
    'a\r\n\u200d\n\u0301c',
    'a\r',
    ''
  ];
  for (const text of samples) {
    const expected = [...new Set([0, ...[...segmenter.segment(text)].map(s => s.index), text.length])].sort((a, b) => a - b);
    const got = [0];
    let i = 0;
    while (i < text.length) {
      const j = grapheme.next(text, i);
      assert.ok(j > i && j <= text.length, JSON.stringify(text));
      got.push(j);
      i = j;
    }
    assert.deepEqual(got, expected, JSON.stringify(text));
    for (let k = 0; k < got.length; k++) {
      assert.equal(grapheme.bound(text, got[k]), got[k]);
      assert.equal(grapheme.prev(text, got[k]), k === 0 ? 0 : got[k - 1], JSON.stringify(text) + ' @' + got[k]);
    }
  }
});

test('grapheme bound/prev clamp offsets and never split clusters', () => {
  const text = 'a\u0301👩🏽‍💻\r\n🇨🇳b';
  const edges = [0];
  for (let i = 0; i < text.length;) { i = grapheme.next(text, i); edges.push(i); }
  for (let i = 0; i <= text.length; i++) {
    const b = grapheme.bound(text, i);
    assert.ok(edges.includes(b));
    assert.ok(b <= i);
    if (b < i) assert.ok(edges[edges.indexOf(b) + 1] > i);
  }
  assert.equal(grapheme.bound(text, -5), 0);
  assert.equal(grapheme.bound(text, NaN), 0);
  assert.equal(grapheme.bound(text, Infinity), text.length);
  assert.equal(grapheme.prev(text, 0), 0);
  for (const e of edges.slice(1)) assert.equal(grapheme.prev(text, e), edges[edges.indexOf(e) - 1]);
  assert.equal(grapheme.prev(text, text.length + 10), edges[edges.length - 2]);
});

test('keyboard, session and reader share one grapheme implementation', () => {
  for (const name of ['keyboard.js', 'session.js', 'reader.js']) {
    const s = fs.readFileSync(common + name, 'utf8');
    assert.match(s, /import grapheme from '\.\/grapheme';/, name + ' must import shared grapheme module');
    assert.ok(!/function\s+(cp|combining|endCluster|step|mark|next)\s*\(/.test(s), name + ' must not redefine grapheme helpers');
  }
});
