// What breaks when he falls. It only looks: at how fast each part of the rag doll (rag.js) meets the water, the bottom and the board, step by step of the ride, and changes nothing of it. docs/BONES.md says where the numbers come from and which are chosen.
//   const bones = createBones({ seed, hard, vest, gentle });   each step of the fall: bones.before(rag); rag.step(...); bones.after(rag, dt)      bones.list: [{ id, side: 1 right, -1 left, 0, many, load, by, t }] in the order they broke
// Chance is only in how strong his bones are: one number for each bone, drawn from the seed. The same ride breaks the same bones.
import { HIPR, HIPL, WAIST, SHR, SHL, NECK, HEAD, KNEER, KNEEL, ANKR, ANKL, ELBR, ELBL, HANDR, HANDL, N } from './rag.js';
// name, how many of them a body has to give, the dry word for it
export const BONES = {
  skull: ['Skull', 'Hard head. Not hard enough.'], nose: ['Nose', 'The board says hello.'], neck: ['Neck', 'Nobody move him.'], collar: ['Collarbone', 'No paddling for six weeks.'], blade: ['Shoulder blade', 'Rare. Well done.'], ribs: ['Rib', 'No laughing for a month.'], back: ['Back', 'He was going to sit down anyway.'], tail: ['Tailbone', 'Standing room only.'],
  forearm: ['Forearm', 'The other one still waves.'], wrist: ['Wrist', 'He tried to stop the island.'], thigh: ['Thigh bone', 'The big one.'], shin: ['Shin', 'It bends here now.'], ankle: ['Ankle', 'Slippers until spring.'], heel: ['Heel', 'He found the bottom.'], ear: ['Eardrum', 'Pardon?']
};
export const SOFT: Partial<Record<Bone, boolean>> = { ear: true }; // hurts, but is no bone and is not counted
// Half of all men break at this load; SPREAD: how much they differ (standard deviation of its logarithm). kN, but for: ribs, back, blade m/s of flat water against the trunk; ear kPa; onto the bottom m/s; from the board J
export const LIMITS = { neck: 4.15, skull: 5.2, collar: 2.75, heel: 7.0, shin: 12, ribs: 17, back: 16.5, blade: 20, ear: 100 }, SPREAD = 0.25;
export const FLOOR: Record<number, Blow> = { [HEAD]: ['neck', 4.5], [NECK]: ['collar', 5.5], [SHR]: ['collar', 5], [SHL]: ['collar', 5], [WAIST]: ['ribs', 6], [HIPR]: ['tail', 6], [HIPL]: ['tail', 6], [HANDR]: ['wrist', 5], [HANDL]: ['wrist', 5], [ELBR]: ['forearm', 5.5], [ELBL]: ['forearm', 5.5], [KNEER]: ['shin', 7], [KNEEL]: ['shin', 7], [ANKR]: ['heel', 7], [ANKL]: ['heel', 7] };
export const BOARD: Record<number, Blow> = { [HEAD]: ['nose', 30], [SHR]: ['collar', 90], [SHL]: ['collar', 90], [WAIST]: ['ribs', 90], [ELBR]: ['forearm', 60], [ELBL]: ['forearm', 60], [HANDR]: ['wrist', 60], [HANDL]: ['wrist', 60], [KNEER]: ['shin', 110], [KNEEL]: ['shin', 110], [ANKR]: ['ankle', 70], [ANKL]: ['ankle', 70] };
export const FLAT = 3; // how much more the flat of a board may bring than its edge. Chosen
export const GROUND: Record<string, 'sand' | 'rock'> = { nazare: 'sand', wedge: 'sand', mavericks: 'rock', steamer: 'rock', jaws: 'rock', waimea: 'rock', rincon: 'rock', sunset: 'rock' }; // what the bottom is; coral reef where nothing stands
export const HARD: Record<string, number> = { reef: 1, rock: 1, sand: 1.6 }, VEST = 1.2; // how much faster he may come down on sand; how much more a trunk in a padded vest stands. Both chosen
// peak force, N, per (m/s)^2 in water without air: the head first, the hands first, the feet first (Pandey and others, 2022)
export const SLAM = { head: 17.4, hands: 8.9, feet: 27.3 }, DRY = 0.08; // DRY: s a part has to be out of the water before it can strike it again
const PARTS = { shinR: 2, shinL: 3, handR: 6, handL: 7, head: 8, hips: 9, chest: 10 }; // where rag.wet has them
export const hash = (...a: unknown[]) => { let h = 2166136261; for (const c of a.join()) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const draw = (seed: number, name: string) => { let a = hash(seed, name); const r = () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; r(); return Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r()); };
export function createBones({ seed = 0, hard = 'reef', vest = false, gentle = false, mass = 6 }: { seed?: number; hard?: string; vest?: boolean; gentle?: boolean; mass?: number } = {}) {
  const list: Broken[] = [], had = new Set<string>(), v0 = new Float64Array(3 * N), wet: number[] = [], dry: number[] = [], V = [0, 0, 0], Y = [0, 0, 0], Z = [0, 0, 0], F = [0, 0, 0], touch = new Set<number>(); let on = 0, t = 0, top: Partial<Record<Bone, number>> = {};
  const strong = (id: Bone, side: number) => Math.exp(SPREAD * Math.max(-2.5, Math.min(2.5, draw(seed, id + side)))), sideOf = (i: number) => [HIPR, SHR, KNEER, ANKR, ELBR, HANDR].includes(i) ? 1 : [HIPL, SHL, KNEEL, ANKL, ELBL, HANDL].includes(i) ? -1 : 0;
  // load as a share of what half of all men stand, in terms of force: speeds come squared
  const hit = (id: Bone, side: number, load: number, by: Broken['by']) => { top[id] = Math.max(top[id] || 0, load); if (gentle) return; const k = id + side; if (had.has(k)) return; const s = strong(id, side) * (vest && (id === 'ribs' || id === 'back') ? VEST : 1); if (load < s) return; had.add(k); list.push({ id, side, many: id === 'ribs' ? Math.min(5, 1 + Math.floor((load / s - 1) / 0.12)) : 1, load, by, t }); };
  const dirs = (x: ArrayLike<number>) => { let y = 0, z = 0; for (let k = 0; k < 3; k++) { Y[k] = x[3 * NECK + k] - (x[3 * HIPR + k] + x[3 * HIPL + k]) / 2; Z[k] = x[3 * SHR + k] - x[3 * SHL + k]; y += Y[k] ** 2; z += Z[k] ** 2; } for (let k = 0; k < 3; k++) { Y[k] /= Math.sqrt(y) || 1; Z[k] /= Math.sqrt(z) || 1; } F[0] = Y[1] * Z[2] - Y[2] * Z[1]; F[1] = Y[2] * Z[0] - Y[0] * Z[2]; F[2] = Y[0] * Z[1] - Y[1] * Z[0]; }, dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // How fast some points of his went against the water that was nearest: into V. Gives how much of it is water and not air
  const against = (r: Falling, pts: number[]) => { const m = [0, 0, 0]; V[0] = V[1] = V[2] = 0; for (const i of pts) for (let k = 0; k < 3; k++) { V[k] += v0[3 * i + k] / pts.length; m[k] += r.x[3 * i + k] / pts.length; } let A = r.at[0], e = Infinity; for (const a of r.at) { const q = (a.p[0] - m[0]) ** 2 + (a.p[1] - m[1]) ** 2 + (a.p[2] - m[2]) ** 2; if (q < e) { e = q; A = a; } } for (let k = 0; k < 3; k++) V[k] -= A.u[k]; return Math.max(0, 1 - (A.air || 0)); };
  const water = (part: string, r: Falling) => {
    const x = r.x; if (part === 'head') { const w = against(r, [HEAD]), y = dot(V, Y), n = Math.hypot(...V), z = dot(V, Z), hands = r.wet[PARTS.handR] > 0 && r.wet[PARTS.handL] > 0 && [HANDR, HANDL].every(i => (x[3 * i] - x[3 * HEAD]) * Y[0] + (x[3 * i + 1] - x[3 * HEAD + 1]) * Y[1] + (x[3 * i + 2] - x[3 * HEAD + 2]) * Y[2] > 0.1);
      if (y > 0.75 * n && !hands) { const f = SLAM.head * w * y * y / 1e3; hit('neck', 0, f / LIMITS.neck, 'water'); hit('skull', 0, f / LIMITS.skull, 'water'); } hit('ear', z > 0 ? 1 : -1, 0.5 * w * z * z / LIMITS.ear, 'water'); return; }
    if (part === 'handR' || part === 'handL') { const s = part === 'handR' ? 1 : -1, w = against(r, s > 0 ? [HANDR, ELBR] : [HANDL, ELBL]), a = [0, 1, 2].map(k => x[3 * (s > 0 ? HANDR : HANDL) + k] - x[3 * (s > 0 ? SHR : SHL) + k]), l = Math.hypot(...a) || 1, y = dot(V, a) / l; if (l > 0.55 && dot(a, Y) > 0.7 * l && y > 0.8 * Math.hypot(...V)) hit('collar', s, SLAM.hands * w * y * y / 1e3 / LIMITS.collar, 'water'); return; }
    if (part === 'shinR' || part === 'shinL') { const s = part === 'shinR' ? 1 : -1, K = s > 0 ? KNEER : KNEEL, A = s > 0 ? ANKR : ANKL, w = against(r, [K, A]), a = [0, 1, 2].map(k => x[3 * A + k] - x[3 * K + k]), l = Math.hypot(...a) || 1, y = dot(V, a) / l; if (y > 0.8 * Math.hypot(...V)) { const f = SLAM.feet * w * y * y / 1e3; hit('heel', s, f / LIMITS.heel, 'water'); hit('shin', s, f / LIMITS.shin, 'water'); } return; }
    const w = against(r, part === 'chest' ? [SHR, SHL, WAIST, NECK] : [HIPR, HIPL, WAIST]), y = dot(V, Y), f = dot(V, F), z = dot(V, Z), n2 = w * (f * f + z * z); if (part === 'chest') { hit('ribs', z > 0 ? 1 : -1, n2 / LIMITS.ribs ** 2, 'water'); if (f < 0 && -f > Math.abs(z)) hit('blade', z > 0 ? 1 : -1, w * f * f / LIMITS.blade ** 2, 'water'); }
    else if (-y > 0.7 * Math.hypot(...V)) { const knee = [0, 1, 2].map(k => (x[3 * KNEER + k] + x[3 * KNEEL + k] - x[3 * HIPR + k] - x[3 * HIPL + k]) / 2); if (dot(knee, Y) > -0.15) hit('back', 0, w * y * y / LIMITS.back ** 2, 'water'); } // seat first, with the legs out of the way
  };
  return { list, top,
    before(r: Falling) { v0.set(r.v); for (let n = 0; n < r.wet.length; n++) wet[n] = r.wet[n]; on = r.on || 0; },
    after(r: Falling, dt: number) {
      t += dt; let told = false; for (const [part, n] of Object.entries(PARTS)) { if (wet[n] === 0) { dry[n] = (dry[n] ?? DRY) + dt; if (r.wet[n] > 0 && dry[n] >= DRY) { if (!told) { dirs(r.x); told = true; } water(part, r); } } if (r.wet[n] > 0) dry[n] = 0; }
      const now = r.on || 0; for (let i = 0; now & ~on && i < N; i++) if (now >> i & 1 && !(on >> i & 1) && FLOOR[i]) { const [id, v] = FLOOR[i], down = Math.max(0, -v0[3 * i + 1]) / (v * (HARD[hard] || 1)); hit(id, id === 'neck' || id === 'tail' ? 0 : id === 'ribs' ? 1 : sideOf(i) || 1, down * down, 'bottom'); if (i === HEAD) hit('skull', 0, (down * 0.75) ** 2, 'bottom'); }
      const B = r.board; if (B && !B.feet) for (const k of Object.keys(BOARD)) { const i = +k, a = r.x[3 * i] - B.p[0], b = r.x[3 * i + 1] - B.p[1], c = r.x[3 * i + 2] - B.p[2], u = a * B.X[0] + b * B.X[1] + c * B.X[2], w = a * B.Z[0] + b * B.Z[1] + c * B.Z[2], y = a * B.Y[0] + b * B.Y[1] + c * B.Y[2], near = i <= NECK || i === HEAD ? 0.10 : 0.06, at = Math.abs(u) < B.half && Math.abs(w) < B.wide + near && y > -near && y < B.thick + near; if (!at) { touch.delete(i); continue; } if (touch.has(i)) continue; touch.add(i); // only how fast they close in counts, across the side of the board he meets; its flat spreads the blow, its edge and its ends do not
        const g = [v0[3 * i] - B.v![0], v0[3 * i + 1] - B.v![1], v0[3 * i + 2] - B.v![2]], gaps = [[y > B.thick / 2 ? B.thick + near - y : y + near, B.Y, y > B.thick / 2 ? 1 : -1, FLAT] as Side, [B.wide + near - Math.abs(w), B.Z, w > 0 ? 1 : -1, 1] as Side, [B.half - Math.abs(u), B.X, u > 0 ? 1 : -1, 1] as Side].sort((p, q) => p[0] - q[0])[0], s = Math.max(0, -dot(g, gaps[1]) * gaps[2]); if (!s) continue;
        const M = r.m[i] * (i === WAIST ? 3 : 1.5), E = 0.5 * s * s * M * mass / (M + mass) / gaps[3]; if (i === HEAD) { dirs(r.x); if (-dot(gaps[1], F) * gaps[2] < 0.5) { hit('skull', 0, E / 200, 'board'); continue; } } /* only a board before his face meets his nose */ const [id, J] = BOARD[i]; hit(id, id === 'nose' ? 0 : id === 'ribs' ? (c >= 0 ? 1 : -1) : sideOf(i), E / J, 'board'); }
    }
  };
}
// How many bones that are: soft parts do not count, each rib does.
export const count = (list: Pick<Broken, 'id' | 'many'>[]) => list.reduce((n, b) => n + (SOFT[b.id] ? 0 : b.many), 0);
export const nameOf = (b: Pick<Broken, 'id' | 'many' | 'side'>) => { const s = b.side > 0 ? 'right' : 'left', n = BONES[b.id][0]; return b.id === 'ribs' ? b.many > 1 ? `${b.many} ribs, ${s}` : `Rib, ${s}` : b.side ? `${n}, ${s}` : n; };
type Falling = Pick<import('./rag.js').Rag, 'x' | 'v' | 'wet' | 'on' | 'at' | 'm' | 'board'>;
type Bone = keyof typeof BONES;
type Blow = [bone: Bone, half: number];
// side: 1 right, -1 left, 0 the middle; load: as a share of what half of all men stand; t: s since the fall began
export interface Broken { id: Bone; side: number; many: number; load: number; by: 'water' | 'bottom' | 'board'; t: number }
export type Bones = ReturnType<typeof createBones>;
// A side of the board: m to it, its axis, which way, how far it spreads the blow
type Side = [gap: number, axis: number[], way: number, spread: number];
