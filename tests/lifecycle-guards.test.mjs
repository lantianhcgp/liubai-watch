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

test('read rejects unfittable layout honestly without loading body or faking ready state', () => {
  let loads = 0;
  const shell = {
    init(p, cb) { p.w = 412; p.h = 484; p.ready = true; cb({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' }); },
    ensure() { throw new Error('must not continue after layout failure'); },
    params() { return { id: 'a' }; },
    focus() {}, clear() {}, nav() {}
  };
  const layout = { reader() { throw new Error('Reader window too small'); } };
  const store = { load() { loads++; } };
  const p = loadPage('read', { '../../common/shell': shell, '../../common/layout': layout, '../../common/reader': {}, '../../common/store-page': store });
  p.onInit();
  assert.equal(p.g, null);
  assert.equal(p.ready, false);
  assert.equal(p.w, 0);
  assert.equal(p.h, 0);
  assert.equal(p.loaded, false);
  assert.equal(loads, 0);
  assert.match(p.message, /尺寸不可用/);
});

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

test('read retry clears stale geometry and counters when device info fails', () => {
  const loads = [], settings = [];
  let failDevice = false;
  const shell = {
    init(p, cb) {
      if (failDevice) { p.ready = false; p.message = 'device failed'; return; }
      p.ready = true; p.w = 412; p.h = 484; cb({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' });
    },
    ensure(p, cb) { cb(null); },
    params() { return { id: 'a' }; },
    focus() {}, clear() {}, nav() {}
  };
  const layout = { reader() { return Object.assign({}, geometry); } };
  const reader = {
    count() { return 1; },
    page() { return { start: 0, end: 5, lines: [{ start: 0, end: 5 }] }; }
  };
  const store = {
    load(id, cb) { loads.push(cb); },
    settingGet(key, cb) { settings.push(cb); },
    settingPut(key, value, cb) { cb(null); }
  };
  const p = loadPage('read', { '../../common/shell': shell, '../../common/layout': layout, '../../common/reader': reader, '../../common/store-page': store });
  p.onInit();
  loads.shift()(null, { id: 'a', body: 'hello', date: '2026-11-01', time: '10:00', revision: 1, pinned: false });
  settings.shift()(null, null);
  assert.equal(p.loaded, true);
  assert.equal(p.hw, 300);
  assert.equal(p.footerY, 400);
  assert.equal(p.trackW, 111);
  assert.equal(p.progressW, 111);
  assert.equal(p.counter, '已读完 · 01 / 01');
  failDevice = true;
  p.retry();
  assert.equal(p.ready, false);
  assert.equal(p.w, 0); assert.equal(p.h, 0);
  assert.equal(p.hx, 0); assert.equal(p.hy, 0); assert.equal(p.hw, 0); assert.equal(p.hit, 46);
  assert.equal(p.footerY, 0); assert.equal(p.trackW, 0); assert.equal(p.trackX, 0);
  assert.equal(p.counter, ''); assert.equal(p.progressW, 0);
  assert.equal(p.date, ''); assert.equal(p.time, '');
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
  first.cb(null, { id: 'a', body: 'stale body', created: 1, revision: 1 });
  assert.equal(p.text, '');
  assert.equal(p.kb, null);
  second.cb(null, { id: 'a', body: 'fresh body', created: 1, revision: 2 });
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
  loads.shift().cb(null, { id: 'a', body: 'first body', created: 1, revision: 1 });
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
  loads.shift().cb(null, { id: 'a', body: 'second body', created: 1, revision: 2 });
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
    count() { return 5; },
    page(text, start) {
      const end = Math.min(text.length, start + 1);
      return { start, end, lines: [{ start, end, text: text.slice(start, end) }] };
    }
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
  assert.deepEqual(JSON.parse(JSON.stringify(puts[0][1])), { revision: 2, font: 'normal', anchor: 3 });
});

test('read sanitizes anchors, blocks menu before load, and clears page state on destroy', () => {
  const loads = [], settings = [], puts = [], navs = [];
  let params = { id: 'a', anchor: '12' };
  let deviceCalls = 0;
  const shell = {
    init(p, cb) { deviceCalls++; p.info = {}; p.w = 412; p.h = 484; cb(p.info); },
    ensure(p, cb) { cb(null); },
    params() { return params; },
    focus() {}, clear() {}, nav(p, n, q) { navs.push([n, q]); }
  };
  const layout = { reader() { return Object.assign({}, geometry); } };
  const reader = {
    count() { return 2; },
    page(text, start) {
      const end = Math.min(text.length, start + 4);
      return { start, end, lines: [{ start, end, text: text.slice(start, end), x: 0, y: 0, width: 10, height: 20, font: 22 }] };
    }
  };
  const store = {
    load(id, cb) { loads.push(cb); },
    settingGet(key, cb) { settings.push(cb); },
    settingPut(key, value, cb) { puts.push([key, value]); cb(null); }
  };
  const p = loadPage('read', { '../../common/shell': shell, '../../common/layout': layout, '../../common/reader': reader, '../../common/store-page': store });
  p.onInit();
  assert.equal(p.anchor, 0);
  p.more();
  assert.equal(navs.length, 0);
  assert.equal(puts.length, 0);
  loads.shift()(null, { id: 'a', body: 'x'.repeat(12), date: '2026-11-01', time: '10:00', revision: 3, pinned: false });
  settings.shift()(null, { revision: 3, font: 'compact', anchor: 'bogus' });
  assert.equal(p.anchor, 0);
  assert.equal(p.font, 'compact');
  p.turn(1);
  assert.equal(p.anchor, 4);
  p.more();
  assert.equal(navs.length, 1);
  assert.equal(navs[0][0], 'menu');
  assert.equal(navs[0][1].anchor, 4);
  p.onDestroy();
  assert.equal(p.page, null);
  assert.equal(p.g, null);
  const afterDestroy = puts.length;
  p.turn(1);
  assert.equal(puts.length, afterDestroy);
  assert.equal(navs.length, 1);
  const beforeShow = deviceCalls;
  params = { id: 'a', anchor: Infinity };
  p.onInit();
  assert.equal(p.anchor, 0);
  assert.equal(deviceCalls, beforeShow + 1);
});

test('destroyed menu refuses actions, font writes and device refresh', () => {
  const calls = [], navs = [], puts = [];
  const shell = {
    init(p, cb) { calls.push('init'); p.info = { windowWidth: 412, windowHeight: 484, screenShape: 'rect' }; p.w = 412; p.h = 484; cb(p.info); },
    ensure(p, cb) { cb(null); },
    params() { return { mode: 'read', id: 'a', anchor: 2, revision: 1 }; },
    focus() { calls.push('focus'); }, clear() {}, nav(p, n, q) { navs.push([n, q]); }
  };
  const layout = { home() { return Object.assign({}, geometry, { dockX: 0, dockY: 400, dockW: 412 }); }, shapeBand(a, b, c, d, e, f) { return { x: 0, width: 300 }; } };
  const store = {
    draftGet(cb) { cb(null, null); },
    settingPut(k, v, cb) { puts.push([k, v]); cb(null); },
    flag(id, f, cb) { cb(null); }, load(id, cb) { cb(null, { body: 'x' }); }
  };
  const session = { get() { return null; }, clipboardGet() { return ''; }, clipboardPut() { return true; }, clipboardList() { return []; } };
  const p = loadPage('menu', { '../../common/shell': shell, '../../common/layout': layout, '../../common/store-page': store, '../../common/session': session });
  p.onInit();
  p.onDestroy();
  assert.equal(p.allowed, false);
  assert.equal(p.ready, false);
  assert.equal(p.busy, false);
  const initCalls = calls.filter(x => x === 'init').length;
  const focusCalls = calls.filter(x => x === 'focus').length;
  p.onShow();
  p.activate('reader-start');
  p.choose('record');
  p.back();
  p.setFont('large');
  assert.equal(calls.filter(x => x === 'init').length, initCalls);
  assert.equal(calls.filter(x => x === 'focus').length, focusCalls);
  assert.equal(navs.length, 0);
  assert.equal(puts.length, 0);
});

test('menu onShow keeps failure honest instead of fabricating ready geometry', () => {
  const navs = [];
  const info = { windowWidth: 412, windowHeight: 484, screenShape: 'rect' };
  let fail = false;
  const shell = {
    init(p, cb) {
      p.ready = false;
      if (fail) { p.w = 0; p.h = 0; p.info = null; p.message = 'device failed'; return; }
      p.info = info; p.w = 412; p.h = 484; p.ready = true; p.message = ''; cb(info);
    },
    ensure(p, cb) { cb(null); },
    params() { return { mode: 'app' }; },
    focus() {}, clear() {}, nav(p, n, q) { navs.push([n, q]); }
  };
  const layout = { home() { return Object.assign({}, geometry, { dockX: 0, dockY: 400, dockW: 412 }); }, shapeBand() { return { x: 0, width: 300 }; } };
  const store = { draftGet(cb) { cb(null, null); } };
  const session = { get() { return null; }, clipboardGet() { return ''; }, clipboardPut() { return true; }, clipboardList() { return []; } };
  const p = loadPage('menu', { '../../common/shell': shell, '../../common/layout': layout, '../../common/store-page': store, '../../common/session': session });
  p.onInit();
  assert.equal(p.ready, true);
  fail = true;
  p.onShow();
  assert.equal(p.ready, false);
  assert.equal(p.w, 0);
  assert.equal(p.info, null);
  assert.equal(p.message, 'device failed');
  p.back();
  assert.equal(navs.length, 0);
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
  loads.shift()(null, { id: 'a', body: 'one', created: 1, revision: 1 });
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

function readFixture(readerOverrides, params) {
  const loads = [], settings = [], puts = [], navs = [], focuses = [];
  const shell = {
    init(p, cb) { p.ready = true; p.w = 412; p.h = 484; cb({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' }); },
    ensure(p, cb) { cb(null); },
    params() { return params || { id: 'a' }; },
    focus() { focuses.push(1); }, clear() {}, nav(p, n, q) { navs.push([n, q]); }
  };
  const layout = { reader() { return Object.assign({}, geometry); } };
  const reader = Object.assign({
    count() { return 2; },
    page(text, start) {
      const end = Math.min(text.length, start + 4);
      return { start, end, lines: [{ start, end, text: text.slice(start, end), x: 0, y: 0, width: 10, height: 20, font: 22 }] };
    }
  }, readerOverrides);
  const store = {
    load(id, cb) { loads.push(cb); },
    settingGet(key, cb) { settings.push(cb); },
    settingPut(key, value, cb) { puts.push([key, value]); cb(null); }
  };
  const p = loadPage('read', { '../../common/shell': shell, '../../common/layout': layout, '../../common/reader': reader, '../../common/store-page': store });
  return { p, loads, settings, puts, navs, focuses, reader };
}

test('read paging failures leave an honest retryable state instead of a half-ready page', () => {
  const record = { id: 'a', body: '01234567', date: '2026-11-01', time: '10:00', revision: 1, pinned: false };
  const countFixture = readFixture({ count() { throw new Error('glyph cannot fit without clipping'); } });
  const p = countFixture.p;
  p.onInit();
  countFixture.loads.shift()(null, record);
  countFixture.settings.shift()(null, null);
  assert.equal(p.ready, false);
  assert.equal(p.w, 0); assert.equal(p.h, 0); assert.equal(p.g, null);
  assert.equal(p.loaded, false); assert.equal(p.page, null); assert.equal(p.lines.length, 0);
  assert.equal(p.total, 0); assert.equal(p.counter, ''); assert.equal(p.progressW, 0);
  assert.equal(p.hx, 0); assert.equal(p.hy, 0); assert.equal(p.hw, 0); assert.equal(p.hit, 46);
  assert.equal(p.footerY, 0); assert.equal(p.trackW, 0); assert.equal(p.trackX, 0);
  assert.equal(p.date, ''); assert.equal(p.time, '');
  assert.match(p.message, /排版失败/);
  assert.equal(countFixture.focuses.length, 0);
  assert.equal(countFixture.puts.length, 0);
  p.more();
  assert.equal(countFixture.navs.length, 0);

  let failLocate = true;
  const locateFixture = readFixture({
    page(text, start) {
      if (failLocate && start === 4) throw new Error('Punctuation group cannot fit');
      const end = Math.min(text.length, start + 4);
      return { start, end, lines: [{ start, end, text: text.slice(start, end), x: 0, y: 0, width: 10, height: 20, font: 22 }] };
    }
  }, { id: 'a', anchor: 4 });
  const q = locateFixture.p;
  q.onInit();
  locateFixture.loads.shift()(null, record);
  locateFixture.settings.shift()(null, null);
  assert.equal(q.ready, false);
  assert.equal(q.loaded, false);
  assert.equal(q.page, null);
  assert.equal(q.lines.length, 0);
  assert.match(q.message, /排版失败/);
  assert.equal(locateFixture.puts.length, 0);
  failLocate = false;
  q.retry();
  locateFixture.loads.shift()(null, record);
  locateFixture.settings.shift()(null, null);
  assert.equal(q.ready, true);
  assert.equal(q.loaded, true);
  assert.equal(q.page.start, 4);
  assert.equal(q.index, 1);
  assert.equal(q.total, 2);
  assert.equal(q.counter, '已读完 · 02 / 02');
  assert.equal(q.message, '');
});

test('read turn failure keeps the current page, anchor and stored position intact', () => {
  let failNext = false, failPrev = false, stuck = false;
  const f = readFixture({
    page(text, start) {
      if (stuck) return { start, end: start, lines: [] };
      if (failNext && start === 4) throw new Error('Glyph cannot fit without clipping');
      if (failPrev && start === 0) throw new Error('Punctuation group cannot fit');
      const end = Math.min(text.length, start + 4);
      return { start, end, lines: [{ start, end, text: text.slice(start, end), x: 0, y: 0, width: 10, height: 20, font: 22 }] };
    }
  });
  const p = f.p;
  p.onInit();
  f.loads.shift()(null, { id: 'a', body: '01234567', date: '2026-11-01', time: '10:00', revision: 1, pinned: false });
  f.settings.shift()(null, null);
  assert.equal(p.index, 0);
  assert.equal(p.anchor, 0);

  failNext = true;
  p.turn(1);
  assert.match(p.message, /排版失败/);
  assert.equal(p.index, 0);
  assert.equal(p.page.start, 0);
  assert.equal(p.anchor, 0);
  assert.deepEqual(Array.from(p.starts), [0]);
  assert.equal(p.loaded, true);
  assert.equal(p.ready, true);
  assert.equal(f.puts.length, 0);

  failNext = false;
  p.turn(1);
  assert.equal(p.index, 1);
  assert.equal(p.page.start, 4);
  assert.equal(p.anchor, 4);
  assert.equal(p.message, '');
  assert.equal(f.puts.length, 1);
  assert.equal(f.puts[0][1].anchor, 4);

  stuck = true;
  p.turn(1);
  assert.equal(p.index, 1);
  assert.equal(f.puts.length, 1);

  stuck = false;
  failPrev = true;
  p.turn(-1);
  assert.match(p.message, /排版失败/);
  assert.equal(p.index, 1);
  assert.equal(p.page.start, 4);
  assert.equal(p.anchor, 4);
  assert.equal(f.puts.length, 1);

  failPrev = false;
  p.turn(-1);
  assert.equal(p.index, 0);
  assert.equal(p.page.start, 0);
  assert.equal(p.anchor, 0);
  assert.equal(f.puts.length, 2);
});

test('edit load, readiness and draft failures enter honest retryable loading state', () => {
  const keyboard = {
    create(o) {
      return { snapshot() { return { text: o.text, cursor: o.cursor, type: o.type, pinyin: o.pinyin, candidates: [], image: '', sheetWidth: 0, sheetOffset: 0 }; }, dispose() {} };
    }
  };
  const reader = {
    locate() { return { page: { start: 0, end: 1, lines: [] }, index: 0 }; },
    count() { return 1; }, measure() { return 0; },
    page() { return { start: 0, end: 1, lines: [] }; }
  };
  const session = { get() { return null; }, set() {}, clear() {}, clipboardPut() { return true; }, clipboardGet() { return ''; } };
  const utf8 = { bytes(s) { return Buffer.byteLength(s, 'utf8'); } };
  const build = (params, opts = {}) => {
    const mocks = [];
    const shell = {
      init(p, cb) { p.info = { windowWidth: 412, windowHeight: 484, screenShape: 'rect' }; p.w = 412; p.h = 484; p.ready = true; cb(p.info); },
      ensure(p, cb) { if (opts.ensurePending) mocks.push(['ensure', cb]); else cb(opts.ensureError || null); },
      params() { return params; }, focus() {}, clear() {}, nav() {}
    };
    const store = {
      load(id, cb) { if (opts.loads) opts.loads.push(cb); },
      draftGet(cb) { if (opts.drafts) opts.drafts.push(cb); },
      draftPut(d, cb) { cb(null); }, save(r, cb) { cb(new Error('unexpected save')); }, draftClear(cb) { cb(null); }
    };
    const p = loadPage('edit', {
      '../../common/shell': shell, '../../common/layout': { editor() { return Object.assign({}, geometry); } },
      '../../common/reader': reader, '../../common/store-page': store, '../../common/keyboard': keyboard,
      '../../common/session': session, '../../common/utf8': utf8
    });
    return { p, mocks };
  };
  const loads = [];
  const a = build({ id: 'x' }, { loads });
  a.p.onInit();
  loads.shift()(new Error('Record not found'));
  assert.equal(a.p.ready, false);
  assert.equal(a.p.kb, null);
  assert.equal(a.p.g, null);
  assert.equal(a.p.info, null);
  assert.equal(a.p.w, 0); assert.equal(a.p.h, 0);
  assert.match(a.p.message, /Record not found/);
  a.p.retry();
  loads.shift()(null, { id: 'x', body: 'ok', created: 1, revision: 1 });
  assert.equal(a.p.ready, true);
  assert.equal(a.p.text, 'ok');
  assert.ok(a.p.kb);

  const b = build({ id: 'y' }, { ensurePending: true });
  b.p.onInit();
  assert.equal(b.mocks.length, 1);
  b.mocks.shift()[1](new Error('app not ready'));
  assert.equal(b.p.ready, false);
  assert.equal(b.p.kb, null);
  assert.equal(b.p.w, 0); assert.equal(b.p.h, 0);
  assert.match(b.p.message, /app not ready/);

  const drafts = [];
  const c = build({ id: '', draft: true }, { drafts });
  c.p.onInit();
  drafts.shift()(new Error('disk error'));
  assert.equal(c.p.ready, false);
  assert.equal(c.p.kb, null);
  assert.match(c.p.message, /disk error/);

  const d = build({ id: '', draft: true }, { drafts });
  d.p.onInit();
  drafts.shift()(null, null);
  assert.equal(d.p.ready, false);
  assert.equal(d.p.kb, null);
  assert.match(d.p.message, /没有草稿/);
});

test('read load failure keeps header accessible and retry reloads the record', () => {
  const f = readFixture();
  const p = f.p;
  p.onInit();
  f.loads.shift()(new Error('Record not found'));
  assert.equal(p.ready, true);
  assert.equal(p.loaded, false);
  assert.match(p.message, /Record not found/);
  p.more();
  assert.equal(f.navs.length, 0);
  assert.equal(f.puts.length, 0);
  p.retry();
  assert.equal(f.loads.length, 1);
  f.loads.shift()(null, { id: 'a', body: '01234567', date: '2026-11-01', time: '10:00', revision: 1, pinned: false });
  f.settings.shift()(null, null);
  assert.equal(p.ready, true);
  assert.equal(p.loaded, true);
  assert.equal(p.message, '');
  assert.equal(p.lines.length, 1);
});

test('read negative route anchor does not override persisted reading position', () => {
  const f = readFixture(undefined, { id: 'a', anchor: -3 });
  const p = f.p;
  p.onInit();
  f.loads.shift()(null, { id: 'a', body: '0123456789', date: '2026-11-01', time: '10:00', revision: 2, pinned: false });
  f.settings.shift()(null, { revision: 2, font: 'compact', anchor: 4 });
  assert.equal(p.loaded, true);
  assert.equal(p.font, 'compact');
  assert.equal(p.page.start, 4);
  assert.equal(p.anchor, 4);
  assert.equal(p.paramAnchor, false);

  const frac = readFixture(undefined, { id: 'a', anchor: 4.7 });
  frac.p.onInit();
  frac.loads.shift()(null, { id: 'a', body: '0123456789', date: '2026-11-01', time: '10:00', revision: 2, pinned: false });
  frac.settings.shift()(null, { revision: 2, font: 'large', anchor: 8 });
  assert.equal(frac.p.loaded, true);
  assert.equal(frac.p.anchor, 4);
  assert.equal(frac.p.page.start, 4);
  assert.equal(frac.p.font, 'large');

  const start = readFixture(undefined, { id: 'a', anchor: -3, fromStart: true });
  start.p.onInit();
  start.loads.shift()(null, { id: 'a', body: '0123456789', date: '2026-11-01', time: '10:00', revision: 2, pinned: false });
  start.settings.shift()(null, { revision: 2, font: 'large', anchor: 8 });
  assert.equal(start.p.loaded, true);
  assert.equal(start.p.page.start, 0);
  assert.equal(start.p.font, 'large');
});

test('malformed read records fail honestly without settings writes or navigation', () => {
  const good = { id: 'a', body: '01234567', date: '2026-11-01', time: '10:00', revision: 1, pinned: false };
  const bads = [
    null, undefined, [], {},
    { ...good, body: 7 },
    { ...good, body: undefined },
    { ...good, date: '2026-99-01' },
    { ...good, date: '2026-02-30' },
    { ...good, date: '2026-11-1' },
    { ...good, date: 20261101 },
    { ...good, time: '24:00' },
    { ...good, time: '9:00' },
    { ...good, time: 1000 },
    { ...good, revision: 1.5 },
    { ...good, revision: -1 },
    { ...good, revision: '1' },
    { ...good, id: 'b' },
    { ...good, pinned: 'no' }
  ];
  for (const bad of bads) {
    const f = readFixture();
    const p = f.p;
    p.onInit();
    assert.equal(f.loads.length, 1);
    assert.doesNotThrow(() => f.loads.shift()(null, bad), 'malformed record must not throw: ' + JSON.stringify(bad));
    assert.equal(p.loaded, false);
    assert.equal(p.page, null);
    assert.equal(p.lines.length, 0);
    assert.equal(p.text, '');
    assert.equal(p.counter, '');
    assert.equal(p.total, 0);
    assert.equal(p.revision, 0);
    assert.equal(p.date, '');
    assert.equal(p.time, '');
    assert.match(p.message, /\u6b63\u6587\u6570\u636e\u635f\u574f/);
    assert.equal(f.settings.length, 0, 'malformed record must not read settings');
    assert.equal(f.puts.length, 0, 'malformed record must not write settings');
    p.more();
    p.turn(1);
    assert.equal(f.navs.length, 0);
    assert.equal(f.puts.length, 0);
  }
  const f = readFixture();
  const p = f.p;
  p.onInit();
  f.loads.shift()(null, { ...good, pinned: undefined });
  f.settings.shift()(null, null);
  assert.equal(p.loaded, true);
  assert.equal(p.pinned, false);
  assert.equal(p.message, '');
  assert.equal(p.page.start, 0);
});

test('hidden read page ignores late load focus until shown again', () => {
  const f = readFixture();
  const p = f.p;
  p.onInit();
  p.onHide();
  f.loads.shift()(null, { id: 'a', body: '01234567', date: '2026-11-01', time: '10:00', revision: 1, pinned: false });
  f.settings.shift()(null, null);
  assert.equal(p.loaded, true);
  assert.equal(f.focuses.length, 0, 'hidden read page must not schedule crown focus');
  p.onShow();
  assert.equal(f.focuses.length, 1);
});
