# The film behind the first loading screen

`src/play/film/`: `opening-tall.mp4` (540 x 960) and `opening-wide.mp4` (960 x 540), 17 s round at 24 frames a second, and for each a still, `.webp`, that is the film's first frame. `play.html` shows the still, then the film, while the game is fetched; `src/play/opening.js` lets it go.

## What it shows

The point at Nazaré from a helicopter. It begins out at sea, south of the point: the whole headland from the side, the stack off its tip, the long beach to the north with its lines of surf, the town, the woods and the horizon. It swings round to the land behind the fort, where the biggest wave of the set stands with its lip in the air beyond the red lighthouse, and back again. The top is left free for the name, the foot for the bar and its words.

The land, the fort, the wave at the largest size of the slider (`size=1.4`) and the other helicopter are the game's own. The lens is a long one, 23 to 34 degrees from top to bottom, or the wave, 900 m beyond the fort, would be small.

## What is only for the film

`patch()` in `tools/film.mjs` changes the code on its way to the page; the game knows nothing of it. A place that is no longer found stops the tool with a message.

- Lines of surf along the beach to the north, where the game has flat water: one every 55 m, by eye.
- Foam that surges and drains round the stack and at the foot of the cliff, by the depth of the water there.
- South of the headland the wave's shape runs on as far as the mesh goes, with its dark lip and its foam. There each pixel is told that it is open sea.
- Cars and lamp posts along the road to the fort, more people, seven wind turbines on the skyline. Invented, by eye.
- East of the close map the cliff and the scrub get the colours of the near ones, or a straight line showed where the two maps meet.
- Foam and ripples of both sizes in full hexagons (`src/hex.js`): from the air the eye finds rows.
- The light: a clear morning, the sun behind the eye. In the game Nazaré is dimmer and greyer.

## How it is made

    node tools/film.mjs wide 0 444      # frames 0 to 443 into /tmp/film; FILM_DIR for another place
    node tools/film.mjs wide 443 -1     # the same from the end backwards, so that two at once meet in the middle
    node tools/film.mjs tall 0 444
    node tools/film.mjs tall 443 -1
    node tools/film.mjs join            # the dissolve, the films, the stills: into src/play/film/

Each run needs two minutes before its first frame. Frames that are there already are kept, so a run that broke off goes on where it was. All 888 took about half an hour with four at once, without a graphics card.

The loop: 17 s is the period of the swell, so after one round a wave stands where the one before it stood. The surf, the other helicopter and the camera are exactly where they were. 1.5 s before the first frame are drawn as well, and the last 1.5 s of the film dissolve into those, so that the frame after the last is the first.
