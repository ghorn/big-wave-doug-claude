// Boards, foils and wings. SI units. [R] read at a source, [A] assumed: see docs/RIDE.md.
import { Hull } from './hull.js';
export type Kind = 'surf' | 'surffoil' | 'wing';
// hips, feet, ...: see RIDER. kick: N and the speed, m/s, at which it is spent; whole: his whole mass, where a part of it is the hull
export interface Rider { mass: number; height: number; hips: number; feet: number; tall: number; low: number; least: number; most: number; stiff: number; damp: number; push: number; trunk: number[]; drag: number; kneel: number; prone: number; hand: number; power: number[]; reserve: number; kick?: number[]; whole?: number; lag?: number }
// tuck, drag, skin, round, wave: see the boards and hull.js; cx: the middle of its mass from the middle of its length
export interface Board { length: number; beam: number; nose: number; tail: number; thick: number; mass: number; tailWide: number; low: number; tuck?: number; drag?: number; skin?: number; round?: boolean; wave?: number[]; cx?: number; fin?: number; lift?: number; tip?: number; planes?: boolean }
type Shape = Omit<Board, 'thick' | 'mass'> & Partial<Board>;
export interface FoilPart { area: number; aspect: number; stab: number; arm: number; mast: number; chord: number; thick: number; drag: number; mass: number }
// long: metres at rest; x: its plug, from the middle of the board
export interface Leash { long: number; x: number }
export interface WingPart { area: number; span: number; mass: number }
export interface Lies { x: number; y: number; body?: boolean; child?: boolean }
// What a caller may give: names of parts, or their numbers, or some of them
export interface Parts { set?: string; board?: string | Partial<Board>; foil?: string | Partial<FoilPart> | null; wing?: string | number | Partial<WingPart> | null; straps?: number[] | boolean | null; lies?: Lies | null; rider?: Partial<Rider> }
export interface Gear { board: Board; foil: FoilPart | null; wing: WingPart | null; straps: number[] | null; lies: Lies | null; rider: Rider }
export const RIDER: Rider = { mass: 80, height: 1.8, hips: 0.04, feet: 6, tall: 0.95, low: 0.55, least: 0.4, most: 1.15, stiff: 1.6, damp: 0.5, push: 3.2, trunk: [7, 1.5, 7], drag: 0.5, kneel: 0.4, prone: 0.16, hand: 1.35, power: [1000, 280], reserve: 15000 };
// Boards. length, beam, nose and tail rocker, thickness (middle), mass, tail width as a share of the beam, low: where the rocker is lowest, from the tail. lift: how late the nose rises, a power (2.4 if not given); tip: how pointed it is seen from above (0.75; less is rounder).
// Rocker, its curve and the width a foot from the ends: [R] for surfboards, from tables of blanks and of finished boards: docs/RIDE.md, "True boards". The tail of the fish and the late nose of the tow boards rest on words more than on tables.
const BOARDS: Record<string, Shape> = {
  short: { length: 1.86, beam: 0.50, nose: 0.12, tail: 0.055, thick: 0.062, mass: 3, tailWide: 0.42, low: 0.5, lift: 2.9 },
  gun: { length: 3.05, beam: 0.52, nose: 0.2, tail: 0.08, thick: 0.082, mass: 6.5, tailWide: 0.3, low: 0.5, lift: 2.9 },
  // The rest of the quiver. Length, width and thickness [R] from lists of shapers (docs/QUIVER.md); mass [A], within what is told of such boards.
  longboard: { length: 2.79, beam: 0.572, nose: 0.115, tail: 0.085, thick: 0.073, mass: 6.8, tailWide: 0.41, low: 0.5, lift: 2.6, tip: 0.32 },
  funboard: { length: 2.29, beam: 0.559, nose: 0.12, tail: 0.055, thick: 0.073, mass: 4.6, tailWide: 0.42, low: 0.5, lift: 2.9 },
  fish: { length: 1.73, beam: 0.521, nose: 0.11, tail: 0.045, thick: 0.059, mass: 2.7, tailWide: 0.42, low: 0.5, lift: 2.9 },
  stepup: { length: 2.03, beam: 0.495, nose: 0.14, tail: 0.06, thick: 0.067, mass: 3.4, tailWide: 0.42, low: 0.5, lift: 2.9 },
  semigun: { length: 2.29, beam: 0.508, nose: 0.165, tail: 0.065, thick: 0.070, mass: 4.4, tailWide: 0.37, low: 0.5, lift: 2.9 },
  gun9: { length: 2.74, beam: 0.525, nose: 0.205, tail: 0.075, thick: 0.081, mass: 5.8, tailWide: 0.33, low: 0.5, lift: 2.9 },
  tow: { length: 1.83, beam: 0.42, nose: 0.13, tail: 0.05, thick: 0.045, mass: 9.5, tailWide: 0.58, low: 0.42, lift: 2.4 }, // with lead in it. Still the older cut: with the late nose and the narrow tail of the 7'0 he fell more on it at Nazare
  tow7: { length: 2.13, beam: 0.43, nose: 0.136, tail: 0.038, thick: 0.050, mass: 11, tailWide: 0.4, low: 0.5, lift: 3.3 },
  // Behind a boat: a wakesurf board 5'0", short, thick and full of volume for its length, wide in the tail, flat. All of it assumed [A], from what is commonly told of such boards (4'8" to 5'4"), not read at a source
  wake: { length: 1.52, beam: 0.53, nose: 0.085, tail: 0.030, thick: 0.050, mass: 3.0, tailWide: 0.62, low: 0.46, lift: 2.7, tip: 0.5 },
  prone: { length: 1.42, beam: 0.53, nose: 0.06, tail: 0.02, thick: 0.085, mass: 4.5, tailWide: 0.8, low: 0.4 },
  boogie: { length: 0.88, beam: 0.45, nose: 0.055, tail: 0.006, thick: 0.054, mass: 0.9, tailWide: 0.85, low: 0.45, tuck: 0.02, drag: 8, planes: true }, // tuck: how much narrower the bottom is than the deck; drag: N at 1 m/s while it still floats; planes: at speed it leaves its waves behind like any board, which the blunt ones below do not
  body: { length: 1.35, beam: 0.42, nose: 0.14, tail: 0.02, tailWide: 0.6, low: 0.45, tuck: 0.12, drag: 25, skin: 0.006 }, // his own body from the knees to over his head, for 1.8 m; thickness and mass come from the rider's
  lounger: { length: 1.9, beam: 0.9, nose: 0.05, tail: 0.03, thick: 0.18, mass: 1.6, tailWide: 0.95, low: 0.5, tuck: 0.1, round: true, drag: 32, skin: 0.008 }, // a pool lounger of air tubes: size given, the rest [A]; round: no sharp edge that holds; drag: a blunt barge, 0.5 rho beam x draught (5 cm) at coefficient 1.3; skin: rough by its folds
  l160: { length: 1.98, beam: 0.81, nose: 0.08, tail: 0.02, thick: 0.14, mass: 10, tailWide: 0.8, low: 0.4 },
  l130: { length: 1.85, beam: 0.74, nose: 0.08, tail: 0.02, thick: 0.13, mass: 9, tailWide: 0.8, low: 0.4 },
  l95: { length: 1.65, beam: 0.64, nose: 0.07, tail: 0.02, thick: 0.122, mass: 6.5, tailWide: 0.8, low: 0.4 },
  l75: { length: 1.5, beam: 0.58, nose: 0.06, tail: 0.02, thick: 0.115, mass: 5.5, tailWide: 0.8, low: 0.4 },
};
// The leash: as long as the board, and tied to a plug 17 cm from the end of the tail. Ride, fall and picture all go by this.
export const PLUG = 0.17, cordOf = (b: Pick<Board, 'length'>): Leash => ({ long: Math.round(b.length * 20) / 20, x: PLUG - b.length / 2 });
const FOILS: Record<string, FoilPart> = { // area, aspect of the front wing; stabiliser area and arm; mast length, chord, thickness; parasitic drag area; mass
  easy: { area: 0.1550, aspect: 7.5, stab: 0.0300, arm: 0.65, mast: 0.75, chord: 0.12, thick: 0.019, drag: 0.0008, mass: 5 },
  light: { area: 0.2000, aspect: 7.5, stab: 0.0360, arm: 0.70, mast: 0.75, chord: 0.12, thick: 0.019, drag: 0.0008, mass: 5.6 }, // for light wind: about 2000 cm2 for a rider of 85 kg in light wind (SURF magazine, as quoted by a size guide) [R]; the rest scaled up from easy [A]
  freeride: { area: 0.1180, aspect: 9.63, stab: 0.0220, arm: 0.60, mast: 0.85, chord: 0.12, thick: 0.016, drag: 0.0007, mass: 4.5 },
  pump: { area: 0.1525, aspect: 20.1, stab: 0.0160, arm: 0.65, mast: 0.80, chord: 0.115, thick: 0.015, drag: 0.0005, mass: 3.8 }, // area, aspect and mast: AXIS Fireball 1750, of the long flat-water flights [R]; the rest [A]
  fast: { area: 0.0700, aspect: 9.9, stab: 0.0160, arm: 0.55, mast: 0.95, chord: 0.115, thick: 0.014, drag: 0.0006, mass: 4.2 },
  swift: { area: 0.0700, aspect: 9.9, stab: 0.0220, arm: 0.70, mast: 0.95, chord: 0.115, thick: 0.014, drag: 0.0006, mass: 4.2 }, // the small wing behind which the tail sits farther back and is larger, so that it steadies him at 12 to 17 m/s [A]
};
const WINGS: Record<string, WingPart> = { 7: { area: 7, span: 4.1, mass: 3.6 } /* 5.5 to 7 m2 for 10 to 15 knots (Duotone) [R]; span and mass from the smaller ones [A] */, 6: { area: 6, span: 3.8, mass: 3.1 }, 5: { area: 5, span: 3.45, mass: 2.7 }, 4: { area: 4, span: 3.07, mass: 2.3 } };
const STRAPS = { tow: [0.055, -0.645], tow7: [-0.04, -0.74], /* on the longer board 5.5 cm farther from the tail, as whoever stands loose does (footBase in index.js) */ foil: [0.34, -0.36] }; // front and back foot, m ahead of the middle of the deck: at speed a planing board wants its rider far back [A]
const SETS: Record<Kind, Record<string, Parts>> = {
  surf: { short: { board: 'short' }, gun: { board: 'gun' }, longboard: { board: 'longboard' }, funboard: { board: 'funboard' }, fish: { board: 'fish' }, wake: { board: 'wake' }, stepup: { board: 'stepup' }, semigun: { board: 'semigun' }, gun9: { board: 'gun9' }, tow: { board: 'tow', straps: STRAPS.tow }, tow7: { board: 'tow7', straps: STRAPS.tow7 }, boogie: { board: 'boogie', lies: { x: -0.16, y: 0.13, child: true }, rider: { mass: 17, height: 1, hips: 0.09, kick: [9, 1.2] } }, body: { board: 'body', lies: { x: -0.04, y: -0.7, body: true }, rider: { mass: 80, height: 1.8, kick: [120, 2.2] } }, lounger: { board: 'lounger', lies: { x: 0, y: 0.12 }, rider: { mass: 70, height: 1.7, prone: 0.4, kick: [12, 0.6] } } }, // lies: he never stands; his centre of mass, m from the middle of the board and over the deck
  surffoil: { easy: { board: 'prone', foil: 'easy' }, freeride: { board: 'prone', foil: 'freeride' }, fast: { board: 'prone', foil: 'fast' }, swift: { board: 'prone', foil: 'swift' }, tow: { board: 'prone', foil: 'fast', straps: STRAPS.foil }, pump: { board: 'prone', foil: 'pump' } },
  wing: { school: { board: 'l160', foil: 'easy', wing: 6 }, easy: { board: 'l130', foil: 'easy', wing: 6 }, light: { board: 'l130', foil: 'light', wing: 7 }, freeride: { board: 'l95', foil: 'freeride', wing: 5 }, freeride4: { board: 'l95', foil: 'freeride', wing: 4 }, fast: { board: 'l75', foil: 'fast', wing: 4 } },
};
const bodied = (r: Rider, own?: Partial<Rider>): Rider => { const s = r.mass / RIDER.mass; if (own?.feet == null) r.feet = RIDER.feet * s; for (const [k, p] of [['drag', 2 / 3], ['kneel', 2 / 3], ['prone', 2 / 3]] as const) if (own?.[k] == null) r[k] = RIDER[k] * s ** p; if (own?.power == null) r.power = RIDER.power.map(v => v * s); if (own?.reserve == null) r.reserve = RIDER.reserve * s; return r; }; // what is not given goes by his mass: weights and strength with it, areas with its power 2/3
// Without a board his trunk and thighs are the hull; the rest of him, arms, head and shins, is the weight he can shift about. The hull is as thick as his volume asks, lungs half full.
const MOVES = 0.3, DENSE = 985; // share of his mass; kg/m3 [A]
function itself(b: Board, r: Rider, lies: Lies): Lies { const s = r.height / RIDER.height, w = Math.sqrt(r.mass / RIDER.mass / s); b.length *= s; b.beam *= w; b.nose *= s; b.tail *= s; b.tuck! *= w; b.drag! *= s * w; b.thick = 0.2; const h = new Hull(b, [0, 0, 0], {}); b.cx = h.X.reduce((v, x, i) => v + x * h.A[i] * h.T[i], 0) / h.volume; b.thick *= r.mass / DENSE / h.volume; b.mass = r.mass * (1 - MOVES); r.whole = r.mass; r.mass *= MOVES; r.feet = 0.01 * r.mass; return { ...lies, x: b.cx + lies.x, y: lies.y * b.thick }; }
export const GEAR = Object.fromEntries(Object.entries(SETS).map(([k, v]) => [k, Object.keys(v)])) as Record<Kind, string[]>;
// gear: a name from the list above, or an object { board, foil, wing, straps, rider } whose parts are names or part tables; what is left out comes from the first set.
export function gearFor(kind: Kind, gear?: string | Parts): Gear {
  const sets = SETS[kind]; if (!sets) throw new Error(`unknown kind of ride: ${kind}`); const first = Object.keys(sets)[0];
  if (typeof gear === 'string' && !sets[gear]) throw new Error(`unknown gear for ${kind}: ${gear}`);
  const g = typeof gear === 'string' ? sets[gear] : { ...sets[first], ...sets[gear?.set!], ...gear }, part = <P extends object>(table: Record<string, P>, v: string | number | Partial<P> | null | undefined, base: string | number | Partial<P> | null | undefined): P | null => v == null ? null : typeof v === 'object' ? { ...table[base as string], ...v } : { ...(table[v] ?? (() => { throw new Error(`unknown part: ${v}`); })()) };
  const rider = bodied({ ...RIDER, ...sets[g.set ?? gear as string]?.rider, ...g.rider }, g.rider), board = part(BOARDS, g.board, sets[first].board) as Board; const lies = g.lies?.body ? itself(board, rider, g.lies) : g.lies || null;
  return { board, foil: kind === 'surf' ? null : part(FOILS, g.foil, sets[first].foil), wing: kind === 'wing' ? part(WINGS, g.wing, sets[first].wing) : null, straps: g.straps === true ? STRAPS[kind === 'surf' ? 'tow' : 'foil'] : g.straps || null, lies, rider };
}
// For a list of what there is: the parts of one gear and the volume of its hull in litres, as the water has it.
export function partsOf(kind: Kind, gear: string | Parts) { const g = gearFor(kind, gear); return { ...g, litres: 1000 * new Hull(g.board, [0, 0, 0], { planing: kind === 'surf', fins: false }).volume }; }
