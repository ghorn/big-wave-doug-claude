# The first waves of a visit

`FIRST` in `src/play/spots.js` says which waves come first when a player arrives at Steamer Lane, Rincon or Sunset Beach. After the third they come as they always did.

Nothing else changes. The waves, the starts, the hull and the water are the same with and without the table; he only lets some waves pass, as a surfer who waits for a good one does. It is used only in the sea it was made in: another swell, period, angle, hollowness or seed has other waves, and there he takes them as they come. At a size, start or board that is not in the table nothing changes either.

## How they were chosen

Measured on the page itself, setting Learn, suggested board. Two still thumbs, a quarter and half of the way out along the wave, and one nervous player, twice: decides anew every 0.2 to 0.5 s, sees 0.35 s late, overcorrects and lifts the thumb one time in five. He is an assumption, not a recording of anybody. A wave counts by its worst ride of the four, in seconds on his feet, counted up to 75. Among the first 5 to 16 waves of each case three early ones with a good worst ride were taken; paddled at Steamer they were looked for up to wave 43.

Towed starts were measured for release 39 as a player gets them, through `Game.ready()` with the long rope, and with the harder swing of the ski (WAKE27-24, WAKE27-25). The towed numbers given with release 38 were taken on the short rope, past `ready()`; they were wrong and are replaced here. "Before" is the first three waves without a table.

| Place, start, size | Worst ride of the first three waves before | with the table | Waves |
|---|---|---|---|
| Steamer, paddled, 1 | 7, 9, 8 s | 11, 12, 24 s | 7, 16, 23 |
| Steamer, towed, 0.7 | 26, 18, 22 s | 26, 35, 26 s | 3, 10, 13 |
| Steamer, towed, 1 | 32, 44, 49 s | 44, 49, 49 s | 6, 7, 8 |
| Steamer, towed, 1.2 | 26, 28, 45 s | 45, 46, 38 s | 7, 8, 12 |
| Rincon, towed, 0.7 | 35, 17, 48 s | 35, 48, 40 s | 3, 8, 11 |
| Rincon, towed, 1 | 46, 14, 44 s | 46, 44, 41 s | 3, 8, 11 |
| Sunset, towed, 0.85 | 25, 9, 15 s | 25, 23, 25 s | 3, 13, 14 |
| Sunset, towed, 1 | 21, 15, 0 s | 21, 26, 25 s | 3, 11, 13 |
| Sunset, towed, 1.2 | 13, 11, 13 s | 39, 26, 36 s | 10, 12, 15 |

Rides that were not used for the choice, a still thumb at three quarters and the nervous player with other seeds (three or four), worst ride of each wave in the same order: Steamer 25, 28, 16 / 30, 25, 25 / 45, 36, 43 s; Rincon 36, 21, 40 / 47, 23, 40 s; Sunset 19, 16, 25 / 19, 25, 40 / 34, 14, 13 s. At Sunset 1.2 the table therefore brings less than its row says. The row for the paddled start at Steamer is from release 37 and was not ridden again.

## Why a first visit to Rincon and Sunset begins on the rope

The same rides that were not used for any choice, size 1, the first three waves each, no table for paddling there:

| | nervous player, three seeds | still thumb at three quarters |
|---|---|---|
| Rincon, paddled | 3 to 7 s | 9 to 37 s |
| Rincon, towed | 23 to 68 s | 40 to 47 s |
| Sunset, paddled | 6 to 7 s | 30 to 53 s |
| Sunset, towed | 19 to 42 s | 47 to 68 s |

Since release 40 one paddles in at Steamer Lane, Rincon and Sunset Beach by default, and the rope is a choice on the board page (user, 30 Dec: "You dont need to tow in on the 3 smaller breaks. It can be an option for all of them but doesnt need to be on by default"). Who chose a start at a place keeps it.

Since release 45 the page begins on the rope at all of them again, and "Paddle in" is one tap away at the places in `ROWED` (`src/play/paddles.js`), where he now starts at the peak and not 90 to 240 m past it. The reason is what a first visit is like: paddled, he stands up at about the wave's own speed, on the rope at nearly twice it, and has less time to turn before the lip. `PADDLE.roped` is gone on purpose. The two tables above were measured with the older starts and the older board physics.

## What it does not mend

- Paddled at Rincon and Sunset there is no table. With the thumb a quarter of the way out he is off after 3 to 11 s on nearly every wave looked at, and no other way into them was found that is better.
- The lists in `paddles.js` were made with a steering of a quarter, half and three quarters. For the finger that is about half, three quarters and nine tenths of the way out, because the thumb has a curve. A thumb held only a quarter of the way out steers 0.13: too little for most paddled starts. The ways 34 to 36 at Steamer were chosen for it.
- Again after every change of the waves, the hull, the strokes or the start behind the ski: these are the numbers of waves, not a rule.
