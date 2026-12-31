# The playable page

`play.html` joins the ocean, a ride and the controls: pick a vehicle and a place, start, ride, fall, one tap to the next wave. It reads the ocean and never changes it. Nothing in the rest of `src/` knows of it, and `tests/play/apart.test.mjs` keeps it so.

The ride is `src/ride/`, the controls are `src/input/`, the figure and what he leaves on the water are the other files of `src/play/`. `src/play/parts.js` is the only file that names the ride and the controls.

## Files of the game itself

| File | What it does |
|---|---|
| `src/play/game.js` | States, fixed clock, end of a ride and what to say about it, recording. No screen, runs in Node |
| `src/play/spots.js` | Which wave, when and from where |
| `src/play/camera.js` | Behind view, side view, menu view, view after a fall. With one thumb a board on a wave begins in the side view, the screen held either way: there left and right on the picture are those of the thumb, and from behind, the part that breaks was out of the picture in every one of 675 looks in the first 4.5 s (five rides a break); from the side it was in it in 596 |
| `src/play/parts.js` | Joins the ride and the controls, and says which way angles count |
| `src/play/words.js` | All text about rides: reasons, button names, which way |
| `src/play/hints.js`, `hints.css` | Short lines during a ride, one at a time |
| `src/play/places.js` | The places, read from `BREAKS`, and practice water |
| `src/play/main.js`, `play.css`, `play.html` | The page |

## Which way along the wave

The start card says it ("Slide your thumb left to ride along it"), and says so when the side is another than last time. During the ride the line comes with an arrow only when he heads the wrong way for more than 0.6 s and the thumb does not ask for the right one. It goes 0.2 s after the thumb obeys. Not at Expert, not with hints off. A surfboard on a wave is always at Expert since there is one level: there the only line is "Push right a moment, along the wave", for who has not touched the pad 1 s after he stands, in three rides at most (who paddled in: once a place).

## What is said about a fall

`game.reason` is the ride's own word and drives the figure and the score. `game.cause` is what the player reads. The ride says `swept` for any fall in water it has no better word for, so the game looks at the water itself: broken water at him is "Whitewater swept you off"; no broken water and under about 2 m/s through the water on a wave is "The wave left him behind"; else "The water took him under".

## The card after a ride

From the moment of the fall a round Again lies where the steering thumb's pad was (`#redo`, the right one with two pads); 0.35 s later a new tap there, or Space, takes the next wave at once. It goes when the card comes.

Slow motion: the pause sheet has 1, 0.75, 0.5 and 0.25 times the speed (`pick.pace`, also `?pace=0.5`), for the ride, the fall and the replay. Only the clock is slower; the steps of the ride stay as long, so the physics is the same. The title and a measurement always run at full speed.

`after.js` shows the fall for 1.5 s (a ride that just ends: 0.7 s), then a small card: what happened, one line of advice, and at most three numbers from `score.js`: time in the tube (from 0.3 s), how close he came to the lip (under 5 m), and the metres along the wave from where he stood up, counted the way it runs. On open water it is the metres of his path and the time in the air. The seconds on his feet stand small below. If the next wave is not found yet, Again says so and the card stays until it is. The buttons are Again, Replay, Share (Copy where the phone has no share sheet) and Menu. Again takes the next wave; the same wave once more is in the pause menu. In Doug's Ditch with the level line on, how well he kept to it stands in place of the advice (`orElse` in holdline.js). The advice is for the player and is left out of what is shared.

`replay.js` keeps the last 12 s of the drawn pose, up to the moment the card comes. While it is shown the game's own clock stands still, so the ride, the fall and the camera go on from the same place afterwards. `gear.keep()` and `gear.again()` put aside what is told of him, or he would fall a second time. On open water there is no wave to ask about, so the two replay views take a fixed size there. The best numbers are kept in the browser, for each vehicle and place.

## After a fall

The fall is told on for 2.8 s after he hits the water, though the ride has him swimming sooner: he comes up, gets his breath and looks for the board, at least 0.75 m from it. It ends at once when the player steers or he climbs on. The eye goes 7 to 9 m off and looks 25 to 35 degrees down on the water over him. If water stands between it and him for more than 0.2 s, it goes round by the smallest turn that shows him, at most once in 1.5 s. While he is more than 1.5 m under water nothing can show him, and the eye stays where it is.

