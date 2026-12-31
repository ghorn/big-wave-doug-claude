// Named moments of a ride, to begin in the middle of it: a place, its sea, a wave, what he stands on, and what the thumbs did from the start of the ride up to there. No page in here.
// A scene is plain data (JSON), the ones of the game (scenes.data.js) and the ones a player keeps alike:
//   { key, name, say, release,                      key: only those of the game have one; release: only the others, the number of the game it was kept in: in no other does it come to the same place. say: one line on what to try; the words are for whoever writes the lessons
//     place, size, wind,                             the place by its key, and the size and the wind as in the menu, null for those of the place
//     kind, start, gear, stance, parts,        as Game.choice
//     plan, n, hands, at: [x, y, z],                 the start as the scout found it; steps of the ride up to the moment; the thumbs; where the board is then
//     lesson,                                        true: only a lesson begins there, it does not stand on the sheet
//     secs, goal: { what, least } }                  how long it goes on; what counts: round (degrees), g, secs or kept (share), as in loop.js, or no goal
// hands: for each part of the log that is not 0 all the time, [step, value, step, value, ...], values in thousandths, null for none. Between two of them a thumb goes straight, a button stays as it was.
//   const s = keepScene(record, { n, at, tol })    from Game.record(). The thumbs are thinned out, so the way there is ridden again before it is kept: arrives()
//   logOf(s, FIELDS)                               a row of the log for each step
//   const job = game.lead(s.plan, logOf(s, FIELDS), s.n)     rides there, one step for each next()
//   arrives(s, p)                                  is the board, at p, where it was? false: the sea or the ride have been changed since
//   await linkText(s), await fromLink(text)        for ?scene=...; null for what is none
// The hands and not the state, because they fit into a link and still say what to do when a detail of the ride changes. What they lead to is then slightly another moment; NEAR says how much of that is taken.
export const NEAR = 1.5, SECS = 6, TOLS = [4e-3, 1e-3, 0]; // m; s; how exactly the thumbs are kept, first the shortest that will do
const HELD = new Set(['action', 'deed', 'hand', 'asks']), same = (a: number, b: number) => a === b || a !== a && b !== b, num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
function thin(v: Float64Array, tol: number, held: boolean) { // the steps that are enough
  const n = v.length, keep = new Set([0]); let a = 0; const line = (a: number, b: number) => { const wait = [[a, b]]; while (wait.length) { const [i, j] = wait.pop()!; let far = tol, at = -1; for (let k = i + 1; k < j; k++) { const d = Math.abs(v[k] - (v[i] + (v[j] - v[i]) * (k - i) / (j - i))); if (d > far) { far = d; at = k; } } if (at > 0) { keep.add(at); wait.push([i, at], [at, j]); } } };
  if (held) { for (let k = 1; k < n; k++) if (!same(v[k], v[k - 1])) keep.add(k); } else for (let k = 1; k <= n; k++) if (k === n || Number.isNaN(v[k]) !== Number.isNaN(v[a])) { if (!Number.isNaN(v[a]) && k - 1 > a) { keep.add(k - 1); line(a, k - 1); } if (k < n) keep.add(k); a = k; }
  return [...keep].sort((x, y) => x - y);
}
export function handsOf(log: Float32Array, fields: string[], n: number, tol = TOLS[0]) {
  const F = fields.length, o: Hands = {}, round = (v: number) => Number.isNaN(v) ? null : tol ? Math.round(v * 1000) : v * 1000;
  fields.forEach((name, i) => { const v = new Float64Array(n); for (let k = 0; k < n; k++) v[k] = log[k * F + i]; if (v.every(x => x === 0)) return; o[name] = thin(v, tol, HELD.has(name)).flatMap(k => [k, round(v[k])]); });
  return o;
}
export function logOf(s: Pick<Scene, 'hands' | 'n'>, fields: string[], n = s.n) {
  const F = fields.length, log = new Float32Array(n * F); fields.forEach((name, i) => { const p = s.hands[name]; if (!p) { return; } const held = HELD.has(name);
    for (let q = 0; q < p.length; q += 2) { const a = p[q]!, b = q + 2 < p.length ? p[q + 2]! : n, u = p[q + 1], w = p[q + 3]; for (let k = a; k < Math.min(b, n); k++) log[k * F + i] = u === null ? NaN : (held || !num(w) ? u : u + (w - u) * (k - a) / (b - a)) / 1000; } });
  return log;
}
const floats = (r: Pick<Taken, 'log'>) => { const s = atob(r.log), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return new Float32Array(b.buffer); };
export function keepScene(r: Taken, { n = r.steps, at, name = '', tol, secs = SECS, size = null, wind = null, ...more }: Wish = {} as Wish): Scene {
  const c = r.choice, { film, ...plan } = r.plan;
  return JSON.parse(JSON.stringify({ name, ...more, place: r.place?.key, size, wind, kind: c.kind, start: c.start, gear: c.gear, stance: c.stance, parts: c.parts || undefined, plan, n, hands: handsOf(floats(r), r.fields, n, tol), at: [...at].map(v => +v.toFixed(2)), secs }));
}
// Anything can stand in a link or be left in the storage
export const isScene = (s: Scene | null | undefined): s is Scene => !!s && [s.place, s.kind, s.start, s.gear].every(v => typeof v === 'string' && v.length < 40) && [s.size, s.wind].every(v => v === null || num(v)) && Number.isInteger(s.n) && s.n > 1 && s.n < 28800 && Array.isArray(s.at) && s.at.length === 3 && s.at.every(num) && !!s.plan && num(s.plan.t) && num(s.plan.release) && !!s.plan.start && ['x', 'y', 'z', 'heading', 'speed'].every(k => num(s.plan.start[k as 'x'])) && !!s.hands && Object.values(s.hands).every(p => Array.isArray(p) && p.length > 1 && p.length % 2 === 0 && p[0] === 0 && p.every((v, i) => i % 2 ? v === null || num(v) : Number.isInteger(v) && v! < s.n && (!i || v! > p[i - 2]!)));
export const arrives = (s: Pick<Scene, 'at'>, p: number[]) => Math.hypot(p[0] - s.at[0], p[1] - s.at[1], p[2] - s.at[2]) < NEAR;
const pipe = async (b: Uint8Array<ArrayBuffer>, S: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer()), MOST = 2e5;
export async function linkText(s: Scene) {
  let b = new TextEncoder().encode(JSON.stringify(s)), sign = 'j'; if (typeof CompressionStream !== 'undefined') try { b = await pipe(b, new CompressionStream('gzip')); sign = 'z'; } catch { /* an older phone: a longer link */ }
  let t = ''; for (const v of b) t += String.fromCharCode(v); return sign + btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export async function fromLink(text: string): Promise<Scene | null> { try { if (!/^[jz]/.test(text) || text.length > MOST) return null; const t = atob(text.slice(1).replace(/-/g, '+').replace(/_/g, '/')); let b = Uint8Array.from(t, c => c.charCodeAt(0)); if (text[0] === 'z') b = await pipe(b, new DecompressionStream('gzip')); const s = JSON.parse(new TextDecoder().decode(b)); return isScene(s) ? s : null; } catch { return null; } }
type Hands = Record<string, (number | null)[]>;
export interface Scene { key?: string; name: string; say?: string; release?: string; place: string; size: number | null; wind: number | null; kind: Kind; start: string; gear: string; stance: number; parts?: Parts | null; plan: Plan; n: number; hands: Hands; at: number[]; lesson?: boolean; secs: number; goal?: Goal | null }
// A ride as Game.record() gives it, and what is said of the moment
type Taken = Pick<ReturnType<Game['record']>, 'choice' | 'plan' | 'place' | 'steps' | 'fields' | 'log'>;
interface Wish extends Partial<Pick<Scene, 'n' | 'name' | 'secs' | 'size' | 'wind' | 'key' | 'say' | 'lesson' | 'goal' | 'release'>> { at: Iterable<number>; tol?: number }
type Kind = import('../ride/gear.js').Kind;
type Parts = import('../ride/gear.js').Parts;
type Plan = import('./spots.js').Plan;
type Goal = import('./loop.js').Goal;
type Game = import('./game.js').Game;
