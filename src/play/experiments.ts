// "Experimental": a line at the foot of the page Board that opens below itself, a card for each of the other craft (src/craft/crafts.js). A card leads to craft.html, a page of its own, the one exception to "a sheet never leads to another page"; Menu there leads back.
// Nothing of it is fetched before the line is opened, and nothing of a craft before its card is tapped.
//   const others = createExperiments(host, { link(), leave(), pictures() });     link: what is chosen, for the address; leave: before the page goes; pictures: the cards are there, theirs may come.     others.show(may): not for whoever has a craft of their own
import { fold } from './sheets.js'; import { picture } from './setup.js';
export function createExperiments(host: HTMLElement, { link, leave, pictures }: { link(): Record<string, string | number>; leave(): void; pictures(): void }) {
  let nth = 0; const F = fold(host, { label: 'Experimental', done: () => { nth++; }, build: async e => {
    const mine = ++nth, note = document.createElement('p'), list = document.createElement('div'); note.className = 'quiet'; note.textContent = 'Early tries at other craft. They open on a page of their own.'; list.className = 'cards others'; e.append(note, list);
    let all; try { all = (await import('../craft/crafts.js')).CRAFTS; } catch { if (mine === nth) note.textContent = 'These could not be fetched. Check the connection and open this again.'; return; } if (mine !== nth) return;
    for (const [k, c] of Object.entries(all)) { if (c.hidden) continue; /* not ready to be shown: only by its address */ const b = document.createElement('button'), name = document.createElement('b'), line = document.createElement('small'); b.type = 'button'; b.dataset.key = k; name.textContent = c.name; line.textContent = c.line; b.innerHTML = picture('craft-' + k); b.append(name, line); b.onclick = () => { leave(); location.href = 'craft.html?' + new URLSearchParams(Object.entries({ craft: k, ...link() }).map(([n, v]) => [n, String(v)])); }; list.append(b); }
    pictures(); requestAnimationFrame(() => { if (mine === nth) F.box.scrollIntoView({ block: 'start', behavior: 'smooth' }); }); /* fold() has done so before the cards were there */ } });
  return { show(may: boolean) { if (!may) F.close(); host.hidden = !may; }, fold: F };
}
