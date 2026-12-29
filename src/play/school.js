// Very short lessons: a few seconds of a ride again and again, one line of words, and how the game knows that he did it. No page in here and nothing that touches the ride: it only reads (tests/play/school.test.mjs).
//   LESSONS                              each { key, group, kind, name, scene, secs, times, steps }. scene: the key of its start in scenes.data.js. secs: how long a try is. times: so many tries in which it worked, and it is learned: once can be luck
//                                        steps, in order, each { say(w), plain(w), arrow, done(m, s, dt) }: the line; a simpler one after MISSES tries in vain; which way an arrow points, +1 the open side; and whether he has done it. m: its own memory, new in each try
//   const c = new Class(lesson, words)   words: { side(s) }: the name of a side as it stands on the pad, s = +1 for his right
//   c.begin(dir)                         a try begins. dir: the open side, +1 his right, 0 on open water
//   c.step(dt, s) -> '', 'step' or 'done'      each frame of the ride. s: { asked: { roll, fore }, what the thumbs ask before any help; heading: rad, + to his right; speed: m/s }. 'done': this try worked; what comes after it in the same try counts no more
//   c.end()                              the try is over, by a fall or by the clock
//   c.line, c.arrow, c.part              what to say now; -1, 0 or 1, the side it points to; how much of the lesson is done, 0 to 1
//   c.learned
export const MISSES = 3, THUMB = { on: 0.15, long: 1, turn: 5 * Math.PI / 180, look: 1.5, rest: 1 }; // tries; share of its way from which on a thumb is no longer at rest, as in hints.js; s: a thumb held longer is no tap. rad he must come round, within so many s from the touch on; and s he rides on with the thumb at rest
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// A tap to the side s and a thumb that then rests: he turns a little and goes on
export function tapped(m, x, heading, s, dt) {
  const on = Math.abs(x) > THUMB.on, right = x * s > THUMB.on; if (on && !m.was) { m.at = right ? 0 : NaN; m.from = heading; m.held = m.came = m.rest = 0; } m.was = on; if (!(m.at >= 0)) return false; m.at += dt;
  if (on) { m.held += dt; m.rest = 0; if (!right || m.held > THUMB.long) m.at = NaN; } else m.rest += dt; if (m.at < THUMB.look) m.came = Math.max(m.came, wrap(heading - m.from) * s); return m.came >= THUMB.turn && m.rest >= THUMB.rest;
}
const tap = (way, first) => ({ arrow: way, say: w => `${first ? 'Tap' : 'Now tap'} ${w.side(way * w.dir)}, then let go`, plain: w => `One short tap ${w.side(way * w.dir)}. Then let go`, done: (m, s, dt) => tapped(m, s.asked.roll, s.heading, way * s.dir, dt) });
export const LESSONS = [{ key: 'thumb', group: 'Surfing', kind: 'surf', name: 'A gentle thumb', scene: 'thumb', secs: 8, times: 2, steps: [tap(1, true), tap(-1, false)] }];
export class Class {
  constructor(lesson, words = { side: s => s > 0 ? 'right' : 'left' }) { this.lesson = lesson; this.words = { ...words }; this.wins = this.misses = this.at = 0; this.on = this.won = false; this.m = {}; this.dir = 1; }
  begin(dir = 1) { this.dir = dir || 1; this.words.dir = this.dir; this.at = 0; this.m = {}; this.on = true; this.won = false; return this; }
  step(dt, s) { if (!this.on || this.won) return ''; const S = this.lesson.steps; s.dir = this.dir; if (!S[this.at].done(this.m, s, dt)) return ''; this.m = {}; if (++this.at < S.length) return 'step'; this.won = true; this.wins++; this.misses = 0; return 'done'; }
  end() { if (!this.on) return; this.on = false; if (!this.won) this.misses++; }
  get now() { return this.lesson.steps[Math.min(this.at, this.lesson.steps.length - 1)]; }
  get line() { return this.now[this.misses >= MISSES && this.now.plain ? 'plain' : 'say'](this.words); }
  get arrow() { return (this.now.arrow || 0) * this.dir; }
  get part() { const n = this.lesson.steps.length; return Math.min(1, (this.wins + (this.won ? 0 : this.at / n)) / this.lesson.times); }
  get learned() { return this.wins >= this.lesson.times; }
}
