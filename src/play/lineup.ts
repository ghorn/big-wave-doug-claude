// After a fall: once he lies on his board again he paddles back out to where he started, instead of in with the waves. A wave that would throw him he goes under with the board in his hands (src/ride/under.js). If it throws him or tears the board away he swims to the board, climbs on and tries again, as long as the player looks on.
// It only reads the water, and gives the ride what a person has: where he leans (the intent), and his arms (turn). No push that arms do not have: whoever is beaten by the waves is beaten.
//   const L = createLineup(field, { x, z }); L.step(dt, t, R, board, I)     each step while he lies on the board; R: the ride, board: its pose, I: the intent he is given. L.doing: 'in' | 'across' | 'out' | 'foam' | 'home', L.goal: [x, z] he makes for
import { CONTACT, FLOW } from '../field.js';
import type { Intent } from '../input/intent.js';
import type { Ride } from '../ride/index.js';
import type { Hold } from '../ride/under.js';
import type { Water } from './air.js';
type Visit = (c: number, dx: number, dz: number) => void;
interface Board { p: number[]; q: number[] }
export interface Lineup { goal: number[] | null; ready: boolean; doing: 'across' | 'out' | 'in' | 'foam' | 'home' | 'under' | 'up'; dives?: number; want: number; hit: number; resting: number; swim(dt: number, t: number, R: Ride, board: Board): boolean; step(dt: number, t: number, R: Ride, board: Board, I: Intent): void }
// Chosen: N m that his arms can turn the board with, a real force of paddling with one arm (about 115 N at 0.35 m on each side, one pulling and one pushing back); how hard he turns per rad off and per rad/s; kg m2 of him lying, which turn with the board; m from the shore side of his place at which he is there.
export const ARMS = { turn: 80, stiff: 130, damp: 60, body: 20 };
export const WAY = { near: 7, far: 14, sees: 8, turns: 2.5, front: 0.3, steep: 0.93, secs: 45, swing: 0.3 }; // swing: rad/s, how fast he counts on turning the board when he sees a wave coming; steep: a slope over which he turns to it (0.93 is 21 degrees)
// The map: m between its spots, along x and z; m/s he paddles; by how many times the way is longer where it is always white; how often he looks at every spot before he trusts it
export const GRID = { x: 20, z: 25, speed: 1.6, white: 30, looks: 3 };
// A wave that would throw him, or he paddles on through it: it lifts the water by rise m or more where he is, within soon s. It is over when the water rises no more than over m and runs in no faster than rush m/s. Of 90 waves that met him lying, those that threw him mostly rose by more than 1.5 m; with 1.1 m he went under so often that climbing back on cost more than it saved.
// short: m, a board under this length he can press under (duck dive); a longer one he rolls over (turtle roll). See docs/CONTROLS.md
export const BIG = { rise: 1.5, soon: 0.6, over: 0.5, rush: 3, short: 2.2 };
const S = CONTACT.stride, clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), SEA = Math.PI; // the waves run to +x, so the sea is at heading pi
export function createLineup(field: Water, home: { x: number; z: number }, { reach = 60 } = {}) {
  const N = 8, pt = new Float64Array(3 * N), out = new Float64Array(S * N), flow = new Float64Array(FLOW.stride * N), read = (n: number, t: number) => field.contactMany(pt, t, out, n, 0.5, flow);
  const L = { goal: null, ready: false, doing: 'out', want: SEA, hit: 9, resting: 0 } as unknown as Lineup;
  const EYES = 32, white = new Uint8Array(EYES); let look = 0, scan = 0, k = 0, j = 0, rested = false, held = 0;
  // The way out as someone who knows the place sees it: how often each spot is white, from the waves of the next while, a few spots at a time; and from every spot the way home that costs least, time and white water together. Where it is worth it he goes in to quiet water, along the shore to the channel, out, and back along the outside.
  const GX = 11, GZ = 2 * Math.ceil(3 * reach / GRID.z) + 1, IN = 1, MID = (GZ - 1) / 2, n = GX * GZ, foam = new Float32Array(n), seen = new Float32Array(n), cost = new Float32Array(n);
  const survey = (t: number) => { const at = t + WAY.secs * ((k * 0.618034) % 1); for (let i = 0; i < N; i++) { const c = (k * N + i) % n; pt[3 * i] = home.x + (c % GX - IN) * GRID.x; pt[3 * i + 1] = 1e3; pt[3 * i + 2] = home.z + (Math.floor(c / GX) - MID) * GRID.z; } read(N, at); for (let i = 0; i < N; i++) { const c = (k * N + i) % n; foam[c] += flow[FLOW.stride * i + FLOW.turbulence] > WAY.front || out[S * i + CONTACT.roof] < 1e9 ? 1 : out[S * i + CONTACT.depth] < 0.6 ? 2 : 0; seen[c]++; } k++; if (k * N >= GRID.looks * n && k % Math.ceil(2 * n / N) === 0) { plan(); L.ready = true; for (let c = 0; c < n; c++) { foam[c] *= 0.7; seen[c] *= 0.7; } } };
  const step = (a: number, b: number, dx: number, dz: number) => Math.hypot(dx * GRID.x, dz * GRID.z) / GRID.speed * (1 + GRID.white * (foam[a] / seen[a] + foam[b] / seen[b]) / 2);
  const each = (c: number, f: Visit) => { const x = c % GX, z = (c - x) / GX; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if ((dx || dz) && x + dx >= 0 && x + dx < GX && z + dz >= 0 && z + dz < GZ) f(c + dx + dz * GX, dx, dz); };
  const plan = () => { cost.fill(1e9); cost[IN + MID * GX] = 0; for (let more = true, r = 0; more && r < 60; r++) { more = false; for (let q = 0; q < n; q++) { const c = r & 1 ? n - 1 - q : q; each(c, (d, dx, dz) => { const v = cost[d] + step(c, d, dx, dz); if (v < cost[c] - 1e-3) { cost[c] = v; more = true; } }); } } };
  const goal = [0, 0], next = (x: number, z: number) => { let c = clamp(Math.round((x - home.x) / GRID.x) + IN, 0, GX - 1) + GX * clamp(Math.round((z - home.z) / GRID.z) + MID, 0, GZ - 1); for (let i = 0; i < 2 && c !== IN + MID * GX; i++) { let b = c, least = 1e9; each(c, (d, dx, dz) => { const v = cost[d] + step(c, d, dx, dz); if (v < least) { least = v; b = d; } }); c = b; } goal[0] = home.x + (c % GX - IN) * GRID.x; goal[1] = home.z + (Math.floor(c / GX) - MID) * GRID.z; };
  const turn = (dt: number, R: Ride, h: number, want: number, body: number) => { const M = clamp(ARMS.stiff * wrap(want - h) + ARMS.damp * R.W[1], -ARMS.turn, ARMS.turn); if (R.hull.wetted > 0.05) R.W[1] -= M * dt / (R.I[1] + body); return M; }; // R.W[1] turns to the left, h to the right
  const headOf = (q: number[]) => Math.atan2(2 * (q[0] * q[2] - q[1] * q[3]), 1 - 2 * (q[1] * q[1] + q[2] * q[2]));
  // A wave that will throw him comes: he goes under it, with the board in his hands, and is up again when it is over.
  let how = '' as Hold | ''; let calm = 0, down = 0, rise = 0, rush = 0;
  // What comes over the place x, z in the next secs: by how much the water rises there, m, and how fast it runs in, m/s
  const come = (x: number, z: number, t: number, y: number, secs: number) => { rise = rush = 0; for (let q = 0; q <= secs; q += 0.3) { pt[0] = x; pt[1] = 1e3; pt[2] = z; read(1, t + q); rise = Math.max(rise, out[CONTACT.y] - y); rush = Math.max(rush, out[CONTACT.u]); if (out[CONTACT.roof] < 1e9) rise = 9; } };
  const under = (dt: number, t: number, R: Ride) => { down += dt; if ((look -= dt) <= 0) { look = 0.1; pt[0] = R.X[0]; pt[1] = 1e3; pt[2] = R.X[2]; read(1, t); come(R.X[0], R.X[2], t, out[CONTACT.y], 1.2); calm = rise > BIG.over || rush > BIG.rush ? 0 : calm + 0.1; } if (calm > 0.15 && down > 1 || down > 7) { R.dive('up'); if (R.R[4] > 0.6) { R.dive(null); L.doing = 'up'; } } };
  // In the water beside his board: he turns its nose to the sea before he climbs on, unless that takes too long. True when he may climb.
  L.swim = (dt, t, R, board) => { if ((scan -= dt) <= 0) { scan = 1 / 15; survey(t); } if (R.hug) { under(dt, t, R); return false; } if (!R.near) { held = Math.max(0, held - dt / 4); return true; } const h = headOf(board.q); if (Math.abs(wrap(SEA - h)) < 0.5 || (held += dt) > 6) return true; turn(dt, R, h, SEA, 0); return false; };
  L.step = (dt, t, R, board, I) => { held = 0; how ||= R.gear.board.length < BIG.short ? 'duck' : 'turtle';
    const p = board.p, h = headOf(board.q);
    if ((scan -= dt) <= 0) { scan = 1 / 15; survey(t); }
    if ((look -= dt) <= 0) { // what will come where he is: he sees it coming
      look = 0.06; L.hit = 99; const every = EYES / N; for (let i = 0; i < N; i++) { const q = j + i * every; pt[0] = p[0]; pt[1] = 1e3; pt[2] = p[2]; read(1, t + (q + 0.5) * WAY.sees / EYES); white[q] = flow[FLOW.turbulence] > WAY.front || out[CONTACT.ny] < WAY.steep || out[CONTACT.roof] < 1e9 ? 1 : 0; } j = (j + 1) % (EYES / N); for (let i = EYES - 1; i >= 0; i--) if (white[i]) L.hit = (i + 0.5) * WAY.sees / EYES;
      const left = p[0] - home.x, side = home.z - p[2]; rested = Math.hypot(left, home.z - p[2]) < (rested ? WAY.far : WAY.near);
      const near = Math.hypot(left, side) < 1.5 * GRID.x || !L.ready; if (near) { goal[0] = home.x - 4; goal[1] = home.z; } else next(p[0], p[2]); L.goal = goal; const way = Math.atan2(goal[1] - p[2], goal[0] - p[0]), inward = Math.cos(way) > 0.5; // on the way in the white water may carry him
      if (Math.abs(h) > 1.2 && L.hit <= 2 && (come(p[0], p[2], t, p[1], BIG.soon), rise > BIG.rise) && R.dive?.(how)) { L.doing = 'under'; L.dives = (L.dives || 0) + 1; down = calm = 0; R.extBoard.fill(0); return; }
      const face = inward && Math.abs(h) < 1.2 ? 0 : SEA; if (L.hit < WAY.turns + Math.abs(wrap(face - h)) / WAY.swing) { L.doing = 'foam'; L.want = face; } else if (rested) { L.doing = 'home'; L.want = SEA; } else { L.want = way; L.doing = Math.abs(Math.sin(L.want)) > 0.8 ? 'across' : Math.cos(L.want) > 0 ? 'in' : 'out'; }
    }
    const M = turn(dt, R, h, L.want, ARMS.body), wet = R.hull.wetted > 0.05 ? 1 : 0; L.resting = L.doing === 'home' ? 1 : 0;
    R.rests = wet * Math.max(L.resting, Math.abs(M) / ARMS.turn * 0.7); // arms that turn the board, or rest, do not drive it (paddle() in src/ride/prone.js)
    I.roll = 0; I.fore = 0;
  };
  return L;
}
