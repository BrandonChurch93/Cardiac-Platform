# Offline verification of the preserved 69b5a56 primary sweep

Run on the private capture host, after capture has finished. The verifier does not import the actor, visit the product, create a picture, or require Chromium. It needs Python 3 and the existing Pillow installation. Neither this command nor its tests are a replacement for the complete Phase 1 gate.

```sh
python3 tools/verify_phase1_primary.py /path/to/private-sweep --report /private/primary-replay.json
```

By default the evidence directory contains `sweep.mjs`, `schedule.json`, `DIST.sha256`, `manifest.ndjson`, `originals/`, `build/config/showcase.json` and `build/dist/`. With a partial original transport, `--config` and `--dist` may point to clean local copies; their bytes are checked, not trusted by directory name. Keep the report and originals private. To check immutability on a later replay, pass a separately retained original report's `evidenceDigest` via `--pin HEX`. A digest first calculated on untrusted input does not attest historical authenticity.

The verifier pins the distributed capture source, schedule, config, release manifest and complete release fingerprint. It derives 38 primary application routes and eight site sections from config, checks the actor’s prioritized capture ordinals and reports a 46-row matrix for each of wide (1920×1080), medium (1280×800), tablet (834×1194) and phone (390×844) in configured order. It does not claim that Meridian used the stock chronological order. Each primary must have a matching named original event, sidecar and non-redirected private PNG, the expected visit URL and observed DOM screen/active-section ID, correct viewport/DPR, clean pre-capture error arrays and a successful matching first document and served assets. Timing, encoded bytes, PNG chunks and CRC, native size and decoded visible RGB are checked. Copied encoded files and duplicated decoded images, even if re-encoded, invalidate both enrolled cells. A missing file, corrupt capture, unexpected primary, capture error, unfinished guard or incomplete set fails closed.

Nonblank is a specific image-content check: after alpha compositing onto black, at least one channel must span eight levels between its 0.5th and 99.5th percentiles. It rejects flat or effectively empty captures; it is not a native quality score, obstruction detector or proof of visible anatomy. Screen identity and console/page/HTTP/request errors come from the actor's capture-time observations, not OCR, not an independent browser re-visit, and not a claim about events after the screenshot. Supplemental and recovery pictures cannot replace primaries. Supplemental errors remain separately reported.

The stock `npm run screens` drives routes within a persistent visitor session, checks actual geometry/atlas contrast, records errors, and includes the FI-4 first-fold/touch check. The existing `tools/phase-one-check.mjs` screen aggregate also requires version-bound protected journeys/phone evidence. This adapter instead verifies the cold-entry coverage from Meridian’s actor; its largest possible success is `VERIFIED_NATIVE_PRIMARY_ONLY`, with `aggregate: HOLD`. It never converts the receipts into stock `audit.json`, fills in missing geometry or grants a gate pass.

To reproduce the fail-closed controls, use a small private slice with the three original pairs 002, 003 and 004 and the authentic manifest prefix. No original, substituted negative control or generated bitmap is committed:

```sh
PYTHONDONTWRITEBYTECODE=1 python3 tools/test_phase1_primary_replay.py /private/slice --config /source/config/showcase.json --dist /private/verified-dist
```

The controls operate on transient in-memory substitutions and keep the original files unchanged. They deliberately update both the per-picture metadata and manifest hash when imitating a lying receipt.
