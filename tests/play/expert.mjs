// The input of a surfboard as the game has it: Expert, one thumb through the real controls, no help. For the tests of the views: they ask what he sees on rides that are ridden, not on rides nobody can have.
//   const I = expert(); g.set({ ..., aid: 'expert' }); I.x = 0.5 (-1 to 1, + to his right; null: no thumb); g.advance(dt, I)
import { Controls } from '../../src/input/controls.js'; const OFF = { on: false, x: 0, y: 0 };
export function expert(asks = 'bite') { const C = new Controls({ scheme: 'one', real: true, assist: 'expert' }), I = { x: null, intent: C.intent, parts: [C], update: (dt, c) => C.step(dt, [I.x === null ? OFF : { on: true, x: I.x, y: 0 }, OFF], { ...c, kind: 'surf', asks }, false) }; return I; }
