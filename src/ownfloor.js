// Fetches the seafloor of a place that has a file of its own, when somebody goes there, and lays it out. Before its hills, which join on to it. Nothing to do for the others.
import { OWN, ownFloor, loadFloor } from './floor.js'; import { inTurn } from './pull.js';
// The maps of all, and that of the place somebody begins at if it has its own, told as one fetch
export async function floorFor(key, o) { const own = OWN.includes(key), [a, b] = inTurn(o, own ? [`floor-${key}.json`, `floor-${key}.bin.gz`] : []), data = await loadFloor(undefined, a); if (own) await ownFloor(data, key, undefined, b); return data; }
export async function layOut(engine, key, w) { if (OWN.includes(key) && await w.trying('it', 'the sea bed', o => ownFloor(engine.floorData, key, undefined, o)) && engine.field.key === key) engine.useFloor(); }
