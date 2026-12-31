# Open water, gusts and whitecaps

A sea with no breaking wave, the wind on it, and what the same wind does at the four breaks. All of it is a pure function of place and time, like the rest of the engine.

```js
engine.setBreak('open', { ms: 7.5, windDir: 25, fetch: 40 });   // a key of src/places.js; the field is then an OpenSea
engine.field.contact(x, y, z, t); engine.field.contactMany(points, t, out); engine.field.water(x, y, z, t);   // as at a break
const wind = windFor(engine.field);                             // the wing's wind: the same gusts that darken the water
engine.setBreak('pipeline', { wind: 20, windDir: 0 });          // knots; 180 blows out to sea (default), 0 onto the shore
```

| File | Holds |
|---|---|
| `src/gust.js` | the gust field: how much stronger or weaker the wind is at (x, z, t) |
| `src/sea.js` | waves, ripples, and the questions a board or wing asks (`OpenSea`) |
| `src/caps.js` | whitecaps, on CPU and GPU |
| `src/skin.js` | two small maps drawn once a frame: gusts and whitecaps in view |
| `src/open.js`, `src/open.glsl.js` | drawing open water |
| `src/places.js`, `src/seacam.js` | places as data; cameras |
| `src/shore.js` | what wind does to a breaking wave |
| `src/seaviews.js`, `src/seasection.js` | debug views and the Section tab on open water: [Debug](DEBUG.md) |

## The borderline gust

In wind just too light to foil, a rider waits for the whitecaps to arrive, then pumps. For that to be honest, one field drives everything:

| What | Follows the gust field | Delay |
|---|---|---|
| Wind on the wing | at the wing's place and height | none |
| Dark ripples | same place | 2 s (assumed) |
| Whitecaps | same place | 30 s up to 9 m/s, shorter in stronger wind: 11 s at 15 (assumed) |

- 24 quick bands (5-1500 m patches, carried at the 10 m wind) and 12 slow ones (3 to 60 minutes, carried at 1.2 times it; the 1.2 is assumed). Slow spreads come from one-minute airport records.
- Over the hours: spread 12-13% of the mean wind, gust factor about 1.3. **Computed**; both are in the range of wind over open sea.
- **From a board** gusts show as dark bands: the water is about 2% darker for each 1% more wind there (measured in the picture at 7 m/s). From 70 m up it is about 1%, and in 10 m/s or more hardly any.
- Dark water 200 m upwind foretells the wind on a wing by 27 s at 7 m/s (correlation .91). Whitecaps come about 20 s behind the front of a gust (.77): dark water says it is coming, whitecaps say it has arrived.
- **Tested:** a gust seen upwind reaches the viewer when its speed says. Whitecap cover 300 m upwind foretells the wind here: at a 7 m/s mean, the wind turns foilable .52 of the time after the busiest quarter, .17 at any time, and never after the quietest quarter.
- **From 1.5 m above the water at 9 to 13 knots** (looked at in pictures, a gust or a lull 150 m upwind): at 9 knots only darker water and a rare fleck of white; at 11 a dark band with a handful of white flecks just under the horizon; at 13 a dark band with a dozen or so, and none in a lull. The dark is always the clearer sign: at 150 m a whitecap is one or two pixels high.
- **How fast should breaking answer a gust?** After the dark patch, not with it: this is a judgement from the sources below, not something seen on the water. No field measurement of the time from a gust of 10 to 60 s to its whitecaps was found, so 30 s stays **assumed**; 10 to 60 s could be defended for waves of 5 to 30 m in 5 to 10 m/s (reasoned, not measured). *Read*: the paper; *abstract*: only that.
  - Waves grow by .04 +- .02 (u*/c)^2 omega a second in energy (Plant 1982, as given by later authors). At 7 m/s that is a factor e in 100 to 300 s for waves of 1.5 m and 440 to 1,330 s for 4 m (computed). Breaking can settle a few times sooner than that, for it rises steeply with steepness; how many times is not known. In the laboratory waves of centimetres answered at about their growth rate (Uz and others 2003, abstract only).
  - Wind acts on a steep wave directly too, but little: from no wind to a moderate one the threshold of breaking moved by 2%, in groups of waves in a tank (Saket and others 2015).
  - Above 9 m/s falling wind has more whitecaps than rising wind, seen over 2.5 hours (Callaghan and others 2008).
  - Ripples: radar return from the sea lagged the wind by about 2.5 s on average, with spells of more than 20 s and spells the other way round (Zecchetto and others 1999, abstract; it gives neither wind nor waves). Weak support for the 2 s of the dark ripples; it says nothing of whitecaps.
  - In a tank, when wind starts over still water, slopes settle sooner than heights (Zavadsky and Shemer 2018, read). Small young waves; no number for waves of 5 to 30 m.
  - For a quicker answer: current that the wind drives in a thin top layer moves the place where a group of waves peaks more than the push of the wind does, and wind changes where and how hard it breaks (Zou and Chen 2017, computed, abstract). That current may settle faster than waves grow. How much sooner whitecaps would then come is not known.
  - A passing group of waves alone makes high cover two to three times as likely (Malila and others 2022, abstract). So a few new whitecaps do not prove a gust. Whitecaps here come in groups too.
  - So a lag of 4 to 8 s would be a choice for the game, not physics. **To compare:** `?break=open&caplag=8` in a link sets the longest lag in seconds (without it 30, `LAG.most` in `src/gust.js`; more than 30 tells only below 9 m/s). With 8 the lag is 8 s in any wind up to 17 m/s; without it, it is 30 s up to 9 m/s and 11 s at 15, so the difference is largest in light wind. Correlation at 7 m/s of the wind that breaking feels 100, 200, 300 m upwind with the change of wind about to come, before the chance of single whitecaps is added: .32, .43, .50 at 30 s; .40, .51, .58 at 20 s; .60, .68, .71 at 8 s; .73, .75, .75 at 4 s.
