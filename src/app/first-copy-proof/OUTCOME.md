# First-copy native activation receipt

Frozen product: `87ae0ac3ce50e75eca877d72ab8233b4231ef5c2` on `agent/wall-point-first-copy`, directly from `ecb81c4f5d29b990511d409eb3e17b521eb1ab75`. Complete frozen dist fingerprint: `4b6387e141fbdd422a793ee9d799e6cd41f83535638068751f4e7460ebb4fa90`. This is a separate test-only evidence branch; no deployment, PR, merge, or image master is included.

## What actually went wrong

On both the prior inline editor (61943f6) and first focused workspace (ecb81c4), a single genuine Make click started on a button whose default type was submit but which had no form owner. During React's commit, that same physical DOM node became the associated `Add line to sketch` submitter of `wall-endpoints`. Chromium then ran default activation for the original click on the reassociated element. Four trusted invalid events followed, one per empty required input; there was no second user click or submit event. Start u received focus and a browser-generated bubble covered the helper. We reproduced this for touch and Enter at 375×667 and 390×844, DPR1 and 20/34px safe insets. Historical receipts are red-61943f6.json and red-ecb81c4.json.

The original independent 375 and 390 failure PNG SHA256s are `5fa45cc47bba687f0d83072594cd8c0261398d13db801d12306dbb7fc4f4449a` and `3f0aeebb1c81f9958b96dcb557cd42ac5a54e83f11546c75d4926c421cc2aa72`. They were kept, not overwritten, and mailed privately. Compared with the unaffected rendered helper in a valid-Add control at the same coordinates, 1003/1544 and 961/1508 foreground helper pixels differ in those exact two failed originals. The independent historical 10-second persistence is separate from the early historical traces here.

## Product change and observable behavior

Make and Continue are explicitly non-submitting buttons with their own React keys. Add is a separate keyed native submitter. The old Make target disconnects before browser default activation: it can no longer become Add. Keyboard-only copy creation explicitly continues at Start u; touch does not focus a numeric input or invent/select a vertex. There is no validation suppression, form novalidate, preventDefault/blur workaround, screenshot restaging, timeout or product timer for this transition.

The four new visits used the unmodified public PL-2 route and trusted touch/Enter. No action, focus change, blur or dismissal was inserted between Make and the untouched sample. Captures include the earliest post-click compositor frame delivered to the observer, immediate CDP screenshot, two animation frames, 300ms, 1.1s and at least 10s; we do not claim that Chromium delivered every physical display refresh to a screencast consumer.

| Phone/input | Untouched sample age | Native invalid / submit events on Make | Changed helper-ink pixels |
|---|---:|---|---:|
| 375 touch | 10.069s | 0 / 0 | 0 of 1544 |
| 375 Enter | 10.078s | 0 / 0 | 0 of 1544 |
| 390 touch | 10.163s | 0 / 0 | 0 of 1508 |
| 390 Enter | 10.196s | 0 / 0 | 0 of 1508 |

These zeros hold across all 44 sampled compositor and tap-return/settled frames in the 10-second replay. On 390 keyboard only, 79 non-text pixels on the first row of the helper paragraph's padding differ from the valid-Add reference; they lie in the first input's actual keyboard focus outline, not over helper ink. No other pixel in the tested helper rectangle differed. Positive control: an intentional empty Add still emitted four native invalid events, focused Start u, left the two lines unchanged, and visibly covered 971–995 helper ink pixels. The out-of-bounds Start u=80 also refused natively (“Value must be less than or equal to 79.”); after correcting it, the same native Add appended (11,7)→(18,12). Selecting that line's end and applying V=14 moved it to (18,14) without adding a fourth line.

## Other checks and limits

The ordinary two-phone 12-frame chart visit plus the point/historical guard visit passed. Scope: “Recorded lines and editable sketches use wall-chart coordinates. They are not drawn on the 3D heart.” Actual full Test this sketch → capsule occupies y583.5–627.5 on 375 and y760.5–804.5 on 390. All four 44px endpoint boxes share y348.34375 on 375 and y382.859375 on 390. All primary editing targets, help and the two real lines remain visible and hit-testable in those poses. Independent product-specific fit and worker record: [FIT-87](https://github.com/BrandonChurch93/Cardiac-Platform/blob/41d77aee5d4df14be797e0447e0b3d3705cd503e/src/scenes/manual-case-audit/chart-fit/FIT-87.md).

Against the prior accepted ecb81c4 post-action phone images, eight selected PNGs were byte-identical; each active/keyboard 375 frame differed at exactly two RGB pixel locations (x24,y592/613), and each corresponding 390 frame at one (x24,y769), maximum channel difference 45. The ordinary matched guide still has equal geometry, 56,583 changed pixels with maximum 2, not byte identity. The matched header and settled handoff frames were exact. HO-3's held/release paint outside the capsule changed at 0/221 or 0/220 tested pixels; all twelve selected native HO-3 PNGs (including keyboard and success) were byte-identical to their 6bb95bd repair controls. TW-4 retained complete contour, legend, help, accessible dialog description, safe actions and no modal/canvas overlap. At 375, matched-open differs by 3916 pixels wholly inside the inert Keep/hold alternatives trigger, not its help text/contour; at 390 the matched-open frame was exact. Ordinary visitor scroll positions are not registered pixel-equality controls.

Chart key is fully keyboard-readable in the selected recorded-v2 copy using Tab/Enter, then a native PageDown at 375 (controls scroll 0→93); 390 needs no scroll. Returned outer scroll may clamp on a changed plan summary; unchanged summaries restore the exact trigger rectangle, and all measured chart closes restore focus and clear hit targets. Separately, the shared generic Demo dialog can leave BODY focused on dismissal, including in 61943f6, with a working next Tab and no underlying click-through. See [the immutable closure comparison](https://github.com/BrandonChurch93/Cardiac-Platform/blob/7c68af2ca581fdf1d5706346b91a6a0b6669b43c/src/app/chart-fit-proof/CLOSURE.md). These are Chromium native mobile emulation results, not a physical iOS/Safari or OS keyboard claim. Aggregate release clearance is not claimed.

## Replay

From the proof checkout with the frozen product built into dist, run `node src/app/verify-wall-first-copy.mjs`, then `node src/app/verify-wall-first-copy-pixels.mjs <printed-private-directory>`. The product-branch version records the earlier short trial; this test-only descendant adds the untouched 10s sample. All complete local originals and the JSON receipts were kept private. The committed green-ten-seconds.json and green-ten-seconds-pixels.json have SHA256 `92e62e65d21a835cc2d36063f41434c178aa1269dad3b91560d7777e15d515e8` and `b025ba73e056bde8063561e65ea28c8c6c310e035568390dee423d667dbd8bab`. The two-phone `chart-key.mjs` is an additional keyboard-only replay; it intentionally uses ordinary PageDown, never scripted recenter.
