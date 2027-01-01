// The only file that knows which ride and which controls the game uses, and how their words fit the game's.
// The scope traces the very same physical quantities used by the rider.
export { clamp, DEG, dot, G, gauss, mix, smooth } from '../ride/math.js';
export { UPWARD, TUNED } from '../ride/rider.js'; export { polar } from '../ride/wing.js'; /* the wing's lift and drag, for its cloth */ import { oceanFor } from '../ride/ocean.js'; import { createRide as make, practise, learned, knows, REASONS, GEAR } from '../ride/index.js'; export { GEAR }; export { slerp } from '../ride/math.js'; export { gearFor, cordOf, PLUG } from '../ride/gear.js'; export { Hull, beamAt } from '../ride/hull.js'; export { neutral as untouched } from '../ride/index.js'; export const still = () => import('../ride/synthetic.js'); /* plain water and steady wind, fetched only when the workshop tries something */
export { frame, faceTurn, lay, swing } from '../ride/frame.js';
export { takeBalance } from '../ride/balanceloss.js';
export { BOARDS_OF, suggest, takes, FACE } from '../ride/quiver.js';
import { schemes as ways } from '../input/index.js'; export { createInput, linesFor, presets, presetsFor } from '../input/index.js';
export const schemes = ways.map(s => s.id === 'catch' ? { ...s, kinds: s.kinds.filter(k => k !== 'wing') } : s); // nobody can hold a wing foil that way yet
export { neutral } from '../input/intent.js'; export { REASONS as FALLS };
export { practise, learned, knows }; export const createRide = make, createOcean = oceanFor; // the ride reads the ocean through its own adapter
// Heading in the game: nose = [cos h, 0, sin h], the same as in the ride.
export const heading = h => h;
// What he stands on: on a big wave the gun, or behind the ski the tow board; the smaller the help he wants and the wind, the smaller the foil and the larger the wing. big: the size of the waves in metres. wind: knots.
export function gearOf(kind, start, { big = 0, wind = 0, help = 1, easy = false } = {}) { if (kind === 'surf') return easy ? 'longboard' /* short boards sink on a soft wave once they lose speed; no ski is needed there either, so no straps */ : big < 16 ? 'short' : start === 'tow' ? 'tow' : 'gun'; if (kind === 'surffoil') return help >= 1 ? 'easy' : 'freeride'; return help >= 1 ? 'easy' /* in any wind: at 20 to 25 knots too he stays up longer on it than on the small one, whatever the thumbs do */ : wind < 19 ? 'freeride' : 'freeride4'; }
// Strongest load on his legs, in units of his weight: drives spray, effort and sound only.
export const loadOf = info => Math.abs(info.loads?.legs) || 0;
// The far end of the tow rope while he holds it, or null.
export const ropeEnd = ride => ride.tow?.at || null;
export const fallen = mode => mode === 'fallen';
// He is getting back on the board.
export const climbs = ride => ride.mode === 'mount';
