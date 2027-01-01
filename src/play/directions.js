// Surfer's left (-1) and right (+1) looking towards shore. Percentages
// are launch priors for the modeled swell, not a census. See docs/DIRECTIONS.md.
export const MIX = {
  pipeline: { common: -1, share: .60 },
  nazare: { common: -1, share: .70 },
  jaws: { common: 1, share: .75 }
};
export const BOTH = Object.keys(MIX);
export const ONE_WAY = ['steamer', 'rincon', 'sunset', 'wedge', 'teahupoo', 'waimea', 'mavericks'];

export function wayOptions(place) {
  if (!BOTH.includes(place)) return [];
  const one = (to, note) => ({ to, note, key: to < 0 ? 'left' : 'right', name: to < 0 ? 'Left' : 'Right' });
  const { common } = MIX[place];
  return [{ to: 0, key: 'both', name: 'Both', note: '' }, one(common, 'Common'), one(-common, 'Uncommon')];
}

export function selectedSide(place, saved) {
  return BOTH.includes(place) && (saved === 1 || saved === -1) ? saved : 0;
}

// One random phase per visit travels with the choice into the background
// planner. The previous wave identifies this draw. A second planner, a
// paused frame, a retry and a recording cannot reroll it. The scout must
// still find a real section on this side, and may fall back if none exists.
export function waveSide(place, side = 0, phase, previous) {
  if (side || phase === undefined || !BOTH.includes(place)) return side;
  const { common, share } = MIX[place];
  // A small seeded shuffle keeps the next side independent of the waves'
  // repeating set pattern. It never changes the sea's random seed.
  let u = ((phase * 4294967296) >>> 0) + Math.imul((previous ?? -1) + 1, 0x9e3779b9);
  u = Math.imul(u ^ u >>> 16, 0x21f0aaad);
  u = Math.imul(u ^ u >>> 15, 0x735a2d97);
  return ((u ^ u >>> 15) >>> 0) / 4294967296 < share ? common : -common;
}
