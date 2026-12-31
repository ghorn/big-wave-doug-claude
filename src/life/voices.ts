// People on the water, heard: a hoot as he comes by, a cheer for something good, an "ohh" when he goes down. No recordings: a buzzing tone, as from the vocal cords, through two resonances of the mouth and one of the nose's edge.
// Pitch as [part of its length, Hz]; mouth: the two resonances at its start and end, from the usual tables for the vowels u, o and a. Lengths and pitches by judgement; to be judged by ear.
export const CALLS: Record<Call, Voice> = {
  hoot: { secs: 0.85, pitch: [[0, 215], [0.28, 270], [0.5, 455], [0.8, 430], [1, 300]], mouth: [[330, 760], [430, 900]], rough: 0.10, loud: 0.75 },
  yeah: { secs: 0.62, pitch: [[0, 290], [0.25, 370], [0.6, 330], [1, 205]], mouth: [[420, 1900], [740, 1250]], rough: 0.16, loud: 1.15 },
  ohh: { secs: 1.05, pitch: [[0, 250], [0.2, 285], [0.6, 225], [1, 160]], mouth: [[560, 980], [420, 800]], rough: 0.13, loud: 1.25 },
};
export type Call = 'hoot' | 'yeah' | 'ohh';
interface Voice { secs: number; pitch: number[][]; mouth: number[][]; rough: number; loud: number }
// late: s from now; level: of the full loudness
export interface Heard { d?: number; side?: number; seed?: number; late?: number; level?: number }
// One call, sung into the given node. d: metres away, side -1 to 1, seed 0 to 1: whose voice. Nothing remains when it is over.
export function call(ctx: BaseAudioContext, into: AudioNode, noise: AudioBuffer, name: Call, { d = 20, side = 0, seed = 0.5, late = 0, level = 1 }: Heard = {}, done = () => {}) {
  const C = CALLS[name], t0 = ctx.currentTime + late, T = C.secs * (0.88 + 0.3 * ((seed * 7.3) % 1)), high = 0.82 + 0.5 * seed, end = t0 + T, gain = (v: number) => { const g = ctx.createGain(); g.gain.value = v; return g; }, band = (f0: number, f1: number, Q: number) => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = Q; b.frequency.setValueAtTime(f0, t0); b.frequency.linearRampToValueAtTime(f1, t0 + T * 0.45); return b; };
  const o = ctx.createOscillator(), n = ctx.createBufferSource(), vib = ctx.createOscillator(), deep = gain(6 * high), breath = gain(C.rough), all = gain(0), far = ctx.createBiquadFilter(), pan: AudioNode & { pan?: AudioParam } = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1), k = 0.9 + 0.22 * ((seed * 3.1) % 1); // k: the size of the head
  o.type = 'sawtooth'; o.frequency.setValueAtTime(C.pitch[0][1] * high, t0); for (const [q, f] of C.pitch.slice(1)) o.frequency.linearRampToValueAtTime(f * high * (0.95 + 0.1 * ((seed * 11.7 + q) % 1)), t0 + q * T); vib.frequency.value = 5.2 + seed; vib.connect(deep); deep.connect(o.frequency); n.buffer = noise; n.loop = true; n.connect(breath);
  C.mouth[0].forEach((f, i) => { const b = band(f * k, C.mouth[1][i] * k, i ? 7 : 5), g = gain(i ? 0.55 : 1); o.connect(b); breath.connect(b); b.connect(g); g.connect(all); }); const edge = band(2700 * k, 2700 * k, 3), eg = gain(0.12); o.connect(edge); edge.connect(eg); eg.connect(all);
  const loud = 0.5 * C.loud * level * Math.min(1, 9 / Math.max(6, d)); all.gain.setValueAtTime(0, t0); all.gain.linearRampToValueAtTime(loud * 0.55, t0 + 0.05); all.gain.linearRampToValueAtTime(loud, t0 + T * 0.5); all.gain.setTargetAtTime(0, t0 + T * 0.72, T * 0.07);
  far.type = 'lowpass'; far.frequency.value = 900 + 5200 * Math.exp(-d / 45); if (pan.pan) pan.pan.value = Math.max(-0.8, Math.min(0.8, side)); all.connect(far); far.connect(pan); pan.connect(into);
  o.onended = () => { done(); pan.disconnect(); all.disconnect(); }; for (const s of [o, vib]) { s.start(t0); s.stop(end); } n.start(t0, (seed * 9) % 3); n.stop(end); return T;
}
// Who calls, and when. people: [{ d, side, seed }], nearest first. Never the same instant, never more than three.
export const chorus = <P extends { seed: number }>(people: P[], name: Call, most = 3) => people.slice(0, most).map((p, i) => ({ ...p, name, late: 0.08 + 0.21 * i + 0.17 * p.seed, level: i ? 0.75 : 1 }));
