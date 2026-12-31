# Character models

State: plan and tools; no rider has been changed yet. **[M]** measured here, **[S]** read at the source, **[2]** from a search summary, not read at the source, **[E]** estimated.

## What makes today's riders look cheap

Seen as a portrait of 400 px, as a whole figure, and in a ride at Steamer Lane (400 x 720, he is 9.3 m from the eye).

All of them:

- **Balls and cones melted together.** No bone under the skin: no edge of the eye socket, no wing of the nose, no groove from nose to lip, no edge of the jaw. The shoulders are one inflated tube. Fabriel, Ryan, Thomas and Doug have the same head at different widths.
- **Eyes set on, not in.** White as bright as paper, no wet line, no corner of the eye, no shadow from the lid; so they stare.
- **Mouth drawn on.** The red of the lips is flat paint with a hard end. Nostrils are dark spots.
- **Skin is one colour with a gloss.** Pores and spots come from noise and are the same everywhere. Ears do not glow, noses and cheeks are hardly redder.
- **Hair is a carved lump** with stripes like wood, a hard edge on the forehead, and triangles sticking out of it.
- **Clothes are paint on the body.** Lycra and neoprene shine like balloons; no thickness at neck and cuff, no folds at the elbow, armpit, hip or knee.

Each of them:

| Rider | Worst of all |
|---|---|
| Doug | the smooth pink skull and the slab of a jaw; no hair to speak of on top, a smudge at the side; shirt cut off at the neck without a collar that stands |
| Laird | beard and brows are lumps with spikes; the yellow yoke is a cone |
| Ryan | hair like tree bark; brows like slugs |
| Ella | a doll: eyes too large and too open, hair like a cap of plastic straw, shoulders pointed upward |
| Fabriel | stubble is a stain, hair is painted wood, teeth a white line |
| Thomas | black smears for upper lids; the hair stops as if cut with a knife |
| Savannah | the best of them, for the glasses hide the eyes; the hair is carved |
| Brent | beard like a mop of slate, brows lying on the glasses |
| Eleanor | a grown-up's scowl on a small head; eyes that stare. She should look like a glad child |

In the ride he is about 110 of 720 px high, some 330 real pixels on a phone with three to one [M]. There shape, posture, folds and hair outline count; pores do not. The close-ups are the picker, the pause, replays and the end of a ride.

## The route

1. A sculpted base of a human with good topology, CC0. Best guess: the realistic bodies of Blender Studio's Human Base Meshes (CC0, 49 MB [2]; the pages refuse automatic readers, so what is in it must be looked at after the download). Second: the MakeHuman base mesh, whose core assets are "shared under Creative Commons, CC0" [[S]](https://static.makehumancommunity.org/about/license.html), with many ready morphs, but softer and more generic. Its program code is AGPL and GPL: none of it goes into the repository.
2. Blender without a window, by scripts that are kept in `tools/`: move the base onto **our** joints, shape each rider, sculpt, dress, bake.
3. Our own file, our own shader. No library.
4. If there is no permission for downloads: the same steps 2 and 3 with a head sculpted by our own code, at a tenth of a millimetre, baked in the same way. It gets a good part of the way for heads. It will not reach the hands, the ears and the folds of a real sculptor's base.

### Budget for one rider

| | Close (menu, pause, replay) | Ride | Far | Today |
|---|---|---|---|---|
| Triangles, hair too | 30 000 | 8 000 | 2 000 | 24 100 to 26 400, 4 600 to 5 200, 1 900 to 2 500 [M] |
| Maps | head 1024² x 2, body 1024² x 2, hair 512² | the same, smaller steps of them | none | none, one print for Doug |
| Graphics memory | 24 MB as plain RGBA with its smaller steps [E] | same | | about 1 MB |
| Download | 900 kB: mesh 350, maps 550 [E] | | | 237 to 305 kB [M] |

- Why 8 000: at 330 real pixels he covers some 30 000 pixels. Google's guide says to keep a triangle above 10 pixels, to halve with each level, and to put small detail in maps [[S]](https://developer.android.com/games/optimize/geometry). Today's full mesh in a close ride is already past that.
- Time: at most 0.3 ms more of graphics time in a ride. Today's look works out noise many times a pixel; reading maps may well cost less. Neither is measured, and only a phone can tell.
- Only the chosen rider is fetched, as now. Shape first, maps after; he can be ridden before his maps are there.

