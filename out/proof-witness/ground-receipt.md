# Phase 0 sandbox witness

2026-12-02 UTC. Diagnostic only: this is not project imagery, a Phase 1 review, or evidence of cross-machine rendering.

- MEASURED: independent agent workspace cloned main at `ef43fa596f99c30b0cba1a9788c480e79ea99803` using shallow, blob-filtered sparse checkout. Both approved PNG hashes pass the supplied SHA-256 manifest. Drafts omitted.
- MEASURED: Ubuntu 26.04.1 LTS, Linux x86_64; bundled Chromium 156.0.8078.48; cached Playwright Chrome for Testing 159.0.8154.6; ffmpeg 8.0.1-3ubuntu2. This only records the installed binaries, not their rendering ability.
- MEASURED: original locally drawn chart, 3840 × 2160 PNG, 70,685 bytes, SHA-256 `73f45d5d75dcb1ea43c63628e154f824cad48a1ebdfee23bf5aec5c679368d64`. A 512 × 288 variant was encoded for 1 second, 10 H.264 frames and no audio stream, 7,640 bytes, SHA-256 `0a264a92f4f2f6a4a5e9d83ed6e802829aa8fbf3c9f0551603df3f3866bfe2db`. The inter-agent attachment tool acknowledged delivery of both originals to the lead; this establishes a lower bound only, not a transfer ceiling.
- MEASURED: dimensions below are decoded directly from the inline image tool's returned PNG/JPEG headers. Original-file retention is distinct from inline display.

| Input pixels | Inline pixels | Encoding |
|---|---|---|
| 1430 × 804 | 1430 × 804 | PNG |
| 1431 × 804 | 1431 × 804 | JPEG |
| 1432 × 805; 1440 × 810; 1920 × 1080; 3840 × 2160; 4096 × 2304 | 1430 × 804 | JPEG |
| 804 × 1430 | 804 × 1430 | PNG |
| 805 × 1432 | 804 × 1430 | JPEG |
| 1072 × 1072 | 1072 × 1072 | PNG |
| 1073 × 1073 | 1072 × 1072 | JPEG |
| 1600 × 700 | 1568 × 686 | JPEG |

Use unscaled crops for fine detail. Human chat preview and model perception limits are UNKNOWN. No full render, generated artwork, audio, or paid service was used. No pixel-comparison result is claimed before the lead supplies a pinned capture revision.
