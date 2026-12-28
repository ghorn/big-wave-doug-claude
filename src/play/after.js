// The card after a ride. First the fall is seen: for a second and a half nothing covers it. Then a small card comes in at the lower edge: what the ride was, Again, and three quiet buttons.
// It knows nothing of the sea or the ride; the game hands it what it needs. Its look is in after.css, which the page links.
//   const after = createAfter(root, { score, replay, share, onAgain, onMenu, onReplay, onStop });     replay from createReplay(), share from createShare(); either may be missing, then so is its button
//   after.show(result, { what, place, url, canvas, draw })     when the ride ends. result from score.end(); left out, it asks score.end(meta.reason). canvas and draw: for the picture, see share.js
//   onAgain(), onMenu()     the card is already gone when they are called
//   onReplay(camera)        'channel' or 'drone'. The first call starts the replay; one while it runs only changes the view. At its end the game calls after.back(), and the card returns
//   onSame()                the same wave once more. onHere(): from the moment the replay shows, asked for while it runs. Each button is there only if its function is
//   onStop()                the player ended the replay; the card returns by itself
//   after.hide()            whenever something else takes over
import { REPLAY_CAMERAS } from './replay.js'; import { resultText } from './share.js';
export const SEEN = 1500, SOON = 600; // ms: how long the fall is seen; from when on a tap where Again will be counts already. Before that it is the end of a turn, not a wish
const BEST = ' Your best here.', el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };

// Three lines of up to six: how long and why it ended, then what was a best, then the rest, told in their own order.
export function choose({ lines = [], isBest = [], head = 0 } = {}, most = head + 3) { // head: how many lines at the top say what happened; they always stay
  const top = Math.max(1, head); return lines.map((text, i) => ({ text, best: !!isBest[i], i })).sort((a, b) => (b.i < top) - (a.i < top) || b.best - a.best || a.i - b.i).slice(0, most).sort((a, b) => a.i - b.i); }

export function createAfter(root, { score, replay, share, onAgain, onSame, onHere, onMenu, onReplay, onStop } = {}) {
  const button = (name, text, fn, cls = '') => el('button', { type: 'button', className: cls, onclick: fn }, text), timers = new Set(), later = (ms, fn) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  const lines = el('ul'), heard = el('p', { className: 'heard' }); lines.setAttribute('aria-hidden', 'true'); heard.setAttribute('role', 'status'); // the lines are seen in the list and heard, once, from the status
  const again = button('again', 'Again', () => act(onAgain), 'again'), replayB = button('replay', 'Replay', () => play()), shareB = button('share', '', () => send()), menu = button('menu', 'Menu', () => act(onMenu));
  const same = button('same', 'Same wave', () => act(onSame), 'same'), here = button('here', 'Ride from here', () => { if (state === 'replay') onHere(); }, 'here'); same.hidden = !onSame; here.hidden = !onHere;
  const stop = button('stop', 'Stop', () => halt()), views = Object.entries(REPLAY_CAMERAS).map(([k, name]) => { const b = button(k, name, () => view(k)); b.dataset.camera = k; return b; });
  const card = el('section', { className: 'card' }, lines, el('div', { className: 'two' }, again, same), el('div', { className: 'quiet' }, replayB, shareB, menu)), bar = el('div', { className: 'bar' }, stop, el('div', { className: 'views' }, ...views), here), box = el('div', { className: 'after' }, card, bar, heard); card.setAttribute('aria-label', 'After the ride'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Replay'); root.append(box);
  let state = '', result = {}, meta = {}, camera = 'channel', sending = false, waiting = false; const to = s => { box.dataset.state = state = s; }, shareName = () => { shareB.textContent = share?.can ? 'Share' : 'Copy'; };
  const after = {
    get state() { return state; },
    show(r, m = {}) {
      after.hide(); meta = m; result = r || score?.end(m.reason) || {}; to('fall'); lines.replaceChildren(...choose(result).map(({ text, best }) => best && text.endsWith(BEST) ? el('li', { className: 'best' }, text.slice(0, -BEST.length), el('b', {}, BEST)) : el('li', { className: best ? 'best' : '' }, text)), ...(result.small ? [el('li', { className: 'small' }, result.small)] : [])); replayB.hidden = !replay?.length; shareB.hidden = !share; shareName();
      later(SOON, () => { box.classList.add('soon'); again.focus({ preventScroll: true }); }); later(m.seen ?? SEEN, arrive);
    },
    back() { if (state === 'replay') { to('card'); again.focus({ preventScroll: true }); } }, // the replay is over
    hide() { for (const t of timers) clearTimeout(t); timers.clear(); if (box.contains(document.activeElement)) document.activeElement.blur(); to(''); box.classList.remove('soon'); heard.textContent = ''; if (share && meta.canvas) share.forget(); meta = {}; sending = waiting = false; }
  };
  const act = fn => { if (!state || state === 'replay' || waiting && fn === onAgain) return; waiting = true; fn?.(); if (fn !== onAgain) after.hide(); }; // a second tap finds nothing. Again: the card stays until the next wave is found, the game hides it then
  const arrive = () => { if (share && meta.canvas) share.picture(meta.canvas, meta.draw); box.classList.add('soon'); to('card'); heard.textContent = choose(result).map(l => l.text).join(' '); }; // the picture first, so that its frame is not missing from the movement
  const view = k => { camera = k; for (const b of views) b.setAttribute('aria-pressed', b.dataset.camera === k); onReplay?.(k); }, play = () => { if (state !== 'card') return; to('replay'); stop.focus({ preventScroll: true }); view(camera); }, halt = () => { if (state !== 'replay') return; onStop?.(); after.back(); };
  // Straight in the tap, nothing awaited before it, or the phone refuses.
  const send = () => { if (state !== 'card' || sending) return; sending = true; const mine = meta; share.send(resultText(result, meta)).then(how => { if (mine !== meta) return; sending = false; const said = { copied: 'Copied', failed: 'Not sent' }[how]; if (!said) return; shareB.textContent = heard.textContent = said; later(2000, shareName); }); };
  // A thumb may still rest where it steered. With one finger down a phone makes no click of a second one, so Again listens to the finger itself.
  again.addEventListener('touchend', e => { const t = [...e.changedTouches].find(t => t.target === again), r = again.getBoundingClientRect(); if (!t || t.clientX < r.left - 12 || t.clientX > r.right + 12 || t.clientY < r.top - 12 || t.clientY > r.bottom + 12) return; e.preventDefault(); act(onAgain); }, { passive: false });
  box.addEventListener('keydown', e => { if (e.repeat && (e.key === ' ' || e.key === 'Enter')) e.preventDefault(); else if (e.key === 'Escape' && state === 'replay') { e.stopPropagation(); halt(); } }); // a key still held from the ride is no answer
  after.hide(); return after;
}
