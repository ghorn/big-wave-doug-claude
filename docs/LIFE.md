# Birds and a sea lion

`src/life/birds.js`. Who lives where is from sources; how many, how often and exactly where is chosen by eye.

| Place | Who | Known from |
| --- | --- | --- |
| Steamer Lane | California brown pelicans in a file along the wave; now and then the head of a California sea lion | Plunge-diving pelicans and gulls along West Cliff [1]; sea lions on the rock off the point [2]; a sea lion taken in at Steamer Lane [3] |
| Mavericks | Gulls, as western gulls look | Western gulls and brown pelicans at Pillar Point [4] |
| Nazaré | Gulls, as yellow-legged gulls look | Recorded for the coast Aveiro to Nazaré [5] |
| Pipeline, Waimea, Jaws | Great frigatebirds high up, a female with a white breast among them; one or two brown boobies low over the waves | Both on a list from Mokulē'ia on the same shore of O'ahu [6]; frigatebirds soar along Hawai'i's coasts [7]. For Jaws no list was found: the same birds as the state's |
| Teahupo'o | One great frigatebird, one or two brown boobies | Both breed on Tetiaroa, and boobies from there were followed feeding round Tahiti and Mo'orea [8]. Nothing was found for Teahupo'o itself |
| Open water | Nobody | Nothing was looked up |

## How they fly

Pelicans off California follow the crest of waves just outside the surf, over the steep part of the front where the water pushes the air up. They keep from a few centimetres to about two metres above it and hardly beat their wings; as the wave begins to break they peel off upwards and glide down to the next one [9]. So it is here:

- The place is on the front, 0.68 of the wave's length scale before its crest, about 1 m above the water. The water is only read, never moved.
- 3.2 s before the wave breaks there, they rise and glide out to the next one. At Rincon 7 s, by eye: with 3.2 they flew on the open shoulder of the wave he was riding, just where the views from in front stand, and in a quarter of the pictures of such a meeting one covered him. Now they are on the wave behind him, and still a function of time and wave alone. A free camera may meet one.
- How fast the water below them comes up, wave speed times slope, is the lift they have. From 1 m/s up they hold their wings still, below 0.45 m/s they beat and glide in turn, as described in [10]. The two limits are estimates, a glide ratio of about 15 at that speed; that the beating runs down the file is by eye.
- Speed through the air 13.4 m/s, the cheapest one for the distance in [9]; the wave's own speed is part of it.
- Boobies are flown the same way. That they use waves so was not found in a source; that they fly low over the sea near shore was [7].
- Gulls and frigatebirds go round a closed line at a steady speed through the air, so they are fast over the ground with the wind and slow against it. All lean as far as the turn takes: tan(lean) = sideways acceleration / g.

Beats a second follow Pennycuick's rule from weight, span and wing area [11]: pelican 2.5, gull 3.3, booby 3.4, frigatebird 2. An old count for the brown pelican, 2.3 to 2.5, is quoted in [12] (also seen only in a search extract, without its unit).

Spans, tip to tip: pelican 2.1 m [9], gull 1.4 m (western 1.2 to 1.44 [13], yellow-legged 1.2 to 1.55 [14]), booby 1.5 m (1.32 to 1.55, seen only in a search extract; the page could not be opened [15]), frigatebird 2.2 m [7]. Wing areas other than the pelican's, colours and the shapes of the bodies are by eye.

## Cost

One mesh for all, one draw call. A bird is 276 to 278 triangles, a pelican or the sea lion 364; at most some 2,900 are sent at once. Everything is a pure function of the time and the wave: the same moment shows the same birds, and nothing is stored but what can be found again. The path is a smooth line through points 0.6 s apart, so most frames ask the wave nothing.

The program and the mesh are made a piece a frame, one bird at a time, while the picture already moves, before the first bird is seen. Nothing at low quality, under water, over open water, or with "Birds and a sea lion" off in the graphics options (`?gfx=-birds`).

## Not there

No shadows or mirror images on the water, no diving, no landing, no calls. They do not flee from a rider; one that would fly through him goes over him. The sea lion does not know where surfers sit.

## Sources

