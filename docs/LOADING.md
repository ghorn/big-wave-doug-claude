# Waits

Every wait shows a bar and a line of text: what is being done, and how far. `src/loading.js` draws both, `src/loading.css` says how they look, `src/pull.js` fetches files and counts their bytes.

## Rules

- The bar moves only when something has really happened: bytes or files that came, steps that are over. No clock moves it. It never goes back, and it is full only when all is over.
- The light that runs over the done part says that the page is alive, not how far it is. It can go on while the page is held up. With reduced motion it is off.
- What is over within 0.3 s is not shown. What is shown stays for 0.6 s.
- A failure says what did not come and offers Try again. It also tries again by itself when the line is back. After 8 s without a byte the page says so and offers the same.
- Strips are not shown over a ride.

## Use

- First screen: `#loading` in the page. `data-steps="code:15 wave:60 ..."` names the steps and their share of the bar, `data-page` the page, for the number of its files. In code: `start.begin(step, text)`, `start.trying(step, what, work)`, `start.finish()`.
- Later: `const w = wait('Fetching the land')`, then `w.trying(...)` or `w.at(step, part, text)`, and `w.finish()`. `during(text, promise)` for a single step.
- Work that holds the page up: `held(kind, [[text, function], ...])`. It is announced first if the same kind of work was slow on this device the last time.
- `src/sizes.js` holds the sizes and numbers counted against. `tools/pages.mjs` writes it; run it after every change of a file.

## The waits

Seconds on a line of 1.6 Mbit/s with 150 ms delay and a processor slowed four times, drawn in software. There the building steps take longer than on a phone with a graphics chip, and they vary with what else the machine does.

| Wait | Seconds | Shown |
|---|---|---|
| Game: its code, 115 files | 5.5 | Files |
| Game: the wave | 9.9 | kB |
| Game: unpacking the wave | 0.5 | Text; one step |
| Game: building the wave | 13.9 | Text; one step |
| Game: the rider | 0.9 | kB, then dressing |
| Game: the board | 8.0 | Text; one step |
| Wave Lab: code, wave, unpacking, building | 3.2, 7.9, 0.5, 4.6 | The same |
| Sea bed, then land, after the first picture | 1.0, 1.6 | Strip, kB |
| Going to a place | 7.0 | Strip: two steps, then the land in kB |
| Another rider | 2.1 | Strip, kB |
| A rider whose file does not come: made in the page | varies | Strip, 21 steps |
| Another vehicle: its board | 6.3 | Strip, two steps |
| Finding a wave | varies | Strip: waves looked at, starts tried. A share of the most it can take, so it may be over early |
| Opening a new version | under 0.3 here | Strip, if it takes longer |
| An old installed version that does not know the page | not timed | Files |
| Sound | the page is not held up | Nothing |

Not shown yet: which program of the water is being built, a change of graphics quality, and programs built when something is first seen, as under water after a fall.

## Tests

`node --test tests/loading.test.mjs`, and `node tests/browser/loading.mjs` with a slow, a broken and a stalled line. `--only name,name` runs a part, `--shots folder` keeps pictures.
