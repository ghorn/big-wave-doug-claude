// Again, under the thumb that steers, from the moment he falls. Which touch is meant for it, and which was still meant for the ride? No page in here: times in ms, places in px.
// A thumb that was lifted in the ride and comes back stays on its pad or slides. One that wants Again taps. So soon after the fall, before he can have seen it and stopped his thumb, only a short, still tap counts, when it ends; later any touch does, at once.
export const AGAIN = { first: 500, sure: 900, tap: 250, still: 12 }; // ms after the fall in which nothing counts; until only a tap counts; the longest tap; px it may move
export function createAgain(A = AGAIN) {
  let fell = Infinity, id: number | string | null = null, from = 0, x0 = 0, y0 = 0, still = false;
  return {
    fall(t: number) { fell = t; id = null; }, get pressed() { return id !== null; },
    // Each returns true when the next ride shall come now.
    down(t: number, x = 0, y = 0, who: number | string = 0) { if (id !== null || t - fell < A.first) return false; if (t - fell >= A.sure) return true; id = who; from = t; x0 = x; y0 = y; still = true; return false; },
    move(x: number, y: number, who: number | string = 0) { if (who === id && Math.hypot(x - x0, y - y0) > A.still) still = false; },
    up(t: number, who: number | string = 0) { if (who !== id) return false; id = null; return still && t - from <= A.tap; }, cancel(who: number | string = 0) { if (who === id) id = null; }
  };
}
