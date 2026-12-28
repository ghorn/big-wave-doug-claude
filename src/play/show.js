// The ride behind the title: a real one, on the picked wave with the picked board, ridden ahead of time a little in every frame and then shown like a replay. It stops before he falls, so the title never shows a fall.
// It has a Game of its own, so it takes nothing from the player's: the next start stays his.
import { Game } from './game.js'; import { createReplay } from './replay.js';
const CUT = 0.8, LEAST = 2.5, MOST = 11, TRIES = 4; // s before the end that it is cut; shortest that is worth showing; longest; starts tried before the best of them is taken
const calm = kind => ({ roll: 0, fore: 0, crouch: 0.4, twist: 0, hip: 0, wingYaw: 0, wingTilt: 0, hand: 0, sheet: kind === 'wing' ? 0.6 : 0, action: 0, look: null, line: kind === 'surf' ? 0 : null, assist: { G: 1, B: 1, H: 1, S: 0.6 } });
// Three ways to look at him, all close: low in front of him with the wave behind, beside him, and from over the shoulder of the wave. dir: the way he rides along the wave. The numbers are metres toward the shore, up, and along.
const VIEWS = [{ eye: [5.5, 1.5, 6.5], to: [4.6, 1.2, 4.2] }, { eye: [8, 2.6, 0.5], to: [7, 2.2, 3.5] }, { eye: [3, 3.4, 10], to: [4, 2.4, 7] }];
// With the hand wing: from the side the wind comes from, from ahead of him to abeam, for there the sail stands behind him and never in front. from, to: radians round him from his nose; up: metres.

