import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {FileHost, moduleFor, call} from './file-host.mjs';

const mainRoot = fileURLToPath(new URL('../entry/src/main/js/MainAbility/', import.meta.url));
const jsRoot = fileURLToPath(new URL('../entry/src/main/js/', import.meta.url));

function loadModule(file, imports, suffix = '') {
  const code = fs.readFileSync(file, 'utf8')
    .replace(/^import (\w+) from ['"]([^'"]+)['"];?$/gm, (_, n, p) => 'var ' + n + '=imports[' + JSON.stringify(p) + '];')
    .replace('export default', 'result=') + suffix;
  const c = {imports, result: null, console, setTimeout, clearTimeout, Date, Math, JSON};
  vm.runInNewContext(code, c);
  return c.result;
}

test('no regex .test( literals remain in any packaged source JS', () => {
  const files = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.js')) files.push(full);
    }
  })(jsRoot);
  assert.ok(files.length >= 19, 'scanned all MainAbility JS files');
  for (const file of files) {
    const hits = fs.readFileSync(file, 'utf8').split('.test(').length - 1;
    assert.equal(hits, 0, 'found .test( in ' + path.relative(jsRoot, file));
  }
});

const list = loadModule(mainRoot + 'common/list-page.js', {'./store-page': {}, './shell': {}, './layout': {}}, ';result.__metaRows=metaRows;');
const readPage = loadModule(mainRoot + 'pages/read/read.js', {
  '../../common/shell': {}, '../../common/layout': {}, '../../common/reader': {}, '../../common/store-page': {}
}, ';result.__dayOk=dayOk;result.__timeOk=timeOk;');

test('list-page validMonth/validDay keep exact ASCII shape and calendar boundaries', () => {
  for (const ok of ['0001-01', '2024-02', '2024-12', '9999-12']) assert.equal(list.validMonth(ok), ok);
  for (const bad of ['0000-01', '2024-00', '2024-13', '2024-1', '24-01', '2024-01-01', '2024/01', '2024-0a', '2024-0\u0660', '2024-000', null, undefined, 202401, {}]) {
    assert.throws(() => list.validMonth(bad), 'month ' + JSON.stringify(bad));
  }
  for (const ok of ['0001-01-01', '2024-02-29', '2000-02-29', '2024-12-31']) assert.equal(list.validDay(ok), ok);
  for (const bad of ['2023-02-29', '1900-02-29', '2024-02-30', '2024-00-01', '2024-13-01', '2024-1-01', '2024-01-1', '2024-01-01x', '2024/01/01', '2024-0a-01', '2024-01-0a', '\u0662\u0660\u0662\u0664-01-01', '', 20240101, null]) {
    assert.throws(() => list.validDay(bad), 'day ' + JSON.stringify(bad));
  }
});

test('list-page metadata time validation accepts only HH:MM in 00:00..23:59 ASCII form', () => {
  const item = time => ({id: 'a', date: '2026-11-01', time, title: 'T', preview: 'P', revision: 1, bytes: 1});
  for (const time of ['00:00', '01:09', '09:59', '10:00', '19:59', '20:00', '23:59']) {
    assert.equal(list.__metaRows([item(time)], 1).length, 1, 'time ' + time);
  }
  for (const time of ['24:00', '23:60', '2:00', '09:5', '09-00', '0a:00', '09:0a', '09:00:00', '', ' 09:00', '09:00 ', '\u0660\u0669:\u0660\u0660', 1200]) {
    assert.throws(() => list.__metaRows([item(time)], 1), 'time ' + JSON.stringify(time));
  }
});

test('read page dayOk/timeOk keep exact shape and calendar boundaries', () => {
  for (const ok of ['0001-01-01', '2024-02-29', '2000-02-29', '2024-12-31']) assert.equal(readPage.__dayOk(ok), true, ok);
  for (const bad of ['0000-01-01', '2023-02-29', '2024-02-30', '2024-00-01', '2024-13-01', '2024-1-01', '2024-01-1', '2024/01/01', '2024-01-01x', '\u0662\u0660\u0662\u0664-01-01', '2024-0a-01', '', null, undefined, 20240101]) {
    assert.equal(readPage.__dayOk(bad), false, 'day ' + JSON.stringify(bad));
  }
  for (const ok of ['00:00', '09:59', '19:59', '20:00', '23:59']) assert.equal(readPage.__timeOk(ok), true, ok);
  for (const bad of ['24:00', '23:60', '2:00', '09:5', '09-00', '0a:00', '09:0a', '09:00:00', '', ' 09:00', '09:00 ', '\u0660\u0669:\u0660\u0660', null, undefined, 1200]) {
    assert.equal(readPage.__timeOk(bad), false, 'time ' + JSON.stringify(bad));
  }
});

