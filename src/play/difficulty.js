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
  return () => {
    for (const {title, rows} of groups) {
      const visible = rows.filter(r => !r.b.hidden);
      title.hidden = !visible.length;
      for (const {slot} of rows) slot.classList.toggle('wide', visible.length % 2 === 1 && slot === visible[0]?.slot);
    }
  };
}
