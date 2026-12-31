// Pumping the wing without a count: a stroke is one with the whole wing while he is slow or low, and a plain pull once he flies fast; between them it goes over smoothly.
import test from 'node:test'; import assert from 'node:assert/strict'; import { steady } from '../../src/ride/synthetic.js'; import { ride } from './kit.mjs';
const H = { B: 0.6, G: 0.6, H: 0.6, S: 0.6 }, flying = r => r.foil.lift > 0.85 * r.weight && r.hull.wetted < 0.02;
const pump = (w, gear, time = 40) => { const L = []; ride({ kind: 'wing', gear, air: steady(0, 0, w), time, at: { start: 'stand', speed: 0.5, heading: 0.4 }, intent: t => ({ look: 0.4, wingTilt: -0.4, crouch: 0.3, sheet: t < 4 ? 0.6 : 0.65 + 0.35 * Math.sin(3 * Math.PI * t), assist: H }), watch: (r, t) => L.push({ t, up: flying(r), U: r.U, high: r.info.height, beats: r.info.acts.beats, mode: r.mode }) }); return L; };
test('in a light wind he rises by pumping and stays up while he goes on', () => {
  const L = pump(6.8, 'easy'), first = L.findIndex(l => l.up); assert.ok(first > 0, 'never up'); const after = L.slice(first).filter(l => l.t > L[first].t + 3); assert.ok(after.length > 300); const share = after.filter(l => l.up).length / after.length; assert.ok(share > 0.8, `flies ${share} of the time`);
});
test('slow or low his strokes count, fast and high they do not, and that never jumps', () => {
  const of = w => pump(w, 'easy').filter(l => l.t > 6 && l.mode === 'stand'), L = of(6.8), M = of(9), slow = L.filter(l => l.U < 4), fast = M.filter(l => l.U > 6 && l.high > 0.24); assert.ok(slow.length > 100 && fast.length > 100, `${slow.length} slow, ${fast.length} fast`); for (const l of slow) assert.ok(l.beats > 0.99, `${l.U} m/s: ${l.beats}`); for (const l of fast) assert.ok(l.beats < 0.01, `${l.U} m/s: ${l.beats}`);
  const jump = Math.max(...[L, M].flatMap(N => N.slice(1).map((l, i) => Math.abs(l.beats - N[i].beats)))); assert.ok(jump < 0.1, `jumps by ${jump}`);
});
