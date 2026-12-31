// Holding a line in Doug's Ditch: a level line at a height the player chose lies on the wave before he comes, and afterwards it is said how far he strayed from it. It only reads the ride; nothing here can change it.
//   const h = new HoldLine();  h.push(t, off, slope)   each frame he stands. off: m from the line, + above it, of the water under him. slope: degrees from level, there
//   h.read()     null until he has crossed the line, then { secs, cm, slope }: for how long, how far from the line he kept 90 % of the time, and how steep it was at his place on average
//   h.said(feet) the same as one line of text, or null
// It counts from the moment he first crosses the line, or comes within NEAR of it, to the end of the ride, so a start far from it is not counted against him, and a short stray does not decide where a long one does
const SHARE = 0.9, NEAR = 0.1; // m: so near is on it, too: who came up to 5 cm below it and sank again had reached it
export class HoldLine {
  from = NaN; private at: [number, number][] = []; private was = NaN; private last = NaN; private steep = 0; private secs = 0;
  push(t: number, off: number, slope: number) { if (!Number.isFinite(off)) return; const dt = t - this.last; this.last = t; if (Number.isNaN(this.from)) { if (this.was * off <= 0 || Math.abs(off) <= NEAR) this.from = t; this.was = off; return; } if (dt > 0 && dt < 0.5) { this.at.push([Math.abs(off), dt]); this.secs += dt; this.steep += dt * slope; } }
  read() { if (!this.at.length) return null; let held = 0, m = 0; for (const [d, dt] of [...this.at].sort((a, b) => a[0] - b[0])) { held += dt; m = d; if (held >= SHARE * this.secs - 1e-9) break; } return { secs: this.secs, cm: 100 * m, slope: this.steep / this.secs }; }
  said(feet = false) { const r = this.read(); return r && r.secs >= 1 ? `Line: ${Math.round(r.secs)} s, within ${feet ? `${Math.round(r.cm / 2.54)} in` : `${Math.round(r.cm)} cm`}, ${Math.round(r.slope)}\u00b0 steep` : null; }
}
// What the card says after what happened: how he kept to the line, else the advice, else nothing. One of them only, so that the card grows no taller
export const orElse = (line: string | null | undefined, advice: string | null | undefined): string[] => { const one = line || advice; return one ? [one] : []; };
