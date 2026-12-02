# Cardiac Platform - Round 5 Prompts

The prompts exactly as sent on December 1, 2026 (Mountain Time). All 53 sends went to one image model, GPT Image 2.6 Sunburst (`gpt_image_2_6_sunburst`). Every send returned a picture on the first attempt. No send was refused this round. MEASURED

Every picture in this round is a draft. Brandon has picked no picture by code and has locked nothing. Nothing was copied to `references/approved/`.

## What was sent, in order

| Finished (MT) | Codes | Result |
|---|---|---|
| 8:07:41 to 8:07:58 PM | The three R5-A frames, R5-B, R5-C, R5-D, R5-E, R5-F, K1a, K1b | All ten made, 33 to 49.6 s each. Generation started at 8:07:08 PM. |
| 8:09:05 PM | R5-G, which takes the joined R5-A as its input | Made, 42.9 s. |
| 8:12:09 PM | K1, the one retake allowed for the key screen: an edit of K1a | Made, 31.1 s. |
| 8:13:15 to 8:14:09 PM | DS-1, IN-2, TW-3, TW-4, FI-1, FI-2, FI-3, FI-10, PL-1, PL-2, PL-3, PL-4, HO-2, S-1, M1-1 | All fifteen made, 31.2 to 46.7 s each. |
| 8:14:52 to 8:15:28 PM | PL-5, HO-3, FI-7, PL-6, FI-9, S-2 to S-8, M1-2 | All thirteen made, 26.5 to 116.7 s each. |
| 8:16:35 to 8:20:27 PM | The rest of the strips, each frame made from the one before it: M1-3 to M1-5, M2-1 to M2-5, M3-1 to M3-5 | All thirteen made, 29.5 to 104.7 s each. |

Times are from the generation logs. Calls that ran side by side were logged together when the last of them came back, so several codes share one time. MEASURED

## The one retake

- K1a and K1b both showed a red artery tree beside the word "Vessels" in the Layers panel. The limits allow no red in the interface.
- The manager's mail allowed one retake of the key screen if a limit broke. It was used here: K1 is an edit of K1a that changes that one drawing to bone white. 1.73 percent of the pixels changed; the mean difference over the whole frame is 2.84 levels of 255. MEASURED
- K1a was the base because of the tie rule in the manager's mail: text contrast was tied (16.8 and 17.3 to 1 on K1a, 16.7 and 17.5 to 1 on K1b), and a tie goes to K1a. MEASURED

## Which prompt made which picture

| Code | Shape asked | Seconds | Input pictures, in the order given | File |
|---|---|---|---|---|
| R5-A, frame 1 of 3 (top) | 16:9 | 40 | 1: the top band of R4-F; 2: R3-E (Round 3 close picture) | `Cardiac Platform - Round 5 R5-A Tile 1 - 1673x940.png` |
| R5-A, frame 2 of 3 (middle) | 16:9 | 38.8 | 1: the middle band of R4-F; 2: R3-E (Round 3 close picture) | `Cardiac Platform - Round 5 R5-A Tile 2 - 1673x940.png` |
| R5-A, frame 3 of 3 (bottom) | 16:9 | 34.3 | 1: the bottom band of R4-F; 2: R3-E (Round 3 close picture) | `Cardiac Platform - Round 5 R5-A Tile 3 - 1673x940.png` |
| R5-B | 3:4 | 45.5 | 1: the 3:4 crop of R3-G that R4-E was made from; 2: R3-E (Round 3 close picture) | `Cardiac Platform - Round 5 R5-B - 1087x1447.png` |
| R5-C | 3:4 | 41.3 | 1: R4-F reduced to 1086x1448; 2: R3-E (Round 3 close picture) | `Cardiac Platform - Round 5 R5-C - 1086x1448.png` |
| R5-D | 3:4 | 48.2 | 1: R4-F reduced to 1086x1448; 2: R3-E (Round 3 close picture) | `Cardiac Platform - Round 5 R5-D - 1086x1448.png` |
| R5-E | 1:1 | 49.6 | 1: R4-F reduced to 1086x1448; 2: R3-E (Round 3 close picture) | `Cardiac Platform - Round 5 R5-E - 1254x1254.png` |
| R5-F | 3:4 | 33 | 1: R4-F reduced to 1086x1448; 2: R3-E (Round 3 close picture) | `Cardiac Platform - Round 5 R5-F - 1086x1448.png` |
| R5-G | 3:4 | 42.9 | 1: R5-A reduced to 1086x1448; 2: R3-E (Round 3 close picture) | `Cardiac Platform - Round 5 R5-G - 1086x1448.png` |
| K1a | 16:9 | 41.4 | 1: D5-F1 (Round 4); 2: R4-F reduced to 1086x1448; 3: R3-E (Round 3 close picture) | `Cardiac Platform - Round 5 K1a - 1672x941.png` |
| K1b | 16:9 | 42.7 | 1: D5-F1 (Round 4); 2: R4-F reduced to 1086x1448; 3: R3-E (Round 3 close picture) | `Cardiac Platform - Round 5 K1b - 1672x941.png` |
| DS-1 | 16:9 | 39.2 | 1: K1 | `Cardiac Platform - Round 5 DS-1 - 1672x941.png` |
| K1 (the one retake) | 16:9 | 31.1 | 1: K1a | `Cardiac Platform - Round 5 K1 - 1672x941.png` |
| IN-2 | 16:9 | 39.1 | 1: K1; 2: D5-F2 (Round 4); 3: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 IN-2 - 1672x941.png` |
| TW-3 | 16:9 | 37.2 | 1: K1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 TW-3 - 1672x941.png` |
| TW-4 | 16:9 | 36 | 1: K1; 2: D4-F5 (Round 4) | `Cardiac Platform - Round 5 TW-4 - 1671x941.png` |
| FI-1 | 16:9 | 39.3 | 1: K1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 FI-1 - 1672x941.png` |
| FI-2 | 16:9 | 39.5 | 1: K1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 FI-2 - 1672x941.png` |
| FI-3 | 16:9 | 42.1 | 1: K1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 FI-3 - 1672x941.png` |
| FI-10 | 16:9 | 46.7 | 1: K1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 FI-10 - 1672x941.png` |
| PL-1 | 16:9 | 42.9 | 1: K1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 PL-1 - 1672x941.png` |
| PL-2 | 16:9 | 39.6 | 1: K1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 PL-2 - 1672x941.png` |
| PL-3 | 16:9 | 44.1 | 1: K1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 PL-3 - 1672x941.png` |
| PL-4 | 16:9 | 38.3 | 1: K1; 2: D4-F4 (Round 4); 3: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 PL-4 - 1672x941.png` |
| PL-5 | 16:9 | 80.6 | 1: K1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 PL-5 - 1672x941.png` |
| HO-2 | 16:9 | 34.7 | 1: K1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 HO-2 - 1672x941.png` |
| HO-3 | 16:9 | 77.5 | 1: K1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 HO-3 - 1672x941.png` |
| FI-7 | 16:9 | 77.4 | 1: K1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 FI-7 - 1672x941.png` |
| PL-6 | 16:9 | 69.1 | 1: K1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 PL-6 - 1672x941.png` |
| FI-9 | 16:9 | 116.7 | 1: K1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 FI-9 - 1672x941.png` |
| S-1 | 16:9 | 36 | 1: D4-F3 (Round 3); 2: R4-F reduced to 1086x1448; 3: K1 | `Cardiac Platform - Round 5 S-1 - 1672x941.png` |
| S-2 | 16:9 | 112.4 | 1: S-1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 S-2 - 1672x941.png` |
| S-3 | 16:9 | 109 | 1: S-1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 S-3 - 1672x941.png` |
| S-4 | 16:9 | 112.4 | 1: S-1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 S-4 - 1672x941.png` |
| S-5 | 16:9 | 111.7 | 1: S-1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 S-5 - 1672x941.png` |
| S-6 | 16:9 | 112.3 | 1: S-1; 2: R4-F reduced to 1086x1448; 3: K1 | `Cardiac Platform - Round 5 S-6 - 1672x941.png` |
| S-7 | 16:9 | 26.5 | 1: S-1; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 S-7 - 1672x941.png` |
| S-8 | 16:9 | 28.7 | 1: S-1; 2: R4-F reduced to 1086x1448; 3: HO-2 | `Cardiac Platform - Round 5 S-8 - 1672x941.png` |
| M1-1 | 16:9 | 31.2 | 1: K1 | `Cardiac Platform - Round 5 M1-1 - 1672x941.png` |
| M1-2 | 16:9 | 76.5 | 1: M1-1 | `Cardiac Platform - Round 5 M1-2 - 1672x941.png` |
| M1-3 | 16:9 | 64.8 | 1: M1-2; 2: K1 | `Cardiac Platform - Round 5 M1-3 - 1672x941.png` |
| M1-4 | 16:9 | 70.4 | 1: M1-3 | `Cardiac Platform - Round 5 M1-4 - 1672x941.png` |
| M1-5 | 16:9 | 64.3 | 1: M1-4 | `-` |
| M2-1 | 16:9 | 68.5 | 1: IN-2 | `Cardiac Platform - Round 5 M2-1 - 1672x941.png` |
| M2-2 | 16:9 | 68.2 | 1: M2-1 | `Cardiac Platform - Round 5 M2-2 - 1672x941.png` |
| M2-3 | 16:9 | 69.1 | 1: M2-2; 2: R4-F reduced to 1086x1448 | `Cardiac Platform - Round 5 M2-3 - 1672x941.png` |
| M2-4 | 16:9 | 63.2 | 1: M2-3; 2: FI-1 | `-` |
| M2-5 | 16:9 | 65.6 | 1: M2-4 | `-` |
| M3-1 | 16:9 | 66.6 | 1: PL-2 | `Cardiac Platform - Round 5 M3-1 - 1672x941.png` |
| M3-2 | 16:9 | 34 | 1: M3-1 | `Cardiac Platform - Round 5 M3-2 - 1672x941.png` |
| M3-3 | 16:9 | 104.7 | 1: M3-2 | `-` |
| M3-4 | 16:9 | 62 | 1: M3-3 | `-` |
| M3-5 | 16:9 | 29.5 | 1: M3-4 | `-` |

R3-E, D4-F3, D4-F4, D4-F5, D5-F1, D5-F2 and R4-F are the Round 3 and Round 4 pictures of those codes, already in this folder. The bands of R4-F are three overlapping horizontal crops of it (rows 0 to 937, 622 to 1559 and 1245 to 2182 of 2182), each 1666 pixels wide.

## How R5-A was joined

- The three frames came back at 1673 by 940 pixels each. They are kept as `Cardiac Platform - Round 5 R5-A Tile 1 - 1673x940.png`, `Tile 2` and `Tile 3`.
- They were joined in code, top to bottom, with overlaps of 316 and 315 rows. No pixel was painted or retouched by hand.
- In the overlaps the mean difference between neighbors was 17.89 and 14.49 levels of 255. The script shifted the middle frame by 0 and -2 pixels and the bottom frame by 0 and 0 more.
- The lower frame of each pair was scaled in brightness per color channel to match the upper one in the overlap (factors 0.984, 1.009, 1.07 and 1.022, 1.014, 0.973).
- Each join follows the path through the overlap where the two frames differ least. Along those paths the mean difference is 2.44 and 1.99 levels.
- The result is 1673 by 2187 pixels. MEASURED

## How the site page and the strips were laid out

- The site page is the eight section pictures placed top to bottom in code, as they came back, with a 260-pixel margin drawn in code at the left that carries the section number, its code and one line on what the heart does there. No section was retouched or blended into the next.
- Each strip is its five pictures placed five across in code, with the frame number, the code and the time mark under each. The single frames are kept beside the strips.

## Part A. Hearts: the prompts

### R5-A, frame 1 of 3 (top)

```text
Edit the attached picture (image 1). Image 1 is the picture to change. Image 2 is a close photograph of real heart tissue; it is a reference for surface detail only.

Image 1 is a close crop from a photograph of one heart. It shows the top of the heart: the two great vessels with their open ends, the two atrial appendages and the upper part of the ventricles; the heart runs on below the bottom edge of the picture. Keep everything about image 1 the same: the same framing and crop exactly, with every edge of the picture where it is, so that the new picture can be laid straight over the old one; the same outline of the heart; the same pure black background; the same light (one large soft light from the upper left, a thin edge light along the right-hand edge, deep shadow on the right); the same warm, deep red color; and every feature where it is, at the same size: each vessel, each pad of fat, each main artery and vein, the thin membrane with its fine wrinkles, the veins and fine vessels under it, and the fiber grain of the muscle. Same wide 16:9 landscape format as image 1. Do not copy the framing, the crop or the color of image 2.

Change only these three things:
1. The open ends of the two great vessels. In image 1 they are too clean and too even, like cut tubes. Make each rim uneven: the wall thicker on one side and thinner on the other, the opening a little out of round and slightly collapsed on one side, the rim soft and a little ragged, with the thin membrane and a little fat still clinging to the outside. Not a clean cut tube and not a smooth ring.
2. The web of fine pale fibers on the surface. In image 1 it is laid too evenly. Make it uneven: dense in some patches, thin in others and absent in others, so that bare wet muscle and bare fat show between the patches.
3. Wetness. The heart is freshly wet. Add small broken highlights, and a few larger wet glints on the upper left shoulder of the heart and on the fat; next to them leave duller, damp, almost matte areas. Never an even gloss, no glassy coat.

The result is an unretouched macro photograph of real tissue: natural color, real lens sharpness, fine sensor grain in the shadows.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

No text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R5-A, frame 2 of 3 (middle)

```text
Edit the attached picture (image 1). Image 1 is the picture to change. Image 2 is a close photograph of real heart tissue; it is a reference for surface detail only.

Image 1 is a close crop from a photograph of one heart. It shows the middle of the heart, the front of the ventricles; the heart runs on above the top edge and below the bottom edge of the picture. Keep everything about image 1 the same: the same framing and crop exactly, with every edge of the picture where it is, so that the new picture can be laid straight over the old one; the same outline of the heart; the same pure black background; the same light (one large soft light from the upper left, a thin edge light along the right-hand edge, deep shadow on the right); the same warm, deep red color; and every feature where it is, at the same size: each vessel, each pad of fat, each main artery and vein, the thin membrane with its fine wrinkles, the veins and fine vessels under it, and the fiber grain of the muscle. Same wide 16:9 landscape format as image 1. Do not copy the framing, the crop or the color of image 2.

Change only these two things:
1. The web of fine pale fibers on the surface. In image 1 it is laid too evenly. Make it uneven: dense in some patches, thin in others and absent in others, so that bare wet muscle and bare fat show between the patches.
2. Wetness. The heart is freshly wet. Add small broken highlights, and a few larger wet glints on the fat and on the upper left of the muscle; next to them leave duller, damp, almost matte areas. Never an even gloss, no glassy coat.

The result is an unretouched macro photograph of real tissue: natural color, real lens sharpness, fine sensor grain in the shadows.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

No text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R5-A, frame 3 of 3 (bottom)

```text
Edit the attached picture (image 1). Image 1 is the picture to change. Image 2 is a close photograph of real heart tissue; it is a reference for surface detail only.

Image 1 is a close crop from a photograph of one heart. It shows the lower part of the heart and its tip; the heart runs on above the top edge of the picture. Keep everything about image 1 the same: the same framing and crop exactly, with every edge of the picture where it is, so that the new picture can be laid straight over the old one; the same outline of the heart; the same pure black background; the same light (one large soft light from the upper left, a thin edge light along the right-hand edge, deep shadow on the right); the same warm, deep red color; and every feature where it is, at the same size: each vessel, each pad of fat, each main artery and vein, the thin membrane with its fine wrinkles, the veins and fine vessels under it, and the fiber grain of the muscle. Same wide 16:9 landscape format as image 1. Do not copy the framing, the crop or the color of image 2.

Change only these two things:
1. The web of fine pale fibers on the surface. In image 1 it is laid too evenly. Make it uneven: dense in some patches, thin in others and absent in others, so that bare wet muscle and bare fat show between the patches.
2. Wetness. The heart is freshly wet. Add small broken highlights, and a few larger wet glints on the fat; next to them leave duller, damp, almost matte areas. Never an even gloss, no glassy coat.

The result is an unretouched macro photograph of real tissue: natural color, real lens sharpness, fine sensor grain in the shadows.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

No text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R5-B

