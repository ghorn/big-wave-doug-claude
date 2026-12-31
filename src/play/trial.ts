// One ride for the gear workshop (workshop.js), done in a worker: learning new gear takes half a second or more, and no frame of the menu may wait for that. The page sends { job, kind, gear } and gets { job, part, text } on the way and { job, rows } at the end; null, or the next one, ends the one before.
import { createRide, untouched, still } from './parts.js';
import type { Kind, Parts } from '../ride/gear.js';
export type Row = [what: string, value: string];
// What comes back from the worker: how far it is, or what came out
export interface Try { job?: number; part?: number; text?: string; rows?: Row[]; failed?: boolean }
interface Wish { job: number; kind: Kind; gear: string | Parts }
type Still = Awaited<ReturnType<typeof still>>;
type Saying = Generator<{ part: number; text: string } | undefined, Row[]>;
const KNOT = 0.5144, water = async () => { ({ flat, slope, steady } = await still()); none = steady(0, 0, 0); }; let flat: Still['flat'], slope: Still['slope'], steady: Still['steady'], none: ReturnType<Still['steady']>; // await water() before the first trial
export { water };
// ---- the trial: the same for every size, hands as far as they go, no help beyond that of the game's Helped. A generator: it yields { part, text } when something new begins and nothing in between, and returns [name, value] pairs.
const STEP = 1 / 60;
function* sail(gear: string | Parts, wind: number, secs: number, till?: boolean) { const r = createRide({ kind: 'wing', gear, ocean: flat(), air: steady(wind, 0, 0), stance: 1 }), I = untouched(); I.look = 1.2; I.sheet = 1; I.wingTilt = -0.4; r.reset({ x: 0, y: 0, z: 0, heading: 1.2, speed: 3, start: 'stand', t: 0 }); let slow = Infinity, sum = 0, n = 0, up = NaN; for (let t = 0; t < secs; t += STEP) { r.step(t, STEP, I); yield; const i = r.info; if (r.mode === 'swim') break; if (i.doing === 'on foil') { if (!(up >= 0)) up = t; slow = Math.min(slow, i.waterSpeed); if (till) break; if (t > secs - 5) { sum += i.waterSpeed; n++; } } } return { up, slow, fast: n > 60 ? sum / n : NaN }; }
function* fly(gear: string | Parts) { const r = createRide({ kind: 'surffoil', gear, ocean: flat(), air: none, stance: 1 }), I = untouched(); I.look = 0; r.reset({ x: 0, y: 0.4, z: 0, heading: 0, speed: 9, start: 'stand', t: 0 }); let slow = Infinity, far = 0, up = false; for (let t = 0; t < 40; t += STEP) { r.step(t, STEP, I); yield; if (r.mode === 'swim') break; if (r.info.doing === 'on foil') { up = true; if (r.info.height > 0.15) slow = Math.min(slow, r.info.waterSpeed); far = r.X[0]; } else if (up) break; } return { slow, far }; }
function* slide(gear: string | Parts, angle: number) { const r = createRide({ kind: 'surf', gear, ocean: slope({ angle }), air: none, stance: 1 }), I = untouched(); r.reset({ x: 0, y: 0.1, z: 0, heading: 0, speed: 3, start: 'stand', t: 0 }); for (let t = 0; t < 8; t += STEP) { r.step(t, STEP, I); yield; if (r.mode === 'swim') break; if (r.info.waterSpeed > 6) return true; } return false; }
export function* trial(kind: Kind, gear: string | Parts): Saying {
  const kmh = (v: number) => Number.isFinite(v) ? Math.round(v * 3.6) + ' km/h' : 'not reached';
  if (kind === 'wing') { let w = 5; for (; w <= 13; w += 0.5) { yield { part: (w - 5) / 9, text: `Trying ${Math.round(w / KNOT)} knots of wind` }; if ((yield* sail(gear, w, 30, true)).up >= 0) break; } yield { part: 0.9, text: 'Trying how fast it goes' }; const s = yield* sail(gear, 10, 30); return [['Flies from', w > 13 ? 'not reached' : `${Math.round(w / KNOT)} kn of wind`], ['In 19 kn', kmh(s.fast)]]; }
  if (kind === 'surffoil') { yield { part: 0, text: 'Gliding on flat water' }; const s = yield* fly(gear); return [['Slowest flight', kmh(s.slow)], ['Glides on flat water', s.far > 0 ? Math.round(s.far) + ' m' : 'not at all']]; }
  let a = 8; for (; a <= 34; a += 2) { yield { part: (a - 8) / 28, text: `Trying a slope of ${a}°` }; if (yield* slide(gear, a * Math.PI / 180)) break; } if (a <= 34 && a > 8 && (yield* slide(gear, (a - 1) * Math.PI / 180))) a--; return [['Gets going on a slope of', a > 34 ? 'not reached' : a + '°']];
}
if (typeof document === 'undefined' && typeof postMessage === 'function' && 'importScripts' in globalThis) { let now = 0, last: Wish | null = null; const next = new MessageChannel(), work: { run: ReturnType<typeof trial> | null } = { run: null }; // by turns with the post, so that a newer size need not wait for an older one
  next.port1.onmessage = () => { if (!work.run) return; const t = performance.now(); while (performance.now() - t < 30) { const s = work.run.next(); if (s.done) { work.run = null; postMessage({ job: now, rows: s.value }); return; } if (s.value) { postMessage({ job: now, ...s.value }); break; } } next.port2.postMessage(0); };
  const wet = water(); wet.catch(() => postMessage({ failed: true }));
  onmessage = async ({ data: d }: MessageEvent<Wish | null>) => { last = d; await wet; if (last !== d) return; /* a newer one came meanwhile */ const idle = !work.run; work.run = d && trial(d.kind, d.gear); now = d?.job!; if (d && idle) next.port2.postMessage(0); }; }
