// One whole ride behind the loading screen, played by the game itself: put on the spot, towed, up, each view, a bail, the word, under water, the card, the replay. So whatever is made the first time it is seen (the last part
// of a program is built by phones only when it is first drawn with, buffers, textures, the page's own boxes) is made there, under the bar, and not in the middle of his ride. The code has run once too.
// It knows nothing of the page: S, the stage, is what src/play/main.js hands it.
//   for (const part of rehearsal(S)) ...     each step is a few ms of work or one picture; part: 0 to 1. After each the caller waits for the graphics card, drained() in src/steps.js, and shows how far it is
// brief: the same ride was rehearsed already, with another rider, start or place: what is new then is seen from the start in every view, and under water
// What is rehearsed at a part, for the text over the bar
export const partOf = (p: number) => p <= 0.35 ? 'the start' : p <= 0.42 ? 'getting up' : p <= 0.64 ? 'every view' : p <= 0.86 ? 'the fall' : p <= 0.9 ? 'under water' : p <= 0.93 ? 'the end' : 'the replay';
const H = 1 / 60, TOW = 14, UP = 0.9, SINK = 6; // s of the clock of the ride: a step; the longest until he stands; how long he rides; the longest until it has been under water
// s of the ride that a whole rehearsal takes at the most
export const LONGEST = Math.ceil(TOW + UP + SINK + 1.2);
// What the page hands over
export interface Acts { game: { begun: boolean; state: string; start(): void }; plunge: { readonly under: boolean }; engine: { under: boolean }; views: string[]; spot(): void; step(dt: number, draw?: boolean | 0): void; view(name?: string): void; pause(on: boolean): void; bail(): void; card(): void; film(on: boolean): void; spray(): void; under(): unknown; end(): void; brief?: boolean }
export function* rehearsal({ game, plunge, engine, views, spot, step, view, pause, bail, card, film, spray, under, end, brief = false }: Acts): Generator<number, void> {
  let at = 0; const to = (p: number) => at = Math.max(at, p), run = function* (secs: number, until: () => unknown, every: number | false, a: number, b: number) { let n = 0, t0 = performance.now(); const most = Math.round(secs / H); while (n < most && !until()) { const show = every && n % every === 0; step(H, show); n++; if (show || performance.now() - t0 > 12) { yield to(a + (b - a) * n / most); t0 = performance.now(); } } };
  spot(); step(H, true); yield to(0.03); step(H, true); yield to(0.05); game.start(); step(H, true); yield to(0.08);
  if (brief) { step(H, true); yield to(0.2); let n = 0; for (const name of views) { view(name); step(H, true); yield to(0.2 + 0.6 * ++n / views.length); } view(); if (under()) yield to(0.9); end(); yield to(1); return; }
  yield* run(TOW, () => game.begun || game.state !== 'ride', 90, 0.08, 0.35); let k = 0; yield* run(UP, () => game.state !== 'ride', 14, 0.35, 0.42);
  for (const name of views) { view(name); spray(); step(H, true); yield to(0.42 + 0.2 * ++k / views.length); } view(); if (game.state === 'ride') { pause(true); step(0, true); yield to(0.63); pause(false); step(H, true); yield to(0.64); }
  bail(); step(H, true); yield to(0.66); let wet = false; yield* run(SINK, () => plunge.under && (wet = true), 30, 0.66, 0.8); yield* run(1.2, () => false, 36, 0.8, 0.86);
  if (!wet || !engine.under) { if (under()) yield to(0.9); } card(); step(H, true); yield to(0.93); film(true); step(H, true); yield to(0.95); step(H, true); yield to(0.97); film(false); step(H, true); yield to(0.98); end(); yield to(1);
}
