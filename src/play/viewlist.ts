// The list of the cameras that unrolls from a button: in the ride (picker.js) and in the bar of the replay (after.js).
// In the ride it is a menu (stays): a tap opens it, a tap on a line shows that view at once, one after another as he likes, and the button again closes it; it stands beside the button and never moves (dock). In the replay:
// A tap takes the next one and unrolls the list, which rolls itself up again; more taps go on through it; a tap on a line takes that one. Held, the button unrolls it to stay: slide to a line and lift, or let go and tap.
//   const list = createViewList(root, { button, keys, name, now, choose, may, hold, keep, id })
//     keys(): the views in order. name(k): what it is called. now(): the one that is on. choose(k). may(): may it unroll now? hold(on): it stays unrolled, or no longer. keep(): what it should not cover, [{ box: [left, top, right, bottom], cost }]. bar: what the button stands in. stays: a menu as said above; pad(x, y): is a thumb pad there?
//   list.step(1 or -1) as a tap; list.close(): rolled up at once, hold is not told; list.mode: '', 'brief' or 'stay'
import { beside } from './slowmenu.js';
const LONG = 380, BRIEF = 1800, DONE = 550, OUT = 14, GAP = 8, READ = 3000, TIPS = 3, WAIT = 600, KEY = 'wave-lab:views-held'; // ms of a long press; ms it stays after a tap, and after a line was chosen; px off the button that make a press a slide; px to the button; READ: ms it stays with the line about holding, which comes TIPS times or until he has held it; WAIT: ms at most for the picture of the new view
// Lines on a square of 24, one for each view of the ride and of the replay. One not known here gets a camera.
const PICS: Record<string, string> = {
  front: 'M8 4.200a2.600 2.600 0 1 0 0 5.200 2.600 2.600 0 0 0 0-5.200zM3.500 19c.3-4.500 2-7 4.500-7s4.200 2.500 4.500 7M21 12h-5.500M18 9.500 15.500 12l2.500 2.500', wide: 'M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4M12 10.400a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200z',
  shoulder: 'M8.500 3.500a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM1.500 20.500c.8-4 3.400-6 7-6s6.200 2 7 6M16 9h6M19.500 6.500 22 9l-2.500 2.500', close: 'M12 4.500a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM4 21c1.500-3 4.400-4 8-4s6.500 1 8 4M10.200 9v.1M13.800 9v.1',
  with: 'M2.500 18c3 0 4-3 6.500-3s3.500 3 6.500 3 4-3 6-3M4 8h15M15 4l4 4-4 4', against: 'M2.500 18c3 0 4-3 6.500-3s3.500 3 6.500 3 4-3 6-3M20 8H5M9 4 5 8l4 4',
  director: 'M3.500 9.500h17v10h-17zM3.500 9.500l1-4.500 16-1.500.4 3.800zM9 4.600l2 4.400M14.500 4l2 4.400', heli: 'M3 5h14M10 5v3.500M5 12.500c0-2.500 2-4 5-4s5.500 1.500 6 4c0 2.300-2 3.500-5.500 3.500S5 15 5 12.500zM16 12l6-2.500M6 19.500h9M8.500 16v3.500M12.500 16v3.500',
  channel: 'M3 14.500h18l-3 5H6zM12 14.500V4l6 7.500h-6', cliff: 'M2.500 20.500V8h7l1.500 5 2.500 2 .5 5.500M17 20.500h4.500M6 8V4.500M4.500 4.500h5v-2h-5z', water: 'M2.500 11.500c2.400 0 2.400-2 4.800-2s2.400 2 4.700 2 2.400-2 4.800-2 2.400 2 4.700 2M12 14.500a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 0 0 0-5.600z',
  barrel: 'M3 19.500C3 10 7.500 4.500 13 4.500c4.500 0 7.500 3 7.500 6.500 0 3-2.200 5-4.800 5-2.300 0-3.900-1.600-3.900-3.500 0-1.700 1.200-2.700 2.700-2.700M3 19.500h18', nose: 'M4 20.500c0-9 3-15 8-17.500 5 2.500 8 8.500 8 17.500M12 3v17.500',
  chase: 'M12 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 10v6M12 21l-3-3M12 21l3-3', side: 'M8 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM8 10v8M14 13h7M14 13l3-3M14 13l3 3', eyes: 'M2 12q10-11 20 0-10 11-20 0zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', ski: 'M3 15h15l3-4h-7l-3-4H8M3 19q3-2 6 0t6 0 6 0',
  above: 'M4 6h16M12 9v9M8.500 14.500 12 18l3.500-3.500M7 21h10', drone: 'M8 9h8M9 9v4h6V9M4 6h6M14 6h6M7 6l2 3M17 6l-2 3M12 16v5', free: 'M12 3v18M3 12h18M12 3 9.500 5.500M12 3l2.500 2.500M12 21l-2.500-2.500M12 21l2.500-2.500M3 12l2.500-2.500M3 12l2.500 2.500M21 12l-2.500-2.500M21 12l-2.500 2.500',
  other: 'M3.500 7h17v12h-17zM8.500 7l1.500-2.500h4L15.500 7M12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6z' };