const CLEAR = [{ from: 0.85, to: 1.35, up: 1.2 }, { from: 1.9, to: 1.4, up: 1.6 }, { from: 1.1, to: 1.6, up: 0.9 }];
function beside(n, k, pose, wave, aspect) {
  const V = CLEAR[n % CLEAR.length], c = pose.rider.com, g = pose.wing.p, q = pose.board.q, nose = Math.atan2(2 * (q[0] * q[2] - q[3] * q[1]), 1 - 2 * (q[1] * q[1] + q[2] * q[2])), M = (wave.keep || {}), off = M.n === n ? Math.atan2(Math.sin(nose - M.nose), Math.cos(nose - M.nose)) : 9;
  if (Math.abs(off) > 1) { M.n = n; M.nose = nose; M.side = (g[2] - c[2]) * Math.cos(nose) - (g[0] - c[0]) * Math.sin(nose) > 0 ? -1 : 1; } else M.nose += 0.03 * off; // his nose swings with every wave, the eye does not
  const a = M.nose + M.side * (V.from + (V.to - V.from) * k), d = 6.8, eye = [c[0] + d * Math.cos(a), c[1] + V.up, c[2] + d * Math.sin(a)], least = wave.near?.(eye[0], eye[2]); if (least !== undefined && Number.isFinite(least)) eye[1] = Math.max(eye[1], least);
  return { eye, target: [c[0], c[1] + 0.25, c[2]], fov: aspect < 1 ? 58 : 38 };
}
export function lookAt(n, share, pose, wave, aspect) {
  if (pose.wing) return beside(n, Math.min(1, Math.max(0, share)), pose, wave, aspect);
  const V = VIEWS[n % VIEWS.length], c = pose.rider.com, k = Math.min(1, Math.max(0, share)), at = V.eye.map((v, i) => v + (V.to[i] - v) * k), eye = [c[0] + at[0], c[1] + at[1], c[2] + wave.dir * at[2]], least = wave.near?.(eye[0], eye[2]); if (Number.isFinite(least)) eye[1] = Math.max(eye[1], least);
  return { eye, target: [c[0], c[1] + 0.1, c[2]], fov: aspect < 1 ? 58 : 38 };
}
export const LOOKS = VIEWS.length;
// Until a ride is ready to be shown: the wave itself. From when it breaks where the ride will start until it has run along for a while, then again from the beginning. The eye floats on the shoulder ahead of the breaking part, looks back at it and goes along with it.
// plan: a start found by game.think(), not on open water. field: the ocean. top(x, z, t): height of the water. at(clock): clock in seconds since the title came up, gives { t, first, cam }; first: a new round has begun, and the picture jumps.
// The wave stands under the name and over the buttons: its crest at three tenths of the picture from the top, a third of the picture high. A big one is seen from further off through a longer lens, or it looks small.
export const ROUND = { before: 0.2, long: 7.5, most: 20 /* m/s along the wave, the eye goes no faster */ }, OUT = 0.9; // radians out in front of the wave, from the line along its crest
export function createWait(plan, field, top) {
  const w = field.wave(plan.wave), o = {}, D = plan.dir, H = Math.max(1, 0.5 * w.L), t0 = plan.breaks - ROUND.before, te = (s, t) => (field.clock(w, plan.start.z + D * s, t, o), o.te);
  // Where along the wave it breaks, in metres from the start: looked up twice a second for the whole round, then smoothed, for it runs in fits and starts.
  const broken = t => { for (let s = 160, last = -1; s >= -40; s -= 8) { const e = te(s, t); if (e >= 0) return s < 160 ? s + 8 * e / (e - last) : s; last = e; } return -40; }, run = Array.from({ length: Math.ceil(2 * ROUND.long) + 2 }, (_, i) => broken(t0 + i / 2)); for (let k = 0; k < 6; k++) { let a = run[0]; for (let i = 1; i < run.length - 1; i++) { const b = run[i]; run[i] = (a + 2 * b + run[i + 1]) / 4; a = b; } } for (let i = run.length >> 1; i--;) run[i] = Math.max(run[i], run[i + 1] - ROUND.most / 2); for (let i = 1; i < run.length; i++) run[i] = Math.min(run[i], run[i - 1] + ROUND.most / 2);
  const fov = Math.max(38, 56 - 1.3 * H), T = Math.tan(fov * Math.PI / 360), far = H / (0.66 * T), eye = [0, 0, 0], target = [0, 0, 0]; let round = -1, y = 0, was = 0;
  return clock => { const n = Math.floor(clock / ROUND.long), first = n !== round, t = t0 + clock - n * ROUND.long, q = 2 * (t - t0), i = Math.floor(q), z = plan.start.z + D * (run[i] + (run[i + 1] - run[i]) * (q - i) - 1.1 * H), x = field.crestX(w, z, t); round = n;
    eye[0] = x + far * Math.sin(OUT); eye[2] = z + D * far * Math.cos(OUT); const least = Math.max(0, top(eye[0], eye[2], t)) + 1 + 0.18 * H, d = Math.max(0, clock - was); was = clock; y = first ? least : y + (least - y) * (1 - Math.exp(-d / (least > y ? 0.15 : 0.6))); eye[1] = y; target[0] = x + 0.2 * H; target[1] = 0.8 * H - 0.3 * T * far; target[2] = z;
    return { t, first, cam: { eye, target, fov, roll: 0 } }; };
}
export function createShow({ field, air, makeRide } = {}) {
  const game = new Game({ field, air, ...(makeRide ? { makeRide } : {}) }), buffer = () => createReplay(MOST + 1, { extra: [['board.deck', 3]] }); let tape = buffer(), best = null, tries = 0, hand = null, from = 0, over = false;
  const next = () => { game.state = 'home'; tape = buffer(); hand = null; }, done = () => { over = true; game.ride = game.tester = null; };
  const begin = (P, from, to) => P.open ? from : Math.max(from, Math.min(P.breaks - 1, to - 4)); // it opens on a wave that is about to break behind him, not on the back of the sea
  const show = {
    get tape() { return best?.tape ?? null; }, get from() { return best?.from ?? 0; }, get to() { return best?.to ?? 0; }, get plan() { return best?.plan ?? null; },
    use(f, a, choice) { game.use(f, a); game.set(choice); best = null; tries = 0; over = false; next(); },
    // At most ms milliseconds of work. True when there is something to show.
    think(ms = 3, now = () => performance.now()) {
      if (over) return !!best; const end = now() + ms;
      do {
        if (!hand) { if (!game.think(Math.max(0.5, end - now()), now)) return !!best; game.ready(); game.start(); hand = calm(game.choice.kind); from = game.t; continue; }
        const I = hand; I.action = 0; game.advance(1 / 60, { update: () => I, intent: I }); if (!game.begun) { from = game.t; if (game.state === 'ride' && game.t - game.from < 12) continue; } else if (game.state === 'ride') tape.push(game.shown, game.pose); if (game.state === 'ride' && game.t - from < MOST) continue;
        const to = game.shown - (game.state === 'ride' ? 0 : CUT), long = to - from; if (long > 0.5 && (!best || long > best.long)) best = { tape, from: begin(game.plan, from, to), to, long, plan: game.plan }; if (++tries >= TRIES || best && best.long > 6) done(); else if (best && long >= LEAST) { next(); return true; } else next();
      } while (!over && now() < end); return !!best;
    }
  };
  return show;
}
