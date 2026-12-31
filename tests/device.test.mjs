// The line that says which device a report came from.
import { test } from 'node:test'; import assert from 'node:assert'; import { device, words } from '../src/device.js'; import fs from 'node:fs';
test('phone, tablet and computer are told apart', () => {
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Safari/605.1.15', phone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1';
  assert.equal(device(mac, 5, true), 'iPad, iPadOS 26.6.1, Safari 26.6.1, from the home screen'); assert.equal(device(mac, 0, false), 'Mac, Safari 26.6.1'); assert.equal(device(phone, 5, true), 'iPhone, iOS 27.2, Safari 27.2, from the home screen');
  assert.equal(device('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1', 5, false), 'iPhone, iOS 17.4, Safari 17.4');
  assert.equal(device('Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', 5, false), 'Android 15, Chrome 140.0.0.0'); assert.equal(device('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0', 0, false), 'Windows 10.0, Edge 140.0.0.0');
  assert.match(words({ device: 'iPad', release: 'release 28', date: 'd', display: 'x', processors: 8, touch: 5, graphics: 'Apple GPU' }), /^iPad\nrelease 28 · d\nscreen x · 8 processor cores · 5 touch points\nApple GPU/);
});
test('whoever holds the loop is the only one who asks when the next picture is due', () => { const s = fs.readFileSync(new URL('../src/play/main.js', import.meta.url), 'utf8'), loop = s.slice(s.indexOf('const loop = now =>')); assert.ok(loop.indexOf('if (play.hold)') < loop.indexOf('graphics.due(now, ')); });
