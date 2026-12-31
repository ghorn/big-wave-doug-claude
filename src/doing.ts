// What is being worked on at this very moment, for the quiet line of the loading screen (src/loading.js): the name of a file, a picture or a program, the clock of a ride that is tried. Only what is true, and nothing is done for its sake:
// telling is keeping a word, or a function that gives one. The loading screen asks once a picture, when one is drawn anyway; with no such screen nobody asks.
export type Doing = string | (() => string);
let what: Doing = '';
export const doing = (now: Doing) => { what = now; };
export const told = () => typeof what === 'function' ? what() : what;
