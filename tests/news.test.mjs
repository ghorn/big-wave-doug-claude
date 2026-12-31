// What is new in each release (src/news.js): how many he has not read, and that the release has its name from there
import test from 'node:test'; import assert from 'node:assert/strict'; import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs'; import { tmpdir } from 'os'; import { join } from 'path'; import { spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
import { NEWS, unread, current, when } from '../src/news.js'; const root = fileURLToPath(new URL('../', import.meta.url)), KEY = 'wave-lab:news', PLAYED = 'wave-lab:play';
// A device with this kept on it; null: storage that may not be used, as in private browsing
function on(kept, go) { const was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'), M = new Map(Object.entries(kept || {})), no = () => { throw new Error('denied'); }; Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: kept ? { getItem: k => M.get(k) ?? null, setItem: (k, v) => void M.set(k, String(v)) } : { getItem: no, setItem: no } }); try { return go(M); } finally { if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete globalThis.localStorage; } }
test('the list: newest first, each release once, with a time and something to tell', () => {
  assert.ok(NEWS.length > 3); assert.equal(new Set(NEWS.map(r => r.release)).size, NEWS.length); for (const [i, r] of NEWS.entries()) { assert.match(r.release, /^\d+(\.\d+)?$/); assert.match(r.at, /^\d{4}-\d\d-\d\dT\d\d:\d\dZ$/); assert.ok(Number.isFinite(Date.parse(r.at))); assert.ok(r.lines.length && r.lines.every(l => l.trim() === l && l.length > 5)); if (i) { assert.ok(Date.parse(r.at) < Date.parse(NEWS[i - 1].at), r.release); assert.ok(+r.release < +NEWS[i - 1].release, r.release); } }
  assert.equal(current(), `Release ${NEWS[0].release} \u00b7 ${when(NEWS[0].at)}`);
});
test('unread: every release he skipped, none when he read the newest, and asking does not mark them read', () => { for (const [i, r] of NEWS.entries()) on({ [KEY]: r.release, [PLAYED]: '{}' }, M => { assert.equal(unread(), i, r.release); assert.equal(unread(), i, 'asked again'); assert.equal(M.get(KEY), r.release); }); });
test('at the very first visit nothing is new, and the next release is; who played before there was a list has one to read', () => {
  on({}, M => { assert.equal(unread(), 0); assert.equal(M.get(KEY), NEWS[0].release); M.set(PLAYED, '{}'); assert.equal(unread(), 0, 'nor after his first ride'); });
  on({ [PLAYED]: '{}' }, M => { assert.equal(unread(), 1); assert.equal(unread(), 1, 'until he reads it'); assert.equal(M.has(KEY), false); });
});
test('a release that is not in the list, one long gone, makes all of them new; without storage none is', () => { for (const last of ['3', '', 'x']) on({ [KEY]: last }, () => assert.equal(unread(), NEWS.length, last)); on(null, () => assert.equal(unread(), 0)); });
test('the release in the pages and CHANGELOG.md come from the list, and a new one at its head changes both', () => {
  const said = dir => ['index.html', 'play.html'].map(f => readFileSync(join(dir, f), 'utf8').match(/window\.RELEASE = '(release [^,']+), [0-9a-f]{7}'/)?.[1]);
  assert.deepEqual(said(root), Array(2).fill(`release ${NEWS[0].release}`), 'tools/pages.mjs has not run since the list changed');
  const dir = mkdtempSync(join(tmpdir(), 'news-')); try {
    for (const d of ['src', 'data', 'icons', 'pics', 'tools', 'index.html', 'play.html', 'playtest.html', 'figure.html', 'soundtest.html', 'README.md', 'package.json']) if (existsSync(join(root, d))) cpSync(join(root, d), join(dir, d), { recursive: true });
    const f = join(dir, 'src/news.js'); writeFileSync(f, readFileSync(f, 'utf8').replace('export const NEWS = [', "export const NEWS = [\n  { release: '99', at: '2099-01-02T03:04Z', lines: ['A line of the test'] },")); const r = spawnSync(process.execPath, [join(root, 'tools/pages.mjs'), dir], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(said(dir), ['release 99', 'release 99']); assert.match(readFileSync(join(dir, 'CHANGELOG.md'), 'utf8'), /^# Changelog\n\n.*\n\n## Release 99, 2099-01-02 03:04 UTC\n\n- A line of the test\n\n## Release /);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
