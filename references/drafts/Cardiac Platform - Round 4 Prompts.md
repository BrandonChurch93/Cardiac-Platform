# Cardiac Platform - Round 4 Prompts

The prompts exactly as sent on December 1, 2026 (Mountain Time). All sends went to one image model, GPT Image 2.6 Sunburst (`gpt_image_2_6_sunburst`). No send was refused this round.

## What was sent, in order

| Time (MT) | Codes | Result |
|---|---|---|
| 7:01:18 to 7:02:13 PM, first wave | R4-A, R4-B, R4-C, R4-D, D4-F4, D4-F5, D4-F6 | All seven made, 30.4 to 54.5 s each. |
| Same wave | One call labeled R4-E, sent with a spliced prompt (see "The lead's sending fault") | A picture came back in 34.2 s, 1448x1086. It is not a take. It is kept as `Cardiac Platform - Round 4 Harness Fault Send - 1448x1086.png`. |
| 7:02:46 to 7:04:01 PM, second wave | R4-E, the three R4-F frames, D4-F1b, D4-F2b, then D4-F1c and D4-L1, which take D4-F1b as an input | All eight made, 28 to 45.8 s each. |
| 7:06:48 to 7:07:31 PM, third wave | D5-F1, D5-F2, added on the manager's mid-round note | Both made, 43.4 s and 39 s. |

Times are the start and end of each wave, from the generation logs. MEASURED

## The lead's sending fault

- In the first wave the lead's script loaded all the prompt files through one shell call. The output of that call was shortened in the middle, so the prompts for five codes (the three R4-F frames, D4-F1b and D4-F2b) were never loaded and were not sent, and the call labeled R4-E went out with the start of the R4-E prompt joined to the end of a later prompt in the batch. The picture that came back is a case list, so that later prompt was the one for D4-F2b.
- That call returned a picture of a case list, 1448x1086. It was made from a prompt nobody wrote, so it is not a take of R4-E or of D4-F2b. It is kept in the drafts folder under the name above so that nothing is hidden.
- The fix: each prompt file is loaded on its own and its length is checked against the file before sending. R4-E, the three R4-F frames, D4-F1b and D4-F2b were then each sent once with their full prompts. Those are the pictures in the set.
- This was a fault in the lead's script, not a refusal and not a failure of the image model.

## Which prompt made which picture

| Code | Shape asked | Input pictures | File |
|---|---|---|---|
| R4-A | 3:4 | none | `Cardiac Platform - Round 4 R4-A - 1086x1448.png` |
| R4-B | 1:1 | none | `Cardiac Platform - Round 4 R4-B - 1254x1254.png` |
| R4-C | 3:4 | One: a black canvas, 1254x1672, with the R3-E picture placed across its middle at 0.688 scale. The picture to edit. | `Cardiac Platform - Round 4 R4-C - 1086x1448.png` |
| R4-D | 3:4 | Two, as tissue reference only: a 3:4 crop of R3-E and a 3:4 crop of R2-C. | `Cardiac Platform - Round 4 R4-D - 1086x1448.png` |
| R4-E | 3:4 | Two. Image 1: R3-G cropped to 3:4 so the black sides are gone (the crop takes columns 483 to 1189 of 1672 and the full height). The picture to edit. Image 2: R3-E, as surface reference. | `Cardiac Platform - Round 4 R4-E - 1087x1447.png` |
| R4-F | three 16:9 frames | For each frame, two. Image 1: one horizontal band of the cropped R3-G heart (706 by 397 pixels: rows 0 to 397, 272 to 669 and 544 to 941). The picture to redraw at full frame. Image 2: R3-E, as surface reference. | `Cardiac Platform - Round 4 R4-F - 1666x2182.png` |
| D4-F1b | 16:9 | Three: R3-G and R3-E for the heart's look, and a crop of the heart in D3-F1 for the wave inside the muscle. | `Cardiac Platform - Round 4 D4-F1b - 1672x941.png` |
| D4-F1c | 16:9 | Four: the same three, and the D4-F1b picture as layout reference. | `Cardiac Platform - Round 4 D4-F1c - 1672x941.png` |
| D4-F2b | 16:9 | Two: R3-G and R3-E, for the hearts' look. | `Cardiac Platform - Round 4 D4-F2b - 1672x941.png` |
| D4-F4 | 16:9 | Three: R3-G, R3-E, and the D3-F1 heart crop for the wave. | `Cardiac Platform - Round 4 D4-F4 - 1672x941.png` |
| D4-F5 | 16:9 | none | `Cardiac Platform - Round 4 D4-F5 - 1672x941.png` |
| D4-F6 | 16:9 | Two: R3-G and R3-E. | `Cardiac Platform - Round 4 D4-F6 - 1672x941.png` |
| D4-L1 | 16:9 | Two. Image 1: the D4-F1b picture, the picture to edit. Image 2: D2-F1 from Round 3, as reference for the white ceramic material. | `Cardiac Platform - Round 4 D4-L1 - 1672x941.png` |
| D5-F1 | 16:9 | Four: R3-G, R3-E, the D4-F1b picture for the scene, and D3-F1 from Round 3 for the glass. | `Cardiac Platform - Round 4 D5-F1 - 1672x941.png` |
| D5-F2 | 16:9 | Three: R3-G, R3-E, and D3-F2 from Round 3 for the glass. | `Cardiac Platform - Round 4 D5-F2 - 1672x941.png` |

R3-G, R3-E, R2-C, D2-F1, D3-F1 and D3-F2 are the Round 2 and Round 3 pictures of those codes, already in this folder.

## How R4-F was joined

- The three frames came back at 1674 by 940 pixels each, about 2.37 times the size of the bands they were drawn from. They are kept as `Cardiac Platform - Round 4 R4-F Tile 1 - 1674x940.png`, `Tile 2` and `Tile 3`.
- They were joined in code, top to bottom, with an overlap of 296 rows between neighbors. No pixel was painted or retouched by hand.
- The frames did not line up exactly. In the overlaps the mean difference between neighbors was 22.9 and 18.8 levels on a scale of 0 to 255. The script shifted the middle frame by 8 and -22 pixels and the bottom frame by -4 and -24 more, which brought the difference to 18.61 and 16.8. The best shifts were at the edge of the range searched, so the alignment is approximate.
- The lower frame of each pair was scaled in brightness per color channel to match the upper one in the overlap (factors 0.998, 1.007, 1.049 and 0.906, 0.951, 0.965).
- Each join follows the path through the overlap where the two frames differ least. Along those paths the mean difference is 2.85 and 2.76 levels.
- The result was trimmed to 1666 by 2182 pixels. MEASURED

## Hearts: the prompts

### R4-A (words only)

