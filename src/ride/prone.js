// Lying down for the whole ride: a rider who hangs over the tail of a short board with his legs in the water behind it. docs/RIDE.md, "Bodyboard".
import { G, RHO, clamp, mix, cross, copy, toWorld } from './math.js';
export const LIE = { mass: 80, height: 1.8 }; // the rider whose sizes the numbers of lying were first written for; others go by mass and height
const THIN = 0.05, THIGH = 0.22, SHIN = 0.28, APART = 0.045, SPREAD = 0.1, FRICTION = 0.004, BLUNT = 0.6, HOLD = 0.2; // of the height: thickness of a shin, hip to knee, knee to toes, half the distance between the legs, how much further out one leg alone is put down; friction; force coefficient of a leg across the flow, air behind it; how much one leg can hold against the water, in weights. All [A]
const REST = 0.35, PARTS = 3;
// How far each leg is dug in, 0 (trailing at the surface) to 1: both by crouch, one more by twist (right with +1). Below the crouch at rest he lifts them out.
export const dig = (I, side) => clamp((I.crouch - REST) / (1 - REST) + Math.max(0, I.twist * side), 0, 1);
// Water on the legs behind him: across the leg it pushes, along the leg it rubs. The force acts on him, and through his hips on the board.
export function trail(k, I) {
  const { T, r, vb, wb, sheet: S, g } = k, H = r.height, D = THIN * H, x0 = k.footX() + k.u[0] - r.hips * H, y0 = k.deck + (k.gear.lies.body ? k.gear.lies.y : 0.04), tail = k.org[0] - k.gear.board.length / 2, o = 40, F = T.Fo, lift = clamp((REST - I.crouch) / REST, 0, 1); k.legDrag = 0; if (k.dry) return;
  for (const side of [-1, 1]) {
    const down = dig(I, side), a = mix(0.12, 1.4, down) - 0.3 * lift /* the shin, against the deck */, c = Math.cos(a), s = Math.sin(a), z = side * (APART + SPREAD * Math.max(0, down - dig(I, -side))) * H, xk = x0 - THIGH * H, ds = SHIN * H / PARTS; let fx = 0, fy = 0, fz = 0, mx = 0, my = 0, mz = 0;
    for (let i = 0; i < PARTS; i++) { const l = (i + 0.5) * ds, x = xk - c * l, y = y0 - s * l; if (x > tail) continue; const d = S[3] - (S[0] * x + S[1] * y + S[2] * z), wet = clamp(0.5 + d / D, 0, 1); if (wet <= 0) continue;
      const u = vb[0] + wb[1] * z - wb[2] * y - (g[o + 4] + g[o + 14]) / 2, v = vb[1] + wb[2] * x - wb[0] * z - (g[o + 5] + g[o + 15]) / 2, w = vb[2] + wb[0] * y - wb[1] * x - (g[o + 6] + g[o + 16]) / 2, t = -(u * c + v * s), nx = u + t * c, ny = v + t * s, sq = Math.sqrt(nx * nx + ny * ny + w * w), q = -0.5 * RHO * BLUNT * D * ds * wet * sq, p = 0.5 * RHO * FRICTION * Math.PI * D * ds * wet * Math.abs(t) * t;
      const X = q * nx + p * c, Y = q * ny + p * s, Z = q * w; fx += X; fy += Y; fz += Z; mx += y * Z - z * Y; my += z * X - x * Z; mz += x * Y - y * X; }
    const n = Math.hypot(fx, fy, fz), most = HOLD * r.mass * G, f = n > most ? most / n : 1; if (!(n > 0)) continue; /* more than that and the leg gives way */ T.a[0] = f * fx; T.a[1] = f * fy; T.a[2] = f * fz; k.legDrag -= T.a[0];
    // T.Mo is about his centre of mass; the moments above are about the board's.
    toWorld(k.R, T.a, T.w); for (let i = 0; i < 3; i++) { F[i] += T.w[i]; T.b[i] = k.Xr[i] - k.X[i]; } cross(T.b, T.w, T.e2 ||= [0, 0, 0]); T.a[0] = f * mx; T.a[1] = f * my; T.a[2] = f * mz; toWorld(k.R, T.a, T.w); for (let i = 0; i < 3; i++) T.Mo[i] += T.w[i] - T.e2[i];
  }
}
// Foam that overtakes him runs into the soles, hips and back of one who lies on a board: a blunt body end-on, as deep in it as the water stands over the deck. TRUNK: height and width of that end, in body heights; END: its force coefficient [A].
const TRUNK = [0.11, 0.19], END = 1;
export function shove(k) {
  if (k.dry) return; const { T, r, vb, wb, sheet: S, g, R } = k, H = r.height, x = k.footX() + k.u[0], y = k.deck, d = S[3] - (S[0] * x + S[1] * y), wet = clamp(d / (TRUNK[0] * H), 0, 1); if (wet <= 0) return;
  const w = g[(5 >> 1) * 20 + 4] - vb[0] + wb[2] * y; if (w <= 0) return; const q = 0.5 * RHO * END * TRUNK[0] * TRUNK[1] * H * H * wet * w * w * (1 - (k.soaked || 0)); for (let i = 0; i < 3; i++) T.Fo[i] += q * R[3 * i];
}
// Without a board he keeps himself level, rolls and arches with the arm ahead of him, his free hand and his legs. They push on the water, so the moment they can give grows with the speed (LIMB: N m standing still, and per (m/s)^2; at most) [A].
const LIMB = { still: 15, flow: 12, most: 150 };
export function limbsHold(k, I, lie) {
  const s = (k.r.whole ?? k.r.mass) / 80, U = k.U, most = s * Math.min(LIMB.most, LIMB.still + LIMB.flow * U * U) * k.hull.wetted ** 0.5, F = k.T.feet, roll = k.lat[2] - lie - 0.6 * I.roll, pitch = k.long[2] - (0.15 - 0.12 * I.fore);
  F[3] += clamp(-s * (200 * roll + 25 * k.lat[3]), -most, most); F[5] += clamp(-s * (400 * pitch + 80 * k.long[3]), -most, most);
}
// Paddling a surfboard, docs/RIDE.md, "Paddling": one arm pulls while the other comes forward. k.stroke counts whole cycles; the right arm goes in at 0, the left half a cycle later.
// pull: the part of its cycle in which a hand pulls; mean: N of thrust, both arms, over a cycle; gone: m/s from which the water outruns the hands, and at which nothing is left; beat: cycles a minute at no speed, and more for every m/s (36 at 0.6 m/s, 54 at 2 m/s, measured); most: cycles a minute; down: share of a pull that presses down as the hand goes in, and lifts water as it comes out; out: m from the rail to the middle of the hand and forearm, which go in and come out beside it; under: m further in, under the board, in the middle of the pull; deep: m under the deck; from, to: m before his hips where a pull begins and ends; arm: share of his weight in one arm, borne by him while it is out of the water; trunk: kg m2 of a man of 80 kg who lies on the deck and turns with it, about his long axis and about the vertical one; early: s ahead of a stroke that his weight goes over against it, for he knows his own strokes, and it takes so long to get there; share: how much of their rolling he meets; more than all of it, because the pull on one side also turns the board, and the water then rolls it the same way.
export const ARMS = { pull: [0.14, 0.62], mean: 95, gone: [1.8, 4.5], beat: [28, 13], most: 60, down: 0.25, out: 0, under: 0.1, deep: 0.2, from: 0.85, to: -0.05, arm: 0.05, trunk: [1.2, 12], early: 0.24, share: 1.4 };
export const beatOf = U => Math.min(ARMS.most, ARMS.beat[0] + ARMS.beat[1] * Math.max(0, U)) / 60; // cycles a second
// What the arms do to his roll at a point of the stroke, N m: a pull presses down on its side as the hand goes in, the arm in the air weighs on the other.
function rolls(stroke, most, z, mass) { const A = ARMS, [a, b] = A.pull; let m = 0; for (const g of [1, -1]) { const p = (stroke + (g < 0 ? 0.5 : 0)) % 1, s = (p - a) / (b - a); if (s > 0 && s < 1) m -= g * (z - A.under * Math.sin(Math.PI * s)) * most * A.down * Math.sin(Math.PI * s) * Math.cos(Math.PI * s); else if (s >= 1) m += g * z * A.arm * mass * G * Math.sin(Math.PI * (p - b) / (1 - b)); } return m; }
// The moment of his arms about his middle, on top of the thrust that is returned, N. rests: 0..1, how far the arms do something else (play/lineup.js).
export function paddle(k) {
  const { T, R, h } = k, A = ARMS, U = Math.max(0, k.U), on = k.rests ? 1 - k.rests : 1; k.stroke = (k.stroke || 0) + h * beatOf(k.U); k.pulls = clamp((A.gone[1] - U) / (A.gone[1] - A.gone[0]), 0, 1) * on; if (!(k.hull.wetted > 0.05) || k.lost) k.pulls = 0; let push = 0; k.meets = 0; copy(k.strokes, [0, 0, 0]); if (!k.pulls) return 0;
  const [a, b] = A.pull, most = A.mean * Math.PI / (4 * (b - a)) * k.pulls, z = k.gear.board.beam / 2 + A.out, M = T.a; M[0] = M[1] = M[2] = 0;
  k.meets = -A.share * rolls(k.stroke + A.early * beatOf(k.U), most, z, k.r.mass * k.pulls) / (k.r.mass * G); /* m to the side */ M[0] = rolls(k.stroke, most, z, k.r.mass * k.pulls);
  for (const g of [1, -1]) { const p = (k.stroke + (g < 0 ? 0.5 : 0)) % 1, s = (p - a) / (b - a);
    if (s > 0 && s < 1) { const f = most * Math.sin(Math.PI * s), up = f * A.down * Math.cos(Math.PI * s), x = mix(A.from, A.to, s); push += f; M[1] += g * (z - A.under * Math.sin(Math.PI * s)) * f; M[2] += x * up + A.deep * f; } }
  toWorld(R, M, T.b); copy(k.strokes, T.b); for (let i = 0; i < 3; i++) T.Mo[i] += T.b[i]; return push;
}
// Kicking: thrust falls evenly from standing still to the speed at which the feet no longer outrun the water. wet: share of the hull in the water.
export const kick = (r, U, stroke, wet) => wet * r.kick[0] * (1 + 0.5 * Math.sin(2 * Math.PI * 2 * stroke)) * clamp(1 - Math.max(0, U) / r.kick[1], 0, 1);

