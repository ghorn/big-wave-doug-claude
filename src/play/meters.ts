// The numbers of the instruments: units, what he is doing in a word, and the angles of the dial. No page here, so all of it runs under Node (tests/play/instruments.test.mjs).
export const SPEEDS: Record<string, [name: string, by: number]> = { kmh: ['km/h', 3.6], mph: ['mph', 2.23694], kn: ['knots', 1.94384] }, LENGTHS: Record<string, [name: string, by: number]> = { m: ['m', 1], ft: ['ft', 3.28084] }, KNOT = 1.94384;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), DEG = 180 / Math.PI;
export const speedText = (v: number | undefined, unit = 'kmh') => String(Math.round(Math.abs(v || 0) * SPEEDS[unit][1]));
export const lengthText = (d: number, unit = 'm') => { const v = d * LENGTHS[unit][1]; return `${Math.abs(v) < 9.95 ? v.toFixed(1) : Math.round(v)} ${LENGTHS[unit][0]}`; };
export const shortText = (d: number, unit = 'm') => unit === 'ft' ? `${Math.round(d * 39.37)} in` : `${Math.round(d * 100)} cm`; // the height of a hull over the water
// Degrees between his heading and where something comes from: 0 straight into it, 180 with it. to: where it goes, radians, 0 along +x and a quarter turn along +z, as info.heading.
export const offOf = (heading: number, to: number) => Math.round(Math.abs(wrap(heading - to - Math.PI)) * DEG);
export const turnOf = (heading: number, to: number) => Math.round(wrap(to - heading) * DEG); // for an arrow on a dial that has his nose at the top, clockwise
export interface Doing { mode: string; tow?: unknown; foil?: unknown; tube: number; gap: number; height: number; breach: number; ny: number; rise: number; white: number; sea?: boolean }
export interface Word { now: string; next: string; for: number }

// What he is doing, in a word. s: { mode, tow: the rope pulls him, foil, tube 0..1, gap: metres from the board to the water, height: of the hull, breach: hull height at which the foil comes out, ny: how level the water is, rise: his speed upward, white: turbulence m/s, sea: open water }
export function doing(s: Doing) {
  if (s.tow || s.mode === 'tow') return 'on the rope'; if (s.mode === 'prone' || s.mode === 'paddle') return 'paddling'; if (s.mode === 'mount') return 'climbing on'; if (s.mode === 'kneel') return 'on his knees'; if (s.mode === 'sit') return 'sitting'; if (s.mode === 'popup') return 'getting up'; if (s.mode === 'swim' || s.mode === 'fallen') return 'in the water';
  if (s.tube > 0.5) return 'in the tube';
  if (s.foil) { if (s.height > 0.02) return s.breach > 0 && s.breach - s.height < NEAR ? 'foil coming out' : 'on foil'; return 'hull on the water'; }
  if (s.gap > 0.35) return 'in the air'; if (s.white > 1.5) return 'white water'; if (s.sea) return 'gliding'; if (s.ny > 0.975) return 'out in front';
  return s.rise < -2 ? 'the drop' : s.rise > 2 ? 'up the face' : 'open face';
}
export const NEAR = 0.1; // metres of water left over the foil when the gauge begins to warn
// The foil gauge. info: { height, foilDepth, breach }, see src/ride/meter.js. share: how much of the mast is out of the water; near: part of the foil is about to come out, or is out. That can also be the tip of the wing on the high side, low over the water but leaning.
export function gaugeOf(info: { height?: number; foilDepth?: number; breach?: number }, unit = 'm') { const h = info.height || 0, full = (info.foilDepth || 0) + h || 0.9, left = (info.breach || full) - h, near = left < NEAR; return { share: Math.max(0, Math.min(1.15, h / Math.max(0.2, full))), near: near || h < 0.02, text: h < 0.02 ? 'touching' : !near ? shortText(h, unit) : full - h < NEAR ? 'too high' : 'tip out' }; }
// Goes along with a value that shakes from step to step, over about tc seconds.
export const follow = (was: number | undefined, now: number, dt: number, tc = 0.25) => was === undefined ? now : was + (now - was) * (1 - Math.exp(-dt / tc));
// A word stays until another one has held for a third of a second, or nobody could read it.
export class Word { constructor() { this.clear(); } clear() { this.now = this.next = ''; this.for = 0; } take(w: string, dt: number) { if (w === this.now) { this.next = w; this.for = 0; } else { this.for = w === this.next ? this.for + dt : 0; this.next = w; if (!this.now || this.for > 0.33) { this.now = w; this.for = 0; } } return this.now; } }
// A round top for a colour scale, so that colours can be compared from moment to moment.
export const roundUp = (v: number) => [1, 2, 3, 5, 8, 10, 15, 20, 25, 30, 40, 50].find(q => q >= v) || 60;
