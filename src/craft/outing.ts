// An outing as it is sent and ridden again: which craft, where, how it began, and the thumbs of every step (run.js). In the same writing as a ride of the game, so ridecode.js and tight.js pack it as they pack that.
//   const record = recordOf(run, { craft, place, crew, stance, gear })      place: { key, set }, as tools/ride.mjs makes the sea of it
//   const R = again(record, Craft, field, air)  => { run, reason, length, off, first }      ridden once more, without a screen. proof: where he was then, every half second, [step, x, y, z]: off: [[s, m apart]], first: s from where on it is more than a hand's width, or null
import { Run, FIELDS, STEP } from './run.js'; import type { CraftClass, Sea, Start } from './run.js'; import type { Air } from '../ride/ocean.js'; import type { Kept } from '../play/game.js';
export interface Chosen { kind: string; crew?: number; stance?: number; gear?: string }
export type Outing = Kept & { craft: string; choice: Chosen; start: Start };
export const isOuting = (r: object): r is Outing => typeof (r as Outing).craft === 'string';
const text = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }, back = (s: string) => new Float32Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
export function recordOf(run: Run, { craft, place, ...choice }: { craft: string; place: { key: string; set: object }; crew?: number; stance?: number; gear?: string }): Outing {
  const n = run.count; return { version: 1, craft, step: STEP, fields: FIELDS, choice: { kind: craft, ...choice }, place, start: { ...run.start }, steps: n, log: text(new Uint8Array(run.log.buffer, 0, n * FIELDS.length * 4)) } as unknown as Outing;
}
export function again(record: Outing, Craft: CraftClass, field: Sea, air: Air, proof: number[][] = [], each: (run: Run) => void = () => {}) {
  const { crew, stance, gear } = record.choice, run = new Run({ craft: Craft, field, air, crew, stance, gear }), off: [number, number][] = []; let first: number | null = null, k = 0; run.start = record.start; run.again(back(record.log));
  while (run.count < record.steps!) { run.tick(null, 0); each(run); while (k < proof.length && proof[k][0] <= run.count) { const p = proof[k++]; if (p[0] !== run.count) continue; const d = Math.hypot(...[0, 1, 2].map(i => run.craft.at[i] - p[1 + i])), s = p[0] * STEP; off.push([s, d]); if (first === null && d > 0.1) first = s; } }
  return { run, reason: run.over || 'going', length: run.count * STEP - run.wait, off, first };
}
