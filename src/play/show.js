// The ride behind the title: a real one, on the picked wave with the picked board, ridden ahead of time a little in every frame and then shown like a replay. It stops before he falls, so the title never shows a fall.
// It has a Game of its own, so it takes nothing from the player's: the next start stays his.
import { Game } from './game.js'; import { createReplay } from './replay.js';
const BROKEN = 1.5, /* s after it breaks that the first look goes on */ SOON = 0.5, CUT = 0.8, LEAST = 2.5, MOST = 11, TRIES = 4, GONE = { deep: 0.35, secs: 0.15, lip: 2.5 }; // SOON: s of it with which it may be shown while the rest is still being ridden; s before the end that it is cut; shortest that is worth showing; longest; starts tried before the best of them is taken. GONE: m of water over him, or water between, or the lip so few m over him, and for so long: the white water has him, and though he may ride out of it again there is only water to be seen; the ride that is shown ends before that
// Whoever touches him takes the ride over where the picture is, and has it live from there. So a ride counts by how long he still stands after its last picture too (rest, s): it is ridden on without a tape for up to AFTER s, its end is cut so that they are left, but not under SHORT s of it, and one with all of them goes before any other.
export const AFTER = 9; const SHORT = 6, worth = r => r.long + 2 * Math.min(AFTER, r.rest || 0), whole = r => r.rest >= AFTER - 0.1;
const calm = kind => ({ roll: 0, fore: 0, crouch: 0.4, twist: 0, hip: 0, wingYaw: 0, wingTilt: 0, hand: 0, sheet: kind === 'wing' ? 0.6 : 0, action: 0, look: null, line: kind === 'surf' ? 0 : null, assist: { G: 1, B: 1, H: 1, S: 0.6 } });
// How he steers on the title: a held thumb along the wave, by the law that asks for a line across it. With the thumb at rest he goes straight for the beach, and falls there. Chosen at the ten places by how long he is shown and how long he then really rides on, for whoever touches him has him from there: with Force, Press and Curve he leaves the wave over its back in the second after the picture ends, at most places. Who lies, has a foil or is on open water keeps the line he has by himself. With the hull of 48.2 a thumb of 0.28 loses the small waves of Steamer Lane sooner: at 0.24 he is shown there for 9.3 s, not 7.6, and at Rincon and Sunset still for 11; at 0.2 Rincon is shorter.
export const THUMB = { asks: 'line', out: 0.24 };
export function along(I, game) { const g = game.ride?.gear, on = game.choice.kind === 'surf' && !!g && !g.lies && !g.foil && !!game.plan && !game.plan.open; I.asks = on ? THUMB.asks : 'turn'; if (I.line !== null) I.line = on && game.begun ? THUMB.out * (game.plan.dir || 1) : 0; return I; }
// Three ways to look at him, all close: low in front of him with the wave behind, beside him, and from over the shoulder of the wave. dir: the way he rides along the wave. The numbers are metres toward the shore, up, and along.
// The part of the picture that is free of the name and the cards, as shares of half its height from the middle: he and the crest of his wave belong in it, whatever the wave's height. most: so many times as far off the eye goes for that; the first look takes the whole of a big wave in, as the film behind the loading screen does, the others stay nearer to him.
export const FREE = { tall: [-0.5, 0.52], wide: [-0.62, 0.74], most: [4.4, 1.9, 1.9] }; const band = aspect => aspect < 1 ? FREE.tall : FREE.wide;
// How steeply it looks so that what lies between two angles stands in the middle of that part, and whether it all fits.
const aim = (lo, hi, T, [a, b]) => (lo + hi) / 2 - (Math.atan(a * T) + Math.atan(b * T)) / 2, fits = (lo, hi, T, [a, b]) => hi - lo <= Math.atan(b * T) - Math.atan(a * T);
// The first look goes on where the film stops: at a place with a helicopter, under a big wave, the crest stands lower and the helicopter flies along over it, on the side where it breaks. crest, y: how high, as shares of half the picture; x: how far in from the edge of what the title leaves free, as a share of its width; far: m from the eye, upright and across.
export const SKY = { least: 8, crest: 0.24, x: 0.27, y: 0.4, far: [105, 85] };
export function escort(keep, n, cam, c, dir, aspect, t, [l0, r0] = [0, 1]) {
  const shape = n + (aspect < 1 ? 0.5 : 0); if (keep.air !== shape && n % VIEWS.length === 0) { // its place is chosen as the look begins; from there on it keeps up with him, as one does that films him
    const T = Math.tan(cam.fov * Math.PI / 360), fx = cam.target[0] - cam.eye[0], fz = cam.target[2] - cam.eye[2], l = Math.hypot(fx, fz) || 1, pitch = Math.atan2(cam.target[1] - cam.eye[1], l), a = Math.atan2(fz, fx) + dir * Math.atan((dir > 0 ? 2 * (r0 - SKY.x * (r0 - l0)) - 1 : 1 - 2 * (l0 + SKY.x * (r0 - l0))) * T * aspect), d = SKY.far[aspect < 1 ? 0 : 1];
    keep.air = shape; keep.by = [cam.eye[0] + d * Math.cos(a) - c[0], cam.eye[1] + d * Math.tan(pitch + Math.atan(SKY.y * T)), cam.eye[2] + d * Math.sin(a) - c[2]]; }
  const b = keep.by; return b ? { t, p: [c[0] + b[0] + 2 * Math.sin(t * 0.23), b[1] + 1.2 * Math.sin(t * 0.41), c[2] + b[2] + 3 * Math.sin(t * 0.17 + 1)], at: [c[0], c[1], c[2]] } : null;
}
const VIEWS = [{ eye: [5.5, 1.5, 6.5], to: [4.6, 1.2, 4.2] }, { eye: [8, 2.6, 0.5], to: [7, 2.2, 3.5] }, { eye: [3, 3.4, 10], to: [4, 2.4, 7] }];
// Who lies on the board is seen end-on from in front, and is short: three-quarters from the side of the shore, a little from above, so that the whole length shows, and nearer. The crest above matters less than the one who rides.
const LYING = [{ from: 1.15, to: 1.3, off: 5.2, up: 1.7 }, { from: 1.75, to: 1.45, off: 4.9, up: 2.1 }, { from: 0.95, to: 1.2, off: 4.7, up: 2.3 }], LONGEST = [1.6, 1.2, 1.2], ROUND_HIM = [0.7, 2.1]; // from, to: radians from the nose toward the shore; off, up: metres; ROUND_HIM: never into the wave, never behind the break
const sideways = (n, k, pose, wave, M) => { const V = LYING[n % LYING.length], q = pose.board.q, D = wave.dir, nose = Math.atan2(1 - 2 * (q[1] * q[1] + q[2] * q[2]), 2 * D * (q[0] * q[2] - q[3] * q[1])), off = M.lay === n ? Math.atan2(Math.sin(nose - M.nose), Math.cos(nose - M.nose)) : 9; if (Math.abs(off) > 1.2) { M.lay = n; M.nose = nose; } else M.nose += 0.03 * off; /* the nose swings, the eye does not */
  const a = Math.min(ROUND_HIM[1], Math.max(ROUND_HIM[0], M.nose + V.from + (V.to - V.from) * k)); return [V.off * Math.sin(a), V.up, V.off * Math.cos(a)]; };
