export const KEPT = 'craft.wind', BLOWS = { land: { dir: 180, name: 'From the land', short: 'The land' }, along: { dir: 90, name: 'Along the beach', short: 'The side' }, sea: { dir: 0, name: 'From the sea', short: 'The sea' } };
const is = k => typeof k === 'string' && Object.hasOwn(BLOWS, k), KEYS = Object.keys(BLOWS);
export const blowsAs = (asked, kept) => is(asked) ? asked : is(kept) ? kept : 'land';
export function blowsLine({ now, put }) {
  let k = now; // short: a longer line makes the column so wide that Resume comes to lie on it
  return { chosen: () => k, line: { id: 'blows', text: 'Wind from', pic: 'wind', now: () => BLOWS[k].short + (k === now ? '' : ', next'), tells: () => `Wind: ${BLOWS[k].name}${k === now ? '' : ', from the next start on'}. Tap for another.`, does: () => { k = KEYS[(KEYS.indexOf(k) + 1) % KEYS.length]; put(k); } } };
}
