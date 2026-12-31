// Now and then he draws on it and lets out a long breath: only when nothing is asked of him, about once a minute, and never in a turn. It is a picture and a sound, and no part of the ride.
//   const D = createDrag();   each frame: D.step(dt, { rest, turn, ready, lips });
// rest: for how many seconds from now nothing will be asked of him, 0 in a ride; turn: how fast he and his board turn, rad/s; ready: it burns and he has it; lips: it is between his lips already and needs no hand
// D.arm: how far the hand is on its way to his mouth; D.pull: how hard he draws; D.breath: s since he began to breathe out, Infinity when he does not; D.says: 'ember' or 'sigh' at the moment it begins, else ''. dt counts as the player sees it, for the sounds are as long as they are.
export const DRAG = { reach: 0.55, draw: 1.2, back: 0.6, blow: 1.3, seen: 3.0, first: 5, least: 45, most: 75, calm: 0.35, wild: 0.9 };
const NEEDS = DRAG.reach + DRAG.draw + DRAG.back;
// What step() is told, and what it gives back: itself
interface Asks { rest?: number; turn?: number; ready?: boolean; lips?: boolean }
export interface Drag { arm: number; pull: number; breath: number; says: string; step(dt: number, asks?: Asks): Drag; stop(): void }
export function createDrag() {
  let s = 0, u = 0, left = DRAG.first, seed = 91, turns = 0;
  const D: Drag = {
    arm: 0, pull: 0, breath: Infinity, says: '',
    step(dt: number, { rest = 0, turn = 0, ready = true, lips = false }: Asks = {}) {
      D.says = ''; if (!(dt > 0)) return D; left -= dt; turns += (turn - turns) * (1 - Math.exp(-dt / 0.2)); if (D.breath < DRAG.seen) D.breath += dt; else D.breath = Infinity;
      if (!s && left <= 0 && ready && rest > NEEDS && turns < DRAG.calm && D.breath === Infinity) { s = 1; u = 0; seed = seed * 16807 % 2147483647; left = DRAG.least + (DRAG.most - DRAG.least) * seed / 2147483647; }
      if (s && s < 3 && !(ready && rest > 0 && turns < DRAG.wild)) { if (s === 1) { left = 8; u = 0; } s = 3; } // broken off before he had anything of it, he tries again soon
      if (s === 1) { D.arm = lips ? 0 : Math.min(1, D.arm + dt / DRAG.reach); if (lips || D.arm >= 1) { s = 2; u = 0; D.says = 'ember'; } }
      else if (s === 2) { u += dt; if (u >= DRAG.draw) s = 3; }
      else { D.arm = Math.max(0, D.arm - dt / DRAG.back); if (s && D.arm < 0.5) { if (ready && u > 0.4) { D.breath = 0; D.says = 'sigh'; } s = 0; } }
      D.pull = s === 2 ? Math.sin(Math.PI * Math.min(1, u / DRAG.draw)) ** 0.6 : 0; return D;
    },
    stop() { s = 0; D.arm = D.pull = 0; D.breath = Infinity; D.says = ''; } // a cut
  };
  return D;
}