- Patches move at one speed for each band and change shape because bands differ. They are not sharper at the front, though real gusts are.

## Waves

48 waves: 8 for swell (up to three trains), 12 about the peak of the wind sea with equal energy, 28 shorter ones down to 2.5 m. Each moves water in circles, so crests are sharper than troughs, and the speed of the water is exactly the motion of the surface. Below, circles shrink with depth.

- **Size** follows wind and fetch by the JONSWAP growth law, stopped at a fully grown sea.
- **Short waves** (2.5 m up to those near the peak) are as steep as lidar found them: saturation rises with the root of the wave number and levels off at .007 (Lenain and Melville 2017, winds to 11 m/s; stronger wind is assumed to follow). The growth law alone gave waves of 3 to 10 m .0028 to .0048 at 15 to 28 knots; now .0050 to .0071. A short fetch was not the reason: a long one gave less still. The waves about the peak give up as much energy, so that the height of the sea stays, and the ripples give up as much slope.
- **Ripples** (.4 to 2.5 m): 28 more in a moving 16 m tile, laid twice at two angles so that the repeats never line up. Finer ones are for the light only.
- **Steepness** of the whole surface follows Cox and Munk; the part longer than 30 cm follows slick measurements. What a pixel cannot show is kept as roughness: it spreads the sun and darkens gusts.
- **Streams:** `current` in a place shortens and steepens waves that run against it, and stops those slower than four times the stream. Made for a river with wind against it.

## Whitecaps

Time and sea are cut into cells. A cell's whole numbers decide if, where and when a whitecap starts, so there is no list to keep and any instant can be asked for.

1. Of five places, two typical wave lengths apart, the start point goes to where the waves run highest just then, and slides to the nearest crest. Steeper crests break more often. So whitecaps come in groups, on the tall waves of a set; how many there are in all does not change.
2. How many break follows the wind there and then: cover W = 3.18e-5 (U - 3.70)^3 up to about 10 m/s, 4.82e-6 (U + 1.98)^3 above (Callaghan and others 2008).
3. The front stands 10 to 60 cm out of the water (chosen: about half the height of the wave that breaks). From a board that is nearly all one sees of a whitecap, so it is drawn: the sea it hides is painted white, and from 15 m off the drawn surface is raised. `contact()` does not know of it.
4. The front runs ahead for .5 to 2 s: a solid arc that tapers, with rounded lobes in front, torn behind, often in 2 to 5 pieces. It leaves a web of foam that stays where it is on the water. As the web ages its holes open and its walls thin out; it does not turn grey. It fades with a time of 1.8 to 3.8 s (field averages: 1.4 to 4.8 s).
5. Crest lengths follow a power law, l^-2.9 from 1.1 m up, cut off at a longest crest that also follows the wind there and then (with the cut they go as l^-2.42 up to 5 m; 2.45 to 2.54 in the pictures below): about 6 m at 15 knots, 10 at 20, 17 at 25. So a gust brings more whitecaps and longer ones. Short, middle and long ones have their own cells; short ones are asked for near the eye only, long ones up to 1.1 km out.

