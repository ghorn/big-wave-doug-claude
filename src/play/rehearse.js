// One whole ride behind the loading screen, played by the game itself: put on the spot, towed, up, each view, a bail, the word, under water, the card, the replay. So whatever is made the first time it is seen (the last part
// of a program is built by phones only when it is first drawn with, buffers, textures, the page's own boxes) is made there, under the bar, and not in the middle of his ride. The code has run once too.
// It knows nothing of the page: S, the stage, is what src/play/main.js hands it.
//   for (const part of rehearsal(S)) ...     each step is a few ms of work or one picture; part: 0 to 1. After each the caller waits for the graphics card, drained() in src/steps.js, and shows how far it is
// brief: the same ride was rehearsed already, with another rider, start or place: what is new then is seen from the start in every view, and under water
// What is rehearsed at a part, for the text over the bar
export const partOf = p => p <= 0.35 ? 'Start' : p <= 0.42 ? 'Stand up' : p <= 0.64 ? 'Cameras' : p <= 0.86 ? 'Fall' : p <= 0.9 ? 'Underwater' : p <= 0.93 ? 'Finish' : 'Replay';
const H = 1 / 60, TOW = 14, UP = 0.9, SINK = 6; // s of the clock of the ride: a step; the longest until he stands; how long he rides; the longest until it has been under water
// s of the ride that a whole rehearsal takes at the most
export const LONGEST = Math.ceil(TOW + UP + SINK + 1.2);
export function* rehearsal({ game, plunge, engine, views, spot, step, view, pause, bail, card, film, spray, under, end, brief = false }) {
  let at = 0; const to = p => at = Math.max(at, p), run = function* (secs, until, every, a, b) { let n = 0, t0 = performance.now(); const most = Math.round(secs / H); while (n < most && !until()) { const show = every && n % every === 0; step(H, show); n++; if (show || performance.now() - t0 > 12) { yield to(a + (b - a) * n / most); t0 = performance.now(); } } };
  spot(); step(H, true); yield to(0.03); step(H, true); yield to(0.05); game.start(); step(H, true); yield to(0.08);
  if (brief) { step(H, true); yield to(0.2); let n = 0; for (const name of views) { view(name); step(H, true); yield to(0.2 + 0.6 * ++n / views.length); } view(); if (under()) yield to(0.9); end(); yield to(1); return; }
  yield* run(TOW, () => game.begun || game.state !== 'ride', 90, 0.08, 0.35); let k = 0; yield* run(UP, () => game.state !== 'ride', 14, 0.35, 0.42);
  for (const name of views) { view(name); spray(); step(H, true); yield to(0.42 + 0.2 * ++k / views.length); } view(); if (game.state === 'ride') { pause(true); step(0, true); yield to(0.63); pause(false); step(H, true); yield to(0.64); }
  bail(); step(H, true); yield to(0.66); let wet = false; yield* run(SINK, () => plunge.under && (wet = true), 30, 0.66, 0.8); yield* run(1.2, () => false, 36, 0.8, 0.86);
  if (!wet || !engine.under) { if (under()) yield to(0.9); } card(); step(H, true); yield to(0.93); film(true); step(H, true); yield to(0.95); step(H, true); yield to(0.97); film(false); step(H, true); yield to(0.98); end(); yield to(1);
}

// Between batches without a draw, yield one task. Chaining short timers
// can make the browser wait several extra milliseconds on every batch.
// The caller awaits each turn before requesting another. A late message
// must never complete a later turn after the timer has taken over.
export function rehearsalBreaks(timer) {
  let channel;
  try { channel = new MessageChannel(); } catch { /* timers still work */ }
  const close = () => {
    if (!channel) return;
    channel.port1.onmessage = null;
    channel.port1.close();
    channel.port2.close();
    channel = undefined;
  };
  const next = () => {
    const ports = channel;
    if (!ports) return timer();
    return new Promise(resolve => {
      const late = setTimeout(() => { close(); resolve(undefined); }, 80);
      ports.port1.onmessage = () => {
        clearTimeout(late);
        resolve(undefined);
      };
      try { ports.port2.postMessage(null); }
      catch { clearTimeout(late); close(); resolve(timer()); }
    });
  };
  return { next, close };
}