```text
An unretouched macro photograph of a fresh human heart, taken in a photo studio. Tall 3:4 portrait format, taller than wide: three units wide by four units tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. It is lit like a high-end product photograph: one large soft light, a big softbox close to the heart at the upper left, and one thin edge light behind the heart on the far right side, which draws a narrow bright line along the heart's right-hand edge. Between the two, the right half of the heart falls away into deep shadow and then into black. No other light, no colored light, no haze. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness that falls off gently toward the far edges of the heart, fine sensor grain in the shadows. It has the plain accuracy of a plate from a medical school anatomy archive, lit with care.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The tip (apex) points down and toward the right side of the picture. The frame is tall and the camera is close, so the whole heart fills the picture: centered, from the open ends of the great vessels at the top to the tip at the bottom it takes up about 88 percent of the frame height, and at its widest it takes up about 84 percent of the frame width. Only a narrow band of black is left around it on all four sides. The frame crops nothing: the open vessel ends and the tip are both inside the picture. The two great vessels rise from the top, the pulmonary trunk in front and the thicker aorta just behind it, and end a short way above the heart. The front surface of the ventricles faces the camera: the right ventricle across the middle and left, the left ventricle along the right-hand edge and the tip, and between them the left anterior descending artery in its fat-filled diagonal groove, running from beside the pulmonary trunk toward the tip. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

The one thing that matters most: the color and fullness of healthy, warm tissue. Warm, deep red, full and taut, freshly wet. The chambers are full and rounded, the walls firm, the great vessels full and round. Not pale, not grey, not washed out, not slack, not collapsed. It must not look like a preserved specimen.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some deeper yellow, some faintly pink where tiny vessels cross them, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries, gathers around the vessel roots and covers between a third and a half of the visible surface. It is not an even bubbly pattern. The fat is clean, with no dark spots or specks on it.
- Vessel ends: the walls of the great vessels are thin and soft, pale cream with a faint pink tint. Their open ends are tidy, slightly uneven and a little out of round, with no loose membrane on them. They are not thick smooth rubber tubes with perfect round holes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

The picture contains the heart and the pure black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R4-B (words only)

```text
An unretouched macro photograph of a fresh human heart, taken in a photo studio. Square 1:1 format: exactly as wide as it is tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. It is lit like a high-end product photograph: one large soft light, a big softbox close to the heart at the upper left, and one thin edge light behind the heart on the far right side, which draws a narrow bright line along the heart's right-hand edge. Between the two, the right half of the heart falls away into deep shadow and then into black. No other light, no colored light, no haze. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness that falls off gently toward the far edges of the heart, fine sensor grain in the shadows. It has the plain accuracy of a plate from a medical school anatomy archive, lit with care.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The tip (apex) points down and toward the right side of the picture. The frame is square and the camera is close, so the whole heart fills the picture: centered, from the open ends of the great vessels at the top to the tip at the bottom it takes up about 88 percent of the frame height, and at its widest it takes up about 86 percent of the frame width. Only a narrow band of black is left around it on all four sides. The frame crops nothing: the open vessel ends and the tip are both inside the picture. The two great vessels rise from the top, the pulmonary trunk in front and the thicker aorta just behind it, and end a short way above the heart. The front surface of the ventricles faces the camera: the right ventricle across the middle and left, the left ventricle along the right-hand edge and the tip, and between them the left anterior descending artery in its fat-filled diagonal groove, running from beside the pulmonary trunk toward the tip. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

The one thing that matters most: the color and fullness of healthy, warm tissue. Warm, deep red, full and taut, freshly wet. The chambers are full and rounded, the walls firm, the great vessels full and round. Not pale, not grey, not washed out, not slack, not collapsed. It must not look like a preserved specimen.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some deeper yellow, some faintly pink where tiny vessels cross them, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries, gathers around the vessel roots and covers between a third and a half of the visible surface. It is not an even bubbly pattern. The fat is clean, with no dark spots or specks on it.
- Vessel ends: the walls of the great vessels are thin and soft, pale cream with a faint pink tint. Their open ends are tidy, slightly uneven and a little out of round, with no loose membrane on them. They are not thick smooth rubber tubes with perfect round holes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

The picture contains the heart and the pure black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R4-C (edit of the black canvas holding R3-E)

```text
Edit the attached picture (image 1). Image 1 is the picture to change, not a style reference.

Image 1 is a tall black canvas in 3:4 portrait format. Across its middle lies a finished photograph: a very close macro photograph of the middle part of one real adult human heart, lit by one large soft light from the upper left, with a thin edge light on the far right. The photograph ends in a straight line at its top, which runs across the roots of the two great vessels and across the two atrial appendages, and in a straight line at its bottom, which runs across the ventricles about two thirds of the way down the heart. Above and below the photograph the canvas is still empty.

Finish the picture, as if the camera had been pulled straight back until the whole heart was in view. Draw the rest of the same heart on the empty canvas:
1. Above the photograph: the rest of the two great vessels, the pulmonary trunk in front and the thicker aorta just behind it. They rise a short way and end in tidy open ends, slightly uneven and a little out of round, with thin, soft, pale cream walls and no loose membrane on them. The tops of the two atrial appendages are finished too. A narrow band of black stays above the vessel ends.
2. Below the photograph: the lower part of the ventricles, full and rounded, narrowing to the tip (apex), which points down and toward the right side of the picture. The left anterior descending artery carries on in its fat-filled groove toward the tip. A narrow band of black stays below the tip.

Keep the photograph in the middle exactly as it is: the same tissue, in the same place, at the same size, with every vein, fine red vessel, fat lobe, muscle fiber, wrinkle and highlight where it is. Do not smooth it, soften it, sharpen it, clean it up, recolor it or relight it.

The new parts are the same real, raw, photographic tissue as the photograph, at the same scale and the same sharpness, in the same light: a thin clear membrane with fine wrinkles, veins and fine red vessels lying under it, pale yellow fat in uneven lobes, a fine fiber grain in the muscle, small broken highlights next to duller damp areas. The heart's right-hand side falls away into deep shadow, with the thin edge light along its right-hand edge. No line, step or change of any kind shows where the photograph used to end.

The finished picture shows one whole heart, alone, held by nothing, in front of a pure black background, in the same tall 3:4 portrait format as image 1. It is an unretouched macro photograph.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

No text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R4-D (words, with two tissue reference pictures)

```text
An unretouched macro photograph of a fresh human heart, taken in a photo studio. Tall 3:4 portrait format, taller than wide: three units wide by four units tall.

