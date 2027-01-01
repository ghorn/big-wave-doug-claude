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
// Each little wave is a complete silhouette. From a rolling swell to a
// hollow breaker, the shape carries the distinction even without colour.
const WAVES = [
  // Face, crest and the line of light on the water.
  ['M1 13Q6 15 12 11T24 11Q29 14 35 12Q30 17 23 15Q17 13 12 15Q5 18 1 13Z',
    'M2 13Q7 14 12 11Q18 7 24 11Q29 14 34 12',
    'M13 17Q17 15 22 17'],
  ['M1 15C10 16 12 6 21 6Q26 6 29 11Q23 9 22 12Q22 15 35 14Q29 18 21 16Q16 14 10 16Q4 18 1 15Z',
    'M2 15C11 15 12 6 21 6Q26 6 28 10',
    'M12 13Q15 10 19 10'],
  ['M1 16C12 15 11 4 23 4Q30 4 32 11Q27 6 22 9C17 14 25 16 35 14Q29 19 17 16Q13 15 9 17Q5 18 1 16Z',
    'M4 15C12 13 13 4 23 4Q29 4 31 9Q28 7 26 8',
    'M11 14Q15 12 17 9M23 17Q27 18 31 17'],
  ['M1 17C13 14 10 2 23 2Q33 2 33 12Q29 7 26 10C27 4 17 8 21 13Q24 17 35 14C29 20 17 15 11 17Q5 19 1 17Z',
    'M6 15C12 11 13 2 23 2Q32 2 32 10Q29 6 26 8',
    'M11 14C15 12 14 7 20 6M24 13Q25 14 28 13'],
  ['M1 17C10 14 6 1 21 1C32 1 37 12 30 16Q34 14 35 15C31 20 19 18 16 17Q12 16 9 17Q4 19 1 17ZM26 13C29 5 18 4 17 10C16 17 28 17 26 13Z',
    'M4 15C10 10 9 1 21 1Q31 1 33 10Q31 7 29 9Q31 12 28 14Q30 9 25 7',
    'M9 14C13 11 11 6 18 4M20 12Q21 14 24 13M6 6L7 5']
];

function waveMark(i) {
  const [face, crest, light] = WAVES[i];
  return `<svg viewBox="0 0 36 20" aria-hidden="true" focusable="false" fill="none" stroke-linecap="round" stroke-linejoin="round"><path fill="currentColor" fill-rule="evenodd" d="${face}"/><path stroke="#edfff9" stroke-width="1.65" d="${crest}"/><path stroke="#d2fff6" stroke-width="1.15" d="${light}"/></svg>`;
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
    title.innerHTML = waveMark(i);
    title.append(name);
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
