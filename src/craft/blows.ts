// Where the wind of the sailing boats comes from at a break: off the land as ever, along the beach, or from the sea, which is what a boat needs to run in on a wave. One line of the Pause sheet; it holds from the next start on, and is kept on the device.
//   BLOWS      dir: where the air goes, in degrees, 0 to the beach, 180 out to sea (src/wind.js). Chop, spray, foam and sky follow it by themselves (src/shore.js)
//   blowsAs(asked, kept) => key     the one asked for in the address, else the one kept, else off the land
//   blowsLine({ now, put, text }) => a line for createPauseSheet(); chosen() tells the key he has now
import type { PauseLine } from '../play/pausesheet.js';
export type Blow = 'land' | 'along' | 'sea';
export const KEPT = 'craft.wind', BLOWS: Record<Blow, { dir: number; name: string; short: string }> = { land: { dir: 180, name: 'From the land', short: 'The land' }, along: { dir: 90, name: 'Along the beach', short: 'The side' }, sea: { dir: 0, name: 'From the sea', short: 'The sea' } };
const is = (k: unknown): k is Blow => typeof k === 'string' && Object.hasOwn(BLOWS, k), KEYS = Object.keys(BLOWS) as Blow[];
export const blowsAs = (asked: unknown, kept: unknown): Blow => is(asked) ? asked : is(kept) ? kept : 'land';
export function blowsLine({ now, put }: { now: Blow; put: (k: Blow) => void }): { line: PauseLine; chosen: () => Blow } {
  let k = now; // short: a longer line makes the column so wide that Resume comes to lie on it
  return { chosen: () => k, line: { id: 'blows', text: 'Wind from', pic: 'wind', now: () => k === now ? BLOWS[k].short : `${BLOWS[k].short.slice(4, 5).toUpperCase()}${BLOWS[k].short.slice(5)}, next` /* without "The", or it reaches Resume on a phone held sideways */, tells: () => `Wind: ${BLOWS[k].name}${k === now ? '' : ', from the next start on'}. Tap for another.`, does: () => { k = KEYS[(KEYS.indexOf(k) + 1) % KEYS.length]; put(k); } } };
}