```text
Edit the attached picture (image 1). Image 1 is the picture to change. Image 2 is a close photograph of real heart tissue; it is a reference for surface detail only.

Keep everything about image 1 the same: the same heart, the same pose and the same outline, the same framing, the same pure black background, the same light (one large soft light from the upper left, a thin edge light along the right-hand edge, deep shadow on the right), the same warm, deep red color, and every large feature where it is: the two great vessels, the two atrial appendages, each pad of fat, each main artery and vein, and the tip. Same tall 3:4 portrait format as image 1. Do not copy the framing, the crop or the color of image 2.

Change only the surface, which in image 1 is too smooth and too even to be a photograph. Redraw the surface with the real detail that image 2 shows:
1. Membrane: a thin, clear outer membrane over the whole heart, with fine wrinkles and faint whitish strands where it is thicker.
2. Fibers: a fine fiber grain in the red muscle, running in one direction and showing through the membrane. Where a web of fine pale fibers lies over the surface it is uneven: dense in some patches, thin in others and absent in others. Never an even web.
3. Veins and fine vessels: dull blue-grey veins and fine branching red vessels that lie under the membrane, soft-edged and half sunk, in places going under the fat and coming out again. They do not look painted on top of the surface and they cast no shadows.
4. Fat: no waxy shine. The fat is lumpy and uneven, in lobes of very different sizes, from creamy to deeper yellow, held under the same thin membrane.
5. Shine: freshly wet. Small broken highlights, and a few larger wet glints on the upper left shoulder of the heart and on the fat, next to duller, damp, almost matte areas. Never an even gloss, no glassy coat.
6. Vessel walls: thin and soft, with the fine texture of the membrane on them. Not smooth rubber. The open ends of the two great vessels are not clean cut tubes: each rim is uneven, the wall thicker on one side and thinner on the other, the opening a little out of round and slightly collapsed on one side, the rim soft and a little ragged.

The result is an unretouched macro photograph of real tissue: natural color, real lens sharpness, fine sensor grain in the shadows.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

No text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R5-C

```text
Image 1 is a studio photograph of one real heart, seen from the front. Image 2 is a close photograph of real heart tissue.

Make a new photograph of the same heart as image 1, seen another way. Image 1 controls which heart this is: the same organ, the same size and build, the same deep, warm red, the same pale yellow fat in uneven lobes along the grooves, the same vessels, the same thin wet membrane, and the same studio: a pure black background, one large soft light from the upper left, a thin edge light along the right-hand edge, deep shadow on the right. Image 2 controls only how the tissue looks up close: a thin clear membrane with fine wrinkles, veins and fine red vessels lying under that membrane, fat in uneven lobes, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy the framing or the crop of image 2.

The new view: the heart has been turned a quarter turn about its upright axis, so that the side that is at the viewer's right in image 1 now faces the camera. The broad, rounded side wall of the main pumping chamber fills the view, with an artery and its fat running down it; above it sits the ear-shaped appendage of the upper chamber on that side. The two great vessels are seen from the side, one partly behind the other. The tip still points down. The surface is whole and healthy: there is no scar, patch or mark on it.

The heart fills the frame: it is about 88 percent of the frame height tall, with a small black margin all round; nothing touches the edge of the picture. A tall 3:4 portrait picture.

Surface, as in image 1 and with three things made sure of. The open ends of the vessels are not clean cut tubes: each rim is uneven in wall thickness, a little out of round, soft. The web of fine pale fibers is uneven: dense in some patches and absent in others. The heart is freshly wet: small broken highlights and a few larger wet glints on the fat and on the lit shoulder, next to duller, damp areas; never an even gloss.

It is one whole real adult human heart: four chambers, the two great vessels rising from the top, arteries running in the grooves between the chambers, fat along those arteries and grooves. Not a plastic teaching model, not a 3D render, not an illustration.

The result is an unretouched macro photograph of real tissue: natural color, real lens sharpness, fine sensor grain in the shadows.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

No text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R5-D

```text
Image 1 is a studio photograph of one real heart, seen from the front. Image 2 is a close photograph of real heart tissue.

Make a new photograph of the same heart as image 1, seen another way. Image 1 controls which heart this is: the same organ, the same size and build, the same deep, warm red, the same pale yellow fat in uneven lobes along the grooves, the same vessels, the same thin wet membrane, and the same studio: a pure black background, one large soft light from the upper left, a thin edge light along the right-hand edge, deep shadow on the right. Image 2 controls only how the tissue looks up close: a thin clear membrane with fine wrinkles, veins and fine red vessels lying under that membrane, fat in uneven lobes, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy the framing or the crop of image 2.

The new view: the heart has been turned half a turn about its upright axis, so that its back faces the camera. The back is flatter than the front. A groove filled with pale yellow fat, with a wide vein lying in it, runs across the heart below the upper chambers. Above the groove are the thin-walled upper chambers with the short, tidy stubs of the veins that enter them; the two great vessels rise behind them at the top. Below the groove the two lower chambers narrow down to the tip, with a second fat-filled groove and its artery running down between them. In this back view the tip points down and toward the viewer's left.

The heart fills the frame: it is about 88 percent of the frame height tall, with a small black margin all round; nothing touches the edge of the picture. A tall 3:4 portrait picture.

Surface, as in image 1 and with three things made sure of. The open ends of the vessels are not clean cut tubes: each rim is uneven in wall thickness, a little out of round, soft. The web of fine pale fibers is uneven: dense in some patches and absent in others. The heart is freshly wet: small broken highlights and a few larger wet glints on the fat and on the lit shoulder, next to duller, damp areas; never an even gloss.

It is one whole real adult human heart: four chambers, the two great vessels rising from the top, arteries running in the grooves between the chambers, fat along those arteries and grooves. Not a plastic teaching model, not a 3D render, not an illustration.

The result is an unretouched macro photograph of real tissue: natural color, real lens sharpness, fine sensor grain in the shadows.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

No text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R5-E

```text
Image 1 is a studio photograph of one real heart, seen from the front. Image 2 is a close photograph of real heart tissue.

Make a new photograph of the same heart as image 1, seen another way. Image 1 controls which heart this is: the same organ, the same size and build, the same deep, warm red, the same pale yellow fat in uneven lobes along the grooves, the same vessels, the same thin wet membrane, and the same studio: a pure black background, one large soft light from the upper left, a thin edge light along the right-hand edge, deep shadow on the right. Image 2 controls only how the tissue looks up close: a thin clear membrane with fine wrinkles, veins and fine red vessels lying under that membrane, fat in uneven lobes, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy the framing or the crop of image 2.

The new view: the camera looks straight down onto the top of the heart from above. In the middle are the open ends of the two great vessels, seen as two openings side by side, one a little in front of the other; around them lie the upper chambers with their two ear-shaped appendages and the short stubs of the veins, with fat in the grooves between them. The lower chambers fall away beneath and are mostly hidden; the tip is out of sight.

The heart fills the frame: it is about 86 percent of the frame wide, with a small black margin all round; nothing touches the edge of the picture. A square 1:1 picture.

Surface, as in image 1 and with three things made sure of. The open ends of the vessels are not clean cut tubes: each rim is uneven in wall thickness, a little out of round, soft. The web of fine pale fibers is uneven: dense in some patches and absent in others. The heart is freshly wet: small broken highlights and a few larger wet glints on the fat and on the lit shoulder, next to duller, damp areas; never an even gloss.

It is one whole real adult human heart: four chambers, the two great vessels rising from the top, arteries running in the grooves between the chambers, fat along those arteries and grooves. Not a plastic teaching model, not a 3D render, not an illustration.

The result is an unretouched macro photograph of real tissue: natural color, real lens sharpness, fine sensor grain in the shadows.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

No text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R5-F

```text
Image 1 is a studio photograph of one real heart, seen from the front. Image 2 is a close photograph of real heart tissue.

Make a new photograph of the same heart as image 1, seen another way. Image 1 controls which heart this is: the same organ, the same size and build, the same deep, warm red, the same pale yellow fat in uneven lobes along the grooves, the same vessels, the same thin wet membrane, and the same studio: a pure black background, one large soft light from the upper left, a thin edge light along the right-hand edge, deep shadow on the right. Image 2 controls only how the tissue looks up close: a thin clear membrane with fine wrinkles, veins and fine red vessels lying under that membrane, fat in uneven lobes, a fine fiber grain in the red muscle, and shine in small broken patches. Do not copy the framing or the crop of image 2.

The new view: a low camera close to the tip, looking up along the heart. The tip is nearest the camera and largest, low in the frame; the lower chambers widen away from the camera, and the two great vessels are small and far away at the top of the frame. The underside of the heart is in view, with the fat-filled groove and its artery running up between the two lower chambers.

The heart fills the frame: it is about 88 percent of the frame height tall, with a small black margin all round; nothing touches the edge of the picture. A tall 3:4 portrait picture.

Surface, as in image 1 and with three things made sure of. The open ends of the vessels are not clean cut tubes: each rim is uneven in wall thickness, a little out of round, soft. The web of fine pale fibers is uneven: dense in some patches and absent in others. The heart is freshly wet: small broken highlights and a few larger wet glints on the fat and on the lit shoulder, next to duller, damp areas; never an even gloss.

It is one whole real adult human heart: four chambers, the two great vessels rising from the top, arteries running in the grooves between the chambers, fat along those arteries and grooves. Not a plastic teaching model, not a 3D render, not an illustration.

The result is an unretouched macro photograph of real tissue: natural color, real lens sharpness, fine sensor grain in the shadows.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

No text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

### R5-G

```text
Edit the attached picture (image 1). Image 1 is a studio photograph of one real heart, relaxed. Image 2 is a close photograph of real heart tissue; it is a reference for surface detail only.

Make the second photograph of a pair: the same heart from exactly the same camera, a moment later, at the height of its squeeze. Keep the camera, the framing, the pure black background, the light, the color and the tissue of image 1 exactly: the same tall 3:4 picture, the two great vessels and the upper chambers in the same place, the same fat, the same vessels on the surface. Do not copy the framing, the crop or the color of image 2.

What changes, and only this:
1. The two lower chambers are drawn in. They are clearly narrower than in image 1, about a tenth narrower from side to side, and a little shorter.
2. The heart wrings like a towel: the surface of the lower chambers has turned a little about the long axis, so the arteries and the fat on them run at a slightly steeper slant than in image 1.
3. The fat-filled groove between the upper and the lower chambers has moved down a little toward the tip. The tip itself stays almost where it is, turned a little with the wringing.
4. Fine furrows show in the surface of the lower chambers where the muscle has tightened, and the thin membrane wrinkles finely over them.
5. The two great vessels are full: round and taut, a little wider than in image 1. Their open ends stay real: the rims uneven in thickness and soft, never clean cut tubes.

The surface stays freshly wet, with small broken highlights and a few larger wet glints on the upper left shoulder and on the fat, next to duller, damp areas; never an even gloss. The web of fine pale fibers stays uneven: dense in some patches, absent in others.

The result is an unretouched macro photograph of real tissue: natural color, real lens sharpness, fine sensor grain in the shadows.

Clean, not gory: no blood, no drips, no pooled liquid, no clots, no open chest, no surgical scene, no hands, no gloves, no tools, no tray, no stand, no hook.