| Wind | Cover, counted | Law used | Monahan and O'Muircheartaigh 1980 | Schwendeman and Thomson 2015 |
|---|---|---|---|---|
| under 3.7 m/s | 0 | 0 | tiny | 0 |
| 6 m/s | .040% | .039% | .173% | .023% |
| 8 m/s | .26% | .25% | .46% | .14% |
| 10 m/s | .77% | .80% | .99% | .42% |
| 14 m/s | 1.97% | 1.97% | 3.11% | 1.68% |

Counted without gusts at 20 separate moments. Published laws differ by several times below 8 m/s. Older ones counted old foam that newer ones leave out. Seen from 260 m straight above, single whitecaps make the picture as white as the law says to within 5% at 6, 8 and 10 m/s, and a quarter less at 13 (medium quality: they reach less far there). That is an average over a picture whose corners lie beyond their reach: right below it is about 1.5 times the law, because thin foam shows brighter than its share.

From about 19 knots foam is also drawn out along the wind in faint, long, thin lace, in thin rows tens of metres long that come and go (compared with the pictures below). They follow the local wind, are light only and are not counted in the cover. Beyond the reach of each class of whitecap, simpler white patches of about its size, torn along their length, take over; as they shrink below a pixel they are drawn larger and fainter, and end as an even whitening. From 260 m to 6 km up the picture stays as white as it is near by, to within about 20%.

### Checked against open data

**Whitecap counts.** Schwendeman and Thomson (2015), University of Washington, CC BY 3.0 US: 119 records in three groups (two of them cover the same cruise), from ships in the North Pacific. The files hold numbers only (measured wind, whitecap cover, waves), no pictures.

| Wind, 10 m | 8.6 m/s | 10.5 | 11.6 | 12.3 | 13.6 | 15.5 |
|---|---|---|---|---|---|---|
| Cover measured, mean | .31% | .62% | 1.16% | 1.24% | 1.17% | 1.88% |
| Law used here | .37% | .94% | 1.21% | 1.40% | 1.82% | 2.57% |

The law gives up to 1.6 times this cover. It is kept: published laws differ by more, and this is one data set. If the sea looks too white at 20 or 30 knots, this is the first number to lower.

**Pictures of the sea with measured wind.** Guimaraes and others (2020), CC BY 4.0: grey stereo pictures from towers 11 to 45 m up. The Adriatic and Black Sea recordings come with wind measured on the tower, 6 to 16 m/s once brought to 10 m. For two Black Sea recordings (BS06, BS07) the wind in the data files is used; the table in the paper disagrees with it.

The sea was drawn from the height and tilt of those cameras, 16 moments a wind, and measured with the same program as the pictures. Real / drawn:

| Recording, wind | White | Patches of .1 m2 or more on 1000 m2 | Of 1 m2 or more | Areas go as A to the power |
|---|---|---|---|---|
| BS07, 8.7 m/s | .33% / .51% | 4.1 / 7.9 | .4 / 1.5 | -1.90 / -1.69 |
| AA01, 10.5 | 1.74% / .79% | 14.6 / 11.5 | 2.9 / 2.0 | -1.69 / -1.64 |
| AA02, 13.1 | 1.67% / 1.02% | 15.6 / 12.1 | 2.4 / 2.2 | -1.76 / -1.61 |
| BS06, 15.6 | 1.90% / 2.04% | 27.4 / 22.2 | 3.7 / 4.2 | -1.86 / -1.62 |

