// Small splashes as films (src/bursts.js): the pictures are the same everywhere, clear at their border, thin out with age; and what is between two pictures is where free fall puts it.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { bakeBursts, burstAt, stageTime, SHAPES, STAGES, SIZE, FLOW, FOOT, G } from '../src/bursts.js';
import { readFileSync } from 'fs'; import { CARD_VS, CARD_FS, SLOTS, APART } from '../src/burstcards.js';
const all = () => { const g = bakeBursts(); let r, n = 0; do { r = g.next(); n++; } while (!r.done); return [r.value, n]; }, [px, steps] = all(), at = (k, i, x, y) => px[((k * STAGES + i) * SIZE * SIZE + y * SIZE + x) * 4], share = (k, i) => { let n = 0; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) n += at(k, i, x, y) > 127; return n / SIZE / SIZE; };
test('made in many short steps, and the same every time', () => { assert.ok(steps > 5 * SHAPES.length * STAGES); assert.equal(px.length, SHAPES.length * STAGES * SIZE * SIZE * 4); const [again] = all(); assert.ok(Buffer.from(px.buffer).equals(Buffer.from(again.buffer))); });
test('no picture touches the border of its card', () => { for (let k = 0; k < SHAPES.length; k++) for (let i = 0; i < STAGES; i++) for (let j = 0; j < SIZE; j++) for (const v of [at(k, i, j, SIZE - 1), at(k, i, 0, j), at(k, i, SIZE - 1, j)]) assert.ok(v < 127, `${k} ${i} ${j}`); });
test('water there at the start, and little of it left at the end', () => { for (let k = 0; k < SHAPES.length; k++) { const a = share(k, 0), z = share(k, STAGES - 1); assert.ok(a > 0.03 && a < 0.5, `${SHAPES[k]} ${a}`); assert.ok(z < 0.6 * a, `${SHAPES[k]} ${a} ${z}`); } });
test('a drop between two pictures is where free fall puts it', () => {
  for (const kind of ['fan', 'sheet']) { const f = FLOW[kind], v = 1.1, side = 0.2, where = t => [0.5 + (f.radial ? side * t : side * (1 + f.wide * t)) + f.lean * v * t, FOOT + v * t - G * t * t / 2]; const t = 0.5, [x, y] = where(t); for (let i = 0; i < STAGES; i++) { const s = stageTime(i), p = burstAt(kind, x, y, t, s), q = where(s); assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9, `${kind} ${i} ${p} ${q}`); } }
});
test('on the wave: two reads, two more only for the fine drops round it, two triangles each, and all of it from the wave\'s clock and a place on the reef', () => {
  assert.equal((CARD_FS.match(/texture\(uBurst/g) || []).length, 2); assert.equal((CARD_FS.match(/textureLod\(uBurst/g) || []).length, 2); assert.doesNotMatch(CARD_FS, /dFdx|dFdy|fwidth/); assert.match(CARD_VS, /uClock/); assert.match(CARD_VS, /cell=int\(floor\(uAlong\.x/); assert.ok(SLOTS * APART > 40 && SLOTS <= 200);
  assert.doesNotMatch(readFileSync(new URL('../src/burstcards.js', import.meta.url), 'utf8'), /Math\.random|Date\.now/);
});
test('films at the hollow breaks: launched exactly as the crowd launches its heads, each in place of one', async () => {
  const { FILM_VS, SHARE, FILMED } = await import('../src/films.js'), { CROWD_VS } = await import('../src/crowd.js'); assert.deepEqual([...FILMED].sort(), ['pipeline']);
  for (const same of ['vec4 g=vec4(h11(s+7.7),h11(s+9.1),h11(s+11.9),h11(s+13.3));', 'float P=.80+.25*g.w,n=floor(j.tau/P+g.x),te=(n-g.x)*P,end=te+P;', 'p=lip?p0:p0+vt*age+(v0-vt)*e;']) { assert.ok(CROWD_VS.includes(same)); assert.ok(FILM_VS.includes(same)); } // the same clock, places and speeds
  assert.ok(CROWD_VS.includes('if(jet&&te<v.z+.55&&h11(s+23.)<uFilm)return;')); assert.ok(FILM_VS.includes(`h11(s+23.)>=${SHARE})return;`)); assert.ok(FILM_VS.includes('if(!jet||te>=v.z+.55)return;')); assert.doesNotMatch(FILM_VS, /uFilm\)/);
});
