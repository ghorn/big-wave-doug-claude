// He leaves the board from where he stood on it. The ride lets go of him before the bail asks, and from then on has his feet under him to swim: both at one point, beside the board.
import test from 'node:test'; import assert from 'node:assert/strict'; import { field } from '../helpers.mjs'; import { Game } from '../../src/play/game.js'; import { windFor } from '../../src/wind.js';
const I = { roll: 0, fore: 0, crouch: 0.4, twist: 0, hip: 0, sheet: 0.6, wingYaw: 0, wingTilt: 0, action: 0, look: null, line: null, assist: { G: 1, B: 0.5, H: 0.5, S: 0.3 } }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
for (const how of ['the button', 'a fall']) test(how + ': his feet are apart and on the deck', () => {
  const f = field('rincon'), g = new Game({ field: f, air: windFor(f) }); g.set({ kind: 'surf', start: 'prone' }); g.ready(); g.start(); let on = null, n = 0;
  while (g.state === 'ride' && n++ < 6000) { if (on === null && g.mode === 'stand') on = g.t; const u = on === null ? -1 : g.t - on; if (how === 'the button' && u > 3) break; I.roll = how === 'a fall' && u > 2 ? 1 : 0; if (how === 'a fall' && u > 0) I.assist.B = I.assist.H = 0; g.tick({ update: () => I }, 0); }
  assert.ok(on !== null, 'he never stood'); if (g.state === 'ride') assert.ok(g.bail(), 'no bail'); const s = g.body.saw, d = s.feet.map(p => { const a = p.map((v, i) => v - s.deck[i]); return [dot(a, s.X), dot(a, s.Y), dot(a, s.Z)]; });
  assert.equal(s.mode, 'stand'); assert.ok(Math.abs(d[0][0] - d[1][0]) > 0.4, `feet ${(d[0][0] - d[1][0]).toFixed(2)} m apart`); for (const p of d) { assert.ok(Math.abs(p[2]) < 0.3, `${p[2].toFixed(2)} m to the side`); assert.ok(Math.abs(p[1]) < 0.15, `${p[1].toFixed(2)} m over the deck`); }
});