export const lyingEyes = (pose, dir) => LYING.map((_, n) => sideways(n, 0.5, pose, { dir }, {})); // where they look from at one who lies, for covered()
// With the hand wing: from the side the wind comes from, from ahead of him to abeam, for there the sail stands behind him and never in front. from, to: radians round him from his nose; up: metres.

const CLEAR = [{ from: 0.85, to: 1.35, up: 1.2 }, { from: 1.9, to: 1.4, up: 1.6 }, { from: 1.1, to: 1.6, up: 0.9 }];
function beside(n, k, pose, wave, aspect) {
  const V = CLEAR[n % CLEAR.length], c = pose.rider.com, g = pose.wing.p, q = pose.board.q, nose = Math.atan2(2 * (q[0] * q[2] - q[3] * q[1]), 1 - 2 * (q[1] * q[1] + q[2] * q[2])), M = (wave.keep || {}), off = M.n === n ? Math.atan2(Math.sin(nose - M.nose), Math.cos(nose - M.nose)) : 9;
  if (Math.abs(off) > 1) { M.n = n; M.nose = nose; M.side = (g[2] - c[2]) * Math.cos(nose) - (g[0] - c[0]) * Math.sin(nose) > 0 ? -1 : 1; } else M.nose += 0.03 * off; // his nose swings with every wave, the eye does not
  const a = M.nose + M.side * (V.from + (V.to - V.from) * k), d = aspect < 1 ? 8.4 : 8.8, eye = [c[0] + d * Math.cos(a), c[1] + V.up, c[2] + d * Math.sin(a)], least = wave.near?.(eye[0], eye[2]); if (least !== undefined && Number.isFinite(least)) eye[1] = Math.max(eye[1], least);
  return { eye, target: [c[0], c[1] + (aspect < 1 ? 0.35 : 0.85), c[2]], fov: aspect < 1 ? 58 : 38 };
}
// Behind the ski: from behind him along the rope, from abreast of him, and from beside the rope back at him. In metres from him: ahead, up, to the side; then what is looked at, so far ahead and up.
const PULLED = { wide: [{ eye: [-6, 2.1, 2.6], to: [-5, 1.7, 3.4], at: [5, 0.1] }, { eye: [1, 1.5, 7.5], to: [4, 1.4, 6.5], at: [2.2, 0.1] }, { eye: [7, 1.7, 3.6], to: [5.5, 1.5, 4.6], at: [0.6, 0.1] }],
  tall: [{ eye: [-6.6, 2.3, 0.7], to: [-5.8, 2, 1.5], at: [0, -0.1] }, { eye: [-3.2, 1.7, 6.2], to: [-0.6, 1.5, 6.8], at: [0.2, -0.1] }, { eye: [5.6, 1.7, 4], to: [3.6, 1.5, 5.4], at: [0, -0.1] }] }; // upright he alone is in the middle, for the cards leave no more room, and the ski beyond him
