// Simulated thumbs on the real game, without a browser: does a line on the screen help whoever obeys it, or would a thumb that rests have ridden longer? To be run after every change of the steering, the hints or the starts.
//   node tools/thumbs.mjs steamer                                  still, obey and newcomer, 24 waves; the same waves for each thumb. About 4 s a ride
//   node tools/thumbs.mjs pipeline --side=-1 --n=40 --as=still,obey,tap:right:1:0.8:20:2
//     --kind=surf|surffoil   --side=-1|0|1 (rider's left, either, right)   --seed=1000   --help=learn|helped|...   --rider=A|C   --tree=/path/of/another/checkout, to compare two versions
// Thumbs. still: none. obey: does what the line says 0.5 s after it comes; a line to hold holds until it goes, a turn to try is one second. newcomer: holds his thumb along the wave from the first second on, whatever happens, until a line tells him to lift it
//   hold: full along from the start. tap:along|back:how far over:s:m the lip must be away at least:not before s   one short turn, then he lets go; add :1 and he turns back by as much
// Printed: seconds he stands (median, mean, lowest quarter); rides longer and shorter than the first thumb's by more than 0.3 s; seconds in the tube; for a tap, of the rides that had one: s he stood after it and s the first thumb stood after the same moment (medians), and in how many he was off within 5 s, of both; how the rides ended; the turns he did by the names of src/play/turns.js, and which one the tap began; and each line with how often and when it came (median)
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => a.slice(2).split('='))), key = args.find(a => !a.startsWith('--')) || 'steamer';
const kind = opt.kind || 'surf', N = +(opt.n || 24), side = +(opt.side || 0), S0 = +(opt.seed || 1000), assist = opt.help || 'learn', body = opt.rider || 'A', T = resolve(opt.tree || new URL('..', import.meta.url).pathname), get = p => import(pathToFileURL(T + '/' + p));
const [{ Game, STEP }, { atlas }, { WaveField }, { windFor }, P, { Controls }, { Press }, { curve }, { createHints }, { Lip }, { waterAt }, A, { Line, readMoves }, { faceOf }] = await Promise.all(['src/play/game.js', 'tests/helpers.mjs', 'src/field.js', 'src/wind.js', 'src/play/places.js', 'src/input/controls.js', 'src/input/deed.js', 'src/input/touch.js', 'src/play/hints.js', 'src/play/lip.js', 'src/play/score.js', 'src/atlas.js', 'src/play/turns.js', 'src/play/ridelog.js'].map(get));
for (const k in atlas.info.own || {}) { atlas.get = async n => { const b = gunzipSync(readFileSync(`${T}/data/${n.split('?')[0]}`)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }; await A.needAtlas(atlas, k); }
const place = P.places().find(p => p.key === key); if (!place || place.open) throw new Error('No wave at ' + key);
// As much of a page as the hints need
const el = () => ({ dataset: {}, style: {}, textContent: '', on: new Set(), get classList() { const s = this.on; return { toggle: (c, v) => v ? s.add(c) : s.delete(c), add: c => s.add(c), remove: c => s.delete(c), contains: c => s.has(c) }; }, setAttribute() {}, append() {}, remove() {}, addEventListener() {}, replaceChildren(...a) { this.textContent = a.map(x => x.textContent ?? x).join(''); } });
const made = []; globalThis.document = { createElement: () => { const e = el(); made.push(e); return e; }, createTextNode: t => ({ textContent: t }) };
const lot = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647, headingOf = q => Math.atan2(2 * (q[0] * q[2] - q[1] * q[3]), 1 - 2 * (q[1] * q[1] + q[2] * q[2]));

// Each thumb: s => [x, y] on the pad, -1..1, right and up, or null for none. s: { t since he stands, lip, dir, heading, speed, line, m: its own memory }
const read = s => { const m = s.m; if (s.line !== m.line) { m.line = s.line; m.at = s.t; } return s.line && s.t - m.at > 0.5 ? s.line : ''; }, way = l => /\bright\b/i.test(l) ? 1 : /\bleft\b/i.test(l) ? -1 : 0;
const THUMBS = {
  still: () => null, hold: s => [s.dir, 0],
  obey: s => { const m = s.m, l = read(s), d = s.t - m.at - 0.5; if (!l) return m.keep && !s.line ? m.keep : null; if (/weight/i.test(l)) return d < 0.8 ? [0, 0.7] : d < 1.6 ? [0, -0.7] : null; if (/still|lift|let go/i.test(l) && !way(l)) return m.keep = null; if (/try a turn/i.test(l)) { m.keep = null; m.tap ??= s.t; return [way(l), 0]; } const w = way(l) && !/left or right/i.test(l) ? [way(l), 0] : null; m.keep = /^turn/i.test(l) ? null : w; return w; },
  newcomer: s => { if (/lift|let go/i.test(read(s))) s.m.off = true; return s.t > 1 && !s.m.off ? [s.dir, 0] : null; }
};
const tap = spec => { const [, to, a, secs, far = 0, from = 0, back] = spec.split(':'); return s => { const m = s.m, w = (to === 'back' ? -1 : 1) * s.dir * a; if (m.tap === undefined && s.t >= +from && s.lip > +far) m.tap = s.t; const d = s.t - m.tap; return d < +secs ? [w, 0] : back && d > +secs + 0.6 && d < 2 * secs + 0.6 ? [-w, 0] : null; }; };

let game = null;
function ride(seed, thumb, hinted) {
  const w = { ...P.settings(place, NaN, NaN, kind, 'tow'), seed, windSeed: seed }, F = new WaveField(atlas, place.use, w), blow = windFor(F), air = (x, y, z, t, o) => blow(x, y, z, t, o), r = lot(seed * 7919 + 77); r();
  const g = game ||= new Game({ field: F, air }); g.home(); g.use(F, air); g.set({ kind, start: 'tow', deep: false, side, stance: 1, board: null, aid: assist, body }); g.next = g.plan = null; g.t = 30 + 200 * r(); while (!g.learn(1000)); g.ready(); const plan = g.plan; g.start();
  const C = new Controls({ scheme: 'one', assist, real: true }), deed = new Press(), c = { kind, heading: 0, speed: 0, stance: 1, tack: 1 }, ends = [0, 1].map(() => ({ on: false, x: 0, y: 0 })), hand = [0, 0], wob = { l: 0, x: 0, y: 0 }, kept = new Map([['wave-lab:hints', JSON.stringify({ rides: { waves: [5] } })]]);
  made.length = 0; const hints = createHints(el(), { store: { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) } }), [box, text] = made, lip = new Lip(F); lip.start(plan);
  const s = { t: 0, lip: NaN, dir: plan.dir || 1, heading: 0, speed: 0, line: '', m: {} }, out = { secs: 0, tube: 0, lines: [], did: [] }, diary = new Line(), wet = {}, easy = !!F.def?.easy;
  const input = { intent: C.intent, ends, pumps: 0, beat: 0, can(x) { deed.can = x; }, update(dt, info) {
    Object.assign(c, { heading: info.heading, speed: info.speed, tack: info.tack ?? c.tack, down: info.down, water: info.water, mode: info.mode, wave: info.wave ?? null }); s.heading = info.heading; s.speed = info.speed; const at = g.begun ? thumb(s) : null, on = !!at && !!(at[0] || at[1]), clip = v => Math.max(-1, Math.min(1, v)), f = 1 - Math.exp(-dt / 0.06);
    if ((wob.l -= dt) < 0) { wob.l = 0.5 + 0.6 * r(); wob.x = 0.08 * (2 * r() - 1); wob.y = 0.08 * (2 * r() - 1); } hand[0] += ((on ? clip(at[0] + wob.x) : 0) - hand[0]) * f; hand[1] += ((on ? clip(at[1] + wob.y) : 0) - hand[1]) * f; ends[0].on = on; ends[0].x = curve(hand[0]); ends[0].y = curve(hand[1]);
    const D = deed.step(dt, false, false, false, false); C.step(dt, ends, c, D.action); C.intent.deed = D.deed; return C.intent; } };
  let begun = false; for (let n = 1; n < 90 / STEP && g.state === 'ride'; n++) {
    g.advance(STEP, input, 0); if (n % 2) continue; lip.update(2 * STEP, g.t, g.pose.board.p); s.lip = lip.on ? lip.behind : NaN; if (!g.begun) continue; s.t += 2 * STEP;
    if (!begun) { begun = true; hints.ride(kind, 'one', { assist, dir: plan.dir, now: true, soft: easy && kind === 'surf', deep: kind === 'surf', turns: place.use !== 'teahupoo' }); }
    if (hinted) { hints.frame(g.t, C.intent, { asked: C.asked, mode: g.mode, heading: headingOf(g.pose.board.q), height: g.ride.info.height, lip: s.lip, speed: g.ride.info.waterSpeed, foil: g.ride.gear.foil?.area, beat: 0, pumps: 0 }); const l = box.on.has('on') && !box.on.has('done') ? text.textContent : ''; if (l && l !== s.line) out.lines.push([l, s.t]); s.line = l; }
    if (g.pose.mode === 'stand' && diary.n === 0) diary.keep(g.t); if (diary.due(g.t)) { const { p, q } = g.pose.board, nose = [1 - 2 * (q[1] * q[1] + q[2] * q[2]), 2 * (q[0] * q[1] + q[2] * q[3]), 2 * (q[0] * q[2] - q[1] * q[3])]; diary.push(g.t, p, nose, { up: faceOf(F, g.t, ...p, F.owner(p[0], p[2], g.t).w.L)?.part ?? NaN }); }
    if (n % 4 === 0 && g.pose.mode !== 'tow' && waterAt(F, g.t, g.pose, wet).inside) out.tube += 4 * STEP; }
  out.did = readMoves(diary.points(), { dir: plan.dir }).moves; out.secs = s.t; out.tap = s.m.tap; out.why = g.state === 'over' ? g.cause || g.reason : 'time'; return out;
}
const T2 = R => { const c = {}; for (const r of R) if (r.tap !== undefined) { const m = r.did.find(m => m.at > r.tap && m.from < r.tap + 0.8); c[m?.name || 'no name'] = (c[m?.name || 'no name'] || 0) + 1; } return Object.entries(c).map(([k, n]) => `${k} ${n}`).join(' '); };
const med = a => { a = [...a].sort((x, y) => x - y); return a.length ? (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2 : NaN; }, f1 = v => v.toFixed(1); let first = null;
console.log(`${place.name}, ${kind}, ${N} waves${side ? side < 0 ? ', to his left' : ', to his right' : ''}, help: ${assist}`);
for (const name of (opt.as || 'still,obey,newcomer').split(',')) {
  const thumb = name.startsWith('tap:') ? tap(name) : THUMBS[name]; if (!thumb) throw new Error('No thumb ' + name); const R = Array.from({ length: N }, (_, i) => ride(S0 + i, thumb, name === 'obey' || name === 'newcomer')), S = R.map(r => r.secs), why = {}, said = {}; first ||= S;
  for (const r of R) { why[r.why] = (why[r.why] || 0) + 1; for (const [l, t] of r.lines) (said[l] ||= []).push(t); } const T1 = R.map((r, i) => ({ t: r.tap, a: r.secs - r.tap, b: first[i] - r.tap })).filter(x => x.t !== undefined), soon = k => T1.filter(x => x[k] < 5).length;
  console.log(`${name.padEnd(28)} ${f1(med(S))} mean ${f1(S.reduce((a, b) => a + b) / N)} low ${f1([...S].sort((a, b) => a - b)[N >> 2])}  longer ${S.filter((v, i) => v > first[i] + 0.3).length} shorter ${S.filter((v, i) => v < first[i] - 0.3).length}  tube ${f1(R.reduce((a, r) => a + r.tube, 0))} s${T1.length ? `  turned ${T1.length}: after it ${f1(med(T1.map(x => x.a)))} for ${f1(med(T1.map(x => x.b)))}, off within 5 s ${soon('a')} for ${soon('b')}` : ''}  ${R.reduce((a, r) => a + r.did.length, 0)} turns${T1.length ? `, begun by the tap ${T2(R)}` : ''}  ${Object.entries(why).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  for (const l in said) console.log(`    "${l}" ${said[l].length} x at ${f1(med(said[l]))} s`);
}
process.exit();
