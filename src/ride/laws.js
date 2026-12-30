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
//   edge, bank  rad: the edge he has now against the water, and his lean from the plumb line now; + to his right
//   path        how hard his path bends now, in g, + to his right, over the last 0.15 s
//   k, I        the ride and the intent, to read
// A law keeps nothing between two steps, or it keeps it in c.k, from where every ride starts anew. New laws go at the END: the log of a ride knows them by their place. It imports nothing, for the menus and the controls load it too.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, DEG = 180 / Math.PI;
export const MOST = 0.9; // rad of edge for a full thumb at Expert, whatever the water holds: at 7 m/s the gun rolls on under him from about .8 (9's table)
export const SHAPE = [0.6, 0.4]; // from the thumb to the share: finer in the middle, and all of it at the rim
export const shape = a => SHAPE[0] * a + SHAPE[1] * a ** 3;
export const LINE = { angle: 1.4, rim: 0.6, from: [0.3, 0.8], whole: [0.9, 1] }; // rad off straight in for a full thumb; share of his edge at the rim, where he goes out over the back; sine of his nose over which all his edge becomes the edge of the line; share of the thumb from where the line lets go
export const LAWS = [
  { id: 'bite', name: 'Bite', says: 'The thumb is how hard the rail bites', unit: 'deg', law: c => c.side * shape(c.a) * c.most, asked: c => c.want * DEG, got: c => c.edge * DEG },
  { id: 'accel', name: 'Force', says: 'The thumb is how hard you are pushed sideways', unit: 'g', // his path bends by the pull of his whole lean from the plumb line; the slope gives its part, the edge the rest
    pull: c => c.side * shape(c.a) * Math.tan(Math.min(1.2, Math.max(0.05, c.most + c.side * c.cross))), law(c) { return Math.atan(this.pull(c)) - c.cross * smooth(0, 0.2, c.a); }, asked(c) { return c.a > 0 ? this.pull(c) : 0; }, got: c => c.path },
  { id: 'line', name: 'Line', says: 'The thumb is the line you take across the wave', unit: 'deg',
    law(c) { const q = c.a, L = LINE, to = Math.min(L.angle * q, mix(9, Math.max(0, c.carries), c.helped)), all = (0.35 * q + 0.65 * q ** 3) * c.most, line = mix(c.hill * Math.sin(to), Math.max(L.rim * c.most, c.hill * Math.sin(L.angle * q)), smooth(L.whole[0], L.whole[1], q)); return c.side * mix(all, line, smooth(L.from[0], L.from[1], Math.sin(c.nose))); }, asked: c => c.a > 0 ? c.side * LINE.angle * c.a * DEG : 0, got: c => c.head * DEG }
];
export const DEFAULT = 'bite';
export const lawOf = id => LAWS.find(l => l.id === id) || LAWS.find(l => l.id === DEFAULT); // 'edge', from before there were laws, is the default
