# The menus: one design, one flow

The ocean and the rider stay in sight in every menu. Nothing pauses behind a card in the middle of the picture.

## Two shapes, no third

**The ring.** On the title, in a pause, after a ride: glass buttons round the edge, on the running picture.
**The sheet.** For everything that is chosen: at the lower edge of an upright screen, at one side of a wide one. It has a Back at its upper left, tabs that never move, and never leads to another page.

## Three questions, always answered in the same place

| | Go on: big, round, yellow | Change something: the column | Leave: foot of the column, red, with "Surfer & spot" right above it, blue |
|---|---|---|---|
| Title | Ride | Surfer & spot, Settings, Hide menu | |
| Paused | Resume | Surfer & spot, Settings, Same wave, Replay | Quit, solid red: it ends the ride |
| After a ride | Next wave | Surfer & spot, Settings, Same wave, Replay, Share | Main menu |
| Surfer & spot | Ride | five tabs | Back, to where one came from |
| Settings | | four tabs | Back, to where one came from |

The yellow button and the column never stand on the same side in a pause or after a ride. Mischief stands alone, across from the menu of the title; its button becomes "Hide mischief" in the same place, at the foot of its own tray.

## Where each setting lives, once

**Surfer & spot** (what the ride is): Spot. Surfer. Board, with its size and shape. Start. Sea & sky: wave size, wind, time of day, sky.
**Settings** (how the game behaves): Controls: what each thumb does, thumbs, help with balance, hints, speed of the game. Instruments: what is shown, arrows, units. Picture & sound: sound, graphics. About: speed report, measurement, Wave Lab, credits in full.

**Experimental**, a closed line at the foot of Board (`src/play/others.ts`): the craft of `craft.html`, a card for each entry of `CRAFTS` in `src/craft/crafts.js`. These cards choose nothing: a tap leads to the page of the craft, with the spot, the rider and the foot that are chosen now, and with size and wind only if they were set by hand. There, the red Menu leads back; what was chosen is kept. Riders who bring a craft of their own (the bodyboard) do not see the line. A new craft needs its entry there, a line in SHOT of `tools/craft-cards.mjs`, and its picture made with it.

## Widgets

On or off: a switch. One of a few words: a choice row. One of several pictures: cards. An amount: a slider. Leads on or does something: a button with a verb. No other kinds.

## After a ride

The word of the fall glides to the top; what happened, the advice and the numbers stand along the lower edge; the column, the map and Next wave keep clear of them (ring.js, tests/menus.test.mjs). The practice tools have their place in the pause: Back 5 s, and beside it the loop (`play.tools.loop`), which is never hidden while it is on.

## Measures

Targets at least 44 px, on a tablet 58. Text 4.5:1 on the brightest sky: every word over the picture stands on glass of 62 % night, or has a dark edge. Movement 200 ms, none with reduced motion. Nothing in the last 34 px of an iPad or iPhone.

## Sources

- Apple, game controls: <https://developer.apple.com/design/human-interface-guidelines/game-controls>
- Apple, designing for games: <https://developer.apple.com/design/human-interface-guidelines/designing-for-games>
- Apple, design tips, 44 pt: <https://developer.apple.com/design/tips>
- Xbox Accessibility Guideline 101, text, and 102, contrast: <https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/102>
- How people hold phones and tablets: <https://alistapart.com/1-9-tablet-zones-jpg/>

## The release and what is new

The title has one more button, `#which`, small, in the corner across from Ride: the name and time of the release. A tap opens the Changelog, a sheet of its own (`#changes`, `body.reading`); Settings has no way to it. `body.news` puts a dot before it while something is unread. While there is no list of releases it does not show.
