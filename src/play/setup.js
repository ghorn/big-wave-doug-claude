// "Surfer & spot": what the ride is. One tab for each question, with pictures; the lists themselves are filled by main.js. This file puts the pictures in once the game runs, so that they hold nothing up.
import { createTabs } from './sheets.js';
const STEPS = { place: ['place', 'Spot'], rider: ['rider', 'Surfer'], gear: ['gear', 'Board'], start: ['start', 'Start'], sky: ['sky', 'Sea & sky'] }, HERE = new URL('./pics/', import.meta.url).href, LARGE = /^(place|gear|rider)-(?!eleanor|boogie)/;
export const picture = name => `<img data-pic="${name}" alt="" width="4" height="3" draggable="false">`; // empty until pictures(): the card keeps its room
// On a tablet the larger one takes its place once it is there and unpacked, so that nothing blinks. The hidden rider has none, nor have the ways to start: then the small one stays.
const large = typeof matchMedia === 'function' && matchMedia('(min-width: 700px) and (min-height: 561px)'), sharper = async i => { i.onload = null; if (!large.matches || !LARGE.test(i.dataset.pic)) return; const b = new Image(); b.src = `${HERE}large/${i.dataset.pic}.webp`; try { await b.decode(); i.src = b.src; } catch { /* the small one stays */ } };
export function createSetup(root, { onStep = () => {} } = {}) {
  let ready = false; const tabs = createTabs(root, STEPS, { onTab: k => { document.body.dataset.step = k; onStep(k); } });
  const up = () => document.body.dataset.page === 'setup' || document.body.classList.contains('picking');
  const setup = {
    get step() { return tabs.on; }, say: o => tabs.say(o),
    go(k) { tabs.go(k); setup.pictures(); },
    // on: from now on they may be loaded. A picture that does not come leaves a plain card.
    pictures(now) { ready ||= !!now; if (ready && up()) for (const i of root.querySelectorAll('.step:not([hidden]) img:not([src])')) { i.onerror = () => { i.classList.add('none'); i.removeAttribute('src'); }; /* asked for again the next time the page is seen */ i.onload = () => { i.classList.remove('none'); sharper(i); }; i.src = HERE + i.dataset.pic + '.webp'; } }
  };
  root.querySelector('.tabs').addEventListener('click', () => setup.pictures()); tabs.go('place'); return setup;
}
