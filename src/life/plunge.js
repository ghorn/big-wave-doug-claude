// After a fall the view goes under with him: down through the churned water toward the reef, then it turns and looks up at him and his board on its leash against the light, and comes up again. Pictures only: the ride and the ocean do not know of it.
//   const plunge = new Plunge();   each frame, after the camera: cam = plunge.view(dt, t, cam, { field, engine, hit: gear.hit, over, hips: gear.to.hips, board: pose.board.p })
// It gives back the camera it was given whenever it has nothing to show: too little water, switched off, or done.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, f) => a + (b - a) * f;
export const PLUNGE = { delay: 0.12, secs: 3.1, deep: 3.7, least: 1.7, clear: 0.55, sink: 0.75 }; // s after he hits the water that the view goes under; how long it stays; how deep it goes at most, m; least water for it, m; how near it comes to the bottom, m
// The camera's direction that shows a point, seen in direction d, at (nx, ny) of the picture, -1 to 1 each way. fov: degrees, up and down; roll as lookAt() in src/math.js takes it.
export function aimAt(d, nx, ny, fov, aspect, roll = 0, out = [0, 0, 0]) {
  const k = Math.tan(fov * Math.PI / 360), a = nx * k * aspect, b = ny * k, c = Math.cos(roll), s = Math.sin(roll), x = a * c - b * s, y = a * s + b * c, l = Math.hypot(...d) || 1;
  const pitch = clamp(Math.asin(clamp(d[1] / l * Math.hypot(x, y, 1) / Math.hypot(1, y), -1, 1)) - Math.atan(y), -1.45, 1.45), az = Math.atan2(d[2], d[0]) - Math.atan2(x, Math.cos(pitch) - y * Math.sin(pitch)); out[0] = Math.cos(pitch) * Math.cos(az); out[1] = Math.sin(pitch); out[2] = Math.cos(pitch) * Math.sin(az); return out;
}
// Where he is to be in the picture from FOUND seconds under water on: above the card, which comes from below; held sideways, right of the middle.
export const SPOT = { found: 0.6, tall: [0, 0.42], wide: [0.36, 0.1] };
export class Plunge {
  constructor() { this.on = true; this.s = -1; this.p = [0, 0, 0]; this.look = [0, 0, 0]; this.w = { brief: true }; this.cam = { eye: [0, 0, 0], target: [0, 0, 0], fov: 74, roll: 0, near: 0.08 }; this.calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; }
  get under() { return this.s >= PLUNGE.delay; }
  get stir() { return this.s < 0 ? 0 : 1 - ss(0.7, 2.4, this.s); } // the air he took down with him
  get held() { if (this.real) return 0; const s = this.s - PLUNGE.delay; return s < 0 ? 0 : PLUNGE.sink * ss(0, 0.6, s) * (1 - ss(PLUNGE.secs - 1, PLUNGE.secs - 0.1, s)); } // how far the water holds him down meanwhile, to look at
  stop() { this.s = -1; this.due = false; } // wait: not yet, the word is still up
  top(f, x, y, z, t) { const w = f.water(x, y, z, t, this.w); return y + (Number.isFinite(w.depth) ? w.depth : -y); } // height of the water over (x, y, z), or under it if that is in the air
  view(dt, t, cam, { field: f, engine: e, hit, over, hips, board, wait = false, real = false }) { this.real = real; // real: his body is worked out in the water, which holds him down by itself
   
    if (!over || !this.on || f.open /* the open sea has no picture from below */ || e.cuts?.has('plunge')) { this.stop(); return cam; } if (hit) this.due = true; if (this.due && !wait && this.s < 0) { this.due = false; this.s = 0; this.first = true; } if (this.s < 0) return cam; this.s += dt; const s = this.s - PLUNGE.delay; if (s < 0) return cam; if (s > PLUNGE.secs) { this.s = -1; return cam; }
    // It stands on the side away from the sun, so that he and the board are seen against the light.
    const L = e.L.sun, h = Math.hypot(L[0], L[2]) || 1, down = ss(0, 1.15, s), rise = ss(PLUNGE.secs - 0.75, PLUNGE.secs, s), back = 1.1 + 0.9 * down, p = this.p; // tied to him, so that the water carries the eye along as it carries him
    p[0] = hips[0] - L[0] / h * back; p[2] = hips[2] - L[2] / h * back; const bed = Math.max(f.bottom(p[0], p[2]), e.ground?.height ? e.ground.height(p[0], p[2]) : -1e9) + PLUNGE.clear, top = this.top(f, p[0], this.first ? hips[1] - 0.6 : p[1], p[2], t);
    if (top - bed < PLUNGE.least - PLUNGE.clear) { this.s = -1; return cam; } this.shallow = this.first ? 1 - ss(5, 11, top - bed) : this.shallow; const y = Math.max(bed, top - mix(0.55, PLUNGE.deep, down * (1 - 0.72 * rise))); const rel = y - hips[1]; this.rel = this.first ? rel : this.rel + (rel - this.rel) * (1 - Math.exp(-dt / 0.12)); p[1] = hips[1] + this.rel; p[1] = Math.min(Math.max(p[1], bed), top - 0.3);
    // First at the bottom coming near, or into the bubbles where it is too far down to be seen, then up at him and the board.
    const near = 1 - ss(3, 6, Math.hypot(board[0] - hips[0], board[1] - hips[1], board[2] - hips[2])), up = ss(mix(0.25, 0.75, this.shallow), mix(1.15, 1.7, this.shallow), s), c = this.cam, a = [0, 1, 2].map(i => (mix(hips[i] - (i === 1 && !real ? this.held : 0), board[i], 0.22 * near)) - p[i]), l = Math.hypot(...a) || 1, fall = [L[0] / h * 0.75, mix(-0.12, -0.62, this.shallow), L[2] / h * 0.75], q = this.first ? 1 : 1 - Math.exp(-dt / 0.16); for (let i = 0; i < 3; i++) { const v = mix(fall[i], a[i] / l, up); this.look[i] += (v - this.look[i]) * q; c.eye[i] = p[i]; }
    c.fov = cam.fov > 60 ? 78 : 70; const aspect = e.canvas ? e.canvas.width / Math.max(1, e.canvas.height) : 1, stir = Math.min(1, (this.w.turbulence || 0) / 3) * (1 - 0.5 * up); c.roll = this.calm ? 0 : 0.75 * Math.exp(-1.3 * s) * Math.sin(2.4 * s + 0.5) + 0.05 * stir * Math.sin(5.1 * s) + 0.03 * Math.sin(1.7 * s);
    const found = ss(0.2, SPOT.found, s); if (found > 0) { const [nx, ny] = aspect > 1 ? SPOT.wide : SPOT.tall, g = aimAt([hips[0] - p[0], hips[1] - (real ? 0 : this.held) - p[1], hips[2] - p[2]], nx, ny, c.fov, aspect, c.roll, this.g ||= [0, 0, 0]); for (let i = 0; i < 3; i++) this.look[i] = mix(this.look[i], g[i], found); }
    const m = Math.hypot(...this.look) || 1; for (let i = 0; i < 3; i++) c.target[i] = p[i] + this.look[i] / m * 4; if (!this.calm) { c.target[0] += 0.10 * stir * Math.sin(6.3 * s); c.target[1] += 0.10 * stir * Math.sin(7.9 * s + 1); }
    if (Math.abs(this.look[0]) + Math.abs(this.look[2]) < 0.02) c.target[0] += 0.05; this.first = false; return c;
  }
}