### What could fail

- Uncanny in-between: a realistic head with poor eyes is worse than today. So a head must pass the eye of the user before a second one is begun.
- The bones are ours, and the base has other proportions: elbows, hips and shoulders may pinch. Checked on every pose of `figure.html`.
- Hair cards need see-through edges, which cost twice on Apple's chips when they discard. In the ride: a solid shape with few cards.
- Clothes over a moving body cut through it. The body under them is taken out, as now.
- Memory on old phones: then 512² maps.
- The impact vest, Ella's cape, glasses and things in the hand are fitted to today's bodies and must be fitted again.

## Skinning, and the proof that no ride changes

The ride (`src/ride/`) knows no figure: it has its own masses and lengths. The figure gets a pose, solves its bones (`Figure.pose`), and only then draws a mesh hung on them. The new mesh is made in the same rest pose on the same `BONES`, at most four shares a corner. So `makeRig`, `aim`, `solve` and the ride are not edited at all. Where a body must be wider, the mesh is, never the bone.

Two checks, both against the tree before the change:

- `node tools/bitride.mjs OLD NEW`: every number of every ride, after every step, to the last bit (3 minutes).
- `node tools/bitpose.mjs OLD NEW`: nine riders, both stances, eight ways of standing, lying and falling, 600 steps each: every bone, mood and wind to the last bit (13 s). [M] 144 of 144 for the tree as it is.

## Order

Doug, head and shoulders. He is the first rider everybody sees, has little hair, and his glasses are kind to the eyes, so it is skin and bone that are tried. Then Ella's head: hair and a young face are the hard part. Bodies after two heads are good.

## The new Doug

On trial: seen only with `?doug=new` in the address of play.html or figure.html; the game's own Doug is unchanged. If one of his files does not load, today's Doug comes in his place. Pictures, today beside new: `drafts/models/doug-head-before-after.webp`, `doug-body-before-after.webp`, `doug-ride-distance.webp`.

- `figure-heads.html` turns both heads together.
- `figure-speed.html` measures all four, Doug and Ella, today's and new: one tap, about a minute. The same stands at the end of Run everything (`src/play/figurebench.ts`). At ride distance eight stand side by side: in one place, as an earlier form had them, Apple's chips would have worked out only the last one of today's Doug, but all of the new one, whose shader throws pixels away.

His head and clothes are sculpted in code. His forearms, hands, legs and feet are the CC0 base mesh of MakeHuman (see the table of sources below), as an older, heavy man, laid on the bones he always had and as stout as today's Doug [the mix of its shapes and the added fat are estimated by eye]; and his meshes and maps are made from that by `node tools/models/doug.mjs`, in about three minutes (`mesh`, `head`, `limbs`, `cloth` make only a part):

