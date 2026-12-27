// What the rider sees of the wave he is on: where its crest is and how it moves against him. It only reads heights. Waves run toward +x, as everywhere in the ride.
import { clamp } from './math.js';
const EVERY = 48, N = 20, WIDE = 0.8; // sub-steps between two looks (0.1 s); points in a look; how far to each side of the place where he last saw the crest, in sizes of the wave
// k.sight: ahead, how far he is in front of the crest, and gain, how fast that grows, in sizes of the wave and in sqrt(g size); steep: the steepest fall of the front over a quarter of that size; on: there is a wave to speak of. ocean.height(x, z, t): the highest water there; ocean.size: metres from which the breaks are scaled, a breaking face is about half of it.
const Y = new Float64Array(N);
export function look(k, t) {
  const o = k.ocean, S = k.sight ??= { on: false, ahead: 0, gain: 0, seen: false }; if (!o.height) return S; if (k.n % EVERY && S.seen) return S; const size = o.size || 10, at = S.seen ? S.ahead * size : 0, d = 2 * WIDE * size / (N - 1), x0 = k.X[0] - at - WIDE * size; let hi = -Infinity, lo = Infinity, x = x0, a = 0, b = 0, was = 0, i0 = 0;
  for (let i = 0; i < N; i++) { const y = o.height(x0 + i * d, k.X[2], t); if (y > hi) { hi = y; i0 = i; a = was; b = NaN; } else if (i === i0 + 1) b = y; lo = Math.min(lo, y); was = Y[i] = y; }
  let fall = 0; for (let i = i0; i + 3 < N; i++) fall = Math.max(fall, (Y[i] - Y[i + 3]) / (3 * d)); S.steep = S.seen ? S.steep + (fall - S.steep) * 0.3 : fall;
  x = x0 + i0 * d; if (i0 > 0 && i0 < N - 1) { const c = a - 2 * hi + b; if (c < 0) x += clamp(0.5 * (a - b) / c, -0.5, 0.5) * d; } // between the points, by a parabola
  const ahead = (k.X[0] - x) / size, jump = S.seen ? clamp((ahead - S.ahead) / (EVERY * k.h) * Math.sqrt(size / 9.81), -1, 1) : 0; S.gain += (jump - S.gain) * (S.seen ? 0.3 : 0); S.ahead = ahead; S.seen = true; S.on = hi - lo > 0.12 * size; return S;
}
