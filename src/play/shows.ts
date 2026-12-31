// What a card shows is what one gets. Which craft he takes at a spot, and which picture says so, are decided here and nowhere else: the card asks before the tap, the game at the tap. Tried for every spot, craft and person in tests/shows.test.mjs.
// No page in here.
export const water: (p: Water) => 'wake' | 'open' | 'waves' = p => p.wake ? 'wake' : p.open || p.calm ? 'open' : 'waves';
type Kind = 'surf' | 'surffoil' | 'wing';
type Water = { wake?: boolean; open?: boolean; calm?: boolean };
type Spot = Water & { key: string };
// The craft he takes at the spot p. at: where he is, kind: what he rides there, crafts: what he took by hand at an open water spot (by its key) and last on each water ('open', 'waves'), kinds: those he may take at p.
// On open water that is the wing until he chooses something else there; back at the waves it is what he had there. Behind the boat only a board goes.
export function kindAt(p: Spot, { at = null, kind = 'surf', crafts = {}, kinds = ['surf', 'surffoil', 'wing'] }: { at?: Spot | null; kind?: Kind; crafts?: Partial<Record<string, Kind>>; kinds?: Kind[] } = {}): Kind {
  const w = water(p), k = w === 'wake' ? 'surf' : p.key === at?.key ? kind : w === 'open' && crafts[p.key] || (at && water(at) === w ? kind : crafts[w] || (w === 'open' ? 'wing' : 'surf'));
  return kinds.includes(k) ? k : kinds[0];
}
// The pictures of places with somebody in them, by craft. A break is shown without anybody, so it is right for all.
export const PEOPLED: Partial<Record<string, Kind[]>> = { open: ['surf', 'surffoil', 'wing'], practice: ['surf', 'surffoil', 'wing'], boat: ['surf'] }, PEOPLE = ['doug', 'laird', 'ryan', 'ella', 'fabriel', 'thomas'];
// One that was not made is the place alone, never somebody else or another craft
export const placePicture = (p: Pick<Spot, 'key'>, kind: Kind, rider: string) => PEOPLED[p.key]?.includes(kind) && PEOPLE.includes(rider) ? `place-${p.key}-${kind}-${rider}` : `place-${p.key}`;
export const alone: (name: string) => string = name => /^place-[a-z]+-/.test(name) ? name.split('-').slice(0, 2).join('-') : ''; // the same place without him, until his has come
// The cards of craft and start show the one who rides, with their own board and wing (tools/rider-pictures.mjs). Without a name at the end they are Doug's, and kept from the start
const OWN = /^(gear-(surf|surffoil|wing)|start-(prone|tow|stand|kneel|wave))$/;
// The other craft, in each one's own paint (tools/craft-cards.mjs). Whoever has none sees Doug's
export const PAINTED = [...PEOPLE, 'brent', 'savannah']; const CRAFT = /^craft-[a-z]+$/;
export const pictureOf = (pic: string, rider: string) => rider !== 'doug' && (OWN.test(pic) && PEOPLE.includes(rider) || CRAFT.test(pic) && PAINTED.includes(rider)) ? `${pic}-${rider}` : pic;
