import test from 'node:test'; import assert from 'node:assert/strict'; import { Effects } from '../src/play/effects.js';

// A steady turn to the right on flat water, U m/s, 12 m round. How many of the drops that the sheet tears into begin more than 8 cm under the surface, where nobody sees them
const under = U => { const E = new Effects(), R = 12, water = { nx: 0, ny: 1, nz: 0, u: 0, v: 0, w: 0, d: 0 }, drop = E.drop.bind(E); let all = 0, low = 0, on = false; E.drop = (...q) => { if (on && (q[9] ?? 1) !== 1) { all++; if (q[1] < -0.08) low++; } drop(...q); }; const lean = 0.36;
  for (let i = 0; i < 180; i++) { on = i > 60; const t = i / 60, a = U * t / R, f = [Math.cos(a), 0, Math.sin(a)], r = [-Math.sin(a), 0, Math.cos(a)], p = [R * Math.sin(a), 0, R * (1 - Math.cos(a))]; const right = [r[0] * Math.cos(lean), -Math.sin(lean), r[2] * Math.cos(lean)], up = [r[0] * Math.sin(lean), Math.cos(lean), r[2] * Math.sin(lean)];
    E.update(1 / 60, t, { mass: 85, p, nose: f, right, up, v: f.map(v => v * U), com: [p[0], 1, p[2]], water, load: 1, lean, height: 0, speed: U, riding: true, wind: [0, 0, 0], long: 2.7 }); }
  return { all, share: low / all }; };
test('small water: the drops of a slow turn begin above the water', () => { for (const U of [5, 6, 9]) { const { all, share } = under(U); assert.ok(all > 40, `${U} m/s: ${all} drops`); assert.ok(share < 0.1, `${U} m/s: ${(100 * share).toFixed(0)}% under water`); } });
