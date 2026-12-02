# 04 · The look

Project: Cardiac Platform.

## 1. The bar

Brandon's words, Dec 1, 2026:

- "users should see this and be like oh my God I can't believe AI actually made this"
- "actual tissue and like a real, super hyper realistic heart beating"
- "super premium and Modern"
- "super high-end premium futuristic healthcare not current healthcare"
- 7:00 PM MT: "Yes we want it to be jaw-dropping visually beautiful, but it also has to make sense as an application"
- "this needs to show that there is a new standard a web development coming"

What matters most, in order: the heart reads as real tissue; it moves like a living heart; the data sits in the muscle; the room and the glass feel like a place; every opening and closing is finished.

- The approved images (`kit/06-ASSETS.md`) are the bar made concrete. When words and an approved image disagree, the approved image wins except on settled differences.
- See `kit/shared/HOUSE-RULES.md`, Seeing the work (rules 3–3c): aim is 9, minimum is 7 [HOUSE-RULES.md, 3]; a 7 matches at least the weakest picture from work Brandon has called done, with no open severe fault, and a 9 beats all of it [HOUSE-RULES.md, 3a; kit/shared/quality-bar.md, rule 36]; Brandon's eye beats critic scores [HOUSE-RULES.md, 3c].
- Never: a cartoon or valentine heart; a plastic teaching model; a diagram with labels stuck on; one even gloss; plain red muscle; a net-like skin pattern; blood, an open chest, hands or tools; rainbow color maps; the grey look of hospital software; dashboard cards; frosted "glass" boxes that are only a blur; decorative gradient blobs; neon science-fiction clutter; an empty flat void; the flat light and banding of a web 3D demo.
- Hook: the first `viewer.film.hookSeconds` seconds hold a phone viewer with sound off.

## 2. What sells the subject

Ordered, most important first. Each line names the tell and what gives it away when it fails.

- Wetness that is uneven. Small broken highlights that slide as the surface moves. Failure: one smooth gloss, which reads as plastic.
- Fat. Pale yellow, lumpy, a little see-through, lying along the grooves and over part of the surface. Failure: plain red muscle.
- Uneven color. Reds, pinks and purples that shift across the surface, darker over thick muscle, paler over fat. Failure: one red.
- Vessels. Fine, branching, tapering, slightly raised, running in the grooves and out over the muscle. Failure: painted lines, or a net.
- Light through thin tissue. A soft warm glow at thin edges and in the fat. Failure: clay.
- Fine relief that holds close up. Fibers with a direction, a thin skin over them. Failure: blur or a visible repeat in a close-up.
- The motion of a living heart. It shortens and twists, the upper chambers lead, the highlights travel. Failure: a balloon that swells and shrinks.
- Data inside the muscle. The wave is light under the wet surface; the highlight still sits on top of it. Failure: glowing paint, an outline, a sticker.
- Glass with thickness. A clear body, a bright true edge, a faint view of the room through it. Failure: a web card with a blur behind it.
- Type that is small, exact and calm. Numbers line up. Failure: big dashboard figures.
- A room with depth. Light falls off, the floor answers the heart. Failure: flat black.

Study pictures in `references/drafts/`: the three close tiles of `R4-F` (Round 4, Tile 1 to 3) for tissue; the Round 6 key screens with the `R4-F` heart (`K2a`, `K2b` and its three bands) for how that tissue sits in the room; the strips `M1` to `M3` for opening, flight and drawing. They are for study. They are not targets.

## 3. The light

- Mood and rig: a studio shot of one object. Read the rig from `R4-F` in Phase 1 and write it to `look.light`: place the lights until the highlights and shadows on the live heart fall where they fall in the picture. Start from a large soft key high on the viewer's left, a low fill from the other side and a thin rim from behind. Neutral white; the color is the tissue's own.
- Practical or internal lights: the wave and a lit channel glow inside the tissue and nowhere else. The stage ring puts a faint light on the floor. The pointer carries a small light that touches tissue and the nearest glass edge. Glass edges catch the key.
- Shadows stay deep without crushing; main shapes read clearly on a phone.

