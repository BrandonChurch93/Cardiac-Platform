# Findings workspace: visible controls before the Wave connection

The eight-case gallery is not the test here. This is a private visit to the accepted Findings workspace on `3a82540702d48a56da9f19ab3f376d6b2c341589`, integrated at `8c275a78aea19f3564c9164ffd87abe1c7b372f5`. Both the capture machine and the lead verified the static tree `3c6e23c19fb2016ef661e83d795d541688b228c4f0c13013d8465e32b25956f5` and the protected masters. No new anatomy, public preview or product change was made for this measurement.

## What the visitor saw

On `/app/case/c-0417/findings/rhythm/wave/`, the visitor used the actual controls at 166 and 581 ms, with Wave both enabled and disabled. A fixed anatomical frame and unchanged camera prevented the ordinary beat or a camera turn from passing as a data change. The full factorial comparison was repeated at anatomical frames 0 and 19. Scar, Channels, Vessels and Fat stayed on during this matrix.

| Native viewport | Stage area compared, half-open coordinates | Changing only Wave or the playhead | Changing only the anatomical frame |
|---|---|---:|---:|
| 1920 × 1080 desktop | x456–1376, y158–846; 632,960 pixels | 0 changed pixels in every within-frame comparison | 39,878 changed pixels |
| 390 × 844 phone emulation | x20–370, y265–524; 90,650 pixels | 0 changed pixels in every within-frame comparison | 6,409 changed pixels |

The schematic time control itself was not frozen: its separately photographed area changed by 4,708 desktop pixels and 1,483 phone pixels between the two times. On the ordinary freely beating page the exterior kept beating after the schematic trace was paused; that is not a failure by itself. The evidence for missing Wave feedback is the controlled stage comparison and the lack of a production receiver for the existing control events. It is not a statement about clinical propagation, a physical phone, or every possible camera position.

On FI-9 the existing closed exterior really turned. A held 45 px drag produced the same native image as four Right-arrow turns on both sizes; Home restored the starting orientation. No independent slice, peel or zoom was demonstrated. On FI-10 the tested pair of tissue clicks produced no new point or measurement. These are separate floor items, not permission to build an exposed heart.

## Reproduce the baseline without a new render

The private native archive is 37,732,448 bytes, SHA-256 `77d3ce1db2300d84ba6e5cc1d2ad54ae3466719dc35cc539f087240178b5dcac`. Extract it into an empty directory, validate `SHA256SUMS`, then run `SHARP_PATH=/absolute/path/to/installed/sharp node verify.cjs` from that directory. The lead replay checked 137 original viewport PNGs, 107 recorded pair comparisons and seven independent equality checks. Its output matched the archive's decoded verification byte-for-byte, SHA-256 `e7efed24f9eb715bfb62d7c95dfbb9d11828be1a5a9e1d13c02eaf88cffc0179`.

The lead separately cropped and compared all sixteen `wide-wavegrid` and `phone-wavegrid` originals from decoded RGB using the rectangles above, with no scaling or approximate registration. All four combinations in each fixed frame match; the cross-frame positive controls differ by the exact counts in the table. The private evidence lives under `out/work/phase-2-evidence/workspace-controls-8c275a7/`. No prior green route sweep proves that these controls change the heart.
