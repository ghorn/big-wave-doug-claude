// Who rides. A new rider is one line here (and one in RIDERS of doug.js, which knows where the figure is). They all ride the same: only the figure and the words change.
// name: as shown. about: a word or two under it, may be empty. is: 'he' or 'she', for every text of the game (tell, in words.js).
export const RIDERS = {
  doug: { name: 'Uncle Doug', about: 'The ukulele is waterproof. Allegedly.', is: 'he' },
  laird: { name: 'Old Fat Laird', about: 'First out. Last in. Second breakfast.', is: 'he' },
  ryan: { name: 'Florida Ryan', about: 'Checks the wind before breakfast.', is: 'he' },
  ella: { name: 'Ella', about: 'Says the cold is only shy.', is: 'she' },
  fabriel: { name: 'Fabriel', about: 'One more wave before the duck à l’orange.', is: 'he' },
};
export const FIRST_RIDER = 'doug';
// Puts the chosen figure on the board. Only the chosen one is loaded. Until it is there the old one stays, and one that does not come changes nothing.
//   make(key): the figure, a promise. put(figure): it rides from now on. free(): may he be changed now? Not in the middle of a ride. changed(): show it
export function createCast({ make, put, free = () => true, changed = () => {} }) {
  let turn = 0, next = null; const drop = () => { next?.man.dispose?.(); next = null; };
  const cast = {
    on: '', want: '', failed: '', // on: who rides. want: who was chosen. failed: who did not come, until somebody is chosen again
    async ask(key) {
      const mine = ++turn; drop(); cast.want = key; cast.failed = ''; if (key === cast.on) return changed(); changed();
      try { const man = await make(key); if (mine !== turn) return void man.dispose?.(); next = { key, man }; cast.settle(); }
      catch (e) { if (mine !== turn) return; if (!cast.on && key === FIRST_RIDER) throw e; console.warn('no rider ' + key, e); if (!cast.on) { const first = cast.ask(FIRST_RIDER), mine = turn; await first; if (mine !== turn) return; } cast.want = cast.on; cast.failed = key; changed(); }
    },
    settle() { if (!next || cast.on && !free()) return; const { key, man } = next; next = null; cast.on = key; put(man); changed(); } // called again whenever a ride is over
  };
  return cast;
}
