// node rust/bench.mjs [repeats=100] : the solver's inner loop, JavaScript against WASM, interleaved. Well under a minute.
// Refuses a wasm that is not a release build. Times are wall clock: read the load average before trusting them.
import { readFileSync } from 'fs'; import { cpus, loadavg } from 'os';
import { jsKernel, solveTank } from '../tools/bem.mjs'; import { wasmKernel, sourceHash } from './host.mjs'; import { SECTIONS, SOLVE } from '../tools/sections.mjs';
const wasm = wasmKernel(), reps = +process.argv[2] || 100, c = JSON.parse(readFileSync(new URL('case.json', import.meta.url))), WARM = 10, load = () => loadavg()[0].toFixed(1);
if (wasm.hash !== sourceHash()) throw new Error('rust/bem.wasm does not match rust/src: run rust/build.sh');
const stat = a => { a = Float64Array.from(a).sort(); const h = a.length >> 1; return [a[0], a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2]; };
const K = [jsKernel, wasm].map(k => { const s = k(c.N, c.ns, c.oS); s.X.set(c.X); s.Y.set(c.Y); s.phi.set(c.phi); return s; }), start = load();
K[0].influence(); const n = K[0].assemble(), M = K[0].M.slice(), rhs = K[0].rhs.slice(), parts = { 'influence()': s => s.influence(), 'lu()': s => s.lu(n), 'solve()': s => s.solve() };
console.log(`${cpus()[0].model}, ${cpus().length} cores, Node ${process.version}, load average ${start} at start\nwasm ${JSON.stringify(wasm.info)}\n\nlip touchdown geometry, N=${c.N}, ${n} unknowns, ${reps} repeats after ${WARM} warm-up, ms\n${''.padEnd(24)}JS min / median   WASM min / median   ratio of medians`);
const line = (what, a, b, d) => console.log(what.padEnd(20) + `${a.map(v => v.toFixed(d)).join(' / ').padStart(19)}${b.map(v => v.toFixed(d)).join(' / ').padStart(20)}${(a[1] / b[1]).toFixed(1).padStart(19)}`);
for (const [what, f] of Object.entries(parts)) {
  const T = [[], []]; for (let r = -WARM; r < reps; r++) K.forEach((s, i) => { s.M.set(M); s.rhs.set(rhs); const a = performance.now(); f(s); const d = performance.now() - a; if (r >= 0) T[i].push(d); });
  line(what, stat(T[0]), stat(T[1]), 2);
}
const cfg = { ...SOLVE, ...SECTIONS[1], tMax: 0.4 }, T = [[], []]; let F; for (let r = 0; r < 7; r++) F = [jsKernel, wasm].map((k, i) => { const a = performance.now(), q = solveTank(cfg, undefined, k); T[i].push(performance.now() - a); return q.frames; });
line(`first ${F[0].length} tank steps`, stat(T[0]), stat(T[1]), 0); console.log(`(${cfg.key}, 7 repeats, 4 solves a step)   load average ${load()} at end`);
