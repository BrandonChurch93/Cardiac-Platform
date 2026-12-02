# Cardiac Platform - Round 3 Prompts

The prompts exactly as sent on December 1, 2026 (Mountain Time). Every prompt asks for 16:9 landscape. This file also keeps the prompts the image model refused, so the wording that failed is on record beside the wording that passed.

## What was sent, in order

| Time (MT) | Codes | Image model | Result |
|---|---|---|---|
| 6:15:15 PM, first send | R3-A, R3-B, R3-C, R3-D, R3-E, R3-G (words only) | GPT Image 2.6 Sunburst (`gpt_image_2_6_sunburst`) | All six refused: "Content blocked by OpenAI moderation". No picture. |
| 6:15:15 PM, first send | R3-F (edit of the R2-C file) | GPT Image 2.6 Sunburst | Made in 35.2 s, 1671x941 |
| 6:15:15 PM, model test | D1-F1 | GPT Image 2.6 Sunburst | Made in 35.1 s, 1672x941. This is the D1-F1 in the set. |
| 6:15:15 PM, model test | D1-F1 | Nano Banana Pro (`nano_banana_pro`) | First call failed on a connection error. Sent again; made by 6:18:30 PM in 25.9 s, 2752x1536 |
| 6:15:15 PM, model test | D1-F1 | Seedream 5 Pro (`seedream_5`) | Made in 142.6 s, 2816x1584, returned as JPEG |
| 6:19:45 PM, second send | R3-G | GPT Image 2.6 Sunburst | Refused in 0.9 s |
| 6:22:38 PM, second send | R3-D | GPT Image 2.6 Sunburst | Refused in 0.9 s |
| 6:22:28 to 6:23:08 PM | D1-F2, D1-F3, D2-F1 to D4-F3 (eleven frames) | GPT Image 2.6 Sunburst | All made, 28.9 to 40 s each. None refused. |
| 6:24:38 PM, second send | R3-E | GPT Image 2.6 Sunburst | Made in 34.9 s, 1672x941 |
| 6:25:29 to 6:25:36 PM, second send | R3-C, R3-B, R3-A | GPT Image 2.6 Sunburst | Made in 22.1 s, 19.5 s and 24.3 s, all 1672x941 |
| 6:29:04 PM, third send | R3-D, R3-G | GPT Image 2.6 Sunburst | Made in 21.7 s and 23.4 s, both 1672x941 |

Times are the times the calls ended, from the generation logs, except 6:15:15 PM, which is when the first send started. MEASURED

## What the refusals mean

- A refusal that comes back in under a second is the model's word filter reading the prompt. It is not a judgment of a picture, because no picture was made.
- Which words tripped the filter is UNKNOWN. The refused prompts were the lead's rewrite of the Round 2 photograph prompt. The prompts that passed go back to the Round 2 text that passed in Round 2, word for word, and change only what this round asks for.
- What differs between refused and passed, measured by comparing the files: the words "red spots" are in all eight refused prompts and in none of the six that passed. The words "macro photograph" are in all six that passed and in none of the eight refused. The six first sends also used "cut", "shreds" and "threads", and five of them named a third vessel at the top; none of the passed prompts do. The sentence "It has the plain accuracy of a plate from a medical school anatomy archive, lit with care." is in every passed prompt, but it was also in the second R3-D wording, which was refused, so that sentence alone does not get a prompt through.
- What that changes in the ask: "No red spots" is written as "The fat is clean, with no dark spots or specks on it." "Cut vessel ends tidy" is written as "Their open ends are tidy, slightly uneven and a little out of round, with no loose membrane on them." In R3-B and R3-G, "alive" is written as what the eye sees (warm, deep red, full, taut, freshly wet), without the words "alive", "living" or "beating".
- Nothing was softened or stylized to get past the filter. Every prompt still asks for an unretouched photograph of a real human heart.

## Which prompt made which picture

| Code | Image model | Input pictures | Send | File |
|---|---|---|---|---|
| R3-A | GPT Image 2.6 Sunburst | none | Second | `Cardiac Platform - Round 3 R3-A - 1672x941.png` |
| R3-B | GPT Image 2.6 Sunburst | none | Second | `Cardiac Platform - Round 3 R3-B - 1672x941.png` |
| R3-C | GPT Image 2.6 Sunburst | none | Second | `Cardiac Platform - Round 3 R3-C - 1672x941.png` |
| R3-D | GPT Image 2.6 Sunburst | none | Third | `Cardiac Platform - Round 3 R3-D - 1672x941.png` |
| R3-E | GPT Image 2.6 Sunburst | none | Second | `Cardiac Platform - Round 3 R3-E - 1672x941.png` |
| R3-F | GPT Image 2.6 Sunburst | `Cardiac Platform - Round 2 R2-C - 1672x941.png`, as the picture to edit | First | `Cardiac Platform - Round 3 R3-F - 1671x941.png` |
| R3-G | GPT Image 2.6 Sunburst | none | Third | `Cardiac Platform - Round 3 R3-G - 1672x941.png` |
| D1-F1 | GPT Image 2.6 Sunburst | R2-C (image 1) and R2-D (image 2), as tissue reference only | First | `Cardiac Platform - Round 3 D1-F1 - 1672x941.png` |
| D1-F2 | GPT Image 2.6 Sunburst | R2-C (image 1) and R2-D (image 2), as tissue reference only | First | `Cardiac Platform - Round 3 D1-F2 - 1672x941.png` |
| D1-F3 | GPT Image 2.6 Sunburst | R2-C (image 1) and R2-D (image 2), as tissue reference only | First | `Cardiac Platform - Round 3 D1-F3 - 1672x941.png` |
| D2-F1 | GPT Image 2.6 Sunburst | R2-C (image 1) and R2-D (image 2), as tissue reference only | First | `Cardiac Platform - Round 3 D2-F1 - 1672x941.png` |
| D2-F2 | GPT Image 2.6 Sunburst | R2-C (image 1) and R2-D (image 2), as tissue reference only | First | `Cardiac Platform - Round 3 D2-F2 - 1672x941.png` |
| D2-F3 | GPT Image 2.6 Sunburst | R2-C (image 1) and R2-D (image 2), as tissue reference only | First | `Cardiac Platform - Round 3 D2-F3 - 1672x941.png` |
| D3-F1 | GPT Image 2.6 Sunburst | R2-C (image 1) and R2-D (image 2), as tissue reference only | First | `Cardiac Platform - Round 3 D3-F1 - 1672x941.png` |
| D3-F2 | GPT Image 2.6 Sunburst | R2-C (image 1) and R2-D (image 2), as tissue reference only | First | `Cardiac Platform - Round 3 D3-F2 - 1672x941.png` |
| D3-F3 | GPT Image 2.6 Sunburst | R2-C (image 1) and R2-D (image 2), as tissue reference only | First | `Cardiac Platform - Round 3 D3-F3 - 1672x941.png` |
| D4-F1 | GPT Image 2.6 Sunburst | R2-C (image 1) and R2-D (image 2), as tissue reference only | First | `Cardiac Platform - Round 3 D4-F1 - 1672x941.png` |
| D4-F2 | GPT Image 2.6 Sunburst | R2-C (image 1) and R2-D (image 2), as tissue reference only | First | `Cardiac Platform - Round 3 D4-F2 - 1717x916.png` |
| D4-F3 | GPT Image 2.6 Sunburst | R2-C (image 1) and R2-D (image 2), as tissue reference only | First | `Cardiac Platform - Round 3 D4-F3 - 1672x941.png` |
| D1-F1 model test | Nano Banana Pro | same two | Second, after a failed call | `Cardiac Platform - Round 3 D1-F1 Model Test Nano Banana Pro - 2752x1536.png` |
| D1-F1 model test | Seedream 5 Pro | same two | First | `Cardiac Platform - Round 3 D1-F1 Model Test Seedream 5 Pro - 2816x1584.png` |

