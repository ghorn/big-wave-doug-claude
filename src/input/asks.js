// What a thumb to the side asks of a surfboard. The laws one can choose are in src/ride/laws.js, their names and lines too; here is only how they go from the menus through the input to the ride and into its log.
import { LAWS } from '../ride/laws.js';
export const WAYS = ['turn', 'lean', 'edge']; LAWS.forEach((l, i) => { WAYS[l.log ?? 3 + i] = l.id; }); for (let i = 0; i < WAYS.length; i++) WAYS[i] ??= ''; // no holes: an array with one says that it includes undefined
// the number in the log is the place in here, each law brings its own (law.log). The first three are from before there was a choice; 'edge' runs as the law that is the default
export const boatLaw = id => id === 'line' || id === 'tilt' ? 'bite' : id; // behind a boat: these two go by the way of a wave that comes in from the sea; the others know only the water under the board
export const lawOf = id => LAWS.find(l => l.id === id) || null, bites = way => way === 'edge' || !!lawOf(way); // bites: the thumb goes to the ride as it is, at every level of help
// Whether he gives a rail its edge as the hill allows (givenOf in src/ride/rider.js) is his choice too, and stands in the log in the same number: WAITS more. So a ride from before there was the choice runs again as it did
export const HILL = true; // "Edge as speed and hill allow" where he has not chosen yet: the page and the report of the controls both read it here (17)
// The low six bits still identify the law. Bit 7 records Curve B independently
// of bit 6 (hill), so a paused change starts on exactly the next input.
export const WAITS = 64;
// Bit 8 keeps the fore/aft allocation independent of both steering choices.
// Bit 9 records the optional response around neutral, only with Bite.
const RIDER = 128, PRESS_FIRST = 256, SMOOTH_AIM = 512;
// Bit 10 selects Even return. Bit 11 identifies the eligible input path,
// including an ordinary release. The transient event is separate from setup.
const EVEN_RETURN = 1024, ONE_BITE = 2048;
export const returnOf = n => n & ONE_BITE && wayOf(n) === 'bite' ? !!(n & EVEN_RETURN) : undefined;
// Bits 12 and 13 distinguish Follow, Lead and an unrelated input. Playback uses logged twist.
const FOLLOW = 4096, SHOULDERS = 8192;
export const followShouldersOf = n => n & SHOULDERS ? !!(n & FOLLOW) : undefined;
// Bit 14 routes the leg stroke to its own pad. Earlier One thumb shoulder rows used automatic pumping.
const PUMP = 16384;
export const separatePumpOf = n => n & PUMP ? true : n & SHOULDERS ? false : undefined;
// Bit 15 keeps the neutral Bite response across the whole pad. One takes
// precedence if both options arrive together, including on a malformed row.
const ONE_RESPONSE = 32768;
export const numberOf = (way, waits, riderCircle, pressFirst, smoothAim, evenReturn, followShoulders, separatePump, oneResponse) =>
  Math.max(0, WAYS.indexOf(way ?? 'turn')) + (waits ? WAITS : 0) + (way === 'curve' && riderCircle ? RIDER : 0) + (pressFirst && bites(way) ? PRESS_FIRST : 0) +
  (way === 'bite' ? oneResponse ? ONE_RESPONSE : smoothAim ? SMOOTH_AIM : 0 : 0) +
  (evenReturn !== undefined && way === 'bite' ? ONE_BITE + (evenReturn ? EVEN_RETURN : 0) : 0) +
  (followShoulders !== undefined ? SHOULDERS + (followShoulders ? FOLLOW : 0) : 0) + (separatePump ? PUMP : 0);
export const wayOf = n => WAYS[n % WAITS] || 'turn';
export const waitsOf = n => !!(n & WAITS);
export const riderCircleOf = n => !!(n & RIDER) && wayOf(n) === 'curve';
export const smoothAimOf = n => (n & (SMOOTH_AIM | ONE_RESPONSE)) === SMOOTH_AIM && wayOf(n) === 'bite';
export const oneResponseOf = n => !!(n & ONE_RESPONSE) && wayOf(n) === 'bite';
export const pressFirstOf = n => !!(n & PRESS_FIRST) && bites(wayOf(n));
