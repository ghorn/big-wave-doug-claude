// The first page: the name on top; at one side, on the picture itself, what was set up last (it leads to the setup), the small round buttons and one big Play under the thumb. They stand on the side the wave does not break on, so the wave and he are in the open. The water behind it is the real one, with a ride from show.js.
//   const title = createTitle(root, { onPlay, onSetup });   title.say({ rider, ride, place, sky })   title.watch(on)
//   title.toward(dir)   the way the wave of the picture runs, +1 or -1: it decides the side      title.room()   what nothing covers, [left, top, right, bottom] in px
import { logo } from './logo.js'; import { icon } from './icons.js';
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const PICS = new URL('./pics/', import.meta.url).href;
const TURN = 6000;
export function createTitle(root, { onPlay, onSetup, onWatch } = {}) {
  const button = (cls, onclick, ...kids) => el('button', { type: 'button', className: cls, onclick }, ...kids), name = el('h1'); name.innerHTML = logo(); const word = el('p', { className: 'word' });
  const small = (name, pic, onclick, cls = '') => { const b = button(cls, onclick); b.innerHTML = icon(pic); b.append(el('span', {}, name)); return b; };
  const face = el('img', { alt: '', draggable: false, className: 'none' }), rider = el('b'), ride = el('span'), place = el('span'), card = button('set', () => onSetup?.()) /* one clear button of the family of the round ones: what it changes stands on top, what is chosen below */, play = button('play', () => onPlay?.(), 'Play'), options = small('Settings', 'options'), watch = small('Hide menu', 'hide', () => title.watch(true)), lab = small('Wave Lab', 'lab'), sound = button('sound'), update = button('btn', null, 'New version ready. Tap to update'); sound.append(el('span', { className: 'say' })); card.innerHTML = `<span class="change">Surfer &amp; spot${icon('change')}</span>`; card.append(face, el('span', { className: 'what' }, rider, ride, place)); options.id = 'optTitle'; lab.id = 'toLab'; update.id = 'update'; update.hidden = true; // main.js looks after options, sound, lab and update
  // One line at a time, the next one every TURN ms while the page is seen. The first, which is today, comes first.
  let words = [], nth = 0; const tell = () => { const s = words.length ? words[nth % words.length] : ''; if (word.textContent !== s) { word.textContent = s; free = null; } }; setInterval(() => { if (words.length > 1 && word.offsetParent && !document.hidden) { nth++; tell(); } }, TURN);
  let want = '', may = false; const show = () => { if (!may || !want || face.dataset.of === want) return; face.dataset.of = want; face.onload = () => face.classList.remove('none'); face.onerror = () => { face.classList.add('none'); delete face.dataset.of; }; face.src = `${PICS}rider-${want}.webp`; }; // only when the game runs, so that it holds nothing up
  const top = el('div', { className: 'top' }, name, word), low = el('div', { className: 'low' }, update, card, el('div', { className: 'dock' }, options, watch, sound, lab), play), box = el('main', { className: 'title', id: 'title' }, top, low); const back = el('p', { className: 'back-say', role: 'status' }); box.dataset.side = 'left'; root.append(box, back); let told = false, gone = 0; let at = '', free = null; /* measured again when it may have changed */ addEventListener('resize', () => { free = null; });
  const title = {
    box, play,
    say(o) { if (o.at !== at) { at = o.at; title.toward(o.dir); } /* until the ride he will get is known */ rider.textContent = o.rider; ride.textContent = o.ride; place.textContent = o.place; words = [o.word || []].flat(); tell(); want = o.face || ''; free = null; if (!want) face.classList.add('none'); show(); },
    pictures() { may = true; show(); },
    get side() { return box.dataset.side; },
    // The eye looks back at him from the shoulder, from the shore: who rides toward +1 goes to the left on the picture, and the wave breaks at the right.
    toward(dir) { const to = dir > 0 ? 'left' : 'right'; if (dir && box.dataset.side !== to) { box.dataset.side = to; free = null; } },
    room() { if (!free) { const W = innerWidth, H = innerHeight, L = low.getBoundingClientRect(), T = top.getBoundingClientRect(), flat = W > H; if (!L.width) return [0, 0, W, H]; free = title.side === 'left' ? [L.right, flat ? 0 : T.bottom, W, H] : [0, flat ? 0 : T.bottom, L.left, H]; } return free; },
    // From side to side he stands in the middle of what is free. Up and down show.js has him in the free part already.
    frame(cam, aspect) { if (document.body.classList.contains('watch')) return cam; const e = cam.eye, g = cam.target, x = g[0] - e[0], z = g[2] - e[2], d = Math.hypot(x, z), h = Math.tan(cam.fov * Math.PI / 360) * Math.hypot(d, g[1] - e[1]), [l, , r] = title.room(), s = ((l + r) / innerWidth - 1) * h * aspect / d; g[0] += z * s; g[2] -= x * s; return cam; },
    watch(on) { document.body.classList.toggle('watch', on); clearTimeout(gone); if (on && !told) { told = true; back.textContent = matchMedia('(pointer: coarse)').matches ? 'Touch anywhere to bring the menu back' : 'Click or press any key to bring the menu back'; gone = setTimeout(() => { back.textContent = ''; }, 4000); } else back.textContent = ''; /* said once in a visit */ onWatch?.(on); }
  };
  addEventListener('pointerup', e => { if (document.body.classList.contains('watch') && !title.busy?.()) { e.preventDefault(); setTimeout(() => title.watch(false)); } }, true);
  addEventListener('keydown', e => { if (!document.body.classList.contains('watch')) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) title.watch(false); }, true); return title; // any key ends it, as any tap does
}
