// Where the breaking part is now, and how high the wave stands there. Asked from the water itself, a little every frame, so it holds for a wave that breaks unevenly, stops, or closes out.
import { Scout } from './spots.js';
// A wave does not break in one piece: it can start in a second place, nearer to him, while the first edge stands still. So the stretch between him and the edge is looked over too, a place at a time, and the nearest part counts.
export const LINE = 0.5, BEAT = 1 / 60, GLANCE = 0.3; // s of the wave for one look, however many pictures a second the phone draws; and how far apart the places between him and the edge are, in sizes of the wave
export class Lip {
  constructor(field) { this.eye = new Scout(field); this.start({ open: true }); } // a scout of its own: the game's own may be in the middle of a search
  use(field) { this.eye.use(field); this.start({ open: true }); }
  // peak: { x, y, z }, metres from his board to the crest beside him, a little down the line: the wall he rides under.
  // on: something breaks. behind: metres along the shore from it to the rider, positive while he is ahead of it. fell: it has just begun to break.
  start(P) { this.P = P; this.peak = null; this.on = this.fell = false; this.behind = NaN; this.tall = P.height || 0; this.z = P.peak || 0; this.c = NaN; this.turn = this.owed = this.back = 0; this.dir = P.dir || 1; }
  update(dt, t, p, looks = dt) { // looks: s worth of looks, less than dt while time runs on quickly with him under water
    const P = this.P; if (P.open || !(P.crest > 0)) return this; const first = this.c !== this.c; if (first) this.c = p[0] - 0.4 * this.eye.size; else if (!(dt > 0)) return this; else this.c += P.crest * dt;
    this.owed = Math.min(4, this.owed + looks / BEAT); for (let n = first ? 1 : Math.round(this.owed); n > 0; n--) { this.owed--; this.look(t, p); } return this; // fewer pictures, more looks in each: it follows the wave as fast at 30 a second as at 60
  }
  look(t, p) {
    const P = this.P, E = this.eye, H = E.size, step = Math.max(0.35, 0.05 * H); this.turn = (this.turn + 1) % 3;
    if (this.turn === 0 || !this.peak) { const c = E.crest(p[0] - 0.4 * H, p[2], t, 1.2 * H, 0.08 * H), high = E.high; E.place(c, p[2], t, 1); const k = this.peak ? 0.2 : 1, q = this.peak ||= { x: 0, y: 0, z: 0 }, z = P.dir * Math.min(2 * H, LINE * Math.abs(c - p[0]) + 2), a = E.crest(c, p[2] + z, t, 0.8 * H, 0.06 * H); q.x += (a - p[0] - q.x) * k; q.y += (E.high - p[1] - q.y) * k; q.z += (z - q.z) * k; const tall = high - E.low; this.tall += (tall - this.tall) * 0.12; // the wave the rider is on
      const ahead = (p[2] - this.z) * this.dir; this.back += GLANCE * H; if (!(this.back < Math.min(ahead, 6 * H))) this.back = 0; if (ahead - this.back > step) { const z = p[2] - this.dir * this.back, c = E.crest(p[0] - 0.4 * H, z, t, 1.2 * H, 0.08 * H); if (E.front(c, z, t)) { this.z = z; this.c = c; this.behind = NaN; if (!this.on) this.on = this.fell = true; } } } // nearer to him than the edge
    else { // the edge: one step on where it breaks, one step back where it does not
      const c = E.crest(this.c, this.z, t, 0.6 * H, 0.05 * H); this.c = c; if (E.front(c, this.z, t)) { if (!this.on) { this.on = this.fell = true; } this.z += this.dir * step; } else if (this.on && (this.z - P.peak) * this.dir > step) this.z -= this.dir * step; }
    if (this.on) { const d = (p[2] - this.z) * this.dir; this.behind = this.behind === this.behind ? this.behind + (d - this.behind) * 0.25 : d; }
  }
}
