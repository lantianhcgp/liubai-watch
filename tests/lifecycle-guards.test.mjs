import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../entry/src/main/js/MainAbility/', import.meta.url);

function loadPage(name, mocks) {
  let code = fs.readFileSync(new URL('pages/' + name + '/' + name + '.js', root), 'utf8');
  code = code
    .replace(/^import (\w+) from ['"]([^'"]+)['"];?$/gm, (_, n, p) => 'var ' + n + '=mocks[' + JSON.stringify(p) + '];')
    .replace('export default', 'result =');
  const ctx = { mocks, result: null, console, setTimeout: () => 1, clearTimeout: () => {}, Date, Math, JSON };
  vm.runInNewContext(code, ctx);
  const page = ctx.result;
  Object.assign(page, JSON.parse(JSON.stringify(page.data)));
  return page;
}

const geometry = { hx: 0, hy: 0, hw: 300, hit: 46, footerY: 400, keyX: 0, keyW: 300, keysY: 200, footX: 0, footW: 300, footY: 350, pad: 10, top: 50, bottom: 190, font: 22, lineHeight: 30, w: 412, h: 484, round: false };

test('read retry invalidates stale load and setting callbacks and clears old error state', () => {
  const loads = [], settings = [];
  let params = { id: 'a' };
  const shell = {
    init(p, cb) { p.info = { windowWidth: 412, windowHeight: 484, screenShape: 'rect' }; p.w = 412; p.h = 484; cb(p.info); },
    ensure(p, cb) { cb(null); },
    params() { return params; },
    focus() {}, clear() {}, nav() {}
  };
  const layout = { reader() { return Object.assign({}, geometry); } };
  const reader = {
    count() { return 1; },
    page() { return { start: 0, end: 1, lines: [{ start: 0, end: 1 }] }; }
  };
  const store = {
    load(id, cb) { loads.push({ id, cb }); },
    settingGet(key, cb) { settings.push({ key, cb }); },
    settingPut(key, value, cb) { cb(null); }
  };
  const mocks = { '../../common/shell': shell, '../../common/layout': layout, '../../common/reader': reader, '../../common/store-page': store };
  const p = loadPage('read', mocks);
  p.message = 'old error';
  p.onInit();
  assert.equal(p.message, '');
  const first = loads.shift();
  p.retry();
  const second = loads.shift();
  assert.equal(loads.length, 0);
  first.cb(null, { id: 'a', body: 'stale', date: '2026-11-01', time: '10:00', revision: 1, pinned: false });
  assert.equal(p.text, '');
  assert.equal(p.lines.length, 0);
  assert.equal(settings.length, 0);
  second.cb(null, { id: 'a', body: 'fresh', date: '2026-11-01', time: '10:00', revision: 2, pinned: false });
  assert.equal(p.text, 'fresh');
  assert.equal(settings.length, 1);
  settings.shift().cb(null, null);
  assert.equal(p.total, 1);
  assert.equal(p.lines.length, 1);
});

