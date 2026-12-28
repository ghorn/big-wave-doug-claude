// "Set up your ride": one short page for each question, with pictures. The lists themselves are filled by main.js; this file shows one page at a time and puts the pictures in once the game runs, so that they hold nothing up.
const STEPS = { place: 'Place', rider: 'Rider', gear: 'Board', start: 'Start', sky: 'Sky' }, HERE = new URL('./pics/', import.meta.url).href;
export const picture = name => `<img data-pic="${name}" alt="" width="4" height="3" draggable="false">`; // empty until pictures(): the card keeps its room
export function createSetup(root, { onStep = () => {} } = {}) {
  const bar = root.querySelector('#steps'), tabs = {}; let on = '', ready = false;
  for (const [k, name] of Object.entries(STEPS)) { const b = tabs[k] = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.textContent = name; b.onclick = () => setup.go(k); bar.append(b); }
  const setup = {
    get step() { return on; },
    go(k) { if (!STEPS[k]) k = 'place'; const moved = k !== on; on = document.body.dataset.step = k; for (const s of root.querySelectorAll('.step')) s.hidden = s.dataset.step !== k; for (const [n, b] of Object.entries(tabs)) b.setAttribute('aria-current', n === k ? 'step' : 'false'); if (moved) { root.querySelector('.steps').scrollTop = 0; onStep(k); } setup.pictures(); },
    // on: from now on they may be loaded. A picture that does not come leaves a plain card.
    pictures(now) { ready ||= !!now; if (ready && document.body.dataset.page === 'setup') for (const i of root.querySelectorAll('.step:not([hidden]) img:not([src])')) { i.onerror = () => i.classList.add('none'); i.src = HERE + i.dataset.pic + '.webp'; } }
  };
  setup.go('place'); return setup;
}
