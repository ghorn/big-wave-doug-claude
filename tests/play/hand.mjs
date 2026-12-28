// One thumb of an ordinary player, for every trial in which "a good thumb" is claimed to win something. It is a model, not a person: the numbers below are round guesses in the range of what is known of hands, and nobody has been measured.
//   const h = createHand({ seed: 1, first: 2 });           one for each thumb; the same seed gives the same hand
//   const end = h.step(dt, now, seen => ({ x, y }));       each step. now: what there is to see at this moment, a fresh object each time. The function gets what was there REACTION earlier and says where a player who thinks right would put the thumb, -1..1 (null: he lifts it)
//   controls.step(dt, [end, other], c)                     end is { on, x, y }, as Thumbs.read gives it
// What makes it human, each can be set, and perfect: true takes all of it away, to see what the hand costs:
//   react  s from seeing to deciding                       steps   s between two decisions; in between the thumb stays where it is
//   move   s the thumb takes to get to a new place         first   s before the first touch, up to twice as long
//   astray share of his decisions that are not the right one: half of them he does nothing new, half go wrong by up to `wrong` either way
//   shake  how unsteady a resting thumb is
export const HAND = { react: 0.25, steps: 0.3, move: 0.12, first: 1, astray: 1 / 3, wrong: 0.7, shake: 0.03 };
const clamp = x => Number.isFinite(x) ? Math.min(1, Math.max(-1, x)) : 0;
export function createHand({ seed = 1, perfect = false, ...own } = {}) {
  const K = { ...HAND, ...perfect ? { react: 0, steps: 0, move: 0, first: 0, astray: 0, shake: 0 } : {}, ...own }; let q = (Math.abs(Math.round(seed)) * 7919 + 77) % 2147483646 + 1; const r = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) r();
  const starts = K.first * (1 + r()), end = { on: false, x: 0, y: 0 }, at = { x: 0, y: 0 }, from = { x: 0, y: 0 }, to = { x: 0, y: 0 }, noise = { x: 0, y: 0 }, past = []; let t = 0, next = starts, since = 0, on = false;
  return {
    starts, end,
    step(dt, now, aim) {
      t += dt; past.push([t, now]); while (past.length > 1 && past[1][0] <= t - K.react + 1e-9) past.shift(); since += dt;
      if (t >= next - 1e-9) { next = t + K.steps * (0.6 + 0.8 * r()); const luck = r(), a = r(), b = r(), want = aim(past[0][1]); // the same count of draws whatever happens
        if (!want) on = false; else if (luck >= K.astray / 2 || !on) { const off = luck < K.astray ? K.wrong : 0; if (!on) { at.x = at.y = 0; on = true; } from.x = at.x; from.y = at.y; to.x = clamp(clamp(want.x) + off * (2 * a - 1)); to.y = clamp(clamp(want.y) + off * (2 * b - 1)); since = 0; } }
      const u = K.move ? Math.min(1, since / K.move) : 1, f = u * u * (3 - 2 * u); for (const k of ['x', 'y']) { at[k] = from[k] + (to[k] - from[k]) * f; noise[k] += -4 * noise[k] * dt + K.shake * Math.sqrt(8 * dt) * 1.73 * (2 * r() - 1); end[k] = on ? clamp(at[k] + noise[k]) : 0; }
      end.on = on; return end;
    }
  };
}
