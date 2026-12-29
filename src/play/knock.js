// What a visitor of the title can do to him: it is a body with a true mass and a true speed, and this is the only way from it to him. Nothing here is said in "m/s for him": every push is in newton seconds, and what he gets the other one loses.
// Numbers and laws only, no drawing: tests/knock.test.mjs.
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], G = 9.81, RHO = 1.2;
// kg. ball: 1.24 m across, its skin and the air in it; the small one is 0.84 m. duck: a bath duck of 2.3 m (1.5 m): skin, air, and the water it has to take along. splash: the water a dolphin throws up that meets a grown man. saucer: does not touch him.
export const MASS = { gull: 1.1, peel: 0.15, beak: 0.12, ball: [1.7, 0.55], polo: 0.42 /* a water polo ball, 22 cm */, duck: [25, 8], splash: 12, drip: 3, spray: 6, saucer: 0, ski: 380 /* with its driver */ };
// m/s against him. gull: how fast it comes down on his head and how fast it leaves; the ball brings its own.
export const SPEED = { land: 3, peck: 3, leave: 2.5, duck: 3.2, splash: 4, drip: 2, spray: 4, nudge: 0.5 };
export const BOUNCE = { ball: 0.6, duck: 0.4 }, RUB = { ball: 0.3, duck: 0.3 };
// The small shark: kg of it all and of its head, which is what he feels of the shaking; how far the head goes to a side (m), rad/s, how far it turns (rad); so long it holds on, s; m2 of drag; what it swims against that by itself, N; and N at which its teeth slide.
export const BITE = { m: 60, head: 5, swing: 0.16, beat: 2 * Math.PI * 2.5, turn: 0.55, long: 3, area: 0.006, swims: 120, slides: 260 };
// What hangs on his leg, N: side, to and fro; pull, against his way through the water v, and its weight as far as it is out of the water (dry 0 to 1). u: s since it bit.
export const shaken = (u, v, dry = 0) => { const s = Math.hypot(...v), D = Math.min(BITE.slides, Math.max(0, 0.5 * 1025 * BITE.area * s * s * (1 - dry) - BITE.swims)) / (s || 1), W = Math.min(BITE.slides, BITE.m * G * dry); return { side: BITE.head * BITE.swing * BITE.beat ** 2 * Math.sin(BITE.beat * u) * Math.min(1, u / 0.3), pull: [-D * v[0], -D * v[1] - W, -D * v[2]] }; };
export const PEEL = { rub: 0.15, long: 0.35 }; // so little holds his foot on a banana peel, and for so long: what pushes the board forward pushes him back
export const WAKE = { high: 0.12, beat: 3.8, waves: 4 }; // of a jet ski passing 3 m off: half a wave from trough to crest (m), rad/s, how many
export const GALE = { wing: 7, other: 18, most: 26 }; // m/s of a gust; several add up, to a storm and no further
// Two bodies { m, v } meet; n: unit, from a to b. The push that b gets (a gets the opposite), or null when they part already. bounce: 0 they stay together, 1 nothing is lost. rub: how much of it may act along the skin.
export function strike(a, b, n, bounce = 0, rub = 0) { const u = [0, 1, 2].map(i => a.v[i] - b.v[i]), c = dot(u, n); if (!(c > 0)) return null; const m = a.m * b.m / (a.m + b.m), N = (1 + bounce) * m * c, t = u.map((v, i) => v - c * n[i]), l = Math.hypot(...t), F = l > 1e-9 ? Math.min(rub * N, m * l) / l : 0; return n.map((v, i) => v * N + t[i] * F); }
// What stays on him: water that hits him, a gull that sits down. m kg at v m/s against him, M: his own mass.
export const stays = (m, v, M) => m * M / (m + M) * v;
export const showing = M => (M / 74) ** (2 / 3); // how much of him there is for water to hit, a grown man 1
export const slip = M => PEEL.rub * M * G * PEEL.long;
// The push of a wake on board and man together, m/s2: sideways as its slope, up and down as its height. u: s since it came.
export const wake = u => { const w = WAKE.beat, end = WAKE.waves * 2 * Math.PI / w; if (!(u > 0 && u < end)) return { side: 0, up: 0 }; const k = Math.sin(Math.PI * u / end), a = WAKE.high * w * w * k; return { side: a * Math.cos(w * u), up: -a * Math.sin(w * u) }; };
// A ball in still air: what it is slowed by, 1/m; one step; and with what speed it must leave p to be at `to` after T seconds.
export const slowed = (r, m) => 0.5 * RHO * 0.47 * Math.PI * r * r / m;
export function fly(p, v, k, h) { const s = Math.hypot(...v), f = 1 / (1 + k * s * h); v[1] -= G * h; for (let i = 0; i < 3; i++) { v[i] *= f; p[i] += v[i] * h; } }
export function thrown(p, to, T, k) { const v = [0, 1, 2].map(i => (to[i] - p[i]) / T + (i === 1 ? G * T / 2 : 0)); for (let n = 0; n < 24; n++) { const q = [...p], u = [...v], N = Math.ceil(T * 60); for (let i = 0; i < N; i++) fly(q, u, k, T / N); for (let i = 0; i < 3; i++) v[i] += 0.8 * (to[i] - q[i]) / T; } return v; }
// The most that each button may give him, N s, all of it together, sideways and up, for one of M kg: what its things can give at their masses and speeds, and nothing more. The wind (gust) and the sea (chop) are not pushes, they go through the ride. A test in the browser holds the books against it.
export const LIMIT = { gull: M => ({ all: MASS.gull * (SPEED.land + SPEED.leave) + 4 * MASS.beak * SPEED.peck, up: 0 }), ball: (M, v = 20) => ({ all: 2 * (1 + BOUNCE.ball) * 1.05 * MASS.ball[0] * v, up: 25 }) /* v: how fast they meet; a ball between him and the wave may come twice */, banana: M => ({ all: slip(M), up: 0 }), dolphin: M => ({ all: showing(M) * (MASS.splash * SPEED.splash + MASS.drip * SPEED.drip), up: 0 }), ski: M => ({ all: showing(M) * MASS.spray * SPEED.spray, up: 0 }), hull: (M, v = 20) => ({ all: 1.2 * 1.05 * MASS.ski * M / (MASS.ski + M) * (v + 16), up: 0 }), duck: M => ({ all: (1 + BOUNCE.duck) * 1.05 * MASS.duck[0] * M / (MASS.duck[0] + M) * (SPEED.duck + 2), up: 0 }), shark: () => ({ all: (BITE.head * BITE.swing * BITE.beat ** 2 * 2 / Math.PI + 2 * BITE.slides) * BITE.long, up: 0 }), saucer: () => ({ all: 0, up: 0 }) };