## 4. The lens and camera (films and 3D)

- Lens and focus: a long lens, inside `camera.fovDeg`, so the heart has no stretch. Everything is sharp in the application and on the site. Shallow focus only in clean close-ups in the film and the loop, focused on the surface at the center of the frame.
- Movement feel: heavy and damped. The camera eases in, settles and stays. Forbidden: shake, whip pans, roll beyond `camera.maxRollDeg`, zoom against a move, and any cut inside the application or the site.
- Motion blur: shutter `capture.shutterDeg` across frame samples.

## 5. Exposure, tone and colour

- Work in linear light with `look.tone.curve` and a single grade across the project, locked on the look sample unit.
- Blacks are never crushed and whites never clip except the small bright cores of wet highlights and glass edges.
- Avoid flat dark bands and fine noise that break into blocks under social-media compression. The room is the risk: keep a slow gradient in it and dither it.
- Reds stay tissue reds. If the tone curve turns bright red toward orange or pink, change the curve, not the tissue.

## 6. Glow (films and 3D)

- Bloom only on truly bright sources (the wave front, a lit channel, treatment points, the stage ring when it lights, a glass edge under the pointer). Never veil the subject or add decorative flares. Never bloom the wet highlights into a haze.

## 7. Grain and banding (films and 3D)

- Add fine, even grain after the tone curve and dither before final output so dark gradients never band. Never copy compression artefacts from reference images.

## 8. Samples (computed frames)

- Each computed frame averages its tier's samples in `capture.tiers`, jittered across pixel, lens, and shutter. Never lower `capture.tiers.final` for speed; fix the technique instead.

## 9. Diagnostic views

| View | Shows |
| --- | --- |
| `standins` | Every stand-in part in a flat warning colour |
| `ids` | Flat colour per part or layer |
| `albedo` | Base colour before lighting |
| `normals` | Surface normals |
| `depth` | Distance from camera |
| `light` | Lighting alone on a plain grey heart |
| `wet` | The wet layer's roughness and strength |
| `thickness` | Wall thickness, as used for light through tissue |
| `masks` | Fat, vessels, scar and channels, one colour each |
| `wall` | The wall coordinates: base to tip, around, through |
| `beat` | How far each point is moved by the beat at this instant |
| `arrival` | The case engine's arrival times as bands |
| `texels` | Texture detail per screen pixel |
| `cover` | The heart's outline against every panel's box |
| `hairlines` | The label solver: dots, lines, crossings |

## 10. The ladder

After 2 rounds in a row with no gain on a scene (no higher score and no fewer open severe faults), stop tuning and change how it is made [quality-bar.md, rule 16]. After 2 more rounds with no gain following that change, flag it on line 1 of the next status beside the approved picture, ask the quality check question for that scene alone, and move to the next lowest scene [quality-bar.md, rule 17]. Log every rung.

1. Fix camera/framing fit, light rig, or grade against the approved image.
2. Change the technique for the failing part (`kit/03-METHOD.md`).
3. Restage within the approved composition so the weakness is not where the eye lands.
4. Enter the fallback chain (`kit/03-METHOD.md`, The fallback chain).

Symptoms and where to look first:

- Reads as plastic: the highlight is too even. Break its roughness with finer noise, check the wet layer is on, check the light map has soft boxes and not an even dome.
- Reads as clay or as a render: color is too even, or no light comes through thin tissue. Raise the color variation from the maps, turn on light through tissue, lighten the occlusion.
- Reads as raw meat: too dark, too red, too wet. Go back to the palette of `R4-F`, lower the highlight strength, keep the backdrop clean.
- Beats like a balloon: check the twist and the pull of the valve ring toward the tip, and that the upper chambers lead.
- Data looks stuck on: lower the light at the surface, dim it by thickness, keep the wet highlight above it.
- Glass looks like a web card: give the edge true thickness and light, remove any haze, lower the fill.
- Text shimmers on a turned panel: check the text's size on screen, snap it to pixels at rest, reduce the turn inside the limit.
- The room is a void: add the floor's answer to the heart and a slow fall of light; never add objects for decoration.
