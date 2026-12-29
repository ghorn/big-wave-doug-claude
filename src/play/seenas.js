// What the player saw: the camera of each kept picture of a ride, beside the poses of replay.js, so that a film can show the ride as he rode it. It only writes down.
//   const S = new SeenAs();  S.push(t, cam, bare)      bare: he looked out of his own eyes, and his head was not drawn.   S.at(t) => { eye, target, fov, roll, near, dry, bare }, or null when nothing was kept
const N = 10, ROOM = 60 * 30 + 2; // as long as replay.js keeps
export class SeenAs {
  constructor(room = ROOM) { this.room = room; this.d = new Float64Array(room * N); this.f = new Uint8Array(room); this.near = []; this.clear(); }
  clear() { this.n = this.head = 0; }
  push(t, c, bare = false) { if (this.n && t <= this.last) return; const o = this.head * N, d = this.d; d[o] = this.last = t; for (let i = 0; i < 3; i++) { d[o + 1 + i] = c.eye[i]; d[o + 4 + i] = c.target[i]; } d[o + 7] = c.fov; d[o + 8] = c.roll || 0; d[o + 9] = c.near ?? NaN; this.f[this.head] = (c.dry ? 1 : 0) + (bare ? 2 : 0); this.head = (this.head + 1) % this.room; this.n = Math.min(this.n + 1, this.room); }
  at(t) {
    const { n, d, room } = this; if (!n) return null; const slot = i => (this.head - n + i + room) % room; let a = 0, b = n - 1; while (b - a > 1) { const m = a + b >> 1; if (d[slot(m) * N] <= t) a = m; else b = m; } const A = slot(a) * N, B = slot(Math.min(a + 1, n - 1)) * N, h = d[B] - d[A], leap = Math.hypot(d[A + 1] - d[B + 1], d[A + 2] - d[B + 2], d[A + 3] - d[B + 3]) > 60 * h + 0.5; let f = h > 0 ? Math.min(1, Math.max(0, (t - d[A]) / h)) : 0; if (leap) f = Math.floor(f); // to another place: no gliding there
    const mix = i => d[A + i] + (d[B + i] - d[A + i]) * f, S = f < 0.5 ? A : B, k = this.f[S / N]; return { eye: [mix(1), mix(2), mix(3)], target: [mix(4), mix(5), mix(6)], fov: mix(7), roll: mix(8), near: d[S + 9] === d[S + 9] ? d[S + 9] : undefined, dry: !!(k & 1), bare: !!(k & 2) };
  }
}
