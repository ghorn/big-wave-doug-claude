# The gear workshop: plan and first version

For whoever wants it: other sizes of board, foil and wing, a drawing that follows the slider, and what the size does, ridden once in our own ride. `src/play/workshop.js`, `workshop.css`; test `tests/play/workshop.test.mjs`.

**On the page.** Outlines from above to one scale, the usual size dashed. Two figures measured on the spot, each beside the usual one. A line whether the board floats him at rest. Sliders, each with one line; every line is checked by the test against the ride. Reset.

| Kind | Slider | From, to | Read at |
|---|---|---|---|
| wing | wing m² | 3 to 7 | [Duotone Unit 2026: 2 to 6.5](https://www.oceanaddicts.com.au/?p=40742), [F-One Strike light wind: 6 to 9](https://www.mackiteboarding.com/foil-wings/?Brand=Ozone) (as given in search results, pages not opened) |
| wing | board, litres | 70 to 160 | [Decathlon: 70 to 120](https://www.decathlon.ie/p/361177-413159-freeride-wingfoil-board-explore-500-v2.html), [Starboard: to 140](https://foilboard.star-board.com/es/?p=5937) (likewise); 160 is the ride's own `school` [A] |
| wing, surf foil | foil area cm² | 700 to 2000 | [Levitaz: 1000 to 2000](https://issuu.com/levitaz/docs/levitaz_hydrofoils-product-guide-2024.25), [advice from 500 to 1600](https://barts.com/blogs/news/how-to-pick-a-hydrofoil-wing) (likewise) |
| wing, surf foil | foil span cm | aspect 4 to 12 | aspect 3.5 to 6.8 (Levitaz, Ozone, likewise); 20 (AXIS, docs/RIDE.md); 12 is a choice |
| surf | length, width, litres | 160 to 320 cm, 44 to 58 cm | 5'4" to 6'4", 22 to 37.5 l ([Beard](https://sites.google.com/view/beard-surfboards/surfboards/5-ft-wave-boards/shortboard), likewise); the longer ones and the widths [A] |

**The trial.** The same for every size, flat water, steady wind at the wing, no waves or gusts. Wing: course 1.2 rad from down wind, wing full in; the least wind, in steps of 0.5 m/s, in which he flies within 30 s, and the speed in 10 m/s. Surf foil: let go at 9 m/s, no wind; slowest flight, and how far. Surfboard: the least slope on which he gets from 3 to 6 m/s within 8 s. It says nothing of chop, of turns, or of how hard the gear is to ride.

**Where it is.** "Change the gear" under the boards in the setup, and in Options, from the pause too. `game.choice.gear` stays the name of the set, by which everything is drawn; `game.choice.parts` are the sizes for the ride, or null. Chosen in the menu they are taken at once, chosen during a ride at the next start; the ride he is on, its replay and "Ride from here" keep the old gear. Sizes are kept by kind, surfboards by board (short, gun, tow), and laid over whatever set the help and the place choose. The surfboards have their own rack (rack.js), so for them the workshop is not offered yet; its sliders and trial are there and tested. Those who bring their own craft (boogie, body, lounger) have no workshop.

**No frame waits.** The trial runs in a worker, `src/play/trial.js`, and says what it is trying. Where there is no worker the page says that it could not be measured. The ride's own learning of new gear is done under the loading bar.

**Still open.** Board, foil and hand wing are all drawn in the size chosen.
