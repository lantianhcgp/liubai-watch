import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../entry/src/main/js/MainAbility/', import.meta.url));
function loadFile(file, imports) {
  let result;
  const code = fs.readFileSync(file, 'utf8')
    .replace(/^import (\w+) from ['"]([^'"]+)['"];?$/gm, (_, n, p) => 'var ' + n + '=imports[' + JSON.stringify(p) + '];')
    .replace('export default', 'result=');
  const c = {imports, result, console, setTimeout, clearTimeout, Date, Math, JSON};
  vm.runInNewContext(code, c);
  return c.result;
}
const utf8 = loadFile(root + 'common/utf8.js', {});
const grapheme = loadFile(root + 'common/grapheme.js', {'./utf8': utf8});
function fresh() { return loadFile(root + 'common/session.js', {'./utf8': utf8, './grapheme': grapheme}); }

test('clipboard rejects empty, non-string, invalid UTF8 and over-budget values', () => {
  const s = fresh();
  for (const bad of ['', null, undefined, 5, {}, '\ud800', '\udc00', 'x'.repeat(3073), '\ud83d\ude00'.repeat(769)]) {
    assert.equal(s.clipboardPut(bad), false, JSON.stringify(bad));
  }
  assert.equal(s.clipboardValues().length, 0);
  assert.equal(s.clipboardPut('a'.repeat(3072)), true);
  assert.equal(s.clipboardPut('a'), true);
  assert.equal(s.clipboardGet(0), 'a');
  assert.equal(s.clipboardGet(1), 'a'.repeat(3072));
});

test('clipboard dedupes, keeps at most eight entries and bounded total bytes', () => {
  const s = fresh();
  for (let i = 0; i < 10; i++) assert.equal(s.clipboardPut('item' + i), true);
  assert.equal(s.clipboardValues().length, 8);
  assert.equal(s.clipboardGet(0), 'item9');
  assert.equal(s.clipboardGet(7), 'item2');
  assert.equal(s.clipboardPut('item5'), true);
  assert.equal(s.clipboardGet(0), 'item5');
  assert.equal(s.clipboardValues().filter(x => x === 'item5').length, 1);
  for (let i = 0; i < 8; i++) assert.equal(s.clipboardPut(String(i) + 'b'.repeat(3070)), true);
  const total = s.clipboardValues().reduce((n, v) => n + utf8.bytes(v), 0);
  assert.ok(total <= 8192);
  assert.ok(s.clipboardValues().every(v => utf8.bytes(v) <= 3072));
  assert.equal(s.clipboardGet(99), '');
});

test('clipboard titles never split surrogate pairs or combining clusters', () => {
  const s = fresh();
  const text = '\ud83d\ude00'.repeat(15);
  assert.equal(s.clipboardPut(text), true);
  const item = s.clipboardList()[0];
  assert.equal(item.title.length % 2, 0);
  assert.equal(utf8.valid(item.title), true);
  assert.equal(item.title.length <= 20, true);
  assert.equal(item.title, '\ud83d\ude00'.repeat(10));
  assert.equal(item.bytes, utf8.bytes(text));
});

test('clipboard titles keep combining, keycap, flag, skin-tone and ZWJ clusters whole', () => {
  const s = fresh();
  const cases = [
    ['e\u0301'.repeat(15), 'e\u0301'.repeat(10)],
    ['1\ufe0f\u20e3'.repeat(15), '1\ufe0f\u20e3'.repeat(6)],
    ['\ud83c\udde8\ud83c\uddf3'.repeat(8), '\ud83c\udde8\ud83c\uddf3'.repeat(5)],
    ['\ud83d\udc4d\ud83c\udffd'.repeat(8), '\ud83d\udc4d\ud83c\udffd'.repeat(5)],
    ['\ud83d\udc68\u200d\ud83d\udc69'.repeat(8), '\ud83d\udc68\u200d\ud83d\udc69'.repeat(4)]
  ];
  for (const [text, expected] of cases) {
    assert.equal(s.clipboardPut(text), true);
    const item = s.clipboardList()[0];
    assert.equal(item.title, expected);
    assert.ok(item.title.length <= 20);
    assert.equal(utf8.valid(item.title), true);
    assert.equal(item.bytes, utf8.bytes(text));
  }
  const short = 'e\u0301';
  assert.equal(s.clipboardPut(short), true);
  assert.equal(s.clipboardList()[0].title, short);
});

test('bind only adopts known session API functions', () => {
  const s = fresh();
  let replaced = 0;
  const foreign = {
    get() { return {id: 'foreign'}; },
    set() { replaced++; },
    clipboardPut() { return 'not-a-bool'; },
    clipboardGet() { return 'foreign'; },
    clipboardList() { return []; },
    clipboardValues() { return ['foreign']; },
    clear() {},
    bind: 'broken',
    unrelated: () => 'nope',
    data: 'junk'
  };
  s.bind(foreign);
  s.bind(null);
  assert.deepEqual(JSON.parse(JSON.stringify(s.get())), {id: 'foreign'});
  s.set({id: 'a'});
  assert.equal(replaced, 1);
  assert.equal(s.unrelated, undefined);
  assert.equal(s.data, undefined);
  const clean = fresh();
  clean.bind({clipboardPut: 'broken', clipboardGet: 42, clipboardList: null, set: {}, bind: 'broken'});
  assert.equal(clean.clipboardPut('ok'), true);
  assert.equal(clean.clipboardGet(0), 'ok');
  assert.equal(clean.clipboardList().length, 1);
  assert.equal(typeof clean.bind, 'function');
});
