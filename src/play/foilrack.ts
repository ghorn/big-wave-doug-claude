// The foils and the wing sets to choose from, side by side like the boards in rack.js: drawn from the shapes that are ridden, seen from above, nose up, all of a row at one scale. The first place is for the one that suits.
//   const foils = createFoilRack(root, (kind, key) => {})     key '' stands for the one that suits, whatever wave or wind comes
//   foils.show({ kind: 'wing', list, suits, on, calm, own: key => parts or null })     own: { foil, wing } if it was given other sizes in the workshop
import { BOARDS_OF, gearFor } from './parts.js'; import { foilShape, planform } from './shapes.js'; import { HALF, AREA, X0, X1 } from './outline.js';
import type { Gear, Kind } from '../ride/gear.js';
export type Foiled = Exclude<Kind, 'surf'>;
// What of a set is drawn, and what of it he may have in his own sizes
export type Hung = Pick<Gear, 'board' | 'foil' | 'wing'>;
export type Mine = Partial<Hung> | null | undefined;
interface Shown { kind: Foiled; list: string[]; suits: string; on?: string; calm?: boolean; own?: (key: string) => Mine }
type Ticked = HTMLElement & { setAttribute(name: string, value: unknown): void };
// What each is good for, in one line.
export const LINES: Record<Foiled, Record<string, string>> = {
  surffoil: { easy: 'Flies slowly and steadily. For small, soft waves', freeride: 'Faster than the big one and turns more', fast: 'Quick and lively. Wants speed before it flies', swift: 'Small, with a larger tail farther back. Steadier when it is fast and steep' },
  wing: { school: 'The larger board forgives the most. To learn on', easy: 'The same foil and wing on a smaller board. Flies a little sooner', light: 'A bigger wing on a bigger foil, for light wind. Pump to get up', freeride: 'Faster and turns more. Falls sooner too', freeride4: 'The same foil with less pull, for strong wind', fast: 'The quickest. For strong wind and sure feet' },
};
// One word for each, under its picture: without it the numbers mean nothing to somebody new.
export const WORDS = { surffoil: { easy: 'Big', freeride: 'Middle', fast: 'Small', swift: 'Steady' }, wing: { school: 'Learn', light: 'Breeze', easy: 'Easy', freeride: 'Middle', freeride4: 'Windy', fast: 'Small' } };
const cm2 = (m2: number) => Math.round(m2 * 1e4 / 10) * 10, one = (v: number) => String(Math.round(v * 10) / 10);
export const sizeOf = (kind: Foiled, p: Hung) => kind === 'wing' ? `${one(p.wing!.area)} m²` : `${cm2(p.foil!.area)} cm²`; // what is written under it
export const under = (kind: Foiled, p: Hung) => kind === 'wing' ? p.board.length > 1.9 ? 'big board' : `foil ${cm2(p.foil!.area)}` : `tail ${cm2(p.foil!.stab)}`;
const line = (pts: number[][]) => 'M' + pts.map(p => p.map(v => v.toFixed(3)).join(' ')).join('L') + 'Z', N = 24;
// A blade of the foil from above: its quarter chord lies straight, as in boards.js. y grows to the tail.
const blade = ({ half, root, tip }: { half: number; root: number; tip: number }, y: number) => { const a: number[][] = [], b: number[][] = []; for (let i = -N; i <= N; i++) { const v = i / N, c = root * planform(Math.abs(v), tip / root); a.push([v * half, y - c / 4]); b.unshift([v * half, y + c * 3 / 4]); } return line([...a, ...b]); };
// The hand wing from above, the outline of outline.js (lead, bulk and trail there).
const sail = (area: number) => { const k = Math.sqrt(area / AREA), a: number[][] = [], b: number[][] = []; for (let i = -N; i <= N; i++) { const v = i / N, q = Math.abs(v), x = v * HALF * k; a.push([x, -(X0 - 1.40 * q ** 3 + 0.103 - 0.067 * q ** 1.5) * k]); b.unshift([x, -(X1 + 0.42 * q + 0.10 * Math.sin(Math.PI * q) + 0.19 * q ** 10) * k]); } return { path: line([...a, ...b]), half: HALF * k, from: -(X0 + 0.103) * k, to: -X1 * k }; };
// All of one set: its lines, and the box they fill, in metres.
export function drawn(kind: Foiled, p: Hung) {
  const s = foilShape(p), long = s.front.x - s.back.x, w = kind === 'wing' ? sail(p.wing!.area) : null, y = w ? w.to + 0.22 + s.front.root / 4 : 0, front = blade(s.front, y), back = blade(s.back, y + long);
  return { front, back, beam: [y - s.front.root / 4, y + long + s.back.root / 2], sail: w?.path, strut: w && [w.from, w.to], half: Math.max(w?.half || 0, s.front.half), from: w ? w.from : y - s.front.root / 4, to: y + long + s.back.root * 3 / 4 };
}
const NS = 'http://www.w3.org/2000/svg', svg = (tag: string, o: Record<string, string>, ...kids: Node[]) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(o)) e.setAttribute(k, v); e.append(...kids); return e; };
const bar = (cls: string, [a, b]: number[]) => svg('path', { class: cls, d: `M0 ${a.toFixed(3)}V${b.toFixed(3)}` });
// The same in two short words, for the button that leads to them: ['Middle foil', '5 m² wing']. mine: its parts in his own sizes, if it has any
export const wordsOf = (kind: Foiled, k: string, mine?: Partial<Hung> | null) => { const p = { ...gearFor(kind, k), ...mine }, name = BOARDS_OF(kind).find(b => b.key === k)?.name || k; return kind === 'wing' ? [name.split(',')[0], `${sizeOf(kind, p)} wing`] : [`${WORDS[kind][k as 'easy']} foil`, sizeOf(kind, p)]; };
export function createFoilRack(root: Element, onPick: (kind: Foiled, key: string) => void) {
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, o: Partial<HTMLElementTagNameMap[K]> = {}) => Object.assign(document.createElement(tag), o), best = el('button', { type: 'button', className: 'best' }) as Ticked, rail = el('div', { className: 'foils' }), note = el('p', { className: 'quiet' }), S: { kind?: Foiled; suits?: string } = {}; let was = '';
  rail.setAttribute('role', 'group'); best.append(el('span'), el('b')); best.onclick = () => onPick(S.kind!, ''); root.append(best, rail, note);
  return {
    show({ kind, list, suits, on = '', calm = false, own = () => null }: Shown) {
      Object.assign(S, { kind, suits }); const is = on || suits, all = BOARDS_OF(kind), sets = list.map(k => ({ k, name: all.find(b => b.key === k)!.name, mine: own(k) })).map(o => ({ ...o, p: { ...gearFor(kind, o.k), ...o.mine } })), key = JSON.stringify([kind, sets.map(o => [o.k, o.p.foil, o.p.wing])]);
      if (key !== was) { was = key; const pics = sets.map(o => drawn(kind, o.p)), half = Math.max(...pics.map(d => d.half)) * 1.04, from = Math.min(...pics.map(d => d.from)) - 0.02, to = Math.max(...pics.map(d => d.to)) + 0.02;
        rail.dataset.kind = kind; rail.setAttribute('aria-label', kind === 'wing' ? 'Wing and foil' : 'Foil');
        rail.replaceChildren(...sets.map((o, i) => { const d = pics[i], b = el('button', { type: 'button' }), c = svg('svg', { viewBox: [-half, from, 2 * half, to - from].map(v => v.toFixed(3)).join(' '), 'aria-hidden': 'true' }); if (d.sail) c.append(svg('path', { class: 'cloth', d: d.sail }), bar('strut', d.strut!)); c.append(bar('beam', d.beam), svg('path', { class: 'front', d: d.front }), svg('path', { class: 'back', d: d.back }));
          b.dataset.k = o.k; b.append(c, el('b', { textContent: WORDS[kind][o.k as 'easy'] || '' }), el('span', { textContent: sizeOf(kind, o.p) }), el('small', { textContent: o.mine ? 'Yours' : under(kind, o.p) })); b.setAttribute('aria-label', `${o.name}${o.mine ? ', your sizes' : ''}`); b.onclick = () => onPick(kind, o.k === S.suits ? '' : o.k); return b; })); }
      for (const b of rail.children as unknown as Iterable<Ticked>) { b.setAttribute('aria-pressed', b.dataset.k === is); b.classList.toggle('suits', b.dataset.k === suits); }
      const name = (k: string) => all.find(b => b.key === k)?.name || k; best.firstChild!.textContent = kind === 'wing' ? 'Suggested for this wind' : calm ? 'Suggested for flat water' : 'Suggested for this wave'; best.lastChild!.textContent = name(suits); best.setAttribute('aria-pressed', is === suits); note.textContent = `${name(is)}${own(is) ? ', in your sizes' : ''}. ${LINES[kind][is] || ''}.`;
    }
  };
}
