# Doug's Ditch

A wave pulled along a straight canal by a machine: always the same height, the same shape and the same speed, no wind, no chop, no sets and no second wave in view. For trying out boards, physics and controls, and for fun. Open it with `play.html?break=ditch`; it is hidden from the list.

The wave is ours, not a copy of any wave pool. Everything here is chosen, nothing is measured on a real pool.

## Why it can stand still

A wave runs toward the shore at `C` and breaks along the crest at `C / tan(angle)`. Somebody who moves with both sees the same water shape for as long as the canal lasts. In the numbers of `src/field.js` this holds within 1 cm over 5 minutes, at faces of 0.5, 2 and 8 m and at 30, 45 and 60 degrees; `tests/ditch.test.mjs` checks it. The centimetre comes from the rounded beginning of the reef line and shrinks the further along he is.

So the slope under him depends only on how far ahead of the lip he stays. The steepest part of the face, degrees from level, by the distance from where the lip lets go, in units of the wave's scale (the face is half of that), at medium hollow (`node tools/ditch.mjs`):

| angle | at the lip | 0.5 | 1 | 1.5 | 2 | 3 | 4 |
|---|---|---|---|---|---|---|---|
| 30, fast | 58 | 74 | 58 | 50 | 42 | 31 | 25 |
| 45 | 47 | 67 | 49 | 37 | 29 | 22 | 18 |
| 60, slow | 48 | 60 | 37 | 26 | 21 | 17 | 19 |

Everything grows with the size by Froude's rule: lengths with the height, speeds with its root. A 2 m face at 45 degrees runs along the canal's crest at 8.9 m/s, one of 8 m at 17.7.

## In the code

- `made: true` in `src/breaks.js`: no survey and no hills are fetched; the bottom is level, and its depth is a rule of the size: `bed` (4 m) at a face of 2 m, 9 m at 12 m, so that the floor still shows under a big wave. The shape of the wave is the same to the bit as with the deeper floor (9,600 places at faces of 2, 6, 12 and 15 m). `set`: no sets, no roughness, no lulls.
- `LINEUP.ditch` in `src/lineup.js`: every lump is 0, so no two metres differ.
- The two solved sections are Pipeline's.
- `Scout.made()` in `src/play/spots.js`: nothing is searched. Every start is alike: 40 s after the wave began, some clock units before the lip, with the speed and the heading at which the shape itself moves. Who holds those has the picture stand still.
- He begins three quarters down the front, where the slope is gentler. At the start his board is level across the slope; with Bite and no thumb it lies down flat on the water within half a second, and the less slope there is, the less that throws him. Over 5 s at expert with Bite, 40 and 60 degrees, no thumb and a simple steering one: from 4 m of face up every start holds; at 2 m most do for 3 to 5 s; at 1 m and less he mostly falls within 1 to 2 s from any height on the face. With the older lean controls and no thumb he stayed up at 0.8 m, so that is the controls on small waves. First setting: 4 m, 60 degrees, the least hollow.
- Small waves are not cured by the start. At 60 degrees a face of 0.7 m is 1.8 m long from crest to trough, as long as the shortboard; 1 m: 3.0 m, 2 m: 6.9 m, 4 m: 15.4 m. Tried with the board flat to the water from the first moment: shortboard, funboard and longboard, 2 and 3 clock units before the lip, thumbs of 0, .15 and .2, at most 8 s. Median ride, level | flat: up to 0.7 m 2.1 | 2.7 s, 1 and 1.4 m 5.2 | 5.7 s, 2 and 3 m 7.4 | 7.7 s. With no thumb it changes nothing (0.7 m: 1.4 | 1.4 s): his body stands upright, so he first rolls the board back to level to lean himself over, and the swing goes too far. With his body leaned as well: better with no thumb at 1 m (2.0 to 3.8 s), worse with one (5.6 to 4.0 s). Left as it was. Under about 1 m this wave is too short for a standing man
- Why 60 degrees (40 until 48.1). Measured with the page's own controls, Bite, no help, shortboard, one ride each, a thumb held still from the moment he stands, at most 25 s. At 40 degrees every ride ended within 11 s at 2 and 4 m, with thumbs of 0 to .3. At 60 degrees thumbs of .15 and .2 were still riding after 25 s at both sizes, swinging between about -.1 and .5 of the face; .1 sinks to the trough (8 to 12 s), .3 at 2 m goes out over the back (5 s). No thumb: swept from the trough after 5 to 7 s at either angle. Who has moved the angle keeps his own.
- `src/play/ditch.js`: the four dials and what they say. In the address: `face` (m, 0.5 to 15), `near` (clock units before the lip, 5 to 0.5), `angle` (65 to 25 degrees), `hollow` (0 to 1).
- `canal(F)` in `src/play/ditch.js`: where the canal lies, for the place built around it. Highest water anywhere 0.82 of the face over still water, at the lip; lowest 0.23 under it (hollow 0 to 1, 25 to 65 degrees).
- One wave comes every 900 s and the wall is 9 km long. The earlier one is kilometres further in.

