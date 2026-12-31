# Textures that do not repeat

A small tile laid out in a square grid shows the grid from the air: the same bright spot every 6 m, in rows. `src/hex.js` removes the grid.

## How

1. Cover the surface with overlapping hexagons, 1.5 to a tile.
2. Give each hexagon a random place in the tile, from a hash of its number, and show the texture from there.
3. Every point lies in up to three hexagons. Blend them by distance.
4. Averaging independent patterns makes them flatter, which would show the seams. Take away the texture's mean, add the weighted patterns, divide by the length of the weights `sqrt(w1² + w2² + w3²)`, put the mean back. For a random (Gaussian) pattern that keeps the spread exactly.

The usual alternative, a second larger texture over the first, hides the grid under another pattern and leaves it there. This one has no grid to hide.

- Steps 1 to 4: [Heitz and Neyret 2018](https://hal.archives-ouvertes.fr/LJK/hal-01824773v1). They also reshape textures that are not Gaussian; that step is left out here, so for foam the result is close, not exact.
- Sharper weights: [Mikkelsen 2022](https://jcgt.org/published/0011/03/05/paper.pdf). Ours also drop to zero early, so a pixel needs 1.5 reads on average instead of 3.

Read as abstracts and summaries, not in full. The code is our own.

## Where

| Pattern | Tile | Now |
|---|---|---|
| Fine ripples, and the net of light they throw on the bottom | 6 m | hexagons |
| Ripples a board feels | 24 m | hexagons, the same on the CPU (`src/rough.js`), with the slope of the weights included |
| Lumps on the crest and face, 1 to 10 m | 32 m | the same cells with round patches, as straight weights would leave creases (`src/relief.js`) |
| Foam, streaks, torn lip, whitewater | 4 to 80 m | hexagons |
| Rock, sand and forest on land | 23 to 170 m | hexagons |
| Open water: ripples a board feels | 16 m | hexagons, the same on the CPU (`src/sea.js`); before, two grids turned apart, which came back every 16 m |
| Open water: finest ripples | 1.2 and 0.43 m | hexagons, and a grid with bent rows |
| Open water: streaks, foam | 33 x 2.3 m, 2 to 5 m | a grid with bent rows, no read more; it comes back after 64 tiles. The streaks are bent more across, or they came back every 33 m |
| Smallest bubbles in the foam | 2 m | plain |
| Seafloor bumps | 128 m | plain, with a turned second copy in the colour; the height is part of the physics |
| Gullies, cloud shadows | 780 m, 7300 m | plain |

Two more grids went at the same time. Edges between sand and reef followed the 10 m squares of the survey; they now wander inside the square they fall in, so their exact line is invented. The light on the bottom was a product of two noises, which gave blobs; it is now bright where the two add up to nothing, which gives thin closed threads. That is a look, not optics.

## Checks

`node tests/browser/tiling.mjs` compares each pattern with itself one tile further on. 1 is a perfect copy.

| | Plain | Hexagons | Contrast kept |
|---|---|---|---|
| Fine ripples | 1.00 | 0.03 | 99% |
| Felt ripples | 1.00 | 0.02 | 99% |
| Foam | 1.00 | 0.06 | 98 to 100% |
| Whitewater | 1.00 | 0.02 | 99 to 101% |
| Forest | 1.00 | 0.01 | 98 to 99% |

It also checks that GPU and CPU put the same patches in the same places.

Cost of a whole frame on a software renderer: 427 ms before and 423 after from the water, 599 and 833 from the air over the shallows. A phone reads textures much faster than that, so its share should be smaller; not measured.
