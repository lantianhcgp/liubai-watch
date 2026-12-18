import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../entry/src/main/js/MainAbility/', import.meta.url);
const info = { windowWidth: 412, windowHeight: 484, screenShape: 'rect' };

function loadEdit(options = {}) {
  const timers = new Map();
  let nextTimer = 1;
  const setTimeout = (fn, ms) => { const id = nextTimer++; timers.set(id, { fn, ms }); return id; };
  const clearTimeout = id => { timers.delete(id); };
  let code = fs.readFileSync(new URL('pages/edit/edit.js', root), 'utf8');
  code = code
    .replace(/^import (\w+) from ['"]([^'"]+)['"];?$/gm, (_, n, p) => 'var ' + n + '=mocks[' + JSON.stringify(p) + '];')
    .replace('export default', 'result =');
  const calls = [];
  const state = { failInit: false, session: null };
  const shell = {
    init(p, cb) {
      p.ready = false;
      if (state.failInit) { p.message = 'device unavailable'; return; }
      p.w = info.windowWidth; p.h = info.windowHeight; p.ready = true; cb(info);
    },
    ensure(p, cb) { cb(null); },
    params() { return options.params || { action: 'new' }; },
    focus() {}, clear() {}, nav(p, n, q) { calls.push(['nav', n, q]); }
  };
  const layout = {
    editor(i, open) {
      calls.push(['editor', i, open]);
      return { hx: 10, hy: 20, hw: 200, hit: 46, keyX: 0, keyW: 300, keysY: 200, footX: 0, footW: 300, footY: 340, pad: 10, top: 70, bottom: 190, font: 22, lineHeight: 30, w: i.windowWidth, h: i.windowHeight, round: false, open };
    }
  };
  const line = text => ({ start: 0, end: text.length, text, x: 10, y: 20, width: 100, height: 30, font: 22 });
  const reader = {
    locate(text) { return { page: { start: 0, end: text.length, lines: [line(text)] }, index: 0 }; },
    count() { return 1; },
    measure(s) { return s.length * 10; },
    page(text) { return { start: 0, end: text.length, lines: [line(text)] }; }
  };
  const keyboards = [];
  const keyboard = {
    create(o) {
      const kb = {
        disposed: false,
        snapshot() { return { text: o.text, cursor: o.cursor, type: o.type, pinyin: o.pinyin, candidates: [], image: '/common/keyboard/common/0.png', sheetWidth: 446.5, sheetOffset: 0 }; },
        dispose() { kb.disposed = true; }
      };
      keyboards.push(kb);
      return kb;
    }
  };
  const session = {
    get() { return state.session; },
    set(s) { state.session = s; },
    clear() { state.session = null; },
    clipboardPut() { return true; },
    clipboardGet() { return ''; }
  };
  const drafts = [];
  const store = {
    load(id, cb) { calls.push(['load', id]); cb(null, { body: 'loaded body', created: 1, revision: 3 }); },
    draftGet(cb) { calls.push(['draftGet']); cb(null, options.draft || null); },
    draftPut(d, cb) { drafts.push(d); calls.push(['draftPut', d]); cb(null); },
    draftClear(cb) { calls.push(['draftClear']); cb(null); },
    save(r, cb) { calls.push(['save', r]); cb(null, { id: r.id || 'new' }); }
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
  const ctx = { mocks, result: null, console, setTimeout, clearTimeout, Date, Math, JSON };
  vm.runInNewContext(code, ctx);
  const page = ctx.result;
  Object.assign(page, JSON.parse(JSON.stringify(page.data)));
  return { page, state, calls, timers, drafts, keyboards };
}

test('editor keeps device info and paints body lines, caret and counter after init', () => {
  const { page: p, calls } = loadEdit();
  p.onInit();
  assert.deepEqual(JSON.parse(JSON.stringify(p.info)), info);
  assert.equal(p.ready, true);
  assert.equal(p.w, 412);
  assert.equal(p.h, 484);
  assert.equal(p.lines.length, 1);
  assert.equal(p.caretShow, true);
  assert.equal(p.caretX, 10);
  assert.equal(p.caretY, 20);
  assert.equal(p.caretH, 27);
  assert.equal(p.counter, '0 / 3072');
  assert.equal(p.viewCounter, '第 1 / 1 屏 · 点正文改位置');
  assert.ok(calls.some(c => c[0] === 'editor' && c[2] === true));
});

test('editor toggle re-measures from saved device info and retry clears stale geometry', () => {
  const { page: p, state, calls } = loadEdit();
  p.onInit();
  p.toggle();
  assert.equal(p.open, false);
  assert.ok(calls.some(c => c[0] === 'editor' && c[2] === false));
  assert.equal(p.lines.length, 1);
  state.failInit = true;
  p.retry();
  assert.equal(p.info, null);
  assert.equal(p.g, null);
  assert.equal(p.lines.length, 0);
  assert.equal(p.ready, false);
});

test('editor stops pending draft timer on hide and destroy and ignores late timer callbacks', () => {
  const { page: p, timers, drafts, keyboards } = loadEdit();
  p.onInit();
  assert.equal(timers.size, 1);
  p.onHide();
  assert.equal(timers.size, 0);
  p.onShow();
  p.onInit();
  assert.equal(timers.size, 1);
  const pending = [...timers.values()][0];
  p.onDestroy();
  assert.equal(timers.size, 0);
  pending.fn();
  assert.equal(drafts.length, 0);
  assert.equal(keyboards.length, 2);
  assert.equal(keyboards.every(k => k.disposed), true);
});
