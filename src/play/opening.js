// The film behind the first loading screen: Nazare with its helicopter, drawn beforehand by our own engine (docs/FILM.md). play.html shows the still by itself, before any code is here, and begins the film when the game says that the wave has come. The game never waits for it.
// This puts the name over it, where the first page has it, so that it stays where it is while the film fades away over the living sea.
//   leave()   the game is ready: the film goes, and with it the memory it took
import { logo } from './logo.js';
const box = document.getElementById('opening'), film = box?.querySelector('video'), wait = document.getElementById('loading'), FADE = 1100;
const mark = document.createElement('div'); mark.innerHTML = logo().replaceAll('logo-k', 'logo-l');
if (box) { const h = document.createElement('h1'); h.append(...mark.childNodes); mark.append(h); mark.className = 'title mark'; } else mark.className = 'mark';
wait?.append(mark);
export function leave() {
  mark.replaceChildren(...(mark.querySelector('h1')?.childNodes || mark.childNodes)); mark.className = 'mark'; if (!box?.isConnected) return; keep(film?.dataset.src); box.classList.add('gone'); document.body.classList.remove('opening');
  setTimeout(() => { if (film) { film.pause(); film.removeAttribute('src'); film.load(); } box.remove(); }, FADE);
}
// On a first visit nobody was there yet to keep the film for the next time, perhaps one without a network: it is asked for again once the service worker is in charge.
function keep(src) {
  const sw = navigator.serviceWorker, ask = () => setTimeout(async () => { try { if (!await caches.match(src)) await (await fetch(src)).blob(); } catch { /* next time, then */ } }, 3000);
  if (src && sw) sw.controller ? ask() : sw.addEventListener('controllerchange', ask, { once: true });
}
