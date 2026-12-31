// The sheet of the menus (kit.css, docs/MENUS.md): tabs that never move, one Back, and folds that open in their place. "Surfer & spot" and "Settings" are both made of it.
//   const tabs = createTabs(root, { spot: ['place', 'Spot'], ... }, { onTab })     root holds a .tabs and [data-tab] sections, or [data-step] ones. Each entry: picture, word
//   tabs.go(key)   tabs.on   tabs.say({ spot: 'Pipeline' })     what is chosen there, shown where there is room
//   fold(host, { label, build(element), done() })     one line that opens below itself; build is called each time it opens, done when it closes. Returns { open(), close(), button }
//   closeFolds(root)     when the page is left
//   whoButton(fn), sayWho({ face, rider, place }), showFaces()     the button "Surfer & spot": the same on the title, in a pause and after a ride
import { icon } from './icons.js';
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, o: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; }, PICS = new URL('./pics/', import.meta.url).href;
export const pill = (name: string, pic: string, fn?: ((e: MouseEvent) => void) | null, cls = ''): Pill => { const b = el('button', { type: 'button', className: `pill ${cls}`.trim(), onclick: fn || null }); b.innerHTML = icon(pic); b.append(el('span', { className: 'say' }, name)); return b as unknown as Pill; };

// What is chosen behind a tab, in more than a word. best: it is the suggested one
export interface Told { name: string; size?: string; best?: boolean }
export function createTabs<K extends string>(root: HTMLElement, tabs: Record<K, string[]>, { onTab = () => {} }: { onTab?: (key: K, was: string) => void } = {}) {
  const bar = root.querySelector<HTMLElement>('.tabs')!, box = root.querySelector<HTMLElement>('.in')!, all = {} as Record<K, HTMLButtonElement>, parts = [...root.querySelectorAll<HTMLElement>('[data-tab], [data-step]')], keyOf = (e: HTMLElement) => e.dataset.tab || e.dataset.step; let on = '' as K;
  for (const [k, [pic, name]] of Object.entries(tabs) as [K, string[]][]) { const b = all[k] = el('button', { type: 'button', onclick: () => T.go(k) }); b.dataset.k = k; b.innerHTML = `${icon(pic)}<span><b>${name}</b><small></small></span>`; bar.append(b); }
  const T = {
    get on() { return on; }, // a word, or { name, size, best }: that is told on a phone too, and in orange if it is not the suggested one (best: false)
    word(k: K, text: string) { all[k].querySelector('b')!.textContent = text; }, // another word for a tab, where it holds something else
    say(o: Partial<Record<K, string | Told>>) { for (const k in o) { const b = all[k], v = o[k]!; if (!b) continue; const s = b.querySelector('small')!; if (typeof v === 'string') { s.textContent = v; b.classList.remove('told', 'odds'); b.removeAttribute('aria-label'); continue; } s.replaceChildren(el('i', { textContent: v.name }), ...v.size ? [el('i', { className: 'size' }, v.size.replace(/ wing$/, ''), ...v.size.endsWith(' wing') ? [el('span', { textContent: ' wing' /* left out where it is too narrow */ })] : [])] : []); b.classList.add('told'); b.classList.toggle('odds', v.best === false); b.setAttribute('aria-label', [`${tabs[k][1]}: ${v.name}`, v.size, v.best === false && 'not the suggested one'].filter(Boolean).join(', ')); } },
    go(k: K) { if (!all[k]) k = Object.keys(all)[0] as K; const was = on; on = k; if (was !== k) for (const s of parts) if (keyOf(s) === was) closeFolds(s); for (const s of parts) s.hidden = keyOf(s) !== k; for (const [n, b] of Object.entries<HTMLButtonElement>(all)) b.setAttribute('aria-current', n === k ? 'step' : 'false'); if (was !== k) { box.scrollTop = 0; onTab(k, was); } }
  };
  return T;
}

const open = new Map<Node, () => void>(); // the folds that are open: their element, and how to close them
export function fold(host: string | HTMLElement, page: Page, tell = (s: string) => s) {
  const inside = el('div'), button = el('button', { type: 'button', className: 'line', onclick: () => F.toggle() }, el('span', {}, tell(page.label))), box = el('div', { className: 'fold' }, button, inside); button.setAttribute('aria-expanded', 'false'); (typeof host === 'string' ? document.getElementById(host)! : host).append(box);
  const F = { button, box, get isOpen() { return open.has(box); },
    open() { if (F.isOpen) return; open.set(box, F.close); button.setAttribute('aria-expanded', 'true'); page.build(inside); requestAnimationFrame(() => { if (!F.isOpen) return; let s = box.parentElement; while (s && !/auto|scroll/.test(getComputedStyle(s).overflowY)) s = s.parentElement; box.scrollIntoView({ block: s && box.offsetHeight > s.clientHeight - 40 ? 'start' : 'nearest', behavior: 'smooth' }); }); /* all of it, or as much as there is room for */ },
    close() { if (!open.delete(box)) return; button.setAttribute('aria-expanded', 'false'); page.done?.(); inside.replaceChildren(); }, toggle() { if (F.isOpen) F.close(); else F.open(); } };
  return F;
}
export const closeFolds = (root: Node = document) => { for (const [box, close] of [...open]) if (root.contains(box)) close(); };

