// Where the GPU time goes, without a GPU timer: draw the same frame with parts left out and take differences.
// Every variant is drawn in turn, round after round, so heat and clock changes fall on all of them alike.
// Differences are estimates. A phone GPU overlaps work, so parts removed together can cost less than their sum.
const VARIANTS: Record<string, Record<string, boolean>> = { full: {}, noSpray: { noSpray: true }, water: { noSpray: true, noSky: true }, flat: { noSpray: true, noSky: true, flat: true }, empty: { noSpray: true, noSky: true, noWater: true }, half: {} };
import type { Shot } from './cameras.js';
import type { BreakGpu } from './draw.js';
import type { Wave, WaveField } from './field.js';
// The page's wave, as far as the measuring asks of it
interface Lab { engine: BreakGpu & { only: object | null; maxDpr(w: number, h: number): number; resize(w: number, h: number, dpr?: number): void; render(t: number, cam: Shot): void }; view(field: WaveField, cam: string, t: number, i?: number): Shot }
export async function gpuBreakdown(wave: Lab, { cam, w, rounds = 6, frames = 4, tick, onRound = () => {} }: { cam: string; w: Wave; rounds?: number; frames?: number; tick(): Promise<number>; onRound?: (part: number) => void }) {
  const e = wave.engine, gl = e.gl, px = new Uint8Array(4), sum: Record<string, number> = {}, C = e.canvas, finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), names = Object.keys(VARIANTS), dpr = e.maxDpr(C.clientWidth, C.clientHeight), times = [0.8, 2, 3.2, 4.4];
  const draw = (name: string, i: number) => { const t = w.T + times[i % times.length]; e.only = VARIANTS[name]; e.render(t, wave.view(e.field, cam, t, w.i)); finish(); };
  for (let r = 0; r < rounds; r++) for (const [i, name] of names.entries()) {
    await tick(); const d = name === 'half' ? dpr / 2 : dpr, was = C.width; e.resize(C.clientWidth, C.clientHeight, d); draw(name, 0); if (r === 0 || C.width !== was) draw(name, 0); // settle: new program or canvas
    const s = performance.now(); for (let f = 0; f < frames; f++) draw(name, f); sum[name] = (sum[name] || 0) + performance.now() - s; onRound((r + (i + 1) / names.length) / rounds);
  }
  e.only = null; const m = (k: string) => sum[k] / (rounds * frames), n = (v: number) => +v.toFixed(2);
  return { total: n(m('full')), shape: n(m('flat') - m('empty')), shading: n(m('water') - m('flat')), spray: n(m('full') - m('noSpray')), sky: n(m('noSpray') - m('water')), fixed: n(m('empty')), halfTotal: n(m('half')), frames: rounds * frames };
}
