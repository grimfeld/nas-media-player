#!/usr/bin/env node
// changed-coverage.mjs: statement coverage of the Go lines a change touched.
// Usage: node scripts/changed-coverage.mjs <coverprofile> [--base <ref>] [--min <percent>]
// Reads the profile `go test -coverprofile` already wrote (no second test run) and intersects it
// with the diff between the merge base and the working tree, plus untracked files.
// Exit 0: at or above --min, or no changed statements. 1: below --min. 2: could not run.
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

const arg = (name, dflt) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : dflt; };
const profilePath = process.argv[2];
const base = arg('--base', 'origin/main');
const min = Number(arg('--min', '80'));
const bail = (msg) => { console.error('changed-coverage: ' + msg); process.exit(2); };
if (!profilePath || profilePath.startsWith('--') || Number.isNaN(min)) bail('usage: changed-coverage.mjs <coverprofile> [--base <ref>] [--min <percent>]');

const git = (args, { diffExit = false } = {}) => {
  try { return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { return diffExit && e.status === 1 && typeof e.stdout === 'string' ? e.stdout : null; }
};
const top = git(['rev-parse', '--show-toplevel'])?.trim();
if (!top) bail('not inside a git work tree');
process.chdir(top);
if (!existsSync(profilePath)) bail('no coverage profile at ' + profilePath);
if (!existsSync('go.mod')) bail('no go.mod at the repo root');
const modulePath = readFileSync('go.mod', 'utf8').match(/^module\s+(\S+)/m)?.[1];
if (!modulePath) bail('could not read the module path from go.mod');

const mergeBase = git(['merge-base', base, 'HEAD'])?.trim();
if (!mergeBase) bail('no merge base against ' + base);

// Changed lines per non-test .go file.
const isGoSource = (f) => f.endsWith('.go') && !f.endsWith('_test.go');
const changed = new Map();
const addLines = (file, start, count) => {
  if (!isGoSource(file) || count === 0) return;
  if (!changed.has(file)) changed.set(file, new Set());
  for (let l = start; l < start + count; l++) changed.get(file).add(l);
};
const tracked = git(['diff', '--unified=0', mergeBase, '--', '*.go']);
if (tracked === null) bail('could not diff against ' + mergeBase);
let file = '';
for (const line of tracked.split('\n')) {
  if (line.startsWith('+++ ')) file = line.slice(4).replace(/^b\//, '');
  const m = line.match(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/);
  if (m) addLines(file, Number(m[1]), m[2] === undefined ? 1 : Number(m[2]));
}
const untracked = git(['ls-files', '--others', '--exclude-standard', '--', '*.go']);
if (untracked === null) bail('could not list untracked files');
for (const f of untracked.split('\n').filter(Boolean)) {
  addLines(f, 1, readFileSync(f, 'utf8').split('\n').length);
}

// Profile blocks: <import path>/<file>:<startLine>.<col>,<endLine>.<col> <numStmts> <count>.
// The same block can appear once per test binary under -coverpkg; keep the highest count.
const lines = readFileSync(profilePath, 'utf8').split('\n').filter(Boolean);
if (!lines[0]?.startsWith('mode:')) bail('not a Go coverage profile: ' + profilePath);
const blocks = new Map();
for (const l of lines.slice(1)) {
  const m = l.match(/^(.+):(\d+)\.\d+,(\d+)\.\d+ (\d+) (\d+)$/);
  if (!m) bail('unreadable profile line: ' + l);
  const [, importFile, start, end, stmts, count] = m;
  if (!importFile.startsWith(modulePath + '/')) continue;
  const key = importFile.slice(modulePath.length + 1) + ':' + start + ':' + end;
  const prev = blocks.get(key);
  if (!prev || Number(count) > prev.count) {
    blocks.set(key, { file: importFile.slice(modulePath.length + 1), start: +start, end: +end, stmts: +stmts, count: +count });
  }
}

let total = 0, covered = 0;
const misses = [];
for (const b of blocks.values()) {
  const touched = changed.get(b.file);
  if (!touched) continue;
  let hit = false;
  for (let l = b.start; l <= b.end && !hit; l++) hit = touched.has(l);
  if (!hit) continue;
  total += b.stmts;
  if (b.count > 0) covered += b.stmts;
  else misses.push(`${b.file}:${b.start}-${b.end}`);
}
// Changed Go files with statements but no tests anywhere leave the profile empty: that is a miss,
// not a pass.
if (blocks.size === 0 && changed.size > 0) {
  console.error('changed-coverage: Go files changed but the profile holds no blocks for this module; write tests first');
  process.exit(1);
}
if (total === 0) { console.log('changed-coverage: no changed Go statements'); process.exit(0); }
const pct = (100 * covered) / total;
const msg = `changed-coverage: ${covered}/${total} changed statements covered (${pct.toFixed(1)}%, min ${min}%)`;
if (pct >= min) { console.log(msg); process.exit(0); }
console.error(msg);
for (const m of misses) console.error('  uncovered: ' + m);
process.exit(1);
