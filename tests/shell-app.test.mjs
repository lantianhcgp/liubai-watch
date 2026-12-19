import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../entry/src/main/js/MainAbility/', import.meta.url);

function loadModule(file, mocks, extra = {}) {
  let code = fs.readFileSync(new URL(file, root), 'utf8');
  code = code
    .replace(/^import (\w+) from ['"]([^'"]+)['"];?$/gm, (_, n, p) => 'var ' + n + '=mocks[' + JSON.stringify(p) + '];')
    .replace('export default', 'result =');
  const timers = new Map();
  let nextTimer = 1;
  const setTimeout = (fn, ms) => { const id = nextTimer++; timers.set(id, { fn, ms, cleared: false }); return id; };
  const clearTimeout = id => { const t = timers.get(id); if (t) t.cleared = true; timers.delete(id); };
  const ctx = Object.assign({ mocks, result: null, console, setTimeout, clearTimeout, Date, Math, JSON, Error, isFinite }, extra);
  vm.runInNewContext(code, ctx);
  return { mod: ctx.result, timers, ctx };
}

function layoutFor() {
  return {
    valid(info) {
      if (!info || !(info.windowWidth > 0) || !isFinite(info.windowWidth) || !(info.windowHeight > 0) || !isFinite(info.windowHeight)) throw new Error('Invalid device window');
      if (info.screenShape !== 'rect' && info.screenShape !== 'circle') throw new Error('Invalid device window');
      return true;
    }
  };
}

