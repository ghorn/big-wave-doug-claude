// Where and when a ride starts. Everything here is found by asking the ocean ahead in time, through its public queries only,
// so it stays right when the waves change shape, when a place is added, or when there is no wave at all.
// Scout.plan() is a generator: the game runs it a few milliseconds per frame, while the last ride is still going on.
import { START as BEHIND } from './pocket.js'; import { CONTACT, FLOW } from '../field.js';
import { WAYS, ROWED, paddleList } from './paddles.js';
import { takes } from './parts.js';
const S = CONTACT.stride, g = 9.81, clamp = (x, a, b) => x < a ? a : x > b ? b : x, ok = (v, d) => Number.isFinite(v) ? v : d;
const N = 40, points = new Float64Array(3 * N), out = new Float64Array(S * N), flow = new Float64Array(FLOW.stride * N);
export const LEAD = { most: 3.3, tow: 1.5, prone: 0.35, short: 0.3, own: { mavericks: 1.05 } }, HURRY = ['wedge']; // how long before the lip comes he may start at most, in units of the time a drop from the height of the wave takes; and seconds on the rope or lying down before that. tow: long enough to choose when to let go; the rides after it are as long as after 0.3 s (4 waves at each of 8 breaks, thumb at rest), but for those in HURRY, where many waves then have no start: short. own: at Mavericks the wave under him at the end of the rope is 7.2 m with 1.0 s, 6.9 with 1.5 (means of 12 waves each); with 1 s or less there is no time for the line that says he may let go (ROPE in main.js). Lying down 1 s and more cost seconds of the ride at Mavericks, Teahupo'o and the Wedge
// Behind the ski on a surfboard the ski comes from farther out on the same line, so many s earlier, while the wave rises under him: time to steer on the rope (ropeline.js, docs/TOW.md). Where he then is, and how fast, is what START and LEAD say. 0: none
export const RUN = { on: true, secs: 4.5, next: 4.5, slow: 0.8, slowest: 0.6, big: [16, 18], turn: 1.2, along: 1.4, fast: 13.5, sure: 'semigun' }; // slow: share of its speed the ski comes with; slowest: on waves with a ski from 16 to 18 m/s and more, where 0.8 threw him off the rope at Nazare, 6 times in 80. turn: s in which it turns down from the way along the wave, past where his nose will point (along: so many times that angle), onto the way he really takes over the ground; on the fast waves it goes that way from the start, for there the turn threw him off once in 20 and gained nothing. fast: m/s of the ski; above it only the board that is suggested there gets this. next: after the first wave, and for the same wave again. Shorter would be less of a wait, but with 1.5 to 3 s a thumb held out threw him off the rope now and then at Nazare and Jaws: he is still on his way out when the wave comes
// Put on when the wave is chosen: finding it takes no longer. The ski starts slower, ahead of the wave, and gathers speed evenly, while the wave comes up from behind. With the speed of the wave from the start he hung high on its face all that time, and at Nazare that threw him off
const paced = v => RUN.slow + (RUN.slowest - RUN.slow) * Math.min(1, Math.max(0, (v - RUN.big[0]) / (RUN.big[1] - RUN.big[0])));
export const runIn = (P, secs, height, wayOf = s => s.heading) => { if (!P.runs) return P; const o = P.bare || { t: P.t, start: P.start }, s = o.start, mark = o.t - RUN.secs /* the same for every try at this wave: earlier.js */; if (!secs) return { ...P, t: o.t, bare: o, mark, start: s }; const way = wayOf(s, o.t), slow = paced(s.speed), more = RUN.along * (s.heading - way) * (slow - RUN.slowest) / (RUN.slow - RUN.slowest), t = o.t - secs, n = 240; let x = s.x, z = s.z; for (let i = 0; i < n; i++) { const left = (i + 0.5) * secs / n, v = s.speed * (1 - (1 - slow) * left / secs), a = way + more * Math.min(1, left / RUN.turn); x -= Math.cos(a) * v * secs / n; z -= Math.sin(a) * v * secs / n; } return { ...P, t, bare: o, mark, start: { ...s, x, z, y: height(x, z, t), speed: s.speed * slow, rides: true, way, gains: { to: s.speed, until: o.t, more, turn: RUN.turn } } }; };
export const START = { slope: 0.3, share: 0.45, heading: 0.6, along: 0.5, fast: 1.05, foil: 17, tall: 0.4, edge: 0.3 }; // slope of the face that carries a board; how far down it he starts; rad off straight in; his speed along the reef over that of the crest; his speed over what keeps him level with the crest; s that the lip may come near. From trials with a simulated thumb on the ride (tests/input/lip.pilots.mjs)
// Before a start is taken the game rides it once with no thumb (trial): secs he must stand, share of his speed he must keep, tries for one wave at most. Then the ways to start at one place: rad off straight in, how far down the face, how long before the lip at most (in times of a drop)
// Into a wave with a wing: he starts beside a wave that is still coming, far enough ahead that it reaches him where a surf foiler would let go of the rope. before: s until then; heading: rad off the way the wave runs, to the open side; speed: m/s he starts with, and pace: what he makes on the way.
// at: the places that have this start, by key. wind: knots, and dir: degrees off the way the wave runs (0 with it, as windDir in src/gust.js), of this start only: across the wave or against it he is thrown, or cannot keep up with it. From rides with simulated thumbs, 24 waves for each choice
export const INTO = { at: ['steamer'], wind: 15, dir: -10, before: 3.5, heading: 0.75, speed: 8, pace: 6.5 };
export const into = (place, kind, start) => kind === 'wing' && start === 'wave' && INTO.at.includes(place);
export const TRY = { secs: 2.2, kept: 0.75, most: 6, spare: 2 /* of them, kept for the usual places when he starts deep */, board: [[0.6, 0.45, 3.3], [0.35, 0.65, 3.3]], foil: [[0.5, 0.45, 3.3], [0.25, 0.65, 3.3]], lying: [[0.2, 0.7, 3.3], [0.4, 0.5, 3.3], [0.1, 0.55, 2.4]] };
// On a surfboard, by the key of the place and the start: tried so many seconds instead of TRY.secs. With 2.2 s one start in ten behind the ski, and up to one in two paddled into, threw him within 4 s there, whatever the thumb did (docs/CONTROLS.md)
export const LONGER = { teahupoo: { tow: 4.2, prone: 4.2 }, mavericks: { tow: 4.2, prone: 4.2 }, nazare: { tow: 4.2 }, child: 5 }; // child: the small one waits for a kind wave, whichever the place
// Behind the ski, on a surfboard: with the thumb still he drops down the face first and has the wall and the tube over him; along at once takes him past them. There the words say so.
export const STILL = ['teahupoo', 'mavericks'];
// The ski on waves it can outrun: how much faster than the wave needs it lets a surfboard go, at most, m/s; the tow speed from which on it is as before (Mavericks and Nazare: faster still and he falls); and how far round it points him instead of START.heading; down: the same where he is to drop first (STILL).
// Chosen, not measured: jet skis do more than 13 m/s. With it a thumb that watches the lip gets him into the tube at Pipeline in most rides, where without a thumb he seldom comes (docs/CONTROLS.md)
export const TOW = { more: 1.2, most: 16, upTo: 17.5, turn: 0.7, down: 0.45 };
// A soft wave carries him long before it breaks and is easily outrun. There (easy in src/breaks.js) he goes at its own speed, along it rather than down it, and starts earlier: lead takes the place of LEAD.most, the turns that of START.heading.
// But not too early: 3 rather than 6 of its times before the lip a towed rider stands 10 s rather than 8 at 100% and 7 rather than 5 at 70%, the middle one of 32 starts.
export const EASY = { least: 0.9 /* share of the size asked for: he lets the smaller ones pass, as they soon leave him behind */, most: 6, along: 0.75, board: [[0.9, 0.25, 3], [0.75, 0.4, 6], [0.6, 0.45, 6]], lying: [[0.9, 0.35, 4.5], [0.7, 0.35, 6], [0.5, 0.45, 5]] };
// Where a wave is hollow the player may ask to start deep: so many metres nearer to where it breaks first than the place from which the lip leaves him the longest run. By the key of the place; a place that is not here has no such choice. Pipeline has none on purpose: whoever watches the lip there gets into the tube twice as often from the usual start (docs/CONTROLS.md)
export const DEEP = {}; // at Teahupo\u02bbo, the only place that had it, every start is at the peak now: PEAK
export const HOLLOW = ['teahupoo']; // where the words speak of the tube from the start
// Where a ride begins behind the ski, or pushed: where surfers take off, at the peak (docs/TAKEOFF.md), not where the lip leaves him the longest run, which was out on the shoulder, 55 to 107 m from it. On a surfboard, at: m along the wave from where it breaks first, tried in this order; most: in place of LEAD.most.
// Judged at Expert by simulated players who steer: does he get down the face, turn at the bottom and stand on the wall. As often as before at most places, more in the tube at Pipeline and Waimea, harder at Mavericks and the Wedge (docs/TAKEOFF.md)
export const PEAK = { // on the rope he goes 8 to 13 m farther along before he lets go
  teahupoo: { at: [2, -4, 8, 14], most: 2.4 }, // "You have to put yourself under the lip" (Gerry Lopez). Later (1.6) and the still thumb is caught in the drop, earlier (3.3) and he has lost his speed when the lip comes
  mavericks: { at: [0, 5, 10, 20], most: 3.3 }, pipeline: { at: [0, 5, -4, 10], most: 3.3 }, wedge: { at: [5, 3, 8], most: 2.4 }, waimea: { at: [5, 0, 12], most: 1.6 },
  sunset: { at: [10, 0, 25, 40], most: 1.6 }, steamer: { at: [10, 0, 20, 30], most: 2.4 } /* Middle Peak */, rincon: { at: [10, 0, 20, 30], most: 2.4 } /* where the wave first breaks here, off the mouth of the creek: Rivermouth. Indicator lies farther up, where this sea has no wave; from the top of the Cove most of the wall is behind him */,
  jaws: { at: [10, 0, 20], most: 1.8 }, nazare: { at: [10, 0, 20], most: 3.3 } }; // Nazaré is the hardest from there; let go nearer to the lip it is no better. Mavericks at the very peak first: 0 m carried him better than 10 on 18 waves of 72, worse on 8. Jaws nearer than the 3.3 of before: he falls more often in the drop (stood in 87 of 144, 116 before), but has the wall in 33 instead of 5
