// Doug's Ditch: what the player sets of the wave there. docs/DITCH.md. Every start is alike and the wave never changes, so whatever differs from one ride to the next is the rider's doing.
import type { WaveField } from '../field.js';
interface Dial { name: string; from: number; to: number; first: number; bent?: boolean }
type Name = 'face' | 'near' | 'angle' | 'hollow';
const OLD = 40; // the first angle until 48.1. All four are kept when one is moved, and no step of the slider falls on 40: who has it kept never chose it
const KEY = 'ditch.v1', FACE = 0.5; // height of the face over the wave's scale, both sections
// name: beside the slider. from, to, first: what it sets. bent: equal ways on the slider are equal ratios, not equal steps
export const DIALS: Record<Name, Dial> = {
  face: { name: 'Height of the wave', from: 0.5, to: 15, first: 4, bent: true }, // m, trough to crest
  near: { name: 'Where he starts', from: 5, to: 0.5, first: 2 }, // clock units before the lip: to the right nearer to the curl, and steeper
  angle: { name: 'How fast it runs along', from: 65, to: 25, first: 60 }, // degrees between the crest and the line where it breaks: the smaller, the faster. At 60 a small thumb lineSet still keeps him at a height on the face, at 40 the wave runs away from him along the crest at every thumb
  hollow: { name: 'How far the lip throws', from: 0, to: 1, first: 0 }, // which of the two solved sections
};
const inside = (v: number, d: Dial) => Math.min(Math.max(d.from, d.to), Math.max(Math.min(d.from, d.to), v)), kept = (): Partial<Record<Name, number>> => { try { return JSON.parse(localStorage.getItem(KEY)!) || {}; } catch { return {}; } };
export const dialled = (() => { const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search), had = q ? kept() : {}, now = {} as Record<Name, number>; for (const [k, d] of Object.entries(DIALS) as [Name, Dial][]) { const v = q?.has(k) ? +q.get(k)! : k === 'angle' && had[k] === OLD ? undefined : had[k]; now[k] = Number.isFinite(v) ? inside(v!, d) : d.first; } return now; })();
export const at = (d: Dial, u: number) => d.bent ? d.from * (d.to / d.from) ** u : d.from + (d.to - d.from) * u, place = (d: Dial, v: number) => d.bent ? Math.log(v / d.from) / Math.log(d.to / d.from) : (v - d.from) / (d.to - d.from);
// The settings of the field for these dials. scale: that of the break
export const asSettings = (scale: number, d = dialled) => ({ size: d.face / FACE / scale, near: d.near, angle: d.angle, hollow: d.hollow });
// The line he may try to hold (holdline.js): whether it is there, and how high on the face, 0 trough, 1 crest. lineAt: that in m over still water. The trough lies .21 of the height below it and the crest .68 above it, nearly the same at every size and at 40 and 60 degrees; only close to the curl the crest is higher
export const LINE: Dial = { name: 'Line: height on the wave', from: 0.2, to: 0.6, first: 0.35 }, lineAt = (face: number, up: number) => face * (-0.21 + 0.89 * up);
const HELD = 'ditch.line'; export const lineSet = (() => { const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('line'); let k = {} as { on?: boolean; up?: number }; if (q === null) try { k = JSON.parse(localStorage.getItem(HELD)!) || {}; } catch { /* none kept */ } const up = q !== null ? +q : k.up; return { on: q !== null ? +q > 0 : k.on === true, up: Number.isFinite(up) && up! > 0 ? inside(up!, LINE) : LINE.first }; })();
// Where he starts, in figures: how steep the face is there, degrees from level at its steepest, how far off along the crest the lip comes down, m, and how fast the picture runs along the canal, m/s. Read off the wave itself
export function figures(F: WaveField, near = F.s.near ?? DIALS.near.first) {
  const w = F.wave(1), run = F.C / F.tan, t = w.T + 40, away = near * Math.sqrt(F.L / 9.81) * run, z = w.zp + w.dir * (40 * run + away), c = w.dx + F.C * (t - w.T) /* the crest */; let most = 0;
  for (let x = c - 0.2 * F.L; x < c + 2 * F.L; x += 0.005 * F.L) { const h = F.layers(x, z, t)[0]; if (h && h.ny > 0 && h.nx > 0) most = Math.max(most, Math.acos(Math.min(1, h.ny))); }
  return { steep: most * 180 / Math.PI, away, run, along: Math.hypot(F.C, run) };
}
// The canal in the world, for whoever builds what stands beside it. The breaking point runs along its middle line. at: a point of that line, where the breaking point is at time from; ahead: the way it runs, side: toward the bank where the wave is broken, both unit vectors in x, z; speed: m/s; s(t): how far the breaking point is from at. Point s, q of the canal is at + s ahead + q side
export function canal(F: WaveField) { const w = F.wave(1), run = w.dir * F.C / F.tan, speed = Math.hypot(F.C, run), ahead = [F.C / speed, run / speed], side = [w.dir * ahead[1], -w.dir * ahead[0]]; return { at: [w.dx, w.zp + w.dir * F.def.peakWidth], from: w.T, ahead, side, speed, face: FACE * F.L, depth: -F.bottom(0, 0), s: (t: number) => speed * (t - w.T) }; }
// The four sliders, and the line with its own. field(): the wave as it is; change(): it is to be made anew; line(): only the line is another
export function dials(box: HTMLElement, { field, change, line }: { field: () => WaveField; change: () => void; line: () => void }) {
  const D = box.ownerDocument, all = {} as Record<Name, HTMLInputElement>, say = {} as Record<Name, HTMLOutputElement>; let wait = 0 as unknown as ReturnType<typeof setTimeout>;
  for (const [k, d] of Object.entries(DIALS) as [Name, Dial][]) { const row = D.createElement('label'), out = say[k] = D.createElement('output'), e = all[k] = D.createElement('input'); row.className = 'row'; e.type = 'range'; e.min = '0'; e.max = '1'; e.step = '0.01'; row.append(d.name, ' ', out, e); box.append(row);
    e.oninput = () => { const v = at(d, +e.value); dialled[k] = k === 'face' ? +v.toPrecision(2) : +v.toFixed(2); try { localStorage.setItem(KEY, JSON.stringify(dialled)); } catch { /* not kept then */ } if (k === 'face') out.textContent = `${dialled.face} m`; clearTimeout(wait); wait = setTimeout(change, 120); }; }
  const sw = D.createElement('button'), row = D.createElement('label'), up = D.createElement('output'), e = D.createElement('input'), tell = () => { sw.setAttribute('aria-pressed', String(lineSet.on)); row.hidden = !lineSet.on; up.textContent = `${Math.round(100 * lineSet.up)} %${dialled.face < 2.5 ? ', hard to hold on so small a wave' : ''}`; if (D.activeElement !== e) e.value = String(place(LINE, lineSet.up)); }, put = () => { try { localStorage.setItem(HELD, JSON.stringify(lineSet)); } catch { /* not kept then */ } tell(); line(); };
  sw.type = 'button'; sw.className = 'tog'; sw.id = 'holdLine'; sw.textContent = 'Hold the line'; sw.onclick = () => { lineSet.on = !lineSet.on; put(); }; row.className = 'row'; e.type = 'range'; e.min = '0'; e.max = '1'; e.step = '0.025'; e.oninput = () => { lineSet.up = +at(LINE, +e.value).toFixed(2); put(); }; row.append(LINE.name, ' ', up, e); box.append(sw, row);
  return { show(on: boolean) { box.hidden = !on; if (!on) return; tell(); const q = figures(field()); for (const [k, d] of Object.entries(DIALS) as [Name, Dial][]) if (D.activeElement !== all[k]) all[k].value = String(place(d, dialled[k]));
    say.face.textContent = `${dialled.face} m`; say.near.textContent = `${q.away < 10 ? q.away.toFixed(1) : Math.round(q.away)} m from the lip, ${Math.round(q.steep)}\u00b0 steep`; say.angle.textContent = `${Math.round(q.along * 3.6)} km/h`; say.hollow.textContent = dialled.hollow < 0.34 ? 'a little' : dialled.hollow < 0.67 ? 'well' : 'far'; } };
}