After a ride on to the beach the clock slows and stops within a second, so that he does not ride up the sand.

## The view on a wave

`lip.js` finds the crest beside him, a little down the line, from the water itself. `camera.js` (`FRAME`) turns the view toward the face, lowers the eye toward the trough so that the crest stands against the sky, and goes as far back as it takes to have three things in the picture: the crest, the rider, and the water 5 m ahead of him. This fades out as the falling lip comes within 1.5 wave heights, in the tube, and on open water, where the old view stays. `tests/play/camera.test.mjs` counts how often the three are in the picture during the first 4 s, at every break, on a tall and on a wide screen.

## How a start is found

`Scout` asks for a few waves ahead in time, along the reef, when the lip first hangs over the water or the front gets steeper than 58 degrees. From those moments it knows the peak, which way the break runs, how fast, and for how long a rider could keep up. It takes the first wave that can be ridden for long enough, or the best of seven. The start lies on the unbroken front, a moment before the lip gets there. It uses `wave(i)` for the time and place of a peak, `contactMany()`, `bottom()` and the size, period and reach of the break. It costs about 12,000 queries a wave, done a few milliseconds per frame during the ride before.

A place with `field.open`, and every wing start, gets calm water instead: the quietest and deepest of twelve spots over the next 90 seconds, heading across the wind.

## Clock

The ride always sees steps of 1/120 s. A frame of 40 ms makes five steps, and the result is the same to the last digit as at 60 frames a second. A frame longer than 0.1 s slows the game instead of making it jump. The drawn pose lies between the last two steps, and the water is drawn at that same moment.

## Conventions

- Heading in radians, nose = `[cos h, 0, sin h]`. Change it in `heading()` in `parts.js`.
- Poses in world metres. `feet[0]` is the front foot. Wing axes: x toward the leading edge, y away from the rider, z along the span; the hands go to handles 0.2 m under its centre, 0.30 m ahead and 0.32 m behind.
- Rider modes: `prone`, `tow`, `kneel`, `swim`, `stand`, `fallen`.

## Practice water

An open-water place if the engine has one. Until then the first break with its waves turned down to 3%, which leaves wind ripples.

## Looking into a ride

See the second part below. `?boot=1` shows, once the land is in, how the start went on this device: `docs/START.md`.

## Tests

```
node --expose-gc --test tests/play/*.test.mjs
node tests/play/touch.browser.mjs 390x844        # real touch events; also 844x390 and 320x568
node tests/play/hints.browser.mjs
```

## Known limits

- The drawn water is a net of flat pieces, so it can lie some centimetres off the surface that the ride stands on. Rider and board are drawn 1.5% nearer to the eye to hide that.
- The track of foam is a strip on the water, laid out from a few queries per frame. Where the water folds over, the strip is cut.
- With no power in the wing he can float along standing for minutes. The ride goes on until he falls or the player leaves it.
- Under the breaking part at Pipeline he is held down for seconds, and nothing of him can be seen in that time.
- Frame rate was not measured on a phone.

## Who rides

`src/play/riders.js` has one line for each rider: key, name, a word or two about them (may be empty), and he or she. The menu, the saved choice and all words follow from it. The figure behind the key is found by `RIDERS` in `doug.js`, so a new rider needs a line there too. Only the chosen one is loaded. The old one stays until the new one is there, nobody is changed in the middle of a ride, and if one does not come the menu says so and the old one (at the start, Doug) rides. All riders ride the same.

Write every text with he, him, his or himself. `tell` in `words.js` puts it into the words for whoever rides; a text that is new must go through it on its way to the screen.

# A ride, kept and shared

## Clocks

The ride always goes in steps of 1/120 s (`STEP`, `game.js`), whatever the frame rate, so the same controls give the same ride to the last digit. The sea is a function of time. Three clocks matter for a video:

- the clock of the sea, `play.t`, which the poses are kept by;
- the clock of the player, `tail.r`, which runs on evenly while the sea goes slowly after a fall;
- the clock of the video, 30 pictures a second (`FPS`, `filmer.js`), which is that of the player.

`seenas.js` keeps both for every picture and turns one into the other: `clock(t)` and `when(r)`.

## What is kept while he rides

