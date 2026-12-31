// The boards he may take, by kind of ride, and which one suits a wave. Sizes with their sources, and what was measured: docs/QUIVER.md. The shapes are those of gear.js; here are names, words and the choice.
//   BOARDS_OF('surf') = [{ key, name, about, length, width, thick (m), litres, kg, best: [from, to], starts: ['paddle', 'tow'] }]   key: a gear of gear.js. best: height of the wave in m it is made for. Foils: front (m2 of the front wing); wings: also sail (m2 of the hand wing), and best is then the wind in knots
//   suggest({ kind, place, height, start, aid, wind }) -> key      height: m, of the face where a ride begins, FACE[place] x scale x size. start: 'prone' (or 'paddle') or 'tow'. aid: 'learn' or another. wind: knots, for the wing
//   takes(kind, key, start) -> whether he can start on it that way
import { partsOf } from './gear.js';
import type { Kind } from './gear.js';
export interface Offered { key: string; name: string; about: string; length: number; width: number; thick: number; litres: number; kg: number; best: number[]; starts: string[]; front?: number; sail?: number }
type Line = [key: string, name: string, about: string, best: number[], starts: string[]];
const PADDLE = ['paddle', 'tow'], TOW = ['tow'];
const LIST: Record<string, Line[]> = {
  surf: [
    ['wake', "Wakesurf 5'0\"", 'Short and thick, behind a boat', [0.5, 1.5], TOW],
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
  surffoil: [['easy', 'Big foil 1550', 'Slow and steady', [0.5, 6], PADDLE], ['freeride', 'Middle foil 1180', 'Faster, turns more', [1, 15], PADDLE], ['fast', 'Small foil 700', 'For speed, needs a push', [4, 20], PADDLE], ['swift', 'Steady foil 700', 'Small, with a larger tail', [3, 12], PADDLE]],
  wing: [['school', 'Big board, 6 m² wing', 'Steadiest to learn on', [12, 25], PADDLE], ['light', 'Biggest foil, 7 m² wing', 'For light wind: pump', [12, 16], PADDLE], ['easy', 'Big foil, 6 m² wing', 'Flies first', [12, 25], PADDLE], ['freeride', 'Middle foil, 5 m² wing', 'Faster, turns more', [15, 22], PADDLE], ['freeride4', 'Middle foil, 4 m² wing', 'For strong wind', [19, 28], PADDLE], ['fast', 'Small foil, 4 m² wing', 'Fast, needs strong wind', [20, 26], PADDLE]],
};
const round = (x: number, k: number) => Math.round(x * k) / k, entry = (kind: Kind) => ([key, name, about, best, starts]: Line): Offered => { const { board: b, foil: f, wing: w, litres } = partsOf(kind, key); return { key, name, about, length: b.length, width: b.beam, thick: b.thick, litres: Math.round(litres), kg: round(b.mass + (f?.mass || 0), 10), best, starts, ...(f && { front: f.area }), ...(w && { sail: w.area }) }; };
const made: Record<string, Offered[]> = {};
export const BOARDS_OF = (kind: Kind) => made[kind] ||= (LIST[kind] || []).map(entry(kind));
const by = (start?: string) => start === 'tow' ? 'tow' : 'paddle';
export const takes = (kind: Kind, key: string, start: string) => (LIST[kind] || []).some(([k, , , , s]) => k === key && s.includes(by(start)));
// Height of the face where a ride begins (about what the game tells as 'about 7 m'), as a share of scale x size: measured over 6 seeds each; Steamer Lane over 30 seeds at 50, 100 and 145% (0.8, 1.5 and 2.2 m). Rincon: taken over from Steamer Lane, not measured. The Wedge: taken over from Waimea, whose lip stands as high above the sea for its size; not measured.
export const FACE: Record<string, number> = { pipeline: 0.43, teahupoo: 0.40, mavericks: 0.31, nazare: 0.44, steamer: 0.35, jaws: 0.48, waimea: 0.48, wedge: 0.48, rincon: 0.35, sunset: 0.40, ditch: 0.5 };
// By height of the face (m, up to): the board surfers take there, as nearly everywhere the boards do not differ by more than chance. Behind the ski the semi-gun, also on the largest: with learn, at Mavericks and Nazare, 0.5 s longer than the gun 9'0" (+-0.14) and 0.8 s longer than the shortboard. And not a tow board: with his feet in straps he cannot move them to where the speed needs them, and on the largest waves he stood 2 s shorter.
const BY: Record<'paddle' | 'tow', [to: number, key: string][]> = { paddle: [[1.5, 'fish'], [4, 'short'], [6, 'stepup'], [11, 'semigun'], [Infinity, 'gun9']], tow: [[1.5, 'fish'], [4, 'short'], [Infinity, 'semigun']] };
// Where one board stood clearly longer, on two sets of waves: place, start and help -> [height from, to, key].
// Steamer Lane, a soft wave: at 50, 100 and 145%, towed and paddled, the longboard stood longer than the shortboard every time: with learn 1.7 to 14 s longer, without 2 to 5 s. Only the funboard comes level with it (docs/QUIVER.md).
// Mavericks, paddled with learn: the funboard stood 0.8 to 1.4 s longer than the shortboard at 50, 100 and 145%, and 0.3 to 1.1 s longer than the semi-gun.
// Small days behind the ski, with learn, the thumb held along the wave: at Mavericks at 50% the semi-gun stood longer than the shortboard on each of four sets of waves, 0.6 to 2.3 s of 9; at Pipeline at 50 and 60% the funboard did, 0.5 to 0.8 s of 6, and at 75% no longer.
// Sunset Beach at 100%, steered, with learn, means of 24 rides at each of two strengths of the thumb: towed the semi-gun stood 20 s, the gun 22 s, the shortboard 19 s, no more apart than chance: the semi-gun, as at the other places. With his own arms the gun: there is a way for him to stay up 8 s or more on 13 of 14 waves; the same 48 ways in held in 69 of 336 tries on the gun, in 12 of 336 on the semi-gun, which gets into the wave too but seldom stays up.
// Rincon: towed in, 60 to 160% with learn, 100% without (docs/RINCON.md). The longboard is as good there as the funboard, within the error. Paddled: a simulated player who steers, a quarter of a second late, got round the first bottom turn more often on the longboard than on the funboard.
const STOOD: Record<string, [from: number, to: number, key: string]> = { 'mavericks tow learn': [0, 4, 'semigun'], 'pipeline tow learn': [0, 3, 'funboard'], 'mavericks paddle own': [5, 9, 'funboard'], 'mavericks paddle learn': [0, Infinity, 'funboard'], ...Object.fromEntries(['paddle own', 'paddle learn', 'tow own', 'tow learn'].map(k => [`steamer ${k}`, [0, Infinity, 'longboard']])), ...Object.fromEntries(['paddle own', 'paddle learn', 'tow own', 'tow learn'].map(k => [`rincon ${k}`, k[0] === 'p' ? [0, Infinity, 'longboard'] : [1.2, 3.4, 'funboard']])), ...Object.fromEntries(['paddle own', 'paddle learn', 'tow own', 'tow learn'].map(k => [`sunset ${k}`, [2.3, 8, k[0] === 'p' ? 'gun9' : 'semigun']])) };
// The same for the surf foil. Fast on a steep wave the small front wing with the larger tail farther back is the steadiest: with learn he stood 2.2 s longer on it than on the big foil at Mavericks, 0.5 s at Pipeline. At Jaws 1.9 to 2.2 s at 8 and 12 m, at Nazare 0.4 to 1.5 s up to 13 m. On slower waves and on the largest Nazare and Jaws it is no better, and on the small ones worse.
const FLEW: Record<string, [from: number, to: number]> = { 'mavericks own': [0, Infinity], 'mavericks learn': [0, Infinity], 'pipeline own': [3, Infinity], 'pipeline learn': [3, Infinity], 'nazare learn': [0, 14], 'jaws learn': [0, 13] };
export const LIGHT = 15; // knots: below it the light wind set is suggested. From rest on open water, learn, 32 starts each, wing held in: at 14 knots he got up on it 22 times, on the usual sets 0 to 2; at 18 it is no better. Below 12 nobody gets up, pumping or not
const under = (list: [to: number, key: string][], h: number) => list.find(([to]) => h <= to)?.[1];
export function suggest({ kind = 'surf', place = '', height = 0, start = 'tow', aid = '', wind = 0 }: { kind?: Kind; place?: string; height?: number; start?: string; aid?: string; wind?: number } = {}) {
  const learn = aid === 'learn';
  if (kind === 'surffoil') { const [from, to] = FLEW[`${place} ${learn ? 'learn' : 'own'}`] || []; return height >= from && height <= to ? 'swift' : learn ? 'easy' : 'freeride'; }
  // With learn the larger board, with the same wing and foil. On practice water, 5 ways of using the thumb and 48 seas each, 50 s, he fell in 286 of 1200 rides on it and in 380 on the usual one, for up to 2 s less in the air. Who pulls steadily gains only below 20 knots, and there he is in the air 7 to 9 s less; above, he falls as often or a little more.
  // In light wind the bigger wing on the bigger foil (docs/QUIVER.md). wind: knots at 10 m; 0: not known
  if (kind === 'wing' && wind > 0 && wind < LIGHT) return 'light';
  if (kind === 'wing') return learn ? 'school' : 'easy'; // otherwise in any wind: on open water, 12 to 25 knots, two sets of seas, normal help, he stayed up 24 to 55 s on it and 12 to 28 s on the middle ones (docs/QUIVER.md)
  if (kind === 'surf' && place === 'boat') return 'wake'; // docs/WAKE.md
  const [from, to, key] = STOOD[`${place} ${by(start)} ${learn ? 'learn' : 'own'}`] || []; return height >= from && height <= to ? key : under(BY[by(start)], height);
}
