// The plain brute-force query that src/field.js must reproduce: walk the waves in order, then build all 200 surface points.
// Kept for tests and the benchmark only. Clock, swell, chop, fade, the slant of the crest line, the strength of the bumps and what ripples add to a hit are shared, because the query does not change them.
import { lack, pace } from '../src/pace.js'; import { WaveField, CH, G, smooth, rowOf2 } from '../src/field.js'; import { COLS, WIDTH, META, LM } from '../src/layout.js'; import { atlas } from './helpers.mjs'; import { span, gains, shelf, lower, boil } from '../src/rough.js';
const mix = (a, b, f) => a + (b - a) * f;
export const reference = (k, s) => new ReferenceField(atlas, k, s);
export class ReferenceField extends WaveField {
  fetch(col, row, w, c) { // one channel, blended in time and between the two sections
    const D = this.atlas.data, S = this.atlas.stride, r0 = Math.floor(row), f = row - r0, a = (r0 * WIDTH + col) * CH + c, b = a + WIDTH * CH, A = this.ia * S, B = this.ib * S;
    return mix(mix(D[A + a], D[A + b], f), mix(D[B + a], D[B + b], f), w.m);
  }
  crestX(w, z, t, o = {}) { this.clock(w, z, t, o); o.row = rowOf2(o.te, w.td); o.crest = o.xr + o.shift + w.L * this.fetch(META, o.row, w, 0); this.settle(o, z); return o.crest; }
  joints(w, z, t, o = {}) { // strip limits shared with the neighbouring waves
    this.crestX(w, z, t, o); const c = o.crest; o.prev = this.crestX(this.wave(w.i - 1), z, t, {}); o.next = this.crestX(this.wave(w.i + 1), z, t, {});
    o.front = 0.5 * (c + o.prev); o.rear = 0.5 * (c + o.next); return o;
  }
  // Surface point for column col (0..COLS-1) of wave w, without bumps. j is from joints().
  bare(w, j, col, z, t, o = {}) {
    const g = (col - LM.tip) / 7, rag = 0.035 * Math.exp(-g * g) * (Math.sin(z * 0.83 / Math.sqrt(w.L / 10) + w.seed * 5) + 0.6 * Math.sin(z * 1.9 / Math.sqrt(w.L / 10) + w.seed * 9)) * smooth(-0.2, 0.5, j.te) * (1 - smooth(w.td, w.td + 0.6, j.te));
    const row = rowOf2(j.te + rag, w.td), L = w.L, base = j.xr + j.shift, sp = Math.sqrt(G * L);
    const xm = this.fetch(META, j.row, w, 0);
    let x = base + L * (xm + this.fetch(col, row, w, 0)), y = L * j.amp * this.fetch(col, row, w, 1);
    if (col < 30) x = Math.max(x, j.rear); else if (col > LM.cave) x = Math.min(x, j.front);
    const E = 0.9 * L, r = smooth(0, E, x - j.rear), q = smooth(0, E, j.front - x), taper = r * q, slope = d => d > 0 && d < E ? 6 * d * (E - d) / E ** 3 : 0, lift = y * (slope(x - j.rear) * q - r * slope(j.front - x)); y *= taper;
    o.D = L * this.fetch(col, row, w, 4); o.label = x + o.D; o.x = x; o.y = y; o.row = row; o.k = taper * j.push;
    o.u = sp * o.k * this.fetch(col, row, w, 2); o.v = sp * taper * j.push * (j.life > 0 ? j.amp / j.life : 1) * this.fetch(col, row, w, 3) + lift * (o.u - this.C); o.col = col; return o;
  }
  // The water of a section that does not run at its own pace, see src/pace.js. This file checks the search for the surface; tests/broken.test.mjs checks that law.
  held(w, j, col, z, t, p, tx, ty) { const m = pace(this, w, j, z, t); if (!m) return p; const E = 0.9 * w.L, n = Math.sqrt(G * w.L) * smooth(0, E, p.bx - j.rear) * smooth(0, E, j.front - p.bx) * lack(this, w, j, m, p.row, col, tx, ty, this.fetch(col, p.row, w, 2), this.fetch(col, p.row, w, 1)); p.u -= n * ty; p.v += n * tx; return p; }
  point(w, j, col, z, t, o = {}) { // with chop and steps: moved along the normal through its two neighbours
    const p = this.bare(w, j, col, z, t, o), a = this.bare(w, j, Math.max(0, col - span(col)), z, t), b = this.bare(w, j, Math.min(COLS - 1, col + span(col)), z, t), l = Math.hypot(b.x - a.x, b.y - a.y), f = this.fade(j, p.x), ok = smooth(0.02, 0.12, l) * smooth(0.015, 0.1, f), tx = ok ? mix(1, (b.x - a.x) / l, ok) : 1, ty = ok ? ok * (b.y - a.y) / l : 0, q = ok ? mix(1, Math.min(4.5, Math.max(0.25, Math.abs(b.label - a.label) / l)), ok) : 1; p.bx = p.x; this.held(w, j, col, z, t, p, tx, ty); if (!this.R.on) return p;
    const k = gains(this.R, p.x, z, col, j.te, w.td, q, tx, f, {}), h = k.g * mix(this.chop(p.x, z, t), this.chop(p.label, z, t), f) + k.k * ((w.shelf ? lower(k.q, tx, ty, f) * shelf(w.shelf, p.label, z, j.te, w.td, 0) : 0) + boil(this.R, p.x, z, t));
    p.y += h * tx; if (col > 0 && col < COLS - 1) p.x -= h * ty * f; return p;
  }
  owner(x, z, t) { // which wave strip covers x
    const n = Math.floor(t / this.s.period); let best = null;
    for (let i = n - this.before - 1; i <= n + 90; i++) { const w = this.wave(i), j = this.joints(w, z, t); if (x <= j.front && x >= j.rear) return { w, j }; if (!best || x < j.rear) best = { w, j }; if (x > j.front) break; }
    return best;
  }
  // Every water surface at (x, z), top first. One layer on open water; three where the lip overhangs.
  layers(x, z, t) {
    const { w, j } = this.owner(x, z, t), out = [], a = {}, b = {}; this.point(w, j, 0, z, t, a);
    if (x < a.x) return [this.flat(x, z, t, a.D, {}, this.fade(j, x))];
    let p = a, q = b; const slice = this.slice(w, j, z, t, this.ragged(w, j, z)); this.slant(w, z, t); // u is the part along x of water that moves across the crest line
    for (let c = 1; c < COLS; c++) {
      this.point(w, j, c, z, t, q);
      if ((p.x <= x) !== (q.x <= x)) {
        const f = (x - p.x) / (q.x - p.x), h = { y: mix(p.y, q.y, f), u: 0, v: mix(p.v, q.v, f), w: 0, col: c - 1 + f, tau: j.te, td: w.td, wave: w.i, up: q.x > p.x }; this.extras(w, p, q, f, mix(p.u, q.u, f), h);
        this.bumpy(slice, c - 1); this.bumpy(slice, c); this.feel(slice, c, f, x, h); out.push(h);
      }
      const s = p; p = q; q = s;
    }
    if (!out.length) return [this.flat(x, z, t, 0)];
    return out.sort((m, n) => n.y - m.y);
  }
  // Surface seen from height y: the sheet directly under a body, plus any roof above it.
  contact(x, y, z, t, slack = 0.5) {
    const L = this.layers(x, z, t); let under = null, roof = null;
    for (const l of L) if (!l.up && l.y > y) roof = l; // the lowest roof; a body under it can never stand on the sheet above
    for (const l of L) if (l.up && l.y <= y + slack && (!roof || l.y < roof.y)) { under = l; break; }
    return { surface: under || L[L.length - 1], roof, layers: L, inside: !!roof };
  }
}