| File | What | How much |
|---|---|---|
| `replay.js` | the drawn pose, 30 a second | the last 120 s |
| `seenas.js` | what the player saw: the eye, the ski, him under water, how far the colours had gone | the same |
| `heard.js` | what `sound.js` was told: numbers and single sounds, no recording | the same |
| `game.record()` | the start and the controls of every step | the whole ride |

All of it goes on after the end for as long as the player watches, up to 60 s (`KEEP`).

## The video

Share opens a page (`sendsheet.js`), and the video begins at once, in the view chosen last.

1. `filming.js` has the ride drawn again off the clock, one picture after the other, at the size of `sizeFor()`: at most 960 on the short side and 1600 on the long one.
2. `heard.js` tells the same sounds to the same `sound.js` on an offline clock and codes them (AAC).
3. `filmer.js` codes the pictures (H.264). What cannot be coded large is tried smaller; without a coder it is recorded while it plays, which takes as long as the ride and has no sound.
4. The note comes last: `dress()` codes the first page alone and puts it before the pictures that are there already. Another note repeats this step only, another view repeats all. A recording cannot be put together afterwards: there the page with the note stands at the end and is asked for last, so what is typed meanwhile is in it.
5. `mp4.js` writes the file. The ride itself lies in it too, in a box of its own.

A video has at most 90 s (`FILM`). Of a longer ride the start is left out, never the fall, and the page says so. At 90 s and full size it is some 70 MB. In memory are the sound while it is mixed, 35 MB for 90 s, and a few pictures; the coded pictures go into Blobs of 2 MB, and whether a browser puts those on the disk is its own affair.

The word at a fall lands in the video at the moment and in the place where the player saw it (`wordOn` in `src/life/verdict.js`), and the colours drain away as they did. When the slow moment is over the word goes half as large. The colours are left alone in the views from outside.

A phone opens its share sheet only shortly after a tap, and every opening uses that tap up. If the video took longer, the page says "Ready. Tap Share video."

If a video ever took the whole page with it, for want of memory, the next ones are small and none begins by itself, for a week or until a new release (`createCare`).

An outing on another craft (`craft.html`) is shared with the same sheet and the same film. `filming.js` knows neither page: it is handed a stage, which begins, draws one picture further, and puts everything back at the end, and small functions for what is written on it. The ride's stand in `main.js`, those of a craft in `src/craft/send.js` and `page.js`. What the player saw and heard there is written down by the same `seenui.js`, `seenas.js`, `thumbs.js` and `heard.js`, put together in `src/craft/seen.js`, with the arrows of the helps and forces beside them.

## Looking into a ride

"Copy dehydrated ride", in the sheet of Share, gives a text with the ride in it, and a video has the same inside.

```
node tools/ride.mjs code.txt            # rides it again and tells what happened
node tools/ridefilm.mjs code.txt out    # pictures of it side by side; --film: the whole video
```

`ride.mjs` also rides an outing on another craft again; `ridefilm.mjs` knows only the ride.

Both say first whether the ride comes out the same. Use the release the ride names: another ocean or another ride gives another path. This is for finding faults, never a pass or fail test. The log names how long the device took for its last video, and its size (`made`).

`?place=pipeline&kind=surf&quality=low&dpr=0.5` chooses for you, and `play.hold = true; play.frame(1 / 60)` moves the page by hand.

## Tests of this part

```
node --test tests/play/film.test.mjs tests/play/tail.test.mjs
node tests/play/filmways.browser.mjs     # each way to a video, and the page of Share
node tests/play/ridefilm.browser.mjs     # rides, videos and codes at four sizes, ridden again; up to 10 minutes
node tests/play/filmsound.browser.mjs    # 90 s with sound: ffmpeg codes it and takes the file apart
```

## Known limits of this part

- The time and the memory a video takes on a phone are not measured here. The browser of the tests draws without a graphics card.
- The film's copy of the page has no `box-shadow` (`flat` in src/play/seenui.ts): Safari draws it beside its box there, a dark field with straight edges. Hard rings become outlines, the soft shadow of the thumb pad is a gradient (`PAD`: change it when the shadow of `.pad` changes), other soft ones are left out. The tests have only Chromium, which never showed the fault.
- The browser of the tests has no AAC. `filmsound` puts ffmpeg in its place; Safari's own coder is not tried.
- At 320 x 568 the middle of the page of Share scrolls.
