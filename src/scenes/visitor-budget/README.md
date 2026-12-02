# Cardiac Platform — visitor resource budget

The first Phase 1 atlas (`5392a02`) has 113,614 visible triangles per scene sample. The revised membrane (`9469c5d`) has **81,904 visible triangles**, two new fields, and its own measurement below. In both tests, low and balanced have the same scene workload but different buffers; high draws twice and ultra four times per presented frame. High and ultra reuse the same render targets.

## Revised membrane candidate

The independent four-tier physical run on `9469c5d541de7ce4381c76aed4270a8991e29a8f` completed all frames at the same viewport, sampled buffers and software renderer as the first test. The requested candidate differs in two important ways: the 55 artery and six vein primitives are isolatable but now hidden, leaving one fused visible surface; and the active material loads two RGBA8 fields with mip chains. The new source and GLB hashes, per-layer counts, field hashes, exact surface allocations, per-tier startup/warm counts and suggested budgets are in `receipt-9469c5d.json`. These numbers describe this candidate, not an accepted visual result.

| Visitor | Scene calls / triangles per frame | Post calls / triangles | Whole warm calls / triangles | Whole first-frame calls / triangles | Explicit image bytes at peak | Suggested all-frame calls / triangles / decimal MB |
|---|---:|---:|---:|---:|---:|---:|
| Low | 1 / 81,904 | 2 / 4 | 3 / 81,908 | 45 / 82,412 | 22,529,632 | 60 / 110,000 / 104 |
| Balanced | 1 / 81,904 | 2 / 4 | 3 / 81,908 | 45 / 82,412 | 25,036,568 | 60 / 110,000 / 200 |
| High | 2 / 163,808 | 3 / 6 | 5 / 163,814 | 47 / 164,318 | 28,542,562 | 60 / 210,000 / 332 |
| Ultra | 4 / 327,616 | 5 / 10 | 9 / 327,626 | 51 / 328,130 | 28,542,562 | 64 / 420,000 / 332 |

Why the original receipt is preserved with `passing:false`: the first independent preflight had counted vein and artery geometry as visible, so it rejected the new 81,904 count only after all four production tiers had successfully been captured. A source-hash-locked offline checker independently reread the Git GLB primitive indices and visibility policy. Every warm GL scene submission matched, not just the UI label. It also checked the decoded field dimensions and observed allocations: the 1024-square membrane takes 5,592,404 bytes; the 1536 × 768 vascular map takes 6,291,448 bytes. Both retain 11 native levels including their base.

The old JavaScript hook counted one nonexistent extra 1 × 1 RGBA8 image (4 bytes) on the non-power-of-two field. Three supplied `1 + Math.log2(1536)`, or 11.584962500721156, to `texStorage2D`; WebGL converts the level count to an integer, but the hook had iterated the unconverted JS argument. On the same Chromium pin the independent witness verified 11 via `getTexParameter(TEXTURE_2D, TEXTURE_IMMUTABLE_LEVELS)` with error 0 in a blank no-draw context. No second production render was necessary. The committed summary explicitly retains the raw counter and four-byte correction on each row. This issue does not change any original `5392a02` measurement.

To revalidate an original raw receipt offline: `node src/scenes/visitor-budget/reconcile.mjs /path/to/untouched-raw.json /tmp/validated.json`. The two paths must differ. The exact product commit must be in the local Git object database, not necessarily checked out. This command does not start Chromium. New online measurements use the corrected GLsizei handling and an independent geometry preflight for both known scene implementations; unknown implementations fail before a misleading result can be issued.

## Measured workload

The isolated witness ran an unmodified production build of `5392a0205c37d42106b9c92e7516ea277bafb459` through the physical `/probe/` page. No browser errors, unsupported storage/draw paths or external requests were recorded. The pinned Chromium 156.0.8078.48 used ANGLE/Vulkan SwiftShader software, not a graphics card. The CSS viewport was 832 × 840 at DPR 2, and the page's actual stage measured 411.046875 × 256.890625 CSS pixels. Each tier created a fresh context and completed one setup frame then 90 warm frames, checked by one blocking pixel read per presented frame. No picture or recording was made. Machine-readable result, source pins and witness receipt digest: `receipt.json`.

| Visitor | Samples | Actual buffer | Warm scene calls / triangles | Warm accumulation + present calls / triangles | Whole warm calls / triangles | Whole first-frame calls / triangles |
|---|---:|---|---:|---:|---:|---:|
| Low | 1 | 411 × 256 | 62 / 113,614 | 2 / 4 | 64 / 113,618 | 106 / 114,122 |
| Balanced | 1 | 616 × 385 | 62 / 113,614 | 2 / 4 | 64 / 113,618 | 106 / 114,122 |
| High | 2 | 822 × 513 | 124 / 227,228 | 3 / 6 | 127 / 227,234 | 169 / 227,738 |
| Ultra | 4 | 822 × 513 | 248 / 454,456 | 5 / 10 | 253 / 454,466 | 295 / 454,970 |

