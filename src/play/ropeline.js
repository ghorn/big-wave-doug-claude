// Behind the jet ski, with the help of Learn or Helped: the thumb says how far out beside the ski he wants to be, and he goes there and stays there on his edge, against the pull of the rope. Only how he leans: no force. docs/TOW.md
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const ROPE = { out: 0.42, place: 0.18, drift: 0.946, nose: 0.095, lean: 1, quick: 0.215, ease: 2.2 }; // out: rad the rope stands off the way of the ski with a full thumb; place: lean for each tenth of a rad that is missing; drift: against each 0.2 rad/s he swings; nose: against his nose standing off; quick: s in which the place he aims for follows the thumb [T]
// who: { off: rad the rope stands off, + to his right, turns: rad/s, heading: rad off the way of the ski, + to the right }. thumb: -1 to 1, the way of the thumb. Gives the lean to ask for, -1 to 1
export function beside(who, thumb, h, P = ROPE) {
  who.to = (who.to ?? 0) + (P.out * thumb - (who.to ?? 0)) * (1 - Math.exp(-h / P.quick)); // he does not throw himself out there
  return clamp(P.place * 10 * (who.to - who.off) - P.drift * 5 * who.turns - P.nose * 2 * Math.sin(who.heading) , -P.lean, P.lean);
}
// Where he is beside the ski, written into who
export function stands(who, R) {
  const w = R.tow, h = Math.atan2(w.v[2], w.v[0]), c = Math.cos(h), s = Math.sin(h), x = R.Xr[0] - w.at[0], z = R.Xr[2] - w.at[2], a = R.headingNow() - h, l = Math.hypot(x, z) || 1;
  who.off = Math.atan2(c * z - s * x, -(c * x + s * z)); who.heading = Math.atan2(Math.sin(a), Math.cos(a)); who.turns = (c * (R.Vr[2] - w.v[2]) - s * (R.Vr[0] - w.v[0])) / l; return who;
}
// Backwards, for whoever looks on (scope.js): the place he was on his way to, from the lean that was asked for; NaN when it was all he may ask for
export const meantBy = (who, lean, P = ROPE) => Math.abs(lean) >= P.lean ? NaN : (lean + P.drift * 5 * who.turns + P.nose * 2 * Math.sin(who.heading)) / (P.place * 10) + who.off;
// And the thumb itself, for a replay, where nobody holds one: beside() again, backwards, from the lean of this step and the place of the step before, who.to. Within 0.01 of what it was, as the log is rounded. At the limit of the lean only the least that the thumb asked for can be told: it stays as it was, or goes out to that. on: that step was the one just before; without it, and in the first step off the limit, the place is the best there is, and told is false
export function thumbOf(who, lean, h, on, P = ROPE) {
  const k = 1 - Math.exp(-h / P.quick), was = on ? who.to : NaN, to = meantBy(who, lean, P), asked = v => clamp((was + (v - was) / k) / P.out, -1, 1); if (to === to) { who.told = was === was && who.sure; who.thumb = who.told ? asked(to) : on ? who.thumb : clamp(to / P.out, -1, 1); who.to = to; who.sure = true; return who.thumb; }
  const s = Math.sign(lean), least = meantBy(who, s * P.lean * 0.999999, P); if (!on) { who.to = least; who.thumb = clamp(least / P.out, -1, 1); } else { who.thumb = s * Math.max(s * who.thumb, s * asked(least)); who.to = was + (P.out * who.thumb - was) * k; } who.told = who.sure = false; return who.thumb;
}
// Before he is let go he comes off his edge: hard on it, with the rope gone, he would shoot off the wave. So he asks for less in the last `ease` s before the usual moment; full thumb: he still stands 15 to 23 degrees off the way of the ski then. left: s until that moment. Gives a share of the thumb
export const eases = (left, P = ROPE) => clamp(left / P.ease, 0, 1);
