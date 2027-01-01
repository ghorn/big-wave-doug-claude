import { sizeKey } from '../craft/efoil-size.js';
// What else one can take out besides surfboard, foil and wing: the craft of src/craft/crafts.js. They are chosen on the same page and in the same way; only the ride itself is on a page of its own, craft.html, and Ride leads there with all that is chosen.
//   BOATS   those that are shown      wayTo(key, chosen)   the address      runsIn(key, use)   does she begin on a wave      drawPads(host, rows, key, tell)   what each thumb does on it, drawn as the pads are
import { CRAFTS } from '../craft/crafts.js';
import { BLOWS, KEPT as BLEW, blowsAs } from '../craft/blows.js'; import { runsAt } from '../craft/runin.js';
export const BOATS = Object.fromEntries(Object.entries(CRAFTS).filter(([, c]) => !c.hidden)); // the others are not ready to be shown: only by their address
const START = 'craft.start', got = k => { try { return localStorage.getItem(k); } catch { return null; /* private browsing */ } };
// Run in on a wave: chosen, offered for this boat at this break, and with the wind from the sea, without which it is not one. Another wind, chosen here or in the pause of the ride, is a start from outside again
export const runsIn = (craft, use, read = got) => runsAt(craft, use) && read(START) === 'wave' && blowsAs('', read(BLEW)) === 'sea';
// Of the numbers only those that he set himself; one aboard only where there can be two
export const wayTo = (craft, o) => { const q = new URLSearchParams({ craft, place: o.place, rider: o.rider, stance: String(o.stance) }); for (const k of ['size', 'wind']) if (Number.isFinite(o[k])) q.set(k, String(o[k])); if (craft === 'efoil') q.set('gear', sizeKey(o.efoil)); if (CRAFTS[craft]?.crew && o.crew === 1) q.set('crew', '1'); if (o.runs) { q.set('blows', 'sea'); q.set('in', '1'); } return 'craft.html?' + q; };
const esc = s => s.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
const RIM = 'fill="rgba(0,0,0,.25)" stroke="#f6eedf" stroke-opacity=".5" stroke-width="1.5"';
// A pair of horizontal sliders in place of one ring, as in the outing.
function sailing(p, i) {
  const row = (y, name, a, b) => `<g transform="translate(0 ${y})" fill="#f6eedf" font-size="13"><rect x="4" width="162" height="64" rx="18" ${RIM}/><text x="16" y="21">${esc(a)}</text><text x="85" y="21" font-weight="700" text-anchor="middle">${name}</text><text x="154" y="21" text-anchor="end">${esc(b)}</text><path d="M21 42H149" stroke="#f6eedf" stroke-width="3"/><circle cx="85" cy="42" r="10" fill="#ffd06b"/></g>`;
  return `<svg viewBox="0 0 170 178" role="img" aria-label="${i ? 'Right' : 'Left'} thumb, sheet in to out, tiller left to right. Both stay put.">${row(21, 'Sheet', p.down, p.up)}${row(97, 'Tiller', p.left, p.right)}</svg>`;
}
// Two rings, or a strip where one thumb has the power alone, as they stand on the glass, with the words of the pads; one below the other where there is no room to read them side by side. Words at the sides stand below their arrow, each on a line of its own, so that long ones do not meet in the middle
export const padsOf = (pads, square = false) => pads.map((p, i) => { if (p.bar === 'helm') return sailing(p, i); const x = 85, y = 102, at = (dx, dy, w, turn, anchor = 'middle', ty = 0, tx = 0) => w ? `<path d="M-5 3 0-4 5 3z" transform="translate(${x + dx} ${y + dy}) rotate(${turn})"/><text x="${x + dx + tx}" y="${y + dy + ty}" text-anchor="${anchor}">${anchor === 'middle' ? esc(w) : w.split(' ').map((s, n) => `<tspan x="${x + dx + tx}" dy="${n ? '1.1em' : 0}">${esc(s)}</tspan>`).join(' ')}</text>` : ''; return `<svg viewBox="0 0 170 178" role="img" aria-label="${i ? 'Right' : 'Left'} thumb, ${esc(p.name)}: ${[p.up, p.down, p.left, p.right].filter(Boolean).map(esc).join(', ')}">${p.bar ? `<rect x="${x - 21}" y="${y - 72}" width="42" height="144" rx="21" ${RIM}/>` : square ? `<rect x="${x - 72}" y="${y - 72}" width="144" height="144" rx="26" ${RIM}/>` : `<circle cx="${x}" cy="${y}" r="72" ${RIM}/>`}<circle cx="${x}" cy="${p.bar ? y + 28 : y}" r="13" fill="#ffd06b"/><g fill="#f6eedf" font-size="12.5"><text x="${x}" y="20" text-anchor="middle" font-size="14" font-weight="700">${esc(p.name)}</text>${at(0, -60, p.up, 0, 'middle', 19)}${at(0, 60, p.down, 180, 'middle', -9)}${at(-62, 0, p.left, -90, 'start', 20, -2)}${at(62, 0, p.right, 90, 'end', 20, 2)}</g></svg>`; }).join('');
// What the driver may choose about them, a row each: which thumb does what, round or square pads where both thumbs have two things to do. In a group of their own, away, how she starts and where the wind comes from, at a break: use, its key. Kept under the names that the ride's own page reads and writes (src/craft/page.ts, blows.ts; only the start is kept here), so it is one choice, wherever it is made
export async function drawPads(host, rows, away, key, tell, use = '', pending) {
  const read = pending?.get ?? got;
  const of = `${key} ${use}`; if (host.dataset.of === of) return; host.dataset.of = of; host.replaceChildren(); rows.replaceChildren(); rows.hidden = away.hidden = true; away.replaceChildren();
  try {
    const [C, { padsAs }] = await Promise.all([BOATS[key].make(), import('../craft/run.js')]); if (host.dataset.of !== of) return; const KEY = 'craft.thumbs.' + key, SQUARE = 'craft.square.' + key, sides = { x: false, y: false }, c = C.CHOICE; let blows = blowsAs('', read(BLEW)), square = !!c && !c.whole && read(SQUARE) === '1';
    try { const k = JSON.parse(read(KEY) || '{}'); if (c) { sides.x = k.x === true; sides.y = k.y === true; } } catch { /* private browsing */ }
    const defaults = pending && c?.starts && !read(KEY) && !read(SQUARE) ? c.starts : null;
    if (defaults) { sides.x = defaults.x; sides.y = defaults.y; square = defaults.square; }
    const keep = (k, v) => {
      if (pending) {
        // The first edit of either half must keep the matching half of the factory setup.
        if (defaults && (k === KEY || k === SQUARE)) { pending.put(KEY, JSON.stringify(sides)); pending.put(SQUARE, square ? '1' : '0'); }
        return pending.put(k, v);
      }
      try { localStorage.setItem(k, v); } catch { /* private browsing */ } }, shown = [], draw = () => { host.innerHTML = padsOf(padsAs(C.PADS, sides.x, sides.y, c).map(p => ({ ...p, name: tell(p.name), left: tell(p.left), right: tell(p.right), up: tell(p.up), down: tell(p.down) })), square); for (const f of shown) f(); };
    const row = (to, id, name, two, now, set) => { const r = document.createElement('div'), n = document.createElement('span'), seg = document.createElement('div'); r.className = two.length > 2 ? 'ask' : 'ask pair'; n.textContent = name; seg.className = 'seg'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', name); for (const [k, word] of two) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.dataset.axis = id; b.textContent = word; b.onclick = () => { set(k); draw(); }; seg.append(b); shown.push(() => b.setAttribute('aria-pressed', String(k === now()))); } r.append(n, seg); to.append(r); };
    if (c) for (const axis of c.whole ? ['y'] : ['x', 'y']) { const first = axis === 'x' || !!c.whole; /* it lies on the left thumb unless changed */ row(rows, axis, c[axis], [['left', 'Left thumb'], ['right', 'Right thumb']], () => first !== sides[axis] ? 'left' : 'right', k => { sides[axis] = first !== (k === 'left'); if (c.whole) sides.x = sides.y; keep(KEY, JSON.stringify(sides)); }); }
    if (c && !c.whole) row(rows, 'square', 'Thumb pads', [['0', 'Round'], ['1', 'Square']], () => square ? '1' : '0', k => { square = k === '1'; keep(SQUARE, k); });
    if (use && runsAt(key, use)) row(away, 'start', 'Start', [['outside', 'From outside'], ['wave', 'Run in on a wave']], () => runsIn(key, use, read) ? 'wave' : 'outside', k => { keep(START, k); if (k === 'wave') { blows = 'sea'; keep(BLEW, blows); } });
    if (BOATS[key].wind && use) row(away, 'blows', 'Wind from', Object.entries(BLOWS).map(([k, b]) => [k, b.short]), () => blows, k => { blows = blowsAs(k, ''); keep(BLEW, k); });
    rows.hidden = !rows.childElementCount; away.hidden = !away.childElementCount; draw();
  } catch { if (host.dataset.of === of) host.dataset.of = ''; /* asked for again the next time */ }
}
