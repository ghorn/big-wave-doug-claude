// The practice part of the game: named moments to begin at (scenes.js), kept ones, and their links. What it needs of the page comes in; it never draws in the ride itself.
//   const practice = createPractice({ game, field, air, places, storage, points, stage })
//   practice.list()                       the scenes of the game and his own: { scene, own }
//   await practice.open(scene)            into the middle of it and round and round. False when it cannot be, true also when he starts at the beginning of that wave because the moment does not come any more
//   await practice.open(scene, how)       a lesson on it (all of how may be left out): { goal, say } instead of those of the scene, null for none; onTry() when he is put at the begin of a try;
//                                         onEnd(try, fell) when one is over, try as in loop.js or null when it was too short to be one; it may leave() or open() the next. onStop() once, when the loop is over for whatever reason, also when the moment does not come any more
//   practice.leave()                      out of it and to the title; what he had chosen himself is there again
//   await practice.keep(name)             the moment he is at, or the begin of the loop, or AGO s before the fall: the scene, kept, or null
//   practice.may(), practice.drop(i), await practice.link(scene), practice.panel(element)
// stage: what the page does for it
//   go(place) async, set(scene), rest(plan) async, begin(scene) -> on the start of the wave, still; loop(scene, ok, how); leave(); say(text)
import { Game, FIELDS, STEP } from './game.js'; import { SCENES } from './scenes.data.js'; import { isScene, keepScene, logOf, arrives, linkText, fromLink, TOLS } from './scenes.js'; import { wait, screen, shown, pieces } from '../loading.js';
import type { Waiting } from '../loading.js';
import type { Parted } from './game.js';
import type { Goal, Loop } from './loop.js';
import type { Scene } from './scenes.js';
import type { Place } from './places.js';
export const AGO = 3, KEPT = 20, STORE = 'wave-lab:scenes', CHANGED = 'This moment did not come. He starts at the beginning of the wave.'; // s; how many of his own; where
declare global { var RELEASE: string | undefined }
const NOW = /^release ([\w.]+)/.exec(globalThis.RELEASE || '')?.[1] || '', ours = (s: Scene | null | undefined): s is Scene => isScene(s) && s.release === NOW; // what was kept in another release is left out
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, o: object = {}, ...kids: (Node | string)[]) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const WAY: [id: string, share: number][] = [['wave', 15], ['water', 10], ['sea', 5], ['learn', 5], ['make', 15], ['it', 35], ['way', 15]]; // what the way into a scene is made of, and about how long each takes; what is there already is passed over
export function createPractice({ game, field, air, places, storage, points, stage, loop }: Needs): Practice {
  let own: Scene[] = [], busy = false; try { own = (JSON.parse(storage.getItem(STORE)!) as Scene[] || []).filter(ours); } catch { /* none, or no store */ }
  const store = () => { try { storage.setItem(STORE, JSON.stringify(own)); return true; } catch { return false; } }, steps = () => game.state === 'over' ? game.stop : game.state === 'ride' ? game.count : 0;
  const ride = (w: Waiting, id: string, job: ReturnType<Game['lead']>) => { let r = {} as IteratorResult<number, boolean>; return pieces(w, id, ms => { const end = performance.now() + ms; do r = job.next(); while (!r.done && performance.now() < end); return r.done; }, () => ({ part: r.value as number || 0, text: 'Riding up to that moment' })).then(() => r.value === true); };
  const P: Practice = {
    list: () => [...SCENES.map(scene => ({ scene, own: false })), ...own.map(scene => ({ scene, own: true }))], get busy() { return busy; },
    async open(s: Scene, how: How | null = null) {
      if (busy || !isScene(s) || !places.some(p => p.key === s.place)) return false; busy = true; let on = false; const w: Waiting | null = screen('Setting the scene', WAY, true), B = document.body.classList; B.add('fetching'); // the whole screen from the tap to the moment itself: with a strip in the corner the title came back for seconds, as if nothing had been tapped
      try {
        await shown(); if (!await stage.go(s.place, w)) return false; await w.begin('sea', 'Setting the scene'); stage.set(s); on = true;
        await pieces(w, 'learn', ms => game.learn(ms), () => game.lesson); await stage.rest(s, w); await w.begin('way', 'Riding up to that moment');
        stage.begin(s); const job = game.lead(s.plan, logOf(s, FIELDS), s.n), ok = await ride(w, 'way', job) && arrives(s, game.b.board.p); stage.loop(s, ok, how); return true;
      } finally { if (on) stage.done(); B.remove('fetching'); w.finish(); busy = false; }
    },
    leave: () => { if (!busy) stage.leave(); },
    may: () => !busy && !!game.plan && steps() * STEP > 1,
    async keep(name = '') {
      if (!P.may()) return null; const G = game, n = Math.max(2, Math.min(steps() - 1, Math.round(((loop.on ? loop.a : G.state === 'over' ? G.plan!.t + (steps() * STEP) - AGO : Infinity) - G.plan!.t) / STEP))), t = G.plan!.t + n * STEP, L = points(), i = L.findIndex(p => p.t >= t), a = L[i - 1] || L[i], b = L[i] || L.at(-1); if (!b) return null;
      const f = b.t > a?.t ? (t - a.t) / (b.t - a.t) : 0, at = a ? [a.x + (b.x - a.x) * f, 0, a.z + (b.z - a.z) * f] : [b.x, 0, b.z], rec = G.record(), choice = { ...G.choice }, sea = field(), place = places.find(p => p.key === rec.place!.key), w = wait('Keeping this moment'); busy = true;
      try { for (const tol of TOLS) { const s = keepScene(rec, { n, at, tol, release: NOW, name: name || `${place?.name || rec.place!.key}, ${(n * STEP).toFixed(1)} s into the ride`, size: rec.place!.size ?? null, wind: rec.place!.wind ?? null }), g = new Game({ field: sea, air }); g.set(choice); if (!await ride(w, 'it', g.lead(s.plan, logOf(s, FIELDS), n))) continue; s.at[1] = +g.b.board.p[1].toFixed(2); if (!isScene(s) || !arrives(s, g.b.board.p)) continue; own.push(s); if (own.length > KEPT) own.shift(); store(); return s; } return null; } finally { w.finish(); busy = false; }
    },
    drop(i: number) { own.splice(i, 1); store(); },
    link: async (s: Scene) => `${location.origin}${location.pathname}?scene=${s.key && SCENES.some(q => q.key === s.key) ? s.key : await linkText(s)}`,
    asked: async (text: string) => SCENES.find(s => s.key === text) || await fromLink(text).then(s => ours(s) ? s : null),
    // What stands on the sheet "Practice" (kit.css, docs/MENUS.md)
    panel(box: HTMLElement, { leave = () => {}, tune = null }: { leave?(): void; tune?: { may(): boolean; run(): unknown } | null } = {}) {
      const line = (text: string, fn: () => unknown, small = '', cls = 'line go-on') => el('button', { type: 'button', className: cls, onclick: fn }, el('span', {}, text, ...(small ? [el('small', { textContent: small })] : []))), group = (...kids: Node[]) => el('div', { className: 'group' }, ...kids);
      const draw = () => {
        const row = ({ scene: s, own: mine }: { scene: Scene; own?: boolean }, i?: number) => { const p = places.find(p => p.key === s.place), go = line(s.name || p?.name || s.place, () => { leave(); P.open(s).catch(e => { console.warn('no scene', e); stage.say('This moment could not be opened.'); }); }, s.say || ''); if (!mine) return [go];
          const said = el('button', { type: 'button', className: 'btn', textContent: 'Copy link', onclick: async () => { const text = await P.link(s); try { await navigator.clipboard.writeText(text); said.textContent = 'Copied'; } catch { said.replaceWith(el('input', { value: text, readOnly: true, onfocus: (e: { target: HTMLInputElement }) => e.target.select() })); } } }); return [go, el('div', { className: 'both' }, said, el('button', { type: 'button', className: 'btn', textContent: 'Remove', onclick: () => { P.drop(i!); draw(); } }))]; };
        const now: Node[] = []; if (P.may()) { const keep = line('Keep this moment', async () => { keep.disabled = true; const s = await P.keep(); if (s) draw(); else keep.querySelector('span')!.textContent = 'This moment could not be kept'; }, 'To come back to it, or to send it to a friend', 'line'); now.push(keep); } if (tune?.may()) now.push(line('Tune the ride', () => { leave(); tune.run(); }, 'Another board, fins or weight, while the same seconds go round'));
        box.replaceChildren(...(now.length ? [group(...now)] : []), ...(own.length ? [group(el('h3', { textContent: 'Your own' }), ...own.flatMap((scene, i) => row({ scene, own: true }, i)))] : []), group(el('h3', { textContent: 'To try' }), ...SCENES.filter(s => !s.lesson).flatMap(scene => row({ scene })))); }; draw();
    }
  };
  return P;
}
type Try = ReturnType<Loop['add']>;
export interface How { goal?: Goal | null; say?: string | null; onTry?(): void; onEnd?(one: Try, fell: boolean): void; onStop?(): void }
interface Stage { go(place: string, w: Waiting): Promise<boolean>; set(s: Scene): void; rest(s: Scene, w: Waiting): Promise<unknown>; begin(s: Scene): void; loop(s: Scene, ok: boolean, how: How | null): void; leave(): void; done(): void; say(text: string): void }
interface Needs { game: Game; field(): Parted['field']; air: Parted['air']; places: Pick<Place, 'key' | 'name'>[]; storage: Pick<Storage, 'getItem' | 'setItem'>; points(): { t: number; x: number; z: number }[]; stage: Stage; loop: Loop }
export interface Practice { list(): { scene: Scene; own: boolean }[]; readonly busy: boolean; open(s: Scene, how?: How | null): Promise<boolean>; leave(): void; may(): boolean; keep(name?: string): Promise<Scene | null>; drop(i: number): void; link(s: Scene): Promise<string>; asked(text: string): Promise<Scene | null>; panel(box: HTMLElement, o?: { leave?(): void; tune?: { may(): boolean; run(): unknown } | null }): void }