export const picture = (k: string) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${PICS[k] || PICS.other}"/></svg>`;
export const next = (keys: string[], now: string, by = 1) => keys[(Math.max(keys.indexOf(now), by > 0 ? -1 : 0) + by + keys.length) % keys.length];

// Where it goes. Below the button is where one looks for it; above or beside it when there is something in the way that matters more. No page in here.
//   W, H: the screen; edge: px that stay free at its edges; b: the button, [l, t, r, b]; bar: what it stands in, it may also go beyond that; sizes: [{ cols, w, h }] ways to lay it out; keep: as above => { x, y, cols, w, h }
const over = (a: number[], b: number[]) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
// The button's place for dock(), as wide as the widest button of its column: a list opened beside the clock lay under the name of the steering
export const column = (button: Element): [number, number, number, number] => { const r = button.getBoundingClientRect(), row = [...button.parentElement?.children || []].map(e => e.getBoundingClientRect()).filter(q => q.width > 0 && q.left < r.right && q.right > r.left); return [Math.min(r.left, ...row.map(q => q.left)), r.top, Math.max(r.right, ...row.map(q => q.right)), r.bottom]; };
// The menu of the ride: one line under the other, beside the button, its last line level with it, near the thumb, and there it stays whatever the view shows. b: the button; w, h: the menu
export const dock = ({ W, H, edge = 8, b, w, h }: { W: number; H: number; edge?: number; b: number[]; w: number; h: number }) => ({ x: Math.max(edge, Math.min(W - edge - w, b[0] + b[2] > W ? b[0] - GAP - w : b[2] + GAP)), y: Math.max(edge, Math.min(H - edge, b[3]) - h) });
export function lay({ W, H, edge = 8, b, bar = b, sizes, keep = [] }: { W: number; H: number; edge?: number; b: number[]; bar?: number[]; sizes: Size[]; keep?: Keep[] }): Laid {
  let best = null as Laid | null, least = Infinity; const all = [{ box: b, cost: 100 }, ...keep], fit = (v: number, room: number, size: number) => Math.max(edge, Math.min(room - edge - size, v));
  sizes.forEach(({ cols, w, h }, i) => {
    const at = (x: number, y: number, order: number) => { const X = fit(x, W, w), Y = fit(y, H, h), r = [X, Y, X + w, Y + h]; let cost = order + 0.25 * i + (Math.abs(X - x) + Math.abs(Y - y)) / 400; if (w > W - 2 * edge || h > H - 2 * edge) cost += 50; for (const k of all) { if (cost >= least) return; const hit = over(r, k.box); if (hit) cost += k.cost * (0.15 + hit / Math.max(1, Math.min(w * h, (k.box[2] - k.box[0]) * (k.box[3] - k.box[1])))); } if (cost < least - 1e-9) { least = cost; best = { x: X, y: Y, cols, w, h }; } };
    for (const [x, y, order] of [[b[2] - w, b[3] + GAP, 0], [b[0], b[3] + GAP, 0], [b[2] - w, bar[3] + GAP, 0.05], [b[2] - w, b[1] - GAP - h, 0.3], [b[0], b[1] - GAP - h, 0.3], [b[2] - w, bar[1] - GAP - h, 0.35], [b[0], bar[1] - GAP - h, 0.35], [b[0] - GAP - w, b[1], 0.4], [b[0] - GAP - w, b[3] - h, 0.45], [b[2] + GAP, b[1], 0.4], [b[2] + GAP, b[3] - h, 0.45]]) at(x, y, order);
    // none of these free: anywhere, the nearer to the button the better
    for (let y = edge; y <= H - edge - h; y += 12) for (let x = edge; x <= W - edge - w; x += 12) at(x, y, 0.6 + Math.hypot(Math.max(0, b[0] - x - w, x - b[2]), Math.max(0, b[1] - y - h, y - b[3])) / 250);
  });
  return best!;
}

