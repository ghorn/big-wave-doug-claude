// The boards he may take, by kind of ride, and which one suits a wave. Sizes with their sources, and what was measured: docs/QUIVER.md. The shapes are those of gear.js; here are names, words and the choice.
//   BOARDS_OF('surf') = [{ key, name, about, length, width, thick (m), litres, kg, best: [from, to], starts: ['paddle', 'tow'] }]   key: a gear of gear.js. best: height of the wave in m it is made for. Foils: front (m2 of the front wing); wings: also sail (m2 of the hand wing), and best is then the wind in knots
//   suggest({ kind, place, height, start, aid, wind }) -> key      height: m, of the face where a ride begins, FACE[place] x scale x size. start: 'prone' (or 'paddle') or 'tow'. aid: 'learn' or another. wind: knots, for the wing
//   takes(kind, key, start) -> whether he can start on it that way
import { partsOf } from './gear.js';
const PADDLE = ['paddle', 'tow'], TOW = ['tow'];
const LIST = {
  surf: [
    ['wake', "Wakesurf 5'0\"", 'Short and thick, behind a boat', [0.5, 1.5], TOW],
    ['grovel', "Groveler 5'4\"", 'A wide tail for soft surf', [0.4, 1.4], PADDLE],
    ['hybrid', "Hybrid 5'10\"", 'Full nose, fast through flats', [0.7, 2.4], PADDLE],
    ['pin', "Rounded pin 6'4\"", 'Extra hold in hollow waves', [1.6, 3.5], PADDLE],
    ['mini', "Mini gun 7'0\"", 'Paddle power for late drops', [2.5, 5], PADDLE],
    ['gun8', "Gun 8'0\"", 'Glide across a moving peak', [3.3, 7], PADDLE],
    ['gun86', "Gun 8'6\"", 'Early entry, narrow pin tail', [4, 9], PADDLE],
    ['gun96', "Gun 9'6\"", 'Long rail for big drops', [6, 15], PADDLE],
    ['gun106', "Gun 10'6\"", 'For fast, deep water swells', [10, 24], PADDLE],
    ['tow510', "Short tow 5'10\"", 'Weighted, with straps', [3, 13], TOW],
    ['fish', "Fish 5'8\"", 'Short and wide, small waves', [0.5, 2], PADDLE],
    ['short', "Shortboard 6'1\"", 'Turns quickest', [1, 4], PADDLE],
    ['stepup', "Step-up 6'8\"", 'A shortboard for bigger days', [3, 7], PADDLE],
    ['funboard', "Funboard 7'6\"", 'Wide, easy to paddle', [0.5, 3], PADDLE],
    ['semigun', "Semi-gun 7'6\"", 'Narrow tail, holds at speed', [4, 10], PADDLE],
    ['longboard', "Longboard 9'2\"", 'Longest glide, slow to turn', [0.5, 3], PADDLE],
    ['gun9', "Gun 9'0\"", 'Paddles into big waves', [6, 15], PADDLE],
    ['gun', "Big gun 10'0\"", 'Long glide for giant swells', [8, 20], PADDLE],
    ['tow', "Tow board 6'0\"", 'Lead inside, steadier in chop', [10, 30], TOW],
    ['tow7', "Tow gun 7'0\"", 'Longest tow board, with straps', [15, 40], TOW],
  ],
  surffoil: [['easy', 'Big foil 1550', 'Slow and steady', [0.5, 6], PADDLE], ['freeride', 'Middle foil 1180', 'Faster, turns more', [1, 15], PADDLE], ['fast', 'Small foil 700', 'For speed, needs a push', [4, 20], PADDLE], ['swift', 'Steady foil 700', 'Small, with a larger tail', [3, 12], PADDLE]],
  wing: [['school', 'Big board, 6 m² wing', 'Steadiest to learn on', [12, 25], PADDLE], ['light', 'Biggest foil, 7 m² wing', 'For light wind: pump', [12, 16], PADDLE], ['easy', 'Big foil, 6 m² wing', 'Flies first', [12, 25], PADDLE], ['freeride', 'Middle foil, 5 m² wing', 'Faster, turns more', [15, 22], PADDLE], ['freeride4', 'Middle foil, 4 m² wing', 'For strong wind', [19, 28], PADDLE], ['fast', 'Small foil, 4 m² wing', 'Fast, needs strong wind', [20, 26], PADDLE]],
};
const round = (x, k) => Math.round(x * k) / k, entry = kind => ([key, name, about, best, starts]) => { const { board: b, foil: f, wing: w, litres } = partsOf(kind, key); return { key, name, about, length: b.length, width: b.beam, thick: b.thick, litres: Math.round(litres), kg: round(b.mass + (f?.mass || 0), 10), best, starts, ...(f && { front: f.area }), ...(w && { sail: w.area }) }; };
const made = {};
export const BOARDS_OF = kind => made[kind] ||= (LIST[kind] || []).map(entry(kind));
const by = start => start === 'tow' ? 'tow' : 'paddle';
export const takes = (kind, key, start) => (LIST[kind] || []).some(([k, , , , s]) => k === key && s.includes(by(start)));
// Height of the face where a ride begins (about what the game tells as 'about 7 m'), as a share of scale x size: measured over 6 seeds each; Steamer Lane over 30 seeds at 50, 100 and 145% (0.8, 1.5 and 2.2 m). Rincon: taken over from Steamer Lane, not measured. The Wedge: taken over from Waimea, whose lip stands as high above the sea for its size; not measured.
export const FACE = { pipeline: 0.43, teahupoo: 0.40, mavericks: 0.31, nazare: 0.44, steamer: 0.35, jaws: 0.48, waimea: 0.48, wedge: 0.48, rincon: 0.35, sunset: 0.40, ditch: 0.5 };
const daily = [[0.85, 'grovel'], [1.25, 'fish'], [1.7, 'hybrid'], [2.3, 'short'], [2.9, 'pin'], [3.6, 'stepup'], [4.5, 'mini'], [5.5, 'semigun'], [6.5, 'gun8'], [7.5, 'gun86'], [9, 'gun9'], [11, 'gun96'], [14, 'gun'], [Infinity, 'gun106']];
const reef = [[1.9, 'short'], [2.8, 'pin'], [4.1, 'stepup'], [5, 'mini'], [6.3, 'semigun'], [Infinity, 'gun8']];
const outer = [[3.5, 'semigun'], [4.5, 'gun8'], [5.8, 'gun86'], [7, 'gun9'], [9.5, 'gun96'], [12, 'gun'], [Infinity, 'gun106']];
const paddle = {
  steamer: [[1.7, 'longboard'], [Infinity, 'funboard']],
  rincon: [[1.7, 'longboard'], [2.4, 'short'], [Infinity, 'pin']],
  sunset: [[2.2, 'stepup'], [3, 'mini'], [3.7, 'semigun'], [4.5, 'gun8'], [5.5, 'gun86'], [Infinity, 'gun9']],
  pipeline: reef, teahupoo: reef, wedge: reef,
  mavericks: outer, jaws: outer, nazare: outer,
  waimea: [[5, 'gun8'], [6.5, 'gun86'], [8.5, 'gun9'], [11, 'gun96'], [14, 'gun'], [Infinity, 'gun106']]
};
const deepTow = new Set(['mavericks', 'waimea', 'jaws', 'nazare']);
export function surfBoard(place, height, start) {
  const h = Number.isFinite(height) ? Math.max(height, 0) : 0;
  if (place === 'boat' && start === 'tow') return 'wake';
  if (place === 'ditch') return 'short'; // machine entry, no big-wave tow
  if (start === 'tow') {
    if (deepTow.has(place)) return h < 9 ? 'tow510' : 'tow';
    if (place === 'teahupoo' && h >= 4.5 || h >= 6) return 'tow510';
    // A drop-off by the ski on an ordinary day is still a shortboard wave.
    if (place === 'steamer' || place === 'rincon') return under(daily, h);
  }
  return under(paddle[place] || daily, h);
}
// The same for the surf foil. Fast on a steep wave the small front wing with the larger tail farther back is the steadiest: with learn he stood 2.2 s longer on it than on the big foil at Mavericks, 0.5 s at Pipeline. At Jaws 1.9 to 2.2 s at 8 and 12 m, at Nazare 0.4 to 1.5 s up to 13 m. On slower waves and on the largest Nazare and Jaws it is no better, and on the small ones worse.
const FLEW = { 'mavericks own': [0, Infinity], 'mavericks learn': [0, Infinity], 'pipeline own': [3, Infinity], 'pipeline learn': [3, Infinity], 'nazare learn': [0, 14], 'jaws learn': [0, 13] };
export const LIGHT = 15; // knots: below it the light wind set is suggested. From rest on open water, learn, 32 starts each, wing held in: at 14 knots he got up on it 22 times, on the usual sets 0 to 2; at 18 it is no better. Below 12 nobody gets up, pumping or not
const under = (list, h) => list.find(([to]) => h <= to)?.[1];
export function suggest({ kind = 'surf', place = '', height = 0, start = 'tow', aid = '', wind = 0 } = {}) {
  const learn = aid === 'learn';
  if (kind === 'surffoil') { const [from, to] = FLEW[`${place} ${learn ? 'learn' : 'own'}`] || []; return height >= from && height <= to ? 'swift' : learn ? 'easy' : 'freeride'; }
  // With learn the larger board, with the same wing and foil. On practice water, 5 ways of using the thumb and 48 seas each, 50 s, he fell in 286 of 1200 rides on it and in 380 on the usual one, for up to 2 s less in the air. Who pulls steadily gains only below 20 knots, and there he is in the air 7 to 9 s less; above, he falls as often or a little more.
  // In light wind the bigger wing on the bigger foil (docs/QUIVER.md). wind: knots at 10 m; 0: not known
  if (kind === 'wing' && wind > 0 && wind < LIGHT) return 'light';
  if (kind === 'wing') return learn ? 'school' : 'easy'; // otherwise in any wind: on open water, 12 to 25 knots, two sets of seas, normal help, he stayed up 24 to 55 s on it and 12 to 28 s on the middle ones (docs/QUIVER.md)
  return surfBoard(place, height, start);
}
