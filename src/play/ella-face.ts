// The measures of the new Ella's face. Her head itself is modelled (tools/models/ella-head.mjs) and fitted to these lines; her paint and her muscles are worked out from them.
import { faceFrom } from './face.js'; import { h } from './person.js';
export const EYE = [0.0595, 0.0125, 0.0310]; // from the middle of the head; a little further back than the others' eyes, for her face stands out in front of them as a real one does
export const EYES = h(EYE[0], EYE[1], EYE[2]);
export const FACE = faceFrom({ eye: { R: 0.0158, half: 0.0145, up: 0.0062, down: 0.0055, tilt: 0.08, crease: 0.0036 }, base: 0.0056, wing: 0.0160, mouth: { y: -0.0464, half: 0.0222, upper: 0.0118, lower: 0.0112, bow: 0.0016 }, brow: { in: 0.0310, peak: 0.0360, out: 0.0310, thick: 0.0046 } });
export const CAVE = 17; // the inside of her mouth, as a stuff of its own
