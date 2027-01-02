// Doug's Ditch: what the player sets of the wave there. docs/DITCH.md. Every start is alike and the wave never changes, so whatever differs from one ride to the next is the rider's doing.
import { offshoreSpeed, offshoreDistance } from '../field.js';
const OLD = 40; // Before 48.1 the default angle was 40, between two steps of the old slider.
const KEY = 'ditch.v1', FACE = 0.5; // height of the face over the wave's scale, both sections
// name: beside the slider. from, to, first: what it sets. bent: equal ways on the slider are equal ratios, not equal steps
export const DIALS = {
  face: { name: 'Height of the wave', from: 0.5, to: 15, first: 4, bent: true }, // m, trough to crest
  near: { name: 'Where he starts', from: 5, to: 0.5, first: 2 }, // clock units before the lip: to the right nearer to the curl, and steeper
  angle: { name: 'Wave speed', from: 65, to: 25, first: 60 }, // degrees between the crest and the line where it breaks. Smaller angles give higher speeds.
  hollow: { name: 'Lip throw', from: 0, to: 1, first: 0 }, // which of the two solved sections
};
const noOffsets = () => ({speed: 0, distance: 0, throw: 0});
const inside = (v, d) => Math.min(Math.max(d.from, d.to), Math.max(Math.min(d.from, d.to), v));
const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const radians = Math.PI / 180;
// Same scales as WaveField and figures(). User adjustments are in km/h,
// metres from the lip, and percentage points of throw. The dials and
// shared URLs still use the original angle, time and section fraction.
const shore = face => 3.6 * offshoreSpeed(face / FACE);
const metres = (face, angle) => offshoreDistance(face / FACE) / Math.tan(angle * radians);
export function quantities(d) {
  return {speed: shore(d.face) / Math.sin(d.angle * radians), distance: d.near * metres(d.face,d.angle), throw: 100 * d.hollow};
}
// The old 4 m setting is the reference for speed and start. Start a little
// farther ahead on the shortest faces, where the board spans most of the face.
// Throw blends the two existing solved sections progressively with height.
export function recommended(face) {
  face = inside(face,DIALS.face);
  const angle = 60 + 0.65 * Math.log2(face/4);
  const near = Math.max(2,1+1/face);
  const hollow = 0.5 * (face-DIALS.face.from)/(DIALS.face.to-DIALS.face.from);
  return {face,angle,near,hollow};
}
const speedDial = (face, speed) => {
  const ratio = shore(face) / Math.max(speed,shore(face));
  return inside(+(Math.asin(ratio) / radians).toFixed(12),DIALS.angle);
};
function adjusted(face, offsets) {
  const base = recommended(face), q = quantities(base);
  const angle = offsets.speed ? speedDial(face, q.speed + offsets.speed) : base.angle;
  const near = offsets.speed || offsets.distance ? inside((q.distance + offsets.distance) / metres(face,angle),DIALS.near) : base.near;
  return {face,angle,near,hollow:inside(base.hollow + offsets.throw/100,DIALS.hollow)};
}
export function tuning(saved = {}, q = new URLSearchParams()) {
  const initial = Number.isFinite(saved.face) ? inside(saved.face,DIALS.face) : DIALS.face.first;
  const offsets = noOffsets(), value = recommended(initial);
  const update = (key, v) => {
    const current = quantities({...value,[key]:inside(v,DIALS[key])}), goal = quantities(recommended(value.face));
    const id = key === 'angle' ? 'speed' : key === 'near' ? 'distance' : 'throw';
    const diff = current[id] - goal[id];
    offsets[id] = Math.abs(diff) < 1e-9 ? 0 : diff;
    Object.assign(value,adjusted(value.face,offsets));
  };
  if (saved.offsets) {
    for (const id of Object.keys(offsets)) {
      const n = saved.offsets[id];
      if (Number.isFinite(n)) offsets[id] = n;
    }
    Object.assign(value,adjusted(initial,offsets));
  } else {
    // Old saves held all four raw dials, even when only one was touched.
    // Respect old custom values. 40 was an obsolete default, never a slider step.
    if (saved.angle === OLD) update('angle',DIALS.angle.first);
    for (const id of ['angle','near','hollow']) {
      const n = saved[id];
      if (Number.isFinite(n) && n !== DIALS[id].first && !(id === 'angle' && n === OLD)) update(id,n);
    }
  }
  const move = (id, v) => {
    if (!Number.isFinite(v)) return;
    if (id === 'face') Object.assign(value,adjusted(inside(v,DIALS.face),offsets));
    else update(id,v);
  };
  // An explicit URL wins even when the address also selects a new size.
  for (const id of ['face','angle','near','hollow']) {
    const s = q.get(id);
    if (s?.trim()) move(id,Number(s));
  }
  return {value, offsets, move, reset() {
    Object.assign(offsets,noOffsets());
    Object.assign(value,recommended(value.face));
  }, save: () => ({...value,offsets:{...offsets}})};
}
const selection = typeof location === 'undefined' ? tuning() : tuning(kept(),new URLSearchParams(location.search));
export const dialled = selection.value;
export const at = (d, u) => d.bent ? d.from * (d.to / d.from) ** u : d.from + (d.to - d.from) * u, place = (d, v) => d.bent ? Math.log(v / d.from) / Math.log(d.to / d.from) : (v - d.from) / (d.to - d.from);
// The settings of the field for these dials. scale: that of the break
export const asSettings = (scale, d = dialled) => ({ size: d.face / FACE / scale, near: d.near, angle: d.angle, hollow: d.hollow });
// The line he may try to hold (holdline.js): whether it is there, and how high on the face, 0 trough, 1 crest. lineAt: that in m over still water. The trough lies .21 of the height below it and the crest .68 above it, nearly the same at every size and at 40 and 60 degrees; only close to the curl the crest is higher
export const LINE = { name: 'Line: height on the wave', from: 0.2, to: 0.6, first: 0.35 }, lineAt = (face, up) => face * (-0.21 + 0.89 * up);
const HELD = 'ditch.line'; export const lineSet = (() => { const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('line'); let k = {}; if (q === null) try { k = JSON.parse(localStorage.getItem(HELD)) || {}; } catch { /* none kept */ } const up = q !== null ? +q : k.up; return { on: q !== null ? +q > 0 : k.on === true, up: Number.isFinite(up) && up > 0 ? inside(up, LINE) : LINE.first }; })();
// Ink and Hold the line are independent overlays. Neither changes the ride.
const INK = 'ditch.ink';
export const inkSet = { on: (() => {
  if (typeof location === 'undefined') return false;
  const q = new URLSearchParams(location.search).get('ink');
  if (q !== null) return q === '1';
  try { return localStorage.getItem(INK) === '1'; } catch { return false; }
})() };
// Where he starts, in figures: how steep the face is there, degrees from level at its steepest, how far off along the crest the lip comes down, m, and how fast the picture runs along the canal, m/s. Read off the wave itself
export function figures(F, near = F.s.near ?? DIALS.near.first) {
  const w = F.wave(1), run = F.C / F.tan, t = w.T + 40, away = near * Math.sqrt(F.L / 9.81) * run, z = w.zp + w.dir * (40 * run + away), c = w.dx + F.C * (t - w.T) /* the crest */; let most = 0;
  for (let x = c - 0.2 * F.L; x < c + 2 * F.L; x += 0.005 * F.L) { const h = F.layers(x, z, t)[0]; if (h && h.ny > 0 && h.nx > 0) most = Math.max(most, Math.acos(Math.min(1, h.ny))); }
  return { steep: most * 180 / Math.PI, away, run, along: Math.hypot(F.C, run) };
}
// The canal in the world, for whoever builds what stands beside it. The breaking point runs along its middle line. at: a point of that line, where the breaking point is at time from; ahead: the way it runs, side: toward the bank where the wave is broken, both unit vectors in x, z; speed: m/s; s(t): how far the breaking point is from at. Point s, q of the canal is at + s ahead + q side
export function canal(F) { const w = F.wave(1), run = w.dir * F.C / F.tan, speed = Math.hypot(F.C, run), ahead = [F.C / speed, run / speed], side = [w.dir * ahead[1], -w.dir * ahead[0]]; return { at: [w.dx, w.zp + w.dir * F.def.peakWidth], from: w.T, ahead, side, speed, face: FACE * F.L, depth: -F.bottom(0, 0), s: t => speed * (t - w.T) }; }
// The four sliders, and the line with its own. field(): the wave as it is; change(): it is to be made anew; line(): only a surface marking has changed
export function dials(box, { field, change, line, tell = s => s }) {
  const D = box.ownerDocument, all = {}, say = {};
  const hint = {}, words = {}, offsets = {};
  const reset = D.createElement('button');
  let wait;
  const entries = Object.entries(DIALS);
  function changed(held) {
    try { localStorage.setItem(KEY, JSON.stringify(selection.save())); } catch { /* private browsing */ }
    paint(undefined,held);
    renewLine();
    clearTimeout(wait);
    wait = setTimeout(change,120);
  }
  for (const [k,d] of entries) {
    const row = D.createElement('label'), out = say[k] = D.createElement('output'), e = all[k] = D.createElement('input');
    row.className = 'row'; row.dataset.dial = k;
    e.type = 'range'; e.min = '0'; e.max = '1'; e.step = k === 'face' ? '0.01' : '0.001';
    const track = D.createElement('span');
    track.className = 'ditch-track'; track.append(e);
    row.append(words[k] = D.createElement('span'),out,track);
    if (k === 'face') {
      // Use the slider's own inverse. These marks must never snap a drag.
      const ticks = D.createElement('span');
      ticks.className = 'height-ticks'; ticks.setAttribute('aria-hidden','true');
      for (const metres of [.5,.6,.7,.8,.9,1,2,3,4,5,6,7,8,9,10,15]) {
        const mark = D.createElement('span');
        mark.style.left = 100 * place(d, metres)+'%';
        if ([.5,1,2,5,10,15].includes(metres)) mark.textContent = String(metres);
        ticks.append(mark);
      }
      row.append(ticks);
    } else {
      hint[k] = D.createElement('small'); hint[k].className = 'ditch-guide';
      offsets[k] = D.createElement('small'); offsets[k].className = 'ditch-shift';
      row.append(hint[k],offsets[k]);
    }
    box.append(row);
    e.oninput = () => {
      const raw = at(d,+e.value);
      selection.move(k,k === 'face' ? +raw.toPrecision(2) : raw);
      changed(k);
    };
  }
  reset.type = 'button'; reset.className = 'ditch-reset';
  reset.onclick = () => { selection.reset(); changed(); };
  box.append(reset);
  const display = (k, v, places) => v.toFixed(places)+(k === 'angle' ? ' km/h' : k === 'near' ? ' m' : '%');
  function paint(current, held) {
    const base = recommended(dialled.face), goal = quantities(base), actual = quantities(dialled);
    const slope = current && figures(current);
    let shifted = false;
    for (const [k,d] of entries) {
      const input = all[k], row = input.parentElement.parentElement;
      const name = tell(d.name);
      words[k].textContent = name;
      input.setAttribute('aria-label',name);
      // Tapping Reset in Safari can leave the last range focused.
      if (held !== k) input.value = String(place(d,dialled[k]));
      if (k === 'face') {
        say.face.textContent = dialled.face+' m';
        input.setAttribute('aria-valuetext',say.face.textContent);
        continue;
      }
      const id = k === 'near' ? 'distance' : k === 'angle' ? 'speed' : 'throw';
      const offset = selection.offsets[id], clipped = Math.abs(actual[id]-goal[id]-offset)>1e-6;
      const guide = k === 'near' ? goal.distance / metres(dialled.face,dialled.angle) : base[k];
      row.style.setProperty('--mark',String(place(d,inside(guide,d))));
      const suffix = k === 'near' ? ' from lip' : '';
      // Show a finer digit for small adjustments so the two values can be distinguished.
      const places = k === 'hollow' ? 0 : 1;
      const fine = offset !== 0 && Math.abs(offset) < 10**-places ? places+1 : places;
      const value = display(k,actual[id],fine)+suffix;
      const ref = display(k,goal[id],fine);
      say[k].textContent = value + (k === 'near' && slope ? ' · '+Math.round(slope.steep)+'°' : '');
      hint[k].textContent = 'Recommended '+ref;
      const tiny = Math.abs(offset) < .5 * 10**-fine;
      const move = offset === 0 ? '' : (offset>0 ? '+' : '−')+(tiny ? '<' : '')+display(k,tiny ? 10**-fine : Math.abs(offset),fine);
      offsets[k].textContent = (clipped ? 'Limit' : '')+(clipped && move ? ' · ' : '')+move;
      input.setAttribute('aria-valuetext',[value, hint[k].textContent, offsets[k].textContent].filter(Boolean).join(', '));
      shifted ||= offset !== 0;
    }
    reset.textContent = 'Reset to recommended for '+dialled.face+' m';
    reset.disabled = !shifted;
  }
  const sw = D.createElement('button'), row = D.createElement('label');
  const up = D.createElement('output'), e = D.createElement('input');
  const lineReset = D.createElement('button');
  function renewLine() {
    sw.setAttribute('aria-pressed', String(lineSet.on));
    row.hidden = lineReset.hidden = !lineSet.on;
    lineReset.disabled = lineSet.up === LINE.first;
    const height = Math.round(100 * lineSet.up)+'%';
    up.textContent = height+(dialled.face < 2.5 ? ', hard to hold on so small a wave' : '');
    e.setAttribute('aria-valuetext', height);
    // Safari can keep focus on the slider after a tap on Reset.
    const position = place(LINE, lineSet.up);
    if (Math.abs(+e.value-position) > 1e-6) e.value = String(position);
  }
  function put() {
    try { localStorage.setItem(HELD, JSON.stringify(lineSet)); } catch { /* only this visit */ }
    renewLine();
    line();
  }
  sw.type = 'button'; sw.className = 'tog'; sw.id = 'holdLine';
  const title = D.createElement('span'), detail = D.createElement('small');
  detail.textContent = 'An orange line lies along the wave. Ride on it';
  title.append('Hold the line', detail); sw.append(title);
  sw.onclick = () => {
    lineSet.on = !lineSet.on;
    lineSet.up = LINE.first;
    put();
  };
  row.className = 'row';
  e.type = 'range'; e.min = '0'; e.max = '1'; e.step = '0.025';
  e.id = 'lineHeight'; e.setAttribute('aria-label', LINE.name);
  e.oninput = () => { lineSet.up = +at(LINE, +e.value).toFixed(2); put(); };
  row.append(LINE.name, ' ', up, e);
  lineReset.type = 'button'; lineReset.id = 'resetLine';
  lineReset.textContent = 'Reset line to '+Math.round(100 * LINE.first)+'%';
  lineReset.onclick = () => { lineSet.up = LINE.first; put(); };
  box.append(sw, row, lineReset);
  const ink = D.createElement('button'), inkLabel = D.createElement('span'), inkHint = D.createElement('small');
  ink.type = 'button'; ink.className = 'tog'; ink.id = 'inkTraces';
  inkHint.textContent = 'The 1 m grid follows the curl. It leaves out mixing and sideways drift, which can exceed a metre.';
  inkLabel.append('Ink traces', inkHint); ink.append(inkLabel); box.append(ink);
  const renewInk = () => ink.setAttribute('aria-pressed', String(inkSet.on));
  ink.onclick = () => {
    inkSet.on = !inkSet.on;
    try { localStorage.setItem(INK, inkSet.on ? '1' : '0'); } catch { /* only this visit */ }
    renewInk(); line();
  };
  return { said: () => dialled.face+' m, '+Math.round(figures(field()).along*3.6)+' km/h',
    show(on) { box.hidden = !on; if (on) { renewLine(); renewInk(); paint(field()); } } };
}
