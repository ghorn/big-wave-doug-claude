// What a thumb to the side asks of a surfboard. The laws one can choose are in src/ride/laws.js, their names and lines too; here is only how they go from the menus through the input to the ride and into its log.
import { LAWS } from '../ride/laws.js';
import type { Law, Way } from '../ride/laws.js';
export const WAYS: (Way | '')[] = ['turn', 'lean', 'edge']; LAWS.forEach((l, i) => { WAYS[l.log ?? 3 + i] = l.id; }); for (let i = 0; i < WAYS.length; i++) WAYS[i] ??= ''; // no holes: an array with one says that it includes undefined
// the number in the log is the place in here, each law brings its own (law.log). The first three are from before there was a choice; 'edge' runs as the law that is the default
export const boatLaw = <T extends string>(id: T): T | 'bite' => id === 'line' || id === 'tilt' ? 'bite' : id; // behind a boat: these two go by the way of a wave that comes in from the sea; the others know only the water under the board
export const lawOf = (id: string | null | undefined): Law | null => LAWS.find(l => l.id === id) || null, nextLaw = (id: string | null | undefined): Law => LAWS[(LAWS.findIndex(l => l.id === id) + 1) % LAWS.length], bites = (way: string | null | undefined) => way === 'edge' || !!lawOf(way); // bites: the thumb goes to the ride as it is, at every level of help