Images 1 and 2 are close photographs of real heart tissue. Use them only as the reference for how the tissue looks at full size: the thin clear membrane with its fine wrinkles and faint whitish strands, the veins and fine red vessels lying under it, the uneven fat lobes, the fiber grain in the muscle and the small broken highlights. Do not copy their framing, their crop or their color: the framing, the light and the color are as described in this brief.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. It is lit like a high-end product photograph: one large soft light, a big softbox close to the heart at the upper left, and one thin edge light behind the heart on the far right side, which draws a narrow bright line along the heart's right-hand edge. Between the two, the right half of the heart falls away into deep shadow and then into black. No other light, no colored light, no haze. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness that falls off gently toward the far edges of the heart, fine sensor grain in the shadows. It has the plain accuracy of a plate from a medical school anatomy archive, lit with care.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The tip (apex) points down and toward the right side of the picture. The frame is tall and the camera is close, so the whole heart fills the picture: centered, from the open ends of the great vessels at the top to the tip at the bottom it takes up about 88 percent of the frame height, and at its widest it takes up about 84 percent of the frame width. Only a narrow band of black is left around it on all four sides. The frame crops nothing: the open vessel ends and the tip are both inside the picture. The two great vessels rise from the top, the pulmonary trunk in front and the thicker aorta just behind it, and end a short way above the heart. The front surface of the ventricles faces the camera: the right ventricle across the middle and left, the left ventricle along the right-hand edge and the tip, and between them the left anterior descending artery in its fat-filled diagonal groove, running from beside the pulmonary trunk toward the tip. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

The one thing that matters most: the color and fullness of healthy, warm tissue. Warm, deep red, full and taut, freshly wet. The chambers are full and rounded, the walls firm, the great vessels full and round. Not pale, not grey, not washed out, not slack, not collapsed. It must not look like a preserved specimen.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some deeper yellow, some faintly pink where tiny vessels cross them, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries, gathers around the vessel roots and covers between a third and a half of the visible surface. It is not an even bubbly pattern. The fat is clean, with no dark spots or specks on it.
- Vessel ends: the walls of the great vessels are thin and soft, pale cream with a faint pink tint. Their open ends are tidy, slightly uneven and a little out of round, with no loose membrane on them. They are not thick smooth rubber tubes with perfect round holes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

The picture contains the heart and the pure black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R4-E (edit of the cropped R3-G file)

```text
Edit the attached picture (image 1). Image 1 is the picture to change. Image 2 is a close photograph of real heart tissue; it is a reference for surface detail only.

Keep everything about image 1 the same: the same heart, the same pose and the same outline, the same framing, the same pure black background, the same light (one large soft light from the upper left, a thin edge light along the right-hand edge, deep shadow on the right), the same warm, deep red color, and every large feature where it is: the two great vessels and their open ends, the two atrial appendages, each pad of fat, each main artery and vein, and the tip. Same tall 3:4 portrait format as image 1. Do not copy the framing, the crop or the color of image 2.

Change only the surface, which in image 1 is too smooth and too even to be a photograph. Redraw the surface with the real detail that image 2 shows:
1. Membrane: a thin, clear outer membrane over the whole heart, with fine wrinkles and faint whitish strands where it is thicker.
2. Fibers: a fine fiber grain in the red muscle, running in one direction and showing through the membrane.
3. Veins and fine vessels: dull blue-grey veins and fine branching red vessels that lie under the membrane, soft-edged and half sunk, in places going under the fat and coming out again. They do not look painted on top of the surface and they cast no shadows.
4. Fat: no waxy shine. The fat is lumpy and uneven, in lobes of very different sizes, from creamy to deeper yellow, held under the same thin membrane, mostly dull and damp with only a few small highlights.
5. Shine: wet in patches. Small broken highlights and a few fine water beads next to duller, damp, almost matte areas. No even glossy coat.
6. Vessel walls: thin and soft, with the fine texture of the membrane on them. Not smooth rubber.

The result is an unretouched macro photograph of real tissue: natural color, real lens sharpness, fine sensor grain in the shadows.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

No text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R4-F, frame 1 of 3, top (redraw of the top band)

```text
Edit the attached picture (image 1). Image 1 is the picture to change. Image 2 is a close photograph of real heart tissue; it is a reference for surface detail only.

Image 1 is a close crop from a photograph of one heart. It shows the upper part of the heart, with the two great vessels and the atrial appendages; the heart runs on below the bottom edge of the picture. Keep everything about image 1 the same: the same framing and crop exactly, with every edge of the picture where it is, so that the new picture can be laid straight over the old one; the same outline of the heart; the same pure black background; the same light (one large soft light from the upper left, a thin edge light along the right-hand edge, deep shadow on the right); the same warm, deep red color; and every large feature where it is, at the same size: each vessel, each pad of fat, each main artery and vein. Same wide 16:9 landscape format as image 1. Do not copy the framing, the crop or the color of image 2.

Change only the surface, which in image 1 is too smooth and too even to be a photograph. Redraw the surface with the real detail that image 2 shows:
1. Membrane: a thin, clear outer membrane over the whole heart, with fine wrinkles and faint whitish strands where it is thicker.
2. Fibers: a fine fiber grain in the red muscle, running in one direction and showing through the membrane.
3. Veins and fine vessels: dull blue-grey veins and fine branching red vessels that lie under the membrane, soft-edged and half sunk, in places going under the fat and coming out again. They do not look painted on top of the surface and they cast no shadows.
4. Fat: no waxy shine. The fat is lumpy and uneven, in lobes of very different sizes, from creamy to deeper yellow, held under the same thin membrane, mostly dull and damp with only a few small highlights.
5. Shine: wet in patches. Small broken highlights and a few fine water beads next to duller, damp, almost matte areas. No even glossy coat.
6. Vessel walls: thin and soft, with the fine texture of the membrane on them. Not smooth rubber.

The result is an unretouched macro photograph of real tissue: natural color, real lens sharpness, fine sensor grain in the shadows.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

No text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R4-F, frame 2 of 3, middle (redraw of the middle band)

```text
Edit the attached picture (image 1). Image 1 is the picture to change. Image 2 is a close photograph of real heart tissue; it is a reference for surface detail only.

Image 1 is a close crop from a photograph of one heart. It shows the middle of the heart, the front of the ventricles; the heart runs on above the top edge and below the bottom edge of the picture. Keep everything about image 1 the same: the same framing and crop exactly, with every edge of the picture where it is, so that the new picture can be laid straight over the old one; the same outline of the heart; the same pure black background; the same light (one large soft light from the upper left, a thin edge light along the right-hand edge, deep shadow on the right); the same warm, deep red color; and every large feature where it is, at the same size: each vessel, each pad of fat, each main artery and vein. Same wide 16:9 landscape format as image 1. Do not copy the framing, the crop or the color of image 2.

Change only the surface, which in image 1 is too smooth and too even to be a photograph. Redraw the surface with the real detail that image 2 shows:
1. Membrane: a thin, clear outer membrane over the whole heart, with fine wrinkles and faint whitish strands where it is thicker.
2. Fibers: a fine fiber grain in the red muscle, running in one direction and showing through the membrane.
3. Veins and fine vessels: dull blue-grey veins and fine branching red vessels that lie under the membrane, soft-edged and half sunk, in places going under the fat and coming out again. They do not look painted on top of the surface and they cast no shadows.
4. Fat: no waxy shine. The fat is lumpy and uneven, in lobes of very different sizes, from creamy to deeper yellow, held under the same thin membrane, mostly dull and damp with only a few small highlights.
5. Shine: wet in patches. Small broken highlights and a few fine water beads next to duller, damp, almost matte areas. No even glossy coat.
6. Vessel walls: thin and soft, with the fine texture of the membrane on them. Not smooth rubber.

The result is an unretouched macro photograph of real tissue: natural color, real lens sharpness, fine sensor grain in the shadows.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

No text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R4-F, frame 3 of 3, bottom (redraw of the bottom band)

```text
Edit the attached picture (image 1). Image 1 is the picture to change. Image 2 is a close photograph of real heart tissue; it is a reference for surface detail only.

