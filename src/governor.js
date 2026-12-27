// Picks a drawing resolution from frame gaps alone, because Safari exposes no GPU timer.
// A cut that does not help means the limit is not pixels (Low Power Mode, a 30 Hz cap), so it is undone.
export class Governor {
  constructor(hi, lo = 0.75) { this.top = this.hi = this.dpr = hi; this.lo = Math.min(lo, hi); this.a = []; this.good = this.cap = this.slow = this.age = 0; this.trial = null; }
  push(gap) {
    if (gap > 250) { this.a.length = 0; return this.dpr; } this.a.push(gap); if (this.hi < this.top && ++this.age > 3600) { this.hi = this.top; this.age = 0; } if (this.a.length < 45) return this.dpr;
    const m = this.a.sort((x, y) => x - y)[22], T = this.trial; this.a.length = 0; this.trial = null;
    if (T && T.up) { if (m > T.was * 1.15) { this.hi = T.from; this.age = 0; return this.dpr = T.from; } }
    else if (T && m > T.was * 0.93) { this.cap = m; return this.dpr = T.from; }
    if (this.cap && m < this.cap * 0.8) this.cap = 0;
    const slow = m > 18.5 && !(this.cap && m < this.cap * 1.12); this.slow = slow ? this.slow + 1 : 0;
    if (this.slow >= 2 && this.dpr > this.lo) { this.trial = { from: this.dpr, was: m }; this.good = this.slow = 0; return this.dpr = Math.max(this.lo, this.dpr * 0.6); }
    if (m < 17.5 && this.dpr < this.hi * 0.99 && ++this.good >= 4) { this.good = 0; this.trial = { from: this.dpr, was: m, up: true }; this.dpr = Math.min(this.hi, this.dpr * 1.12); }
    return this.dpr;
  }
}
