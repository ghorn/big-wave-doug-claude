// Doug's Ditch: who runs along with the wave sees it stand still, and every start is alike.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { field } from './helpers.mjs'; import { Scout } from '../src/play/spots.js'; import { asSettings, DIALS, dialled, at, canal } from '../src/play/ditch.js'; import { BREAKS } from '../src/breaks.js';
const set = o => ({ ...BREAKS.ditch.set, wind: 0, ...o });
test('for somebody who runs along with the peel the wave stands still', () => {
  for (const [size, angle, hollow] of [[0.25, 45, 0.5], [1, 30, 0], [1, 60, 1], [4, 45, 0.5]]) { const F = field('ditch', set({ size, angle, hollow })), w = F.wave(1), run = F.C / F.tan; let n = 0;
    for (let b = -4; b <= 6; b += 1) for (let a = -2; a <= 3; a += 0.25) { const y = s => F.layers(F.C * (40 + s) + a * F.L, run * (40 + s) + b * F.L, w.T + 40 + s)[0].y, y0 = y(0); for (const s of [2.3, 60, 300]) assert.ok(Math.abs(y(s) - y0) < 0.015, `size ${size} angle ${angle}: ${y(s) - y0} m after ${s} s`); n++; } assert.ok(n > 200); }
});
test('every start is alike, on the face, and moves with the wave', () => {
  for (const face of [0.5, 2, 8, 15]) { const F = field('ditch', set(asSettings(BREAKS.ditch.scale, { ...dialled, face }))), go = () => { const q = new Scout(F).plan(0, 'surf', 'tow', -1, {}); let r; do r = q.next(); while (!r.done); return r.value; }, P = go(), s = P.start;
    assert.deepEqual(go(), P); assert.ok(Math.abs(P.height - face) < 0.2 * face, `${face} m asked for, ${P.height} at the start`); assert.ok(Math.abs(s.speed * Math.cos(s.heading) - F.C) < 1e-9 && Math.abs(s.speed * Math.sin(s.heading) - F.C / F.tan) < 1e-9); }
});
test('the dials run from end to end', () => { for (const d of Object.values(DIALS)) { assert.ok(Math.abs(at(d, 0) - d.from) < 1e-9 && Math.abs(at(d, 1) - d.to) < 1e-9); } });
test('the breaking point runs along the middle of the canal', () => {
  for (const angle of [30, 60]) { const F = field('ditch', set({ size: 2, angle })), Q = canal(F), w = F.wave(1); for (const t of [30, 200]) { const s = Q.s(w.T + t), x = Q.at[0] + s * Q.ahead[0], z = Q.at[1] + s * Q.ahead[1]; assert.ok(Math.abs(F.clock(w, z, w.T + t).tau) < 0.05, 'the lip lets go there'); assert.ok(Math.abs(x - F.C * t) < 1e-6); } assert.ok(F.clock(w, Q.at[1] + Q.s(w.T + 30) * Q.ahead[1] + 20 * Q.side[1], w.T + 30).tau > 0, 'broken toward side'); }
});
test('60 degrees at first, also for who only moved another slider when it was 40; his own angle stays', async () => {
  const was = ['location', 'localStorage'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]), put = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true }); let n = 0;
  const open = async (kept, search = '') => { put('location', { search }); put('localStorage', { getItem: () => kept && JSON.stringify(kept) }); return (await import(`../src/play/ditch.js?first=${n++}`)).dialled; };
  try { assert.equal((await open(null)).angle, 60); const d = await open({ face: 7, near: 2, angle: 40, hollow: 0 }); assert.deepEqual([d.face, d.angle], [7, 60]); assert.equal((await open({ angle: 40.2 })).angle, 40.2); assert.equal((await open({ angle: 50 }, '?angle=40')).angle, 40, 'the address says so');
    for (let i = 0; i <= 100; i++) assert.notEqual(+at(DIALS.angle, i / 100).toFixed(2), 40, 'no step of the slider is 40'); }
  finally { for (const [k, d] of was) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; }
});
