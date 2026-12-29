// Behind the boat: how the rider keeps his place in the pocket by himself, with the help of Learn and Helped. He only leans and moves his weight over his feet, as every surfer there does; no force is added. docs/WAKE.md.
// He looks at the boat: a, metres ahead of the transom (he is behind it: negative), and e, metres to the surf side. The crest runs outward as it goes back, so the further back he is the further out he aims.
// Too fast, he puts weight on the back foot, the brake; too slow, on the front foot, the gas. So he comes to rest at the foot of the face.
// The numbers were found by trials on the wave with ballast 1.2, on the 5'0 board, in glassy water, for a thumb that is still or light, to either side [fitted, not measured on riders].
const { atan, max, min, sin, abs } = Math, clamp = (x, a, b) => min(b, max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const POCKET = { out: 2.234, runs: 0.224, from: -5.79, place: 2.061, drift: 0.817, nose: 0.795, eases: 1.536, at: -6.404, near: -0.008, front: -0.015, brake: 0.236, widens: -0.057, reach: 0.6, leans: 0.08, lean: 0.65, least: 0.044 };
// The 9'2 longboard glides on less and answers later: with the numbers above it surged to and fro by more than a metre and tipped over
export const LONG = { out: 2.214, runs: 0.203, from: -5.785, place: 1.373, drift: 1.374, nose: 0.775, eases: 1.899, at: -6.711, near: 0.071, front: -0.228, brake: 0.435, widens: -0.038, reach: 0.6, leans: 0.08, lean: 0.65, least: 0.041 };
// and on a smaller wave it runs slower yet: his weight in the middle, a little nearer to the crest
export const LONG_SMALL = { ...LONG, out: 2, front: 0 };
export const pocketOf = (board, load = 1.2) => !(board?.length > 2.3) ? POCKET : load > 1.1 ? LONG : LONG_SMALL; // m; how heavy the boat is, of src/wake.js
// who: { a, e, va: m/s he gains on the boat, ve: m/s he drifts to the surf side, heading: rad from the boat's, + to the surf side, bank: rad, + to the surf side }. side: 1 when the surf side is to starboard. I: the intent, with the player's own line and fore in it. Changes I.
export function pocket(I, who, side, P = POCKET) {
  const thumb = clamp(I.line || 0, -1, 1) * side; // + to the surf side. The thumb says where on the wave he wants to be, and he leans that way at once; the rest of the balance stays his own
  const to = P.out + P.runs * max(0, P.from - who.a) + P.widens * who.va + P.reach * thumb, pull = P.place * (to - who.e) - P.drift * who.ve - P.nose * 5 * sin(who.heading), lean = clamp((atan(pull / 9.81) - P.eases * who.bank) / P.lean + P.leans * thumb, -1, 1);
  const line = side * (abs(lean) < P.least ? 0 : lean), fore = clamp(P.front + P.near * (P.at - who.a) - P.brake * who.va, -1, 1);
  I.asks = 'lean'; I.line = line; I.roll = 0; I.look = null; I.fore = clamp((I.fore || 0) + (1 - min(1, abs(I.fore || 0) * 2)) * fore, -1, 1); return I;
}
export const START = { lead: 20, back: 3.4, out: 1.9, heading: 0.26 }; // s the boat has run when a ride begins: by then its wave reaches 40 m back; m behind the transom and to the surf side; rad, his nose to the surf side. So he stands when he has settled; begun straight ahead and further back he shot up to the boat first
export const GONE = { back: -13, front: 1, out: 9, secs: 0.8 }; // m: past these the wave has left him, after so many s
