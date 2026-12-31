// The air in the tube: what the wave shuts in must come out. Volumes are measured on the drawn surface (layers()), not read back from the table the spit uses.
import test from 'node:test'; import assert from 'node:assert/strict'; import { field, KEYS } from './helpers.mjs'; import { breath, slice, mist, jet, along, SPIT, BLAST, SHOW } from '../src/spit.js'; import { windFor } from '../src/wind.js'; import { settleMist } from '../src/spit.glsl.js';
const big = (F, n = 8) => { let b = null; for (let i = 1; i <= n; i++) { const w = F.wave(i); if (w.limit > 2 && (!b || w.L > b.L)) b = w; } return b; };
// Area of the air under the lip at one place, from the surface itself.
function gap(F, w, z, t) { const o = F.crestX(w, z, t, {}), L = w.L, dx = 0.02 * L; let a = 0; const x0 = o.crest ?? o; for (let x = x0 - 0.7 * L; x < x0 + 1.8 * L; x += dx) { const l = F.layers(x, z, t); for (let i = 1; i < l.length; i++) if (!l[i - 1].up && l[i].up) a += (l[i - 1].y - l[i].y) * dx; } return a; }
const calm = { wind: 0, rough: 0, shelves: 0 };
for (const k of KEYS.slice(0, 3)) test(`${k}: the tube's area agrees with the drawn surface, and air is neither made nor lost`, () => {
  const F = field(k, calm), w = big(F), b = breath(F, w), o = {}; let n = 0, far = 0, all = 0; // areas
  const c = { }; F.crestX(w, w.zp, w.T, c);
  for (let i = 0; i < 40; i++) { const z = w.zp + (i % 8 - 3.5) * 0.08 * w.reach, t = w.T + (0.8 + 0.35 * Math.floor(i / 8)) * w.tu + 1.2; const s = slice(F, w, z, t, o), e = o.te - o.lands; if (e < -0.05 || e > 0.9) continue; const a = gap(F, w, z, t); n++; all += a; far += Math.abs(a - s.area); }
  assert.ok(n > 3, `${n} slices`); assert.ok(far < 0.15 * all, `${k}: areas differ by ${(100 * far / all).toFixed(1)}%`);
  // A stretch between two places that stays shut: volume on the drawn surface, before and after, against the air that crossed its two ends and leaked.
  let best = null; for (let q = 5; q < 120; q++) for (const r of b.step(q).runs) if (r.z1 - r.z0 > 1.2 * w.L && r.lost > 0 && (!best || r.lost > best.r.lost)) best = { q, r }; assert.ok(best, 'a shut stretch');
  const { q, r } = best, i0 = Math.ceil((r.z0 - b.z0) / b.dz) + 2, i1 = Math.floor((r.z1 - b.z0) / b.dz) - 2, vol = t => { let v = 0; for (let i = i0; i <= i1; i++) v += gap(F, w, b.z(i), t) * b.dz; return v; }, t0 = w.T + q * b.dt, S = b.step(q), A = i => slice(F, w, b.z(i), t0 + 0.5 * b.dt, {}).area;
  const lost = (vol(t0) - vol(t0 + b.dt)) / b.dt, out = 0.5 * (S.v[i1] * A(i1) + S.v[i1 + 1] * A(i1 + 1)) - 0.5 * (S.v[i0] * A(i0) + S.v[i0 - 1] * A(i0 - 1)), leak = r.leak * (i1 - i0 + 1) * b.dz / (r.z1 - r.z0);
  console.log(`# ${k}: ${lost.toFixed(0)} m3/s lost, ${out.toFixed(0)} out of the ends, ${leak.toFixed(0)} through the foam`); assert.ok(Math.abs(lost - out - leak) < 0.12 * r.lost + 0.05 * Math.abs(lost), `lost ${lost.toFixed(0)}, out ${out.toFixed(0)}, leak ${leak.toFixed(0)}`);
  for (let q = 0; q < 200; q++) for (const r of b.step(q).runs) { assert.ok(Math.abs(r.lost - r.v * r.open - r.leak) < 1e-6 * (1 + Math.abs(r.lost))); if (r.lost > 0) assert.ok(r.leak >= -1e-9 && r.v <= SPIT.TOP, `leak ${r.leak} v ${r.v}`); }
});
// How hard a wave blows: strongest speed of the air past its own opening, and the time of the first.
const blow = (F, w) => { const b = breath(F, w); let v = 0, t = 0, air = 0, land = 1e9; for (let k = 0; k < 260; k++) if (b.moment(k).te.some(q => q > 0)) { land = k * b.dt; break; } for (let k = 0; k < 260; k++) for (const e of b.step(k).ends) { const r = e.v - e.run; if (r > 1 && e.of.pace > 0.3) { air += r * e.area * b.dt; t ||= k * b.dt; v = Math.max(v, r); } } return { v, t, land, air: air / w.L ** 3 }; };
test('hollow breaks spit hard, Nazare hardly at all; never before the lip has landed', () => {
  const S = {}; for (const k of KEYS) { const F = field(k), B = []; for (let i = 1; i <= 12; i++) { const w = F.wave(i); if (w.limit > 2) { const b = blow(F, w); B.push(b.air); if (b.t) assert.ok(b.t >= b.land, `${k} ${i} blows at ${b.t.toFixed(1)} s, first landing ${b.land.toFixed(1)} s`); /* the first landing anywhere: a section may break before the peak does */ } } S[k] = B.reduce((a, b) => a + b, 0) / B.length; }
  console.log('# air blown past the opening, L^3 per wave:', JSON.stringify(Object.fromEntries(Object.entries(S).map(([k, v]) => [k, +v.toFixed(3)])))); assert.ok(S.teahupoo > 0.1 && S.pipeline > 0.1 && S.mavericks < Math.max(S.teahupoo, S.pipeline)); assert.ok(S.nazare < 0.12 * Math.min(S.teahupoo, S.pipeline), `nazare ${S.nazare}`);
});
test('the same moment gives the same mist, whatever was asked before', () => {
  const F = field('pipeline'), G = field('pipeline'), w = F.wave(2), t = w.T + 11; for (let q = 0; q < 200; q++) mist(G, w.T + 14 - q * 0.03); const a = mist(F, t), b = mist(G, t); assert.ok(a.length > 5); assert.equal(a.length, b.length); const { hypot, max } = Math; let far = 0; a.forEach((p, i) => { far = max(far, hypot(p.x - b[i].x, p.y - b[i].y, p.z - b[i].z)); }); assert.ok(far < 1e-9);
  for (let q = 0; q < 300; q++) for (const p of mist(F, w.T + q * 0.05)) for (const c of ['x', 'y', 'z', 'r', 'vx', 'vy', 'vz', 'k']) assert.ok(Number.isFinite(p[c]) && Math.abs(p.vz) <= SPIT.TOP + 12, `${c} ${p[c]}`);
});
test('the wind in the tube and in front of it is the same air', () => {
  const F = field('pipeline', { wind: 0 }), wind = windFor(F, { gust: 0 }), v = [0, 0, 0]; let n = 0, hit = 0, top = 0;
  for (let i = 1; i <= 6; i++) { const w = F.wave(i); if (w.limit < 2) continue; const b = breath(F, w); for (let k = 5; k < 200; k += 2) for (const e of b.step(k).ends) { if (e.v - e.run < 12 || e.of.pace < 0.7) continue; const t = w.T + (k + 0.5) * b.dt, z = e.z - e.side * 0.1 * w.L, o = slice(F, w, z, t, {}, true); if (o.area < 0.05 * w.L ** 2) continue; wind(o.hx, o.hy + 0.1 * o.hh, z, t, v); const q = along(F, w, z, t); n++; if (Math.abs(v[2] - q[0]) < 0.35 * Math.abs(q[0])) hit++; let f = 0; for (let d = 2; d < 14; d += 2) { wind(o.hx + 1, o.hy + 0.5, e.z + e.side * d, t + 0.35, v); f = Math.max(f, e.side * v[2]); } top = Math.max(top, f); } }
  console.log(`# ${n} moments of blowing, ${hit} agree in the tube, fastest in front ${top.toFixed(0)} m/s`); assert.ok(n > 3 && hit >= 0.7 * n && top > 10, `${n} ${hit} ${top}`); assert.equal(jet(F, 0, 60, 0, 5, [1, 2, 3])[1], 2);
});
test('the balls carry their air into the wind: in the middle of a thick one in front of the opening the wind goes its way', () => {
  const F = field('pipeline', { wind: 0 }), wind = windFor(F, { gust: 0 }); let n = 0, got = 0, own = 0;
  for (let i = 1; i <= 6; i++) { const w = F.wave(i), b = breath(F, w); for (let k = 5; k < 160; k += 5) { const t = w.T + k * b.dt; for (const p of mist(F, t)) { if (p.w !== w || p.k < 0.3 || Math.abs(p.vz) < 6 || p.lip > 0 || p.y - F.contact(p.x, 99, p.z, t).surface.y < 0.15 * w.L) continue; n++; own += Math.abs(p.vz); got += wind(p.x, p.y, p.z, t)[2] * Math.sign(p.vz); } } }
  console.log(`# ${n} balls, their own speed along the wave ${(own / n).toFixed(1)} m/s, the wind's in them ${(got / n).toFixed(1)}`); assert.ok(n > 20 && got > 0.3 * own, `${n} ${got / own}`);
});
test('mist is drawn in the air: every ball of the stream that shows has its centre over the water, a young blast only its foot in it, and placing it does not move the wind', () => {
  const s = [0, 0], b = [0, 0, 0], R = [-0.9, -0.45, 0, 0.45, 0.9]; for (const k of KEYS.slice(0, 3)) { const F = field(k); for (let i = 1; i <= 5; i++) { const w = F.wave(i); for (let t = w.T + 2; t < w.T + 16; t += 0.7) { const met = new Set(); for (const p of mist(F, t)) {
    const at = [p.x, p.y, p.z, p.r]; settleMist(F, p, t); assert.deepEqual([p.x, p.y, p.z, p.r], at); if (p.k * p.free < 0.15) continue; const under = (x, y, z) => { const c = F.contact(x, y, z, t, 0.1); return c.inside ? 0 : c.surface.y - y; };
    if (p.blast < 0) { s[0]++; if (under(p.X, p.Y, p.z) > 0.35 * p.r) s[1]++; continue; } const id = p.w.i + ',' + p.blast; if (p.age > 0.6 || met.has(id)) continue; met.add(id); // later on the next section rolls over it, and hides it
    const X = p.X + p.bx, Y = p.Y + p.by, Z = p.z + p.bz; let n = 0, m = 0; for (const u of R) for (const v of R) for (const h of R) if (u * u + v * v + h * h <= 1) { n++; if (under(X + p.lean * h * p.long + u * p.wide, Y + v * p.high, Z + h * p.long) > 0) m++; } b[0]++; b[1] += m / n; if (under(X, Y, Z) > 0) b[2]++; } } } }
  console.log(`# ${s[0]} balls of the stream, ${s[1]} with the centre under water; ${b[0]} young blasts, ${(100 * b[1] / b[0]).toFixed(0)} % of their room under water, ${b[2]} with the middle under`); assert.ok(s[0] > 300 && s[1] < 0.03 * s[0], `${s}`); assert.ok(b[0] > 50 && b[1] < 0.25 * b[0] && b[2] < 0.15 * b[0], `${b}`);
});
test('no tube is cut off by the grid, and no ball of mist jumps from one frame to the next', () => {
  for (const k of KEYS) { const F = field(k); for (let i = 1; i <= 8; i++) { const w = F.wave(i), b = breath(F, w); for (let q = 0; q < 200; q += 2) { const M = b.moment(q); for (const j of [0, b.n - 1]) assert.ok(!(M.te[j] > 0 && M.a[j] > SPIT.MIN * w.L ** 2), `${k} ${i}: a hole of ${M.a[j].toFixed(1)} m2 at the end of the grid`); } } }
  const s = [0, 0, 0]; for (const k of KEYS.slice(0, 2)) { const F = field(k), w = F.wave(4); let last = new Map(); for (let t = w.T + 3; t < w.T + 14; t += 1 / 60) { const now = new Map(); for (const p of mist(F, t)) { settleMist(F, p, t); now.set(p.seed + ',' + p.w.i, [p.X, p.Y, p.z, p.k * p.free]); } for (const [id, p] of now) { const o = last.get(id); if (!o) { if (p[3] > 0.25) s[1]++; continue; } s[0]++; if (Math.abs(p[3] - o[3]) > 0.3) s[1]++; if (Math.min(p[3], o[3]) * Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) * 60 > 60) s[2]++; } for (const [id, o] of last) if (!now.has(id) && o[3] > 0.25) s[1]++; last = now; } }
  console.log(`# ${s[0]} steps of 1/60 s, ${s[1]} with a sudden change of strength, ${s[2]} with a sudden move`); assert.ok(s[0] > 5000 && s[1] + s[2] < 0.001 * s[0], `${s}`);
});
for (const [name, B, OUT, LOW, HIGH] of [['felt', BLAST, 0.7, 1.1, 1.8], ['seen', SHOW, 0.85, 1.2, 2]]) test(name + ': a strong push leaves as one blast: it fills the mouth, then its front runs 1.6 to 3.2 wave heights ahead of the mouth, which moves on itself, within .75 s, its foot in the water and its top just over the crest', () => {
  const P = {}, F = field('pipeline'); let n = 0, seen = 0, other = 0; for (let i = 1; i <= 6; i++) { const w = F.wave(i), b = breath(F, w), last = {}; for (let k = 0; k < 140; k++) for (const { e, big, go } of b.blasts(k, B)) {
    assert.ok(big > 0 && big <= 1 && e.v > e.run); const t0 = k * b.dt; for (const q of last[e.side] || []) assert.ok(t0 - q[0] > B.APART - b.dt || Math.abs(e.z - q[1]) > w.L, 'two blasts at once'); (last[e.side] ||= []).push([t0, e.z]); if (e.side === w.dir) seen += big * e.area; else other += big * e.area;
    const at = w.T + (k + 0.5) * b.dt, z = e.z + e.side * w.L * 0.5, j = F.joints(w, z, at); let H = 0; for (let c = 0; c < 200; c += 4) { F.point(w, j, c, z, at, P); H = Math.max(H, P.y); } if (big < 0.7 || H < 0.33 * w.L) continue; // the shoulder it blows onto is still a wave
    const body = a => { const p = mist(F, at + a).find(p => p.w === w && p.whole === (B === SHOW) && p.blast === k * 2 + (e.side > 0)); return [((p.z + p.bz - e.z) * e.side + Math.abs(p.long)) / H, (p.y + p.by + p.high) / H, (p.y + p.by - p.high) / H]; }, [early, low] = body(0.1), [far, top, foot] = body(0.75), ahead = far - go * 0.8 * (1 - Math.exp(-0.75 / 0.8)) / H; // the room all its balls show, not the balls
    n++; assert.ok(early < OUT && low < 1 && ahead > 1.6 && ahead < 3.2 && top > LOW && top < HIGH && foot < -0.2 && foot > -0.5, `wave ${i} at ${t0.toFixed(1)} s: ${early} ${low} ${ahead} ${top} ${foot}`); } }
  console.log(`# ${name}: ${n} blasts; toward the main ride ${seen.toFixed(0)}, the other way ${other.toFixed(0)}`); assert.ok(n >= 6, `${n}`); if (B === BLAST) assert.ok(seen > 0.8 * other, 'the main ride blows about as hard as the other way'); }); // at Pipeline the two sides of a peak are near equals (back: 0.9), and since the wave breaks 40 m further out no sand flattens the other one