// Paddling into a wave for real: he lies in front of a wave that is still coming, goes no faster than arms go, strokes, and the wave takes him along or passes under him. Nothing helps him.
// speed: m/s he starts with, about what those strokes hold on flat water. caught: he has the wave when he goes at this share of its speed over the ground, and at more than glide m/s through the water. Without the second he only goes up and down with it: near a high crest the water itself moves fast.
// Being carried is not enough. With arms alone he gets in only when the wave is steep, about 3 s before the lip, and then needs 2 s to come round; straight in, the white water had him after 4 to 7 s whatever the thumb did. So he lies some way along the wave, turned along it, and only on the waves listed in paddles.js. There he must stay up for secs with the thumb held half way along the wave: line and lean are what the controls make of that thumb.
// tries: so many waves of the list are ridden to check them, then he gets the usual start. Checked with Learn at every setting: paddling in is the same for all
// Where nobody gets into a wave with his arms, from this size on: the wave runs at 38 to 69 km/h there, he paddles at 5, and none of the 14 ways in of paddles.js brought him to his feet (14 waves at size 1, 1 of them at Teahupo\u02bbo). Smaller ones keep the start they have.
export const TOWED = { teahupoo: 1, jaws: 1, nazare: 1 }, towed = (place, size) => size > (TOWED[place] ?? Infinity) - 0.01;
export const PADDLE = { tries: 2, again: 6 /* tries when the list has begun again */, speed: 1.5, caught: 0.85, glide: 3, line: 0.59, lean: 0.25, secs: 8, gets: 2 }; // gets: s he must stand on a way that is counted from the peak
// Behind the ski the wave has him when he goes toward the shore as fast as it does (pace: share of its speed) and stands on its slope, in water that rises. slope: down the way he goes, over the last secs; rise: m/s. All of it for holds s: at the start he still has the speed the ski came with.
// Let go from then on he rides on as long as from the usual moment; docs/TOW.md has the numbers
export const LIFT = { pace: 1, slope: 0.08, rise: 0.5, secs: 0.5, holds: 0.6 };
export const lifts = (speed, crest, slope, rise) => speed > LIFT.pace * crest && slope > LIFT.slope && rise > LIFT.rise;
// Which waves come first in a visit; after them they come as they come. By place, start and board, then by the size slider in hundredths. He only lets the ones between them pass: the waves, the start and the ride are the same as ever. docs/LADDER.md
export const FIRST = {
  'steamer tow longboard': { 70: [3, 10, 13], 100: [6, 7, 8], 120: [7, 8, 12] },
  'rincon tow funboard': { 70: [3, 8, 11], 100: [3, 8, 11] },
  'sunset tow semigun': { 85: [9, 13, 14], 100: [6, 9, 13], 120: [6, 9, 10] },
};
// The next of them after wave last. Only in the sea they were chosen in: another period, swell or seed has other waves.
export const firstOf = ({ key, s, def }, { kind, start, gear, side, deep }, last = -1) => kind === 'surf' && !side && !deep && s && s.seed === 1 && s.sets === 1 && !s.swell && s.period === def.period && s.angle === def.angle && s.hollow === def.hollow ? FIRST[`${key} ${start} ${gear}`]?.[Math.round(100 * s.size)]?.find(w => w > last) : undefined;
export const EARLY = [0.7, 0.85]; // share of the wave's own speed at which he gets up at once, tried in this order before the start as it stands in the list. The sooner he stands the higher he is on the face (user, release 40: "standing on the upper part of the wave"). At Sunset .4 s after .85 he was at 29 % of its height 1.5 s after he stood, at once 54 %, and from .7 on 76 %
export const carried = (ride, plan) => ride.U > PADDLE.glide && (ride.info.speed || 0) > (plan.caught ?? PADDLE.caught) * plan.crest; // the wave has him: from now on he can stand up
export const PRONE = { speed: 0.88 }; // lying down he starts a little slower than the wave
export const PACE = { limit: 2.05, least: 2.5, tall: 0.6 }; // fastest pace along the shore that a rider can follow, as speed over that of the crest; seconds of wall that make a wave worth going for; how high the crest must still be where it breaks, as a share of the peak's

