// Loads the solver's inner loop from rust/bem.wasm. node rust/host.mjs prints what the file says about itself.
import { readFileSync } from 'fs';
const here = f => new URL(f, import.meta.url);
export const WASM = here('bem.wasm');
export const sourceHash = () => { let h = 0x811c9dc5; for (const f of ['src/lib.rs', 'Cargo.toml']) for (const b of readFileSync(here(f))) if (b !== 13) h = Math.imul(h ^ b, 0x01000193) >>> 0; return h; }; // as in build.rs
// Throws unless the module says it was built with opt-level 3, simd128 and no debug assertions.
export function release(e) {
  const v = e.build_info?.() ?? 0, info = { opt: String.fromCharCode(v >> 8 & 255), simd: !!(v & 2), debug: !!(v & 1) };
  if (info.opt !== '3' || !info.simd || info.debug) throw new Error(`not a release build of rust/ (${v ? JSON.stringify(info) : 'no marker'}): run rust/build.sh`);
  return info;
}
// A kernel for solveTank(): (N, ns, oS) -> arrays and the three functions, as jsKernel in tools/bem.mjs. One instance per tank.
export function wasmKernel(file = WASM) {
  const mod = new WebAssembly.Module(readFileSync(file)), open = () => new WebAssembly.Instance(mod).exports, info = release(open());
  const make = (N, ns, oS) => {
    const e = open(), t = e.tank(N, ns, oS), v = (i, n) => new Float64Array(e.memory.buffer, e.array(t, i), n);
    return { X: v(0, N), Y: v(1, N), phi: v(2, N), psi: v(3, N), rhs: v(4, N), A: v(5, N * N), B: v(6, N * N), M: v(7, N * N), influence: () => e.influence(t), lu: n => e.lu(t, n), solve: () => e.solve(t) };
  };
  return Object.assign(make, { label: 'wasm', info, hash: open().source_hash() >>> 0 });
}
if (process.argv[1] && import.meta.url === (await import('url')).pathToFileURL(process.argv[1]).href) { const k = wasmKernel(); console.log('rust/bem.wasm', readFileSync(WASM).length, 'bytes', JSON.stringify(k.info), k.hash === sourceHash() ? 'matches rust/src' : 'STALE: rust/src has changed, run rust/build.sh'); }
