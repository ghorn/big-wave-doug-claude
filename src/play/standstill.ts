// In the pause nothing moves, so nothing has to be drawn: the browser keeps the last picture. After every change of what is looked at, after every touch (a menu, the camera, an option) and while something is being got ready, MORE pictures follow, for some of what is seen is worked out a little in each picture and only then at rest. After that one every NET seconds, for what comes late and tells nobody.
export const MORE = 30, NET = 2; // pictures (the pause has 15 a second), s
export class Standstill {
  key: string; at: number; left: number;
  constructor() { this.key = ''; this.at = -Infinity; this.left = 0; }
  touch(): void { this.left = MORE; }
  // s: the time; key: all that is seen, as a text; busy: something is being got ready
  due(s: number, key: string, busy: boolean): boolean { if (key !== this.key || busy) this.left = MORE; else if (!this.left && s - this.at < NET) return false; if (this.left) this.left--; this.key = key; this.at = s; return true; }
}
// Where the camera stands and how big the picture is. The numbers of a camera at rest are the same to the last digit.
export const seenFrom = (t: number, cam: { eye: ArrayLike<number> & Iterable<number>; target: ArrayLike<number> & Iterable<number>; fov: number; roll?: number }, W: number, H: number): string => [t, ...cam.eye, ...cam.target, cam.fov, cam.roll || 0, W, H].join();