A recording lasts minutes, so its cover is uncertain by a third or so. AA01 is whiter than AA02 in less wind; no law of wind alone gives both. Small patches are a fifth too few in strong wind and twice too many at 8.7 m/s. An older version showed 34 at 15.6 m/s, but 13 of those were dots of its wind streaks, not whitecaps.

**Groups.** Counts of breaking events in small areas, variance over mean (1: scattered at random), real / drawn: BS07 1.9 / .5, AA01 1.0 / .6, AA02 1.9 / 1.1, BS06 1.8 / 1.2 (from 16 moments: these numbers move by some .4 from one try to the next). So in pictures this small the drawn ones are still too even. In squares of 28 m, in steady wind of 8.7, 13.1 and 15.6 m/s, it is .8, 1.6 and 3.0 (without groups: .9, 1.1, 1.5).

### Repeats and known faults

Seen from straight above at 30, 70 and 200 m, at 5, 8 and 12 m/s, the picture was compared with itself at every shift. Nothing stands out at the 16 m of the ripple tile (likeness .08 or less; 1 is a copy).

- Whitecaps from 10, 30 and 100 m up at 25 knots: likeness .14 at most.
- A streak row repeats after 628 m.
- Sun glitter: single sparks show only where a pixel covers less than some 15 cm of water; further off they run together into a smooth bright path. From the drone the change in 1/60 s fell from 12.6 to 1.5 of 255. Close to the water it still changes fast, because the ripples move past.

## Wind at the breaks

Effects are measured from each break's usual wind, so an ordinary day keeps its shape.

| Wind | Breaking | Face | Crest | Water outside |
|---|---|---|---|---|
| Out to sea | up to .1 wave length further in, up to 8% hollower | chop grows a third as fast; bumps on the face down by up to 30% | spray blown back over the wave | almost no whitecaps near shore, more beyond a kilometre or two |
| Onto the shore | up to .15 further out, up to 25% less hollow | chop of 25 knots by the time it blows 20 | crumbles before it throws, little spray | the full number of whitecaps |
| Along the shore | between the two | chop as in `docs/ROUGH.md` | spray drifts sideways | the full number |

The directions are measured: Douglass (1990) found that wind off the land delays breaking and wind onto it brings it on early, in deeper water, as spilling. The sizes are chosen and small. Whitecaps are left off a face about to throw and in the shallows. Gusts darken the finest ripples only; the bumps a board feels at a break do not follow gusts.

## Cost

Counted, not timed. **No phone has been measured.**

| Open water | High | Medium | Low |
|---|---|---|---|
| Triangles | 109,440 | 69,120 | 36,608 |
| Whitecap cells asked, at most (4 corners each) | 17,000 | 16,000 | 9,000 |

- **Each vertex:** 48 waves, 1 texture read within reach of whitecaps. **Each pixel:** 48 waves; 7 texture reads on bare water near the viewer, up to 11 in foam and streaks; far off, foam takes none. Toward the sun two hashes and sines for the sparkle; past the reach of whitecaps, two hashes.
- **Each frame:** ripple tile 256 x 256, gust map 160 x 256 at 36 sines and cosines a texel, whitecap map 512 x 1024 when any gust can raise one. Each cell asked costs 36 gust waves at each of its 4 corners; those that the wind there does not rule out (40% at 15 knots, 74% at 20) then cost 24 waves 9 times over.
- **Against the version before,** whole frames on a software renderer: 3% cheaper at 15 knots, 2 to 7% dearer at 20, two fifths cheaper from a board at 25.
- **From more than 60 m up** the sky is drawn before the sea, over the whole picture, so that the end of the sea can fade into it. The sea reaches 14 km, and further from above 300 m, up to 112 km, with the same triangles.
- **CPU:** one `contact()` about 8-10 microseconds on a shared, loaded machine.

| Added at the breaks | |
|---|---|
| Each vertex | one comparison; with wind onto the shore, one noise value. No texture reads |
| Each pixel | 1 texture read (gusts), 2 while whitecaps are about, 3 foam reads where one lies; one or two arctangents and logarithms |
| Each frame | the gust map; whitecap cells on a usual day: Teahupo'o 0, Mavericks about 650, Pipeline 6,100, Nazaré 11,300. Most are ruled out by the wind before any wave is added up |
| Triangles | none, apart from those cells |

