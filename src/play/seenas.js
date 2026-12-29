// What the player saw: the camera of each kept picture of a ride, beside the poses of replay.js, so that a film can show the ride as he rode it. It only writes down.
//   const S = new SeenAs();  S.push(t, cam, bare, more)      bare: he looked out of his own eyes, and his head was not drawn.   S.at(t) => { eye, target, fov, roll, near, dry, bare, ski, climbs }, or null when nothing was kept
//     more: { r, ski, climbs }     r: the clock of the player, which runs on evenly while the sea goes slowly;  ski: that of ski.js as it was drawn, or null;  climbs: he climbs back on his board.   S.clock(t) => r;  S.when(r) => t
const N = 19, ROOM = 120 * 30 + 2; // as long as replay.js keeps
// All he watches after the end is kept for the film, up to KEEP s; the film of the game itself ends once it is quiet: AFTER s, and for as long as he is under and BREATH s more, but never longer than MOST. up: when he was last under; good: he ended it well. Times on the clock of the sea
export const KEEP = 60, FILM = 90; // s after the end; s of the player that a film has at most: then the beginning of the ride is left out, never the fall
export const AFTER = 5, WELL = 3, BREATH = 1.5, MOST = 15;
export const goesOn = (t, end, up = end, good = false) => t - end < MOST && (t - end < (good ? WELL : AFTER) || t - up < BREATH);
// The view turned to him: beside the ring of the page the camera puts him where that leaves room, and in a film there is no ring. at: where he is, smoothed; k: how far it has turned aside
export function facing(cam, at, k = 1) { const d = at.map((v, i) => v - cam.eye[i]), e = cam.target.map((v, i) => v - cam.eye[i]), l = Math.hypot(...d), m = Math.hypot(...e) || 1; return l > 0.01 ? { ...cam, target: cam.eye.map((v, i) => v + e[i] * (1 - k) + d[i] / l * m * k) } : cam; }
const SKI = ['on', 'x', 'y', 'z', 'h', 'throttle', 'steer', 'pitch'], turn = a => Math.atan2(Math.sin(a), Math.cos(a));
export class SeenAs {
  constructor(room = ROOM) { this.room = room; this.d = new Float64Array(room * N); this.f = new Uint8Array(room); this.near = []; this.clear(); }
  clear() { this.n = this.head = 0; }
  push(t, c, bare = false, { r = t, ski = null, climbs = false } = {}) { if (this.n && t <= this.last) return; const o = this.head * N, d = this.d; d[o] = this.last = t; for (let i = 0; i < 3; i++) { d[o + 1 + i] = c.eye[i]; d[o + 4 + i] = c.target[i]; } d[o + 7] = c.fov; d[o + 8] = c.roll || 0; d[o + 9] = c.near ?? NaN; d[o + 10] = r; const K = ski && ski.on > 0; for (let i = 0; i < 8; i++) d[o + 11 + i] = K ? ski[SKI[i]] || 0 : 0; this.f[this.head] = (c.dry ? 1 : 0) + (bare ? 2 : 0) + (K && ski.sled ? 4 : 0) + (climbs ? 8 : 0); this.head = (this.head + 1) % this.room; this.n = Math.min(this.n + 1, this.room); }
  at(t) {
    const { n, d, room } = this; if (!n) return null; const slot = i => (this.head - n + i + room) % room; let a = 0, b = n - 1; while (b - a > 1) { const m = a + b >> 1; if (d[slot(m) * N] <= t) a = m; else b = m; } const A = slot(a) * N, B = slot(Math.min(a + 1, n - 1)) * N, h = d[B] - d[A], leap = Math.hypot(d[A + 1] - d[B + 1], d[A + 2] - d[B + 2], d[A + 3] - d[B + 3]) > 60 * h + 0.5; let f = h > 0 ? Math.min(1, Math.max(0, (t - d[A]) / h)) : 0; if (leap) f = Math.floor(f); // to another place: no gliding there
    const mix = i => d[A + i] + (d[B + i] - d[A + i]) * f, S = f < 0.5 ? A : B, k = this.f[S / N]; return { eye: [mix(1), mix(2), mix(3)], target: [mix(4), mix(5), mix(6)], fov: mix(7), roll: mix(8), near: d[S + 9] === d[S + 9] ? d[S + 9] : undefined, dry: !!(k & 1), bare: !!(k & 2), climbs: !!(k & 8), ski: this.ski(A, B, S, f, h, k) };
  }
  ski(A, B, S, f, h, k) { const d = this.d; if (!(d[S + 11] > 0)) return null; const near = d[A + 11] > 0 && d[B + 11] > 0 && Math.hypot(d[A + 12] - d[B + 12], d[A + 14] - d[B + 14]) < 60 * h + 0.5, o = { out: false, go: 0, turn: 0, sled: !!(k & 4) }; SKI.forEach((q, i) => { const a = d[A + 11 + i], b = d[B + 11 + i]; o[q] = !near ? d[S + 11 + i] : q === 'h' ? a + turn(b - a) * f : a + (b - a) * f; }); return o; }
  // From one clock to the other, straight between two kept pictures; before the first and after the last: those
  read(v, from, to) { const { n, d, room } = this; if (!n) return NaN; const at = i => (this.head - n + i + room) % room * N; let a = 0, b = n - 1; while (b - a > 1) { const m = a + b >> 1; if (d[at(m) + from] <= v) a = m; else b = m; } const A = at(a), B = at(b), h = d[B + from] - d[A + from], f = h > 0 ? Math.min(1, Math.max(0, (v - d[A + from]) / h)) : 0; return d[A + to] + (d[B + to] - d[A + to]) * f; }
  clock(t) { return this.read(t, 0, 10); }
  when(r) { return this.read(r, 10, 0); }
}
