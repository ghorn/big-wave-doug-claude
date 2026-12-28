// The rides of today: how many waves, and the longest, the farthest and the fastest of them. Measured from his own rides (score.js), kept on this device only, gone the next day. The bests of all days, for each place, are in score.js.
//   const day = createDay();   day.add(numbers) => [{ value, name, fresh }, ...] for the card, from the second wave on     fresh: this ride set it     day.line: today in a few words, '' before the first wave
//   wave: false for a ride taken up again from the middle: it is not another wave, and no whole one
import { speedText, lengthText, SPEEDS } from './meters.js';
const KEEP = 'ride-day-1', PARTS = ['seconds', 'far', 'speed'], today = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export function createDay({ storage, now = () => new Date(), units = {} } = {}) {
  const shop = () => { try { return storage ?? globalThis.localStorage; } catch { return null; } }, none = () => ({ day: today(now()), waves: 0, seconds: 0, far: 0, speed: 0 });
  const load = () => { try { const o = JSON.parse(shop()?.getItem(KEEP)), d = none(); if (o?.day !== d.day) return d; for (const k of ['waves', ...PARTS]) if (Number.isFinite(o[k]) && o[k] > 0) d[k] = o[k]; return d; } catch { return none(); } };
  const told = { seconds: v => `${Math.round(v)} s`, far: v => lengthText(Math.round(v), units.len), speed: v => `${speedText(v, units.speed)} ${SPEEDS[units.speed || 'kmh'][0]}` };
  return {
    add(N, { wave = true } = {}) {
      if (!N || !wave || !(N.seconds >= 1)) return []; const D = load(), was = { ...D }, ride = { seconds: N.seconds, far: N.along ?? N.metres ?? 0, speed: N.speed || 0 }; D.waves++; for (const k of PARTS) D[k] = Math.max(D[k], ride[k]);
      try { shop()?.setItem(KEEP, JSON.stringify(D)); } catch { /* not remembered */ } if (D.waves < 2) return []; // the first is the best of the day anyway
      return [{ value: String(D.waves), name: 'waves today' }, ...[['seconds', 'longest'], ['far', 'farthest'], ['speed', 'fastest']].map(([k, name]) => ({ value: told[k](D[k]), name, fresh: told[k](D[k]) !== told[k](was[k]) }))]; // a best that reads the same is none
    },
    get line() { const D = load(); return D.waves ? `Today ${D.waves} ${D.waves === 1 ? 'wave' : 'waves'}, the longest ${told.seconds(D.seconds)}` : ''; }
  };
}
