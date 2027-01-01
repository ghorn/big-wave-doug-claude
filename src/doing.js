let what = '';
export const doing = now => { what = now; };
export const told = () => typeof what === 'function' ? what() : what;

// Simulated seconds, independent of wall time. Only the full graphics
// pass has an upper bound. A start check or a brief pass can stop at once.
export const simClock = (seconds, wave, limit) =>
  `Simulating ${seconds.toFixed(2)}${limit === undefined ? '' : `/${limit}`}s${typeof wave === 'number' ? ` · wave ${wave}` : ''}`;