function behind(n, k, pose, wave, aspect) { const L = aspect < 1 ? PULLED.tall : PULLED.wide, V = L[n % L.length], c = pose.rider.com, a = Math.cos(wave.tug), b = Math.sin(wave.tug), at = (l, u, s) => [c[0] + a * l - b * s, c[1] + u, c[2] + b * l + a * s], eye = at(...V.eye.map((v, i) => v + (V.to[i] - v) * k)), least = wave.near?.(eye[0], eye[2]); if (Number.isFinite(least)) eye[1] = Math.max(eye[1], least); return { eye, target: at(V.at[0], V.at[1], 0), fov: aspect < 1 ? 58 : 38 }; }
export function lookAt(n, share, pose, wave, aspect) {
  if (Number.isFinite(wave.tug)) return behind(n, Math.min(1, Math.max(0, share)), pose, wave, aspect);
  if (pose.wing) return beside(n, Math.min(1, Math.max(0, share)), pose, wave, aspect);
  const V = VIEWS[n % VIEWS.length], most = (wave.lies ? LONGEST : FREE.most)[n % VIEWS.length], c = pose.rider.com, k = Math.min(1, Math.max(0, share)), fov = aspect < 1 ? 58 : 38, T = Math.tan(fov * Math.PI / 360), M = wave.keep || {}, at = wave.lies ? sideways(n, k, pose, wave, M) : V.eye.map((v, i) => v + (V.to[i] - v) * k), free = wave.sky && n % VIEWS.length === 0 ? [band(aspect)[0], SKY.crest] : band(aspect), shape = n + (aspect < 1 ? 0.5 : 0), first = M.look !== shape, slow = (key, to, f) => M[key] = first || !Number.isFinite(M[key]) ? to : M[key] + (to - M[key]) * f;
  const flat = Math.hypot(at[0], at[2]), crest = wave.crest?.(c[2]), up = crest ? slow('up', Math.max(1, crest.y - c[1]), 0.05) : 1, back = crest ? slow('back', Math.max(0, c[0] - crest.x), 0.05) : 0, angles = far => { const l = flat * far, e = at[1] + 0.35 * (far - 1), d = Math.hypot(at[0] * far + back, at[2] * far); return [Math.atan((-0.95 - e) / l), Math.max(Math.atan((0.85 - e) / l), Math.atan((up - e) / d))]; };
  let want = 1; while (want < most && !fits(...angles(want), T, free)) want += 0.1; const far = slow('far', want, 0.03); M.look = shape; const eye = [c[0] + at[0] * far, c[1] + at[1] + 0.35 * (far - 1), c[2] + wave.dir * at[2] * far], least = wave.near?.(eye[0], eye[2]); if (Number.isFinite(least)) eye[1] = Math.max(eye[1], least);
  const l = flat * far, e = eye[1] - c[1], lo = Math.atan((-0.95 - e) / l), hi = Math.max(Math.atan((0.85 - e) / l), Math.atan((up - e) / Math.hypot(at[0] * far + back, at[2] * far))), p = Math.max(aim(lo, hi, T, free), lo - Math.atan(free[0] * T) - 0.25 * T); // where both do not fit, he stays
  return { eye, target: [c[0], eye[1] + l * Math.tan(Math.min(p, lo - Math.atan((free[0] - 0.05) * T))), c[2]], fov };
}
export const LOOKS = VIEWS.length;
// Until a ride is ready to be shown: the wave itself. From when it breaks where the ride will start until it has run along for a while, then again from the beginning. The eye floats on the shoulder ahead of the breaking part, looks back at it and goes along with it.
// plan: a start found by game.think(), not on open water. field: the ocean. top(x, z, t): height of the water. at(clock): clock in seconds since the title came up, at(clock, aspect) gives { t, first, cam }; first: a new round has begun, and the picture jumps.
// The wave stands in the free part of the picture, as high as it can be there. A big one is seen from further off through a longer lens, or it looks small.
export const ROUND = { before: 0.2, long: 7.5, most: 20 /* m/s along the wave, the eye goes no faster */ }, OUT = 0.9; // radians out in front of the wave, from the line along its crest
export function createWait(plan, field, top) {
  const w = field.wave(plan.wave), o = {}, D = plan.dir, H = Math.max(1, 0.5 * w.L), t0 = plan.breaks - ROUND.before, te = (s, t) => (field.clock(w, plan.start.z + D * s, t, o), o.te);
  // Where along the wave it breaks, in metres from the start: looked up twice a second for the whole round, then smoothed, for it runs in fits and starts.
  const broken = t => { for (let s = 160, last = -1; s >= -40; s -= 8) { const e = te(s, t); if (e >= 0) return s < 160 ? s + 8 * e / (e - last) : s; last = e; } return -40; }, run = Array.from({ length: Math.ceil(2 * ROUND.long) + 2 }, (_, i) => broken(t0 + i / 2)); for (let k = 0; k < 6; k++) { let a = run[0]; for (let i = 1; i < run.length - 1; i++) { const b = run[i]; run[i] = (a + 2 * b + run[i + 1]) / 4; a = b; } } for (let i = run.length >> 1; i--;) run[i] = Math.max(run[i], run[i + 1] - ROUND.most / 2); for (let i = 1; i < run.length; i++) run[i] = Math.min(run[i], run[i - 1] + ROUND.most / 2);
  const fov = Math.max(38, 56 - 1.3 * H), T = Math.tan(fov * Math.PI / 360), eye = [0, 0, 0], target = [0, 0, 0]; let round = -1, y = 0, was = 0, high = 0; for (let i = 1; i < 2 * ROUND.long; i += 2) { const z = plan.start.z + D * (run[i] - 1.1 * H), t = t0 + i / 2; high = Math.max(high, top(field.crestX(w, z, t), z, t)); } high = Math.max(1, high);
  return (clock, aspect = 0.5) => { const free = band(aspect), far = Math.max(9, high / (0.85 * (free[1] - free[0]) * T)); const n = Math.floor(clock / ROUND.long), first = n !== round, t = t0 + clock - n * ROUND.long, q = 2 * (t - t0), i = Math.floor(q), z = plan.start.z + D * (run[i] + (run[i + 1] - run[i]) * (q - i) - 1.1 * H), x = field.crestX(w, z, t); round = n;
    eye[0] = x + far * Math.sin(OUT); eye[2] = z + D * far * Math.cos(OUT); const least = Math.max(0, top(eye[0], eye[2], t)) + 1 + 0.18 * H, d = Math.max(0, clock - was); was = clock; y = first ? least : y + (least - y) * (1 - Math.exp(-d / (least > y ? 0.15 : 0.6))); eye[1] = y; target[0] = x + 0.2 * H; target[2] = z; const l = Math.hypot(target[0] - eye[0], target[2] - eye[2]); target[1] = y + l * Math.tan(aim(Math.atan(-y / l), Math.atan((high - y) / far), T, free));
    return { t, first, cam: { eye, target, fov, roll: 0 } }; };
}
// What Game.film gives while the page loads: the start that is tried out for the player is kept, and when he stands long enough he rides on until his wave has broken, for as long as may() allows. may(ms): ms more were spent; false when that was enough.
export function keeper(may) {
  return () => { const tape = createReplay(MOST + 9, { extra: [['board.deck', 3]] }); let at = 0; return { push: (t, pose) => tape.push(t, pose), on(P, t) { at = performance.now(); return t < P.breaks + BROKEN && may(0); }, did() { may(performance.now() - at); },
    done(P, from, to, fell) { to = Math.min(tape.end, to - (fell ? CUT : 0)); from = Math.max(from, Math.min(P.breaks - 0.8, to - BROKEN - 0.8)); return { tape, from, to, long: to - from }; } }; };
}
// Is he covered in one of the title's pictures: well under water, water between him and the eye, or the lip hangs low over the way there? From its edge the water falls lower than it is worked out, white, and that is drawn before him while the way still seems free
const W = {}; export function covered(field, c, D, t, eyes = VIEWS.map(v => v.eye)) { // eyes: the places it looks from: m toward the shore, up, along his way
  const wet = (x, y, z) => { const w = field.water(x, y, z, t, W); return w.air ? 0 : w.depth; }, low = (x, y, z) => { const L = field.layers(x, z, t); return L.length > 2 && L[0].y > y + 0.4 && L[L.length - 2].y < y + GONE.lip; }; /* on top of the lip he is seen */ if (wet(c[0], c[1], c[2]) > GONE.deep || low(c[0], c[1], c[2])) return true;
  for (const [a, h, b] of eyes) { const x = c[0] + a, z = c[2] + D * b, y = Math.max(c[1] + h, field.layers(x, z, t)[0].y + 0.7); for (let i = 1; i < 9; i++) { const f = 0.1 * i, px = c[0] + f * a, py = c[1] + 0.2 + f * (y - c[1] - 0.2), pz = c[2] + f * D * b; if (wet(px, py, pz) > 0.05 || low(px, py, pz)) return true; } } return false;
}
export const LIES = ['boogie', 'body']; // the boards, and none, on which one lies flat
export function createShow({ field, air, makeRide, way } = {}) { // way(): the side he rides to, +1 or -1, so that all rides of one title go the same way: the buttons stand on the other side
  const game = new Game({ field, air, ...(makeRide ? { makeRide } : {}) }), buffer = () => createReplay(MOST + 1, { extra: [['board.deck', 3]] }); let tape = buffer(), best = null, tries = 0, hand = null, from = 0, over = false, gone = 0, step = 0, old = null, same = null; /* old: the ride from before the last change, on the same sea: it runs on until there is a new one */
  // The title keeps a reference to its playing clip until the last frame.
  // Retire that very object when the local writer stops or is replaced.
  // Otherwise playback waits at the end of a preview nobody extends.
  const finishPreview = () => { if (best?.grows) best.grows = false; };
  const next = () => { game.state = 'home'; tape = buffer(); hand = null; }, done = () => { finishPreview(); over = true; game.ride = game.tester = null; };
  // Is he still to be seen? Neither under water, nor water between him and one of the places from which the title looks. Asked in every fourth step.
  const lying = () => LIES.includes(game.choice.gear), hidden = () => { const D = game.plan.dir || 1; return covered(field, game.pose.rider.com, D, game.shown, lying() ? lyingEyes(game.pose, D) : VIEWS.map(v => v.eye)); };
  const under = () => { if (!game.begun || game.plan?.open || game.choice.kind !== 'surf') return 0; if (step++ & 3) return gone; return hidden() ? gone + 4 / 60 : 0; };
  const begin = (P, from, to) => P.open ? from : Math.max(from, Math.min(P.breaks - 1, to - 4)); // it opens on a wave that is about to break behind him, not on the back of the sea
  const show = {
    keeper,
    get best() { return best || old; }, get done() { return over; }, get tape() { return best?.tape ?? null; }, get from() { return best?.from ?? 0; }, get to() { return best?.to ?? 0; }, get plan() { return best?.plan ?? null; },
    // on: a text that is the same as long as the ride from before still fits the sea and what he rides: it is shown on until there is a new one. Returns whether it is.
    use(f, a, choice, on = null) { finishPreview(); old = on !== null && on === same ? best || old : null; if (old) old = { ...old, old: true, grows: false }; same = on; field = f; game.use(f, a); game.set(choice); best = null; tries = 0; over = false; next(); return !!old; },
    // A ride that was ridden in another thread, by finder.js. done: it has tried enough, and there is nothing left to do here.
    give({ tape: data, done: enough, ...r }) {
      if (enough) done();
      if (data && (!best || worth(r) > worth(best))) {
        finishPreview();
        best = { ...r, lies: lying(), grows: false, tape: createReplay(data.seconds, { extra: [['board.deck', 3]] }).load(data) };
      }
    },
    get grows() { return !!best?.grows; }, // it is shown already and still being ridden: to moves on
    // The crest of the wave he rides, at z: { x, y }. Null on open water.
    crest(P, z, t, top) { if (!P || P.open) return null; const w = field.wave(P.wave), x = field.crestX(w, z, t); return { x, y: top(x, z, t) }; },
    // A start that is already found, so that it need not be looked for again: the player's next one, with what was kept of it when it was tried out. Only before it has looked itself.
    seed(plan) { if (over || best || hand || tries || !plan || game.next || game.plan) return; const f = plan.film; plan.film = null; if (f && f.to - f.from > SOON) best = { ...f, plan, lies: lying() }; game.job = null; game.next = { ...plan, start: { ...plan.start } }; },
    // At most ms milliseconds of work. True when there is something to show. haste: stop as soon as that is so.
    think(ms = 3, now = () => performance.now(), haste = false) {
      if (over || haste && best) return !!best; const end = now() + ms, side = way?.(); if (side && !game.choice.side) game.choice = { ...game.choice, side };
      do {
        if (!hand) { if (!game.think(Math.max(0.5, end - now()), now)) return !!best; game.ready(); game.start(); hand = calm(game.choice.kind); from = game.t; gone = 0; continue; }
        const I = along(hand, game); I.action = 0; game.advance(1 / 60, { update: () => I, intent: I }); const pulled = game.plan.open && game.mode === 'tow' && game.ride?.tow; /* on flat water he never leaves the rope: then that is the ride */ gone = under(); const lost = gone > GONE.secs; if (pulled) game.plan.tug ||= { at: [...pulled.at], v: [...pulled.v], t: game.t }; if (!game.begun && !pulled) { from = game.t; if (game.state === 'ride' && game.t - game.from < 12) continue; } else if (game.state === 'ride') { if (game.t - from < MOST) tape.push(game.shown, game.pose); if (!best && game.shown - from > SOON + CUT) { const to = game.shown - CUT; best = { tape, from: begin(game.plan, from, to), to, long: to - from, plan: game.plan, lies: lying(), grows: true }; if (haste) return true; } /* enough to begin with, and safe however it goes on */ else if (best?.grows) { best.to = Math.max(best.to, Math.min(tape.end, game.shown - CUT)); best.long = best.to - from; if (best.to >= tape.end - 1e-6) best.grows = false; /* the tape is full: what is still to be found out is no reason for the picture to wait at its end */ } } if ((game.begun || pulled) && game.state === 'ride' && !lost && game.t - from < MOST + AFTER) continue;
        const stands = game.state === 'ride' && !lost, last = game.shown - (stands ? 0 : CUT), safe = stands || ['end', 'shore'].includes(game.reason) /* he came out of it standing */, to = Math.min(tape.end, last, safe && !stands ? last : Math.max(last - AFTER, from + SHORT)), long = to - from, one = { tape, from: begin(game.plan, from, to), to, long, rest: safe ? AFTER : last - to, plan: game.plan, lies: lying() }; if (best?.tape === tape) Object.assign(best, one, { grows: false }); else if (long > 0.5 && (!best || worth(one) > worth(best))) best = one; if (++tries >= TRIES || best && best.long >= SHORT - 0.1 && whole(best) || !game.begun && game.plan.open) done(); else if (best && long >= LEAST) { next(); return true; } else next();
      } while (!over && now() < end); return !!best;
    }
  };
  return show;
}
// Where the ski is that pulls him at time t, in the ride of a plan that has one: { x, z, h, go }. It keeps its way, as the end of the rope does in the ride.
export function tugAt({ tug: { at, v, t: t0 } }, t, o = {}) { const go = o.go = Math.hypot(v[0], v[2]), l = t - t0 + 1.02 / go; o.x = at[0] + v[0] * l; o.z = at[2] + v[2] * l; o.h = Math.atan2(v[2], v[0]); return o;
}
