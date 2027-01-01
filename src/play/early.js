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
  // A press on the backdrop belongs to this dialog. Otherwise the global
  // tap-on-the-sea handler also backs out of the picker below it.
  dialog.onpointerdown = e => e.stopPropagation();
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

// The two controls stay keyboard accessible. A badge tap also takes the
// regular selection path, including setup, saved picks and spot loading.
export function earlyCard(card, name) {
  const slot = document.createElement('div'), badge = document.createElement('input');
  slot.className = 'early-card';
  badge.type = 'button'; badge.value = 'Early look'; badge.className = 'early-info';
  badge.setAttribute('aria-label', 'Select '+name+' and show Early look notes');
  badge.setAttribute('aria-haspopup', 'dialog');
  badge.onclick = () => {
    if (card.disabled || card.hidden) return;
    if (card.getAttribute('aria-pressed') !== 'true') card.click();
    details(badge, name, card.dataset.k);
  };
  card.replaceWith(slot); slot.append(card, badge);
}