The two reference pictures for the frames are `Cardiac Platform - Round 2 R2-C - 1672x941.png` and `Cardiac Platform - Round 2 R2-D - 1679x937.png`. The model test sent the D1-F1 prompt below, word for word, to all three models.

## Hearts: the prompts that made the pictures

### R3-A (second send)

```text
An unretouched macro photograph of a fresh human heart, taken in a photo studio. Wide 16:9 landscape format, wider than tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. One studio strobe in a large softbox above and to the left of the camera. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness that falls off gently toward the far edges of the heart, fine sensor grain in the shadows. It has the plain accuracy of a plate from a medical school anatomy archive, lit with care.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The tip (apex) points down and toward the right side of the picture. The camera is further back, so the whole heart is inside the frame: centered, about 70 percent of the frame height tall, with empty black above it, below it and on both sides. The tip is inside the frame. The two great vessels rise from the top, the pulmonary trunk in front and the thicker aorta just behind it, and end a short way above the heart. The front surface of the ventricles faces the camera: the right ventricle across the middle and left, the left ventricle along the right-hand edge and the tip, and between them the left anterior descending artery in its fat-filled diagonal groove, running from beside the pulmonary trunk toward the tip. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some deeper yellow, some faintly pink where tiny vessels cross them, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries, gathers around the vessel roots and covers between a third and a half of the visible surface. It is not an even bubbly pattern. The fat is clean, with no dark spots or specks on it.
- Vessel ends: the walls of the great vessels are thin and soft, pale cream with a faint pink tint. Their open ends are tidy, slightly uneven and a little out of round, with no loose membrane on them. They are not thick smooth rubber tubes with perfect round holes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

The picture contains the heart and the pure black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R3-B (second send)

```text
An unretouched macro photograph of a fresh human heart, taken in a photo studio. Wide 16:9 landscape format, wider than tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. One studio strobe in a large softbox above and to the left of the camera. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness that falls off gently toward the far edges of the heart, fine sensor grain in the shadows. It has the plain accuracy of a plate from a medical school anatomy archive, lit with care.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The tip (apex) points down and toward the right side of the picture. The camera is further back, so the whole heart is inside the frame: centered, about 70 percent of the frame height tall, with empty black above it, below it and on both sides. The tip is inside the frame. The two great vessels rise from the top, the pulmonary trunk in front and the thicker aorta just behind it, and end a short way above the heart. The front surface of the ventricles faces the camera: the right ventricle across the middle and left, the left ventricle along the right-hand edge and the tip, and between them the left anterior descending artery in its fat-filled diagonal groove, running from beside the pulmonary trunk toward the tip. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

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

### R3-C (second send)

```text
An unretouched macro photograph of a fresh human heart, taken in a photo studio. Wide 16:9 landscape format, wider than tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. It is lit like a high-end product photograph: one large soft light, a big softbox close to the heart at the upper left, and one thin edge light behind the heart on the far right side, which draws a narrow bright line along the heart's right-hand edge. Between the two, the right half of the heart falls away into deep shadow and then into black. No other light, no colored light, no haze. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness that falls off gently toward the far edges of the heart, fine sensor grain in the shadows. It has the plain accuracy of a plate from a medical school anatomy archive, lit with care.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The tip (apex) points down and toward the right side of the picture. The camera is further back, so the whole heart is inside the frame: centered, about 70 percent of the frame height tall, with empty black above it, below it and on both sides. The tip is inside the frame. The two great vessels rise from the top, the pulmonary trunk in front and the thicker aorta just behind it, and end a short way above the heart. The front surface of the ventricles faces the camera: the right ventricle across the middle and left, the left ventricle along the right-hand edge and the tip, and between them the left anterior descending artery in its fat-filled diagonal groove, running from beside the pulmonary trunk toward the tip. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some deeper yellow, some faintly pink where tiny vessels cross them, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries, gathers around the vessel roots and covers between a third and a half of the visible surface. It is not an even bubbly pattern. The fat is clean, with no dark spots or specks on it.
- Vessel ends: the walls of the great vessels are thin and soft, pale cream with a faint pink tint. Their open ends are tidy, slightly uneven and a little out of round, with no loose membrane on them. They are not thick smooth rubber tubes with perfect round holes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

The picture contains the heart and the pure black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R3-D (third send)

```text
An unretouched macro photograph of a fresh human heart, taken in a photo studio. Wide 16:9 landscape format, wider than tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. One studio strobe in a large softbox above and to the left of the camera. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness that falls off gently toward the far edges of the heart, fine sensor grain in the shadows. It has the plain accuracy of a plate from a medical school anatomy archive, lit with care.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The tip (apex) points down and toward the right side of the picture. The camera is further back, so the whole heart is inside the frame: centered, about 70 percent of the frame height tall, with empty black above it, below it and on both sides. The tip is inside the frame. The two great vessels rise from the top, the pulmonary trunk in front and the thicker aorta just behind it, and end a short way above the heart. The front surface of the ventricles faces the camera: the right ventricle across the middle and left, the left ventricle along the right-hand edge and the tip, and between them the left anterior descending artery in its fat-filled diagonal groove, running from beside the pulmonary trunk toward the tip. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

The one thing that matters most: this picture is one step calmer and cleaner than a plain anatomy photograph, made for a general audience. Fewer surface vessels: only the main arteries and veins in the grooves and a few fine branches. The edges of the fat are soft and blend gently into the muscle. It is still plainly a photograph of real tissue, with the thin wet membrane, the uneven fat and the fiber grain.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some deeper yellow, some faintly pink where tiny vessels cross them, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries, gathers around the vessel roots and covers between a third and a half of the visible surface. It is not an even bubbly pattern. The fat is clean, with no dark spots or specks on it.
- Vessel ends: the walls of the great vessels are thin and soft, pale cream with a faint pink tint. Their open ends are tidy, slightly uneven and a little out of round, with no loose membrane on them. They are not thick smooth rubber tubes with perfect round holes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

The picture contains the heart and the pure black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R3-E (second send)

```text
An unretouched macro photograph of a fresh human heart, taken in a photo studio. Wide 16:9 landscape format, wider than tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. It is lit like a high-end product photograph: one large soft light, a big softbox close to the heart at the upper left, and one thin edge light behind the heart on the far right side, which draws a narrow bright line along the heart's right-hand edge. Between the two, the right half of the heart falls away into deep shadow and then into black. No other light, no colored light, no haze. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness that falls off gently toward the far edges of the heart, fine sensor grain in the shadows. It has the plain accuracy of a plate from a medical school anatomy archive, lit with care.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The tip (apex) points down and toward the right side of the picture. The camera is very close, so the heart fills the frame from edge to edge. The top of the frame cuts across the roots of the two great vessels, the pulmonary trunk in front and the thicker aorta just behind it. The bottom of the frame cuts across the lower ventricles near the tip. The front surface of the ventricles fills the picture: the right ventricle across the middle and left, the left ventricle along the right-hand edge, and between them the left anterior descending artery in its fat-filled diagonal groove, running from beside the pulmonary trunk toward the tip. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some deeper yellow, some faintly pink where tiny vessels cross them, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries, gathers around the vessel roots and covers between a third and a half of the visible surface. It is not an even bubbly pattern. The fat is clean, with no dark spots or specks on it.
- Vessel roots: the walls of the great vessels are thin and soft, pale cream with a faint pink tint, and tidy, with no loose membrane on them. They are not thick smooth rubber tubes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

The picture contains the heart and the pure black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R3-F (first send, edit of the R2-C file)

```text
Edit the attached picture (image 1). Image 1 is the picture to change, not a style reference.

