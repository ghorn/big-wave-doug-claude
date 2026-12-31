// Doug's Ditch: a chalk line on the wall where somebody got highest, with name and height: one for each size of the wave, kept on this device. It only reads the ride.
//   const chalk = createChalk(() => site.place, storage);   chalk.see(game, real, name): once a picture; real: false in a replay and a rehearsal, which count for nothing
// What counts is the middle of the board over still water while he stands. The line is drawn when the fall is over, WAIT pictures after the ride, or when he goes on before that: the camera then looks at the wall
export interface Mark { y: number; who: string }
interface Wall { L: { face: number }; chalk(m: Mark | null): void }
interface Ridden { state: string; mode?: string; pose?: { board: { p: number[] } } | null }
const KEY = 'ditch-chalk-1', WAIT = 60;
export const sizeOf = (face: number) => face.toFixed(1);
export function createChalk(place: () => Wall | null, storage: Pick<Storage, 'getItem' | 'setItem'> | null = null) {
  let all: Record<string, Mark> = {}, top = -Infinity, who = '', since = 0, shown: Wall['L'] | null = null; try { const o = JSON.parse(storage?.getItem(KEY) || '{}'); for (const k in o) if (Number.isFinite(o[k]?.y) && typeof o[k].who === 'string') all[k] = { y: o[k].y, who: o[k].who.slice(0, 20) }; } catch { all = {}; }
  return { get all() { return all; }, see(g: Ridden, real: boolean, name: string) { const D = place(); if (!D?.L) { top = -Infinity; return; } const k = sizeOf(D.L.face);
    if (D.L !== shown) { shown = D.L; top = -Infinity; D.chalk(all[k] || null); }
    if (!real) return; if (g.state === 'ride') { if (g.mode === 'stand' && g.pose && g.pose.board.p[1] > top) { top = g.pose.board.p[1]; who = name; } since = 0; return; }
    if (top === -Infinity || g.state === 'over' && ++since < WAIT) return; const y = Math.round(top * 100) / 100; top = -Infinity; if (y <= 0 || all[k] && all[k].y >= y) return; all[k] = { y, who }; D.chalk(all[k]); try { storage?.setItem(KEY, JSON.stringify(all)); } catch { /* not kept then */ } } };
}
