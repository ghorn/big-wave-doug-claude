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
//   path        how hard his path bends now, in g, + to his right, smoothed over 0.1 s
//   head        rad: his nose off straight in, + to his right; want: the edge the law has just asked for (for asked and got)
//   k, I        the ride and the intent, to read
// A law keeps nothing between two steps, or it keeps it in c.k, from where every ride starts anew. log: the number of the law in the log of a ride; it never changes, and one that is thrown out leaves its number unused. It imports nothing, for the menus and the controls load it too.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, DEG = 180 / Math.PI;
export const MOST = 0.9; // rad of edge for a full thumb at Expert, whatever the water holds: at 7 m/s the gun rolls on under him from about .8 (9's table)
export const PULL = 1; // g sideways for a full thumb: a lean of 45 degrees. A choice, not a measurement: turns in this game reach 0.8 to 1.7
export const SHAPE = [0.6, 0.4]; // from the thumb to the share: finer in the middle, and all of it at the rim
export const shape = a => SHAPE[0] * a + SHAPE[1] * a ** 3;
export const LINE = { angle: 1.4, rim: 0.6, from: [0.3, 0.8], whole: [0.7, 1] }; // rad off straight in for a full thumb; share of his edge at the rim, where he goes out over the back; sine of his nose over which all his edge becomes the edge of the line; share of the thumb from where the line lets go
export const PRESS = { reach: 0.8, low: 0.4 }; // m that he gets his middle out over the rail at a full thumb [A]; m, no lower does he reckon his middle over the deck
export const TILT = 0.7; // rad of lean, away from the lean that does not turn, for a full thumb: 40 degrees, the same however fast or steep [A]
export const TIGHT = 11; // m, the radius of the turn at a full thumb [A]. A shortboard's bottom turn is 4 m at 7 m/s (Shormann 2020), but on a wave that size he is faster: at 7 m half a thumb already asked 14 m/s for more than any board gives, and Expert fell at once
export const LAWS = [
  { id: 'bite', log: 3, name: 'Bite', says: 'How hard the rail bites', unit: 'deg', law: c => c.side * shape(c.a) * c.most, asked: c => c.want * DEG, got: c => c.edge * DEG },
  { id: 'accel', log: 4, name: 'Force', says: 'How hard you are pushed sideways', unit: 'g', // the slope alone bends his path by tan(cross); a full thumb by PULL, wherever he is and however fast; between them evenly. Helped, a full thumb is as much as the water holds now, if that is less, so that the whole pad works. The lean that gives so much is atan of it, and what the slope does not give is edge
    pull: c => mix(Math.tan(c.cross), c.side * mix(PULL, Math.min(PULL, Math.tan(c.most + c.side * c.cross)), c.helped), shape(c.a)), law(c) { return Math.atan(this.pull(c)) - c.cross; }, asked(c) { return this.pull(c); }, got: c => c.path },
  { id: 'line', log: 8, name: 'Line', says: 'The line you take across the wave', unit: 'deg',
    law(c) { const q = c.a, L = LINE, to = Math.min(L.angle * q, mix(9, Math.max(0, c.carries), c.helped)), all = (0.35 * q + 0.65 * q ** 3) * c.most, line = mix(c.hill * Math.sin(to), Math.max(L.rim * c.most, c.hill * Math.sin(L.angle * q)), smooth(L.whole[0], L.whole[1], q)); return c.side * mix(all, line, smooth(L.from[0], L.from[1], Math.sin(c.nose))); }, asked: c => c.a > 0 ? c.side * LINE.angle * c.a * DEG : 0, got: c => c.head * DEG },
  { id: 'press', log: 7, name: 'Press', says: 'How far your weight is over the rail', unit: 'cm', // that far out he would tip over; what holds him is the turn, so it tightens until weight and turn balance: pull to the side / weight on the board = offset / height of his middle, at any speed. The lower he crouches, the more the same offset does. Helped: the whole thumb goes as far as the water holds now. Expert: nobody stops him, and a slow board rolls over under him
    high: c => Math.max(PRESS.low, c.k.ell), law(c) { const full = Math.atan(PRESS.reach / this.high(c)), out = q => Math.atan(shape(q) * PRESS.reach / this.high(c)); return c.side * out(c.a) * mix(1, Math.min(1, c.most / full), c.helped); }, asked(c) { return 100 * this.high(c) * Math.tan(c.want); }, got(c) { return 100 * this.high(c) * Math.tan(c.edge); } },
  { id: 'tilt', log: 5, name: 'Lean', says: 'How far you lean, the same angle everywhere', unit: 'deg', // away from the lean at which the board runs straight. Bite is a share of what the water holds and Lean is an angle: slow or in bumps the water may hold less than he asks, and then the rest of the thumb brings no more
    law: c => c.side * shape(c.a) * TILT, asked: c => c.want * DEG, got: c => c.edge * DEG },
  { id: 'curve', log: 6, name: 'Curve', says: 'How tight you turn: the faster, the more lean', unit: '\u00b0/m', // degrees of turn for each metre of way. The pull sideways for it grows with the square of the speed; between what the slope does alone and that evenly, as in Force. Helped: a full thumb is as much as the water holds, if that is less
    pull(c) { const full = c.U * c.U / (TIGHT * 9.81) + Math.max(0, Math.tan(c.side * c.cross)) /* down the wave the edge comes on top of what the slope does: slow on a steep face the slope alone is tighter than that circle, and he leaned against his thumb */; return mix(Math.tan(c.cross), c.side * mix(full, Math.min(full, Math.tan(c.most + c.side * c.cross)), c.helped), shape(c.a)); }, law(c) { return Math.atan(this.pull(c)) - c.cross; }, asked(c) { return this.pull(c) * 9.81 / Math.max(9, c.U * c.U) * DEG; }, got: c => c.path * 9.81 / Math.max(9, c.U * c.U) * DEG }
];
export const DEFAULT = 'bite';
export const lawOf = id => LAWS.find(l => l.id === id) || LAWS.find(l => l.id === DEFAULT); // 'edge', from before there were laws, is the default
