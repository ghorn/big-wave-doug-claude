// Water that lands: the lip on the flat, and every piece of it after that while the wave peels. Made once while loading. Pure numbers, no browser needed. docs/SOUND.md.
//   clap: a thick lip thrown over a hollow, that shuts air in: a crack and a low boom (Pipeline, Teahupo'o). thunder: a very tall wave that falls down its own face in many pieces (Nazare, Mavericks). crumble: a soft wave that spills (Steamer Lane).
//   By judgement, not from measurements: every length, edge and share here. What each break is like comes from how it breaks.
import { dice } from './surf.js'; import { burst, note, fizz, RATE } from './toysound.js';
import type { Making, Rand, Samples } from './surf.js';
export const CRASHES: Record<Crash, { secs: number; make(x: Samples, r: Rand): Making<void> }> = {
  clap: { secs: 2.6, *make(x: Samples, r: Rand): Making<void> {
    for (let i = 0; i < 6; i++) burst(x, r, 500, 4800, 0.009, 0.022 + 0.02 * r(), i ? 0.35 + 0.5 * r() : 1.2, i ? 0.075 * r() : 0, 2400); yield; // it does not land all at once
    burst(x, r, 38, 150, 0.014, 0.3, 3.4, 0.01, 95); yield; for (let i = 0; i < 3; i++) note(x, 48 + 34 * r(), 1.3, 0.5, 0.012 + 0.05 * r(), 1.15); yield;
    burst(x, r, 150, 1100, 0.012, 0.34, 1.1, 0.006, 500); yield; burst(x, r, 1300, 7500, 0.22, 0.6, 0.42, 0.08, 3200); yield; fizz(x, r, 240, 0.0006, 0.004, 0.05, 1.5, 0.12); } },
  thunder: { secs: 4.4, *make(x: Samples, r: Rand): Making<void> {
    for (let i = 0, t = 0; i < 6; i++, t += 0.16 + 0.42 * r()) { burst(x, r, 26, 130 + 60 * r(), 0.05 + 0.05 * r(), 0.45 + 0.3 * r(), (i ? 1.1 + 1.6 * r() : 3.4) * Math.exp(-t / 1.9), t, 80); yield; burst(x, r, 160, 1500, 0.03 + 0.04 * r(), 0.22 + 0.2 * r(), (i ? 0.4 + 0.5 * r() : 1) * Math.exp(-t / 1.6), t, 550); yield; }
    burst(x, r, 200, 900, 0.25, 1.1, 0.8, 0.05, 420); yield; burst(x, r, 1100, 6000, 0.5, 1.1, 0.4, 0.15, 2600); yield; } },
  crumble: { secs: 1.9, *make(x: Samples, r: Rand): Making<void> {
    for (let i = 0; i < 7; i++) { burst(x, r, 350, 3600, 0.03 + 0.05 * r(), 0.12 + 0.12 * r(), 0.4 + 0.5 * r(), 0.42 * r(), 1500); yield; if (i & 1) yield; } burst(x, r, 90, 420, 0.07, 0.24, 1, 0.02, 200); yield; burst(x, r, 1500, 7000, 0.2, 0.45, 0.4, 0.1, 3000); yield; fizz(x, r, 260, 0.0005, 0.003, 0.05, 1.1, 0.05); } },
};
// Three of each. Left and right hear two of them at once: wide, and six different sounds out of three (PAIRS); none is followed by one that has the same in the same ear, but for the last.
export const PAIRS = [[0, 1], [1, 2], [2, 0], [0, 2], [1, 0], [2, 1]];
export function* crashes(seed = 101): Making<Record<string, Samples[]>> { const o: Record<string, Samples[]> = {}; for (const k in CRASHES) { const C = CRASHES[k as Crash]; o[k] = []; for (let v = 0; v < 3; v++) { const x = new Float32Array(Math.round(C.secs * RATE)); yield* C.make(x, dice((v < 2 ? seed++ : seed + 58) * 7919 + 5)); yield; let top = 0; for (const s of x) top = Math.max(top, Math.abs(s)); yield; const n = Math.round(0.25 * RATE); for (let i = 0; i < x.length; i++) x[i] *= 0.9 / top * Math.min(1, (x.length - i) / n) ** 2; o[k].push(x); yield; } } return o; }
// How each break sounds. crash: which of the three; hit: how hard it lands; low, hiss: its deep and its bright half against the usual; every: s between pieces that land, for a wave of 4 m; far: s between breakers heard from the outer banks, 0 for none
const usual: Break = { crash: 'clap', hit: 1, low: 1, hiss: 1, every: 0.9, far: 0 };
export const BREAK = { ditch: { every: 0.8 }, pipeline: { every: 0.75, low: 1.1, hiss: 1.05 }, teahupoo: { every: 0.6, low: 1.35, hiss: 0.85 }, wedge: { every: 1.1, hiss: 1.2 }, /* a long, thin wave that peels along the cobbles, piece after piece, and never roars */ rincon: { crash: 'crumble', hit: 0.55, every: 0.5, low: 0.65, hiss: 1.15 }, /* thick peaks out of deep water that fall over in one piece, now here and now there */ sunset: { every: 1.1, low: 1.2, far: 16 }, steamer: { crash: 'crumble', hit: 0.6, every: 0.55, low: 0.65, hiss: 1.1 }, waimea: { crash: 'thunder', every: 1.2, low: 1.15, far: 15 }, jaws: { crash: 'thunder', every: 1, low: 1.15, far: 14 }, mavericks: { crash: 'thunder', every: 1.1, low: 1.25, hiss: 0.9, far: 11 }, nazare: { crash: 'thunder', every: 1.15, low: 1.4, hiss: 1.05, far: 9 } } as unknown as Record<string, Break>;
for (const k in BREAK) BREAK[k] = { ...usual, ...BREAK[k] }; export const breakOf = (k?: string) => Object.hasOwn(BREAK, k!) ? BREAK[k!] : usual;
export type Crash = 'clap' | 'thunder' | 'crumble';
export interface Break { crash: Crash; hit: number; low: number; hiss: number; every: number; far: number }
