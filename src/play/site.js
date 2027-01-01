// What is built round a wave that a machine makes (made: true in src/breaks.js): fetched when somebody goes there, nothing at all elsewhere.
//   const site = createSite(engine, full);   site.settle() after every setBreak(). It works in engine.turn, so whoever waits for the extras waits for it too, and nothing of it begins in a ride
// full: false: only canal, ruler wall and track, for trying out boards and controls
import { canal } from './ditch.js'; import { inTurn } from '../boot.js';

const TRAINS = ['steam','diesel','electric'];
// A turn of the timetable costs no random numbers from the ride. An exact
// retry and an in-session replay keep the choice of the original run.
export function timetable(pin) {
  const choice = TRAINS.find(k => k === pin);
  let index = 0;
  return (plan, fresh) => {
    if (!choice && fresh) { plan.train = TRAINS[index]; index = (index + 1) % TRAINS.length; }
    return plan.train = choice || TRAINS.find(k => k === plan.train) || TRAINS[0];
  };
}
export function createSite(engine, full, pin) {
  const choose = timetable(pin);
  let train = choose({},false);
  let D = null, coming = false, banks; const made = () => !!engine.field.def?.made;
  const lay = () => { const F = engine.field, c = canal(F), angle = Math.atan2(F.C, F.C / F.tan), B = banks(c.face), back = B.wide / 2 / Math.tan(angle); D.train = train; D.lie({ o: c.at, way: Math.atan2(c.ahead[1], c.ahead[0]), side: c.ahead[0] * c.side[1] - c.ahead[1] * c.side[0] > 0 ? 1 : -1, ...B, face: c.face, speed: c.speed, angle, depth: c.depth }); D.at = t => c.s(t) - back; /* the crest meets the bank with the track that far behind where it breaks */ engine.site = D; };
  if (full) engine.extras.unshift({ frame: (_, t, cam, vp) => { if (engine.site && !engine.under) engine.site.steamed(t, cam, vp); } });
  return { get place() { return D; },
    depart(plan, fresh) {
      if (!made() || !full) return;
      train = choose(plan,fresh);
      if (D) D.train = train;
    },
    settle() { engine.site = null; if (!made()) return; if (D) return lay(); if (coming) return; coming = true;
    inTurn(engine, async () => { try { const M = await import('../life/ditch.js'); banks = M.banks; const d = new M.Ditch(engine, full); await d.ready(); D = d; if (made()) lay(); } finally { coming = false; } }, 'the canal', 'the canal'); } };
}
