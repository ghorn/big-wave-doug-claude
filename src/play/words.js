// Everything the game says about a ride, in one place. Keys come from the ride; a key that is not here is shown as it is, with spaces.
// All texts are written with he, him, his, himself, also those of src/input/. tell() says them of whoever rides, and everything about the rider goes through it on its way to the screen.
const SHE = { he: 'she', him: 'her', his: 'her', himself: 'herself' }; let she = false; export const speakOf = is => { she = is === 'she'; };
export const tell = text => she ? String(text).replace(/\b(himself|him|his|he)\b/gi, w => { const o = SHE[w.toLowerCase()]; return w[0] === 'H' ? o[0].toUpperCase() + o.slice(1) : o; }) : text;
export const REASONS = {
  bail: ['He bailed', ''],
  nose: ['He went over the nose', 'Keep his weight back a little on the way down.'], tail: ['He fell off the back', 'Weight forward gets him going again.'], rail: ['He fell off the side', 'Too much lean for that speed. Ease into the turn.'], lip: ['The lip hit him', 'Turn along the wave sooner, or stay further ahead of it.'], slip: ['His feet slipped off the board', 'Turn less sharply.'],
  crest: ['He turned up into the breaking part', 'Turn him back down before he points at the top of the wave.'],
  launch: ['He left the wave and did not land it', 'Keep the board level until it touches down.'], breach: ['The foil came out of the water', 'Lean him forward to fly lower.'], stall: ['The foil stalled', 'Get the speed back before you ask for height.'], wing: ['The wing touched the water', 'Hold it higher in the turn.'], rope: ['The rope pulled him over', 'Let go before you turn away from the ski.'],
  reef: ['He hit the bottom', 'The water is too shallow there.'], legs: ['His legs gave way', 'Hard landings add up. Bend before you land.'], swept: ['Whitewater swept him off', 'Stay ahead of the foam.'], behind: ['The wave left him behind', 'Stay on the steep part, where the speed is.'], under: ['The water took him under', 'Keep some speed, and he stays on top.'], slow: ['Too slow, the board sank', 'Point down the face to keep the speed.'], balance: ['He lost his balance', 'Small moves of the thumb.'], ventilated: ['The foil sucked in air and let go', 'Fly a little lower.'],
  boat: ['He ran into the boat', 'Weight back, or turn away from it, before he gets that close.'],
  flip: ['The board turned over', 'Lean less, and let the turn end before the next one.'], flat: ['He ran too long on the flat', 'Turn before the flat: it takes his speed.'], calm: ['Too little wind to fly', 'Press Menu and choose more wind.'], end: ['The wave is over', ''], clung: ['He rode out over the back', 'Let go now and then: he runs down again.'], shore: ['He rode it all the way in', ''], none: ['He fell in', ''], water: ['He fell in', ''],
};
const DETAIL = [[/^boat$/, 'boat'], [/nose|pearl|dive/i, 'nose'], [/tail/i, 'tail'], [/rail|edge/i, 'rail'], [/lip\b/i, 'lip'], [/slip|slid/i, 'slip'], [/foam|white|swept/i, 'swept'], [/breach|surfac/i, 'breach'], [/vent/i, 'ventilated'], [/stall/i, 'stall'], [/slow|sink|sank|speed/i, 'slow'], [/reef|bottom|ground/i, 'reef'], [/leg/i, 'legs'], [/launch|land|impact/i, 'launch'], [/wing|tip/i, 'wing'], [/rope/i, 'rope'], [/balance|over|lean/i, 'balance']];
// turned: he fell soon after a turn with the wing, and slowly: how much he had pulled since, 0 to 1 (Game.slowTurn). Easing the wing there makes him fall more often, not less
// leaned: the most lean the player asked for just before, 0 to 1. Whoever hardly leaned is not told to lean less.
const TURNED = ['nose', 'tail', 'rail', 'flip', 'balance', 'slip', 'slow', 'stall', 'wing'], LEAN = ['rail', 'slip', 'flip', 'balance'];
// He ended it sitting on his board, the best end there is. n: how many times since the page was loaded, 0 the first. '' most times: said every time it would be no praise
const SEATED = ['Seated. There is no better end.', 'He sat down before the sea could do it.', 'The best seat on the coast.'], RARE = 4;
export const seated = n => n % RARE ? '' : SEATED[n / RARE % SEATED.length];
// kept: a small child who stayed on until the wave went on without her: that is no mistake, and nothing to do better.
// clung: he held his thumb along the wave without a break (Game.clinging). Off the rope at the peak, Helped, Bite, Line and Curve, 6 waves each, mean seconds at Steamer Lane, Rincon, Sunset: held all the way 4.3, 4.4, 5.4, let go for 2 s after each second 9.7, 14.5, 10.1; at .75 of the way 9.2, 10.1, 7.8 and 23.7, 15.0, 16.8; at half of it 14.1, 16.5, 11.1 and (2 s on, 2 s off) 22.4, 14.3, 14.8
export function why(key, { leaned = 1, speed = 9, turned = null, kept = false, flat = false, clung = false } = {}) { if (kept) return ['He rode it to the end', '']; if (flat) return REASONS.flat; if (clung && key === 'end') return REASONS.clung; if (clung && key === 'tail') return [REASONS.tail[0], REASONS.clung[1]]; const [a, b] = cause(key); if (turned !== null && TURNED.includes(key)) return [a, 'He came out of the turn slowly. ' + (turned > 0.7 ? 'Get up speed before the next one.' : 'Keep pulling right through it.')]; return LEAN.includes(key) && leaned < 0.3 ? [a, speed < 3 ? 'He had no speed left. Keep some, and he stays up.' : key === 'balance' ? 'It was not a turn that did it.' : 'He lost his balance. It was not a turn that did it.'] : [a, b]; }
function cause(key) { if (!key) return REASONS.water; if (Object.hasOwn(REASONS, key)) return REASONS[key]; const s = String(key).trim(); if (/\s/.test(s)) return [s[0].toUpperCase() + s.slice(1), '']; const d = DETAIL.find(([r]) => r.test(s)); if (d) return REASONS[d[1]]; const plain = s.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').toLowerCase(); return [plain[0].toUpperCase() + plain.slice(1), '']; }
export const VEHICLES = {
  surf: { name: 'Surfboard', about: '', starts: ['tow', 'prone'] },
  surffoil: { name: 'Surf foil', about: '', starts: ['tow'] },
  wing: { name: 'Wing foil', about: '', starts: ['stand', 'kneel'] },
};
// Lying down for the whole ride. Only those who bring it have it (riders.js). own: said once under the card, instead of the boards the others can take.
export const CRAFTS = {
  boogie: { name: 'Boogie board', about: '', own: 'brings a boogie board and will not hear of another.' },
  body: { name: 'Body surfing', about: '', own: 'brings two swim fins. No board needed.' },
  lounger: { name: 'Pool lounger', about: '', own: 'rides a pool lounger, and nothing else.' },
};
export const LIES = { name: 'Kick in', about: '' };
export const TOO_FAST = 'Tow only: this wave outruns his arms'; // on the card of a start that is shut, TOWED in spots.js
export const NO_WAVE = 'Tow only on this board and size'; // the same card where no wave is known that he can paddle into: LISTED in paddles.js
export const NOT_YET = 'Tow only for now: his arms fall short'; // and where that is so on every board and at every size
// Where he paddles in, if that is another place than where the rope lets him go. Shown under Paddle in, so that nobody is moved without being told
export const FROM = { rincon: 'Top of the Cove' };
export const STARTS = { prone: { name: 'Paddle in', about: '' }, tow: { name: 'Tow in', about: '' }, kneel: { name: 'From the knees', about: 'Experimental' }, stand: { name: 'Standing', about: '' }, wave: { name: 'Into a wave', about: 'Wind from behind, 15 knots' } };
// What the button does now, and one line until it is done. The three lines after that come from the controls themselves.
export const FLAT = { slow: 'Lean less, and keep some speed for the next turn.', sinks: 'On flat water nothing pushes him once the rope is gone. Stay on it to practise turns.', wake: 'He got too far from the steep part. Stay close behind the boat.', wait: 'Keep pulling: he has to get faster before he flies', hold: 'Hold the pull: he comes up', edge: 'Wing thumb in from the edge, then pull', speed: '' /* on a small board under water nothing helps but a new start, which is offered */, tiny: 'Too small to carry him. Start standing, or take a bigger board', faint: 'Too little wind for this board. Start standing', under: 'This board sinks under him: pull all the way, and keep it', stuck: 'Too slow to fly', light: 'Too little wind for this set. Take the Breeze set, or more wind: Pause, the blue button', calm: 'Too little wind to fly here. More wind: Pause, the blue button, Sea & sky' };
// Where on a hollow wave he starts behind the ski: spots.js, DEEP
export const WHERE = { shoulder: { name: 'On the shoulder', about: 'A long run ahead of the lip' }, deep: { name: 'Deep, for the tube', about: 'The lip is close from the start' } };
// To which side he rides, where a break has both: spots.js, BOTH
export const BERTHS = [{ name: 'Left', of: 'left', to: -1 }, { name: 'Right', of: 'right', to: 1 }], /* seen from behind it, as he does */ SIDES = { left: { name: 'Left', to: -1 }, right: { name: 'Right', to: 1 }, best: { name: 'Whichever is better', to: 0 } };
export const breaks = (d, white, hold = 0) => d >= 1 ? `Breaks ${Math.round(d)} m behind him` : white ? 'He is in the white water' : (d > -0.5 ? 'It breaks right beside him' : 'The break has passed him') + (hold ? `: hold ${hold < 0 ? 'left' : 'right'}` : ''); // hold: the side of the thumb on a gentle break, where nothing else gets him back ahead (40 waves: held 29 s, rested 22, turned back 20). d: metres he is ahead of it along the wave
export const waits = dir => `He goes ${dir < 0 ? 'left' : 'right'}`; // on the card before a ride. What the thumb does is said in the ride, when it is time: hints.js
export const line = (dir, turned, hold) => `${turned ? 'Other side now. ' : ''}${hold ? 'Hold' : 'Slide'} your thumb ${hold ? 'all the way ' : ''}${dir < 0 ? 'left' : 'right'} to ride along the wave`;
// What a move of the thumb does to his weight: on a foil thumb down lifts the nose and climbs, as in an aeroplane; with rise it is the other way round.
export const LEANS = { nose: (foil, rise) => `Thumb ${foil && rise ? 'up' : 'down'} puts his weight back.`, tail: (foil, rise) => `Thumb ${foil && rise ? 'down' : 'up'} puts his weight forward.` };
// With a wing and too little wind, knots: the notice on the title, or null. With a steady pull he flew 3 quarters of a minute at 14, a third of it at 13, a fifth at 12
export const FLIES = 14, calm = (kind, wind) => kind === 'wing' && Math.abs(wind) < FLIES ? { now: 'Too little wind', back: `${Math.floor(Math.abs(wind))} knots. Use 18` } : null;
// On the rope: now, and not "when it gets steep". Behind the ski he has 1.1 to 1.5 s until his moment. Earlier costs nothing, waiting costs the ride. Surf foil at Helped, off within 4 s: Steamer Lane, Pipeline and Teahupo'o, 17 waves: up to 1.2 s early 0, on time 0, .5 to 2 s late 1, never 8; Mavericks, Waimea and Jaws, 15 waves: 2, 2, 7 to 12, 15 (so it was with the help of his level; since then everybody has the full help on the rope: SAME in game.js).
export const HELP = { prone: '', offKeys: 'Space: let go', off: 'Tap anywhere to let go' /* it stands where the button was, for as long as he can: main.js */, kneel: 'Let the wing pull you, then press Stand up', flat: 'Stay on the rope: turn left and right' };
export const FLATS = { wing: 'Start here if you are new' }, FLATTEN = 'Turn left and right behind the ski'; // what practice water is good for, by board
export const notOnPad = l => !/^(Slide left or right: he turns that way|Up: weight forward\. Down: weight back|Slide down to brake with the legs)$/.test(l); // the pad itself says those
// The very first word on the card before a ride, for who has never moved the pad of one thumb: which thumb, and what it does. hand: 'Right' or 'Left', where that pad stands; lying: he paddles and gets up first, and a thumb out while he lies on the board tips him over (longboard and funboard at Rincon, 48 of 48)
export const firstWord = (hand, { lying = false, small = false } = {}) => small ? 'Push to turn' : `${hand} thumb${lying ? ', once he stands' : ''}: push left or right to turn`;
// How to play, told from the lines of the controls: on the wing each thumb with what it holds and what a move does; any other way to steer keeps its own lines. A pair is a heading and its text.
export function hands(lines) { const w = /^Keep the (left|right) thumb (down|up): the wing pulls/.exec(lines[0]), y = /sideways: he turns$|back turns him upwind$/.exec(lines[1] || ''), b = /^(Left|Right) thumb: sideways leans, (down|up): nose up/.exec(lines[2] || ''); if (!w || !y || !b) return lines; const other = v => v === 'down' ? 'up' : 'down', big = v => v[0].toUpperCase() + v.slice(1);
  return [[`${big(w[1])} thumb holds the wing`, `${big(w[2])} pulls, ${other(w[2])} eases. ${/back/.test(lines[1]) ? 'Sideways moves the wing: back and he turns into the wind, forward and he turns away from it' : 'Sideways: he turns that way, on every course'}. Lift it: no pull.`], [`${b[1]} thumb steers the board`, `Left and right to lean. ${big(b[2])}: nose up, he flies higher. ${big(other(b[2]))}: nose down, lower.`], ...lines.slice(3)]; }
// After a fall where a ski comes: what became of him, true to what happened. F: from createFetch(); wait: s since the fall. '' while there is nothing to tell.
const TIMES = n => ['', 'once', 'twice', 'three times'][n] || `${NUMBER(n).toLowerCase()} times`, NUMBER = n => ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'][n] || String(n);
export function rescued(F, wait = 0) {
  const ran = F.runs ? `The ski had to run${F.runs > 1 ? ', ' + TIMES(F.runs) : ''}.` : '', slipped = F.lost ? 'A wave washed him off the sled again.' : F.missed ? `His hands slipped off the sled${F.missed > 1 ? ' ' + TIMES(F.missed) : ''}.` : '', first = ran || slipped, n = F.waves;
  if (F.took > 0) return [first, n > 1 ? `Picked up between waves ${n} and ${n + 1}.` : n ? 'One more wave on the head, then the ski had him.' : ran ? 'Then it had him, just before the next wave.' : slipped ? 'On the next try it had him.' : F.first > 10 ? 'He was down for a while. Then the ski had him.' : 'The ski had him before the next wave.'].filter(Boolean).join(' ');
  if (F.stands) return 'He can stand here. It is too shallow for the ski.';
  if (F.gives === 'lost') return 'The driver has lost sight of him. The ski waits in the channel.';
  if (F.gives === 'board') return 'He has his board again. The ski waits in the channel.';
  if (F.says === 'in') return `${F.runs || F.missed || F.lost ? 'The ski comes in again' : 'The ski comes in'}.`;
  if (F.says === 'waits') return `${ran ? ran + ' ' : ''}The driver sees him and waits: too close to the next wave.`;
  if (n > 2 && wait > 45) return `${ran}${ran && ' '}${NUMBER(n)} waves on the head, and no ski could get in yet.`;
  return first || (n ? 'The wave was there before the ski.' : '');
}
