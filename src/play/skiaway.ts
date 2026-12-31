// The ski that towed him, once he has let go of the rope: its driver gets out of his way. He opens the throttle, turns off to the side the wave is still whole on, and goes round its shoulder or over its back, and out of sight. Never into white water, under the lip or across the line of the man.
// No screen and no page in here. It only reads the water, and nothing in the ride asks where it is.
//   const A = createAway(field); A.start({ x, y, z, h, go }, dir); A.run(dt, t, { p: him, v: his speed, eye: the camera, or null }); then A.ski: { x, y, z, h, go, pitch, roll, throttle, steer, look, hits, hit }, as ski.js draws it
import { CONTACT, FLOW } from '../field.js'; import { createHull, DRIVE } from './fetch.js';
import type { Hull } from './fetch.js';
// fast: m/s it can do without a load on the sled; ways: rad off his way that he thinks of, sooner or later; far: s he looks ahead, every: so often he thinks again; reads: moments of the water in a step; clear: m he keeps from the man at least, and would like to; line: s of the man's way ahead that he leaves free, m to either side of it; steps: s between two looks along a way; lift: m/s up or down that begins to cost; eye: m he keeps from whoever films the man; room: m to either side of his bow, and ahead of it, in which nobody may be filming when he opens the throttle; home: how much he wants out, against all that; back: from when to when he looks over his shoulder at the man, s; neck: rad, no farther; turns: s his head takes
export const AWAY = { fast: 21, ways: [0, 0.4, -0.4, 0.9, -0.9, 1.5, -1.5, 2.2, -2.2], far: 5.2, every: [0.5, 1], reads: 2, clear: [7, 16], line: [3.5, 5], steps: 0.4, lift: 3.5, eye: [3, 9], room: [3.5, 9], home: 0.05, back: [[0, 1.2], [3.4, 4.3]], neck: 1.3, turns: 0.18 };
const H = 1 / 60; // s, a step: its own, whatever the pictures do
const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
// Is whoever films him right before the bow? Then the driver first turns away and only then opens the throttle: x, z, h the ski, ex, ez the camera
const before = (x: number, z: number, h: number, ex: number, ez: number) => { const c = Math.cos(h), s = Math.sin(h), a = (ex - x) * c + (ez - z) * s, b = (ez - z) * c - (ex - x) * s; return a > -1 && a < AWAY.room[1] && Math.abs(b) < AWAY.room[0]; };
export function createAway(field: Parameters<typeof createHull>[0]) {
  const K = AWAY, n = K.ways.length, pts = new Float64Array(3 * n), out = new Float64Array(CONTACT.stride * n), flow = new Float64Array(FLOW.stride * n), S = { p: [0, 0, 0], h: 0, v: 0, fast: K.fast } as Driver, ski = { x: 0, y: 0, z: 0, h: 0, go: 0, pitch: 0, roll: 0, throttle: 0, steer: 0, look: 0, hits: 0, hit: 0 } as Gone; let side = 0, move = null as ReturnType<typeof createHull> | null, dir = 1, want = 0, go0 = 0, job = null as Generator<undefined, void> | null, wait = 0, age = 0, left = 0, held = 0; const old = [0, 0, 0, 0], him = { p: [0, 0, 0], v: [0, 0, 0], eye: null } as Man;
  // Along every way he could turn to: the water when he is there, a few moments of it in each step of the clock
  function* think(t: number): Generator<undefined, void> {
    const x0 = S.p[0], z0 = S.p[2], y0 = S.p[1], W = K.ways.map(a => ({ a: a ? S.h + a : want, x: x0, z: z0, h: S.h, v: S.v, y: y0, c: Math.abs(a) * 0.25 })), N = Math.round(K.far / K.steps), d = K.steps, [mx, , mz] = him.p, [ux, , uz] = him.v, e = him.eye && [him.eye[0] - mx, him.eye[2] - mz];
    for (let q = 1; q <= N; q++) {
      W.forEach((o, i) => { const w = Math.min(o.v / DRIVE.turn, DRIVE.side / Math.max(o.v, 1)) * 0.8; o.h += clamp(wrap(o.a - o.h), -w * d, w * d); if (!e || !before(o.x, o.z, o.h, mx + e[0] + ux * q * d, mz + e[1] + uz * q * d)) o.v = Math.min(K.fast, o.v + DRIVE.gas * d); o.x += Math.cos(o.h) * o.v * d; o.z += Math.sin(o.h) * o.v * d; pts[3 * i] = o.x; pts[3 * i + 1] = 1e3; pts[3 * i + 2] = o.z; });
      field.contactMany(pts, t + q * d, out, n, 0.5, flow);
      const soon = 1 - 0.5 * q / N;
      W.forEach((o, i) => { const k = i * CONTACT.stride, foam = flow[i * FLOW.stride + FLOW.turbulence], y = out[k]; let c = 0;
        if (out[k + CONTACT.depth] < 1.2) c += 30; if (out[k + CONTACT.roof] < 1e9 || foam > 1.3) c += 40; c += 12 * clamp(foam - 0.15, 0, 1.2); c += 9 * clamp((0.93 - out[k + CONTACT.ny]) / 0.2, 0, 2.5); /* a steep face */
        const up = (y - o.y) / d / K.lift; c += up * up * 0.6; o.y = y;
        const px = o.x - mx - ux * q * d, pz = o.z - mz - uz * q * d, l = Math.hypot(px, pz), u = Math.hypot(ux, uz) || 1; if (l < K.clear[1]) c += 14 * ((K.clear[1] - l) / (K.clear[1] - K.clear[0])) ** 2; const on = (px * ux + pz * uz) / u, by = Math.abs(px * uz - pz * ux) / u; if (on > 0 && on < K.line[0] * u && by < K.line[1] + 0.12 * on) c += 5 * (1 - on / (K.line[0] * u)) + 1; // in front of him
        if (e) { const near = Math.hypot(px - e[0], pz - e[1]); if (near < K.eye[1]) c += 16 * ((K.eye[1] - near) / (K.eye[1] - K.eye[0])) ** 2; const L = Math.hypot(e[0], e[1]) || 1, a = (px * e[0] + pz * e[1]) / L, b = Math.abs(px * e[1] - pz * e[0]) / L; if (a > 0 && a < L + 3 && b < 2 + 0.25 * a) c += 5; } // between him and whoever films him: he sees that too
        o.c += c * d * soon; });
      if (q % K.reads === 0) yield;
    }
    for (const o of W) o.c -= K.home * ((o.z - z0) * dir * 0.7 - (o.x - x0) * 0.6); // out to the side where the wave is whole, and back to sea
    W.sort((a, b) => a.c - b.c); want = W[0].a; A.ways = W;
  }
  // Where he looks, rad from straight ahead, to starboard: at the man over the shoulder that is nearer to him, and after that where he is going
  const looks = (dt: number) => { const b = K.back.some(([a, e]) => age >= a && age < e), at = wrap(Math.atan2(him.p[2] - S.p[2], him.p[0] - S.p[0]) - S.h); if (!b) side = 0; else if (!side || Math.abs(at) < 2.4 && at * side < 0) side = !side && Math.abs(S.look) > 0.3 ? Math.sign(S.look) : Math.sign(at) || 1; /* right behind him he does not change over */ const to = b ? side * Math.min(K.neck, Math.abs(at)) : clamp(0.8 * wrap(want - S.h) + 0.35 * S.steer, -1, 1); S.look += (to - S.look) * (1 - Math.exp(-dt / K.turns)); };
  const keep = () => { old[0] = S.p[0]; old[1] = S.p[1] + S.rise * Math.min(1, age / 0.8); old[2] = S.p[2]; old[3] = S.h; }; // drawn between the last two steps
  const A: Away = { ski, S, field, get age() { return age; }, on: false,
    start(k, d) { Object.assign(S, { h: k.h, v: k.go, pitch: 0, roll: 0, rise: 0, throttle: k.throttle ?? 0.6, steer: 0, white: 0, look: k.look || 0 }); side = 0; S.p = [k.x, k.y, k.z]; dir = d || 1; go0 = Math.min(k.go, K.fast); move = createHull(field, S); want = S.h; job = null; wait = 0; age = left = held = 0; A.on = true; keep(); A.write(1); },
    run(dt, t, m) { if (!A.on || !(dt > 0)) return; left += Math.min(dt, 0.25); const n = Math.floor(left / H + 1e-6); left -= n * H; for (let i = 0; i < n; i++) { keep(); A.step(H, t - left - (n - 1 - i) * H, m); } A.write(clamp(left / H, 0, 1)); },
    step(dt, t, m) { if (!A.on || !(dt > 0)) return; for (let i = 0; i < 3; i++) { him.p[i] = m.p[i]; him.v[i] = m.v[i]; } him.eye = m.eye || null; age += dt; if (job) { if (job.next().done) job = null; } else if ((wait -= dt) <= 0) { wait = age < 3 ? K.every[0] : K.every[1]; job = think(t); } if (age < 4 && him.eye && before(S.p[0], S.p[2], S.h, him.eye[0], him.eye[2])) held += dt; move!(dt, t, go0 + (K.fast - go0) * (1 - Math.exp(-(age - held) / 1.2)), wrap(want - S.h)); looks(dt); },
    write(f) { const g = 1 - f, y = S.p[1] + S.rise * Math.min(1, age / 0.8); ski.x = old[0] * g + S.p[0] * f; ski.y = old[1] * g + y * f; ski.z = old[2] * g + S.p[2] * f; ski.h = old[3] + wrap(S.h - old[3]) * f; ski.go = S.v; ski.pitch = S.pitch; ski.roll = S.roll; ski.throttle = S.throttle; ski.steer = S.steer; ski.look = S.look; ski.hits = S.hits; ski.hit = S.hit; ski.air = S.air; ski.white = S.white; } };
  return A;
}
type Driver = Hull & { p: number[]; look: number };
interface Way { a: number; x: number; y: number; z: number; h: number; v: number; c: number }
// How the ski is drawn: h: its heading, go: m/s, look: rad to starboard, hits: how often it came down on the water
export interface Gone extends Record<'x' | 'y' | 'z' | 'h' | 'go' | 'pitch' | 'roll' | 'throttle' | 'steer' | 'look' | 'hits' | 'hit' | 'air' | 'white', number> {}
// The man in the water or on his board, and whoever films him
export interface Man { p: number[]; v: number[]; eye?: number[] | null }
interface Away { ski: Gone; S: Driver; field: Parameters<typeof createHull>[0]; readonly age: number; on: boolean; ways?: Way[]; start(k: Pick<Gone, 'x' | 'y' | 'z' | 'h' | 'go'> & { throttle?: number; look?: number | null }, d?: number): void; run(dt: number, t: number, m: Man): void; step(dt: number, t: number, m: Man): void; write(f: number): void }
