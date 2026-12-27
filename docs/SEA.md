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
- **Tested:** a gust seen upwind reaches the viewer when its speed says. Whitecap cover 300 m upwind foretells the wind here: at a 7 m/s mean, the wind turns foilable .51 of the time after the busiest quarter, .17 at any time, and never after the quietest quarter.
- Patches move at one speed for each band and change shape because bands differ. They are not sharper at the front, though real gusts are.

## Waves

48 waves: 8 for swell (up to three trains), 12 about the peak of the wind sea with equal energy, 28 shorter ones down to 2.5 m. Each moves water in circles, so crests are sharper than troughs, and the speed of the water is exactly the motion of the surface. Below, circles shrink with depth.

- **Size** follows wind and fetch by the JONSWAP growth law, stopped at a fully grown sea.
- **Ripples** (.4 to 2.5 m): 28 more in a moving 16 m tile, laid twice at two angles so that the repeats never line up. Finer ones are for the light only.
- **Steepness** of the whole surface follows Cox and Munk; the part longer than 30 cm follows slick measurements. What a pixel cannot show is kept as roughness: it spreads the sun and darkens gusts.
- **Streams:** `current` in a place shortens and steepens waves that run against it, and stops those slower than four times the stream. Made for a river with wind against it.

## Whitecaps

Time and sea are cut into cells. A cell's whole numbers decide if, where and when a whitecap starts, so there is no list to keep and any instant can be asked for.

1. The start point slides to the nearest crest. Steeper crests break more often.
2. How many break follows the wind there and then: cover W = 3.18e-5 (U - 3.70)^3 up to about 10 m/s, 4.82e-6 (U + 1.98)^3 above (Callaghan and others 2008).
3. The front stands 10 to 60 cm out of the water (chosen: about half the height of the wave that breaks). From a board that is nearly all one sees of a whitecap, so it is drawn: the sea it hides is painted white, and from 15 m off the drawn surface is raised. `contact()` does not know of it.
4. The front runs ahead for a second or two, then leaves foam that the water carries and that fades with a time of 2.3 to 4 s (field averages: 1.4 to 4.8 s).

| Wind | Cover, counted | Law used | Monahan and O'Muircheartaigh 1980 | Schwendeman and Thomson 2015 |
|---|---|---|---|---|
| under 3.7 m/s | 0 | 0 | tiny | 0 |
| 6 m/s | .040% | .039% | .173% | .023% |
| 8 m/s | .28% | .25% | .46% | .14% |
| 10 m/s | .88% | .80% | .99% | .42% |
| 14 m/s | 2.08% | 1.97% | 3.11% | 1.68% |

Whitecaps break at 2 to 3 m/s, as measured in the open sea (2 to 3.5), and are about twice as long as they are deep.

Counted without gusts, over 2 to 45 km2 a wind, at 20 separate moments. Published laws differ by several times below 8 m/s. Older ones counted old foam that newer ones leave out. The whiteness of the drawn picture is within 20% of the law at 6, 8, 10 and 13 m/s.

From 12 m/s foam is also drawn out in streaks along the wind (by eye). They are light only and not counted in the cover. In a gale there are more whitecaps than can be asked for one by one; beyond their reach (about 350 m at 18 m/s) simpler white patches with the same mean cover take over, and further off an even whitening.

### Checked against open data

**Whitecap counts.** Schwendeman and Thomson (2015), University of Washington, CC BY 3.0 US: 119 records in three groups (two of them cover the same cruise), from ships in the North Pacific. The files hold numbers only (measured wind, whitecap cover, waves), no pictures.

| Wind, 10 m | 8.6 m/s | 10.5 | 11.6 | 12.3 | 13.6 | 15.5 |
|---|---|---|---|---|---|---|
| Cover measured, mean | .31% | .62% | 1.16% | 1.24% | 1.17% | 1.88% |
| Law used here | .37% | .94% | 1.21% | 1.40% | 1.82% | 2.57% |

