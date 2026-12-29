# Behind the boat

An open water place: a boat with ballast makes one steep wave behind it, he comes up on a short rope, drops it, and surfs for as long as he can. Hidden for now: `play.html?place=boat`.

[M] measured and published, [C] computed here, [A] assumed, [F] fitted, [E] chosen by eye.

## Files

| file | what |
| --- | --- |
| `tools/wake.mjs` | makes `data/wake.bin.gz` offline, some 270 kB, read only by this place |
| `src/waketable.js` | reads the table; foam in the boat's frame |
| `src/wake.js` | `WakeSea`: the sea of `src/sea.js` with the wave added, for boards and riders |
| `src/wakeview.js` | the same table for the picture, in a program of its own |
| `src/play/pocket.js` | how he keeps his place in the pocket, where he starts, when a ride is over |
| `src/play/boat.js`, `src/play/wakeboat.js` | the boat, the people in it, the rope, the views |
| `tests/wake.test.mjs` | |

## The wave

Linear waves in deep water behind a pressure patch that moves at 4.92 m/s (11 mph) [C]. The patch stands for the hull: 6.2 m of it in the water, 2.4 m wide, 4600 kg at load 1. A sum of waves, each moving water in circles, so height, slope and the speed of the water belong together: the speed in the table and the movement of the surface agree within 0.4 %. In the boat's frame it stands still.

Not in it: water that breaks, the hull's exact shape, the propeller's jet, the hollow behind the transom as real water fills it. A lip that throws is therefore not there either: he has a steep clean face with a white crest.

Where the ballast sits (aft and to the surf side: `back` 0.7, `list` 0.6) was chosen with the rider in view [F]: with less of it the pocket did not carry him. Crews do place it so, but these two numbers were not measured on a boat.

Trough to crest, surf side, m:

| from the boat's line | 3 m | 10.4 m | 34 m | 61 m | 122 m |
| --- | --- | --- | --- | --- | --- |
| computed, load 1 [C] | 1.10 | 0.90 | 0.49 | 0.31 | 0.15 |
| Goudey & Girod 2015, 4600 kg, 11 mph [M] | 0.66 to 0.71 | | 0.41 | | |
| Marr et al. 2022, two boats, ballast full, 11 mph [M] | | 0.52, 1.00 | 0.33, 0.47 | 0.26, 0.33 | 0.20, 0.21 |

So load 1 lies among the measured boats from 10 to 61 m, is too high close in by half, and dies out too soon far away. **The game uses load 1.2**: 1.08 m at 10.4 m, 8 % above the highest boat measured there.

Sources: C. Goudey, L. Girod, *Characterization of Wake-Sport Wakes and their Potential Impact on Shorelines*, Water Sports Industry Association, 2015. J. Marr et al., *A Field Study of Maximum Wave Height, Total Wave Energy, and Maximum Wave Power Produced by Four Recreational Boats on a Freshwater Lake*, St. Anthony Falls Laboratory report 600, 2022.

Foam: born where the crest is squeezed most and behind the transom, carried straight back, dying away. Where that begins, how white and how long is [E].

## Staying in the pocket

Every force on him is one the ride has everywhere (`src/ride`). Nothing pulls him to a place. With the help of Learn or Helped, `pocket.js` steers as a rider does, by leaning and by weight forward or back: toward a line along the crest, and against drifting to or from the boat. The thumb moves that line. What it asks goes into the log of the ride like a thumb. Without that help the thumb is the lean, and he keeps his place himself.

Its numbers are [F]: for this wave, load 1.2, wind 2.4 m/s, the 5'0" board. At load 1.1 or less they do not hold (thumb still, starboard: load 1.1 3 of 24, load 1 none), so other sizes of wave need their own. More wind costs him some: 20 of 24 at 4 m/s to starboard, 16 to port, and 16 to starboard at 7 m/s.

24 starts on the rope, let go, wind 1.2 m/s as the place has it, how many are still up after 30 s:

| board, side | thumb still | light |
| --- | --- | --- |
| wakesurf 5'0", starboard | 21 | 21 |
| wakesurf 5'0", port | 21 | 15 |
| longboard | 21 | 21 |
| fish | 23 | 23 |

The light thumb was run to starboard only for the longboard and the fish.

A thumb thrown hard from side to side without looking: 1 of 24, half of them down within about 11 s.

The board (`wake` in `src/ride/gear.js`) is [A].

## What the other places see of it

Nothing: the lagoon, the open sea, Mavericks and Pipeline drawn before and after are the same picture bit for bit, and questions to the sea take as long as before.

## Not done

Small, medium and big. The choice of side in the menu. The surf foil: with a still thumb he falls after 2 s. Expert and Raw: with a still thumb he falls within a second; whether a player can hold it is not known. Sound. A frame time on a real phone.
