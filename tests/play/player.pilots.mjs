// Someone plays the real page with thumbs: real touches on the pads, the button, Go and Again. He sees what a player sees, a reaction late, with an unsteady hand (hand.mjs). Not part of npm test.
//   node tests/play/player.pilots.mjs [kinds] [places] [schemes] [who] [rides]     lists with commas or 'all'; who: new | good | none | hold     OUT=file.jsonl a line for each ride; HELP=ride another assist; SHOTS=dir a picture at each fall; WIND=, SIZE=
//   new:  follows the words on the screen, to the letter, and otherwise only straightens up when he has turned too far. Ten rides are ten rides of one person: hints that he has learned do not come back
//   good: knows the controls and the sea, still 0.25 s late.   none: never touches a pad.   hold: a thumb held to the open side and left there
// The page's clock is stepped from here and the picture is not drawn, so slow drawing changes nothing: performance.now, event times and timers all run on the game's own time.
import { launch, serve } from '../browser/cdp.mjs'; import { createHand } from './hand.mjs'; import { uncurve } from '../../src/input/touch.js'; import { appendFileSync } from 'fs';
const list = (a, d) => !a || a === 'all' ? d : a.split(','), [,, k0, p0, s0, w0 = 'new,good', n0 = 10] = process.argv, N = +n0, E = process.env, STEP = 1 / 30, CAP = +E.CAP || 30, FRAMES = E.FPS === '30' ? 1 : 2; /* pictures for each look at the page: 60 a second */
const KINDS = list(k0, ['surf:tow', 'surf:prone', 'surffoil:tow', 'wing:stand']), PLACES = list(p0, ['pipeline', 'teahupoo', 'mavericks', 'nazare', 'open']), WHO = list(w0), clamp = (x, a = -1, b = 1) => Math.max(a, Math.min(b, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const SCHEMES = { surf: ['one', 'feet', 'hips', 'bar', 'look', 'catch'], surffoil: ['one', 'feet', 'hips', 'bar', 'look', 'catch'], wing: ['three', 'feet', 'bar', 'handle', 'pull'] };

// ---- in the page: the clock, and what there is to see ----
const inject = () => {
  let vt = performance.now(), n = 0; const Q = new Map(); performance.now = () => vt; Object.defineProperty(Event.prototype, 'timeStamp', { get: () => vt }); window.setTimeout = (f, ms = 0) => { Q.set(++n + 1e6, [vt + ms, f]); return n + 1e6; }; const c0 = clearTimeout.bind(window); window.clearTimeout = i => { Q.delete(i); c0(i); };
  play.hold = true; play.draw = play.engine.render; play.engine.render = () => {}; const $ = s => document.querySelector(s), mid = e => { if (!e || e.hidden) return null; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width && s.visibility !== 'hidden' && s.display !== 'none' && r.top >= 0 && r.bottom <= innerHeight + 1 ? [r.x + r.width / 2, r.y + r.height / 2] : null; };
  // Where the wave really breaks nearest behind him along the crest, as anyone sees it in the picture; asked of the water, not of the game's own readout. NaN: nowhere within 80 m
  let near = NaN, asked = -1; const eye = () => { const g = play.game, P = g.plan, L = play.lip; if (!P || P.open || !(P.crest > 0) || g.state === 'home') return NaN; if (g.t - asked < 0.1 && g.t >= asked) return near; asked = g.t; const E = window.sim.E ||= new (L.eye.constructor)(g.field); if (E.f !== g.field) E.use(g.field); E.use(g.field); const b = g.pose.board.p, H = E.size; near = NaN; for (let d = -12; d <= 80; d += 3) { const z = b[2] - P.dir * d, c = E.crest(b[0] - 0.4 * H, z, g.t, 1.2 * H, 0.08 * H); if (E.front(c, z, g.t)) { near = d; break; } } return near; };
  // How deep nose and tail are under the water, m
  const edge = (R, q, b) => { const l = R?.gear?.board?.length; if (!l) return { nose: 0, tail: 0 }; const X = [1 - 2 * (q[1] * q[1] + q[2] * q[2]), 2 * (q[0] * q[1] + q[2] * q[3]), 2 * (q[0] * q[2] - q[1] * q[3])], at = k => { const p = b.map((v, i) => v + k * l / 2 * X[i]), y = play.lip.eye.height.call(window.sim.E || play.lip.eye, p[0], p[2], play.game.t); return y - p[1]; }; const n = at(1), t = at(-1); return { nose: Math.abs(n) < 3 ? n : 0, tail: Math.abs(t) < 3 ? t : 0 }; };
  window.sim = {
    go(dt) { vt += dt / FPS_N * 1000; for (const [i, [t, f]] of [...Q].sort((a, b) => a[1][0] - b[1][0])) if (t <= vt) { Q.delete(i); f(); } for (let i = 0; i < FPS_N; i++) { if (i) vt += dt / FPS_N * 1000; play.frame(dt / FPS_N); } return sim.see(); },
    see() {
      const g = play.game, P = g.plan, I = g.ride?.info || {}, b = g.pose.board.p, q = g.pose.board.q, L = play.lip, h = Math.atan2(2 * (q[0] * q[2] - q[1] * q[3]), 1 - 2 * (q[1] * q[1] + q[2] * q[2])), hf = $('.hint-first'), hot = hf.classList.contains('on') && !hf.classList.contains('done'), hint = $('#hint');
      const R = g.ride, tw = P && g.state !== 'home' ? g.causeOf.toString().length && (() => { let w = 0, o = 0; for (const s of g.field.layers(b[0], b[2], g.t)) { w = Math.max(w, s.turbulence || 0); o = Math.max(o, s.y - g.pose.rider.com[1]); } return [w, o]; })() : [0, 0];
      return { st: g.state, mode: g.mode, up: g.begun, t: g.t, len: g.length, dir: P?.dir || 0, open: !!P?.open, h, lean: g.pose.rider.lean, bank: I.bank || 0, U: I.speed || 0, W: I.waterSpeed || 0, high: I.height || 0, breach: I.breach ?? 9, margin: I.margin ?? 1, lip: L.on ? L.behind : null, near: (n => n === n ? n : null)(eye()), tall: L.tall, crest: L.peak ? [L.peak.x, L.peak.y] : null, z: b[2], x: b[0], tack: I.tack || 0, down: g.wind && play.pick.kind === 'wing' ? Math.atan2(...(w => [w[2], w[0]])(g.air(b[0], b[1] + 1.3, b[2], g.t, [0, 0, 0]))) : 0, lee: g.wind && P?.start?.heading,
        ...edge(R, q, b), left: I.reserve ?? I.legReserve ?? 1, white: tw[0], over: tw[1], doing: I.doing, C: P?.crest || 0, why: R?.why?.(), rel: P ? g.t - P.release : 0, brk: P && !P.open ? g.t - P.breaks : 0,
        says: hint.classList.contains('on') ? hint.textContent : '', first: hot ? hf.querySelector('p').textContent : '', name: hot ? hf.dataset.name : '', side: hot ? +hf.dataset.side || 0 : 0, lipSays: $('#lip').textContent, way: $('#way').textContent, act: mid($('.act')) && $('.act span').textContent ? [...mid($('.act')), $('.act span').textContent] : null, pads: play.input.places.map(p => p && [p.x, p.y, p.r]), words: play.input.pads, view: play.camera.name };
    },
    end() { const g = play.game, T = play.told || {}; return { reason: g.reason, cause: g.cause, secs: g.length, metres: g.metres, top: g.top, word: document.querySelector('.verdict .word')?.textContent || '', card: [...document.querySelectorAll('.after li')].map(e => e.textContent), told: { lip: T.lip, high: T.high, shut: T.shut, hit: T.hit, tube: T.tube }, plan: { wave: g.plan.wave, dir: g.plan.dir, room: g.plan.room, good: g.plan.good, stood: g.plan.stood, lead: g.plan.lead, height: g.plan.height, open: g.plan.open, crest: g.plan.crest, pace: g.plan.pace, hold: g.plan.hold } }; },
    at: s => mid($(s))
  };
};

// ---- what he wants, and which thumb does it. want: x turn, + right; y weight forward on a board, up on a foil; c crouch, + down; p pull of the wing 0..1; aim: heading for 'look'. Gives [body thumb, other thumb], as src/input/schemes.js reads them ----
const HANDS = {
  one: w => [{ x: w.x, y: w.y }, null], hips: w => [{ x: w.x, y: w.y }, w.c || w.tw ? { x: w.tw || 0, y: -(w.c || 0) } : null], bar: w => { const q = w.p === undefined ? w.c || 0 : 1.4 * (w.p - 0.5); return [{ x: clamp(w.x + q), y: w.y }, { x: clamp(w.x - q), y: w.y }]; },
  feet: w => { const m = w.p === undefined ? -(w.c || 0) : 2 * w.p - 1; return [{ x: w.x, y: clamp(m + w.y) }, { x: w.x, y: clamp(m - w.y) }]; }, look: w => [{ x: 0, y: w.y }, { x: w.aim ?? 0, y: -(w.c || 0) }], catch: w => [{ x: w.x, y: w.y }, w.c ? { x: 0, y: -w.c } : null],
  three: w => [{ x: w.x, y: w.y }, { x: 0, y: 2 * w.p - 1 }], handle: w => [{ x: w.x, y: w.y }, { x: 0, y: 2 * w.p - 1 }], pull: w => [{ x: w.x, y: w.y }, { x: 0, y: w.p }]
};
// The new player: one habit of how far he slides, and the words. m: what he has in mind during this ride
function fresh(v, m, kind, scheme) {
  const foil = kind !== 'surf', w = { x: 0, y: 0, c: 0, ...(kind === 'wing' ? { p: m.p ?? 0.5 } : {}) }, off = wrap(v.h), text = v.first || v.says, side = /\bright\b/.test(v.first) && !/left/.test(v.first) || /thumb right/.test(text) ? 1 : /\bleft\b/.test(v.first) && !/right/.test(v.first) || /thumb left/.test(text) ? -1 : 0;
  if (v.name === 'way' && side) { m.side = side; m.go = true; } if (!v.open && m.side === undefined) { m.side = /left/.test(v.way) ? -1 : /right/.test(v.way) ? 1 : 0; m.go = true; } // what stood on the card
  if (v.name !== m.name) { m.name = v.name; m.since = v.t; } const s = v.t - m.since, beat = Math.sin(2 * Math.PI * 1.1 * s);
  if (kind === 'wing') { if (['power', 'pull'].includes(v.name) || /power/.test(v.says)) m.p = 1; w.x = 0; const bend = wrap(v.h - (m.h0 ??= v.h)); if (Math.abs(bend) > 0.5) w.x = -Math.sign(bend) * m.much * 0.6; if (/wind comes from the side/.test(v.says)) w.x = m.much * (m.any ??= 1); w.p = m.p ?? 0.5; }
  else if (v.open) { w.x = v.up || /Turn left and right/.test(v.says) || v.mode === 'tow' ? m.much * Math.sign(Math.sin(2 * Math.PI * (v.t - m.t0) / 5)) : 0; } // practising turns, as it says
  else if (m.go && v.up) { w.x = m.side * m.much; if (m.side * off > 1.2) w.x = 0; if (m.side * off > 1.5) w.x = -m.side * m.much * 0.6; } // he straightens up when he is along the wave
  switch (v.name) { // to the letter
    case 'fore': w.y = s < 0.8 ? m.much : -m.much; break; case 'height': w.y = s < 0.8 ? m.much : -m.much; break; case 'crouch': w.c = s < 0.8 ? m.much : -m.much; break; case 'stroke': case 'stroke2': if (scheme === 'one') w.y = m.much * Math.sign(beat); else w.c = m.much * Math.sign(beat); break;
    case 'turns': w.x = m.much * (Math.sin(2 * Math.PI * s / 2.4) > 0 ? -1 : 1); break; case 'twist': w.tw = m.much; break; case 'yaw': case 'tilt': w.tw = m.much; break;
    case 'lean': if (!m.go && v.open) w.x = m.much * (s % 2 < 1 ? 1 : -1); break; case 'tube': if (v.lip > 15) w.x = -m.side * m.much; else if (v.lip < 6) w.x = m.side * m.much; break; }
  w.aim = w.x; if (scheme === 'catch' && v.up) w.x = clamp(w.x * 0.4 - 2.5 * v.lean); return w;
}
// The good one: stays a few metres ahead of the lip, holds his height on a foil, and his heading to the wind on a wing
function able(v, m, kind, scheme) {
  const D = v.dir, foil = kind !== 'surf', d = m.v && v.t > m.v.t ? (v.high - m.v.high) / (v.t - m.v.t) : 0, dh = m.v && v.t > m.v.t ? wrap(v.h - m.v.h) / (v.t - m.v.t) : 0; m.v = v; const w = { x: 0, y: 0, c: 0 }, hold = (goal, k = 0.9) => clamp(k * (goal - v.high) - 0.35 * d, -0.6, 0.6);
  if (kind === 'wing') { const aim = v.lee, e = wrap(aim - v.h) - 0.35 * dh; w.x = clamp(0.9 * e); w.y = v.high > 0.05 ? hold(0.45) : 0; w.p = v.high > 0.15 ? 0.8 : 1; return w; }
  if (!v.up) return w; if (v.open) { w.x = 0; w.y = foil ? hold(0.5) : 0.3; if (foil && v.U < 6) w.c = 0; return w; }
  const lip = v.near ?? 25, off = D * wrap(v.h);
  if (scheme === 'look') { w.aim = clamp(D * clamp((14 - lip) / 8, 0.1, 0.75) - (m.base ??= v.h) / 1.31); w.y = foil ? hold(0.5) : -0.1; return w; }
  if (!foil) { const G = E.GOOD || 'b', out = v.crest ? -v.crest[0] : 5; // out: metres he is in front of the crest
    if (G === 'a') w.x = D * clamp((10 - lip) / 5, -0.7, 1); else if (G === 'b') w.x = D * clamp((18 - lip) / 8, 0, 1); else if (G === 'c') w.x = D; else if (G === 'd') w.x = D * clamp(0.3 + 0.08 * (out - 4.9) + (12 - lip) / 12, -0.2, 1); else w.x = D * (lip > 14 ? 0.35 : 1);
    w.y = v.U < 7 ? 0.3 : 0; } else { const aim = clamp(0.95 + (10 - lip) / 20, 0.35, 1.25); w.x = D * clamp(1.4 * (aim - off) - 0.35 * D * dh); w.y = hold(0.5); }
  if (scheme === 'catch') w.x = clamp(0.35 * w.x - 3 * v.lean); return w;
}

// ---- was the reason the true one? Judged from the last second and a half, not from the game's own words ----
export function truth(T, kind, end) {
  const L = T.slice(-45), z = L[L.length - 1], s1 = T.slice(-20), avg = (a, k) => a.reduce((x, y) => x + y[k], 0) / Math.max(1, a.length); if (!z) return []; const out = new Set(), foil = kind !== 'surf';
  if (Math.max(...s1.map(v => v.white)) > 0.3 && Math.max(...s1.map(v => v.over)) > 0.3) out.add('swept'); if (avg(s1, 'W') < 2.6) { out.add('slow'); if (!z.open) out.add('behind'); }
  if (Math.max(...s1.map(v => v.over)) > 0.8) { out.add('under'); if (!z.open && z.near !== null && z.near < 6) out.add('lip'); } if (foil && Math.min(...s1.map(v => v.breach)) < 0.03) out.add('breach'); if (Math.max(...s1.map(v => Math.abs(v.lean) + Math.abs(v.bank))) > 0.5) for (const k of ['rail', 'slip', 'flip', 'balance']) out.add(k);
  if (Math.max(...s1.map(v => v.nose)) > 0.3) out.add('nose'); if (Math.max(...s1.map(v => v.tail)) > 0.5) out.add('tail'); if (Math.min(...s1.map(v => v.left)) < 0.35) out.add('legs');
  if (Math.max(...s1.map(v => v.high)) > (foil ? 1.2 : 0.4)) out.add('launch'); return [...out];
}

// ---- the session ----
const s = await serve(), first = await launch({ width: 390, height: 844, mobile: true, dpr: 1 }), JOBS = []; for (const who of WHO) for (const place of PLACES) for (const ks of KINDS) { const [kind, start] = ks.split(':'); if (place === 'open' && start === 'prone') continue; for (const scheme of list(s0, SCHEMES[kind])) if (SCHEMES[kind].includes(scheme)) if (scheme !== 'catch' || !['mavericks', 'nazare'].includes(place)) JOBS.push({ who, place, kind, start, scheme }); }
async function seat(b) { // one player at one page; several pages of the one browser play at the same time
const ev = x => b.evaluate(x), nap = ms => new Promise(r => setTimeout(r, ms)), touch = (type, pts) => b.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id, radiusX: 8, radiusY: 8 })) });
let pts = new Map(); const slide = () => touch('touchMove', [...pts].map(([i, p]) => [...p, i])), put = async (id, xy) => { const was = pts.has(id); if (xy) { pts.set(id, xy); await touch(was ? 'touchMove' : 'touchStart', was ? [...pts].map(([i, p]) => [...p, i]) : [...pts].map(([i, p]) => [...p, i])); } else if (was) { const p = pts.get(id); pts.delete(id); await touch('touchEnd', [[...p, id]]); /* an end names the finger that goes, not those that stay */ } };
const step = (dt = STEP) => ev(`sim.go(${dt})`), tapAt = async (xy, wait = 2) => { await put(9, xy); for (let i = 0; i < wait; i++) await step(); await put(9, null); }, lift = async () => { for (const i of [...pts.keys()]) await put(i, null); };
try {
  await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await b.goto(s.url + 'play.html?quality=low&dpr=0.25'); await b.until('window.play && play.frames > 2 && play.loaded', 240000); b.errors.length = 0; await ev(`(${String(inject).replaceAll('FPS_N', FRAMES)})()`);
  for (let job; (job = JOBS.shift());) { const { who, place, kind, start, scheme } = job, R = [];
    await lift(); await ev(`(() => { const p = play.pick, g = play.game; if (g.paused) g.pause(false); document.body.classList.remove('paused'); if (g.state !== 'home') document.getElementById('toHome').onclick(); p.known = {}; p.seen = {}; p.scheme = { ${kind}: '${scheme}' }; p.assist = '${E.HELP || 'learn'}'; p.known.wing = true; document.querySelector('#kinds [data-k=${kind}]').click(); document.querySelector('#places [data-k=${place}]').click(); p.known = {}; ${E.WIND ? `p.wind=${E.WIND};play.desk.setOcean();play.desk.fix();` : ''}${E.SIZE ? `p.size=${E.SIZE};play.desk.setOcean();play.desk.fix();` : ''} document.querySelector('#starts [data-k=${start}]')?.click(); g.t = 0; const h = document.getElementById('hints'); h.click(); h.click(); })()`);
    let v = await step(); await tapAt(await ev(`sim.at('#go')`)); for (let i = 0; i < 90 && v.st === 'home'; i++) v = await step(); const card = await ev(`[...document.querySelectorAll('#controls li')].map(e => e.textContent)`);
    for (let n = 0; n < N; n++) {
      if (v.st === 'ready' && !(await ev(`document.body.classList.contains('quick')`))) { const at = await ev(`sim.at('#begin')`); if (at) await tapAt(at); } for (let i = 0; i < 90 && v.st !== 'ride'; i++) v = await step(); if (v.st !== 'ride') throw new Error('no ride: ' + JSON.stringify(v).slice(0, 300));
      const good = who === 'good', hand = [0, 1].map(i => createHand({ seed: 1000 * n + 7 * i + 3, ...(good ? { astray: 0.06, steps: 0.12, first: 0.05, shake: 0.03 } : { react: 0.3, first: 0.6 }) })), m = { much: 0.5 + 0.5 * ((n * 7 % 10) / 9), t0: v.t }, T = []; let press = null, pressed = false, seen = [], words = [], upAt = null, lips = [], padsAt = v.pads;
      while (v.st === 'ride' && v.t - m.t0 < CAP) {
        seen.push(v); if (seen.length > 60) seen.shift(); const past = seen[Math.max(0, seen.length - 1 - Math.round((good ? 0.25 : 0.35) / STEP))];
        for (const x of [v.says, v.first]) if (x && words.at(-1) !== x && !words.slice(-3).includes(x)) words.push(x);
        if (v.up) { upAt ??= v.t; if (v.near !== null) lips.push(v.near); } T.push(v);
        // the button: the good one lets go when the face is steep, the new one when the line on the screen says to press
        if (past.act && !pressed && !v.up) { const asks = /^Press (Let go|Stand up)/.test(past.says) || !/He (lets go|stands up) by himself|Turn left and right/.test(past.says) && /Press/.test(past.says), now = good ? !past.open && past.rel > (start === 'prone' ? -0.05 : -0.1) || past.open && past.t - m.t0 > (kind === 'surffoil' ? 2 : 4) : asks && past.rel > 0.1 + 0.05 * (n % 5); if (now && (past.act[2] === 'Let go' || past.act[2] === 'Stand up')) { pressed = true; press = v.t + 0.12; const j = (n * 13 % 9) - 4; await put(9, [past.act[0] + 3 * j, past.act[1] + j]); } } if (press && v.t > press) { await put(9, null); press = null; }
        // the thumbs
        if (who !== 'none') { const want = seenV => { const w = who === 'hold' ? { x: seenV.up ? seenV.dir : 0, y: 0, p: 1, aim: seenV.dir } : good ? able(seenV, m, kind, scheme) : fresh(seenV, m, kind, scheme); return HANDS[scheme](w); }; let moved = false;
          for (const i of [0, 1]) { const pad = padsAt[i]; if (!pad) continue; const e = hand[i].step(STEP, v, q => { const w = want(q), o = w[i]; return o && { x: uncurve(clamp(o.x || 0)), y: uncurve(clamp(o.y || 0)) }; }); if (e.on) { const p = [pad[0] + e.x * pad[2], pad[1] - e.y * pad[2]].map(x => Math.round(x * 2) / 2), o = pts.get(i); if (!o) await put(i, p); else if (Math.hypot(o[0] - p[0], o[1] - p[1]) > 2.5) { pts.set(i, p); moved = true; } } else if (pts.has(i)) await put(i, null); } if (moved) await slide(); }
        v = await step();
      }
      await lift(); const capped = v.st === 'ride'; let r; if (capped) { r = { ...(await ev('sim.end()')), reason: 'cap', cause: 'cap', secs: v.len }; await ev(`(() => { play.game.end('end'); })()`); v = await step(); } else { for (let i = 0; i < 6; i++) v = await step(); }
      if (E.SHOTS && !capped) { await ev('play.draw.call(play.engine, play.t, play.camera.cam)'); await b.shot(`${E.SHOTS}/${who}-${place}-${kind}-${start}-${scheme}-${n}.png`); }
      let at = null; for (let i = 0; i < 240 && await ev('play.after.state') !== 'card'; i++) v = await step(); for (let i = 0; i < 12; i++) v = await step(); r = capped ? r : await ev('sim.end()'); at = await ev(`sim.at('.after .again')`);
      const last = T[T.length - 1], tr = truth(T, kind, r), up = T.filter(q => q.up), row = { who, place, kind, start, scheme, n, wave: r.plan.wave, dir: r.plan.dir, good: r.plan.good, room: +(r.plan.room ?? 0).toFixed(1), ph: +r.plan.height.toFixed(1), stood: r.plan.stood, on: up.length > 0, secs: +r.secs.toFixed(2), top: +r.top.toFixed(1), reason: r.reason, cause: r.cause, word: r.word, card: r.card, true: tr, lipMid: lips.length ? +[...lips].sort((a, c) => a - c)[lips.length >> 1].toFixed(1) : null, lipEnd: last?.near ?? null, lipSaid: last?.lip == null ? null : +last.lip.toFixed(1), along: up.length ? +((up.at(-1).z - up[0].z) * (r.plan.dir || 1)).toFixed(0) : 0, brkEnd: last ? +last.brk.toFixed(1) : null, flew: up.length ? +(up.filter(q => q.high > 0.1 && kind !== 'surf').length / up.length).toFixed(2) : 0, words, card0: n ? undefined : card, view: last?.view, tail: T.filter((_, i) => (T.length - i) % 6 === 1).slice(-14).map(q => [+(q.t - last.t).toFixed(1), q.mode, +q.U.toFixed(1), +q.W.toFixed(1), +(q.h * 57.3).toFixed(0), +(q.lean * 57.3).toFixed(0), +q.high.toFixed(2), +q.breach.toFixed(2), q.lip === null ? null : +q.lip.toFixed(1), q.near, +q.white.toFixed(2), +q.over.toFixed(1), +q.nose.toFixed(2), +q.left.toFixed(2), q.doing, q.name || q.says.slice(0, 20)]) };
      R.push(row); if (E.OUT) appendFileSync(E.OUT, JSON.stringify(row) + '\n'); if (!at) throw new Error('no Again on the card: ' + await ev('play.after.state')); if (n < N - 1) { const w0 = await ev('play.game.plan.wave'), t0 = await ev('play.game.t'); await tapAt(at); for (let i = 0; i < 90 && !['ready', 'ride'].includes(v.st); i++) v = await step(); }
    }
    const S = R.map(r => r.secs).sort((a, c) => a - c), why = {}; for (const r of R) why[r.cause || r.reason] = (why[r.cause || r.reason] || 0) + 1; console.log([who.padEnd(4), place.padEnd(9), kind.padEnd(8), start.padEnd(5), scheme.padEnd(6)].join(' '), `up ${R.filter(r => r.on).length}/${R.length}`, `secs ${S[S.length >> 1]} (${S[0]}-${S.at(-1)})`, `lip ${R.map(r => r.lipEnd).filter(x => x !== null).sort((a, c) => a - c)[R.length >> 1] ?? '-'}`, JSON.stringify(why), `true ${R.filter(r => r.reason === 'cap' || r.reason === 'shore' || r.true.includes(r.cause) || r.true.includes(r.reason)).length}`); if (b.errors.length) { console.log('PAGE:', b.errors.splice(0).join(' | ').slice(0, 500)); }
  }
} catch (e) { console.log('STOPPED', String(e.stack).slice(0, 900), b.errors.join('|').slice(0, 500)); process.exitCode = 1; }
}
const tabs = [first]; for (let i = 1; i < Math.min(+E.TABS || 1, JOBS.length); i++) tabs.push(await first.tab()); await Promise.all(tabs.map(seat)); await first.close(); s.stop();
