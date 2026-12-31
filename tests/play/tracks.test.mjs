// Does each law of steering bring what it asks for, in ordinary moments? In its own quantity: degrees of edge, g, degrees across the wave, cm over the rail, degrees per metre. An even slope of water, smooth, a gentle and a middling thumb, both sides, both levels.
// Not more than that on purpose: a full thumb may throw him, a slow board may stall, a face may be too steep for an edge. That is surfing and nothing for a test.
import test from 'node:test'; import assert from 'node:assert/strict';
import { createRide } from '../../src/ride/index.js'; import { slope, steady } from '../../src/ride/synthetic.js'; import { Controls } from '../../src/input/controls.js'; import { curve } from '../../src/input/touch.js'; import { LAWS } from '../../src/ride/laws.js';
const OFF = { on: false, x: 0, y: 0 };
export function push(id, level, { hill, v, head, thumb, gear = 'gun9', secs = 1.6 }) {
  const r = createRide({ kind: 'surf', gear, ocean: slope({ angle: hill }), air: steady(), stance: 1, rider: 'A' }), K = new Controls({ assist: level, real: true }); r.reset({ start: 'stand', speed: v, heading: head, x: 0, z: 0, t: 0 }); let asked = 0, got = 0, n = 0, last = 0;
  for (let i = 0; i < (0.8 + secs) * 60; i++) { const s = i / 60 - 0.8, q = r.info, o = K.step(1 / 60, [s >= 0 ? { on: true, x: curve(thumb), y: 0 } : OFF, OFF], { heading: q.heading, speed: q.speed, stance: 1, tack: 1, water: q.waterSpeed, carries: q.carries, mode: r.mode, flagged: false, wave: { dir: 1, speed: 7, open: false }, steers: false, learn: 0, behind: false, kind: 'surf', asks: id });
    r.step(i / 60, 1 / 60, o); if (r.mode !== 'stand') return { fell: s }; const L = r.turning.show.law; if (s > secs - 0.4 && L) { asked += L.asked; got += L.got; n++; } last = L; }
  return { asked: asked / n, got: got / n, last };
}
const HILLS = [[0.12, 8], [0.25, 9], [0.3, 11]], HEADS = [0, 0.6];
for (const l of LAWS) for (const level of ['ride', 'expert']) test(`${l.name}, ${level}: he gets what the thumb asks for`, () => {
  const off = []; for (const [hill, v] of HILLS) for (const head of HEADS) for (const thumb of [-0.5, -0.3, 0.3, 0.5]) { const R = push(l.id, level, { hill, v, head, thumb }), at = `${(hill * 57.3).toFixed(0)} deg, ${v} m/s, heading ${head}, thumb ${thumb}`; if (R.fell !== undefined) { off.push(`${at}: fell after ${R.fell.toFixed(1)} s`); continue; } off.push([at, R.asked, R.got, Math.abs(R.got - R.asked)]); }
  if (process.env.SHOW) for (const o of off) console.log(l.id, level, typeof o === 'string' ? o : `${o[0]}: asked ${o[1].toFixed(2)} got ${o[2].toFixed(2)}`);
  const said = off.filter(o => typeof o === 'string'); assert.deepEqual(said, []); if (l.id === 'line') return; /* he turns onto his line in some seconds */ const size = Math.max(...off.map(o => Math.abs(o[1]))), far = off.filter(o => o[3] > 0.25 * size); assert.deepEqual(far, []);
});
