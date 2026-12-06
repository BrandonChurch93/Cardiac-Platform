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

## Generated branching cast

`tools/opening-assets/artery.py` generates the opening scene's branching tree from a fixed seed. It is an invented illustrative form, derives from no source model or person and stands for no named vessel.

The tool sweeps tapered curves through three main limbs and successive forks. It rounds their junctions into one surface, cuts a real opening into the top rim and simplifies the resulting triangles. The local binary stores quantized positions, triangle indices, caliber and a station along each branch. The generator reads no reference image or anatomical asset.

Reproducibility record: Python 3.14.8, NumPy 2.5.5, SciPy 1.18.1, zlib 1.3.2, Node.js 20.20.2 and the project's pinned meshoptimizer 1.1.1. Geometry seed: 864219. Use the recorded versions and a single BLAS thread for a byte-for-byte comparison.

```sh
OPENBLAS_NUM_THREADS=1 python tools/opening-assets/artery.py --output /tmp/opening-cast-check.bin
cmp /tmp/opening-cast-check.bin src/site/opening-artery.bin
sha256sum -c tools/opening-assets/artery.sha256
```

`artery.test.ts` checks the checked-in hash, triangle budget and that all indexed vertices belong to one connected component.