function shellFixture(options = {}) {
  const deviceCalls = [];
  const device = {
    getInfo(opts) {
      deviceCalls.push(opts);
      if (options.captureOnly) return;
      if (options.deviceThrows) throw new Error('native exception');
      if (options.deviceFail) { opts.fail({}, 300); return; }
      if (!('deviceInfo' in options)) { opts.success({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' }); return; }
      opts.success(options.deviceInfo);
    }
  };
  const routerCalls = [];
  const router = { replace(o) { routerCalls.push(o); } };
  const store = { bind(t) { store.bound = t; } };
  const session = { bind(t) { session.bound = t; } };
  const mocks = {
    './store-page': store,
    './session': session,
    '@system.device': device,
    '@system.router': router,
    './layout': layoutFor()
  };
  const loaded = loadModule('common/shell.js', mocks, options.extra);
  return { shell: loaded.mod, timers: loaded.timers, deviceCalls, routerCalls, store, session, device };
}

test('shell.init succeeds with valid device and clears timeout', () => {
  const { shell, timers, deviceCalls } = shellFixture();
  const p = { message: '' };
  let got = null;
  shell.init(p, info => { got = info; });
  assert.equal(deviceCalls.length, 1);
  assert.equal(p.ready, true);
  assert.equal(p.w, 412);
  assert.equal(p.h, 484);
  assert.equal(p.message, '');
  assert.equal(got.windowWidth, 412);
  assert.equal(timers.size, 0, 'device timeout must be cleared after success');
});

test('shell.init rejects missing/zero/negative/NaN device dimensions without fabricating width', () => {
  for (const info of [undefined, null, { windowWidth: 0, windowHeight: 484, screenShape: 'rect' }, { windowWidth: 412, windowHeight: NaN, screenShape: 'rect' }, { windowWidth: -1, windowHeight: 484, screenShape: 'rect' }, { windowWidth: 412, windowHeight: 484, screenShape: 'oval' }]) {
    const { shell, timers } = shellFixture({ deviceInfo: info });
    const p = { message: '' };
    let called = false;
    shell.init(p, () => { called = true; });
    assert.equal(p.ready, false, JSON.stringify(info));
    assert.equal(p.w, 0);
    assert.equal(p.h, 0);
    assert.equal(p.info, null);
    assert.equal(called, false);
    assert.match(p.message, /尺寸无效/);
    assert.equal(timers.size, 0);
  }
});

test('shell.init failure and synchronous device exception remain honest and retryable', () => {
  for (const opts of [{ deviceFail: true }, { deviceThrows: true }]) {
    const { shell, timers } = shellFixture(opts);
    const p = { message: '' };
    let called = false;
    shell.init(p, () => { called = true; });
    assert.equal(p.ready, false);
    assert.equal(p.w, 0);
    assert.equal(called, false);
    assert.match(p.message, /设备信息失败/);
    assert.equal(timers.size, 0);
  }
});

test('missing Device.getInfo API fails honestly and recovers after API returns', () => {
  const fixture = shellFixture();
  const original = fixture.device.getInfo;
  fixture.device.getInfo = undefined;
  const p = { message: '' };
  let called = false;
  fixture.shell.init(p, () => { called = true; });
  assert.equal(p.ready, false);
  assert.equal(p.w, 0);
  assert.equal(p.h, 0);
  assert.equal(p.info, null);
  assert.equal(p.deviceFailed, true);
  assert.equal(called, false);
  assert.match(p.message, /设备信息失败/);
  assert.equal(fixture.timers.size, 0, 'failed init must clear the device timeout');
  fixture.device.getInfo = original;
  let ok = null;
  fixture.shell.init(p, info => { ok = info; });
  assert.equal(p.ready, true);
  assert.equal(p.w, 412);
  assert.equal(p.h, 484);
  assert.equal(p.deviceFailed, false);
  assert.equal(p.message, '');
  assert.ok(ok);
});

test('shell.init timeout clears stale geometry and sets retry hint; late success ignored', () => {
  const fixture = shellFixture({ captureOnly: true });
  const p = { message: '', w: 412, h: 484, info: { windowWidth: 412, windowHeight: 484, screenShape: 'rect' } };
  let timedOutCb = 0;
  fixture.shell.init(p, () => { timedOutCb++; });
  assert.equal(fixture.timers.size, 1);
  assert.match(p.message, /正在读取设备/);
  const [id, timer] = [...fixture.timers.entries()][0];
  assert.equal(timer.ms, 6000);
  fixture.timers.delete(id);
  timer.fn();
  assert.equal(p.ready, false);
  assert.equal(p.w, 0);
  assert.equal(p.h, 0);
  assert.equal(p.info, null);
  assert.match(p.message, /超时/);
  assert.equal(timedOutCb, 0);
  const lateOpts = fixture.deviceCalls[0];
  let lateCalled = 0;
  lateOpts.success({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' });
  assert.equal(p.ready, false, 'success after timeout must not fabricate ready state');
  assert.match(p.message, /超时/);
  // a fresh retry gets its own generation; the old generation can never settle it
  const p2 = { message: '' };
  const second = shellFixture({ captureOnly: true });
  second.shell.init(p2, () => { lateCalled++; });
  const oldOpts = second.deviceCalls[0];
  second.shell.init(p2, () => { lateCalled++; });
  const newOpts = second.deviceCalls[1];
  oldOpts.success({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' });
  assert.equal(p2.ready, false, 'stale device success must be ignored');
  assert.equal(lateCalled, 0);
  newOpts.success({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' });
  assert.equal(p2.ready, true);
  assert.equal(lateCalled, 1);
});

test('shell.init page callback throw leaves honest retryable failure instead of half-ready state', () => {
  const { shell } = shellFixture();
  const p = { message: '' };
  shell.init(p, () => { throw new Error('layout failed'); });
  assert.equal(p.ready, false);
  assert.equal(p.w, 0);
  assert.equal(p.h, 0);
  assert.equal(p.info, null);
  assert.match(p.message, /初始化失败/);
  assert.doesNotMatch(p.message, /尺寸无效/);
  let ok = null;
  shell.init(p, info => { ok = info; });
  assert.equal(p.ready, true);
  assert.equal(p.w, 412);
  assert.equal(p.info.windowHeight, 484);
  assert.ok(ok);
});

test('duplicate success/fail callbacks in one init settle only once', () => {
  const fixture = shellFixture({ captureOnly: true });
  const p = { message: '' };
  let calls = 0;
  fixture.shell.init(p, () => { calls++; });
  const opts = fixture.deviceCalls[0];
  opts.success({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' });
  opts.success({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' });
  opts.fail({}, 300);
  assert.equal(calls, 1);
  assert.equal(p.ready, true);
});

test('shell.nav throttles repeated navigation and forwards params via app', () => {
  const fixture = shellFixture();
  const stored = [];
  const p = { $vm: { $app: { $def: { setLiubaiParams(v) { stored.push(v); }, getLiubaiParams() { return { id: 'x' }; } } } } };
  fixture.shell.nav(p, 'read', { id: 'a' });
  fixture.shell.nav(p, 'edit', { id: 'b' });
  assert.equal(fixture.routerCalls.length, 1);
  assert.equal(fixture.routerCalls[0].uri, 'pages/read/read');
  assert.equal(fixture.routerCalls[0].params.id, 'a');
  assert.deepEqual(JSON.parse(JSON.stringify(stored[0])), { id: 'a' });
  assert.deepEqual(JSON.parse(JSON.stringify(fixture.shell.params(p))), { id: 'x' });
  assert.deepEqual(JSON.parse(JSON.stringify(fixture.shell.params({}))), {});
});

test('shell.nav throttles per page so a fresh page can navigate after a transition', () => {
  const fixture = shellFixture();
  const make = () => ({ $vm: { $app: { $def: { setLiubaiParams() {} } } } });
  const menu = make(), edit = make();
  fixture.shell.nav(menu, 'menu', { mode: 'exit', id: 'x' });
  fixture.shell.nav(menu, 'edit', { action: 'save' });
  assert.equal(fixture.routerCalls.length, 1, 'same page double tap stays throttled');
  fixture.shell.nav(edit, 'read', { id: 'x' });
  assert.equal(fixture.routerCalls.length, 2, 'new page async navigation is not dropped');
  assert.equal(fixture.routerCalls[1].uri, 'pages/read/read');
  assert.equal(fixture.routerCalls[1].params.id, 'x');
});

test('shell.ensure binds sandboxed store/session and surfaces unavailability', () => {
  const fixture = shellFixture();
  const calls = [];
  let readyCb = null;
  const p = { $vm: { $app: { $def: { getStore() { return { save() {} }; }, getSession() { return { set() {} }; }, whenLiubaiReady(cb) { readyCb = cb; } } } } };
  fixture.shell.ensure(p, err => calls.push(err));
  assert.equal(typeof readyCb, 'function');
  assert.ok(fixture.store.bound);
  assert.ok(fixture.session.bound);
  readyCb(null);
  assert.equal(calls.length, 1);
  assert.equal(calls[0], null);
  let err = null;
  fixture.shell.ensure({}, e => { err = e; });
  assert.ok(err instanceof Error || String(err).length > 0);
  assert.match(String(err), /readiness unavailable/i);
});

test('shell app lookup falls back to page $app and global $app while keeping $vm primary', () => {
  const def = () => ({ getStore() { return { save() {} }; }, getSession() { return { set() {} }; }, whenLiubaiReady(cb) { cb(null); } });
  const page = shellFixture();
  const pageCalls = [];
  page.shell.ensure({ $app: { $def: def() } }, e => pageCalls.push(e));
  assert.deepEqual(pageCalls, [null]);
  assert.ok(page.store.bound);
  assert.ok(page.session.bound);

  const glob = shellFixture({ extra: { $app: def() } });
  const globCalls = [];
  glob.shell.ensure({}, e => globCalls.push(e));
  assert.deepEqual(globCalls, [null]);
  assert.ok(glob.store.bound);
  assert.ok(glob.session.bound);

  let used = '';
  const both = shellFixture({ extra: { $app: { getLiubaiParams() { return { from: 'global' }; } } } });
  const p = { $vm: { $app: { $def: { getLiubaiParams() { used = 'vm'; return { from: 'vm' }; } } } }, $app: { $def: { getLiubaiParams() { used = 'page'; return { from: 'page' }; } } } };
  assert.equal(both.shell.params(p).from, 'vm');
  assert.equal(used, 'vm');
});

test('shell.cancel invalidates pending device callbacks while clear only releases focus', () => {
  const fixture = shellFixture({ captureOnly: true });
  const p = { message: '' };
  let called = 0;
  fixture.shell.init(p, () => { called++; });
  fixture.shell.clear(p);
  fixture.deviceCalls[0].success({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' });
  assert.equal(called, 1, 'clear (hide/show) must keep device generation valid');
  assert.equal(p.ready, true);
  const fixture2 = shellFixture({ captureOnly: true });
  const q = { message: '' };
  fixture2.shell.init(q, () => { called++; });
  fixture2.shell.cancel(q);
  fixture2.deviceCalls[0].success({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' });
  assert.equal(called, 1, 'cancel (destroy) must invalidate late device success');
  assert.equal(q.ready, false);
});

function appFixture(storeImpl) {
  const store = storeImpl || {
    inits: 0,
    disposed: 0,
    init(cb) { this.inits++; this.lastCb = cb; },
    dispose() { this.disposed++; }
  };
  const session = {};
  const loaded = loadModule('app.js', { './common/store': store, './common/session': session });
  return { app: loaded.mod, store, session };
}

test('app readiness: concurrent callers share one init, retry after failure, and stale callbacks are ignored', () => {
  const { app, store } = appFixture();
  app.onCreate();
  assert.equal(store.inits, 1);
  const seen = [];
  app.whenLiubaiReady(e => seen.push(['a', e]));
  app.whenLiubaiReady(e => seen.push(['b', e]));
  assert.equal(store.inits, 1, 'second waiter must not re-init');
  store.lastCb(null);
  assert.deepEqual(seen, [['a', null], ['b', null]]);
  assert.equal(app.getLiubaiStoreState(), 'ready');
  app.whenLiubaiReady(e => seen.push(['c', e]));
  assert.equal(seen[2][0], 'c');
  assert.equal(seen[2][1], null);

  // failure -> retry via waiter triggers a fresh init
  const f = appFixture();
  f.app.onCreate();
  const failed = [];
  f.app.whenLiubaiReady(e => failed.push(e && e.message));
  f.store.lastCb(new Error('disk init failed'));
  assert.equal(f.app.getLiubaiStoreState(), 'failed');
  let retried = 0;
  f.app.whenLiubaiReady(e => { retried++; assert.equal(e, null); });
  assert.equal(f.store.inits, 2, 'failed readiness must retry on next waiter');
  const staleCb = f.store.lastCb;
  f.store.lastCb(null);
  assert.equal(retried, 1);
  assert.equal(f.app.getLiubaiStoreState(), 'ready');
  // duplicate callback from same init must be harmless
  staleCb(null);
  assert.equal(retried, 1);
});

test('app waiter exception cannot block other waiters; destroy isolates late callbacks', () => {
  const { app, store } = appFixture();
  app.onCreate();
  const order = [];
  app.whenLiubaiReady(() => { order.push('first'); throw new Error('page boom'); });
  app.whenLiubaiReady(e => order.push('second:' + e));
  store.lastCb(null);
  assert.deepEqual(order, ['first', 'second:null']);
  app.setLiubaiParams({ id: 'a' });
  assert.deepEqual(app.getLiubaiParams(), { id: 'a' });
  app.onDestroy();
  assert.equal(store.disposed, 1);
  const late = [];
  app.whenLiubaiReady(e => late.push(String(e)));
  assert.match(late[0], /destroyed/i);
  store.lastCb(null);
  assert.equal(app.getLiubaiStoreState(), 'destroyed');
});

test('store-page rejects binding of non-objects and reports missing methods through the callback', () => {
  const loaded = loadModule('common/store-page.js', {});
  const api = loaded.mod;
  assert.equal(api.bind(null), false);
  let err = null;
  api.load('a', e => { err = e; });
  assert.ok(err);
  assert.match(String(err), /unavailable/i);
  assert.equal(api.bind({ load(id, cb) { cb(null, { id, body: 'ok' }); } }), true);
  let got = null;
  api.load('x', (e, v) => { got = v; });
  assert.equal(got.body, 'ok');
  api.save({ body: 'x' }, e => { err = e; });
  assert.match(String(err), /method unavailable/i);
});

test('hidden pages never schedule crown focus timers; clear cancels pending focus', () => {
  const { shell, timers } = shellFixture();
  const p = { hidden: true };
  shell.focus(p);
  assert.equal(timers.size, 0, 'hidden page must not schedule focus');
  p.hidden = false;
  shell.focus(p);
  assert.equal(timers.size, 1);
  assert.equal([...timers.values()][0].ms, 70);
  shell.focus(p);
  assert.equal(timers.size, 1);
  shell.clear(p);
  assert.equal(timers.size, 0);
});

test('focus timer rechecks visibility at fire time and clears its handle', () => {
  const { shell, timers } = shellFixture();
  const calls = [];
  const p = { hidden: false, $refs: { crown: { rotation(o) { calls.push(o); } } } };
  shell.focus(p);
  const pending = [...timers.entries()][0];
  p.hidden = true;
  pending[1].fn();
  timers.delete(pending[0]);
  assert.equal(calls.length, 0, 'focus timer must not rotate a page hidden before it fired');
  assert.equal(p.focusTimer, null);
  p.hidden = false;
  shell.focus(p);
  assert.equal(timers.size, 1);
  [...timers.entries()][0][1].fn();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].focus, true);
  assert.equal(p.focusTimer, null);
});