No text, no labels, no arrows, no numbers, no scale bar, no logo, no watermark, no border.
```

## Part B. The key screen and the parts sheet: the prompts

### K1a

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Findings, in the Rhythm view: the twin of one patient's heart with what was found in it.

Design: one dark room with spatial glass. The whole screen is one dark graphite studio room with a faint floor that catches a soft reflection of whatever stands on it or floats above it. It feels like a real 3D space: things stand at different depths in it. A few numbers are set straight in the dark space beside the thing they describe and joined to it by one hairline that ends on a small dot. Anything with more to read is carried by a pane of glass that floats upright in the same space and the same light as the heart, turned inward toward it like the wing of a folding screen. The glass is thin and clear with a soft frost: the dark room and the floor behind each pane show through it, softly blurred. Each pane is a few millimeters thick, with rounded corners and a fine bright line where the light catches its edge; the edge of each pane nearest the heart catches warm amber light from the wave. These panes are not flat cards pasted on top of the picture: no drop shadows, no colored fills, no colored outlines. Controls are small 3D objects in the same space, which could be picked up and turned by hand. Type is one modern sans serif in soft bone white, medium weight: small for names, large for numbers.

Image 1 is an earlier version of this screen. Keep its scene: the dark room and its floor, the camera, the place and size of the heart, and the way its two glass panes stand to the left and right of the heart, turned inward. This brief changes the words, the numbers and some details. Image 2 is a photograph of the heart itself. The heart on the screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red, the same wet real tissue and the same light, one large soft light from the upper left with a thin edge light on the far side. Image 3 is a close photograph of real heart tissue: the reference for how the tissue looks up close. Do not copy the framing or crop of image 2 or image 3. The heart must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the third word marked as current by amber type and a short amber line under it; in the middle the view switch "Rhythm", "Flow", "Structure", with the first word selected in the same way; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Center, in the upper two thirds of the screen: the heart, about 58 percent of the screen height tall, floating above the floor. One whole real adult human heart, seen from the front and turned slightly, with the tip in view and pointing down and toward the right side of the picture, and the two great vessels rising from the top. On the floor directly under it lies a thin ring of bone-white light with fine tick marks all round it, like the ring of a turntable: the ring the heart turns on.
- Left of the heart: one pane of glass floating upright, about 17 percent of the screen width wide and 44 percent of the screen height tall, turned about fifteen degrees inward toward the heart, so its outer left edge is a little nearer the viewer than its inner edge. On it the heading "Layers" and five rows. In each row a small 3D object floats just in front of the glass, with its name beside it and a small lit dot at the end of the row to show that the layer is switched on: "Wave", a small clear glass bead with warm amber light inside it; "Scar", a small pale solid shape; "Channels", a short thin thread of amber light; "Vessels", a small branching tree of arteries; "Fat", a small lobe of yellow fat.
- Right of the heart: a second pane of glass, about 24 percent of the screen width wide and 66 percent of the screen height tall, turned about fifteen degrees inward the other way, so its outer right edge is a little nearer the viewer. On it the heading "Findings" and ten rows, one finding per row, the name at the left and its number at the right in larger type. In this order: "Pumping strength" "32%"; "Scar" "30 g"; "Dense scar" "9 g"; "Border zone" "21 g"; "Channels" "3"; "Channel 1" "34 x 9 mm"; "Speed in channel" "0.29 m/s"; "Thinnest wall" "2.1 mm"; "Recorded rhythm" "410 ms"; "Nearest artery" "11 mm". The sixth row is the selected one: its name and number are bright amber, clearly brighter than every other row, with a faint amber glow behind the row. One hairline leaves the inner edge of the pane at that row and ends on a small dot on the channel in the scar. Under the ten rows, a small foot line in dim type: "Twin v3, signed R. Castell" at the left and "Model limits" at the right.
- On the tissue, three numbers. Each is set in the dark space just outside the heart's outline, not on glass, and each is joined to the tissue by one hairline that ends on a small dot: "0.65 m/s" at the upper left of the heart, joined to healthy muscle on the front wall; "0.29 m/s" below the lower right of the heart, joined to the lower end of the channel; "2.1 mm" low in the gap between the heart and the right pane, joined to the thinnest part of the wall at the lower rim of the scar. With the hairline from the selected row that makes four hairlines. They do not cross each other.
- Bottom line, set straight in the dark space with no bar behind it. At the left "72 bpm" in large type. To its right the heartbeat trace and the time scrubber, drawn as one instrument on one shared time axis: both are straight and level, both start at exactly the same left end and stop at exactly the same right end, and both are about 60 percent of the screen width long. The small label "Lead II" sits just above the left end of the trace, not in line with it. The trace is a line of bone-white light that shows exactly one heartbeat across that whole length, with the tall spike one quarter of the way along. Directly under it runs the scrubber: one thin straight line with "0" under its left end and "833 ms" under its right end, and three small tick marks that divide it into four equal quarters. The playhead is one thin amber vertical line that crosses the trace and the scrubber one quarter of the way from the left end, with a small amber dot where it meets the scrubber and "212 ms" just under the dot. The scrubber is amber from its left end to the playhead and dim grey from the playhead to its right end. The speed "0.25x" sits just beyond the right end of the scrubber.

The electrical wave is shown inside the muscle itself, not as a line on the surface: a broad, soft band of warm amber light glowing from within the muscle, under the wet surface, like light shining through flesh from the inside, with a brighter leading edge and a long fading tail. It has swept down across the front of the heart toward the tip. The surface vessels and fat stay visible in front of the glow, and the glow is dimmer under the fat. Low on the side wall at the right side of the heart there is a scar: a pale, dull, greyish-white, slightly sunken patch the size of a large coin. The wave stops at the edge of the scar: the glow comes up to the rim and ends there, and the scar itself is dark. One narrow channel crosses the scar, and a thin thread of the amber glow runs through that channel from one side of the scar to the other. Apart from the hairlines described in this brief, nothing is drawn on the heart: no arrows, outlines or stickers.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### K1b

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Findings, in the Rhythm view: the twin of one patient's heart with what was found in it.

Design: one dark room with spatial glass. The whole screen is one dark graphite studio room with a faint floor that catches a soft reflection of whatever stands on it or floats above it. It feels like a real 3D space: things stand at different depths in it. A few numbers are set straight in the dark space beside the thing they describe and joined to it by one hairline that ends on a small dot. Anything with more to read is carried by a pane of glass that floats upright in the same space and the same light as the heart, turned inward toward it like the wing of a folding screen. The glass is the darker smoked glass of image 1: each pane is a few millimeters thick, with rounded corners and a fine bright line where the light catches its edge, and the room behind it shows through only dimly. These panes are not flat cards pasted on top of the picture: no drop shadows, no colored fills, no colored outlines. Controls are small 3D objects in the same space, which could be picked up and turned by hand. Type is one modern sans serif in soft bone white, medium weight: small for names, large for numbers.

Image 1 is an earlier version of this screen. Keep its scene: the dark room and its floor, the camera, the place and size of the heart, and the way its two glass panes stand to the left and right of the heart, turned inward. This brief changes the words, the numbers and some details. Image 2 is a photograph of the heart itself. The heart on the screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red, the same wet real tissue and the same light, one large soft light from the upper left with a thin edge light on the far side. Image 3 is a close photograph of real heart tissue: the reference for how the tissue looks up close. Do not copy the framing or crop of image 2 or image 3. The heart must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the third word marked as current by amber type and a short amber line under it; in the middle the view switch "Rhythm", "Flow", "Structure", with the first word selected in the same way; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Center, in the upper two thirds of the screen: the heart, about 58 percent of the screen height tall, floating above the floor. One whole real adult human heart, seen from the front and turned slightly, with the tip in view and pointing down and toward the right side of the picture, and the two great vessels rising from the top. On the floor directly under it lies a thin ring of bone-white light with fine tick marks all round it, like the ring of a turntable: the ring the heart turns on.
- Left of the heart: one pane of glass floating upright, about 17 percent of the screen width wide and 44 percent of the screen height tall, turned about fifteen degrees inward toward the heart, so its outer left edge is a little nearer the viewer than its inner edge. On it the heading "Layers" and five rows. In each row a small 3D object floats just in front of the glass, with its name beside it and a small lit dot at the end of the row to show that the layer is switched on: "Wave", a small clear glass bead with warm amber light inside it; "Scar", a small pale solid shape; "Channels", a short thin thread of amber light; "Vessels", a small branching tree of arteries; "Fat", a small lobe of yellow fat.
- Right of the heart: a second pane of glass, about 24 percent of the screen width wide and 66 percent of the screen height tall, turned about fifteen degrees inward the other way, so its outer right edge is a little nearer the viewer. On it the heading "Findings" and ten rows, one finding per row, the name at the left and its number at the right in larger type. In this order: "Pumping strength" "32%"; "Scar" "30 g"; "Dense scar" "9 g"; "Border zone" "21 g"; "Channels" "3"; "Channel 1" "34 x 9 mm"; "Speed in channel" "0.29 m/s"; "Thinnest wall" "2.1 mm"; "Recorded rhythm" "410 ms"; "Nearest artery" "11 mm". The sixth row is the selected one: its name and number are bright amber, clearly brighter than every other row, with a faint amber glow behind the row. One hairline leaves the inner edge of the pane at that row and ends on a small dot on the channel in the scar. Under the ten rows, a small foot line in dim type: "Twin v3, signed R. Castell" at the left and "Model limits" at the right.
- On the tissue, three numbers. Each is set in the dark space just outside the heart's outline, not on glass, and each is joined to the tissue by one hairline that ends on a small dot: "0.65 m/s" at the upper left of the heart, joined to healthy muscle on the front wall; "0.29 m/s" below the lower right of the heart, joined to the lower end of the channel; "2.1 mm" low in the gap between the heart and the right pane, joined to the thinnest part of the wall at the lower rim of the scar. With the hairline from the selected row that makes four hairlines. They do not cross each other.
- Bottom line, set straight in the dark space with no bar behind it. At the left "72 bpm" in large type. To its right the heartbeat trace and the time scrubber, drawn as one instrument on one shared time axis: both are straight and level, both start at exactly the same left end and stop at exactly the same right end, and both are about 60 percent of the screen width long. The small label "Lead II" sits just above the left end of the trace, not in line with it. The trace is a line of bone-white light that shows exactly one heartbeat across that whole length, with the tall spike one quarter of the way along. Directly under it runs the scrubber: one thin straight line with "0" under its left end and "833 ms" under its right end, and three small tick marks that divide it into four equal quarters. The playhead is one thin amber vertical line that crosses the trace and the scrubber one quarter of the way from the left end, with a small amber dot where it meets the scrubber and "212 ms" just under the dot. The scrubber is amber from its left end to the playhead and dim grey from the playhead to its right end. The speed "0.25x" sits just beyond the right end of the scrubber.

The electrical wave is shown inside the muscle itself, not as a line on the surface: a broad, soft band of warm amber light glowing from within the muscle, under the wet surface, like light shining through flesh from the inside, with a brighter leading edge and a long fading tail. It has swept down across the front of the heart toward the tip. The surface vessels and fat stay visible in front of the glow, and the glow is dimmer under the fat. Low on the side wall at the right side of the heart there is a scar: a pale, dull, greyish-white, slightly sunken patch the size of a large coin. The wave stops at the edge of the scar: the glow comes up to the rim and ends there, and the scar itself is dark. One narrow channel crosses the scar, and a thin thread of the amber glow runs through that channel from one side of the scar to the other. Apart from the hairlines described in this brief, nothing is drawn on the heart: no arrows, outlines or stickers.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### K1 (the one retake)

```text
Edit the attached picture (image 1), a full-frame screenshot of a desktop web application. Keep image 1 exactly as it is: every word and number in the same place, at the same size, spelled the same; the room and the floor; the heart with its wave and its scar, in exactly the same place and at the same size; the two panes of glass with every row; the hairlines; the ring on the floor; and the bottom line. Same wide 16:9 format as image 1, full frame, flat and straight-on.

Change only this one thing: in the left pane, in the row "Vessels", the small branching tree of arteries is red. Make it bone white: the same small tree, in the same place and at the same size, made of clear, softly lit bone-white glass. There must be no red anywhere in the interface: the heart is the only red on the screen.

Every word and number stays spelled exactly as in image 1, in crisp type. No other text is added. No blue anywhere. No people, no hands.
```

### DS-1

```text
A design parts sheet for the desktop web application Systava, drawn as one flat, straight-on picture: wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame. Image 1 is the key screen of the application. This sheet lays out the parts that screen is built from, each shown once, clean and separate, in the same dark graphite room, the same glass, the same type and the same light as image 1, so that a builder can see every part on its own. It is a tidy sheet in a loose grid of three rows with generous dark space between the parts. Every part has a small label of one or two words in dim bone-white type under it. No part overlaps another. There is no heart on this sheet.

The parts, in reading order:
- Along the top of the sheet, the application's top line exactly as in image 1: "Systava"; "Cases", "Twin", "Findings", "Plan", "Handoff" with the third word in amber; "Rhythm", "Flow", "Structure" with the first word in amber; "Tobias Wren, 64", "Case C-0417", "Demo data". Its label, under its left end: "Top line".
- Row one, left: a small view of the empty room: the dark graphite wall, the faint floor with a soft reflection, and on the floor the thin ring of light with fine ticks. Three labels: "Room", "Floor", "Stage ring".
- Row one, middle: the type, three samples in the bone-white sans serif, medium weight: a large number "32%" with the label "Number"; a heading "Findings" with the label "Heading"; a small name "Thinnest wall" with the label "Name".
- Row one, right: the three accents, each a small glass bead lit from inside with its name and its view under it: warm amber, "Amber", "Rhythm"; a cool pale ice tone, "Ice", "Flow"; bone white, "Bone", "Structure".
- Row two, left: one small glass pane shown three times side by side, each turned about fifteen degrees inward, each carrying the same three rows: "Scar" "30 g"; "Channels" "3"; "Channel 1" "34 x 9 mm". The first is at rest, with the label "At rest". The second has a small pointer arrow over it and a slightly brighter edge, with the label "Pointer". The third has its third row in bright amber, with the label "Selected".
- Row two, right: a hairline label: the number "0.29 m/s" set in the dark, with one hairline that ends on a small dot. Its label: "Hairline".
- Row three: the control objects, small 3D objects standing on the floor in one line, each with its label: the five layer objects together (a glass bead with amber light inside, a small pale solid shape, a short thread of amber light, a small artery tree, a lobe of yellow fat), "Layer objects"; a short stack of thin grey glass scan slices, "Scan stack"; a small branching tree of arteries in bone-white light, "Artery tree"; a slim rod of clear glass with an amber tip, "Stylus"; a small soft block of frosted glass, "Eraser"; a small glass disc with a check mark cut into it, "Accept disc".
- Row three, right end: the two buttons: a pill of glass with amber type and an amber edge, "Run on twin", with the label "Main button"; a plain pill of glass with bone-white type, "Cancel", with the label "Second button".
- Along the bottom of the sheet, the application's bottom line exactly as in image 1: "72 bpm"; "Lead II"; the trace and the scrubber sharing both ends; "0"; "833 ms"; the amber playhead with "212 ms"; "0.25x". Its label, above its left end: "Bottom line".

Color: one accent in use, warm amber, plus the two other accent beads shown once as samples. No blue anywhere. No red anywhere.

Rules: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size; the smallest type has capital letters at least one hundredth of the picture height tall. There is no other text anywhere. No boxes or frames around the parts. No gradient blobs. No people. No hands.
```

## Part C. The seventeen screens: the prompts

### IN-2

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Cases: the list of upcoming patients and where each one stands.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is an earlier version of this screen. Keep its idea, eight upright glass cards side by side on the floor, and fix it as this brief says. Do not copy its words, its large times or its hearts. Image 3 is a photograph of a real heart. Every small heart on this screen has this kind of real, wet tissue and this light; each must look like a small photograph of a real heart, never like a 3D render or a plastic model. Clean: no blood.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the first word marked as current by amber type and a short amber line under it; no view switch on this screen; at the right only a small tag "Demo data"; no patient name on this screen.
- Under the top line, at the left: the heading "Upcoming" in large type with "8 cases" beside it in smaller, dimmer type. On the same line, at the right: a thin search line, one fine level hairline about 16 percent of the screen width long with a small magnifier mark at its left end and the dim words "Find a case" resting on it.
- Eight cases in time order, left to right, each on its own upright card of thin clear glass with a soft frost, through which the room shows softly blurred. Each card carries, from top to bottom: its own small heart floating just in front of the glass; a small ring lying level under the heart; the day and time; the patient's name and age; the procedure; and where the case stands:
  1. "Thu 07:30", "Tobias Wren, 64", "VT ablation", "Twin ready"
  2. "Thu 08:15", "Lucia Fenwick, 73", "Coronary stent", "Sent to room"
  3. "Thu 09:15", "Ines Calloway, 58", "AF ablation", "Plan in review"
  4. "Fri 10:00", "Soren Achebe, 55", "VT ablation", "Twin ready"
  5. "Fri 11:00", "Henrik Osei, 71", "Coronary stent", "Twin ready"
  6. "Mon 13:30", "Priya Lindqvist, 49", "VT ablation", "Building twin"
  7. "Mon 14:30", "Odalys Brenner, 61", "AF ablation", "Building twin"
  8. "Tue 15:45", "Dara Whitlock, 66", "AF ablation", "Scan received"
- The eight small hearts are eight different patients' hearts, and plainly not copies of one heart: one is larger, one is rounder, one is longer and narrower, one carries a lot of yellow fat and one very little, and each is turned to a slightly different angle. Each is a whole real human heart with its tip pointing down. The heart on the first card is the heart of image 3 itself, seen from the front. Each is small: no heart on this screen is taller than 16 percent of the screen height. There is no large heart anywhere on this screen.
- The ring under each heart is a thin ring in four equal parts with small gaps between them; the four parts stand for the four steps after Cases. It shows how far the case has come: on the cards that read "Scan received" no part is lit; on the cards that read "Building twin" the first part is lit amber; on the cards that read "Twin ready" the first part is lit bone white; on the card that reads "Plan in review" the first two parts are bone white and the third is amber; on the card that reads "Sent to room" all four parts are bone white. The rings carry no words.
- Layout: the eight cards stand upright on the floor, side by side with small gaps, on one shallow arc that opens toward the viewer, like a gently curved wall of glass; the outer cards are turned inward no more than fifteen degrees. They fill the width of the screen with a margin at each side, and their tops and feet line up along the arc. The first card, Tobias Wren's, is the selected one: it stands forward of the arc, nearer the viewer, and so is a little larger, and the edge of its glass is lit with a fine amber rim. The other seven cards are the same size as each other. A faint reflection of the cards lies in the floor.
- There is no bottom line on this screen: no heartbeat trace, no scrubber and no rate.

The day and time on each card are in type no larger than the patient's name: there are no very large numbers on this screen.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### TW-3

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Twin, while the twin is being built: the patient's scan slices are turned into a 3D copy of the heart, slice by slice.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is a photograph of the patient's heart. The heart on this screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue, lit the same way. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the second word marked as current by amber type and a short amber line under it; no view switch on this screen; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Center: the heart, half formed, standing where the heart stands in image 1 and at the same size, about 58 percent of the screen height tall. Its lower half is finished: real, wet heart tissue exactly as in image 2, the lower chambers and the tip. Above a level line about halfway up it is not yet built. There the heart is shown as a stack of about twelve thin, level slices of clear glass, one above the other with small even gaps, each carrying the outline of the heart at that height as thin lines of bone-white light, so that together the slices sketch the upper half of the heart and the two great vessels in glass and line, in the same outline the finished heart will have. The lowest slice, lying on top of the finished tissue, is the active one: its edge glows amber and a thin line of amber light sweeps across it. On the floor under the heart lies the thin ring of bone-white light with fine tick marks.
- At the left of the heart, set in the dark space and joined to the active slice by one hairline that ends on a small dot: "Slice 212 of 320".
- Right of the heart: one pane of glass standing where the right pane of image 1 stands, with the same turn, about fifteen degrees inward with its outer right edge a little nearer the viewer; about 22 percent of the screen width wide and 40 percent of the screen height tall. On it the heading "Building the twin" and five rows, one step per row, each with a small mark at its left: "Scan checked", "Chambers outlined" and "Scar mapped" each with a small bone-white check mark, because they are done; "Fibers set" in amber type with a small amber ring that is three quarters filled, because it is running now; "Signal tuned" in dim grey type with a small empty dim ring, because it is waiting.
- There is no pane at the left on this screen.
- There is no bottom line on this screen: no heartbeat trace, no scrubber and no rate.

The finished lower half must look like a photograph of real tissue. The slices above are glass and light only: no tissue in them. The join between tissue and glass is one clean level line: no cut flesh is shown and nothing is wet or dripping there.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### TW-4

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Twin review: the software has drawn outlines on every scan slice, and the doctor checks them before signing off the twin.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is an earlier version of this screen in an older design. Keep its scene: the row of thin glass scan slices running back into depth at the left, one slice drawn out, brought forward and turned to face the viewer squarely, and the two control objects on the floor in front of it. Redraw it in the design of image 1, and change the words as this brief says. There is no heart on this screen: it is graphite, grey and bone white, with amber only where this brief says.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the second word marked as current by amber type and a short amber line under it; no view switch on this screen; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- At the left, running back into depth: the scan stack, about twenty thin square plates of clear glass standing upright on the floor one behind the other, each carrying one greyscale scan slice through the chest. A narrow gap in the row shows where one slice has been taken out.
- That slice has been brought forward and turned to face the viewer squarely, with no tilt. It is the largest thing on the screen: about 60 percent of the screen height, a little left of center, floating just above the floor. On it: a greyscale cross-section through the chest, with the chambers of the heart in the middle, the lungs dark on both sides and the spine at the bottom. The software's outlines are drawn on it as thin lines of bone-white light, one closed outline around each chamber of the heart. One more outline, around a small patch in the wall of the main chamber, is the selected one: it is amber, drawn as a dashed line, with six small round handles along it. There are no words on the slice.
- Right of the heart: one pane of glass standing where the right pane of image 1 stands, with the same turn, about fifteen degrees inward with its outer right edge a little nearer the viewer; about 22 percent of the screen width wide and 38 percent of the screen height tall. On it the heading "Twin review" and four rows, the name at the left and its number at the right in larger type: "Slice" "142 of 320"; "Accepted" "138"; "To review" "4"; "Scar" "61% confidence". The fourth row is the selected one, in amber, and one hairline runs from it to the amber outline on the slice, ending on a small dot. Under the pane, floating in the dark space, one button: a plain pill of glass with the bone-white words "Sign off twin".
- On the floor in front of the facing slice, two controls as small 3D objects, each with its name under it: "Accept", a small glass disc with a check mark cut into it; "Correct", a slim rod of clear glass lying on the floor.
- There is no pane at the left on this screen.
- There is no bottom line on this screen: no heartbeat trace, no scrubber and no rate.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands.
```

