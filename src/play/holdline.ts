// Holding a line in Doug's Ditch, in figures. It only reads the ride; nothing here can change it.
//   const h = new HoldLine();  h.push(t, up, face, slope)   each frame he stands. up: how high on the face, 0 trough, 1 crest, NaN where there is none. face: m, trough to crest. slope: degrees from level, where he is
//   h.read()    null until it counts, then { secs, up, cm, slope }: for how long, the middle of the band he kept, half its width in cm of height, and how steep it was there on average
// It counts from the moment his climbing has turned round once, either way: what comes before is the start and not a line he holds. The band is the narrowest that holds 90 % of the time, so one short stray does not decide and a long one does
const TURN = 0.03, SHARE = 0.9; // of the face he must have come back for it to be a turn, so that a ripple is none [chosen]
export class HoldLine {
  from = NaN; private at: number[][] = []; private low = Infinity; private high = -Infinity; private way = 0; private last = NaN;
  push(t: number, up: number, face: number, slope: number) { if (!Number.isFinite(up)) return; const dt = t - this.last; this.last = t;
    if (Number.isNaN(this.from)) { this.low = Math.min(this.low, up); this.high = Math.max(this.high, up); const rose = up - this.low > TURN, fell = this.high - up > TURN;
      if (this.way > 0 && fell || this.way < 0 && rose) this.from = t; else if (!this.way && rose) this.way = 1; else if (!this.way && fell) this.way = -1; if (this.way > 0) this.low = up; else if (this.way < 0) this.high = up; return; }
    if (dt > 0 && dt < 0.5) this.at.push([up, dt, face, slope]); }
  read() { const n = this.at.length; if (!n) return null; let secs = 0, sum = 0, face = 0; for (const a of this.at) { secs += a[1]; sum += a[1] * a[3]; face += a[1] * a[2]; } const by = [...this.at].sort((a, b) => a[0] - b[0]); let best = Infinity, mid = 0, held = 0, i = 0; for (let j = 0; j < n; j++) { held += by[j][1]; while (held - by[i][1] >= SHARE * secs - 1e-9) held -= by[i++][1]; if (held >= SHARE * secs - 1e-9 && by[j][0] - by[i][0] < best) { best = by[j][0] - by[i][0]; mid = (by[j][0] + by[i][0]) / 2; } } return { secs, up: mid, cm: 50 * best * face / secs, slope: sum / secs }; }
}
