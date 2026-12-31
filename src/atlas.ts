import { decodeFlow } from './flow.js'; import { OPEN } from './places.js'; import { loadWake, wakeReady } from './waketable.js';
import type { Getting } from './pull.js';
import { pull, together, inTurn } from './pull.js'; import { WIDTH, ROWS, META, ROW_V, ROW_T, rowOf } from './layout.js';
const CH = 8;
// One solved wave (docs/SOLVER.md): td: section time from the first upright face to the lip's landing; bed: where the ramp of the sea floor starts and ends; deep, reef: depths before and after it, in units of L
export interface Section { key: string; td: number; unit: number; bed: number[]; deep: number; reef: number; tTube: number; contact: number; crestAtBreak: number; slope: number }
// lo, hi: the ends of the scale of each of the CH values
export interface Info { version: number; lo: number[]; hi: number[]; sections: Section[]; id?: string; own?: Record<string, Info> }
export interface Atlas { info: Info; data: Float32Array; stride: number; index: Record<string, number>; sections: Section[]; flow?: ReturnType<typeof decodeFlow>; own?: Record<string, Atlas>; get?(name: string, id: string, o?: Getting): Promise<ArrayBuffer> }
// flow: the contents of flow.bin, the water velocity below the surface. Without it the surface still works, but water() does not know the bed flow or the whitewater.
export function decodeAtlas(info: Info, buffer: ArrayBuffer, flow?: ArrayBuffer): Atlas {
  const q = new Uint16Array(buffer), n = info.sections.length, N = WIDTH * ROWS * CH, data = new Float32Array(N * n);
  if (q.length !== N * n) throw new Error('section atlas size mismatch');
  for (let s = 0; s < n; s++) for (let c = 0; c < CH; c++) {
    const lo = info.lo[c], k = (info.hi[c] - lo) / 65535;
    for (let x = 0; x < WIDTH; x++) { let v = 0, at = s * N + (c * WIDTH + x) * ROWS; for (let r = 0; r < ROWS; r++) { v = (v + q[at + r]) & 65535; data[s * N + (r * WIDTH + x) * CH + c] = lo + v * k; } }
  }
  const index = Object.fromEntries(info.sections.map((s, i) => [s.key, i]));
  return { info, data, stride: N, index, sections: info.sections, flow: flow && decodeFlow(info, flow) };
}
// A break whose sections are in a file of their own (info.own, made by tools/bake.mjs) costs nobody else anything: it is an atlas by itself, fetched when the break is first wanted. atlas.get: gives the unpacked contents of a file.
export const atlasOf = (atlas: Atlas, key: string) => { if (!atlas.info?.own?.[key]) return atlas; const a = atlas.own?.[key]; if (!a) throw new Error('the sections of ' + key + ' are not loaded: await needAtlas() first'); return a; };
export const hasAtlas = (atlas: Atlas, key: string) => OPEN[key]?.wake ? wakeReady() : !atlas.info.own?.[key] || !!atlas.own?.[key];
export async function needAtlas(atlas: Atlas, key: string, { tick, signal }: Getting = {}) { // tick, signal: as for loadAtlas()
  if (hasAtlas(atlas, key)) return; if (OPEN[key]?.wake) { await loadWake({ tick, signal }); return; } /* behind the boat: its wave */ const info = atlas.info.own![key], names = ['sections', 'flow'].map(f => `${f}-${key}.bin.gz`), of = tick && together(names, tick);
  const [a, b] = await Promise.all(names.map(f => atlas.get!(f, info.id!, { tick: of?.(f), signal }))); if (!hasAtlas(atlas, key)) (atlas.own ||= {})[key] = decodeAtlas(info, a, b);
}
// All that is needed to begin at one break, told as one fetch
export async function atlasFor(key: string, own: boolean, o: Getting) { const files = OPEN[key]?.wake ? ['wake.bin.gz'] : own ? ['sections', 'flow'].map(f => `${f}-${key}.bin.gz`) : [], [a, b] = inTurn(o, files), atlas = await loadAtlas(undefined, a); await needAtlas(atlas, key, b); return atlas; }
export async function loadAtlas(base = new URL('../data/', import.meta.url), { tick, signal }: Getting = {}) { // tick(bytes so far, bytes of all), signal: see src/pull.js
  const names = ['sections.json', 'sections.bin.gz', 'flow.bin.gz'], of = tick && together(names, tick), get = (f: string) => pull(new URL(f, base), { tick: of?.(f), signal });
  const [a, b, c] = await Promise.all(names.map(get));
  return Object.assign(decodeAtlas(JSON.parse(new TextDecoder().decode(a)), await gunzip(b), await gunzip(c)), { get: async (f: string, id: string, o?: Getting) => gunzip(await pull(new URL(`${f}?${id}`, base), o)) });
}
export { CH, META, ROW_V, ROW_T, rowOf };
// Shipped pre-compressed because static hosts do not reliably gzip binary files. Tolerates a server that already decoded it.
export async function gunzip(b: ArrayBuffer): Promise<ArrayBuffer> { const h = new Uint8Array(b, 0, 2); if (h[0] !== 0x1f || h[1] !== 0x8b) return b; if (typeof DecompressionStream === 'undefined') return (await import('./inflate.js')).inflateGzip(b); const own = new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); let clock: ReturnType<typeof setTimeout>; /* it should take a fraction of a second: a browser that never ends it is not waited for */ const slow = new Promise(r => { clock = setTimeout(r, 12000); }).then(async () => (await import('./inflate.js')).inflateGzip(b)); return Promise.race([own, slow]).finally(() => clearTimeout(clock)); }
