# Native phone clearance on 169e76d: layout passes; focus return fails intermittently

The labelled alternatives dialog resolves the clipped controls and both guide helper lines are complete. A real state-changing Keep action can nevertheless leave keyboard focus on BODY after the next synthetic slice is ready. This was reproduced independently without throttling, clock manipulation or product edits. Do not infer unconditional success from a later positive schedule.

Frozen SHA `169e76d43c35dfa28744f7bcd7f709919f6dbf86`; independently built static bundle `2b9be4d91f8cefd9232fc94a90e071b8cb5b9f38f134ed0d390c1eea74f92542`. Git root `6cd10da727c63efa0096280c4d29dd57147f5288`; app `1ccbf49cb89aa71600165f769ddf215f7228690b`; UI `f3e4967a1066a926611ab63d6f9c6c0e72981d96`; world `719d4e8e6811aa0a01a31d5f67e04c993f1d21b5`. Both approved masters passed their checksum guards; all independent runs used one renderer at a time on this bundle.

| State, 20px top / 34px bottom safe insets | 390 × 844 | 375 × 667 |
|---|---|---|
| Ordinary touch-reached B/142 state | Review and Keep/hold at y460.469–504.469, scroll 794 in the complete positive run | Both y292.203–336.203, scroll 895 |
| Original 007 centered B/142 pose | Both y670.469–714.469 at unchanged scroll 584; safe bottom 810 | Both y581.203–625.203 at unchanged scroll 606; safe bottom 633 |
| Open native dialog | x19–371, y282.5–561.484 | x19–356, y194–472.984 |
| Natural fourth-point helper | At scroll 675, native ink 724/724 then 565/565 | At scroll 769, 726/726 then 568/568 |

The primary and labelled opener are at least 44px each way and each passed all nine hit locations. The dialog is native and modal; Close, Keep and Hold were all safe, at least 44px each way, enabled and hit-testable in both touch and keyboard opens. Native button ink samples: 180, 725, 469. Keyboard focus opened on Close, Tab visited Keep then Hold; Escape and touch Close returned focus to the opener and left the exact B slice raster, scroll, selected flag and A-held history unchanged. The atlas DOM canvas remained the same. After real actions, B retained reconstructed → proposed while A remained held and C corrected. TW-3 and TW-4 header A/B/A′ controls showed zero changed and repeat pixels at both sizes.

Both chart lines were fully visible and every sampled glyph repeated in the returned control. Each phone also accepted 12/13/14/15 at the four original fields without scrolling, and real Add, Remove and Test actions after ordinary touch scrolling.

## Why the candidate remains red

The initial strict run stopped on the 390 post-Keep focus assertion; the 375 case completed. That initial failure did not establish the duration. A separate repeat passed both sizes, including Hold A and Keep B returning focus after the next slice became ready. In the decisive 390 trace, Keep B really updated the recorded contour and advanced to painted slice 177. At five samples from native performance timestamps 16126.3ms through 17227.7ms, the trigger was enabled and focus was BODY: **1,101.4ms without intervening input**. This was not a transient sample while the next section was disabled. In that same browser, four additional real touch and four keyboard Keep selections returned focus, illustrating the intermittent schedule. The decision history and original atlas remained intact. The unsuccessful focus schedule remains independent evidence even though another schedule passed.

| Original report | SHA-256 |
|---|---|
| First strict (390 assertion; 375 completed) | `e1e4267e93e9f1008ccb2957642e60f7336ba58bdd95ef662e8a35838013e7ee` |
| Separate bounded positive schedule, both phones | `6e5773dc2aa70a99c35d89414c5c314ce6cb06fc62fd40aebae49de1b7921100` |
| Chart pair | `57b154e02d41330291ff123dee81e0b3fa96dde5c4d7c9c386b33d67ce2d7bf3` |
| Independent 390 persistent red plus eight positive choices | `f5f225b2e1a6d66b0b2e1564c4b852d5368b168bde07c7e44edbc051ac386b9a` |

Raw screenshot hashes, original PNGs, focus samples and modal/canvas state are archived privately. No broad layout sweep, focused fold, full-duration guide, merge or release signature on this pin.
