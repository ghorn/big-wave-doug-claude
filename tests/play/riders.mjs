// A version may leave riders out: whoever is not in RIDERS of src/play/riders.js. Their tests are then skipped, by name, and never pass or die at import. A rider who is listed but whose file is missing still fails.
import test from 'node:test'; import { RIDERS } from '../../src/play/riders.js';
export const rides = who => Object.hasOwn(RIDERS, who);
export const rider = async who => rides(who) ? import(`../../src/play/${who}.js`) : {};
export const testOf = (...who) => { const out = who.filter(w => !rides(w)); return out.length ? (name, f) => test(name, { skip: 'not in this version: ' + out.join(', ') }, f) : test; };
