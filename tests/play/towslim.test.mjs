// Behind the ski, on a phone and on a tablet, upright and across: he stands large and whole, clear of the buttons on the right, the eye on the side of the shore, so the wave is behind him, and never in the driver's face
import test from 'node:test'; import assert from 'node:assert/strict'; import { field, airOf } from './helpers.mjs'; import { Game } from '../../src/play/game.js'; import { ropeEnd } from '../../src/play/parts.js'; import { PlayCamera } from '../../src/play/camera.js'; import { gearOf } from '../../src/play/parts.js';
const SHAPES = [402 / 874, 1180 / 820, 874 / 402], still = { update: () => ({ roll: 0, fore: 0, crouch: 0.4, twist: 0, look: null, sheet: 0, action: 0, assist: { G: 1, B: 1, H: 1, S: 0.6 } }) };
for (const key of ['pipeline', 'teahupoo', 'sunset', 'mavericks']) for (const A of SHAPES) test(`${key}: behind the ski, ${A.toFixed(1)}`, () => {
  const f = field(key), g = new Game({ field: f, air: airOf(f) }); g.set({ kind: 'surf', start: 'tow', stance: 1, gear: gearOf('surf', 'tow', { big: f.def.scale * f.s.size, wind: 9, help: 1 }) }); assert.ok(g.ready(), 'no wave'); g.start(); const c = new PlayCamera(f); c.name = 'front'; let n = 0, ye = null, fast = 0;
  for (let i = 0; i < 900 && g.state === 'ride' && g.mode === 'tow'; i++) {
    const d = g.advance(1 / 60, still), e = ropeEnd(g.ride); if (g.mode !== 'tow' || !e) continue; const h = g.plan.start.heading, x = e[0] + Math.cos(h) * 1.02, z = e[2] + Math.sin(h) * 1.02, y = f.layers(x, z, g.shown ?? g.t)[0].y;
    const m = g.pose.rider.com, t = g.shown ?? g.t, o = c.update(d, t, { pose: g.pose, vel: g.vel, crest: g.plan.crest, dir: g.plan.dir, over: false, lean: 0, course: 0, lip: NaN, lipX: 0, tall: 4, tube: 0, towing: true, ski: { on: 1, out: false, x, y, z, h } }, A); assert.equal(c.shown, 'tow');
    const E = o.eye, F = o.target.map((v, j) => v - E[j]), l = Math.hypot(...F), hz = Math.hypot(F[0], F[2]), k = Math.tan(o.fov * Math.PI / 360), D = m.map((v, j) => v - E[j]), q = (F[0] * D[0] + F[1] * D[1] + F[2] * D[2]) / l, px = (F[0] * D[2] - F[2] * D[0]) / hz / q / k / A, size = 1.7 / q / k / 2; n++;
    if (ye !== null) fast = Math.max(fast, Math.abs(E[1] - ye) / d); ye = E[1]; if (n < 20) continue;
    assert.ok(size > 0.13, `he is ${size.toFixed(2)} of the height`); assert.ok(px > -0.45 && px < 0.1, `he stands at ${px.toFixed(2)}`); assert.ok(E[0] > m[0], 'seen from the sea'); assert.ok(Math.hypot(E[0] - x, E[1] - y - 1.2, E[2] - z) > 1.2, 'in the driver\'s face');
  }
  assert.ok(n > 50, `behind the ski for ${n} pictures only`); assert.ok(fast < 12, `the eye goes up or down at ${fast.toFixed(0)} m/s`);
});