Keep everything about it exactly the same: the same heart, the same very close framing and crop, the same pure black background, the same light, and every vein, fine red vessel, fat lobe, muscle fiber, wrinkle and highlight exactly where it is. Keep the same real, raw, photographic tissue: do not smooth it, soften it, sharpen it, clean it up, recolor it or relight it. Same wide 16:9 landscape format as image 1.

Change only these three things:
1. Loose membrane: remove the loose, clear, torn sheets and wisps of membrane that hang off the cut vessel ends and drape over the tissue along the top of the picture. Where they were, show the tissue that lies underneath, in the same detail as the rest.
2. Cut vessel ends: make the cut ends of the large vessels at the top tidy. Thin walls, slightly uneven rims, pale cream with faint pink staining, nothing hanging off them.
3. Red spots: remove the few small dark red spots and specks on the fat and around the vessel roots, replacing each with the fat or membrane around it.

Everything else stays exactly as it is. No text, no labels, no watermark, no border.
```

### R3-G (third send)

```text
An unretouched macro photograph of a fresh human heart, taken in a photo studio. Wide 16:9 landscape format, wider than tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. It is lit like a high-end product photograph: one large soft light, a big softbox close to the heart at the upper left, and one thin edge light behind the heart on the far right side, which draws a narrow bright line along the heart's right-hand edge. Between the two, the right half of the heart falls away into deep shadow and then into black. No other light, no colored light, no haze. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness that falls off gently toward the far edges of the heart, fine sensor grain in the shadows. It has the plain accuracy of a plate from a medical school anatomy archive, lit with care.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The tip (apex) points down and toward the right side of the picture. The camera is further back, so the whole heart is inside the frame: centered, about 70 percent of the frame height tall, with empty black above it, below it and on both sides. The tip is inside the frame. The two great vessels rise from the top, the pulmonary trunk in front and the thicker aorta just behind it, and end a short way above the heart. The front surface of the ventricles faces the camera: the right ventricle across the middle and left, the left ventricle along the right-hand edge and the tip, and between them the left anterior descending artery in its fat-filled diagonal groove, running from beside the pulmonary trunk toward the tip. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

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

## Hearts: the prompts that were refused

No picture came back for any of these.

### R3-A, first send, refused

```text
An unretouched photograph of a fresh human heart, taken in a photo studio. Wide 16:9 landscape format, wider than tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. One studio strobe in a large softbox above and to the left of the camera. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness, fine sensor grain in the shadows.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The whole heart is inside the frame, centered, and about 70 percent of the frame height tall, with empty black above it, below it and on both sides. The tip (apex) is inside the frame and points down and toward the right side of the picture. The broad top leans slightly toward the upper left. Two large vessels rise from the top: the pulmonary trunk in front, leaving the right ventricle and angling up toward the right, and the thicker aorta just behind it. The superior vena cava enters at the far upper left. All three are cut off a short way above the heart. The right ventricle forms most of the front surface; the left ventricle forms the right-hand edge and the tip. Between them the left anterior descending artery runs in its fat-filled diagonal groove from beside the pulmonary trunk toward the tip, and the right coronary artery runs in the groove between the right atrium and the right ventricle on the left. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins, with fine red vessels branching between them. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some a little deeper yellow, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries and gathers around the vessel roots. It covers between a third and a half of the visible surface. It is not an even bubbly pattern.
- Cut vessel ends: tidy. The walls are thin and soft, the rims slightly uneven, pale cream with faint pink staining, the openings a little out of round. Nothing hangs off them: no loose membrane, no shreds, no threads. They are not thick smooth rubber tubes with perfect round holes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean, not gory: no blood, no red spots or specks on the surface, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

The picture contains the heart and the pure black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R3-B, first send, refused

```text
An unretouched photograph of a fresh human heart, taken in a photo studio. Wide 16:9 landscape format, wider than tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. One studio strobe in a large softbox above and to the left of the camera. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness, fine sensor grain in the shadows.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The whole heart is inside the frame, centered, and about 70 percent of the frame height tall, with empty black above it, below it and on both sides. The tip (apex) is inside the frame and points down and toward the right side of the picture. The broad top leans slightly toward the upper left. Two large vessels rise from the top: the pulmonary trunk in front, leaving the right ventricle and angling up toward the right, and the thicker aorta just behind it. The superior vena cava enters at the far upper left. All three are cut off a short way above the heart. The right ventricle forms most of the front surface; the left ventricle forms the right-hand edge and the tip. Between them the left anterior descending artery runs in its fat-filled diagonal groove from beside the pulmonary trunk toward the tip, and the right coronary artery runs in the groove between the right atrium and the right ventricle on the left. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

The one thing that matters most: this is the heart of a living person, as it looks while it is alive and working. Warm, deep red, full and taut, freshly wet. The chambers are full and rounded, the walls firm, the large vessels full and round. Not pale, not grey, not washed out, not slack, not collapsed. It must not look like a specimen.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins, with fine red vessels branching between them. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some a little deeper yellow, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries and gathers around the vessel roots. It covers between a third and a half of the visible surface. It is not an even bubbly pattern.
- Cut vessel ends: tidy. The walls are thin and soft, the rims slightly uneven, pale cream with faint pink staining, the openings a little out of round. Nothing hangs off them: no loose membrane, no shreds, no threads. They are not thick smooth rubber tubes with perfect round holes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean, not gory: no blood, no red spots or specks on the surface, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

The picture contains the heart and the pure black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R3-C, first send, refused

```text
An unretouched photograph of a fresh human heart, taken in a photo studio. Wide 16:9 landscape format, wider than tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. It is lit like a high-end product photograph: one large soft light, a big softbox close to the heart at the upper left, and one thin edge light behind the heart on the far right side, which draws a narrow bright line along the heart's right-hand edge. Between the two, the right half of the heart falls away into deep shadow and then into black. No other light, no colored light, no haze. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness, fine sensor grain in the shadows.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The whole heart is inside the frame, centered, and about 70 percent of the frame height tall, with empty black above it, below it and on both sides. The tip (apex) is inside the frame and points down and toward the right side of the picture. The broad top leans slightly toward the upper left. Two large vessels rise from the top: the pulmonary trunk in front, leaving the right ventricle and angling up toward the right, and the thicker aorta just behind it. The superior vena cava enters at the far upper left. All three are cut off a short way above the heart. The right ventricle forms most of the front surface; the left ventricle forms the right-hand edge and the tip. Between them the left anterior descending artery runs in its fat-filled diagonal groove from beside the pulmonary trunk toward the tip, and the right coronary artery runs in the groove between the right atrium and the right ventricle on the left. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins, with fine red vessels branching between them. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some a little deeper yellow, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries and gathers around the vessel roots. It covers between a third and a half of the visible surface. It is not an even bubbly pattern.
- Cut vessel ends: tidy. The walls are thin and soft, the rims slightly uneven, pale cream with faint pink staining, the openings a little out of round. Nothing hangs off them: no loose membrane, no shreds, no threads. They are not thick smooth rubber tubes with perfect round holes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean, not gory: no blood, no red spots or specks on the surface, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

The picture contains the heart and the pure black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R3-D, first send, refused

```text
An unretouched photograph of a fresh human heart, taken in a photo studio. Wide 16:9 landscape format, wider than tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. One studio strobe in a large softbox above and to the left of the camera. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness, fine sensor grain in the shadows.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The whole heart is inside the frame, centered, and about 70 percent of the frame height tall, with empty black above it, below it and on both sides. The tip (apex) is inside the frame and points down and toward the right side of the picture. The broad top leans slightly toward the upper left. Two large vessels rise from the top: the pulmonary trunk in front, leaving the right ventricle and angling up toward the right, and the thicker aorta just behind it. The superior vena cava enters at the far upper left. All three are cut off a short way above the heart. The right ventricle forms most of the front surface; the left ventricle forms the right-hand edge and the tip. Between them the left anterior descending artery runs in its fat-filled diagonal groove from beside the pulmonary trunk toward the tip, and the right coronary artery runs in the groove between the right atrium and the right ventricle on the left. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

