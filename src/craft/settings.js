// Settings on the page of the other craft: the sheet of the ride, with the tabs that mean something here. What the thumbs do is not among them: that stands on the Pause sheet and in the setup, before the ride.
//   const sheet = createCraftSettings({ graphics, ins, sound, onChange, onClose })     sheet.open()   sheet.close() => was it open
import { createSettings } from '../play/settings.js';
import { icon } from '../play/icons.js';
export function createCraftSettings({ graphics, ins, sound, onChange, onClose }) {
  const root = document.createElement('section'); root.id = 'options'; root.className = 'pick'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Settings');
  root.innerHTML = `<header class="head"><button id="done" class="round" type="button" aria-label="Back">${icon('back')}</button></header><div class="in groups"><section class="tab" data-tab="picture"><div class="group"><button class="tog sound" type="button"><span class="say">Sound</span></button></div><h3>Picture</h3><div class="group"><div data-host="picture"></div></div><details class="group folds" id="finer"><summary class="line"><span>Picture in detail</span></summary><div id="finest"></div></details></section><section class="tab" data-tab="instruments"><div class="group" data-host="instruments"></div></section></div><nav class="tabs" aria-label="Settings"></nav>`;
  document.body.append(root); const hear = root.querySelector('.sound'), says = () => hear.setAttribute('aria-pressed', String(!sound.muted)); hear.onclick = () => { sound.mute(!sound.muted); says(); };
  const set = createSettings(root, { only: ['instruments', 'picture'], build: { instruments: { build: e => ins.build(e), done: () => ins.done?.() }, picture: { build: e => { graphics.panel(e, onChange, root.querySelector('#finest')); graphics.show(); } } } });
  const sheet = { open() { says(); document.body.classList.add('options'); set.open(); }, close() { if (!document.body.classList.contains('options')) return false; set.close(); document.body.classList.remove('options'); onClose(); return true; } }; root.querySelector('#done').onclick = () => { sheet.close(); }; return sheet;
}
