// "Surfer & spot": what the ride is. One tab for each question, with pictures; the lists themselves are filled by main.js. This file puts the pictures in once the game runs, so that they hold nothing up.
import { createTabs } from './sheets.js'; import { RACKED } from './rack.js';
const STEPS = { place: ['place', 'Spot'], rider: ['rider', 'Surfer'], gear: ['gear', 'Board'], sky: ['sky', 'Sea & sky'] }, HERE = new URL('./pics/', import.meta.url).href, LARGE = /^(place|gear|rider)-(?!eleanor|boogie)/;
// These show the one who rides, with their own board and wing (tools/rider-pictures.mjs).
const OWN = /^(gear-(surf|surffoil|wing)|start-(prone|tow|stand|kneel|wave))$/;
export const picture = name => `<img data-pic="${name}" alt="" width="4" height="3" draggable="false">`; // empty until pictures(): the card keeps its room
// On a tablet the larger one takes its place once it is there and unpacked, so that nothing blinks. The hidden rider has none, nor have the ways to start: then the small one stays.
const large = typeof matchMedia === 'function' && matchMedia('(min-width: 700px) and (min-height: 561px)'), sharper = async i => { i.onload = null; const name = i.dataset.now; if (!large.matches || !LARGE.test(name)) return; const b = new Image(); b.src = `${HERE}large/${name}.webp`; try { await b.decode(); if (i.dataset.now === name) i.src = b.src; } catch { /* the small one stays */ } };
export function createSetup(root, { onStep = () => {}, onPictures = () => {} } = {}) {
  let ready = false, rider = ''; const file = i => OWN.test(i.dataset.pic) && rider !== 'doug' && RACKED.includes(rider) ? `${i.dataset.pic}-${rider}` : i.dataset.pic; // without a name at the end they are Doug's, and kept from the start
  // Somebody else rides now: the picture that is there stays until the new one has come and is unpacked. One that does not come is asked for again the next time.
  const change = async (i, name) => { i.dataset.now = name; const b = new Image(); b.src = `${HERE}${large.matches && LARGE.test(name) ? 'large/' : ''}${name}.webp`; try { await b.decode(); if (i.dataset.now !== name) return; i.onload = null; i.classList.remove('none'); i.src = b.src; } catch { if (i.dataset.now === name) i.dataset.now = ''; } };
  const tabs = createTabs(root, STEPS, { onTab: k => { document.body.dataset.step = k; onStep(k); } });
  const up = () => document.body.dataset.page === 'setup' || document.body.classList.contains('picking');
  const setup = {
    get step() { return tabs.on; }, say: o => tabs.say(o),
    go(k) { tabs.go(k); setup.pictures(); },
    // on: from now on they may be loaded. A picture that does not come leaves a plain card.
    pictures(now) { ready ||= !!now; if (ready && up()) for (const i of root.querySelectorAll('.step:not([hidden]) img')) { const name = file(i); if (i.hasAttribute('src')) { if (i.dataset.now !== name) change(i, name); continue; } i.dataset.now = name; i.onerror = () => { if (name !== i.dataset.pic && i.dataset.now === name) { i.dataset.now = ''; i.src = `${HERE}${i.dataset.pic}.webp`; return; } /* not there, without a network: Doug's instead */ i.classList.add('none'); i.removeAttribute('src'); }; /* asked for again the next time the page is seen */ i.onload = () => { i.classList.remove('none'); sharper(i); }; i.src = HERE + name + '.webp'; } if (ready && up() && tabs.on === 'gear') onPictures(); },
    wear(who) { if (who === rider) return; rider = who; setup.pictures(); }
  };
  root.querySelector('.tabs').addEventListener('click', () => setup.pictures()); tabs.go('place'); return setup;
}
