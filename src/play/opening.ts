// The film behind the first loading screen: Nazare with its helicopter, drawn beforehand by our own engine (docs/FILM.md). play.html shows the still by itself, before any code is here, and begins the film when the game says that the wave has come. The game never waits for it.
// What stands over it is in play.html and src/loading.css, so that it is there before any code: the name where the first page has it, and stays while the film fades away over the living sea; the word Loading, the bar, and what is being done.
//   leave()   the game is ready: the film goes, and with it the memory it took
const box = document.getElementById('opening'), film = box?.querySelector('video'), wait = document.getElementById('loading'), FADE = 1100;
const mark = wait?.querySelector('.mark');
export function leave() {
  if (!box?.isConnected) return; keep(film?.dataset.src); box.classList.add('gone');
  setTimeout(() => { document.body.classList.remove('opening'); if (mark) { mark.replaceChildren(...mark.querySelector('h1')!.childNodes); mark.className = 'mark'; } }, 400); // the word and the bar are gone by then (loading.js): so it looks for the screens that come later, without a film
  setTimeout(() => { if (film) { film.pause(); film.removeAttribute('src'); film.load(); } box.remove(); }, FADE);
}
// On a first visit nobody was there yet to keep the film for the next time, perhaps one without a network: it is asked for again once the service worker is in charge.
function keep(src?: string) {
  const sw = navigator.serviceWorker, ask = () => setTimeout(async () => { try { if (!await caches.match(src!)) await (await fetch(src!)).blob(); } catch { /* next time, then */ } }, 3000);
  if (src && sw) sw.controller ? ask() : sw.addEventListener('controllerchange', ask, { once: true });
}
