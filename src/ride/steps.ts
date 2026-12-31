// How his feet go along the deck when he moves his stance (shuffle() in rider.js): for the eye only, nothing in the ride reads it.
// The ride knows one number, the middle of his feet. He gets there on two feet: one stands while the other goes, so neither slides. Where they are follows from that number alone, so a replay, a pause and a picture show the same.
import { clamp, smooth } from './math.js';
export const PACES = { long: 0.24, high: 0.035, part: 0.45, slow: 0.02, brisk: 0.12 }; // m: one step (with longer ones he stood with his feet together wherever he stopped half way); how high a foot comes; the share of its time a step takes, the rest of it both feet stand (with all of it one foot hung over the deck for a whole second as he shuffled forward after the start); m/s: below the first the feet stay on the deck, from the second on they come all the way up. All assumed [A]
// o: [front foot along, up, back foot along, up], m, along from the middle of the deck. at: the middle of his stance when shift is 0; half: half his stance; end: how far from the middle of the deck a foot may stand.
// The back foot goes first on the way to the nose, the front foot first on the way back: his stance grows narrower by a step in between, never wider. A foot with no deck left to go to stays where it is.
export function steps(shift: number, tread: number, at: number, half: number, end: number, o = [0, 0, 0, 0]) {
  const l = PACES.long, u = shift / l, n = Math.floor(u), f = u - n, up = PACES.high * smooth(PACES.slow, PACES.brisk, Math.abs(tread));
  for (let i = 0; i < 2; i++) { const w = clamp((2 * f - (i ? 0.5 : 1.5)) / PACES.part + 0.5, 0, 1), x = at + (i ? -half : half), a = clamp(x + l * n, -end, end), b = clamp(x + l * (n + 1), -end, end); o[2 * i] = a + (b - a) * smooth(0, 1, w); o[2 * i + 1] = up * Math.sin(Math.PI * w) * smooth(0, 0.5, (b - a) / l); } return o;
}