Image 1 is a close crop from a photograph of one heart. It shows the lower part of the heart, down to the tip; the heart runs on above the top edge of the picture. Keep everything about image 1 the same: the same framing and crop exactly, with every edge of the picture where it is, so that the new picture can be laid straight over the old one; the same outline of the heart; the same pure black background; the same light (one large soft light from the upper left, a thin edge light along the right-hand edge, deep shadow on the right); the same warm, deep red color; and every large feature where it is, at the same size: each vessel, each pad of fat, each main artery and vein. Same wide 16:9 landscape format as image 1. Do not copy the framing, the crop or the color of image 2.

Change only the surface, which in image 1 is too smooth and too even to be a photograph. Redraw the surface with the real detail that image 2 shows:
1. Membrane: a thin, clear outer membrane over the whole heart, with fine wrinkles and faint whitish strands where it is thicker.
2. Fibers: a fine fiber grain in the red muscle, running in one direction and showing through the membrane.
3. Veins and fine vessels: dull blue-grey veins and fine branching red vessels that lie under the membrane, soft-edged and half sunk, in places going under the fat and coming out again. They do not look painted on top of the surface and they cast no shadows.
4. Fat: no waxy shine. The fat is lumpy and uneven, in lobes of very different sizes, from creamy to deeper yellow, held under the same thin membrane, mostly dull and damp with only a few small highlights.
5. Shine: wet in patches. Small broken highlights and a few fine water beads next to duller, damp, almost matte areas. No even glossy coat.
6. Vessel walls: thin and soft, with the fine texture of the membrane on them. Not smooth rubber.

The result is an unretouched macro photograph of real tissue: natural color, real lens sharpness, fine sensor grain in the shadows.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

No text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

## Frames: the prompts

### D4-F1b

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the heart workspace in the Rhythm view.

Design: Object stage. There are no panels, cards or boxes at all. The whole screen is one dark graphite studio stage with a faint floor that catches a soft reflection of whatever floats above it. Every piece of information is either a name with a large number set in the dark space right beside the thing it describes and joined to it by one hairline, or a small 3D object in the same space and the same light as the heart, which could be picked up and turned by hand. Type is a modern sans serif in soft white: small for names, very large for numbers. All data is drawn in soft white light. The only color on the screen is the heart itself and the electrical wave inside it, which is warm amber-gold light.

Image 1 is a photograph of a whole heart. The heart in this picture follows its look: the same deep, warm red color, the same full, taut, freshly wet tissue, and the same light, one large soft light from the upper left with a thin edge light on the far side. Image 2 is a close photograph of real heart tissue. Use it only as the reference for how the tissue looks up close: a thin clear membrane with fine wrinkles, veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy the framing or crop of either image. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration. Image 3 shows a heart with an electrical wave drawn as warm light glowing inside the muscle. Use it only as the reference for how that wave looks. Do not copy its heart, its glass panels or anything else in it.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Workspace", "Plan", "Report", with "Workspace" marked as current; the view switch "Rhythm", "Flow", "Structure", with "Rhythm" selected; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Center, in the upper two thirds of the screen: the heart, about 60 percent of the screen height tall, floating above the stage floor. It is one whole real adult human heart, seen from the front and turned slightly, with the tip in view and pointing down and toward the right side of the picture, and the two large vessels rising from the top with tidy ends. Clean: no blood, no drips, no hands, no tools.
- Right of the heart, under the small plain heading "Findings": "Scar" with the large number "14%", joined by one hairline to the scar; and "Slow channel" with the large number "0.3 m/s", joined by one hairline to the edge of the scar.
- Left of the heart, under the small plain heading "Measurements": "Heart rate" with "72 bpm"; "QRS" with "118 ms"; and "Thinnest wall" with "4.2 mm", joined by one hairline to the wall at the lower left edge of the heart. Each number is much larger than its name. The two headings are small plain words with nothing around them.
- At the lower left corner, standing on the stage floor under the small word "Layers": four small 3D objects in a short row, each with its name under it, each lit because it is switched on: "Wave", a small clear glass bead with warm amber light glowing inside it; "Scar", a small pale solid shape; "Vessels", a small branching tree of arteries; "Fat", a small lobe of yellow fat.
- Along the bottom, to the right of the layers: the heartbeat trace and the time scrubber, drawn as one instrument on one shared time axis. Both are straight and level, both start at the same left end and stop at the same right end, and both are about 62 percent of the screen width long. The trace, labeled "Lead II" at its left end, is a line of soft white light that shows exactly one heartbeat spread across that whole length; the tall spike of the heartbeat sits one quarter of the way along. Directly under the trace runs the scrubber: one thin straight line of the same length, with "0" under its left end and "833 ms" under its right end, and three small tick marks that divide it into four equal quarters. The playhead is one thin bright vertical line that crosses the trace and the scrubber at the same place, one quarter of the way from the left end, at the first tick and through the tall spike, with a small bright dot where it meets the scrubber and "212 ms" just under the dot. The scrubber is bright from its left end to the playhead and dim from the playhead to its right end. The speed "0.25x" sits just beyond the right end of the scrubber. There is no ring on the floor.

The electrical wave is shown inside the muscle itself, not as a line on the surface: a broad, soft band of warm amber-gold light glowing from within the muscle, under the wet surface, like light shining through flesh from the inside, with a brighter leading edge and a long fading tail behind it. It has swept down across the front of the heart and is moving toward the tip. The surface vessels and fat stay visible in front of the glow, and the glow is dimmer under the fat. On the wall at the right side of the heart there is a scar: a pale, dull, greyish-white, slightly sunken patch the size of a large coin. The wave stops at the edge of the scar: the glow comes up to the rim of the scar and ends there, and there is no glow in the scar itself. Apart from the hairlines described in this brief, nothing is drawn on the heart: no arrows, outlines or stickers.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D4-F1c

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the heart workspace in the Rhythm view, in the middle of a working session, carrying a full load of findings, measurements and notes.

Design: Object stage. There are no panels, cards or boxes at all. The whole screen is one dark graphite studio stage with a faint floor that catches a soft reflection of whatever floats above it. Every piece of information is either a name with a large number set in the dark space right beside the thing it describes and joined to it by one hairline, or a small 3D object in the same space and the same light as the heart, which could be picked up and turned by hand. Type is a modern sans serif in soft white: small for names, very large for numbers. All data is drawn in soft white light. The only color on the screen is the heart itself and the electrical wave inside it, which is warm amber-gold light.

