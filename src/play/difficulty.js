// An editorial guide to the usual ride at each spot. It never changes the
// physical wave, the entry search or the steering law. Keep release maturity
// independent, so an Early look place can be at any point on this scale.
export const GRADES = ['Beginner', 'Intermediate', 'Advanced', 'Expert', 'Hold My Fries'];
export const RATING = {
  practice: 1, open: 2, boat: 2,
  steamer: 1, rincon: 2, ditch: 2,
  sunset: 3, wedge: 3, pipeline: 4, teahupoo: 4, waimea: 4, mavericks: 4,
  jaws: 5, nazare: 5
};
// The five titles are cosmetic. Draw a whole shuffled set before starting
// over. Exclude the last draw even across the boundary between two sets.
export const HOLDS = ['Fries', 'Baguette', 'Margarita', 'Ukulele', 'Worstenbroodje'];
export function holdNext(previous, random = Math.random) {
  // A digit for the previous draw, then the unused indices. This fits in
  // session storage and travels with a tab between the two pickers.
  const [last, ...pool] = [...previous].map(Number);
  if (!pool.length) pool.push(...HOLDS.map((_, i) => i));
  const options = pool.filter(i => i !== last);
  const pick = options[Math.floor(random() * options.length)];
  return { title: 'Hold My ' + HOLDS[pick], state: [pick, ...pool.filter(i => i !== pick)].join('') };
}
const HOLD_KEY = 'spot-headings-1';
function holdHeading(title) {
  let last = '', showing = false;
  const refresh = () => {
    const { dataset, classList } = document.body;
    const visible = !title.hidden && dataset.step === 'place' &&
      (classList.contains('picking') || (dataset.page === 'setup' && dataset.state === 'home'));
    if (visible === showing) return;
    showing = visible;
    if (!showing) return;
    try {
      const state = sessionStorage.getItem(HOLD_KEY) || '';
      if (/^[0-4]{1,5}$/.test(state) && new Set(state).size === state.length) last = state;
    } catch { /* local rotation still works */ }
    const next = holdNext(last);
    last = next.state;
    try { sessionStorage.setItem(HOLD_KEY, last); } catch { /* storage may be off */ }
    title.lastChild.textContent = next.title;
    title.setAttribute('aria-label', next.title + ', difficulty 5 of 5');
  };
  // Both pickers already expose their open state and active tab. Avoid
  // layout reads, timers, redraws and changes while the player browses.
  const observer = new MutationObserver(refresh);
  observer.observe(document.body, { attributeFilter: ['data-state', 'data-page', 'data-step', 'class'] });
  observer.observe(title, { attributeFilter: ['hidden'] });
  refresh();
}
// Keep DOM order the same as visual and keyboard order. Do this only on
// construction, then just hide empty headings as boats and water types change.
export function groupSpots(root) {
  const cards = [...root.querySelectorAll('button[data-k]')];
  const groups = GRADES.map((name, i) => {
    const rating = i + 1, title = document.createElement('h3');
    title.id = 'difficulty-' + rating;
    title.className = 'difficulty';
    title.dataset.rank = String(rating);
    const meter = document.createElement('span');
    meter.setAttribute('aria-hidden','true');
    for (let j = 0; j < GRADES.length; j++) {
      const bar = document.createElement('i');
      bar.style.height = 5 + j * 2 + 'px';
      if (j < rating) bar.className = 'filled';
      meter.append(bar);
    }
    title.append(meter, name);
    title.setAttribute('aria-label', name + ', difficulty ' + rating + ' of ' + GRADES.length);
    root.append(title);
    const rows = cards.filter(b => (RATING[b.dataset.k] ?? 3) === rating).map(b => {
      const slot = b.closest('.early-card') || b;
      b.setAttribute('aria-describedby',title.id);
      root.append(slot);
      return { b, slot };
    });
    return { title, rows };
  });
  holdHeading(groups[4].title);
  return () => {
    for (const {title, rows} of groups) {
      const visible = rows.filter(r => !r.b.hidden);
      title.hidden = !visible.length;
      for (const {slot} of rows) slot.classList.toggle('wide', visible.length % 2 === 1 && slot === visible[0]?.slot);
    }
  };
}
