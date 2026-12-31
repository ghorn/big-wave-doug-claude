// What a thumb to the side asks of a surfboard. The laws one can choose are in src/ride/laws.js, their names and lines too; here is only how they go from the menus through the input to the ride and into its log.
import { LAWS } from '../ride/laws.js';
import type { Law, Way } from '../ride/laws.js';
export const WAYS: (Way | '')[] = ['turn', 'lean', 'edge']; LAWS.forEach((l, i) => { WAYS[l.log ?? 3 + i] = l.id; }); for (let i = 0; i < WAYS.length; i++) WAYS[i] ??= ''; // no holes: an array with one says that it includes undefined
// the number in the log is the place in here, each law brings its own (law.log). The first three are from before there was a choice; 'edge' runs as the law that is the default
export const boatLaw = <T extends string>(id: T): T | 'bite' => id === 'line' || id === 'tilt' ? 'bite' : id; // behind a boat: these two go by the way of a wave that comes in from the sea; the others know only the water under the board
export const lawOf = (id: string | null | undefined): Law | null => LAWS.find(l => l.id === id) || null, bites = (way: string | null | undefined) => way === 'edge' || !!lawOf(way); // bites: the thumb goes to the ride as it is, at every level of help
// Whether he gives a rail its edge as the hill allows (givenOf in src/ride/rider.js) is his choice too, and stands in the log in the same number: WAITS more. So a ride from before there was the choice runs again as it did
export const HILL = false; // "Edge as the hill allows" where he has not chosen yet: the page and the report of the controls both read it here (17)
// The same for his body, whether it goes with the turn he gets (PART in src/ride/rider.js): APART more
export const WAITS = 64, APART = 128, numberOf = (way: import('../ride/laws.js').Way | undefined, waits?: boolean, apart?: boolean): number => Math.max(0, WAYS.indexOf(way ?? 'turn')) + (waits ? WAITS : 0) + (apart ? APART : 0), wayOf = (n: number): import('../ride/laws.js').Way => WAYS[n % WAITS] || 'turn', waitsOf = (n: number): boolean => n % APART >= WAITS, apartOf = (n: number): boolean => n >= APART;