// Breaks where he may choose to which side he rides: on the others one side is hardly ever there. Of 40 waves with a side to ride, right / left: Pipeline 31 / 32, Nazaré 12 / 36, Mavericks 37 / 19 (docs/CONTROLS.md)
export const BOTH = ['pipeline', 'nazare', 'mavericks', 'jaws'], WAIT = 6; // WAIT: so many waves more are read for the side he wants
// Breaks where he is only ever sent to the side the wave is known for. At the Wedge the other way runs at the jetty, where the wall comes down all at once.
export const ONE_WAY = ['wedge', 'rincon', 'sunset'];
// Where the wave dies out slowly in a channel the lip leaves him the most time right at the end, and he would start where the ride is over: there, how much of the breaking wave, as a share, must still lie before him
export const AHEAD = { sunset: 0.6 };
// Behind the ski, on a surfboard, at a long soft wall: share: the same for him; most: the place of LEAD.most. The usual 3 s before the lip he ran on to 5 s and more ahead of it, out on the shoulder, and the wave went away under him.
// Sunset, 24 waves, thumb held at .35, .6 and 1 and two players who steer: over before 16 s in 45 rides of 100 before, in 11 with this; the middle one stands 52 s instead of 24
export const NEAR = { sunset: { share: 0.8, most: 2 } };
// How high a wave must be where it breaks first, as a share of the size asked for, to be more than one of the small ones between the sets. Most are 0.3 to 0.55; of 12 in a row two lie below at Pipeline and at Nazaré, one at Jaws, none elsewhere
export const SMALL = 0.24;
// Behind the ski at Nazaré he lets go lower on the face, with a third of it below him instead of half: so he fell less often as he turned. Seeds 33 to 37, 600 rides at Expert: stood for more than 2 s in 447 instead of 421, on the wall in 196 instead of 175.
// With the ski no faster than the wave as well (0.97 for START.fast) it was 469 and 188, but then lifts() never says that the wave has him. Faster and more along was worse (docs/TAKEOFF.md)
export const LOW = { at: ['nazare'], board: [[0.35, 0.65, 3.3], [0.35, 0.75, 3.3]] };
export const MORE = 3; // so many waves more are tried at the peak behind the ski when he does not get down the first
export const PEELS = 2.5, FAIR = 0.3; // FAIR: as SMALL, for the wave that is taken at once; a smaller one only if there is no other
export const MOST = 7; // waves read at most in one search
export const MADE = { at: 40, near: 2, share: 0.75 }; // s after the start of the wave; clock units ahead of the lip, unless the player sets them; how far down the front he begins, 0 crest, 1 foot. All chosen
export class Scout {
  constructor(field) { this.use(field); }
  use(field) { // call again after every change of place, size or wind
    this.f = field; const s = field.s || {}, d = field.def || {}; this.size = ok(d.scale, 2) * ok(s.size, 1); this.period = ok(s.period, ok(d.period, 10)); this.reach = ok(d.reach, 120); this.open = !!field.open; this.easy = !!d.easy; this.most = d.easy ? EASY.most : LEAD.most; this.guess = Math.sqrt(g * this.size); this.seen = { waves: 0, tries: 0, wave: false }; this.tu = Math.sqrt(this.size / g); this.asked = 0;
  }
  // A row of n points along x at one z and time. top: highest sheet; otherwise the lowest sheet, with any roof over it.
  row(x0, dx, n, z, t, top) { for (let i = 0; i < n; i++) { points[3 * i] = x0 + dx * i; points[3 * i + 1] = top ? 1e3 : -1e3; points[3 * i + 2] = z; } this.asked += n; if (top && this.f.tops) return this.f.tops(points, t, out, n); /* whoever asks for the top reads heights alone */ this.f.contactMany(points, t, out, n, 0.5, flow); return out; }
  height(x, z, t) { this.row(x, 0, 1, z, t, true); return out[CONTACT.y]; }
  // The highest water near x: the crest of the wave that is there.
  crest(x, z, t, half, step) {
    let n = Math.min(N, Math.ceil(2 * half / step) + 1), from = x - half, best = x, high = -1e9; const d = 2 * half / (n - 1);
    this.row(from, d, n, z, t, true); for (let i = 0; i < n; i++) if (out[i * S] > high) { high = out[i * S]; best = from + d * i; }
    this.row(best - d, d / 4, 9, z, t, true); for (let i = 0; i < 9; i++) if (out[i * S] > high) { high = out[i * S]; best += 0; this.at = best = best - 0; } let b = best; for (let i = 0; i < 9; i++) if (out[i * S] >= high) b = best - d + d / 4 * i;
    this.high = high; return b;
  }
  // What the front of the wave is doing: steepest drop, and whether the lip already hangs over the water. This is what "breaking" means here.
  front(c, z, t) { const n = 16, d = this.size * 1.1 / (n - 1); this.row(c - 0.1 * this.size, d, n, z, t, false); let steep = 0, roof = false, turb = 0; for (let i = 0; i < n; i++) { if (out[i * S + CONTACT.roof] < 1e9) roof = true; turb = Math.max(turb, flow[i * 2 + 1]); if (i) steep = Math.max(steep, (out[(i - 1) * S] - out[i * S]) / d); } this.steep = steep; this.turb = turb; return roof || steep > 1.6; }

