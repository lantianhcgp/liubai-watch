import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../entry/src/main/js/MainAbility/', import.meta.url));
const resources = fileURLToPath(new URL('../entry/src/main/', import.meta.url));

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

// Strip comments and string/regex-free literals so keyword checks never fire on text.
function stripCode(source) {
  let out = '';
  let i = 0;
  while (i < source.length) {
    const c = source[i], n = source[i + 1];
    if (c === '/' && n === '/') { while (i < source.length && source[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') { i += 2; while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) i++; i += 2; continue; }
    if (c === '"' || c === "'") {
      const quote = c;
      i++;
      while (i < source.length) {
        if (source[i] === '\\') { i += 2; continue; }
        if (source[i] === quote) { i++; break; }
        i++;
      }
      out += '""';
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

const jsFiles = walk(root).filter((f) => f.endsWith('.js'));
const hmlFiles = walk(root).filter((f) => f.endsWith('.hml'));

test('Lite sources stay ASCII and avoid unsupported runtime syntax', () => {
  assert.ok(jsFiles.length >= 17, 'expected MainAbility JS modules');
  const banned = [
    [/=>/, 'arrow function'],
    [/\bclass\b/, 'class declaration'],
    [/\blet\b/, 'let binding'],
    [/\bconst\b/, 'const binding'],
    [/\basync\b/, 'async function'],
    [/\bawait\b/, 'await expression'],
    [/\bPromise\b/, 'Promise runtime'],
    [/\bwindow\b/, 'browser window global'],
    [/\bdocument\b/, 'browser document global'],
    [/\beval\s*\(/, 'eval'],
    [/\bnew\s+Function\b/, 'dynamic Function'],
    [/\bimport\s*\(/, 'dynamic import'],
    [/\?\./, 'optional chaining'],
    [/\?\?/, 'nullish coalescing'],
    [/\.\.\./, 'spread/rest syntax'],
    [/\`/, 'template literal'],
    [/\bfor\s*\([^)]*\bof\b/, 'for...of loop'],
    [/\.\s*(?:map|filter|reduce|forEach|includes|startsWith|endsWith)\s*\(/, 'modern Array/String helper']
  ];
  for (const file of jsFiles) {
    const raw = fs.readFileSync(file, 'utf8');
    assert.ok(/^[\x00-\x7F]*$/.test(raw), 'non-ASCII JS source: ' + path.relative(root, file));
    const code = stripCode(raw);
    for (const [pattern, label] of banned) {
      assert.ok(!pattern.test(code), path.relative(root, file) + ' uses unsupported ' + label);
    }
  }
});

test('HML bindings stay ES5 expressions without inline scripts', () => {
  assert.ok(hmlFiles.length === 7, 'expected seven page HML files');
  const banned = [/=>/, /\blet\b/, /\bconst\b/, /\?\./, /\?\?/, /\`/, /\bnew\s+Function\b/, /\beval\s*\(/];
  for (const file of hmlFiles) {
    const raw = fs.readFileSync(file, 'utf8');
    assert.ok(/^[\x00-\x7F]*$/.test(raw), 'non-ASCII HML source: ' + path.relative(root, file));
    assert.ok(!/<script\b/i.test(raw), 'inline script tag in ' + path.relative(root, file));
    for (const m of raw.matchAll(/\{\{([\s\S]*?)\}\}/g)) {
      for (const pattern of banned) {
        assert.ok(!pattern.test(m[1]), path.relative(root, file) + ' binding uses ES6+ syntax: ' + m[1]);
      }
    }
  }
});

test('all packaged resource and asset filenames are ASCII without spaces', () => {
  const files = walk(resources);
  assert.ok(files.length > 50, 'expected packaged assets under entry/src/main');
  for (const file of files) {
    const rel = path.relative(resources, file);
    assert.ok(/^[\x20-\x7E]+$/.test(rel) && !/\s/.test(rel), 'non-ASCII or spaced resource path: ' + rel);
  }
});

test('page HML image references resolve to exact lowercase ASCII asset paths', () => {
  let checked = 0;
  for (const file of hmlFiles) {
    const raw = fs.readFileSync(file, 'utf8');
    for (const m of raw.matchAll(/src="(\/common\/[^"{}]+\.png)"/g)) {
      const rel = m[1].slice(1);
      assert.ok(/^[\x20-\x7E]+$/.test(rel), 'non-ASCII asset reference: ' + rel);
      assert.ok(fs.existsSync(path.join(root, rel)), path.relative(root, file) + ' references missing ' + rel);
      checked++;
    }
  }
  assert.ok(checked > 0, 'expected literal asset references in HML');
});
