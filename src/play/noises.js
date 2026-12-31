// The noises of the game, worked out in a thread beside the page: near two seconds of work. Asked for by prepareBeside() in sound.js, which does it itself, a little at a time, where there is no such thread.
import { prepare } from './sound.js';

const L = prepare(), all = new Set(), walk = o => { if (ArrayBuffer.isView(o)) all.add(o.buffer); else for (const v of Object.values(o)) walk(v); };
walk(L); postMessage(L, { transfer: [...all] });
