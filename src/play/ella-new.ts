// Ella on trial, ?ella=new: her hair on cards and a suit that folds and is sewn. Her face, her bones, her way of moving and her colours are those of ella.js.
import { PLACES } from './person.js'; import { locked, lockMaps, NEOPRENE } from './locks.js'; import { figureCode } from './body.js'; import { paint as was } from './ella.js';
const swap = (s: string, a: string, b: string) => { if (s.split(a).length !== 2) throw new Error('ella-new.js: her paint has changed at ' + a.slice(0, 40)); return s.replace(a, () => b); };
export const HAIR = { root: [0.265, 0.198, 0.122], tip: [0.610, 0.535, 0.400], to: [-0.070, 1.706, 0], up: [-0.758, 0.652, 0] }; // silver-blond, linear
const end = was.indexOf('if(uCape.x+uCape.y+uCape.z>.01)'), from = was.indexOf('float cl=.95'); if (from < 0 || end < from) throw new Error('ella-new.js: her suit has changed');
// Her teeth: single ones, the two in front the widest, dark towards the corners of the mouth, where little light comes
const TEETH = `{float t=z*1000.,g=min(min(t,abs(t-8.1)),min(abs(t-14.4),abs(t-20.6))),w=max(.25,px*600.),u=ss(${(-0.0445).toFixed(4)},${(-0.0500).toFixed(4)},q.y);s.col=vec3(.66,.60,.49)*(1.-.45*ss(.30+w,.30,g))*mix(.30,1.,ss(20.,8.,t))*mix(.55,1.,u);s.rough=.28;s.soft=1.2;s.ao=.62*mix(.4,1.,ss(20.,8.,t));}`;
const rgb = (v: number[]) => `vec3(${v.map(x => x.toFixed(3)).join()})`;
export const paint = swap(swap(swap(was.slice(0, from) + 'neoprene(p,n,px,front,c,s);' + was.slice(end), 'void look(int m,', NEOPRENE(PLACES.SHG, PLACES.AXG) + 'void look(int m,'), '{s.col=vec3(.86,.80,.70)*(1.-.10*ss(.42,.5,abs(fract(p.z/.0078)-.5)));s.rough=.22;s.ao=1.25*ss(.0245,.0130,z);s.soft=1.2;}', TEETH), 's.col=mix(lo,hi,ss(.05,.75,st))*.80;', `s.col=mix(${rgb(HAIR.root)},${rgb(HAIR.tip)},ss(-.25,.80,st))*.92;`); // what lies under the cards has their colour
export const code = () => locked(figureCode(paint), HAIR); export { lockMaps };
