// The white water's own mesh: it only draws, it is off unless asked for, and its shader stays short.
import { test } from 'node:test'; import assert from 'node:assert'; import { readFileSync, readdirSync } from 'fs'; import { showOf, WHITE_VS, WHITE_FS, BASE_FS, DROP_VS, DROP_FS } from '../src/whiteskin.js';
const count = (s, re) => (s.match(re) || []).length;
test('few reads, no blending and nothing thrown away', () => { assert.ok(count(WHITE_FS, /texture\(uChurn/g) <= 3); assert.doesNotMatch(WHITE_FS, /discard|dFdx|dFdy|fwidth/); assert.ok(WHITE_VS.includes('texelFetch')); });
test('the table is made by the water\'s own corner shader', () => { assert.match(BASE_FS, /void main\(\)\{aG=/); assert.doesNotMatch(BASE_FS, /gl_Position|\bin vec2 aG/); });
test('nothing but the engine and the splashes that stand on it know it', () => { const at = new URL('../src/', import.meta.url), who = readdirSync(at).filter(f => f.endsWith('.js') && f !== 'whiteskin.js' && /from '\.\/whiteskin\.js'/.test(readFileSync(new URL(f, at), 'utf8'))); assert.deepEqual(who.sort(), ['burstcards.js', 'engine.js']); });
test('a drop costs no read in the picture and flies by the clock alone', () => { assert.doesNotMatch(DROP_FS, /texture\(uC|discard/); assert.match(DROP_VS, /uClock/); assert.match(DROP_VS, /4\.905\*age\*age/); });
test('the sun reaches the skin, the drops and the cards: the line that gives it was put into each', async () => {
  const W = await import('../src/whiteskin.js'), B = await import('../src/burstcards.js');
  for (const vs of [W.WHITE_VS, W.DROP_VS, B.CARD_VS]) assert.match(vs, /vLit=sunAt\([^;]*;\}\s*$/);
});
test('only the edge throws pixels away, and nothing else sets it apart', async () => {
  const { EDGE_FS } = await import('../src/whiteskin.js'); assert.equal(count(EDGE_FS, /discard/g), 1); assert.equal(EDGE_FS.replace(/float t=vX\.w[^;]*;if\(t<0\.\)discard;r-=[^;]*;/, '/*edge*/').replace(/o=vec4\(tone\(c\),min\(t[^;]*;/, 'o=vec4(tone(c),1.);'), WHITE_FS);
});
test('it stands only at the breaks where it won, and these are known', async () => {
  const { PLACES } = await import('../src/whiteskin.js'), { BREAKS } = await import('../src/breaks.js'); for (const k of PLACES) assert.ok(BREAKS[k], k); for (const k of ['pipeline', 'nazare', 'waimea', 'mavericks', 'jaws']) assert.ok(!PLACES.has(k), k);
  assert.match(readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8'), /PLACES\.has\(this\.field\.key\)/);
});
test('lumps grow with the wave on the giants only: up to Teahupo\'o they are as they were, and nowhere is there a step', async () => {
  const { wideOf } = await import('../src/whiteskin.js'), { BREAKS } = await import('../src/breaks.js'); for (const [k, b] of Object.entries(BREAKS)) assert.equal(wideOf(b.scale) > 1, ['waimea', 'mavericks', 'jaws', 'nazare'].includes(k), k);
  for (let L = 2; L < 40; L += 0.1) { const d = wideOf(L + 0.1) - wideOf(L); assert.ok(d >= 0 && d < 0.08, `${L}: ${d}`); }
});
test('the block of lumps is asked for once a kind, and only where the skin stands', async () => {
  const { whiteBlock } = await import('../src/whiteskin.js'), on = { whiteOn: true }, all = { whiteOn: true, whiteAll: true }; assert.equal(whiteBlock({}, 'steamer'), null); assert.equal(whiteBlock(on, 'jaws'), null); assert.ok(whiteBlock(on, 'steamer')); assert.ok(whiteBlock(all, 'jaws'));
  const has = { ...all, white: { churns: { 0: {} } } }; assert.equal(whiteBlock(has, 'rincon'), null); assert.ok(whiteBlock(has, 'nazare')); has.white.churns[1] = {}; assert.equal(whiteBlock(has, 'nazare'), null);
});
test('the splash pictures get the block itself, not the function that makes it', async () => assert.match((await import('node:fs')).readFileSync(new URL('../src/burstcards.js', import.meta.url), 'utf8'), /TEXTURE_3D, skin\.churn\(/));
test('a giant\'s skin is not there beside the rider nor eight wave heights away, whole from outside, and fades without a step', () => {
  for (const near of [0, 0.6, 1.04, 1.1]) assert.equal(showOf(near), 0);
  for (const seen of [1.6, 1.72, 3, 4.5]) assert.equal(showOf(seen), 1); // the follow camera at Jaws stands 1.72 heights off
  for (const far of [6.5, 8.8, Infinity]) assert.equal(showOf(far), 0);
  for (let d = 0; d < 8; d += 0.01) assert.ok(Math.abs(showOf(d + 0.01) - showOf(d)) < 0.04);
});
