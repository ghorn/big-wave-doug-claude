// An id that stands twice in a page gives its handler to the wrong element: a button is then dead, and nothing complains.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
for (const page of ['play.html', 'index.html']) test(`no id stands twice in ${page}`, () => {
  const seen = {}; for (const [, id] of readFileSync(new URL('../' + page, import.meta.url), 'utf8').matchAll(/\sid="([^"]+)"/g)) seen[id] = (seen[id] || 0) + 1;
  assert.deepEqual(Object.keys(seen).filter(k => seen[k] > 1), []); assert.ok(Object.keys(seen).length > 5);
});
