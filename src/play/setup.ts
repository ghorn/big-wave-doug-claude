// "Surfer & spot": what the ride is. One tab for each question, with pictures; the lists themselves are filled by main.js. This file puts the pictures in once the game runs, so that they hold nothing up.
import { createTabs } from './sheets.js'; import { alone, pictureOf } from './shows.js';
interface Room { readonly matches?: boolean; valueOf(): unknown }
const STEPS = { place: ['place', 'Spot'], rider: ['rider', 'Surfer'], gear: ['gear', 'Craft'], set: ['options', 'Setup'], sky: ['sky', 'Sea & sky'] }, HERE = new URL('./pics/', import.meta.url).href, LARGE = /^(place-[a-z]+$|(gear|rider|craft)-(?!eleanor|boogie))/; /* a place with somebody in it has one size */
export const picture = (name: string) => `<img data-pic="${name}" alt="" width="4" height="3" draggable="false">`; // empty until pictures(): the card keeps its room
// On a tablet the larger one takes its place once it is there and unpacked, so that nothing blinks. The hidden rider has none, nor have the ways to start: then the small one stays.
const large: Room = typeof matchMedia === 'function' && matchMedia('(min-width: 700px) and (min-height: 561px)'), sharper = async (i: HTMLImageElement) => { i.onload = null; const name = i.dataset.now!; if (!large.matches || !LARGE.test(name)) return; const b = new Image(); b.src = `${HERE}large/${name}.webp`; try { await b.decode(); if (i.dataset.now === name) i.src = b.src; } catch { /* the small one stays */ } };
export function createSetup(root: HTMLElement, { onStep = () => {}, onPictures = () => {} }: { onStep?: (step: string) => void; onPictures?: () => void } = {}) {
  let ready = false, rider = '', caped = false; const file = (i: HTMLImageElement) => caped && i.dataset.pic === 'rider-ella' ? 'rider-ella-cape' : /* she wears it on her card too */ pictureOf(i.dataset.pic!, rider);
  // Somebody else rides now: the picture that is there stays until the new one has come and is unpacked. One that does not come is asked for again the next time.
  // At a spot nobody is better than somebody else, or he on another craft: there the place alone stands in when it takes longer.
  const change = async (i: HTMLImageElement, name: string) => { i.dataset.now = name; const bare = alone(name), instead = () => { if (bare && i.dataset.now === name) i.src = `${HERE}${bare}.webp`; }, slow = setTimeout(instead, 250); const b = new Image(); b.src = `${HERE}${large.matches && LARGE.test(name) ? 'large/' : ''}${name}.webp`; try { await b.decode(); if (i.dataset.now !== name) return; i.onload = null; i.classList.remove('none'); i.src = b.src; } catch { instead(); if (i.dataset.now === name) i.dataset.now = ''; } finally { clearTimeout(slow); } };
  const tabs = createTabs(root, STEPS, { onTab: k => { document.body.dataset.step = k; onStep(k); } });
  const up = () => document.body.dataset.page === 'setup' || document.body.classList.contains('picking');
  const setup = {
    get step() { return tabs.on; }, say: (o: Partial<Record<Step, string | import('./sheets.js').Told>>) => tabs.say(o), made(on: boolean) { tabs.word('sky', on ? 'Wave & sky' : STEPS.sky[1]); }, // where the wave is set by hand its tab says so
    go(k: string) { tabs.go(k as Step); setup.pictures(); },
    // on: from now on they may be loaded. A picture that does not come leaves a plain card.
    pictures(now?: boolean) { ready ||= !!now; if (ready && up()) for (const i of root.querySelectorAll<HTMLImageElement>('.step:not([hidden]) img')) { const name = file(i); if (i.hasAttribute('src')) { if (i.dataset.now !== name) change(i, name); continue; } i.dataset.now = name; i.onerror = () => { if (alone(name) && i.dataset.now === name) { i.dataset.now = ''; i.src = `${HERE}${alone(name)}.webp`; return; } if (name !== i.dataset.pic && i.dataset.now === name) { i.dataset.now = ''; i.src = `${HERE}${i.dataset.pic}.webp`; return; } /* not there, without a network: Doug's instead */ i.classList.add('none'); i.removeAttribute('src'); }; /* asked for again the next time the page is seen */ i.onload = () => { i.classList.remove('none'); sharper(i); }; i.src = HERE + name + '.webp'; } if (ready && up() && tabs.on === 'set') onPictures(); },
    cloak(on: boolean) { if (on === caped) return; caped = on; setup.pictures(); },
    wear(who: string) { if (who === rider) return; rider = who; setup.pictures(); }
  };
  root.querySelector('.tabs')!.addEventListener('click', () => setup.pictures()); tabs.go('place'); return setup;
}
type Step = keyof typeof STEPS;
