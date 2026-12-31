// Which animal calls, when and from where: gulls where gulls fly (birds.js), the sea lion that looks out of the water, and the others that lie on the rocks. docs/SOUND.md.
// every: about how many seconds from one call to the next; they are never regular, and now and then one is left out. far: metres, when no such animal can be seen. side: where, seen from who looks at the land; null: anywhere.
export const LIVES: Record<string, Row[]> = {
  steamer: [{ kind: 'lion', every: 34, far: [130, 230], seen: true }, { kind: 'gull', every: 47, far: [50, 100] }],
  rincon: [{ kind: 'gull', every: 43, far: [60, 120] }], /* fewer and farther than at the big ones: a cobble beach with a road behind it */
  mavericks: [{ kind: 'gull', every: 29, far: [45, 90], n: 5 }], nazare: [{ kind: 'gull', every: 26, far: [45, 90], n: 6 }],
};
const SOON = 3, rnd = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, mix = (a: number, b: number, x: number) => a + (b - a) * x;
// When call n of a row is due, s, or NaN where it is left out
export const due = (every: number, n: number, k: number) => rnd(n, k + 1) < 0.2 ? NaN : (n + 0.1 + 0.75 * rnd(n, k)) * every;
interface Row { kind: string; every: number; far: [number, number]; seen?: boolean; n?: number }
interface Spots { spot(kind: string, i: number): number[] | null }
// One that calls; with soon only its kind
export interface Cry { kind: string; d?: number; side?: number; pick?: number; rate?: number; soon?: boolean }
export interface Cries { t: number; n: number; last: Record<string, number>; up: number }
export class Cries {
  constructor() { this.t = NaN; this.n = 0; this.last = {}; this.up = 0; }
  // Each picture. t: the clock of the ride. cam: { eye, target }. birds: spot(kind, i) gives where one is that can be seen, or null. Gives { kind, d, side, pick, rate } or null; and every few seconds { kind, soon }: it lives here, so its recording may be fetched. Again and again, because the sound may be turned on late.
  step(place: string, t: number, cam: { eye: ArrayLike<number>; target: ArrayLike<number> }, birds?: Spots | null): Cry | null {
    const L = LIVES[place], from = this.t; this.t = t; if (!L || !(t > from) || t - from > 0.5) { this.up = 0; return null; } // a clock that jumps has skipped them
    for (let k = 0; k < L.length; k++) { const Q = L[k], n = Math.floor(t / Q.every); let at = null;
      if (Q.seen) { const p = birds?.spot(Q.kind, 0), was = this.up; this.up = p ? was + t - from : 0; if (p && was < 1.6 && this.up >= 1.6 && rnd(Math.floor(t), 9) < 0.7) at = p; /* it has come up, looked, and says something */ }
      const T = due(Q.every, n, 40 * k + 5); if (!at && !(from < T && T <= t)) continue; const l = this.last[Q.kind] ?? -1;
      if (!at && Q.n) at = birds?.spot(Q.kind, Math.floor(Q.n * rnd(n, 40 * k + 7))) || null; const e = cam.eye, g = [cam.target[0] - e[0], cam.target[2] - e[2]], h = Math.hypot(...g) || 1; let d, side;
      if (at) { const a = at[0] - e[0], b = at[2] - e[2]; d = Math.hypot(a, at[1] - e[1], b); side = (b * g[0] - a * g[1]) / h / Math.max(4, d); } else { d = mix(...Q.far, rnd(n, 40 * k + 8)); side = 1.6 * rnd(n, 40 * k + 9) - 0.8; }
      this.n++; return { kind: Q.kind, d, side, pick: this.last[Q.kind] = l < 0 ? Math.floor(97 * rnd(n, 3)) : l + 1 + Math.floor(3 * rnd(this.n, 4)), rate: 0.93 + 0.13 * rnd(this.n, 6) }; }
    const m = Math.floor(t / SOON); return m > Math.floor(from / SOON) ? { kind: L[m % L.length].kind, soon: true } : null;
  }
}
