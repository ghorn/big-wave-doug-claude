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