1. [Santa Cruz Bird Club: Municipal Wharf and West Cliff Drive](https://santacruzbirdclub.org/birding-in-santa-cruz/birding-guide-to-santa-cruz-county/mid-county-coast/santa-cruz-municipal-wharf-and-west-cliff-drive/)
2. [California State Parks: Lighthouse Field](https://www.parks.ca.gov/?page_id=550)
3. [Marine Mammal Center: a patient from Steamer Lane](https://www.marinemammalcenter.org/patients/csl-17342)
4. [Audubon California: Pillar Point](https://ca.audubon.org/node/17546), [Bay Nature](https://baynature.org/?p=141713)
5. [BirdLife: Aveiro to Nazaré](https://datazone.birdlife.org/site/factsheet/aveiro--nazaré-iba-portugal)
6. [eBird: Mokulē'ia](https://ebird.org/region/L1391036/bird-list?yr=cur)
7. [Hawai'i Birding Trails: great frigatebird](https://hawaiibirdingtrails.hawaii.gov/bird/great-frigatebird/), [Hawai'i DLNR: brown booby](https://dlnr.hawaii.gov/wildlife/birds/a-brown-booby/)
8. [Tetiaroa seabird survey, 2009](https://www.stat.auckland.ac.nz/~jrussell/files/rep/Tetiaroa_Jul09_en.pdf), [Tetiaroa Society](https://www.tetiaroasociety.org/programs/research/baseline-seabird-studies)
9. [Stokes and Lucas 2021, Wave-slope soaring of the brown pelican](https://pmc.ncbi.nlm.nih.gov/articles/PMC7983403/)
10. [Hainsworth 1988, Induced drag savings from ground effect and formation flight in brown pelicans](https://cob.silverchair.com/jeb/article/135/1/431/5448/Induced-Drag-Savings-From-Ground-Effect-and)
11. [Pennycuick 1996, Wingbeat frequency of birds in steady cruising flight](https://cob.silverchair.com/jeb/article-pdf/199/7/1613/3391219/jexbio_199_7_1613.pdf)
12. [The Condor 50: 148](https://sora.unm.edu/sites/default/files/journals/condor/v050n04/p0148-p0151.pdf)
13. [All About Birds: western gull](https://allaboutbirds.org/guide/Western_Gull/id)
14. [Earthpedia: yellow-legged gull](https://earthpedia.earth.com/animal-encyclopedia/chordata/laridae/larus-michahellis)
15. [Encyclopedia of Life: brown booby](https://api.eol.org/pages/45509072/articles)

# Dolphins

`src/life/dolphins.js`; tests in `tests/dolphins.test.mjs`. `?dolphins=1` in the address of the game or of the wave lab gives a day with them.

## When and where

The draw is made on coming to a place, not for each ride: about one visit in six has dolphins, and never two running. They stay about until he goes elsewhere; coming back is a new draw. Nothing says so. Each ride of such a day shows them at other spots and times (the number `pod` in the ride's plan, so a film and a replay show the same ones; an older ride has none). One in six is a choice for the game, not a measurement: in Santa Monica Bay they were met on 57 % of the surveys [D2], off the west coast of Tahiti on 73 % of the days [D4].

| Place | Kind | Group here | What is known |
|---|---|---|---|
| Rincon, Steamer Lane, the Wedge | bottlenose | 4 to 9 | coastal ones keep within 1 km of the shore, mostly 500 m [D1]; groups of 8.8 on average inshore [D2] |
| Mavericks | bottlenose | 3 to 6 | the same coast; nothing found about the place itself |
| Sunset, Pipeline, Waimea | spinner | 7 to 12 | small schools near Waimea Bay [D3]; Sunset and Pipeline: same shore, not found by name |
| Jaws | spinner | 6 to 10 | Hawaii; nothing found about the place itself |
| Teahupo'o | spinner | 8 to 12 | Tahiti's west coast: 37 to 63 together, about 400 m off [D4]; the place itself not found |
| Nazaré, open water | common dolphin | 8 to 12 | sightings off Nazaré 2007 to 2008 [D5] (extract only) |

Schools of spinners and common dolphins are larger in nature; twelve is the most that is drawn.

## What they do

- **In the face.** Norris and Dohl saw spinners race down the front of waves off Kona, sometimes staying wholly within the wave, in groups under a dozen [D3]; Würsig and Würsig saw bottlenose dolphins ride the crests in the surf line much as surfers do [D6]. Here one or two groups of one to four ride more than eight waves in ten for 2.6 to 7.5 s, within 50 m of the peak on one side and 40 m on the other. They are 0.3 to 0.4 m under the surface, so that the fin is out, and every 4 to 5.4 s the back comes through as well. They do so only where the wave runs hardly faster than 11.2 m/s, about the top speed measured before leaps [D7]; where a swell is still faster further out they join it later. So nobody rides Mavericks, Waimea, Jaws or Nazaré. They turn out 2.3 s or more before it breaks, dive and let the wave go on over them. That they leave so, and so early, was not found in a source.
- **The pod outside.** Slow travel in a tight formation, 10 to 15 m across and 50 to 75 m long, near shore [D6]; 1.2 to 2 m/s [D2, D6]. It passes outside of the line where the waves break. Where a wave stands up they swim through under its crest and not up and down with it.
- **Breath.** Every 7.5 to 10 s, a roll of 3.9 s with a puff; one in four times they stay down. Bottlenose dolphins breathe every 10 to 40 s, about every 6 s near boats [D8]. Each breath of a near one is heard once (`puff`, docs/SOUND.md). A leap is one in about eighty, more in a bout, and none within some 13 m of him. Spinners turn about their length as they leap: up to seven times in nature, about 1.25 s in the air [D10]; here three or four times.
- **At sea.** A pod is on its rounds somewhere within a few hundred metres. Up to four come over to who is under way, from ahead, run along for one to two minutes and peel off to the side: at the bow of a boat, 8 m or more ahead of an e-foil and 13 m or more ahead of a wing or foil, close to the line he takes, where the upright picture shows them. They come where he does between about 2 and 11 m/s, on three outings of five minutes in four in a count of 24. That dolphins ride bows is well known, and measured on dusky dolphins [D11]; for common dolphins no figures for how long and how fast were found, so these are by eye. At a bow they do not leap.
- **They keep away from him** and from the others in the water: whoever comes within about 4 m of one, on a board or on the ski that tows him, has it go down, and so does whoever is in the 20 m of face ahead of him. They are never pushed and never push: the ride is the same to the last bit with and without.

## What can be seen of them

The view from in front looks along the wave, nearly level with the water: a body half a metre down is lost in the mirror of the sky, and his own wave hides whatever is outside of it. What it does show is the water behind him while he is towed in, and the open water once the ride is over. So on a day with dolphins his own ride has them there:

- **Behind him.** Three to five jump one after the other as the swell that will be his lifts them, 15 m and more behind him (at some places 26), while it is still far outside. They need not keep up with it, so they do this where it is too fast to ride as well. The numbers `jump`, `back` and `few` say where and how often for each place, so that they are in the upright picture and not behind its buttons.
- **On his wave**, where a dolphin keeps up with it: one group in the face, behind him, never in the face he is coming to.
- **After it** the pod passes where such a ride ends, outside of what breaks there, with two bouts in which one jumps and others with it.

That is staged for the player: that it happens on so many rides, and just then, is a choice and not nature. Counted with the game's own upright cameras, the surfers who sit there and the buttons, on 30 days with one towed ride at each place at the size it starts with: at least half a second of something large enough to tell, in 67 to 87 % of the rides, 0.9 to 3.2 s on average. Mostly in the tow, hardly ever in the ride itself. Other sizes, starts and views were not counted. Pictures of the game at such moments were looked at for Sunset, Jaws, Waimea, Mavericks, Nazaré, the Wedge, Pipeline and Teahupo'o.

Lengths 2.7 m, 1.85 m and 2.05 m; fins after measurements of a 2.9 m bottlenose [D9]. The tail beats with speed over length, at a Strouhal number of 0.2 to 0.3 [D7]. Colours, the shapes between the measured points and the size of the puff are by eye.

## How they are drawn

Under water a body is drawn at the place where it is seen from above, bent by refraction at the water surface over it, and faded by the place's own water and by the mirror of the sky, all of it from 1.5 to 2.6 m down; the ocean's program knows nothing of them. One mesh, one draw, 2,900 triangles each, made while loading. On such a day the paths take 0.1 to 0.25 ms a frame on the machine they were made on (not a phone); single frames 2 to 15 ms, when a new wave is asked for the first time. Who is beside the picture and too far to be heard is not worked out. The water over each is asked every 0.08 s of the ride's clock, beyond 60 m every 0.2 s, and a line drawn between. Nothing is made or asked on any other day, at low quality, or with "Birds and a sea lion" off; nothing is drawn under water.

## Sources

- D1 [Keener and others 2023](https://cascadiaresearch.org/files/Keener_etal_2023.pdf)
- D2 [Santa Monica Bay, Journal of Cetacean Research and Management](https://journal.iwc.int/index.php/jcrm/article/download/761/484/4494)
- D3 [Norris and Dohl 1979, the Hawaiian spinner dolphin](https://spo.nmfs.noaa.gov/sites/default/files/pdf-content/1979/774/norris.pdf)
- D4 [Gannier 2006](https://www.cetaces.org/wp-content/uploads/2009/07/Gannier06_Sl.pdf)
- D5 [OBIS-SEAMAP, Nazaré 2007 to 2008](https://seamap.env.duke.edu/dataset/726/html), seen only in an extract
- D6 [Würsig and Würsig 1979](https://spo.nmfs.noaa.gov/sites/default/files/pdf-content/1979/772/wursig.pdf)
- D7 Fish and Rohr on speed and tail beat, seen only in extracts
- D8 [Breathing near boats](https://pmc.ncbi.nlm.nih.gov/articles/PMC11615280/)
- D9 The Mammals of Texas, seen only in an extract
- D10 [Fish, Nicastro and Weihs 2006](https://health-sciences.wcupa.edu/sciences-mathematics/biology/fFish/documents/2006JEBSpinner.pdf) for the turns, Hester and others 1963 for the time in the air; both seen only in extracts
- D11 [Bow-riding dusky dolphins, 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11615280/)