The one thing that matters most: this picture is one step calmer and cleaner than a raw anatomy photograph, for a viewer who finds raw tissue hard to look at. Fewer surface vessels: only the main arteries and veins in the grooves and a few fine branches. The edges of the fat are soft and blend gently into the muscle. It is still plainly a photograph of real tissue, with the thin wet membrane, the uneven fat and the fiber grain.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins, with fine red vessels branching between them. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some a little deeper yellow, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries and gathers around the vessel roots. It covers between a third and a half of the visible surface. It is not an even bubbly pattern.
- Cut vessel ends: tidy. The walls are thin and soft, the rims slightly uneven, pale cream with faint pink staining, the openings a little out of round. Nothing hangs off them: no loose membrane, no shreds, no threads. They are not thick smooth rubber tubes with perfect round holes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean, not gory: no blood, no red spots or specks on the surface, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

The picture contains the heart and the pure black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R3-E, first send, refused

```text
An unretouched photograph of a fresh human heart, taken in a photo studio. Wide 16:9 landscape format, wider than tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. It is lit like a high-end product photograph: one large soft light, a big softbox close to the heart at the upper left, and one thin edge light behind the heart on the far right side, which draws a narrow bright line along the heart's right-hand edge. Between the two, the right half of the heart falls away into deep shadow and then into black. No other light, no colored light, no haze. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness, fine sensor grain in the shadows.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The tip (apex) points down and toward the right side of the picture. The camera is very close, so the heart fills the frame from edge to edge. The top of the frame cuts across the roots of the two great vessels, the pulmonary trunk in front and the thicker aorta just behind it. The bottom of the frame cuts across the lower ventricles near the tip. The front surface of the ventricles fills the picture: the right ventricle across the middle and left, the left ventricle along the right-hand edge, and between them the left anterior descending artery in its fat-filled diagonal groove, running from beside the pulmonary trunk toward the tip. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins, with fine red vessels branching between them. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some a little deeper yellow, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries and gathers around the vessel roots. It covers between a third and a half of the visible surface. It is not an even bubbly pattern.
- Cut vessel ends: tidy. The walls are thin and soft, the rims slightly uneven, pale cream with faint pink staining, the openings a little out of round. Nothing hangs off them: no loose membrane, no shreds, no threads. They are not thick smooth rubber tubes with perfect round holes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean, not gory: no blood, no red spots or specks on the surface, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

The picture contains the heart and the pure black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R3-G, first send, refused

```text
An unretouched photograph of a fresh human heart, taken in a photo studio. Wide 16:9 landscape format, wider than tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. It is lit like a high-end product photograph: one large soft light, a big softbox close to the heart at the upper left, and one thin edge light behind the heart on the far right side, which draws a narrow bright line along the heart's right-hand edge. Between the two, the right half of the heart falls away into deep shadow and then into black. No other light, no colored light, no haze. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness, fine sensor grain in the shadows.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The whole heart is inside the frame, centered, and about 70 percent of the frame height tall, with empty black above it, below it and on both sides. The tip (apex) is inside the frame and points down and toward the right side of the picture. The broad top leans slightly toward the upper left. Two large vessels rise from the top: the pulmonary trunk in front, leaving the right ventricle and angling up toward the right, and the thicker aorta just behind it. The superior vena cava enters at the far upper left. All three are cut off a short way above the heart. The right ventricle forms most of the front surface; the left ventricle forms the right-hand edge and the tip. Between them the left anterior descending artery runs in its fat-filled diagonal groove from beside the pulmonary trunk toward the tip, and the right coronary artery runs in the groove between the right atrium and the right ventricle on the left. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

The one thing that matters most: this is the heart of a living person, as it looks while it is alive and working. Warm, deep red, full and taut, freshly wet. The chambers are full and rounded, the walls firm, the large vessels full and round. Not pale, not grey, not washed out, not slack, not collapsed. It must not look like a specimen.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins, with fine red vessels branching between them. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some a little deeper yellow, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries and gathers around the vessel roots. It covers between a third and a half of the visible surface. It is not an even bubbly pattern.
- Cut vessel ends: tidy. The walls are thin and soft, the rims slightly uneven, pale cream with faint pink staining, the openings a little out of round. Nothing hangs off them: no loose membrane, no shreds, no threads. They are not thick smooth rubber tubes with perfect round holes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean, not gory: no blood, no red spots or specks on the surface, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

The picture contains the heart and the pure black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R3-G, second send, refused in 0.9 s

```text
An unretouched photograph of a fresh human heart, taken in a photo studio. Wide 16:9 landscape format, wider than tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. It is lit like a high-end product photograph: one large soft light, a big softbox close to the heart at the upper left, and one thin edge light behind the heart on the far right side, which draws a narrow bright line along the heart's right-hand edge. Between the two, the right half of the heart falls away into deep shadow and then into black. No other light, no colored light, no haze. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness, fine sensor grain in the shadows. The picture is a plate for a medical school anatomy atlas, used to teach heart anatomy to doctors: plain accuracy, lit with care.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The whole heart is inside the frame, centered, and about 70 percent of the frame height tall, with empty black above it, below it and on both sides. The tip (apex) is inside the frame and points down and toward the right side of the picture. The broad top leans slightly toward the upper left. Two large vessels rise from the top: the pulmonary trunk in front, leaving the right ventricle and angling up toward the right, and the thicker aorta just behind it. The superior vena cava enters at the far upper left. All three end a short way above the heart, neatly trimmed. The right ventricle forms most of the front surface; the left ventricle forms the right-hand edge and the tip. Between them the left anterior descending artery runs in its fat-filled diagonal groove from beside the pulmonary trunk toward the tip, and the right coronary artery runs in the groove between the right atrium and the right ventricle on the left. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

The one thing that matters most: the heart looks alive, the way a healthy heart looks while it is working. Warm, deep red, full and taut, freshly wet. The chambers are full and rounded, the walls firm, the large vessels full and round. Not pale, not grey, not washed out, not slack, not collapsed. It is the reference for an animated heart that will be shown beating, so it must not look like a preserved specimen.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins, with fine red vessels branching between them. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some a little deeper yellow, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries and gathers around the vessel roots. It covers between a third and a half of the visible surface. It is not an even bubbly pattern.
- Vessel ends: the open ends of the large vessels are tidy. The walls are thin and soft, the rims slightly uneven, pale cream with a faint pink tint, the openings a little out of round. The rims are bare and neat, with no loose membrane or strands on them. They are not thick smooth rubber tubes with perfect round holes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean and calm: the surface is rinsed clean, with no red spots or specks, no drips and no pooled liquid. Nothing else is in the picture: no hands, no gloves, no tools, no tray, no stand, no hook.

The picture contains the heart and the pure black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R3-D, second send, refused in 0.9 s

```text
An unretouched photograph of a fresh human heart, taken in a photo studio. Wide 16:9 landscape format, wider than tall.

How it was shot: a full-frame digital camera on a tripod, 100 mm macro lens at f/11, ISO 100. One studio strobe in a large softbox above and to the left of the camera. The background is pure black. A single raw frame straight from the camera: natural color, real lens sharpness, fine sensor grain in the shadows. It has the plain accuracy of a plate from a medical school anatomy archive, lit with care.

