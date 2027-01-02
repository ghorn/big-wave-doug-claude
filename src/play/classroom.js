// The lessons on the page: the sheet "Learn", and during one the line, the arrow, the tick, Skip and Stop in the box of the hints. What a lesson is and how he does it: school.js. Its look is in school.css, which the page links.
//   const room = createClassroom({ hint, store, tell, side, open, stop, press })    hint: #hint; store: like localStorage; tell(text): a line in the words for this rider; side(s) -> 'left' or 'right' as the pad says it, +1 his right
//                                      open(start, { onTry(dir), onEnd(), onStop() }) async -> into that scene, round and round; stop(home): no more of it, and with home back to the title; press(button, fn): a tap that counts with a thumb on the water; keys(): true where he plays on a keyboard
//   room.panel(box, { leave, more })   the sheet; leave() closes it, more: what stands below the lessons
//   await room.run(lesson)             room.stop(), room.skip()      room.on: the lesson that runs, or null      room.shown: it, or the last tick, is to be seen      room.next: the one after this, or null      room.fell(feet): the try ended too soon      room.offer: the same, but only until the ride in which he learned this one is over: for the page after it      room.anew(): another ride begins
//   room.waits(ends)                 before each frame, ends() -> the thumbs as they are now: true while the scene stands still for him to read, until a thumb moves
//   room.frame(t, s)                   each frame of the ride, t on its own clock (where drawing is slow it goes slower than the player's), s as Class.step wants it; what it returned
import { LESSONS, EVERY, Class, Wait } from './school.js'; import { STARTS } from './school.data.js';
import { SCENES } from './scenes.data.js';
const KEY = 'wave-lab:lessons', SEEN = 6, el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; }, ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M12.500 5.500 19 12l-6.500 6.500"/></svg>', TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.700 4.700L19 7.500"/></svg>'; // SEEN: s the last tick stays
// The boat title has the same list and progress. Only starting a lesson needs Play.
function progress(store) {
  try { return (JSON.parse((store ?? localStorage).getItem(KEY)) || []).filter(k => EVERY.some(l => l.key === k)); }
  catch { return []; }
}
function compareSteering(run) {
  const starts = SCENES.filter(s => s.matched).map(s =>
    el('button', { type: 'button', className: 'line go-on', onclick: () => run(s) },
      el('span', {}, s.name, el('small', { textContent: s.say }))));
  return el('details', { className: 'steering-starts' },
    el('summary', {}, el('span', {}, 'Compare steering', el('small', { textContent: 'Three six-second loops' }))),
    el('div', { className: 'group' },
      el('p', { className: 'quiet', textContent: 'Lift both thumbs before each restart. Tap the steering name to switch, then compare the next full pass.' }),
      ...starts));
}
export function lessonPanel(sheet, run, compare, known = progress(), own = '', more = []) {
  const can = LESSONS, all = [...can.filter(l => l.group === own), ...can.filter(l => l.group !== own)], first = all.find(l => !known.includes(l.key)), PICS = { Wing: 'wing', 'Surf foil': 'surffoil', 'Boogie board': 'boogie' }, head = (g, L, n = L.filter(l => known.includes(l.key)).length) => el('div', { className: 'about' }, el('img', { alt: '', src: new URL(`./pics/gear-${PICS[g] || 'surf'}.webp`, import.meta.url).href }), el('h3', { textContent: g }), el('small', { textContent: n ? `${n} of ${L.length} learned` : '' }));
  const row = l => { const did = known.includes(l.key), b = el('button', { type: 'button', className: 'line go-on', onclick: () => run(l) }, el('span', {}, l.name, l === first ? el('em', { textContent: known.length ? 'Next' : 'Start here' }) : '', el('small', { textContent: l.gist || `${l.secs} seconds` }))); if (did) { const t = el('i', { className: 'tick' }); t.innerHTML = TICK; b.append(t); b.setAttribute('aria-label', `${l.name}, learned`); } return b; };
  sheet.replaceChildren(...(compare ? [compareSteering(compare)] : []), ...[...new Set(all.map(l => l.group))].map(g => (L => el('div', { className: 'group' }, head(g, L), ...L.map(row)))(can.filter(l => l.group === g))), ...more);
}
export function createClassroom({ hint, store = localStorage, tell = t => t, side = s => s > 0 ? 'right' : 'left', open, stop, press = (b, f) => { b.onclick = f; }, keys = () => false }) {
  const known = progress(store); let c = null, left = 0, last = null, fresh = false, turn = 0, was = '', at = NaN; const wait = new Wait();
  const learn = k => { if (known.includes(k)) return; known.push(k); try { store.setItem(KEY, JSON.stringify(known)); } catch { /* for this visit */ } }, after = l => { const G = LESSONS.filter(q => q.group === l.group), i = G.findIndex(q => q.key === l.key); return [...G.slice(i + 1), ...G.slice(0, i)].find(q => !known.includes(q.key)) || null; };
  const arrow = el('i', { className: 'way' }), tick = el('i', { className: 'tick' }), line = el('p'), skip = el('button', { type: 'button', id: 'lessonSkip', className: 'btn' }), end = el('button', { type: 'button', id: 'lessonStop', className: 'btn', textContent: '\u00d7' }), box = el('div', { className: 'lesson' }, arrow, tick, line, skip, end); arrow.innerHTML = ARROW; tick.innerHTML = TICK; line.setAttribute('role', 'status'); end.setAttribute('aria-label', 'Stop the lesson'); hint.append(box);
  const off = () => { c = null; left = 0; was = ''; document.body.classList.remove('learning', 'pictures', 'did', 'learned', 'fell'); }, show = () => { const B = document.body.classList, L = c?.lesson || last, now = !c ? 'Learned' : c.won ? 'Yes! Once more' : tell(c.line), key = [now, c?.arrow, c?.low, c?.won, !!c].join(); if (key === was) return; was = key; line.textContent = now; B.remove('fell'); B.toggle('did', !c || c.won); B.toggle('learned', !c); B.toggle('pictures', !!L?.pictures); const a = c && !c.won ? c.arrow : 0; arrow.hidden = !a; arrow.style.setProperty('--dip', c?.low ? '45deg' : '0deg'); arrow.style.setProperty('--way', a < 0 !== (side(1) === 'left') ? -1 : 1); skip.textContent = c ? 'Skip' : 'Next lesson'; skip.hidden = !(c ? after(c.lesson) : room.next); };
  const room = {
    get on() { return c?.lesson || null; }, get shown() { return !!c || left > 0; }, get next() { return last ? after(last) : null; }, get offer() { return fresh ? room.next : null; }, anew() { fresh = false; }, get known() { return [...known]; },
    async run(lesson) { const l = lesson, mine = ++turn, s = STARTS.find(s => s.key === l.scene); off(); last = l; const k = new Class(l, { side, keys: keys() }); return await open(s, { onTry(dir) { if (mine !== turn) return; if (k.learned) return; c = k; k.begin(dir); wait.begin(l.waits); document.body.classList.add('learning'); show(); }, onEnd() { if (mine === turn && c === k) k.end(); }, onStop() { if (mine === turn) room.away(); } }); },
    fell(feet) { if (!c || c.won) return; was = 'fell'; line.textContent = tell(feet ? 'Once more' : 'He fell. Once more'); arrow.hidden = true; document.body.classList.add('fell'); }, // the ride is over in the middle of a try: said until the next one begins; feet: he did not fall
    stop() { turn++; const ran = !!c; off(); last = null; fresh = false; stop(true); return ran; }, skip() { const n = last && after(last); if (n) room.run(n).catch(e => console.warn('no lesson', e)); },
    waits(ends) { return !!c && wait.on && wait.still(ends()); },
    frame(t, s) { const dt = Math.max(0, t - at) || 0; at = t; if (left > 0 && (left -= dt) <= 0) off(); if (!c) return ''; const r = c.step(dt, s); if (c.learned) { learn(c.lesson.key); fresh = true; turn++; c = null; left = SEEN; stop(false); } show(); return r; },
    away() { if (!c && !left) return; turn++; off(); }, // something else began: no words of his own are left standing
    panel(sheet, { leave = () => {}, compare, more = [], own = '' } = {}) { // own: the group of lessons for the one who is chosen: it stands first, and one begins there
      lessonPanel(sheet, l => { leave(); room.run(l).catch(e => console.warn('no lesson', e)); }, compare, known, own, more);
    }
  };
  press(skip, () => room.skip()); press(end, () => c ? room.stop() : room.away()); return room;
}
