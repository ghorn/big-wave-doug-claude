# How a page starts

The first second is many small jobs for the graphics chip: programs to compile, pictures to draw once, and each program's first use, where many drivers do half their work. All of it used to fall into the first frame.

```js
const engine = new WaveEngine(canvas, null, options);                       // starts every program and returns
const [atlas] = await Promise.all([loadAtlas(), warm(engine, tick)]);       // src/boot.js, while the waves load
engine.begin(atlas);
```

- **`warm(engine)`** waits for the programs without stopping the page, draws the repeating pictures in strips, and then uses each program once on a single pixel in the state it is really used in. In this order the browser compiles beside the drawing; the other way round the first picture came 0.7 s later on the build machine. The canvas is hidden until it is done: to show a canvas, a browser first waits for everything sent to the chip, and the page waits with it. This was the longest stop of all.
- **`tick(n, all)`** is told after each program compiled, each picture drawn and each first use, when the chip has done it: the loading screen says "Building the wave, 12 of 38 steps". The building goes on beside the loading of the wave, and the screen tells of one thing at a time: `beside()` in `src/loading.js` keeps what a step says until its turn comes, so the bar jumps to where it really is. The rider's file and the programs of his gear are told in the same way.
- **`new WaveEngine(canvas, atlas, options)`** still works and gives the same pictures, with everything in the first frame.
- **What the first picture does without** waits until five frames have been drawn: the torn lip, the spray and the veil over the crest (where the first picture has them, it makes them itself), the mist Pipeline's crest throws up, the splash, the spit, the splash of a fall, his spray, the word of a fall, what drifts under water, people and craft, the view from below. `inTurn()` in `src/boot.js` takes one group after the other: its programs are started then, not before, and each is used once, one a frame. That mist, the splash of the landing lip and the spit are drawn from then on. So nothing the player does not see yet keeps the first moving picture waiting. Where a program is needed sooner, it is made on the spot. `await engine.turn` in a test or a tool that takes pictures: then all of it is there. `?hold=1` waits for it by itself.
- **The page has work of its own** in the game: the rider's file and program, and what he has to know about his board (`practise()` in `src/ride/index.js`, one to two seconds of sums). It goes on beside `warm()`, in steps, and not after it. The programs of board, rope and leash are started ahead in the same way (`ahead()` in `src/play/body.js`).
- **The land** follows in the same way once the wave moves: `src/ready.js`, see `docs/COAST.md`.
- **A new program** that is in the first picture belongs in `usesOf()` in `src/boot.js`, any other in a group of its own: `inTurn(engine, () => later(engine, [[program, draw, state]]))`, called when the page starts or in the first `frame()`. Forgetting it costs a short stop at its first use, nothing else.

## Measuring it on a phone

Open the lab or the game with `?boot=1` (`index.html?boot=1`, `play.html?boot=1`). After the land is in, one screen shows when the first picture, the movement and the land came, and the longest stops between them. **Copy results** copies that, every job with its time, every stop over 50 ms and the device. **Start again** reloads; the second start uses the files kept on the phone. For a true first visit, use a private window.

The measuring code (`src/startup.js`) is loaded only then.
