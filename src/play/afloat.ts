// On the wing, while he floats instead of flying: what the player is told, and when a new start is offered. No page in here, it only counts.
//   const afloat = createAfloat();   each frame of the ride: afloat.step(dt, { height, pulls, way, out, strokes, pumps, flagged }) -> '' or once when a line is due 'light', 'calm', 'edge', 'pull', 'strokes', 'hold', 'speed', 'wait'; 'offer' from then on until he flies
//   height: m above the water. pulls: the wing thumb asks for power. way: how he gets up, wayUp(gear, knots). out: that thumb is at the edge of its pad, to a side. strokes: he makes them now. pumps: the line about pumping in hints.js is up or still to come, which it does once he pulls. flagged: he lets the wing hang on purpose
//   afloat.flew: he has flown in this ride, so he knows how it feels, and is told sooner
// Measured (18 knots, Learn, 24 rides): of those who pull and are still down after 4 to 15 s, half fly within 20 s more; after 20 s it is one in six. Hence offer.
// Not told to turn: down there a thumb turns the board no further than none does, he comes back to about 50 degrees from downwind by himself, near the best heading there is, and across the wind he falls.
import { FLAT } from './words.js';
export const AFLOAT = { low: 0.05, up: 0.12, flies: 1.5, first: 4, again: 1.5, next: 12, offer: 20, small: 8, out: 0.8 }; // m; m; s above it until he flies; s on the water until the first line, the same once he has flown, s between two lines, and until the offer, on a small board sooner; share of the way to the edge from which on a thumb has no room left to stroke or pull: there nobody of 24 got up, at .7 of the way 11 to 20
// Knots between which quick strokes get him up and a steady pull does not; below them nothing does, above them the pull does as well as strokes or better, and strokes throw him. Up within 25 s, strokes against pull: school at 16 to 17 kn 11 of 24 against 2 of 12, at 18 9 of 11 against 2 of 6; light at 13 to 15 kn 18 of 33 against 4 of 16; easy at 14 kn none of either.
export const STROKES = { school: [15, 19], easy: [15, 19], light: [13, 16] };
// The other sets have small boards, which sink under who stands on them slowly: hardly anybody gets one up again, whatever he does. So that is said instead.
// 'light': the light set would do it here. 'calm': no set does
export const wayUp = (gear: string, knots: number): Way => { const r = STROKES[gear as keyof typeof STROKES], w = Math.abs(knots); const none = gear !== 'light' && w >= STROKES.light[0] ? 'light' : 'calm'; return !r ? w < 15 ? none : 'speed' : w < r[0] ? none : w <= r[1] ? 'strokes' : 'hold'; };
// How he gets up. What he is told: '' for nothing
export type Way = 'light' | 'calm' | 'speed' | 'strokes' | 'hold';
export type Told = '' | Way | 'edge' | 'pull' | 'wait' | 'offer';
interface Seen { height?: number; pulls?: boolean; way?: Way | 'wait'; out?: boolean; strokes?: boolean; pumps?: boolean; flagged?: boolean }
// From the knees on a board that does not carry him (carries: ride.info.carries, the share of all the weight that it floats, below 1): what is said as long as he kneels. Measured, full pull for 30 s: the middle board (0.99) flew in 1 of 6 rides at 22 knots and in none at 15 and 18, and in other rides now and then from 20 on; the small one (0.78) never, up to 30 knots
export const SUNK = { never: 0.9, knots: 20 };
export const sunk = (carries: number, knots: number) => FLAT[carries < SUNK.never ? 'tiny' : Math.abs(knots) < SUNK.knots ? 'faint' : 'under'];
export function createAfloat(A = AFLOAT) {
  let down = 0, air = 0, due = A.first, flew = false; const first = () => { due = flew ? A.again : A.first; };
  return {
    reset() { down = air = 0; flew = false; first(); }, get down() { return down; }, get flew() { return flew; },
    step(dt: number, { height = 0, pulls = false, way = 'wait', out = false, strokes = false, pumps = false, flagged = false }: Seen = {}): Told {
      air = height > A.up ? air + dt : 0; if (air > A.flies) flew = true; if (air > A.flies || flagged) { down = 0; first(); return ''; } if (down > 0 || height < A.low) down += dt;
      if (down >= (way === 'speed' ? A.small : A.offer)) return 'offer'; if (down < due) return ''; const say = way === 'light' || way === 'calm' ? way : out ? 'edge' : way === 'strokes' ? strokes || pumps && pulls ? '' : pumps ? 'pull' : way : pulls ? way : 'pull';
      if (say) due = down + A.next; return say;
    }
  };
}
