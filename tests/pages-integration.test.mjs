import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {FileHost} from './file-host.mjs';
import {fileURLToPath} from 'node:url';

const base = new URL('../entry/src/main/js/MainAbility/', import.meta.url);

async function createRuntime(root, options = {}) {
  const host = root ? new FileHost(root) : await FileHost.temporary();
  const origLocal = host.local.bind(host);
  host.local = uri => {
    if (uri.startsWith('internal://app/rawfile/')) {
      return fileURLToPath(new URL('../entry/src/main/resources/rawfile/' + uri.slice('internal://app/rawfile/'.length), import.meta.url));
    }
    return origLocal(uri);
  };
  const navs = [];
  let routeParams = {};
  const device = { mode: options.device || 'ok', calls: [], pending: [] };
  const context = vm.createContext({
    console,
    setTimeout: (fn, ms) => host.clock.setTimeout(fn, ms),
    clearTimeout: id => host.clock.clearTimeout(id),
    Date, Math, JSON, Number, String, Array, Object, Error, isFinite, parseInt, parseFloat, RegExp, Uint8Array
  });
  const systemFile = new vm.SyntheticModule(['default'], function () { this.setExport('default', host); }, { context });
  const systemDevice = new vm.SyntheticModule(['default'], function () {
    this.setExport('default', { getInfo(o) {
      device.calls.push(o);
      const mode = device.mode;
      if (mode === 'throw') throw new Error('native device exception');
      if (mode === 'fail') { if (o.fail) o.fail({}, 300); return; }
      if (mode === 'pending') { device.pending.push(o); return; }
      if (mode === 'zero') { if (o.success) o.success({ windowWidth: 0, windowHeight: 484, screenShape: 'rect' }); return; }
      if (mode === 'nan') { if (o.success) o.success({ windowWidth: 412, windowHeight: NaN, screenShape: 'rect' }); return; }
      if (mode === 'badshape') { if (o.success) o.success({ windowWidth: 412, windowHeight: 484, screenShape: 'oval' }); return; }
      if (o.success) o.success({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' });
    } });
  }, { context });
  const systemRouter = new vm.SyntheticModule(['default'], function () {
    this.setExport('default', { replace(o) { navs.push({ uri: o.uri, params: o.params }); } });
  }, { context });
  const cache = new Map();
  function source(url) {
    let id = typeof url === 'string' ? url : url.href;
    if (!/\.js(\?|$)/.test(id) && !id.includes('?')) id = new URL(id + '.js', 'file:///').href;
    if (cache.has(id)) return cache.get(id);
    const promise = (async () => {
      let realId = id, text;
      try { text = await fs.readFile(new URL(realId), 'utf8'); }
      catch (e) {
        if (e.code !== 'ENOENT' && e.code !== 'EISDIR') throw e;
        try { text = await fs.readFile(new URL(id + '.js'), 'utf8'); realId = new URL(id + '.js').href; }
        catch (e2) { if (e2.code !== 'ENOENT') throw e2; text = 'export default {};'; }
      }
      const mod = new vm.SourceTextModule(text, { context, identifier: realId });
      await mod.link(spec => {
        if (spec === '@system.file') return systemFile;
        if (spec === '@system.device') return systemDevice;
        if (spec === '@system.router') return systemRouter;
        return source(new URL(spec, realId).href);
      });
      return mod;
    })();
    cache.set(id, promise);
    return promise;
  }
  async function load(rel) {
    const url = new URL(rel, base);
    const mod = await source(url.href);
    if (mod.status === 'unlinked') await mod.link(() => { throw new Error('unexpected'); });
    if (mod.status !== 'evaluated') await mod.evaluate();
    return mod.namespace.default;
  }
  const app = await load('app.js');
  app.getLiubaiParams = () => routeParams;
  app.setLiubaiParams = p => { routeParams = p || {}; };
  const pages = [];
  async function page(name, params) {
    routeParams = params || {};
    const def = await load('pages/' + name + '/' + name + '.js');
    const p = Object.create(def.data ? Object.assign({}, def.data) : {});
    Object.assign(p, JSON.parse(JSON.stringify(def.data || {})));
    for (const k of Object.keys(def)) if (!(k in p) || typeof def[k] === 'function') p[k] = def[k];
    p.$vm = { $app: { $def: app } };
    pages.push(p);
    return p;
  }
  return { host, app, navs, page, load, pages, device };
}

async function until(fn, ms = 4000) {
  const start = Date.now();
  while (!fn()) {
    if (Date.now() - start > ms) throw new Error('timeout waiting');
    await new Promise(r => setTimeout(r, 3));
  }
}

async function settle(host) { await host.idle(); await new Promise(r => setTimeout(r, 5)); await host.idle(); }

const sleep = ms => new Promise(r => setTimeout(r, ms));
const navGap = () => sleep(220);

function call(store, method, ...args) {
  return new Promise((res, rej) => store[method](...args, (e, v) => e ? rej(e) : res(v)));
}

async function boot(root, options) {
  const rt = await createRuntime(root, options);
  rt.app.onCreate();
  await until(() => rt.app.getLiubaiStoreState() === 'ready');
  rt.store = rt.app.getStore();
  return rt;
}

async function closeRuntime(rt) {
  for (const p of rt.pages) {
    try { if (p && typeof p.onDestroy === 'function') p.onDestroy(); } catch (e) {}
  }
  try { rt.app.onDestroy(); } catch (e) {}
  await rt.host.idle();
}

async function shutdown(rt) {
  await closeRuntime(rt);
  await rt.host.cleanup();
}

async function nextNav(rt, before) {
  await until(() => rt.navs.length > before);
  return rt.navs.at(-1);
}

test('real store round-trip: edit update preserves created/revision and new note persists', async () => {
  const rt = await boot();
  try {
    const seeded = await call(rt.store, 'save', {id: 'rec1', body: '原始正文第一段。\n\n第二段内容。', created: 1700000000000});
    assert.equal(seeded.created, 1700000000000);
    const edit = await rt.page('edit', {id: 'rec1'});
    edit.onInit();
    await until(() => edit.kb && edit.ready && edit.text.length > 0);
    assert.equal(edit.open, false);
    assert.equal(edit.text, '原始正文第一段。\n\n第二段内容。');
    edit.kb.setCursor(edit.text.length);
    assert.equal(edit.kb.insert('\n新增内容'), true);
    await until(() => edit.text.endsWith('新增内容'));
    const before = rt.navs.length;
    edit.save();
    const nav = await nextNav(rt, before);
    assert.equal(nav.uri, 'pages/read/read');
    assert.equal(nav.params.id, 'rec1');
    await settle(rt.host);
    const saved = await call(rt.store, 'load', 'rec1');
    assert.equal(saved.body, '原始正文第一段。\n\n第二段内容。\n新增内容');
    assert.equal(saved.created, 1700000000000);
    assert.ok(saved.revision > seeded.revision);

    await navGap();
    const fresh = await rt.page('edit', {action: 'new'});
    fresh.onInit();
    await until(() => fresh.kb && fresh.ready);
    assert.equal(fresh.id, '');
    assert.equal(fresh.kb.insert('新记录正文'), true);
    await until(() => fresh.text === '新记录正文');
    const beforeNew = rt.navs.length;
    fresh.save();
    const nav2 = await nextNav(rt, beforeNew);
    assert.equal(nav2.uri, 'pages/read/read');
    assert.ok(nav2.params.id);
    await settle(rt.host);
    const created = await call(rt.store, 'load', nav2.params.id);
    assert.equal(created.body, '新记录正文');
  } finally { await shutdown(rt); }
});

test('save failure keeps old body and editor snapshot, retry writes real edit', async () => {
  const rt = await boot();
  try {
    await call(rt.store, 'save', {id: 'rec1', body: '原始正文第一段。\n\n第二段内容。', created: 1700000000000});
    const edit = await rt.page('edit', {id: 'rec1'});
    edit.onInit();
    await until(() => edit.kb && edit.ready && edit.text.length > 0);
    edit.kb.setCursor(edit.text.length);
    edit.kb.insert('\n新增内容');
    await until(() => edit.text.endsWith('新增内容'));

    rt.host.inject('writeText', /\/b/, 'partial');
    edit.save();
    await until(() => !edit.saving && edit.message.indexOf('没存上') >= 0);
    assert.equal(edit.text.endsWith('新增内容'), true);
    assert.equal(edit.id, 'rec1');
    await settle(rt.host);
    const preserved = await call(rt.store, 'load', 'rec1');
    assert.equal(preserved.body, '原始正文第一段。\n\n第二段内容。');
    assert.equal(preserved.created, 1700000000000);
    assert.equal(rt.navs.length, 0);

    edit.kb.insert('！');
    await until(() => edit.text.endsWith('！'));
    edit.save();
    const nav = await nextNav(rt, 0);
    assert.equal(nav.uri, 'pages/read/read');
    await settle(rt.host);
    const after = await call(rt.store, 'load', 'rec1');
    assert.equal(after.body, '原始正文第一段。\n\n第二段内容。\n新增内容！');
    assert.equal(after.created, 1700000000000);
    assert.ok(after.revision > preserved.revision);
  } finally { await shutdown(rt); }
});

test('draft failure is honest, retry persists, and complete draft state restores', async () => {
  const rt = await boot();
  try {
    const edit = await rt.page('edit', {action: 'new'});
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    edit.kb.insert('草稿正文');
    await until(() => edit.text === '草稿正文');

    rt.host.inject('writeText', /\/b/, 'partial');
    edit.leaveDraft();
    await until(() => !edit.saving && edit.message.indexOf('草稿没存上') >= 0);
    assert.equal(rt.navs.length, 0);
    await settle(rt.host);
    assert.equal(await call(rt.store, 'draftGet'), null);

    edit.leaveDraft();
    const nav = await nextNav(rt, 0);
    assert.equal(nav.uri, 'pages/index/index');
    await settle(rt.host);
    const saved = await call(rt.store, 'draftGet');
    assert.equal(saved.body, '草稿正文');

    await navGap();
    const edit2 = await rt.page('edit', {action: 'new'});
    edit2.onInit();
    await until(() => edit2.kb && edit2.ready);
    edit2.kb.insert('草稿正文');
    await until(() => edit2.text === '草稿正文');
    edit2.kb.setCursor(2);
    edit2.kb.insert('😀');
    await until(() => edit2.text.includes('😀'));
    edit2.kb.typeNext();
    edit2.kb.typeNext();
    await until(() => edit2.type === 2);
    edit2.open = false;
    await navGap();
    const before = rt.navs.length;
    edit2.leaveDraft();
    await nextNav(rt, before);
    await settle(rt.host);
    const draft = await call(rt.store, 'draftGet');
    assert.equal(draft.body, '草稿😀正文');
    assert.equal(draft.type, 2);
    assert.equal(draft.open, false);
    assert.equal(draft.cursor, 4);

    await navGap();
    const restored = await rt.page('edit', {id: draft.id, draft: true});
    restored.onInit();
    await until(() => restored.kb && restored.ready);
    assert.equal(restored.text, '草稿😀正文');
    assert.equal(restored.cursor, 4);
    assert.equal(restored.type, 2);
    assert.equal(restored.open, false);
    assert.equal(restored.base, draft.original);
  } finally { await shutdown(rt); }
});

test('keyboard byte budget rejects overflow atomically and boundary body saves exactly', async () => {
  const rt = await boot();
  try {
    const edit = await rt.page('edit', {action: 'new'});
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    assert.equal(edit.kb.insert('a'.repeat(3072)), true);
    await until(() => edit.text.length === 3072);
    assert.equal(edit.counter, '3072 / 3072');

    assert.equal(edit.kb.insert('b'), false);
    await until(() => edit.message === 'LIMIT');
    assert.equal(edit.text.length, 3072);
    assert.equal(edit.kb.insert('中'), false);

    assert.equal(edit.kb.backspace(), true);
    await until(() => edit.text.length === 3071);
    assert.equal(edit.message, '');
    assert.equal(edit.kb.insert('b'), true);
    await until(() => edit.text.length === 3072);
    assert.equal(edit.kb.insert('中'), false);
    await until(() => edit.message === 'LIMIT');
    assert.equal(edit.text.length, 3072);

    const before = rt.navs.length;
    edit.save();
    const nav = await nextNav(rt, before);
    assert.equal(nav.uri, 'pages/read/read');
    await settle(rt.host);
    const saved = await call(rt.store, 'load', nav.params.id);
    assert.equal(saved.body, 'a'.repeat(3071) + 'b');
    assert.equal(Buffer.byteLength(saved.body, 'utf8'), 3072);
  } finally { await shutdown(rt); }
});

test('reading keeps anchor across font change, reaches last line and restores setting', async () => {
  const rt = await boot();
  try {
    const body = '今日随记\n\n' + ('这是一段完整正文，不能摘要。Hello world!\n下一段保持原文与换行。\n\n').repeat(24) + '这是全文最后一句。';
    await call(rt.store, 'save', {id: 'long1', body, created: 1700000000000});
    const read = await rt.page('read', {id: 'long1'});
    read.onInit();
    await until(() => read.loaded);
    assert.equal(read.font, 'normal');
    assert.equal(read.anchor, 0);
    assert.ok(read.total > 1);
    read.turn(1);
    read.turn(1);
    await settle(rt.host);
    const keepAnchor = read.anchor;
    assert.ok(keepAnchor > 0);
    assert.ok(read.progressW > 0 && read.progressW <= read.trackW);

    await navGap();
    const beforeMore = rt.navs.length;
    read.more();
    const more = await nextNav(rt, beforeMore);
    assert.equal(more.uri, 'pages/menu/menu');
    assert.equal(more.params.mode, 'read');
    assert.equal(more.params.anchor, keepAnchor);

    const menu = await rt.page('menu', more.params);
    menu.onInit();
    await until(() => menu.allowed);
    assert.deepEqual(Array.from(menu.rows, r => r.action), ['reader-start', 'edit', 'record']);
    menu.setFont('large');
    await until(() => !menu.busy && menu.font === 'large');
    await settle(rt.host);
    const setting = await call(rt.store, 'settingGet', 'read-long1');
    assert.equal(setting.font, 'large');
    assert.equal(setting.anchor, keepAnchor);

    await navGap();
    const beforeBack = rt.navs.length;
    menu.back();
    const back = await nextNav(rt, beforeBack);
    assert.equal(back.uri, 'pages/read/read');
    assert.equal(back.params.font, 'large');
    const read2 = await rt.page('read', back.params);
    read2.onInit();
    await until(() => read2.loaded);
    assert.equal(read2.font, 'large');
    assert.ok(read2.page.start <= keepAnchor);
    assert.ok(read2.page.end > keepAnchor);
    assert.equal(read2.text, body);

    let guard = 0;
    while (read2.page.end < read2.text.length && guard++ < 500) read2.turn(1);
    assert.equal(read2.page.end, read2.text.length);
    assert.equal(read2.lines.at(-1).text, '这是全文最后一句。');
    assert.ok(read2.counter.startsWith('已读完'));
    const lastAnchor = read2.anchor;
    await settle(rt.host);

    await navGap();
    const read3 = await rt.page('read', {id: 'long1'});
    read3.onInit();
    await until(() => read3.loaded);
    assert.equal(read3.font, 'large');
    assert.ok(read3.page.start <= lastAnchor);
    assert.ok(read3.page.end > lastAnchor || lastAnchor === read3.text.length);
  } finally { await shutdown(rt); }
});

test('list pages page, filter pinned, aggregate month, page day and restore trash with real store', async () => {
  const rt = await boot();
  try {
    for (let i = 0; i < 8; i++) {
      const day = i < 5 ? 3 : 10;
      await call(rt.store, 'save', {id: 'n' + i, body: '第' + i + '条正文\n内容', created: new Date(2026, 10, day, 12, i).getTime(), pinned: i === 0});
    }
    await call(rt.store, 'save', {id: 'old', body: '十月记录', created: new Date(2026, 9, 20, 9, 0).getTime()});

    const index = await rt.page('index', {});
    index.onInit();
    await until(() => index.ready && !index.loading);
    assert.ok(index.rows.length > 0 && index.rows.length <= index.slots);
    assert.equal(index.rows[0].id, 'n0');
    assert.ok(index.rows.every(r => r.body === undefined));
    assert.equal(index.hasMore, true);
    assert.equal(index.offset, 0);
    index.next();
    await until(() => !index.loading);
    assert.equal(index.offset, index.slots);
    assert.equal(index.hasPrev, true);
    assert.ok(!index.rows.some(r => r.id === 'n0'));
    index.toggleFilter();
    await until(() => !index.loading);
    assert.equal(index.filter, 'pinned');
    assert.deepEqual(Array.from(index.rows, r => r.id), ['n0']);
    assert.equal(index.hasMore, false);

    await navGap();
    const hist = await rt.page('history', {month: '2026-11'});
    hist.onInit();
    await until(() => hist.ready && !hist.loading);
    assert.equal(hist.monthLabel, '2026 年 11 月');
    assert.deepEqual(Array.from(hist.rows, r => r.date), ['2026-11-10', '2026-11-03']);
    hist.monthPrev();
    await until(() => !hist.loading);
    assert.equal(hist.monthLabel, '2026 年 10 月');
    assert.deepEqual(Array.from(hist.rows, r => r.id), ['2026-10-20']);

    await navGap();
    const day = await rt.page('day', {day: '2026-11-03', month: '2026-11'});
    day.onInit();
    await until(() => day.ready && !day.loading);
    assert.equal(day.rows[0].id, 'n0');
    assert.equal(day.hasMore, true);
    const firstIds = Array.from(day.rows, r => r.id);
    day.next();
    await until(() => !day.loading);
    assert.equal(day.hasPrev, true);
    assert.equal(day.hasMore, false);
    assert.ok(!firstIds.includes(day.rows[0].id));
    assert.ok(day.rows.every(r => r.date === '2026-11-03'));

    await navGap();
    await call(rt.store, 'flag', 'n1', {deleted: true});
    const trash = await rt.page('trash', {});
    trash.onInit();
    await until(() => trash.ready && !trash.loading);
    assert.deepEqual(Array.from(trash.rows, r => r.id), ['n1']);
    const beforeOpen = rt.navs.length;
    trash.open(trash.rows[0]);
    const nav = await nextNav(rt, beforeOpen);
    assert.equal(nav.uri, 'pages/read/read');
    assert.equal(nav.params.id, 'n1');
    assert.equal(nav.params.notice, 'restored');
    await settle(rt.host);
    const restored = await call(rt.store, 'load', 'n1');
    assert.equal(restored.deleted, false);
    assert.equal(restored.body, '第1条正文\n内容');
  } finally { await shutdown(rt); }
});

test('menu clipboard copy and edit paste round-trip on real store with atomic budget refusal', async () => {
  const rt = await boot();
  try {
    const long = '第一段原文。\n' + '内容'.repeat(200);
    await call(rt.store, 'save', {id: 'clip1', body: long, created: 1700000000000});
    const menu = await rt.page('menu', {mode: 'record', id: 'clip1', anchor: 0});
    menu.onInit();
    await until(() => menu.ready && menu.allowed);
    const beforeCopy = rt.navs.length;
    menu.choose('copy');
    const copied = await nextNav(rt, beforeCopy);
    assert.equal(copied.uri, 'pages/read/read');
    await settle(rt.host);
    assert.equal(rt.app.getSession().clipboardGet(0), long);
    assert.equal(rt.app.getSession().clipboardList().length, 1);

    await navGap();
    const edit = await rt.page('edit', {action: 'new'});
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    edit.kb.insert('前缀');
    await until(() => edit.text === '前缀');
    edit.applyAction('paste');
    await until(() => edit.text.startsWith('前缀第一段原文。'));
    assert.equal(edit.text, '前缀' + long);
    assert.equal(edit.kb.snapshot().cursor, edit.text.length);
    await settle(rt.host);
  } finally { await shutdown(rt); }
});

test('edit paste pastes whole clipboard atomically or rejects without partial insertion', async () => {
  const rt = await boot();
  try {
    await call(rt.store, 'save', {id: 'short1', body: '短正文', created: 1700000000001});
    const menu = await rt.page('menu', {mode: 'record', id: 'short1', anchor: 0});
    menu.onInit();
    await until(() => menu.ready && menu.allowed);
    menu.choose('copy');
    await nextNav(rt, rt.navs.length);
    await settle(rt.host);
    assert.equal(rt.app.getSession().clipboardGet(0), '短正文');

    const edit = await rt.page('edit', {action: 'new'});
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    assert.equal(edit.kb.insert('b'.repeat(3070)), true);
    await until(() => edit.text.length === 3070);
    const before = edit.text;
    edit.applyAction('paste');
    await until(() => edit.message === 'LIMIT');
    assert.equal(edit.text, before, 'over-budget paste must not insert a partial clipboard value');
    assert.equal(edit.applyAction('paste:7'), undefined);
    assert.equal(edit.text, before, 'missing clipboard index never inserts');
    await until(() => edit.message === '剪切板内容不可用');
    assert.equal(edit.kb.insert('c'), true);
    await until(() => edit.text.length === 3071);
    assert.equal(edit.message, '', 'successful typing clears the stale clipboard refusal');
    assert.equal(edit.applyAction('paste'), undefined);
    await until(() => edit.message === 'LIMIT');
    assert.equal(edit.text, before + 'c', 'clipboard value that does not fit any more must be refused atomically');
    await settle(rt.host);
  } finally { await shutdown(rt); }
});

async function tapLetter(page, ch) {
  const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm,'];
  const row = rows.findIndex(r => r.includes(ch));
  const col = rows[row].indexOf(ch);
  const scale = 141 / 180;
  const x = page.keyX + page.sheetOffset + (col * 57 + row * 29 + 28) * scale;
  const y = page.keysY + (row * 60 + 30) * scale;
  const ev = {globalX: x, globalY: y};
  page.startKey(ev);
  page.endKey(ev);
}

test('draft reload restores uncommitted pinyin, cursor and collapsed keyboard with real dictionary', async () => {
  const rt = await boot();
  try {
    const edit = await rt.page('edit', {action: 'new'});
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    edit.kb.insert('开头');
    await until(() => edit.text === '开头');
    await navGap();
    for (const ch of 'nih') tapLetter(edit, ch);
    await until(() => edit.pinyin === 'nih');
    await until(() => edit.candidates.length > 0);
    edit.kb.setCursor(1);
    await until(() => edit.cursor === 1);
    edit.toggle();
    await until(() => edit.open === false);
    const before = rt.navs.length;
    edit.leaveDraft();
    const nav = await nextNav(rt, before);
    assert.equal(nav.uri, 'pages/index/index');
    await settle(rt.host);
    const stored = await call(rt.store, 'draftGet');
    assert.equal(stored.body, '开头');
    assert.equal(stored.pinyin, 'nih');
    assert.equal(stored.cursor, 1);
    assert.equal(stored.open, false);

    await navGap();
    const restored = await rt.page('edit', {id: stored.id, draft: true});
    restored.onInit();
    await until(() => restored.kb && restored.ready);
    assert.equal(restored.text, '开头');
    assert.equal(restored.pinyin, 'nih');
    assert.equal(restored.open, false);
    assert.equal(restored.cursor, 1);
    await until(() => restored.candidates.length > 0);
    assert.ok(restored.candidates.some(c => c.text === '你' || c.text === '你好'));
    restored.toggle();
    await until(() => restored.open === true);
    assert.equal(restored.pinyin, 'nih', 'expanding keyboard keeps uncommitted pinyin');
    assert.equal(restored.cursor, 1, 'expanding keyboard keeps cursor');
    assert.equal(restored.text, '开头');
    await settle(rt.host);
  } finally { await shutdown(rt); }
});

test('month history handles year rollover, empty month and multiple same-day records', async () => {
  const rt = await boot();
  try {
    await call(rt.store, 'save', {id: 'dec1', body: '十二月一\n内容', created: new Date(2026, 11, 31, 23, 0).getTime()});
    await call(rt.store, 'save', {id: 'dec2', body: '十二月二\n内容', created: new Date(2026, 11, 31, 8, 0).getTime()});
    await call(rt.store, 'save', {id: 'jan1', body: '一月\n内容', created: new Date(2027, 0, 2, 9, 0).getTime()});
    await call(rt.store, 'save', {id: 'nov1', body: '十一月\n内容', created: new Date(2026, 10, 5, 9, 0).getTime()});

    const hist = await rt.page('history', {month: '2026-12'});
    hist.onInit();
    await until(() => hist.ready && !hist.loading);
    assert.equal(hist.monthLabel, '2026 年 12 月');
    assert.deepEqual(Array.from(hist.rows, r => r.id), ['2026-12-31']);
    assert.match(hist.rows[0].meta, /2 条/);

    hist.monthNext();
    await until(() => !hist.loading);
    assert.equal(hist.month, '2027-01');
    assert.equal(hist.monthLabel, '2027 年 1 月');
    assert.deepEqual(Array.from(hist.rows, r => r.id), ['2027-01-02']);

    hist.monthPrev();
    await until(() => !hist.loading);
    assert.equal(hist.month, '2026-12');
    hist.monthPrev();
    await until(() => !hist.loading);
    assert.equal(hist.month, '2026-11');
    assert.deepEqual(Array.from(hist.rows, r => r.id), ['2026-11-05']);

    hist.monthPrev();
    await until(() => !hist.loading);
    assert.equal(hist.month, '2026-10');
    assert.equal(hist.empty, true);
    assert.equal(hist.rows.length, 0);

    const beforeOpen = rt.navs.length;
    hist.monthNext();
    await until(() => !hist.loading && hist.month === '2026-11');
    hist.open(hist.rows[0]);
    const dayNav = await nextNav(rt, beforeOpen);
    assert.equal(dayNav.uri, 'pages/day/day');
    assert.equal(dayNav.params.day, '2026-11-05');
    assert.equal(dayNav.params.month, '2026-11');
    await settle(rt.host);
  } finally { await shutdown(rt); }
});

test('new note starts expanded and refuses whitespace-only save without creating a record', async () => {
  const rt = await boot();
  try {
    const edit = await rt.page('edit', {action: 'new'});
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    assert.equal(edit.open, true);
    assert.equal(edit.id, '');
    assert.equal(edit.kb.insert(' \n '), true);
    await until(() => edit.text === ' \n ');
    edit.save();
    await until(() => edit.message === '内容不能为空');
    assert.equal(rt.navs.length, 0);
    await settle(rt.host);
    const listed = await call(rt.store, 'list', {offset: 0, limit: 12, filter: 'all'});
    assert.equal(listed.items.length, 0);
    assert.equal(listed.hasMore, false);
  } finally { await shutdown(rt); }
});

test('edit cancel through exit menu round-trip: discard preserves original body and leaves no draft', async () => {
  const rt = await boot();
  try {
    await call(rt.store, 'save', {id: 'keep1', body: '原始正文\n第二段', created: 1700000000000});
    const edit = await rt.page('edit', {id: 'keep1'});
    edit.onInit();
    await until(() => edit.kb && edit.ready && edit.text.length > 0);
    assert.equal(edit.open, false);
    edit.kb.setCursor(edit.text.length);
    assert.equal(edit.kb.insert('\n改动内容'), true);
    await until(() => edit.text.endsWith('改动内容'));

    const beforeExit = rt.navs.length;
    edit.cancel();
    const exit = await nextNav(rt, beforeExit);
    assert.equal(exit.uri, 'pages/menu/menu');
    assert.equal(exit.params.mode, 'exit');
    assert.equal(exit.params.id, 'keep1');

    await navGap();
    const menu = await rt.page('menu', exit.params);
    menu.onInit();
    await until(() => menu.ready && menu.allowed);
    assert.ok(menu.rows.some(r => r.action === 'discard'));
    const beforeDiscard = rt.navs.length;
    menu.choose('discard');
    const back = await nextNav(rt, beforeDiscard);
    assert.equal(back.uri, 'pages/edit/edit');
    assert.equal(back.params.id, 'keep1');
    assert.equal(back.params.action, 'discard');

    await navGap();
    const edit2 = await rt.page('edit', back.params);
    const beforeRead = rt.navs.length;
    edit2.onInit();
    const read = await nextNav(rt, beforeRead);
    assert.equal(read.uri, 'pages/read/read');
    assert.equal(read.params.id, 'keep1');
    await settle(rt.host);
    const stored = await call(rt.store, 'load', 'keep1');
    assert.equal(stored.body, '原始正文\n第二段');
    assert.equal(stored.created, 1700000000000);
    assert.equal(await call(rt.store, 'draftGet'), null);
  } finally { await shutdown(rt); }
});

test('menu exit save carries the fresh edit page through to read within one throttle window', async () => {
  const rt = await boot();
  try {
    await call(rt.store, 'save', {id: 'fast1', body: '原始正文', created: 1700000000000});
    const edit = await rt.page('edit', {id: 'fast1'});
    edit.onInit();
    await until(() => edit.kb && edit.ready && edit.text === '原始正文');
    edit.kb.setCursor(edit.text.length);
    edit.kb.insert('修改');
    await until(() => edit.text === '原始正文修改');
    const beforeExit = rt.navs.length;
    edit.cancel();
    const exit = await nextNav(rt, beforeExit);
    assert.equal(exit.uri, 'pages/menu/menu');

    await navGap();
    const menu = await rt.page('menu', exit.params);
    menu.onInit();
    await until(() => menu.ready && menu.allowed);
    const before = rt.navs.length;
    menu.choose('save');
    const toEdit = await nextNav(rt, before);
    assert.equal(toEdit.uri, 'pages/edit/edit');
    assert.equal(toEdit.params.action, 'save');

    const edit2 = await rt.page('edit', toEdit.params);
    edit2.onInit();
    const read = await nextNav(rt, before + 1);
    assert.equal(read.uri, 'pages/read/read');
    assert.equal(read.params.id, 'fast1');
    await settle(rt.host);
    const stored = await call(rt.store, 'load', 'fast1');
    assert.equal(stored.body, '原始正文修改');
    assert.equal(stored.created, 1700000000000);
    assert.equal(await call(rt.store, 'draftGet'), null);
  } finally { await shutdown(rt); }
});

test('menu pin/unpin updates index pinned filter and confirm delete restores through trash', async () => {
  const rt = await boot();
  try {
    const seed1 = await call(rt.store, 'save', {id: 'p1', body: '第一条正文', created: new Date(2026, 10, 3, 12, 0).getTime()});
    const seed2 = await call(rt.store, 'save', {id: 'p2', body: '第二条正文\n保持完整', created: new Date(2026, 10, 4, 12, 0).getTime()});

    await navGap();
    const m1 = await rt.page('menu', {mode: 'record', id: 'p1', anchor: 0, pinned: false, revision: seed1.revision});
    m1.onInit();
    await until(() => m1.ready && m1.allowed);
    const beforePin = rt.navs.length;
    m1.choose('pin');
    const pinNav = await nextNav(rt, beforePin);
    assert.equal(pinNav.uri, 'pages/read/read');
    await settle(rt.host);
    assert.equal((await call(rt.store, 'load', 'p1')).pinned, true);

    await navGap();
    const pinnedIndex = await rt.page('index', {});
    pinnedIndex.onInit();
    await until(() => pinnedIndex.ready && !pinnedIndex.loading);
    pinnedIndex.toggleFilter();
    await until(() => !pinnedIndex.loading && pinnedIndex.filter === 'pinned');
    assert.deepEqual(Array.from(pinnedIndex.rows, r => r.id), ['p1']);

    await navGap();
    const m2 = await rt.page('menu', {mode: 'record', id: 'p1', anchor: 0, pinned: true, revision: seed1.revision});
    m2.onInit();
    await until(() => m2.ready && m2.allowed);
    const beforeUnpin = rt.navs.length;
    m2.choose('pin');
    await nextNav(rt, beforeUnpin);
    await settle(rt.host);
    assert.equal((await call(rt.store, 'load', 'p1')).pinned, false);

    await navGap();
    const m3 = await rt.page('menu', {mode: 'record', id: 'p2', anchor: 0, pinned: false, revision: seed2.revision});
    m3.onInit();
    await until(() => m3.ready && m3.allowed);
    const beforeConfirm = rt.navs.length;
    m3.choose('delete-confirm');
    const confirmNav = await nextNav(rt, beforeConfirm);
    assert.equal(confirmNav.uri, 'pages/menu/menu');
    assert.equal(confirmNav.params.mode, 'confirm');
    await settle(rt.host);
    assert.equal((await call(rt.store, 'load', 'p2')).deleted, false);

    await navGap();
    const confirm = await rt.page('menu', confirmNav.params);
    confirm.onInit();
    await until(() => confirm.ready && confirm.allowed);
    const beforeDelete = rt.navs.length;
    confirm.choose('delete');
    const delNav = await nextNav(rt, beforeDelete);
    assert.equal(delNav.uri, 'pages/index/index');
    await settle(rt.host);
    const trashed = await call(rt.store, 'load', 'p2');
    assert.equal(trashed.deleted, true);
    assert.equal(trashed.body, '第二条正文\n保持完整');

    await navGap();
    const trash = await rt.page('trash', {});
    trash.onInit();
    await until(() => trash.ready && !trash.loading);
    assert.deepEqual(Array.from(trash.rows, r => r.id), ['p2']);
    const beforeRestore = rt.navs.length;
    trash.open(trash.rows[0]);
    const restoreNav = await nextNav(rt, beforeRestore);
    assert.equal(restoreNav.uri, 'pages/read/read');
    assert.equal(restoreNav.params.notice, 'restored');
    await settle(rt.host);
    const restored = await call(rt.store, 'load', 'p2');
    assert.equal(restored.deleted, false);
    assert.equal(restored.body, '第二条正文\n保持完整');
  } finally { await shutdown(rt); }
});

test('true app reload restores saved record and persisted draft with pinyin, cursor and collapsed keyboard', async () => {
  const rt = await boot();
  let rt2 = null;
  try {
    await call(rt.store, 'save', {id: 'persist1', body: '持久化正文', created: 1700000000000});
    const edit = await rt.page('edit', {action: 'new'});
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    edit.kb.insert('开头');
    await until(() => edit.text === '开头');
    await navGap();
    for (const ch of 'nih') tapLetter(edit, ch);
    await until(() => edit.pinyin === 'nih');
    await until(() => edit.candidates.length > 0);
    edit.kb.setCursor(1);
    await until(() => edit.cursor === 1);
    edit.toggle();
    await until(() => edit.open === false);
    const before = rt.navs.length;
    edit.leaveDraft();
    await nextNav(rt, before);
    await settle(rt.host);
    const stored = await call(rt.store, 'draftGet');
    assert.equal(stored.body, '开头');
    assert.equal(stored.pinyin, 'nih');

    const root = rt.host.root;
    await closeRuntime(rt);
    rt.host.clock.dispose();

    rt2 = await boot(root);
    const saved = await call(rt2.store, 'load', 'persist1');
    assert.equal(saved.body, '持久化正文');
    assert.equal(saved.created, 1700000000000);
    const draft = await call(rt2.store, 'draftGet');
    assert.equal(draft.body, '开头');
    assert.equal(draft.pinyin, 'nih');
    assert.equal(draft.cursor, 1);
    assert.equal(draft.open, false);

    const restored = await rt2.page('edit', {id: draft.id, draft: true});
    restored.onInit();
    await until(() => restored.kb && restored.ready);
    assert.equal(restored.text, '开头');
    assert.equal(restored.pinyin, 'nih');
    assert.equal(restored.cursor, 1);
    assert.equal(restored.open, false);
    await until(() => restored.candidates.length > 0);
    assert.ok(restored.candidates.some(c => c.text === '你' || c.text === '你好'));
    restored.toggle();
    await until(() => restored.open === true);
    assert.equal(restored.pinyin, 'nih');
    assert.equal(restored.text, '开头');
  } finally {
    if (rt2) await shutdown(rt2);
    else { try { await rt.host.cleanup(); } catch (e) {} }
  }
});

test('punctuation-only record pages and edits without unrecoverable layout failure', async () => {
  const rt = await boot();
  try {
    const body = '。'.repeat(80) + '\n' + '（'.repeat(60) + '正文。';
    await call(rt.store, 'save', {id: 'punct1', body, created: 1700000000000});
    const read = await rt.page('read', {id: 'punct1'});
    read.onInit();
    await until(() => read.loaded || read.message);
    assert.equal(read.loaded, true, 'read page must not fail pagination: ' + read.message);
    assert.ok(read.total > 1);
    assert.equal(read.page.start, 0);
    let guard = 0;
    while (read.page.end < read.text.length && guard++ < 200) read.turn(1);
    assert.equal(read.page.end, body.length);
    assert.ok(read.counter.startsWith('已读完'));
    const lastAnchor = read.anchor;
    read.onHide();
    await settle(rt.host);
    const setting = await call(rt.store, 'settingGet', 'read-punct1');
    assert.equal(setting.anchor, lastAnchor);
    read.onDestroy();

    const edit = await rt.page('edit', {id: 'punct1'});
    edit.onInit();
    await until(() => edit.kb && edit.ready && edit.text === body);
    edit.kb.setCursor(body.length);
    assert.equal(edit.kb.insert('。'), true);
    await until(() => edit.text.length === body.length + 1 && edit.text.endsWith('。'));
    assert.ok(edit.lines.length > 0);
    assert.equal(edit.counter, Buffer.byteLength(body + '。', 'utf8') + ' / 3072');
    edit.onDestroy();
    await settle(rt.host);
  } finally { await shutdown(rt); }
});

test('edit tools clipboard picker lists multiple entries and pastes the chosen older entry', async () => {
  const rt = await boot();
  try {
    const session = rt.app.getSession();
    assert.equal(session.clipboardPut('旧条目\n第二行'), true);
    assert.equal(session.clipboardPut('新条目'), true);
    const edit = await rt.page('edit', {action: 'new'});
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    assert.equal(edit.kb.insert('正文'), true);
    await until(() => edit.text === '正文');

    await navGap();
    const beforeTools = rt.navs.length;
    edit.tools();
    const toolsNav = await nextNav(rt, beforeTools);
    assert.equal(toolsNav.uri, 'pages/menu/menu');
    assert.equal(toolsNav.params.mode, 'tool');
    assert.equal(toolsNav.params.id, '');
    edit.onHide();
    await settle(rt.host);

    await navGap();
    const menu = await rt.page('menu', toolsNav.params);
    menu.onInit();
    await until(() => menu.ready && menu.allowed);
    const beforeClip = rt.navs.length;
    menu.activate('paste');
    const clipNav = await nextNav(rt, beforeClip);
    assert.equal(clipNav.uri, 'pages/menu/menu');
    assert.equal(clipNav.params.mode, 'clipboard');
    menu.onHide();
    await settle(rt.host);

    await navGap();
    const clip = await rt.page('menu', clipNav.params);
    clip.onInit();
    await until(() => clip.ready && clip.allowed);
    assert.deepEqual(JSON.parse(JSON.stringify(Array.from(clip.rows, r => r.action))), ['paste:0', 'paste:1']);
    assert.deepEqual(JSON.parse(JSON.stringify(Array.from(clip.rows, r => r.title))), ['新条目', '旧条目\n第二行']);
    const beforePaste = rt.navs.length;
    clip.activate('paste:1');
    const pasteNav = await nextNav(rt, beforePaste);
    assert.equal(pasteNav.uri, 'pages/edit/edit');
    assert.equal(pasteNav.params.action, 'paste:1');
    clip.onHide();
    await settle(rt.host);

    await navGap();
    const resumed = await rt.page('edit', pasteNav.params);
    resumed.onInit();
    await until(() => resumed.kb && resumed.ready);
    await until(() => resumed.text === '正文旧条目\n第二行');
    assert.equal(resumed.kb.snapshot().text, '正文旧条目\n第二行');
    resumed.applyAction('paste:1x');
    await until(() => resumed.message === '剪切板内容不可用');
    assert.equal(resumed.text, '正文旧条目\n第二行');
    resumed.applyAction('paste:0');
    await until(() => resumed.text === '正文旧条目\n第二行新条目');
    assert.equal(resumed.message, '', 'successful paste clears the stale clipboard refusal');
    resumed.onDestroy();
    await settle(rt.host);
  } finally { await shutdown(rt); }
});

test('extreme record with long unbroken text, marks after newline and lone CR reads and edits intact', async () => {
  const rt = await boot();
  try {
    const body = 'a'.repeat(1500) + '\n\u0301首字组合\n' + '行一\r\n行二\r' + '\u200d\n尾句';
    await call(rt.store, 'save', {id: 'edge1', body, created: 1700000000000});
    const read = await rt.page('read', {id: 'edge1'});
    read.onInit();
    await until(() => read.loaded || read.message);
    assert.equal(read.loaded, true, 'read failed: ' + read.message);
    let rebuilt = '', guard = 0;
    do {
      for (const l of read.lines) {
        assert.ok(!/[\r\n]/.test(l.text), 'line text must not contain a line break');
        rebuilt += l.text;
      }
      if (read.page.end >= read.text.length) break;
      read.turn(1);
      assert.ok(++guard < 200);
    } while (true);
    assert.equal(rebuilt.replace(/\s/g, ''), body.replace(/\s/g, ''));
    assert.ok(rebuilt.includes('\u0301首字组合'));
    assert.ok(rebuilt.includes('尾句'));
    assert.equal(read.page.end, body.length);
    read.onDestroy();

    await navGap();
    const edit = await rt.page('edit', {id: 'edge1'});
    edit.onInit();
    await until(() => edit.kb && edit.ready && edit.text === body);
    edit.kb.setCursor(edit.text.length);
    assert.equal(edit.kb.insert('\u0301'), true);
    await until(() => edit.text.endsWith('尾句\u0301'));
    edit.kb.setCursor(body.length);
    edit.refresh(true);
    for (const l of edit.lines) assert.ok(!/[\r\n]/.test(l.text));
    assert.ok(edit.lines.some(l => l.text.includes('尾句')));
    edit.kb.home();
    edit.refresh(true);
    let foundMark = false, pages = 0;
    while (pages++ < 60) {
      for (const l of edit.lines) assert.ok(!/[\r\n]/.test(l.text));
      if (edit.lines.some(l => l.text.includes('\u0301首字组合'))) { foundMark = true; break; }
      if (edit.pg.end >= edit.text.length) break;
      edit.turn(1);
    }
    assert.ok(foundMark, 'leading combining mark stays visible in editor pages');
    edit.onDestroy();
    await settle(rt.host);
  } finally { await shutdown(rt); }
});

test('continuous taps, type switch commits pinyin and rapid save submits exactly once', async () => {
  const rt = await boot();
  try {
    const edit = await rt.page('edit', {action: 'new'});
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    await navGap();
    for (const ch of 'ni') tapLetter(edit, ch);
    await until(() => edit.pinyin === 'ni');
    await until(() => edit.candidates.length > 0);
    edit.mode();
    await until(() => edit.type === 1 && edit.text === 'ni' && edit.pinyin === '');
    edit.mode();
    await until(() => edit.type === 2);
    await navGap();
    tapLetter(edit, 'q');
    await until(() => edit.text === 'niQ');

    const before = rt.navs.length;
    edit.save(); edit.save(); edit.applyAction('save');
    const nav = await nextNav(rt, before);
    assert.equal(nav.uri, 'pages/read/read');
    await settle(rt.host);
    assert.equal(rt.navs.length, before + 1, 'rapid save taps navigate once');
    const listed = await call(rt.store, 'list', {offset: 0, limit: 12, filter: 'all'});
    assert.equal(listed.items.length, 1);
    assert.equal(listed.items[0].id, nav.params.id);
    const saved = await call(rt.store, 'load', nav.params.id);
    assert.equal(saved.body, 'niQ');
    assert.equal(saved.revision, 1);

    await navGap();
    const edit2 = await rt.page('edit', {id: saved.id});
    edit2.onInit();
    await until(() => edit2.kb && edit2.ready && edit2.text === 'niQ');
    edit2.kb.setCursor(edit2.text.length);
    assert.equal(edit2.kb.insert('!'), true);
    await until(() => edit2.text === 'niQ!');
    const before2 = rt.navs.length;
    edit2.save(); edit2.applyAction('save');
    await nextNav(rt, before2);
    await settle(rt.host);
    assert.equal(rt.navs.length, before2 + 1, 'rapid update save never double submits');
    const again = await call(rt.store, 'load', saved.id);
    assert.equal(again.body, 'niQ!');
    assert.equal(again.revision, 2, 'one save bumps revision exactly once');
    assert.equal(again.created, saved.created);

    await navGap();
    const edit3 = await rt.page('edit', {action: 'new'});
    edit3.onInit();
    await until(() => edit3.kb && edit3.ready);
    await navGap();
    for (const ch of 'ma') tapLetter(edit3, ch);
    await until(() => edit3.pinyin === 'ma');
    const before3 = rt.navs.length;
    edit3.applyAction('discard');
    const nav3 = await nextNav(rt, before3);
    assert.equal(nav3.uri, 'pages/index/index');
    await settle(rt.host);
    assert.equal(await call(rt.store, 'draftGet'), null);
    const listed2 = await call(rt.store, 'list', {offset: 0, limit: 12, filter: 'all'});
    assert.equal(listed2.items.length, 1, 'discard with pending pinyin creates no record');
    assert.equal((await call(rt.store, 'load', saved.id)).body, 'niQ!');
  } finally { await shutdown(rt); }
});

test('interrupted index commit and orphan page recover the last complete version on reload', async () => {
  const rt = await boot();
  let rt2 = null;
  try {
    await call(rt.store, 'save', {id: 'int1', body: '版本一', created: 1700000000000});
    await call(rt.store, 'save', {id: 'int1', body: '版本二', created: 1700000000000});
    for (let i = 1; i <= 5; i++) await call(rt.store, 'save', {id: 'f' + i, body: '填充' + i});
    await settle(rt.host);

    const dir = rt.host.local('internal://app/lb1/p0');
    const slots = [];
    for (const n of ['i0.json', 'i1.json']) slots.push({n, seq: JSON.parse(await fs.readFile(dir + '/' + n, 'utf8')).seq});
    slots.sort((a, b) => b.seq - a.seq);
    const next = 'i' + ((slots[0].seq + 1) % 2) + '.json';
    await fs.writeFile(dir + '/' + next, '{"v":1,"seq":' + (slots[0].seq + 1) + ',"data":{"items":[');

    rt.host.inject('writeText', /\/p1\/i1\.json$/, 'partial');
    let failed = false;
    try { await call(rt.store, 'save', {id: 'int2', body: '孤儿正文'}); } catch (e) { failed = true; }
    assert.equal(failed, true);
    await settle(rt.host);
    await fs.writeFile(rt.host.local('internal://app/lb1/p1/i1.json'), '{"v":1,"seq":1,"data":{"items":[');

    const root = rt.host.root;
    rt.host.clock.dispose();

    rt2 = await boot(root);
    const recovered = await call(rt2.store, 'load', 'int1');
    assert.equal(recovered.body, '版本二');
    assert.equal(recovered.created, 1700000000000);
    const listed = await call(rt2.store, 'list', {offset: 0, limit: 12, filter: 'all'});
    assert.deepEqual(Array.from(listed.items, x => x.id).sort(), ['f1', 'f2', 'f3', 'f4', 'f5', 'int1']);
    let missing = false;
    try { await call(rt2.store, 'load', 'int2'); } catch (e) { missing = /Record not found/.test(String(e)); }
    assert.equal(missing, true, 'interrupted orphan record must not appear');

    const nextVersion = await call(rt2.store, 'save', {id: 'int1', body: '版本三'});
    assert.equal(nextVersion.revision, 3);
    const orphanRetry = await call(rt2.store, 'save', {id: 'int2', body: '恢复后新记录'});
    assert.equal(orphanRetry.revision, 1);
    await settle(rt2.host);
    const all = await call(rt2.store, 'list', {offset: 0, limit: 12, filter: 'all'});
    assert.deepEqual(Array.from(all.items, x => x.id).sort(), ['f1', 'f2', 'f3', 'f4', 'f5', 'int1', 'int2']);
    assert.equal((await call(rt2.store, 'load', 'int1')).body, '版本三');
  } finally {
    if (rt2) await shutdown(rt2);
    else { try { await rt.host.cleanup(); } catch (e) {} }
  }
});

test('page-level device failure leaves honest state and retries through the real store', async () => {
  const rt = await boot(undefined, {device: 'fail'});
  try {
    await call(rt.store, 'save', {id: 'dev1', body: '设备失败重试正文', created: new Date(2024, 1, 29, 12, 0, 0).getTime()});
    await settle(rt.host);
    const cases = [];
    async function failedPage(name, params) {
      const p = await rt.page(name, params);
      p.onInit();
      assert.equal(p.ready, false, name);
      assert.equal(p.w, 0, name);
      assert.equal(p.h, 0, name);
      assert.equal(p.info === undefined ? null : p.info, null, name);
      assert.match(p.message, /设备信息失败/, name);
      cases.push({ name, params, p });
      return p;
    }
    const index = await failedPage('index', {});
    const history = await failedPage('history', { month: '2024-02' });
    const day = await failedPage('day', { day: '2024-02-29', month: '2024-02' });
    const trash = await failedPage('trash', {});
    const menu = await failedPage('menu', { mode: 'app' });
    const edit = await failedPage('edit', { action: 'new' });
    const read = await failedPage('read', { id: 'dev1' });
    assert.equal(index.rows.length, 0);
    assert.equal(history.days.length, 0);
    assert.equal(day.rows.length, 0);
    assert.equal(trash.rows.length, 0);
    assert.equal(menu.rows.length, 0);
    assert.equal(edit.kb, null);
    assert.equal(read.loaded, false);
    assert.equal(rt.navs.length, 0);
    assert.ok(rt.device.calls.length >= 7);

    rt.device.mode = 'ok';
    for (const c of cases) {
      rt.app.setLiubaiParams(c.params);
      c.p.retry();
    }
    await until(() => index.ready && !index.loading && index.message === '' && index.rows.length === 1);
    assert.equal(index.rows[0].id, 'dev1');
    await until(() => history.ready && !history.loading && history.days.length === 1);
    assert.equal(history.days[0].date, '2024-02-29');
    await until(() => day.ready && !day.loading && day.rows.length === 1);
    assert.equal(day.rows[0].id, 'dev1');
    await until(() => trash.ready && !trash.loading && trash.message === '' && trash.empty === true);
    await until(() => menu.ready && menu.allowed && menu.loading === false && menu.rows.length === 1);
    await until(() => edit.ready && edit.kb && edit.text === '');
    await until(() => read.ready && read.loaded && read.text === '设备失败重试正文');
    for (const c of cases) {
      assert.equal(c.p.ready, true, c.name);
      assert.equal(c.p.w, 412, c.name);
      assert.equal(c.p.h, 484, c.name);
      assert.equal(c.p.message, '', c.name);
    }
  } finally { await shutdown(rt); }
});

test('missing simulator file API fails honestly on pages and recovers after API returns', async () => {
  const rt = await createRuntime();
  try {
    const saved = {
      readText: rt.host.readText, writeText: rt.host.writeText,
      get: rt.host.get, mkdir: rt.host.mkdir, delete: rt.host.delete, list: rt.host.list
    };
    rt.host.readText = undefined;
    rt.host.writeText = undefined;
    rt.host.get = undefined;
    rt.host.mkdir = undefined;
    rt.host.delete = undefined;
    rt.host.list = undefined;
    rt.app.onCreate();
    await until(() => rt.app.getLiubaiStoreState() === 'failed');
    let direct = null;
    rt.app.getStore().list({}, e => { direct = e; });
    assert.ok(direct instanceof Error && /not initialized/i.test(direct.message),
      'raw store calls refuse honestly while initialization is failed');

    const index = await rt.page('index', {});
    index.onInit();
    index.onShow();
    await until(() => index.ready && index.loading === false && /没读到/.test(index.message));
    assert.equal(index.rows.length, 0, 'no fabricated rows when the file API is missing');
    assert.equal(index.empty, false, 'missing API is an error, not an empty list');
    assert.equal(index.hasMore, false);
    assert.equal(index.offset, 0);
    assert.equal(rt.navs.length, 0);

    const history = await rt.page('history', { month: '2024-02' });
    history.onInit();
    await until(() => history.ready && history.loading === false && /没读到/.test(history.message));
    assert.equal(history.days.length, 0);

    const edit = await rt.page('edit', { action: 'new' });
    edit.onInit();
    await until(() => edit.message !== '');
    assert.equal(edit.ready, false);
    assert.equal(edit.kb, null, 'editor must not start without a real store');
    assert.equal(rt.navs.length, 0);

    Object.assign(rt.host, saved);
    index.retry();
    await until(() => rt.app.getLiubaiStoreState() === 'ready');
    await until(() => index.ready && index.loading === false && index.message === '' && index.empty === true);
    assert.equal(index.rows.length, 0);
    history.retry();
    await until(() => history.ready && history.loading === false && history.message === '' && history.empty === true);
    assert.equal(history.days.length, 0);
    edit.retry();
    await until(() => edit.ready && edit.kb && edit.text === '');
    assert.equal(edit.message, '');
  } finally { await shutdown(rt); }
});

test('page device timeout ignores late success, retries with fresh generations and cancels on destroy', async () => {
  const rt = await boot(undefined, {device: 'pending'});
  try {
    const page = await rt.page('index', {});
    page.onInit();
    assert.equal(page.ready, false);
    assert.match(page.message, /正在读取设备/);
    assert.equal(rt.device.pending.length, 1);
    const stale = rt.device.pending[0];
    rt.host.clock.advance(6000);
    assert.equal(page.ready, false);
    assert.equal(page.w, 0);
    assert.equal(page.h, 0);
    assert.equal(page.info, null);
    assert.match(page.message, /超时/);
    assert.equal(page.rows.length, 0);
    stale.success({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' });
    assert.equal(page.ready, false, 'late success after timeout must be ignored');
    assert.match(page.message, /超时/);

    page.retry();
    assert.equal(rt.device.pending.length, 2);
    const older = rt.device.pending[1];
    page.retry();
    assert.equal(rt.device.pending.length, 3);
    const latest = rt.device.pending[2];
    older.success({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' });
    assert.equal(page.ready, false, 'superseded retry success must be ignored');
    assert.equal(page.rows.length, 0);
    latest.success({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' });
    assert.equal(page.ready, true);
    assert.equal(page.w, 412);
    await until(() => !page.loading && page.message === '');

    const pendingBefore = rt.device.pending.length;
    const trash = await rt.page('trash', {});
    trash.onInit();
    assert.equal(rt.device.pending.length, pendingBefore + 1);
    const late = rt.device.pending.at(-1);
    trash.onDestroy();
    late.success({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' });
    assert.equal(trash.ready, false);
    assert.equal(trash.rows.length, 0);
    assert.equal(trash.loading, false);
  } finally { await shutdown(rt); }
});

test('menu onHide cancels pending device refresh and never restores over a real failure', async () => {
  const rt = await boot();
  try {
    const menu = await rt.page('menu', { mode: 'app' });
    menu.onInit();
    await until(() => menu.ready && menu.allowed && !menu.loading);
    assert.equal(menu.w, 412);
    assert.equal(menu.message, '');

    rt.device.mode = 'pending';
    menu.onShow();
    assert.equal(menu.allowed, false);
    const before = rt.device.pending.length;
    assert.equal(before, 1);
    const stale = rt.device.pending[0];
    menu.onHide();
    assert.equal(menu.ready, true);
    assert.equal(menu.allowed, true);
    assert.equal(menu.message, '');
    stale.success({ windowWidth: 336, windowHeight: 480, screenShape: 'rect' });
    assert.equal(menu.ready, true, 'late device success must not rewrite hidden page');
    assert.equal(menu.w, 412);
    assert.equal(menu.allowed, true);
    assert.equal(menu.message, '');
    rt.host.clock.advance(6000);
    assert.equal(menu.message, '', 'cancelled device timer must not fire after hide');

    menu.onShow();
    const failing = rt.device.pending.at(-1);
    assert.equal(rt.device.pending.length, 2);
    failing.fail({}, 300);
    assert.equal(menu.ready, false);
    assert.equal(menu.allowed, false);
    assert.match(menu.message, /设备信息失败/);
    menu.onHide();
    assert.equal(menu.ready, false, 'hide after real failure must not restore stale readiness');
    assert.equal(menu.allowed, false);
    assert.match(menu.message, /设备信息失败/);

    rt.device.mode = 'ok';
    menu.retry();
    await until(() => menu.ready && menu.allowed && !menu.loading);
    assert.equal(menu.w, 412);
    assert.equal(menu.message, '');
  } finally { await shutdown(rt); }
});

test('page-level zero/NaN/bad-shape/exception device info never fabricates geometry', async () => {
  const rt = await boot();
  try {
    for (const [mode, pattern] of [['zero', /尺寸无效/], ['nan', /尺寸无效/], ['badshape', /尺寸无效/], ['throw', /设备信息失败/], ['fail', /设备信息失败/]]) {
      rt.device.mode = mode;
      const menu = await rt.page('menu', { mode: 'app' });
      menu.onInit();
      assert.equal(menu.ready, false, mode);
      assert.equal(menu.w, 0, mode);
      assert.equal(menu.h, 0, mode);
      assert.equal(menu.info, null, mode);
      assert.match(menu.message, pattern, mode);
      assert.equal(menu.rows.length, 0, mode);
      assert.equal(rt.navs.length, 0, mode);
    }
    for (const mode of ['zero', 'nan', 'badshape']) {
      rt.device.mode = mode;
      const index = await rt.page('index', {});
      index.onInit();
      assert.equal(index.ready, false, mode);
      assert.equal(index.w, 0, mode);
      assert.equal(index.h, 0, mode);
      assert.equal(index.info, null, mode);
      assert.match(index.message, /尺寸无效/, mode);
      assert.equal(index.rows.length, 0, mode);
    }
  } finally { await shutdown(rt); }
});

test('real store history aggregates leap day across metadata pages and rejects impossible day pages', async () => {
  const rt = await boot();
  try {
    for (let d = 17; d <= 29; d++) {
      await call(rt.store, 'save', { id: 'leap-' + d, body: '闰年正文 ' + d, created: new Date(2024, 1, d, 10, 0, 0).getTime() });
    }
    await settle(rt.host);
    const history = await rt.page('history', { month: '2024-02' });
    history.onInit();
    await until(() => history.ready && !history.loading && history.days.length === 13);
    assert.equal(history.days[0].date, '2024-02-29');
    assert.equal(history.days[0].num, '29');
    assert.equal(history.days[0].title, '02 月 29 日');
    assert.equal(history.days[0].count, 1);
    assert.equal(history.days.at(-1).date, '2024-02-17');
    assert.ok(history.rows.every(r => r.body === undefined));
    const seen = [];
    for (let guard = 0; guard < 20; guard++) {
      for (const r of history.rows) seen.push(r.date);
      if (!history.hasMore) break;
      history.next();
    }
    assert.deepEqual(seen, Array.from(history.days, d => d.date));
    assert.equal(history.hasPrev, true);
    history.prev();
    history.monthNext();
    assert.equal(history.month, '2024-03');
    await until(() => history.ready && !history.loading && history.month === '2024-03' && history.empty === true);
    assert.equal(history.days.length, 0);
    history.monthPrev();
    assert.equal(history.month, '2024-02');
    await until(() => history.ready && !history.loading && history.days.length === 13);
    const navBefore = rt.navs.length;
    history.open(history.days.find(d => d.date === '2024-02-29'));
    const nav = await nextNav(rt, navBefore);
    assert.equal(nav.uri, 'pages/day/day');
    assert.deepEqual(JSON.parse(JSON.stringify(nav.params)), { day: '2024-02-29', month: '2024-02' });
    await navGap();
    const day = await rt.page('day', { day: '2024-02-29', month: '2024-02' });
    day.onInit();
    await until(() => day.ready && !day.loading && day.rows.length === 1);
    assert.equal(day.rows[0].id, 'leap-29');
    assert.equal(day.rows[0].date, '2024-02-29');
    const bad = await rt.page('day', { day: '2023-02-29', month: '2023-02' });
    bad.onInit();
    assert.equal(bad.ready, false);
    assert.equal(bad.w, 0);
    assert.equal(bad.rows.length, 0);
    assert.match(bad.message, /日期参数无效/);
  } finally { await shutdown(rt); }
});

test('save write stall times out honestly, fences retry until rollback, then real retry persists', async () => {
  const rt = await boot();
  try {
    await call(rt.store, 'save', {id: 'stall1', body: '原始正文', created: 1700000000000});
    const edit = await rt.page('edit', {id: 'stall1'});
    edit.onInit();
    await until(() => edit.kb && edit.ready && edit.text === '原始正文');
    edit.kb.setCursor(edit.text.length);
    edit.kb.insert('\n写入中');
    await until(() => edit.text.endsWith('写入中'));
    rt.host.inject('writeText', /\/b/, 'stall');
    const before = rt.navs.length;
    edit.save();
    assert.equal(edit.saving, true);
    await rt.host.waitForStall();
    assert.equal(rt.host.pending.length, 1);
    assert.equal(rt.navs.length, before);
    assert.equal(edit.text, '原始正文\n写入中');
    rt.host.clock.advance(10000);
    await until(() => !edit.saving && /没存上/.test(edit.message));
    assert.match(edit.message, /timeout|超时/i);
    assert.equal(rt.navs.length, before);
    edit.save();
    await until(() => !edit.saving && /没存上/.test(edit.message));
    assert.match(edit.message, /native write|rollback|uncertain/i);
    assert.equal(rt.navs.length, before);
    await rt.host.release();
    await settle(rt.host);
    const preserved = await call(rt.store, 'load', 'stall1');
    assert.equal(preserved.body, '原始正文');
    assert.equal(preserved.revision, 1);
    edit.save();
    const nav = await nextNav(rt, before);
    assert.equal(nav.uri, 'pages/read/read');
    assert.equal(nav.params.id, 'stall1');
    await settle(rt.host);
    const after = await call(rt.store, 'load', 'stall1');
    assert.equal(after.body, '原始正文\n写入中');
    assert.equal(after.created, 1700000000000);
    assert.equal(after.revision, 2);
  } finally { await shutdown(rt); }
});

test('draft write stall blocks leave-draft honestly until late rollback, then retry persists', async () => {
  const rt = await boot();
  try {
    const edit = await rt.page('edit', {action: 'new'});
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    edit.kb.insert('停滞草稿');
    await until(() => edit.text === '停滞草稿');
    rt.host.inject('writeText', /\/b/, 'stall');
    rt.host.clock.advance(700);
    await rt.host.waitForStall();
    assert.equal(rt.host.pending.length, 1);
    const before = rt.navs.length;
    edit.leaveDraft();
    assert.equal(edit.saving, true);
    rt.host.clock.advance(10000);
    await until(() => !edit.saving && /草稿没存上/.test(edit.message));
    assert.match(edit.message, /native write|rollback|uncertain/i);
    assert.equal(rt.navs.length, before);
    assert.equal(edit.text, '停滞草稿');
    await rt.host.release();
    await settle(rt.host);
    assert.equal(await call(rt.store, 'draftGet'), null);
    edit.leaveDraft();
    const nav = await nextNav(rt, before);
    assert.equal(nav.uri, 'pages/index/index');
    await settle(rt.host);
    const stored = await call(rt.store, 'draftGet');
    assert.equal(stored.body, '停滞草稿');
  } finally { await shutdown(rt); }
});

test('menu failures stay on page without half-commit and retries complete real store writes', async () => {
  const rt = await boot();
  try {
    await call(rt.store, 'save', {id: 'mretry', body: '原始正文', created: 1700000000000});
    let menu = await rt.page('menu', {mode: 'record', id: 'mretry', anchor: 0});
    menu.onInit();
    await until(() => menu.ready && menu.allowed);
    rt.host.inject('readText', /\/b/, 'fail');
    let before = rt.navs.length;
    menu.choose('copy');
    await until(() => !menu.busy && menu.message);
    assert.match(menu.message, /failed/i);
    assert.equal(rt.navs.length, before);
    assert.equal(rt.app.getSession().clipboardGet(0), '');
    await settle(rt.host);
    menu.choose('copy');
    let nav = await nextNav(rt, before);
    assert.equal(nav.uri, 'pages/read/read');
    await settle(rt.host);
    assert.equal(rt.app.getSession().clipboardGet(0), '原始正文');

    await navGap();
    menu = await rt.page('menu', {mode: 'record', id: 'mretry', anchor: 0});
    menu.onInit();
    await until(() => menu.ready && menu.allowed);
    rt.host.inject('writeText', /\/i[01]\.json$/, 'fail');
    before = rt.navs.length;
    menu.choose('pin');
    await until(() => !menu.busy && menu.message);
    assert.match(menu.message, /failed/i);
    assert.equal(rt.navs.length, before);
    await settle(rt.host);
    let rec = await call(rt.store, 'load', 'mretry');
    assert.equal(rec.pinned, false);
    menu.choose('pin');
    nav = await nextNav(rt, before);
    assert.equal(nav.uri, 'pages/read/read');
    await settle(rt.host);
    rec = await call(rt.store, 'load', 'mretry');
    assert.equal(rec.pinned, true);

    await navGap();
    menu = await rt.page('menu', {mode: 'confirm', id: 'mretry', anchor: 0});
    menu.onInit();
    await until(() => menu.ready && menu.allowed);
    rt.host.inject('writeText', /\/i[01]\.json$/, 'fail');
    before = rt.navs.length;
    menu.choose('delete');
    await until(() => !menu.busy && menu.message);
    assert.match(menu.message, /failed/i);
    assert.equal(rt.navs.length, before);
    await settle(rt.host);
    rec = await call(rt.store, 'load', 'mretry');
    assert.equal(rec.deleted, false);
    menu.choose('delete');
    nav = await nextNav(rt, before);
    assert.equal(nav.uri, 'pages/index/index');
    await settle(rt.host);
    rec = await call(rt.store, 'load', 'mretry');
    assert.equal(rec.deleted, true);

    await navGap();
    menu = await rt.page('menu', {mode: 'read', id: 'mretry', anchor: 7, revision: rec.revision, font: 'normal'});
    menu.onInit();
    await until(() => menu.ready && menu.allowed);
    rt.host.inject('writeText', /s_read-mretry/, 'fail');
    before = rt.navs.length;
    menu.setFont('large');
    await until(() => !menu.busy && menu.message);
    assert.match(menu.message, /failed/i);
    assert.equal(menu.font, 'normal');
    assert.equal(rt.navs.length, before);
    await settle(rt.host);
    assert.equal(await call(rt.store, 'settingGet', 'read-mretry'), null);
    menu.setFont('large');
    await until(() => !menu.busy && menu.font === 'large');
    assert.equal(menu.message, '');
    assert.equal(rt.navs.length, before);
    const setting = await call(rt.store, 'settingGet', 'read-mretry');
    assert.equal(setting.font, 'large');
    assert.equal(setting.anchor, 7);
    assert.equal(setting.revision, rec.revision);
  } finally { await shutdown(rt); }
});

test('edits typed during a stalled save stay in the editor and reuse the same new ID', async () => {
  const rt = await boot();
  try {
    const edit = await rt.page('edit', {action: 'new'});
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    edit.kb.insert('初稿');
    await until(() => edit.text === '初稿');
    rt.host.inject('writeText', /\/b/, 'stall');
    const before = rt.navs.length;
    edit.save();
    assert.equal(edit.saving, true);
    await rt.host.waitForStall();
    assert.equal(rt.host.pending.length, 1);
    edit.kb.insert('+续写');
    await until(() => edit.text === '初稿+续写');
    await rt.host.release();
    await settle(rt.host);
    await until(() => !edit.saving);
    assert.equal(rt.navs.length, before);
    assert.equal(edit.text, '初稿+续写');
    assert.ok(edit.id);
    const assigned = edit.id;
    const first = await call(rt.store, 'load', assigned);
    assert.equal(first.body, '初稿');
    assert.equal(rt.app.getSession().get() && rt.app.getSession().get().id, assigned);
    assert.equal(rt.app.getSession().get().text, '初稿+续写');

    edit.save();
    const nav = await nextNav(rt, before);
    assert.equal(nav.uri, 'pages/read/read');
    assert.equal(nav.params.id, assigned);
    await settle(rt.host);
    const final = await call(rt.store, 'load', assigned);
    assert.equal(final.body, '初稿+续写');
    assert.equal(final.id, assigned);
    const page = await call(rt.store, 'list', {filter: 'all', offset: 0, limit: 12});
    assert.equal(page.total, 1);

    await navGap();
    const existing = await rt.page('edit', {id: assigned});
    existing.onInit();
    await until(() => existing.kb && existing.ready && existing.text === '初稿+续写');
    existing.kb.setCursor(existing.text.length);
    rt.host.inject('writeText', /\/b/, 'stall');
    const beforeExisting = rt.navs.length;
    existing.save();
    await rt.host.waitForStall();
    existing.kb.insert('！');
    await until(() => existing.text === '初稿+续写！');
    await rt.host.release();
    await settle(rt.host);
    await until(() => !existing.saving);
    assert.equal(rt.navs.length, beforeExisting);
    assert.equal(existing.id, assigned);
    assert.equal(existing.text, '初稿+续写！');
    assert.equal(existing.created, final.created);
    const snapshot = await call(rt.store, 'load', assigned);
    assert.equal(snapshot.body, '初稿+续写');
    existing.save();
    const nav2 = await nextNav(rt, beforeExisting);
    assert.equal(nav2.params.id, assigned);
    await settle(rt.host);
    const updated = await call(rt.store, 'load', assigned);
    assert.equal(updated.body, '初稿+续写！');
    assert.equal(updated.created, final.created);
    const after = await call(rt.store, 'list', {filter: 'all', offset: 0, limit: 12});
    assert.equal(after.total, 1);
  } finally { await shutdown(rt); }
});

test('edits typed during a stalled leave-draft stay in the editor until draft is written again', async () => {
  const rt = await boot();
  try {
    const edit = await rt.page('edit', {action: 'new'});
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    edit.kb.insert('草稿');
    await until(() => edit.text === '草稿');
    rt.host.inject('writeText', /\/b/, 'stall');
    const before = rt.navs.length;
    edit.leaveDraft();
    assert.equal(edit.saving, true);
    await rt.host.waitForStall();
    edit.kb.insert('续写');
    await until(() => edit.text === '草稿续写');
    await rt.host.release();
    await settle(rt.host);
    await until(() => !edit.saving);
    assert.equal(rt.navs.length, before);
    assert.equal(edit.text, '草稿续写');
    assert.equal(rt.app.getSession().get().text, '草稿续写');
    const snapshot = await call(rt.store, 'draftGet');
    assert.equal(snapshot.body, '草稿');

    edit.leaveDraft();
    const nav = await nextNav(rt, before);
    assert.equal(nav.uri, 'pages/index/index');
    await settle(rt.host);
    const stored = await call(rt.store, 'draftGet');
    assert.equal(stored.body, '草稿续写');
    assert.equal(rt.navs.length, before + 1);
  } finally { await shutdown(rt); }
});

test('edits typed during a stalled post-save draft clear stay in the editor', async () => {
  const rt = await boot();
  try {
    const seeded = await call(rt.store, 'save', {id: 'postsave1', body: '已存正文', created: 1700000000000});
    const edit = await rt.page('edit', {id: 'postsave1'});
    edit.onInit();
    await until(() => edit.kb && edit.ready && edit.text === '已存正文');
    edit.kb.setCursor(edit.text.length);
    edit.kb.insert('！');
    await until(() => edit.text === '已存正文！');
    rt.host.inject('writeText', /\/lb1\/d[01]\.json$/, 'stall');
    const before = rt.navs.length;
    edit.save();
    await rt.host.waitForStall();
    assert.equal(rt.host.pending.length, 1);
    assert.match(rt.host.calls.filter(c => c.method === 'writeText').at(-1).uri, /\/lb1\/d[01]\.json$/);
    assert.equal(edit.saving, true);
    assert.equal(rt.navs.length, before);
    edit.kb.insert('？');
    await until(() => edit.text === '已存正文！？');
    edit.save();
    assert.equal(rt.navs.length, before);
    edit.discard();
    assert.equal(rt.host.pending.length, 1);
    await rt.host.release();
    await settle(rt.host);
    await until(() => !edit.saving);
    assert.equal(rt.navs.length, before);
    assert.equal(edit.text, '已存正文！？');
    assert.equal(edit.id, 'postsave1');
    assert.equal(rt.app.getSession().get().id, 'postsave1');
    assert.equal(rt.app.getSession().get().text, '已存正文！？');
    const snapshot = await call(rt.store, 'load', 'postsave1');
    assert.equal(snapshot.body, '已存正文！');
    assert.equal(snapshot.revision, seeded.revision + 1);
    edit.save();
    const nav = await nextNav(rt, before);
    assert.equal(nav.uri, 'pages/read/read');
    assert.equal(nav.params.id, 'postsave1');
    await settle(rt.host);
    const final = await call(rt.store, 'load', 'postsave1');
    assert.equal(final.body, '已存正文！？');
    assert.equal(final.revision, seeded.revision + 2);
  } finally { await shutdown(rt); }
});

test('edits typed during a stalled discard clear stay in the editor until discard retries', async () => {
  const rt = await boot();
  try {
    const edit = await rt.page('edit', {action: 'new'});
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    edit.kb.insert('待丢弃');
    await until(() => edit.text === '待丢弃');
    rt.host.inject('writeText', /\/lb1\/d[01]\.json$/, 'stall');
    const before = rt.navs.length;
    edit.discard();
    assert.equal(edit.saving, true);
    await rt.host.waitForStall();
    assert.equal(rt.host.pending.length, 1);
    edit.kb.insert('续写');
    await until(() => edit.text === '待丢弃续写');
    edit.discard();
    assert.equal(rt.host.pending.length, 1);
    await rt.host.release();
    await settle(rt.host);
    await until(() => !edit.saving);
    assert.equal(rt.navs.length, before);
    assert.equal(edit.text, '待丢弃续写');
    edit.discard();
    const nav = await nextNav(rt, before);
    assert.equal(nav.uri, 'pages/index/index');
    await settle(rt.host);
    assert.equal(rt.navs.length, before + 1);
  } finally { await shutdown(rt); }
});

test('CRLF record with short title keeps heading hierarchy on the read page', async () => {
  const rt = await boot();
  try {
    const body = '周末清单\r\n\r\n第一段正文，用于验证标题层级。\r\n第二行正文。';
    await call(rt.store, 'save', {id: 'crlf1', body, created: 1700000000000});
    const read = await rt.page('read', {id: 'crlf1'});
    read.onInit();
    await until(() => read.loaded || read.message);
    assert.equal(read.loaded, true, 'read page failed: ' + read.message);
    const title = read.lines.find(l => l.text === '周末清单');
    const bodyLine = read.lines.find(l => l.text.indexOf('第一段正文') === 0);
    assert.ok(title, 'title line rendered');
    assert.ok(bodyLine, 'body line rendered');
    assert.equal(title.bold, true);
    assert.equal(bodyLine.bold, false);
    assert.ok(title.font > bodyLine.font);
    assert.equal(read.page.start, 0);
    read.onDestroy();
    await settle(rt.host);
  } finally { await shutdown(rt); }
});

test('read ignores invalid font, anchor and fromStart params and restores persisted setting', async () => {
  const rt = await boot();
  try {
    const body = '第一段正文。\n' + ('这是一段用于分页的完整正文内容。\n').repeat(30);
    await call(rt.store, 'save', { id: 'set1', body, created: 1700000000000 });
    const read = await rt.page('read', { id: 'set1' });
    read.onInit();
    await until(() => read.loaded);
    read.turn(1);
    await settle(rt.host);
    const savedAnchor = read.anchor;
    assert.ok(savedAnchor > 0);
    await call(rt.store, 'settingPut', 'read-set1', {revision: read.revision, font: 'large', anchor: savedAnchor});

    await navGap();
    const bad = await rt.page('read', { id: 'set1', font: 'huge', anchor: 'oops', fromStart: 'yes' });
    bad.onInit();
    await until(() => bad.loaded || bad.message);
    assert.equal(bad.loaded, true, bad.message);
    assert.equal(bad.font, 'large');
    assert.ok(bad.page.start <= savedAnchor && bad.page.end > savedAnchor);

    await navGap();
    const neg = await rt.page('read', { id: 'set1', anchor: -5 });
    neg.onInit();
    await until(() => neg.loaded || neg.message);
    assert.equal(neg.loaded, true, neg.message);
    assert.equal(neg.font, 'large');
    assert.ok(neg.page.start <= savedAnchor && neg.page.end > savedAnchor);

    await navGap();
    const valid = await rt.page('read', { id: 'set1', font: 'compact', anchor: 0 });
    valid.onInit();
    await until(() => valid.loaded || valid.message);
    assert.equal(valid.loaded, true, valid.message);
    assert.equal(valid.font, 'compact');
    assert.equal(valid.page.start, 0);

    await navGap();
    const fromStart = await rt.page('read', { id: 'set1', font: 'large', fromStart: true });
    fromStart.onInit();
    await until(() => fromStart.loaded || fromStart.message);
    assert.equal(fromStart.loaded, true, fromStart.message);
    assert.equal(fromStart.font, 'large');
    assert.equal(fromStart.page.start, 0);
  } finally { await shutdown(rt); }
});

test('menu exit with missing session refuses actions and recovers via back to saved record', async () => {
  const rt = await boot();
  try {
    await call(rt.store, 'save', { id: 'rec2', body: '原始正文段落', created: 1700000000000 });
    const edit = await rt.page('edit', { id: 'rec2' });
    edit.onInit();
    await until(() => edit.kb && edit.ready && edit.text === '原始正文段落');
    edit.kb.setCursor(edit.text.length);
    edit.kb.insert('未保存');
    await until(() => edit.text === '原始正文段落未保存');
    const beforeExit = rt.navs.length;
    edit.cancel();
    const exit = await nextNav(rt, beforeExit);
    assert.equal(exit.uri, 'pages/menu/menu');
    assert.equal(exit.params.mode, 'exit');

    rt.app.getSession().clear();
    await navGap();
    const menu = await rt.page('menu', exit.params);
    menu.onInit();
    await until(() => menu.ready && menu.allowed);
    const before = rt.navs.length;
    for (const action of ['continue', 'draft', 'discard', 'save']) {
      menu.choose(action);
      assert.match(menu.message, /\u7f16\u8f91\u72b6\u6001\u4e0d\u53ef\u7528/);
    }
    assert.equal(rt.navs.length, before);
    await settle(rt.host);
    assert.equal((await call(rt.store, 'load', 'rec2')).body, '原始正文段落');

    menu.back();
    const back = await nextNav(rt, before);
    assert.equal(back.uri, 'pages/edit/edit');
    assert.equal(back.params.id, 'rec2');

    await navGap();
    const edit2 = await rt.page('edit', back.params);
    edit2.onInit();
    await until(() => edit2.kb && edit2.ready);
    assert.equal(edit2.text, '原始正文段落');
    assert.equal(edit2.open, false);
  } finally { await shutdown(rt); }
});

test('hiding the editor before the debounce flushes the draft to the real store', async () => {
  const rt = await boot();
  try {
    const edit = await rt.page('edit', { action: 'new' });
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    edit.kb.insert('隐藏前正文');
    await until(() => edit.text === '隐藏前正文');
    assert.equal(await call(rt.store, 'draftGet'), null, 'debounce has not written yet');
    edit.onHide();
    await settle(rt.host);
    const draft = await call(rt.store, 'draftGet');
    assert.ok(draft, 'hide must flush the pending draft');
    assert.equal(draft.body, '隐藏前正文');
    assert.equal(draft.cursor, 5);
    edit.onDestroy();
    await settle(rt.host);

    await navGap();
    const restored = await rt.page('edit', { id: draft.id, draft: true });
    restored.onInit();
    await until(() => restored.kb && restored.ready);
    assert.equal(restored.text, '隐藏前正文');
    assert.equal(restored.cursor, 5);
    restored.onDestroy();
    await settle(rt.host);
  } finally { await shutdown(rt); }
});

test('failed save keeps the latest editor snapshot as a real draft on disk', async () => {
  const rt = await boot();
  try {
    await call(rt.store, 'save', {id: 'snap1', body: '原始正文', created: 1700000000000});
    const edit = await rt.page('edit', {id: 'snap1'});
    edit.onInit();
    await until(() => edit.kb && edit.ready && edit.text === '原始正文');
    edit.kb.setCursor(edit.text.length);
    edit.kb.insert('\n未存内容');
    await until(() => edit.text === '原始正文\n未存内容');
    rt.host.inject('writeText', /\/b/, 'partial');
    edit.save();
    await until(() => !edit.saving && edit.message.indexOf('没存上') >= 0);
    assert.equal(await call(rt.store, 'draftGet'), null);
    rt.host.clock.advance(700);
    await settle(rt.host);
    const draft = await call(rt.store, 'draftGet');
    assert.ok(draft, 'save failure must still persist the editor snapshot as a draft');
    assert.equal(draft.id, 'snap1');
    assert.equal(draft.body, '原始正文\n未存内容');
    assert.equal(draft.cursor, edit.cursor);
    const stored = await call(rt.store, 'load', 'snap1');
    assert.equal(stored.body, '原始正文', 'failed save must not overwrite the old body');
  } finally { await shutdown(rt); }
});

test('picking a body line and paging the editor persist cursor and view anchor in the draft', async () => {
  const rt = await boot();
  try {
    const edit = await rt.page('edit', {action: 'new'});
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    const text = Array(30).fill('一行正文内容').join('\n');
    edit.kb.insert(text);
    await until(() => edit.text === text);
    rt.host.clock.advance(700);
    await settle(rt.host);
    const first = await call(rt.store, 'draftGet');
    assert.equal(first.body, text);

    const line = edit.lines.find(l => l.text === '一行正文内容');
    assert.ok(line, 'editor renders body lines');
    const index = edit.lines.indexOf(line);
    edit.pickLine(index, {globalX: line.x + 5});
    assert.equal(edit.cursor, line.start);
    rt.host.clock.advance(700);
    await settle(rt.host);
    const picked = await call(rt.store, 'draftGet');
    assert.equal(picked.cursor, line.start);
    assert.equal(picked.body, text);

    const before = edit.anchor;
    edit.turn(-1);
    assert.ok(edit.anchor < before, 'turning back moves the view anchor');
    rt.host.clock.advance(700);
    await settle(rt.host);
    const turned = await call(rt.store, 'draftGet');
    assert.equal(turned.viewAnchor, edit.anchor);
    assert.equal(turned.cursor, line.start);
  } finally { await shutdown(rt); }
});

test('editor blank paragraph rows shrink when unselected and keep caret height when selected in both keyboard states', async () => {
  const rt = await boot();
  try {
    const edit = await rt.page('edit', {action: 'new'});
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    const text = '第一段正文\n\n第二段正文';
    edit.kb.insert(text);
    await until(() => edit.text === text);
    edit.kb.setCursor(0);
    await until(() => edit.cursor === 0);
    const gap = () => Math.min(8, edit.g.lineHeight * .2);
    const blank = () => edit.lines.find(l => l.start === 6 && l.end === 6);
    const second = () => edit.lines.find(l => l.text === '第二段正文');
    assert.equal(edit.open, true);
    assert.ok(blank() && second());
    assert.equal(blank().height, gap(), 'unselected blank paragraph line shrinks');
    assert.equal(second().y, blank().y + gap());
    assert.equal(edit.caretY, edit.lines.find(l => l.text === '第一段正文').y);
    assert.equal(edit.caretH, edit.g.lineHeight - 3);

    edit.kb.setCursor(6);
    await until(() => edit.cursor === 6);
    assert.ok(blank());
    assert.equal(blank().height, edit.g.lineHeight, 'selected blank line keeps cursor height');
    assert.equal(edit.caretShow, true);
    assert.equal(edit.caretY, blank().y);
    assert.equal(edit.caretH, edit.g.lineHeight - 3);
    const selSecondY = second() ? second().y : null;
    if (selSecondY !== null) assert.equal(selSecondY, blank().y + edit.g.lineHeight);

    edit.toggle();
    assert.equal(edit.open, false);
    assert.ok(blank());
    assert.equal(blank().height, edit.g.lineHeight);
    assert.equal(edit.caretY, blank().y);
    assert.equal(edit.caretH, edit.g.lineHeight - 3);

    edit.kb.setCursor(7);
    await until(() => edit.cursor === 7);
    assert.ok(blank() && second());
    assert.equal(blank().height, gap());
    assert.equal(second().y, blank().y + gap());
    assert.equal(edit.caretY, second().y);
    edit.onDestroy();
    await settle(rt.host);
  } finally { await shutdown(rt); }
});

test('existing record edit starts collapsed, tap expands at tapped glyph and toggling keeps body, pinyin and cursor', async () => {
  const rt = await boot();
  try {
    const text = Array.from({length: 16}, (_, i) => '第' + i + '行正文').join('\n');
    await call(rt.store, 'save', {id: 'fold1', body: text, created: 1700000000000});
    const edit = await rt.page('edit', {id: 'fold1'});
    edit.onInit();
    await until(() => edit.kb && edit.ready && edit.text === text);
    assert.equal(edit.open, false, 'existing record opens with keyboard collapsed');
    assert.equal(edit.cursor, 0);
    assert.ok(edit.lines.length >= 3, 'collapsed editor still renders body lines');
    const line = edit.lines[1];
    assert.equal(line.text, '第1行正文');
    edit.pickLine({globalY: line.y + 2, globalX: line.x + 15});
    await until(() => edit.open === true);
    assert.equal(edit.text, text, 'tapping body does not change text');
    assert.ok(edit.cursor > line.start && edit.cursor <= line.end, 'cursor lands inside the tapped glyph');
    assert.equal(edit.caretShow, true);
    const pickedCursor = edit.cursor;

    await navGap();
    for (const ch of 'nih') tapLetter(edit, ch);
    await until(() => edit.pinyin === 'nih');
    await until(() => edit.candidates.length > 0);
    assert.equal(edit.text, text, 'uncommitted pinyin never edits body');
    assert.equal(edit.cursor, pickedCursor, 'uncommitted pinyin keeps cursor');

    edit.toggle();
    await until(() => edit.open === false);
    assert.equal(edit.text, text, 'collapsing keeps body');
    assert.equal(edit.pinyin, 'nih', 'collapsing keeps uncommitted pinyin');
    assert.equal(edit.cursor, pickedCursor, 'collapsing keeps cursor');
    assert.ok(edit.candidates.length > 0, 'collapsing keeps candidates');
    assert.equal(edit.hasPinyin, true);
    edit.next();
    assert.equal(edit.cursor, pickedCursor, 'paging body while collapsed never moves cursor');
    edit.prev();
    assert.equal(edit.cursor, pickedCursor);
    assert.equal(edit.anchor, 0);

    edit.toggle();
    await until(() => edit.open === true);
    assert.equal(edit.text, text, 'expanding keeps body');
    assert.equal(edit.pinyin, 'nih', 'expanding keeps uncommitted pinyin');
    assert.equal(edit.cursor, pickedCursor, 'expanding keeps cursor');
    assert.ok(edit.candidates.length > 0);
    edit.onDestroy();
    await settle(rt.host);
  } finally { await shutdown(rt); }
});

test('editor restores a saved view anchor of zero from session and draft on real store', async () => {
  const rt = await boot();
  try {
    const text = Array(40).fill('一行正文内容').join('\n');
    await call(rt.store, 'save', {id: 'va0', body: text, created: 1700000000000});
    const edit = await rt.page('edit', {id: 'va0'});
    edit.onInit();
    await until(() => edit.kb && edit.ready && edit.text === text);
    assert.equal(edit.anchor, 0);
    edit.kb.setCursor(text.length);
    await until(() => edit.cursor === text.length && edit.anchor > 0);
    let guard = 0;
    while (edit.anchor > 0 && guard++ < 60) edit.turn(-1);
    assert.equal(edit.anchor, 0);
    assert.equal(edit.cursor, text.length);
    edit.tools();
    rt.host.clock.advance(700);
    await settle(rt.host);
    const draft = await call(rt.store, 'draftGet');
    assert.equal(draft.viewAnchor, 0);
    assert.equal(draft.cursor, text.length);

    const resumed = await rt.page('edit', {id: 'va0'});
    resumed.onInit();
    await until(() => resumed.kb && resumed.ready);
    assert.equal(resumed.anchor, 0);
    assert.equal(resumed.cursor, text.length);
    assert.equal(resumed.lines[0].start, 0);
    assert.equal(resumed.lines[0].text, '一行正文内容');
    resumed.onDestroy();
    edit.onDestroy();
    await settle(rt.host);

    const restored = await rt.page('edit', {draft: true});
    restored.onInit();
    await until(() => restored.kb && restored.ready);
    assert.equal(restored.anchor, 0);
    assert.equal(restored.cursor, text.length);
    assert.equal(restored.lines[0].start, 0);
    assert.equal(restored.lines[0].text, '一行正文内容');
    restored.onDestroy();
    await settle(rt.host);
  } finally { await shutdown(rt); }
});

test('trash keeps deleted records across reloads with no automatic permanent deletion', async () => {
  const rt = await boot();
  let rt2 = null;
  try {
    await call(rt.store, 'save', {id: 'keep', body: '保留正文', created: 1700000000000});
    await call(rt.store, 'save', {id: 'gone', body: '待删正文\n第二行', created: 1700000001000});
    await call(rt.store, 'flag', 'gone', {deleted: true});
    const index = await rt.page('index', {});
    index.onInit();
    await until(() => index.ready && !index.loading);
    assert.ok(!Array.from(index.rows).some(r => r.id === 'gone'));
    for (let i = 0; i < 3; i++) {
      const trash = await rt.page('trash', {});
      trash.onInit();
      await until(() => trash.ready && !trash.loading);
      assert.deepEqual(Array.from(trash.rows, r => r.id), ['gone']);
      trash.retry();
      await until(() => !trash.loading);
      assert.deepEqual(Array.from(trash.rows, r => r.id), ['gone']);
      trash.onDestroy();
    }
    const root = rt.host.root;
    await closeRuntime(rt);
    rt2 = await boot(root);
    for (const name of ['purge', 'remove', 'delete', 'emptyTrash']) {
      assert.equal(typeof rt2.store[name], 'undefined', `store must not expose permanent delete API: ${name}`);
    }
    const trashed = await call(rt2.store, 'load', 'gone');
    assert.equal(trashed.deleted, true);
    assert.equal(trashed.body, '待删正文\n第二行');
    const trash2 = await rt2.page('trash', {});
    trash2.onInit();
    await until(() => trash2.ready && !trash2.loading);
    assert.deepEqual(Array.from(trash2.rows, r => r.id), ['gone']);
    const before = rt2.navs.length;
    trash2.open(trash2.rows[0]);
    const nav = await nextNav(rt2, before);
    assert.equal(nav.uri, 'pages/read/read');
    assert.equal(nav.params.id, 'gone');
    await settle(rt2.host);
    const restored = await call(rt2.store, 'load', 'gone');
    assert.equal(restored.deleted, false);
    assert.equal(restored.body, '待删正文\n第二行');
  } finally {
    if (rt2) await shutdown(rt2);
    else await shutdown(rt);
  }
});

test('read ignores stale-revision settings, restores current revision tiers and never clobbers settings after read failure', async () => {
  const rt = await boot();
  try {
    const body1 = '第一段正文。\n\n' + '这是一段用于分页的完整正文内容，不能摘要。\n'.repeat(30);
    const saved = await call(rt.store, 'save', { id: 'revread', body: body1, created: 1700000000000 });
    assert.equal(saved.revision, 1);
    const read = await rt.page('read', { id: 'revread' });
    read.onInit();
    await until(() => read.loaded || read.message);
    assert.equal(read.loaded, true, read.message);
    read.turn(1);
    await settle(rt.host);
    const anchor1 = read.anchor;
    assert.ok(anchor1 > 0);
    await call(rt.store, 'settingPut', 'read-revread', { revision: 1, font: 'large', anchor: anchor1 });

    const body2 = body1 + '\n' + '编辑后新增的段落内容。\n'.repeat(12);
    const updated = await call(rt.store, 'save', { id: 'revread', body: body2, created: 1700000000000 });
    assert.equal(updated.revision, 2);

    await navGap();
    const fresh = await rt.page('read', { id: 'revread' });
    fresh.onInit();
    await until(() => fresh.loaded || fresh.message);
    assert.equal(fresh.loaded, true, fresh.message);
    assert.equal(fresh.revision, 2);
    assert.equal(fresh.font, 'normal', 'stale revision font must not apply');
    assert.equal(fresh.page.start, 0, 'stale revision anchor must not apply');
    assert.equal(fresh.text, body2);

    for (const font of ['compact', 'normal', 'large']) {
      await navGap();
      const tier = await rt.page('read', { id: 'revread', font });
      tier.onInit();
      await until(() => tier.loaded || tier.message);
      assert.equal(tier.loaded, true, tier.message);
      assert.equal(tier.font, font);
      tier.onDestroy();
    }

    fresh.turn(1);
    await settle(rt.host);
    const anchor2 = fresh.anchor;
    assert.ok(anchor2 > 0);
    const st2 = await call(rt.store, 'settingGet', 'read-revread');
    assert.deepEqual(JSON.parse(JSON.stringify(st2)), { revision: 2, font: 'normal', anchor: anchor2 });

    await navGap();
    rt.host.inject('readText', /s_read-revread[01]\.json/, 'fail', 2);
    const degraded = await rt.page('read', { id: 'revread' });
    degraded.onInit();
    await until(() => degraded.loaded || degraded.message);
    assert.equal(degraded.loaded, true, degraded.message);
    assert.equal(degraded.font, 'normal');
    assert.equal(degraded.page.start, 0);
    degraded.turn(1);
    await settle(rt.host);
    degraded.onHide();
    await settle(rt.host);
    const st3 = await call(rt.store, 'settingGet', 'read-revread');
    assert.deepEqual(JSON.parse(JSON.stringify(st3)), { revision: 2, font: 'normal', anchor: anchor2 });
    degraded.onDestroy();
  } finally { await shutdown(rt); }
});

test('save completing while the editor is hidden defers navigation until onShow', async () => {
  const rt = await boot();
  try {
    const edit = await rt.page('edit', { action: 'new' });
    edit.onInit();
    await until(() => edit.kb && edit.ready);
    edit.kb.insert('后台保存正文');
    await until(() => edit.text === '后台保存正文');
    const before = rt.navs.length;
    edit.save();
    edit.onHide();
    await settle(rt.host);
    assert.equal(edit.saving, false);
    assert.ok(edit.id, 'record must really persist');
    assert.equal(rt.navs.length, before, 'hidden editor must not navigate when save completes');
    assert.equal(await call(rt.store, 'draftGet'), null, 'successful save clears the draft');
    edit.onShow();
    const nav = await nextNav(rt, before);
    assert.equal(nav.uri, 'pages/read/read');
    assert.equal(nav.params.id, edit.id);
    const rec = await call(rt.store, 'load', edit.id);
    assert.equal(rec.body, '后台保存正文');
  } finally { await shutdown(rt); }
});

test('reinitializing a list page with an invalid date clears stale geometry and ignores late device success', async () => {
  const rt = await boot();
  try {
    await call(rt.store, 'save', { id: 'reinit1', body: '复用重试正文', created: new Date(2024, 1, 29, 12, 0, 0).getTime() });
    await settle(rt.host);
    const params = { day: '2024-02-29', month: '2024-02' };
    const day = await rt.page('day', params);
    day.onInit();
    await until(() => day.ready && !day.loading && day.rows.length === 1);
    assert.equal(day.w, 412);
    assert.equal(day.h, 484);
    assert.equal(day.rows[0].id, 'reinit1');

    rt.device.mode = 'pending';
    day.onInit();
    assert.equal(rt.device.pending.length, 1);
    const stale = rt.device.pending.at(-1);
    rt.app.setLiubaiParams({ day: '2023-02-29', month: '2023-02' });
    const callsBefore = rt.device.calls.length;
    day.onInit();
    assert.equal(day.alive, true);
    assert.equal(day.ready, false);
    assert.equal(day.w, 0);
    assert.equal(day.h, 0);
    assert.equal(day.hx, 0);
    assert.equal(day.hy, 0);
    assert.equal(day.hw, 0);
    assert.equal(day.hit, 46);
    assert.equal(day.listY, 0);
    assert.equal(day.listH, 0);
    assert.equal(day.slots, 0);
    assert.equal(day.contentX, 0);
    assert.equal(day.contentW, 0);
    assert.equal(day.pageText, '');
    assert.equal(day.info, null);
    assert.equal(day.allowed, false);
    assert.equal(day.rows.length, 0);
    assert.equal(day.day, '');
    assert.equal(day.headerTitle, '');
    assert.match(day.message, /日期参数无效/);
    assert.equal(rt.device.calls.length, callsBefore, 'invalid date must not query device');
    stale.success({ windowWidth: 412, windowHeight: 484, screenShape: 'rect' });
    assert.equal(day.ready, false, 'late device success after reinit must be ignored');
    assert.equal(day.w, 0);
    assert.equal(day.rows.length, 0);

    rt.device.mode = 'ok';
    rt.app.setLiubaiParams({ day: '2024-02-29', month: '2024-02' });
    day.retry();
    await until(() => day.ready && !day.loading && day.rows.length === 1);
    assert.equal(day.w, 412);
    assert.equal(day.h, 484);
    assert.equal(day.message, '');
    assert.equal(day.rows[0].id, 'reinit1');
  } finally { await shutdown(rt); }
});
