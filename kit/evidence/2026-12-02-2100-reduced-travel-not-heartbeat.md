# Reduced motion removes travel, not the heartbeat

December 2, 2026, 9:00 PM MT. Private Phase 2 work; no change to the ordinary product, the judged heart, or a Phase 1 gate. The [subject contract](../02-SUBJECT.md) and [configured interaction 43](../../config/showcase.json) agree: remove camera travel and automatic turning, but keep the heart beating and the wave running. A deliberate scrub or pause is a different control.

## What was rejected

The ordinary scheduler at `66ee60a` stopped advancing its beat when the operating system requested reduced motion. The first private prototype `44e78c9` extended the same mistake to the new tab setting. Its tests passed because they asserted a pause. Neither those green tests nor the prototype's private production build qualifies as a fix. It never replaced the ordinary deployment candidate.

On the private branch we replaced those assertions with the behavior the kit requires. Against the pause prototype, all three new scheduler cases failed; the Settings copy expectation failed as well. Private commit `eb32c2fe5a8684566133622c5c5843e10b17a916` then removed both the tab and system preferences from the ordinary beat's advancement condition. Background visibility, offscreen suspension, deliberate keyboard orbit and the fixed study frame remain independent. It does not force the wave transport to play; its own controls remain authoritative.

## What was measured

- The real `mountLiveHeart` scheduler ran against a recording drawing double, with no WebGL. Starting with both the tab and OS set to reduce and changing them independently produced the frame calls `[0,0,1,2,3,4]` without turning the camera. A deliberate right-arrow turn changed its azimuth by 0.09 radians and left the beat advancing. Hidden and offscreen stages did no frame work and resumed at the same phase. Fixed F19 stayed F19.
- The corrected three scheduler tests, five Settings/store/flight tests, two floor tests and three film timing tests all passed (13/13). The film test inspected 56,700 chronological exposure taps and checked reverse/shuffled seeks; it did not draw film pixels. Both TypeScript checks and the private 51-entry production build passed.
- Independent artifact fingerprints: corrected private distribution `d872104e175deec018df6e676ea36d273c2066e7939335f357e07126796a8991`; unchanged ordinary product `f6bdd7aaec473265e1e5080822cf360e52bfc20cd5e1d846ce554594878db3e8`. The private source and recovery bundle remain off the release branch.
- With the genuine B4 fixture and the unchanged ordinary distribution, the entire private `eb32c2f` suite passed 157/157 in 29 files, no skips. This count includes the original 149 and eight new cases; it does not claim that a private drawing is an ordinary workload.

## What is not established

This is scheduler and interface proof, not a measured real-heart frame, device workload or a pass on all 43 interactions. The current ordinary distribution still has the old behavior. At 9:04 PM, the separate screen owner returned `44d6aa7` with the configured 150 ms fade in place of five selected travel paths and an isolated no-WebGL browser check of actual UI and wave transport. The lead joined the private branches at `661672f`, replayed 15/15 focused cases, both TypeScript checks and the private build (`96efd93462270c1b9248afed9e1bf61a81b621b8c3a0f80b9bb48c25ca9db44b`). That is not visual proof of a running surface wave or a reason to promote the code. No deployment, new heart drawing, material generation, audio, timed sequence or reader release was used for this app work.

The full combined private suite then passed **159/159 across 30 files**, using the real private B4 inputs and independent unchanged ordinary distribution, not substituting the private candidate for that product. In the independent no-WebGL browser witness, the old OS-reduced visitor requested only frame 0 while the combined candidate advanced from 0 to 9. A deliberate manual turn reached 0.09 radians and Home returned to zero; Play/Pause/Home in the Findings UI stayed operative. These are native presentation-control inputs and scheduler arguments, not observed GPU output.
