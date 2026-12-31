// ON TRIAL, off unless the address says light=1: the water's light on him, so that he belongs to the sea he stands on (docs/PLAY.md). Everything is worked out from the engine's own light and water; nothing is tuned per break.
//   1 From below. Where a side of him looks at the water it gets the colour of the water, where it looks away from it the light of the sky. "At the water" is measured from the face he stands on, not from straight down: on a steep wave the wall beside him is water too.
//   2 Mirror and contact. What of him and his board the water before him shows, softer the rougher the sea and the farther a limb is from it, and the light his body keeps from it close by. One draw call.
//   3 Wet cloth is darker, not only shinier, and dries in patches from the top. Skin and hair do not darken.
// The other files know only translate() and damped() (body.js), feed() (air.js), below() and soak() (sea.js) and createMirror() (mirror.js, called by gear.js). This file must not import body.js or air.js: they import it.
import { FLOOR_LOOK } from '../floor.glsl.js'; import { TILES } from '../tiles.js';
import type { Uniforms } from '../draw.js';
import type { Air, Sheet, Water } from './air.js';
type Look = Record<string, number[][] | undefined>; type Bed = Record<string, unknown>;
export type Sea = Pick<Water, 'contact' | 's' | 'def'> & { key?: string; open?: unknown; floor?: Pick<Rock, 'height'> | null; bottom?(x: number, z: number): number; };
interface Rock { height(x: number, z: number): number; material?(x: number, z: number): number }
interface Ground { t?: number | null; sheet?: Sheet | null; bed?: number[]; bedAt?: number | null }
const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
const asked = typeof location === 'object' && /[?&]light=1(&|$)/.test(location.search || '');
export const LIGHT = { built: asked, on: asked }; // built: the shaders can do it; on: they do, so that both can be seen at the same moment
const LEAN = 0.9; // how far "up" goes over from the world's to that of the water under him
// The shaders write the light from both sides as mix(GR,SK,.5+.5*N.y), and what a shiny thing shows as mix(GR,SK,ss(a,b,r.y)): there y becomes the height over the water's own plane.
export function translate(fs: string): string {
  if (!LIGHT.built || !fs.includes('mix(GR,SK') || !fs.includes('uniform vec4 uOpen')) return fs; let n = 0;
  fs = fs.replace(/mix\(GR,SK(\*\([^;]*?\)\))?,(\.5\+\.5\*|ss\([-.\d]+,[-.\d]+,)([A-Za-z])\.y/g, (m: string, k: string, f: string, v: string) => { n++; return `mix(GR,SK${k || ''},${f}over(${v})`; }).replace('vec3(S.y,M.y,G.y)', 'vec3(over(S),over(M),over(G))');
  if (!n) return fs; fs = fs.replace('uniform vec4 uOpen', `uniform vec4 uOver;float over(vec3 n){return mix(n.y,dot(n,uSN),uOver.x);}\nuniform vec4 uOpen`);
  fs = fs.replace('step(.5,gloss);', 'step(.5,gloss);if(s.soft>0.&&uOver.y>0.){float face=ss(1.38,1.5,vR.y);GR=mix(vec3(dot(GR,vec3(.21,.72,.07))),GR,.5-.25*face);wt*=.6-.2*face;}'); // By eye, not by the sums: skin takes half the colour of the water and the face a quarter, all of its brightness, and less of the wet shine. With all of it blind lookers called him sickly and his shins oiled.
  fs = fs.replace('min(s.rough,.24)', 'min(s.rough,uOver.y>0.&&s.soft<=0.&&s.hair<=0.?.42:.24)'); /* wet cloth has a broad dull shine, the points of light of .24 were those of rubber */ return fs.replace('s.col*=1.-.28*dp;', 's.col*=1.-.28*dp;if(s.soft<=0.&&s.hair<=0.&&uOver.y>0.){float dry=.55*noise(vR*vec3(6.,4.,6.))+.25*noise(vR*19.)+.35*ss(.7,1.6,vR.y);s.col*=1.-uOver.y*(1.-dp)*ss(-.12,.22,uWet-.75*dry);}'); }
// The game calls him wet only once he has fallen in (main.js), so all through a ride he was bone dry behind a wall of spray. Here white water round him soaks him in about a second, the spray of his own board in some six, and he dries in two minutes. He begins a third wet: he came by water.
export function soak(was: number | undefined, white: number, speed: number, dt: number): number { return was == null ? 0.33 : dt > 0 && dt < 0.5 ? was + (1 - was) * (1 - Math.exp(-dt * (1.2 * white + 0.16 * clamp((speed - 2) / 6, 0, 1)))) - dt / 120 * was : was; }
export const damped = (wet: number, view: { air?: Air | null }) => LIGHT.on ? Math.max(wet, view.air?.soak || 0) : wet;
const SOAK = 0.32; // so much darker is soaked cloth: water in it takes the place of the air, and more of the light is swallowed (Lekner and Dorf 1988; games take 0.3 to 0.7 for cloth, nothing for plastic)
export function feed(gl: WebGL2RenderingContext, u: Uniforms, s?: Sheet | null) { if (u.uOver) gl.uniform4f(u.uOver, LIGHT.on && s ? LEAN : 0, LIGHT.on ? SOAK : 0, 0, 0); }
// The light that comes up from the water he stands on, as WATER_FS has it for its body: more is scattered back from a face that stands up than from a level sea, and where it is shallow the lit bottom shines through, less what the water swallows on the way down and up. m keeps the last bottom, so that the edge of a reef does not blink.
const TILE = [0.36, 0.385, 0.355], NOTHING = [0, 0, 0]; // the tiles of the Ditch with a share of their dark lanes (src/tiles.js)
export const below = (ground: number[], F: Sea | undefined, m: Ground, full: number[] | undefined, sun: number[], dt?: number): number[] => { const S = m.sheet; if (!LIGHT.on || !S || !full || !F) return ground; const w = F.def.water, n = S.n, up = clamp((1 - n[1]) / 0.25, 0, 1), more = Math.max(0, 0.07 + 0.40 * up * (1 - 0.6 * n[1]) - 0.2);
  let bed: number[] = NOTHING, clear: number[] = NOTHING; if (!F.open && F.bottom) { const [x, y, z] = S.o, rock: Rock | null | undefined = F.floor, deep = Math.max(0.02, y - F.bottom(x, z)), way = 1.2 + 1 / Math.sqrt(1 - (1 - sun[1] ** 2) * 0.5625), look = (FLOOR_LOOK as Look)[F.key!], c = (TILES as Bed)[F.key!] ? TILE : look ? look[[0, 1, 2, 2][rock?.material?.(x, z) || 0]] || look[0] : null, see = 1 - 0.75 * up; if (c && deep < 40) { clear = w.absorb.map((a: number) => Math.exp(-(a + (w.murk || 0)) * deep * way) * see); bed = c.map((v, i) => v * clear[i]); } }
  const B = m.bed || [...bed, ...clear], k = m.bedAt === m.t ? 0 : m.bed && dt! > 0 && dt! < 0.5 ? 1 - Math.exp(-dt! / 0.3) : 1; m.bedAt = m.t; const now = m.bed = [...bed, ...clear].map((v, i) => B[i] + (v - B[i]) * k); return ground.map((v, i) => (v + w.scatter[i] * full[i] * more) * (1 - now[i + 3]) + now[i] * full[i]); };