## The place round it

A straight canal through a salt desert. An old steam locomotive runs beside it and moves a plough through the water, on an arm from the wagon it pushes; the plough makes the wave. All invented: no real wave park, railway or builder is meant.

| File | What |
|---|---|
| `src/life/ditch.ts` | Ground, light, steam, shadows. One entry of `engine.extras`, loaded for this place only |
| `src/life/ditch-things.ts` | The meshes: engine, train, plough with its arm, dial wagon, palm, pole; the picture of dial and sign |
| `ditch.html`, `src/life/ditch-page.ts` | Test page: `ditch.html?view=water&face=2&angle=45&t=30` (views water, air, side, dial, back; or `eye=` and `look=`: metres from the plough along, up, across) |

Frame: s along the canal, the way the engine runs, y up from still water, q across, + to the bank with the track. `lie()` tells how it lies, once for each size, and makes meshes: only while loading. `at(t)` says where the plough is. Everything else is a function of the time, so a replay shows the same.

`src/play/site.ts` fetches it when somebody goes to a made place and lays it out from `canal(F)`; `engine.site` is drawn with the land, before spray and sky. All of it is shown; with `?canal=plain` only canal, ruler wall, track bed and poles are there, for trying out boards and controls. The picture on its card: `node tools/cards.mjs place-ditch`. Offered there: surfboard and surf foil, and fins (`kindsOf`, `unfit` in `src/play/main.ts`). Not the lounger: let go of the rope lying down it drags too much for this wave: from 10.1 to 4.4 m/s within 1 s at a face of 4 m, from 7.2 to 3.8 at 2 m (medians of those still on it; 60 degrees, 2 to 5 clock units before the lip, two heights on the face), while the wave runs on at 8.9 and 6.3. Those that do not fall are passed by the crest after some 3 s and then lie still: that is what a long time from 4 clock units off means. None of the starts tried mends it. With a wing one started beside the canal.

The tiled floor (`src/tiles.ts`) is written into the water program of this place alone. It reads no map: the bottom is level. Lanes every 6 m along the canal, a dark row across every 10 m. The water is clear, and no wind blows: of the two finer kinds of ripples, which are only for the light, one is not read at all and the other is at three tenths. The heave stays. The joints of the small tiles fade where the face is steep or the water deep; only the lanes go on up the wave. The mirror is that of smooth water: on a steep face it is not dimmed as elsewhere, and it is less blurred. A moving net of light lies on the floor (`lightNet`), and everything seen through the water sways a little (`sway`), no more in deep water than at 2.5 m. The net is finer over a shallow floor and dimmer close to the eye. Long soft streaks run up the face (`silk`): they only change how much sky the surface mirrors. They come and go in patches of uneven length, or they were brushed metal. The foam has heights (`froth`): bright tops, blue-green hollows. All of these are by eye, sums of sines: not worked out from the ripples, and no picture is read for them. The shape of the water does not change, and the ride knows nothing of it.

The sky has `cloud: -0.4`: below 0 there are no heaped clouds, and the thin streaks grow fewer. No other place uses a number below 0, and nothing changes above it.

### Size

- Width 38 m up to a face of 2 m, then 19 times the face. Water 1.15 m under the edge up to a face of 1.3 m, then 0.9 times the face: the highest water is 0.82 times the face (worker 5). For a big wave the canal is dug deeper; engine, palms and poles keep their size, so one sees how big it is.
- Over a face of 3 m the track climbs on a wooden trestle (3 m and 2.6 times what the face has over 3 m), or the wave would hide the train. The share is 2.4 times the face wide and goes 0.85 times the face down, at most to 0.4 m over the floor. The engine stands 26 m behind the plough, where who rides has it in view. The trestle's height is chosen by eye, not reckoned. Who rides sees the back of the share, with its ribs, and its fore edge: there the spray is thrown up. Before the share the water lies flat; the wave stands behind it.
- On the wall is a dark row of tiles for every metre over still water and a red one at 6 m: a ruler for the wave.
- **How many engines.** Estimate, our own: per metre of canal the wave carries off rho g H²/8 times the width, pulled at the speed of the engine; one old engine gives 750 kW at the hook [chosen]. 2 m at 8.9 m/s: 2. 15 m: some thousands. The sign says the number; at most 40 are drawn, the rest is out of sight.

