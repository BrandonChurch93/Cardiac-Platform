# Updated Phase 1 screen-floor measurement

MEASURED on the independent Cloud sandbox on December 2, 2026, 08:09:17–08:10:45 America/Boise. Product revision `3e3ba702298010525553dad407c85830ef10765c` includes the revised atlas and final Phase 1 UI. Both approved master hashes verified before the build. Checker unchanged from `e55a92f044f96ddb0597fddfc34fb6f8a00f9e88` (file SHA-256 `b153d984f8a13391b2c4dd1c4c372cb38df1f1890fe787f2f89db7c8af60cf97`).

**184/184 passed; zero failed.** The 38 canonical screens and 8 site sections each produced 46 private native-resolution frames at 1920 × 1080, 1280 × 800, 834 × 1194 and 390 × 844. Every PNG's SHA-256 was separately rechecked against the saved audit; all 184 are distinct and all 184 changed from the earlier revision.

One Chromium 156.0.8078.48 process, ANGLE SwiftShader, one persistent live renderer per viewport. All frames reported the actual phase-1 atlas, 113,614 visible triangles, and frame 19. All titles, named states and unobstructed 44-CSS-pixel-high demo chips matched. No empty canvas crop, visible text-fragment overlap, horizontal document overflow, external request, page/console/HTTP error, or route failure was recorded. All 39 physical local entry paths and their entry dependencies resolved; the eight site fragments share one physical entry. The weakest canvas crop had 217 tissue-colored samples out of 4,096. This is a layout/route measurement, not an artistic verdict, clinical validation, or a full control-interaction test.

Without changing source, reproduce after `npm ci && npm run build` with `node src/scenes/route-audit/screens.mjs --out=out/work/p1-3e3ba70`. Detailed JSON, native PNGs, and 16 labeled contact sheets are private. Representative wide/phone frames, the detailed log and contact sheets went to the lead. The previous receipt is retained separately; neither images nor a public address were published.

- Static build manifest fingerprint: `84038f7b510e1d8738d500c8f6be71ae1ab98d4c08f84fe65883735bdc2498c2`
- Detailed JSON SHA-256: `25f1bda33207e2bcc48588067102bbefe80630e1d78f224331044a681695a04a`
- Contact sheets archive SHA-256: `2542e890bf1fb20ee07ccc6953fafcfee3f2c32eaa05a8b84000c68c88eebe05`
