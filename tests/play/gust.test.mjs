// Where the first ride with the wing begins: in the wind, not in the lull before it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Game } from '../../src/play/game.js';
const start = speed => { const P = { open: true, t: 46, release: 46, start: { x: 0, y: 0, z: 0 } }, air = (x, y, z, t, o) => { o[0] = 0; o[1] = 0; o[2] = speed(t); return o; }; Game.prototype.gust.call({ air, scout: { height: (x, z, t) => t / 100 } }, P); return P; };
test('wing: of the next minute he takes the moment with the most wind in the 30 s after it', () => {
  const P = start(t => t > 80 && t < 116 ? 9 : 6); assert.ok(P.t >= 80 && P.t <= 86, `${P.t}`); assert.equal(P.release, P.t); assert.equal(P.start.y, P.t / 100); });
test('wing: with a steady wind he goes at once, and never waits longer than a minute', () => { assert.equal(start(() => 7).t, 46); const P = start(t => t / 10); assert.equal(P.t, 106); });