  // Reads wave i along the reef: where it starts to break, and how that point runs away to each side. Returns null if it never breaks.
  *read(i, mid = this.easy ? ok(this.f.wave(i).dx, 0) : 0 /* where along x: over a gentle slope small waves break far further in */) {
    const f = this.f, w = f.wave(i), H = this.size, C0 = this.guess, z0 = ok(w.zp, 0), T = w.T, step = 0.14 * H, half = Math.min(0.45 * this.period * C0, 19 * step * 4);
    let x = 0, high = -1e9; for (let q = mid - half; q <= mid + half; q += 36 * step) { const c = this.crest(q + 18 * step, z0, T, 18 * step, step); if (this.high > high) { high = this.high; x = c; } yield; }
    const gap = 1.6 * this.tu, before = this.crest(x - gap * C0, z0, T - gap, 0.6 * H, step), C = clamp((x - before) / gap, 0.5 * C0, 1.6 * C0), dz = this.reach / 14, late = this.easy ? Math.max(7 * this.tu, 3.5 * dz / C) : 7 * this.tu, dt = 0.32 * this.tu, tb = new Map(), cx = new Map(), up = new Map();
    // The first moment at the middle, then outward, each column starting a little before its neighbour's moment.
    const find = function* (z, t, x, until) { let c = x; for (; t < until; t += dt) { c = this.crest(c, z, t, 0.45 * H, 0.09 * H); if (this.front(c, z, t)) { let a = t - dt, b = t, q = c; for (let n = 0; n < 4; n++) { const m = (a + b) / 2; yield; const e = this.crest(q - C * (b - m), z, m, 0.2 * H, 0.05 * H); if (this.front(e, z, m)) { b = m; q = e; } else a = m; } this.cx = q; this.tall = this.high; return b; } c += C * dt; yield; } return NaN; }.bind(this);
    const a = yield* find(z0, T - 2.4 * this.tu, x - 2.4 * this.tu * C, T + (this.easy ? 10 : 5) * this.tu); yield; if (!(a > 0 || a < 0)) return mid !== ok(w.dx, 0) ? yield* this.read(i, w.dx) /* not here: then where the wave itself says it breaks. At Jaws at half size that is 150 m further in, and none was found */ : null; tb.set(0, a); cx.set(0, this.cx); up.set(0, this.tall);
    for (const s of f.def?.back < 0 ? [w.dir] /* a point: on its far side the wave has broken long before, faster than anybody rides */ : [1, -1]) for (let k = s; Math.abs(k) <= 15; k += s) { const t = tb.get(k - s) - 3 * dt, near = this.crest(cx.get(k - s) - 3 * dt * C, z0 + k * dz, t, 1.2 * H, 0.1 * H), q = yield* find(z0 + k * dz, t, near, tb.get(k - s) + late); yield; if (!Number.isFinite(q)) break; tb.set(k, q); cx.set(k, this.cx); up.set(k, this.tall); }
    let peak = 0; for (const [k, t] of tb) if (t < tb.get(peak)) peak = k;
    for (const s of [1, -1]) for (let k = peak + s, out = false; tb.has(k); k += s) if (out ||= up.get(k) < PACE.tall * up.get(peak)) { tb.delete(k); cx.delete(k); } // where the wave runs out small, as past the reef at Teahupoo, it breaks on for long, but that is no ride
    const side = s => { // how long the break can be followed to this side
      let k = peak, hold = 0; // pace over up to four columns, so one early one does not end a good wall
      while (tb.has(k + s)) { let far = 1; while (far < 4 && tb.has(k + (far + 1) * s)) far++; const v = far * dz / Math.max(1e-3, tb.get(k + far * s) - tb.get(k)); if (Math.hypot(v, C) > PACE.limit * C && Math.abs(k + s - peak) > 2) break; k += s; hold = tb.get(k) - tb.get(peak); }
      return { s, hold, end: z0 + k * dz, pace: hold ? Math.abs(k - peak) * dz / hold : 0 }; };
    const R = side(1), L = side(-1), fav = w.dir || 0, best = fav && ONE_WAY.includes(f.key) ? fav > 0 ? R : L : R.hold * (fav > 0 ? 1.6 : 1) > L.hold * (fav < 0 ? 1.6 : 1) ? R : L, // the side the break is known for wins unless the other is much longer
      at = (z, map) => { const k = (z - z0) / dz, a = Math.floor(k), b = a + 1, u = map.get(a), v = map.get(b); return u === undefined ? v : v === undefined ? u : u + (v - u) * (k - a); };
    return { i, T, C, name: w.name || '', dir: best.s, hold: best.hold, end: best.end, pace: best.pace, height: up.get(peak) /* where it breaks first: past its end it is flat, and read there many a good wave was let go by as a small one */, peak: z0 + peak * dz, first: tb.get(peak), breaks: z => at(z, tb), crestAt: z => at(z, cx), columns: tb.size, sides: { 1: R, [-1]: L }, dz, from: z0 + Math.min(...tb.keys()) * dz, to: z0 + Math.max(...tb.keys()) * dz };
  }
  // The place on a wave front at (z, t): between the crest and the trough, where the slope is right for a start.
  place(c, z, t, share) { // share: how far down the front, 0 crest, 1 foot
    const n = 30, d = this.size * 2 / (n - 1); this.row(c, d, n, z, t, true); let low = 1e9, foot = n - 1; for (let i = 0; i < n; i++) if (out[i * S] < low - 0.02 * this.size) { low = out[i * S]; foot = i; } const top = out[0], y = top - share * (top - low); let i = 1; while (i < foot && out[i * S] > y) i++; const u = out[(i - 1) * S], v = out[i * S]; this.low = low; this.top = top;
    return c + d * (i - 1 + clamp((u - y) / Math.max(1e-6, u - v), 0, 1));
  }
  // How fast the crest runs near z at time t: the middle one of three places, so that chop does not count.
  *pace(c, z, t, C) { const H = this.size, D = 2 * this.tu, v = []; for (const d of [-0.4, 0, 0.4]) { const a = this.crest(c, z + d * H, t, 0.6 * H, 0.05 * H), b = this.crest(a + C * D, z + d * H, t + D, 0.7 * H, 0.05 * H); v.push((b - a) / D); yield; } v.sort((a, b) => a - b); return clamp(v[1], 0.8 * C, 1.2 * C); }
  // How long before the lip the face at z is first steep enough to carry a board: going back in time from the lip.
  *lead(r, z, most = this.most) { const tb = r.breaks(z), c0 = r.crestAt(z), dt = 0.5 * this.tu; let good = dt; for (let q = dt; q <= most * this.tu; q += dt) { const c = this.crest(c0 - q * r.C, z, tb - q, 0.5 * this.size, 0.08 * this.size); yield; if (this.fall(c, z, tb - q) < START.slope) break; good = q; } return good; }
  // The steepest stretch of the front, a third of the wave's height long, so that chop does not count.
  fall(c, z, t) { const n = 25, d = this.size * 2 / (n - 1), m = Math.max(2, Math.round(this.size / 3 / d)); this.row(c, d, n, z, t, true); let most = 0; for (let i = m; i < n; i++) most = Math.max(most, (out[(i - m) * S] - out[i * S]) / (m * d)); return most; }
  // Seconds from time t at z until the lip catches someone who runs along the reef to side s at speed v. Past the last place that breaks nothing chases him, but there is no wall either: the ride ends there.
  room(r, z, t, s, v) { for (let q = 0; q < 60; q += 0.25) { const at = z + s * v * q; if (at < r.from || at > r.to) return q; if (r.breaks(at) - t - q < START.edge) return q; } return 60; }
  // Does it peel from its peak, or come down all at once? Whoever starts at the peak needs a wave of the first kind: the lip may run along it PEELS times as fast as the crest comes in, over 70 m or most of the wall. Of the makeable ones he takes the first, not the one with the longest wall
  peels(r) { const s = r.places[0].dir, d = Math.min(70, 0.8 * Math.abs(r.sides[s].end - r.peak)); return r.breaks(r.peak + s * d) - r.breaks(r.peak) > d / (PEELS * r.C); }
  // The best place on wave r: { z, dir, lead, room }, best first. Only sides to which the break really runs. On a gentle point only the side it is known for: out past the point the water is deep and it breaks so slowly that the lip leaves him the most time there, but that way he rides away from the wall (Steamer Lane is a right).
  *best(r, wish, near = null) {
    const v = (this.easy ? EASY.along : START.along) * r.C, fav = wish || this.f.wave(r.i).dir || 0, lead = yield* this.lead(r, r.peak, near?.most), all = []; yield;
    for (let z = r.from; z <= r.to; z += r.dz / 2) { for (const s of [1, -1]) { const S = r.sides[s]; if (wish && s !== wish || (this.easy || ONE_WAY.includes(this.f.key)) && s !== (fav || s) || S.hold <= 0 || s !== r.dir && S.hold < 0.5 * r.hold || s * (z - S.end) >= 0 || s * (S.end - z) < (near?.share ?? AHEAD[this.f.key] ?? 0) * Math.abs(S.end - r.peak)) continue; const room = this.room(r, z, r.breaks(z) - lead, s, v); all.push({ z, dir: s, lead, room, worth: room * (s === fav ? 1.3 : 1) }); } yield; }
    return all.sort((a, b) => b.worth - a.worth || Math.abs(a.z - r.peak) - Math.abs(b.z - r.peak)); }
  // The next ride at or after time t. kind: surf | surffoil | wing. start: prone | tow | kneel | stand. After last (a wave number) if given. wish: 1 or -1 for a side, if he wants one: then he waits for a wave that runs to it, and takes the other side only if none of them does.
  // room: seconds this wave gives someone who goes along it as fast as he can. So long, and no longer, the lip stays behind him.
  *plan(t, kind, start, last, { wish = 0, trial = null, deep = 0, secs = TRY.secs, short = false, strokes = '', shoulder = false, more = MORE } = {}) { const peak = !shoulder && kind === 'surf' && PEAK[this.f.key]; /* shoulder: the usual start of before, from which the ways of paddles.js are measured */
    if (kind === 'surf' && start === 'prone' && typeof strokes === 'string' && strokes && trial && !this.open && this.f.wave && ROWED.includes(this.f.key) && takes('surf', strokes, 'tow')) {
      const list = paddleList(this.f.key, strokes, this.f.s?.size ?? 1);
      if (list) {
        const P = (yield* this.paddle(list, t, kind, start, last, { wish, trial })) || (yield* this.paddle(list, 0, kind, start, -1, { wish, trial, tries: PADDLE.again }));
        if (P) return P;
      }
      // A failed search must never put the rider straight into a glide. Show the real tow on the ready screen.
      const tow = yield* this.plan(t, kind, 'tow', last, { wish, trial, secs });
      return { ...tow, paddleMiss: true };
    }
    if (this.f.def?.made && kind !== 'wing') return this.made(kind, start);
    if (kind === 'wing' && start === 'wave' && !this.open && this.f.wave) return yield* this.into(t, last);
    if (this.open || kind === 'wing' || !this.f.wave) return yield* this.flat(t, kind, start);
    const seen = this.seen = { waves: 0, tries: 0, wave: false }; /* how far this search is: waves read, starts ridden, and whether the wave is chosen */ let i = Math.floor(t / this.period) - 1, best = null, small = null, n = 0; const extra = (start === 'tow' && (short || HURRY.includes(this.f.key)) ? LEAD.short : (start === 'tow' && LEAD.own[this.f.key]) || LEAD[start]) || 0, run = start === 'tow' && kind === 'surf' ? RUN.secs : 0; while (this.f.wave(i).T < t + (this.most + 1) * this.tu + extra + run + 0.5 || i <= last) i++;
    for (; n < MOST + (wish ? WAIT : 0); n++, i++) { seen.waves = n; const r = yield* this.read(i); if (!r) continue; r.places = yield* this.best(r, wish, start === 'tow' && kind === 'surf' && NEAR[this.f.key]); if (!r.places.length) continue; r.room = r.places[0].room; if (r.height < (this.easy ? 0.1 : SMALL) * this.size || this.easy && this.f.wave(i).L < EASY.least * this.size) { small ||= r; continue; } // the small ones between the sets only if there is nothing else; on a gentle break that is more of them: they leave him behind within seconds, and he lets them pass
      if (!best || (!peak || this.peels(r) === this.peels(best) ? r.room > best.room : this.peels(r))) best = r; if (r.room > Math.max(PACE.least, 5 * this.tu) && (!peak || this.peels(r) && r.height > FAIR * this.size)) { best = r; break; } }
    if (!best && wish) return yield* this.plan(t, kind, start, last, { trial, deep, secs, short, shoulder }); best ||= small; if (!best) return yield* this.flat(t, kind, start);
    seen.wave = true; const H = this.size, low = !!peak && start === 'tow' && LOW.at.includes(this.f.key), board = low ? LOW.board : TRY.board, r = best, foil = kind === 'surffoil', lying = start === 'prone', need = C => START.fast * C / Math.cos(START.heading), easy = this.easy && !lying && !foil, quick = start === 'tow' && !foil && !easy && need(r.C) < TOW.upTo; let P = null, tested = 0; const most = deep ? TRY.most - TRY.spare : TRY.most, places = peak ? [...peak.at.map(d => ({ ...r.places[0], z: r.peak + r.places[0].dir * d, lead: Math.min(r.places[0].lead, peak.most * this.tu) })).filter(q => q.z >= r.from && q.z <= r.to), ...r.places.slice(0, 16).map(q => ({ ...q, far: true }))] /* the last ones only if he can lie or be towed at none of the first: better those than no wave */ : deep ? [...r.places.map(q => ({ ...q, z: q.z - q.dir * deep, deep: true })).filter(q => q.z >= r.from && q.z <= r.to).slice(0, 16), ...r.places.slice(0, 8)] /* the last ones are not deep: better those than no wave */ : r.places.slice(0, 24);
    for (const q of places) { // the places in order of the time they give, each in a few ways; the first that carries him is taken
      if (P && P.good || tested >= TRY.most || q.far && P) break; if (q.deep && tested >= most) continue; const { z, dir: s } = q, tb = r.breaks(z);
      for (const [turn, share, early] of lying ? this.easy ? EASY.lying : TRY.lying : foil ? TRY.foil : easy ? EASY.board : quick ? [[STILL.includes(this.f.key) ? TOW.down : TOW.turn, 0.45, 3.3], ...board.slice(1)] : board) {
        const t0 = tb - Math.min(q.lead, early * this.tu) - extra; if (t0 - run < t) continue; let c = r.crestAt(z) - (tb - t0) * r.C; c = this.crest(c, z, t0, 0.7 * H, 0.05 * H); const x = this.place(c, z, t0, share), height = this.top - this.low; this.row(x, 0, 1, z, t0, true); const y = out[CONTACT.y], w = 0.15 * H, here = (this.height(x - w, z, t0) - this.height(x + w, z, t0)) / (2 * w); yield;
        if (here < START.slope / 2 || height < START.tall * r.height) continue; // chop has made it flat just here, or there is hardly a wave yet
        this.row(x, 0, 1, z, t0, false); const deep = out[CONTACT.depth]; if (out[CONTACT.roof] < 1e9 || flow[1] > 0.5 || deep < 0.5 + 0.1 * H) continue; // never under a lip, in white water or over bare reef
        const C = yield* this.pace(c, z, t0, r.C); yield; const heading = s * turn, speed = quick ? Math.max(START.fast * C / Math.cos(heading), Math.min(TOW.more * need(C), TOW.most)) : Math.min(lying ? PRONE.speed * C / (this.easy ? Math.cos(heading) : 1) : START.fast * C / Math.cos(heading), foil ? START.foil : 1e9);
        const plan = { open: false, deep: !!q.deep, pit: !!peak && !q.far && HOLLOW.includes(this.f.key), wave: r.i, name: r.name, dir: s, t: t0, release: t0 + extra, breaks: tb, room: q.room, lead: tb - t0 - extra, until: Math.max(r.breaks(r.end), t0 + q.room) + 4 * this.tu, crest: C, pace: r.pace || C, hold: r.hold, height, peak: r.peak, end: r.sides[s].end, start: { x, y, z, heading, speed, start }, good: !trial, stood: 0, secs }; if (run) plan.runs = true; if (peak && start === 'tow') plan.bold = true;
        if (!trial) { P = plan; break; } const u = yield* trial(plan); seen.tries = ++tested; plan.stood = u.stood; plan.kept = u.kept * speed / Math.min(speed, START.fast * C / Math.cos(heading)); /* of the speed the wave needs, not of what the ski gave him on top */ plan.good = u.stood >= secs - 0.01 && plan.kept >= TRY.kept; const worth = p => Math.min(p.stood, secs) + p.kept; if (!P || plan.good || worth(plan) > worth(P)) P = plan; if (plan.good || tested >= (q.deep ? most : TRY.most)) break;
      }
    }
    if (P) P.tested = tested;
    if (peak && start === 'tow' && trial && P && !P.good && more > 0) { const w = p => Math.min(p.stood, secs) + p.kept, Q = yield* this.plan(t, kind, start, r.i, { wish, trial, deep, secs, short, more: more - 1 }); if (!Q.open && w(Q) > w(P)) P = Q; } // nobody gets down this one: the next
    if (!P && start === 'tow' && !short && !HURRY.includes(this.f.key)) return yield* this.plan(t, kind, start, last, { wish, trial, deep, secs, short: true, shoulder }); /* a small wave has no face yet so early: then the short rope */ return P || (yield* this.flat(t, kind, start));
  }
  // A wave that a machine pulls (made in src/breaks.js) is the same everywhere and for ever, so nothing is searched and every start is alike: MADE.at s after the wave began, near clock units ahead of the lip, and just as fast and in the same direction as the shape itself runs along the canal. Whoever holds that has the whole picture stand still.
  made(kind, start) {
    const f = this.f, w = f.wave(1), run = f.C / f.tan /* m/s along the canal */, near = clamp(ok(f.s.near, MADE.near), 0.3, 8), t = w.T + MADE.at, tb = t + near * this.tu, z = w.zp + w.dir * run * (tb - w.T), c = this.crest(f.C * (t - w.T) + w.dx, z, t, 1.5 * this.size, 0.05 * this.size), x = this.place(c, z, t, MADE.share), height = this.top - this.low; this.row(x, 0, 1, z, t, true); const y = out[CONTACT.y];
    return { open: false, deep: false, wave: 1, name: w.name, dir: w.dir, t, release: t, breaks: tb, room: 60, lead: tb - t, until: t + 0.8 * w.reach / run, crest: f.C, pace: f.C, hold: 60, height, peak: w.zp, end: w.zp + w.dir * w.reach, start: { x, y, z, heading: w.dir * Math.atan(1 / f.tan), speed: Math.hypot(f.C, run), start }, good: true, stood: 9, kept: 1, tested: 0, secs: TRY.secs };
  }
  // The next wave of the list; what his strokes make of it decides. null: none is left, or he gets into none of those tried.
  *paddle(list, t, kind, start, last = -1, { wish, trial, tries = PADDLE.tries }) {
    let n = 0; for (const [i, way] of list) {
      const from = this.f.wave(i).T - WAYS[way][1] - 1; if (i <= last || from < t) continue; if (n++ >= tries) return null;
      const q = yield* this.plan(Math.min(from, this.f.wave(i).T - (this.most + 1) * this.tu - 1.2), kind, start, i - 1, { wish, shoulder: true }); if (q.open || q.wave !== i) continue; const r = yield* this.read(i); if (!r) continue; const seen = this.seen; seen.wave = true; seen.tries = n - 1;
      const P = yield* this.paddleAs(q, r, WAYS[way], trial); if (P && P.t >= t) { P.tested = n; return P; }
    }
    return null;
  }
  // One way into the wave of the plan q, r what is read of it. null: he cannot lie there, or does not stay up.
  *paddleAs(q, r, [turn, before, back, along, late, peak], trial) {
    const secs = peak ? PADDLE.gets : PADDLE.secs, H = this.size, z = (peak ? r.peak : q.start.z) + q.dir * along, tb = r.breaks(z), t0 = tb - before; if (!(t0 > 0)) return null; const x = r.crestAt(z) - before * r.C + back * before * (r.C - PADDLE.speed); yield; this.row(x, 0, 1, z, t0, false); if (out[CONTACT.roof] < 1e9 || flow[1] > 0.5 || out[CONTACT.depth] < 0.5 + 0.1 * H) return null;
    const y = out[CONTACT.y]; for (const [caught, wait] of [...EARLY.map(c => [c, 0]), ...(late > 0 ? [[PADDLE.caught, late]] : [])]) { const plan = { ...q, paddle: true, t: t0, release: tb, breaks: tb, lead: before, late: wait, caught, crest: r.C, start: { x, y, z, heading: q.dir * turn, speed: PADDLE.speed, start: 'prone' }, good: false, secs }, a = yield* trial(plan); plan.stood = a.stood; plan.kept = a.kept; plan.good = a.stood >= secs - 0.01; if (plan.good) return plan; } return null;
  }
  *into(t, last) {
    const q = yield* this.plan(t + INTO.before, 'surffoil', 'tow', last, { short: true }); if (q.open) return yield* this.flat(t, 'wing', 'stand'); const s = q.start, e = q.release - q.t, a = q.dir * INTO.heading, r = INTO.pace * INTO.before;
    const x = s.x + s.speed * Math.cos(s.heading) * e - r * Math.cos(a), z = s.z + s.speed * Math.sin(s.heading) * e - r * Math.sin(a), at = q.release - INTO.before;
    return { ...q, into: true, t: at, release: at, meets: q.release, start: { x, y: this.height(x, z, at), z, heading: a, speed: INTO.speed, start: 'stand' } };
  }
  // Water without a wave to catch: the calmest of a few places over the next minute and a half, deep enough, with the wind across.
  *flat(t, kind, start) {
    if (this.f.table) { const F = this.f, y = 0; return { open: true, behind: true, wave: null, name: '', dir: F.side, t, until: Infinity, release: t, room: Infinity, crest: 0, pace: 0, hold: 0, height: 0, peak: 0, end: 0, start: { x: -BEHIND.back, y, z: F.side * BEHIND.out, heading: (F.def.wake.heading || 0) + F.side * BEHIND.heading, speed: F.U, start } }; } // behind a boat, which is there at that time: game.place()
    const f = this.f, R = this.reach, spots = this.open || !f.wave ? [[0, 0]] : []; if (!spots.length) for (const z of [1.5, -1.5, 2.2, -2.2]) for (const x of [-1.6, -0.9, -0.3]) spots.push([x * R, z * R]);
    let best = null, low = Infinity; for (const [x, z] of spots) { if (spots.length === 1) { best = spots[0]; break; } let hi = -1e9, lo = 1e9, bad = 0; for (let q = 0; q < 24; q++) { this.row(x, 0, 1, z, t + q * 3.7, false); hi = Math.max(hi, out[0]); lo = Math.min(lo, out[0]); if (out[CONTACT.roof] < 1e9 || flow[1] > 0.5) bad++; if (out[CONTACT.depth] < 3) bad += 9; } yield; const score = hi - lo + 5 * bad; if (score < low) { low = score; best = [x, z]; } }
    const [x, z] = best, y = this.height(x, z, t); return { open: true, wave: null, name: '', dir: 1, t, until: Infinity, release: t, room: Infinity, crest: 0, pace: 0, hold: 0, height: 0, peak: z, end: z, start: { x, y, z, heading: 0, speed: start === 'tow' ? 7 : start === 'stand' ? 8 : 2, start } };
  }
}
export const finish = g => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
// Heading for a wing: wind from the side and a little from behind, so that he starts running with the small waves instead of being rolled by them, to whichever side leads away from a direction [x, z]: the land, or on open water the sun, whose glare hides the sea. wind: [u, v, w].
// The front foot for a wing at a start, 1 left, -1 right: his back is to the wind, as a wing foiler begins. From the start alone, so that a replay and a film have the same.
export const footOf = (wind, heading) => Math.cos(heading) * wind[2] - Math.sin(heading) * wind[0] >= 0 ? 1 : -1;
export const reach = (wind, from) => { const [x, z] = from || [1, 0], a = Math.atan2(wind[2], wind[0]), p = a + Math.PI / 3, q = a - Math.PI / 3; return Math.hypot(wind[0], wind[2]) < 0.2 ? Math.PI / 2 : Math.cos(p) * x + Math.sin(p) * z <= Math.cos(q) * x + Math.sin(q) * z ? p : q; };