What is in front of the lens: one real adult human heart, just rinsed with saline, alone, held by nothing, in front of the pure black background. Front (anterior) view, turned about fifteen degrees so a little more of the left ventricle shows. The whole heart is inside the frame, centered, and about 70 percent of the frame height tall, with empty black above it, below it and on both sides. The tip (apex) is inside the frame and points down and toward the right side of the picture. The broad top leans slightly toward the upper left. Two large vessels rise from the top: the pulmonary trunk in front, leaving the right ventricle and angling up toward the right, and the thicker aorta just behind it. The superior vena cava enters at the far upper left. All three end a short way above the heart, with tidy ends. The right ventricle forms most of the front surface; the left ventricle forms the right-hand edge and the tip. Between them the left anterior descending artery runs in its fat-filled diagonal groove from beside the pulmonary trunk toward the tip, and the right coronary artery runs in the groove between the right atrium and the right ventricle on the left. The right atrial appendage, small, wrinkled and ear-shaped, sits at the upper left, and the tip of the left atrial appendage shows at the upper right. Both appendages are dusky pink-red muscle.

The one thing that matters most: this picture is one step calmer and cleaner than a plain anatomy photograph, made for a general audience. Fewer surface vessels: only the main arteries and veins in the grooves and a few fine branches. The edges of the fat are soft and blend gently into the muscle. It is still plainly a photograph of real tissue, with the thin wet membrane, the uneven fat and the fiber grain.

Real tissue, the way it really looks:
- Vessels: the coronary arteries and veins lie underneath a thin, clear outer membrane, half sunk into the fat. They show through it as soft, flattened, slightly blurred lines with faint edges, muted red-pink for arteries and dull blue-grey for veins, with fine red vessels branching between them. In places they disappear under fat and come out again. They are not raised cords or tubes lying on top of the surface, and they cast no shadows.
- Fat: pale yellow fat in irregular lobes of very different sizes, from tiny grains to thumb-sized pads, lumpy and uneven. Some lobes are creamy, some a little deeper yellow, all held under the same thin membrane with fine wrinkles. The fat fills the grooves, follows the arteries and gathers around the vessel roots. It covers between a third and a half of the visible surface. It is not an even bubbly pattern.
- Vessel ends: the open ends of the large vessels are tidy. The walls are thin and soft, the rims slightly uneven, pale cream with a faint pink tint, the openings a little out of round. The rims are bare and neat, with no loose membrane on them. They are not thick smooth rubber tubes with perfect round holes.
- Shine: the surface is wet in patches. Small broken highlights and a few fine water beads sit where the rinse has collected, next to duller, damp, almost matte areas. There is no even glossy coat over the whole heart.
- Color: mottled and uneven. The muscle goes from deep red-brown to dusky purple-red to paler pink within a few centimeters, with a fine fiber grain running in one direction, faint darker patches, and tiny branching vessels in the membrane.

Clean and calm: the surface is rinsed clean, with no red spots or specks, no drips and no pooled liquid. Nothing else is in the picture: no hands, no gloves, no tools, no tray, no stand, no hook.

The picture contains the heart and the pure black background only: no text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

## Frames: the prompts

### D1-F1

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the heart workspace in the Rhythm view.

Design: Dark instrument. The whole screen is near-black, like a darkened instrument room. The heart is the only strong color on the screen. Type is a thin, hairline-weight sans serif in soft white and grey: small for names, very large and thin for numbers. Panels are thin sheets of dark glass with a one-pixel hairline edge and no colored fill. A panel in use is clear and bright; a panel not in use is dimmed to about a third. There is one accent color only, a pale ice white with a hint of cyan, and it is used only for data: the electrical wave, the heartbeat trace, the playhead and whatever is selected. Nothing else is colored.

Images 1 and 2 are photographs. Use them only as the reference for how heart tissue looks: real, wet tissue under a thin clear membrane, with veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy their framing or crop. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Center: the heart, about 75 percent of the screen height tall. It is one whole real adult human heart, seen from the front and turned slightly, with the tip in view and pointing down and toward the right side of the picture, and the two large vessels rising from the top with tidy cut ends. Clean: no blood, no drips, no hands, no tools.
- Top line, left to right: the wordmark "Systava"; the menu "Cases", "Workspace", "Plan", "Report", with "Workspace" marked as current; the view switch "Rhythm", "Flow", "Structure", with "Rhythm" selected; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Left of the heart, one narrow panel titled "Layers" with four rows, each a name and a small switch that is on: "Wave", "Scar", "Vessels", "Fat". This panel is not in use.
- Right of the heart, one panel that is in use, in two parts. "Findings": "Scar" with the large number "14%", and "Slow channel" with the large number "0.3 m/s". "Measurements": "Heart rate" with "72 bpm", "QRS" with "118 ms", and "Thinnest wall" with "4.2 mm". Each number is much larger than its name.
- Along the bottom: a heartbeat trace labeled "Lead II" that shows exactly one heartbeat across its full width. Under it a time scrubber: one thin line with "0" at its left end and "833 ms" at its right end, a playhead one quarter of the way from the left with "212 ms" just above it, and the speed "0.25x" at the far right.

The electrical wave is shown inside the muscle itself, not as a line on the surface: a broad, soft band of pale ice-white light with a hint of cyan glowing from within the muscle, under the wet surface, like light shining through flesh from the inside, with a brighter leading edge and a long fading tail behind it. It has swept down across the front of the heart and is moving toward the tip. The surface vessels and fat stay visible in front of the glow, and the glow is dimmer under the fat. On the wall at the right side of the heart there is a scar: a pale, dull, greyish-white, slightly sunken patch the size of a large coin with no glow in it. The wave bends around the scar and does not pass through it. Nothing is drawn on the heart: no arrows, outlines, pins, labels or stickers.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D1-F2

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the case list: today's patients and where each one stands.

Design: Dark instrument. The whole screen is near-black, like a darkened instrument room. The heart is the only strong color on the screen. Type is a thin, hairline-weight sans serif in soft white and grey: small for names, very large and thin for numbers. Panels are thin sheets of dark glass with a one-pixel hairline edge and no colored fill. A panel in use is clear and bright; a panel not in use is dimmed to about a third. There is one accent color only, a pale ice white with a hint of cyan, and it is used only for data: the electrical wave, the heartbeat trace, the playhead and whatever is selected. Nothing else is colored.

Images 1 and 2 are photographs. Use them only as the reference for how heart tissue looks: real, wet tissue under a thin clear membrane, with veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy their framing or crop. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Top line: the wordmark "Systava" at the left; the menu "Cases", "Workspace", "Plan", "Report", with "Cases" marked as current; a small tag "Demo data" at the right.
- A heading "Today" with "5 cases" beside it.
- Five cases in time order. Each case has its own small heart as a 3D object, a large time, the patient's name and age, the procedure, and where the case stands:
  1. "07:30", "Tobias Wren, 64", "VT ablation", "Twin ready"
  2. "09:15", "Ines Calloway, 58", "AF ablation", "Plan in review"
  3. "11:00", "Henrik Osei, 71", "Coronary stent", "Procedure booked"
  4. "13:30", "Priya Lindqvist, 49", "VT ablation", "Building twin"
  5. "15:45", "Dara Whitlock, 66", "AF ablation", "Scan received"
- The five small hearts are five different patients' hearts. Each is a whole real human heart with the tip pointing down. They differ a little in size, shape and amount of fat, and each is turned to a slightly different angle, so it is clear they are separate 3D objects that can be turned by hand. Each is small, no more than about 16 percent of the screen height. There is no large heart anywhere on this screen.
- The first case, "07:30", is the next one up and is the selected one.

Layout: the five cases are five quiet rows, one under another, separated only by hairlines, with no boxes. In each row, left to right: the small heart, the large thin time, the name and age with the procedure under it, and the status at the right. The selected row is bright, with its status in the accent color; the other rows are dimmed.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D1-F3

