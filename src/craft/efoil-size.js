// One set of dimensions for the actual hull, the wing and the menu drawing.
// Metres, square metres and kilograms. Each picture uses one common scale.
export const EFOILS = {
  // docs/VEHICLES.md. The battery lies in the board; its mass is in the board's
  beginner: { board: { length: 1.75, beam: 0.76, nose: 0.09, tail: 0.02, thick: 0.15, mass: 24, tailWide: 0.8, low: 0.4 }, foil: { area: 0.17, aspect: 6, stab: 0.034, arm: 0.65, mast: 0.75, chord: 0.12, thick: 0.018, drag: 0.0012, mass: 7 }, motor: 'efoil' },
  // Trial sinkers, dimensions in metres and areas in m². Same drive and stalk, less
  // displacement, smaller fore and aft wings and a correspondingly lighter structure.
  intermediate: { board: { length: 1.63, beam: 0.69, nose: 0.09, tail: 0.02, thick: 0.11, mass: 21, tailWide: 0.8, low: 0.4 }, foil: { area: 0.13, aspect: 6, stab: 0.026, arm: 0.59, mast: 0.75, chord: 0.12, thick: 0.018, drag: 0.0012, mass: 6.6 }, motor: 'efoil' },
  advanced: { board: { length: 1.50, beam: 0.62, nose: 0.09, tail: 0.02, thick: 0.105, mass: 19, tailWide: 0.8, low: 0.4 }, foil: { area: 0.09, aspect: 6, stab: 0.018, arm: 0.53, mast: 0.75, chord: 0.12, thick: 0.018, drag: 0.0012, mass: 6.2 }, motor: 'efoil' },
};
export function sizeKey(x) {
  return x === 'advanced' || x === 'intermediate' ? x : 'beginner';
}
const names = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
const lines = {
  beginner: 'Floats you at rest. The big wing lifts early.',
  intermediate: 'Build speed on your belly. Bring one knee up as the board rises.',
  advanced: 'The board sits low. Get moving before you kneel, then gather speed to stand.'
};
export const sizeName = key => names[sizeKey(key)];
export function createSizes(before, choose) {
  const root = document.createElement('div');
  root.id = 'efoilSize'; root.className = 'group'; root.hidden = true;
  const title = document.createElement('h3'); title.textContent = 'Board and foil';
  const strip = document.createElement('div');
  strip.setAttribute('role','group'); strip.setAttribute('aria-label','E-foil size');
  const note = document.createElement('p'); note.className = 'quiet';
  const buttons = (Object.keys(EFOILS)).map(k => {
    const { board, foil } = EFOILS[k];
    const length = board.length * 50, w = board.beam * 25, span = Math.sqrt(foil.aspect * foil.area) * 25;
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.k = k; b.onclick = () => choose(k);
    b.innerHTML = `<svg viewBox="-35 -49 70 98" aria-hidden="true" fill="currentColor">
      <g transform="scale(${w} ${length / 2})">
        <path opacity=".8" d="M0-1 Q1-1 1-.42 L.92.79 Q.9 1 .65 1 H-.65 Q-.9 1-.92.79 L-1-.42 Q-1-1 0-1Z"/>
        <path fill="#104354" d="M-.82-.74 Q0-.89 .82-.74 L.94-.59 Q0-.72-.94-.59Z"/>
        <path fill="#174658" d="M-.73-.10 H.73 V.73 Q0 .81-.73.73Z"/>
      </g>
      <path d="M0 0V33" stroke="currentColor" stroke-width="2"/>
      <path d="M${-span} 9Q0-8 ${span} 9Q0 6 ${-span} 9M-12 35Q0 26 12 35Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.6"/>
    </svg><b>${names[k]}</b><small>${board.length.toFixed(2)} m</small><small>${Math.round(foil.area * 10000)} cm²</small>`;
    strip.append(b);
    return b;
  });
  root.append(title, strip, note); before.before(root);
  return (active, value) => {
    root.hidden = !active;
    if (!active) return;
    const key = sizeKey(value);
    for (const b of buttons) b.setAttribute('aria-pressed', String(key === b.dataset.k));
    note.textContent = lines[key];
  };
}
