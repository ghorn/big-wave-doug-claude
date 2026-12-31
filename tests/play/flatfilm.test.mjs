// The film's copy of the page has no box-shadow: WebKit draws it beside its box there. Hard rings become outlines
import test from 'node:test'; import assert from 'node:assert/strict'; import { flat } from '../../src/play/seenui.js';
test('a hard ring becomes an outline, within or without, and a soft shadow goes', () => {
  assert.equal(flat('.a { color: red; box-shadow: rgba(0, 18, 28, 0.4) 0px 0px 0px 1px, rgba(2, 12, 18, 0.35) 0px 4px 18px; }'), '.a { color: red; outline:1px solid rgba(0, 18, 28, 0.4);outline-offset:0px; }');
  assert.equal(flat('.a { box-shadow: inset 0 0 0 1.5px var(--edge), 0 4px 16px #000; }'), '.a { outline:1.5px solid var(--edge);outline-offset:-1.5px; }');
  assert.equal(flat('.a { box-shadow: rgba(4, 20, 28, 0.4) 0px 3px 12px, inset 0 1px 0 #fff; top: 0px; }'), '.a { ; top: 0px; }'); assert.equal(flat('.a { box-shadow: none !important; }'), '.a { outline:none !important; }');
  const other = '.a { text-shadow: 0 0 3px #000; --box-shadow: 1; transition: box-shadow 1s; }'; assert.equal(flat(other), other);
});
