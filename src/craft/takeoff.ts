// Where a craft that is paddled into waves begins at a break: on the next good wave, at its peak, where surfers take off. Which wave is good, where it breaks first, how fast it comes and whether one can lie there: all asked of the game's own search (play/spots.js, docs/TAKEOFF.md), nothing of it is here again.
import { Scout, finish } from '../play/spots.js';
import type { Sea } from '../play/spots.js';
import type { Start } from './run.js';
// A way as in play/paddles.js: rad along the wave, s before the lip, where he sits: 0 the crest is on him at once, 1 it reaches him just as it breaks, m along the wave from the peak. Tried with a simulated paddler at ten breaks: one who sits still for his first 3.5 s still gets most of these waves. The Wedge breaks late and close to the beach: later there
export const WAY = [0, 8, 0.8, 0], OWN: Record<string, number[]> = { wedge: [0, 6, 0.8, 0] };
type Found = Omit<Start, 'y'>;
export class TakeOff {
  declare way: number[] | undefined; declare scout: Scout; declare last: number /* the wave he had: the next outing gets the one after it */; declare from: number; declare ahead: Generator<undefined, Found | null> | null; declare found: Found | null | undefined;
  constructor(field: Sea, way?: number[]) { this.way = way; this.scout = new Scout(field); this.last = -1; this.from = NaN; this.ahead = null; this.found = undefined; }
  // The next one, now. Most of it is done if think() has been called during the outing before
  next(t: number): Found | null { if (!this.ahead || this.from !== t) this.look(t); const s = this.found === undefined ? finish(this.ahead!) : this.found; this.look(t); return s; }
  look(t: number) { this.from = t; this.found = undefined; this.ahead = this.search(t); }
  // Looks on for so many ms. What is found does not depend on how the time was cut
  think(ms: number) { if (!this.ahead || this.found !== undefined) return; const till = performance.now() + ms; do { const r = this.ahead.next(); if (r.done) { this.found = r.value; return; } } while (performance.now() < till); }
  *search(t: number): Generator<undefined, Found | null> {
    const S = this.scout, way = this.way || OWN[S.f.key!] || WAY; let from = t;
    for (let n = 0; n < 4; n++) { const q = yield* S.plan(from, 'surf', 'prone', this.last); if (q.open || q.wave === null) return null; this.last = q.wave; from = q.t; const r = yield* S.read(q.wave), P = r && (yield* S.paddleAs(q, r, [...way, 0, 1], function* () { return { stood: 99, kept: 1 }; })); if (P && P.t >= t) return { x: P.start.x, z: P.start.z, heading: P.start.heading, t: P.t }; }
    return null;
  }
}
