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
| **Sound on and off** | in the settings | keeps to the choice but has no switch | comes with the Pause sheet below | – | – |
| **Pause** | a sheet: Resume, Surfer & spot, Settings, Controls at work, ... | the round button becomes a triangle; loose buttons appear at the top | one sheet for both, fed with a list of lines `[picture, words, what it does]`; the ride's is built by `main.ts` in one place already | M | medium: every ride goes through it |
| **Keyboard** | P or Esc, V, T, Enter, R, L, Backspace | V, T, P, Esc with this branch; Space or Enter afterwards | the same keys for the same things; R for again is missing | S | none |
| **Speed box** | glass box, instruments to choose | bare figures, a line of gauges per craft | give the box the same look (style only); keep the craft's own gauges | S | small |

## Different, and there is a reason, but it could be nearer

| What | Now | Do | Size | Risk |
|---|---|---|---|---|
| **Menu** | the ride has it below Pause and after the ride, the craft page as a red button that is always there. It leaves the page, so nothing can be opened over the water | leave the red button until there is a common Pause sheet, then move it there | with Pause | – |
| **After the ride** | the ride: word, numbers, map, a ring of buttons (`after.ts`, `ring.ts`, `score.ts`). Craft: a card with two numbers | share the ring's layout and buttons, with the craft's own numbers. `after.ts` asks for a score, a wave and a map; those must first become optional | L | medium |
| **Watching it again** | the ride keeps poses and has cameras and a scrubber (`replay.ts`). The craft page rides the log of the thumbs again, so there is no going back and no choice of camera beyond View | first give the bar of the ride a source it can ask for "the pose at t"; the craft's log can fill it. Cameras with a wave in them (barrel, cliff) stay with the ride | L | medium |
| **Film and sharing** | only the ride | comes nearly for nothing after the replay is shared, not before | M after that | small |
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
2. One Pause sheet, with Menu, sound and picture in it. This is what makes the two pages feel like one game. Worker 24 has the menus.
3. The bar of the replay with a source of poses, then film and sharing.
4. The ring after the ride.

Every step is a change of the ride's own files too, and is worth it only if the ride's file gets shorter by it. A rule for the next: a part that both pages need knows nothing of `game`, `pick` or `run`, it is handed small functions.

## One page in the end

Agreed: a craft becomes one more kind of ride in `play.html`, as the last step and part by part. Now it would be a jump: `main.ts` asks for `pick.kind` more than a hundred times, and `pose.board` and `pose.rider` are read in most files of `src/play`, the replay among them.

1. What the craft page needs becomes a part that knows neither `game` nor `pick`, and both pages call it. It is of use whichever page is left.
2. What a kind can do is said, not guessed from its name: `ins.start(plan, kind, { winds, foil, sits })` is the first of these. "Is it the wing?" becomes "does it live by the wind?".
3. A craft rides in `Game` through `makeRide`, which already takes any ride with `step`, `pose` and `info`. The surf kayak first: it is the nearest to a surfer.
4. `craft.html` becomes a link into `play.html`.
