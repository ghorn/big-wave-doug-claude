// What the wind does to a breaking wave, from the wind slider and its direction. Offshore wind (blowing out to sea) holds the face up and smooths it, onshore wind makes it crumble early, and wind along the shore only textures it.
// Everything is measured from the wind each break has by default, so an ordinary day is unchanged. The direction of each effect is known (Douglass 1990; docs/SEA.md); the sizes are chosen and kept small.
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, ss = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export function shoreWind(def: { wind: number }, s: { wind: number; windDir?: number }) {
  const a = ((s.windDir ?? 180) + (s.wind < 0 ? 180 : 0)) * Math.PI / 180, kn = Math.abs(s.wind), off = -Math.cos(a) * kn, cross = Math.sin(a) * kn, rel = clamp((off - def.wind) / 20, -1.5, 1), share = ss(0.2, 0.9, -Math.cos(a)); // knots; share: 1 for wind straight off the land
  return { kn, off, cross, rel, share, on: clamp(-off / 20, 0, 1.2),
    hold: 0.10 * rel,                                                        // how much further in the wave breaks, in wave lengths L: held up by offshore wind, brought down early by onshore wind
    hollow: rel > 0 ? 0.08 * rel : 0.17 * rel,                                // added to the hollowness of every wave
    chop: kn > def.wind ? def.wind + (kn - def.wind) * (1 - 0.65 * share) + clamp(25 - kn, 0, 6 * ss(4, 20, -off)) : kn, // the wind that chop is made for: off the land it has no room to raise any, straight onto it 20 knots do what 25 would. Steeper than that the bumps could fold the face
    plume: kn * (0.35 + 0.65 * ss(-0.6, 0.6, -Math.cos(a))),                  // knots: how much spray the crest loses. Air that follows the wave tears little off it
    face: (1 - 0.3 * share * clamp((kn - def.wind) / 15, 0, 1)) * (1 + 0.6 * clamp(-off / 20, 0, 1)) }; // bumps on the face, as a share of what they would be; src/rough.js keeps the whole under 1
}