const common = mainRoot + 'common/';
const layout = loadModule(common + 'layout.js', {});
const utf8 = loadModule(common + 'utf8.js', {});
const grapheme = loadModule(common + 'grapheme.js', {'./utf8': utf8});
const reader = loadModule(common + 'reader.js', {'./layout': layout, './grapheme': grapheme});

test('reader title whitespace, wrapping spaces and trailing newline detection match regex semantics', () => {
  const g = {w: 412, h: 484, round: false, top: 130, bottom: 190, font: 24, lineHeight: 30, pad: 170};
  assert.equal(reader.page('Title\n\nBody', 0, g, {}).lines[0].font, g.font * 1.08);
  assert.equal(reader.page('Title\n\n\u200b', 0, g, {}).lines[0].font, g.font * 1.08);
  assert.equal(reader.page('Title\n\n \u3000\u00a0\t', 0, g, {}).lines[0].font, g.font);
  const narrow = {w: 200, h: 200, round: false, top: 50, bottom: 150, font: 24, lineHeight: 30, pad: 0};
  const edges = text => reader.page(text, 0, narrow, {}).lines.map(l => [l.start, l.end]);
  const ascii = edges('aaaaaaaaaa aaaaaaaaaa');
  const wide = edges('aaaaaaaaaa\u3000aaaaaaaaaa');
  const zeroWidth = edges('aaaaaaaaaa\u200baaaaaaaaaa');
  assert.ok(ascii.length > 1, 'narrow band must wrap');
  assert.deepEqual(wide, ascii, 'ideographic space wraps like ASCII space');
  assert.notDeepEqual(zeroWidth, ascii, 'zero-width space is not a wrap opportunity');
  assert.equal(reader.count('a\na\n', g, {editor: true}), 2);
  assert.equal(reader.count('a\na\r', g, {editor: true}), 2);
  assert.equal(reader.count('a\na\u2028', g, {editor: true}), 1);
  assert.equal(reader.count('a\na\u2029', g, {editor: true}), 1);
  assert.equal(reader.locate('a\na\n', 4, g, {editor: true, cursor: 4}).index, 1);
  assert.equal(reader.locate('a\na\u2028', 4, g, {editor: true, cursor: 4}).index, 0);
  const loc = reader.locate('a\n', 2, g, {editor: true, cursor: 2});
  assert.equal(loc.page.end, 2);
});

test('store validKey, whitespace body and filter/day/month shape checks match regex semantics', async t => {
  const host = await FileHost.temporary();
  const m = await moduleFor(host);
  t.after(async () => { m.store.dispose?.(); await host.cleanup(); });
  const s = m.store;
  await call(s, 'init');
  for (const id of ['a', 'Z9_-', 'a'.repeat(40)]) await call(s, 'save', {id, body: 'x'});
  for (const id of ['a'.repeat(41), 'a b', 'a.b', 'a/b', '\u00e9', '\u4e2d\u6587', 'a\nb', 'a\u0000b', 'a!']) {
    await assert.rejects(call(s, 'save', {id, body: 'x'}), 'id ' + JSON.stringify(id));
  }
  for (const body of [' ', '\n\t\r', '\u3000', '\u00a0', '\ufeff', '\u2000\u200a']) {
    await assert.rejects(call(s, 'save', {body}), 'body ' + JSON.stringify(body));
  }
  for (const body of ['a', '\u200b', '\u2060']) assert.ok(await call(s, 'save', {body}), 'body ' + JSON.stringify(body));
  assert.equal((await call(s, 'list', {})).items.length, 6);
  assert.equal((await call(s, 'list', {filter: 'all'})).items.length, 6);
  assert.equal((await call(s, 'list', {filter: 'pinned'})).items.length, 0);
  assert.equal((await call(s, 'list', {filter: 'trash'})).items.length, 0);
  for (const filter of ['unknown', 'ALL', 'all ', 1, true, ['x']]) {
    await assert.rejects(call(s, 'list', {filter}), 'filter ' + JSON.stringify(filter));
  }
  const saved = await call(s, 'save', {id: 'day-match', body: 'x', created: Date.UTC(2026, 10, 1, 12)});
  assert.equal((await call(s, 'list', {filter: 'day', day: saved.date})).items.length, 1);
  assert.equal((await call(s, 'list', {filter: 'month', month: saved.date.slice(0, 7)})).items.length, 1);
  for (const day of ['2026-1-01', '2026-01-1', '2026/01/01', '2026-01-01x', '\u0662\u0660\u0662\u0666-01-01', '', 20260101, undefined]) {
    await assert.rejects(call(s, 'list', {filter: 'day', day}), 'day ' + JSON.stringify(day));
  }
  for (const month of ['2026-1', '2026/01', '2026-01-01', '\u0662\u0660\u0662\u0666-01', '', 202601, undefined]) {
    await assert.rejects(call(s, 'list', {filter: 'month', month}), 'month ' + JSON.stringify(month));
  }
});

