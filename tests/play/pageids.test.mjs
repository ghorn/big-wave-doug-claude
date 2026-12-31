// Every fixed name main.js takes hold of at once, $('x').onclick and the like, is in play.html or made by some file: a button lost from the page stops the whole game before its first picture
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
test('what main.js takes from the page is there', () => {
  const page = read('play.html'), main = read('src/play/main.js'), made = readdirSync(new URL('../../src/play/', import.meta.url)).filter(f => f.endsWith('.js')).map(f => read('src/play/' + f)).join('\n');
  const want = [...new Set([...main.matchAll(/\$\('([\w-]+)'\)\./g)].map(m => m[1]))]; assert.ok(want.length > 40, `${want.length} names`);
  const lost = want.filter(id => !page.includes(`id="${id}"`) && !new RegExp(`((?<!classList\\.)add\\(|button\\(|small\\(|\\.id = |id=)['"\`]${id}['"\`]|id: '${id}'[ ,]`).test(made)); assert.deepEqual(lost, []); // add, button, small: how rings.js and after.js make theirs
});
