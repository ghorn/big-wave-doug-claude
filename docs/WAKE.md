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

Its numbers are [F]: for this wave, load 1.2, wind 1.2 m/s, the 5'0" board, with a still, a light and a carving thumb on both sides. An earlier set did not hold at load 1.1 or less (3 of 24; at load 1 none), so other sizes of wave need their own; more wind cost it some (16 of 24 at 7 m/s).

Starts on the rope at places, times and lengths of hold drawn by chance, none of them used to find the numbers; let go, wind 1.2 m/s, the 5'0" board; how many of 48 are still up after 30 s:

| thumb | starboard | port |
| --- | --- | --- |
| still | 39 | 38 |
| light, now and then | 36 | 32 |
| carves: up to the crest, back down, settles | 39 | 38 |

"Carves" is a thumb that watches where he is, 0.15 s late, and turns him some 15 to 20 degrees either way, 0.2 m up and down the face. Bigger turns end sooner. A thumb thrown hard from side to side without looking: 5 of 48 are still up after 30 s (4 of 24 to starboard, 1 to port), half are down within 10 to 13 s; these starts are among those used to find the numbers. The longboard with a still thumb: 22 of 24 to starboard, same starts.

**Only Learn can be ridden so far.** Helped lasts some 6 s, Raw and Expert 2 to 3 s, even when a program with perfect eyes steers by hand. Why is not known yet. On Learn, taking away either the help with bumps (G) or the help with the bank (B) brings him down within 2 to 5 s; the help with height (H) and the trim (S) make no difference; Expert with G and B whole holds as Learn does. So both are needed. Two guesses did not bear out: a grid twice as fine changed nothing much, and a wave without its short ripples let Raw and Expert last 3 to 5 s instead of 2 to 3. The steering was not fitted anew for those waves.

The board (`wake` in `src/ride/gear.js`) is [A].

## What the other places see of it

Nothing: the lagoon, the open sea, Mavericks and Pipeline drawn before and after are the same picture bit for bit, and questions to the sea take as long as before.

## Not done

Small, medium and big. The choice of side in the menu. The surf foil: with a still thumb he falls after 2 s. Helped, Raw and Expert, as told above. Sound. A frame time on a real phone.
