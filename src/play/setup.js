// "Set up your ride": one short page for each question, with pictures. The lists themselves are filled by main.js; this file shows one page at a time and puts the pictures in once the game runs, so that they hold nothing up.
import { icon } from './icons.js';
const ASK = { place: 'Pick a place', rider: 'Pick a rider', gear: 'Pick a board', start: 'Pick a start', sky: 'Wind and sky' };
const STEPS = { place: 'Place', rider: 'Rider', gear: 'Board', start: 'Start', sky: 'Sky' }, HERE = new URL('./pics/', import.meta.url).href, LARGE = /^(place|gear|rider)-(?!eleanor|boogie)/;
export const picture = name => `<img data-pic="${name}" alt="" width="4" height="3" draggable="false">`; // empty until pictures(): the card keeps its room
// On a tablet the larger one takes its place once it is there and unpacked, so that nothing blinks. The hidden rider has none, nor have the ways to start: then the small one stays.
const large = typeof matchMedia === 'function' && matchMedia('(min-width: 700px) and (min-height: 561px)'), sharper = async i => { i.onload = null; if (!large.matches || !LARGE.test(i.dataset.pic)) return; const b = new Image(); b.src = `${HERE}large/${i.dataset.pic}.webp`; try { await b.decode(); i.src = b.src; } catch { /* the small one stays */ } };
export function createSetup(root, { onStep = () => {} } = {}) {
  const bar = root.querySelector('#steps'), tabs = {}; let on = '', ready = false;
  for (const [k, name] of Object.entries(STEPS)) { const b = tabs[k] = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.innerHTML = `${icon(k)}<span><b>${name}</b><small></small></span>`; b.onclick = () => setup.go(k); bar.append(b); }
  const setup = {
    get step() { return on; },
    // What is chosen on each page, in a word or two: shown beside the pages where there is room, on a tablet.
    say(o) { for (const k in o) if (tabs[k]) tabs[k].querySelector('small').textContent = o[k]; },
    go(k) { if (!STEPS[k]) k = 'place'; const moved = k !== on; on = document.body.dataset.step = k; for (const s of root.querySelectorAll('.step')) s.hidden = s.dataset.step !== k; for (const [n, b] of Object.entries(tabs)) b.setAttribute('aria-current', n === k ? 'step' : 'false'); root.querySelector('#stepName').textContent = ASK[k]; if (moved) { root.querySelector('.steps').scrollTop = 0; onStep(k); } setup.pictures(); },
    // on: from now on they may be loaded. A picture that does not come leaves a plain card.
    pictures(now) { ready ||= !!now; if (ready && document.body.dataset.page === 'setup') for (const i of root.querySelectorAll('.step:not([hidden]) img:not([src])')) { i.onerror = () => { i.classList.add('none'); i.removeAttribute('src'); }; /* asked for again the next time the page is seen */ i.onload = () => { i.classList.remove('none'); sharper(i); }; i.src = HERE + i.dataset.pic + '.webp'; } }
  };
  setup.go('place'); return setup;
}
