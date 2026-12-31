// What the menus of the ride have in common, that of the views (viewlist.js), of the laws (lawlist.js) and of the speeds (slowmo.js): while one is open he rides on very slowly, READ, or nobody could read it, and a touch beside it closes it.
//   const flow = createFlow()     how fast time runs, never by a jump: flow.go(goal, real) once a picture, real: s of the player since the last one => the pace now, 1: normal; flow.pace; flow.jump(p): at once, for a new ride
//   press(button, f): f at a tap, also while a thumb steers
//   beside({ open(), mine(target), pad(x, y), close() })     a touch beside the menu closes it. On the bare water it does nothing else; on a pad (pad(x, y)) it steers, and steering is what closes it: createSteers()
//   steers(open, ends, real) once a picture, real: s of the player => true when he has begun to steer since the menu opened: a thumb put on a pad, or one that lay there moved by MOVED, a key, a stick. A thumb that is on its way while the other hand taps the button has SETTLES to come to rest, and counts from there. What he chose last is taken, and he goes on
//   const lists = createLists({ stage, places, bar })     the lists of one page and its clock, for play.html (main.js) and craft.html (craft/page.js) alike: lists.add(list), a list has open and shut(); lists.onPad(x, y): is a pad there, or so near that it takes the thumb; once a picture first lists.watch(ends, real), then lists.go(chosen, real) => the pace now. places(): the pads, { x, y, r } each or null
// Only the clock of the page changes its pace (main.js). The steps of the ride are as long as ever, so the same thumbs give the same ride.
import { REACH } from '../input/touch.js';
export const READ = 0.1, DOWN = 0.25, UP = 0.5; // s of the player until time has slowed down, and until it is back: slowly enough to find the thumb again
export function createFlow() {
  let from = 1, to = 1, at = 1, pace = 1;
  return {
    get pace() { return pace; }, jump(p: number) { from = to = pace = p; at = 1; },
    // By equal shares, not by equal steps: from 0.1 to 0.2 is as much to the eye as from 0.5 to 1. Turned round half way, it goes on from where it is
    go(goal: number, real: number) { if (goal !== to) { from = pace; to = goal; at = 0; } if (at < 1) { at = Math.min(1, at + Math.max(0, real || 0) / (to < from ? DOWN : UP)); pace = at < 1 ? from * (to / from) ** (at * at * (3 - 2 * at)) : to; } return pace; }
  };
}
// With a thumb on the water a second finger makes no click on a phone: so the finger itself is listened to, and a click counts for the mouse, a key and a screen reader. No late click on what lies there next
export function press(b: HTMLElement, f: () => void) { let x = 0, y = 0; b.addEventListener('pointerdown', e => { x = e.clientX; y = e.clientY; }); b.addEventListener('pointerup', (e: PointerEvent) => { if (e.pointerType === 'mouse') return; const r = b.getBoundingClientRect(); if (Math.hypot(e.clientX - x, e.clientY - y) < 14 /* a quick tap while the list still unrolls: the row has moved, not the finger */ || e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) f(); }); b.addEventListener('touchend', e => e.preventDefault(), { passive: false }); b.addEventListener('click', f); }
export const MOVED = 0.06, SETTLES = 0.35; // of what the pad gives, 1 at its rim: a sixth of the way from the middle, more than a thumb trembles; s of the player
export function createSteers() {
  let was = false, since = 0; const at = [{ on: false, x: 0, y: 0 }, { on: false, x: 0, y: 0 }];
  return (open: boolean, ends: Ends, real = 1 / 60): boolean => {
    since = open && was ? since + real : 0;
    let yes = false; for (const [i, e] of (ends || []).entries()) { const a = at[i]; if (open && was && e.on && (!a.on || since > SETTLES && Math.hypot(e.x - a.x, e.y - a.y) > MOVED)) yes = true; if (!open || since <= SETTLES || !e.on) { a.on = e.on; a.x = e.x; a.y = e.y; } }
    was = open; return yes;
  };
}
interface List { readonly open: boolean; shut(): void }
type Ends = { on: boolean; x: number; y: number }[] | null | undefined; // the thumbs, as input/touch.js gives them
export type Places = Record<string, { x: number; y: number; r: number } | null | undefined> | ({ x: number; y: number; r: number } | null | undefined)[] | null | undefined; // the pads
type Strip = { x: number; y: number; w: number; h: number } | null | undefined; // a throttle in the place of a pad, x, y its middle: it may stand higher than the pad would (input/touch.js)
export function createLists({ stage, places, bar = () => null }: { stage: Element; places(): Places; bar?(i: number): Strip }) {
  const all: List[] = [], flow = createFlow(), steers = createSteers(), lists = {
    flow, add<T extends List>(l: T): T { all.push(l); return l; }, get open() { return all.some(l => l.open); }, shut() { for (const l of all) l.shut(); },
    onPad(x: number, y: number) { const S = stage.getBoundingClientRect(); const X = x - S.left, Y = y - S.top; return Object.values(places() || {}).some((p, i) => { if (!p?.r) return false; const b = bar(i); return Math.hypot(X - p.x, Y - p.y) < p.r + REACH || !!b && Math.abs(X - p.x) < p.r && Y > b.y - b.h / 2 - REACH && Y < p.y + p.r; }); },
    watch(ends: Ends, real: number) { if (steers(lists.open, ends, real)) lists.shut(); }, // he steers: what he chose last is taken
    go(chosen: number, real: number) { return flow.go(Math.min(chosen, lists.open ? READ : 1), real); }
  };
  return lists;
}
export function beside({ open, mine, pad, close }: { open(): boolean; mine(target: Node): boolean; pad?: ((x: number, y: number) => boolean) | undefined; close(): void }) {
  addEventListener('pointerdown', e => {
    const at = e.target as Element; if (!open() || mine(at) || !at.closest?.('button') /* on a phone on its side View stands within reach of the pad: a touch on it is one on it */ && pad?.(e.clientX, e.clientY)) return; close();
    if (pad && !at.closest?.('button, a, input, select, label, [data-no-ride]')) e.stopImmediatePropagation(); // on the rope a touch beside the pads lets go: not this one
  }, true);
}