The law gives up to 1.6 times this cover. It is kept: published laws differ by more, and this is one data set. If the sea looks too white at 20 or 30 knots, this is the first number to lower.

**Pictures of the sea with measured wind.** Guimaraes and others (2020), CC BY 4.0: grey stereo pictures from towers 11 to 45 m up. The Adriatic and Black Sea recordings come with wind measured on the tower, 6 to 16 m/s once brought to 10 m. Two Black Sea recordings (BS06, BS07) disagree with the table in the paper and may be swapped: not used. No picture from this set has been compared with the engine yet.

### Repeats and known faults

Seen from straight above at 30, 70 and 200 m, at 5, 8 and 12 m/s, the picture was compared with itself at every shift. Nothing stands out at the 16 m of the ripple tile (likeness .08 or less; 1 is a copy).

- From about 200 m up, whitecaps look like stamped diamonds, too even in size. Real ones range from small to very long.
- From a board, 15, 20 and 25 knots do not yet look clearly different.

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
| Whitecap cells asked, at most (4 corners each) | 26,000 | 16,000 | 9,000 |

- **Each vertex:** 48 waves, 1 texture read within reach of whitecaps. **Each pixel:** 48 waves; 7 texture reads on bare water near the viewer, up to 12 in foam and streaks. Toward the sun two hashes and sines for the sparkle; past the reach of whitecaps, two hashes.
- **Each frame:** ripple tile 256 x 256, gust map 160 x 256 at 36 sines and cosines a texel, whitecap map 512 x 1024 when any gust can raise one. On open water every cell asked is worked out in full, at each of its 4 corners: 36 gust waves, then 24 waves 5 times over. The early test that saves work at the breaks saves nothing here.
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
- `node tests/browser/sea.mjs`: GPU against CPU, gusts dark and more white with more wind as seen from a board, nothing left behind by a visit to a break. Waves within .7 mm, ripple slopes .0011, gusts .005 m/s, no whitecap missing at 7, 10 and 15 m/s.

## What is known, and how well

- **Sourced:** growth with fetch, steepness, cover, lifetime range, speed of the breaking front, direction of the shore effects, slow gust spreads.
- **Assumed:** both delays, 1.2 for slow patches, surface drift of 3% of the wind, how short waves answer a gust (mean square slope goes with the 2.6th power of the wind, the top of the published range, so that gusts show).
- **By eye:** colours, sparkle, height of the white fronts, foam lace, streaks, sizes of the shore effects. Compared with weather-service photographs of known wind (Beaufort 3 to 8).

## Not done

- Gusts have no sharp front.
- Debug arrows, slice and the Section tab do not work on open water, nor does a view from under it.
- From high up in a gale the change from single whitecaps to simpler patches, and from those to an even whitening, can still be made out.
- The long lens on the beach at Nazaré is too far from the surf for single whitecaps in strong wind.
- Far waves are shifted slightly, for the light only, so that rows do not show; within 40 m they are exact.
- Ripples move up and down only. Whitecaps at the breaks stay put as a wave passes under them.

## Sources

| Source | Used for |
|---|---|
| [Callaghan and others 2008](https://data-ww3.ifremer.fr/BIB/Callaghan_etal_GRL2008.pdf) | cover against wind |
| [Schwendeman and Thomson 2015](https://staff.washington.edu/jmt3rd/Publications/Schwendeman_Thomson-2015-whitecapcoverage.pdf) | cover, and other laws beside it |
| Monahan and O'Muircheartaigh 1980 | cover, to compare |
| Callaghan and others 2012; Kleiss and Melville 2011 | how long foam lasts; how a breaking front grows |
| [Hwang and Wang 2001](https://data-ww3.ifremer.fr/BIB/Hwang_Wang_JPO2001.pdf); Wu 1990; Cox and Munk 1954 | steepness |
| Hasselmann and others 1973 (JONSWAP) | growth with fetch |
| Douglass 1990 (an excerpt only) | wind and breaking |
| [Beaufort photographs, National Weather Service](https://www.weather.gov/mfl/beaufort) | looking only |