### FI-1

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Findings, the home of one case: the patient's heart with what was found, before a view is chosen.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is a photograph of the patient's heart. The heart on this screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue, lit the same way. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the third word marked as current by amber type and a short amber line under it; no view switch on this screen; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Center: the heart of image 2, standing where the heart stands in image 1 and at the same size, about 58 percent of the screen height tall, floating above the floor, seen from the front and turned slightly, with the tip pointing down and toward the right side of the picture. On the floor under it lies the thin ring of bone-white light with fine tick marks, as in image 1. Low on the side wall there is a scar: a pale, dull, greyish-white, slightly sunken patch of dense scar with an uneven edge. It is at rest: there is no wave and no glow in it.
- Five findings stand in the dark space around the heart, none of them on glass. Each is a small name with a large number under it, joined to the tissue by one hairline that ends on a small dot. At the upper left of the heart: "Pumping strength" "32%", joined to the front wall of the main chamber. Down the right side of the heart, from top to bottom: "Recorded rhythm" "410 ms", joined to the upper rim of the scar; "Scar" "30 g", joined to the middle of the scar; "Channels" "3", joined to the lower part of the scar; "Thinnest wall" "2.1 mm", joined to the lower rim of the scar. The five hairlines fan out and do not cross.
- Left of the heart, lower than the first finding: one small pane of glass, turned about fifteen degrees inward with its outer left edge a little nearer the viewer, about 20 percent of the screen width wide and 24 percent of the screen height tall. On it the heading "Story" and three short lines: "Heart attack 9 years ago"; "Defibrillator, 3 shocks last month"; "VT ablation, Thu 07:30".
- On the floor in front of the heart, in one level row with clear space between them: three small 3D objects for choosing a view, each with its name under it. "Rhythm": a clear glass bead with warm amber light inside; a small pointer arrow rests on it, and its name is in amber. "Flow": a small branching tree of arteries in bone-white glass. "Structure": a small block of clear glass with one thin pale plane standing through it.
- There is no pane at the right on this screen.
- There is no bottom line on this screen: no heartbeat trace, no scrubber and no rate.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### FI-2

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Findings, in the Rhythm view: the scar.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is a photograph of the patient's heart. The heart on this screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue, lit the same way. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the third word marked as current by amber type and a short amber line under it; in the middle the view switch "Rhythm", "Flow", "Structure", with the first word selected in the same way; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Center: the heart of image 2, standing where the heart stands in image 1 and at the same size, about 58 percent of the screen height tall, floating above the floor. It has been turned about a quarter turn on its upright axis, so that the side wall that is at the right side of image 2 now faces the viewer. The tip still points down. On the floor under it lies the thin ring of bone-white light with fine tick marks, as in image 1. In the middle of that wall is the scar. The dense scar is a pale, dull, greyish-white, slightly sunken patch with an uneven edge, about a quarter of the width of the heart across. Around it lies the border zone: a soft band, about a finger wide, where the pale scar and the red muscle mix in a fine mottled pattern, fading outward into healthy red muscle. There is no wave and no glow in the heart.
- Left of the heart: the same pane as the left pane of image 1, in the same place, at the same size and turn: the heading "Layers" and five rows, each a small 3D object with its name, "Wave", "Scar", "Channels", "Vessels", "Fat", and a small dot at the end of the row. The dot is lit for these layers: Scar, Vessels, Fat. It is dim for these: Wave, Channels.
- Right of the heart: one pane of glass standing where the right pane of image 1 stands, with the same turn, about fifteen degrees inward with its outer right edge a little nearer the viewer; about 24 percent of the screen width wide and 46 percent of the screen height tall. On it the heading "Scar" and five rows, the name at the left and its number at the right in larger type: "Dense scar" "9 g"; "Border zone" "21 g"; "Healthy muscle" "184 g"; "Share of the wall" "14%"; "Thinnest wall" "2.1 mm". The first row is the selected one: bright amber, clearly brighter than the others. One hairline runs from it to the middle of the dense scar and ends on a small dot.
- One number on the tissue, set in the dark space below the heart at the right and joined by one hairline that ends on a small dot at the lower rim of the scar: "2.1 mm".
- Bottom line: exactly as in image 1, unchanged, in the same place: "72 bpm" at the left; the small label "Lead II"; the level heartbeat trace and, under it, the scrubber, the two sharing both ends; "0" under the left end and "833 ms" under the right end; the thin amber playhead one quarter of the way along with "212 ms" under it; "0.25x" beyond the right end.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### FI-3

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Findings, in the Rhythm view: the channels through the scar.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is a photograph of the patient's heart. The heart on this screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue, lit the same way. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the third word marked as current by amber type and a short amber line under it; in the middle the view switch "Rhythm", "Flow", "Structure", with the first word selected in the same way; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Center: the heart of image 2, standing where the heart stands in image 1 and at the same size, about 58 percent of the screen height tall, floating above the floor. It has been turned about a quarter turn on its upright axis, so that the side wall that is at the right side of image 2 now faces the viewer. The tip still points down. On the floor under it lies the thin ring of bone-white light with fine tick marks, as in image 1. In the middle of that wall is the scar: a pale, dull, greyish-white, slightly sunken patch with an uneven edge, about a quarter of the width of the heart across, with a soft mottled band around it. Three thin paths of warm amber light run through the scar from one side to the other, glowing from inside the tissue, each a narrow winding thread that never touches the others. The first, Channel 1, is the longest, the widest and by far the brightest; the other two are shorter, thinner and dimmer. Apart from these three paths there is no glow in the heart.
- Two words on the tissue, each set in the dark space just outside the heart and joined by one hairline that ends on a small dot: "Entrance" at the end of Channel 1 where it enters the scar, and "Exit" at the end where it leaves. The two hairlines do not cross.
- Left of the heart: the same pane as the left pane of image 1, in the same place, at the same size and turn: the heading "Layers" and five rows, each a small 3D object with its name, "Wave", "Scar", "Channels", "Vessels", "Fat", and a small dot at the end of the row. The dot is lit for these layers: Scar, Channels, Vessels, Fat. It is dim for these: Wave.
- Right of the heart: one pane of glass standing where the right pane of image 1 stands, with the same turn, about fifteen degrees inward with its outer right edge a little nearer the viewer; about 26 percent of the screen width wide and 36 percent of the screen height tall. On it the heading "Channels" and a small table: a line of two small dim column heads, "Size" and "Speed", then three rows: "Channel 1" "34 x 9 mm" "0.29 m/s"; "Channel 2" "21 x 6 mm" "0.34 m/s"; "Channel 3" "17 x 5 mm" "0.41 m/s". The first row is the selected one: bright amber, clearly brighter than the others. One hairline runs from it to the middle of Channel 1 and ends on a small dot.
- Bottom line: exactly as in image 1, unchanged, in the same place: "72 bpm" at the left; the small label "Lead II"; the level heartbeat trace and, under it, the scrubber, the two sharing both ends; "0" under the left end and "833 ms" under the right end; the thin amber playhead one quarter of the way along with "212 ms" under it; "0.25x" beyond the right end.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### FI-10

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Findings, in the Rhythm view, under full load: the key screen with three measurements being taken and two notes pinned.

Image 1 is this screen before the doctor started measuring. Keep image 1 exactly as it is: the room, the top line, the heart in the same place at the same size, the wave inside the muscle, the scar and its channel, the left pane "Layers", the right pane "Findings" with its ten rows and its selected sixth row with its hairline, the ring on the floor and the bottom line. Change only what this brief lists. Image 2 is a photograph of the patient's heart. The heart on this screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue, lit the same way. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the third word marked as current by amber type and a short amber line under it; in the middle the view switch "Rhythm", "Flow", "Structure", with the first word selected in the same way; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- The heart, the wave, the scar and the ring on the floor: exactly as in image 1.
- The left pane, exactly as in image 1: the heading "Layers" and the five rows "Wave", "Scar", "Channels", "Vessels", "Fat", each with its small 3D object and its lit dot.
- The right pane, exactly as in image 1: the heading "Findings" and ten rows: "Pumping strength" "32%"; "Scar" "30 g"; "Dense scar" "9 g"; "Border zone" "21 g"; "Channels" "3"; "Channel 1" "34 x 9 mm"; "Speed in channel" "0.29 m/s"; "Thinnest wall" "2.1 mm"; "Recorded rhythm" "410 ms"; "Nearest artery" "11 mm"; the sixth row selected in bright amber with its one hairline to the channel; and the foot line "Twin v3, signed R. Castell" and "Model limits".
- Remove the three numbers that stand on hairlines around the heart in image 1. In their place there are three measurements. Each is a fine bone-white line lying on the tissue between two small dots, like a ruler laid on the surface, with its length set in the dark space just outside the heart and joined to the middle of the line by one hairline: "34 mm", measured along the channel; "9 mm", measured across the channel; and "11 mm", from the rim of the scar to the nearest artery. The third is still being taken: its line is amber, and a small pointer arrow rests on its free end. With the hairline from the selected row that makes four hairlines; they do not cross.
- Two notes are pinned to the tissue: two small round glass pins standing on the surface, one on the scar and one on the wall below it, carrying the numbers "1" and "2".
- A third, smaller pane of glass, low at the left under the "Layers" pane, turned inward the same way, about 19 percent of the screen width wide and 20 percent of the screen height tall. On it the heading "Notes" and the two notes, each with its number, its text and, in dim type, who wrote it and when: "1" "Check the exit site against the scan." "A. Lund, Tue 14:10"; "2" "Wall is thin here. Keep power low." "R. Castell, Tue 15:20".
- Bottom line: exactly as in image 1, unchanged, in the same place: "72 bpm" at the left; the small label "Lead II"; the level heartbeat trace and, under it, the scrubber, the two sharing both ends; "0" under the left end and "833 ms" under the right end; the thin amber playhead one quarter of the way along with "212 ms" under it; "0.25x" beyond the right end.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### PL-1

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Plan, in the Rhythm view: starting the fault on the twin, by pacing it from many points until the fast rhythm starts.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is a photograph of the patient's heart. The heart on this screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue, lit the same way. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the fourth word marked as current by amber type and a short amber line under it; in the middle the view switch "Rhythm", "Flow", "Structure", with the first word selected in the same way; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Center: the heart of image 2, standing where the heart stands in image 1 and at the same size, about 58 percent of the screen height tall, floating above the floor, seen from the front and turned slightly, with the tip pointing down and toward the right side of the picture. On the floor under it lies the thin ring of bone-white light with fine tick marks, as in image 1. Low on the side wall there is a scar: a pale, dull, greyish-white, slightly sunken patch of dense scar with an uneven edge. One narrow channel crosses the scar.
- On the tissue: 26 small pacing points, spread evenly over the two lower chambers: 25 of them small dim bone-white dots, and one, on the front wall above the scar, the active one: an amber dot with a thin amber ring around it.
- Left of the heart: the same pane as the left pane of image 1, in the same place, at the same size and turn: the heading "Layers" and five rows, each a small 3D object with its name, "Wave", "Scar", "Channels", "Vessels", "Fat", and a small dot at the end of the row. The dot is lit for these layers: Wave, Scar, Channels, Vessels, Fat.
- Right of the heart: one pane of glass standing where the right pane of image 1 stands, with the same turn, about fifteen degrees inward with its outer right edge a little nearer the viewer; about 24 percent of the screen width wide and 46 percent of the screen height tall. On it the heading "Start the fault" and five rows, the name at the left and its number at the right in larger type: "Paced from" "26 points"; "Loops found" "3"; "Loop 1" "410 ms"; "Loop 2" "365 ms"; "Loop 3" "452 ms". The third row is the selected one: bright amber, clearly brighter than the others, and directly under it, in small amber type, is the line "Matches the recorded rhythm". One hairline runs from that row to the loop of light at the rim of the scar and ends on a small dot.
- Bottom line, in the same place as in image 1, set straight in the dark space: at the left "146 bpm" in large type and, beside it in smaller type, "410 ms". To their right one long level heartbeat trace in bone-white light, about 60 percent of the screen width long, with the small label "Lead II" just above its left end. The trace is fast and ragged: about eight quick, wide, uneven beats crowded along its length, with no flat rest between them. There is no scrubber and no other number in the bottom line on this screen.

The fault is running. The wave of warm amber light, glowing from inside the muscle under the wet surface, enters the channel at one side of the scar, comes out at the other side and runs round the rim of the scar back to where it went in: one closed loop of light around the scar, with a bright head chasing its own fading tail, so that it is plain the wave circles the scar again and again. The scar itself is dark. The rest of the muscle carries only a faint, uneven glow.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### PL-2

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Plan, in the Rhythm view: drawing the treatment lines on the twin.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is a photograph of the patient's heart. The heart on this screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue, lit the same way. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the fourth word marked as current by amber type and a short amber line under it; in the middle the view switch "Rhythm", "Flow", "Structure", with the first word selected in the same way; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Center: the heart of image 2, standing where the heart stands in image 1 and at the same size, about 58 percent of the screen height tall, floating above the floor, seen from the front and turned slightly, with the tip pointing down and toward the right side of the picture. On the floor under it lies the thin ring of bone-white light with fine tick marks, as in image 1. Low on the side wall there is a scar: a pale, dull, greyish-white, slightly sunken patch of dense scar with an uneven edge. One narrow channel crosses the scar, shown as a thin dim thread of amber light. There is no wave in the heart.
- Two treatment lines on the tissue, each a row of small round dots joined by a fine line. Line 1 is finished: eight bone-white dots in a short row across the end of the channel where it enters the scar. Line 2 is half drawn: three amber dots in a row across the other end of the channel, where it leaves the scar, with the tip of the stylus resting on the last dot.
- A thin ring of bone-white light lies on the tissue, centered on the tip of the stylus and just wide enough to touch the nearest artery, where there is a small dot. "11 mm" is set in the dark space outside the heart and joined to that dot by one hairline.
- Left of the heart: the same pane as the left pane of image 1, in the same place, at the same size and turn: the heading "Layers" and five rows, each a small 3D object with its name, "Wave", "Scar", "Channels", "Vessels", "Fat", and a small dot at the end of the row. The dot is lit for these layers: Scar, Channels, Vessels, Fat. It is dim for these: Wave.
- Right of the heart: one pane of glass standing where the right pane of image 1 stands, with the same turn, about fifteen degrees inward with its outer right edge a little nearer the viewer; about 22 percent of the screen width wide and 30 percent of the screen height tall. On it the heading "Plan" and three rows, the name at the left and its number at the right in larger type: "Lines" "2"; "Length" "46 mm"; "Points" "14". Under the pane, floating in the dark space, one button: a pill of glass with an amber edge and the amber words "Run on twin".
- Bottom line, in the same place as in image 1, set straight in the dark space: at the left "146 bpm" in large type and, beside it in smaller type, "410 ms". To their right one long level heartbeat trace in bone-white light, about 60 percent of the screen width long, with the small label "Lead II" just above its left end. The trace is fast and ragged: about eight quick, wide, uneven beats crowded along its length, with no flat rest between them. There is no scrubber and no other number in the bottom line on this screen.