Image 1 is a photograph of a whole heart. The heart in this picture follows its look: the same deep, warm red color, the same full, taut, freshly wet tissue, and the same light, one large soft light from the upper left with a thin edge light on the far side. Image 2 is a close photograph of real heart tissue. Use it only as the reference for how the tissue looks up close: a thin clear membrane with fine wrinkles, veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy the framing or crop of either image. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration. Image 3 shows a heart with an electrical wave drawn as warm light glowing inside the muscle. Use it only as the reference for how that wave looks. Do not copy its heart, its glass panels or anything else in it. Image 4 is this same screen carrying a light load. Keep its layout: the heart in the same place and at the same size, the same top line, the same row of layer objects, and the same heartbeat trace and scrubber along the bottom. Use image 4 for the layout only; what the screen carries now is what this brief describes.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Workspace", "Plan", "Report", with "Workspace" marked as current; the view switch "Rhythm", "Flow", "Structure", with "Rhythm" selected; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Center, in the upper two thirds of the screen: the heart, about 60 percent of the screen height tall, floating above the stage floor. It is one whole real adult human heart, seen from the front and turned slightly, with the tip in view and pointing down and toward the right side of the picture, and the two large vessels rising from the top with tidy ends. Clean: no blood, no drips, no hands, no tools.
- Right of the heart, under the small plain heading "Findings" with the count "10" beside it: ten findings in one tidy column, one per line, each a small name with its number in larger type on the same line. In this order: "Scar" "14%"; "Dense scar" "6%"; "Border zone" "8%"; "Slow channel" "0.3 m/s"; "Channel length" "31 mm"; "Channel width" "9 mm"; "Lowest voltage" "0.4 mV"; "Late signals" "17 sites"; "Exit sites" "2"; "Ejection fraction" "38%". Each finding is joined by one very faint hairline to its own spot on or beside the scar. The hairlines fan out in order and never cross. "Slow channel" is the selected finding: its line of type and its hairline are brighter than the rest.
- Left of the heart, at the top, under the small plain heading "Measurements": "Heart rate" with "72 bpm"; "QRS" with "118 ms"; and "Thinnest wall" with "4.2 mm", joined by one hairline to the wall at the lower left edge of the heart.
- Three measurements in progress, drawn on the front of the heart itself in soft white light: a straight measuring line between two small round handles across the scar, with "38 mm" at its middle; a dotted outline being drawn around a patch of muscle beside the scar, not yet closed, with one bright round handle at its open end and "3.1 cm²" beside it; and a short straight line through the wall near the tip, between two small handles, with "5.6 mm" beside it.
- Two notes pinned to the heart. Each is a small white pin standing in the tissue like a map pin, on the left half of the heart, joined by one hairline to its note. The notes are set in the dark space left of the heart, below the measurements, under the small plain heading "Notes": "Check the exit site against the scan." with "A. Lund, 06:52" in smaller type under it; and "Wall is thin here. Keep power low." with "R. Castell, 07:05" in smaller type under it.
- At the lower left corner, standing on the stage floor under the small word "Layers": four small 3D objects in a short row, each with its name under it, each lit because it is switched on: "Wave", a small clear glass bead with warm amber light glowing inside it; "Scar", a small pale solid shape; "Vessels", a small branching tree of arteries; "Fat", a small lobe of yellow fat.
- Along the bottom, to the right of the layers: the heartbeat trace and the time scrubber, drawn as one instrument on one shared time axis. Both are straight and level, both start at the same left end and stop at the same right end, and both are about 62 percent of the screen width long. The trace, labeled "Lead II" at its left end, is a line of soft white light that shows exactly one heartbeat spread across that whole length; the tall spike of the heartbeat sits one quarter of the way along. Directly under the trace runs the scrubber: one thin straight line of the same length, with "0" under its left end and "833 ms" under its right end, and three small tick marks that divide it into four equal quarters. The playhead is one thin bright vertical line that crosses the trace and the scrubber at the same place, one quarter of the way from the left end, at the first tick and through the tall spike, with a small bright dot where it meets the scrubber and "212 ms" just under the dot. The scrubber is bright from its left end to the playhead and dim from the playhead to its right end. The speed "0.25x" sits just beyond the right end of the scrubber. There is no ring on the floor.

The electrical wave is shown inside the muscle itself, not as a line on the surface: a broad, soft band of warm amber-gold light glowing from within the muscle, under the wet surface, like light shining through flesh from the inside, with a brighter leading edge and a long fading tail behind it. It has swept down across the front of the heart and is moving toward the tip. The surface vessels and fat stay visible in front of the glow, and the glow is dimmer under the fat. On the wall at the right side of the heart there is a scar: a pale, dull, greyish-white, slightly sunken patch the size of a large coin. The wave stops at the edge of the scar: the glow comes up to the rim of the scar and ends there, and there is no glow in the scar itself. Apart from the hairlines, the three measurements and the two pins described in this brief, nothing is drawn on the heart: no arrows and no stickers.

Rules for the whole screen: this screen carries a full working load, and it must still be calm and easy to read. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D4-F2b

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the case list: today's patients and where each one stands.

Design: Object stage. There are no panels, cards or boxes at all. The whole screen is one dark graphite studio stage with a faint floor that catches a soft reflection of whatever floats above it. Every piece of information is either a name with a large number set in the dark space right beside the thing it describes and joined to it by one hairline, or a small 3D object in the same space and the same light as the heart, which could be picked up and turned by hand. Type is a modern sans serif in soft white: small for names, very large for numbers. All data is drawn in soft white light. The heart is the only color on the screen.

Image 1 is a photograph of a whole heart. Every heart in this picture follows its look: the same deep, warm red color, the same full, taut, freshly wet tissue, and the same light, one large soft light from the upper left with a thin edge light on the far side. Image 2 is a close photograph of real heart tissue. Use it only as the reference for how the tissue looks up close: a thin clear membrane with fine wrinkles, veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy the framing or crop of either image. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Top line, with no bar behind it: the wordmark "Systava" at the left; the menu "Cases", "Workspace", "Plan", "Report", with "Cases" marked as current; a small tag "Demo data" at the right.
- A heading "Today" with "8 cases" beside it.
- Eight cases in time order, left to right. Each case has its own small heart as a 3D object, a large time, the patient's name and age, the procedure, and where the case stands:
  1. "07:30", "Tobias Wren, 64", "VT ablation", "Twin ready"
  2. "08:15", "Lucia Fenwick, 73", "Coronary stent", "Procedure booked"
  3. "09:15", "Ines Calloway, 58", "AF ablation", "Plan in review"
  4. "10:00", "Soren Achebe, 55", "VT ablation", "Twin ready"
  5. "11:00", "Henrik Osei, 71", "Coronary stent", "Procedure booked"
  6. "13:30", "Priya Lindqvist, 49", "VT ablation", "Building twin"
  7. "14:30", "Odalys Brenner, 61", "AF ablation", "Building twin"
  8. "15:45", "Dara Whitlock, 66", "AF ablation", "Scan received"
