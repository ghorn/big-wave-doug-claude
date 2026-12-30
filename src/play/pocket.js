// Behind the boat: how the rider keeps his place in the pocket by himself, with the help of Learn and Helped. He only leans and moves his weight over his feet, as every surfer there does; no force is added. docs/WAKE.md.
// He looks at the boat: a, metres ahead of the transom (he is behind it: negative), and e, metres to the surf side. The crest runs outward as it goes back, so the further back he is the further out he aims.
// Too fast, he puts weight on the back foot, the brake; too slow, on the front foot, the gas. So he comes to rest at the foot of the face.
// The numbers were found by trials on the wave with ballast 1.2, on the 5'0 board, in glassy water, for a thumb that is still, or carves with half and with all its travel, to either side. inn: the power that makes a thumb inward stronger; deep: how far on it goes in with half a thumb; back: his weight as he goes in, back or he runs up to the boat. free: how much of what holds him in place he lets go while the thumb turns him; gas: his weight goes back as he turns up, forward as he turns down; soft: how much of the way a light thumb asks for, against its share of a full one [fitted, not measured on riders].
const { atan, max, min, sin, abs } = Math, clamp = (x, a, b) => min(b, max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const POCKET = { out: 2.294, runs: 0.274, from: -5.79, place: 1.42, drift: 0.738, nose: 0.606, eases: 1.8, edge: 0.45, deep: 0.1, inn: 0.4, back: 0.3, at: -6.356, near: 0.022, front: -0.14, brake: 0.221, widens: -0.076, reach: 0.481, leans: -0.039, lean: 0.65, least: 0.042, free: 0.062, gas: 0.044, soft: 0.812, kick: 0.37 };
// The 9'2 longboard glides on less and answers later: with the numbers above it surged to and fro by more than a metre and tipped over
export const LONG = { out: 2.214, runs: 0.203, from: -5.785, place: 1.373, drift: 1.374, nose: 0.775, eases: 1.899, at: -6.711, near: 0.071, front: -0.228, brake: 0.435, widens: -0.038, reach: 0.6, leans: 0.08, lean: 0.65, least: 0.041, edge: 0.45, deep: 0.45, inn: 1, back: 0.044, free: 0, gas: 0, soft: 1, kick: 0 };
// and on a smaller wave it runs slower yet: his weight in the middle, a little nearer to the crest
export const LONG_SMALL = { ...LONG, out: 2, front: 0 };
// A smaller wave is steep in a narrower strip and pushes less outside it: its edge is nearer, and he leans less far
export const MEDIUM = { ...POCKET, out: 2.17, edge: 0.2, kick: 0.27, reach: 0.45 }, SMALL = { ...POCKET, out: 2.12, edge: 0.05, kick: 0.21, reach: 0.27 };
export const pocketOf = (board, load = 1.2) => board?.length > 2.3 ? load > 1.1 ? LONG : LONG_SMALL : load > 1.1 ? POCKET : load > 0.92 ? MEDIUM : SMALL; // m; how heavy the boat is, of src/wake.js
// A thumb that stays out goes on asking: after `from` s the place he aims for moves on that way, `goes` m each second. Half a thumb stops at the edge of the wave, `edge` m on; from `full` on it does not stop: whoever keeps on climbing meets the boat or goes over the crest, whoever keeps on running out loses the wave. Let go, and it is forgotten in about `fades` s [chosen]
export const ON = { from: 0.6, goes: 0.748, fades: 0.3, full: 0.75, most: 4, lasts: 0.8 };
export const travel = line => Math.sign(line) * Math.sqrt(min(1, abs(line))); // the controls square the way of the thumb, for fine steering on long waves. Here his place goes with the way itself, or half a thumb would be a quarter
const inward = (thumb, P) => thumb < 0 ? -(abs(thumb) ** P.inn) : thumb; // at rest his nose points out by a quarter of a radian: to go in he has to turn further, so half a thumb asks for more there
export function felt(who, thumb, dt, P = POCKET) { thumb = inward(thumb, P); // thumb: + to the surf side. held: m that the place has moved on; slow: the thumb as it was, for the lean at the moment it moves
  if (!(dt >= 0 && dt < 0.1)) { who.held = who.slow = who.since = 0; return; } const was = who.held || 0, on = abs(thumb) > 0.3 && was * thumb >= 0; who.since = on ? (who.since || 0) + dt : 0;
  const top = abs(thumb) < (thumb < 0 ? ON.full ** P.inn : ON.full) ? P.edge : ON.most; who.held = !on ? was * max(0, 1 - dt / ON.fades) : who.since < ON.from ? was : (was < 0 && top === P.edge ? -was > P.deep + 1e-9 : was > top) ? was * max(0, 1 - dt) : clamp(was + ON.goes * thumb * dt, thumb < 0 && top === P.edge ? -P.deep : -top, top); who.slow = (who.slow || 0) + (thumb - (who.slow || 0)) * min(1, dt / ON.lasts);
}
// who: { a, e, va: m/s he gains on the boat, ve: m/s he drifts to the surf side, heading: rad from the boat's, + to the surf side, bank: rad, + to the surf side, held, slow: of felt() }. side: 1 when the surf side is to starboard. I: the intent, with the player's own line and fore in it. Changes I.
export function pocket(I, who, side, P = POCKET) {
  const thumb = inward(travel(I.line || 0) * side, P); // + to the surf side. The thumb says where on the wave he wants to be, and he leans that way at once; the rest of the balance stays his own
  const go = thumb - (who.slow ?? thumb);
  const to = P.out + P.runs * max(0, P.from - who.a) + P.widens * who.va + P.reach * thumb * (P.soft + (1 - P.soft) * abs(thumb)) + (who.held || 0), pull = P.place * (to - who.e) - (1 - P.free * abs(thumb)) * (P.drift * who.ve + P.nose * 5 * sin(who.heading)), lean = clamp((atan(pull / 9.81) - P.eases * who.bank) / P.lean + P.leans * thumb * abs(thumb) + P.kick * go, -1, 1);
  const line = side * (abs(lean) < P.least ? 0 : lean), fore = clamp(P.front + (thumb < 0 ? P.back : P.gas) * thumb + P.near * (P.at - who.a) - P.brake * who.va, -1, 1);
  I.asks = 'lean'; I.line = line; I.roll = 0; I.look = null; I.fore = clamp((I.fore || 0) + (1 - min(1, abs(I.fore || 0) * 2)) * fore, -1, 1); return I;
}
export const START = { lead: 20, back: 3.4, out: 1.9, heading: 0.26 }; // s the boat has run when a ride begins: by then its wave reaches 40 m back; m behind the transom and to the surf side; rad, his nose to the surf side. So he stands when he has settled; begun straight ahead and further back he shot up to the boat first
export const GONE = { back: -13, front: 1, out: 9, secs: 0.8 }; // m: past these the wave has left him, after so many s
export const HULL = { back: -1.05, front: 6.6, half: 1.1 }; // m ahead of the transom, and to each side: the platform and the hull, as boat.js draws them
