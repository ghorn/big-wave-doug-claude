// Simple water and wind for the test page, and the short tasks. Nothing here is the game's sea: plain planes and a few sines, the same every time.
import { clamp, wrap, type Kind, type Intent } from './intent.js';
import type { Ends } from './touch.js';
// The water where he is, as WaveField.contact() tells it: height, normal, velocity
export interface Water { y: number; nx: number; ny: number; nz: number; u: number; v: number; w: number }
export interface Sea { contact(x: number, y: number, z: number, t: number): { surface: Water } }
export interface Row { [i: number]: number }
export type Air = (x: number, y: number, z: number, t: number, out?: Row) => Row;
export type Board = Exclude<Kind, 'lie'>;
interface Wind { speed?: number; dir?: number; gusts?: number[][] }
export interface Start { x?: number; y?: number; z?: number; heading?: number; speed?: number; start?: string }
// n, aim, far: posts passed, the next one, how far he has turned the other way; in, fly: s
export interface TaskMemory { n?: number; aim?: number; far?: number; in?: number; fly?: number }
export interface TaskState { t: number; heading: number; turned: number; speed: number; height: number; margin: number; kind: Board }
interface Task { name: string; kinds: Board[]; say: (k: Board) => string; sea: (k: Board) => ReturnType<typeof sea>; wind: Wind; start?: Partial<Record<Board, Start>>; marks?: number; band?: boolean; step: (m: TaskMemory, s: TaskState, dt: number) => number; show: (p: number, k: Board) => string }
const TAU = 2 * Math.PI, hump = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// An endless swell face of one slope travelling shoreward at speed c, its water rising to match, with small bumps on it. slope 0 is flat water. Answers like WaveField.contact().
export function sea({ slope = 0, c = 0, bumps = [] }: { slope?: number; c?: number; bumps?: number[][] } = {}) {
  const B = bumps.map(([amp, len, dir, phase = 0]) => { const k = TAU / len; return { a: amp, kx: k * Math.cos(dir), kz: k * Math.sin(dir), w: Math.sqrt(9.81 * k), p: phase }; });
  const contact = (x: number, y: number, z: number, t: number) => {
    const s = { y: -slope * (x - c * t), nx: 0, ny: 1, nz: 0, u: 0, v: slope * c, w: 0, depth: 40, turbulence: 0, tau: 0, td: 0, col: 0, wave: null, up: true }; let dx = -slope, dz = 0;
    for (const b of B) { const f = b.kx * x + b.kz * z - b.w * t + b.p, S = Math.sin(f), C = Math.cos(f), k = Math.hypot(b.kx, b.kz); s.y += b.a * C; dx -= b.a * b.kx * S; dz -= b.a * b.kz * S; s.v += b.a * b.w * S; s.u += b.a * b.w * C * b.kx / k; s.w += b.a * b.w * C * b.kz / k; }
    const n = 1 / Math.hypot(dx, 1, dz); s.nx = -dx * n; s.ny = n; s.nz = -dz * n; return { layers: [s], surface: s, roof: null, inside: y < s.y };
  };
  return { contact, height: (x: number, z: number, t: number) => contact(x, 0, z, t).surface.y, slope, c };
}
// A steady wind with gusts at set times: speed and angle it blows toward (radians from +x toward +z), gusts [at, lasting, extra m/s].
export function breeze({ speed = 0, dir = Math.PI / 2, gusts = [] }: Wind = {}) {
  const at = (t: number) => { let v = speed; for (const [a, d, e] of gusts) v += e * hump(a, a + 0.7, t) * (1 - hump(a + d, a + d + 1.2, t)); return v; };
  const air = (x: number, y: number, z: number, t: number, out: Row = new Float64Array(3)) => { const v = at(t); out[0] = v * Math.cos(dir); out[1] = 0; out[2] = v * Math.sin(dir); return out; };
  return Object.assign(air, { at, dir, gusts });
}
const CHOP = [[0.035, 9, 0.5, 0], [0.03, 13, -0.9, 1.3], [0.02, 6, 2.2, 0.4]], SWELL = [[0.16, 26, 0.4, 0], [0.09, 17, -0.6, 2]], ROUGH = [[0.09, 10, 0.3, 0], [0.07, 15, -1.0, 1.3], [0.05, 7, 2.2, 0.4]];
const FACE = { surf: { slope: 0.3, c: 9 }, surffoil: { slope: 0.14, c: 6.5 }, wing: { slope: 0, c: 0 } }, START = { surf: { speed: 11 }, surffoil: { speed: 6.8 }, wing: { speed: 6.6 } }, WIND = { speed: 8.5 };
const face = (kind: Board, bumps: number[][]) => sea({ ...FACE[kind], bumps });
export const BAND: Record<string, number[]> = { surffoil: [0.12, 0.6], wing: [0.12, 0.64] }; // metres of board above the water

