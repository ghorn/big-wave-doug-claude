// The ways the man on a surfboard can be modelled, for Options. A is the usual one. More can be added here: the letter goes to createRide({ rider }) as it is.
export const BODIES = [
  { id: 'A', name: 'A', line: 'the rider so far, now leaning into his turns' },
  { id: 'C', name: 'C', line: 'built anew, on trial. Calmer and truer to his line on small waves, but digs the nose in on big ones' }];
export const bodyOf = id => BODIES.some(b => b.id === id) ? id : 'A';
