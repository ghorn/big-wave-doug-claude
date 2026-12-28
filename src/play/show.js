// The ride behind the title: a real one, on the picked wave with the picked board, ridden ahead of time a little in every frame and then shown like a replay. It stops before he falls, so the title never shows a fall.
// It has a Game of its own, so it takes nothing from the player's: the next start stays his.
import { Game } from './game.js'; import { createReplay } from './replay.js';
const CUT = 0.8, LEAST = 2.5, MOST = 11, TRIES = 4; // s before the end that it is cut; shortest that is worth showing; longest; starts tried before the best of them is taken
const calm = kind => ({ roll: 0, fore: 0, crouch: 0.4, twist: 0, hip: 0, wingYaw: 0, wingTilt: 0, sheet: kind === 'wing' ? 0.6 : 0, action: 0, look: null, line: kind === 'surf' ? 0 : null, assist: { G: 1, B: 1, H: 1, S: 0.6 } });
// Three ways to look at him, all close: low in front of him with the wave behind, beside him, and from over the shoulder of the wave. dir: the way he rides along the wave. The numbers are metres toward the shore, up, and along.
const VIEWS = [{ eye: [5.5, 1.5, 6.5], to: [4.6, 1.2, 4.2] }, { eye: [8, 2.6, 0.5], to: [7, 2.2, 3.5] }, { eye: [3, 3.4, 10], to: [4, 2.4, 7] }];
export function lookAt(n, share, pose, wave, aspect) {
  const V = VIEWS[n % VIEWS.length], c = pose.rider.com, k = Math.min(1, Math.max(0, share)), at = V.eye.map((v, i) => v + (V.to[i] - v) * k), eye = [c[0] + at[0], c[1] + at[1], c[2] + wave.dir * at[2]], least = wave.near?.(eye[0], eye[2]); if (Number.isFinite(least)) eye[1] = Math.max(eye[1], least);
  return { eye, target: [c[0], c[1] + 0.1, c[2]], fov: aspect < 1 ? 58 : 38 };
}
export const LOOKS = VIEWS.length;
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
