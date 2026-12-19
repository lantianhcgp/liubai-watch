import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const root = process.cwd();
const SECRET = /ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{30,}|sk-[A-Za-z0-9_-]{24,}|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/;
const CERT_EXT = new Set(['.pem', '.key', '.p12', '.pfx', '.p7b']);
const SCAN_DIRS = ['entry', 'qa', 'scripts', 'docs', 'tests', '.github'];
const AGENT_FILES = new Set([
  'claude.md', 'agents.md', 'gemini.md', '.cursorrules', '.clinerules', '.windsurfrules',
  'copilot-instructions.md',
]);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) {
      if (name === '.state' || name === 'vendor') continue;
      walk(full, out);
    } else out.push(full);
  }
  return out;
}

test('worktree sources contain no secret patterns or certificate files', () => {
  const hits = [];
  for (const dir of SCAN_DIRS) {
    for (const file of walk(path.join(root, dir))) {
      if (path.basename(file) === 'secret-audit.py') continue;
      const rel = path.relative(root, file).split(path.sep).join('/');
      if (CERT_EXT.has(path.extname(file).toLowerCase())) hits.push(rel);
      if (SECRET.test(fs.readFileSync(file).toString('latin1'))) hits.push(rel);
    }
  }
  assert.deepEqual(hits, [], 'secret/certificate artifacts in worktree: ' + hits.join(', '));
});

test('no agent instruction files are written into the repository', () => {
  const found = [];
  for (const dir of SCAN_DIRS) {
    for (const file of walk(path.join(root, dir))) {
      if (AGENT_FILES.has(path.basename(file).toLowerCase())) found.push(path.relative(root, file));
    }
  }
  for (const name of fs.readdirSync(root)) {
    if (AGENT_FILES.has(name.toLowerCase())) found.push(name);
  }
  assert.deepEqual(found, [], 'agent instruction files in repository: ' + found.join(', '));
});

test('secret-audit script covers the same worktree folders and certificate suffixes', () => {
  const audit = fs.readFileSync(path.join(root, 'scripts/secret-audit.py'), 'utf8');
  for (const folder of SCAN_DIRS) assert.ok(audit.includes("'" + folder + "'"), 'secret-audit.py missing worktree folder ' + folder);
  for (const ext of CERT_EXT) assert.ok(audit.includes("'" + ext + "'"), 'secret-audit.py missing certificate suffix ' + ext);
});
