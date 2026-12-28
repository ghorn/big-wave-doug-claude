// The clouds as a picture, so that a frame only looks them up. Drawn whole when the place or the hour changes; after that they drift by shifting where the frame looks, and now and then a fresh picture is made behind the scenes, a few rows a frame, because their light changes as they pass the sun.
const SIZE = { ultra: 1536, high: 1536, medium: 1024, low: 768 }, RATE = 0.0027, STALE = 0.10, FAR = 0.45, PARTS = 48, FADE = 90; // px; layer units a second; shift at which a new one is begun, and at which it is no use any more; frames to make one, and to fade it in
export class SkyMap {
  constructor(e) { this.e = e; this.at = 0; this.t = NaN; this.now = this.next = null; this.part = -1; this.old = 0; this.dirty = true; }
  make(n) { const gl = this.e.gl, r = this.e.target(n, n, false); gl.bindTexture(gl.TEXTURE_2D, r.t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { ...r, at: 0 }; }
  drop(r) { if (r) { this.e.gl.deleteTexture(r.t); this.e.gl.deleteFramebuffer(r.f); } }
  draw(r, from, to) { const e = this.e, gl = e.gl, P = e.programs.clouds; gl.useProgram(P.p); e.sky(P.u, 0, true); gl.uniform1f(P.u.uDrift, r.at); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, from, r.w, to - from); e.pass(P, r); gl.disable(gl.SCISSOR_TEST); }
  // Before the frame is drawn. Its own clock: a jump in the game's time must not throw the clouds about.
  step(t) {
    const n = SIZE[this.e.q.name] || SIZE.medium, dt = t - this.t; this.t = t; if (dt > 0) this.at += Math.min(dt, 0.1) * RATE;
    if (this.now?.w !== n) { this.drop(this.now); this.drop(this.next); this.now = this.make(n); this.next = this.make(n); /* both at once: the second is wanted in the middle of a ride */ this.dirty = true; }
    if (this.dirty || this.at - this.now.at > FAR) { this.now.at = this.next.at = this.at; this.draw(this.now, 0, n); this.dirty = false; this.part = -1; this.old = 0; return; }
    if (this.old > 0) { this.old = Math.max(0, this.old - 1 / FADE); return; }
    if (this.part < 0) { if (this.at - this.now.at < STALE) return; this.next.at = this.at; this.part = 0; }
    this.draw(this.next, Math.floor(this.part * n / PARTS), Math.floor((this.part + 1) * n / PARTS)); if (++this.part >= PARTS) { [this.now, this.next] = [this.next, this.now]; this.part = -1; this.old = 1; }
  }
  use(u) { const gl = this.e.gl; gl.uniform3f(u.uShift, this.at - this.now.at, this.next ? this.at - this.next.at : 0, this.old); }
}

// How much cloud stands before the sun, 0 to 1: cloudLayer() of src/clouds.glsl.js in the direction of the sun, for the sun's sparks on the water. About twenty reads of the noise a frame, a few millionths of a second.
const mix = (a, b, f) => a + (b - a) * f, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, fract = x => x - Math.floor(x);
const h21 = (x, y) => { let a = fract(x * 0.1031), b = fract(y * 0.1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fract((a + b) * c); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(h21(i, j), h21(i + 1, j), u), mix(h21(i, j + 1), h21(i + 1, j + 1), u), v); };
export function veiled(sun, cloud, drift) {
  const [X, Y, Z] = sun; if (Y < 0.012) return 0; const closed = ss(0.5, 0.72, cloud), q = 0.6 * Y + 0.12, x = X / q + drift, y = Z / q;
  const a = 0.95 * x, b = 0.95 * y + 3; let h = 0.94 * a - 0.34 * b, i = 0.34 * a + 0.94 * b; const n1 = vn(h * 0.8 + 7, i * 0.8 + 7), n2 = vn(h * 1.9 + 2, i * 1.9 + 2); h += 0.5 * n1; i += 0.42 * n2;
  const thin = ss(0.36, 1, (vn(h * 1.6, i * 3.6) * 0.5 + vn(h * 4.6, i * 10) * 0.3 + vn(h * 11, i * 27) * 0.2) * (0.5 + 0.8 * n1)) * 0.42 * ss(0.05, 0.3, Y) * (1 - closed);
  const px = 1.5 * x, py = 1.5 * y; let u = px, v = py, n = 0.62 * vn(u, v), g = 0.24, t; for (let k = 0; k < 2; k++, g *= 0.5) { t = 1.7 * u - 1.1 * v; v = 1.1 * u + 1.7 * v; u = t; const p = 2 * vn(u * 0.9, v * 0.9) - 1; n += g * (1 - p * p); }
  let f = 0; u = 5 * px; v = 5 * py; g = 0.17; for (let k = 0; k < 4; k++, g *= 0.62) { f += g * (vn(u, v) - 0.5); t = 1.7 * u - 1.1 * v + 3.1; v = 1.1 * u + 1.7 * v + 3.1; u = t; }
  const w = vn(px * 0.23 + 4, py * 0.23 + 4), edge = 0.85 - mix(0.62, 1.02, closed) * cloud - 0.3 * (w - 0.5) * (1 - closed), k = ss(edge - 0.05, edge + mix(0.2, 0.5, closed), n + 0.03 + f) * ss(0.012, 0.1, Y) * 0.95 * (1 - Math.exp(-13 * Y) * 0.72 * (1 - 0.4 * closed));
  return 1 - (1 - 0.65 * thin) * (1 - k);
}
