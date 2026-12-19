import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = process.cwd();
const yml = fs.readFileSync(path.join(root, '.github/workflows/sim-preview.yml'), 'utf8');
const start = yml.indexOf('shots = [');
const end = yml.indexOf('results = []', start);
assert.ok(start > 0 && end > start, 'sim-preview.yml must define the hmlwsim pages shots block');
const block = yml.slice(start, end);

const pagesDir = path.join(root, 'entry/src/main/js/MainAbility/pages');
const classTokens = new Set();
for (const page of fs.readdirSync(pagesDir)) {
  const dir = path.join(pagesDir, page);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.hml')) continue;
    const hml = fs.readFileSync(path.join(dir, file), 'utf8');
    for (const m of hml.matchAll(/class="([^"]*)"/g)) {
      for (const token of m[1].trim().split(/\s+/)) if (token) classTokens.add(token);
    }
  }
}

const selectors = [...block.matchAll(/"selector":\s*"([^"]+)"/g)].map((m) => m[1]);
assert.ok(selectors.length >= 16, 'expected selector targets for both actions and markers across pages');
for (const sel of selectors) {
  for (const part of sel.trim().split(/\s+/)) {
    assert.ok(part.startsWith('.'), `selector token must be class-based: ${sel}`);
    const token = part.slice(1);
    assert.ok(classTokens.has(token), `selector class "${token}" in "${sel}" is missing from page HML`);
  }
}

for (const page of ['index_pinned', 'edit', 'edit_folded', 'menu_app', 'menu_tool', 'menu_clipboard', 'history', 'trash']) {
  assert.ok(block.includes(`("${page}",`), `missing hmlwsim screenshot page "${page}"`);
}

console.log('PASS hmlwsim pages shots selectors match page HML classes');