// For a small child to play: help for her, not physics (docs/RIDE.md, "Bodyboard: for a small child"). She holds on with both hands, a hand rights her board, and the thumb says where to go, and she leans for it; the water that carries her is everybody's.
// right: N m per rad and per (rad/s) with which the board is brought back, or to the lean she asks for; turn: the same about its own axis: only below `slow` or in foam that covers her, where a rail has nothing to bite on, and gone altogether while it planes; along, rest, back: rad off straight in that she steers for with the thumb along the wave, with none, and against it; lean: rad about her course that she asks of the board, without a thumb and with a full one: the board turns because the water pushes on the rail that goes in, and her inside leg drags (trail above), no twist about its own axis as long as it planes; keen: per rad that she is off her course, calm: s of turning that she sees ahead, held: rad that a full thumb adds for as long as it is held; brake: most of her legs that goes in, so that a thumb held down slows her but does not take the wave from her; slow: m/s over the water between which that help goes, her lean comes, and below which she turns down to find her speed again; fist: so much firmer than her own grip; vest: N that hold her up at the surface, more for every m that she is under, and at most, half on her and half on the board that she holds: she pops up like a cork; under, over, slips: s that she may be deep under, upside down, or torn at, before she lets go
export const CHILD = { right: [250, 25], turn: [600, 50], along: 0.85, rest: 0.7, back: -0.6, lean: [0.3, 0.5], keen: 1.5, calm: 0.25, held: 0.15, brake: 0.5, slow: [2.5, 5], fist: 4, vest: [80, 900, 3000], under: 3, over: 1.2, slips: 1 };
export function guide(k, I, A, b) {
  const { R, sheet: S, wb, h } = k, C = CHILD, s = k.side0 || Math.sign(I.roll + 0.5 * I.twist), x = clamp(I.roll + 0.5 * I.twist, -1, 1) * s, fast = clamp(((k.U ?? 9) - C.slow[0]) / (C.slow[1] - C.slow[0]), 0, 1); let to = x > 0 ? mix(C.rest, C.along, x) : mix(C.rest, C.back, -x); if (!k.side0) to = C.along * x; /* set off straight: as the thumb says, from the middle */ to = s * mix(clamp(to, -0.3, 0.3), to, fast);
  const now = Math.atan2(R[6], R[0]), off = Math.atan2(Math.sin(to - now), Math.cos(to - now)), w = clamp((k.pa[k.SHEET].n[1] - 0.2) / 0.3, 0, 1) * 0.7; let n0 = w * S[0] + (1 - w) * R[3], n1 = w * S[1] + (1 - w) * R[4], n2 = w * S[2] + (1 - w) * R[5]; const l = Math.hypot(n0, n1, n2) || 1; n0 /= l; n1 /= l; n2 /= l;
  const flat = Math.hypot(n0, n2) || 1e-9, turn = Math.atan2(flat, n1) / flat, most = mix(C.lean[0], C.lean[1], Math.abs(x)), lean = clamp(clamp(C.keen * off + C.calm * (wb[0] * R[3] + wb[1] * R[4] + wb[2] * R[5]), -1, 1) * most + C.held * x * s, -most, most) * fast, help = 1 - fast * (1 - clamp((k.soaked || 0) * 2, 0, 1)), e = [turn * n2 + lean, clamp(-off, -1, 1), -turn * n0 + 0.07]; // e: how far to turn about each of the board's axes; +y turns the nose to the left
  for (let i = 0; i < 3; i++) { const [K0, D0] = i === 1 ? C.turn : C.right, K = i === 1 ? K0 * help : K0, D = i === 1 ? D0 * help : D0; b[3 + i] += h * (K * (e[i] - h * wb[i]) - D * wb[i]); A[21 + 7 * i] += h * (D + h * K); }
  const up = h * cork(k) / 2; for (let i = 0; i < 3; i++) b[i] += up * R[3 + i];
}
export const cork = k => { const w = k.wbs[3], [a, m, most] = CHILD.vest; return w.ok && k.wa[3].ok ? Math.min(most, a * clamp(0.5 - w.d / 0.4, 0, 1) + m * Math.max(0, -w.d - 0.2)) : 0; };
