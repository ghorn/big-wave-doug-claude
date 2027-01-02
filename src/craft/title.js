// Play's title on top of the last picture of the outing. This module owns no
// rendering or clock. Returning to it must work without waiting for a file.
import { createTitle } from '../play/title.js';
import { keepFocus } from '../play/focus.js';
import { lessonPanel } from '../play/classroom.js';
import { SCENES } from '../play/scenes.data.js';
import { current, NEWS, showNews, unread } from '../news.js';
import { fresh } from '../nav.js';
import { dress } from '../play/icons.js';


export function createCraftTitle(body, { ride, choose, settings }) {
  const by = id => document.getElementById(id);
  const visible = () => body.dataset.state === 'home';
  const layer = name => () => visible() && body.classList.contains(name);
  const picking = layer('picking'), reading = layer('reading'), lessons = layer('practising'), options = layer('options');
  const watching = layer('watch');
  const free = () => visible() && !options() && !picking() && !watching();
  const play = () => { if (free()) ride(); };
  const title = createTitle(body, { onPlay: play, onSetup: () => { if (free()) choose(); } });
  delete body.dataset.sheet; // createTitle chooses a side. Keep it off the ride.
  title.play.dataset.start = '';
  const changes = by('changes'), practice = by('practice'), news = by('news');
  dress(changes); dress(practice);

  function close() {
    if (reading() || lessons()) {
      body.classList.remove('options', 'reading', 'practising');
      by('lessons').replaceChildren(); by('moments').replaceChildren();
    } else if (options()) settings.close();
  }
  function open(sheet, name) {
    body.classList.add('options', name);
    sheet.querySelector('.in').scrollTop = 0;
  }
  by('changesBack').onclick = by('practiceBack').onclick = close;
  by('optTitle').onclick = () => { if (free()) settings.open(); };
  by('which').textContent = current();
  by('which').onclick = () => {
    if (!free()) return;
    showNews(news); open(changes, 'reading'); body.classList.remove('news');
    requestAnimationFrame(() => { if (reading()) news.querySelector('p')?.scrollIntoView({ block: 'start' }); });
  };
  by('toLearn').onclick = () => {
    if (!free()) return;
    const scenePath = key => 'play.html?scene=' + encodeURIComponent(key);
    lessonPanel(by('lessons'),
      lesson => location.assign('play.html?' + new URLSearchParams({ fromCraft: 'lessons', lesson: lesson.key })),
      scene => location.assign(scenePath(scene.key)));
    const group = document.createElement('div');
    group.className = 'group';
    const row = (name, path, line = '') => {
      const b = document.createElement('button'), span = document.createElement('span');
      b.type = 'button'; b.className = 'line go-on'; b.onclick = () => location.assign(path);
      span.textContent = name;
      if (line) { const small = document.createElement('small'); small.textContent = line; span.append(small); }
      b.append(span); group.append(b);
    };
    // Leave the player's recordings in Play, where their release is checked.
    try {
      if (JSON.parse(localStorage.getItem('wave-lab:scenes') || '[]').some(s => s.release === NEWS[0].release))
        row('Saved moments', 'play.html?fromCraft=lessons');
    } catch { /* private browsing */ }
    for (const scene of SCENES) if (scene.key && !scene.lesson && !scene.matched) row(scene.name, scenePath(scene.key), scene.say);
    by('moments').replaceChildren(group);
    open(practice, 'practising');
  };
  // Like Play, offer a waiting release in the installed app. No polling on entry.
  window.RELEASE ??= 'release ' + NEWS[0].release;
  fresh(by('update'), () => {});
  keepFocus(body, [[watching], [lessons, practice], [reading, changes], [options, by('options')], [picking, by('home')], [visible, title.box, title.play]]);
  return {
    show(label) {
      body.dataset.page = 'title';
      title.say(label);
      body.dataset.sheet = title.side;
      body.classList.toggle('news', unread() > 0);
    },
    key(e) {
      if (e.key === 'Escape') close();
      else if (e.target === body && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); play(); }
    }
  };
}
