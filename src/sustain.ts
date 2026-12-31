// The long test: one quality for several minutes without a pause, going round the four breaks, to see whether the device slows down as it warms up.
// Each round visits every break, so rounds can be compared with each other. It is measured with the settings chosen in the graphics options.
import { BREAKS, listed } from './breaks.js'; import { KINDS } from './kinds.js'; import { hasAtlas } from './atlas.js';
import type { Atlas } from './atlas.js';
import type { Shot } from './cameras.js';
import type { BreakGpu, Level } from './draw.js';
import type { WaveField } from './field.js';
// The page's wave, as far as this test asks of it
interface Lab { engine: BreakGpu & { waves: { all: Atlas }; stats: object; setQuality(q: Level): void; setBreak(key: string, settings: object): void; resize(w: number, h: number): void; render(t: number, cam: Shot): void }; view(field: WaveField, cam: string, t: number): Shot; graphics?: { name: string } }
interface Ask { minutes?: number; leg?: number; mode?: Level; cam?: string; tick(): Promise<number>; refresh: number; onUpdate(news: object): void; finish(): void; began: number }
interface Leg { round: number; key: string; minute: number; fps: number; p95: number; max: number; late: number; frames: number; cost: number | null; cpu50: number }
const pct = (a: number[], p: number) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(p * a.length))], mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length, r2 = (v: number) => +v.toFixed(2);
export async function sustained(wave: Lab, { minutes = 4, leg = 15, mode: as = wave.engine.q, cam = 'follow', tick, refresh, onUpdate, finish, began }: Ask) {
  const e = wave.engine, keys = Object.keys(listed()).filter(k => hasAtlas(e.waves.all, k)) /* fetched by benchmark() */, rounds = Math.max(2, Math.round(minutes * 60 / (leg * keys.length))), legs: Leg[] = [], total = rounds * keys.length; e.setQuality(as); const mode = wave.graphics?.name || as.name || as as unknown as string;
  for (let round = 1; round <= rounds; round++) for (const key of keys) {
    e.setBreak(key, { kind: KINDS[key].kinds[0].key }); const F = e.field, first = F.wave(2), gaps: number[] = [], cpu: number[] = [], cost: number[] = []; let n = 0;
    const draw = (t: number) => { const c = performance.now(); e.resize(e.canvas.clientWidth, e.canvas.clientHeight); e.render(t, wave.view(F, cam, t)); return performance.now() - c; };
    for (let i = 0; i < 12; i++) { draw(first.T + i / 60); await tick(); } // loading a break is not what this measures
    const s = await tick(); let last = s, now = s, ui = 0;
    while (now - s < leg * 1000) { const t = first.T + (now - s) / 1000, c = draw(t); cpu.push(c); const timed = ++n % 120 === 0; if (timed) { finish(); const q = performance.now(); for (let i = 0; i < 2; i++) { draw(t + i / 60); finish(); } cost.push((performance.now() - q) / 2); } // a finished frame now and then: what it costs, not just whether it was on time
      now = await tick(); if (!timed) gaps.push(now - last); last = now;
      if (now - ui > 250) { ui = now; const done = legs.length + (now - s) / 1000 / leg; onUpdate({ phase: `Long test, ${mode} · ${BREAKS[key].name}`, mode, breaking: true, index: legs.length + 1, count: total, progress: done / total, runs: [], refresh, gaps, stats: e.stats, fps: 1000 / mean(gaps.slice(-60)), cost: cost.length ? mean(cost) : 0, elapsed: (now - began) / 1000 }); } }
    legs.push({ round, key, minute: r2((now - began) / 60000), fps: r2(1000 / mean(gaps)), p95: r2(pct(gaps, .95)), max: r2(Math.max(...gaps)), late: gaps.filter(g => g > 1500 / refresh).length, frames: gaps.length, cost: cost.length ? r2(pct(cost, .5)) : null, cpu50: r2(pct(cpu, .5)) });
  }
  return { mode, leg, rounds, legs, table: Array.from({ length: rounds }, (_, i) => { const q = legs.filter(x => x.round === i + 1); return { round: i + 1, minute: q[q.length - 1].minute, fps: r2(mean(q.map(x => x.fps))), p95: Math.max(...q.map(x => x.p95)), late: q.reduce((n, x) => n + x.late, 0), frames: q.reduce((n, x) => n + x.frames, 0), cost: q.some(x => x.cost) ? r2(mean(q.filter(x => x.cost).map(x => x.cost!))) : null, max: Math.max(...q.map(x => x.max)) }; }) };
}
// In words: did it hold?
export function verdict(s: Awaited<ReturnType<typeof sustained>>, refresh: number) {
  const a = s.table[0], b = s.table[s.table.length - 1], share = 100 * b.late / b.frames, up = a.cost && b.cost ? Math.round((b.cost / a.cost - 1) * 100) : null;
  return `${s.mode[0].toUpperCase()}${s.mode.slice(1)} ran at ${a.fps.toFixed(0)} frames per second in the first minute and ${b.fps.toFixed(0)} in the last, with ${share < 0.5 ? 'almost no' : `${share.toFixed(0)}% of`} frames late at the end.` + (up === null ? '' : Math.abs(up) < 10 ? ' A frame cost about the same throughout.' : ` A frame cost ${Math.abs(up)}% ${up > 0 ? 'more' : 'less'} at the end than at the start.`) + (b.fps < 0.95 * refresh ? ` It did not keep up with this ${refresh.toFixed(0)} Hz display.` : '');
}
