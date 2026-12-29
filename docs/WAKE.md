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

Its numbers are [F]: for load 1.2, wind 1.2 m/s, the 5'0" board; the fish does as well with them. He settles 3.4 m behind the transom and 1.9 m out, at the foot of the face, his nose 15 degrees outward, and there he starts on the rope too (`START`).

Starts on the rope at places, times and lengths of hold drawn by chance, none of them used to find the numbers; let go; how many of 48, half to each side, are still up after 30 s. The wake board and the fish did the same but for the last line:

| thumb | Learn | Helped |
| --- | --- | --- |
| still, on small, medium and big | 48 | 48 |
| hard from side to side without looking, on small, medium and big | 48 | 48 |
| light, big, wake board | 48 | 48 |
| still, big, wind 4.1 m/s, wake board | 48 | 48 |

A thumb that watches where he is, 0.15 s late, turns him up to the crest, down again and lets him settle, over and over; of 24:

| all its travel | Learn | Helped | up and down | turn of the nose |
| --- | --- | --- | --- | --- |
| big, wake board and fish | 22, 23 | 18, 23 | 0.37 to 0.43 m | 22 to 25 degrees |
| medium, wake board and fish | 24, 23 | 23, 24 | 0.43 to 0.46 m | 26 to 27 degrees |
| small, wake board and fish | 14, 10 | 14, 7 | he hangs near the crest and falls off its back | |

With half its travel he turns 13 degrees, 0.17 m up and down, on the big one, and stays in 24 of 24. Slashes and hits on the lip are not among these.

The 9'2" longboard has numbers of its own (`LONG`), for with those above none of 48 stayed. Two more sets of starts, of 48 each:

| thumb, longboard | Learn | Helped |
| --- | --- | --- |
| still | 44, 47 | 43, 47 |
| light | 42, 46 | 43, 48 |
| carves | 43, 47 | 41, 47 |
| hard from side to side without looking | 19, 20 | 6, 15 |

**Three sizes** (`sizes` in `src/places.js`): small, medium and big are load 0.85, 1 and 1.2. 5 m behind the boat the crest stands 0.77, 0.89 and 1.04 m over the trough beside it [C]. Only the load changes, not the speed. The longboard runs slower there, so he keeps his weight in the middle and stays nearer to the crest (`LONG_SMALL`): 22 to 24 of 24 with a still thumb, 20 to 24 carving on the small one.

Raw and Expert get no such steering. With the thumb at rest he is down after 6 to 9 s, 2 to 5 s after he lets go. It can be done: with this steering in place of the player's hand he stays (Raw 21 and 23 of 24, Expert 21 and 22), but not when that hand is 0.1 s late (5 to 10 s). Whether a person can hold it is not known.

**The help must know how small this wave is.** Learn and Helped take small bumps out of the water he feels, by a smooth patch laid around him (`smooth()` in `src/ride/index.js`). It is as wide as the wave allows, and a place that does not tell its size counts as a wave of 10 m. With that the patch took the boat's whole wave for a bump: at 5 m behind, 1.6 m out, the slope is 0.48 along and 0.78 across, that of the patch 0.08 and 0.02. He rode a much flatter wave than the one in the picture, and steering found on it failed wherever there was less help. `stands` in `src/wake.js` gives the size now: the patch keeps 0.42 and 0.59.

The board (`wake` in `src/ride/gear.js`) is [A].

## The view

The first view looks from the stern back at him, so the boat is behind the eye. For the first 2 s of a ride it stands beside him instead, with boat, rope and wave in it, and by 4 s it has swung round to the stern (`FIRST` in `src/play/wakeboat.js`). It follows from the time of the ride alone.

## What the other places see of it

Nothing: the lagoon, the open sea, Mavericks and Pipeline drawn before and after are the same picture bit for bit, and questions to the sea take as long as before.

## Not done

The surf foil. Slashes, hits on the lip, pumping on purpose. Full turns on the small wave and on the longboard. Sound. A frame time on a real phone.
