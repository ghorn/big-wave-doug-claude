// Who rides. A new rider is one line here (and one in RIDERS of doug.js, which knows where the figure is). They all ride the same: only the figure and the words change.
// name: as shown. about: a word or two under it, may be empty. is: 'he' or 'she', for every text of the game (tell, in words.js). craft: only for who lies on something of their own for the whole ride, a key of CRAFTS (words.js), and rides nothing else. hidden: not in the list yet; ?rider=name still shows them. gentle: spoken to kindly after a fall. near: for who is small and lies: the view from in front stands at this share of the way from them. kinds: only for who brings gear of their own, the keys of it in VEHICLES (words.js), where `only: true` keeps it from everybody else.
export const RIDERS: Record<string, Rider> = {
  doug: { name: 'Uncle Doug', about: 'The ukulele is waterproof. Allegedly.', is: 'he' },
  laird: { name: 'Old Fat Laird', about: 'First out. Last in. Second breakfast.', is: 'he' },
  ryan: { name: 'Florida Ryan', about: 'Checks the wind before breakfast.', is: 'he' },
  ella: { name: 'Ella', about: 'Says the cold is only shy.', is: 'she' },
  fabriel: { name: 'Fabriel', about: 'One more wave before the duck à l’orange.', is: 'he' },
  thomas: { name: 'Thomas Van Worstenbroodje', about: 'Quit cigarettes. This is not a cigarette.', is: 'he' },
  savannah: { name: 'Savannah', about: 'Never spills. Never hurries.', is: 'she', craft: 'lounger' }, // in the list as soon as the ride knows her lounger
  brent: { name: 'Brent', about: 'Forgot the board. Again.', is: 'he', craft: 'body' },
  eleanor: { name: 'Eleanor', about: 'Five years old. Fears nothing.', is: 'she', craft: 'boogie', gentle: true, near: 0.6 },
};
export interface Rider { name: string; about: string; is: string; craft?: string; gentle?: boolean; hidden?: boolean; kinds?: string[]; near?: number }
// Who is offered: gear is the ride's own list for the surfboard's kind (GEAR.surf), so nobody is shown whose craft it does not know yet.
export const offered = (gear: string[], all = RIDERS) => Object.keys(all).filter(k => !all[k].hidden && (!all[k].craft || gear.includes(all[k].craft)));
export const FIRST_RIDER = 'doug';
// Puts the chosen figure on the board. Only the chosen one is loaded. Until it is there the old one stays, and one that does not come changes nothing.
//   make(key): the figure, a promise. put(figure): it rides from now on. free(): may he be changed now? Not in the middle of a ride. changed(): show it
export function createCast<M extends { dispose?(): void }>({ make, put, free = () => true, changed = () => {} }: { make(key: string): Promise<M>; put(figure: M): void; free?(): boolean; changed?(): void }) {
  let turn = 0, next: { key: string; man: M } | null = null; const drop = () => { next?.man.dispose?.(); next = null; };
  const cast = {
    on: '', want: '', failed: '', // on: who rides. want: who was chosen. failed: who did not come, until somebody is chosen again
    async ask(key: string): Promise<void> {
      const mine = ++turn; drop(); cast.want = key; cast.failed = ''; if (key === cast.on) return changed(); changed();
      try { const man = await make(key); if (mine !== turn) return void man.dispose?.(); next = { key, man }; cast.settle(); }
      catch (e) { if (mine !== turn) return; if (!cast.on && key === FIRST_RIDER) throw e; console.warn('no rider ' + key, e); if (!cast.on) { const first = cast.ask(FIRST_RIDER), mine = turn; await first; if (mine !== turn) return; } cast.want = cast.on; cast.failed = key; changed(); }
    },
    settle() { if (!next || cast.on && !free()) return; const { key, man } = next; next = null; cast.on = key; put(man); changed(); } // called again whenever a ride is over
  };
  return cast;
}
