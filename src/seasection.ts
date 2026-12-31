// The Section tab on open water: a slice along the wind at the place the viewer looks at, true to scale, with the water's motion under it and the wind over it. Fetched when that tab is first opened there.
import { seaSlice, seaScales, gustIn, gustColour } from './seaviews.js'; import { STOPS } from './debug.js'; import { gaze } from './seacam.js'; import { windOf } from './windviz.js';
import type { Camera, Gpu } from './draw.js';
import type { Water } from './field.js';
import type { OpenSea } from './sea.js';
interface Slider { value: string | number; oninput(e: { target: HTMLInputElement }): void }
const css = (c: number[]) => `rgb(${c.slice(0, 3).map(v => Math.round(v * 255)).join()})`, H = 230, nice = (v: number) => [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10].findLast(q => q <= v) || 0.05;
let box: HTMLElement, $: <T = HTMLElement>(q: string) => T;
function build(pane: HTMLElement) {
  box = document.createElement('div'); box.id = 'seaSection'; box.innerHTML = `<canvas height="${H}" role="img" aria-label="Slice through the sea along the wind"></canvas><label class="row">Width shown <output></output><input id="seaWide" type="range" min="10" max="300" step="5"></label><table><thead><tr><th>At the dashed line</th><th>Downwind</th><th>Up</th><th>Across</th></tr></thead><tbody></tbody></table><p class="note"></p>`; pane.append(box); $ = <T>(q: string) => box.querySelector(q) as T;
  $<Slider>('input').oninput = e => { box.dataset.own = e.target.value; };
}
// How wide a slice shows the main waves: one length of the wind sea's, or of the swell's when there is no wind sea
export const wideOf = (F: OpenSea) => { const swell = F.used.filter(i => i < 8).map(i => 2 * Math.PI / F.w[i * 7 + 2]), l = F.sea.Lp || Math.max(...swell, 0) || 30; return Math.min(300, Math.max(15, Math.round(l / 5) * 5)); };
export function drawSeaSection(e: Gpu & { field: OpenSea; cam: Camera }, t: number, cam = e.cam) {
  if (!box) build(document.getElementById('pane-section')!); const F = e.field, C = $<HTMLCanvasElement>('canvas'), d = devicePixelRatio || 1, W = C.clientWidth, own = +box.dataset.own!, wide = own || wideOf(F); if (!W) return; if (!own) $<Slider>('input').value = wide; $('output').textContent = `${wide} m`;
  const g = C.getContext('2d')!, k = W / wide, sky = H * 0.34, down = (H - sky) / k, up = sky / k, at = gaze(cam), nx = 17, step = wide / nx, S = seaSlice(F, at.x, at.z, t, { half: wide / 2, deep: Math.min(down, F.def.bed), high: up, nx, step }), T = seaScales(F), X = (a: number) => W / 2 + a * k, Y = (y: number) => sky - y * k, sw = nice(2.5 * step / T.water), sa = nice(1.3 * step / Math.max(1, F.s.ms + T.gust)), c = Math.cos(F.head), s = Math.sin(F.head); let past = 0;
  if (C.width !== Math.round(W * d)) { C.width = Math.round(W * d); C.height = H * d; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = '#12242d'; g.fillRect(0, 0, W, H);
  g.beginPath(); g.moveTo(0, H); for (const p of S.line) g.lineTo(X(p.a), Y(p.y)); g.lineTo(W, H); g.closePath(); g.fillStyle = '#175062'; g.fill(); g.strokeStyle = '#f0f2f2'; g.lineWidth = 1.5; g.beginPath(); S.line.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p.a), Y(p.y))); g.stroke();
  const arrow = (a: number, y: number, u: number, v: number, colour: string) => { const x0 = X(a), y0 = Y(y), x1 = x0 + u * k, y1 = y0 - v * k, l = Math.hypot(x1 - x0, y1 - y0), h = Math.min(5, 0.5 * l), p = Math.atan2(y1 - y0, x1 - x0); g.strokeStyle = g.fillStyle = colour; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - 0.7 * h * Math.cos(p), y1 - 0.7 * h * Math.sin(p)); g.stroke(); g.beginPath(); g.moveTo(x1, y1); for (const q of [2.6, -2.6]) g.lineTo(x1 + h * Math.cos(p + q), y1 + h * Math.sin(p + q)); g.fill(); };
  for (const q of S.water) arrow(q.a, q.y, sw * (q.u * c + q.w * s), sw * q.v, STOPS.water[3]); for (const q of S.air) { const v = gustIn(F, [q.u, q.v, q.w], q.y); past += +(Math.abs(v) > T.gust); arrow(q.a, q.y, sa * (q.u * c + q.w * s), sa * q.v, css(gustColour(v, T.gust))); }
  g.setLineDash([4, 4]); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke(); g.setLineDash([]);
  // The same place in numbers
  const o = {} as Water, rows: string[] = [], wind = windOf(F), top = F.at(at.x, at.z, t), put = (n: string, u: number, v: number, w: number) => rows.push(`<tr><td>${n}</td>${[u * c + w * s, v, w * c - u * s].map(q => `<td>${(Math.abs(q) < 0.005 ? 0 : q).toFixed(2)}</td>`).join('')}</tr>`); for (const y of [10, 2]) put(`Wind, ${y} m up`, ...wind(at.x, top.y + y, at.z, t) as unknown as [number, number, number]); put('Surface', top.u, top.v, top.w); for (const y of [1, 3, 10]) if (top.y - y > F.bottom()) { F.water(at.x, top.y - y, at.z, t, o); put(`${y} m down`, o.u, o.v, o.w); }
  $('tbody').innerHTML = rows.join(''); $('.note').textContent = `m/s. Where you are looking, wind from left to right, true to scale. Arrows: water ${sw} s of travel, wind ${sa} s. Wind is red where it blows harder than its mean and blue where weaker, to ${T.gust} m/s${past ? `; ${past} beyond that, darker` : ''}.`;
}
