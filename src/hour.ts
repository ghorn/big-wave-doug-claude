// The time of day somebody picks: the place's own daylight, the last hour of sun, or sunset. The sun goes down where it does at that place in its surf season, turned into the wave's own directions.
// Low sun by the usual formula for the sun's bearing; the earth's bending of light at the horizon is left out (half a degree). Lat, and declination of the sun: Teahupo'o in mid-May as in src/breaks.js, Pipeline in late December, Mavericks and Nazare in late January, Steamer Lane at the end of October, Jaws and Waimea in the middle of January, the Wedge in the middle of August, Rincon in late November.
import { SHOREWARD } from './wind.js';
import type { Sky } from './breaks.js';
import type { Gpu } from './draw.js';
interface Lit { hour?: string; envDirty: boolean; lighting(): void }
interface Hours { readonly now: string; set(h: string, keep?: boolean): void; panel(host: HTMLElement): Hours; host?: HTMLElement }
const WHERE: Record<string, number[]> = { teahupoo: [-17.85, 18.8], pipeline: [21.66, -23.4, 128], mavericks: [37.49, -18.5], nazare: [39.6, -18.5], steamer: [36.95, -18.5], jaws: [20.94, -21], waimea: [21.64, -21], sunset: [21.68, -21], wedge: [33.59, 14], rincon: [34.37, -20.5] }, R = Math.PI / 180, KEY = 'hour.v1'; // third: the bearing that breaks.js used for the sun of Pipeline; its map is turned on the coast there
export const HOURS: [string, string, number][] = [['day', 'Day', 0], ['late', 'Late light', 9], ['sunset', 'Sunset', 3.2]];
// Compass bearing of the afternoon sun when it stands el degrees high; and the same measured from the wave's +x, clockwise.
export const westOf = (key: string, el: number) => { const [lat, dec] = WHERE[key], c = (Math.sin(dec * R) - Math.sin(lat * R) * Math.sin(el * R)) / (Math.cos(lat * R) * Math.cos(el * R)); return 360 - Math.acos(Math.min(1, Math.max(-1, c))) / R; };
export const alongWave = (key: string, el: number) => (westOf(key, el) - (WHERE[key][2] ?? SHOREWARD[key as keyof typeof SHOREWARD]) + 360) % 360;
export const lightOf = (hour: string) => hour === 'sunset' ? 1.38 : hour === 'late' ? 1.12 : 1;
// What changes of a sky. At sunset a closed sky opens a little and the haze thins: otherwise there would be none to see. An open sea has no coast to measure from, the sun goes down ahead and to the side.
export function skyAt(key: string, sky: Sky, hour: string) {
  const h = HOURS.find(h => h[0] === hour); if (!h || !h[2]) return null; const el = h[2], k = hour === 'sunset' ? 1 : 0.6, open = Math.min(sky.cloud, 0.36), blue = [0.095, 0.135, 0.265];
  return { sunAz: WHERE[key] ? alongWave(key, el) : 150, sunEl: el, cloud: sky.cloud + (open - sky.cloud) * k, haze: sky.haze + (Math.min(sky.haze, 0.30) - sky.haze) * k, zenith: sky.zenith.map((v, i) => (v + (blue[i] - v) * 0.7 * k) * (1 - 0.35 * k)), horizon: sky.horizon.map(v => v * (1 - 0.30 * k)), sun: [1, 0.93, 0.80], dim: sky.dim?.map(v => v + (1 - v) * k) };
}
const kept = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
// Gives the engine its hour and keeps it on this device. ?hour=sunset for one visit only.
export function createHour(engine: Lit, changed: (h: string) => void = () => {}) {
  const asked = new URLSearchParams(location.search).get('hour'), ok = (h: string | null) => HOURS.some(o => o[0] === h), H: Hours = {
    get now() { return engine.hour || 'day'; },
    set(h, keep = true) { if (!ok(h)) return; engine.hour = h; engine.envDirty = true; engine.lighting(); if (keep && !ok(asked)) try { localStorage.setItem(KEY, h); } catch { /* private window */ } show(); changed(h); },
    panel(host) { const g = document.createElement('div'); g.className = 'gfx-seg'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Time of day'); for (const [k, name] of HOURS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.hour = k; b.textContent = name; b.onclick = () => H.set(k); g.append(b); } host.replaceChildren(g); H.host = host; show(); return H; },
  }, show = () => { for (const b of H.host?.querySelectorAll('button') || []) b.setAttribute('aria-pressed', String(b.dataset.hour === H.now)); };
  engine.hour = ok(asked) ? asked! : ok(kept()) ? kept()! : 'day'; engine.envDirty = true; engine.lighting(); return H;
}
// The colours of the sky as spray and mist take them. With the sun low the sky that is drawn, clouds and all, is gold and rose, and hor and zen, which it starts from, are not: spray lit by those stood cold blue beside a gold lip.
// LATE, DUSK: the mean of the drawn sky (engine.env) with the sun 9 and 3.2 degrees up, much the same at all four breaks. Half of the hue goes on, as in the water's foam (src/shaders.js, hr). As bright as before; by day hor and zen themselves.
const LATE = [0.49, 0.41, 0.39], DUSK = [0.46, 0.28, 0.23];
export function airLight({ sun, zen, hor }: Pick<Gpu['L'], 'sun' | 'zen' | 'hor'>) {
  const ss = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, lum = (c: number[]) => 0.3 * c[0] + 0.5 * c[1] + 0.2 * c[2], q = Math.exp(-9 * Math.max(sun[1], 0)), warm = ss(0.1, 0.24, q), k = ss(0.24, 0.6, q); if (!warm) return { hor, zen };
  const sky = LATE.map((v, i) => v + (DUSK[i] - v) * k), l = lum(sky), as = (c: number[]) => c.map((v: number, i: number) => v + (lum(c) * (0.5 + 0.5 * sky[i] / l) - v) * warm); return { hor: as(hor), zen: as(zen) };
}
