// His body shows how hard the board is on its rail and to which side: from the lean and the push the ride gives, never from the thumb.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Figure, MOODS, BI, EDGE, edgeOf, answers, qrot } from '../src/play/body.js'; import { RIG } from '../src/play/doug.js';
const WHO = ['doug', 'laird', 'ryan', 'eleanor', 'fabriel', 'brent', 'ella', 'savannah', 'thomas'];
async function figure(name) { const R = await import(`../src/play/${name}.js`), way = R.way || null, f = Object.create(Figure.prototype); return Object.assign(f, { gl: null, rig: way ? { ...(way.small || R.RIG || RIG), way } : RIG, moods: { ...MOODS, ...R.moods }, stance: 1, eye: [0.06, 1.67, 0.03], m: new Float32Array(BI.heldL * 12 + 12), ca: new Float32Array(400), cb: new Float32Array(300), mood: { ...MOODS.calm }, last: null, falls: { size: 1 } }); }
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), DT = 1 / 60;
// He stands on a board that lies on its edge by `lean` in level water; the board heads along +x, its right rail is at +z
const felt = (lean, load = 1 / Math.cos(lean)) => { const f = new Float32Array(12); f[0] = load; f[2] = lean; f[6] = 1.6 * lean; f[7] = lean; f[9] = lean; return f; };
function ride(f, stance, lean, secs, from = 0, seen = () => {}) { f.stance = stance; let s; for (let i = 0; i < secs * 60; i++) { const l = typeof lean === 'function' ? lean(i * DT) : lean, q = [Math.sin(l / 2), 0, 0, Math.cos(l / 2)], at = p => qrot(q, p); s = f.place({ mode: 'stand', t: from + i * DT, q, hips: add(at([-0.05, 0.10, 0]), [0, 0.62, 0]), feet: stance > 0 ? [at([0.32, 0.1, 0]), at([-0.42, 0.1, 0])] : [at([0.32, 0.1, 0]), at([-0.42, 0.1, 0])], crouch: 0.4, twist: 0, eff: 0.3, feel: felt(l) }); seen(s, l); } return s; }
const add = (a, b) => a.map((v, i) => v + b[i]);
for (const name of WHO) test(`${name}: hips over the inside rail, the inside hand down to the water, the more the harder`, async () => {
  for (const stance of [1, -1]) for (const g of [1, -1]) { const at = []; for (const k of [0, 0.3, 0.6]) { const f = await figure(name), s = ride(f, stance, g * k, 3), inner = stance * g > 0 ? 'back' : 'front', S = (inner === 'back') === (stance > 0) ? 'R' : 'L', O = S === 'R' ? 'L' : 'R'; at.push({ hips: g * s.hips[2], hand: s.joints[S].wrist[1], out: g * s.joints[S].wrist[2], other: s.joints[O].wrist[1] }); }
    const say = `${name} stance ${stance} side ${g} ${JSON.stringify(at)}`, size = name === 'eleanor' ? 0.55 : 1;
    assert.ok(at[1].hips > at[0].hips + 0.03 * size && at[2].hips > at[1].hips + 0.03 * size, 'hips ' + say);
    assert.ok(at[1].hand < at[0].hand - 0.05 * size && at[2].hand < at[1].hand - 0.10 * size && at[2].hand > -0.05, 'inside hand ' + say);
    assert.ok(at[2].out > 0.4 * size && at[2].other > at[2].hand + 0.3 * size, 'the other hand ' + say); }
});
test('it comes and goes without a jump, and when he lets go he stands as before', async () => {
  for (const name of ['doug', 'eleanor', 'thomas']) for (const stance of [1, -1]) { const f = await figure(name); let last = null, most = 0, where = '';
    // hard one way, let go, hard the other way, let go: as quick as a board turns over
    const lean = t => { const K = [[1, 0], [1.4, 0.6], [2.4, 0.6], [2.8, 0], [3.8, 0], [4.2, -0.6], [5, -0.6], [5.6, 0.6], [6.4, 0.6], [6.8, 0], [9, 0]]; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const u = Math.min(1, Math.max(0, (t - K[i][0]) / (K[i + 1][0] - K[i][0]))); return K[i][1] + (K[i + 1][1] - K[i][1]) * u * u * (3 - 2 * u); };
    let first, n = 0; const s = ride(f, stance, lean, 9, 0, s => { const now = ['R', 'L'].flatMap(S => [s.joints[S].wrist, s.joints[S].elbow, s.joints[S].knee]).concat([s.hips, s.head]); if (n++ === 59) first = now; if (last) now.forEach((p, i) => { const d = Math.hypot(...sub(p, last[i])); if (d > most) { most = d; where = `${i} at ${(n / 60).toFixed(2)} s`; } }); last = now; });
    assert.ok(most < 0.11, `${name} ${stance}: ${most.toFixed(3)} m in a frame, joint ${where}`);
    last.forEach((p, i) => assert.ok(Math.hypot(...sub(p, first[i])) < 0.06, `${name} ${stance}: joint ${i} does not come home, ${Math.hypot(...sub(p, first[i])).toFixed(3)} m`)); }
});
test('the edge is what the ride says: its side, its size, less when his legs carry nothing, and never faster than arms go', () => {
  const o = (lean, load) => { let v = null; for (let i = 0; i < 240; i++) v = answers(v, felt(lean, load), DT); return edgeOf(v); };
  assert.equal(o(0, 1), 0); assert.ok(o(0.3, 1.2) > 0.3 && o(0.3, 1.2) < 0.7); assert.ok(o(0.6, 1.2) > 0.95); assert.ok(Math.abs(o(-0.6, 1.2) + o(0.6, 1.2)) < 1e-6); assert.ok(o(0.6, 0) < 0.7 * o(0.6, 1.2));
  const n = 19; let v = answers(null, felt(0), DT); for (let i = 0; i < 120; i++) { const b = v[n]; v = answers(v, felt(i < 60 ? 0.7 : -0.7), DT); assert.ok(Math.abs(v[n] - b) <= EDGE.pace * DT + 1e-9); }
  // rolled out from under him the other way, he is not in the turn yet
  const c = felt(0.4); c[7] = -0.4; v = null; for (let i = 0; i < 120; i++) v = answers(v, c, DT); assert.equal(edgeOf(v), 0);
});