test('store pair ignores native errors mentioning Corrupt but keeps other read failures', async t => {
  const host = await FileHost.temporary();
  const m = await moduleFor(host);
  t.after(async () => { m.store.dispose?.(); await host.cleanup(); });
  await call(m.store, 'init');
  await call(m.store, 'save', {id: 'a', body: 'x'});
  const orig = host.readText.bind(host);
  const override = (suffix, message) => {
    host.readText = o => {
      if (o.uri.endsWith(suffix)) { o.fail?.(message, 300); return; }
      orig(o);
    };
  };
  override('/c0.json', 'Corrupt file');
  assert.equal((await call(m.store, 'list', {})).items.length, 1);
  override('/c0.json', 'disk failure');
  await assert.rejects(call(m.store, 'list', {}), /disk failure/);
  host.readText = orig;
});

function loadEdit() {
  const inserted = [];
  const navs = [];
  const clipboard = {};
  const kb = {
    snapshot() { return {text: '', cursor: 0, type: 0, pinyin: '', candidates: [], image: '', sheetWidth: 0, sheetOffset: 0}; },
    insert(s) { inserted.push(s); return true; },
    dispose() {}, move() {}, home() {}, end() {}, typeNext() {}, backspace() {}, newline() {}, space() {}, choose() {}, setText() {}, setCursor() {}
  };
  const mocks = {
    '../../common/shell': {init() {}, ensure() {}, params() { return {action: 'new'}; }, focus() {}, clear() {}, nav(p, n, q) { navs.push([n, q]); }},
    '../../common/layout': {editor() { return {}; }},
    '../../common/reader': {locate() { return {page: {start: 0, end: 0, lines: []}, index: 0};}, count() { return 1;}, measure() { return 0;}, hit() { return 0;}, page() { return {start: 0, end: 0, lines: []}; }},
    '../../common/store-page': {load() {}, save() {}, draftPut() {}, draftClear() {}, draftGet() {}},
    '../../common/keyboard': {create() { return { ...kb, snapshot: kb.snapshot, dispose() {}, setText() {}, setCursor() {} }; }},
    '../../common/session': {get() { return null;}, set() {}, clear() {}, clipboardGet(i) { return clipboard[i] || ''; }, clipboardPut() { return true; }},
    '../../common/utf8': {bytes(s) { return Buffer.byteLength(s, 'utf8'); }}
  };
  const code = fs.readFileSync(mainRoot + 'pages/edit/edit.js', 'utf8')
    .replace(/^import (\w+) from ['"]([^'"]+)['"];?$/gm, (_, n, p) => 'var ' + n + '=mocks[' + JSON.stringify(p) + '];')
    .replace('export default', 'result=');
  const c = {mocks, result: null, console, setTimeout, clearTimeout, Date, Math, JSON};
  vm.runInNewContext(code, c);
  const page = c.result;
  Object.assign(page, JSON.parse(JSON.stringify(page.data)));
  page.kb = kb;
  page.saving = true;
  page.info = null;
  page.gen = 1;
  page.alive = true;
  return {page, inserted, navs, clipboard};
}

