// What the view of the controls shows of each law of ../ride/laws.js: only what that law works with. The numbers are the law's own, from the step in which he stood on them: asked(), got() and law() themselves are called, nothing is reckoned a second time here.
//   VIEW[id]
//     reads   what the law really looks at besides the thumb: [[signal, word, unit, when], ...]. when: 'helped' or 'expert', only there
//     marks   what is drawn in the scene, names of MARKS in scopescene.js. A law that does not know a circle gets no circle
//     plots   its inputs over time, below its own plot
//     zero    what 0 means in its unit; ref: the word for the grey line, where there is one; range: of its plot; note: what else must be said of the picture
// The first set of plots and marks (Ride) is made from this. What comes after the edge, his feet, his weight, the roll of the board, is the same for all the laws and stands in the set Feet.
export const VIEW: Partial<Record<LawId, View>> = {
  bite: { reads: [['law.most', 'holds', '°', 'helped'], ['law.most', 'most', '°', 'expert']], marks: ['fan'], plots: ['holds'], zero: 'board flat on the water', ref: 'straight', range: 20 },
  accel: { reads: [['law.load', 'weight on the board', '\u00d7'], ['law.most', 'holds', '°', 'helped']], marks: ['push'], plots: ['load'], zero: 'no push', ref: 'straight', range: 0.5 },
  line: { reads: [['law.head', 'nose', '°'], ['law.soon', 'soon', '°'], ['law.free', 'without thumb', '°'], ['law.most', 'holds', '°', 'helped'], ['law.most', 'most', '°', 'expert']], marks: ['rays'], plots: ['holds'], zero: 'straight in', ref: 'wave carries', range: 90 },
  press: { reads: [['law.high', 'height', 'cm'], ['law.most', 'holds', '°', 'helped']], marks: ['reach'], plots: ['high'], zero: 'over the board', ref: 'straight', range: 40, note: 'In the scene it is drawn three times as far.' },
  tilt: { reads: [['law.along', 'face', '°'], ['law.most', 'holds', '°', 'helped']], marks: ['poles'], plots: ['lies'], zero: 'square to the wave', ref: 'board flat', range: 45 },
  curve: { reads: [['law.speed', 'speed', 'm/s'], ['law.load', 'weight on the board', '\u00d7'], ['law.most', 'holds', '°', 'helped']], marks: ['circle'], plots: ['flow', 'load'], zero: 'the slope alone', ref: 'way', range: 3, note: 'In the scene the next 15 m of his way are drawn, five times as small.' }
};
const PLAIN: View = { reads: [], marks: [], plots: [], zero: 'nothing', range: 1 }; // a law that is new and not told of here yet: its own plot, and no mark that might be wrong
export const viewOf = (id?: LawId): View => VIEW[id!] || PLAIN;
// The numbers beside asked and got, in the law's own unit. l: what edged() in rider.js gives to whoever looks on: { law, c, raw, edge }
const D = 180 / Math.PI, at = (l: Told, edge: number) => l.law.got({ ...l.c, edge, want: edge, path: Math.tan(l.c.cross + edge) }); export const atEdge = at; // what this law would call it if he had that edge now
export const rest = (l: Told): number => l.law.id === 'line' ? l.c.side * Math.max(0, l.c.carries) * D * (l.c.helped > 0.5 ? 1 : NaN) : l.law.id === 'curve' ? l.c.path * 9.81 / Math.max(9, l.c.U ** 2) * D : viewOf(l.law.id).ref === 'straight' ? at(l, -l.c.cross) : viewOf(l.law.id).ref ? at(l, 0) : NaN; // the grey line: for a curve, how his way really bends, rail and slope together; for a line, how far along the wave still carries him, which only Helped looks at; for Bite, Force and Press, the edge that would keep his way straight here, as much as the slope pulls him down: with less he runs down, with more he climbs. No law looks at it (13)
export const limits = (l: Told): [number, number] => { const c = l.c, id = l.law.id, on = id === 'bite' || c.helped > 0.5 && id !== 'line'; return on ? [at(l, -(c.side > 0 ? c.other : c.most)), at(l, c.side > 0 ? c.most : c.other)] : [NaN, NaN]; }; // to the left, to the right: where the law stops. At Expert only Bite looks at a most
export const unhelped = (l: Told): number => l.c.a > 0 ? l.law.law({ ...l.c, helped: 0 }) : 0; // rad of edge: the same thumb with nobody to take anything away
import type { LawId, Told } from '../ride/laws.js';
export type Mark = 'fan' | 'push' | 'rays' | 'reach' | 'poles' | 'circle';
export interface View { reads: [signal: string, word: string, unit: string, when?: 'helped' | 'expert'][]; marks: Mark[]; plots: string[]; zero: string; range: number; ref?: string; note?: string }
