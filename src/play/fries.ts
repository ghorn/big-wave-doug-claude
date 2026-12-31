// The mischief that is Thomas's own: a cone of fries in one hand. Gulls come for the fries and not for his head, the wind and the chop take their share, and somebody up there brings mayonnaise. Fetched with mischief.js, which hands in what it knows as `m`.
// A fry that is loose belongs to the water and the wind (spill.js), and a gull may have it from there. Mayonnaise pushes nobody: it only takes from his feet what they hold on by (ride.wax), and the sea washes it off again.
import { MASS, SPEED, MAYO, ARMS, strike, stays, smeared } from './knock.js';
import type { Gear } from './gear.js';
import type { Game } from './game.js';
import type { Things } from './mischief-things.js';
import type { Fry } from './spill.js';
import type { Act, Force, Live } from './mischief.js';
export const FULL = 18, FRIENDS = 4; // fries in the cone as far as the gulls are concerned; how many come when one has got something
// His two arms, as a visitor holds them
type Arms = Pick<Act, 'hand' | 'other'>;
// The arm with the cone, up and away from the beak: how far, 0 to 1, and to which side
interface Held extends Arms { k: number; away: number[] }
// A gull after the fries. calls: it has got one and has its friends still to tell
interface Thief extends Act { calls?: boolean }
// The mayonnaise. mu: what his feet hold on by; leg: the one that slides; squeal: he has said it
interface Blob extends Act { readonly mu: number | null; leg?: Live['leg']; squeal?: boolean }
// What mischief.js hands in: how to reckon with places and turns, the ride and the live picture, and what a visitor may do with him
export interface Hands {
  add(a: number[], b: number[], k?: number): number[]; sub(a: number[], b: number[]): number[]; scale(a: number[], k: number): number[]; len(a: number[]): number; unit(a: number[]): number[]; qmul(a: number[], b: number[]): number[]; qrot(q: number[], v: number[]): number[]; about(n: number[], a: number): number[]; aim(d: number[], roll?: number): number[];
  things: Things; gear: Pick<Gear, 'man' | 'stance' | 'to' | 'spill'>; quip(key: string, secs?: number): void; snd(kind: string, k?: number, at?: number[] | null): void; high(x: number, z: number, y?: number): number; spray(p: number[], n: number, k: number, v?: number[]): void; puts(me: Arms, key: 'hand' | 'other', i: number, p: number[], k: number): void; still: MediaQueryList;
  push(J: number[], o?: { low?: number; long?: number; round?: number; by?: string }): void; side(): number[]; him(): number[]; crown(): number[]; eye(): number[]; readonly S: Live; readonly G: Game; fleck(p: number[], v: number[]): void; bring(i: number): void;
}
const UP = [0, 1, 0], G9 = 9.81, clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, ss = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export function createFries(m: Hands) {
  const { add, sub, scale, len, unit, qmul, qrot, about, aim, things, gear, quip, snd, high, spray, puts, still } = m; let left = FULL, party = 0, turn = null as Act | null, gap = 0, tries = 0, held = null as Held | null, told = {} as Record<string, boolean>, gone = 0;
  const S = () => m.S, rides = () => m.G.state === 'ride', once = (k: string, secs = 2.2) => { if (!told[k] && S() && rides()) { told[k] = true; quip(k, secs); } };
  // The cone and what stands in it belong to the figure (man.keep: rim, axis, fill), and so do the fries that are loose (gear.spill, spill.js): here is only who takes one and who blows one away.
  const cone = () => { const K = gear.man?.keep, o = S()?.moved || [0, 0, 0]; if (K?.rim) return { p: add([...K.rim], o), a: unit([...K.axis!]) }; const b = gear.man?.cb; return { p: b ? add(add([b[12], b[13], b[14]], UP, 0.16), o) : m.him(), a: UP }; };
  const hand = () => +!(gear.stance < 0) /* the right one, as gear.to.hands counts them */, fill = () => { const K = gear.man?.keep; if (K) K.fill = left / FULL; }, loose = () => gear.spill?.list || [];
  const spill = (n: number, way = [0, 0, 0], up = 1.2) => { const c = cone(); n = Math.min(n, left); for (let i = 0; i < n; i++) { const r = () => Math.random() - 0.5; gear.spill?.out?.(add(c.p, [0.04 * r(), 0.02, 0.04 * r()]), c.a, add(add(add(S().vh || S().vel, way), c.a, up * (0.7 + 0.6 * Math.random())), [0.9 * r(), 0, 0.9 * r()])); } left -= n; fill(); return n; };
  const F = {
    cone, spill, free: () => 1 - hand(), get left() { return left; }, get loose() { return loose(); }, clear() { left = FULL; if (gear.spill) gear.spill.gale = [0, 0, 0]; party = tries = gap = gone = 0; turn = held = null; told = {}; fill(); },
    cover(me: Arms, k: number) { const c = cone(); puts(me, 'hand', 1 - hand(), add(c.p, c.a, 0.05), k); }, // the other hand as a lid
    // Once a picture, before the visitors: the cone's arm, and what flies.
    frame(dt: number, wind?: number[] | null) {
      const s = S(); fill(); gap -= dt; if (gear.spill) gear.spill.gale = wind || [0, 0, 0]; if (!rides() && !gone) { gone = 1; turn = null; } else if (gone && m.G.t - s.fell > 0.3) { left = 0; fill(); } /* those that he still had are in the water now, spill.js */
      if (held) { const near = turn && rides(); held.k = clamp(held.k + (near ? dt / 0.18 : -dt / 0.4), 0, 1); if (held.k > 0 && rides()) { const away = turn ? unit([m.him()[0] - turn.p![0], 0, m.him()[2] - turn.p![2]]) : held.away; held.away = away; puts(held, 'other', hand(), add(add(m.crown(), UP, 0.12 + 0.05 * Math.sin(11 * m.G.t)), away, 0.34), ss(0, 1, held.k)); } else { if (s.other === held.other) s.other = null; held = null; } } /* up and away from the beak */
    },
    // A gull that wants a fry: it goes round, comes down when it is its turn, takes one out of the cone and is off with it. The first to get one tells its friends. Every third he is quick enough for, with the hand that is free. When he swims they have what floats.
    gull(n: number) {
      const s = scale(m.side(), n % 2 ? -1 : 1), M = m.G.ride!.mr; let state = 'round', u = 0, p = null as unknown as number[], was = null as number[] | null, v = null as unknown as number[], from = null as unknown as number[], has = false, quick = false, d0 = null as unknown as number[], goal = null as unknown as number[], tired = 0, prey = null as Fry | null;
      const beak = (q: number[]) => qrot(q, [0.36, 0.44, 0]), self = { busy: 1, thief: true, get p() { return p; }, drop() { if (turn === self) turn = null; for (const k of ['hand', 'other'] as const) if (self[k] && S()[k] === self[k]) S()[k] = null; },
        draw(dt, t) { const sc = S(), head = m.crown(), go = sc.go, over = !rides(); u += dt; let q, fold = 0, sway = 0.75; const wa = (2.1 + 0.2 * (n % 3)) * self.t + n * 2.4, r = 1.5 + 0.3 * (n % 4), k = ss(0, 1.3, self.t), ring = add(add(add(head, go, r * Math.cos(wa) - 8 * (1 - k)), s, r * Math.sin(wa) + 3 * (1 - k)), UP, 0.8 + 0.25 * (n % 3) + 0.25 * Math.sin(1.7 * self.t + n) + 3 * (1 - k));
          if (state === 'round') { p = p && self.t > 0.1 ? add(ring, add(sub(p, ring), sc.moved || [0, 0, 0]), Math.exp(-dt * 4)) : ring; prey = null;
            if (over) { const free = loose().filter(f => f.wet >= 0 && !(f.by && f.by !== self)); if (free.length && u > 0.5) { prey = free.reduce((a, b) => len(sub(b.p, p)) < len(sub(a.p, p)) ? b : a); prey.by = self; state = 'fish'; u = 0; from = [...p]; } else if (self.t > 9) { state = 'off'; u = 0; } }
            else if (self.t > 0.7 && u > 0.3 && !turn && gap <= 0 && left > 0) { state = 'dive'; u = 0; turn = self; from = sub(p, head); quick = ++tries % 3 === 0; held ||= { k: 0, away: scale(s, -1) }; sc.scare = Math.max(sc.scare, 0.6); snd('gull', 0.5, p); }
            else if (self.t > 12 || left === 0 && u > 1 + 0.4 * n) { state = 'off'; u = 0; } }
          else if (state === 'dive') { if (over) { state = 'round'; u = 0; if (turn === self) turn = null; } const c = cone(), f = ss(0, 0.62, u); d0 = unit(add(sub(c.p, add(head, from)), UP, -0.1)); q = aim([d0[0], clamp(d0[1], -0.7, 0.2), d0[2]]); goal = sub(add(c.p, c.a, 0.03), beak(q)); const at = add(head, from); p = add(add(at, sub(goal, at), f), UP, 0.25 * Math.sin(Math.PI * f)); self.low = 0.8 * f; sc.gaze = p;
            if (quick) puts(self, 'hand', 1 - hand(), add(p, UP, 0.25), ss(0.25, 0.5, u)); /* his free hand goes to meet it */
            if (!over && quick && u > 0.5) { const w = unit(add(sub(p, head), UP, 0.35)), b = { m: MASS.gull, v: scale(d0, SPEED.land) }, J = strike({ m: ARMS.m, v: scale(w, ARMS.v) }, b, w, 0.2, 0.3); v = add(add(b.v, J || [0, 0, 0], 1 / b.m), sc.vel); if (J) m.push(scale(J, -1), { long: 0.1, by: 'thief' }); snd('poke', 6, p); spray(p, 5, 1, sc.vel); state = 'hit'; u = 0; turn = null; gap = 0.35; sc.glad = 0.5; once('swat'); }
            else if (!over && u > 0.62) { has = true; left--; fill(); state = 'off'; u = 0; turn = null; gap = 0.3 + 0.3 * Math.random(); m.push(scale(unit(add(d0, UP, -0.5)), stays(MASS.gull, SPEED.leave, M) * 0.5 + MASS.beak * SPEED.peck), { long: 0.08, by: 'thief' }); /* it stops itself on the cone, and off again */ snd('peck', 1, p); snd('cone', 0.6, p); spill(tries % 2, scale(d0, 0.8), 1.4); if (left <= 0) once('empty', 2.6); else quip(party ? 'thief' : 'lunch', 1.8); if (!party) { party = 1; self.calls = true; } } }
          else if (state === 'hit') { v[1] -= G9 * dt; p = add(p, v, dt); q = qmul(aim(go), about([1, 0, 0], 9 * u)); sway = 1; if (u > 0.55) { state = 'round'; u = 0; if (++tired > 1) { state = 'off'; } } }
          else if (state === 'fish') { const y = prey!.p[1], a = unit([prey!.p[0] - from[0], 0, prey!.p[2] - from[2]]), at = [prey!.p[0] - 0.36 * a[0], y - 0.08, prey!.p[2] - 0.36 * a[2]], f = ss(0, 1, u); p = add(add(from, sub(at, from), f), UP, 0.3 * Math.sin(Math.PI * f)); fold = ss(0.85, 1, u); sway *= 1 - fold; q = qmul(aim([a[0], f < 0.9 ? -0.35 : 0, a[2]]), about([0, 0, 1], -0.7 * ss(1.1, 1.3, u))); if (u > 1.4) { const l = loose(), i = l.indexOf(prey!); if (i >= 0) { l.splice(i, 1); has = true; } /* else the water had it first */ state = 'off'; u = 0; snd('peck', 0.7, p); } }
          if (state === 'off') { const w = unit(add(add(scale(go, n % 2 ? 1 : 0.6), s, 0.9), UP, 0.55)); v = add(over ? [0, 0, 0] : sc.vel, w, 3 + 4 * Math.min(1, u)); p = add(p, v, dt); q = aim(w); if (self.calls && u > 0.5) { self.calls = false; snd('gull', 1, p); for (let i = 1; i <= FRIENDS; i++) m.bring(i); setTimeout(() => once('swarm'), 900); } if (u > 2.6 && !self.calls) self.over = true; }
          if (!q) { const mv = was && dt > 0 ? sub(sub(p, was), scale(sc.vh || sc.vel, 0.7 * dt)) : go; if (len(mv) > 1e-4) self.d = unit(add(self.d || unit(mv), unit(mv), Math.min(1, 8 * dt))); q = aim([self.d![0], clamp(self.d![1], -0.3, 0.4), self.d![2]], -0.3 * Math.sign(s[0] * go[2] - s[2] * go[0])); }
          if (state !== 'dive') { self.low = 0; if (self.hand && sc.hand === self.hand) { self.hand.k -= dt / 0.25; if (self.hand.k <= 0) sc.hand = self.hand = null; } } was = [...p]; things.put('gull', { p, q, beat: self.t * (state === 'dive' ? 19 : 13) + n, sway, fold, size: 1.25 }); if (has) things.put('fry', { p: add(p, beak(q)), q: qmul(q, about(UP, 1.57)), size: 1.7 }); if (self.over) self.drop!(); } } as Thief; return self;
    },
    // A gull comes over with a pail, and it is not for the gull. One litre falls on the deck between his feet; he loves it, and then he stands on it.
    mayo(n: number) {
      const s = scale(m.side(), n % 2 ? -1 : 1), H = 3.3, AT = 0.95, T = Math.sqrt(2 * H / G9); let hit = 0, p0 = null as unknown as number[], f = 0, spot = null as number[] | null;
      return { busy: 2, later: 1500 + 1000 * AT, get mu() { return hit ? smeared(m.G.t - hit) : null; }, drop() { S().reel = null; if (S().leg && S().leg === this.leg) S().leg = null; },
        step(force, R, over) { const mu = this.mu; if (mu !== null && !over) R.wax = Math.min(R.wax ?? 9, mu); },
        draw(dt, t) { const sc = S(), over = !rides(), B = m.G.pose.board, feet = !hit && !over && gear.to.feet, u = this.t, k = (u - AT) / T; if (feet || !spot) { const x = feet ? sub(scale(add(feet[0]!, feet[1]!), 0.5), B.p) : [0, 0.1, 0]; spot = qrot([-B.q[0], -B.q[1], -B.q[2], B.q[3]], x); spot = [spot[0] + 0.12 * (n % 3), spot[1], 0.04 * ((n % 3) - 1)]; } const deck = add(B.p, qrot(B.q, spot));
          if (u < 2.6) { const g = add(add(add(deck, sc.go, 8 * (u - AT)), s, 0.35 + 1.2 * (u - AT) ** 2), UP, H + 0.25 + 0.6 * (u - AT) ** 2), tip = -2.6 * ss(AT - 0.25, AT, u) * (1 - ss(AT + 0.35, AT + 0.8, u)), q = aim(sc.go); things.put('gull', { p: g, q, beat: u * 13, sway: 0.75, fold: 0, size: 1.25 }); const hook = add(g, qrot(q, [0.36, 0.42, 0])); things.put('pail', { p: hook, q: qmul(q, about([0, 0, 1], tip)), size: 1 }); if (u < AT) sc.gaze = hook; if (k < 0) p0 = sub(add(hook, UP, -0.2), deck); }
          if (k >= 0 && k < 1) { const b = add(add(deck, [p0[0], 0, p0[2]], 1 - k), UP, p0[1] * (1 - k * k)), q = about(unit([1, 0, 0.4]), 0.5 * Math.sin(9 * k)); things.put('mayo', { p: b, q, size: [0.085, 0.085 * (1 + 0.6 * k), 0.085] }); sc.gaze = b; }
          if (k >= 1 && !hit) { hit = m.G.t; if (!over) { m.push([0, -stays(MAYO.m, Math.sqrt(2 * G9 * H), m.G.ride!.mb), 0], { low: 1, long: 0.05, by: 'mayo' }); sc.glad = 0.7; } snd('plop', 0.7, deck); for (let i = 0; i < (still.matches ? 5 : 14); i++) { const a = i * 2.4; m.fleck(add(deck, UP, 0.03), add(add(sc.vel, [Math.cos(a), 0, Math.sin(a)], 0.6 + Math.random()), UP, 0.8 + 0.8 * Math.random())); } }
          if (!hit) return; const since = m.G.t - hit, wide = 1 - Math.exp(-since / 0.18), see = 1 - ss(MAYO.stays, MAYO.gone, since); if (see > 0.02) things.put('smear', { p: add(add(deck, qrot(B.q, UP), 0.04), unit(sub(m.eye(), deck)), 0.17) /* before the drawn board, that is not where the ride's is to a finger's breadth, and still behind his feet */, q: qmul(B.q, about(UP, 0.5 * n)), size: [(0.80 * wide + 0.05) * Math.sqrt(see), 1.6 - 0.6 * wide, (0.31 * wide + 0.05) * Math.sqrt(see)] }); /* solid: the board is drawn after it, and what is seen through writes no depth. The sea takes it from the edge inward */
          const R = m.G.ride!, z = over ? 0 : R.slide[1], skids = z > 0.004 || !over && R.slide[0] > 0.02; if (since < 0.8) sc.gaze = deck; else if (this.looks) sc.gaze = null; this.looks = since < 0.8;
          f = Math.max(f * Math.exp(-dt / 0.4), skids ? Math.max(0.5, ss(0, 0.08, z)) : 0); if (skids) { if (!this.squeal) { this.squeal = true; snd('slip', 0.8, deck); once('slick', 2); } sc.scare = Math.max(sc.scare, 0.4); }
          if (!over && f > 0.03) { sc.reel = [0.4 + 0.6 * f, 0.3 * Math.sin(8 * since)]; if (!sc.leg?.part) sc.leg = this.leg = { i: Math.floor(since / 0.28) % 2, part: 0, k: 0.7 * f * Math.abs(Math.sin(Math.PI * since / 0.28)), a: 0 }; } else if (this.leg) { this.drop!(); this.leg = null; }
          if (!over && since > MAYO.gone - 1.5) once('dipped'); if (since > MAYO.gone) { this.over = true; this.drop!(); } if (over && since > 6) this.over = true; } } as Blob;
    },
  }; return F;
}
