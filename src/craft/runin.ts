// "Run in on a wave": a sailing boat begins just outside the break with the wind from the sea behind her, sail out and under way, seconds before a good wave is on her. Nothing pushes her: she has the speed she would have there anyway, and whether the wave takes her is up to wave, wind and helm. Docs: docs/VEHICLES.md, "Running in on a wave".
//   runsAt(key, use)      is it offered: this boat, this break
//   new RunIn(field).next(t) => a start for run.begin(), or null; think(ms) looks for the next one a little at a time
import { TakeOff } from './takeoff.js';
import type { Sea } from '../play/spots.js';
import type { Start } from './run.js';
// As WAY in takeoff.js. 8 s before the lip, and nearer the crest than a surfer sits: farther out she is late and it breaks on her. Tried with a simple helm, 3 boats, 5 to 8 starts each
const WAY = [0, 8, 0.4, 0], SPEED = 3; // m/s: what the slowest of them does before 13 knots of wind [A]
// Where the waves are slow enough to take a boat along and leave room to run. At the Wedge nearly all are over within 8 s, at the giants the wave mostly goes by under her or breaks on her
const BREAKS = ['steamer', 'rincon', 'sunset'], BOATS = ['sail', 'skiff', 'cat']; // not the foiling dinghy: she rises, sails off the wave and falls
export const runsAt = (key: string, use: string) => BOATS.includes(key) && BREAKS.includes(use);
export const TIP = 'A wave comes up behind you. Right thumb: keep her pointed at the beach. The wind stays from the sea until you change it in Pause.'; // without a hand on the tiller the wave turns her side on
export class RunIn {
  declare off: TakeOff;
  constructor(field: Sea) { this.off = new TakeOff(field, WAY); }
  think(ms: number) { this.off.think(ms); }
  next(t: number): Omit<Start, 'y'> | null { const s = this.off.next(t); return s && { ...s, speed: SPEED, runs: true }; }
}
