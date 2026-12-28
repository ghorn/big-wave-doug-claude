// The one big button: it names his next deed, a tap does it, and holding it long enough makes him bail. For the round button, Space, Enter, a pad's first button and a tap that stays, all alike.
// What he can do now is the ride's word (ride.deed: one of DEEDS, or null while he is in the middle of one), so the button never offers what the ride refuses. A ride that does not know deeds is asked by its mode and has intent.action, held, as before.
export const DEEDS = [null, 'letGo', 'stand', 'lie', 'flag', 'grab', 'climb', 'bail']; // in the log of a ride a deed is its place here
export const NAMES = { letGo: 'Let go', stand: 'Stand up', lie: 'Lie down', flag: 'Flag wing', grab: 'Grab wing', climb: 'Get on' };
export const HOLD = 0.7, SHOW = 0.15, LATE = 0.6; // LATE: for so long after he let go or stood up by himself a press was still meant for that, and is no bail. The rest: s: how long until he bails, and when the ring begins to show, so that a tap shows none
const SOON = new Set(['letGo', 'stand', 'climb']), BY = { tow: 'letGo', prone: 'stand', kneel: 'stand', swim: 'climb' }, UP = new Set(['stand', 'air']); export const early = deed => SOON.has(deed); // done at the touch, so that holding it cannot mean a bail: then a small button of its own offers that
// ride: anything with .deed; mode: what his pose is called. He can bail from the board and from the rope, but not swimming, and not if ride.bails is false: who surfs with his body has nothing to leave.
export const can = (ride, mode) => { const knows = ride?.deed !== undefined; return { deed: knows ? ride.deed : BY[mode] ?? null, bail: knows && ride.bails !== false && (UP.has(mode) || mode === 'tow' || mode === 'prone' || mode === 'kneel'), knows }; };
export const lies = ride => ride?.gear?.lies || null, flagged = ride => !!ride?.flagged; // who never stands; whose wing hangs behind him
export class Press {
  constructor() { this.can = { deed: null, bail: false, knows: false }; this.clear(); }
  clear() { /* late stays: it is his, not the press's */ this.held = false; this.t = 0; this.first = null; this.soon = false; this.spent = false; }
  // held: any of the buttons; tapped: the tap that stays, which a thumb on a pad can do without meaning it, and so only does the deeds that wait for a moment. dropped: the touch was taken away, which is no release. Gives { deed, action, ring }
  step(dt, held, tapped = false, dropped = false, bail = false) {
    const c = this.can, o = this.out ||= { deed: null, action: 0, ring: 0 }; o.deed = null; o.action = 0; o.ring = 0; if (!SOON.has(c.deed)) this.mine = null; this.late = !SOON.has(c.deed) ? Math.max(0, (this.late || 0) - dt) : this.mine === c.deed ? 0 : LATE; /* what he did himself needs no such wait */ const on = held || tapped && (this.held || SOON.has(c.deed) || !c.knows);
    if (dropped) { this.clear(); this.b = 0; return o; }
    if (bail && c.bail) { this.b = (this.b || 0) + dt; o.ring = this.b < HOLD ? Math.max(0, (this.b - SHOW) / (HOLD - SHOW)) : 0; if (this.b >= HOLD && this.b - dt < HOLD) o.deed = 'bail'; this.held = on; this.spent = true; return o; } this.b = 0; // B, or the small button
    if (on && !this.held) { this.clear(); this.held = true; this.first = c.deed; this.soon = SOON.has(c.deed); if (this.soon) { o.deed = this.mine = c.deed; this.spent = true; this.late = 0; } else if (this.late > 0) this.spent = true; } // letting go and standing up have their moment: they are done at the touch, and that press never becomes a bail, however long he holds it
    else if (on) { this.t += dt; if (!this.spent && c.bail) { o.ring = Math.max(0, Math.min(1, (this.t - SHOW) / (HOLD - SHOW))); if (this.t >= HOLD) { o.deed = 'bail'; this.spent = true; o.ring = 0; } } }
    else if (this.held) { if (!this.spent && this.first && this.first === c.deed) o.deed = this.first; this.clear(); } // the others at the release; what no longer fits is left
    o.action = on && (!c.knows || this.soon) ? 1 : 0; return o;
  }
}
