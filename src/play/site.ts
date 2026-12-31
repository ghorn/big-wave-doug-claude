// What is built round a wave that a machine makes (made: true in src/breaks.js): fetched when somebody goes there, nothing at all elsewhere.
//   const site = createSite(engine, full);   site.settle() after every setBreak(). It works in engine.turn, so whoever waits for the extras waits for it too, and nothing of it begins in a ride
// full: false: only canal, ruler wall and track, for trying out boards and controls
import { canal } from './ditch.js'; import { inTurn } from '../boot.js';
import type { WaveEngine } from '../engine.js';
import type { BootGpu } from '../boot.js';
import type { Ditch } from '../life/ditch.js';
export function createSite(engine: WaveEngine, full: boolean) {
  let D: Ditch | null = null, coming = false, banks: typeof import('../life/ditch.js').banks; const made = () => !!engine.field.def?.made;
  const lay = () => { const F = engine.field, c = canal(F), angle = Math.atan2(F.C, F.C / F.tan), B = banks(c.face), back = B.wide / 2 / Math.tan(angle); D!.lie({ o: c.at, way: Math.atan2(c.ahead[1], c.ahead[0]), side: c.ahead[0] * c.side[1] - c.ahead[1] * c.side[0] > 0 ? 1 : -1, ...B, face: c.face, speed: c.speed, angle, depth: c.depth }); D!.at = t => c.s(t) - back; /* the crest meets the bank with the track that far behind where it breaks */ engine.site = D; };
  if (full) engine.extras.unshift({ frame: (_, t, cam, vp) => { if (engine.site && !engine.under) engine.site.steamed!(t, cam, vp); } });
  return { get place() { return D; }, settle() { engine.site = null; if (!made()) return; if (D) return lay(); if (coming) return; coming = true;
    inTurn(engine as unknown as BootGpu, async () => { try { const M = await import('../life/ditch.js'); banks = M.banks; const d = new M.Ditch(engine as unknown as ConstructorParameters<typeof Ditch>[0], full); await d.ready(); D = d; if (made()) lay(); } finally { coming = false; } }, 'the canal', 'the canal'); } };
}
