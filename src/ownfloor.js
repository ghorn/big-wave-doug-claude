// Fetches the seafloor of a place that has a file of its own, when somebody goes there, and lays it out. Before its hills, which join on to it. Nothing to do for the others.
import { OWN, ownFloor } from './floor.js';
export async function layOut(engine, key, w) { if (OWN.includes(key) && await w.trying('it', 'the sea bed', o => ownFloor(engine.floorData, key, undefined, o)) && engine.field.key === key) engine.useFloor(); }
