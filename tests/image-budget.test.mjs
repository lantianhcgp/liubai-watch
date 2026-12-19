import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const root = process.cwd();
const main = path.join(root, 'entry/src/main/js/MainAbility');

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function pngSize(file) {
  const data = fs.readFileSync(file);
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'not a PNG: ' + file);
  assert.equal(data.subarray(12, 16).toString('ascii'), 'IHDR', 'missing IHDR: ' + file);
  const w = data.readUInt32BE(16), h = data.readUInt32BE(20);
  assert.ok(w > 0 && h > 0, 'zero-sized PNG: ' + file);
  return { w, h, decoded: w * h * 4 };
}

function packagedImages() {
  const map = new Map();
  for (const file of walk(path.join(root, 'entry/src/main'))) {
    if (!file.toLowerCase().endsWith('.png')) continue;
    map.set(file, pngSize(file));
  }
  return map;
}

const images = packagedImages();

test('packaged PNGs stay within single-image and total decode budgets', () => {
  assert.ok(images.size >= 78, 'expected packaged PNG pool, got ' + images.size);
  let total = 0, largest = 0, largestFile = '';
  for (const [file, info] of images) {
    total += info.decoded;
    if (info.decoded > largest) { largest = info.decoded; largestFile = file; }
  }
  assert.ok(largest <= 1024 * 1024, 'single image decode budget exceeded: ' + largestFile + ' ' + largest);
  assert.ok(total <= 4 * 1024 * 1024, 'total decoded image pool exceeded: ' + total);
});

test('each page worst-case decoded image set stays within page budget', () => {
  const uriToFile = (uri) => path.join(main, uri.replace(/^\//, ''));
  const icons = [...images.keys()].filter((f) => f.split(path.sep).join('/').includes('/common/icons/'));
  for (const page of ['index', 'read', 'edit', 'menu', 'history', 'day', 'trash']) {
    const dir = path.join(main, 'pages', page);
    let text = '';
    for (const f of fs.readdirSync(dir)) text += fs.readFileSync(path.join(dir, f), 'utf8');
    const refs = new Set();
    for (const m of text.matchAll(/\/common\/[A-Za-z0-9_./-]+\.png/g)) refs.add(m[0]);
    if (text.includes('/common/icons/') && (text.includes('r.icon') || text.includes('c.icon'))) {
      for (const f of icons) refs.add('/' + path.relative(main, f).split(path.sep).join('/'));
    }
    if (text.includes('typeImage')) {
      for (let i = 0; i < 4; i++) refs.add('/common/keyboard/common/key' + i + '.png');
    }
    const sheets = [...refs].filter((r) => /^\/common\/keyboard\/common\/[0-3]\.png$/.test(r));
    let decoded = 0;
    for (const ref of refs) {
      const file = uriToFile(ref);
      assert.ok(images.has(file), page + ' references missing image ' + ref);
      if (!sheets.includes(ref)) decoded += images.get(file).decoded;
    }
    if (sheets.length) decoded += Math.max(...sheets.map((r) => images.get(uriToFile(r)).decoded));
    assert.ok(decoded <= 1024 * 1024, page + ' decoded image budget exceeded: ' + decoded);
  }
});

test('verify-source.py enforces the image decode budget in the CI build chain', () => {
  const verify = fs.readFileSync(path.join(root, 'scripts/verify-source.py'), 'utf8');
  const build = fs.readFileSync(path.join(root, 'scripts/build.sh'), 'utf8');
  assert.ok(build.includes('python3 scripts/verify-source.py'), 'build.sh must run verify-source.py');
  for (const token of ['MAX_IMAGE_DECODED', 'MAX_PAGE_DECODED', 'MAX_TOTAL_DECODED', 'image decode budget']) {
    assert.ok(verify.includes(token), 'verify-source.py missing image decode budget gate: ' + token);
  }
});