Counts are real WebGL draw submissions, not estimated from scene nodes and not the number of unoccluded triangles after rasterization. Sixty-two visible indexed primitives were independently counted in the GLB; four hidden chamber surfaces account for another 6,948 triangles stored but not drawn. Every measured warm frame matched the independent total and exactly one two-triangle accumulation quad per sample plus one presentation quad per displayed frame. One-time environment setup on frame zero added 42 calls and 504 triangles at each tier.

## Measured image storage

These are high-water live allocation payloads in **bytes** from GL storage calls, including both half-float render targets, their separate depth renderbuffer, the sampled 3D tissue volume, environment processing and all requested mips/faces. All image resources coexisted at the reported peak. Image counts alone cannot determine this measurement.

| Visitor | Texture images at peak | Depth renderbuffer | Combined explicit peak | Default framebuffer nominal payload, separate |
|---|---:|---:|---:|---:|
| Low | 10,330,132 | 315,648 | 10,645,780 | 736,512 |
| Balanced | 12,441,236 | 711,480 | 13,152,716 | 1,660,120 |
| High | 15,393,652 | 1,265,058 | 16,658,710 | 2,951,802 |
| Ultra | 15,393,652 | 1,265,058 | 16,658,710 | 2,951,802 |

The fixed payload was 8,646,676 bytes: two 256-square RGBA16F cube surfaces, one with nine mip levels and the other with six, summed across six faces (4,194,288 and 4,193,280 bytes); the RGBA16F 192 × 96 input environment (147,456); the R8 48 × 48 × 48 volume (110,592); RG16F lookup image (1,024); and renderer fallback images (36, including its 2D array). Low-level accounting keys images by texture, cube face and mip. Depth halves down a 3D mip chain; array layer count does not shrink. Re-uploading a subimage does not allocate another texture. All fixed sizes were observed, not reverse-engineered from object count.

For these four buffers, the allocation equation is fixed bytes + 16 × pixels for two RGBA16F color targets + 3 × pixels for the declared D24 renderbuffer. The default framebuffer was requested implicitly, not by a WebGL storage call. Its queried channels were RGBA8 and D24, stencil 0, no MSAA: 7 logical bytes per pixel assuming one backing surface. Padding, physical residency, browser compositor/swapchain surfaces, alignment, delayed driver frees, shaders/programs, geometry buffers, CPU copies and driver metadata are not observable as texture bytes. This is not a GPU VRAM or total-process memory measurement.

## Recommended policy, not measurement

For interactive steady-state budgets, allow 25% above the warm maxima, round calls up to a multiple of 4 and triangles up to a multiple of 10,000, and document frame zero separately. For a ceiling that must hold from the first draw, include the one-time setup before applying that margin. The triangle ceilings are the same either way; the call ceilings differ.

| Visitor | Warm call ceiling | All-frame call ceiling | Triangle ceiling | Projected image-budget ceiling (decimal MB) |
|---|---:|---:|---:|---:|
| Low | 80 | 136 | 150,000 | 88 |
| Balanced | 80 | 136 | 150,000 | 184 |
| High | 160 | 212 | 290,000 | 316 |
| Ultra | 320 | 372 | 570,000 | 316 |

For the resource ceiling, provision the configured wide 1920 × 1080 CSS field at each tier's DPR cap; this projects beyond the measured small probe stage. Per output pixel reserve two RGBA16F render targets (16 bytes), a conservatively padded D24 renderbuffer (4), and one presented RGBA8 plus padded D24 surface (8). Add the measured fixed payload, add 30% headroom, then round up to a multiple of 4 decimal MB. This is a recommendation for explicit image storage and a presentation reserve, not a claim about a browser's private allocations or guaranteed speed. Repeat when the heart or pass chain changes; a wider desktop or new MSAA/texture format needs a new bound.

## Reproduce privately

From the measured checkout, build with its existing pinned dependencies (`npm ci && npm run build` where needed). Overlay only this measurement folder. Run `node src/scenes/visitor-budget/ledger-selftest.mjs`, then `CARDIAC_SUBJECT=5392a0205c37d42106b9c92e7516ea277bafb459 node src/scenes/visitor-budget/run.mjs /tmp/cardiac-visitor-budget.json`. The latter starts a loopback-only static server and installed headless Chromium; `CARDIAC_CHROME` optionally selects the equivalent installed executable. Never run two renderers at once on the same measuring host.

The runner uses only Node standard modules and the project's pinned free Apache-2.0 `playwright-core`. It injects `telemetry.mjs` before application JavaScript and does not import it into the viewer. Unsupported compressed formats or extension draw paths invalidate the run instead of generating zero-byte estimates. The private raw receipt retains per-FBO warm signatures and resource/mip details. The committed summary omits machine identifiers. The issued cloud code validates the protocol; it cannot tell us whether the MacBook meets the frame-rate floor.
