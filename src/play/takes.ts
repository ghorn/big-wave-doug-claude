// Real recordings, the only ones in the game: gulls and sea lions. Who recorded them, where and under what licence: NOTICE and docs/SOUND.md.
// They are fetched during the ride, at a place where such an animal lives, and never while the sound is off. Without them, or without a network, the game only has no gulls.
import { pull } from '../pull.js';
// file: all takes of one kind, one after the other with 0.3 s of quiet between. cut: [begins, s long]. A browser may put up to some 0.05 s before the first sample: so each take is played with a little of the quiet round it.
// loud: at NEAR metres. carries: the power of the distance with which it fades; less than 1, because it stands alone where nothing else is as high.
export const TAKES: Record<string, { file: string; cut: [at: number, secs: number][]; loud: number; carries: number }> = {
  gull: { file: 'gulls.mp3', cut: [[0.3, 2.55], [3.15, 8.7], [12.15, 2.75], [15.2, 1.8], [17.3, 5.3], [22.9, 7.45]], loud: 0.9, carries: 0.6 },
  lion: { file: 'sealions.mp3', cut: [[0.3, 3.45], [4.05, 2.05], [6.4, 0.9], [7.6, 3.0], [10.9, 1.6]], loud: 0.6, carries: 0.5 },
};
export const NEAR = 15, SPARE = 0.08, AGAIN = 60e3; const got: Record<string, Got> = {};
// The recording of a kind: its samples once they are here, tries: how often it was asked for, at: when last
interface Got { b: AudioBuffer | null; busy: boolean; tries: number; at: number; done?: Promise<void> }
// Its samples if they are here, else null, and then they are on their way. A line that broke is tried again after a minute, twice.
export function take(kind: string, { load = pull, Offline = globalThis.OfflineAudioContext, now = () => Date.now() } = {}) {
  const T = TAKES[kind], g = got[kind] ||= { b: null, busy: false, tries: 0, at: -Infinity }; if (!T || g.b || g.busy || g.tries >= 3 || !Offline || now() - g.at < AGAIN) return g.b; g.busy = true; g.tries++; g.at = now();
  g.done = (async () => { const bytes = await load(new URL(`../../data/${T.file}`, import.meta.url)); let c; try { c = new Offline(1, 1, 24000); } catch { c = new Offline(1, 1, 44100); } /* half the memory, where that is allowed; nothing in them lies above 9 kHz */ g.b = await new Promise((ok, no) => { const p = c.decodeAudioData(bytes, ok, no); p?.then?.(ok, no); }); })().catch(e => { console.info(`no ${T.file}:`, e?.message); }).finally(() => { g.busy = false; });
  return null;
}
export const settled = (kind: string) => got[kind]?.done; // for the tests
// How loud and how dull it arrives from d metres
export const arrives = (kind: string, d: number) => { const T = TAKES[kind], m = Math.max(NEAR, d); return { gain: T.loud * (NEAR / m) ** T.carries, hz: 1800 + 9000 * Math.exp(-m / 70) }; };