// step(m, s, dt): m is the task's own memory, s = { t, heading, turned, speed, height, margin, info, kind }. Returns progress 0..1. A fall starts the task again.
export const TASKS: Record<string, Task> = {
  stand: { name: 'Stay up', kinds: ['surf', 'surffoil', 'wing'], say: () => 'Stay up for 20 seconds', sea: k => face(k, CHOP), wind: WIND, step: (m, s) => s.t / 20, show: p => `${Math.max(0, Math.ceil(20 - p * 20))} s to go` },
  carve: { name: 'Carve', kinds: ['surf', 'surffoil', 'wing'], say: () => 'Turn to the post, eight times', sea: k => face(k, []), wind: WIND, marks: 8,
    // Posts stand to the right and left of the way you started. Pointing at one brings up the next, but only a turn toward it counts: going round and round does not.
    step: (m, s) => { m.n ??= 0; m.aim = (m.n % 2 ? -1 : 1) * (s.kind === 'wing' ? 0.45 : 0.6); const side = Math.sign(m.aim), off = wrap(s.heading - m.aim) * side; m.far = side * Math.min(side * (m.far ?? 0), side * s.turned); if (off > -0.12 && off < 1.5 && side * (s.turned - m.far) > 0.3) { m.n++; m.far = s.turned; } return m.n / 8; }, show: p => `${Math.round(p * 8)} of 8` },
  height: { name: 'Hold height', kinds: ['surffoil', 'wing'], say: () => 'Keep the board inside the two lines for 15 seconds, over the swells', sea: k => face(k, SWELL), wind: WIND, band: true,
    step: (m, s, dt) => { m.in = (m.in ?? 0) + (s.height > BAND[s.kind][0] && s.height < BAND[s.kind][1] ? dt : 0); return m.in / 15; }, show: p => `${Math.floor(p * 15)} of 15 s` },
  bumps: { name: 'Bumps', kinds: ['surf'], say: () => 'Stay up over rough water for 25 seconds', sea: k => face(k, ROUGH), wind: WIND, step: (m, s) => s.t / 25, show: p => `${Math.max(0, Math.ceil(25 - p * 25))} s to go` },
  gust: { name: 'Take a gust', kinds: ['wing'], say: () => 'Ride through three gusts', sea: k => face(k, []), wind: { speed: 7.5, gusts: [[5, 3, 4.5], [13, 3, 5.5], [21, 4, 6]] }, step: (m, s) => s.t / 27, show: p => { const t = p * 27, g = [5, 13, 21], n = g.findIndex(a => t < a + 3.5); return n < 0 ? 'Through all three' : t < g[n] ? `Gust ${n + 1} in ${Math.ceil(g[n] - t)}` : `Gust ${n + 1} now`; } },
  pump: { name: 'Pump up', kinds: ['surffoil', 'wing'], say: k => k === 'wing' ? 'Light wind: pump until you fly, and fly for 5 seconds' : 'Flat water: pump to stay flying for 15 seconds', sea: () => sea(), wind: { speed: 6 }, start: { surffoil: { speed: 6.2, start: 'ride' }, wing: { speed: 2.2, start: 'water' } },
    step: (m, s, dt) => { m.fly = s.height > 0.05 ? (m.fly ?? 0) + dt : s.kind === 'wing' ? 0 : (m.fly ?? 0); return m.fly / (s.kind === 'wing' ? 5 : 15); }, show: (p, k) => p > 0 ? `Flying: ${Math.floor(p * (k === 'wing' ? 5 : 15))} of ${k === 'wing' ? 5 : 15} s` : 'Not flying yet' },
  free: { name: 'Free ride', kinds: ['surf', 'surffoil', 'wing'], say: () => 'No goal. Just ride', sea: k => face(k, CHOP), wind: { speed: 8.5, gusts: Array.from({ length: 40 }, (_, i) => [12 + i * 17, 4, 2 + (i * 7 % 5) * 0.5]) }, step: () => 0, show: () => '' }
};
export const tasksFor = (kind: Board) => Object.keys(TASKS).filter(k => TASKS[k].kinds.includes(kind));
export const setup = (kind: Board, task: string) => { const T = TASKS[task], ocean = T.sea(kind), air = breeze(kind === 'wing' ? T.wind : {}), s = { ...START[kind], start: 'ride', ...T.start?.[kind] }; return { ocean, air, start: { x: 0, y: ocean.contact(0, 0, 0, 0).surface.y, z: 0, heading: 0, ...s } }; };
export interface Measures { tries: number; run: number; up: number; best: number; falls: Record<string, number>; saves: number; flips: number; idle: [number, number]; twistAlone: number; fell: number; low: number; inSave: boolean; dir: number; done: number | null; risk: number; top: number; wins?: number }

// What a run was like. Fed once per frame.
export class Measures {
  constructor() { Object.assign(this, { tries: 0, up: 0, best: 0, falls: {}, saves: 0, flips: 0, idle: [0, 0], twistAlone: 0, fell: 0, low: 1, inSave: false, dir: 0, done: null, risk: 0, top: 0 }); }
  start() { this.tries++; this.run = 0; this.inSave = false; this.dir = 0; }
  step(dt: number, ends: Ends, info: { margin: number; speed: number }, intent: Intent) {
    this.up += dt; this.run += dt; this.best = Math.max(this.best, this.run); this.risk += (1 - info.margin) * dt; this.top = Math.max(this.top, info.speed);
    if (info.margin < 0.2) this.inSave = true; else if (this.inSave && info.margin > 0.4) { this.inSave = false; this.saves++; }
    for (let i = 0; i < 2; i++) if (!ends[i].on) this.idle[i] += dt; if (Math.abs(intent.twist) > 0.3 && Math.abs(intent.roll) < 0.1) this.twistAlone += dt;
    const x = intent.roll; if (Math.abs(x) > 0.15 && Math.sign(x) !== this.dir) { if (this.dir) this.flips++; this.dir = Math.sign(x); }
  }
  fall(why: string) { this.fell++; this.falls[why] = (this.falls[why] || 0) + 1; }
  finish(t: number) { this.done = this.done === null ? t : Math.min(this.done, t); this.wins = (this.wins || 0) + 1; }
}
