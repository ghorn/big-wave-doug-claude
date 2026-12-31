// What the player saw and heard of an outing, beside the poses of tape.js, so that a film can show it as it was: the page, his view, his thumbs, the names and arrows in the scene, the sound. All of it is written down by the parts of the ride (seenui.js, seenas.js, thumbs.js, heard.js); this only puts them together. It only writes down.
//   const S = createSeen(body, skip);  sound = S.ears.over(createSound())      skip: what is never filmed
//   S.begin(t)                          a new outing
//   S.picture(t, pace, kept, { cam, helps, aid, fingers, heard })      after each picture of it: kept: whether tape.js has kept this one, and only then the rest is asked for; pace: how fast the time goes, 1: as ever
//   S.clock(t) => r, S.when(r) => t     from the clock of the sea to that of the player, and back
//   S.helps(t) => what was shown with M.show() of helpmarks.js then;   S.eyes.at(t), S.aids.at(t), S.fingers, S.ears, S.ui as they are
import { SeenAs } from '../play/seenas.js'; import { SeenUi, SeenAids } from '../play/seenui.js'; import { ThumbLog, type Read } from '../play/thumbs.js'; import { Heard } from '../play/heard.js';
import type { Help } from './helpmarks.js';
type Cam = Parameters<SeenAs['push']>[1]; type Aid = Parameters<SeenAids['push']>[1]; type Said = Parameters<Heard['push']>[1];
export interface Now { cam: Cam; helps: Help[]; aid: Aid; fingers: Read; heard: Said }
const LONG = 122; // s, as long as the tape and a little
// The page is written down from its beginning on, and an outing may last an hour. So every AFRESH s another recorder begins, and once that has BACK s, more than a film may be long, the older one is let go: what lies on the phone stays level
const AFRESH = 180, BACK = 100;
export function createSeen(body: HTMLElement, skip: string, Ui: new (b: HTMLElement, o: { skip: string }) => SeenUi = SeenUi) {
  const uis = [new Ui(body, { skip }), new Ui(body, { skip })]; let on = [uis[0]], since = 0 /* r: when the newest of them began */; const eyes = new SeenAs(), aids = new SeenAids(), fingers = new ThumbLog(), ears = new Heard(); let r = 0, last = NaN, marks: [t: number, list: Help[]][] = [];
  return { get ui() { return on[0]; }, eyes, aids, fingers, ears, get r() { return r; }, clock: (t: number) => eyes.clock(t), when: (r: number) => eyes.when(r),
    begin(t: number) { r = 0; last = t; marks = []; eyes.clear(); aids.clear(); fingers.clear(); ears.clear(); for (const u of on) { u.end(); u.drop(); } on = [uis[0]]; since = 0; on[0].begin(t); },
    picture(t: number, pace: number, kept: boolean, now: () => Now) {
      if (t > last) { r += (t - last) / Math.min(8, Math.max(0.05, pace || 1)); last = t; } ears.now = r; for (const u of on) u.tick(t, undefined, eyes.n > 1 ? undefined : r); if (on.length < 2 ? r - since > AFRESH : r - since > BACK) { if (on.length < 2) { const next = uis[+(on[0] === uis[0])]; since = r; next.begin(t); on.push(next); } else { on[0].end(); on[0].drop(); on.shift(); } } if (!kept) return; const o = now(); eyes.push(t, o.cam, false, { r }); ears.push(r, o.heard); fingers.push(t, o.fingers); aids.push(t, o.aid);
      if (o.helps.length || marks.at(-1)?.[1].length) { marks.push([t, o.helps.map(h => ({ ...h, at: [...h.at], v: [...h.v] }))]); if (marks[0][0] < t - 2 * LONG) marks = marks.filter(m => m[0] >= t - LONG); }
    },
    helps(t: number): Help[] { let a = 0, b = marks.length; while (a < b) { const m = a + b >> 1; if (marks[m][0] <= t + 1e-9) a = m + 1; else b = m; } return a ? marks[a - 1][1] : []; } };
}
export type Seen = ReturnType<typeof createSeen>;
