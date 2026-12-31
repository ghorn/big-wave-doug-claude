// The water's program for one place. The shader (WATER_FS) can draw every break; what is the same in every pixel of the break on show, src/breaks.js says so once and for all, is written into its text as a number. What only other waves need stands behind a condition that is then known when the program is built, and falls away: on an old tablet a quarter to a third of a frame. The picture is the same.
// Built when a place is asked for, behind its loading strip: src/boot.js, readyWater(). ?gfx=-place draws with the one program for all places instead.
import { BREAKS } from './breaks.js'; import { KELP } from './kelp.js'; import { TILES, TILES_GLSL } from './tiles.js';
type Four = [number, number, number, number];
type Numbers = { uCurtain: number; uSl: Four; uGap: number; uB2: Four; uFr: (number | null)[]; uThru: (number | null)[]; uM: (number | null)[]; uT: (number | null)[] };
const kept: Record<string, Numbers> = {}, f = (v?: number) => Math.fround(v || 0);
// null: not known here, as it changes with the size of the waves, the light or the time. The engine hands the same numbers to the shaders that are built for all places.
export const numbers = (key: string) => kept[key] ||= ((b): Numbers => { const s = b.slab; return {
  uCurtain: f(b.curtain), uSl: [s?.foam, s?.torn, s?.streaks, s?.dark].map(f) as Four, uGap: f(b.gaps), uB2: [f(b.wedge), f((b.wedgeWidth || 1) * (b.feathers ? -1 : 1)), f(b.spill), f(b.trail)],
  uFr: [...(b.fringe || [0, 1, 0]).slice(0, 3).map(f), null], uThru: [null, null, null, f(b.glass)], uM: [f(b.water.murk), f(b.swash), null, null], uT: [null, null, 0, b.plume && !s ? 1 : 0] }; })(BREAKS[key]);
const MAIN = 'void main(){', num = (x: number) => { const s = Number.isInteger(x) ? x + '.' : String(x); return x < 0 ? `(${s})` : s; };
// Only from main() on: the functions before it keep the names, which some of them share with the shader of the corners.
export const settle = (fs: string, values: Record<string, number | (number | null)[]>, lines = '') => { const i = fs.lastIndexOf(MAIN); let m = fs.slice(i); for (const [k, v] of Object.entries(values)) { if (typeof v === 'number') m = m.replace(new RegExp(`\\b${k}\\b`, 'g'), num(v)); else v.forEach((x, j) => { if (x != null) m = m.replace(new RegExp(`\\b${k}\\.${'xyzw'[j]}\\b`, 'g'), num(x)); }); } return fs.slice(0, i) + lines + m; };
export const settledFor = (fs: string, key: string) => settle(TILES[key] ? fs.replace('floorAlbedo(g,q,lod)', 'tiles(q,lod)') : fs, numbers(key), KELP[key] ? '' : (TILES[key] ? TILES_GLSL : '') + '\n#define kelp(p) 0.\n');
