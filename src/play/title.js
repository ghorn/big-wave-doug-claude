// The first page: the name, one big Play that starts at once with what was set up last, a card that says what that is and leads to the setup, Watch, and the way to the lab. The water behind it is the real one, with a ride from show.js.
//   const title = createTitle(root, { onPlay, onSetup });   title.say({ rider, ride, place, sky })   title.watch(on)
import { logo } from './logo.js';
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
export function createTitle(root, { onPlay, onSetup, onWatch } = {}) {
  const button = (cls, onclick, ...kids) => el('button', { type: 'button', className: cls, onclick }, ...kids), name = el('h1'); name.innerHTML = logo();
  const rider = el('b'), ride = el('span'), place = el('span'), card = button('set', () => onSetup?.(), el('span', { className: 'what' }, rider, ride, place), el('span', { className: 'change' }, 'Change')), play = button('play', () => onPlay?.(), 'Play'), watch = button('plain', () => title.watch(true), 'Watch'), lab = button('plain', null, 'Wave Lab'), sound = button('plain sound', null), update = button('btn', null, 'New version ready. Tap to update'); lab.id = 'toLab'; update.id = 'update'; update.hidden = true; // main.js looks after these three
  const box = el('main', { className: 'title', id: 'title' }, name, el('div', { className: 'low' }, update, card, play, el('div', { className: 'also' }, watch, sound, lab))); root.append(box);
  const title = {
    box, play,
    say(o) { rider.textContent = o.rider; ride.textContent = o.ride; place.textContent = o.place; },
    // Where he is in the picture: between the name and the card, or beside them.
    frame(cam, aspect) { if (document.body.classList.contains('watch')) return cam; const e = cam.eye, g = cam.target, x = g[0] - e[0], z = g[2] - e[2], d = Math.hypot(x, z), h = Math.tan(cam.fov * Math.PI / 360) * Math.hypot(d, g[1] - e[1]); if (aspect < 1) g[1] -= 0.1 * h; else { const s = 0.42 * h * aspect / d; g[0] += z * s; g[2] -= x * s; } return cam; },
    watch(on) { document.body.classList.toggle('watch', on); onWatch?.(on); }
  };
  addEventListener('pointerup', e => { if (document.body.classList.contains('watch')) { e.preventDefault(); setTimeout(() => title.watch(false)); } }, true); return title;
}