The stylus is an interface pointer, not a tool: a slim rod of clear glass about a tenth of the screen height long, with a small amber tip, floating in the space at a slant with its tip just touching the tissue. No hand holds it.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### PL-3

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Plan, in the Rhythm view: running the treatment on the twin, which is paced again from every point to see whether the fault still starts.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is a photograph of the patient's heart. The heart on this screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue, lit the same way. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the fourth word marked as current by amber type and a short amber line under it; in the middle the view switch "Rhythm", "Flow", "Structure", with the first word selected in the same way; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Center: the heart of image 2, standing where the heart stands in image 1 and at the same size, about 58 percent of the screen height tall, floating above the floor, seen from the front and turned slightly, with the tip pointing down and toward the right side of the picture. On the floor under it lies the thin ring of bone-white light with fine tick marks, as in image 1. Low on the side wall there is a scar: a pale, dull, greyish-white, slightly sunken patch of dense scar with an uneven edge. One narrow channel crosses the scar.
- On the tissue: the two finished treatment lines, each a short row of small bone-white dots joined by a fine line, one across each end of the channel: eight dots in the first, six in the second. And 26 small pacing points spread evenly over the two lower chambers: 16 of them bone white, one amber with a thin amber ring around it, and 9 dim grey.
- Left of the heart: the same pane as the left pane of image 1, in the same place, at the same size and turn: the heading "Layers" and five rows, each a small 3D object with its name, "Wave", "Scar", "Channels", "Vessels", "Fat", and a small dot at the end of the row. The dot is lit for these layers: Wave, Scar, Channels, Vessels, Fat.
- Right of the heart, where the right pane of image 1 stands, there is no pane. In its place floats one 3D object: a ring of clear glass about 22 percent of the screen height across, standing upright and facing the viewer, its rim divided into 26 small equal segments. 17 of them, running clockwise from the top, are lit amber; the other 9 are dim. Inside the ring, in two short lines of bone-white type: "Testing" and "17 of 26 points". Under the ring, one button: a plain pill of glass with the bone-white word "Cancel".
- Bottom line, in the same place as in image 1, set straight in the dark space: one long level heartbeat trace in bone-white light, about 60 percent of the screen width long, with the small label "Lead II" just above its left end. The trace is steadying: its left third is fast and ragged, with quick, wide, uneven beats; toward the right the beats draw apart and become narrow, even and regular. There is no rate, no scrubber and no number in the bottom line on this screen.

The wave of warm amber light, glowing from inside the muscle under the wet surface, is one broad even band sweeping down the front of the heart toward the scar and the two lines. It has not yet reached them. There is no loop of light around the scar.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### PL-4

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Plan, in the Rhythm view: the same heart before and after the planned treatment.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is an earlier version of this screen in an older design. Keep its idea, the same heart shown twice side by side, and redraw it in the design of image 1 with the words of this brief. Do not copy its numbers, its three lines or its tools. Image 3 is a photograph of the patient's heart. Both hearts on this screen are this heart: the same shape, vessels, fat pattern, deep warm red and wet real tissue, lit the same way. Each must look like a photograph of a real heart, never like a 3D render or a plastic model. Clean: no blood, no drips.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the fourth word marked as current by amber type and a short amber line under it; in the middle the view switch "Rhythm", "Flow", "Structure", with the first word selected in the same way; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Two hearts side by side in the left two thirds of the screen: the same heart shown twice, in the same pose, at exactly the same size, each about 50 percent of the screen height tall, each floating above the floor with its own thin ring of light under it. Above the left heart the small word "Before". Above the right heart the small word "After". Between the two hearts stands the divider: one thin upright line of bone-white light from the floor to the height of the words, touching neither heart.
- Both hearts have the same scar in the same place, low on the side wall at their right: a pale, dull, greyish-white, slightly sunken patch, exactly the same size and shape on both.
- The left heart: the fault. Warm amber light runs in a closed loop around the rim of the scar and through its channel, inside the muscle, with a bright head chasing its own fading tail.
- The right heart: two treatment lines are drawn on the tissue, each a short row of small bone-white dots joined by a fine line, one across each end of the channel. The loop is gone. The wave is one clean sweep: a single broad, even band of warm amber light inside the muscle, moving from the top of the lower chambers down toward the tip and stopping at the edge of the scar.
- At the right of the screen: one pane of glass standing where the right pane of image 1 stands, with the same turn; about 22 percent of the screen width wide and 40 percent of the screen height tall. On it the heading "Result" and three rows, the name at the left and its number at the right in larger type: "Loops" "0 of 3"; "Lines" "2"; "Length" "46 mm". Under the rows one line in bone-white type: "Will not start from 26 points". Under the pane, floating in the dark space, one button: a pill of glass with an amber edge and the amber words "Confirm plan".
- There is no pane at the left on this screen.
- There is no bottom line on this screen: no heartbeat trace, no scrubber and no rate.

In both hearts the light is inside the muscle itself, not a line drawn on the surface, and the surface vessels and fat stay visible in front of it.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### PL-5

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Plan, in the Rhythm view: the safety check, which shows what lies near the planned treatment lines.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is a photograph of the patient's heart. The heart on this screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue, lit the same way. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the fourth word marked as current by amber type and a short amber line under it; in the middle the view switch "Rhythm", "Flow", "Structure", with the first word selected in the same way; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Center: the heart of image 2, standing where the heart stands in image 1 and at the same size, about 58 percent of the screen height tall, floating above the floor, seen from the front and turned slightly, with the tip pointing down and toward the right side of the picture. On the floor under it lies the thin ring of bone-white light with fine tick marks, as in image 1. Low on the side wall there is a scar: a pale, dull, greyish-white, slightly sunken patch of dense scar with an uneven edge. The muscle and the fat are slightly dimmed, about a third darker than in image 2, so that the lit lines stand out; the heart is still plainly real tissue. There is no wave in the heart.
- Lit lines on the heart, in bone-white light: the arteries, each traced as a fine bright line that follows the real artery along its groove with its branches; and the breathing nerve, one thin bright line that runs down just outside the surface along the side wall at the right, from the top of the heart to the level of the tip.
- The two finished treatment lines beside the scar, each a short row of small bone-white dots. Around them, centered on the scar, three thin level rings of light lie on the tissue like the rings of a target: a small dashed inner ring, a middle ring that just touches the nearest artery at a small dot, and a large outer ring that just touches the breathing nerve at a small dot.
- Three distances, each set in the dark space outside the heart and joined by one hairline to a small dot: "5 mm" to the dashed inner ring; "11 mm" to the dot on the artery; "23 mm" to the dot on the nerve. The three hairlines do not cross.
- Left of the heart: the same pane as the left pane of image 1, in the same place, at the same size and turn: the heading "Layers" and five rows, each a small 3D object with its name, "Wave", "Scar", "Channels", "Vessels", "Fat", and a small dot at the end of the row. The dot is lit for these layers: Scar, Channels, Vessels. It is dim for these: Wave, Fat.
- Right of the heart: one pane of glass standing where the right pane of image 1 stands, with the same turn, about fifteen degrees inward with its outer right edge a little nearer the viewer; about 24 percent of the screen width wide and 46 percent of the screen height tall. On it the heading "Safety" and four rows, the name at the left and its value at the right: "Nearest artery" "11 mm", with the small dim line "Clear of the 5 mm line" directly under it; "Breathing nerve" "23 mm"; "Clot" "None seen"; "Approach" "Inside the chamber". No row is selected and nothing on the pane is amber.
- Bottom line: exactly as in image 1, unchanged, in the same place: "72 bpm" at the left; the small label "Lead II"; the level heartbeat trace and, under it, the scrubber, the two sharing both ends; "0" under the left end and "833 ms" under the right end; the thin amber playhead one quarter of the way along with "212 ms" under it; "0.25x" beyond the right end.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### HO-2

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Handoff: the one-page plan for the team.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is a photograph of the patient's heart. The heart on this screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue, lit the same way. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the fifth word marked as current by amber type and a short amber line under it; no view switch on this screen; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Center: one sheet of bone-white glass, lit softly from within so that it glows evenly, floating upright in the dark room and facing the viewer squarely: no turn and no tilt, its edges level and upright. It has the proportion of a sheet of paper lying on its long side, about 60 percent of the screen width wide and 74 percent of the screen height tall, with rounded corners and a fine bright edge. All type on the sheet is dark graphite, crisp and level. A faint reflection of the sheet lies in the floor.
- On the sheet, across the top: the title "Procedure plan" at the left and, at the right in smaller type, "Tobias Wren, 64", "Case C-0417" and "VT ablation, Thu 07:30".
- On the sheet, left half: the heart view: the heart of image 2 as a clear small photograph on the white, about 40 percent of the screen height tall, with its scar and the two treatment lines beside the scar as short rows of dark dots. Two labels, each on one hairline that ends on a small dot: "Line 1" and "Line 2".
- On the sheet, right half: four short blocks, each a small heading with its lines under it. "Targets": "Line 1: channel entrance, 28 mm, 8 points" and "Line 2: channel exit, 18 mm, 6 points". "Approach": "Inside the chamber". "Dangers", with a small solid dark triangle beside the heading: "Artery 11 mm", "Nerve 23 mm", "Wall 2.1 mm". "Key numbers": "Pumping strength 32%", "Scar 30 g", "Channels 3", "Recorded rhythm 410 ms".
- On the sheet, across the foot: at the left two lines, "Result on the twin: will not start from 26 points" and under it "A starting point. Confirm with the live map."; at the right the sign-off "A. Lund, not signed" above a thin empty signature line.
- Right of the sheet, floating in the dark space at mid-height: one button, a pill of glass with an amber edge and the amber words "Send to room".
- There are no other panes on this screen and no large heart in the room.
- There is no bottom line on this screen: no heartbeat trace, no scrubber and no rate.

The sheet is the one place in this application where type is dark on light. Nothing on the sheet is red except the small photograph of the heart; the dangers are marked by the small triangle only.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### HO-3

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Handoff: the plan being sent to the procedure room.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is a photograph of the patient's heart. The heart on this screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue, lit the same way. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the fifth word marked as current by amber type and a short amber line under it; no view switch on this screen; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Left of center: the heart of image 2, at rest, about 44 percent of the screen height tall, floating above the floor with the thin ring of light under it. There is no wave and no glow in it.
- Right of the heart, on the floor: the dock, a low, wide block of dark smoked glass about 8 percent of the screen height tall, with one thin slot in its top lit amber from inside.
- In flight between the heart and the dock, in mid-air above the floor: the plan, folded down to one small card of bone-white glass lit from within, about 9 percent of the screen height tall, tilted in flight, with a short fading trail of light behind it that shows it is travelling toward the slot of the dock. On the card only a tiny picture of the heart and a few fine grey lines in place of type: no words.
- Right of the heart: one pane of glass standing where the right pane of image 1 stands, with the same turn, about fifteen degrees inward with its outer right edge a little nearer the viewer; about 25 percent of the screen width wide and 40 percent of the screen height tall. On it the heading "Handoff" and three rows, the name at the left and its value at the right: "To" "Room 2"; "Includes" "Heart shell, scar, channels, 2 lines, 3 landmarks", set in two short lines; "Patient check" "Tobias Wren, C-0417, matched", with a small bone-white check mark. Under the rows, one line in amber type: "Sent Tue 16:52".
- There is no pane at the left on this screen.
- There is no bottom line on this screen: no heartbeat trace, no scrubber and no rate.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. The interface has exactly one accent, warm amber, and it means live, selected or can be pressed. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning, where there is one, is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### FI-7

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Findings, in the Flow view: the flow map of another patient, which shows how much each narrowing of an artery holds back the flow.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is a photograph of the patient's heart. The heart on this screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue, lit the same way. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the third word marked as current by type in the cool pale ice tone and a short line of the same tone under it; in the middle the view switch "Rhythm", "Flow", "Structure", with the second word selected in the same way; at the right the patient "Henrik Osei, 71", "Case C-0419" and a small tag "Demo data".
- Center: the heart of image 2, standing where the heart stands in image 1 and at the same size, about 58 percent of the screen height tall, floating above the floor, seen from the front and turned slightly, with the tip pointing down and toward the right side of the picture. On the floor under it lies the thin ring of bone-white light with fine tick marks, as in image 1. This is another patient, and so another heart: use image 2 for its tissue, its color and its light, but make it a little broader, with a little more yellow fat along the grooves. It has no scar. The muscle and the fat are dimmed, about a third darker than in image 2; the heart is still plainly real tissue.
- The artery tree is lit: the arteries on the surface of the heart are traced in the cool pale ice tone, each a fine bright line that follows the real artery along its groove and out into its branches, glowing softly from inside the vessel. On the main artery running down the front of the heart there is one narrowing: a short stretch where the bright line is pinched thin.
- Three score pins stand on the arteries: each a short upright stem that ends on a small dot on the artery, with its number at its head: "0.94" high on one artery; "0.86" on another; and "0.71" just below the narrowing. Beside "0.71" there is a small solid triangle and the word "Low". The three stems do not cross.
- Left of the heart: the same pane as the left pane of image 1, in the same place, at the same size and turn: the heading "Layers" and five rows, each a small 3D object with its name, "Wave", "Scar", "Channels", "Vessels", "Fat", and a small dot at the end of the row. Only the dot for "Vessels" is lit, in the ice tone. The glass bead beside "Wave" is unlit: clear glass with no light inside.
- Right of the heart: one pane of glass standing where the right pane of image 1 stands, with the same turn, about fifteen degrees inward with its outer right edge a little nearer the viewer; about 22 percent of the screen width wide and 36 percent of the screen height tall. On it the heading "Flow" and four rows, the name at the left and its number at the right in larger type: "Narrowing" "65%"; "Length" "14 mm"; "Flow score" "0.71"; "Line" "0.80". The third row is the selected one: in the bright ice tone, clearly brighter than the others. One hairline runs from it to the "0.71" pin and ends on a small dot.
- There is no bottom line on this screen: no heartbeat trace, no scrubber and no rate.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. On this screen the interface has exactly one accent, a cool pale ice tone: a very pale, cold off-white like frost, which must not read as blue. It means live, selected or can be pressed. Nothing on this screen is amber. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### PL-6

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Plan, in the Flow view: trying a stent in the narrowed artery of another patient's twin.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is a photograph of the patient's heart. The heart on this screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue, lit the same way. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the fourth word marked as current by type in the cool pale ice tone and a short line of the same tone under it; in the middle the view switch "Rhythm", "Flow", "Structure", with the second word selected in the same way; at the right the patient "Henrik Osei, 71", "Case C-0419" and a small tag "Demo data".
- Left of center: the heart, about 52 percent of the screen height tall, floating above the floor with the thin ring of light under it, seen from the front with the tip pointing down and toward the right side of the picture. This is another patient, and so another heart: use image 2 for its tissue, its color and its light, but make it a little broader, with a little more yellow fat along the grooves. It has no scar. The muscle and the fat are dimmed, about a third darker than in image 2. The arteries on its surface are traced in the cool pale ice tone, and on the main artery running down the front there is one narrowing, marked by a small dot.
- Right of the heart, nearer the viewer and clear of the heart's outline: the narrowed stretch of that artery, lifted out and straightened: a level tube of clear glass about 30 percent of the screen width long and 7 percent of the screen height thick, floating in the dark space. The tube shows the artery's channel inside it. In the middle of the tube sits the stent: a fine mesh of thin bright metal wire in a regular diamond pattern, opened out against the inside of the tube and holding the channel open to an even width where the narrowing was. One hairline runs from the left end of the tube to the dot at the narrowing on the heart.
- Under the tube, in the dark space: the small line "Stent 3.0 x 18 mm". Under that: the small name "Flow score", then "0.71" in dim type, a thin arrow pointing right, and "0.88" in large type in the bright ice tone.
- Under those, one button: a pill of glass with an edge and words in the ice tone, "Confirm plan".
- There are no panes of glass on this screen.
- There is no bottom line on this screen: no heartbeat trace, no scrubber and no rate.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. On this screen the interface has exactly one accent, a cool pale ice tone: a very pale, cold off-white like frost, which must not read as blue. It means live, selected or can be pressed. Nothing on this screen is amber. Everything else in the interface is bone white or dim grey. No blue anywhere. No red in the interface. A warning is a small solid triangle and one word.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

### FI-9

