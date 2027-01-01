// Lying down for the whole ride: a rider who hangs over the tail of a short board with his legs in the water behind it. docs/RIDE.md, "Bodyboard".
import { G, RHO, clamp, mix, smooth, cross, copy, toWorld } from './math.js'; import { look } from './eyes.js';
import { faceTurn } from './frame.js';
export const LIE = { mass: 80, height: 1.8 }; // the rider whose sizes the numbers of lying were first written for; others go by mass and height
// Sitting astride. word: under this speed the button says so, and again no more over that one, m/s; past: the same once the wave has gone on without him: nobody rides on from there, and the sooner he is low the better he stays on a board that skids; foam: and with no more air than that in the water under his board; down: s from standing to his seat [A]; turn: s from belly to seat and back [A]; high: his centre of mass over the deck, legs hanging (from Winter's segment masses: 0.24 m); back: so far behind the place where the still board lies level, so that the nose comes up a little, as they all sit [A]; lean: how far he can carry his middle over his seat by bending his back, fore and aft and to the side, m [A: 0.4 m of trunk over the hips, 20 to 25 degrees; to the side his hands on the rails carry him too, and no farther out than those are]; firm: how much of that he uses, m per rad that the board tips and per rad/s, along it, and sway across it; nose: how far up he lets the nose stand, rad, on a board that floats him by itself, and what is added on one that floats nothing; hinge: share of the board's tilt that his hips take up, so that his back stays upright [A]; legs: what thighs and shanks astride of it add to the board's inertia, kg m2 about its three axes (8 kg a thigh 0.2 m out, 4.9 kg a shank and foot at SHANK.at, for 80 kg; Winter); press: how he steadies it with his feet against the water, N m per rad and per rad/s, and the most: 40 N a foot at 0.36 m, a fraction of what a treading leg gives; hips: for so many s his trunk can take a push up in its swing; with at most so many N m on his feet, where the roll of the board is the stretch of his back and hips, and so many on his seat, where it is the bend to the side; N m per rad/s to calm the board; the most swing his trunk takes up, N m s (some 10 kg m2 at 3 rad/s), and the s in which he gives it back [A]
export const SIT = { word: [3.5, 4.2], past: [7, 8], foam: [0.1, 0.2], down: 0.8, turn: 0.9, high: 0.24, back: 0.12, lean: [0.16, 0.25], firm: [0.7, 0.25], sway: [0.9, 0.2], nose: [0.12, 0.45], hinge: 0.7, legs: [2.8, 2.6, 1.6], press: [150, 20, 30], hips: [0.3, 250, 150, 60, 30, 0.6] }, SHANK = { at: [0.22, -0.27, 0.36], volume: 0.0048, high: 0.44, area: [0.045, 0.012, 0.045], drag: 1.1 }; // SHANK: shank and foot of one leg that hangs in the water: its middle, from his seat (ahead, over the deck, out), m; m3, 6 % of his mass (Winter); how long it hangs down, m; what it shows to the water along each way of the board, m2, and the drag coefficient of a cylinder across the flow (Hoerner)
const THIN = 0.05, THIGH = 0.22, SHIN = 0.28, APART = 0.045, SPREAD = 0.1, FRICTION = 0.004, BLUNT = 0.6, HOLD = 0.2; // of the height: thickness of a shin, hip to knee, knee to toes, half the distance between the legs, how much further out one leg alone is put down; friction; force coefficient of a leg across the flow, air behind it; how much one leg can hold against the water, in weights. All [A]
const REST = 0.35, PARTS = 3;
// How far each leg is dug in, 0 (trailing at the surface) to 1: both by crouch, one more by twist (right with +1). Below the crouch at rest he lifts them out.
export const dig = (I, side) => clamp((I.crouch - REST) / (1 - REST) + Math.max(0, I.twist * side), 0, 1);
const digs = (k, I, side) => k.gear.lies.child ? clamp((I.crouch - REST) / (1 - REST) + Math.max(0, I.twist * side * CHILD.leg), 0, 1) : dig(I, side);
// Water on the legs behind him: across the leg it pushes, along the leg it rubs. The force acts on him, and through his hips on the board.
export function trail(k, I) {
  const { T, r, vb, wb, sheet: S, g } = k, H = r.height, D = THIN * H, x0 = k.footX() + k.u[0] - r.hips * H, y0 = k.deck + (k.gear.lies.body ? k.gear.lies.y : 0.04), tail = k.org[0] - k.gear.board.length / 2, o = 40, F = T.Fo, lift = clamp((REST - I.crouch) / REST, 0, 1); k.legDrag = 0; if (k.dry) return;
  for (const side of [-1, 1]) {
    const down = digs(k, I, side), a = mix(0.12, 1.4, down) - 0.3 * lift /* the shin, against the deck */, c = Math.cos(a), s = Math.sin(a), z = side * (APART + SPREAD * Math.max(0, down - digs(k, I, -side))) * H, xk = x0 - THIGH * H, ds = SHIN * H / PARTS; let fx = 0, fy = 0, fz = 0, mx = 0, my = 0, mz = 0;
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
export const ARMS = { pull: [0.14, 0.62], mean: 115, gone: [1.8, 4.5], beat: [28, 13], most: 60, down: 0.25, out: 0, under: 0, deep: 0.3, from: 0.85, to: -0.05, arm: 0.05, trunk: [1.2, 12], early: 0.24, share: 1.4 };
export const beatOf = U => Math.min(ARMS.most, ARMS.beat[0] + ARMS.beat[1] * Math.max(0, U)) / 60; // cycles a second
// Prone surfboard steering [estimates]. Radians, seconds, metres, + right.
// Shift the weight and widen the outside pull without changing its thrust.
// At 12 cm the drawn wrist stays underwater through the middle of the
// pull, even across a wide board. See tests/play/paddling.test.mjs.
export const VEER = { most: 0.06, near: 0.5, calm: 0.3, from: 0.15, keeps: 0.3, follows: 0.5, wide: 0.12, lean: 0.03 };
export function veers(k, I, hands) {
  if (!k.free || I.line == null || I.look !== null || k.tow || k.lost || k.kind !== 'surf' || k.foil || k.gear.lies ||
      !(k.mode === 'prone' || k.mode === 'popup' && !k.down && k.fromMount === 'prone')) return k.veer = null;
  const { R, frame: F, h } = k, x = I.line, sign = Math.sign(x);
  const s = k.veer ??= { n: [0,0,0], t: [0,0,0], ask: 0, got: 0, rate: 0, raw: 0,
    act: 0, share: 0, gain: 0, arm: 0, contact: 0, projection: 0 };
  const previous = s.contact * s.projection;
  // The same wetted fraction as the stroke model. Fade near a vanishing
  // projected nose, where lay() retains its previous axes.
  s.contact = k.dry ? 0 : smooth(0, 0.05, k.hull.wetted);
  s.projection = smooth(1e-6, 0.2, R[0]*F.t[0] + R[3]*F.t[1] + R[6]*F.t[2]);
  const support = s.contact * s.projection;
  const delta = previous && support ? faceTurn(s.n, s.t, F) : NaN;
  copy(s.n, F.n);
  copy(s.t, F.t);
  s.gain = Math.min(1, Math.abs(x) / VEER.from);
  s.share = hands;
  s.ask = VEER.most * x;
  // Offset from the recent direction carried on this face. Never integrate
  // an airborne gap or differentiate a stale sample after landing.
  const decay = Math.exp(-h / mix(VEER.keeps, VEER.follows, s.gain));
  s.got = Number.isFinite(delta) ? (s.got + delta) * decay : 0;
  s.rate = Number.isFinite(delta) ? delta / h : 0;
  s.raw = (s.ask - s.got - VEER.calm * s.rate) / VEER.near;
  s.act = hands * support * s.gain * clamp(s.raw, Math.min(0, sign), Math.max(0, sign));
  s.arm = 0;
  return s;
}
// Signed extra offset of the outside pull (m). Keep the target between pulls
// for the drawing. The moment uses it only during the loaded part of the stroke.
export const outsidePull = steer => -VEER.wide * steer;
const reach = (g, steer) => Math.max(0, g * outsidePull(steer));
// What the arms do to his roll at a point of the stroke, N m: a pull presses down on its side as the hand goes in, the arm in the air weighs on the other.
function rolls(stroke, most, z, mass, steer) { const A = ARMS, [a, b] = A.pull; let m = 0; for (const g of [1, -1]) { const p = (stroke + (g < 0 ? 0.5 : 0)) % 1, s = (p - a) / (b - a); if (s > 0 && s < 1) m -= g * (z + reach(g, steer) - A.under * Math.sin(Math.PI * s)) * most * A.down * Math.sin(Math.PI * s) * Math.cos(Math.PI * s); else if (s >= 1) m += g * z * A.arm * mass * G * Math.sin(Math.PI * (p - b) / (1 - b)); } return m; }
// The moment of his arms about his middle, on top of the thrust that is returned, N. rests: 0..1, how far the arms do something else (play/lineup.js).
export function paddle(k) {
  const steer = k.veer?.act ?? 0;
  const { T, R, h } = k, A = ARMS, U = Math.max(0, k.U), on = k.rests ? 1 - k.rests : 1; k.stroke = (k.stroke || 0) + h * beatOf(k.U); k.pulls = clamp((A.gone[1] - U) / (A.gone[1] - A.gone[0]), 0, 1) * on; if (!(k.hull.wetted > 0.05) || k.lost) k.pulls = 0; let push = 0; k.meets = 0; copy(k.strokes, [0, 0, 0]); if (!k.pulls) return 0;
  const [a, b] = A.pull, most = A.mean * Math.PI / (4 * (b - a)) * k.pulls, z = k.gear.board.beam / 2 + A.out, M = T.a; M[0] = M[1] = M[2] = 0;
  k.meets = -A.share * rolls(k.stroke + A.early * beatOf(k.U), most, z, k.r.mass * k.pulls, steer) / (k.r.mass * G); /* m to the side */ M[0] = rolls(k.stroke, most, z, k.r.mass * k.pulls, steer);
  for (const g of [1, -1]) { const p = (k.stroke + (g < 0 ? 0.5 : 0)) % 1, s = (p - a) / (b - a);
    if (s > 0 && s < 1) {
      const f = most * Math.sin(Math.PI * s), up = f * A.down * Math.cos(Math.PI * s);
      const x = mix(A.from, A.to, s), extra = reach(g, steer);
      if (k.veer && f > 0) k.veer.arm = g * extra;
      push += f; M[1] += g * (z + extra - A.under * Math.sin(Math.PI * s)) * f; M[2] += x * up + A.deep * f;
    }
  }
  toWorld(R, M, T.b); copy(k.strokes, T.b); for (let i = 0; i < 3; i++) T.Mo[i] += T.b[i]; return push;
}
// Kicking: thrust falls evenly from standing still to the speed at which the feet no longer outrun the water. wet: share of the hull in the water.
export const kick = (r, U, stroke, wet) => wet * r.kick[0] * (1 + 0.5 * Math.sin(2 * Math.PI * 2 * stroke)) * clamp(1 - Math.max(0, U) / r.kick[1], 0, 1);

// For a small child to play: help for her, not physics (docs/RIDE.md, "Bodyboard: for a small child"). She holds on with both hands, a hand rights her board, and the thumb leans her, and without one she leans to keep her course along the wave; the water that carries her is everybody's.
// right: N m per rad and per (rad/s) with which the board is brought back, or to the lean she asks for; turn: the same about its own axis: only below `slow` or in foam that covers her, where a rail has nothing to bite on, and gone altogether while it planes; rest: rad off straight in that she steers for without a thumb, along, back: with the thumb pushed a little, along the wave and against it; lean: rad that she leans the board, at most to keep her course, and with a full thumb, for as long as it is held: the board turns because the water pushes on the rail that goes in, and her inside leg drags (trail above), no twist about its own axis as long as it planes; even: the power of the thumb that the lean goes with: half a thumb arrives here as a quarter (touch.js), and the first of the lean does little; from: how much of it it takes until the thumb has the lean for itself; leg: how much deeper than others she digs her inside leg in: the nose comes round sooner, which swings out first when the rail bites behind her; quick: m/s over the water above which a full thumb leans her less, and by how much per m/s, never less than half; far: rad off straight in where she comes upright again and, past it, leans back, so that a thumb held down takes her neither over the back nor straight in at once: along the wave near the crest and well in front of it, back in front of it and near the crest; nose: rad that she arches her back and holds the nose higher when she comes down fast, over 8 to 10 m/s, on to water flatter than this sine and heads within so many rad of straight in: else it dug in there, and at Pipeline she went from 10 to 3 m/s in half a second; along the wave it would only brake her; cut: rad further back that she may turn while the push is new (until `tires` is over): so a cutback goes past straight in, as it should, and then she comes round to it again; without it she came upright before the rail had bitten, and at Waimea the water turned her with a quarter of g instead of a half; ease: rad before `far` over which she comes upright, for a push just begun and for a thumb long held: she throws herself into the cut, and then lies easy on the rail, or she rocks from side to side about that angle; tires: s for which the thumb is held before the first gives way to the second, and how long that takes; room: how far in front of the crest she has to be for the wider ones, over how much it goes, both in sizes of the wave, and how far ahead she sees; ease: rad before that over which she comes upright; keen: per rad that she is off her course, calm: s of turning that she sees ahead; path: at these two places she counts not by where the nose points but this share of the way to where she goes, along the wave (only well in front of the crest) and back, and then looks no more than so many s of turning ahead: the nose swings as the board skids, and by it alone her lean came and went under a thumb held still; light: where the water under her falls steeply (steep: how much, as the sine, a mean over half a second) she corrects her course with only this share of keen, but not where she is slow (pace, m/s), damp: s of turning she sees ahead then: with the same hand everywhere she leaned against every swing just as it came back, and at Waimea her nose went 80 degrees to and fro with no thumb at all; brake: most of her legs that goes in, so that a thumb held down slows her but does not take the wave from her; slow: m/s over the water between which that help goes, her lean comes, and below which she turns down to find her speed again; fist: so much firmer than her own grip; vest: N that hold her up at the surface, more for every m that she is under, and at most, half on her and half on the board that she holds: she pops up like a cork; under, over, slips: s that she may be deep under, upside down, or torn at, before she lets go arms: m from her place on the board at which her arms are straight and the board can go no farther; N they hold, far more than a child can, and that is the help: with half of it the white water at Waimea takes the board from her in every third ride; 1/s, how fast she gets back to it.
export const CHILD = { right: [400, 60], turn: [600, 50], along: 0.9, rest: 1.0, back: -0.6, lean: [0.5, 0.6], keen: 1.5, calm: 0.25, light: 0.27, steep: [0.14, 0.2], pace: [5, 7], damp: 0.4, far: [0.2, 1.1, -0.2, -0.9], room: [0.3, 0.4, 1.2], ease: [0.3, 1.2], tires: [0.5, 1.2], path: [0.5, 0.5, 0.12], quick: [12, 0.02], cut: 0.4, nose: [0.16, 0.24, 0.6], even: 0.25, from: 0.1, leg: 2, brake: 0.5, slow: [2.5, 5], fist: 4, arms: [0.4, 2000, 5], vest: [80, 900, 1500], under: 3, over: 1.2, slips: 1 };
export function guide(k, I, A, b) {
  if (!(k.n % 48)) look(k, k.t0 + k.n * k.h);
  k.falls = (k.falls ?? 0.2) + (Math.hypot(k.pa[k.SHEET].n[0], k.pa[k.SHEET].n[2]) - (k.falls ?? 0.2)) * (1 - Math.exp(-k.h / 0.5));
  const { R, sheet: S, wb, h } = k, C = CHILD, s = k.side0 || Math.sign(I.roll + 0.5 * I.twist), x = clamp(I.roll + 0.5 * I.twist, -1, 1) * s; k.leant = Math.abs(x) > 0.1 && !(k.leant * x < 0) ? (k.leant || 0) + Math.sign(x) * h : 0; const fast = clamp(((k.U ?? 9) - C.slow[0]) / (C.slow[1] - C.slow[0]), 0, 1); let to = x > 0 ? mix(C.rest, C.along, x) : mix(C.rest, C.back, -x); if (!k.side0) to = C.along * x; /* set off straight: as the thumb says, from the middle */ to = s * mix(clamp(to, -0.3, 0.3), to, fast);
  const now = Math.atan2(R[6], R[0]), off = Math.atan2(Math.sin(to - now), Math.cos(to - now)), w = clamp((k.pa[k.SHEET].n[1] - 0.2) / 0.3, 0, 1) * 0.7; let n0 = w * S[0] + (1 - w) * R[3], n1 = w * S[1] + (1 - w) * R[4], n2 = w * S[2] + (1 - w) * R[5]; const l = Math.hypot(n0, n1, n2) || 1; n0 /= l; n1 /= l; n2 /= l;
  const flat = Math.hypot(n0, n2) || 1e-9, turn = Math.atan2(flat, n1) / flat, spin = wb[0] * R[3] + wb[1] * R[4] + wb[2] * R[5], sea = k.sight, high = sea?.on ? clamp((sea.ahead + C.room[2] * sea.gain - C.room[0]) / C.room[1], 0, 1) : 1, clear = x > 0 ? high : 1, path = Math.atan2(k.V[2] - k.pa[k.SHEET].u[2], k.V[0] - k.pa[k.SHEET].u[0]) - now, on = s * (now + (x > 0 ? C.path[0] : C.path[1]) * clear * Math.atan2(Math.sin(path), Math.cos(path)) - mix(C.calm, C.path[2], clear) * spin), nose = C.nose[0] * clamp(((k.U ?? 9) - 8) / 2, 0, 1) * clamp((C.nose[1] - Math.hypot(k.pa[k.SHEET].n[0], k.pa[k.SHEET].n[2])) / 0.08, 0, 1) * clamp((C.nose[2] - Math.abs(now)) / 0.3, 0, 1), tired = clamp((Math.abs(k.leant) - C.tires[0]) / C.tires[1], 0, 1), left = x > 0 ? mix(C.far[0], C.far[1], high) - on : on - mix(C.far[3], C.far[2], high) + C.cut * (1 - tired), full = C.lean[1] * clamp(1 - C.quick[1] * ((k.U ?? 9) - C.quick[0]), 0.5, 1), lean = mix(clamp(C.keen * mix(1, C.light, clamp(((k.falls ?? 0.2) - C.steep[0]) / (C.steep[1] - C.steep[0]), 0, 1) * clamp(((k.U ?? 9) - C.pace[0]) / (C.pace[1] - C.pace[0]), 0, 1)) * off + C.damp * spin, -1, 1) * C.lean[0], s * Math.sign(x) * Math.abs(x) ** C.even * full * clamp(left / mix(C.ease[0], C.ease[1], tired), -1, 1), clamp(Math.abs(x) / C.from, 0, 1)) * fast, help = 1 - fast * (1 - clamp((k.soaked || 0) * 2, 0, 1)), e = [turn * n2 + lean, clamp(-off, -1, 1), -turn * n0 + 0.07 + nose]; // e: how far to turn about each of the board's axes; +y turns the nose to the left
  for (let i = 0; i < 3; i++) { const [K0, D0] = i === 1 ? C.turn : C.right, K = i === 1 ? K0 * help : K0, D = i === 1 ? D0 * help : D0; b[3 + i] += h * (K * (e[i] - h * wb[i]) - D * wb[i]); A[21 + 7 * i] += h * (D + h * K); }
  const up = h * cork(k) / 2; for (let i = 0; i < 3; i++) b[i] += up * R[3 + i];
}
export const cork = k => { const w = k.wbs[3], [a, m, most] = CHILD.vest; return w.ok && k.wa[3].ok ? Math.min(most, a * clamp(0.5 - w.d / 0.4, 0, 1) + m * Math.max(0, -w.d - 0.2)) : 0; };
