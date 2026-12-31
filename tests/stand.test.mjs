// The view from the side on an upright phone (STAND in src/play/camera.js): he, the breaking part and the size of the wave in one narrow picture.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'fs'; import { gunzipSync } from 'zlib';
import { atlas, field } from './helpers.mjs'; import { needAtlas } from '../src/atlas.js'; import { Game } from '../src/play/game.js'; import { Lip } from '../src/play/lip.js'; import { PlayCamera } from '../src/play/camera.js'; import { windFor } from '../src/wind.js'; import { Controls } from '../src/input/controls.js'; import { PEAK } from '../src/play/spots.js';
const A = 390 / 844, OFF = { on: false, x: 0, y: 0 };
// Where a point lands in the picture, -1 to 1 both ways.
const screen = c => { const e = c.eye, F = c.target.map((v, i) => v - e[i]), l = Math.hypot(...F), r = Math.hypot(F[0], F[2]), h = Math.tan(c.fov * Math.PI / 360); return (x, y, z) => { x -= e[0]; y -= e[1]; z -= e[2]; const far = (x * F[0] + y * F[1] + z * F[2]) / l; return { x: (z * F[0] - x * F[2]) / r / far / h / A, y: (r * y - F[1] * (x * F[0] + z * F[2]) / r) / l / far / h, in: far > 0 }; }; };
const inside = p => p.in && Math.abs(p.x) < 0.98 && Math.abs(p.y) < 0.98;
// steer: his thumb, -1 to 1, + to the right, through the real controls, from the ride and how far behind him it breaks. see: called for every sixth picture while he stands.
function ride(key, start, steer, rides, see) {
  const f = field(key), g = new Game({ field: f, air: windFor(f) }); g.set({ kind: 'surf', start, stance: 1, board: null, aid: 'ride' });
  for (let i = 0; i < rides; i++) { g.ready(); const L = new Lip(f), C = new PlayCamera(f); C.name = 'side'; L.start(g.plan); g.start(); const q = g.plan, T = new Controls({ scheme: 'one', assist: 'ride', kind: 'surf', real: true }); let x = 0; const input = { intent: T.intent, update: (dt, c) => T.step(dt, [x ? { on: true, x, y: 0 } : OFF, OFF], { ...c, kind: 'surf', wave: { dir: q.dir, speed: q.crest, open: q.dir } }) };
    for (let n = 0; g.t < q.release + 20 && g.state === 'ride'; n++) { x = g.mode === 'stand' ? steer(g, L) : 0; const d = g.advance(1 / 60, input), t = g.shown, b = g.pose.board.p; L.update(d, t, b);
      const c = C.update(d, t, { pose: g.pose, vel: g.vel, crest: g.plan.crest, dir: g.plan.dir, over: false, lean: 0, course: 0, lip: L.behind, lipX: L.c - b[0] || 0, tall: L.tall, peak: L.peak, tube: 0 }, A); if (g.mode === 'stand' && n % 6 === 0) see({ c, L, b, q: g.pose.board.q, m: g.pose.rider.com, dir: g.plan.dir, at: screen(c), C, t }); } }
}
const lipOf = o => o.at(o.L.c + 0.2 * o.L.tall, o.b[1] + 0.7 * o.L.peak.y, o.b[2] - o.dir * o.L.behind), him = o => inside(o.at(o.m[0], o.m[1] + 0.75, o.m[2])) && inside(o.at(...o.b));
test('Steamer Lane: he, the face and the white water close behind him', async () => {
  atlas.get ||= async f => { const b = gunzipSync(readFileSync(new URL('../data/' + f, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }; await needAtlas(atlas, 'steamer');
  let n = 0, lip = 0; ride('steamer', 'tow', (g, L) => L.behind === L.behind ? Math.max(-0.6, Math.min(0.6, -0.5 * g.plan.dir * (L.behind / 2 - 1.2))) : 0, 4, o => { assert.ok(him(o) || Math.hypot(...o.b.map((v, i) => v - o.m[i])) > 1.6 /* the board has shot away from under him: he is falling */, 'he is out of the picture'); if (!o.L.peak || !(o.L.behind > -1.5 && o.L.behind < 4)) return; n++; lip += inside(lipOf(o)); });
  assert.ok(n > 7, `only ${n} pictures with the lip close by`); assert.ok(lip > 0.85 * n, `the breaking part is in ${lip} of ${n} pictures`);
});
test('Nazare: a long lens brings up the wave that breaks far behind him', () => {
  delete PEAK.nazare; /* a ride with the break more than 40 m behind him: from the peak he hardly has one, from the start of before he has */ let n = 0, far = 0, high = 0; ride('nazare', 'tow', () => 0, 2, o => { assert.ok(him(o), 'he is out of the picture'); if (!o.L.peak || o.L.peak.y < 3 || !(o.L.behind > 40)) return; n++; const e = o.c.eye; far += Math.hypot(e[0] - o.b[0], e[2] - o.b[2]); const z = o.b[2] - o.dir * o.L.behind, y = o.b[1] + o.L.peak.y; high += (o.at(o.L.c, y, z).y - o.at(o.L.c + 0.8 * o.L.tall, y - o.L.tall, z).y) / 2; });
  assert.ok(n > 20, `only ${n} pictures with the lip far behind`); assert.ok(far > 18 * n, `the eye is ${(far / n).toFixed(0)} m off`); assert.ok(high > 0.2 * n, `the breaking part takes ${(100 * high / n).toFixed(0)}% of the height of the picture`);
});
test('Teahupoo: he keeps his whole board, and the lip stays in the picture, also as he climbs to the top', () => {
  for (const climb of [0, 0.6]) { let n = 0, lip = 0, near = 0; ride('teahupoo', 'tow', g => g.t - g.plan.release > 2 ? climb * g.plan.dir : 0, 2, o => { assert.ok(him(o), 'he is out of the picture'); if (!o.L.peak || !(o.L.behind > 0 && o.L.behind < 30)) return; n++; lip += inside(lipOf(o)); const q = o.q, r = 1.2; near += inside(o.at(o.b[0] + r * (1 - 2 * (q[1] ** 2 + q[2] ** 2)), o.b[1] + r * 2 * (q[0] * q[1] + q[3] * q[2]), o.b[2] + r * 2 * (q[0] * q[2] - q[3] * q[1]))); });
  assert.ok(n > 10, `only ${n} pictures`); assert.ok(lip > 0.8 * n, `the lip is in ${lip} of ${n} pictures`); assert.ok(near > 0.9 * n, `the nose is in ${near} of ${n}`); }
});