- The eight small hearts are eight different patients' hearts. Each is a whole real human heart with the tip pointing down. They are plainly not copies of one heart: one is a little larger, one is rounder, one is longer and narrower, some carry a lot of yellow fat and some very little, and each is turned to a slightly different angle, so it is clear they are separate 3D objects that can be turned by hand.
- All eight hearts are small and are shown at the same scale. Each is about 14 percent of the screen height tall, like a jewel with a lot of dark space around it, and no wider than half of its column. None of them is enlarged or brought forward. There is no large heart anywhere on this screen.
- The first case, "07:30", is the selected one. Selection is shown only by a brighter ring and brighter type. Its heart is the same size as the others and stands in line with them.

Layout: the eight cases stand side by side in one level row across the middle of the stage, in eight equal narrow columns, like fine watches in a display. Each small heart floats just above a small round base and is reflected faintly in the floor. Around each base is a thin ring of white light, filled in as far as that case has come: one fifth of the ring for "Scan received", two fifths for "Building twin", three fifths for "Twin ready", four fifths for "Plan in review", the whole ring for "Procedure booked". Under each base, centered in its column: the large time, then the name and age, the procedure and the status, each on its own line. All eight columns line up exactly.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D4-F4

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the Plan screen in the Rhythm view: the same heart before and after a planned treatment.

Design: Object stage. There are no panels, cards or boxes at all. The whole screen is one dark graphite studio stage with a faint floor that catches a soft reflection of whatever floats above it. Every piece of information is either a name with a large number set in the dark space right beside the thing it describes and joined to it by one hairline, or a small 3D object in the same space and the same light as the heart, which could be picked up and turned by hand. Type is a modern sans serif in soft white: small for names, very large for numbers. All data is drawn in soft white light. The only color on the screen is the heart itself and the electrical wave inside it, which is warm amber-gold light.

Image 1 is a photograph of a whole heart. Each heart in this picture follows its look: the same deep, warm red color, the same full, taut, freshly wet tissue, and the same light, one large soft light from the upper left with a thin edge light on the far side. Image 2 is a close photograph of real heart tissue. Use it only as the reference for how the tissue looks up close: a thin clear membrane with fine wrinkles, veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy the framing or crop of either image. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration. Image 3 shows a heart with an electrical wave drawn as warm light glowing inside the muscle. Use it only as the reference for how that wave looks. Do not copy its heart, its glass panels or anything else in it.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Workspace", "Plan", "Report", with "Plan" marked as current; the view switch "Rhythm", "Flow", with "Rhythm" selected; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Two hearts side by side with clear dark space between them: the same heart shown twice, in the same pose, at the same size, each about 55 percent of the screen height tall, each floating above the stage floor with a faint reflection. Each is one whole real adult human heart, seen from the front and turned slightly, with the tip pointing down and toward the right side of the picture and the two large vessels rising from the top with tidy ends. Clean: no blood, no drips, no hands, no tools. Above the left heart is the small plain word "Before". Above the right heart is the small plain word "After".
- Both hearts have the same scar on the wall at their right side: a pale, dull, greyish-white, slightly sunken patch the size of a large coin, with no glow in it.
- The left heart, "Before": the electrical wave is caught in a loop. The warm amber-gold light runs in a closed ring around the rim of the scar, inside the muscle, with a bright head chasing its own fading tail, so it is plain that the wave circles the scar again and again.
- The right heart, "After": three short treatment lines are drawn on the tissue in soft white light, each a row of small pale dots, running from the rim of the scar outward. The loop is gone. The electrical wave is one clean sweep: a single broad, even band of warm amber-gold light inside the muscle, moving from the top of the ventricles down toward the tip and stopping at the edge of the scar.
- Three result numbers, set in the dark space to the right of the right heart, each a small name with a large number, each joined by one hairline to the thing it describes: "Loop circuits" with "0", joined to the rim of the scar; "Treatment lines" with "3", joined to the lines; "Line length" with "42 mm", joined to the longest line.
- At the lower left, standing on the stage floor under the small word "Tools": two small 3D objects, each with its name under it: "Line", a slim stylus standing upright; "Erase", a small soft block.
- At the bottom center, one button: a simple pill of white light with the words "Confirm plan".

In both hearts the wave is shown inside the muscle itself, not as a line on the surface: warm amber-gold light glowing from within the muscle, under the wet surface, like light shining through flesh from the inside. The surface vessels and fat stay visible in front of the glow. Apart from the treatment lines and the hairlines described in this brief, nothing is drawn on the hearts: no arrows, outlines or stickers.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D4-F5

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the scan review: the patient's scan has arrived, the software has drawn outlines on every slice, and the doctor checks them before the 3D copy of the heart is built.

Design: Object stage. There are no panels, cards or boxes at all. The whole screen is one dark graphite studio stage with a faint floor that catches a soft reflection of whatever floats above it. Every piece of information is either a name with a large number set in the dark space right beside the thing it describes and joined to it by one hairline, or a small 3D object in the same space and the same light as the heart, which could be picked up and turned by hand. Type is a modern sans serif in soft white: small for names, very large for numbers. All data is drawn in soft white light. There is no heart on this screen and no color at all: everything is graphite, grey and soft white.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Workspace", "Plan", "Report", with "Workspace" marked as current; the name of this step, "Scan review"; at the right the patient "Dara Whitlock, 66", "Case C-0421" and a small tag "Demo data".
- The main object is the scan stack: about twenty thin square plates of clear glass, each carrying one greyscale scan slice through the chest at the level of the heart. They stand upright on the stage floor, one behind the other, in a neat row that runs back into depth at the left of the screen, reflected faintly in the floor.
- The stack has been pulled apart. One slice has been drawn out of the row, brought forward and turned to face the viewer squarely, with no tilt. It is the largest thing on the screen: about 62 percent of the screen height, a little right of center, floating just above the floor. A narrow gap in the row shows where it came from.
- On the facing slice: a greyscale cross-section, with the chambers of the heart in the middle, the lungs dark on both sides and the spine at the bottom. On it the software has drawn its outlines as thin lines of soft white light: one closed outline around each chamber of the heart. One more outline, around a small patch in the wall of the left ventricle, is the selected one: it is brighter, drawn as a dashed line, and has six small round handles along it.
- Three names set in the dark space beside the facing slice, each joined by one hairline to its outline: "Left ventricle", "Right ventricle", and "Scar" for the selected outline. Under "Scar" is the small name "Confidence" with the large number "61%".
- To the right of the facing slice, three small names with large numbers: "Slice" with "142 of 320"; "Accepted" with "138"; "To review" with "4".
- On the stage floor in front of the facing slice, two controls as small 3D objects, each with its name under it: "Accept", a small solid disc lit soft white; "Correct", a slim stylus lying on the floor.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D4-F6

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the Report: the one-page plan for the procedure team.

