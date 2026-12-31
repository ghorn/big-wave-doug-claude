# The menus: one design, one flow

The ocean and the rider stay in sight in every menu. Nothing pauses behind a card in the middle of the picture.

## Two shapes, no third

**The ring.** On the title, in a pause, after a ride: glass buttons round the edge, on the running picture.
**The sheet.** For everything that is chosen: at the lower edge of an upright screen, at one side of a wide one. It has a Back at its upper left, tabs that never move, and never leads to another page. Only Ride does, for a craft whose ride has a page of its own (`boats.ts`, craft.html); its Menu comes back to the same tab with everything kept.

## Three questions, always answered in the same place

| | Go on: big, round, yellow | Change something: the column | Leave: foot of the column, red, with "Surfer & spot" right above it, blue |
|---|---|---|---|
| Title | Ride | Surfer & spot, Settings, Hide menu | |
| Paused | Resume | Surfer & spot, Settings, Same wave, Replay | Quit, solid red: it ends the ride |
| Paused, the other craft | Resume | the same sheet (`pausesheet.ts`): Rider & spot, what the hands do, round or square pads (jet ski), Controls at work, where the wind comes from and Run in on a wave (sailing boats at a break), Start again | Quit, solid red |
| After a ride | Next wave | Surfer & spot, Settings, Same wave, Replay, Share | Main menu |
| Surfer & spot | Ride | five tabs | Back, to where one came from |
| Settings | | four tabs | Back, to where one came from |

The yellow button and the column never stand on the same side in a pause or after a ride. Mischief stands alone, across from the menu of the title; its button becomes "Hide mischief" in the same place, at the foot of its own tray.

## Where each setting lives, once

**Surfer & spot** (what the ride is): Spot. Surfer. Craft: what is taken out, surfboard, foil, wing and every boat as cards of one kind, the new ones marked "Early look". Setup: how that craft is set up, a board's size, shape and start, or one or two aboard and what each thumb does (which thumb has the gas or the power, round or square pads, what a tiller does without a thumb and where the wind of a break comes from are one choice with those in the pause of the ride; a start in on a wave brings the wind from the sea, another wind a start from outside). With a boat chosen the picture behind the menus is the place alone, never a surfboard, and Controls in Settings only leads to her setup. Sea & sky: wave size, wind, time of day, sky.
**Settings** (how the game behaves): Controls: what each thumb does, thumbs, help with balance, hints, speed of the game. Instruments: what is shown, arrows, units. Picture & sound: sound, graphics. About: speed report, measurement, Wave Lab, credits in full.

The yellow **Ride** says under it how the ride begins, in the words of the cards of the start (`data-start`): Tow in or Paddle in. With the wing, behind the boat and on open water there is nothing to tell apart, so nothing stands there.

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
