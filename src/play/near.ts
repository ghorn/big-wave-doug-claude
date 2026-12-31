// The line about where it breaks: only while it matters. The metres while the lip is close, one word when it has passed him, else nothing. It only reads.
//   const near = createNear();   near.step(t, d, tall, white, hold) => the words or ''     d: metres he is ahead of the break along the wave, NaN when there is none; tall: height of the lip, m; white: he is in white water; hold: the side of the thumb on a gentle break, as breaks() in words.js takes it
//   near.reset() when a ride begins
import { breaks } from './words.js';
export const CLOSE = 5, NEAR = { off: 2, still: 1.5, gone: 3, again: 1.5, past: -3, sure: 0.5 }; // m: closer than this, or than the lip is high, it counts; so much farther until the line goes; s every word stands, and nothing after a word, before another comes: two within a second cannot be read; s the word stays that it has passed; m ahead before it can pass him once more; past, sure: it has passed only when he is so far behind it, m, for so long, s: a metre or two behind the lip he still rides an open green face, and often gets ahead again
export function createNear() {
  let said = '', at = -9, on = false, past = NaN, late = NaN; const say = (t: number, w: string) => { if (w !== said && t - at >= NEAR.still) { said = w; at = t; } return said; }, near = {
    reset() { said = ''; at = -9; on = false; past = late = NaN; },
    step(t: number, d: number, tall = 0, white = false, hold = 0) {
      if (t < at) near.reset(); if (!Number.isFinite(d)) { on = false; if (said) { said = ''; at = t; } return ''; } /* the ride is over, or he is in the tube: gone at once */ const close = Math.max(CLOSE, tall || 0); if (d >= NEAR.again) past = NaN;
      if (d > NEAR.past && !(white && d <= -0.5)) late = NaN; else if (Number.isNaN(late)) late = t;
      if (t - late >= NEAR.sure) { on = false; if (Number.isNaN(past)) past = t; return say(t, t - past < NEAR.gone ? breaks(d, white, hold) : ''); }
      if (!Number.isNaN(past)) return say(t, ''); // it has passed him and is level again: not worth a second word
      on = d < close + (on ? NEAR.off : 0); return say(t, on ? breaks(Math.max(d, 0), false, hold) : '');
    }
  }; return near;
}
