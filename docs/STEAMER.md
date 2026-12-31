# Steamer Lane

The mellow place: a long right along the cliff at Santa Cruz, for riders who do not want a tube. Measured, said and chosen are kept apart below.

## Measured
- Bottom: slope about 1 in 45 along the way of the waves, from the USGS 1 m survey off the lighthouse. The 3 m line, which the reef line follows: 54 degrees off the crests for the first 180 m, 32 further in, within 11 m of the map (15 m at the far end). The strip of 100 m along the cliff is not surveyed: depth there is an estimate.
- The usual waves break over 2.6 to 4.2 m of water along the whole line, checked on the map. The waterline (`beach`) fits the map within 40 m only: the cliff is ragged. It is drawn 15 m short of the best fit, so that white water fades before the rocks.
- Past the peak, towards the point, the 3.1 m line runs on to seaward: averaged over the width of a crest it lies at x = -9, -12, -20, -38, -27, -40, -53, -67, -72 m at z = -20 to -180, every 20 m, then the water is deep. `back` -0.45 follows it with an rms error of 15 m (mean 8 m) and ends the reef there after 179 m. So the wave breaks along the point first, some 14 s before it reaches the peak, and white water runs one way only. Before, `back` was 2, chosen, and put the break on that side at 1.6 m of water or behind the waterline.
- Way of the waves: swell of 14 to 15 s, bent over that bottom, arrives travelling to 330 to 345 degrees; 340.6 is used.

## Computed
- Sections `steamer-a` and `steamer-b` (tools/sections.mjs): the solver's own runs on a slope of 0.022 over a floor that stays level behind the break. Energy drifts by 0.4%, mass by 1.1%. The wave stands 0.71 of the depth where it breaks, in about 3.1 m of water at 100%, which is the measured 3 m line. The lip is small, thrown 0.11 to 0.15 of the offshore depth in the tank, and lands on the face, not in front of it (before: 0.15 to 0.24). The waves of the field are a mix of the two sections, column by column. So their crests have to stand in the same place at the same clock, or the mix moves in a way neither tank run does: with `L0` 16 for the steep one the water missed the surface by 2.9% of its speed, with 22 by 0.8%.
- Height of the face, trough to crest: about half the unit length: 2.2 m at 100%, 1.1 m at 50%, 3.2 m at 145%.
- Speed: the crest runs at 6.6 m/s. The break runs over the ground at 8.1 m/s for the first 180 m, where the line stands at 54 degrees, and at 12.4 m/s further in, at 32. That is faster than the 5 to 8 m/s first asked for, and follows from the map.
- White water (`bore`, `tumble`, `spread` in tools/sections.mjs): how fast it sinks follows the model of Dally, Dean and Dalrymple (1985) with the decay coefficient 0.17 and the stable height 0.50 of the depth that Dally and Dean give for it (Coastal Engineering 1988, p. 811, https://icce-ojs-tamu.tdl.org/icce/article/download/4267/3948/17955; the 1985 paper itself could not be opened). From 3.1 m of water on a slope of 1 in 45 the crest of 1.94 m goes to 1.79, 1.66, 1.54, 1.43, 1.33, 1.23, 1.14, 1.05 m, 1 to 8 s after the lip lands. Here, mean of seven waves, from 2 s on: 1.55, 1.51, 1.44, 1.37, 1.29, 1.20, 1.09 m. Against the crest each part came from, the white water stands higher in 0.3% of places at 100% and 1% at 145%, by 6% at most. The model gives the height from crest to trough; that the crest over still water sinks in the same proportion is assumed.
- Type of breaker: slope 0.022, height 2.2 m and period 14 s give a surf similarity of 0.26. Below 0.4, taken with the height at the break, waves spill (Battjes 1974, as given in the Coastal Wiki). Battjes' fit, 1.06 + 0.14 ln of that number, puts the height at 0.87 of the depth; the tank run gives 0.71. The scatter between measurements is wide.

## Chosen, without a source
How uneven the wave is (`LINEUP`), kinds of wave and their shares, colours of water and sky, chop, how long foam lasts, lumps in the white water, the crowd, `most` (steepest setting of the peel angle), the longboard's mass, tail and rocker, `spill` (how much sooner than elsewhere the foam starts at the crest and runs down: 0.9 clock units, by eye), how fast the white runs down the face from where the lip lands (0.45 of the unit length per clock unit, WATER_FS). The white water runs on for about 26 s at 4.4 m/s, or until the rocks.

## Riding it
A soft wave carries a rider long before it breaks, and one who drops straight down outruns it, stops in the flat and is left behind. So rides start here further from the lip and more along the wave (EASY in src/play/spots.js), on a longboard. Nothing in the forces on board or rider differs from the other places.
With no thumb on the pad and Learn balance, 32 starts for each of two seeds that were not used for tuning, the middle one, seconds he stands:

| size | towed | paddling |
|---|---|---|
| 140% | 10.8, 11.1 | 11.1, 11.2 |
| 100% | 9.9, 10.4 | 9.8, 9.5 |
| 70% | 8.4, 6.5 | 5.6, 4.8 |
| 50% | 3.4, 4.0 | 3.1, 3.4 |

So about half the starts at 100% reach 10 s. At 50% the wave is hardly a metre and soon runs under him: there he has to pump or paddle. Most rides end because he stops or tips over.
The scout reads only the riding side here (`back` below 0): the other side breaks long before and faster than anybody rides. Every ride goes right. Without `beach` the white water ran on behind the point for ever, the scout took that for a long left and sent nine riders in ten the wrong way.

## Files
`node tools/solve.mjs --only steamer-a,steamer-b`, then `node tools/bake.mjs steamer`, which leaves everybody else's tables alone. The tables are rounded more coarsely than the shared ones (STEP in tools/bake.mjs): 323 kB, fetched only by those who go there.

## Open
In 25 knots the upright front of the broken wave folds by up to 2 cm for a second after the landing, at one slice in a hundred.
The table above is from before the white water was mended. On the longboard, 20 starts for each of two seeds, the middle one: towed 12.3 and 12.5 s with no thumb, 18.0 and 16.8 s with the simulated surfer; paddling 8.0 and 8.0 s, 7.1 and 7.4 s.
No measured peel angle or peel speed of this break was found. Under the foam the lip still falls as one sheet, and a green dome of the crest shows for a moment behind it. The map's own cliff foam and a picture for the card are missing.
