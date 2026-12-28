// What the player sees of the wave from the moment he lets go: the crest beside him or the breaking part, himself, and the water ahead of him.
import test from 'node:test'; import assert from 'node:assert/strict';
import { field, airOf, KEYS } from './helpers.mjs'; import { Game } from '../../src/play/game.js'; import { gearOf } from '../../src/play/parts.js'; import { Lip } from '../../src/play/lip.js'; import { PlayCamera } from '../../src/play/camera.js'; import { Scout } from '../../src/play/spots.js';
const SHAPES = { portrait: 390 / 844, landscape: 844 / 390 }, STARTS = 5, LONG = 4, HANDS = { roll: 0, fore: 0, crouch: 0.4, twist: 0, look: null, sheet: 0, action: 0, assist: { G: 1, B: 1, H: 1, S: 0.6 } };
// Where a point is in the picture: x and y from -1 to 1, and whether it is in it.
function eyeOf(c, aspect) {
  const e = c.eye, f = c.target.map((v, i) => v - e[i]), l = Math.hypot(...f), r = Math.hypot(f[0], f[2]), F = f.map(v => v / l), R = [-f[2] / r, 0, f[0] / r], U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]], h = Math.tan(c.fov * Math.PI / 360), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return p => { const d = p.map((v, i) => v - e[i]), z = dot(d, F), x = dot(d, R) / z / h / aspect, y = dot(d, U) / z / h; return { x, y, in: z > 0.2 && Math.abs(x) < 0.98 && Math.abs(y) < 0.98 }; };
}
const clear = (f, e, p, t, w = {}) => { for (let q = 0.03; q < 0.97; q += 0.03) if (!f.water(e[0] + (p[0] - e[0]) * q, e[1] + (p[1] - e[1]) * q, e[2] + (p[2] - e[2]) * q, t, w).air) return false; return true; };
for (const key of KEYS) test('from letting go he sees the wave he is on: ' + key, () => {
  const f = field(key), g = new Game({ field: f, air: airOf(f) }), S = new Scout(f), H = S.size, seen = {}; for (const s in SHAPES) seen[s] = { n: 0, wave: 0, man: 0, ahead: 0, sky: 0 };
  for (const [kind, start] of [['surf', 'tow'], ['surf', 'prone'], ['surffoil', 'tow']]) { g.set({ kind, start, stance: 1, gear: gearOf(kind, start, { big: f.def.scale * f.s.size, wind: 9, help: 1 }) });
    for (let i = 0; i < STARTS; i++) { g.ready(); const L = new Lip(f), D = g.plan.dir, cams = Object.keys(SHAPES).map(() => new PlayCamera(f)); L.start(g.plan); g.start();
      for (let n = 0; n < 60 * 14 && g.state === 'ride' && !(g.begun && g.t - g.since > LONG); n++) { const d = g.advance(1 / 60, { update: () => HANDS }), t = g.shown, b = g.pose.board.p, m = g.pose.rider.com; L.update(d, t, b); const s = { pose: g.pose, vel: g.vel, crest: g.plan.crest, dir: D, over: false, lean: 0, course: 0, lip: L.behind, tall: L.tall, peak: L.peak, tube: 0 }, look = g.begun && n % 6 === 0;
        const line = look && [-0.2, 0, 0.2, 0.4, 0.6, 0.8, 1].map(q => { const z = b[2] + D * q * H, x = S.crest(b[0] - 0.4 * H, z, t, 1.2 * H, 0.06 * H); return [x, S.high, z]; }), edge = look && L.on && [L.c, S.height(L.c, L.z, t), L.z];
        Object.values(SHAPES).forEach((aspect, j) => { const c = cams[j].update(d, t, s, aspect); if (!look) return; const see = eyeOf(c, aspect), v = Object.values(seen)[j], foot = see(b); v.n++; v.man += see(m).in && clear(f, c.eye, m, t); v.ahead += see([b[0], b[1], b[2] + 5 * D]).in; v.wave += line.some(p => see(p).in) || !!edge && see(edge).in; v.sky += line.some(p => see(p).in && p[1] > c.eye[1] && see(p).y > foot.y); }); } } }
  for (const s in seen) { const v = seen[s], p = k => Math.round(100 * v[k] / v.n); console.log(`    ${key} ${s}: wave ${p('wave')} %, he ${p('man')} %, 5 m ahead ${p('ahead')} %, crest above the eye and his feet ${p('sky')} %`); }
  for (const s in seen) { const v = seen[s]; assert.ok(v.n > 100); for (const k of ['wave', 'man', 'ahead']) assert.ok(v[k] >= 0.9 * v.n, `${s} ${k} ${v[k]} of ${v.n}`); }
});
