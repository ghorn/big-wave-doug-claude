// Size of the wave ridden. The yearly injury count belongs to the X-ray,
// never to the title or a leaderboard. A breath timer is live feedback only.
import { tookWave } from '../life/verdict.js';
import { createHere } from './here.js';
import { createYear } from './day.js';
export const BREATH = 0.5;

export function endOf({ reason = '', cause = '', wave = 0, drop = 0, barrel = 0, down = false, success = false } = {}) {
  if (success) return 'ridden';
  if (reason === 'bail' || cause === 'behind' || cause === 'calm') return '';
  if (reason !== 'end' && reason !== 'shore') return 'wiped';
  return !down && tookWave(wave, drop, barrel) ? 'ridden' : '';
}

export function createBests({ storage, units = {}, name = k => k, now: now_ = () => new Date() } = {}) {
  const shop = () => { try { return storage ?? globalThis.localStorage; } catch { return null; } };
  const here = createHere(shop, units, name), injuries = createYear(shop, now_);
  let now = 0, out = 0, most = 0, counts = false;
  return {
    lines: here.lines,
    ride({ wave = 0, end = '', place = '', gentle = false, whole = true } = {}) {
      now = out = most = 0;
      counts = !gentle && whole;
      return whole && end === 'ridden' ? here.finish(place, wave) : '';
    },
    under(dt, deep) {
      if (!(dt > 0) || dt > 1) return most;
      if (deep) { now += dt + (now ? out : 0); out = 0; }
      else if (now && (out += dt) >= BREATH) now = out = 0;
      return most = Math.max(most, now);
    },
    get longest() { return most; },
    get year() { return injuries.total; },
    broke(n, had = 0) { if (counts && n > had) injuries.add(n - had); }
  };
}
