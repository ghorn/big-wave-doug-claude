// Close under the surface in water full of air the surface is not drawn (src/engine.js), because the picture shows only a cloud there (FULL in src/under.js). The two must agree, or it is missing where it should be seen.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as U from '../src/under.js';
test('the surface is left out only where the cloud covers all of it', () => {
  const m = U.CEIL_FS.match(/#define FULL \(smoothstep\(([\d.]+),([\d.]+),uAir\)\*\(1\.-smoothstep\(([\d.]+),([\d.]+),uSea\.y\)\)\)/); assert.ok(m); const [a, b, c, d] = m.slice(1).map(Number), ss = (p, q, x) => { x = Math.min(1, Math.max(0, (x - p) / (q - p))); return x * x * (3 - 2 * x); };
  for (let w = 0; w <= 1.001; w += 0.05) for (let y = 0; y < 6; y += 0.1) { const full = ss(a, b, w) * (1 - ss(c, d, y)); if (U.lost(w, y)) assert.ok(full > 0.999); } assert.ok(U.lost(0.8, 0.3)); assert.ok(!U.lost(0, 0.3)); assert.ok(!U.lost(0.8, 5)); // clear water, and further down: the surface as ever
});