```text
A flat, straight-on screenshot of a desktop web application. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the application fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt of the screen. It is a real, usable planning tool that heart doctors use before a procedure, from the near future: far more refined than the hospital software of today. The product is called Systava. With it a doctor rehearses the procedure on a twin of the patient's own heart, then hands the procedure room a plan. Everything on the screen could be built in a web browser with live 3D graphics and normal web type. This screen is Findings, in the Structure view: the twin cut by a glass plane to show its inside, with one layer lifted.

Image 1 is the key screen of this application; this picture is another screen of the same application. Keep the design of image 1 exactly: the same dark graphite room and faint floor seen from the same camera, the same glass (its thickness, rounded corners, fine bright edge line and the way the room shows softly through it), the same sans serif type in bone white at the same sizes, the same top line in the same place, and the same feeling of one real 3D space in which things stand at different depths. Take from image 1 its design, not its contents: put on this screen only what this brief lists. Image 2 is a photograph of the patient's heart. The heart on this screen is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue, lit the same way. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is on the screen:
- Top line, with no bar behind it, left to right: the wordmark "Systava"; the menu "Cases", "Twin", "Findings", "Plan", "Handoff", with the third word marked as current by brighter bone-white type and a short bone-white line under it; in the middle the view switch "Rhythm", "Flow", "Structure", with the third word selected in the same way; at the right the patient "Tobias Wren, 64", "Case C-0417" and a small tag "Demo data".
- Center: the heart of image 2, standing where the heart stands in image 1 and at the same size, about 58 percent of the screen height tall, floating above the floor with the thin ring of light under it. A cutting plane stands through it: one thin upright sheet of clear glass facing the viewer, a little larger than the heart all round, with a fine bright edge. The part of the heart in front of the plane has been taken away, so the viewer looks straight at the flat section the plane has made.
- The section is clean and rinsed, like a carefully prepared specimen: nothing wet pools in it and nothing runs from it. It shows the inside of the heart plainly: the two lower chambers as empty, clean hollows with a pale, smooth lining; the thick muscular wall of the main chamber at the viewer's right and the thinner wall of the other chamber at the left; the dividing wall between them; the two smaller upper chambers above; and the thin, pale, almost translucent valve leaflets between the upper and the lower chambers. The muscle in the section is real tissue, an even, firm, brownish red with a fine grain. Round the outside of the section the outer surface of the heart is the wet real tissue of image 2.
- At the upper left of the heart the layer of yellow fat is lifting: one flap of it floats a few millimeters off the surface, peeled up along one edge like the corner of a page, showing the clean red muscle beneath.
- Three sizes, each a small name with a large number under it, set in the dark space outside the heart and joined by one hairline that ends on a small dot: "Main chamber" "58 mm", joined to the hollow of the main chamber; "Wall" "2.1 mm", joined to the thinnest part of the main chamber's wall; "Dividing wall" "11 mm", joined to the wall between the two lower chambers. The three hairlines do not cross.
- Left of the heart: the same pane as the left pane of image 1, in the same place, at the same size and turn: the heading "Layers" and five rows, each a small 3D object with its name, "Wave", "Scar", "Channels", "Vessels", "Fat", and a small dot at the end of the row. The dots for "Scar", "Vessels" and "Fat" are lit bone white; the others are dim. The row "Fat" is the selected one: brighter than the others. The glass bead beside "Wave" is unlit: clear glass with no light inside.
- There is no pane at the right on this screen.
- There is no bottom line on this screen: no heartbeat trace, no scrubber and no rate.

The section must look like a photograph of real tissue: not a diagram, not a textbook drawing, not a plastic teaching model, and not a smooth 3D render. No colors are added to it and nothing is labeled on it.

Limits that hold on every screen: glass panes are turned inward about fifteen degrees and no more, and the lines of type on them slant no more than six degrees. At most three panes. The smallest type on the screen has capital letters at least one hundredth of the screen height tall; type on glass is medium weight. Nothing covers the heart: no pane, label or control overlaps its outline. At most five hairlines reach the tissue; they never cross, and each ends on a small dot.

Color: the heart is the only red on the screen. On this screen the one accent is bone white: what is selected or can be pressed is simply brighter bone white. Nothing is amber except the small bead in the layers list. No blue anywhere. No red in the interface.

Rules for the whole screen: every word and number is spelled exactly as quoted in this brief, in crisp type that is easy to read at full size, including the type on glass that is furthest away or turned. There is no other text anywhere: no extra labels, no captions, no filler. Apart from the glass described in this brief there are no panels, cards or boxes. No grid of boxed dashboard cards. No sidebar of icons. No gradient blobs. No people. No hands. Clean: no blood, no drips, no surgical scene.
```

## Part D. The site sections: the prompts

### S-1

```text
A flat, straight-on screenshot of one section of a desktop marketing website: the product site of Systava, a planning tool with which heart doctors rehearse a procedure on a twin of the patient's own heart. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the page fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt. This is section 1 of eight on one long page that the visitor scrolls down. The whole page is one dark room, and the same real heart stays on screen all the way down while the camera moves around it. This first section is the hero: the heart at rest, seen from the front. Everything could be built in a web browser with live 3D graphics and normal web type.

Image 1 is an earlier version of this first section. Start from it: keep its composition, its type and its objects, and change what this brief says. Image 2 is a photograph of the heart. The heart in this section is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue, lit by one large soft light from the upper left with a thin edge light on the far side. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips. Image 3 is the application this site sells. The site stands in the same room: take from image 3 only the room, its very dark graphite black and its faint floor, and its type. Do not copy its panes, its numbers or its words.

What is in this section:
- Top line, with no bar behind it: the wordmark "Systava" at the left; at the right the menu "Twin", "Rhythm", "Flow", "Plan" and, after it, a small button, a pill of glass with a fine bone-white edge and the words "Open the platform".
- Left half, at mid-height: the headline in two lines, "The heart, before" and "the procedure."; under it the line "Rehearse on a twin of the patient's own heart."; under that the main button, a larger pill of bone-white light with the dark words "Open the platform".
- Right of center: the heart of image 2, about 62 percent of the screen height tall, floating above the floor, seen from the front and turned slightly, with the tip pointing down and toward the right side of the picture and the two great vessels rising from the top. As in image 1, one thin ring of clear glass circles the heart at mid-height, tilted, carrying a fine line of bone-white light that rises into the spikes of a heartbeat trace at its left and right.
- On the floor, as in image 1, two small objects: left of the heart a short stack of thin square glass scan slices standing upright, each with a faint greyscale scan on it; right of the heart a small branching tree of arteries. Each is no taller than 16 percent of the screen height, and both stand well above the bottom edge.

Another section of the page sits directly under this one, and the join must not show. So the bottom 8 percent of the picture is plain, even room black, the same very dark graphite across the full width, with nothing in it: no floor line, no horizon, no glow, no vignette, no object and no text. The floor is only a faint, soft reflection directly under the heart and the objects, fading out to that same black well above the bottom edge. The top line sits on the same plain room black.

Type: few words, large. The headline is very large, its capital letters about 6 percent of the screen height tall, in soft bone white, medium weight. The line under it is about a third of that size and dimmer. Nothing is said about results: no claims, no percentages of success, no customer names.

Rules: every word and number is spelled exactly as quoted in this brief, in crisp type. There is no other text anywhere. No cards, boxes or panels apart from what this brief describes. No gradient blobs. No stock people, no people at all, no hands. The heart is the only red in the picture. No blue anywhere.
```

### S-2

```text
A flat, straight-on screenshot of one section of a desktop marketing website: the product site of Systava, a planning tool with which heart doctors rehearse a procedure on a twin of the patient's own heart. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the page fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt. This is section 2 of eight on one long page that the visitor scrolls down. The whole page is one dark room, and the same real heart stays on screen all the way down while the camera moves around it. In this section the camera has pulled back and moved to the left, and the heart is forming out of the patient's scan slices. Everything could be built in a web browser with live 3D graphics and normal web type.

Image 1 is the first section of this same page. Keep its room exactly: the same very dark graphite black, the same faint floor, the same light on the heart, and the same sans serif type in soft bone white, with headlines at the same size. Take from image 1 its look, not its contents: put in this section only what this brief lists; there is no top line, no menu and no wordmark in this section. Image 2 is a photograph of the heart. The heart in this section is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is in this section:
- Right third, at mid-height: the headline "Scan in." and under it the line "320 scan slices become one heart."
- Left of center: the heart, about 54 percent of the screen height tall, half formed. Its lower half is finished: real, wet heart tissue exactly as in image 2, the lower chambers and the tip. Above a level line about halfway up it is not yet built: there it is a stack of about ten thin level slices of clear glass with small even gaps, each carrying the outline of the heart at that height as thin lines of bone-white light, sketching the upper half of the heart and the two great vessels. The join between tissue and glass is one clean level line; nothing is wet or dripping there.
- Behind and to the left of the heart, fanned out in depth: about sixteen thin square plates of clear glass, each carrying one faint greyscale scan slice through the chest, standing in a long sweeping arc that runs from far back in the room toward the heart, like a fanned deck of cards, the nearest ones largest and sharpest, the far ones small and soft. None of them touches the top or the bottom tenth of the picture.

This section sits directly under one section and directly above another, and the joins must not show. So the top 8 percent and the bottom 8 percent of the picture are plain, even room black, the same very dark graphite across the full width, with nothing in them: no floor line, no horizon, no glow, no vignette, no object and no text. The floor is only a faint, soft reflection directly under the heart that fades out to that same black well above the bottom edge.

Type: few words, large. The headline is very large, its capital letters about 6 percent of the screen height tall, in soft bone white, medium weight. The line under it is about a third of that size and dimmer. Nothing is said about results: no claims, no percentages of success, no customer names.

Rules: every word and number is spelled exactly as quoted in this brief, in crisp type. There is no other text anywhere. No cards, boxes or panels apart from what this brief describes. No gradient blobs. No stock people, no people at all, no hands. The heart is the only red in the picture. No blue anywhere.
```

### S-3

```text
A flat, straight-on screenshot of one section of a desktop marketing website: the product site of Systava, a planning tool with which heart doctors rehearse a procedure on a twin of the patient's own heart. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the page fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt. This is section 3 of eight on one long page that the visitor scrolls down. The whole page is one dark room, and the same real heart stays on screen all the way down while the camera moves around it. In this section the camera is close and in front, and the heart is cut by a glass plane to show its inside. Everything could be built in a web browser with live 3D graphics and normal web type.

Image 1 is the first section of this same page. Keep its room exactly: the same very dark graphite black, the same faint floor, the same light on the heart, and the same sans serif type in soft bone white, with headlines at the same size. Take from image 1 its look, not its contents: put in this section only what this brief lists; there is no top line, no menu and no wordmark in this section. Image 2 is a photograph of the heart. The heart in this section is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is in this section:
- Left third, at mid-height: the headline "Look inside." and under it the line "Cut anywhere. Peel any layer."
- Right of center: the heart of image 2, about 62 percent of the screen height tall. A cutting plane stands through it: one thin upright sheet of clear glass facing the viewer, a little larger than the heart all round, with a fine bright edge. The part of the heart in front of the plane has been taken away, so the viewer looks straight at the flat section the plane has made.
- The section is clean and rinsed, like a carefully prepared specimen: nothing wet pools in it and nothing runs from it. It shows the inside plainly: the two lower chambers as empty, clean hollows with a pale, smooth lining; the thick muscular wall of the main chamber at the viewer's right and the thinner wall of the other chamber at the left; the dividing wall between them; the two smaller upper chambers above; and the thin, pale, almost translucent valve leaflets between the upper and the lower chambers. The muscle in the section is real tissue, an even, firm, brownish red with a fine grain.
- At the upper left of the heart the layer of yellow fat is lifting: one flap of it floats a few millimeters off the surface, peeled up along one edge like the corner of a page, showing the clean red muscle beneath.

The section must look like a photograph of real tissue: not a diagram, not a textbook drawing, not a plastic teaching model, and not a smooth 3D render. Nothing is labeled on it.

This section sits directly under one section and directly above another, and the joins must not show. So the top 8 percent and the bottom 8 percent of the picture are plain, even room black, the same very dark graphite across the full width, with nothing in them: no floor line, no horizon, no glow, no vignette, no object and no text. The floor is only a faint, soft reflection directly under the heart that fades out to that same black well above the bottom edge.

Type: few words, large. The headline is very large, its capital letters about 6 percent of the screen height tall, in soft bone white, medium weight. The line under it is about a third of that size and dimmer. Nothing is said about results: no claims, no percentages of success, no customer names.

Rules: every word and number is spelled exactly as quoted in this brief, in crisp type. There is no other text anywhere. No cards, boxes or panels apart from what this brief describes. No gradient blobs. No stock people, no people at all, no hands. The heart is the only red in the picture. No blue anywhere.
```

### S-4

```text
A flat, straight-on screenshot of one section of a desktop marketing website: the product site of Systava, a planning tool with which heart doctors rehearse a procedure on a twin of the patient's own heart. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the page fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt. This is section 4 of eight on one long page that the visitor scrolls down. The whole page is one dark room, and the same real heart stays on screen all the way down while the camera moves around it. In this section the camera has moved round to the side of the heart that carries the scar. Everything could be built in a web browser with live 3D graphics and normal web type.

Image 1 is the first section of this same page. Keep its room exactly: the same very dark graphite black, the same faint floor, the same light on the heart, and the same sans serif type in soft bone white, with headlines at the same size. Take from image 1 its look, not its contents: put in this section only what this brief lists; there is no top line, no menu and no wordmark in this section. Image 2 is a photograph of the heart. The heart in this section is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is in this section:
- Right third, at mid-height: the headline "See the fault." and under it, in two lines, "Scar, and the narrow channel" and "the beat slips through."
- Left of center: the heart of image 2, about 62 percent of the screen height tall, turned about a quarter turn on its upright axis so that the side wall that is at the right side of image 2 faces the viewer; the tip still points down. In the middle of that wall is a scar: a pale, dull, greyish-white, slightly sunken patch with an uneven edge, about a quarter of the width of the heart across.
- The electrical wave is shown inside the muscle itself: a broad, soft band of warm amber light glowing from within the muscle under the wet surface, like light shining through flesh, sweeping down toward the scar. It stops at the edge of the scar: the scar itself is dark. Three thin threads of the same amber light cross the scar from one side to the other, the three channels; one is longer and brighter than the other two. The surface vessels and fat stay visible in front of the glow. Nothing else is drawn on the heart.

This section sits directly under one section and directly above another, and the joins must not show. So the top 8 percent and the bottom 8 percent of the picture are plain, even room black, the same very dark graphite across the full width, with nothing in them: no floor line, no horizon, no glow, no vignette, no object and no text. The floor is only a faint, soft reflection directly under the heart that fades out to that same black well above the bottom edge.

Type: few words, large. The headline is very large, its capital letters about 6 percent of the screen height tall, in soft bone white, medium weight. The line under it is about a third of that size and dimmer. Nothing is said about results: no claims, no percentages of success, no customer names.

Rules: every word and number is spelled exactly as quoted in this brief, in crisp type. There is no other text anywhere. No cards, boxes or panels apart from what this brief describes. No gradient blobs. No stock people, no people at all, no hands. The heart is the only red in the picture. No blue anywhere.
```

### S-5

```text
A flat, straight-on screenshot of one section of a desktop marketing website: the product site of Systava, a planning tool with which heart doctors rehearse a procedure on a twin of the patient's own heart. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the page fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt. This is section 5 of eight on one long page that the visitor scrolls down. The whole page is one dark room, and the same real heart stays on screen all the way down while the camera moves around it. In this section the camera is back in front of the heart, the muscle has dimmed and the arteries are lit. Everything could be built in a web browser with live 3D graphics and normal web type.

Image 1 is the first section of this same page. Keep its room exactly: the same very dark graphite black, the same faint floor, the same light on the heart, and the same sans serif type in soft bone white, with headlines at the same size. Take from image 1 its look, not its contents: put in this section only what this brief lists; there is no top line, no menu and no wordmark in this section. Image 2 is a photograph of the heart. The heart in this section is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is in this section:
- Left third, at mid-height: the headline "See the flow." and under it, in two lines, "Which narrowing matters," and "as a number."
- Right of center: the heart of image 2, about 62 percent of the screen height tall, seen from the front with the tip pointing down and toward the right side of the picture. Its muscle and fat are dimmed, about a third darker than in image 2; it is still plainly real tissue. The artery tree is lit: the arteries on its surface are traced in a cool, very pale ice-white light, each a fine bright line that follows the real artery along its groove and out into its branches. On the main artery running down the front there is one narrowing: a short stretch where the bright line is pinched thin.
- One score pin stands on that artery just below the narrowing: a short upright stem that ends on a small dot on the artery, with the large number "0.71" at its head.

This section sits directly under one section and directly above another, and the joins must not show. So the top 8 percent and the bottom 8 percent of the picture are plain, even room black, the same very dark graphite across the full width, with nothing in them: no floor line, no horizon, no glow, no vignette, no object and no text. The floor is only a faint, soft reflection directly under the heart that fades out to that same black well above the bottom edge.

Type: few words, large. The headline is very large, its capital letters about 6 percent of the screen height tall, in soft bone white, medium weight. The line under it is about a third of that size and dimmer. Nothing is said about results: no claims, no percentages of success, no customer names.

Rules: every word and number is spelled exactly as quoted in this brief, in crisp type. There is no other text anywhere. No cards, boxes or panels apart from what this brief describes. No gradient blobs. No stock people, no people at all, no hands. The heart is the only red in the picture. No blue anywhere.
```

