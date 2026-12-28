// On the wing, while he floats instead of flying: what the player is told, and when a new start is offered. No page in here, it only counts.
//   const afloat = createAfloat();   each frame of the ride: afloat.step(dt, { height, pulls, light, pumps, flagged }) -> '' or 'light', 'pull', 'wait' once when a line is due, 'offer' from then on until he flies
//   height: m above the water. pulls: the wing thumb asks for power. light: too little wind to fly. pumps: the line about pumping is up or about to come, which is worth more to him. flagged: he lets the wing hang on purpose
// Measured (18 knots, Learn, 24 rides): of those who pull and are still down after 4 to 15 s, half fly within 20 s more; after 20 s it is one in six. Hence offer.
// Not told to turn: down there a thumb turns the board no further than none does, he comes back to about 50 degrees from downwind by himself, near the best heading there is, and across the wind he falls.
export const AFLOAT = { low: 0.05, up: 0.12, flies: 1.5, first: 4, next: 12, offer: 20 }; // m; m; s above it until he flies; s on the water until the first line, between two lines, and until the offer
export function createAfloat(A = AFLOAT) {
  let down = 0, air = 0, due = A.first;
  return {
    reset() { down = air = 0; due = A.first; }, get down() { return down; },
    step(dt, { height = 0, pulls = false, light = false, pumps = false, flagged = false } = {}) {
      air = height > A.up ? air + dt : 0; if (air > A.flies || flagged) { down = 0; due = A.first; return ''; } if (down > 0 || height < A.low) down += dt;
      if (down >= A.offer) return 'offer'; if (down < due || pumps) return ''; due = down + A.next; return light ? 'light' : pulls ? 'wait' : 'pull';
    }
  };
}
