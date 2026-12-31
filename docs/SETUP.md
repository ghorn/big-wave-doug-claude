# Title, setup and pause

What the player sees before and between rides. Code: `src/play/title.js`, `setup.js`, `pause.js`, `show.js`, `sky.js`, `logo.js`, `menu.css`; joined in `src/play/main.js`. Pictures: `src/play/pics/`, made by `tools/pictures.mjs`.

- **Title.** The chosen rider surfs behind it, slowed to 0.6, on the wave he would get. The ride is found and ridden by the game itself, with no thumb on it, so nothing is stored (`show.js`). Play starts with what was set up last.
- **Setup.** One short page for each question: place, rider, board, start, sky. `body[data-page]` is `title` or `setup`, `body[data-step]` the page. `play.setup.go('gear')` opens one from the console, `?page=setup` starts there.
- **Three layouts, one look.** All of it is in `menu.css`: a phone upright, a phone on its side (`orientation: landscape` and at most 560 px high), a tablet (from 700 x 561 px; from 900 px wide on its side). Yellow is what one does next and what is chosen among pictures, cream what is chosen among words. No blur over the running water, it would cost frames. Icons: `icon(name)` in `icons.js`, or `data-ico="name"` on an element before `dress()`.
- **Options** opens from the title, from the setup, before the start and from the pause: `#options`, with groups for controls, instruments, graphics and sound.
- **Board size.** The surfboards stand in a rack at one scale (`rack.js`, picture `rack.webp` made by `node tools/board-cards.mjs rack`). The one that suits the wave is marked and is taken unless another is chosen; a tap on it gives the choice back to the wave. `pick.board` is `''` then. `?board=gun` chooses one from the address.
- **Ride waits for the rider.** Nobody starts as the one before: until the figure that was chosen is there, Ride says whom it waits for.
- **How high the waves are** is not in a table. The game looks at the next wave it has found and says that height; the slider scales it.
- **Sky.** Time of day is `src/hour.js`, as everywhere else. Clear, Clouds and Grey (`sky.js`) go under it. Both change only what is seen.
- **Pictures** are loaded after the game runs, and only those of the page that is open. All of them together stay under 300 kB (`tests/play/menu.test.mjs`). `node tools/pictures.mjs rider-ella` makes one again, from the game itself.
- **Pause.** Others hang their switches into it: `play.pause.panel('slot-graphics', { label, build(element), done() })` for a page of its own, `play.pause.row(slot, { label, value, tap })` for a single line. Slots: `slot-controls`, `slot-instruments`, `slot-arrows`, `slot-graphics`.

## Riders who bring their craft

A line in `RIDERS` (`riders.js`) with `craft: 'boogie'` rides that and nothing else: it is a gear of the ride's kind `surf`, and he lies on it for the whole ride. Choosing him sets it, hides the boards and says so once. Nothing tows him, so open water is not offered.

- `hidden: true` keeps a rider out of the list. Nobody has it at present. `?rider=NAME` still shows such a rider.
- A rider whose craft the ride does not know is not offered. Savannah appears when `GEAR.surf` has `lounger`.
- His ride counts from the moment he is on the wave, for he never stands up.

## Views

The camera button opens a menu of the views, and time runs at a tenth while it is open (`slowmenu.js`). A tap on a view shows it at once; the button again closes the menu, and that view stays. V goes to the next one without slowing down. All of them come from `camera.js` and keep out of the water in the same way.

## Tests

- `node --test tests/play/menu.test.mjs tests/play/camera.test.mjs tests/play/game.test.mjs`
- `node tests/play/menu.browser.mjs`: with eight riders in the list, at 844x390, 568x320, 390x844 and 320x568, asks at the middle of everything that can be tapped whether it is really on top there.
- `node tests/play/crafts.browser.mjs`: a rider with his own craft, from the list to the wave, and the views.
