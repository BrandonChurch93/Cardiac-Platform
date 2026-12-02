# Private surface trial 01 — generation record

The [manager's December 2 decision](https://www.perplexity.ai/computer/tasks/d2adc00e-9946-41b2-94c5-81eaf90e04bc) starts the planned surface-map route, not a fourth pass on the rejected hand-built material. Input and output pictures, maps and implementation stay private. STATED by the manager: this is Brandon's account in Perplexity's organization. Its subscription tier is not measured. Permission to ship generated pictures has not been granted; the private build use of R4-F does not imply it.

## Call 01 · level-000, one fixed-view material edit

- December 2, 2026, 2:35:11–2:35:50 PM MT, call 01. The actual tool request selected GPT Image 2.6 Sunburst, `gpt_image_2_6_sunburst`. The tool returned the PNG path without a separate provider job ID/model attestation. Do not invent either. Raw generated output: 1086 × 1448, SHA-256 `28bf7e2f42064ab61a69807eb0c5572afb8b6f07a607b626309f27fcb896bb60`. There was no refusal and no second prompt on the full-heart route.
- Format: portrait 3:4, opaque. Input 1: the 900 × 1200 plain closed-mesh render for `level-000`, SHA-256 `5488f44bb7a97e8b1d7f6c3a64bb3a67bea7501eae326c2ee923e40d010a1adc`. Input 2: the unchanged R4-F, SHA-256 `076f5980a0ac13289148c25ab87590e65328e1ce4540010a31c8139ed94c1063`. K1 was checked, not submitted. Lead verified the plate and the supplied plain-text prompt (SHA-256 `8434013e0d0f1ca4c98747c3b81778181586a4095d75a456c28356f8a9c21945`).
- No ElevenLabs. The built-in image call uses normal platform metering; actual charges are not measured. No additional service, subscription or purchase was authorized.

Authored prompt wording (the two exact tool payloads, including reader-added line numbers, are pinned below):

```text
Edit image 1, the neutral 3:4 portrait rendering of a closed anatomical teaching model. It is the strict structural plate for an offline 3D material bake. Return the exact same framing on pure black, with the exact same outline, size, angle, upper openings, boundaries, and location of EVERY visible vessel course, bifurcation and fine terminal branch. The gray guide traces must not move, split, grow, or disappear. Change only the material within that locked silhouette. Image 2 is a reference for tissue and color only, not for anatomy, outline, vessel layout, camera or pixel copying. Do not copy its specimen onto the plate.

Make the surface read as real clean moist intact tissue: varied muted russet-red muscle with close fibrous grain, soft cream-to-amber fat in irregular joined lobules around the existing paths, and an extremely thin translucent moist membrane. Let the existing vessels read as naturally seated in the surface rather than painted stripes. Preserve the different pre-existing large vessel walls at the top. Keep the lighting flat and even for color transfer, with very soft wet highlights, no directional shadows or blown glare. Do not add blood, cut-open tissue, new anatomy, a chest, surgical setting, annotations, text, instruments, hands, labels, borders or scenery. The final image is one whole closed teaching model at the same scale on black.
```

The structural guide and an image-model return are not in themselves a mapped specimen. The planned test requires transferring the color back to the existing mesh, producing a true 3D view, matching the display size to R4-F, and inspecting the native 80 mm field separately.

At 2:36:49 PM MT the first real mapped view existed, rendered from the unchanged indexed shell and its 17 × 17 per-face color samples; 45,001 directly observed faces got material. Unobserved and grazing areas were not silently filled. Mapped 1666 × 2182 PNG: `10714625f1e3598c63563ea4326620e75c1a6711d28791f0e81e66118ca55f58`. Same-size pair, unchanged R4-F left / mapped mesh right: `6ca77efcbaf5acbd92bc4994056721cd8c48b4a4b442218eb641dcfd8f53d89e`. The lead checked each half against the corresponding source at full RGB resolution.

Result: **the unaligned material is held; the generated tissue is retained for fitting**. The worker chose 0.980 silhouette intersection-over-union and 9 pixels of 95th-percentile contour deviation specifically for its 900-pixel registration plate, before measuring it. Its private `map.py` contains both numbers; neither is a kit gate. The raw picture produced 0.927585 and 30.72 pixels respectively. The actual visible faults are a main vessel diverging from its mesh path, fine branches that disappear or move, and a gray untextured border at the edges/outlet. The separate `checks.outlineOverlap` of 0.85 applies to the actual mesh against R4-F from the front. Under `03-METHOD`, the surface test is the same-size, same-light tissue comparison and no visible seam, stretch or doubled vessel from any bake view or between them.

The lead independently recomputed that silhouette comparison directly from the delivered flat plate and raw model image, without another model call or specimen render. At 900 × 1200, 556,176 guide pixels and 530,068 model pixels were foreground. Intersection-over-union was `0.9275845302612479`; symmetric contour deviations were `30.717919059336904` pixels at the 95th percentile and `37.33630940518894` maximum. All three numbers matched the worker's machine receipt. The lead retained the decoded result at SHA-256 `145aaace380a8b1f118b4aed2b811b46a3e9d2899b79daf0a2a264d9ea94dd6c`.

At 2:37:11 PM MT, a separate 1200 × 1200 native render measured 80 mm across, 15 pixels/mm, without enlarging a crop. SHA-256 `b07dca9cfbb2d727375c3708f97e4f2ed8029775c4cb9002c73571c5ee1c977d`. It is not the 3840 × 2160 / 16-sample Phase 1 gate. The first map and close-up were attached privately in the planning packet; the manager's requested single-line mail was queued once. No material source or image went to origin.

## Call 02 · named fallback, three material swatches

December 2, 2:38:28–2:39:08 PM MT, the worker made one request to the explicitly selected built-in GPT Image 2.6 Sunburst (`gpt_image_2_6_sunburst`). The tool returned the PNG path without independent provider model/job attestation. R4-F (`076f5980a0ac13289148c25ab87590e65328e1ce4540010a31c8139ed94c1063`) was its only input. Neither the rejected model output nor K1 was an input. Three bands in one 1086 × 1448 sheet, not three calls. Plain-text prompt SHA-256: `6943259b8c1f19d113425ff892b71bc54410716ca37a6dcd7153b9e7959a9c28`; lead-confirmed raw image SHA-256 `252eb4f41556beffadfffd82a6b16b5c7c6e7a1b6eff3bcb4e2a2672a97b4959`. The returned swatches are not a mapped result or proof that the material passes.

Authored prompt wording:

```text
Create a 3:4 portrait material contact sheet with precisely THREE equally high horizontal bands stacked top to bottom. Each band is a continuous full-bleed, flat, edge-to-edge material swatch that could extend in every direction; no gaps, lines, type, labels, frame, background or cast shadows. Image 1 is only a tissue-material and color reference. Do not copy its composition, vessel paths or outline. Do not render a whole organ or draw an anatomical map. These are three close views of the intact surface of a clean synthetic anatomical teaching model.

TOP third: very close cream-to-warm-amber submembrane fat, a continuous bed of softly joined irregular translucent lobules, different sizes clustered together, fine pale connective septa in the hollows. No red channels, dots, beads or dispersed separate balls.

MIDDLE third: deep quiet russet and muted maroon fibrous muscle seen through a thin, clear moist surface membrane, subtle wispy tension lines running approximately diagonally, with gentle variation in fiber width and faint fine pores. This is continuous muscle surface, not a cut cross-section. No fat, branching lines, vessel or graphic network.

BOTTOM third: the close material of a smooth pliable vessel sleeve and its delicate surrounding translucent connective bed: a continuous muted plum-russet reddish surface with sparse, wispy pale fascia, very smooth at the center, with no identifiable tube, drawn vessel, vessel path, branch, catheter or crease crossing the tile. The registered mesh supplies the actual vessel shapes.

Use the same soft, broad flat white illumination perpendicular to each swatch. Retain the visual clues of moisture but avoid white hotspots, dramatic shadows or directional gradients. Fine photographic material detail in natural color. Absolutely no blood, injury, incision, cut tissue, patient, procedure, room, people, instruments or text.
```

### Exact tool prompts and replay

The read helper prefixed every line of both calls before transport. The two prose blocks preserve the complete words but not those prefixes. To reconstruct each actual UTF-8 prompt, take its prose block including all blank lines, append one final blank numbered line, and prefix each line with its 1-based line number as returned by the reader. The authoritative unmodified `sent-01.json` and `sent-02.json` are in the private evidence bundle at `eedbecf919b806eedc3bd54c901b0dabf9bec860`. The lead checked the exact `.prompt` strings as submitted: 1,405 bytes, SHA-256 `ac1d3fe3d9606ee8a1a86a6f9a2916e3e23e03b67533b39dcca36cfa6febfa79`, and 1,965 bytes, `d0383f318163c62cb4a9ecb53d0b9cde466ad409dd52ceeb69c7bb659567d1ae`. Both JSON requests explicitly select Sunburst. No model/version attestation or job number was supplied separately.

At 2:40:53 PM MT, the separately rendered tile-based fallback existed: pair `d15fa864a87614660df4a7a4b565ae3fa9b5ed47c45e80bf980a70aa84f7b43d`; native 80 mm diagnostic `3bfb5bd530883a88de3f10ef527872b3a7a9d7b36606015b9cdab8841131cc57`. The lead compared the left panel's decoded pixels to the intact approved master, and inspected the right panel and close-up. The gray rim is gone. The vessel follows the registered relief, but reads as a dark ribbon, with abruptly bounded yellow fat islands, little depth at the outlets and similar fiber directions across large areas. This study uses independent offline shading, not the live wet layer and project light; neither previous pair used the R4-F camera. Neither is the comparison requested at 2:42 PM MT. No material is approved or shipped. Private replay: source bundle `2c84c1906effb9282942403eb088484ae36b59ac1856ac285e718bbe2777d100`, inputs `64964ade2dadfba922ecbf91d2edfc244710fb39e9f7eb259a74c47c743b85a7`, material source data `35de3d8d562bbda2584ede9ffaf080229e8fb3f370ef98f0aad701252672e21b`; lead verified all three archive hashes.

### Manager-directed next experiments, opened 2:43 PM MT

Keep the first generated tissue. Use the existing raw (no new whole-heart call) to fit the picture to the actual outline and vessel relief, extend suitable tissue over uncovered borders, and use the registered vessel mask where paint cannot align. First live deliverable: a true mesh rendering framed like R4-F with the project's wet layer and lights, at the same size as R4-F. The next movement deliverable is two beats of that actual candidate. Independent in parallel: one native square each for fat, muscle and vessel bed, R4-F alone as image input. Conservatively book the original combined sheet as take 1 for each of those three assets; one standalone square per asset is now reserved as take 2, of six allowed by `gen.maxTakesPerAsset`. A reservation is not a returned image. No third takes, changes to approved masters, public pictures, purchase, or final authorized.

The [five text-only requests](tissue-map-private-requests.json) now preserve every actual submitted prompt string, including the reader-added line numbers on calls 01 and 02. `jq -j '.calls[0].prompt'` and `jq -j '.calls[1].prompt'` on that file reproduce the two exact transport digests above. The new squares were sent without line numbers. All selected `gpt_image_2_6_sunburst`; the returned model revision, provider job identifier and metered amount were not independently reported. All five are working inputs only. No raw image, private transport URL, user track or secret is part of the repository record.

| Asset / take | 2 PM MT start → return, Dec 2 | Untouched PNG / SHA-256 |
|---|---|---|
| Fat, standalone 2/6 | 2:46:28 → 2:47:25 | 1254 × 1254 / `ed73164336f52fdc9a962680960049ecf7bc3f17a2d46a9339f8668694373d11` |
| Muscle, standalone 2/6 | 2:47:37 → 2:48:36 | 1254 × 1254 / `50a379d26b4524b5fff0fcd3c50004bdc61f34458b5a56faf2cff2b2ad23cb84` |
| Vessel bed, standalone 2/6 | 2:48:56 → 2:49:59 | 1254 × 1254 / `78358641cfc72f9e354abcda17ea4c67d06e56756081b58f06d96863e7f9fed5` |

These are not applied to Study 05. Each was intended to represent an 18 mm patch; that is a requested scale, not a physical measurement. The fat square has joined lobules but fixed glints; the muscle has convincing grain but a distinctive pale stripe; the vessel bed has a strong fat-to-muscle gradient. None wraps seamlessly untreated. The lead retained the original private replay archive at `fd36377535f6d8393abdae06fe762f9f363cdcffb2374d8bc4df34e981ee6262` and verified all 15 manifest entries.
