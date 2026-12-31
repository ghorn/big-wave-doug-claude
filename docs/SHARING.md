# What the ride and the other craft have in common, and what they do twice

`play.html` with `src/play/main.ts` (458 long lines) beside `craft.html` with `src/craft/page.ts` (47). Read on 31 December. "Now" is the state of the code; "Do" is a proposal, nothing of it is begun unless it says so. Size: S an hour or two, M half a day, L a day or more. Risk is the risk for the ride, which works.

The craft page has a loop of its own on purpose: nothing of the surfing waits for it or can be broken by it. That is worth keeping. What should not differ is what the player touches and what he has chosen. So: share the parts, not the page.

## Already one and the same

Water, coast, sea bed, wind, places and settings of the sea; the riders and their clothes; the pads and the thumbs; the round button (`deed`); effects; the sound itself; the graphics settings and their kept choice; the loading screen; the words for each rider; the sentences for falls. With this branch also: the column of round buttons, the list of views with its pictures, the free view under the fingers, slow motion with its kept choice, the slow time while a list is open and the way back (`src/play/slowmenu.ts`, `viewlist.ts`, `slowmo.ts`, `picker.ts`, `picker.css`).

## Different for no good reason

| What | Ride | Craft | Do | Size | Risk |
|---|---|---|---|---|---|
| **Graphics memory taken away** (iPhone, after a while in another app) | loads itself again | stays black until he reloads by hand | share: lift the 3 lines out of `main.ts` into a module. **A fault, first of all** | S | small |
| **Going to another app** | pauses | goes on by itself when he is back, without a thumb | the craft page does the same | S | none |
| **Unit of speed** | km/h, mph or knots as chosen (`meters.ts`) | always km/h, also in the sum after the outing | read the kept choice, use `meters.ts` | S | none |
| **Kept choices** | one record, `wave-lab:play` | slow motion comes from the record with this branch (`kept.ts`); its own keys `craft.atwork`, `craft.view`, `craft.thumbs.*` | read the other common choices through `kept.ts` as well; what only a craft has may keep its own key | S | small |
| **Size of the pads** | slider in the settings | always the usual size | read the same choice | S | none |
| **Sound on and off** | in the settings | keeps to the choice but has no switch | comes with the Settings line of the Pause sheet | – | – |
| **Pause** | the sheet of `pausesheet.ts`: Resume at the thumb, a column of lines, fed by `main.ts` | the same sheet, fed by `page.ts`: Start again, Controls at work, what the hands do, who and where, Quit | done; Settings comes in with the sheet that worker 24 builds for the craft | – | – |
| **Keyboard** | P or Esc, V, T, Enter, R, L, Backspace | V, T, R, P, Esc; Space or Enter afterwards | the same keys for the same things | S | none |
| **Speed box** | glass box, instruments to choose | bare figures, a line of gauges per craft | give the box the same look (style only); keep the craft's own gauges | S | small |

## Different, and there is a reason, but it could be nearer

| What | Now | Do | Size | Risk |
|---|---|---|---|---|
| **Menu** | below Pause and after the ride. | the same two places. It leaves the page, so nothing can be opened over the water | – | done | – |
| **After the ride** | shared: the ring with its buttons, map and numbers is `after.ts` and `ring.ts`. `src/craft/page.ts` says how the outing ended, how fast, how far and how long, and one number of the craft's own (`own` in `crafts.ts`, counted in `run.ts`) | the big map, the best of before (`score.ts`) and the X-ray are still only the ride's. Without a big map the button Map shows the small one in place | done | – |
| **Watching it again** | shared: the bar with back and forth, the speeds and the views is `replaybar.ts`, the poses are kept by `replay.ts`, and `src/craft/tape.ts` keeps a craft's with it. The page says which views there are. From the card and from Pause (Replay) | – | done | – |
| **Film and sharing** | shared: the sheet is `sendsheet.ts`, the making of the film `filming.ts`, which both pages hand a stage that draws one picture after the other. What the player saw and heard is written down by the ride's own parts, put together for a craft in `src/craft/seen.ts`. The code and the film hold the outing, and `tools/ride.mjs` rides it again (`src/craft/outing.ts`). From the card and from Pause (Share) | "Controls at work" as a choice of the film stays with the ride: a craft has the forces it shows on the water, and they are in the film when they were on | done | – |
| **Hints** | `hints.ts` watches what the thumbs do and shows a line until it is done. Craft: a line when he first sits, stands or sails, gone after some seconds | share the box and its place; leave who decides what is said, the lessons are about surfing | S | small |
| **Controls at work (3D)** | two drawings of one idea: `atwork.ts`, `scopescene.ts` for the board, `helpmarks.ts` for the craft. | one legend and one set of colours for both now; one kept choice (off, 3D only, all). Not one module: the numbers behind them have nothing in common. Worker 28 is at it | S | small |
| **Graphics settings** | same choices, but the craft page has no page to change them | open the same settings sheet from the common Pause sheet, tab "Picture & sound" only | M | medium: the sheet is filled by `main.ts` |
| **A start that hangs** | `play.html` has a watchman that notices a stalled loading and offers a way on | move that script out of the page into a file both load. It must not depend on the files whose loading it watches, so it stays a plain script | S | medium: it guards the start itself |

## Leave as it is

- **The loop and the clock.** 47 lines against 458. The ride's loop knows of waves, falls, replay, lessons, films, rehearsal. A common one would be the ride's with twelve switches.
- **The physics of craft and boards, and their logs.** Both have a fixed step of their own and a log of the thumbs; what is in a row differs.
- **The cameras.** The ride's look for the breaking wave and the open face; a boat has neither. Both give `{ name, views, eye, target, fov }`, and that is enough to share the buttons.
- **Starting on open water.** The ride waits for a boat, a rope or a swell (`afloat.ts`); a craft lies there and goes. The same sea and the same kept wind already.
- **Laws of steering, tries, lessons, records.** They belong to boards.

## In which order

1. Done: graphics memory (`taken.ts`), pausing when he leaves, units, size of the pads, kept choices (`kept.ts`), and with them the instruments, the map and the wind (`instruments.ts`, `windmark.ts`, `breeze.ts`).
2. One Pause sheet, with Menu (done, `pausesheet.ts`), sound and picture (open) in it. This is what makes the two pages feel like one game. Worker 24 has the menus.
3. The bar of the replay with a source of poses (done, `replaybar.ts`, `src/craft/tape.ts`), then film and sharing (done, `filming.ts`, `src/craft/seen.ts`, `send.ts`, `outing.ts`).
4. The ring after the ride (done, `after.ts`).

Every step is a change of the ride's own files too, and is worth it only if the ride's file gets shorter by it. A rule for the next: a part that both pages need knows nothing of `game`, `pick` or `run`, it is handed small functions.

## One page in the end

Agreed: a craft becomes one more kind of ride in `play.html`, as the last step and part by part. Now it would be a jump: `main.ts` asks for `pick.kind` more than a hundred times, and `pose.board` and `pose.rider` are read in most files of `src/play`, the replay among them.

1. What the craft page needs becomes a part that knows neither `game` nor `pick`, and both pages call it. It is of use whichever page is left.
2. What a kind can do is said, not guessed from its name: `ins.start(plan, kind, { winds, foil, sits })` is the first of these. "Is it the wing?" becomes "does it live by the wind?".
3. A craft rides in `Game` through `makeRide`, which already takes any ride with `step`, `pose` and `info`. The surf kayak first: it is the nearest to a surfer.
4. `craft.html` becomes a link into `play.html`.