### Cost

**Only the wave that is ridden is drawn.** The sea always holds the next waves too; here they are 900 s behind one another, kilometres off and below the banks. Their flat water, seen exactly from its edge, lay as a pale row one pixel high across the wave: in 14 of 140 frames with the software renderer (a real chip was not tried), in none since `src/engine.ts` leaves them out. From most places the picture is the same to the pixel.

**Tried and left out: lumps in the white water.** `src/field.ts` gives no lumps (`billows`) to a place whose water is set perfectly smooth, so the white hill behind the lip is smooth here. Let in (size .15, cell .3, keep 1, wide), they left the unbroken face the same to the last bit, but cost some 3 to 5 % more drawing time in the software renderer, and of nine blind votes on three pairs of pictures seven were for the water without them: separate drifts of snow with a grey side, and near the eye a rock with straight edges, as the mesh is too coarse for them. In both versions the lookers missed spray.

**Hold the line.** A switch under the dials, off at first, and a dial for the height, 20 to 60 % of the face, 35 at first; in the address `line=.35`. A level line then lies round the face and along the wall on the unbroken side, at one height over still water for all of the wave (`lineAt` in `src/play/ditch.js`), so it does not go with the player. It ends before the tube and lies on no white water, is half as wide near the eye, and takes light and shade from the water (worker 8's wishes). It costs no program and no picture: a number in the water's and in the wall's. `src/play/holdline.js` only reads the ride: from where he first crosses the line, or comes within 10 cm of it, to the end, for how long, how far from it the water under him kept 90 % of the time, and how steep it was there. Numbers only; there is no scale of good and bad: worker 22 would not sign one, as a thumb that does nothing keeps as near at 2 m as a made-up good hand at 3. His own best stands beside it (`LineBests`): of rides of ten seconds or more on the line, and only of like ones, that is the same size, steepness, lip, height of the line, craft and help; not of a tuned board. Measured with a thumb held still, page's controls, Bite, no help, 60 degrees, one ride each: 4 m, line at 35 %: .15, .17, .2 within 96, 94, 111 cm for 23 s. At 2 m .15, .19, .21 within 34 to 39 cm for 19 to 23 s, but .13 never gets up to it, and a made-up good hand of worker 22's fell after 9 s: so there the dial says that it is hard. Steadiness alone would be no test, for a thumb that never moves keeps a narrow band somewhere.

**The chalk line.** Where somebody got highest there is a line on both walls in red chalk with his name and the height, one for each size of the wave, every 22 m (`src/play/chalk.ts`). What counts is the middle of the board over still water while he stands; a replay and the rehearsal behind the menu count for nothing. It is drawn a second after the ride, never during one, and kept on the device. The words stand under the line where the wall ends too soon; who got higher than the wall has his line at its top and the true figure beside it. It says how high he got, no more: who goes out over the back gets the crest.

Drawn only here. No new target, 2 pictures (256 x 256 salt, 512 x 1020 dial, sign and chalk), 4 programs. Counted: plain 3 draw calls and 11,900 triangles; full 12 and 76,700 at a face of 2 m, 14 and 146,500 at 12 m. Nothing was measured on a phone.

## The slope without a picture

`tools/sheet.mjs`, for node only: water running up a slope that stands still, for the controls and the hull. `new Sheet({ slopes, speed, round, crest, deep })` is a field like any other to the game and the ride; `stand(F, { ahead, heading, high, speed, board })` gives the game with him on it. The words for each are at the top of the file.

- Slopes of constant angle, one or several above each other, with round bends between them: `[[15, 1.5], [40, 6]]` is 15 degrees up to 1.5 m, then 40 up to 6 m. No lip, no foam, no wind; the same along the whole length and for ever.
- The water loses speed uphill as a thrown body does. Below the surface it is the same as on it, which is wrong in tight bends of deep water.
- Start him with `ahead: 1.5`, on the level water before the foot. He falls back, comes up the round foot and settles there by himself: with no thumb he stays for 8 s and more at 30, 45 and 60 degrees. Put straight onto 45 degrees (`high`) he falls within a second: that start is not settled.
- The foot decides how heavy he gets. A radius of 2 m at 10 m/s costs him his legs; left to itself it is as wide as the height allows.