- `doug-head.mjs`, `paint-doug.mjs`: the head.
- `figure.mjs`, `hand.mjs`, `foot.mjs` (kind `man`) make `figure-man`, `hand-man` and `foot-man.bin.gz` from the base; they run only when the base's files are at hand. `doug-body.mjs`, `paint-limb.mjs`: arms and legs from them, with veins, kneecap and nails sculpted on. A hand and a foot are drawn from the base's own mesh, with its rings round every finger, and reach a little into arm and leg. Every finger and toe has its own place on the map. Left and right share their maps.
- `doug-body.mjs`, `paint-shirt.mjs`, `paint-pants.mjs`: shirt and shorts with folds. The print is still drawn by doug.js. Folds of two kinds: those that are always there, in the normal map, and those of the pose, as heights in `doug-cloth-move.webp` (bent forward, chest turned, leaning, hips bent). The shader mixes them by the turns of his bones (`bent()` in sculpt.js), and a gust runs over the cloth.
- His shirt lies nearer to him than that of doug.js (`hang`), so that one sees back, waist and seat. An ankle measures 23 cm round, a calf 40.
- Each finger is unrolled on a chart of its own, and so has its nail, knuckles and creases; the web between two fingers is still a little ragged close up; every toe has a nail. Where the few triangles between two fingers look elsewhere than the fine surface, all colours of the light go by the fine one: red alone was lit there.
- Colour of skin: the maps are redder than skin is (red to green 2.4 in the head, 2.8 in the body). `sculpt.ts` brings both to 2.1, and red to blue to about 3.2 [estimated for a tanned man], between the light skin (1.8, 2.4) and the dark skin (2.0, 3.0) of the ColorChecker chart, worked out from its usual sRGB values.
- Hair: `grown()` in `doug-head.mjs` says where it grows, for the hairs and for what is painted under them: no straight edge, round at the temple, running out before the ear. One card in six stands off and breaks the outline. Grey, from nearly black to light [colours estimated]; it was close to white before.
- Fright (`SCARES` in `doug.ts`) comes from the game or from what his body knows earlier: his balance nearly used up, the board shuddering. It comes at once and takes a second to go, since the game says it for a tenth of a second only. It moves the face alone. At the size of a ride a face is a few points wide: it is seen in the near views and in the film.
- The mouth is a cave (`cave` in `sculpt.ts`): dark a centimetre behind the lips, the teeth darker to the sides, the back of the cheeks dark. Lit like the outside, an open mouth showed pale patches.
- The inside of arms and legs is not drawn: at a bent knee it lay so close under the surface that it came through as light dots.
- Under the shorts the thigh is drawn a little further off than it is, as the shorts are under the shirt; without that it came through the cloth in a ride.
- His face at rest is a smile (`FRESH` in `doug.ts`). In a ride it goes from calm to strain by how hard he works just now, with a small slow life in brow, mouth and lids; joy and fright come from the game. His eyes are on the line, 12 m ahead. Under a raised arm the print is laid on where the cloth is, so it no longer smears; shorts under the shirt are drawn behind it.
- `doug-props.mjs`: ukulele (round neck, frets, tuning pegs, strings to the head), padded strap, diver's watch, collar with a thickness and cut from another part of the cloth. The ukulele keeps the place and the measures of the old one, since `chord.ts` takes it from his back by them; a test looks after that.
- Glasses and hair: `glasses()` and `hairs()` in `doug.mjs`; at ride distance he has fewer and larger cards of hair.

| | Near | Ride | Far |
|---|---|---|---|
| Triangles, the whole man | 31 302 | 8 338 | 2 373 |
| Budget above | 30 000 | 8 000 | 2 000 |

Download: 864 kB, of it the mesh 394 kB and the maps 470 kB; the budget above is 900 kB. `tidy.mjs` puts triangles that touch, and their corners, one after the other and rounds places to a quarter of a millimetre: a sixth less for the mesh, nothing to be seen.

Speed: measured only with a graphics chip imitated by the processor, eight of him at ride size: about 1.15 times today's Doug (runs gave 1.14 to 1.24, each number is good to a tenth); it was 1.5. That says little about a phone, which has to be measured: `figure-speed.html`, one tap. He is one draw with one material, and one more each for his glasses and the slung ukulele, so nothing is won by joining parts: the cost is in the points of the picture. What helped: his own body's shade on the sky worked out at the corners, no shadow looked for where a face is turned from the sun, the slopes of the folds taken from neighbouring points, no grain in the cloth at ride distance. The middle level now begins at about 8.6 m in the wide view of a ride (`far: 12`), so a ride at 9.3 m always shows it; the views shoulder and close draw the near one. Close up it was 1.2 to 1.3 times before this work and has not been measured since.

Open: over the budget by 10 % near, 3 % in the middle level, 10 % far and 8 % in the download; not tried on a phone or in Safari.

## Ella on trial, `?ella=new`

Head, hands, feet and the shape of the body are modelled, from a human base mesh (sources below):

