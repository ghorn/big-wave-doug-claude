// The boards he may take, by kind of ride, and which one suits a wave. Sizes with their sources, and what was measured: docs/QUIVER.md. The shapes are those of gear.js; here are names, words and the choice.
//   BOARDS_OF('surf') = [{ key, name, about, length, width, thick (m), litres, kg, best: [from, to], starts: ['paddle', 'tow'] }]   key: a gear of gear.js. best: height of the wave in m it is made for. Foils: front (m2 of the front wing); wings: also sail (m2 of the hand wing), and best is then the wind in knots
//   suggest({ kind, place, height, start, aid, wind }) -> key      height: m, of the face where a ride begins, FACE[place] x scale x size. start: 'prone' (or 'paddle') or 'tow'. aid: 'learn' or another. wind: knots
//   takes(kind, key, start) -> whether he can start on it that way
import { partsOf } from './gear.js';
const PADDLE = ['paddle', 'tow'], TOW = ['tow'];
const LIST = {
  surf: [
    ['fish', "Fish 5'8\"", 'Short and wide, small waves', [0.5, 2], PADDLE],
    ['short', "Shortboard 6'1\"", 'Turns quickest', [1, 4], PADDLE],
    ['stepup', "Step-up 6'8\"", 'A shortboard for bigger days', [3, 7], PADDLE],
    ['funboard', "Funboard 7'6\"", 'Wide, easy to paddle', [0.5, 3], PADDLE],
    ['semigun', "Semi-gun 7'6\"", 'Narrow tail, holds at speed', [4, 10], PADDLE],
    ['longboard', "Longboard 9'2\"", 'Longest glide, slow to turn', [0.5, 3], PADDLE],
    ['gun9', "Gun 9'0\"", 'Paddles into big waves', [6, 15], PADDLE],
    ['gun', "Big gun 10'0\"", 'For the biggest you can paddle', [8, 20], PADDLE],
    ['tow', "Tow board 6'0\"", 'Lead inside, steadier in chop', [10, 30], TOW],
    ['tow7', "Tow gun 7'0\"", 'Longest and heaviest, with straps', [15, 40], TOW],
  ],
  surffoil: [['easy', 'Big foil 1550', 'Slow and steady', [0.5, 6], PADDLE], ['freeride', 'Middle foil 1180', 'Faster, turns more', [1, 15], PADDLE], ['fast', 'Small foil 700', 'For speed, needs a push', [4, 20], PADDLE]],
  wing: [['easy', 'Big foil, 6 m² wing', 'Flies first', [12, 25], PADDLE], ['freeride', 'Middle foil, 5 m² wing', 'Faster, turns more', [15, 22], PADDLE], ['freeride4', 'Middle foil, 4 m² wing', 'For strong wind', [19, 28], PADDLE], ['fast', 'Small foil, 4 m² wing', 'Fast, needs strong wind', [20, 26], PADDLE]],
};
const round = (x, k) => Math.round(x * k) / k, entry = kind => ([key, name, about, best, starts]) => { const { board: b, foil: f, wing: w, litres } = partsOf(kind, key); return { key, name, about, length: b.length, width: b.beam, thick: b.thick, litres: Math.round(litres), kg: round(b.mass + (f?.mass || 0), 10), best, starts, ...(f && { front: f.area }), ...(w && { sail: w.area }) }; };
const made = {};
export const BOARDS_OF = kind => made[kind] ||= (LIST[kind] || []).map(entry(kind));
const by = start => start === 'tow' ? 'tow' : 'paddle';
export const takes = (kind, key, start) => (LIST[kind] || []).some(([k, , , , s]) => k === key && s.includes(by(start)));
// Height of the face where a ride begins (about what the game tells as 'about 7 m'), as a share of scale x size: measured over 6 seeds each; Steamer Lane over 30 seeds at 50, 100 and 145% (0.8, 1.5 and 2.2 m).
export const FACE = { pipeline: 0.43, teahupoo: 0.40, mavericks: 0.31, nazare: 0.44, steamer: 0.35 };
// By height of the face (m, up to): the board surfers take there, as nearly everywhere the boards do not differ by more than chance. Behind the ski a gun and not a tow board: with his feet in straps he cannot move them to where the speed needs them, and on the largest waves he stood 2 s shorter.
const BY = { paddle: [[1.5, 'fish'], [4, 'short'], [6, 'stepup'], [11, 'semigun'], [Infinity, 'gun9']], tow: [[1.5, 'fish'], [4, 'short'], [9, 'semigun'], [Infinity, 'gun9']] };
// Where one board stood clearly longer, on two sets of waves: place, start and help -> [height from, to, key].
// Steamer Lane, a soft wave: at 50, 100 and 145%, towed and paddled, the longboard stood longer than the shortboard every time: with learn 1.7 to 14 s longer, without 2 to 5 s. Only the funboard comes level with it (docs/QUIVER.md).
const STOOD = { 'mavericks paddle own': [5, 9, 'funboard'], ...Object.fromEntries(['paddle own', 'paddle learn', 'tow own', 'tow learn'].map(k => [`steamer ${k}`, [0, Infinity, 'longboard']])) };
const under = (list, h) => list.find(([to]) => h <= to)?.[1];
export function suggest({ kind = 'surf', place = '', height = 0, start = 'tow', aid = '', wind = 0 } = {}) {
  const learn = aid === 'learn';
  if (kind === 'surffoil') return learn ? 'easy' : 'freeride';
  if (kind === 'wing') return learn ? 'easy' /* in any wind: at 20 to 25 knots too he stays up longer on it */ : wind < 19 ? 'freeride' : 'freeride4';
  const [from, to, key] = STOOD[`${place} ${by(start)} ${learn ? 'learn' : 'own'}`] || []; return height >= from && height <= to ? key : under(BY[by(start)], height);
}
