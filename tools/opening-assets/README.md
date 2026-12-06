# Opening plate texture

`plates.py` cuts six synthetic coronal sections through the muscle and cavities in the checked-in cardiac atlas. It writes one grayscale 960 × 160 JPEG, not patient scans. See the “Derived opening-scene assets” section of [ASSETS.md](../../ASSETS.md) for attribution and licence.

The JPEG is reproducible bit for bit only with the recorded tool versions: **Python 3.14.8, NumPy 2.5.5 and OpenCV 5.1.0** (Python module `cv2`). Codec builds can differ even under the same package version; the SHA-256 in `plates.sha256` is the final check. No network connection or patient data is required.

From the repository root, regenerate to a scratch location and compare before replacing the product asset:

```sh
python tools/opening-assets/plates.py --output /tmp/opening-plates-check.jpg
cmp /tmp/opening-plates-check.jpg src/site/opening-plates.jpg
sha256sum -c tools/opening-assets/plates.sha256
```

Omitting `--output` writes `src/site/opening-plates.jpg`. The small Vitest check alongside this recipe independently checks the shipped bytes against the recorded hash.
