# Phase 1 / private encoded-picture receipt

MEASURED in a separate Cloud sandbox, December 2, 2026. One low-resolution H.264 encode, using the existing planning pictures. No public media, originals copied into Git, soundtrack, prompt sequence, new image generation, screen recording or final render.

|Check|Result|
|---|---|
|MP4|Cardiac Platform - Silent default-grid rough cut - 960x540.mp4|
|Output|960 × 540; 2,700 decoded frames; 30/1 fps; 90.000 s|
|Streams|1 H.264 video; 0 audio|
|Bytes / SHA-256|2,186,889 / `af809a461aca41147f3aa329cfc98b2ea299bc70f11988f761ee017174d8f2d2`|
|Approved inputs|Both source files matched the approved manifest and the config hashes before reading their pixels|
|Timing|13 ordered shot rows; all adjacent and on beat boundaries. The landing is on frame 839 (one frame before the downbeat); the stop is on frame 2100|
|Readable case holds|F-06 assembled twin: 90 frames; F-07 K1: 180; F-09 loop: 240; F-10 stopped trace: 45 before the split; F-11 distances: 135; F-12 receipt: 60. All meet the configured 36-frame minimum|
|Encoded-frame inspection|18 distinct frames decoded for two private proof sheets: opening tissue and grid label, visible movement, lift/landing, before/stopped trace, six moments, draft stamps, Demo data chip, unlettered heart alone at the end|

STATED: Draft illustrations indicate the intended interaction; they are not live views or clinical results. UNKNOWN: real track accents, final scene appearance, final camera displacement and final case readability. No claim of musical sync or approval.

## Reproduce privately

Use the repo root. Python 3.14.8 (PSF), Pillow 13.0.0 (MIT-CMU), the installed FFmpeg/ffprobe 8.0.1 with libx264 (local executable under GPL v2 or later), and the installed Lato Regular/Bold font (SIL OFL 1.1) are free to use here; nothing is vendored or downloaded by the generator. No package install, account, model request, audio processing or external service is needed. The deterministic frame inputs are the config, explicitly named project boards and integer frame index. Different versions of a codec or font may produce different bytes.

```sh
# If working in a non-cone sparse checkout with config, cut, src/film and approved present:
python src/film/grid.py --draft-patterns | git sparse-checkout add --stdin
(cd references/approved && sha256sum -c MANIFEST.sha256)
python src/film/grid.py | cmp - cut/DEFAULT-GRID.json

# Output must be a NEW or EMPTY private directory outside the repository.
private_dir="$(mktemp -d)"
PYTHONDONTWRITEBYTECODE=1 python src/film/render.py "$private_dir"
PYTHONDONTWRITEBYTECODE=1 python src/film/proof.py "$private_dir"
```

`cut/DEFAULT-GRID.json` is provisional, not the track map or a music cut list. The checker reads the encoded bitstream; it does not re-render the frames. Keep the MP4, individual pictures and proof sheets out of public Git, public pages and URLs. Until the track arrives, this is a timing study only.
