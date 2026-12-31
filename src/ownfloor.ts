// Fetches the seafloor of a place that has a file of its own, when somebody goes there, and lays it out. Before its hills, which join on to it. Nothing to do for the others.
import { OWN, ownFloor, loadFloor } from './floor.js'; import { inTurn } from './pull.js';
// The maps of all, and that of the place somebody begins at if it has its own, told as one fetch
export async function floorFor(key: string, o: Getting) { const own = OWN.includes(key), [a, b] = inTurn(o, own ? [`floor-${key}.json`, `floor-${key}.bin.gz`] : []), data = await loadFloor(undefined, a); if (own) await ownFloor(data, key, undefined, b); return data; }
import type { FloorData } from './floor.js';
import type { Waiting } from './loading.js';
import type { Getting } from './pull.js';
export async function layOut(engine: { floorData?: FloorData; field: { key: string }; useFloor(): void }, key: string, w: Pick<Waiting, 'trying'>) { if (OWN.includes(key) && await w.trying('it', 'the sea bed', o => ownFloor(engine.floorData!, key, undefined, o)) && engine.field.key === key) engine.useFloor(); }
