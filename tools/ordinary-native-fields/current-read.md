# CPU replay of a selected stand-in close-up

## Reopen the delivered Status 104 originals

The [private originals ZIP](https://www.perplexity.ai/computer/a/93b5e9e8-c8f5-4199-b021-cff7407bb2e4) has three complete archives rather than the messaging service's smaller transport parts. The [lead's recorded observations and transport index](../../kit/evidence/ordinary-native-fields/2026-12-03-2030-selected-visual-reads.json) bind each original, sheet, archive and physical width. Use the sheet from inside the ZIP for its original file digest; a separately displayed image can have different file metadata even when its pixels are identical. These are three measured misses, not an assertion about every possible field or a new acceptance criterion.

From the repository root, set `ZIP` to the downloaded archive and `SELECTED_DIST` to the exact 87-file distribution `6422a5a9…`. This offline route only reads bytes:

```sh
idx=kit/evidence/ordinary-native-fields/2026-12-03-2030-selected-visual-reads.json
test "$(sha256sum "$ZIP" | cut -d' ' -f1)" = "$(jq -r .packageSha256 "$idx")" || exit 1
d=$(mktemp -d)
unzip -q "$ZIP" -d "$d" || exit 1
for w in 96 128 176; do
  jq --arg w "$w" '.transportByWidth[$w]' "$idx" > "$d/transport.json"
  jq --argjson w "$w" '.readings[] | select(.fieldWidthMm==$w)' "$idx" > "$d/read.json"
  rc=0
  python3 -B tools/ordinary-native-fields/current-read.py "$PWD" "$SELECTED_DIST" "$d" \
    "$(jq -r '.archive[2]' "$d/transport.json")" --read "$d/read.json" > "$d/$w-result.json" || rc=$?
  test "$rc" = 1 && jq -e --argjson w "$w" '.actualManualFrames==1 and
    .decision.fieldWidthMm==$w and .decision.reason=="actual visual result: fail"' "$d/$w-result.json" || exit 1
done
```

## Checking another original acquisition

This companion reads the actual Meridian transport in memory, without extracting or running any archive program. It does not choose a width, set a verdict, change a product file, select a gate receipt, or touch an installed distribution. It deliberately does not replace the ordinary historical-miss branch in `guardNativeCloseUp`.

From the candidate checkout, use the existing Python 3 + Pillow environment:

```sh
python3 -B tools/ordinary-native-fields/current-read.py \
  "$FULL_PRODUCT_REPO" "$SELECTED_DIST" "$PRIVATE_TRANSPORT_DIR" "$COLLECTED_ARCHIVE_SHA"
```

The private directory contains the attachment's `transport.json`, named native TGZ (or its numbered parts) and separate registered 1:1 PNG sheet. The expected full-archive digest comes from the original collection. The reader opens the producer as data, not code. It cross-checks the actual selected source/config/GLB, all recorded source inputs, local dist inventory, requested resources, deferred zero-draw state, single manual F18 exposure, selected final schedule and actual ordinary-shell submissions. It recomputes each 448-pixel window from the four registered physical sites and the returned camera; the tested width is data, never an accepted literal. It compares all four native tiles and sheet regions at original scale. Schedule times and jitter are deterministic plan values, not measured GPU timestamps.

The machine's `UNJUDGED` is never a visual pass. Supply `--read <private-reading.json>` only to replay an actual visual inspection: normalize its native PNG and sheet digests (`pngSha256`, `sheetSha256`), observed `fieldWidthMm`, `native1to1`, `visualResult` (pass/fail/inconclusive), and whether `blur`, `visibleRepeat`, or `pixelSteps` were visible. Unknown observations may be null for a miss/inconclusive read; a pass requires all three explicitly false. This is a serialization of the existing reading, not a second witness, a signature, or a request for a new suite. For an original note in another format, pass the normalized fields to `replay`; don't infer a missing finding from the image hash or the word “pass.”

A valid new acquisition may produce pixels identical to a historical miss. It still counts as a fresh acquisition if the actual subject, source, events, draws and originals check out. It does not convert known failed pixels into a positive. A historical archive alone, a private alternate heart, a preview, a booked but unshot width, or a summary without originals cannot supply a current result.

HOLD exits 1; success is limited to this one row. An observed visual pass also requires a matching non-null configured field for row eligibility. On this selected build the field is null: even a clean new visual reading cannot change that value or pass the gate. If the lead later configures the observed field through a product revision, the resulting config/dist is a different subject. Do not remove the pins or pretend that other rows have transferred; a future selector must explicitly reconcile the configured subject, the linked original positive observation and its unchanged capture inputs. Existing positive dispatch also checks the configured field and native sidecar; do not label a stock machine sidecar unmodified if an adapter normalized it. No present visual verdict, configured width or later exposure is recorded here.

Run `python3 -B tools/ordinary-native-fields/test_current_read.py` for fixture-only checks. To enable the original-file tests, set `CARDIAC_PRODUCT_REPO`, `CARDIAC_NATIVE_DIST`, `CARDIAC_NATIVE_TRANSPORT` and `CARDIAC_NATIVE_ARCHIVE_SHA` to the same four inputs above. `CARDIAC_OLD_NATIVE_ORIGINALS` optionally points to an earlier ordinary bracket directory containing its machine JSON, native PNG, tiles and sheet. No synthetic image or test verdict is evidence.
