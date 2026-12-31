// Under a giant the view looks at its ways in four pictures before it goes into the tube. On a slow device, too, that ends: it goes in, and not a second later. node --test tests/play/slowtube.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { field, airOf } from './helpers.mjs'; import { Game } from '../../src/play/game.js'; import { Lip } from '../../src/play/lip.js'; import { PlayCamera } from '../../src/play/camera.js';
for (const key of ['mavericks', 'jaws']) for (const hz of [60, 30, 15]) test(`${key}, ${hz} pictures a second: the view goes into the tube`, () => {
  const f = field(key); let wants = 0, wait = 0, most = 0; for (const side of [-1, 1]) { const g = new Game({ field: f, air: airOf(f) }); g.set({ kind: 'surf', start: 'tow', stance: 1, side }); for (const roll of [0, 0.3]) {
    g.ready(); const L = new Lip(f), D = g.plan.dir, c = new PlayCamera(f); c.name = 'front'; L.start(g.plan); g.start();
    for (let n = 0; n < 14 * hz; n++) { const d = g.advance(1 / hz, { update: () => ({ roll: g.mode === 'stand' ? roll * D : 0, fore: 0, crouch: 0.4, twist: 0, look: null, sheet: 0, action: 0, assist: { G: 1, B: 1, H: 1, S: 0.6 } }) }); if (g.state !== 'ride') break; const t = g.shown, b = g.pose.board.p; L.update(d, t, b);
      c.update(d, t, { pose: g.pose, vel: g.vel, crest: g.plan.crest, dir: D, over: false, lean: 0, course: 0, lip: L.behind, lipX: L.c - b[0] || 0, tall: L.tall, peak: L.peak, tube: 0 }, 1180 / 820); if (g.mode !== 'stand') continue; if (c.shots.within) wants++; wait = c.shots.within && c.shown !== 'inside' ? wait + 1 : 0; most = Math.max(most, wait); } } }
  assert.ok(wants > 5, 'no tube'); assert.ok(most <= 4, `it waits ${most} pictures before it goes in`);
});
