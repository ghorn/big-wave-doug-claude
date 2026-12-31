// The open sea with a surf boat's wave in it. The wave is a table (data/wake.bin.gz, made by tools/wake.mjs): how far each point of water is moved from where it rests, in the boat's frame. It is added to the sums of src/sea.js, so
// height, slope and the water's own speed come from one motion, here and on the GPU (WAKE_GLSL). Only a place with `wake` in src/places.js comes here; the others never see this file's work. docs/WAKE.md.
import { OpenSea } from './sea.js'; import { OPEN } from './places.js'; import { look, wakeTable } from './waketable.js';import type { OpenSea as Sea, Rest, SeaSettings } from './sea.js';
const ss = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const START = 3.5; // s from rest to full speed [chosen]
export const DEEPER = 0.8; // 1/m: how fast the motion dies with depth, that of waves 8 m long, which is the length of the face; the table holds shorter and longer ones [simplified]
export const GROWS = [-14, 2] as const; // m: waves carry their height at half the speed of the boat, so behind it they reach back half as far as it has run, with an end this soft
export const FACE = 1; // m: height of the face near the boat for load 1 [T]
const got = new Float64Array(8), ZERO = { S: 0, v: 0, A: 0, rate: 0 };export interface Under { S: number; v: number; A: number; rate: number; x: number; z: number; heading: number }export type WakeSettings = Partial<SeaSettings> & { side?: number; load?: number };export interface WakeSea { s: Sea['s'] & Pick<WakeSettings, 'side' | 'load'>; table: import('./waketable.js').WakeTable; side: number; load: number; U: number; run: { t0: number; x: number; z: number; heading: number; c: number; s: number }; when: number; now?: Under; lies?: { p: number[]; q: number[] } }
export class WakeSea extends OpenSea {
  // settings, besides those of OpenSea: side (1: the wave is to starboard, -1: to port), load (weight over that of the table). The boat's run: launch().
  set(key: string, settings: WakeSettings = {}) { super.set(key, settings); const w = this.def.wake!; const table = this.table = wakeTable()!; if (!table) throw new Error('the wave of the boat is not loaded: await loadWake() first'); this.side = this.s.side ?? w.side ?? 1; this.load = this.s.load ?? w.load ?? 1; this.U = table.U; this.top += 1.2 * this.load; this.hs = Math.max(this.hs, 0.5 * this.load); const r = this.run; this.launch(r?.t0 ?? -60, r?.x ?? 0, r?.z ?? 0, this.def.wake!.heading ?? 0); return this; }
  // The size of the wave as the rider's help reckons it, m. By twice the face, as at the breaks, its patch still halved the slope under him; so the face alone. Without it he took it for one of 10 m, and the help with small bumps took half of this whole wave for a bump and flattened it under him
  get stands() { return FACE * this.load; }
  // The boat lies still at (x, z) until t0, then runs straight on at this heading. From then on all of it is known for ever.
  launch(t0: number, x = 0, z = 0, heading = 0) { this.run = { t0, x, z, heading, c: Math.cos(heading), s: Math.sin(heading) }; this.when = NaN; return this; }
  // Launched so that the middle of its transom is at (x, z) at time t, after `lead` s under way
  runsBy(t: number, lead: number, x = 0, z = 0, heading = this.def.wake!.heading ?? 0) { const S = this.U * (lead - START / 2); return this.launch(t - lead, x - Math.cos(heading) * S, z - Math.sin(heading) * S, heading); }
  // At time t: S way made, v speed, A height of the wave over its full one, which grows as the square of the speed, and its rate; x z the middle of the transom
  boat(t: number): Under { if (t === this.when) return this.now!; const r = this.run, u = (t - r.t0) / START, o = this.now ||= { ...ZERO, x: 0, z: 0, heading: 0 }; if (u <= 0) { o.S = o.v = o.A = o.rate = 0; } else if (u >= 1) { o.S = this.U * (START / 2 + t - r.t0 - START); o.v = this.U; o.A = 1; o.rate = 0; } else { const f = u * u * (3 - 2 * u); o.S = this.U * START * (u ** 3 - u ** 4 / 2); o.v = this.U * f; o.A = f * f; o.rate = 2 * f * 6 * u * (1 - u) / START; } o.x = r.x + r.c * o.S; o.z = r.z + r.s * o.S; o.heading = r.heading; this.when = t; return o; }
  // Into the boat's frame and back. got: the table there, with the wave's weight and height at the time
  look(X: number, Z: number, t: number, deep: number) { const b = this.boat(t), r = this.run, dx = X - b.x, dz = Z - b.z, x = r.c * dx + r.s * dz, z = this.side * (r.c * dz - r.s * dx); got.fill(0); if (!b.A) return b; const w = this.load * b.A * ss(...GROWS, x + b.S / 2) * (deep ? Math.exp(-DEEPER * deep) : 1); if (w) { look(this.table.far, x, z, w, got); look(this.table.near, x, z, w, got); } return b; }
  rest(X: number, Z: number, t: number, o: Rest, deep = 0, fine = true) {
    super.rest(X, Z, t, o, deep, fine); const b = this.look(X, Z, t, deep); if (!b.A) return o; const { c, s } = this.run, q = this.side, [a, y, e, ee, aa, ya, ae, ye] = got, cx = -q * s, cz = q * c, g = b.rate / b.A, ua = g * a - b.v * aa, uy = g * y - b.v * ya, ue = g * e - b.v * ae; // a: along the boat, e: across it, to the surf side; its unit vector is (cx, cz)
    o.x += a * c + e * cx; o.z += a * s + e * cz; o.y += y; o.long += y; o.u += ua * c + ue * cx; o.w += ua * s + ue * cz; o.v += uy;
    const xx = aa * c * c + 2 * ae * c * cx + ee * cx * cx, zx = aa * c * s + ae * (c * cz + s * cx) + ee * cx * cz, zz = aa * s * s + 2 * ae * s * cz + ee * cz * cz; o.Xx += xx; o.Zx += zx; o.Xz = o.Zx; o.Zz += zz; o.Yx += ya * c + ye * cx; o.Yz += ya * s + ye * cz;
    const nx = o.Zx * o.Yz - o.Yx * o.Zz, ny = o.Xx * o.Zz - o.Zx * o.Zx, nz = o.Yx * o.Zx - o.Xx * o.Yz, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; o.nx = nx / l; o.ny = ny / l; o.nz = nz / l; return o;
  }
  shift(X: number, Z: number, t: number, deep: number, o: Rest) { super.shift(X, Z, t, deep, o); const b = this.look(X, Z, t, deep); if (!b.A) return; const { c, s } = this.run, q = this.side; o.ax += got[0] * c - got[2] * q * s; o.az += got[0] * s + got[2] * q * c; o.ay += got[1]; }
  // Where in the boat's frame a place in the world is: metres ahead of the transom, metres to the surf side
  inBoat(x: number, z: number, t: number, o = [0, 0]) { const b = this.boat(t), r = this.run, dx = x - b.x, dz = z - b.z; o[0] = r.c * dx + r.s * dz; o[1] = this.side * (r.c * dz - r.s * dx); return o; }
  layers(x: number, z: number, t: number) { const L = super.layers(x, z, t); const b = this.boat(t); if (b.v) { const [a, e] = this.inBoat(x, z, t, spot), back = -a; if (back > -0.5 && back < 25) L[0].turbulence = 0.9 * (b.v / this.U) * ss(1.5 + 0.03 * back, 0.7, Math.abs(e)) * Math.exp(-Math.max(0, back) / 7); } return L; } // the boil behind the transom shakes whoever goes there: strength in m/s [guess]
}
const spot = [0, 0];
export const seaOf = (key: string, settings?: WakeSettings, old?: OpenSea | null): OpenSea => { const C = OPEN[key].wake ? WakeSea : OpenSea; return old?.constructor === C ? old.set(key, settings) : new C(key, settings); }; // the open sea for a place, made anew only when it is of the other kind

