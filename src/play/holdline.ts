// Holding a line in Doug's Ditch: a level line at a height the player chose lies on the wave before he comes, and afterwards it is said how far he strayed from it. It only reads the ride; nothing here can change it.
//   const h = new HoldLine();  h.push(t, off, slope)   each frame he stands. off: m from the line, + above it, of the water under him. slope: degrees from level, there
//   h.read()     null until he has crossed the line, then { secs, cm, slope }: for how long, how far from the line he kept 90 % of the time, and how steep it was at his place on average
//   h.said(feet, best) the same as one line of text, or null; best: his bests, if this ride may count for them. They are asked once a ride, however often the text is
//   const best = new LineBests(storage);  best.take(key, cm)   his best before this ride, or null; keeps the better one. key: everything that makes two rides alike, so that only like is set beside like
// It counts from the moment he first crosses the line, or comes within NEAR of it, to the end of the ride, so a start far from it is not counted against him, and a short stray does not decide where a long one does
const SHARE = 0.9, NEAR = 0.1; // m: so near is on it, too: who came up to 5 cm below it and sank again had reached it
const KEY = 'ditch-line-best-1', LONG = 10; // s on the line that a ride needs to count for the best: two lucky seconds would stand for ever
export class LineBests {
  private all: Record<string, number> = {}; private storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  constructor(storage: Pick<Storage, 'getItem' | 'setItem'> | null = null) { this.storage = storage; try { const o = JSON.parse(storage?.getItem(KEY) || '{}'); for (const k in o) if (Number.isFinite(o[k]) && o[k] >= 0) this.all[k] = o[k]; } catch { /* none kept */ } }
  take(key: string, cm: number) { const was = this.all[key] ?? null; if (was === null || cm < was) { this.all[key] = Math.round(10 * cm) / 10; try { this.storage?.setItem(KEY, JSON.stringify(this.all)); } catch { /* not kept then */ } } return was; }
}
export class HoldLine {
  from = NaN; key: string; private before: number | null | undefined; constructor(key = '') { this.key = key; }
  private at: [number, number][] = []; private was = NaN; private last = NaN; private steep = 0; private secs = 0;
  push(t: number, off: number, slope: number) { if (!Number.isFinite(off)) return; const dt = t - this.last; this.last = t; if (Number.isNaN(this.from)) { if (this.was * off <= 0 || Math.abs(off) <= NEAR) this.from = t; this.was = off; return; } if (dt > 0 && dt < 0.5) { this.at.push([Math.abs(off), dt]); this.secs += dt; this.steep += dt * slope; } }
  read() { if (!this.at.length) return null; let held = 0, m = 0; for (const [d, dt] of [...this.at].sort((a, b) => a[0] - b[0])) { held += dt; m = d; if (held >= SHARE * this.secs - 1e-9) break; } return { secs: this.secs, cm: 100 * m, slope: this.steep / this.secs }; }
  said(feet = false, best: LineBests | null = null) {
    const r = this.read(), n = (cm: number) => Math.round(feet ? cm / 2.54 : cm); if (!r || r.secs < 1) return null; if (best && this.before === undefined && r.secs >= LONG) this.before = best.take(this.key, r.cm);
    const b = this.before ?? null; return `Line: ${Math.round(r.secs)} s, within ${n(r.cm)}\u00a0${feet ? 'in' : 'cm'}${b === null ? '' : r.cm < b ? ', your best' : ` (best ${n(b)})`}, ${Math.round(r.slope)}\u00b0 steep`;
  }
}
// What the card says after what happened: how he kept to the line, else the advice, else nothing. One of them only, so that the card grows no taller
export const orElse = (line: string | null | undefined, advice: string | null | undefined): string[] => { const one = line || advice; return one ? [one] : []; };
