import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../entry/src/main/js/MainAbility/', import.meta.url);
const info = { windowWidth: 412, windowHeight: 484, screenShape: 'rect' };

function loadEdit(options = {}) {
  const timers = new Map();
  let nextTimer = 1;
  const setTimeout = (fn, ms) => { const id = nextTimer++; timers.set(id, { fn: () => { timers.delete(id); fn(); }, ms }); return id; };
  const clearTimeout = id => { timers.delete(id); };
  let code = fs.readFileSync(new URL('pages/edit/edit.js', root), 'utf8');
  code = code
    .replace(/^import (\w+) from ['"]([^'"]+)['"];?$/gm, (_, n, p) => 'var ' + n + '=mocks[' + JSON.stringify(p) + '];')
    .replace('export default', 'result =');
  const calls = [];
  const focuses = [];
  const state = { failInit: false, throwLayout: false, draftFail: false, draftClearFail: false, saveFail: false, session: null };
  const shell = {
    init(p, cb) {
      p.ready = false;
      if (state.failInit) { p.message = 'device unavailable'; return; }
      p.w = info.windowWidth; p.h = info.windowHeight; p.ready = true; cb(info);
    },
    ensure(p, cb) { cb(null); },
    params() { return options.params || { action: 'new' }; },
    focus() { focuses.push(1); }, clear() {}, nav(p, n, q) { calls.push(['nav', n, q]); }
  };
  const layout = {
    editor(i, open) {
      calls.push(['editor', i, open]);
      if (state.throwLayout) throw new Error('Editor window too small');
      return { hx: 10, hy: 20, hw: 200, hit: 46, keyX: 0, keyW: 300, keysY: 200, footX: 0, footW: 300, footY: 340, pad: 10, top: 70, bottom: 190, font: 22, lineHeight: 30, w: i.windowWidth, h: i.windowHeight, round: false, open };
    }
  };
  const line = text => ({ start: 0, end: text.length, text, x: 10, y: 20, width: 100, height: 30, font: 22 });
  const reader = {
    locate(text) { return { page: { start: 0, end: text.length, lines: [line(text)] }, index: 0 }; },
    count() { return 1; },
    measure(s) { return s.length * 10; },
    hit(s, x) { return Math.min(s.length, Math.floor(x / 10)); },
    page(text, anchor) { const s = typeof anchor === 'number' && isFinite(anchor) ? Math.max(0, Math.min(text.length, Math.floor(anchor))) : 0; const t = text.slice(s); return { start: s, end: text.length, lines: [line(t)] }; }
  };
  const keyboards = [];
  const keyboard = {
    create(o) {
      const kb = {
        disposed: false,
        snapshot() { return { text: o.text, cursor: o.cursor, type: o.type, pinyin: o.pinyin, candidates: [], image: '/common/keyboard/common/0.png', sheetWidth: 446.5, sheetOffset: 0 }; },
        setCursor(c) { o.cursor = c; if (typeof o.onChange === 'function') o.onChange(kb.snapshot()); },
        setText(t) { o.text = t; },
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
    load(id, cb) { calls.push(['load', id]); if (options.loadQueue) { options.loadQueue.push(cb); return; } cb(null, { id, body: 'loaded body', created: 1, revision: 3 }); },
    draftGet(cb) { calls.push(['draftGet']); cb(null, options.draft || null); },
    draftPut(d, cb) { drafts.push(d); calls.push(['draftPut', d]); if (state.draftFail) cb(new Error('disk full')); else cb(null); },
    draftClear(cb) { calls.push(['draftClear']); if (state.draftClearFail) cb(new Error('draft clear failed')); else cb(null); },
    save(r, cb) { calls.push(['save', r]); if (options.saveQueue) { options.saveQueue.push(cb); return; } if (state.saveFail) cb(new Error('disk full')); else cb(null, { id: r.id || 'new' }); }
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
  return { page, state, calls, timers, drafts, keyboards, focuses };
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
  assert.equal(p.w, 0);
  assert.equal(p.h, 0);
  assert.equal(p.counter, '');
  assert.equal(p.viewCounter, '');
  assert.equal(p.caretShow, false);
  assert.equal(p.caretX, 0);
  assert.equal(p.caretY, 0);
  assert.equal(p.caretH, 22);
  assert.equal(p.image, '');
  assert.equal(p.typeImage, '');
  assert.equal(p.sheetWidth, 0);
  assert.equal(p.sheetOffset, 0);
  assert.equal(p.hx, 0);
  assert.equal(p.hy, 0);
  assert.equal(p.hw, 0);
  assert.equal(p.hit, 46);
  assert.equal(p.keyX, 0);
  assert.equal(p.keyW, 0);
  assert.equal(p.keysY, 0);
  assert.equal(p.footX, 0);
  assert.equal(p.footW, 0);
  assert.equal(p.footY, 0);
  assert.equal(p.spaceW, 44);
  assert.equal(p.cursor, 0);
  assert.equal(p.type, 0);
  assert.equal(p.open, true);
});

test('editor flushes pending draft on hide and stops late timer callbacks after destroy', () => {
  const { page: p, timers, drafts, keyboards } = loadEdit();
  p.onInit();
  assert.equal(timers.size, 1);
  p.onHide();
  assert.equal(timers.size, 0);
  assert.equal(drafts.length, 1, 'hiding flushes the pending debounced draft instead of dropping it');
  assert.equal(drafts[0].body, '');
  p.onShow();
  assert.equal(timers.size, 0, 'healthy hide does not schedule a redundant retry on show');
  p.onInit();
  assert.equal(timers.size, 1);
  const pending = [...timers.values()][0];
  p.onDestroy();
  assert.equal(timers.size, 0);
  pending.fn();
  assert.equal(drafts.length, 1, 'late timer callback after destroy must not write');
  assert.equal(keyboards.length, 2);
  assert.equal(keyboards.every(k => k.disposed), true);
});

test('editor hides with typed edits, keeps draft failure honest and retries after show', () => {
  const { page: p, timers, drafts, state, keyboards } = loadEdit();
  p.onInit();
  p.text = 'typed before background';
  p.kb.snapshot = () => ({ text: 'typed before background', cursor: 20, type: 0, pinyin: '' });
  p.changed(p.kb.snapshot());
  assert.equal(timers.size, 1);
  state.draftFail = true;
  p.onHide();
  assert.equal(timers.size, 0);
  assert.equal(drafts.length, 1);
  assert.equal(drafts[0].body, 'typed before background');
  assert.match(p.message, /草稿未存/, 'failed hide flush must not claim success');
  state.draftFail = false;
  p.onShow();
  assert.equal(timers.size, 1, 'show reschedules a retry after a failed hidden flush');
  assert.equal(drafts.length, 1, 'retry wait is debounced, not an immediate duplicate write');
  [...timers.values()][0].fn();
  assert.equal(drafts.length, 2);
  assert.equal(drafts[1].body, 'typed before background');
  assert.equal(p.message, '', 'successful retry clears the stale draft failure');
  assert.equal(keyboards.length, 1);
});

test('editor rejects unfittable layout honestly and retry recovers real geometry', () => {
  const { page: p, state, keyboards } = loadEdit();
  state.throwLayout = true;
  p.onInit();
  assert.equal(p.ready, false);
  assert.equal(p.w, 0);
  assert.equal(p.h, 0);
  assert.equal(p.info, null);
  assert.equal(p.g, null);
  assert.equal(p.kb, null);
  assert.equal(keyboards.length, 0);
  assert.match(p.message, /尺寸不可用/);
  state.throwLayout = false;
  p.retry();
  assert.equal(p.ready, true);
  assert.equal(p.w, 412);
  assert.equal(p.h, 484);
  assert.ok(p.g);
  assert.equal(p.lines.length, 1);
  assert.equal(keyboards.length, 1);
  assert.match(p.message, /^$/);
});

test('editor rejects corrupt draft metadata honestly without booting a keyboard', () => {
  for (const bad of [{id: 'x'}, {id: 'x', body: 42}, {id: 'x', text: 7}, {id: 'x', body: 'a', text: 'b'}, {id: 'x', body: 'a', text: 3}]) {
    const { page: p, keyboards, calls } = loadEdit({ params: { draft: true }, draft: bad });
    p.onInit();
    assert.equal(p.ready, false);
    assert.equal(p.info, null);
    assert.equal(p.g, null);
    assert.equal(p.kb, null);
    assert.equal(p.w, 0);
    assert.equal(p.h, 0);
    assert.equal(keyboards.length, 0);
    assert.match(p.message, /草稿损坏/);
    assert.equal(calls.filter(c => c[0] === 'nav').length, 0);
  }
});

test('editor sanitizes legacy draft and session fields instead of trusting them', () => {
  const legacyDraft = { id: 'd1', body: 'hello', cursor: -5, type: 'cn', pinyin: 7, open: 'no', viewAnchor: 'x', original: 12, created: 'bad' };
  const a = loadEdit({ params: { draft: true }, draft: legacyDraft });
  a.page.onInit();
  assert.equal(a.page.ready, true);
  assert.equal(a.page.id, 'd1');
  assert.equal(a.page.text, 'hello');
  assert.equal(a.page.cursor, 0);
  assert.equal(a.page.type, 0);
  assert.equal(a.page.pinyin, '');
  assert.equal(a.page.open, true);
  assert.equal(a.page.anchor, 0);
  assert.equal(a.page.created, undefined);
  assert.equal(a.keyboards.length, 1);

  const b = loadEdit({ params: { id: 'rec1' } });
  b.state.session = { id: 'rec1', text: 'cached body', cursor: -3, type: 9, pinyin: 5, open: 'bad', created: 'x', original: 9, viewAnchor: -1 };
  b.page.onInit();
  assert.equal(b.page.ready, true);
  assert.equal(b.page.id, 'rec1');
  assert.equal(b.page.text, 'cached body');
  assert.equal(b.page.cursor, 0);
  assert.equal(b.page.type, 0);
  assert.equal(b.page.pinyin, '');
  assert.equal(b.page.open, true);
  assert.equal(b.page.anchor, 0);
  assert.equal(b.page.created, undefined);
  assert.equal(b.calls.filter(c => c[0] === 'load').length, 0);
});

test('editor ignores corrupt cached session and falls back to store or a fresh record', () => {
  const a = loadEdit({ params: { id: 'rec1' } });
  a.state.session = { id: 'rec1', text: 123 };
  a.page.onInit();
  assert.equal(a.page.ready, true);
  assert.equal(a.page.id, 'rec1');
  assert.equal(a.page.text, 'loaded body');
  assert.equal(a.calls.filter(c => c[0] === 'load').length, 1);
  assert.equal(a.calls.find(c => c[0] === 'load')[1], 'rec1');
  assert.equal(a.keyboards.length, 1);

  const b = loadEdit({ params: {} });
  b.state.session = { id: '', text: 5 };
  b.page.onInit();
  assert.equal(b.page.ready, true);
  assert.equal(b.page.id, '');
  assert.equal(b.page.text, '');
  assert.equal(b.page.cursor, 0);
  assert.equal(b.calls.filter(c => c[0] === 'load').length, 0);
  assert.equal(b.keyboards.length, 1);

  const c = loadEdit({ params: { id: 'rec2' } });
  c.state.session = { id: 'other', text: 'wrong record' };
  c.page.onInit();
  assert.equal(c.page.id, 'rec2');
  assert.equal(c.page.text, 'loaded body');
  assert.equal(c.calls.filter(c => c[0] === 'load').length, 1);
});

test('editor draft write failure is honest and later draft/save callbacks stay real', () => {
  const { page: p, timers, drafts, state, calls } = loadEdit();
  p.onInit();
  const first = [...timers.values()][0];
  state.draftFail = true;
  first.fn();
  assert.equal(drafts.length, 1);
  assert.match(p.message, /草稿未存/);
  assert.equal(p.text, '');
  state.draftFail = false;
  p.kb.snapshot = () => ({ text: p.text, cursor: 0, type: 0, pinyin: '' });
  p.text = 'updated';
  p.queueDraft();
  assert.equal(timers.size, 1);
  [...timers.values()][0].fn();
  assert.equal(drafts.length, 2);
  assert.equal(drafts[1].body, 'updated');
  assert.equal(p.message, '', 'successful auto draft clears the stale draft failure');
  state.draftFail = true;
  p.leaveDraft();
  assert.equal(p.saving, false);
  assert.match(p.message, /草稿没存上/);
  assert.equal(calls.filter(c => c[0] === 'nav').length, 0);
  state.draftFail = false;
  p.text = 'updated again';
  p.queueDraft();
  assert.equal(timers.size, 1);
  [...timers.values()][0].fn();
  assert.equal(drafts.length, 4);
  assert.equal(drafts[3].body, 'updated again');
  assert.equal(p.message, '', 'successful auto draft clears the stale leave failure');
  p.leaveDraft();
  assert.equal(calls.at(-1)[0], 'nav');
  assert.equal(calls.at(-1)[1], 'index');
});

test('failed explicit leave-draft reschedules real draft retry and hide flushes it', () => {
  const { page: p, timers, drafts, state, calls } = loadEdit();
  p.onInit();
  [...timers.values()][0].fn();
  assert.equal(drafts.length, 1);
  p.kb.setText('changed text');
  p.kb.setCursor(7);
  p.changed(p.kb.snapshot());
  assert.equal(timers.size, 1);
  state.draftFail = true;
  p.leaveDraft();
  assert.equal(p.saving, false);
  assert.match(p.message, /草稿没存上/);
  assert.equal(calls.filter(c => c[0] === 'nav').length, 0);
  assert.equal(drafts.length, 2);
  assert.equal(drafts[1].body, 'changed text');
  assert.equal(timers.size, 1, 'failed leave-draft must re-arm the debounced draft retry');
  state.draftFail = false;
  [...timers.values()][0].fn();
  assert.equal(drafts.length, 3);
  assert.equal(drafts[2].body, 'changed text');
  assert.equal(p.message, '', 'successful debounced retry clears the leave failure');
  state.draftFail = true;
  p.kb.setText('changed again');
  p.changed(p.kb.snapshot());
  p.leaveDraft();
  assert.match(p.message, /草稿没存上/);
  assert.equal(timers.size, 1);
  p.onHide();
  assert.equal(timers.size, 0);
  assert.equal(drafts.length, 5, 'hide flushes the re-armed draft instead of dropping it');
  assert.match(p.message, /草稿未存/);
  state.draftFail = false;
  p.onShow();
  assert.equal(timers.size, 1, 'show reschedules after a failed hidden flush');
  [...timers.values()][0].fn();
  assert.equal(drafts.length, 6);
  assert.equal(drafts[5].body, 'changed again');
  assert.equal(p.message, '');
});

test('editor show retries debounced draft for explicit leave failure message', () => {
  const { page: p, timers } = loadEdit();
  p.onInit();
  [...timers.values()][0].fn();
  assert.ok(p.kb);
  p.message = '草稿没存上：disk full';
  assert.equal(timers.size, 0);
  p.onShow();
  assert.equal(timers.size, 1, 'show must retry explicit leave-draft failure without waiting for new input');
});

test('dict errors clear only after a new healthy keyboard state, not during the error emit', () => {
  const snap = (o = {}) => ({ text: '', cursor: 0, type: 0, pinyin: '', candidates: [], image: '/common/keyboard/common/0.png', sheetWidth: 446.5, sheetOffset: 0, ...o });
  const { page: p } = loadEdit();
  p.onInit();
  p.dictErrorEmit = true;
  p.message = 'DICT_IO';
  p.changed(snap({ pinyin: 'ni' }));
  assert.equal(p.message, 'DICT_IO', 'the error emit itself must stay visible');
  assert.equal(p.dictErrorEmit, false);
  p.changed(snap({ pinyin: 'nih' }));
  assert.equal(p.message, '', 'next key must clear the stale dict error before lookup settles');
  p.dictErrorEmit = true;
  p.message = 'DICT_DATA';
  p.changed(snap());
  assert.equal(p.message, 'DICT_DATA');
  p.changed(snap({ text: 'a', cursor: 1 }));
  assert.equal(p.message, '', 'healthy empty-pinyin state clears the stale dict error');
  p.dictErrorEmit = true;
  p.message = 'DICT_TIMEOUT';
  p.changed(snap({ pinyin: 'ni' }));
  p.message = 'DICT_TIMEOUT';
  p.changed(snap({ pinyin: 'ni', candidates: [{ text: '你', matchLength: 2 }] }));
  assert.equal(p.message, '', 'real candidates clear the stale dict error');
});

test('failed save re-queues the latest snapshot and hiding flushes it as a draft', () => {
  const { page: p, timers, drafts, state } = loadEdit();
  p.onInit();
  p.text = 'unsaved body';
  p.kb.setText('unsaved body');
  p.kb.setCursor(7);
  p.changed(p.kb.snapshot());
  assert.equal(timers.size, 1);
  state.saveFail = true;
  p.save();
  assert.equal(p.saving, false);
  assert.match(p.message, /没存上/);
  assert.equal(timers.size, 1, 'save failure must re-schedule the draft snapshot');
  p.onHide();
  assert.equal(timers.size, 0);
  assert.equal(drafts.length, 1);
  assert.equal(drafts[0].body, 'unsaved body');
  assert.equal(drafts[0].cursor, 7);
});

test('picking a body line re-queues the draft with the new cursor', () => {
  const { page: p, timers, drafts } = loadEdit();
  p.onInit();
  p.text = 'hello world';
  p.kb.setText('hello world');
  p.changed(p.kb.snapshot());
  [...timers.values()][0].fn();
  assert.equal(timers.size, 0);
  p.pickLine(0, { globalX: 45 });
  assert.equal(p.open, true);
  assert.equal(p.cursor, 3);
  assert.equal(timers.size, 1);
  [...timers.values()][0].fn();
  assert.equal(drafts.at(-1).cursor, 3);
  assert.equal(drafts.at(-1).body, 'hello world');
});

test('editor restores zero view anchor instead of falling back to the cursor page', () => {
  const draft = loadEdit({ params: { draft: true }, draft: { id: 'd1', body: 'long body', cursor: 5, viewAnchor: 0, open: false } });
  draft.page.onInit();
  assert.equal(draft.page.ready, true);
  assert.equal(draft.page.cursor, 5);
  assert.equal(draft.page.anchor, 0);

  const cached = loadEdit({ params: { id: 'rec1' } });
  cached.state.session = { id: 'rec1', text: 'cached body', cursor: 7, type: 0, pinyin: '', open: false, viewAnchor: 0 };
  cached.page.onInit();
  assert.equal(cached.page.ready, true);
  assert.equal(cached.page.cursor, 7);
  assert.equal(cached.page.anchor, 0);

  const missing = loadEdit();
  missing.state.session = { id: '', text: 'cached body', cursor: 7, type: 0, pinyin: '', open: true };
  missing.page.onInit();
  assert.equal(missing.page.anchor, 0, 'missing view anchor follows the cursor page from real layout');
});

test('unchanged save reports draft clear failure and retry completes navigation', () => {
  const { page: p, state, calls } = loadEdit({ params: { id: 'rec1' } });
  p.onInit();
  assert.equal(p.text, 'loaded body');
  state.draftClearFail = true;
  p.save();
  assert.equal(p.saving, false);
  assert.match(p.message, /草稿未清除.*draft clear failed/);
  assert.equal(calls.filter(c => c[0] === 'nav').length, 0);
  assert.equal(p.id, 'rec1');
  assert.equal(state.session && state.session.id, 'rec1', 'failed clear keeps the editing session available');
  state.draftClearFail = false;
  p.save();
  assert.equal(p.saving, false);
  assert.equal(calls.at(-1)[0], 'nav');
  assert.equal(calls.at(-1)[1], 'read');
  assert.equal(calls.at(-1)[2].id, 'rec1');
  assert.equal(state.session, null);
});

test('editor tools navigation is fenced while save is pending and resumes after failure', () => {
  const saveQueue = [];
  const { page: p, calls, state } = loadEdit({ params: { action: 'new' }, saveQueue });
  p.onInit();
  p.text = 'hello body';
  p.kb.setText('hello body');
  p.changed(p.kb.snapshot());
  p.save();
  assert.equal(p.saving, true);
  const navsBefore = calls.filter(c => c[0] === 'nav').length;
  p.tools();
  assert.equal(calls.filter(c => c[0] === 'nav').length, navsBefore, 'tools must not leave while save is pending');
  assert.equal(state.session && state.session.text, 'hello body');
  saveQueue.shift()(new Error('disk full'));
  assert.equal(p.saving, false);
  assert.match(p.message, /没存上/);
  p.tools();
  assert.equal(calls.at(-1)[0], 'nav');
  assert.equal(calls.at(-1)[1], 'menu');
  assert.equal(calls.at(-1)[2].mode, 'tool');
  assert.equal(state.session.text, 'hello body');
});

test('non-string route id is discarded instead of loading an invalid record', () => {
  for (const id of [7, {}, [], true]) {
    const { page: p, calls } = loadEdit({ params: { id } });
    p.onInit();
    assert.equal(p.id, '');
    assert.equal(p.title, '写一条');
    assert.equal(calls.filter(c => c[0] === 'load').length, 0);
  }
});

test('editor rejects malformed stored records honestly and recovers on retry', () => {
  const bads = [null, {}, { id: 'other', body: 'x', created: 1, revision: 1 }, { id: 'rec1', body: 5, created: 1, revision: 1 }, { id: 'rec1', body: 'x', created: 'bad', revision: 1 }, { id: 'rec1', body: 'x', created: 1, revision: 0 }, { id: 'rec1', body: 'x', created: 1, revision: 1.5 }, { id: 'rec1', body: 'x', created: 1 }];
  for (const bad of bads) {
    const queue = [];
    const { page: p, keyboards, calls } = loadEdit({ params: { id: 'rec1' }, loadQueue: queue });
    p.onInit();
    assert.equal(queue.length, 1);
    assert.doesNotThrow(() => queue[0](null, bad), 'malformed record must not throw: ' + JSON.stringify(bad));
    assert.equal(p.ready, false);
    assert.equal(p.kb, null);
    assert.equal(p.info, null);
    assert.equal(p.w, 0);
    assert.equal(p.h, 0);
    assert.equal(p.text, '');
    assert.match(p.message, /记录数据损坏/);
    assert.equal(keyboards.length, 0);
    assert.equal(calls.filter(c => c[0] === 'nav').length, 0);
    p.retry();
    assert.equal(queue.length, 2);
    queue[1](null, { id: 'rec1', body: 'fresh body', created: 1, revision: 1 });
    assert.equal(p.ready, true);
    assert.equal(p.text, 'fresh body');
    assert.ok(p.kb);
    assert.equal(p.message, '');
  }
});

test('editor rejects malformed save results honestly and retry completes navigation', () => {
  const bads = [null, {}, { id: '' }, { id: 7 }, { id: 'ok', created: 'bad' }];
  for (const bad of bads) {
    const queue = [];
    const { page: p, state, calls } = loadEdit({ saveQueue: queue });
    p.onInit();
    p.text = 'keep this text';
    p.save();
    assert.equal(queue.length, 1);
    assert.doesNotThrow(() => queue[0](null, bad), 'malformed save result must not throw: ' + JSON.stringify(bad));
    assert.equal(p.saving, false);
    assert.equal(p.text, 'keep this text');
    assert.equal(p.id, '');
    assert.match(p.message, /保存结果无效/);
    assert.equal(calls.filter(c => c[0] === 'nav').length, 0);
    assert.equal(state.session && state.session.id, '');
    p.save();
    assert.equal(queue.length, 2);
    queue[1](null, { id: 'saved-id', created: 42 });
    assert.equal(p.saving, false);
    assert.equal(p.id, 'saved-id');
    assert.equal(p.created, 42);
    assert.equal(calls.at(-1)[0], 'nav');
    assert.equal(calls.at(-1)[1], 'read');
    assert.equal(calls.at(-1)[2].id, 'saved-id');
    assert.equal(state.session, null);
  }
});

test('editor defers async navigation while hidden and drops it after destroy', () => {
  const saveQueue = [];
  const a = loadEdit({ saveQueue });
  a.page.onInit();
  a.page.text = 'hidden save';
  a.page.kb.setText('hidden save');
  a.page.changed(a.page.kb.snapshot());
  a.page.save();
  a.page.onHide();
  saveQueue.shift()(null, { id: 'rec9' });
  assert.equal(a.page.saving, false);
  assert.equal(a.calls.filter(c => c[0] === 'nav').length, 0, 'hidden save completion must not navigate');
  assert.equal(a.state.session, null);
  a.page.onShow();
  assert.equal(a.calls.at(-1)[0], 'nav');
  assert.equal(a.calls.at(-1)[1], 'read');
  assert.deepEqual(JSON.parse(JSON.stringify(a.calls.at(-1)[2])), { id: 'rec9' });

  const b = loadEdit();
  b.page.onInit();
  b.page.onHide();
  b.page.leaveDraft();
  assert.equal(b.calls.filter(c => c[0] === 'nav').length, 0, 'hidden leave-draft completion must not navigate');
  b.page.onShow();
  assert.equal(b.calls.at(-1)[1], 'index');

  const c = loadEdit();
  c.page.onInit();
  c.page.text = 'discard hidden';
  c.page.onHide();
  c.page.discard();
  assert.equal(c.calls.filter(c => c[0] === 'nav').length, 0, 'hidden discard completion must not navigate');
  c.page.onDestroy();
  c.page.onShow();
  assert.equal(c.calls.filter(c => c[0] === 'nav').length, 0, 'destroyed page drops pending navigation');
});

test('hidden editor ignores late record load focus until shown again', () => {
  const queue = [];
  const r = loadEdit({ params: { id: 'rec1' }, loadQueue: queue });
  const p = r.page;
  p.onInit();
  assert.equal(queue.length, 1);
  p.onHide();
  queue.shift()(null, { id: 'rec1', body: 'late load', created: 1, revision: 3 });
  assert.equal(p.ready, true);
  assert.equal(p.text, 'late load');
  assert.equal(r.focuses.length, 0, 'hidden editor must not schedule crown focus');
  p.onShow();
  assert.equal(r.focuses.length, 1);
});