### S-6

```text
A flat, straight-on screenshot of one section of a desktop marketing website: the product site of Systava, a planning tool with which heart doctors rehearse a procedure on a twin of the patient's own heart. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the page fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt. This is section 6 of eight on one long page that the visitor scrolls down. The whole page is one dark room, and the same real heart stays on screen all the way down while the camera moves around it. In this section the heart is seen from the front inside the live application: the application's own glass panes stand around it. Everything could be built in a web browser with live 3D graphics and normal web type.

Image 1 is the first section of this same page. Keep its room exactly: the same very dark graphite black, the same faint floor, the same light on the heart, and the same sans serif type in soft bone white, with headlines at the same size. Take from image 1 its look, not its contents: put in this section only what this brief lists; there is no top line, no menu and no wordmark in this section. Image 2 is a photograph of the heart. The heart in this section is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips. Image 3 is the application itself. The two panes in this section are its panes: the same glass, the same turn, the same type. Take from image 3 only how its panes look and stand; put on them only the words this brief lists.

What is in this section:
- Upper left: the headline "Try the fix." and under it the line "Draw the treatment. Run the heart again."
- Center, a little below the middle: the heart of image 2, about 50 percent of the screen height tall, seen from the front with the tip pointing down and toward the right side of the picture, floating above the floor with a thin ring of bone-white light with fine ticks on the floor under it. Low on its side wall at the right is a scar, a pale, dull, greyish-white, slightly sunken patch, and across one end of the scar a treatment line has been drawn: a short row of eight small bone-white dots joined by a fine line. A slim rod of clear glass with a small amber tip, the interface's stylus, floats at a slant with its tip on the last dot. No hand holds it.
- Left of the heart: one pane of glass exactly like the left pane of image 3, turned about fifteen degrees inward: the heading "Layers" and five rows, each a small 3D object with its name and a small dot: "Wave", "Scar", "Channels", "Vessels", "Fat".
- Right of the heart: one pane of glass in the same glass as the right pane of image 3, turned about fifteen degrees inward the other way: the heading "Plan" and three rows, the name at the left and its number at the right in larger type: "Lines" "2"; "Length" "46 mm"; "Points" "14". Under the pane, one button: a pill of glass with an amber edge and the amber words "Run on twin".
- Under the heart, centered, above the bottom tenth of the picture: one small dim line, "This is the live application."

The panes do not overlap the outline of the heart. The smallest type on the panes has capital letters at least one hundredth of the screen height tall. Warm amber is used only on the stylus tip and on the button.

This section sits directly under one section and directly above another, and the joins must not show. So the top 8 percent and the bottom 8 percent of the picture are plain, even room black, the same very dark graphite across the full width, with nothing in them: no floor line, no horizon, no glow, no vignette, no object and no text. The floor is only a faint, soft reflection directly under the heart that fades out to that same black well above the bottom edge.

Type: few words, large. The headline is very large, its capital letters about 6 percent of the screen height tall, in soft bone white, medium weight. The line under it is about a third of that size and dimmer. Nothing is said about results: no claims, no percentages of success, no customer names.

Rules: every word and number is spelled exactly as quoted in this brief, in crisp type. There is no other text anywhere. No cards, boxes or panels apart from what this brief describes. No gradient blobs. No stock people, no people at all, no hands. The heart is the only red in the picture. No blue anywhere.
```

### S-7

```text
A flat, straight-on screenshot of one section of a desktop marketing website: the product site of Systava, a planning tool with which heart doctors rehearse a procedure on a twin of the patient's own heart. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the page fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt. This is section 7 of eight on one long page that the visitor scrolls down. The whole page is one dark room, and the same real heart stays on screen all the way down while the camera moves around it. In this section the heart stands in the middle, at rest, and five numbers from one case stand around it. Everything could be built in a web browser with live 3D graphics and normal web type.

Image 1 is the first section of this same page. Keep its room exactly: the same very dark graphite black, the same faint floor, the same light on the heart, and the same sans serif type in soft bone white, with headlines at the same size. Take from image 1 its look, not its contents: put in this section only what this brief lists; there is no top line, no menu and no wordmark in this section. Image 2 is a photograph of the heart. The heart in this section is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips.

What is in this section:
- Top, centered, just under the top tenth of the picture: the headline "One case, in numbers."
- Center: the heart of image 2, about 50 percent of the screen height tall, seen from the front with the tip pointing down and toward the right side of the picture, at rest, floating above the floor.
- Five numbers stand in the dark space around the heart, each a very large number with a small name under it, each joined to the heart by one hairline that ends on a small dot. At the left, from top to bottom: "320" with "slices in"; "26" with "test points"; "3" with "loops found". At the right, from top to bottom: "2" with "lines, 46 mm"; "0" with "loops after". The five hairlines fan out and do not cross.
- Under the heart, centered, above the bottom tenth of the picture: one small dim line, "Demo data. Invented for this showcase."

This section sits directly under one section and directly above another, and the joins must not show. So the top 8 percent and the bottom 8 percent of the picture are plain, even room black, the same very dark graphite across the full width, with nothing in them: no floor line, no horizon, no glow, no vignette, no object and no text. The floor is only a faint, soft reflection directly under the heart that fades out to that same black well above the bottom edge.

Type: few words, large. The headline is very large, its capital letters about 6 percent of the screen height tall, in soft bone white, medium weight. The line under it is about a third of that size and dimmer. Nothing is said about results: no claims, no percentages of success, no customer names.

Rules: every word and number is spelled exactly as quoted in this brief, in crisp type. There is no other text anywhere. No cards, boxes or panels apart from what this brief describes. No gradient blobs. No stock people, no people at all, no hands. The heart is the only red in the picture. No blue anywhere.
```

### S-8

```text
A flat, straight-on screenshot of one section of a desktop marketing website: the product site of Systava, a planning tool with which heart doctors rehearse a procedure on a twin of the patient's own heart. Wide 16:9 landscape, designed at 1920 by 1080 pixels and shown at exactly full frame: the page fills the whole image from edge to edge. No browser window, no monitor, no device and no tilt. This is section 8 of eight on one long page that the visitor scrolls down. The whole page is one dark room, and the same real heart stays on screen all the way down while the camera moves around it. This is the last section: the heart at rest, seen from the front, with the one-page plan beside it. Everything could be built in a web browser with live 3D graphics and normal web type.

Image 1 is the first section of this same page. Keep its room exactly: the same very dark graphite black, the same faint floor, the same light on the heart, and the same sans serif type in soft bone white, with headlines at the same size. Take from image 1 its look, not its contents: put in this section only what this brief lists; there is no top line, no menu and no wordmark in this section. Image 2 is a photograph of the heart. The heart in this section is this heart: the same shape, the same vessels, the same fat pattern, the same deep warm red and the same wet real tissue. It must look like a photograph of a real heart, never like a smooth 3D render, a plastic model, wax or an illustration. Clean: no blood, no drips. Image 3 is the application's one-page plan. The card in this section is that sheet, made small. Take from image 3 only the look of the sheet; do not copy its top line, its button or its words.

What is in this section:
- Left third, at mid-height: the headline "Hand it over."; under it, in two lines, "One page for the team." and "One file for the room."; under that the main button, a pill of bone-white light with the dark words "Open the platform".
- Right of center: the heart of image 2, about 54 percent of the screen height tall, at rest, seen from the front with the tip pointing down and toward the right side of the picture, floating above the floor.
- Between the words and the heart, floating upright and turned a little toward the heart: the plan, one card of bone-white glass lit softly from within, in the proportion of a sheet of paper lying on its long side, about 26 percent of the screen width wide. It is the sheet shown in image 3, made small: on it a small picture of the heart at the left and, at the right, short blocks of fine grey lines in place of type. No readable words on the card.
- Along the very bottom of the picture, centered, in small dim type: the foot line "A design showcase. Every patient and number is invented. Not a medical device."

Another section of the page sits directly above this one, and the join must not show. So the top 8 percent of the picture is plain, even room black, the same very dark graphite across the full width, with nothing in it. The floor is only a faint, soft reflection directly under the heart, fading out to that same black. The foot line at the bottom sits on the same plain room black.

Type: few words, large. The headline is very large, its capital letters about 6 percent of the screen height tall, in soft bone white, medium weight. The line under it is about a third of that size and dimmer. Nothing is said about results: no claims, no percentages of success, no customer names.

Rules: every word and number is spelled exactly as quoted in this brief, in crisp type. There is no other text anywhere. No cards, boxes or panels apart from what this brief describes. No gradient blobs. No stock people, no people at all, no hands. The heart is the only red in the picture. No blue anywhere.
```

## Part E. The strips: the prompts

### M1-1

```text
Edit the attached picture (image 1), a full-frame screenshot of the desktop web application Systava, a planning tool for heart doctors. This picture is one frame of a five-frame strip that shows one motion of the interface: a pane of findings opens beside the heart, is used and closes again. It is frame 1 of five (closed).

A strip only works if the scene holds still from frame to frame. So keep image 1 exactly as it is wherever this brief does not ask for a change: the same room, floor and camera; every word and number in the same place, at the same size, spelled the same; and above all the heart, in exactly the same place, at exactly the same size, with exactly the same outline and the same real, wet tissue, so that this picture can be laid straight over image 1. Do not redraw, move, turn or restyle anything that is not named below. Same wide 16:9 format as image 1, full frame, flat and straight-on.

Change only this:
- The right pane "Findings" is not there: remove it with all its rows, its foot line and the hairline from its selected row. Where it stood there is only the empty dark room and floor.
- In its place, at the right of the screen at about mid-height, floats one small object: a small thick tile of clear glass about 5 percent of the screen height tall, turned a little inward, with a fine bright edge and the word "Findings" on it in bone-white type.
- A small white pointer arrow rests just beside the tile, not on it.
- Everything else is exactly image 1: the top line, the heart, the wave, the scar and its channel, the left pane with its five rows, the three numbers on their hairlines around the heart, the ring on the floor and the bottom line.

Every word and number that is kept stays spelled exactly as in image 1, and every new word or number is spelled exactly as quoted here, in crisp type. No other text is added. The heart is the only red; the one accent is warm amber; no blue anywhere. No people, no hands. Clean: no blood, no drips.
```

### M1-2

```text
Edit the attached picture (image 1), a full-frame screenshot of the desktop web application Systava, a planning tool for heart doctors. This picture is one frame of a five-frame strip that shows one motion of the interface: a pane of findings opens beside the heart, is used and closes again. It is frame 2 of five (opening, 120 milliseconds after the press).

A strip only works if the scene holds still from frame to frame. So keep image 1 exactly as it is wherever this brief does not ask for a change: the same room, floor and camera; every word and number in the same place, at the same size, spelled the same; and above all the heart, in exactly the same place, at exactly the same size, with exactly the same outline and the same real, wet tissue, so that this picture can be laid straight over image 1. Do not redraw, move, turn or restyle anything that is not named below. Same wide 16:9 format as image 1, full frame, flat and straight-on.

Change only this:
- The pointer arrow is now on the tile, and the tile's edge is lit amber.
- A pane is growing out of the tile: one very thin, bright sheet of clear glass, turned about fifteen degrees inward toward the heart, reaching from the tile toward the heart and up and down. At this moment it is about half the size it will be: about 12 percent of the screen width wide and 33 percent of the screen height tall. It does not reach or touch the heart.
- The sheet carries no words yet. Its rows show only as ten fine level lines of light, bright near the tile and fading toward the growing edge. The only word is the word "Findings", still on the tile.
- Everything else is exactly image 1.

Every word and number that is kept stays spelled exactly as in image 1, and every new word or number is spelled exactly as quoted here, in crisp type. No other text is added. The heart is the only red; the one accent is warm amber; no blue anywhere. No people, no hands. Clean: no blood, no drips.
```

### M1-3

```text
Edit the attached picture (image 1), a full-frame screenshot of the desktop web application Systava, a planning tool for heart doctors. This picture is one frame of a five-frame strip that shows one motion of the interface: a pane of findings opens beside the heart, is used and closes again. It is frame 3 of five (open and at rest, 320 milliseconds after the press).

A strip only works if the scene holds still from frame to frame. So keep image 1 exactly as it is wherever this brief does not ask for a change: the same room, floor and camera; every word and number in the same place, at the same size, spelled the same; and above all the heart, in exactly the same place, at exactly the same size, with exactly the same outline and the same real, wet tissue, so that this picture can be laid straight over image 1. Do not redraw, move, turn or restyle anything that is not named below. Same wide 16:9 format as image 1, full frame, flat and straight-on. Image 2 is the same screen with the pane fully open. Use image 2 only for the pane itself: its place, its size, its turn, its glass and its rows.

Change only this:
- The pane is fully open and at rest. It is the right pane of image 2, standing exactly where it stands in image 2, at the same size and with the same inward turn, in the same clear glass, with the same heading, the same ten rows and the same foot line:
  the heading "Findings"; then "Pumping strength" "32%"; "Scar" "30 g"; "Dense scar" "9 g"; "Border zone" "21 g"; "Channels" "3"; "Channel 1" "34 x 9 mm"; "Speed in channel" "0.29 m/s"; "Thinnest wall" "2.1 mm"; "Recorded rhythm" "410 ms"; "Nearest artery" "11 mm"; and the foot line "Twin v3, signed R. Castell" and "Model limits".
- No row is selected: all ten rows are the same bone white, none is amber, and no hairline runs from the pane to the heart.
- The small tile is gone: it has become the pane. The pointer arrow rests on the heading of the pane.
- Everything else is exactly image 1.

Every word and number that is kept stays spelled exactly as in image 1, and every new word or number is spelled exactly as quoted here, in crisp type. No other text is added. The heart is the only red; the one accent is warm amber; no blue anywhere. No people, no hands. Clean: no blood, no drips.
```

### M1-4

```text
Edit the attached picture (image 1), a full-frame screenshot of the desktop web application Systava, a planning tool for heart doctors. This picture is one frame of a five-frame strip that shows one motion of the interface: a pane of findings opens beside the heart, is used and closes again. It is frame 4 of five (in use).

A strip only works if the scene holds still from frame to frame. So keep image 1 exactly as it is wherever this brief does not ask for a change: the same room, floor and camera; every word and number in the same place, at the same size, spelled the same; and above all the heart, in exactly the same place, at exactly the same size, with exactly the same outline and the same real, wet tissue, so that this picture can be laid straight over image 1. Do not redraw, move, turn or restyle anything that is not named below. Same wide 16:9 format as image 1, full frame, flat and straight-on.

Change only this:
- The pointer arrow is on the sixth row of the right pane, "Channel 1".
- The pane has turned to face the viewer squarely: it stands in the same place, but with no inward turn, so its top and bottom edges are level and its two upright edges are the same height.
- The sixth row is the selected one: its name and its number are bright amber, clearly brighter than every other row, with a faint amber glow behind the row.
- One hairline is drawn from the inner edge of the pane at that row to the channel in the scar, and ends there on a small dot.
- The channel in the scar glows brighter than in image 1: a bright thread of amber light.
- Everything else is exactly image 1, including every word on the pane.

Every word and number that is kept stays spelled exactly as in image 1, and every new word or number is spelled exactly as quoted here, in crisp type. No other text is added. The heart is the only red; the one accent is warm amber; no blue anywhere. No people, no hands. Clean: no blood, no drips.
```

### M1-5

