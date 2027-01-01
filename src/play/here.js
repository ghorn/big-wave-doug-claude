// One place can earn one record, the real face a rider got down and finished.
// Keep the unrounded measurement. Never announce an improvement that looks equal.
import { lengthText } from './meters.js';
const KEY = 'ride-faces-1';
const height = v => Number.isFinite(v) && v > 0 ? v : 0;

export function createHere(store, units, name) {
  const read = () => {
    try {
      const data = JSON.parse(store()?.getItem(KEY) || '{}');
      if (data && typeof data === 'object' && !Array.isArray(data))
        return Object.fromEntries(Object.entries(data).filter(([k, v]) => name(k) && height(v)));
    } catch { /* Private browsing or a damaged save. */ }
    return {};
  };
  const size = h => lengthText(h, units.len);
  return {
    finish(place, face) {
      if (!place || !name(place) || !height(face)) return '';
      const at = read(), old = height(at[place]);
      if (face > old) {
        at[place] = face;
        try { store()?.setItem(KEY, JSON.stringify(at)); } catch { /* Still show the wave. */ }
      }
      return old && face > old && size(face) !== size(old)
        ? `Biggest yet at ${name(place)} · ${size(face)}`
        : `${size(face)} at ${name(place)}`;
    },
    lines(place = '') {
      const at = read(), peak = Object.keys(at).sort((a, b) => at[b] - at[a])[0];
      if (!peak) return [];
      const line = key => `Biggest at ${name(key)} · ${size(at[key])}`;
      return place && peak !== place && height(at[place]) ? [line(place), line(peak)] : [line(peak)];
    }
  };
}
