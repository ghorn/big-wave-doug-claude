let what = '';
export const doing = now => { what = now; };
export const told = () => typeof what === 'function' ? what() : what;
