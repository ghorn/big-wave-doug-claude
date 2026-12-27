// Boards, foils and wings. SI units. [R] read at a source, [A] assumed: see docs/RIDE.md.
export const RIDER = { mass: 80, feet: 6, tall: 0.95, low: 0.55, least: 0.4, most: 1.15, stiff: 1.6, damp: 0.5, push: 3.2, trunk: [7, 1.5, 7], drag: 0.5, kneel: 0.4, prone: 0.16, hand: 1.35, power: [1000, 280], reserve: 15000 };
// Boards. length, beam, nose and tail rocker, thickness (middle), mass, tail width as a share of the beam, low: where the rocker is lowest, from the tail.
const BOARDS = {
  short: { length: 1.86, beam: 0.50, nose: 0.12, tail: 0.055, thick: 0.062, mass: 3, tailWide: 0.6, low: 0.42 },
  gun: { length: 3.05, beam: 0.52, nose: 0.24, tail: 0.08, thick: 0.082, mass: 6.5, tailWide: 0.42, low: 0.42 },
  tow: { length: 1.72, beam: 0.41, nose: 0.12, tail: 0.045, thick: 0.045, mass: 7, tailWide: 0.6, low: 0.42 },
  prone: { length: 1.42, beam: 0.53, nose: 0.06, tail: 0.02, thick: 0.085, mass: 4.5, tailWide: 0.8, low: 0.4 },
  l130: { length: 1.85, beam: 0.74, nose: 0.08, tail: 0.02, thick: 0.13, mass: 9, tailWide: 0.8, low: 0.4 },
  l95: { length: 1.65, beam: 0.64, nose: 0.07, tail: 0.02, thick: 0.122, mass: 6.5, tailWide: 0.8, low: 0.4 },
  l75: { length: 1.5, beam: 0.58, nose: 0.06, tail: 0.02, thick: 0.115, mass: 5.5, tailWide: 0.8, low: 0.4 },
};
const FOILS = { // area, aspect of the front wing; stabiliser area and arm; mast length, chord, thickness; parasitic drag area; mass
  easy: { area: 0.1550, aspect: 7.5, stab: 0.0300, arm: 0.65, mast: 0.75, chord: 0.12, thick: 0.019, drag: 0.0008, mass: 5 },
  freeride: { area: 0.1180, aspect: 9.63, stab: 0.0220, arm: 0.60, mast: 0.85, chord: 0.12, thick: 0.016, drag: 0.0007, mass: 4.5 },
  fast: { area: 0.0700, aspect: 9.9, stab: 0.0160, arm: 0.55, mast: 0.95, chord: 0.115, thick: 0.014, drag: 0.0006, mass: 4.2 },
};
const WINGS = { 6: { area: 6, span: 3.8, mass: 3.1 }, 5: { area: 5, span: 3.45, mass: 2.7 }, 4: { area: 4, span: 3.07, mass: 2.3 } };
const STRAPS = { tow: [0.11, -0.59], foil: [0.34, -0.36] }; // front and back foot, m ahead of the middle of the deck: at speed a planing board wants its rider far back [A]
const SETS = {
  surf: { short: { board: 'short' }, gun: { board: 'gun' }, tow: { board: 'tow', straps: STRAPS.tow } },
  surffoil: { easy: { board: 'prone', foil: 'easy' }, freeride: { board: 'prone', foil: 'freeride' }, fast: { board: 'prone', foil: 'fast' }, tow: { board: 'prone', foil: 'fast', straps: STRAPS.foil } },
  wing: { easy: { board: 'l130', foil: 'easy', wing: 6 }, freeride: { board: 'l95', foil: 'freeride', wing: 5 }, freeride4: { board: 'l95', foil: 'freeride', wing: 4 }, fast: { board: 'l75', foil: 'fast', wing: 4 } },
};
export const GEAR = Object.fromEntries(Object.entries(SETS).map(([k, v]) => [k, Object.keys(v)]));
// gear: a name from the list above, or an object { board, foil, wing, straps, rider } whose parts are names or part tables; what is left out comes from the first set.
export function gearFor(kind, gear) {
  const sets = SETS[kind]; if (!sets) throw new Error(`unknown kind of ride: ${kind}`); const first = Object.keys(sets)[0];
  if (typeof gear === 'string' && !sets[gear]) throw new Error(`unknown gear for ${kind}: ${gear}`);
  const g = typeof gear === 'string' ? sets[gear] : { ...sets[first], ...sets[gear?.set], ...gear }, part = (table, v, base) => v == null ? null : typeof v === 'object' ? { ...table[base], ...v } : { ...(table[v] ?? (() => { throw new Error(`unknown part: ${v}`); })()) };
  return { board: part(BOARDS, g.board, sets[first].board), foil: kind === 'surf' ? null : part(FOILS, g.foil, sets[first].foil), wing: kind === 'wing' ? part(WINGS, g.wing, sets[first].wing) : null, straps: g.straps === true ? STRAPS[kind === 'surf' ? 'tow' : 'foil'] : g.straps || null, rider: { ...RIDER, ...g.rider } };
}