- `tools/models/human.mjs` reads the base mesh and its ready shapes. `tools/models/ella-head.mjs` mixes them into a face of her own (oval, high cheekbones, small chin, short nose, full lips; 24 kinds of shapes with their weights stand in the file [estimated, by eye; no person was the model]), puts her eyes where our eyes are, moves the lids onto the lines of `src/play/ella-face.ts`, and turns the neck into the neck her suit is cut to. What comes out, `tools/models/ella-head.bin.gz`, is in the repository, so `node tools/models/ella.mjs` needs no download.
- Bones, poses and muscles are the old ones. What goes with the jaw is found along the skin, since the lips touch. The inside of the mouth is a stuff of its own, dark towards the throat.
- Skin that nobody sees (the scalp well under the hair, the sockets behind the eyes) is left out, and the middle of the suit has fewer triangles, so that the head fits into the budget.
- Her hands: `tools/models/hand.mjs` lays the hand of the base into the hold our riders' hands have at rest, finger bone by finger bone, by the base's own table of which skin goes with which bone (spread along the skin at the knuckles, where it changed too suddenly). At the wrist it becomes the forearm under the sleeve. Our own bones move it: all four fingers together, the thumb by itself.
- Her feet: `tools/models/foot.mjs` puts the foot of the base where our riders' foot stands, sole flat on the deck, 14 % wider than the base [estimated]. Its ankle is slimmer than ours was, so the hem of the suit is fitted to it (`hem()` in `ella.mjs`), and the shins inside the suit are gone.
- The shape of her body: `tools/models/figure.mjs` lays the body of the base on our joints, limb by limb, and moves the trunk 2 to 5 cm back over the hips, where our riders carry it [estimated]. It is never drawn; `fit()` in `ella.mjs` moves every corner of the suit so that it keeps its distance from the skin, but from this skin. The old skin inside the suit is gone.
- Her ponytail lies on her shoulders (`RESTS` in `ella-new.ts`, the rule of `swing()` that Fabriel already used); it used to fall through them. Under the arm the suit mirrors no sky.
- Open: small gaps at the collar of the far figure.
- The middle and the far head, hands and feet come from the near ones: `fewer()` in `tools/models/mesh.mjs` takes away the edges that are missed least, so nose, lips and lids keep their shape with 540 triangles.
- Her eyes: 15.8 mm from middle to edge [estimated; a real one has about 12, the base 14.6]; they sit 6 mm further back than the others'.

New besides:

- Hair on cards (`tools/models/cards.mjs`, `tools/models/ella.mjs`; light and colour in `src/play/locks.ts`): 136 long ones for the ponytail in layers round a thin core, 91 whole strips in two layers from the hairline to the band, laid on each other like tiles, closed but for the hairline and the ends of the tail, short ones at the edge, loose ones at the temples. The ponytail swings by the rule it had (`swing()` in `body.ts`).
- The suit (`NEOPRENE` in `locks.ts`): flat seams with a zigzag thread, matt cloth, and creases that come with the bend of elbows, knees, waist and hips and end somewhere instead of running round. No map: nothing to fetch.
- Her hair lies on a surface of its own (`LAID` in `ella.mjs`): flat on the skin at the hairline, full only some way behind it; before, it began with a step like a bathing cap. Forty single hairs stand off. Silver-blond, darker at the roots [estimated].
- Far off, hairs end in strands some pixels wide; single ends were a rain of dots. In the shade pale hair keeps some light [estimated].
- Teeth: single ones, darker towards the corners of the mouth.
- The slope from neck to shoulder is filled and the shoulder caps are smaller (`move()` in `ella.mjs`).

| | Near | Middle, in most rides | Far |
|---|---|---|---|
| Triangles | 28 905 | 5 829 | 2 116 |

Measured by another session, whole picture and figure alone, in a cloud container without a graphics chip, before her suit had 500 triangles more in the middle level: in a ride 10.03 ± 0.9 ms against 9.84 ± 0.6 of today's Ella, close up 88 ± 9 against 85 ± 8, so no difference beyond the noise; new Doug in a ride 1.19 times today's Doug. A phone may weigh the cards of hair more. Download 284 kB in place of 237. With a graphics chip imitated by the processor, before the newer hair and the head (5 % more triangles close up): 1.11 times today's Ella in a ride (middle level), 1.16 close up; `figure-speed.html` measures it on a phone.

