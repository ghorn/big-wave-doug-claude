// After a fall: once he lies on his board again he paddles back out to where he started, instead of in with the waves. A wave that would throw him he goes under with the board in his hands (src/ride/under.js). If it throws him or tears the board away he swims to the board, climbs on and tries again, as long as the player looks on.
// It only reads the water, and gives the ride what a person has: where he leans (the intent), and his arms (turn). No push that arms do not have: whoever is beaten by the waves is beaten.
//   const L = createLineup(field, { x, z }); L.step(dt, t, R, board, I)     each step while he lies on the board; R: the ride, board: its pose, I: the intent he is given. L.doing: 'across' | 'out' | 'foam' | 'home', L.lane: z of the way out he has chosen
import { CONTACT, FLOW } from '../field.js';
// Chosen: N m that his arms can turn the board with, a real force of paddling with one arm (about 115 N at 0.35 m on each side, one pulling and one pushing back), which then do not drive it; how hard he turns per rad off and per rad/s; kg m2 of him lying, which turn with the board; m from the shore side of his place at which he is there.
export const ARMS = { turn: 80, stiff: 130, damp: 60, body: 20, drive: 115 };
export const WAY = { near: 7, far: 14, sees: 8, turns: 2.5, front: 0.3, steep: 0.86, lanes: 13, wide: 1.5, secs: 45, across: 14 };
// A wave that would throw him, or he paddles on through it: it lifts the water by rise m or more where he is, within soon s. It is over when the water rises no more than over m and runs in no faster than rush m/s. Of 90 waves that met him lying, those that threw him mostly rose by more than 1.5 m; with 1.1 m he went under so often that climbing back on cost more than it saved.
// short: m, a board under this length he can press under (duck dive); a longer one he rolls over (turtle roll). See docs/CONTROLS.md
export const BIG = { rise: 1.5, soon: 0.6, over: 0.5, rush: 3, short: 2.2 };
const S = CONTACT.stride, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), SEA = Math.PI; // the waves run to +x, so the sea is at heading pi
export function createLineup(field, home, { reach = 60 } = {}) {
  const N = 8, pt = new Float64Array(3 * N), out = new Float64Array(S * N), flow = new Float64Array(FLOW.stride * N), read = (n, t) => field.contactMany(pt, t, out, n, 0.5, flow);
  const lanes = Array.from({ length: WAY.lanes }, (_, i) => ({ z: home.z + (i / (WAY.lanes - 1) - 0.5) * 2 * WAY.wide * reach, foam: 0, n: 0 })), L = { lanes, doing: 'out', lane: null, want: SEA, hit: 9, resting: 0 };
  const white = new Uint8Array(N); let look = 0, scan = 0, k = 0, j = 0, rested = false, held = 0;
  // How often each way out is white, from the waves of the next while: a few points at a time.
  const survey = (x, t) => { const l = lanes[k % lanes.length], at = t + WAY.secs * ((k * 0.618034) % 1), far = Math.max(20, x - home.x); for (let i = 0; i < N; i++) { pt[3 * i] = home.x + far * (i + 0.5) / N; pt[3 * i + 1] = 1e3; pt[3 * i + 2] = l.z; } read(N, at); let f = 0; for (let i = 0; i < N; i++) f += flow[FLOW.stride * i + FLOW.turbulence] > WAY.front || out[S * i + CONTACT.roof] < 1e9 ? 1 : out[S * i + CONTACT.depth] < 0.6 ? 2 : 0; l.foam += f / N; l.n++; k++; };
  const choose = z => { let best = null, least = 1e9; for (const l of lanes) { if (l.n < 6) return; const c = 1200 * l.foam / l.n + (Math.abs(l.z - z) + 0.7 * Math.abs(l.z - home.z)) / 1.6 - (L.lane === l.z ? 60 : 0); if (c < least) { least = c; best = l; } } L.lane = best.z; };
  const turn = (dt, R, h, want, body) => { const M = clamp(ARMS.stiff * wrap(want - h) + ARMS.damp * R.W[1], -ARMS.turn, ARMS.turn); if (R.hull.wetted > 0.05) R.W[1] -= M * dt / (R.I[1] + body); return M; }; // R.W[1] turns to the left, h to the right
  const headOf = q => Math.atan2(2 * (q[0] * q[2] - q[1] * q[3]), 1 - 2 * (q[1] * q[1] + q[2] * q[2]));
  // A wave that will throw him comes: he goes under it, with the board in his hands, and is up again when it is over.
  let how = ''; let calm = 0, down = 0, rise = 0, rush = 0;
  // What comes over the place x, z in the next secs: by how much the water rises there, m, and how fast it runs in, m/s
  const come = (x, z, t, y, secs) => { rise = rush = 0; for (let q = 0; q <= secs; q += 0.3) { pt[0] = x; pt[1] = 1e3; pt[2] = z; read(1, t + q); rise = Math.max(rise, out[CONTACT.y] - y); rush = Math.max(rush, out[CONTACT.u]); if (out[CONTACT.roof] < 1e9) rise = 9; } };
  const under = (dt, t, R) => { down += dt; if ((look -= dt) <= 0) { look = 0.1; pt[0] = R.X[0]; pt[1] = 1e3; pt[2] = R.X[2]; read(1, t); come(R.X[0], R.X[2], t, out[CONTACT.y], 1.2); calm = rise > BIG.over || rush > BIG.rush ? 0 : calm + 0.1; } if (calm > 0.15 && down > 1 || down > 7) { R.dive('up'); if (R.R[4] > 0.6) { R.dive(null); L.doing = 'up'; } } };
  // In the water beside his board: he turns its nose to the sea before he climbs on, unless that takes too long. True when he may climb.
  L.swim = (dt, t, R, board) => { if (R.hug) { under(dt, t, R); return false; } if (!R.near) { held = Math.max(0, held - dt / 4); return true; } const h = headOf(board.q); if (Math.abs(wrap(SEA - h)) < 0.5 || (held += dt) > 6) return true; turn(dt, R, h, SEA, 0); return false; };
  L.step = (dt, t, R, board, I) => { held = 0; how ||= R.gear.board.length < BIG.short ? 'duck' : 'turtle';
    const p = board.p, h = headOf(board.q);
    if ((scan -= dt) <= 0) { scan = 1 / 15; survey(p[0], t); if (k % (6 * WAY.lanes) === 0) { choose(p[2]); for (const l of lanes) { l.foam /= 2; l.n /= 2; } } }
    if ((look -= dt) <= 0) { // what will come where he is: he sees it coming
      look = 0.06; pt[0] = p[0]; pt[1] = 1e3; pt[2] = p[2]; read(1, t + (j + 1) * WAY.sees / N); white[j] = flow[FLOW.turbulence] > WAY.front || out[CONTACT.ny] < WAY.steep || out[CONTACT.roof] < 1e9 ? 1 : 0; j = (j + 1) % N; L.hit = 99; for (let i = N - 1; i >= 0; i--) if (white[i]) L.hit = (i + 1) * WAY.sees / N;
      const left = p[0] - home.x, side = (left > WAY.near && L.lane !== null ? L.lane : home.z) - p[2]; rested = Math.hypot(left, home.z - p[2]) < (rested ? WAY.far : WAY.near);
      if (L.hit <= 2 && (come(p[0], p[2], t, p[1], BIG.soon), rise > BIG.rise) && R.dive?.(how)) { L.doing = 'under'; L.dives = (L.dives || 0) + 1; down = calm = 0; R.extBoard.fill(0); return; }
      if (L.hit < WAY.turns + Math.abs(wrap(SEA - h)) / 0.5) { L.doing = 'foam'; L.want = SEA; } else if (rested) { L.doing = 'home'; L.want = SEA; } else { const over = left > WAY.near && Math.abs(side) > WAY.across; L.doing = over ? 'across' : 'out'; L.want = Math.atan2(side, over ? -0.35 * Math.abs(side) : -Math.max(left, 4)); }
    }
    const M = turn(dt, R, h, L.want, ARMS.body), wet = R.hull.wetted > 0.05 ? 1 : 0; L.resting = L.doing === 'home' ? 1 : 0;
    const slack = -wet * Math.max(L.resting, Math.abs(M) / ARMS.turn * 0.7) * ARMS.drive * Math.PI / 2 * Math.abs(Math.sin(Math.PI * (R.stroke || 0))) * clamp((4.5 - Math.max(0, R.U)) / 2.7, 0, 1); R.extBoard[0] = slack * R.R[0]; R.extBoard[1] = slack * R.R[3]; R.extBoard[2] = slack * R.R[6];
    I.roll = 0; I.fore = 0;
  };
  return L;
}
