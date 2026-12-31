// While a menu is open time runs slowly, and it changes smoothly. src/play/slowmenu.js
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createFlow, READ, DOWN, UP } from '../../src/play/slowmenu.js';
const run = (f, goal, fps, secs) => { const L = []; for (let i = 0; i < Math.round(secs * fps); i++) L.push(f.go(goal, 1 / fps)); return L; };
for (const fps of [30, 60, 120]) test(`${fps} pictures a second: down in ${DOWN} s, back in ${UP} s, never by a jump`, () => {
  const f = createFlow(), down = run(f, READ, fps, 0.4), up = run(f, 1, fps, 0.7), first = (L, p) => (L.findIndex(p) + 1) / fps;
  assert.equal(down.at(-1), READ); assert.equal(up.at(-1), 1); assert.ok(Math.abs(first(down, v => v === READ) - DOWN) <= 1.01 / fps); assert.ok(Math.abs(first(up, v => v === 1) - UP) <= 1.01 / fps);
  for (const [L, way] of [[[1, ...down], -1], [[READ, ...up], 1]]) for (let i = 1; i < L.length; i++) { assert.ok((L[i] - L[i - 1]) * way >= 0, 'it only goes one way'); assert.ok(Math.abs(Math.log(L[i] / L[i - 1])) < 1.6 * Math.log(10) / (DOWN * fps), `a jump from ${L[i - 1]} to ${L[i]}`); } });
test('closed again while time still slows down: it turns round from where it is', () => { const f = createFlow(); run(f, READ, 60, 0.1); const p = f.pace; assert.ok(p < 0.9 && p > READ); const q = f.go(1, 1 / 60); assert.ok(q >= p && q < p * 1.1, `${p} ${q}`); assert.equal(run(f, 1, 60, 0.6).at(-1), 1); });
test('a new ride has its pace at once, and nothing going on changes nothing', () => { const f = createFlow(); f.jump(0.25); assert.equal(f.go(0.25, 1 / 60), 0.25); assert.equal(f.go(0.25, 0), 0.25); });
