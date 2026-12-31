// One direction only: the vehicles read the ocean, nothing outside src/ride/ may know of them. And no vehicle law may rest on a break or its settings.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync, readFileSync, statSync } from 'node:fs'; import { join, relative, sep } from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../../', import.meta.url)), RIDE = join('src', 'ride') + sep;
const files = d => readdirSync(d).flatMap(n => n === 'node_modules' || n[0] === '.' ? [] : statSync(join(d, n)).isDirectory() ? files(join(d, n)) : /\.(m?js|html)$/.test(n) ? [join(d, n)] : []);
const specs = s => [...s.matchAll(/(?:\bfrom\s*(?=["'])|\bimport\s*\(?\s*|\bsrc\s*=\s*|new URL\(\s*)["'`]([^"'`]+)["'`]/g)].map(m => m[1]); // from takes a plain string only: from and a name in backquotes stands in a comment

test('one way: no file of the ocean imports a vehicle', () => {
  const all = ['src', 'tools'].flatMap(d => files(join(ROOT, d))).map(f => relative(ROOT, f)).filter(f => !f.startsWith(RIDE) && !/^src.(play|input|life|craft)./.test(f) && !/^tools.(figure|pictures|pushes|board-cards|craft-cards|board-pictures|rider-pictures|paddles|cards|limbs|bitpose\.|models.|marks|rails\.|ride\.|ridefilm\.|ridetrace\.)/.test(f)); /* these draw the game's own things, limbs and bitpose are benches of a rider, rails is one of the steering, ride and ridefilm make films of a ride; game and controls stand on top of both, the life around them too */ assert.ok(all.length > 20, 'the scan found the sources');
  for (const f of all) if (!/^tools.(controls-(report|bench|rides)|steercard|spot-pictures)\.mjs$/.test(f)) for (const s of specs(readFileSync(join(ROOT, f), 'utf8'))) assert.ok(!/(^|\/)(ride|play|input)\//.test(s), `${f} imports ${s}`);
  for (const f of all) if (!/^src.app\.js$/.test(f)) for (const s of specs(readFileSync(join(ROOT, f), 'utf8'))) assert.ok(!/(^|\/)life\//.test(s), `${f} imports ${s}`); // only the page of the lab puts it on the water
});
test('one way: other surfers, boats and the sea bed scene know no vehicle and no controls', () => { for (const f of files(join(ROOT, 'src', 'life'))) for (const s of specs(readFileSync(f, 'utf8'))) assert.ok(!/(^|\/)(ride|input)\//.test(s), `${relative(ROOT, f)} imports ${s}`); });
test('one way: a vehicle imports only its own folder, so the ocean comes in as an argument', () => {
  const all = files(join(ROOT, 'src', 'ride')); assert.ok(all.length > 5);
  for (const f of all) { const s = readFileSync(f, 'utf8'); for (const q of specs(s)) assert.match(q, /^\.\/[\w-]+\.js$/, `${relative(ROOT, f)} imports ${q}`); assert.ok(!/\bglobalThis\b/.test(s), `${f}: no hidden switches`); }
});
test('the laws are tested on made waters only', () => {
  for (const n of readdirSync(join(ROOT, 'tests', 'ride'))) if (/\.test\.mjs$/.test(n) && !/^(game|oneway)\./.test(n)) { const s = readFileSync(join(ROOT, 'tests', 'ride', n), 'utf8'); for (const q of specs(s)) assert.ok(/^node:/.test(q) || /src\/ride\/(?!ocean)/.test(q) || /^\.\/(kit|hill)\.mjs$/.test(q), `${n} imports ${q}`); }
  for (const q of specs(readFileSync(join(ROOT, 'tests', 'ride', 'hill.mjs'), 'utf8'))) assert.ok(/src\/(ride\/(?!ocean)|input\/|play\/moments\.js$)/.test(q), `hill.mjs imports ${q}`); // the hill of the steering laws: real thumbs, made water
});
