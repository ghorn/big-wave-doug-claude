# Teahupo'o

What was measured off film, what was solved, and what was set by eye. Two films from boats in the pass: a day in May 2013, and the very big day of July 2022. No frame of either is in this repository.

## Measured, by eye, off frames

H is crest to foot where the wall first stands upright. Lengths carry at least 15%, because the only scale is crouched riders taken as 1.2 to 1.5 m tall. Both films are slowed down: falling pieces of lip put 2022 at 1.5 to 2 times, 2013 at up to 5 or 6 times.

| | 2013 | 2022 | Solved: everyday / heavier |
|---|---|---|---|
| H, m | 7 to 9 | 8 to 10 or more | 7, times the size slider |
| Opening, tall, H | 0.55 to 0.65 | 0.5 to 0.6 | 0.60 / 0.54 |
| Landing to back wall, H, seen aslant | 0.75 | 0.6 to 1.0 | throw 0.96 / 1.15 |
| Lip a quarter to three quarters along, H | 0.15 to 0.25 with its foam | 0.2 to 0.35 with its foam | 0.11 to 0.04 / 0.19 to 0.08, water alone |
| Foot below the sea in front, H | 0.25 to 0.35 | about 0.2 | 0.23 / 0.31 |

The foot is the weakest number: it hangs on how high the camera stood. On film the heavier day has the shallower foot, in the solves the deeper one.

One wave, in this order: a low wide slot under a crest that rises along the wave; an almond; a tall round cave, partly shut by foam with light coming through; a bean; a small window against the wall that shuts. The crest rises 10 to 25% of H towards the shoulder and dies suddenly in the pass. The broken water behind stands as high as the crest or higher.

## Solved

Both sections are tank runs (`tools/sections.mjs`), chosen from a search over the bed and the swell, and nothing is bent before the lip lands. Before, the lip was 0.05 H thick or less over most of its length and the tube 0.7 H tall. Energy drifts by 0.23% and 0.05%, and the volume by 0.8%.
The lip is still thinner than on film if the foam is left out of both, by perhaps a third in the everyday section. It lands in the trough, 0.89 and 0.94 of the way down.

## Set by eye

- **The crest curls round the reef.** `lead: [75, 150]` in `src/breaks.js`: beside the pass the crest runs ahead of the swell's line, by 25 m at 90 m from the peak and 53 m at 150 m. With 50 or 35 m in place of 75 the round cave never opens towards the boat. Water there is deeper, so waves do run ahead; how far is a guess. This, not a change of section, turns the opening from a slot into a round cave and then a bean, as the tube swings round to face the boat. The line where the lip lands stays over 5 to 11 m of water, about as before ([floor](FLOOR.md)), and at 45 degrees it is closer to the real edge of the reef.
- **The wave does not close out at the end.** It peels at one angle until the reef ends (`reach`), so the length of lip in the air ahead of the landing goes from 4 H at the start to about 3 H and then to nothing over the last 1.5 seconds, as on both films. With the earlier `fast` and `after` the last 40 m fell together: 6 H of lip in the air at 7 seconds, 9 H on a West bowl, and a smooth flap in place of the shutting window. The kind called Too west still closes out.
- **The Channel camera is a boat** 222 m along the reef that turns with the wave and zooms to keep it one size. It gives way if the wave would reach it.
- **The sun** stands where it does at five past ten, solar time, in mid-May (computed from the latitude): over the land and on the face. The old one belonged to a December afternoon.
- **Light in the tube.** Under a landed curtain no sky is seen, so the usual sky light is taken away and only light through the curtain put back: half of what sun and sky put on its outside, dimmed colour by colour by the water. Foam at the far end takes most of it, so it is a turquoise window. The roof takes little and stays dark. With the sun behind the wave nothing falls on the outside and the inside goes nearly black. Nothing in it is switched on by hand, but the half and the length of water are by eye. All breaks have it.
- **The smooth face** (`glass: 1`): fine lines drawn up from the trough in place of streaks of foam. They sit in the coordinates that move with the water. It also mirrors higher, darker sky at a glancing look, because the ripples seen there are the ones leaning to the eye. For rougher faces leave `glass` at 0.
- **White water where the lip lands** now also starts down in the trough, which here is below sea level; it used to start at sea level and left a clear green hump. All breaks have this.
- **Colour:** clear, blue to teal, turquoise where thin. The 2013 film is graded violet; that was not copied.

**Cost.** The light in the tube reads no texture; it is about 60 multiplications and additions and one `exp` per water pixel, by count of the source. The smooth face reads three texels where the streaks read six. Not measured on a phone.

## Not there

- Shallow reef in front of the wave is laid bare by the solved trough, more than before ([floor](FLOOR.md)). It is drawn wet, but a board there has no water under it.
- The broken water behind stays a little below the crest, without the high round billows of both films.
- Mist does not fill the tube at the end.
- The heavier day is a bigger, thicker wave of the same kind (West bowl), not a different reef.
