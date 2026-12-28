// Simulated thumbs with a person's delay. A pilot sees only what a player sees (the pose, 265 ms late) and moves only two thumbs. It is not a person: it never tires,
// never mistakes a side and knows its scheme from the first second. What it shows is that a scheme CAN be ridden, not that it is easy or good.
import { Run, TICK, headingOf, bankOf } from '../../src/input/run.js'; import { createRide } from '../../src/input/standin.js'; import { TASKS, BAND } from '../../src/input/tasks.js'; import { SCHEMES } from '../../src/input/schemes.js'; import { gainOf } from '../../src/input/assist.js'; import { PUSH } from '../../src/input/balance.js'; import { clamp, wrap } from '../../src/input/intent.js';
export const REACTION = 0.265, HAND = 0.06; // seconds: seeing to moving, and the thumb's own travel
// From a wish (what the body should do) to thumb positions, scheme by scheme: [x, y] of the left and right end.
const s2 = (v, a) => clamp(v * a);
export const HANDS = {
  one: w => [[w.roll, w.fore + w.stroke], [0, 0]],
  three: w => [[w.roll, w.fore], [0, 1 - 2 * w.sheet + w.stroke]],
  feet: (w, k) => { const both = k === 'wing' ? 1 - 2 * w.sheet + w.stroke : w.stroke; return [[w.roll / 1.15, both + w.fore / 1.3], [w.roll / 1.15, both - w.fore / 1.3]]; },
  hips: w => [[w.roll, w.fore], [0.6 * w.roll, w.stroke]],
  bar: (w, k) => { const sq = (k === 'wing' ? 2 * w.sheet - 1 : 0) - w.stroke; return [[w.roll + s2(sq, 1 / 1.4), w.fore], [w.roll - s2(sq, 1 / 1.4), w.fore]]; },
  look: w => [[w.steer ? 0 : w.roll / 0.6, w.fore], [w.steer ? clamp(w.gaze / 1.309, -0.88, 0.88) : 0, w.stroke]],
  handle: w => [[w.roll, w.fore], [0, 1 - 2 * w.sheet + w.stroke]],
  pull: w => [[w.roll, w.fore], [0, clamp((w.sheet - 0.15) / 0.85 - w.stroke * 0.6, 0.05, 1)]],
  catch: (w, k) => [[w.roll, w.fore], [0, k === 'wing' ? 1 - 2 * w.sheet + w.stroke : w.stroke]]
};
// The same, with the power thumb the way it is set: gas, thumb up is power
export const hands = (scheme, w, kind, gas) => { const h = HANDS[scheme](w, kind), p = kind === 'wing' && gas && SCHEMES[scheme].power; if (p === 'both') { const both = (h[0][1] + h[1][1]) / 2; h[0][1] -= 2 * both; h[1][1] -= 2 * both; } else if (p) h[1][1] = -h[1][1]; return h; };
const STYLE = { surf: { follow: 1, lead: 1, lim: 0.35, max: 0.45, eager: 1.5 }, surffoil: { follow: 0.9, lead: 1, lim: 0.2, max: 0.45 }, wing: { follow: 1.1, lead: 1.6, lim: 0.2, max: 0.45, eager: 2 } }; // tuned by hand
const CAREFUL = { follow: 0.9, lead: 0.15, lim: 0.06, p: 1.1 };
const rand = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function pilot(run, { seed = 1, gains = {}, passive = false } = {}) {
  const r = rand(seed * 7919 + 13), past = [], hand = [[0, 0], [0, 0]], ends = [{ on: true, x: 0, y: 0 }, { on: true, x: 0, y: 0 }]; let seen = null, wob = [0, 0, 0, 0], gaze0 = null;
  const see = () => { const p = run.pose, b = p.board.p, c = p.rider.com, h = headingOf(p.board.q), L = c[1] - b[1], dx = c[0] - b[0], dz = c[2] - b[2]; return { t: run.t, h, bank: bankOf(p.board.q), lean: Math.atan2(-dx * Math.sin(h) + dz * Math.cos(h), L), tip: Math.atan2(dx * Math.cos(h) + dz * Math.sin(h), L), y: run.height, U: run.ride.info.speed }; };
  const sent = [], fall = (x, v, W, i, m) => { let e = x + v / W; for (const q of sent) if (q.t > run.t - REACTION) e += W * (e + m / (1 - gainOf(run.controls.assist.now.G)) * q.w[i]) * q.d; return e; }; // the balance point run forward over the pushes since
  return function thumbs(dt) {
    if (passive) { for (const e of ends) { e.on = false; e.x = e.y = 0; } return ends; }
    past.push(see()); while (past.length > 2 && past[1].t <= run.t - REACTION) past.shift(); const a = past[0], late = run.t - a.t >= REACTION - 0.02; if (!seen) seen = { ...a, dl: 0, dt: 0, dh: 0, dy: 0, db: 0 };
    if (late && a.t > seen.t) { const d = a.t - seen.t, f = 1 - Math.exp(-d / 0.04), v = (k, w) => { seen[w] += ((a[k] - seen[k]) / d - seen[w]) * f; }; v('lean', 'dl'); v('tip', 'dt'); v('y', 'dy'); v('bank', 'db'); seen.dh += (wrap(a.h - seen.h) / d - seen.dh) * f; Object.assign(seen, a); }
    const o = seen, G = gainOf(run.controls.assist.now.G), B = run.controls.assist.now.B, H = run.controls.assist.now.H, foil = run.kind !== 'surf', T = REACTION + HAND, K = { head: 1.1, turn: 0.9, ...STYLE[run.kind], ...(G < 0.5 || (G < 1 && run.controls.scheme === 'one' && run.kind === 'surf') ? CAREFUL : null), ...gains };
    // where to go
    const aim = run.task === 'carve' ? (run.memory.aim ?? 0.6) * 1.15 : 0, err = wrap(aim - o.h - o.dh * T * 0.8), want = { steer: true, stroke: 0 };
    const g = 9.81, bankWish = clamp(K.head * err - K.turn * o.dh * 0.5, -0.45, 0.45), U = Math.max(o.U, 3);
    if (G > 1.05) want.roll = clamp(bankWish * 1.9);
    else { // He has to be held up. The thumb is a push, so aim at the point where he balances, on a guess of where he is by now: what was seen, carried on by his fall and by the pushes already sent.
      const W = Math.sqrt(g * (1 - G)), bank = o.bank + o.db * T * 0.6, wish = clamp(bankWish * (K.eager ?? 1), -K.max, K.max), goal = bank * K.follow + clamp(K.lead * (wish - bank), -K.lim, K.lim), least = (1 - G) / (PUSH.low * 0.12);
      want.roll = clamp(-(K.p ?? 1.5) * least * (fall(o.lean, o.dl, W, 0, PUSH.low * 0.12) - goal)); want.tip = clamp(-(K.q ?? 1.5) * (1 - G) / (PUSH.low * 0.35) * (fall(o.tip, o.dt, W, 1, PUSH.low * 0.35) - (K.sit ?? 0))); }
    if (foil) want.tip = 0;
    // height: fore is nose down
    if (foil) { const [lo, hi] = BAND[run.kind], mid = run.task === 'pump' ? 0.3 : (lo + hi) / 2, off = o.y + o.dy * T * 0.8 - mid; want.fore = clamp((1 - H) * (1.6 * off + 0.9 * o.dy) + (want.tip ?? 0) + (H > 0.3 ? 0.8 * off : 0)); if (run.controls.rise) want.fore = -want.fore; }
    else want.fore = clamp(0.15 + (want.tip ?? 0));
    want.sheet = run.kind === 'wing' ? clamp(0.62 - 0.06 * Math.max(0, o.U - 7.5), 0.2, 0.75) : 0; want.gaze = 0;
    if (run.controls.scheme === 'look') { gaze0 ??= run.heading; want.gaze = wrap(aim - gaze0); want.steer = G > 1.05; if (!want.steer) want.gaze = 0; }
    if (run.task === 'pump') { const f = K.beat ?? 1.8, need = run.kind === 'wing' ? 1 : clamp((6.3 - o.U) * 1.2, 0.3, 1); want.stroke = 0.9 * need * Math.sin(2 * Math.PI * f * run.t); }
    sent.push({ t: run.t, d: dt, w: [want.roll, want.fore] }); while (sent[0].t < run.t - REACTION) sent.shift();
    const to = hands(run.controls.scheme, want, run.kind, run.controls.gas), f = 1 - Math.exp(-dt / HAND);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const n = i * 2 + j; wob[n] += (-wob[n] * 1.5) * dt + Math.sqrt(dt) * 0.05 * (r() + r() + r() - 1.5) * 2; hand[i][j] += (clamp(to[i][j] + wob[n]) - hand[i][j]) * f; }
    const flip = run.controls.swap && !['bar', 'one'].includes(run.controls.scheme); for (let i = 0; i < 2; i++) { const e = ends[flip ? 1 - i : i]; e.on = true; e.x = clamp(hand[i][0]); e.y = clamp(hand[i][1]); }
    if (run.controls.scheme === 'one') { ends[1].on = false; ends[1].x = ends[1].y = 0; } return ends;
  };
}
// Rides once. Returns how long it stayed up and whether the task was done.
export function ride(o, { seed = 1, secs = 45, make = createRide, watch, ...rest } = {}) {
  const run = new Run(make, o), p = pilot(run, { seed, ...rest }); while (run.t < secs && !run.over && run.won === null) { run.step(p(TICK)); watch?.(run); } return { t: run.t, won: run.won !== null, why: run.over, run };
}
export { TASKS };
if (process.argv[1] === (await import('url')).fileURLToPath(import.meta.url)) { // node tests/input/pilots.mjs [runs] : the whole table
  const { schemesFor } = await import('../../src/input/schemes.js'), { tasksFor } = await import('../../src/input/tasks.js'), n = +(process.argv[2] || 8), only = process.argv[3];
  for (const kind of ['surf', 'surffoil', 'wing']) { if (only && only !== kind) continue; const tasks = tasksFor(kind).filter(t => t !== 'free'); console.log(`\n${kind}: of ${n} runs, how many finish\n${'scheme'.padEnd(10)}${'preset'.padEnd(8)}${tasks.map(t => t.padEnd(8)).join('')}first reasons for a fall`);
    for (const scheme of schemesFor(kind)) for (const assist of ['learn', 'ride', 'raw', 'expert']) { const why = {}; const row = tasks.map(task => { let w = 0; for (let s = 1; s <= n; s++) { const q = ride({ kind, scheme, assist, task }, { seed: s, secs: 60 }); w += q.won; if (!q.won) { const k = task + ': ' + (q.why || 'time ran out'); why[k] = (why[k] || 0) + 1; } } return String(w).padEnd(8); }); console.log(scheme.padEnd(10) + assist.padEnd(8) + row.join('') + Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => k + ' x' + v).join(', ')); } }
}
