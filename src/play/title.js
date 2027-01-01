// The first page: the name on top; at one side the column, glass buttons on the picture itself, and Ride below it. They stand on the side the wave does not break on, so the wave and the rider are in the open. Across from them, alone, Mischief (prank.js). The water behind it is the real one, with a ride from show.js.
//   const title = createTitle(root, { onPlay, onBoard, onSetup });   title.say({ rider, ride, place, sky })   title.watch(on)
//   title.toward(dir)   the way the wave of the picture runs, +1 or -1: it decides the side      title.room()   what nothing covers, [left, top, right, bottom] in px, also while a sheet is up
import { logo } from './logo.js'; import { withSound, pill, whoButton, boardNote, sayWho, showFaces } from './sheets.js';
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const TURN = 6000;
export function createTitle(root, { onPlay, onBoard, onSetup, onWatch } = {}) {
  const name = el('h1'); name.innerHTML = logo(); const word = el('p', { className: 'word' });
  const card = whoButton(() => onSetup?.()), play = el('button', { type: 'button', className: 'play next', onclick: () => onPlay?.() }, 'Ride'), options = pill('Settings', 'options'), watch = pill('Hide menu', 'hide', () => title.watch(true)), learn = pill('Lessons', 'learn'), update = el('button', { type: 'button' }, 'New version ready. Tap to update'); options.id = 'optTitle'; learn.id = 'toLearn'; update.id = 'update'; update.hidden = true; // main.js looks after Settings, Learn and update
  const top = el('div', { className: 'top' }, name, word), low = el('div', { className: 'low' }, el('div', { className: 'column' }, boardNote(() => onBoard?.()), card, learn, withSound(options), watch), play), box = el('main', { className: 'title', id: 'title' }, top, low, update, el('button', { type: 'button', id: 'which' }) /* which release, and when it came, in the corner across from Ride; a tap opens the Changelog: main.js */), back = el('p', { className: 'back-say', role: 'status' }); root.append(box, back); let told = false, gone = 0; let at = '', free = null; /* measured again when it may have changed */ addEventListener('resize', () => { free = null; }); const put = side => { box.dataset.side = side; document.body.dataset.sheet = side; free = null; }; put('left');
  // One line at a time under the name, the next one every TURN ms while the page is seen. The first, which is today, comes first.
  let words = [], nth = 0; const tell = () => { const s = words.length ? words[nth % words.length] : ''; if (word.textContent !== s) { word.textContent = s; free = null; } }; setInterval(() => { if (words.length > 1 && word.offsetParent && !document.hidden) { nth++; tell(); } }, TURN);
  const sheet = () => document.querySelector('body.practising #practice, body.reading #changes') || document.querySelector('body[data-page=setup] #home, body.picking #home, body.options #options'); let of = null, want = '';
  const title = {
    box, play,
    say(o) { if (o.at !== at) { at = o.at; title.toward(o.dir); } /* until the ride he will get is known */ words = [o.word || []].flat(); tell(); sayWho(o); free = null; },
    pictures: showFaces,
    get side() { return box.dataset.side; },
    // The eye looks back at him from the shoulder, from the shore: who rides toward +1 goes to the left on the picture, and the wave breaks at the right. Never while a sheet is up: it would jump to the other side under the finger.
    toward(dir) { const to = dir > 0 ? 'left' : 'right'; if (!dir) return; want = to; if (box.dataset.side !== to && !sheet()) put(to); } /* kept until the sheet is gone */,
    room() { const s = sheet(); if (s !== of) { of = s; free = null; if (!s && want && want !== title.side && document.body.dataset.page === 'title') put(want); } if (!free) { const W = innerWidth, H = innerHeight; if (s) { const r = s.getBoundingClientRect(); if (!r.width) return [0, 0, W, H]; free = r.width > 0.8 * W ? [0, 0, W, r.top] : r.left < W - r.right ? [r.right, 0, W, H] : [0, 0, r.left, H]; return free; } const L = low.getBoundingClientRect(), T = top.getBoundingClientRect(), flat = W > H; if (!L.width) return [0, 0, W, H]; free = title.side === 'left' ? [L.right, flat ? 0 : T.bottom, W, H] : [0, flat ? 0 : T.bottom, L.left, H]; } return free; },
    // From side to side he stands in the middle of what is free. Up and down show.js has him in the free part already; above a sheet he is lifted into what is left of the picture.
    frame(cam, aspect, pose) { if (document.body.classList.contains('watch')) return cam; const e = cam.eye, g = cam.target, x = g[0] - e[0], z = g[2] - e[2], d = Math.hypot(x, z), h = Math.tan(cam.fov * Math.PI / 360) * Math.hypot(d, g[1] - e[1]), [l, , r, b] = title.room(), s = ((l + r) / innerWidth - 1) * h * aspect / d; g[0] += z * s; g[2] -= x * s; if (of && b < 0.8 * innerHeight) { const up = 2 * h * (0.585 - 0.58 * b / innerHeight); g[1] -= up; const m = pose?.rider?.com, big = !!pose?.wing; if (m) { /* he may stand lower in this picture than most: up, until his board is over the sheet, or his head at the top */ const f = [g[0] - e[0], g[1] - e[1], g[2] - e[2]], n = Math.hypot(...f), k = Math.hypot(f[0], f[2]), T = Math.tan(cam.fov * Math.PI / 360), at = y => { const a = m[0] - e[0], c = m[2] - e[2], q = (a * f[0] + c * f[2]) / k, v = y - e[1]; return (v * k - q * f[1]) / (q * k + v * f[1]) / T; }, more = Math.min(1.04 - 2 * b / innerHeight - at(m[1] - 1.15), 0.96 - at(m[1] + (big ? 3.3 : 1.1))); if (more > 0) g[1] -= more * T * n; } } return cam; },
    watch(on) { document.body.classList.toggle('watch', on); clearTimeout(gone); if (on && !told) { told = true; back.textContent = matchMedia('(pointer: coarse)').matches ? 'Touch the water to bring the menu back' : 'Click or press any key to bring the menu back'; gone = setTimeout(() => { back.textContent = ''; }, 4000); } else back.textContent = ''; /* said once in a visit */ onWatch?.(on); }
  };
  addEventListener('pointerup', e => { if (document.body.classList.contains('watch') && !title.busy?.()) { e.preventDefault(); setTimeout(() => title.watch(false)); } }, true);
  addEventListener('keydown', e => { if (!document.body.classList.contains('watch')) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) title.watch(false); }, true); return title; // any key ends it, as any tap does
}
// The largest piece of the picture that nothing covers, for a man of a given shape: [left, top, right, bottom], 0 to 1.
//   roomFor([{ left, top, right, bottom }, ..] in px, W, H, like)     like: his width by his height, as he is to stand in it
export function roomFor(boxes, W, H, like = 1) {
  const B = boxes.filter(b => b.right > b.left && b.bottom > b.top), X = [0, W], Y = [0, H]; for (const b of B) { X.push(b.left, b.right); Y.push(b.top, b.bottom); }
  let best = null, most = 0; for (const l of X) for (const r of X) if (r > l && l >= 0 && r <= W) for (const t of Y) for (const b of Y) if (b > t && t >= 0 && b <= H && !B.some(q => q.left < r - 1 && q.right > l + 1 && q.top < b - 1 && q.bottom > t + 1)) { const fits = Math.min((r - l) / like, b - t) * (t > 0.5 * H ? 0.5 : 1) /* low in the picture he would have only sky about him */, worth = fits + 0.02 * Math.sqrt((r - l) * (b - t)); if (worth > most) { most = worth; best = [l / W, t / H, r / W, b / H]; } }
  return best;
}
// Where the thumb pads leave him room, -1 to 1, + to the right and up: he between l and r, or higher than top. null without pads.
export function padsOf(boxes, W, H) {
  const B = boxes.filter(b => b.width > 0); if (!B.length) return null; const P = { l: -1, r: 1, top: -1 };
  for (const b of B) { const l = 2 * b.left / W - 1, r = 2 * b.right / W - 1; if (l + r < 0) P.l = Math.max(P.l, r); else P.r = Math.min(P.r, l); P.top = Math.max(P.top, 1 - 2 * b.top / H); } return P;
}
// And where the plots of the live view stand beside him, on a picture wider than high: which side (-1 left), the edge toward the middle, top and foot, as padsOf() counts. A box in the middle or over the whole width leaves no side to go to
export function plotsOf(b, W, H) {
  if (!b || !(W > H) || !(b.w > 0) || b.w > 0.45 * W) return null; const l = 2 * b.x / W - 1, r = 2 * (b.x + b.w) / W - 1, side = Math.sign(l + r); if (Math.abs(l + r) < 0.6) return null;
  return { side, edge: side < 0 ? r : l, top: 1 - 2 * b.y / H, low: 1 - 2 * (b.y + b.h) / H };
}
// After a fall on an upright screen with the card of his bones up: what is free is the whole width above it and above the small buttons, not the column where it hangs. null where that is too low
export function overCard(room, boxes, H) { const low = Math.min(...boxes.filter(b => b?.width > 0).map(b => b.top / H)) - 0.01; return room[3] > low && low - room[1] >= 0.12 ? [0, room[1], 1, low] : null; }
