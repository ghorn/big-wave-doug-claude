// The card after a ride. First the fall is seen: for a second and a half nothing covers it. Then a small card comes in at the lower edge: what the ride was, Again, and three quiet buttons.
// It knows nothing of the sea or the ride; the game hands it what it needs. Its look is in after.css, which the page links.
//   const after = createAfter(root, { score, replay, share, onAgain, onMenu, onReplay, onStop });     replay from createReplay(), share from createShare(); either may be missing, then so is its button
//   after.show(result, { what, place, url, canvas, draw })     when the ride ends. result from score.end(); left out, it asks score.end(meta.reason). canvas and draw: for the picture, see share.js
//   onAgain(), onMenu()     the card is already gone when they are called
//   onReplay(camera)        'channel' or 'drone'. The first call starts the replay; one while it runs only changes the view. At its end it stays on the last picture, and Hold becomes From the start
//   after.film(camera)      the same bar over the pause sheet, without a card before or after it; it calls onReplay as well
//   after.seen(t, a, b)     each frame of the replay: its time, start and end, for the bar. onSeek(t): the player drags it there. after.held: it stands still, a thumb is on the bar or he stopped it; after.pace: its speed, one of PACES, begins as pace() says
//   onSame()                the same wave once more. onHere(): from the moment the replay shows, asked for while it runs. Each button is there only if its function is
//   onStop()                the player ended the replay; the card returns by itself
//   after.room              the part of the screen the card leaves free, [left, top, right, bottom], 0 to 1 from the upper left corner, already while it is still to come: for where he is to be in the picture
//   after.hide()            whenever something else takes over
import { REPLAY_CAMERAS } from './replay.js'; import { resultText } from './share.js';
export const PACES = [1, 0.75, 0.5, 0.25];
export const SEEN = 1500, SOON = 600; // ms: how long the fall is seen; from when on a tap where Again will be counts already. Before that it is the end of a turn, not a wish
const BEST = ' Your best here.', el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };

// Three lines of up to six: how long and why it ended, then what was a best, then the rest, told in their own order.
export function choose({ lines = [], isBest = [], head = 0 } = {}, most = head + 3) { // head: how many lines at the top say what happened; they always stay
  const top = Math.max(1, head); return lines.map((text, i) => ({ text, best: !!isBest[i], i })).sort((a, b) => +(b.i < top) - +(a.i < top) || +b.best - +a.best || a.i - b.i).slice(0, most).sort((a, b) => a.i - b.i); }

