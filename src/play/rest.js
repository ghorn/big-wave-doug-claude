// The view when the ride is over: low over the water, a few metres from him, on the side from which he is seen and a wave stands or runs on behind him, the horizon over all of it, and he in the part of the picture that no card covers.
//   const V = new Rest(camera); c = V.look(dt, t, s, aspect, fresh)     s as for PlayCamera.update, and room: the free part of the picture, [left, top, right, bottom] from 0 to 1, or null
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, f) => a + (b - a) * f, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// far: m from him on a wide and on an upright screen; up: rad over him, so that the horizon stands so far above him; most: rad, no steeper than this to see him over the water; lens: deg; dry: m over the water, now and in the next second; ways: directions it asks about, one in each picture; ahead: s from now at which it asks; high: what it costs to have to look down from the water there, for each part of the way off; back: what the back of a wave is worth against its face; better: by so much before it goes elsewhere; pace: rad/s round him; over: upright, share of the height where the small buttons begin; lag: m that he may rise, fall, come nearer or go off before the view looks after him at once
export const REST = { far: [11, 14], up: 0.1, most: 0.6, lens: [54, 68], dry: 0.8, ways: 16, ahead: [0, 1.2, 2.6, 4.2], high: 2, back: 0.7, better: 0.25, pace: 0.9, over: 0.42, lag: 0.4 };
const ALL = [0, 0, 1, 1], SOON = [0, 0.4, 0.8, 1.2];
export class Rest {
  constructor(cam) { this.cam = cam; this.at = new Float64Array(8); this.go = new Float64Array(8); this.worth = new Float64Array(REST.ways); this.a = [0, 0, 0]; this.v = [0, 0]; this.k = 0; this.q = this.aim = 0; }
  glide(i, to, dt, T, fresh, fast = 1e9) { const A = this.at, G = this.go; if (fresh) { G[i] = 0; return A[i] = to; } if (!(dt > 0)) return A[i]; const w = 2 / T, d = A[i] - to, e = Math.exp(-w * dt), q = G[i] + w * d; let a = to + (d + q * dt) * e, g = (G[i] - w * q * dt) * e; if (Math.abs(g) > fast) { g = clamp(g, -fast, fast); a = clamp(a, A[i] - fast * dt, A[i] + fast * dt); } A[i] = a; G[i] = g; return a; }
  // What direction i shows in the next seconds: is he seen, how high does water stand behind him against the sky, does it break there
  ask(i, t, far, s) {
    const C = this.cam, a = this.a, v = this.v, q = i / REST.ways * 2 * Math.PI, X = Math.cos(q), Z = Math.sin(q); let sum = 0; for (const u of REST.ahead) {
      const T = t + u, w = Math.min(u, 1.5), mx = a[0] + v[0] * w, mz = a[2] + v[1] * w, my = Math.max(C.top(mx, mz, T), a[1] - 0.3) + 0.3, ex = mx + X * far, ez = mz + Z * far, y = Math.max(my + far * REST.up, C.top(ex, ez, T) + REST.dry); let hid = C.field.bottom(ex, ez) > y - 1 ? 1 : 0;
      for (let k = 1; k < 7; k++) { const f = k / 7; hid = Math.max(hid, clamp((C.top(ex - X * far * f, ez - Z * far * f, T) - mix(y, my, f)) / 0.6 + 0.3, 0, 1)); }
      let wall = 0; for (const [d, g] of [[9, 0], [18, 0.25], [18, -0.25], [32, 0], [32, 0.3], [32, -0.3], [52, 0.15], [52, -0.15]]) { const c = Math.cos(g), n = Math.sin(g), dx = -(X * c - Z * n), dz = -(Z * c + X * n), h = C.top(mx + dx * d, mz + dz * d, T); wall = Math.max(wall, (h - y + 1.5) / (d + far)); }
      let white = 0; if (s.lip === s.lip && Math.abs(s.lip) < 60) { const lx = (s.lipX || 0) + s.crest * u - v[0] * w, lz = -s.dir * s.lip + 0.8 * s.crest * s.dir * u, l = Math.hypot(lx, lz), on = -(X * lx + Z * lz) / Math.max(1, l); white = l > 4 ? clamp((on - 0.75) / 0.2, 0, 1) * clamp(1.4 - l / 70, 0, 1) : 0; }
      sum += (clamp(wall / 0.22, 0, 1.4) * mix(REST.back, 1, clamp(0.5 + X, 0, 1)) + 0.7 * white - 3 * hid) * (1.3 - 0.2 * u) - REST.high * clamp((y - my) / far - REST.up, 0, 1); }
    return sum / REST.ahead.length;
  }
  look(dt, t, s, aspect, fresh) {
    const K = REST, C = this.cam, c = C.cam, e = c.eye, T = c.target, p = s.at || s.pose.rider.com, a = this.a, v = this.v, tall = clamp((1.15 - aspect) / 0.65, 0, 1), far = mix(...K.far, tall), n = K.ways, step = 2 * Math.PI / n;
    for (let i = 0; i < 3; i++) a[i] = this.glide(i, p[i], dt, i === 1 ? 0.5 : 0.35, fresh); v[0] = this.go[0]; v[1] = this.go[2];
    if (fresh) { this.q = this.aim = Math.atan2(e[2] - p[2], e[0] - p[0]); this.k = Math.round(this.q / step); this.round = 0; this.worth.fill(-9); this.pace = 0; }
    // One direction in each picture, those nearest to where it is first
    if (dt > 0) { const r = this.round++, j = ((this.k + (r % n & 1 ? 1 : -1) * Math.ceil(r % n / 2)) % n + n) % n; this.worth[j] = this.ask(j, t, far, s); if (r % n === n - 1) { const now = Math.round(this.aim / step); let best = -1e9, to = 0; for (let i = 0; i < n; i++) { const d = Math.abs(wrap(i * step - this.q)), w = this.worth[i] - 0.18 * d + ((i - now) % n ? 0 : K.better); if (w > best) { best = w; to = i; } } this.aim = to * step; this.k = Math.round(this.q / step); } }
    const w = wrap(this.aim - this.q); this.pace += (clamp(w / 0.9, -K.pace, K.pace) - this.pace) * (1 - Math.exp(-dt / 0.35)); this.q += this.pace * dt; const x = a[0] + Math.cos(this.q) * far, z = a[2] + Math.sin(this.q) * far;
    // Low, but over the water that comes in the next second, and as high as it takes to see him over what lies between
    let wet = C.field.bottom(x, z); for (const u of SOON) wet = Math.max(wet, C.top(x + v[0] * u, z + v[1] * u, t + u)); let y = Math.max(a[1] + far * K.up, wet + K.dry); const head = p[1] + 0.3; let need = 0; for (let k = 2; k < 11; k++) { const f = k / 12; need = Math.max(need, (C.top(x + (p[0] - x) * f, z + (p[2] - z) * f, t) + 0.15 - f * head) / (1 - f)); } if (need < a[1] + far * Math.tan(K.most)) y = Math.max(y, need);
    y = this.glide(3, y, dt, y > this.at[3] ? 0.7 : 1, fresh, 9); y = Math.max(y, C.top(x, z, t) + 0.6); this.at[3] = y;
    // He where the picture is free, a little under its middle; the rest of it is for the wave and the sky
    const R = s.room || ALL, low = aspect < 0.8 && R[3] < 1 ? Math.max(R[1] + 0.22, Math.min(R[3], K.over)) : R[3], vh = Math.tan(mix(...K.lens, tall) * Math.PI / 360), my = this.glide(4, 1 - R[1] - low - 0.7 * (low - R[1]), dt, 0.9, fresh), mx = this.glide(5, R[0] + R[2] - 1, dt, 0.9, fresh);
    const yaw = Math.atan2(a[2] - z, a[0] - x) - Math.atan(mx * vh * aspect), by = p[1] - a[1], on = Math.hypot(p[0] - x, p[2] - z) - far, pitch = Math.atan2(a[1] + by - clamp(by, -K.lag, K.lag) - y, far + on - clamp(on, -K.lag, K.lag)) - Math.atan(my * vh); e[0] = x; e[1] = y; e[2] = z; const D = far; T[0] = x + D * Math.cos(yaw); T[1] = y + D * Math.tan(pitch); T[2] = z + D * Math.sin(yaw); c.fov = mix(...K.lens, tall); c.roll = 0; c.near = 0.12; return c;
  }
}