test('edit stale message and dict error matching preserves exact anchored forms', () => {
  const {page: p} = loadEdit();
  const snap = (o = {}) => ({text: '', cursor: 0, type: 0, pinyin: '', candidates: [], image: '', sheetWidth: 0, sheetOffset: 0, ...o});
  for (const msg of ['LIMIT', 'UNICODE', 'GEOMETRY', 'PINYIN_LIMIT', '\u526a\u5207\u677f\u5185\u5bb9\u4e0d\u53ef\u7528', '\u590d\u5236\u8d85\u51fa\u5e94\u7528\u5185\u4e0a\u9650', '\u70b9\u6309\u5750\u6807\u4e0d\u53ef\u7528']) {
    p.message = msg; p.changed(snap()); assert.equal(p.message, '', 'stale ' + msg);
  }
  for (const msg of ['LIMITx', 'limit', 'LIMIT ', '\u526a\u5207\u677f\u5185\u5bb9\u4e0d\u53ef\u7528x']) {
    p.message = msg; p.changed(snap({text: 'x'})); assert.equal(p.message, msg, 'near miss ' + msg);
  }
  p.message = '\u5185\u5bb9\u4e0d\u80fd\u4e3a\u7a7a'; p.changed(snap({text: ' \u3000\n'})); assert.equal(p.message, '\u5185\u5bb9\u4e0d\u80fd\u4e3a\u7a7a');
  p.message = '\u5185\u5bb9\u4e0d\u80fd\u4e3a\u7a7a'; p.changed(snap({text: '\u200b'})); assert.equal(p.message, '');
  p.message = '\u5185\u5bb9\u4e0d\u80fd\u4e3a\u7a7a'; p.changed(snap({pinyin: 'z'})); assert.equal(p.message, '');
  p.dictErrorEmit = true; p.message = 'DICT_IO'; p.changed(snap({pinyin: 'n'})); assert.equal(p.message, 'DICT_IO');
  p.message = 'DICT_IO'; p.changed(snap()); assert.equal(p.message, '');
  for (const msg of ['DICT_', 'DICT_a', 'DICT_ABC9', 'XDICT_AB']) {
    p.dictErrorEmit = true; p.message = msg; p.changed(snap()); assert.equal(p.message, msg, 'near dict ' + msg);
  }
});

test('edit applyAction paste accepts only paste:0..paste:7 and paste', () => {
  const {page: p, inserted, clipboard} = loadEdit();
  for (let i = 0; i < 8; i++) clipboard[i] = 'clip' + i;
  p.message = '';
  p.applyAction('paste');
  assert.deepEqual(inserted, ['clip0']);
  inserted.length = 0;
  for (let i = 0; i < 8; i++) {
    p.message = '';
    p.applyAction('paste:' + i);
    assert.deepEqual(inserted, ['clip' + i], 'paste:' + i);
    assert.equal(p.message, '');
    inserted.length = 0;
  }
  for (const bad of ['paste:8', 'paste:', 'paste:00', 'paste:12', 'paste:a', 'paste:-1', 'paste:\uff17']) {
    p.message = '';
    p.applyAction(bad);
    assert.equal(inserted.length, 0, 'bad ' + bad);
    assert.match(p.message, /\u526a\u5207\u677f\u5185\u5bb9\u4e0d\u53ef\u7528/, bad);
  }
});

test('menu paste actions accept only a single digit 0..7 after paste:', () => {
  const navs = [];
  const clipboard = {};
  for (let i = 0; i < 8; i++) clipboard[i] = 'entry' + i;
  const session = {
    get() { return {id: 'a', text: 'x'}; },
    clipboardGet(i) { return clipboard[i] || ''; }
  };
  const def = loadModule(mainRoot + 'pages/menu/menu.js', {
    '../../common/shell': {nav(p, n, q) { navs.push([n, q]); }},
    '../../common/layout': {},
    '../../common/store-page': {},
    '../../common/session': session
  });
  const p = Object.assign(Object.create(def), {allowed: true, ready: true, busy: false, mode: 'tool', id: 'a', gen: 1, alive: true, message: ''});
  for (let i = 0; i < 8; i++) {
    p.message = '';
    p.choose('paste:' + i);
    assert.deepEqual(JSON.parse(JSON.stringify(navs.at(-1))), ['edit', {id: 'a', action: 'paste:' + i}], 'paste:' + i);
    assert.equal(p.message, '');
  }
  const before = navs.length;
  for (const bad of ['paste:8', 'paste:', 'paste:00', 'paste:12', 'paste:a', 'paste:-1', 'paste:\uff17', 'paste: 1']) {
    p.message = '';
    p.choose(bad);
    assert.equal(navs.length, before, 'bad ' + bad);
    assert.match(p.message, /\u526a\u5207\u677f\u5185\u5bb9\u4e0d\u53ef\u7528/, bad);
  }
});
