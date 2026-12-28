// The check before publishing (tools/audit.mjs) must see what it is there to see. The bad examples are put together here, so that this file passes it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { gzipSync } from 'zlib'; import { check, reached } from '../tools/audit.mjs';
const j = (...a) => a.join(''), id = 'Ab12Cd34Ef56Gh78Ij90Kl12';
test('the audit finds each thing that must not be public, plain or compressed', () => {
  const bad = { 'e-mail': j('someone', '@', 'example.com'), 'private path': j('/ho', 'me/user/x'), session: j('sess', 'ion_', id), key: j('gh', 'p_', id), 'AI model': j('Clau', 'de'), 'inside the text': j('data:image/png;ba', 'se64,', id) };
  for (const [what, s] of Object.entries(bad)) { assert.ok(check('src/x.js', Buffer.from(`// a\n${s} b`)).some(m => m.includes(what)), what); }
  assert.ok(check('data/x.bin.gz', gzipSync(Buffer.from(`00 ${bad['private path']} 00`))).length); assert.ok(check('src/x.js', Buffer.alloc(3000001, 32))[0].startsWith('over 3 MB'));
  assert.ok(check('data/x.bin', Buffer.from('\xff\xd8\xff\xe0', 'latin1')).length, 'a photo under another name'); assert.ok(check('data/x.bin.gz', gzipSync(Buffer.from('\0\0\0\x18ftypmp42'))).length, 'a video under another name');
  assert.deepEqual(check('src/x.js', Buffer.from("// doi.org/10.12770/cf51df64-56f9-4a99-b1aa-36b8d7b743a1 @media /tmpl a@b")), []);
});
test('a file nothing refers to is found, a name with a variable part counts', () => {
  const f = { 'index.html': 'src="src/a.js"', 'src/a.js': 'fetch(`data/coast-${key}.bin.gz`)', 'data/coast-x.bin.gz': '', 'src/lost.js': '' }; assert.deepEqual([...reached(Object.keys(f), k => f[k], ['index.html'])].sort(), ['data/coast-x.bin.gz', 'index.html', 'src/a.js']);
});