export function createViewList(root: HTMLElement, { button, keys, name = k => k, now, choose, may = () => true, hold = () => {}, keep = () => [], bar = button, id = '', drawn = null, tip = '', stays = false, pad }: Asked) { // drawn(): how many pictures there were so far; tip: a last line about holding the button, the first few times
  const box = document.createElement('div'); box.className = 'viewlist'; if (id) box.id = id; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Views'); box.hidden = true; root.append(box); button.setAttribute('aria-haspopup', 'true'); button.setAttribute('aria-expanded', 'false');
  let mode = '' as Mode, timer = 0, press = 0, finger = null as Finger | null, made = '', raf = 0, down = null as { id: number } | null;
  const lines = () => [...box.querySelectorAll('button')] as Line[], note = document.createElement('p'); note.textContent = tip; let told = TIPS; try { told = +localStorage.getItem(KEY)! || 0; } catch { /* private browsing: then never */ } const tell = (n: number) => { told = n; try { localStorage.setItem(KEY, n as unknown as string); } catch { /* the same */ } };
  const mark = () => { const k = now(); for (const b of lines()) b.setAttribute('aria-pressed', b.dataset.k === k); }, hot = (b: HTMLElement | null | undefined) => { for (const l of lines()) l.classList.toggle('hot', l === b); };
  const inside = (e: HTMLElement, x: number, y: number, more = 0) => { const r = e.getBoundingClientRect(); return x >= r.left - more && x <= r.right + more && y >= r.top - more && y <= r.bottom + more; }, lineAt = (x: number, y: number) => box.classList.contains('on') ? lines().find(b => inside(b, x, y)) : null;
  function build() { const K = list.keys(), hint = !!tip && mode === 'brief' && told < TIPS, all = K.map(k => k + name(k)).join() + hint; if (all === made) return; made = all; box.replaceChildren(...K.map(k => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.innerHTML = picture(k); const s = document.createElement('span'); s.textContent = name(k); b.append(s); return b; }), ...(hint ? [note] : [])); }
  function put() {
    raf = 0; if (!mode) return; const r = button.getBoundingClientRect(); if (stays) { const p = dock({ W: innerWidth, H: innerHeight, b: column(button), w: Math.ceil(box.offsetWidth), h: Math.ceil(box.offsetHeight) }); box.style.left = p.x + 'px'; box.style.top = p.y + 'px'; box.style.transformOrigin = '50% 100%'; if (mode === 'brief' && !box.classList.contains('on')) roll(BRIEF); box.classList.add('on'); return; } const a = bar.getBoundingClientRect(), sizes = [1, 2, 3].filter(c => c === 1 || lines().length > c).map(cols => { box.style.gridTemplateColumns = `repeat(${cols}, auto)`; return { cols, w: Math.ceil(box.offsetWidth), h: Math.ceil(box.offsetHeight) }; }), p = lay({ W: innerWidth, H: innerHeight, b: [r.left, r.top, r.right, r.bottom], bar: [a.left, a.top, a.right, a.bottom], sizes, keep: keep() });
    box.style.gridTemplateColumns = `repeat(${p.cols}, auto)`; box.style.left = p.x + 'px'; box.style.top = p.y + 'px'; box.style.transformOrigin = `50% ${p.y >= r.bottom ? 0 : p.y + p.h <= r.top ? 100 : 50}%`; if (mode === 'brief' && !box.classList.contains('on')) roll(note.parentNode ? READ : BRIEF); /* its time counts from when it is seen */ box.classList.add('on');
  }
  const roll = (ms: number) => { clearTimeout(timer); timer = setTimeout(() => { if (mode === 'brief') shut(); }, ms); };
  function shut(tell = true) { const was = mode; mode = ''; clearTimeout(timer); clearTimeout(press); cancelAnimationFrame(raf); raf = 0; hot(null); box.classList.remove('on'); box.hidden = true; button.setAttribute('aria-expanded', 'false'); if (tell && was === 'stay') hold(false); }
  // After a tap the picture is another one, so its place is looked for when that one is drawn and it is known where he is on it: two turns of the page at least, and no longer than WAIT. It then keeps this place until it rolls up.
  const settle = () => { const from = drawn?.(), t0 = performance.now(); let n = 0; const look = () => { raf = ++n < 2 || drawn && drawn() === from && performance.now() - t0 < WAIT ? requestAnimationFrame(look) : (put(), 0); }; raf = requestAnimationFrame(look); };
  function open(how: 'brief' | 'stay') { if (!may()) return false; const was = mode; mode = how; build(); mark(); button.setAttribute('aria-expanded', 'true'); if (!was) { box.hidden = false; if (stays || how === 'stay') put(); else { settle(); if (note.parentNode) tell(told + 1); } } if (how === 'stay') { clearTimeout(timer); if (was !== 'stay') hold(true); if (tip) tell(TIPS); } else roll(note.parentNode ? READ : BRIEF); return true; }
  function step(by = 1): void { if (!may()) return; choose(next(list.keys(), now(), by)); if (mode === 'stay') mark(); else open('brief'); }
  function take(k: string) { if (!may()) return shut(); choose(k); mark(); if (stays && mode === 'stay') { hot(null); return; } if (mode === 'stay') { mode = 'brief'; hold(false); } hot(null); roll(DONE); }

  // The finger on the button. A phone makes no click of a second finger while the first one steers, so it is the finger itself that counts; a click without one is a key or a screen reader.
  const quit = () => { clearTimeout(press); press = 0; }, long = () => { press = 0; if (finger && open('stay')) finger.held = true; };
  button.addEventListener('pointerdown', e => { if (e.button || finger || !may()) return; finger = { id: e.pointerId, held: false, was: mode }; try { button.setPointerCapture(e.pointerId); } catch { /* already gone */ } quit(); press = setTimeout(long, LONG); });
  button.addEventListener('pointermove', e => { if (finger?.id !== e.pointerId) return; const x = e.clientX, y = e.clientY; if (!finger.held && !inside(button, x, y, OUT)) { quit(); long(); } if (finger?.held) { const l = lineAt(x, y); hot(l); finger.slid ||= !!l; } });
  button.addEventListener('pointerup', e => { if (finger?.id !== e.pointerId) return; const f = finger, x = e.clientX, y = e.clientY; finger = null; quit(); if (f.held) { const l = lineAt(x, y); if (!mode) return; if (l) take(l.dataset.k!); else if (f.slid || !inside(button, x, y, OUT)) shut(); } else if (inside(button, x, y, OUT)) { if (f.was === 'stay') shut(); else if (stays) open('stay'); else step(1); } });
  button.addEventListener('pointercancel', e => { if (finger?.id !== e.pointerId) return; finger = null; quit(); hot(null); }); button.addEventListener('click', e => { if (e.detail) return; if (!stays) step(1); else if (mode === 'stay') shut(); else open('stay'); }); for (const e of [button, box]) { e.addEventListener('contextmenu', e => e.preventDefault()); e.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); }
  // A tap on a line
  box.addEventListener('pointerdown', e => { const l = e.target!.closest!('button') as HTMLElement | null; if (e.button || !l) return; down = { id: e.pointerId }; clearTimeout(timer); hot(l); try { box.setPointerCapture(e.pointerId); } catch { /* already gone */ } });
  box.addEventListener('pointermove', e => { if (down?.id === e.pointerId) hot(lineAt(e.clientX, e.clientY)); }); for (const n of ['pointerup', 'pointercancel'] as const) box.addEventListener(n, e => { if (down?.id !== e.pointerId) return; down = null; const l = n === 'pointerup' && lineAt(e.clientX, e.clientY); hot(null); if (l) take(l.dataset.k!); else if (mode === 'brief') roll(BRIEF); });
  box.addEventListener('click', e => { const l = e.target!.closest!('button') as HTMLElement | null; if (l && !e.detail) take(l.dataset.k!); });
  // Anywhere else: one that stays rolls up
  beside({ open: () => mode === 'stay' && !finger, mine: e => box.contains(e) || button.contains(e), pad, close: shut });
  addEventListener('keydown', e => { if (mode && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); shut(); return; } if (e.key.toLowerCase() !== 'v' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target?.matches?.('textarea, select, input:not([type=range])') || !may()) return; e.preventDefault(); step(e.shiftKey ? -1 : 1); }, true);
  addEventListener('resize', () => { if (mode) put(); }); const list = { box, keys, step, mark, close: () => { finger = down = null; shut(false); }, get mode() { return mode; } }; return list;
}
type Line = HTMLElement & { setAttribute(name: string, value: unknown): void };
type Mode = '' | 'brief' | 'stay';
// What the list should not cover, [left, top, right, bottom], and how bad it is if it does
export interface Keep { box: number[]; cost: number }
interface Size { cols: number; w: number; h: number }
interface Laid extends Size { x: number; y: number }
interface Finger { id: number; held: boolean; was: Mode; slid?: boolean }
interface Asked { button: HTMLElement; keys(): string[]; name?(k: string): string; now(): string; choose(k: string): void; may?(): boolean; hold?(on: boolean): void; keep?(): Keep[]; bar?: HTMLElement; id?: string; drawn?: (() => number) | null; tip?: string; stays?: boolean; pad?: (x: number, y: number) => boolean }
declare global { interface EventTarget { matches?(selectors: string): boolean } }