export function createAfter(root, { score, replay, share, onAgain, onSame, onHere, onMenu, onReplay, onSeek, onStop, pace } = {}) {
  const button = (name, text, fn, cls = '') => el('button', { type: 'button', className: cls, onclick: fn }, text), timers = new Set(), later = (ms, fn) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  const lines = el('ul'), heard = el('p', { className: 'heard' }); lines.setAttribute('aria-hidden', 'true'); heard.setAttribute('role', 'status'); // the lines are seen in the list and heard, once, from the status
  const again = button('again', 'Next wave', () => act(onAgain), 'again'), replayB = button('replay', 'Replay', () => play()), shareB = button('share', '', () => send()), menu = button('menu', 'Menu', () => act(onMenu));
  const same = button('same', 'Same wave', () => act(onSame), 'same'), here = button('here', 'Ride from here', () => { if (state === 'replay') onHere(); }, 'here'); same.hidden = !onSame; here.hidden = !onHere;
  const stop = button('stop', 'Stop', () => halt(), 'stop'), views = Object.entries(REPLAY_CAMERAS).map(([k, name]) => { const b = button(k, name, () => view(k)); b.dataset.camera = k; b.setAttribute('aria-label', { channel: 'From a boat in the channel', drone: 'From a drone', close: 'From the boat, close up' }[k] || name); return b; });
  // The bar of the replay: drag it and he goes there and back; the speeds are those of the ride.
  const hold = button('hold', '', () => still(!held), 'hold'), slide = el('input', { type: 'range', step: 0.02 }), clock = el('output'), paces = PACES.map(p => { const b = button('pace', p + '\u00d7', () => setPace(p)); b.dataset.pace = p; b.setAttribute('aria-label', p + ' times the speed'); return b; }); slide.setAttribute('aria-label', 'Time in the replay'); hold.append(el('i'), el('span', {}, 'From the start'));
  const day = el('ul', { className: 'day' }), dayOf = (L = []) => { day.hidden = !L.length; day.replaceChildren(...L.map(d => el('li', { className: d.fresh ? 'fresh' : '' }, el('b', {}, d.value), el('span', {}, d.name)))); }; // day: the rides of today, day.js
  const card = el('section', { className: 'card' }, lines, day, el('div', { className: 'two' }, again, same), el('div', { className: 'quiet' }, replayB, shareB, menu)), bar = el('div', { className: 'bar' }, el('div', { className: 'time' }, hold, slide, clock), stop, el('div', { className: 'views' }, ...views), el('div', { className: 'views paces' }, ...paces), here), box = el('div', { className: 'after' }, card, bar, heard); card.setAttribute('aria-label', 'After the ride'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Replay'); root.append(box);
  let state = '', result = {}, meta = {}, camera = 'channel', sending = false, waiting = false, held = false, drag = false, speed = 1, alone = false, room = [0, 0, 1, 1], read = -1e9; const to = s => { box.dataset.state = state = s; }, shareName = () => { shareB.textContent = share?.can ? 'Share' : 'Copy'; };
  const after = {
    get room() { // the largest of the four strips round the card; read four times a second at most
      const now = performance.now(); if (now - read < 250) return room; read = now; if (state !== 'fall' && state !== 'card') return room = [0, 0, 1, 1]; const W = innerWidth, H = innerHeight, r = card.getBoundingClientRect(), all = [[0, 0, W, r.top], [0, 0, r.left, H], [r.right, 0, W, H], [0, r.bottom, W, H]], big = ([a, b, c, d]) => Math.min(c - a, d - b) + 0.1 * Math.max(c - a, d - b); const [a, b, c, d] = all.sort((p, q) => big(q) - big(p))[0]; return room = [a / W, b / H, c / W, d / H]; },
    get state() { return state; }, get held() { return held || drag; }, get pace() { return speed; },
    seen(t, a, b) { if (t >= b && !held && !drag) still(true); const end = held && t >= b - 0.05; if (end !== hold.classList.contains('atend')) { hold.classList.toggle('atend', end); hold.setAttribute('aria-label', end ? 'From the start' : held ? 'Go on' : 'Hold'); } if (slide.min !== String(a)) slide.min = a; if (slide.max !== String(b)) slide.max = b; const s = Math.min(t, b); if (!drag && Math.abs(+slide.value - s) > 0.015) slide.value = s; const text = (s - a).toFixed(1) + ' s'; if (clock.value !== text) { clock.value = text; slide.setAttribute('aria-valuetext', text + ' of ' + (b - a).toFixed(1)); } },
    film(k = camera) { alone = true; here.hidden = true; open(k); },
    show(r, m = {}) {
      after.hide(); meta = m; result = r || score?.end(m.reason) || {}; read = -1e9; to('fall'); lines.replaceChildren(...choose(result).map(({ text, best }) => best && text.endsWith(BEST) ? el('li', { className: 'best' }, text.slice(0, -BEST.length), el('b', {}, BEST)) : el('li', { className: best ? 'best' : '' }, text)), ...(result.small ? [el('li', { className: 'small' }, result.small)] : [])); replayB.hidden = !replay?.length; shareB.hidden = !share; shareName(); dayOf(result.day);
      later(SOON, () => { box.classList.add('soon'); again.focus({ preventScroll: true }); }); later(m.seen ?? SEEN, arrive);
    },
    // For the rehearsal behind the loading screen: the card at once, and the replay on or off.
    now() { if (state !== 'fall') return; for (const t of timers) clearTimeout(t); timers.clear(); arrive(); }, reel(on) { if (on && replay?.length) play(); else halt(); },
    back() { if (state === 'replay') { if (alone) { after.hide(); return; } to('card'); again.focus({ preventScroll: true }); } }, // the replay is over
    hide() { for (const t of timers) clearTimeout(t); timers.clear(); const held = document.activeElement; if (held && box.contains(held)) held.blur(); to(''); box.classList.remove('soon'); heard.textContent = ''; if (share && meta.canvas) share.forget(); meta = {}; sending = waiting = alone = drag = false; here.hidden = !onHere; }
  };
  const act = fn => { if (!state || state === 'replay' || waiting && fn === onAgain) return; waiting = true; fn?.(); if (fn !== onAgain) after.hide(); }; // a second tap finds nothing. Again: the card stays until the next wave is found, the game hides it then
  const arrive = () => { if (share && meta.canvas) share.picture(meta.canvas, meta.draw); box.classList.add('soon'); to('card'); heard.textContent = choose(result).map(l => l.text).join(' '); }; // the picture first, so that its frame is not missing from the movement
  const view = k => { camera = k; for (const b of views) b.setAttribute('aria-pressed', b.dataset.camera === k); onReplay?.(k); }, still = on => { if (held && !on && +slide.value >= +slide.max - 0.05) onSeek?.(+slide.min); held = on; hold.setAttribute('aria-label', on ? 'Go on' : 'Hold'); hold.classList.toggle('on', on); }, setPace = p => { speed = p; for (const b of paces) b.setAttribute('aria-pressed', +b.dataset.pace === p); }, open = k => { to('replay'); still(false); setPace(pace?.() || 1); stop.focus({ preventScroll: true }); view(k); }, play = () => { if (state === 'card') open(camera); }, halt = () => { if (state !== 'replay') return; onStop?.(); after.back(); };
  const let_ = () => { if (!drag) return; drag = false; if (+slide.value >= +slide.max - 0.05) still(true); }; // let go at the very end it stays there, or it would be over at once
  slide.addEventListener('pointerdown', () => { drag = true; }); for (const n of ['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'change', 'blur']) slide.addEventListener(n, let_); slide.addEventListener('input', () => { if (state !== 'replay') return; if (!drag) still(true); /* by key, step by step */ onSeek?.(+slide.value); });
  // Straight in the tap, nothing awaited before it, or the phone refuses.
  const send = () => { if (state !== 'card' || sending) return; sending = true; const mine = meta; share.send(resultText(result, meta)).then(how => { if (mine !== meta) return; sending = false; const said = { copied: 'Copied', failed: 'Not sent' }[how]; if (!said) return; shareB.textContent = heard.textContent = said; later(2000, shareName); }); };
  // A thumb may still rest where it steered. With one finger down a phone makes no click of a second one, so Again listens to the finger itself.
  again.addEventListener('touchend', e => { const t = [...e.changedTouches].find(t => t.target === again), r = again.getBoundingClientRect(); if (!t || t.clientX < r.left - 12 || t.clientX > r.right + 12 || t.clientY < r.top - 12 || t.clientY > r.bottom + 12) return; e.preventDefault(); act(onAgain); }, { passive: false });
  box.addEventListener('keydown', e => { if (e.repeat && (e.key === ' ' || e.key === 'Enter')) e.preventDefault(); else if (e.key === 'Escape' && state === 'replay') { e.stopPropagation(); halt(); } }); // a key still held from the ride is no answer
  after.hide(); return after;
}
