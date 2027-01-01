// One set of public card notes for the game and the local roadmap.
import { EARLY } from '../early-notes.js';
export { EARLY };
export const earlySpot = p => !!p.early && !p.easy && !p.level;
function details(trigger, name, key) {
  const note = EARLY[key], dialog = document.createElement('dialog');
  dialog.className = 'early-detail';
  dialog.setAttribute('aria-labelledby','early-title');
  dialog.innerHTML = '<header><div><span>Early look</span><h2 id="early-title"></h2></div><button type="button" class="btn">Done</button></header><section><h3>Known limits</h3><p></p><h3>Still to check</h3><p></p></section>';
  dialog.querySelector('h2').textContent = name;
  const [known,check] = dialog.querySelectorAll('p');
  known.textContent = note.known;
  check.textContent = note.check;
  dialog.querySelector('button').onclick = () => dialog.close();
  // Escape belongs to the modal. Leave the tabs, current choice and scroll
  // position alone even when closing from a keyboard.
  dialog.onkeydown = e => e.stopPropagation();
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  };
  dialog.onclose = () => { dialog.remove(); trigger.focus({preventScroll:true}); };
  document.body.append(dialog);
  dialog.showModal();
}

// Siblings so the selection button never handles a tap on the badge.
export function earlyCard(card, name) {
  const slot = document.createElement('div'), badge = document.createElement('input');
  slot.className = 'early-card';
  badge.type = 'button'; badge.value = 'Early look'; badge.className = 'early-info';
  badge.setAttribute('aria-label', 'Early look for '+name);
  badge.setAttribute('aria-haspopup', 'dialog');
  badge.onclick = () => details(badge, name, card.dataset.k);
  card.replaceWith(slot); slot.append(card, badge);
}