```text
Edit the attached picture (image 1), a full-frame screenshot of the desktop web application Systava, a planning tool for heart doctors. This picture is one frame of a five-frame strip that shows one motion of the interface: a pane of findings opens beside the heart, is used and closes again. It is frame 5 of five (closing, 200 milliseconds after the pointer leaves).

A strip only works if the scene holds still from frame to frame. So keep image 1 exactly as it is wherever this brief does not ask for a change: the same room, floor and camera; every word and number in the same place, at the same size, spelled the same; and above all the heart, in exactly the same place, at exactly the same size, with exactly the same outline and the same real, wet tissue, so that this picture can be laid straight over image 1. Do not redraw, move, turn or restyle anything that is not named below. Same wide 16:9 format as image 1, full frame, flat and straight-on.

Change only this:
- The right pane is closing. It has thinned to a narrow upright sliver of bright glass, almost a line, standing where the outer right edge of the pane was. No words can be read on it: its rows are only faint, short traces of light.
- The hairline is drawing back toward the pane: only the half of it nearest the pane is left, ending in mid-air; the dot on the channel is gone.
- The channel in the scar has dimmed again to a thin thread of light.
- The pointer arrow has moved away, to the right of the sliver.
- Everything else is exactly image 1.

Every word and number that is kept stays spelled exactly as in image 1, and every new word or number is spelled exactly as quoted here, in crisp type. No other text is added. The heart is the only red; the one accent is warm amber; no blue anywhere. No people, no hands. Clean: no blood, no drips.
```

### M2-1

```text
Edit the attached picture (image 1), a full-frame screenshot of the desktop web application Systava, a planning tool for heart doctors. This picture is one frame of a five-frame strip that shows one motion of the interface: the doctor opens one case from the case list, and that patient's small heart crosses the room and becomes the heart of the case. It is frame 1 of five (the press, 0 milliseconds).

A strip only works if the scene holds still from frame to frame. So keep image 1 exactly as it is wherever this brief does not ask for a change: the same room, floor and camera; every word and number in the same place, at the same size, spelled the same; and above all the heart, in exactly the same place, at exactly the same size, with exactly the same outline and the same real, wet tissue, so that this picture can be laid straight over image 1. Do not redraw, move, turn or restyle anything that is not named below. Same wide 16:9 format as image 1, full frame, flat and straight-on. In this frame nothing has moved yet.

Change only this:
- A small white pointer arrow rests on the first card, Tobias Wren's.
- That card stands a little further forward than in image 1, so it is a little larger, and its amber rim is a little brighter.
- Everything else is exactly image 1: every card, every heart, every ring and every word.

Every word and number that is kept stays spelled exactly as in image 1, and every new word or number is spelled exactly as quoted here, in crisp type. No other text is added. The heart is the only red; the one accent is warm amber; no blue anywhere. No people, no hands. Clean: no blood, no drips.
```

### M2-2

```text
Edit the attached picture (image 1), a full-frame screenshot of the desktop web application Systava, a planning tool for heart doctors. This picture is one frame of a five-frame strip that shows one motion of the interface: the doctor opens one case from the case list, and that patient's small heart crosses the room and becomes the heart of the case. It is frame 2 of five (150 milliseconds).

Keep the room, the floor, the camera and the type of image 1 exactly, and change only what this brief lists. In this strip the heart is the thing that moves; it stays the same real heart, with the same wet real tissue, in every frame. Same wide 16:9 format as image 1, full frame, flat and straight-on.

Change only this:
- The small heart of the first card has lifted out of the card. It floats free of the glass, up and toward the middle of the room, and has grown to about 22 percent of the screen height tall. The ring that lay under it stays on the card. The first card stays where it is, without its heart.
- The other seven cards have slid back, away from the viewer, so they are a little smaller than in image 1, and have dimmed to about half their brightness. Their hearts and their words are still there and can still be read, but dim.
- The pointer arrow stays where it is.
- The top line, the heading and the search line are exactly as in image 1.

Every word and number that is kept stays spelled exactly as in image 1, and every new word or number is spelled exactly as quoted here, in crisp type. No other text is added. The heart is the only red; the one accent is warm amber; no blue anywhere. No people, no hands. Clean: no blood, no drips.
```

### M2-3

```text
Edit the attached picture (image 1), a full-frame screenshot of the desktop web application Systava, a planning tool for heart doctors. This picture is one frame of a five-frame strip that shows one motion of the interface: the doctor opens one case from the case list, and that patient's small heart crosses the room and becomes the heart of the case. It is frame 3 of five (450 milliseconds).

Keep the room, the floor, the camera and the type of image 1 exactly, and change only what this brief lists. In this strip the heart is the thing that moves; it stays the same real heart, with the same wet real tissue, in every frame. Same wide 16:9 format as image 1, full frame, flat and straight-on. Image 2 is a photograph of this patient's heart: the moving heart is this heart, real wet tissue, never a 3D render.

Change only this:
- The heart is now about 30 percent of the screen height tall, half its final size, and is crossing the room: it floats about halfway between where the first card stood and the center of the screen, a little above mid-height. It is the heart of image 2.
- All eight cards are folding down into the floor: each has tipped over backward and lies nearly flat, sinking into the floor, so that only its thin bright edge and a fading reflection are left. The small hearts of the other seven cards have gone, and no word on any card can be read any more: there is no text on the cards.
- The heading "Upcoming", the words "8 cases" and the search line with "Find a case" have faded out and are gone. The pointer arrow is gone.
- The top line is exactly as in image 1.

Every word and number that is kept stays spelled exactly as in image 1, and every new word or number is spelled exactly as quoted here, in crisp type. No other text is added. The heart is the only red; the one accent is warm amber; no blue anywhere. No people, no hands. Clean: no blood, no drips.
```

### M2-4

```text
Edit the attached picture (image 1), a full-frame screenshot of the desktop web application Systava, a planning tool for heart doctors. This picture is one frame of a five-frame strip that shows one motion of the interface: the doctor opens one case from the case list, and that patient's small heart crosses the room and becomes the heart of the case. It is frame 4 of five (800 milliseconds).

Keep the room, the floor, the camera and the type of image 1 exactly, and change only what this brief lists. In this strip the heart is the thing that moves; it stays the same real heart, with the same wet real tissue, in every frame. Same wide 16:9 format as image 1, full frame, flat and straight-on. Image 2 is the screen this motion ends on. Use image 2 only for where the heart stands and how large it is.

Change only this:
- The heart has landed. It stands exactly where the heart stands in image 2, at the same full size, about 58 percent of the screen height tall, at rest, floating above the floor.
- The cards are gone: the floor is empty and dark.
- On the floor under the heart the thin ring of bone-white light with fine tick marks is lighting up: about three quarters of the ring is bright, starting at the front; the last quarter is still dark.
- Nothing else from image 2 is on the screen yet: no findings, no hairlines, no pane and no objects on the floor.
- The top line is exactly as in image 1.

Every word and number that is kept stays spelled exactly as in image 1, and every new word or number is spelled exactly as quoted here, in crisp type. No other text is added. The heart is the only red; the one accent is warm amber; no blue anywhere. No people, no hands. Clean: no blood, no drips.
```

### M2-5

```text
Edit the attached picture (image 1), a full-frame screenshot of the desktop web application Systava, a planning tool for heart doctors. This picture is one frame of a five-frame strip that shows one motion of the interface: the doctor opens one case from the case list, and that patient's small heart crosses the room and becomes the heart of the case. It is frame 5 of five (1100 milliseconds).

A strip only works if the scene holds still from frame to frame. So keep image 1 exactly as it is wherever this brief does not ask for a change: the same room, floor and camera; every word and number in the same place, at the same size, spelled the same; and above all the heart, in exactly the same place, at exactly the same size, with exactly the same outline and the same real, wet tissue, so that this picture can be laid straight over image 1. Do not redraw, move, turn or restyle anything that is not named below. Same wide 16:9 format as image 1, full frame, flat and straight-on.

Change only this:
- Two panes of clear glass are swinging in, one at the left of the heart and one at the right. Each is caught half open: seen nearly edge-on, turned about sixty degrees, so that only a narrow sliver of its face shows, with a fine bright edge. There are no words on them yet.
- The ring of light on the floor under the heart is now complete and evenly bright.
- In the top line, the current word is now "Findings": it carries the amber type and the short amber line, and "Cases" is plain. At the right of the top line the patient is arriving: "Tobias Wren, 64" and "Case C-0417" stand left of the "Demo data" tag, at half brightness, as if fading in.
- The heart is exactly as in image 1: same place, same size, same outline.

Every word and number that is kept stays spelled exactly as in image 1, and every new word or number is spelled exactly as quoted here, in crisp type. No other text is added. The heart is the only red; the one accent is warm amber; no blue anywhere. No people, no hands. Clean: no blood, no drips.
```

### M3-1

```text
Edit the attached picture (image 1), a full-frame screenshot of the desktop web application Systava, a planning tool for heart doctors. This picture is one frame of a five-frame strip that shows one motion of the interface: the doctor draws a treatment line on the twin, the twin is run again, and the result is set. It is frame 1 of five (the first touch; this frame follows the hand).

A strip only works if the scene holds still from frame to frame. So keep image 1 exactly as it is wherever this brief does not ask for a change: the same room, floor and camera; every word and number in the same place, at the same size, spelled the same; and above all the heart, in exactly the same place, at exactly the same size, with exactly the same outline and the same real, wet tissue, so that this picture can be laid straight over image 1. Do not redraw, move, turn or restyle anything that is not named below. Same wide 16:9 format as image 1, full frame, flat and straight-on.

Change only this:
- There are no treatment lines yet: remove both rows of dots from the tissue.
- The tip of the stylus rests on the tissue at the end of the channel where it enters the scar. Under the tip is one small amber dot: the first point.
- Beside the tip, in the dark space just outside the heart and joined to that dot by one hairline: "0 mm".
- The thin ring on the tissue that shows the artery, its dot and its "11 mm" are not on the screen in this frame.
- In the right pane the heading stays "Plan" and the three rows now read: "Lines" "1"; "Length" "0 mm"; "Points" "1".
- The button "Run on twin" is dim: its edge and its words are plain bone white at half brightness.
- Everything else is exactly image 1.

Every word and number that is kept stays spelled exactly as in image 1, and every new word or number is spelled exactly as quoted here, in crisp type. No other text is added. The heart is the only red; the one accent is warm amber; no blue anywhere. No people, no hands. Clean: no blood, no drips.
```

### M3-2

```text
Edit the attached picture (image 1), a full-frame screenshot of the desktop web application Systava, a planning tool for heart doctors. This picture is one frame of a five-frame strip that shows one motion of the interface: the doctor draws a treatment line on the twin, the twin is run again, and the result is set. It is frame 2 of five (the line half drawn; this frame follows the hand).

A strip only works if the scene holds still from frame to frame. So keep image 1 exactly as it is wherever this brief does not ask for a change: the same room, floor and camera; every word and number in the same place, at the same size, spelled the same; and above all the heart, in exactly the same place, at exactly the same size, with exactly the same outline and the same real, wet tissue, so that this picture can be laid straight over image 1. Do not redraw, move, turn or restyle anything that is not named below. Same wide 16:9 format as image 1, full frame, flat and straight-on.

Change only this:
- The line is half drawn: four small amber dots in a short row across the end of the channel, joined by a fine line, with the tip of the stylus resting on the fourth dot. The stylus has moved only that far.
- The number beside the tip now reads "14 mm".
- A thin ring of bone-white light lies on the tissue, centered on the tip of the stylus and just wide enough to touch the nearest artery, where there is a small dot. "11 mm" is set in the dark space outside the heart and joined to that dot by one hairline. The two hairlines do not cross.
- In the right pane the three rows now read: "Lines" "1"; "Length" "14 mm"; "Points" "4".
- Everything else is exactly image 1.

Every word and number that is kept stays spelled exactly as in image 1, and every new word or number is spelled exactly as quoted here, in crisp type. No other text is added. The heart is the only red; the one accent is warm amber; no blue anywhere. No people, no hands. Clean: no blood, no drips.
```

### M3-3

```text
Edit the attached picture (image 1), a full-frame screenshot of the desktop web application Systava, a planning tool for heart doctors. This picture is one frame of a five-frame strip that shows one motion of the interface: the doctor draws a treatment line on the twin, the twin is run again, and the result is set. It is frame 3 of five (the run starts, 0 milliseconds).

A strip only works if the scene holds still from frame to frame. So keep image 1 exactly as it is wherever this brief does not ask for a change: the same room, floor and camera; every word and number in the same place, at the same size, spelled the same; and above all the heart, in exactly the same place, at exactly the same size, with exactly the same outline and the same real, wet tissue, so that this picture can be laid straight over image 1. Do not redraw, move, turn or restyle anything that is not named below. Same wide 16:9 format as image 1, full frame, flat and straight-on.

Change only this:
- Both treatment lines are finished: eight small bone-white dots in a row across the end of the channel where it enters the scar, and six across the end where it leaves, each row joined by a fine line.
- The stylus is gone. The number beside its tip, the ring that showed the artery and its "11 mm" are gone.
- The twin is being run. A wave of warm amber light, glowing from inside the muscle under the wet surface, sweeps down the front of the heart as one broad band and is coming up to the first line; it has not reached it. Round the rim of the scar a dim loop of amber light is still running.
- In the right pane the three rows now read: "Lines" "2"; "Length" "46 mm"; "Points" "14".
- The button under the pane has become a small ring object: a ring of clear glass about 12 percent of the screen height across, facing the viewer, its rim divided into 26 small segments, 17 of them lit amber and 9 dim. Beside it, in bone-white type, in two short lines: "Testing" and "17 of 26 points". The words "Run on twin" are gone.
- Everything else is exactly image 1, including the fast, ragged trace in the bottom line.

Every word and number that is kept stays spelled exactly as in image 1, and every new word or number is spelled exactly as quoted here, in crisp type. No other text is added. The heart is the only red; the one accent is warm amber; no blue anywhere. No people, no hands. Clean: no blood, no drips.
```

### M3-4

```text
Edit the attached picture (image 1), a full-frame screenshot of the desktop web application Systava, a planning tool for heart doctors. This picture is one frame of a five-frame strip that shows one motion of the interface: the doctor draws a treatment line on the twin, the twin is run again, and the result is set. It is frame 4 of five (750 milliseconds into the run).

A strip only works if the scene holds still from frame to frame. So keep image 1 exactly as it is wherever this brief does not ask for a change: the same room, floor and camera; every word and number in the same place, at the same size, spelled the same; and above all the heart, in exactly the same place, at exactly the same size, with exactly the same outline and the same real, wet tissue, so that this picture can be laid straight over image 1. Do not redraw, move, turn or restyle anything that is not named below. Same wide 16:9 format as image 1, full frame, flat and straight-on.

Change only this:
- The wave has reached the first treatment line and stopped there: the band of amber light ends in a clean edge along the row of dots. Beyond the line nothing glows: the rim of the scar is dark, and there is no loop of light.
- The ring object is complete: all 26 segments are lit amber, and the words beside it read "Testing" and "26 of 26 points".
- In the bottom line the trace is steady: narrow, even, regular beats with flat rest between them along its whole length. The rate now reads "72 bpm", and the "410 ms" beside it is gone.
- Everything else is exactly image 1.

Every word and number that is kept stays spelled exactly as in image 1, and every new word or number is spelled exactly as quoted here, in crisp type. No other text is added. The heart is the only red; the one accent is warm amber; no blue anywhere. No people, no hands. Clean: no blood, no drips.
```

### M3-5

```text
Edit the attached picture (image 1), a full-frame screenshot of the desktop web application Systava, a planning tool for heart doctors. This picture is one frame of a five-frame strip that shows one motion of the interface: the doctor draws a treatment line on the twin, the twin is run again, and the result is set. It is frame 5 of five (1500 milliseconds into the run: the result).

A strip only works if the scene holds still from frame to frame. So keep image 1 exactly as it is wherever this brief does not ask for a change: the same room, floor and camera; every word and number in the same place, at the same size, spelled the same; and above all the heart, in exactly the same place, at exactly the same size, with exactly the same outline and the same real, wet tissue, so that this picture can be laid straight over image 1. Do not redraw, move, turn or restyle anything that is not named below. Same wide 16:9 format as image 1, full frame, flat and straight-on.

Change only this:
- The numbers are set. In the right pane the heading stays "Plan" and the three rows now read: "Loops" "0"; "Lines" "2"; "Length" "46 mm". The first row is bright amber.
- The ring object and its words are gone. In its place is one button, lit: a pill of glass with a bright amber edge, a soft amber glow and the amber words "Confirm plan".
- The wave has faded: there is no band of light in the heart now, only the two treatment lines on the tissue beside the dark scar.
- Everything else is exactly image 1, including the steady trace in the bottom line.

Every word and number that is kept stays spelled exactly as in image 1, and every new word or number is spelled exactly as quoted here, in crisp type. No other text is added. The heart is the only red; the one accent is warm amber; no blue anywhere. No people, no hands. Clean: no blood, no drips.
```
