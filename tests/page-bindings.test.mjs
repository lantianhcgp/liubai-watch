import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../entry/src/main/js/MainAbility/', import.meta.url));
const names = ['index', 'read', 'edit', 'menu', 'history', 'day', 'trash'];

function loadPage(name) {
  let code = fs.readFileSync(root + 'pages/' + name + '/' + name + '.js', 'utf8');
  code = code
    .replace(/^import \w+ from ['"][^'"]+['"];?$/gm, '')
    .replace('export default', 'result =');
  const ctx = { result: null, console, setTimeout: () => 1, clearTimeout: () => {}, Date, Math, JSON };
  vm.runInNewContext(code, ctx);
  return ctx.result;
}

function keywords() {
  return new Set(['true', 'false', 'null', 'undefined']);
}

test('every HML data binding is declared in page data and every handler exists', () => {
  for (const name of names) {
    const page = loadPage(name);
    const hml = fs.readFileSync(root + 'pages/' + name + '/' + name + '.hml', 'utf8');
    const data = page.data || {};
    const scoped = new Set(['$item', '$idx']);
    const exprs = [];
    const rest = hml.replace(/for="\{\{([\s\S]*?)\}\}"/g, (_, body) => {
      const m = body.match(/\(([^)]*)\)\s+in\s+([\s\S]+)/);
      if (m) {
        for (const v of m[1].split(',')) scoped.add(v.trim());
        exprs.push(m[2]);
      } else {
        scoped.add('$item');
        scoped.add('$idx');
        exprs.push(body);
      }
      return '';
    });
    for (const m of rest.matchAll(/\{\{([\s\S]*?)\}\}/g)) exprs.push(m[1]);
    for (const raw of exprs) {
      const expr = raw.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/g, '').replace(/\.\s*[A-Za-z_$][\w$]*/g, '');
      for (const m of expr.matchAll(/[A-Za-z_$][\w$]*/g)) {
        const id = m[0];
        if (keywords().has(id) || scoped.has(id)) continue;
        assert.ok(Object.prototype.hasOwnProperty.call(data, id), name + '.hml binding "' + id + '" is not declared in page data');
      }
    }
    for (const m of hml.matchAll(/@\w+="([^"]+)"/g)) {
      const handler = m[1].trim().split('(')[0].trim();
      assert.equal(typeof page[handler], 'function', name + '.hml handler "' + handler + '" is missing');
    }
  }
});

test('read page prefers explicit navigation anchor/font over stored setting', () => {
  const loads = [], settings = [];
  let params = {id: 'a'};
  const shell = {
    init(p, cb) { const info = {windowWidth: 412, windowHeight: 484, screenShape: 'rect'}; p.w = 412; p.h = 484; cb(info); },
    ensure(p, cb) { cb(null); },
    params() { return params; },
    focus() {}, clear() {}, nav() {}
  };
  const layout = { reader() { return {hx: 0, hy: 0, hw: 300, hit: 46, footerY: 400, trackW: 100, pad: 10, top: 50, bottom: 190, font: 22, lineHeight: 30, w: 412, h: 484, round: false}; } };
  const reader = {
    count() { return 8; },
    page(text, start) { return {start, end: Math.min(text.length, start + 4), lines: [{start, end: Math.min(text.length, start + 4), text: text.slice(start, start + 4), x: 0, y: 0, width: 10, height: 20, font: 22}]}; }
  };
  const store = {
    load(id, cb) { loads.push(cb); },
    settingGet(key, cb) { settings.push(cb); },
    settingPut(key, value, cb) { cb(null); }
  };
  let code = fs.readFileSync(root + 'pages/read/read.js', 'utf8');
  code = code.replace(/^import (\w+) from ['"]([^'"]+)['"];?$/gm, (_, n, p) => 'var ' + n + ' = mocks[' + JSON.stringify(p) + '];').replace('export default', 'result =');
  const ctx = {mocks: {'../../common/shell': shell, '../../common/layout': layout, '../../common/reader': reader, '../../common/store-page': store}, result: null, console, setTimeout: () => 1, clearTimeout: () => {}, Date, Math, JSON};
  vm.runInNewContext(code, ctx);
  const p = ctx.result;
  Object.assign(p, JSON.parse(JSON.stringify(p.data)));

  params = {id: 'a', anchor: 7, font: 'large'};
  p.onInit();
  loads.shift()(null, {id: 'a', body: 'x'.repeat(30), date: '2026-11-01', time: '10:00', revision: 2, pinned: false});
  settings.shift()(null, {revision: 2, font: 'compact', anchor: 12});
  assert.equal(p.font, 'large');
  assert.equal(p.anchor, 4);

  loads.length = 0; settings.length = 0;
  params = {id: 'a'};
  p.onInit();
  loads.shift()(null, {id: 'a', body: 'x'.repeat(30), date: '2026-11-01', time: '10:00', revision: 2, pinned: false});
  settings.shift()(null, {revision: 2, font: 'compact', anchor: 12});
  assert.equal(p.font, 'compact');
  assert.equal(p.anchor, 12);
});

test('read error overlay exposes retry without hiding header navigation', () => {
  const hml = fs.readFileSync(root + 'pages/read/read.hml', 'utf8');
  assert.match(hml, /<text class="error"[^>]*@click="retry"/);
});
