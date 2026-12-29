// The ways the man on a surfboard can be modelled, for Options. A is the usual one. More can be added here: the letter goes to createRide(), the name is what a player reads; it goes to createRide({ rider }) as it is.
export const BODIES = [
  { id: 'A', name: 'Lively', line: 'The usual rider, quick on his feet: sooner into a turn, better on big waves' },
  { id: 'C', name: 'Calm', line: 'Another rider, built anew with weight in his body: steadier on small waves, slower to turn on big ones' }];
export const bodyOf = id => BODIES.some(b => b.id === id) ? id : 'A';
