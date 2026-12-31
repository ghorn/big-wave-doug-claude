// Under a wave with his board in his hands (src/ride/under.js, pose.hug): how his back and his legs are. He lies along the board as when he paddles, but at arm's length from the deck: above it when he presses it under, below it when it is rolled over, for then the deck looks down. Pressing it under he has one knee on it and the other leg in the air.
// Where his hands and his hips are, rails() in gear.js says: his hands have the rails all the while, and his hips are as near as his arms are long.
//   const H = createHold(q); H.bends(over, size) -> rad; H.step(dt, { how, q, hips, over, bend, size, stance }) -> { q, feet, effort }     q: turn of the board; hips; over: how far they are over the deck, m. createHold's q: how he was turned before
import { qrot, qmul } from './body.js';
const TURNS = 0.15, ARM = 0.40; // s in which he turns to lie along the board; m from the deck to his middle from where on he bends down to it, his arms being too short
export function createHold(from: number[]) {
  const turn = [...from], out: Looks = { q: [0, 0, 0, 1], feet: null, effort: 0 };
  return { bends: (over: number, size = 1) => Math.min(0.7, Math.max(0, (over - ARM * size) / 0.5)), step(dt: number, { how, q, hips, over, bend = 0, size = 1, stance = 1 }: Held): Looks {
    const X = qrot(q, [1, 0, 0]), Y = qrot(q, [0, 1, 0]), Z = qrot(q, [0, 0, 1]), at = (o: number[], x: number, y: number, z: number) => o.map((v, i) => v + X[i] * x + Y[i] * y + Z[i] * z);
    const k = 1 - Math.exp(-dt / TURNS * 3), same = turn.reduce((s, v, i) => s + v * q[i], 0) < 0 ? -1 : 1; let l = 0; for (let i = 0; i < 4; i++) { turn[i] += (q[i] * same - turn[i]) * k; l += turn[i] ** 2; } l = Math.sqrt(l) || 1; for (let i = 0; i < 4; i++) turn[i] /= l;
    const duck = how === 'duck', kneels = duck ? Math.min(1, Math.max(0, (over / size - 0.25) / 0.2)) : 0, knee = at(hips, (-0.88 + 0.48 * kneels) * size, (0.03 + 0.03 * kneels) * size, 0.12 * stance), leg = at(hips, -0.84 * size, (0.05 + 0.25 * kneels) * size, -0.10 * stance);
    out.q = qmul(turn, [0, 0, -Math.sin(bend / 2), Math.cos(bend / 2)]); out.feet = duck ? [leg, knee] : null; out.effort = duck ? 0.3 : 0.5; return out;
  } };
}
// How he has it: 'duck' presses it under, 'turtle' and 'up' lie below it
export interface Held { how?: string | null; q: number[]; hips: number[]; over: number; bend?: number; size?: number; stance?: number }
interface Looks { q: number[]; feet: number[][] | null; effort: number }
