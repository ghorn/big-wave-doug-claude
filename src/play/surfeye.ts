// The surfing views of the game (camera.js: front, wide, over the shoulder, close) for anything that lets itself be carried by waves and is no ride of the game: the surf kayak on craft.html. Nothing of the views is here. This only finds out what the game knows from its plan: whether a wave has him, which one, how high it is and where it breaks. It only reads the ocean.
//   const eye = createSurfEye(field, 'wide'); each frame: cam = eye.step(dt, t, { p, q, nose, v, com, over, aspect, pads })     p, q: board or hull; com: his middle; over: he fell for good; pads: padsOf(...) of title.js or null
//   eye.name: the view chosen, one of eye.keys. eye.wave: the wave that has him, null while none does
// While no wave has him, out behind the break or on his way there, he has to see what comes: so long every view is the one from behind him, which looks where he goes. Only what he taps then is shown at once, and stays until the next wave has had him.
import { PlayCamera, viewsFor, viewOf } from './camera.js'; import { Lip } from './lip.js'; import { CONTACT } from '../field.js';
import type { WaveField, Wave, Water } from '../field.js';
import type { Sea } from './spots.js';
import type { Scene } from './views.js';
export interface Seen { p: number[]; q: number[]; nose: number[]; v: number[]; com: number[]; over?: boolean; aspect: number; pads?: Scene['pads'] }
// A wave has him from so many s before its crest is on him, if his nose is to the beach by so much; until he is so far behind the crest, or so far ahead of it that it no longer reaches him: m and heights of the wave. Or he turns round and paddles out: his nose is to the sea by so much, and he is slower than half the wave
export const TAKES = { soon: 5, first: 10 /* s, where he begins: he is put there for a wave, and the view does not change a second later */, nose: 0.3, behind: [3, 1.2], ahead: [14, 5], out: -0.5, slow: 0.5, rest: 1.2 /* s that has to hold before the view goes back behind him: a turn at the lip is none */ };
export function createSurfEye(field: WaveField, first = '') {
  const camera = new PlayCamera(field), lip = new Lip(field as unknown as Sea), W = {} as Water, pt = new Float64Array(3), out = new Float64Array(CONTACT.stride), s = { pose: null!, crest: 0, dir: field.def.dir || 1, tube: 0, lip: NaN, foil: false } as unknown as Scene; let wave: Wave | null = null, lost = 0, asked = false;
  // x of the crest of wave i at z: the sea is asked whose water it is at x, and that wave knows its own crest and those of its neighbours; from there one goes on
  const crest = (i: number, x: number, z: number, t: number) => { for (let n = 0; n < 6; n++) { const { w, j } = field.owner(x, z, t), d = i - w.i; if (!d) return j.crest; const c = d < 0 ? j.prev : j.next; if (d === -1 || d === 1) return c; x = c; } return NaN; };
  const size = field.def.scale * field.s.size, take = (w: Wave | null, t = 0, x = 0) => { wave = w; lost = 0; s.tube = 0; s.dir = w?.dir || field.def.dir || 1; lip.start(w ? { open: false, wave: w.i, crest: field.C, dir: s.dir, height: size, peak: w.zp } : { open: true }); if (w) lip.c = crest(w.i, x, w.zp, t); /* it looks for the crest near him, and this one may still be seconds away */ };
  const near = (w: Wave, p: number[], t: number) => p[0] - crest(w.i, p[0], p[2], t); // m that he is ahead of its crest, to the beach
  const finds = (dt: number, t: number, o: Seen) => { const { p, nose, v } = o;
    if (wave) { const d = near(wave, p, t), gone = !(d >= -TAKES.behind[0] - TAKES.behind[1] * size) || d > TAKES.ahead[0] + TAKES.ahead[1] * size && v[0] < TAKES.slow * field.C || !o.over && nose[0] < TAKES.out && v[0] < TAKES.slow * field.C; lost = gone ? lost + dt : 0; if (lost > TAKES.rest) { take(null); asked = false; } }
    if (!wave && !o.over && nose[0] > TAKES.nose) { const { w } = field.owner(p[0], p[2], t); for (const i of [w.i, w.i + 1]) { const c = field.wave(i), d = near(c, p, t); if (d > -0.5 * size && d < (camera.fresh ? TAKES.first : TAKES.soon) * field.C) { take(c, t, p[0] - d); break; } } } };
  return { camera, lip, scene: s, keys: viewsFor({ kind: 'surf' }), name: viewOf(first, { kind: 'surf' }), views: camera.views, get cam() { return camera.cam; }, get wave() { return wave; },
    use(k: string) { this.name = viewOf(k, { kind: 'surf' }); asked = true; camera.cut(); }, cut() { camera.cut(); take(null); asked = false; },
    step(dt: number, t: number, o: Seen) {
      if (dt > 0 || camera.fresh) finds(dt, t, o); const p = o.p; s.pose = { board: { p, q: o.q }, rider: { com: o.com } }; s.over = !!o.over; s.vel = o.v; s.course = Math.atan2(o.nose[2], o.nose[0]); s.pads = o.pads || null; s.crest = wave ? field.C : 0; lip.update(dt, t, p); s.lip = lip.behind; s.lipX = lip.c - p[0] || 0; s.tall = lip.tall; s.peak = lip.peak;
      pt[0] = o.com[0]; pt[1] = o.com[1]; pt[2] = o.com[2]; let in_ = 0; if (wave && !o.over) { field.contactMany(pt, t, out, 1, 0); in_ = out[CONTACT.roof] < 1e3 && field.water(pt[0], pt[1], pt[2], t, W).air ? 1 : 0; } s.tube += (in_ - s.tube) * (1 - Math.exp(-dt / 0.25));
      camera.name = wave || asked ? this.name : 'shoulder'; return camera.update(dt, t, s, o.aspect);
    } };
}
