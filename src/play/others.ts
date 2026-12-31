// The craft of craft.html in the menu: one closed line "Experimental" at the foot of the Board page, with a card for each of CRAFTS. It is only a way there: the page of the craft has its own loop, and nothing of the setup knows of it.
//   const others = createOthers('crafts', { ask, tell })     ask(): { place, rider, stance, size, wind } as they are chosen now; others.show(false) where it is not offered
import { CRAFTS } from '../craft/crafts.js'; import { fold } from './sheets.js';
export interface Asked { place: string; rider: string; stance: number; size?: number; wind?: number }
// The address of the page: what is chosen, and of the numbers only those that he set himself
export const wayTo = (craft: string, o: Asked) => { const q = new URLSearchParams({ craft, place: o.place, rider: o.rider, stance: String(o.stance) }); for (const k of ['size', 'wind'] as const) if (Number.isFinite(o[k])) q.set(k, String(o[k])); return 'craft.html?' + q; };
export function createOthers(host: string, { ask, tell = s => s, go = to => { location.href = to; } }: { ask: () => Asked; tell?: (s: string) => string; go?: (to: string) => void }) {
  const box = document.getElementById(host)!, F = fold(host, { label: 'Experimental', done() {}, build(e) {
    const list = Object.assign(document.createElement('div'), { className: 'cards' }); for (const [key, c] of Object.entries(CRAFTS)) { const b = Object.assign(document.createElement('button'), { type: 'button', onclick: () => go(wayTo(key, ask())) }), pic = Object.assign(document.createElement('img'), { alt: '', draggable: false }); b.dataset.k = key; pic.onerror = () => pic.classList.add('none'); pic.src = new URL(`./pics/craft-${key}.webp`, import.meta.url).href; b.append(pic, Object.assign(document.createElement('b'), { textContent: c.name }), Object.assign(document.createElement('small'), { textContent: tell(c.line) })); list.append(b); }
    e.replaceChildren(list);
  } });
  return { fold: F, show(on: boolean) { box.hidden = !on; if (!on) F.close(); } };
}