test('what the picture is told of a ball holds: under a lip by 0 to 1, a blast has a whole and sound shape, the stream has none', () => {
  let n = 0, blasts = 0; for (const key of ['pipeline', 'teahupoo', 'mavericks', 'nazare']) { const F = field(key); for (const i of [1, 2, 4]) { const w = F.wave(i); for (let s = 0; s < 14; s += 0.7) for (const p of mist(F, w.T + s)) {
    const say = `${key} wave ${i} at ${s}: ${JSON.stringify([p.lip, p.room, p.blast, p.long, p.wide, p.high, p.lean])}`; n++; for (const c of ['lip', 'room', 'inside', 'age']) assert.ok(p[c] >= 0 && p[c] <= 1, `${c} ${say}`); assert.ok(p.r > 0, say);
    if (p.blast < 0) { assert.ok(p.long === undefined, say); continue; } blasts++; assert.ok(p.wide > 0 && p.high > 0 && Math.abs(p.long) > 0 && Math.abs(p.lean) <= 0.7, say); assert.equal(p.long > 0, p.blast % 2 === 1, 'its front points out of the tube');
    assert.ok(Math.hypot((p.bx - p.lean * p.bz) / p.wide, p.by / p.high, p.bz / p.long) < 1, `the ball lies inside the shape it shows: ${say}`); } } }
  assert.ok(n > 200 && blasts > 100, `${n} balls, ${blasts} of blasts`);
});
test('a soft point does not blow: no blast at Steamer Lane or Rincon, whose lips fall in pieces', () => {
  for (const k of ['steamer', 'rincon']) { const F = field(k); let n = 0, top = 0; for (let i = 1; i <= 12; i++) { const w = F.wave(i); if (w.limit <= 2) continue; const b = breath(F, w); for (let q = 0; q < 260; q++) n += b.blasts(q, SHOW).length; top = Math.max(top, blow(F, w).v); } assert.equal(n, 0, `${k}: ${n} blasts`); assert.ok(top < 6, `${k}: ${top} m/s`); }
});
test('the Wedge blows, but not as hard as Pipeline: its lip is torn by sand and air', () => {
  const top = k => { const F = field(k); let v = 0; for (let i = 1; i <= 12; i++) { const w = F.wave(i); if (w.limit > 2) v = Math.max(v, blow(F, w).v); } return v; }, a = top('wedge'), b = top('pipeline'); assert.ok(a > 8 && a < 0.7 * b, `${a} ${b} m/s`);
});