Design: Object stage. There are no panels, cards or boxes at all. The whole screen is one dark graphite studio stage with a faint floor that catches a soft reflection of whatever floats above it. Every piece of information is either a name with a large number set in the dark space right beside the thing it describes and joined to it by one hairline, or a small 3D object in the same space and the same light as the heart, which could be picked up and turned by hand. Type is a modern sans serif in soft white: small for names, very large for numbers. All data is drawn in soft white light. The heart is the only color on the screen.

Image 1 is a photograph of a whole heart. The heart in this picture follows its look: the same deep, warm red color, the same full, taut, freshly wet tissue, and the same light, one large soft light from the upper left with a thin edge light on the far side. Image 2 is a close photograph of real heart tissue. Use it only as the reference for how the tissue looks up close: a thin clear membrane with fine wrinkles, veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy the framing or crop of either image. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Workspace", "Plan", "Report", with "Report" marked as current; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- The report is one sheet: a thin, matte, off-white sheet standing upright on the stage floor in the same space as everything else, facing the viewer squarely with no tilt, so none of its text is slanted. It is about 82 percent of the screen height tall, in the proportions of a sheet of paper, centered. It casts a soft shadow and a faint reflection on the floor. Type on the sheet is dark graphite.
- On the sheet, at the top: the title "Procedure plan", and under it in small type "Tobias Wren, 64", "Case C-0417" and "VT ablation".
- The heart view: a small real heart, a 3D object about 30 percent of the screen height tall, floats just in front of the upper half of the sheet and casts a soft shadow on it. It is one whole real adult human heart seen from the front, with the tip pointing down and toward the right side of the picture. On its wall at the right side is a pale scar, and beside the scar three short treatment lines are drawn on the tissue as rows of small pale dots, marked with the small numbers "1", "2" and "3".
- On the sheet below the heart, under the small heading "Targets", three lines, each with its number, its name and its length: "1" "Channel entrance" "14 mm"; "2" "Channel exit" "16 mm"; "3" "Scar border" "12 mm".
- Under that, the small heading "Key numbers" and four names with larger numbers in one row: "Scar" "14%"; "Slow channel" "0.3 m/s"; "Thinnest wall" "4.2 mm"; "Line length" "42 mm".
- At the bottom of the sheet, the sign-off line: the word "Sign-off", then a thin empty line to sign on, then the small words "Not signed".
- In the dark space to the right of the sheet, one button: a simple pill of white light with the words "Send to team".

Clean: no blood, no drips, no hands, no tools. Apart from the three treatment lines and their numbers, nothing is drawn on the heart.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D4-L1

```text
Edit the attached picture (image 1). Image 1 is the picture to change: a screenshot of a desktop web application on a dark stage. Image 2 is a reference for one material only: bright matte white ceramic.

Change only the stage and the color of the type and lines:
1. The dark graphite stage becomes a bright stage of matte white ceramic: a matte white floor and a matte white backdrop, like fine unglazed ceramic, lit softly from the upper left, as the white surface in image 2. The floor catches a soft shadow and a very faint reflection of what floats above it.
2. All type and all thin lines, that is every word and number, the hairlines, the heartbeat trace, the scrubber with its ticks and its playhead, change from soft white to dark graphite, so that they read clearly on the white stage.

Keep everything else exactly the same: every word and number, spelled the same, in the same place and at the same size; the same layout; the same heart in the same place, with the same real tissue, the same warm amber-gold wave glowing inside the muscle and the same pale scar; the same four small layer objects. The heart keeps its own light and may pick up a little soft white fill from the bright stage. The heart and the warm wave are the only color on the screen.

Use image 2 only for the look of the white ceramic surface, its soft light and its soft shadows. Do not copy its panels, its layout, its text or its heart. There are no panels, cards or boxes. No medical blue. No new text. Same wide 16:9 landscape format as image 1, filling the whole image from edge to edge.
```

## Frames added mid-round: the prompts

### D5-F1

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the heart workspace in the Rhythm view.

Design: Object stage with spatial glass. The whole screen is one dark graphite studio stage with a faint floor that catches a soft reflection of whatever stands on it or floats above it. A few numbers are set straight in the dark space beside the thing they describe and joined to it by one hairline. Anything with more to read is carried by a thin pane of clear glass that stands or floats in the same space and the same light as the heart, turned a little inward, like the wings of a folding screen. The glass is real: a few millimeters thick, with rounded corners, a fine bright line where the light catches its edge, a faint reflection of the scene in its face, and the dark stage showing through it. These panes are not flat cards pasted on top of the picture: no drop shadows, no colored fills, no colored outlines. Controls are small 3D objects in the same space, which could be picked up and turned by hand. Type is a modern sans serif in soft white: small for names, large for numbers. All data is drawn in soft white light. The only color on the screen is the heart itself and the electrical wave inside it, which is warm amber-gold light.

