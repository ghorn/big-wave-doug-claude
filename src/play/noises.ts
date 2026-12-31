// The noises of the game, worked out in a thread beside the page: near two seconds of work. Asked for by prepareBeside() in sound.js, which does it itself, a little at a time, where there is no such thread.
import { prepare } from './sound.js';

const L = prepare()!, all = new Set<ArrayBuffer>(), walk = (o: object) => { if (ArrayBuffer.isView(o)) all.add(o.buffer as ArrayBuffer); else for (const v of Object.values(o)) walk(v); };
walk(L); postMessage(L, { transfer: [...all] });