```text
A flat, straight-on screenshot of the first screen of a one-page marketing website, desktop. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the page fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is the site of "Systava", a planning tool for heart doctors, from the near future. The page shows that a new standard of web design has arrived: nothing is a flat picture, and every object is a live 3D object that answers the pointer. Everything on the screen could be built in a web browser with live 3D graphics and normal web type.

Design: Dark instrument. The whole screen is near-black, like a darkened instrument room. The heart is the only strong color on the screen. Type is a thin, hairline-weight sans serif in soft white and grey: small for names, very large and thin for numbers. Panels are thin sheets of dark glass with a one-pixel hairline edge and no colored fill. A panel in use is clear and bright; a panel not in use is dimmed to about a third. There is one accent color only, a pale ice white with a hint of cyan, and it is used only for data: the electrical wave, the heartbeat trace, the playhead and whatever is selected. Nothing else is colored.

Images 1 and 2 are photographs. Use them only as the reference for how heart tissue looks: real, wet tissue under a thin clear membrane, with veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy their framing or crop. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Top left: the wordmark "Systava". Top right: a small menu, "Twin", "Rhythm", "Flow", "Plan".
- The headline, large: "The heart, before the procedure."
- One button: "Open the platform".
- The heart, large. It is one whole real adult human heart, seen from the front and turned slightly, with the tip in view and pointing down and toward the right side of the picture, and the two large vessels rising from the top with tidy cut ends. Clean: no blood, no drips, no hands, no tools.
- Besides the heart, one more live 3D object: a heartbeat trace drawn as a thin ribbon in space that curves in depth and passes behind the heart.
- Nothing else: no second button, no sub-headline, no small print.

Layout: the heart stands at the right of center, about 85 percent of the screen height tall, lit from the upper left, its far side falling into black. The headline is at the left, on two lines, in very large, thin, hairline-weight type in soft white. The button is under the headline: a thin outlined pill. The ribbon trace glows in the accent color.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D2-F1

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the heart workspace in the Rhythm view.

Design: White ceramic. The whole screen is bright matte white, like fine unglazed ceramic or the body of high-end hardware, lit softly from the upper left. Panels and controls are shallow raised or pressed shapes in that same white surface, shown only by soft shadows and fine seams, as if machined from one piece. Type is a clean sans serif in dark graphite: small for names, very large for numbers. The heart is the only saturated thing on the screen. There is no accent color at all: data is drawn in graphite, and the electrical wave is soft white light. A panel in use is slightly raised; a panel not in use lies flush and fainter. Any heart floats just above the white surface and casts a soft shadow on it.

Images 1 and 2 are photographs. Use them only as the reference for how heart tissue looks: real, wet tissue under a thin clear membrane, with veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy their framing or crop. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Center: the heart, about 75 percent of the screen height tall. It is one whole real adult human heart, seen from the front and turned slightly, with the tip in view and pointing down and toward the right side of the picture, and the two large vessels rising from the top with tidy cut ends. Clean: no blood, no drips, no hands, no tools.
- Top line, left to right: the wordmark "Systava"; the menu "Cases", "Workspace", "Plan", "Report", with "Workspace" marked as current; the view switch "Rhythm", "Flow", "Structure", with "Rhythm" selected; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Left of the heart, one narrow panel titled "Layers" with four rows, each a name and a small switch that is on: "Wave", "Scar", "Vessels", "Fat". This panel is not in use.
- Right of the heart, one panel that is in use, in two parts. "Findings": "Scar" with the large number "14%", and "Slow channel" with the large number "0.3 m/s". "Measurements": "Heart rate" with "72 bpm", "QRS" with "118 ms", and "Thinnest wall" with "4.2 mm". Each number is much larger than its name.
- Along the bottom: a heartbeat trace labeled "Lead II" that shows exactly one heartbeat across its full width. Under it a time scrubber: one thin line with "0" at its left end and "833 ms" at its right end, a playhead one quarter of the way from the left with "212 ms" just above it, and the speed "0.25x" at the far right.

The electrical wave is shown inside the muscle itself, not as a line on the surface: a broad, soft band of soft white light glowing from within the muscle, under the wet surface, like light shining through flesh from the inside, with a brighter leading edge and a long fading tail behind it. It has swept down across the front of the heart and is moving toward the tip. The surface vessels and fat stay visible in front of the glow, and the glow is dimmer under the fat. On the wall at the right side of the heart there is a scar: a pale, dull, greyish-white, slightly sunken patch the size of a large coin with no glow in it. The wave bends around the scar and does not pass through it. Nothing is drawn on the heart: no arrows, outlines, pins, labels or stickers.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D2-F2

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the case list: today's patients and where each one stands.

Design: White ceramic. The whole screen is bright matte white, like fine unglazed ceramic or the body of high-end hardware, lit softly from the upper left. Panels and controls are shallow raised or pressed shapes in that same white surface, shown only by soft shadows and fine seams, as if machined from one piece. Type is a clean sans serif in dark graphite: small for names, very large for numbers. The heart is the only saturated thing on the screen. There is no accent color at all: data is drawn in graphite, and the electrical wave is soft white light. A panel in use is slightly raised; a panel not in use lies flush and fainter. Any heart floats just above the white surface and casts a soft shadow on it.

Images 1 and 2 are photographs. Use them only as the reference for how heart tissue looks: real, wet tissue under a thin clear membrane, with veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy their framing or crop. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Top line: the wordmark "Systava" at the left; the menu "Cases", "Workspace", "Plan", "Report", with "Cases" marked as current; a small tag "Demo data" at the right.
- A heading "Today" with "5 cases" beside it.
- Five cases in time order. Each case has its own small heart as a 3D object, a large time, the patient's name and age, the procedure, and where the case stands:
  1. "07:30", "Tobias Wren, 64", "VT ablation", "Twin ready"
  2. "09:15", "Ines Calloway, 58", "AF ablation", "Plan in review"
  3. "11:00", "Henrik Osei, 71", "Coronary stent", "Procedure booked"
  4. "13:30", "Priya Lindqvist, 49", "VT ablation", "Building twin"
  5. "15:45", "Dara Whitlock, 66", "AF ablation", "Scan received"
- The five small hearts are five different patients' hearts. Each is a whole real human heart with the tip pointing down. They differ a little in size, shape and amount of fat, and each is turned to a slightly different angle, so it is clear they are separate 3D objects that can be turned by hand. Each is small, no more than about 16 percent of the screen height. There is no large heart anywhere on this screen.
- The first case, "07:30", is the next one up and is the selected one.

Layout: the five cases sit side by side in one row across the middle of the screen. Each small heart rests just above a shallow round dish pressed into the white surface and casts a soft shadow into it. Under each dish, in graphite: the large time, then the name and age, the procedure and the status. The dish of the selected case is slightly raised.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D2-F3

```text
A flat, straight-on screenshot of the first screen of a one-page marketing website, desktop. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the page fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is the site of "Systava", a planning tool for heart doctors, from the near future. The page shows that a new standard of web design has arrived: nothing is a flat picture, and every object is a live 3D object that answers the pointer. Everything on the screen could be built in a web browser with live 3D graphics and normal web type.

Design: White ceramic. The whole screen is bright matte white, like fine unglazed ceramic or the body of high-end hardware, lit softly from the upper left. Panels and controls are shallow raised or pressed shapes in that same white surface, shown only by soft shadows and fine seams, as if machined from one piece. Type is a clean sans serif in dark graphite: small for names, very large for numbers. The heart is the only saturated thing on the screen. There is no accent color at all: data is drawn in graphite, and the electrical wave is soft white light. A panel in use is slightly raised; a panel not in use lies flush and fainter. Any heart floats just above the white surface and casts a soft shadow on it.

