// The solver's WASM inner loop against the JavaScript one in tools/bem.mjs, on a real overturning geometry and through the tank.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'fs';
import { jsKernel, pickKernel, solveTank } from '../tools/bem.mjs'; import { wasmKernel, release, sourceHash } from '../rust/host.mjs'; import { SECTIONS } from '../tools/sections.mjs';
const c = JSON.parse(readFileSync(new URL('../rust/case.json', import.meta.url))), wasm = wasmKernel(), TOL = 1e-10;
const set = k => { const s = k(c.N, c.ns, c.oS); s.X.set(c.X); s.Y.set(c.Y); s.phi.set(c.phi); return s; };
const rel = (a, b) => { let d = 0, m = 0; for (let i = 0; i < b.length; i++) { d = Math.max(d, Math.abs(a[i] - b[i])); m = Math.max(m, Math.abs(b[i])); } return d / m; }; // to the largest entry; NaN fails every comparison below
const close = (a, b, what) => { const r = rel(a, b); assert.ok(r < TOL, `${what} differ by ${r}`); };
test('the committed wasm is a release build of the committed Rust', () => {
  assert.deepEqual(wasm.info, { opt: '3', simd: true, debug: false }); assert.equal(wasm.hash, sourceHash(), 'rust/bem.wasm is out of date: run rust/build.sh');
});
test('debug, unoptimised and unmarked builds are refused', () => {
  const at = (opt, bits) => ({ build_info: () => opt.charCodeAt(0) << 8 | bits });
  release(at('3', 2)); for (const e of [at('3', 3), at('0', 2), at('1', 2), at('s', 2), at('3', 0), {}]) assert.throws(() => release(e), /not a release build/);
});
test('matrices at lip touchdown match JavaScript row by row', () => {
  const j = set(jsKernel), w = set(wasm), row = (a, k) => a.subarray(k * c.N, (k + 1) * c.N); j.influence(); w.influence();
  for (let k = 0; k < c.N; k++) { close(row(w.A, k), row(j.A, k), `A row ${k}`); close(row(w.B, k), row(j.B, k), `B row ${k}`); }
});
test('elimination and the whole solve match JavaScript', () => {
  const j = set(jsKernel), w = set(wasm); j.influence(); const n = j.assemble(); w.M.set(j.M); w.rhs.set(j.rhs); j.lu(n); w.lu(n); close(w.rhs.subarray(0, n), j.rhs.subarray(0, n), 'lu solutions');
  const a = set(jsKernel), b = set(wasm); a.solve(); b.solve(); close(b.phi, a.phi, 'phi'); close(b.psi, a.psi, 'psi');
});
test('the first tank steps match JavaScript', () => {
  const cfg = { ...SECTIONS[1], ns: 120, nb: 52, tMax: 0.5 }, a = solveTank(cfg, undefined, jsKernel).frames, b = solveTank(cfg, undefined, wasm).frames;
  assert.ok(a.length > 5); assert.equal(b.length, a.length); for (const k of ['x', 'y', 'u', 'v', 'l']) close(b.at(-1)[k], a.at(-1)[k], k);
});
test('JavaScript takes over, with a note, when asked or when the wasm cannot be used', () => {
  const said = [], note = s => said.push(s); assert.equal(pickKernel({ js: false, note }).label, 'wasm'); assert.equal(said.length, 0);
  assert.equal(pickKernel({ js: true, note }), jsKernel); assert.equal(pickKernel({ js: false, note, load: () => wasmKernel(new URL('missing.wasm', import.meta.url)) }), jsKernel);
  assert.match(said[0], /JS=1/); assert.match(said[1], /ENOENT/);
});
