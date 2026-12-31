// What he does while a ride goes well and nothing asks for him: he stands easy, looks back at the break, and cheers when he comes off the end of a good one.
// Nothing here is thrown by dice. Each deed has its cause in the ride, and the first sign of trouble ends them all: hands and eyes are his own again before he needs them.
//   const deeds = createDeeds();  name = deeds.step(dt, { rides, margin, load, tube, high, thumb, behind, ended, secs });  a name of STYLES in body.js or ''
//   rides: he stands on a surfboard on a wave. margin: 0 to 1, how far he is from falling. load: g. tube: 0 to 1. high: he is in the air. thumb: 0 to 1, how much the player asks. behind: metres from the break to him along the wave, NaN if nothing breaks. ended: why the ride is over, '' while it is not. secs: how long it was.
//   deeds.reset(): a new ride
export const DEEDS: (Style | '')[] = ['', 'tube', 'trim', 'cheer', 'back']; // what a replay may tell of him
import type { Style } from './body.js';
// What step() is told; each may be missing
export interface Moment { rides?: boolean; margin?: number; load?: number; tube?: number; high?: boolean; thumb?: number; behind?: number; ended?: string; secs?: number }
// As a number for a replay, which runs from one kept number to the next: 0, 1, 3, 7, 15, so that half way between two of them is never a third. toldBy gives was while it is on the way.
export const asNumber = (name: string) => 2 ** Math.max(0, DEEDS.indexOf(name as Style)) - 1, toldBy = (n: number | undefined, was = '') => { const k = DEEDS.findIndex(d => Math.abs(asNumber(d) - (n || 0)) < 1e-3); return k < 0 ? was : DEEDS[k]; };
export const CALM = { margin: 0.55, least: 0.42, load: 1.6, thumb: 0.45, easy: 1.0, back: 3.0 }, GLANCE = { near: 5, far: 30, long: 1.0, again: 9 }, GOOD = { secs: 8, wait: 0.25, long: 2.2 }; // margin to begin with, and the least to go on with; seconds of calm before each deed; the break is worth a look between so many metres; a ride is good from so many seconds on, as the word CLEAN has it
export function createDeeds() {
  let calm = 0, look = -1, rest = 0, over = -1; const d = {
    get calm() { return calm; }, reset() { calm = rest = 0; look = over = -1; },
    step(dt: number, { rides = false, margin = 1, load = 1, tube = 0, high = false, thumb = 0, behind = NaN, ended = '', secs = 0 }: Moment = {}): Style | '' {
      if (ended) { calm = 0; look = -1; if (!rides || ended !== 'end' || secs < GOOD.secs) { over = -1; return ''; } over = over < 0 ? 0 : over + dt; return over > GOOD.wait && over < GOOD.wait + GOOD.long ? 'cheer' : ''; }
      over = -1; rest = Math.max(0, rest - dt); const C = CALM; if (!rides || !(margin > (calm > 0 ? C.least : C.margin)) || !(load < C.load) || tube > 0.1 || high || thumb > C.thumb) { calm = 0; look = -1; return ''; }
      calm += dt; if (look >= 0) { look += dt; if (look < GLANCE.long) return 'back'; look = -1; rest = GLANCE.again; }
      else if (calm > C.back && !rest && behind > GLANCE.near && behind < GLANCE.far) { look = 0; return 'back'; }
      return calm > C.easy ? 'trim' : ''; } };
  return d; }
