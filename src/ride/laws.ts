// What a thumb to the side means to a surfer who stands: one law of these, chosen by I.asks. All of them end in the same wish, an EDGE: how far the board is laid over against the water, rad, + to his right. How he gets there (his feet, his weight, the water's answer) is the same for all, in rider.js.
//   law(c)   the edge he wants, before anybody stops him; + to his right. With the thumb at 0 it is not asked: no thumb, no edge, and the slope and the fins turn him down the wave. So it must go to 0 with the thumb
//   asked(c), got(c)   the same wish and what came of it, in the law's own unit, for the live view
// c, made new every step in edged():
//   a, side     how far out the thumb is, 0 to 1, even over the pad; +1 to his right, -1 to his left
//   U, h        m/s through the water; s of this step
//   cross       rad: the lean from the plumb line at which the board lies flat on the water, + to his right. Edge 0 is there
//   hill        rad: how steep the water under him is
//   nose        rad: his nose off straight in, + to the side of the thumb
//   most        rad: the most edge to the side of the thumb. Helped: what water and feet hold now, on this slope, at this speed. Expert: MOST, always the same
//   other       rad: the same for an edge against the thumb
//   helped      1 at Helped, 0 at Expert, in between while it goes over. The frame itself stops a wish at `most` when helped: a law need not
//   carries     rad off straight in: the line on which the wave still carries him along (only `line` uses it)
//   edge        rad: the edge he has now, told from how hard his path really bends, + to his right. Not from how his body leans: on a slope that is some 5 degrees more
//   bank        rad: how his body leans from the plumb line now, + to his right
//   load        how hard he presses on the board, in shares of his weight, smoothed over 0.3 s; never below 0.1, for a law may divide by it
//   way, along  rad: his way against the wave, not over the ground, off straight in, + to his right; and the lean of a board that lies flat on the face and points along that way, + to his right (`tilt` uses it)
//   path        how hard his path bends now, in g, + to his right, smoothed over 0.1 s
//   head        rad: his nose off straight in, + to his right; want: the edge the law has just asked for (for asked and got)
//   k, I        the ride and the intent, to read
// A law keeps nothing between two steps, or it keeps it in c.k, from where every ride starts anew. log: the number of the law in the log of a ride; it never changes, and one that is thrown out leaves its number unused. It imports nothing, for the menus and the controls load it too.
const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v, mix = (a: number, b: number, t: number) => a + (b - a) * t, smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, DEG = 180 / Math.PI;
export const MOST = 0.65; // rad of edge for a full thumb at Expert, whatever the water holds: 37 degrees. It was 52 until release 43: more than the water holds nearly anywhere, so the outer third of the pad only threw him. At a third and at six tenths of the thumb he turns as before, at eight tenths a third less, and at the rim most rides go on (22, checked by 13)
export const PULL = 0.8; // g that the rail pushes him sideways at a full thumb [A]. By trials: with 0.9 he fell twice as often at Expert at Sunset under three quarters of a thumb, and with 1 half a thumb threw him high on a steep face
export const SHAPE = [0.6, 0.4]; // from the thumb to the share: finer in the middle, and all of it at the rim
export const shape = (a: number) => SHAPE[0] * a + SHAPE[1] * a ** 3;
const even = (c: { a: number; helped: number }) => mix(c.a, shape(c.a), c.helped); // Bite and Press at Expert: the edge grows evenly with the thumb, all over the pad. With help the finer middle stays
export const LINE = { angle: 1.4, holds: 0.45, pull: 0.3, sees: 0.3, whole: [0.7, 1] }; // angle: rad off straight in for a full thumb. holds: rad of edge that keeps him on a line square across a usual face, 25 to 30 degrees, the same on every face: on a steeper one he sinks below his line, on a flatter one he climbs above it, and he feels it [A]. pull: rad of edge for each rad he is still off his line [A]. sees: s ahead, how far he has turned by then. whole: share of the thumb over which he stops minding where the wave can carry him and goes out over the back
export const PRESS = { reach: 0.6, helped: 0.8, low: 0.4 }; // m that he gets his middle out over the rail at a full thumb at Expert [A], and with help, where the water says how much of it he may; m, no lower does he reckon his middle over the deck
export const TILT = 0.75; // rad of lean out of the face for a full thumb: 43 degrees [A]. With 50 he fell at Expert at Sunset in 17 rides of 40 under three quarters of a thumb, with 43 in 9
export const TIGHT = 15; // m, the radius of the turn that the rail makes at a full thumb, before the slope adds its own [A]. At 12 half a thumb in the drop at Sunset, 13 m/s, was already nearly all the water holds
const within = (edge: number, c: LawInput) => { const x = c.side * edge; return x <= 0 ? edge : c.side * mix(x, x / Math.cbrt(1 + (x / Math.max(0.02, c.most)) ** 3), c.helped); }; // helped, a law in g, degrees or metres keeps its measure, and near the most the water holds he comes softly to it: half of that is asked and half is done, all of it asked is 0.8 done, twice as much 0.96 (18)
export const LAWS = [
  { id: 'bite', log: 3, name: 'Bite', says: 'How hard the rail bites', unit: 'deg', law: c => c.side * even(c) * c.most, asked: c => c.want * DEG, got: c => c.edge * DEG },
  { id: 'accel', log: 4, name: 'Force', says: 'How hard the edge pushes him sideways', unit: 'g', // the push of the rail alone, across his way in the face of the wave; what the slope does it does beside it, and he feels it: no thumb, no push, and the slope turns him down. An edge gives the more push the harder he presses on the board: push = load * tan(edge). So in the pit of a turn a little edge is enough, and light at the lip it takes more of it. Until release 40 he had to undo the slope first, and high on a steep face half a thumb asked for more edge than any board holds
    law: c => within(c.side * Math.atan(shape(c.a) * PULL / c.load), c), asked: c => c.load * Math.tan(c.want), got: c => c.load * Math.tan(c.edge) },
  { id: 'line', log: 8, name: 'Line', says: 'The line you take across the wave', unit: 'deg', // far off his line he lays the rail over as hard as in Bite, or harder when helped; near it he eases, and what is left is the edge of a usual face. Nothing here knows how steep the water is, so every steeper place, bump and lighter board shows in his way. Past his line the board lies flat and the wave brings him back: never an edge against his thumb
    to(c) { const all = LINE.angle * c.a; return mix(Math.min(all, mix(9, Math.max(0, c.carries), c.helped)), all, smooth(LINE.whole[0], LINE.whole[1], c.a)); },
    law(c) { const to = this.to(c), going = c.nose + LINE.sees * c.side * c.path * 9.81 / Math.max(3, c.U); return c.side * Math.min(c.most * c.a, Math.max(0, LINE.holds * Math.sin(to) + LINE.pull * (to - going))); }, asked(c) { return c.a > 0 ? c.side * this.to(c) * DEG : 0; }, got: c => c.head * DEG },
  { id: 'press', log: 7, name: 'Press', says: 'How far your weight is over the rail', unit: 'cm', // that far out he would tip over; what holds him is the turn, so it tightens until weight and turn balance: pull to the side / weight on the board = offset / height of his middle, at any speed. The lower he crouches, the more the same offset does. Helped: the whole thumb goes as far as the water holds now. Expert: nobody stops him, and a slow board rolls over under him
    high: c => Math.max(PRESS.low, c.k.ell), law(c) { const far = mix(PRESS.reach, PRESS.helped, c.helped) / this.high(c), full = Math.atan(far); return c.side * Math.atan(even(c) * far) * mix(1, Math.min(1, c.most / full), c.helped); }, asked(c) { return 100 * this.high(c) * Math.tan(c.want); }, got(c) { return 100 * this.high(c) * Math.tan(c.edge); } },
  { id: 'tilt', log: 5, name: 'Lean', says: 'How far he leans out of the wave', unit: 'deg', // counted from how the face lies along his way ACROSS THE WAVE, not under his nose. As he runs along the wave the whole slope is to his side, wherever his nose is. A full thumb is TILT away from that; no thumb is the board flat, and he comes round; between them evenly. So up the face a thumb is less edge than in Bite, and down it more, the more so the steeper it is
    from: c => c.side * (c.along - c.cross), law(c) { return within(c.side * shape(c.a) * Math.max(0, TILT + this.from(c)), c); }, asked: c => (c.cross + c.want - c.along) * DEG, got: c => (c.cross + c.edge - c.along) * DEG },
  { id: 'curve', log: 6, name: 'Curve', says: 'How tight you turn: the faster, the more lean', unit: '\u00b0/m', // degrees of turn for each metre of way, by the rail alone and measured in the face: what the slope does comes on top, whichever way it pulls, and is never undone first. So he falls off down the wave by himself as in Bite, and high on a steep face the thumb asks for no more than lower down. The pull for it grows with the square of the speed; pressed hard into the water (load1, in shares of his weight) the same edge pulls more, so he needs less
    heavy: c => 9.81 * clamp(c.k?.load1 ?? 1, 0.6, 2.5), law(c) { return within(c.side * Math.atan(shape(c.a) * c.U * c.U / (TIGHT * this.heavy(c))), c); }, asked: c => c.side * shape(c.a) / TIGHT * DEG, got(c) { return Math.tan(c.edge) * this.heavy(c) / Math.max(9, c.U * c.U) * DEG; } }
] as const satisfies readonly (Written & ThisType<Written & Own>)[];
export const DEFAULT = 'bite';
export const lawOf = (id?: string | null): Law => LAWS.find(l => l.id === id) || LAWS.find(l => l.id === DEFAULT)!; // 'edge', from before there were laws, is the default
// What a law is told in a step: see c, above. want is there for asked() and got() only
export interface LawInput extends Record<'a' | 'side' | 'U' | 'h' | 'cross' | 'hill' | 'nose' | 'head' | 'most' | 'other' | 'helped' | 'carries' | 'edge' | 'bank' | 'path' | 'load' | 'way' | 'along' | 'want', number> { k: import('./index.js').Ride; I: import('./index.js').Intent }
// A law as it is written in the list. Whatever else it needs (pull, high) are functions of c, and it finds them by `this`
interface Law0 { id: string; log: number; name: string; says: string; unit: string; law(c: LawInput): number; asked(c: LawInput): number; got(c: LawInput): number }
type Own = Record<string, (c: LawInput) => number>;
interface Written extends Law0 { [own: string]: string | number | ((c: LawInput) => number) }
// The names of the laws come out of the list by themselves: a new one needs nothing here
export type LawId = typeof LAWS[number]['id'];
export interface Law extends Law0 { id: LawId; high?(c: LawInput): number; heavy?(c: LawInput): number }
// What `asks` of an intent can be: 'edge' is from before there were laws and rides as the default
export type Way = 'turn' | 'lean' | 'edge' | LawId;
// What came of it, for the live view: asked and got in the unit of the law, the rest rad
export interface LawShown extends Record<'asked' | 'got' | 'edge' | 'wish' | 'raw' | 'most', number> { id: LawId; unit: string; holds?: number; use?: number; near?: number; slide?: number; pull?: number; set?: number; feet?: number; grip?: number[] }
// What edged() in rider.ts hands to k.tap in a step: the law he rides, all that it was told, and the edge, rad, as the law wished it and as it was let through
export interface Told { law: Law; c: LawInput; raw: number; edge: number }
