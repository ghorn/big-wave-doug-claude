# Waits

Every wait shows a bar and a line of text: what is being done, and how far. `src/loading.js` draws both, `src/loading.css` says how they look, `src/pull.js` fetches files and counts their bytes.

## Rules

- The bar moves only when something has really happened: bytes or files that came, steps that are over. No clock moves it. It never goes back, and it is full only when all is over.
- The light that runs over the done part says that the page is alive, not how far it is. It can go on while the page is held up. With reduced motion it is off.
- What is over within 0.3 s is not shown. What is shown stays for 0.6 s.
- A failure says what did not come and offers Try again. It also tries again by itself when the line is back. After 8 s without a byte the page says so and offers the same.
- Strips are not shown over a ride.

## Use

- First screen: `#loading` in the page. `data-steps="code:15 wave:60 ..."` names the steps and their share of the bar, `data-page` the page, for the number of its files. In code: `start.begin(step, text)`, `start.trying(step, what, work)`, `start.finish()`. `start.beside()` for a step that goes on while an earlier one still has the word.
- Later: `const w = wait('Fetching the land')`, then `w.trying(...)` or `w.at(step, part, text)`, and `w.finish()`. `during(text, promise)` for a single step.
- Work that can be done in pieces: `pieces(wait, step, piece, at)`. Better than the next one wherever it is possible.
- Work that holds the page up: `held(kind, [[text, function], ...])`. It is announced first if the same kind of work was slow on this device the last time.
- `src/sizes.js` holds the sizes and numbers counted against. `tools/pages.mjs` writes it; run it after every change of a file.

## The waits

Seconds on a line of 1.6 Mbit/s with 150 ms delay and a processor slowed four times, drawn in software. There the building steps take longer than on a phone with a graphics chip, and they vary with what else the machine does.

| Wait | Seconds | Shown |
|---|---|---|
| Game: its code, 130 files | 5.7 | Files |
| Game: the wave | 9.9 | kB |
| Game: unpacking the wave | 0.2 | Text; one step |
| Game: building the wave | 2.2 | n of m steps: programs, pictures, first uses. It goes on beside the fetching of the wave, so less of it is left to see |
| Game: the rider | 1.9 | kB, then dressing |
| Game: the board, then his training on it | 0.2, 5.0 | n of m programs where the browser can tell, then text |
| Wave Lab: code, wave, unpacking, building | 3.6, 7.8, 0.6, 2.4 | The same |
| Sea bed, then land, after the first picture | 1.0, 1.6 | Strip, kB |
| Going to a place | 3.7 | Strip: two steps, then the land in kB |
| The sky, the wave size or the wind changed in the setup | not timed | Strip, two steps, if the last change took over 0.3 s |
| Pictures in the setup | the page is not held up | Nothing: a card without its picture is plain and works |
| Another rider | 2.0 | Strip, kB |
| A rider whose file does not come: made in the page | varies | Strip, 18 to 24 steps |
| Another vehicle: its board, then his training if it is new to him | not timed | Strip: the board, then the speeds he has learned, 12 or 20 |
| Graphics never drawn with before | 3 to 4 without slowing the processor | Strip, two steps, if building the wave or the last change took over 0.3 s |
| Finding a wave | varies | Strip: waves looked at, starts tried. A share of the most it can take, so it may be over early |
| Opening a new version | under 0.3 here | Strip, if it takes longer |
| An old installed version that does not know the page | not timed | Files |
| Sound | the page is not held up | Nothing |

Measured before the start was cut into steps (`docs/START.md`); not measured again since.


## Tests

`node --test tests/loading.test.mjs`, and `node tests/browser/loading.mjs` with a slow, a broken and a stalled line. `--only name,name` runs a part, `--shots folder` keeps pictures.

## The rehearsal

A loading screen may miss the frame rate, nothing else may. A phone builds the last part of a program only when something is first drawn with it, and textures, buffers and the boxes of the page cost time the first time too. So before the bar goes, the game plays one ride behind it (`src/play/rehearse.js`): on the spot, towed, up, each view, a bail, the word, under water, the card, the replay. It is the real game with small pictures (0.3 of the size), and after each the page waits for the graphics card without holding the bar up. Nothing of it is kept: no best, no hint, no setting. The wave it was tried on is the first one he gets.

The order at the start is: board and rider, sea bed, land, what `engine.turn` has in hand (spray, people, splash, sea bed from below; counted), the first wave, the rehearsal, the first picture in full size.

Another rider, board, start, place or graphics is rehearsed when Play is pressed, on the same screen, once each.
With a board that was rehearsed already (another rider, start or place only) that is a short one: the start in every view, and under water.

What the script does during a ride is cut up as well: the search for the next wave tries a start in steps (`resetting()` in `src/ride/index.js`), the camera tries one place a frame when water hides him after a fall, and the picture to send is fetched from the graphics card only when it is done (`src/play/share.js`).

`node tests/browser/hitches.mjs surf 1 table` lists all that is made or drawn for the first time after Play; it fails if that is a program. Surfing on JOINED-18, software drawing, 100 x 150 pixels, every picture waited for:

| | before | with the rehearsal |
|---|---|---|
| programs made or first drawn after Play | 26 | 0 |
| longest frame, Play to ready | 2078 ms | 257 ms |
| longest frame up to the first fall | 1585 ms | 361 ms |
| usual frame | 180 to 270 ms | 180 to 270 ms |
| start, until Play answers | 19 s | 37 s |