What the others need to use it [E]: **Thomas**: the suit as it is, his flag panels keep their colours; short hair on cards as Doug's `hairs()`. **Fabriel**: the suit; his low tail with the cards of the ponytail and his own middle line. **Savannah**: cards combed to her knot; the top is thin cloth, so creases at half the height. **Ryan**: cards that curl, which `cards.mjs` does not do yet; creases for his rash guard at half the height. **Brent**: cards for hair and beard, with a way of combing of their own; his shorts could take the folds of Doug's.

## Sources of the base

| What | From | Licence | Taken | Used |
|---|---|---|---|---|
| MakeHuman base mesh, its shapes and its table of skin and bones (`base.obj`, `targets/`, `rigs/standard/weights.default.json`), out of `mpfb2-latest.zip`, 45 009 718 bytes, sha256 136e7727…170d | files.makehumancommunity.org/plugins/ | CC0: the mesh says so in its own head ("explicitly released as CC0 in september 2020"), the shapes as core assets by the [licence page](https://static.makehumancommunity.org/about/license.html); the table says CC0 itself | 2026-12-31 | Ella's head, hands, feet and the shape of her body |
| Human Base Meshes 1.4.1 of Blender Studio, 50 643 039 bytes, sha256 811f43ac…3515 | download.blender.org | CC0, by the file's own README and every asset in it; one text in it about another rig (CC BY 4.0) belongs to none of the meshes | 2026-12-31 | **nothing**: its realistic bodies, heads and hands call themselves "scan data", and we use no scans of people; the stylised ones have a cartoon's proportions |

- The program code of MakeHuman and MPFB is AGPL and GPL. None of it was run or copied; `human.mjs` is our own reader of two simple text formats.
- The raw files are not in the repository. To make the head again: unpack `mpfb2-latest.zip`, `node tools/models/ella-head.mjs …/mpfb/data`; the hands: `node tools/models/hand.mjs …/mpfb/data`; the feet: `node tools/models/foot.mjs …/mpfb/data`; the body: `node tools/models/figure.mjs …/mpfb/data`.
- `download.blender.org` and `extensions.blender.org` ask automatic readers, by name, to stay away (`robots.txt`, read only after the one download above). Nothing more is fetched from there by a program. `files.makehumancommunity.org` has no such rule but little bandwidth: take a file once.

## What still looks cheap from the ride camera

New Doug and new Ella, 9.3 m away in the middle level, low crouch and standing. Pictures: `drafts/models/ride-camera.webp`, against a plain sky; the foam behind the hair is a flat white put in by hand, not the game's. The worst first [the order is judged by eye]:

1. **Ella: corners on the shoulders. Fixed.** The suit of the middle and far level was cut from coarser cloth of its own. Now it is the near suit with fewer triangles (`fewer()`), and shoulder, elbow and knee keep more of them.
2. **Ella: the shoulders stand up when the arms hang**, close up as well; today's Ella has it too. Either the skin on top of the joint stays with the chest while the arm goes down, or the pose lifts the collarbones: not yet found out which. The first is a matter of the weights, the second of the pose, which is 11's.
3. **Cuffs: the sleeve ended in a wide ring** round a thinner wrist. **Fixed:** it lies on it. Neck and ankles: no seam to be seen at this distance.
4. **Doug's shorts in a low crouch**: the hem is thin and sharp like a blade and hangs away from the thigh, and between hip and knee the cloth is nearly flat. A thicker hem, and folds from the crotch that follow the bend of the hip more strongly.
5. **Doug's sleeve in a low crouch**: the print breaks off at the shoulder seam and the light lining shows as a hard rim.
6. **Hair on foam**: his is good, its broken edge is dark enough. Hers was nearly as bright as foam, so her head lost its outline. **Better:** the same silver-blond about a fifth darker, the roots more than the tips [by eye].
7. **Stripes at Ella's elbows. Fixed:** the creases are half as deep and fade out with distance.
8. **Doug far off: a dark wedge under the ear. Fixed but for a speck:** one large triangle went from the lobe to the jaw; the ear keeps more triangles now.

Open: 2 (waits for word on the pose), 4 and 5. The numbers in the pictures are those of the list; they show the state before 3, 6, 7 and 8 were mended.