// ---- the button that leads to who rides, where and on what ----
const whos: Who[] = []; let face = '', may = false;
const faces = () => { if (may && face) for (const w of whos) if (w.pic.dataset.of !== face) { w.pic.dataset.of = face; w.pic.onerror = () => { w.pic.removeAttribute('src'); delete w.pic.dataset.of; }; w.pic.src = `${PICS}rider-${face}.webp`; } };
export function whoButton(fn: () => void, id = '') { const pic = el('img', { alt: '', draggable: false }), rider = el('b'), place = el('small'), b = el('button', { type: 'button', className: 'pill who', onclick: fn }, pic, el('span', {}, rider, place)); b.title = 'Change the rider, the place or the board'; if (id) b.id = id; whos.push({ pic, rider, place }); return b; }
// The note over it while he has other gear than the suggested one, with the way back in one tap: boardNote(fn), sayBoard({ now, back }) or sayBoard(null). Where it stands after a ride nothing may move, so it then says that it is done
const notes: Note[] = []; export function boardNote(fn: () => void, stays = false) { const now = el('b'), back = el('small'), b = el('button', { type: 'button', className: 'pill odd', hidden: true, onclick: () => { b.disabled = true; fn(); } }); b.innerHTML = icon('same'); b.append(el('span', {}, now, back)); notes.push({ b, now, back, stays }); return b; }
export function sayBoard(o: { now: string; back: string } | null, done = '') { for (const n of notes) { if (!o && n.stays && done && !n.b.hidden) { n.now.textContent = done; n.back.textContent = 'From the next wave'; n.b.disabled = true; continue; } n.b.hidden = !o; n.b.disabled = false; if (o) { n.now.textContent = o.now; n.back.textContent = o.back; } } }
export function sayWho(o: { rider: string; place: string; face?: string }) { for (const w of whos) { w.rider.textContent = o.rider; w.rider.classList.toggle('long', (o.rider || '').length > 20); w.place.textContent = o.place; if (!o.face) { w.pic.removeAttribute('src'); delete w.pic.dataset.of; } } face = o.face || ''; faces(); }
export const showFaces = () => { may = true; faces(); }; // only when the game runs, so that the pictures hold nothing up

// ---- what each thumb does, drawn: it answers "how do I play" and "what does this switch do" at once ----
// lines: [who, what] or a plain line, already in the words of the rider. one: a single thumb. left: the thumb that steers the board is the left one
export function drawThumbs(host: Element, { one, left, lines }: { one: boolean; left: boolean; lines: (string | string[])[] }) {
  const steer = left ? 92 : 238, other = left ? 238 : 92, arrow = (x: number, d: 'x' | 'y') => d === 'x' ? `M${x - 12} 84h24M${x - 8} 80l-4 4 4 4M${x + 8} 80l4 4-4 4` : `M${x} 72v24M${x - 4} 76l4-4 4 4M${x - 4} 92l4 4 4-4`;
  host.innerHTML = `<svg viewBox="0 0 330 128" fill="none" stroke="#f6eedf" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="55" y="6" width="220" height="116" rx="18" stroke-opacity=".5" fill="rgba(0,0,0,.25)"/><path d="M57 58c40-26 74-30 104-10s70 16 112-8" stroke-opacity=".28"/>${one ? '' : `<circle cx="${other}" cy="84" r="21" stroke-opacity=".75"/><path d="${arrow(other, 'y')}"/>`}<circle cx="${steer}" cy="84" r="21" fill="#ffd06b" stroke="none"/><path d="${arrow(steer, 'x')}" stroke="#10222b" stroke-width="2"/><g fill="#f6eedf" stroke="none" font-size="12.5" font-weight="650" text-anchor="middle"><text x="${steer}" y="54">${one ? 'Steer' : 'Board'}</text>${one ? '' : `<text x="${other}" y="54">Wing</text>`}</g></svg>`;
  host.classList.toggle('one', one); if (one) host.replaceChildren(); /* one thumb: the row below says which, a drawing adds nothing */ host.append(el('ul', {}, ...lines.map(l => Array.isArray(l) ? el('li', {}, el('b', {}, l[0] + ' '), l[1]) : el('li', {}, l))));
}
// A button with a picture and a word below or beside it
export type Pill = Omit<HTMLButtonElement, 'lastElementChild'> & Node & { lastElementChild: HTMLElement; setAttribute(name: string, value: unknown): void };
export interface Page { label: string; build(element: HTMLElement): unknown; done?(): unknown }
interface Who { pic: HTMLImageElement; rider: HTMLElement; place: HTMLElement }
interface Note { b: HTMLButtonElement; now: HTMLElement; back: HTMLElement; stays: boolean }
