// Ella on trial, ?ella=new: her hair on cards and a suit that folds and is sewn. Her face, her bones, her way of moving and her colours are those of ella.js.
import { PLACES } from './person.js'; import { locked, lockMaps, NEOPRENE } from './locks.js'; import { figureCode } from './body.js'; import { paint as was } from './ella.js';
const swap = (s: string, a: string, b: string) => { if (s.split(a).length !== 2) throw new Error('ella-new.js: her paint has changed at ' + a.slice(0, 40)); return s.replace(a, () => b); };
export const HAIR = { root: [0.235, 0.158, 0.080], tip: [0.760, 0.675, 0.500], to: [-0.070, 1.706, 0], up: [-0.758, 0.652, 0] }; // silver-blond, linear
const end = was.indexOf('if(uCape.x+uCape.y+uCape.z>.01)'), from = was.indexOf('float cl=.95'); if (from < 0 || end < from) throw new Error('ella-new.js: her suit has changed');
export const paint = swap(was.slice(0, from) + 'neoprene(p,n,px,front,c,s);' + was.slice(end), 'void look(int m,', NEOPRENE(PLACES.SHG, PLACES.AXG) + 'void look(int m,');
export const code = () => locked(figureCode(paint), HAIR); export { lockMaps };
