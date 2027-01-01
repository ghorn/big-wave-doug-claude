// The surfboards to choose from, as they stand in a shop: upright, side by side, all at one scale, so that one sees how long each is. The first place is for the one that suits the wave.
import { FAMILY } from './shapes.js';
export const RACK = ['wake', 'grovel', 'fish', 'hybrid', 'tow510', 'tow', 'short', 'pin', 'stepup', 'mini', 'tow7', 'funboard', 'semigun', 'gun8', 'gun86', 'gun9', 'longboard', 'gun96', 'gun', 'gun106']; // from the shortest to the longest, and their order in pics/rack-<rider>.webp (tools/board-pictures.mjs)
export const RACKED = ['doug', 'laird', 'ryan', 'ella', 'fabriel', 'thomas']; // who rides surfboards, each of them painted in his own colours
export const CELL = [80, 410, 3.34]; // one board in that picture: px wide, px high, and the metres that height stands for
const HERE = new URL('./pics/', import.meta.url).href, L = k => FAMILY[k]?.length ?? 1.86, feet = m => { const n = Math.round(m / 0.0254); return `${Math.floor(n / 12)}′${n % 12}″`; }; // 'short' is no member of the family: its measures are in boards.js
// What each is good for, in one line.
export const BOARDS = {
  grovel: ['Groveler', 'A full nose and broad squash tail carry speed over weak sections'],
  hybrid: ['Hybrid', 'Flat through the middle with a little more rail to push against'],
  pin: ['Rounded pin', 'A little more rail and a rounded pin for a steep pocket'],
  mini: ['Mini gun', 'Foam under the chest with a fine tail for a late drop'],
  gun8: ['Eight-foot gun', 'A paddler for shifting peaks with a tight turning pocket'],
  gun86: ['Mid gun', 'Extra reach into a moving swell, still compact for a gun'],
  gun96: ['Big gun', 'Paddle speed and a long, curved rail for heavy water'],
  gun106: ['Giant gun', 'Biggest paddle board in the rack, for the fastest moving peaks'],
  tow510: ['Short tow', 'Light for a tow board, with straps and a narrow pin tail'],
  fish: ['Fish', 'Short, wide and flat. Quick in small, soft waves'], tow: ['Tow board', 'Narrow and heavy, with straps. For faces too fast to paddle into'], short: ['Shortboard', 'Turns the quickest. Wants a steep wave'],
  stepup: ['Step-up', 'A shortboard with more length to hold on to when it gets hollow'], tow7: ['Long tow board', 'With straps. Calmer at the highest speeds'], funboard: ['Funboard', 'Floats well, planes early, forgives a lot'], semigun: ['Semi-gun', 'Gets in early and holds a line on big faces'],
  gun9: ['Nine-foot gun', 'For the big days: long, narrow, steady when it is fast'], longboard: ['Longboard', 'Glides on the smallest push. Turns when it feels like it'], gun: ['Ten-foot gun', 'Long glide for giants you paddle into'], wake: ['Wakesurf board', 'Short, thick and flat. Made for the wave behind a boat']
};
// and behind the boat, where a wave runs at 18 km/h. Measured there with Helped and no thumb: 23 of 24 rides on these two ended within 14 s, most of the others hold (docs/WAKE.md)
export const BEHIND = { tow510: 'Weighted for a ski tow. A boat wake gives it very little push', tow: 'Made for big, fast waves. Behind the boat it is hard to stay up on', tow7: 'Made for big, fast waves. Behind the boat it is hard to stay up on' };
export const lengthOf = m => feet(m), sizeOf = k => feet(L(k)), nameOf = k => BOARDS[k]?.[0] || k;
// root: an empty element. onPick(key): '' stands for the one that suits the wave, whatever wave comes.
export function createRack(root, onPick) {
  const rail = document.createElement('div'), note = document.createElement('p'), all = {}, S = { suits: '', on: '', art: '' }; rail.className = 'rack'; rail.style.setProperty('--count', String(RACK.length)); rail.setAttribute('role', 'group'); rail.setAttribute('aria-label', 'Board size'); note.className = 'quiet'; const best = document.createElement('button'); best.type = 'button'; best.className = 'best'; best.innerHTML = '<span>Suggested for this wave</span><b></b>'; best.onclick = () => onPick(''); root.append(best, rail, note);
  for (const [i, k] of RACK.entries()) { const b = all[k] = document.createElement('button'), p = document.createElement('i'); b.type = 'button'; b.dataset.k = k; p.style.cssText = `--n:${i};--sink:${((CELL[2] - L(k)) / 2 / CELL[2]).toFixed(4)}`; b.innerHTML = `<b>${sizeOf(k)}</b><small></small>`; b.prepend(p); b.setAttribute('aria-label', `${nameOf(k)}, ${sizeOf(k)}`); b.onclick = () => onPick(k === S.suits ? '' : k); rail.append(b); }
  const rack = {
    // The boards of the one who rides. The ones before stay until these are there and unpacked; ones that do not come change nothing, and are asked for again the next time.
    async paint(rider) { const art = RACKED.includes(rider) ? rider : 'doug'; if (S.art === art) return; S.art = art; const i = new Image(); i.src = `${HERE}rack-${art}.webp`; try { await i.decode(); } catch { if (S.art !== art) return; S.art = ''; if (!S.pic && art !== 'doug') { await this.paint('doug'); S.art = ''; } return; } if (S.art !== art) return; S.pic = i; rail.style.setProperty('--boards', `url("${i.src}")`); },
    // own(key): its length in metres if it was given other sizes in the workshop. list: those that can be ridden here. suits: the one that suits. on: the chosen one, '' for the one that suits. boat: behind the boat
    show({ list, suits, on = '', own = () => 0, boat = false, entry = '', paddle = '' }) {
      const moved = S.suits !== suits || S.on !== on; S.suits = suits; S.on = on; const is = on || suits, long = k => own(k) ? feet(own(k)) : sizeOf(k);
      for (const [k, b] of Object.entries(all)) { b.hidden = !list.includes(k); b.setAttribute('aria-pressed', k === is); const m = own(k); b.querySelector('b').textContent = m ? feet(m) : sizeOf(k); const twin = list.some(o => o !== k && long(o) === long(k)); b.lastElementChild.textContent = m ? 'Yours' : twin ? nameOf(k) : ''; b.lastElementChild.classList.toggle('kind', !m && twin); /* two of the same length: which is which */ b.classList.toggle('suits', k === suits); }
      best.firstElementChild.textContent = boat ? 'Suggested for the wake' : entry === 'tow' ? 'Suggested for tow-in' : entry === 'prone' ? 'Suggested for paddle-in' : 'Suggested for this wave';
      best.lastElementChild.textContent = `${nameOf(suits)}, ${sizeOf(suits)}`; best.setAttribute('aria-pressed', is === suits);
      note.textContent = `${nameOf(is)}. ${boat && BEHIND[is] || BOARDS[is]?.[1] || ''}.`;
      if (!on && entry === 'tow' && paddle && paddle !== suits) note.textContent += ` Paddle-in reference · ${sizeOf(paddle)} ${nameOf(paddle).toLowerCase()}.`;
      if (moved && rail.offsetParent) this.see();
    },
    see() { const b = all[S.on || S.suits]; if (b) rail.scrollLeft = b.offsetLeft - (rail.clientWidth - b.offsetWidth) / 2; }
  };
  new ResizeObserver(() => { if (rail.offsetParent) rack.see(); }).observe(rail); // the page with it is opened, or turned
  return rack;
}