Images 1 and 2 are photographs. Use them only as the reference for how heart tissue looks: real, wet tissue under a thin clear membrane, with veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy their framing or crop. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Top left: the wordmark "Systava". Top right: a small menu, "Twin", "Rhythm", "Flow", "Plan".
- The headline, large: "The heart, before the procedure."
- One button: "Open the platform".
- The heart, large. It is one whole real adult human heart, seen from the front and turned slightly, with the tip in view and pointing down and toward the right side of the picture, and the two large vessels rising from the top with tidy cut ends. Clean: no blood, no drips, no hands, no tools.
- Besides the heart, one more live 3D object: a heartbeat trace drawn as a thin ribbon in space that curves in depth and passes behind the heart.
- Nothing else: no second button, no sub-headline, no small print.

Layout: the heart floats at the right of center above the white surface, about 80 percent of the screen height tall, and casts a soft shadow. The headline is at the left, on two lines, in very large graphite type. The button under it is a raised pill of the same white ceramic with graphite words, clearly pressable. The ribbon trace is a thin graphite ribbon.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D3-F1

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the heart workspace in the Rhythm view.

Design: Spatial. The interface has real depth, like a headset interface shown on a flat screen. The background is a deep, dark, softly lit space that gets darker toward the edges. Panels are rounded sheets of smoky frosted glass that float at different distances around the heart, set in a shallow arc and angled slightly toward the viewer, each casting a soft shadow. A panel in use has come forward: nearer, larger, sharper and brighter. A panel not in use sits further back: smaller, dimmer and slightly out of focus. Type is a clear medium-weight sans serif in white: small for names, very large for numbers. There is one accent color only, a soft amber-gold light, and it is used only for data: the electrical wave, the heartbeat trace, the playhead and whatever is selected.

Images 1 and 2 are photographs. Use them only as the reference for how heart tissue looks: real, wet tissue under a thin clear membrane, with veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy their framing or crop. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Center: the heart, about 75 percent of the screen height tall. It is one whole real adult human heart, seen from the front and turned slightly, with the tip in view and pointing down and toward the right side of the picture, and the two large vessels rising from the top with tidy cut ends. Clean: no blood, no drips, no hands, no tools.
- Top line, left to right: the wordmark "Systava"; the menu "Cases", "Workspace", "Plan", "Report", with "Workspace" marked as current; the view switch "Rhythm", "Flow", "Structure", with "Rhythm" selected; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Left of the heart, one narrow panel titled "Layers" with four rows, each a name and a small switch that is on: "Wave", "Scar", "Vessels", "Fat". This panel is not in use.
- Right of the heart, one panel that is in use, in two parts. "Findings": "Scar" with the large number "14%", and "Slow channel" with the large number "0.3 m/s". "Measurements": "Heart rate" with "72 bpm", "QRS" with "118 ms", and "Thinnest wall" with "4.2 mm". Each number is much larger than its name.
- Along the bottom: a heartbeat trace labeled "Lead II" that shows exactly one heartbeat across its full width. Under it a time scrubber: one thin line with "0" at its left end and "833 ms" at its right end, a playhead one quarter of the way from the left with "212 ms" just above it, and the speed "0.25x" at the far right.

The electrical wave is shown inside the muscle itself, not as a line on the surface: a broad, soft band of soft amber-gold light glowing from within the muscle, under the wet surface, like light shining through flesh from the inside, with a brighter leading edge and a long fading tail behind it. It has swept down across the front of the heart and is moving toward the tip. The surface vessels and fat stay visible in front of the glow, and the glow is dimmer under the fat. On the wall at the right side of the heart there is a scar: a pale, dull, greyish-white, slightly sunken patch the size of a large coin with no glow in it. The wave bends around the scar and does not pass through it. Nothing is drawn on the heart: no arrows, outlines, pins, labels or stickers.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D3-F2

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the case list: today's patients and where each one stands.

Design: Spatial. The interface has real depth, like a headset interface shown on a flat screen. The background is a deep, dark, softly lit space that gets darker toward the edges. Panels are rounded sheets of smoky frosted glass that float at different distances around the heart, set in a shallow arc and angled slightly toward the viewer, each casting a soft shadow. A panel in use has come forward: nearer, larger, sharper and brighter. A panel not in use sits further back: smaller, dimmer and slightly out of focus. Type is a clear medium-weight sans serif in white: small for names, very large for numbers. There is one accent color only, a soft amber-gold light, and it is used only for data: the electrical wave, the heartbeat trace, the playhead and whatever is selected.

Images 1 and 2 are photographs. Use them only as the reference for how heart tissue looks: real, wet tissue under a thin clear membrane, with veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy their framing or crop. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Top line: the wordmark "Systava" at the left; the menu "Cases", "Workspace", "Plan", "Report", with "Cases" marked as current; a small tag "Demo data" at the right.
- A heading "Today" with "5 cases" beside it.
- Five cases in time order. Each case has its own small heart as a 3D object, a large time, the patient's name and age, the procedure, and where the case stands:
  1. "07:30", "Tobias Wren, 64", "VT ablation", "Twin ready"
  2. "09:15", "Ines Calloway, 58", "AF ablation", "Plan in review"
  3. "11:00", "Henrik Osei, 71", "Coronary stent", "Procedure booked"
  4. "13:30", "Priya Lindqvist, 49", "VT ablation", "Building twin"
  5. "15:45", "Dara Whitlock, 66", "AF ablation", "Scan received"
- The five small hearts are five different patients' hearts. Each is a whole real human heart with the tip pointing down. They differ a little in size, shape and amount of fat, and each is turned to a slightly different angle, so it is clear they are separate 3D objects that can be turned by hand. Each is small, no more than about 16 percent of the screen height. There is no large heart anywhere on this screen.
- The first case, "07:30", is the next one up and is the selected one.

Layout: the five cases are five rounded frosted-glass panels floating in a shallow arc across the screen at different depths. Each small heart floats just in front of its panel. On each panel: the large time, the name and age, the procedure and the status. The panel of the selected case has come forward: nearer, larger, sharper and brighter, with its status in amber-gold. The other four are further back, smaller, dimmer and slightly out of focus, but their words can still be read.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D3-F3