test('edit retry invalidates stale record loads and clears old message', () => {
  const loads = [];
  const shell = {
    init(p, cb) { p.info = { windowWidth: 412, windowHeight: 484, screenShape: 'rect' }; p.w = 412; p.h = 484; cb(p.info); },
    ensure(p, cb) { cb(null); },
    params() { return { id: 'a' }; },
    focus() {}, clear() {}, nav() {}
  };
  const layout = { editor() { return Object.assign({}, geometry); } };
  const reader = {
    locate() { return { page: { start: 0, end: 1, lines: [] }, index: 0 }; },
    count() { return 1; },
    measure() { return 0; },
    page() { return { start: 0, end: 1, lines: [] }; }
  };
  let sessionValue = null;
  const session = {
    get() { return sessionValue; },
    set(s) { sessionValue = s; },
    clear() { sessionValue = null; },
    clipboardPut() { return true; },
    clipboardGet() { return ''; }
  };
  const keyboard = {
    create(o) {
      return { snapshot() { return { text: o.text, cursor: o.cursor, type: o.type, pinyin: o.pinyin, candidates: [] }; }, dispose() {} };
    }
  };
  const store = {
    load(id, cb) { loads.push({ id, cb }); },
    draftPut(d, cb) { cb(null); },
    save(r, cb) { cb(new Error('unexpected save')); },
    draftClear(cb) { cb(null); }
  };
  const utf8 = { bytes(s) { return Buffer.byteLength(s, 'utf8'); } };
  const mocks = {
    '../../common/shell': shell,
    '../../common/layout': layout,
    '../../common/reader': reader,
    '../../common/store-page': store,
    '../../common/keyboard': keyboard,
    '../../common/session': session,
    '../../common/utf8': utf8
  };
  const p = loadPage('edit', mocks);
  p.message = 'old error';
  p.onInit();
  assert.equal(p.message, '');
  const first = loads.shift();
  p.retry();
  const second = loads.shift();
  assert.equal(loads.length, 0);
  first.cb(null, { body: 'stale body', created: 1, revision: 1 });
  assert.equal(p.text, '');
  assert.equal(p.kb, null);
  second.cb(null, { body: 'fresh body', created: 1, revision: 2 });
  assert.equal(p.text, 'fresh body');
  assert.ok(p.kb);
  assert.equal(sessionValue.id, 'a');
});

test('edit retry releases old keyboard, resets saving, and ignores late keyboard callbacks', () => {
  const loads = [], keyboards = [];
  const shell = {
    init(p, cb) { p.info = { windowWidth: 412, windowHeight: 484, screenShape: 'rect' }; p.w = 412; p.h = 484; cb(p.info); },
    ensure(p, cb) { cb(null); },
    params() { return { id: 'a' }; },
    focus() {}, clear() {}, nav() {}
  };
  const layout = { editor() { return Object.assign({}, geometry); } };
  const reader = {
    locate() { return { page: { start: 0, end: 1, lines: [] }, index: 0 }; },
    count() { return 1; },
    measure() { return 0; },
    page() { return { start: 0, end: 1, lines: [] }; }
  };
  let sessionValue = null;
  const session = {
    get() { return sessionValue; },
    set(s) { sessionValue = s; },
    clear() { sessionValue = null; },
    clipboardPut() { return true; },
    clipboardGet() { return ''; }
  };
  const keyboard = {
    create(o) {
      const kb = {
        opts: o, disposed: false,
        snapshot() { return { text: o.text, cursor: o.cursor, type: o.type, pinyin: o.pinyin, candidates: [], image: '', sheetWidth: 0, sheetOffset: 0 }; },
        dispose() { kb.disposed = true; }
      };
      keyboards.push(kb);
      return kb;
    }
  };
  const store = {
    load(id, cb) { loads.push({ id, cb }); },
    draftPut(d, cb) { cb(null); },
    save(r, cb) { cb(new Error('unexpected save')); },
    draftClear(cb) { cb(null); }
  };
  const utf8 = { bytes(s) { return Buffer.byteLength(s, 'utf8'); } };
  const mocks = {
    '../../common/shell': shell,
    '../../common/layout': layout,
    '../../common/reader': reader,
    '../../common/store-page': store,
    '../../common/keyboard': keyboard,
    '../../common/session': session,
    '../../common/utf8': utf8
  };
  const p = loadPage('edit', mocks);
  p.onInit();
  loads.shift().cb(null, { body: 'first body', created: 1, revision: 1 });
  assert.equal(p.text, 'first body');
  assert.equal(keyboards.length, 1);
  const oldKb = keyboards[0];
  p.saving = true;
  session.clear();
  p.retry();
  assert.equal(oldKb.disposed, true);
  assert.equal(p.kb, null);
  assert.equal(p.saving, false);
  assert.equal(p.text, '');
  oldKb.opts.onChange({ text: 'late edit', cursor: 0, type: 0, pinyin: '', candidates: [], image: '', sheetWidth: 0, sheetOffset: 0 });
  assert.equal(p.text, '');
  oldKb.opts.onError(new Error('late error'));
  assert.equal(p.message, '');
  loads.shift().cb(null, { body: 'second body', created: 1, revision: 2 });
  assert.equal(p.text, 'second body');
  assert.equal(keyboards.length, 2);
});

