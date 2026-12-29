// The first page: the name on top; at one side the column, glass buttons on the picture itself, and Ride below it. They stand on the side the wave does not break on, so the wave and the rider are in the open. Across from them, alone, Mischief (prank.js). The water behind it is the real one, with a ride from show.js.
//   const title = createTitle(root, { onPlay, onSetup });   title.say({ rider, ride, place, sky })   title.watch(on)
//   title.toward(dir)   the way the wave of the picture runs, +1 or -1: it decides the side      title.room()   what nothing covers, [left, top, right, bottom] in px, also while a sheet is up
import { logo } from './logo.js'; import { pill, whoButton, sayWho, showFaces } from './sheets.js';
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const TURN = 6000;
export function createTitle(root, { onPlay, onSetup, onWatch } = {}) {
  const name = el('h1'); name.innerHTML = logo(); const word = el('p', { className: 'word' });
  const card = whoButton(() => onSetup?.()), play = el('button', { type: 'button', className: 'play next', onclick: () => onPlay?.() }, 'Ride'), options = pill('Settings', 'options'), watch = pill('Hide menu', 'hide', () => title.watch(true)), update = el('button', { type: 'button' }, 'New version ready. Tap to update'); options.id = 'optTitle'; update.id = 'update'; update.hidden = true; // main.js looks after Settings and update
  const top = el('div', { className: 'top' }, name, el('button', { type: 'button', id: 'which' }) /* which release, and when it came: main.js */, word), low = el('div', { className: 'low' }, el('div', { className: 'column' }, card, options, watch), play), box = el('main', { className: 'title', id: 'title' }, top, low, update), back = el('p', { className: 'back-say', role: 'status' }); root.append(box, back); let told = false, gone = 0; let at = '', free = null; /* measured again when it may have changed */ addEventListener('resize', () => { free = null; }); const put = side => { box.dataset.side = side; document.body.dataset.sheet = side; free = null; }; put('left');
  // One line at a time under the name, the next one every TURN ms while the page is seen. The first, which is today, comes first.
  let words = [], nth = 0; const tell = () => { const s = words.length ? words[nth % words.length] : ''; if (word.textContent !== s) { word.textContent = s; free = null; } }; setInterval(() => { if (words.length > 1 && word.offsetParent && !document.hidden) { nth++; tell(); } }, TURN);
  const sheet = () => document.querySelector('body[data-page=setup] #home, body.picking #home, body.options #options'); let of = null, want = '';
  const title = {
    box, play,
    say(o) { if (o.at !== at) { at = o.at; title.toward(o.dir); } /* until the ride he will get is known */ words = [o.word || []].flat(); tell(); sayWho(o); free = null; },
    pictures: showFaces,
    get side() { return box.dataset.side; },
    // The eye looks back at him from the shoulder, from the shore: who rides toward +1 goes to the left on the picture, and the wave breaks at the right. Never while a sheet is up: it would jump to the other side under the finger.
    toward(dir) { const to = dir > 0 ? 'left' : 'right'; if (!dir) return; want = to; if (box.dataset.side !== to && !sheet()) put(to); } /* kept until the sheet is gone */,
    room() { const s = sheet(); if (s !== of) { of = s; free = null; if (!s && want && want !== title.side && document.body.dataset.page === 'title') put(want); } if (!free) { const W = innerWidth, H = innerHeight; if (s) { const r = s.getBoundingClientRect(); if (!r.width) return [0, 0, W, H]; free = r.width > 0.8 * W ? [0, 0, W, r.top] : r.left < W - r.right ? [r.right, 0, W, H] : [0, 0, r.left, H]; return free; } const L = low.getBoundingClientRect(), T = top.getBoundingClientRect(), flat = W > H; if (!L.width) return [0, 0, W, H]; free = title.side === 'left' ? [L.right, flat ? 0 : T.bottom, W, H] : [0, flat ? 0 : T.bottom, L.left, H]; } return free; },
    // From side to side he stands in the middle of what is free. Up and down show.js has him in the free part already; above a sheet he is lifted into what is left of the picture.
    frame(cam, aspect) { if (document.body.classList.contains('watch')) return cam; const e = cam.eye, g = cam.target, x = g[0] - e[0], z = g[2] - e[2], d = Math.hypot(x, z), h = Math.tan(cam.fov * Math.PI / 360) * Math.hypot(d, g[1] - e[1]), [l, , r, b] = title.room(), s = ((l + r) / innerWidth - 1) * h * aspect / d; g[0] += z * s; g[2] -= x * s; if (of && b < 0.8 * innerHeight) { const up = 2 * h * (0.585 - 0.58 * b / innerHeight); g[1] -= up; } return cam; },
    watch(on) { document.body.classList.toggle('watch', on); clearTimeout(gone); if (on && !told) { told = true; back.textContent = matchMedia('(pointer: coarse)').matches ? 'Touch anywhere to bring the menu back' : 'Click or press any key to bring the menu back'; gone = setTimeout(() => { back.textContent = ''; }, 4000); } else back.textContent = ''; /* said once in a visit */ onWatch?.(on); }
  };
  addEventListener('pointerup', e => { if (document.body.classList.contains('watch') && !title.busy?.()) { e.preventDefault(); setTimeout(() => title.watch(false)); } }, true);
  addEventListener('keydown', e => { if (!document.body.classList.contains('watch')) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) title.watch(false); }, true); return title; // any key ends it, as any tap does
}