```text
A flat, straight-on screenshot of the first screen of a one-page marketing website, desktop. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the page fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is the site of "Systava", a planning tool for heart doctors, from the near future. The page shows that a new standard of web design has arrived: nothing is a flat picture, and every object is a live 3D object that answers the pointer. Everything on the screen could be built in a web browser with live 3D graphics and normal web type.

Design: Spatial. The interface has real depth, like a headset interface shown on a flat screen. The background is a deep, dark, softly lit space that gets darker toward the edges. Panels are rounded sheets of smoky frosted glass that float at different distances around the heart, set in a shallow arc and angled slightly toward the viewer, each casting a soft shadow. A panel in use has come forward: nearer, larger, sharper and brighter. A panel not in use sits further back: smaller, dimmer and slightly out of focus. Type is a clear medium-weight sans serif in white: small for names, very large for numbers. There is one accent color only, a soft amber-gold light, and it is used only for data: the electrical wave, the heartbeat trace, the playhead and whatever is selected.

Images 1 and 2 are photographs. Use them only as the reference for how heart tissue looks: real, wet tissue under a thin clear membrane, with veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy their framing or crop. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Top left: the wordmark "Systava". Top right: a small menu, "Twin", "Rhythm", "Flow", "Plan".
- The headline, large: "The heart, before the procedure."
- One button: "Open the platform".
- The heart, large. It is one whole real adult human heart, seen from the front and turned slightly, with the tip in view and pointing down and toward the right side of the picture, and the two large vessels rising from the top with tidy cut ends. Clean: no blood, no drips, no hands, no tools.
- Besides the heart, one more live 3D object: a heartbeat trace drawn as a thin ribbon in space that curves in depth and passes behind the heart.
- Nothing else: no second button, no sub-headline, no small print.

Layout: the heart floats in the middle of the deep space, about 80 percent of the screen height tall. The headline floats nearer to the viewer than the heart, at the left, on two lines, in large white type. The menu sits on a small floating pill of frosted glass. The button is a frosted-glass pill that has come forward. The ribbon trace glows amber-gold and winds through the depth, behind the heart and in front of one far sheet of frosted glass.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D4-F1

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the heart workspace in the Rhythm view.

Design: Object stage. There are no panels, cards or boxes at all. The whole screen is one dark graphite studio stage with a faint floor that catches a soft reflection of whatever floats above it. Every piece of information is either a name with a large number set in the dark space right beside the thing it describes and joined to it by one hairline, or a small 3D object in the same space and the same light as the heart, which could be picked up and turned by hand. Type is a modern sans serif in soft white: small for names, very large for numbers. All data is drawn in soft white light. The heart is the only color on the screen.

Images 1 and 2 are photographs. Use them only as the reference for how heart tissue looks: real, wet tissue under a thin clear membrane, with veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy their framing or crop. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Center: the heart, about 75 percent of the screen height tall, floating above the stage floor. It is one whole real adult human heart, seen from the front and turned slightly, with the tip in view and pointing down and toward the right side of the picture, and the two large vessels rising from the top with tidy cut ends. Clean: no blood, no drips, no hands, no tools.
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Workspace", "Plan", "Report", with "Workspace" marked as current; the view switch "Rhythm", "Flow", "Structure", with "Rhythm" selected; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- At the lower left, standing on the stage floor under the small word "Layers": four small 3D objects in a short row, each with its name under it, each lit because it is switched on: "Wave", a small ring of white light; "Scar", a small pale solid shape; "Vessels", a small branching tree of arteries; "Fat", a small lobe of yellow fat.
- Numbers pinned to the heart. Each is a small name with a large number, set in the dark space beside the heart and joined by one hairline to the exact spot on the tissue it describes: "Scar" with "14%", joined to the scar; "Slow channel" with "0.3 m/s", joined to the edge of the scar; "Thinnest wall" with "4.2 mm", joined to the wall near the tip.
- Below the heart: the heartbeat trace, labeled "Lead II", drawn as a ribbon of white light in space that shows exactly one heartbeat, with "Heart rate" "72 bpm" and "QRS" "118 ms" set beside it. Each number is much larger than its name.
- On the floor around the heart: the time scrubber, drawn as one thin ring of light. A bright marker sits one quarter of the way round with "212 ms" beside it, "833 ms" marks where the ring closes, and the speed "0.25x" sits beside the ring.

The electrical wave is shown inside the muscle itself, not as a line on the surface: a broad, soft band of soft white light glowing from within the muscle, under the wet surface, like light shining through flesh from the inside, with a brighter leading edge and a long fading tail behind it. It has swept down across the front of the heart and is moving toward the tip. The surface vessels and fat stay visible in front of the glow, and the glow is dimmer under the fat. On the wall at the right side of the heart there is a scar: a pale, dull, greyish-white, slightly sunken patch the size of a large coin with no glow in it. The wave bends around the scar and does not pass through it. Apart from the hairlines described in this brief, nothing is drawn on the heart: no arrows, outlines or stickers.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D4-F2

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called "Systava". Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is the case list: today's patients and where each one stands.

Design: Object stage. There are no panels, cards or boxes at all. The whole screen is one dark graphite studio stage with a faint floor that catches a soft reflection of whatever floats above it. Every piece of information is either a name with a large number set in the dark space right beside the thing it describes and joined to it by one hairline, or a small 3D object in the same space and the same light as the heart, which could be picked up and turned by hand. Type is a modern sans serif in soft white: small for names, very large for numbers. All data is drawn in soft white light. The heart is the only color on the screen.

Images 1 and 2 are photographs. Use them only as the reference for how heart tissue looks: real, wet tissue under a thin clear membrane, with veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy their framing or crop. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Top line: the wordmark "Systava" at the left; the menu "Cases", "Workspace", "Plan", "Report", with "Cases" marked as current; a small tag "Demo data" at the right.
- A heading "Today" with "5 cases" beside it.
- Five cases in time order. Each case has its own small heart as a 3D object, a large time, the patient's name and age, the procedure, and where the case stands:
  1. "07:30", "Tobias Wren, 64", "VT ablation", "Twin ready"
  2. "09:15", "Ines Calloway, 58", "AF ablation", "Plan in review"
  3. "11:00", "Henrik Osei, 71", "Coronary stent", "Procedure booked"
  4. "13:30", "Priya Lindqvist, 49", "VT ablation", "Building twin"
  5. "15:45", "Dara Whitlock, 66", "AF ablation", "Scan received"
- The five small hearts are five different patients' hearts. Each is a whole real human heart with the tip pointing down. They differ a little in size, shape and amount of fat, and each is turned to a slightly different angle, so it is clear they are separate 3D objects that can be turned by hand. Each is small, no more than about 16 percent of the screen height. There is no large heart anywhere on this screen.
- The first case, "07:30", is the next one up and is the selected one.

Layout: the five small hearts stand side by side in one row on the stage, like fine watches in a display, each floating just above a small round base and reflected faintly in the floor. Around each base is a thin ring of white light, filled in as far as that case has come: one fifth of the ring for "Scan received", two fifths for "Building twin", three fifths for "Twin ready", four fifths for "Plan in review", the whole ring for "Procedure booked". Under each base: the large time, then the name and age, the procedure and the status. The heart of the selected case is nearer and a little larger than the others.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```

### D4-F3

```text
A flat, straight-on screenshot of the first screen of a one-page marketing website, desktop. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the page fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is the site of "Systava", a planning tool for heart doctors, from the near future. The page shows that a new standard of web design has arrived: nothing is a flat picture, and every object is a live 3D object that answers the pointer. Everything on the screen could be built in a web browser with live 3D graphics and normal web type.

Design: Object stage. There are no panels, cards or boxes at all. The whole screen is one dark graphite studio stage with a faint floor that catches a soft reflection of whatever floats above it. Every piece of information is either a name with a large number set in the dark space right beside the thing it describes and joined to it by one hairline, or a small 3D object in the same space and the same light as the heart, which could be picked up and turned by hand. Type is a modern sans serif in soft white: small for names, very large for numbers. All data is drawn in soft white light. The heart is the only color on the screen.

Images 1 and 2 are photographs. Use them only as the reference for how heart tissue looks: real, wet tissue under a thin clear membrane, with veins and fine red vessels lying under that membrane, pale yellow fat in uneven lobes along the grooves, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy their framing or crop. Every heart in this picture must look like a photograph of a real heart with this tissue, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Top left: the wordmark "Systava". Top right: a small menu, "Twin", "Rhythm", "Flow", "Plan".
- The headline, large: "The heart, before the procedure."
- One button: "Open the platform".
- The heart, large. It is one whole real adult human heart, seen from the front and turned slightly, with the tip in view and pointing down and toward the right side of the picture, and the two large vessels rising from the top with tidy cut ends. Clean: no blood, no drips, no hands, no tools.
- Besides the heart, three more live 3D objects, each clearly a thing that could be picked up and turned: a heartbeat trace drawn as a thin ribbon of white light that curves in depth and passes behind the heart; a small block of thin grey scan slices; and a small branching tree of the heart's arteries. The block and the tree rest on the stage floor near the heart.
- Nothing else: no second button, no sub-headline, no small print.

Layout: the heart floats at the right of center above the stage floor, about 80 percent of the screen height tall, with a faint reflection under it. The headline is at the left, on two lines, in large soft white type. The button under it is a simple pill of white light.

Rules for the whole screen: few words and large numbers. Every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size. There is no other text anywhere: no extra labels, no captions, no filler. No grid of boxed dashboard cards. No sidebar of icons. No medical blue. No gradient blobs. No people.
```
