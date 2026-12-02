# Cardiac Platform - Round 2 Prompts

The prompts exactly as sent. Three prompts cover the six codes. One take each, December 1, 2026 (Mountain Time). Every prompt asks for 16:9 landscape.

| Code | Image model | Input picture | Prompt |
|---|---|---|---|
| R2-A | Nano Banana Pro (`nano_banana_pro`) | none | Photograph prompt |
| R2-B | Nano Banana Pro (`nano_banana_pro`) | `Cardiac Platform - Round 1 H5 - 2752x1536.png` | Edit prompt |
| R2-C | GPT Image 2.6 Sunburst (`gpt_image_2_6_sunburst`) | none | Photograph prompt |
| R2-D | GPT Image 2.6 Sunburst (`gpt_image_2_6_sunburst`) | `Cardiac Platform - Round 1 H5 - 2752x1536.png` | Edit prompt |
| R2-E | Seedream 5 Pro (`seedream_5`) | none | Photograph prompt |
| R2-F | Nano Banana Pro (`nano_banana_pro`) | A real photograph, CC0, not in this repo: https://commons.wikimedia.org/wiki/File:Human_heart_male_adult_autopsy.jpg | Real-photograph prompt |

Known fault in the photograph prompt: it describes "a black velvet backdrop" in the camera setup and also asks for "no cloth". R2-E drew the velvet.

## Photograph prompt (R2-A, R2-C, R2-E)

```text
An unretouched macro photograph of a fresh human heart, taken in a photo studio. Wide 16:9 landscape format, wider than tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100, one studio strobe in a large softbox above and to the left of the camera, and a black velvet backdrop that photographs as pure black. A single raw frame straight from the camera: natural, slightly muted color, real lens sharpness that falls off gently toward the far edges of the heart, fine sensor grain in the shadows. It has the plain accuracy of a plate from a medical school anatomy archive, lit with care.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the black backdrop. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The tip (apex) points down and toward the right side of the picture. The camera is very close, so the heart fills the frame from edge to edge. The top of the frame cuts across the roots of the two great vessels, the pulmonary trunk in front and the thicker aorta just behind it. The bottom of the frame cuts across the lower ventricles near the tip. The front surface of the ventricles fills the picture: the right ventricle across the middle and left, the left ventricle along the right-hand edge, and between them the left anterior descending artery in its fat-filled diagonal groove, running from beside the pulmonary trunk toward the tip. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some deeper yellow, some faintly pink where tiny vessels cross them, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries, gathers around the vessel roots and covers roughly half of the visible surface. It is not an even bubbly pattern.
- Cut vessel ends: where the great vessels are cut, the walls are thin, soft and slightly collapsed, the rims uneven and a little ragged, pale cream with pink staining, the openings out of round. A few thin, loose, translucent wisps of connective tissue cling around the vessel roots. They are not thick smooth rubber tubes with perfect round holes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no cloth, no stand, no hook.

The picture contains the heart and the black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

## Edit prompt (R2-B, R2-D)

```text
Edit the attached picture (image 1). Image 1 is the picture to change, not a style reference.

Keep everything about it exactly the same: the same heart, the same shape and pose, the same very close framing and crop, the same black background, the same soft studio light from the upper left, and the same placement of every chamber, vessel root, artery, vein and patch of fat. Do not move, add or remove anything. Same wide 16:9 landscape format as image 1.

Change only these five things, so the heart reads as real fresh tissue in an unretouched macro photograph:
1. Vessels: the red arteries and blue veins on the surface now lie underneath a thin, clear outer membrane, half sunk into the fat and muscle. They are flattened, with soft edges and muted color, and they fade in and out. They are no longer raised cords lying on top of the surface, and they cast no shadows.
2. Fat: the yellow fat becomes irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven, with small color differences from cream to deeper yellow to faint pink, under the same thin membrane with fine wrinkles. No even bubbly pattern.
3. Cut vessel ends: the cut ends of the vessels at the upper right become soft and uneven, with thin, slightly collapsed walls, irregular rims and out-of-round openings, pale cream with pink staining. No thick smooth tubes with perfect round holes.
4. Shine: the wetness becomes patchy. Small broken highlights and a few fine water beads sit next to duller, damp, almost matte areas. Remove the even glossy clear coat.
5. Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink, with faint darker patches, a fine fiber grain and tiny branching vessels in the membrane. The vessel walls at the top are mottled pink, cream and faint purple instead of one flat peach color.

Everything else stays as it is. Still clean: no blood, no drips, no pooled liquid, no hands, no tools, no tray. No text, no labels, no watermark, no border.
```

## Real-photograph prompt (R2-F)

```text
Image 1 is a real photograph of a real human heart on a black background. Make a new photograph of this same heart.

Keep its real tissue exactly as it is: the same heart, the same irregular lobes of yellow fat, the same faint vessels lying under the thin outer membrane, the same soft uneven cut vessel end at the top, the same mottled color and the same patches of muscle. Do not smooth it, do not tidy it, do not redraw the vessels as cords, do not make the fat even, and do not turn it into a model or an illustration. It must stay an unretouched photograph of real tissue.

Change only these three things:
1. Framing: wide 16:9 landscape format, wider than tall, and very close. The camera, with a 100 mm macro lens at f/11, has moved in until the heart fills the frame from edge to edge. The top of the frame cuts across the root of the great vessels and the bottom of the frame cuts across the lower ventricles near the tip, which still points down and toward the right side of the picture. Almost no background shows, and any that does is pure black.
2. Light: one studio strobe in a large softbox above and to the left of the camera, as in a carefully lit studio photograph, with a soft shadow toward the lower right. No colored light, no haze.
3. Freshness: the heart has just been rinsed with saline. The surface is damp, with patchy wet highlights and a few fine water beads next to duller, almost matte areas. No even glossy coat. The muscle that shows between the fat is a fresh deep red-brown to dusky purple-red with a fine fiber grain.

Clean, not gory: no blood, no drips, no pooled liquid, no hands, no gloves, no tools, no tray, no cloth, no stand. The picture contains the heart and the black background only: no text, no labels, no scale bar, no logo, no watermark, no border.
```
