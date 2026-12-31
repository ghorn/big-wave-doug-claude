// A rider who sits: on a ski, in a kayak, on the edge of a dinghy. Tells the figure (body.js) every limb: its mode 'fallen' takes them all as given. Places are in the craft's own axes, x to the bow, y up, z to starboard.
import { qrot, qmul, qaxis } from '../play/body.js';
import type { Asked, Figure } from '../play/body.js';
interface Held { p: number[]; q: number[] }
export interface Limb { hand: number[]; foot: number[]; elbow: number[]; knee: number[]; points: number; toes: number; palm?: number[] }
export interface Sits { hips: number[]; turn?: number; fore?: number; side?: number; twist?: number; back?: number; shrug?: number; grips?: number; free?: boolean; right: Limb; left: Limb; look?: number[] | null; mood?: string; effort?: number }
type Seat = Asked & { hands: (number[] | null)[]; q: number[]; hips: number[]; limbs: Partial<Record<'hand' | 'foot' | 'footQ' | 'knee' | 'elbow' | 'palm', number[][]>> & { chest?: number[]; look?: number[]; shrug?: number; curl?: number; toes?: number }; sit?(t: number, held: Held, s: Sits): Seat }
const Z = [0, 0, 1], X = [1, 0, 0], Y = [0, 1, 0], norm = (v: number[]) => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const AWAY = { p: [0, -900, 0], q: [0, 0, 0, 1] }; // a glass that some hold in the hand stays ashore
export function createSeat(man: Figure) {
  const stance = man.stance, { J, L, hips: H0 } = man.rig, size = man.rig.size || 1, arm = (L.up + L.fore) * 0.93, WRIST = 0.075 / (size || 1);
  const o: Seat = { mode: 'fallen', t: 0, q: [0, 0, 0, 1], hips: [0, 0, 0], mood: 'calm', effort: 0, hands: [null, null], limbs: {}, cup: AWAY }, front = stance < 0 ? 'R' : 'L';
  // s: { hips, turn: rad which way his hips face (0: the bow, + to starboard), fore: rad his trunk leans ahead, side: to starboard, twist: his chest turned further to starboard, right, left: { hand, foot, elbow, knee: which way they point, toes: rad down }, look: a place in the world or null, grips: 0 open to 1, free: his hands need not reach what they are told }
  o.sit = (t: number, { p, q }: Held, s: Sits) => {
    // both hands on something: he leans toward it until his arms are long enough; the wrist stays short of what the hand holds
    let fore = s.fore || 0; const c = Math.cos(s.turn || 0), n = Math.sin(s.turn || 0), hold = (l: Limb) => { if (!l.hand || s.free) return l.hand; const S = [s.hips[0], s.hips[1] + 0.42, s.hips[2]], d = l.hand.map((x, i) => x - S[i]), m = Math.hypot(...d) || 1; return l.hand.map((x, i) => x - d[i] / m * WRIST + (i === 1 ? 0.02 : 0)); }, HR = hold(s.right), HL = hold(s.left); if (!s.free) for (let i = 0; i < 14; i++) { let far = 0; for (const [h, g] of [[HR, 1], [HL, -1]] as [number[] | null, number][]) if (h) { const up = (J.shoulder[1] - H0[1]) * size, x = Math.sin(fore) * up, y = Math.cos(fore) * up, a = s.side || 0, w = s.twist || 0, z = g * J.shoulder[2] * size, X1 = x - z * Math.sin(w), Z1 = z * Math.cos(w) + y * Math.sin(a), Y1 = y * Math.cos(a) - z * Math.sin(a); far = Math.max(far, Math.hypot(h[0] - s.hips[0] - (X1 * c - Z1 * n), h[1] - s.hips[1] - Y1, h[2] - s.hips[2] - (X1 * n + Z1 * c)) - arm * size); } if (far <= 0) break; fore += 0.07; }
    const at = (v: number[]) => { const w = qrot(q, v); return [p[0] + w[0], p[1] + w[1], p[2] + w[2]]; }, own = qmul(q, qaxis(Y, -(s.turn || 0))); o.t = t; o.hips = at(s.hips); const back = s.back || 0; // back: how far the pelvis itself leans back, rad
    o.q = qmul(own, qmul(qaxis(X, 0.5 * (s.side || 0)), qaxis(Z, back))); const L = o.limbs; L.chest = qmul(own, qmul(qaxis(X, s.side || 0), qmul(qaxis(Y, -(s.twist || 0)), qaxis(Z, -fore)))); L.shrug = s.shrug || 0; L.curl = s.grips ?? 1; L.look = [1, 0.12, 0]; const H = o.hips, i = [-o.q[0], -o.q[1], -o.q[2], o.q[3]];
    L.foot = []; L.footQ = []; L.knee = []; L.elbow = []; L.palm = [];
    for (const k of [0, 1]) { const S = (k === 0) === (front === 'L') ? 'L' : 'R', g = S === 'R' ? 1 : -1, l = S === 'R' ? s.right : s.left; { const h = S === 'R' ? HR : HL; o.hands[k] = h ? at(h) : null; }; const f = at(l.foot), d = qrot(i, [f[0] - H[0], f[1] - H[1], f[2] - H[2]]); L.foot[k] = [d[0], d[1], g * d[2]]; L.footQ[k] = qmul(q, qmul(qaxis(Y, -(l.points || 0)), qaxis(Z, -(l.toes || 0)))); L.knee[k] = qrot(q, norm(l.knee)); L.elbow[k] = qrot(q, norm(l.elbow)); L.palm[k] = l.palm || [0.3, -1, 0]; }
    o.head = s.look || null; o.mood = s.mood || 'calm'; o.effort = s.effort || 0; return o;
  };
  return o as Seat & Required<Pick<Seat, 'sit'>>;
}
// Off it he swims, or lies as the water has him: a pose for the same figure
export const swims = (o: Asked, t: number, com: ArrayLike<number>, heading: number, effort: number): Asked => { o.mode = 'swim'; o.t = t; o.hips = [com[0], com[1] - 0.02, com[2]]; o.q = [0, Math.sin(-heading / 2), 0, Math.cos(heading / 2)]; o.effort = effort; o.hands = [null, null]; o.feet = null; o.limbs = null; o.cup = AWAY; return o; };
