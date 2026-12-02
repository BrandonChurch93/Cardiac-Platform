# Phase 1 screen-floor measurement

MEASURED on the independent cloud sandbox on 2026-12-02, 08:06:09–08:07:35 America/Boise. The integrated product revision was `080b83cc8736bd0a6a7549776cc434584c0200cb`; the checker revision was `e55a92f044f96ddb0597fddfc34fb6f8a00f9e88`. The two approved references passed their supplied SHA-256 manifest. No reference was shared.

| Viewport | Screen types | Site sections | Stills | Flagged |
|---|---:|---:|---:|---:|
| Wide, 1920 × 1080 | 38 | 8 | 46 | 0 |
| Medium, 1280 × 800 | 38 | 8 | 46 | 0 |
| Tablet, 834 × 1194 | 38 | 8 | 46 | 0 |
| Phone, 390 × 844 | 38 | 8 | 46 | 0 |

184 native compositor PNGs, all distinct. A single Chromium 156.0.8078.48 process used ANGLE SwiftShader; each viewport had its own persistent page and atlas canvas. The checker followed real site and screen-index controls, not synthetic DOM screens. Every capture reported `phase-1-atlas-heart`, 115,478 triangles, and computed frame 19. The weakest visible canvas crop contained 272 tissue-colored samples out of 4,096. All demo chip hit boxes were visible, unobstructed at center, and 44 CSS pixels high. Actual titles, screen/section codes, and named heart states agreed with config. No visible text collision or horizontal document overflow was detected. No page, console, HTTP or off-origin request errors were recorded. All 39 physical path entries (the root containing eight fragments plus 38 canonical screens) served their entry dependencies without a rewrite.

Private handoff: the full machine JSON and 16 labeled contact sheets were delivered to the lead; disposable copies of the site hero and wave screen at wide and phone size were delivered separately. Native captures are in the ignored private output directory. No media or address is published.

- Static build manifest fingerprint: `9f26ae3523f1e81102fc7f85bd7fe9c4aa1114d7b8ec50b727fb5c7611b2a462`
- Detailed private audit JSON SHA-256: `cc3c43f1e1cd2808eb70975c825e7f9429295e854a53ddf8c018573856d8ebea`
- Private contact sheet ZIP SHA-256: `e148c9bbafecf43b869fe9bb1cc8f013a6d8dece852491da53c5a340af5631bc`
- Reproduce locally from the repo root: `npm ci && npm run build && node src/scenes/route-audit/screens.mjs`.

Scope: machine screen-flow and visible layout floor on the named representative routes. This is not a quality score, medical validation, test of every clinical control or proof of unique state-specific anatomy. The initial capture sweep exposed an audit false positive on the embedded favicon; the result above is a complete fresh run after the checker fix.
