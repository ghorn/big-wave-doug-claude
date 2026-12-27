import { LM } from '../src/layout.js';
// Where to ask: near crests, inside the thrown lip and tube, exactly on and beside strip joints, and anywhere at all. A quarter of the times are negative.
export function queries(f, n, seed) {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, out = [], P = f.s.period;
  while (out.length < n) {
    const u = r(), i = Math.floor((r() - 0.25) * 80), w = f.wave(i); let kind = 'far', t = (r() - 0.25) * 1200, z = (r() - 0.5) * 2.6 * f.def.reach, x = (r() - 0.5) * 120 * f.L;
    if (u < 0.3) { kind = 'crest'; x = f.crestX(f.wave(Math.floor(t / P) - Math.floor(r() * 4)), z, t) + (r() - 0.4) * 5 * f.L; }
    else if (u < 0.65) { kind = 'tube'; t = w.T + r() * 8; z = f.peelZ(w, t, r() * 2.6); const j = f.joints(w, z, t), a = f.point(w, j, LM.tip, z, t).x, b = f.point(w, j, LM.cave, z, t).x; x = a + (b - a) * (r() * 1.6 - 0.3); }
    else if (u < 0.82) { kind = 'edge'; const j = f.joints(f.wave(Math.floor(t / P) - f.before - 1 + Math.floor(r() * 9)), z, t); x = (r() < 0.5 ? j.rear : j.front) + [0, 0, 1e-9, -1e-9, 0.01, -0.01][Math.floor(r() * 6)]; }
    out.push([x, (r() - 0.3) * f.L * 0.8, z, t, kind]);
  }
  return out;
}
