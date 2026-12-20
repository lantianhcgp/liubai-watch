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
const uiSources = [];
function decodeUi(text) {
  return text
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(parseInt(d, 10)));
}
for (const page of fs.readdirSync(pagesDir)) {
  const dir = path.join(pagesDir, page);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const file of fs.readdirSync(dir)) {
    const full = path.join(dir, file);
    if (file.endsWith('.js')) uiSources.push(decodeUi(fs.readFileSync(full, 'utf8')));
    if (!file.endsWith('.hml')) continue;
    const hml = fs.readFileSync(full, 'utf8');
    uiSources.push(decodeUi(hml));
    for (const m of hml.matchAll(/class="([^"]*)"/g)) {
      for (const token of m[1].trim().split(/\s+/)) if (token) classTokens.add(token);
    }
  }
}
const uiText = uiSources.join('\n');
const commonDir = path.join(root, 'entry/src/main/js/MainAbility/common');
const commonText = fs.readdirSync(commonDir)
  .filter((f) => f.endsWith('.js'))
  .map((f) => decodeUi(fs.readFileSync(path.join(commonDir, f), 'utf8')))
  .join('\n');
const allUiText = uiText + '\n' + commonText;

const selectors = [...block.matchAll(/"selector":\s*"([^"]+)"/g)].map((m) => m[1]);
assert.ok(selectors.length >= 20, 'expected selector targets for both actions and markers across pages');
for (const sel of selectors) {
  for (const part of sel.trim().split(/\s+/)) {
    assert.ok(part.startsWith('.'), `selector token must be class-based: ${sel}`);
    const token = part.slice(1);
    assert.ok(classTokens.has(token), `selector class "${token}" in "${sel}" is missing from page HML`);
  }
}

const texts = [...block.matchAll(/"text":\s*"([^"]+)"/g)].map((m) => m[1]);
assert.ok(texts.length >= 8, 'expected marker/action text assertions across hmlwsim pages');
for (const text of texts) {
  assert.ok(allUiText.includes(text), `hmlwsim text assertion "${text}" is missing from page JS/HML copy`);
}

const changedMarkers = [...block.matchAll(/"changed":\s*True/g)];
assert.ok(changedMarkers.length >= 3, 'expected changed-state markers for keyboard type and both history month arrows');
assert.ok(yml.includes('marker.changed'), 'pages-drive must enforce marker.changed state transition');
assert.ok(yml.includes('outerHTML'), 'pages-drive must compare marker DOM snapshot across the final click');
assert.ok(yml.includes('marker missing before click'), 'pages-drive must reject changed markers absent before the final click');

for (const page of ['index_pinned', 'edit', 'edit_type', 'edit_folded', 'edit_save_error', 'menu_app', 'menu_tool', 'menu_clipboard', 'history', 'history_prev', 'history_next', 'trash', 'trash_back', 'read', 'read_menu']) {
  assert.ok(block.includes(`("${page}",`), `missing hmlwsim screenshot page "${page}"`);
}
assert.ok([...block.matchAll(/\("\w+", \[/g)].length >= 15, 'expected at least 15 real-click screenshot states');

const keyActions = [...block.matchAll(/"key":\s*True/g)];
assert.ok(keyActions.length >= 2, 'expected keyboard key actions to type real text before read capture');
assert.ok(yml.includes('act.key'), 'pages-drive must support keyboard key actions');
assert.ok(yml.includes('keyPoint') && yml.includes('d.keyX') && yml.includes('d.keysY'), 'pages-drive key actions must derive the target from page keyboard geometry');
assert.ok(yml.includes('tx = x + 4'), 'pages-drive touch must drag past hmlwsim move threshold without reaching key swipe threshold');
assert.ok(!/"at":\s*\[/.test(block), 'shots must click element centers so rotated host previews stay aligned');
assert.ok(yml.includes('marker.regex') && yml.includes('new RegExp'), 'pages-drive markers must support regex text matching');
assert.ok(block.includes('("read", [') && block.includes('("read_menu", ['), 'both read page states must be captured');
assert.ok(block.includes('"selector": ".key-viewport", "key": True'), 'read states must target a real key cell inside the keyboard viewport');
assert.ok(block.includes('"selector": ".reading-line", "regex": "^[a-z]$"'), 'read marker must verify the typed letter via regex');

for (const profile of ['("fit3", "rect", 412, 484)', '("rect336x480", "rect", 336, 480)', '("circle454", "circle", 454, 454)', '("circle390", "circle", 390, 390)']) {
  assert.ok(yml.includes(profile), `missing hmlwsim resolution profile ${profile}`);
}

console.log('PASS hmlwsim pages shots selectors match page HML classes');
