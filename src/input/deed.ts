// The one big button: it names his next deed, and a tap does it. Bailing has a button of its own, always in the same place: one tap, at once. For the round button, Space, Enter, a pad's first button and a tap that stays, all alike.
// What he can do now is the ride's word (ride.deed: one of DEEDS, or null while he is in the middle of one), so the button never offers what the ride refuses. A ride that does not know deeds is asked by its mode and has intent.action, held, as before.
export const DEEDS: (Deed | null)[] = [null, 'letGo', 'stand', 'lie', 'flag', 'grab', 'climb', 'bail', 'sit']; // in the log of a ride a deed is its place here
export type Deed = 'letGo' | 'stand' | 'lie' | 'flag' | 'grab' | 'climb' | 'bail' | 'sit';
// deed: what he can do now; bail: whether he can; knows: whether the ride itself said so; early: a press now does nothing yet; says: other words for the same deed
export interface Can { deed: Deed | null; bail: boolean; knows: boolean; early?: boolean; says?: string }
export interface Pressed { deed: Deed | null; action: number }
type Asked = { deed?: Deed | null; bails?: boolean; flagged?: unknown; gear?: { lies?: unknown } | null } | null | undefined;
export const NAMES: Partial<Record<Deed, string>> = { letGo: 'Let go', stand: 'Stand up', lie: 'Lie down', flag: 'Flag wing', grab: 'Grab wing', climb: 'Get on', sit: 'Sit down' };
export const LATE = 0.6, WISH = 0.5, EARLY = { says: 1, twice: 0.4 }; // s. For so long after he let go or stood up by himself a press was still meant for that, and does nothing else; so long a tap on Bail is remembered while he cannot (halfway to his feet). EARLY: a press while can.early does nothing; for `says` s the button says so, and for `twice` s the second tap of a quick pair does nothing either
const SOON = new Set<unknown>(['letGo', 'stand', 'climb']), BY: Partial<Record<string, Deed>> = { tow: 'letGo', prone: 'stand', kneel: 'stand', swim: 'climb' }, UP = new Set(['stand', 'air']); export const early = (deed: Deed | null | undefined) => SOON.has(deed); // done at the touch
// ride: anything with .deed; mode: what his pose is called. He can bail from the board and from the rope, but not swimming, and not if ride.bails is false: who surfs with his body has nothing to leave.
export const can = (ride: Asked, mode: string): Can => { const knows = ride?.deed !== undefined; return { deed: knows ? ride!.deed! : BY[mode] ?? null, bail: knows && ride.bails !== false && (UP.has(mode) || mode === 'tow' || mode === 'prone' || mode === 'kneel' || mode === 'sit'), knows }; };
export const lies = (ride: Asked) => ride?.gear?.lies || null, flagged = (ride: Asked) => !!ride?.flagged; // who never stands; whose wing hangs behind him
export interface Press { can: Can; held: boolean; t: number; first: Deed | null; soon: boolean; mine?: Deed | null; late?: number; gone?: number; spent: boolean; asked?: boolean; wish?: number; out?: Pressed }
export class Press {
  constructor() { this.can = { deed: null, bail: false, knows: false }; this.clear(); }
  get no() { return this.gone! > 0; } // he pressed too early, a moment ago
  clear() { /* late stays: it is his, not the press's */ this.held = false; this.t = 0; this.first = null; this.soon = false; this.spent = false; }
  // held: any of the buttons; tapped: the tap that stays, which a thumb on a pad can do without meaning it, and so only does the deeds that wait for a moment. dropped: the touch was taken away, which is no release. Gives { deed, action }
  step(dt: number, held: boolean, tapped = false, dropped = false, bail = false): Pressed {
    const c = this.can, o = this.out ||= { deed: null, action: 0 }; o.deed = null; o.action = 0; if (!SOON.has(c.deed)) this.mine = null; this.late = !SOON.has(c.deed) ? Math.max(0, (this.late || 0) - dt) : this.mine === c.deed ? 0 : LATE; /* what he did himself needs no such wait */ const on = held || tapped && (this.held || SOON.has(c.deed) || !c.knows);
    if (dropped) { this.clear(); return o; }
    if (bail && !this.asked) this.wish = WISH; this.asked = bail; if (this.wish! > 0) { if (c.bail) { this.wish = 0; o.deed = 'bail'; this.held = on; this.spent = true; return o; } this.wish! -= dt; } // B, or the button of its own
    this.gone = Math.max(0, (this.gone || 0) - dt); if (on && !this.held && (c.early || c.deed === 'letGo' && this.gone! > EARLY.says - EARLY.twice)) { this.clear(); this.held = this.spent = true; if (c.early) this.gone = EARLY.says; }
    else if (on && !this.held) { this.clear(); this.held = true; this.first = c.deed; this.soon = SOON.has(c.deed); if (this.soon) { o.deed = this.mine = c.deed; this.spent = true; this.late = 0; } else if (this.late > 0) this.spent = true; } // letting go and standing up have their moment: they are done at the touch
    else if (on) this.t += dt;
    else if (this.held) { if (!this.spent && this.first && this.first === c.deed) o.deed = this.first; this.clear(); } // the others at the release; what no longer fits is left
    o.action = on && (!c.knows || this.soon) ? 1 : 0; return o;
  }
}
