// From lying to his feet, for the grown riders, who share one skeleton: hands on the board, feet down on it, and nothing jumps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Figure } from '../src/play/body.js';
import { RIG as rig } from '../src/play/doug.js';
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
test('getting up he pushes himself off the board with his hands, his feet down on it, and nothing jumps', () => {
  const F = Object.create(Figure.prototype); Object.assign(F, { rig, mood: {}, stance: 1, last: null, wind: [0, 0, 0] }); let last = null, fast = 0, hand = 0, foot = 0;
  for (let i = 0; i < 108; i++) { const t = i / 60, kneel = i >= 60, up = Math.min(1, Math.max(0, (i - 60) / 48)), ease = Math.exp(-(i - 59) / 60 / 0.16) /* as the game lets his hips follow */, pose = { mode: kneel ? 'kneel' : 'prone', q: [0, 0, 0, 1], hips: kneel ? [-0.04 - 0.06 * ease, 0.4 + 0.1 * up - 0.27 * ease, 0] : [-0.1, 0.13, 0], t, crouch: 0.5, effort: 0.6 }; if (kneel) pose.hands = [[0.36, 0.07, -0.22], [0.36, 0.07, 0.22]];
    const s = F.pose(pose), j = ['R', 'L'].map(k => s.joints[k]); if (last) for (const e of [0, 1]) for (const n of ['wrist', 'elbow', 'knee', 'ankle']) fast = Math.max(fast, len(j[e][n], last[e][n]) * 60); last = j.map(k => Object.fromEntries(['wrist', 'elbow', 'knee', 'ankle'].map(n => [n, [...k[n]]])));
    if (i >= 75) for (const [e, z] of [[0, 0.22], [1, -0.22]]) hand = Math.max(hand, len(j[e].wrist, [0.36, 0.07, z])); if (kneel) for (const k of j) foot = Math.max(foot, k.ankle[1]); }
  console.log(`# hands at most ${(hand * 100).toFixed(0)} cm from their place, ankles at most ${(foot * 100).toFixed(0)} cm up, fastest joint ${fast.toFixed(1)} m/s`); assert.ok(hand < 0.12); assert.ok(foot < 0.2); assert.ok(fast < 7);
});
