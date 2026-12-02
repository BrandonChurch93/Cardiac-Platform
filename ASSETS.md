# Cardiac Platform — assets and tools

This is an invented design showcase. It does not import clinical scans, patient records or real-world treatment data. Phase 0 uses no paid calls, new accounts, generated motion or ElevenLabs; a package being installed is not evidence that a feature has shipped.

## What actually draws the calibration fixture

All meshes, the environment, materials and calibration artwork are original procedural work in `src/scenes/proof/`. Calibration lettering is the project-drawn **Cardiac Platform proof drafting alphabet**; the studio's HTML shell uses the visitor's installed system sans-serif (no font file redistributed). The approved R4-F and K1 are untouched review references, not textures or backdrops. Material grain and geometry were generated from arithmetic, not sampled from those images.

## Licence ledger

Versions and declarations were measured in the pinned npm packages; licence text was read from the installed package before the Phase 0 gate. No packages, Node runtime or browser binary are vendored into the source repo. Preserve each notice when redistributing its compiled code, include browser dependencies' required notices in the eventual static output and credits, and keep build-only software out of that output.

| Tool | Version | Terms and use |
|---|---|---|
| three.js | 0.187.0 | [MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE); free browser rendering, retain copyright and permission notice. |
| React and React DOM | 19.3.1 | [MIT](https://github.com/facebook/react/blob/main/LICENSE); free for the planned DOM interface. |
| GSAP | 3.15.1 | [GSAP Standard “No Charge” License](https://gsap.com/standard-license/), not MIT. Webflow permits website/app animation including commercial usage at no charge; not for a competing visual animation builder; do not strip proprietary notices. This showcase is not an animation-authoring tool. |
| troika-three-text | 0.54.0 | [MIT](https://github.com/protectwise/troika/blob/main/packages/troika-three-text/LICENSE); keep notice. No runtime fonts or Unicode tables may be fetched from a CDN. |
| Vite / Vitest | 8.3.8 / 4.1.12 | [Vite licence](https://github.com/vitejs/vite/blob/main/LICENSE.md) and [Vitest licence](https://github.com/vitest-dev/vitest/blob/main/LICENSE.md), MIT with bundled-component notices; build and tests only. |
| TypeScript | 7.0.2 | [Apache 2.0](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt); development only. |
| sharp | 0.35.6 | [Apache 2.0](https://github.com/lovell/sharp/blob/main/LICENSE); build/inspection only. Native components retain their own licences. |
| axe-core | 4.14.1 | [MPL 2.0](https://github.com/dequelabs/axe-core/blob/develop/LICENSE); unmodified, QA only. |
| Playwright Core | 1.59.1 | [Apache 2.0](https://github.com/microsoft/playwright/blob/main/LICENSE); drives the workspace browser for captures, not shipped in the app. |
| Node / Chromium / FFmpeg / ImageMagick | workspace versions | Already available, no new account or paid use. [Node licences](https://github.com/nodejs/node/blob/main/LICENSE), [Chromium notices](https://chromium.googlesource.com/chromium/src/+/main/LICENSE), [FFmpeg legal](https://ffmpeg.org/legal.html), [ImageMagick licence](https://imagemagick.org/script/license.php). The installed FFmpeg build enables GPL components; only its media output, not FFmpeg itself, is delivered. |

## Anatomical geometry in the first heart study

The Phase 1 build incorporates the official BodyParts3D polygons under CC BY 4.0: BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. The study retains the four indexed chamber cavities and coronary paths, adapts the vessels, and reconstructs and textures a closed exterior rather than treating an incomplete atlas group as a complete external heart. It contains no CT, MRI or patient data files. See the [official source archive](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_BP3D_4.0_obj_99.zip), [licence correction](https://dbarchive.biosciencedbc.jp/update_histories/180) and [CC BY 4.0 terms](https://creativecommons.org/licenses/by/4.0/). The per-member hashes, modifications and generator are in `src/world/heart/atlas-members.json` and `src/world/heart/RECIPE.md`. The atlas provider does not endorse this showcase.

## Cleared source and font record

- BodyParts3D 4.0, polygon elements from the [official LSDB download](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html). The [licensor's current terms](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) and [correction for old headers](https://dbarchive.biosciencedbc.jp/update_histories/180) govern files from that service. “BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International”. Include the source, the [CC BY 4.0 licence](https://creativecommons.org/licenses/by/4.0/), credit and actual modifications in the shipped credits. Only polygon meshes are eligible; no source MRI or clinical data. Add member hashes and a recipe when geometry is actually imported.
- Inter Variable 4.1 upright: [pinned upstream WOFF2](https://raw.githubusercontent.com/rsms/inter/e3a3d4c57d5ecc01453a575621882a384c1995a3/docs/font-files/InterVariable.woff2), expected SHA-256 `693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3`; unmodified, bundle [its original SIL Open Font License](https://raw.githubusercontent.com/rsms/inter/e3a3d4c57d5ecc01453a575621882a384c1995a3/LICENSE.txt) before first use.
- For the isolated tilted-glass study the builder derived a renamed static font, `GlassLab-Medium.ttf`, from this pinned Inter source. It removes overlapping outlines that produced holes in the 3D painter. Font/OFL notices and the offline recipe live in `src/scenes/readability/`; this does not assert universal readability of the product UI.
- The atlas generator also uses the existing MIT-licensed meshoptimizer 1.1.1 offline for simplification (© 2016–2026 Arseny Kapoulkine). It is not a new paid dependency or a runtime service; `src/world/heart/RECIPE.md` identifies the package, whose original notice remains with the offline tool.
- For the next tissue-field revision the engineer cleared the existing three.js bundled fflate 0.8.3 decoder: MIT, © 2026 Arjun Barrett. Only the existing local decoder is authorized for this material. Preserve its bundled grant in the owned recipe and in any redistributed build that uses it; no installation, purchase or service.

## Not cleared to use as product pixels

Private feasibility candidate only; **not used in the product or cleared as its appearance**: Grab3D “Human Heart”. The [file-specific dedication](https://grab3d.com/dl/human-heart/LICENSE.txt) explicitly includes the model, images and textures, under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/legalcode). The [specific manifest](https://grab3d.com/dl/human-heart/manifest.json) describes a 4096-pixel material set and identifies the existing asset as AI-assisted and finished in Blender. The publisher describes the [anatomy source workflow](https://grab3d.com/how-we-make-models/) as purpose-generated reference imagery rather than donor or patient photographs. These are provenance/terms, not proof of quality or accurate anatomy. Any inspection takes place privately off-product, with source checksums recorded before sampling; do not copy this mesh to the app, use its images as a hero backdrop, mix it with protected reference pixels, publish a vendor sample or infer permission to advance a gate.

The drawing logs identify GPT Image 2.6 Sunburst for the approved keys. The [Perplexity image help](https://www.perplexity.ai/help-center/en/articles/10354781-generating-images-with-perplexity) distinguishes personal from qualifying enterprise commercial use; the name of the model alone does not establish a grant for this generation. The original generating plan and permitted use for external redistribution are UNKNOWN. No approved target is projected onto geometry, used for a shipped background or sent to a new generation model. Other vendors' drafts are not production samples. No image-to-3D, image-generation, video-generation or sound-generation model has been invoked in Phase 0.