Image 1 is a photograph of a whole heart. The heart in this picture follows its look: the same deep, warm red color, the same full, taut, freshly wet tissue, and the same light, one large soft light from the upper left with a thin edge light on the far side. Image 2 is a close photograph of real heart tissue. Use it only as the reference for how the tissue looks up close: a thin clear membrane with fine wrinkles, veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy the framing or crop of either image. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration. Image 3 is an earlier version of this same screen. Keep its scene: the dark stage and its floor, the heart in the same place and at the same size, with the same warm wave glowing inside the muscle and the same pale scar, the hairlines that join numbers to the tissue, and the heartbeat trace and scrubber along the bottom. This brief changes what stands to the left and right of the heart. Image 4 shows glass panels floating in space and turned inward toward a heart. Use it only for how such panels sit in space and turn inward. Do not copy its amber outlines, its switches, its text, its bar along the bottom or its heart.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Workspace", "Plan", "Report", with "Workspace" marked as current; the view switch "Rhythm", "Flow", "Structure", with "Rhythm" selected; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Center, in the upper two thirds of the screen: the heart, about 60 percent of the screen height tall, floating above the stage floor. It is one whole real adult human heart, seen from the front and turned slightly, with the tip in view and pointing down and toward the right side of the picture, and the two large vessels rising from the top with tidy ends. Clean: no blood, no drips, no hands, no tools.
- Left of the heart: one pane of clear glass floating upright in the stage space, about 19 percent of the screen width wide and 46 percent of the screen height tall. It is turned about twelve degrees inward toward the heart, so its outer left edge is a little nearer the viewer than its inner edge. On it, the heading "Layers" and four rows. In each row a small 3D object floats just in front of the glass and casts a soft shadow on it, with its name beside it and a small lit white dot at the end of the row to show that the layer is switched on: "Wave", a small clear glass bead with warm amber light glowing inside it; "Scar", a small pale solid shape; "Vessels", a small branching tree of arteries; "Fat", a small lobe of yellow fat.
- Right of the heart: a second pane of clear glass, about 25 percent of the screen width wide and 64 percent of the screen height tall, turned about twelve degrees inward toward the heart the other way, so its outer right edge is a little nearer the viewer. On it, the heading "Findings" with the count "10" beside it, and ten rows, one finding per row, the name at the left and its number at the right in larger type. In this order: "Scar" "14%"; "Dense scar" "6%"; "Border zone" "8%"; "Slow channel" "0.3 m/s"; "Channel length" "31 mm"; "Channel width" "9 mm"; "Lowest voltage" "0.4 mV"; "Late signals" "17 sites"; "Exit sites" "2"; "Ejection fraction" "38%". "Slow channel" is the selected row: its type is brighter than the rest, and one hairline leaves the inner edge of the pane at that row and ends in a small dot at the edge of the scar on the heart.
- In the dark space between the left pane and the heart, low down: "Thinnest wall" with the large number "4.2 mm", joined by one hairline to the wall at the lower left edge of the heart. This label is not on glass.
- At the lower left corner, set straight in the dark space: "Heart rate" with the large number "72 bpm", and beside it "QRS" with the large number "118 ms".
- Along the bottom, to the right of those two numbers: the heartbeat trace and the time scrubber, drawn as one instrument on one shared time axis. Both are straight and level, both start at the same left end and stop at the same right end, and both are about 62 percent of the screen width long. The trace, labeled "Lead II" at its left end, is a line of soft white light that shows exactly one heartbeat spread across that whole length; the tall spike of the heartbeat sits one quarter of the way along. Directly under the trace runs the scrubber: one thin straight line of the same length, with "0" under its left end and "833 ms" under its right end, and three small tick marks that divide it into four equal quarters. The playhead is one thin bright vertical line that crosses the trace and the scrubber at the same place, one quarter of the way from the left end, at the first tick and through the tall spike, with a small bright dot where it meets the scrubber and "212 ms" just under the dot. The scrubber is bright from its left end to the playhead and dim from the playhead to its right end. The speed "0.25x" sits just beyond the right end of the scrubber. There is no ring on the floor.

The tilt of both panes is small, so every word on them is read without effort; the lines of type follow the gentle perspective of the glass. The electrical wave is shown inside the muscle itself, not as a line on the surface: a broad, soft band of warm amber-gold light glowing from within the muscle, under the wet surface, like light shining through flesh from the inside, with a brighter leading edge and a long fading tail behind it. It has swept down across the front of the heart and is moving toward the tip. The surface vessels and fat stay visible in front of the glow, and the glow is dimmer under the fat. On the wall at the right side of the heart there is a scar: a pale, dull, greyish-white, slightly sunken patch the size of a large coin. The wave stops at the edge of the scar: the glow comes up to the rim of the scar and ends there, and there is no glow in the scar itself. Apart from the hairlines described in this brief, nothing is drawn on the heart: no arrows, outlines or stickers.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on the glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D5-F2

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the case list: today's patients and where each one stands.

Design: Object stage with spatial glass. The whole screen is one dark graphite studio stage with a faint floor that catches a soft reflection of whatever stands on it or floats above it. A few numbers are set straight in the dark space beside the thing they describe and joined to it by one hairline. Anything with more to read is carried by a thin pane of clear glass that stands or floats in the same space and the same light as the heart, turned a little inward, like the wings of a folding screen. The glass is real: a few millimeters thick, with rounded corners, a fine bright line where the light catches its edge, a faint reflection of the scene in its face, and the dark stage showing through it. These panes are not flat cards pasted on top of the picture: no drop shadows, no colored fills, no colored outlines. Controls are small 3D objects in the same space, which could be picked up and turned by hand. Type is a modern sans serif in soft white: small for names, large for numbers. All data is drawn in soft white light. The heart is the only color on the screen.

Image 1 is a photograph of a whole heart. Every heart in this picture follows its look: the same deep, warm red color, the same full, taut, freshly wet tissue, and the same light, one large soft light from the upper left with a thin edge light on the far side. Image 2 is a close photograph of real heart tissue. Use it only as the reference for how the tissue looks up close: a thin clear membrane with fine wrinkles, veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy the framing or crop of either image. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration. Image 3 shows glass cards standing in space and stepping back in depth. Use it only for how such glass cards look and stand in space. Do not copy its amber outline, its colored text, its layout, its number of cards or its hearts.

What is on the screen:
- Top line, with no bar behind it: the wordmark "Systava" at the left; the menu "Cases", "Workspace", "Plan", "Report", with "Cases" marked as current; a small tag "Demo data" at the right.
- A heading "Today" with "8 cases" beside it.
- Eight cases in time order, left to right, each on its own card of clear glass. Each card carries its own small heart as a 3D object, a progress ring, a large time, the patient's name and age, the procedure, and where the case stands:
  1. "07:30", "Tobias Wren, 64", "VT ablation", "Twin ready"
  2. "08:15", "Lucia Fenwick, 73", "Coronary stent", "Procedure booked"
  3. "09:15", "Ines Calloway, 58", "AF ablation", "Plan in review"
  4. "10:00", "Soren Achebe, 55", "VT ablation", "Twin ready"
  5. "11:00", "Henrik Osei, 71", "Coronary stent", "Procedure booked"
  6. "13:30", "Priya Lindqvist, 49", "VT ablation", "Building twin"
  7. "14:30", "Odalys Brenner, 61", "AF ablation", "Building twin"
  8. "15:45", "Dara Whitlock, 66", "AF ablation", "Scan received"
- The eight small hearts are eight different patients' hearts. Each is a whole real human heart with the tip pointing down. They are plainly not copies of one heart: one is a little larger, one is rounder, one is longer and narrower, some carry a lot of yellow fat and some very little, and each is turned to a slightly different angle.
- Each heart is small, about 14 percent of the screen height tall, and floats just in front of the upper part of its card. There is no large heart anywhere on this screen.

Layout: the eight glass cards stand upright on the stage floor, side by side with a small gap between them, on a shallow arc, like a gently curved wall of glass that opens toward the viewer. The cards in the middle of the arc are the furthest away and face straight out. Toward both ends each card stands a little nearer and is turned a little further inward, toward the viewer. The turn is small, at most fifteen degrees at the two ends, so every word on every card, including the furthest cards, is sharp and easy to read. All eight cards are the same size and are tall and narrow. The first card, "07:30", is the selected one: it has stepped forward out of the arc toward the viewer, so it stands in front of the line, looks a little larger, and has a brighter edge and brighter type. On each card, from top to bottom: the small heart floating in front of the glass; under the heart a thin ring of white light lying flat, filled in as far as that case has come: one fifth of the ring for "Scan received", two fifths for "Building twin", three fifths for "Twin ready", four fifths for "Plan in review", the whole ring for "Procedure booked"; then the large time; then the name and age, the procedure and the status, each on its own line. Each card and its heart are reflected faintly in the floor.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on the glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```
