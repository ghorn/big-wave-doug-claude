// With no thumb he keeps his place on the wave, on a longboard too: he got up with the nose a little along, stayed so, ran out ahead and was swept off after 7 to 10 s; the ride behind the title is such a one.
import test from 'node:test'; import assert from 'node:assert/strict'; import { windFor } from '../../src/wind.js'; import { seaFor } from './scenes.make.mjs'; import { Game } from '../../src/play/game.js';
const I = { roll: 0, fore: 0, crouch: 0.4, twist: 0, hip: 0, wingYaw: 0, wingTilt: 0, hand: 0, sheet: 0, action: 0, look: null, line: 0, assist: { G: 1, B: 1, H: 1, S: 0.6 } };
test('Steamer, longboard, no thumb: the first four waves carry him 14 s on average', async () => {
  const f = await seaFor({ place: 'steamer', size: null, wind: null, kind: 'surf', start: 'prone' }), g = new Game({ field: f, air: windFor(f) }); g.set({ kind: 'surf', start: 'prone', stance: 1, body: 'A', aid: 'learn', gear: 'longboard' }); let sum = 0;
  for (let w = 0; w < 4; w++) { g.ready(); g.start(); let t0 = null; while (g.state === 'ride' && !(t0 !== null && g.t - t0 > 20)) { g.tick({ update: () => I, intent: I }, 0); if (g.begun) t0 ??= g.t; } if (t0 !== null) sum += g.t - t0; }
  assert.ok(sum / 4 > 14, `${(sum / 4).toFixed(1)} s`); // 12.6 s before
});