Code: about 32 kB more over the wire, with each file compressed by itself: 29 in new files, 3 in old ones.

## Adding a place

Add an entry to `OPEN` in `src/places.js`. It appears in the app by itself. `wind`, `windDir`, `gust`, `fetch` (km), `swell` (up to three of `{ h, T, dir }`), `current` ([x, z] m/s), `bed`, `water`, `sky`, and `ranges` to narrow a slider. A river with wind against it: short `fetch`, `swell: []`, and `current` against `windDir`.

## Checks

- `tests/gust.test.mjs`, `sea.test.mjs`, `caps.test.mjs`, `shore.test.mjs`: laws and independent sums, never one run against another.
- `tests/seaviews.test.mjs`, `node tests/browser/seaviews.mjs`: the debug views show what the sea and the wind answer.
- `node tests/browser/sea.mjs`: GPU against CPU, gusts dark and more white with more wind as seen from a board, nothing left behind by a visit to a break, smooth sun glitter from a drone, no edge of the sea from 2 km up, far sea as white as near. Waves within .7 mm, ripple slopes .0011, gusts .005 m/s, at most 1 whitecap in 2,500 missing at 7, 10 and 15 m/s. The check of white from a board takes three seas: one large whitecap close by can be half of all the white in eight pictures.

## What is known, and how well

- **Sourced:** growth with fetch, steepness, cover, lifetime range, speed of the breaking front, direction of the shore effects, slow gust spreads.
- **Assumed:** both delays, 1.2 for slow patches, surface drift of 3% of the wind, how short waves answer a gust (mean square slope goes with the 2.6th power of the wind, the top of the published range, so that gusts show).
- **By eye:** colours, sparkle, height of the white fronts, sizes of the shore effects. Compared with weather-service photographs of known wind (Beaufort 3 to 8).

## Not done

- Gusts have no sharp front.
- There is no view from under open water.
- From high up in a gale the change from single whitecaps to simpler patches can still be made out: the patches have no lace.
- The long lens on the beach at Nazaré is too far from the surf for single whitecaps in strong wind.
- Far waves are shifted slightly, for the light only, so that rows do not show; within 40 m they are exact.
- Ripples move up and down only. Whitecaps at the breaks stay put as a wave passes under them.

## Sources

| Source | Used for |
|---|---|
| [Callaghan and others 2008](https://data-ww3.ifremer.fr/BIB/Callaghan_etal_GRL2008.pdf) | cover against wind |
| Lenain and Melville 2017, J. Phys. Oceanogr. 47 | steepness of the waves of 3 to 10 m |
| Plant 1982, J. Geophys. Res. 87 (formula read in [Matsuda and others 2022](https://arxiv.org/abs/2201.07390)); [Saket and others 2015](https://arxiv.org/abs/1508.07702); Uz and others 2003; [Zecchetto and others 1999](https://iris.cnr.it/handle/20.500.14243/208979); [Zavadsky and Shemer 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5912408/); [Zou and Chen 2017](https://doi.org/10.1175/JPO-D-16-0183.1); Malila and others 2022, J. Geophys. Res. Oceans | how fast ripples and breaking may answer a gust |
| Guimaraes and others 2020, stereo pictures, CC BY 4.0 | sizes and numbers of whitecaps, foam web, streaks |
| [Schwendeman and Thomson 2015](https://staff.washington.edu/jmt3rd/Publications/Schwendeman_Thomson-2015-whitecapcoverage.pdf) | cover, and other laws beside it |
| Monahan and O'Muircheartaigh 1980 | cover, to compare |
| Callaghan and others 2012; Kleiss and Melville 2011 | how long foam lasts; how a breaking front grows |
| [Hwang and Wang 2001](https://data-ww3.ifremer.fr/BIB/Hwang_Wang_JPO2001.pdf); Wu 1990; Cox and Munk 1954 | steepness |
| Hasselmann and others 1973 (JONSWAP) | growth with fetch |
| Douglass 1990 (an excerpt only) | wind and breaking |
| [Beaufort photographs, National Weather Service](https://www.weather.gov/mfl/beaufort) | looking only |
