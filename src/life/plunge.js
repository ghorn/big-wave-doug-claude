// After a fall the view goes under with him: three to four metres off, a little lower than he is, from the side or from the front, with the light behind him; it drifts along while he turns in the churned water. Pictures only: the ride and the ocean do not know of it.
//   const plunge = new Plunge();   each frame, after the camera: cam = plunge.view(dt, t, cam, { field, engine, hit: gear.hit, over, hips: gear.to.hips, board: pose.board.p, q: gear.to.q, room: after.room })
// q: how he lies in the water, x the way he faces. room: the part of the picture that no card covers, [left, top, right, bottom], each 0 to 1 from the upper left corner.
// It gives back the camera it was given whenever it has nothing to show: too little water, switched off, or done.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, f) => a + (b - a) * f;
export const PLUNGE = { delay: 0.12, secs: 3.1, least: 1.7, clear: 0.55, sink: 0.75, far: [3.1, 4.5], body: 1.25, low: 1.15, front: [0.45, 1.5], slack: 0.2, deep: 0.9, after: 0.15, longest: 12 }; // s after he hits the water that the view goes under; how long it stays; least water for it, m; how near it comes to the bottom, m; how far off it is at least and at most, m; half the room he needs in the picture, m; how much lower than he, m; the angles from the way he faces that it likes, from three quarters to the side; how far he may drift from where he should be in the picture, m; so deep, m, and so long, s, he is under when it goes after him; the longest it stays while the wave holds him, s
// The camera's direction that shows a point, seen in direction d, at (nx, ny) of the picture, -1 to 1 each way. fov: degrees, up and down; roll as lookAt() in src/math.js takes it.
export function aimAt(d, nx, ny, fov, aspect, roll = 0, out = [0, 0, 0]) {
  const k = Math.tan(fov * Math.PI / 360), a = nx * k * aspect, b = ny * k, c = Math.cos(roll), s = Math.sin(roll), x = a * c - b * s, y = a * s + b * c, l = Math.hypot(...d) || 1;
  const pitch = clamp(Math.asin(clamp(d[1] / l * Math.hypot(x, y, 1) / Math.hypot(1, y), -1, 1)) - Math.atan(y), -1.45, 1.45), az = Math.atan2(d[2], d[0]) - Math.atan2(x, Math.cos(pitch) - y * Math.sin(pitch)); out[0] = Math.cos(pitch) * Math.cos(az); out[1] = Math.sin(pitch); out[2] = Math.cos(pitch) * Math.sin(az); return out;
}
// Where he is to be in the picture, -1 to 1 each way: in the middle of what the card leaves free, a little toward the middle of the picture.
export const spotOf = (r = [0, 0, 1, 1]) => [(r[0] + r[2] - 1) * 0.96, (1 - r[1] - r[3]) * 0.96];
const LINE = 14, TAU = 2 * Math.PI, wrap = a => a - TAU * Math.round(a / TAU), ease = (dt, s) => 1 - Math.exp(-dt / s);
export class Plunge {
  constructor() { this.on = true; this.s = -1; this.p = [0, 0, 0]; this.v = [0, 0, 0]; this.m = [0, 0, 0]; this.last = [0, 0, 0]; this.spot = [0, 0]; this.g = [0, 0, 0]; this.az = this.goal = this.rate = this.tick = this.lost = this.dry = this.nth = this.y = this.d = this.k = 0; this.at = null; this.w = { brief: true }; this.cam = { eye: [0, 0, 0], target: [0, 0, 0], fov: 74, roll: 0, near: 0.08 }; this.calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; }
  get under() { return this.s >= PLUNGE.delay; }
  get stir() { return this.s < 0 ? 0 : 1 - ss(0.7, 2.4, this.s); } // the air he took down with him
  get held() { if (this.real) return 0; const s = this.s - PLUNGE.delay; return s < 0 ? 0 : PLUNGE.sink * ss(0, 0.6, s) * (1 - ss(PLUNGE.secs - 1, PLUNGE.secs - 0.1, s)); } // how far the water holds him down meanwhile, to look at
  stop() { this.s = -1; this.due = false; this.sunk = 0; } // wait: not yet, the word is still up
  top(f, x, y, z, t) { const w = f.water(x, y, z, t, this.w); return y + (Number.isFinite(w.depth) ? w.depth : -y); } // height of the water over (x, y, z), or under it if that is in the air
  // Is there water all the way from him to an eye in direction az, far metres off? Gives the height of the eye, or NaN.
  sees(f, e, h, az, far, t, n = 7) {
    const x = h[0] + far * Math.cos(az), z = h[2] + far * Math.sin(az), bed = Math.max(f.bottom(x, z), e.ground?.height ? e.ground.height(x, z) : -1e9) + PLUNGE.clear, top = this.top(f, x, h[1] - PLUNGE.low, z, t) - 0.45; if (!(top > bed)) return NaN; const y = clamp(h[1] - PLUNGE.low, bed, top);
    return this.wet(f, h, x, y, z, t, n) ? y : NaN;
  }
  // Water all the way from him to there? In LINE steps they are some 30 cm: the hollow of a wave comes in as a thin wedge, and its walls hide him long before it is wide.
  wet(f, h, x, y, z, t, n = LINE) { for (let i = n; i > 0; i--) { const k = i / n; if (k > 0.12 && f.water(h[0] + (x - h[0]) * k, h[1] + (y - h[1]) * k, h[2] + (z - h[2]) * k, t, this.w).air) return false; } return true; }
  // The best side of him. Light behind him counts, more so that he is not seen from the back; then a short way from where it is now.
  side(f, e, h, board, face, far, t) {
    const L = e.L.sun, sun = Math.atan2(L[2], L[0]), low = Math.hypot(L[0], L[2]), all = [];
    for (let i = 0; i < 24; i++) { const az = (this.first ? sun + Math.PI : this.az) + i * TAU / 24, off = Math.abs(wrap(az - face.az)), [a, b] = PLUNGE.front, cost = face.k * (off > b ? 1.5 * (off - b) : off < a ? 0.5 * (a - off) : 0) + low * 0.45 * (1 + Math.cos(az - sun)) + (this.first ? 0 : 0.5 * Math.abs(wrap(az - this.az))) + (Math.hypot(board[0] - h[0] - far * Math.cos(az), board[2] - h[2] - far * Math.sin(az)) < 1.3 ? 0.8 : 0); all.push([cost, az]); }
    for (const [, az] of all.sort((p, q) => p[0] - q[0])) if (Number.isFinite(this.sees(f, e, h, az, far, t, LINE))) return az; return NaN; // the best one first: most often it is asked for one line only
  }
  // The view from above, turned so that he lies in what the card leaves free. k: how far it has turned, 1 at once when it comes after the one under water.
  place(dt, cam, hips, r, e) {
    if (!r || r[2] - r[0] > 0.99 && r[3] - r[1] > 0.99) return cam; this.k += (1 - this.k) * ease(dt, 0.35); const o = this.up ||= { eye: [0, 0, 0], target: [0, 0, 0] }, at = this.at ||= [...hips], to = spotOf(r), d = [0, 0, 0]; Object.assign(o, { ...cam, eye: o.eye, target: o.target }); for (let i = 0; i < 3; i++) { at[i] += (hips[i] - at[i]) * ease(dt, 0.12); o.eye[i] = cam.eye[i]; d[i] = at[i] - cam.eye[i]; }
    const l = Math.hypot(...cam.target.map((v, i) => v - cam.eye[i])) || 1; aimAt(d, to[0], to[1], cam.fov, e.canvas ? e.canvas.width / Math.max(1, e.canvas.height) : 1, cam.roll || 0, this.g); for (let i = 0; i < 3; i++) o.target[i] = cam.eye[i] + mix((cam.target[i] - cam.eye[i]) / l, this.g[i], this.k) * l; return o;
  }
  // Thrown about by white water he may be in the air just when the view would go under with him, and be pulled down a moment later: then it comes after him, or one would look at nothing but foam from above.
  deep(dt, t, f, h) { const w = f.water(h[0], h[1], h[2], t, this.w), under = !w.air && w.depth > PLUNGE.deep; this.sunk = under ? (this.sunk || 0) + dt : 0; if (this.sunk > PLUNGE.after) { this.sunk = 0; this.due = true; } }
  // Is he still held down when its time is over? Then it stays with him, but not for ever.
  down(f, h, t, real) { if (!real || this.s > PLUNGE.longest) return false; const w = f.water(h[0], h[1], h[2], t, this.w); return !w.air && w.depth > PLUNGE.deep; }
  view(dt, t, cam, { field: f, engine: e, hit, over, hips, board, q = null, room, wait = false, real = false }) { this.real = real; // real: his body is worked out in the water, which holds him down by itself
    if (!over) { this.stop(); this.k = 0; this.at = null; /* where he lay after the last ride */ return cam; } if (wait) this.k = 0; const up = () => wait ? cam : this.place(dt, cam, hips, room, e);
    if (!this.on || f.open /* the open sea has no picture from below */ || e.cuts?.has('plunge')) { this.stop(); return up(); } if (hit) this.due = true; if (this.s < 0) this.deep(dt, t, f, hips); if (this.due && !wait && this.s < 0) { this.due = false; this.s = 0; this.first = true; } if (this.s < 0) return up(); this.s += dt; const s = this.s - PLUNGE.delay; if (s < 0) return up(); if (s > PLUNGE.secs && !this.down(f, hips, t, real)) { this.s = -1; return up(); }
    const h = this.h ||= [0, 0, 0], v = this.v, m = this.m, l = this.last, p = this.p, c = this.cam, first = this.first; h[0] = hips[0]; h[1] = hips[1] - (real ? 0 : this.held); h[2] = hips[2]; this.q = q;
    // The water throws him about; the eye goes with it, but not with each jerk: so he drifts in the picture.
    for (let i = 0; i < 3; i++) { if (first) { m[i] = l[i] = h[i]; v[i] = 0; } else if (dt > 0) { v[i] += ((h[i] - l[i]) / dt - v[i]) * ease(dt, s < 0.25 ? 0.05 : 0.3); l[i] = h[i]; m[i] += v[i] * dt + (h[i] - m[i]) * ease(dt, 0.5); } } const away = Math.hypot(h[0] - m[0], h[1] - m[1], h[2] - m[2]); if (away > PLUNGE.slack) for (let i = 0; i < 3; i++) m[i] += (h[i] - m[i]) * (1 - PLUNGE.slack / away);
    if (first) c.fov = cam.fov > 60 ? 78 : 70; const aspect = e.canvas ? e.canvas.width / Math.max(1, e.canvas.height) : 1, free = Math.min((room ? room[2] - room[0] : 1) * aspect, room ? room[3] - room[1] : 1) * Math.tan(c.fov * Math.PI / 360), far = clamp(PLUNGE.body / free, ...PLUNGE.far) - 0.3 * (1 - ss(0, 1.5, s));
    const Q = q || [0, 0, 0, 0], k = q ? 1 : 0, fx = k - 2 * (Q[1] * Q[1] + Q[2] * Q[2]) + 1.6 * (Q[0] * Q[1] - Q[2] * Q[3]), fz = 2 * (Q[0] * Q[2] - Q[1] * Q[3]) + 1.6 * (Q[1] * Q[2] + Q[0] * Q[3]), face = { az: Math.atan2(fz, fx), k: Math.min(1, Math.hypot(fx, fz)) }; // the way he faces, over the water; lying flat it is the way his head points
    if (this.top(f, h[0], h[1], h[2], t) - Math.max(f.bottom(h[0], h[2]), e.ground?.height ? e.ground.height(h[0], h[2]) : -1e9) < PLUNGE.least) { this.s = -1; return up(); }
    if (first) { const az = this.side(f, e, m, board, face, far, t); if (!Number.isFinite(az)) { this.s = -1; return up(); } this.az = this.goal = az; this.tick = 0; }
    else if ((this.tick += dt) > 0.25) { this.tick = 0; const az = this.side(f, e, m, board, face, far, t); if (Number.isFinite(az)) this.goal = az; }
    let d = far, y = this.sees(f, e, m, this.az, d, t); while (!Number.isFinite(y) && d > 2.6) y = this.sees(f, e, m, this.az, d -= 0.3, t);
    if (!Number.isFinite(y) && (this.lost += dt) > 0.05) { // a hollow of the wave has come between: a cut to a side where there is water all the way, or up to the view from above
      const az = this.side(f, e, m, board, face, far, t); if (!Number.isFinite(az)) { this.s = -1; return up(); } this.az = this.goal = az; this.rate = 0; this.d = d = far; y = this.sees(f, e, m, az, d, t); this.y = y - m[1]; } if (Number.isFinite(y)) this.lost = 0; else { y = m[1] + this.y; d = this.d; }
    this.rate = first ? 0 : this.rate + (clamp(wrap(this.goal - this.az) * 1.2, -0.35, 0.35) - this.rate) * ease(dt, 0.3); this.az += this.rate * dt; // slowly round him
    this.d = first ? d : this.d + (d - this.d) * ease(dt, d < this.d ? 0.08 : 0.6); this.y = first ? y - m[1] : this.y + (y - m[1] - this.y) * ease(dt, 0.3); p[0] = m[0] + this.d * Math.cos(this.az); p[1] = m[1] + this.y; p[2] = m[2] + this.d * Math.sin(this.az); this.w.brief = false; p[1] = Math.min(p[1], this.top(f, p[0], p[1], p[2], t) - 0.3); this.w.brief = true; const rough = this.w.turbulence || 0; // here how rough the water is counts too; kept, for the looks below ask with brief, which makes it 0
    // The eye glides, so it is not quite where it was asked for: when the hollow is between them all the same, a cut as above. Looked at in every third picture
    this.nth = (this.nth + 1) % 3; if (this.nth) this.dry += this.dry && dt; else if (this.wet(f, h, p[0], p[1], p[2], t)) this.dry = 0; else if ((this.dry += dt) > 0.04) { this.dry = 0; const az = this.side(f, e, h, board, face, far, t), y1 = Number.isFinite(az) ? this.sees(f, e, h, az, far, t) : NaN; if (!Number.isFinite(y1)) { this.s = -1; return up(); } this.az = this.goal = az; this.rate = 0; this.d = far; for (let i = 0; i < 3; i++) m[i] = h[i]; this.y = y1 - h[1]; p[0] = h[0] + far * Math.cos(az); p[1] = y1; p[2] = h[2] + far * Math.sin(az); }
    const stir = Math.min(1, rough / 3) * (1 - 0.5 * ss(0.5, 1.5, s)); c.roll = this.calm ? 0 : 0.3 * Math.exp(-1.6 * s) * Math.sin(2.4 * s + 0.5) + 0.03 * stir * Math.sin(5.1 * s) + 0.03 * Math.sin(1.7 * s);
    const to = spotOf(room); for (let i = 0; i < 2; i++) this.spot[i] = first ? to[i] : this.spot[i] + (to[i] - this.spot[i]) * ease(dt, 0.25); for (let i = 0; i < 3; i++) this.g[i] = m[i] - p[i]; aimAt(this.g, this.spot[0], this.spot[1], c.fov, aspect, c.roll, this.g); for (let i = 0; i < 3; i++) { c.eye[i] = p[i]; c.target[i] = p[i] + this.g[i] * 4; }
    if (!this.calm) { c.target[0] += 0.05 * stir * Math.sin(6.3 * s); c.target[1] += 0.05 * stir * Math.sin(7.9 * s + 1); } this.first = false; this.k = 1; this.at = null; return c;
  }
}
