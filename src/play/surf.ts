// The sound of broken water, made in code: thousands of bubbles, each ringing for a moment at its own note, over a bed of noise of the same colour. Heard together they are surf; none is heard alone. Pure numbers, no browser needed, so a test can look at them. docs/SOUND.md.
//   A bubble of radius r (m) rings at 3.26 / r Hz (Minnaert 1933). In a breaking wave there are as r^-3/2 of them up to 1 mm and as r^-10/3 above (Deane and Stokes 2002). It dies away at 0.13 / r + 0.0072 r^-3/2 per second: checked against Moss et al. 2010, Sounding Liquids, equation 2, which gives 0.14 / r and the same power for the second part.
//   Chosen, not measured: that its loudness goes as r^1.5 (Moss et al. take r), how many a second, how they come in gusts, the share of the bed, the depth of a plume (a cloud of bubbles that swings as one, far lower than any of them).
export const HINZE = 0.001, ring = (r: number) => 3.26 / r, fades = (r: number) => 0.13 / r + 0.0072 * r ** -1.5;
export const dice = (seed: number): Rand => () => (seed = seed * 16807 % 2147483647) / 2147483647;
// a radius between a and b by the law above, u: 0 to 1
export function radius(u: number, a: number, b: number) {
  const part = (p: number, q: number, k: number) => p < q ? (q ** (k + 1) - p ** (k + 1)) / (k + 1) : 0, from = (p: number, s: number, k: number) => (p ** (k + 1) + s * (k + 1)) ** (1 / (k + 1)), H = Math.min(b, Math.max(a, HINZE)), m = HINZE ** (-1.5 + 10 / 3), small = part(a, H, -1.5), large = m * part(H, b, -10 / 3), s = u * (small + large);
  return s < small ? from(a, s, -1.5) : from(H, (s - small) / m, -10 / 3);
}
// How the water comes in gusts: a level round 1 at every 1/50 s of a loop, slow and quick mixed, that ends as it begins
export function gusts(secs: number, deep: number, rand: Rand) { const n = Math.round(secs * 50), g = new Float32Array(n), W: [number, number, number][] = []; for (let k = 1; k < 9 * secs; k++) W.push([k, rand() * 6.283, (k / secs + 0.25) ** -0.7]); let sum = 0; for (let i = 0; i < n; i++) { for (const [k, p, a] of W) g[i] += a * Math.sin(6.283185307 * k * i / n + p); sum += g[i] * g[i]; } const s = deep / Math.sqrt(sum / n); for (let i = 0; i < n; i++) g[i] = Math.exp(s * g[i]); return g; }
// A loop without a seam: whatever rings past its end goes on at its beginning. a, b: smallest and largest bubble, m; rate_: bubbles a second; bed: share of the power that is noise; damp: least damping, as a share of its pitch; plumes: a second, plume: from and to Hz
export function* water({ secs, rate, seed = 3, a = 0.0003, b = 0.004, many = 1500, bed = 0.5, f = 500, low = 60, deep = 0.35, plumes = 0, plume = [50, 220], damp = 0.22, loud = 0.25, mid = 0, wide = 1.5 }: Recipe): Making<Samples> {
  const n = Math.round(secs * rate), x = new Float32Array(n), y = new Float32Array(n), rand = dice(seed), G = gusts(secs, deep, rand), at = (i: number) => G[Math.floor(i / n * G.length)], top = Math.max(...G); let work = 0; yield;
  const grain = (r: number, k: number, hz: number, d: number) => { let i = Math.floor(rand() * n); for (let q = 0; q < 6 && rand() * top > at(i); q++) i = Math.floor(rand() * n); const w = 6.283185307 * hz / rate; if (w > 2.8) return; const c = Math.cos(w), s = Math.sin(w), q = Math.exp(-d / rate), L = Math.min(n, Math.ceil(6 * rate / d)), up = Math.max(1, Math.min(L >> 2, Math.round(0.35 * rate / hz))); let u = 0, v = k * (0.4 + 1.2 * rand()) * (rand() < 0.5 ? 1 : -1), e = 0; for (let j = 0; j < L; j++, i++) { if (i === n) i = 0; e = j < up ? j / up : 1; x[i] += e * u; const t = (u * c + v * s) * q; v = (v * c - u * s) * q; u = t; } work += L; };
  for (let k = Math.round(many * secs); k > 0; k--) { const r = radius(rand(), a, b), hz = ring(r); grain(r, (r / HINZE) ** (mid ? 0.5 : 1.5) * (mid ? Math.exp(-((Math.log2(hz / mid) / wide) ** 2)) : 1), hz, Math.max(fades(r), hz * damp)); /* a bubble in the thick of others is damped by them: only a few swings, or it would beep */ if (work > 40000) { work = 0; yield; } }
  for (let k = Math.round(plumes * secs); k > 0; k--) { const hz = plume[0] * (plume[1] / plume[0]) ** rand(); grain(1, 14 * (plume[0] / hz) ** 0.35, hz, hz * 1.5); if (work > 40000) { work = 0; yield; } }
  // The bed: noise that falls 6 dB an octave above f and is cut below low, and swells with the gusts. Twice round, so that the filters know the end when they begin.
  const p = 1 - Math.exp(-6.283 * f / rate), h = Math.exp(-6.283 * low / rate); let l1 = 0, l2 = 0, o = 0, sum = 0, sx = 0; const w = new Float32Array(n); for (let i = 0; i < n; i++) { w[i] = 2 * rand() - 1; if (!(i & 65535)) yield; }
  for (let i = -Math.min(n, 8192); i < n; i++) { if (!(i & 32767)) yield; const v = w[(i + n) % n]; l1 += p * (v - l1); o = h * (o + l1 - l2); l2 = l1; if (i >= 0) { y[i] = o * at(i); sum += y[i] * y[i]; sx += x[i] * x[i]; } } yield;
  const kx = Math.sqrt((1 - bed) * n / (sx || 1)) * loud, ky = Math.sqrt(bed * n / (sum || 1)) * loud; for (let i = 0; i < n; i++) { x[i] = x[i] * kx + y[i] * ky; if (!(i & 65535)) yield; } return x;
}
export const run = <T>(g: Making<T>) => { let r; while (!(r = g.next()).done); return r.value; };
// The loops of the game: [recipe, sides]. roar: the low half of a breaking wave. froth: its foam. rush: air going past his ears under water.
export const RATE = 32000, LOOPS: Record<string, Recipe> = {
  roar: { secs: 9.7, rate: RATE, seed: 5, a: 0.0007, b: 0.012, mid: 480, wide: 1.3, many: 3200, damp: 0.5, bed: 0.66, f: 260, low: 35, deep: 0.35, plumes: 26, plume: [45, 240] },
  froth: { secs: 6.1, rate: RATE, seed: 9, a: 0.00025, b: 0.007, mid: 1900, wide: 1.4, many: 3000, bed: 0.5, f: 1500, low: 260, deep: 0.3 },
  rush: { secs: 5.3, rate: RATE, seed: 21, a: 0.0009, b: 0.006, many: 2600, damp: 0.7, bed: 0.3, f: 700, low: 120, deep: 0.6, plumes: 14, plume: [90, 260] },
};
// The same loop on both sides, the right one shifted by half its length: wide, and never the same at both ears at once.
export function sides(x: Samples) { const n = x.length, y = new Float32Array(n), h = Math.floor(n * 0.43); for (let i = 0; i < n; i++) y[i] = x[(i + h) % n]; return [x, y]; }
// Made a piece at a time: each yield is a place to stop
export type Making<T> = Generator<undefined, T, unknown>;
export type Samples = Float32Array<ArrayBuffer>;
export type Rand = () => number;
export interface Recipe { secs: number; rate: number; seed?: number; a?: number; b?: number; many?: number; bed?: number; f?: number; low?: number; deep?: number; plumes?: number; plume?: number[]; damp?: number; loud?: number; mid?: number; wide?: number }