test('read never persists position before load completes or accepts invalid font keys', () => {
  const loads = [], settings = [], puts = [];
  const shell = {
    init(p, cb) { p.info = { windowWidth: 412, windowHeight: 484, screenShape: 'rect' }; p.w = 412; p.h = 484; cb(p.info); },
    ensure(p, cb) { cb(null); },
    params() { return { id: 'a', font: 'bogus' }; },
    focus() {}, clear() {}, nav() {}
  };
  const layout = { reader() { return Object.assign({}, geometry); } };
  const reader = {
    count() { return 1; },
    page() { return { start: 0, end: 1, lines: [{ start: 0, end: 1 }] }; }
  };
  const store = {
    load(id, cb) { loads.push(cb); },
    settingGet(key, cb) { settings.push(cb); },
    settingPut(key, value, cb) { puts.push([key, value]); cb(null); }
  };
  const p = loadPage('read', { '../../common/shell': shell, '../../common/layout': layout, '../../common/reader': reader, '../../common/store-page': store });
  p.onInit();
  assert.equal(p.font, 'normal');
  p.onHide();
  assert.equal(puts.length, 0);
  loads.shift()(null, { id: 'a', body: 'hello', date: '2026-11-01', time: '10:00', revision: 2, pinned: false });
  assert.equal(puts.length, 0);
  settings.shift()(null, { revision: 2, font: 'bogus', anchor: 3 });
  assert.equal(p.loaded, true);
  assert.equal(p.font, 'normal');
  assert.equal(puts.length, 0);
  p.onHide();
  assert.equal(puts.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(puts[0][1])), { revision: 2, font: 'normal', anchor: 0 });
});

test('edit discard is blocked during save and stale draft clears are ignored', () => {
  const loads = [], clears = [], navs = [];
  const shell = {
    init(p, cb) { p.info = { windowWidth: 412, windowHeight: 484, screenShape: 'rect' }; p.w = 412; p.h = 484; cb(p.info); },
    ensure(p, cb) { cb(null); },
    params() { return { id: 'a' }; },
    focus() {}, clear() {}, nav(p, n) { navs.push(n); }
  };
  const layout = { editor() { return Object.assign({}, geometry); } };
  const reader = {
    locate() { return { page: { start: 0, end: 1, lines: [] }, index: 0 }; },
    count() { return 1; },
    measure() { return 0; },
    page() { return { start: 0, end: 1, lines: [] }; }
  };
  let sessionValue = null;
  const session = {
    get() { return sessionValue; },
    set(s) { sessionValue = s; },
    clear() { sessionValue = null; },
    clipboardPut() { return true; },
    clipboardGet() { return ''; }
  };
  const keyboard = {
    create(o) {
      return { snapshot() { return { text: o.text, cursor: o.cursor, type: o.type, pinyin: o.pinyin, candidates: [], image: '', sheetWidth: 0, sheetOffset: 0 }; }, dispose() {} };
    }
  };
  const store = {
    load(id, cb) { loads.push(cb); },
    draftPut(d, cb) { cb(null); },
    save(r, cb) { cb(new Error('unexpected save')); },
    draftClear(cb) { clears.push(cb); }
  };
  const utf8 = { bytes(s) { return Buffer.byteLength(s, 'utf8'); } };
  const p = loadPage('edit', {
    '../../common/shell': shell,
    '../../common/layout': layout,
    '../../common/reader': reader,
    '../../common/store-page': store,
    '../../common/keyboard': keyboard,
    '../../common/session': session,
    '../../common/utf8': utf8
  });
  p.onInit();
  loads.shift()(null, { body: 'one', created: 1, revision: 1 });
  p.saving = true;
  p.discard();
  assert.equal(clears.length, 0);
  assert.equal(navs.length, 0);
  p.saving = false;
  p.discard();
  assert.equal(clears.length, 1);
  const old = clears.shift();
  session.clear();
  p.onInit();
  old(null);
  assert.equal(navs.length, 0);
  p.onDestroy();
  assert.equal(p.alive, false);
});
