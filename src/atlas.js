import { decodeFlow } from './flow.js';
import { pull, together } from './pull.js'; import { WIDTH, ROWS, META, ROW_V, ROW_T, rowOf } from './layout.js';
const CH = 8;
// flow: the contents of flow.bin, the water velocity below the surface. Without it the surface still works, but water() does not know the bed flow or the whitewater.
export function decodeAtlas(info, buffer, flow) {
  const q = new Uint16Array(buffer), n = info.sections.length, N = WIDTH * ROWS * CH, data = new Float32Array(N * n);
  if (q.length !== N * n) throw new Error('section atlas size mismatch');
  for (let s = 0; s < n; s++) for (let c = 0; c < CH; c++) {
    const lo = info.lo[c], k = (info.hi[c] - lo) / 65535;
    for (let x = 0; x < WIDTH; x++) { let v = 0, at = s * N + (c * WIDTH + x) * ROWS; for (let r = 0; r < ROWS; r++) { v = (v + q[at + r]) & 65535; data[s * N + (r * WIDTH + x) * CH + c] = lo + v * k; } }
  }
  const index = Object.fromEntries(info.sections.map((s, i) => [s.key, i]));
  return { info, data, stride: N, index, sections: info.sections, flow: flow && decodeFlow(info, flow) };
}
export async function loadAtlas(base = new URL('../data/', import.meta.url), { tick, signal } = {}) { // tick(bytes so far, bytes of all), signal: see src/pull.js
  const names = ['sections.json', 'sections.bin.gz', 'flow.bin.gz'], of = tick && together(names, tick), get = f => pull(new URL(f, base), { tick: of?.(f), signal });
  const [a, b, c] = await Promise.all(names.map(get));
  return decodeAtlas(JSON.parse(new TextDecoder().decode(a)), await gunzip(b), await gunzip(c));
}
export { CH, META, ROW_V, ROW_T, rowOf };
// Shipped pre-compressed because static hosts do not reliably gzip binary files. Tolerates a server that already decoded it.
export async function gunzip(b) { const h = new Uint8Array(b, 0, 2); if (h[0] !== 0x1f || h[1] !== 0x8b) return b; if (typeof DecompressionStream === 'undefined') return (await import('./inflate.js')).inflateGzip(b); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }
