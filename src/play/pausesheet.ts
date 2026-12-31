// The Pause sheet of the ride and of the other craft: one column of buttons at the side, and Resume where the thumb is. It knows neither page; each hands it its lines. Its looks are pausesheet.css, over kit.css.
//   const sheet = createPauseSheet($('paused'), lines, { onResume })
//   lines: { id, text, pic, short?, does }     a button. short: its name on a phone lying on its side. red: it ends the ride. pair: it stands with others of its kind, for which `sheet.add` may bring more later
//          { ..., on }        a switch: on() says whether it is on
//          { ..., now }       a choice of a few: now() says in words what is chosen, a tap takes the next. tells: the whole of it, read aloud
//          { ..., may }       there only while may() is true: what cannot be done is not there, instead of grey
//          an element         a button somebody else has made
//          null               a gap
//   sheet.show(places, west)   puts it up to date and in place: places are those of the pads, west: his main thumb is the left one. Returns the free part of the picture, [left, top, right, bottom] as shares of the screen
import { pill, type Pill } from './sheets.js';
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export interface PauseLine { id: string; text: string; pic: string; short?: string; red?: boolean; pair?: boolean; does?: () => void; on?: () => boolean; now?: () => string; tells?: () => string; may?: () => boolean }
export type PauseEntry = PauseLine | HTMLElement | null;
export const APART = { rim: 14, near: 10, low: 34, top: 44 }; // px: Resume from the rim of the screen, from the column, from the lower edge; the word Paused above
export interface Around { W: number; H: number; column: { left: number; top: number; right: number }; big: number; at: { x: number; y: number } | null; west: boolean }
// Where Resume stands, its corner in px, or null where nobody has pads: under the thumb, beside the small buttons, never on them
export function resumeAt({ W, H, column: c, big: d, at: p, west }: Around): [number, number] | null {
  if (!p) return null; const m = APART.rim, up = H > W, by = up || H < 561, most = W - d - (up ? 10 : m), lo = by ? west ? 10 : Math.min(most, c.right + APART.near) : m, hi = by && west ? Math.max(10, c.left - APART.near - d) : most; return [clamp(p.x - d / 2, lo, hi), clamp(p.y - d / 2, m, H - d - APART.low)];
}
// What the column leaves of the picture: all above it, or all beside it, whichever is more
export function roomBy({ W, H, column: c, west }: Pick<Around, 'W' | 'H' | 'column' | 'west'>): number[] { const top = APART.top, side = west ? c.left : W - c.right; return c.top - top > Math.min(side, H - top) || H < 561 ? [0, top / H, 1, c.top / H] : west ? [0, top / H, c.left / W, 1] : [c.right / W, top / H, 1, 1]; }

export function createPauseSheet(root: HTMLElement, lines: PauseEntry[], { onResume }: { onResume: () => void }) {
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') => { const e = document.createElement(tag); if (className) e.className = className; e.textContent = text; return e; };
  const column = el('div', 'column'), next = el('button', 'next', 'Resume'), all: [Pill, PauseLine][] = []; let pair: HTMLElement | null = null; next.id = 'resume'; next.type = 'button'; next.onclick = onResume; root.append(el('h2', '', 'Paused'), column, next);
  const fresh = ([b, l]: [Pill, PauseLine]) => { if (l.may) b.hidden = !l.may(); if (l.on) b.setAttribute('aria-pressed', l.on()); if (l.now) { b.lastElementChild.lastElementChild!.textContent = l.now(); if (l.tells) b.setAttribute('aria-label', l.tells()); } };
  const add = (l: PauseLine): Pill => {
    const b = pill(l.now ? '' : l.text, l.pic, () => { l.does?.(); if (l.on || l.now) fresh(one); }, l.red ? 'red' : l.now ? 'either' : ''), one: [Pill, PauseLine] = [b, l], say = b.lastElementChild; b.id = l.id; if (l.now) say.append(el('small', '', l.text), el('b')); else if (l.short) say.dataset.short = l.short;
    if (l.pair) { if (!pair) column.append(pair = el('div', 'pair')); pair.append(b); } else column.append(b); all.push(one); fresh(one); return b;
  };
  for (const l of lines) if (!l) column.append(el('i', 'apart')); else if (l instanceof HTMLElement) column.append(l); else add(l);
  return { column, resume: next, add, fresh: () => all.forEach(fresh), show(places: ({ x: number; y: number } | null | undefined)[], west: boolean) {
    all.forEach(fresh); root.dataset.thumb = west ? 'left' : 'right'; const c = column.getBoundingClientRect(), a = { W: innerWidth, H: innerHeight, column: c, west }, r = resumeAt({ ...a, big: next.offsetWidth || 122, at: places[1] || places[0] || null }); next.style.transform = r ? `translate(${r[0]}px,${r[1]}px)` : ''; return roomBy(a); } };
}
export type PauseSheet = ReturnType<typeof createPauseSheet>;
