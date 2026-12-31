// What the rider sees of the wave he is on: where its crest is and how it moves against him. It only reads heights. Waves run toward +x, as everywhere in the ride.
import { clamp } from './math.js';
import type { Ride } from './index.js';
// What he sees of the wave; steep: from the first look on; crest: the top is within the look, not at an end of it
export interface Sight { on: boolean; ahead: number; gain: number; band: number; seen: boolean; steep: number; crest: boolean }
const EVERY = 48, N = 20, WIDE = 0.8; // sub-steps between two looks (0.1 s); points in a look; how far to each side of the place where he last saw the crest, in sizes of the wave
// k.sight: ahead, how far he is in front of the crest, and gain, how fast that grows, in sizes of the wave and in sqrt(g size); steep: the steepest fall of the front over a quarter of that size; band: how far in front of the crest that steep water lies; on: there is a wave to speak of. ocean.height(x, z, t): the highest water there; ocean.size: metres from which the breaks are scaled, a breaking face is about half of it.
const Y = new Float64Array(N);
const SEES = 0.12, KEEP = 0.06; // how high the water before him must stand, in sizes of the wave, for him to take it for a wave, and how low it must fall until he no longer does. One limit for both made his steering go on and off several times a second on waves that stand near it, as on many at Mavericks and Teahupo'o [A]
export function look(k: Ride, t: number): Sight {
  const o = k.ocean, S = k.sight ??= { on: false, ahead: 0, gain: 0, band: 0, seen: false } as Sight; if (!o.height) return S; if (k.n % EVERY && S.seen) return S; const size = o.size || 10, at = S.seen ? S.ahead * size : 0, d = 2 * WIDE * size / (N - 1), x0 = k.X[0] - at - WIDE * size; let hi = -Infinity, lo = Infinity, x = x0, a = 0, b = 0, was = 0, i0 = 0;
  for (let i = 0; i < N; i++) { const y = o.height(x0 + i * d, k.X[2], t); if (y > hi) { hi = y; i0 = i; a = was; b = NaN; } else if (i === i0 + 1) b = y; lo = Math.min(lo, y); was = Y[i] = y; }
  let fall = 0, sum = 0, mid = 0; for (let i = i0; i + 3 < N; i++) { const f = (Y[i] - Y[i + 3]) / (3 * d); fall = Math.max(fall, f); if (f > 0) { const w = f ** 4; sum += w; mid += w * (i - i0 + 1.5) * d / size; } } if (sum > 0) S.band += (mid / sum - S.band) * (S.seen ? 0.3 : 1); S.steep = S.seen ? S.steep + (fall - S.steep) * 0.3 : fall;
  S.crest = i0 > 0 && i0 < N - 1; x = x0 + i0 * d; if (i0 > 0 && i0 < N - 1) { const c = a - 2 * hi + b; if (c < 0) x += clamp(0.5 * (a - b) / c, -0.5, 0.5) * d; } // between the points, by a parabola
  const ahead = (k.X[0] - x) / size, jump = S.seen ? clamp((ahead - S.ahead) / (EVERY * k.h) * Math.sqrt(size / 9.81), -1, 1) : 0; S.gain += (jump - S.gain) * (S.seen ? 0.3 : 0); S.ahead = ahead; S.seen = true; S.on = hi - lo > (S.on ? KEEP : SEES) * size; return S;
}

// The bend he sees coming (docs/RIDE.md, "Bracing for a bend"). From three heights ahead, as the water stands now, he judges how hard the face will throw him up or let him drop when he gets there, and has his legs ready for it. In time: he looks 0.4 s ahead; that is longer than it takes to see and answer (0.17 s, arm, to a light) and to build up force (peak rate after 0.06 s). HALF: s between the three places; shorter, and he fights the chop.
const DUE = 0.4, HALF = 0.3, BUILD = 0.1, MOST = [-9.81, 14.7]; // s, s, s, m/s2
export function expect(k: Ride, t: number) {
  const o = k.ocean, S = k.sight; if (!o.height || k.mode !== 'stand' || !S?.seen) { k.brace = 0; k.due = null; return; }
  const q = k.due ??= [0, 0, 0, 0]; // looks, 0.1 s apart: the oldest is due now
  if (k.n % EVERY === 0) { const v = S.crest ? S.gain * Math.sqrt(9.81 * (o.size || 10)) : k.Vr[0] /* how fast he moves over the wave, which moves too */, y = (s: number) => o.height!(k.X[0] + v * s, k.X[2] + k.Vr[2] * s, t), a = y(DUE - HALF), b = y(DUE), c = y(DUE + HALF); q.shift(); q.push(Number.isFinite(a + b + c) ? clamp((a - 2 * b + c) / (HALF * HALF), ...MOST as [number, number]) : 0); }
  k.brace += (q[0] * k.skill - k.brace) * (1 - Math.exp(-k.h / BUILD));
}
