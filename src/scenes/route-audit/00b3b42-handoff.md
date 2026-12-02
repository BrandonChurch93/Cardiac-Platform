# Independent static-build demo handoff check

MEASURED December 2, 2026, 09:02:40–09:03:04 America/Boise. Product revision `00b3b42756d72c80556bb92968cc2bb2fa37803c`, including app work `f9163d0`. Both approved hashes verified. Chromium 156.0.8078.48 loaded the actual built static distribution through a loopback file server without dynamically generating route HTML or using the Vite dev server. Independent private browser contexts at 390 × 844 (touch enabled, emulated 34 px bottom inset) and 1920 × 1080 ran serially.

**Both walkthroughs passed.** Plan v1 and its recorded comparison persisted through PL-4 and native Back; Undo and Redo restored their respective versions. After choosing v2, unsigned HO-3 refused to export and offered review rather than a download. The fictional in-tab signature appeared on the v2 one-page plan and carried into export. Rejecting a wrong name and rejecting a wrong case ID were tested separately at both sizes. All four refusals produced zero download events, zero new browser files, no export receipt and no local receipt in the notifications feed.

With the correct identity each context downloaded exactly one file, on the first attempt. On both devices `priorbeat-c-0417-v2-demo-handoff.json` was 1,345 bytes, SHA-256 `412b2051b6ad8b72cae83d20a9b0125d2ea7fcb207e283f3588a1c1c57f91b76`. Both the parsed JSON and the exact bytes matched an independently assembled expectation from the approved demo configuration: schema, showcase disclaimer, fictional identity, facility and Room 2, v3 twin and recorded twin sign-off, v2 plan with two targets (28 mm / 8 points and 18 mm / 6 points; 46 mm / 14 points total), approach, recorded result, demo safety fields, local signature provenance and local-only transfer with no claimed send time.

The local notification linked back to the same receipt. A cold load of HO-3 reopened the recorded-signature starting preset without persisting the previous sitting's receipt or issuing a second download; cold notifications showed no new handoff. The original 149,500-triangle atlas canvas and document were unchanged throughout SPA navigation. No page, console, HTTP or off-origin request errors were observed. On the emulated phone the version selector, signature button, both identity fields and download button were at least 44 × 44 CSS px. This is not a physical keyboard, clinical workflow, hospital transmission or medical validation test.

The full-screen layout gate is distinct: **no 184-view sweep was run on this pin**. The earlier product pin's 184 result does not transfer across these app changes. The next integrated worker UI requires its own layout evidence.

The lead received private native views of the wide signed plan and phone receipt, plus a phone refusal and the detailed machine log. No media or raw download was committed or published. Reproduce from a built checkout using `node src/scenes/route-audit/handoff.mjs`; output stays under ignored `out/work/`.

- Machine log SHA-256: `2ce0ace34f427bce5b3483904535d2359146a345c162034624c461ba4deac820`
- Wide signed one-page plan: `3eafd7fc35eb4ea4edb4b90d4556105e793eb17d33ee9802c8329d950fe8a1f6`
- Phone confirmed local download: `d088fce77f67eebaa9771cde2020b8efd9daa17b35c4453f7a206f5b81b14dc2`
- Phone refusal: `b77780935a9a63c2dcc9562ba108ab764ef90d58bf6c4dc71ff46a47ab09770a`
