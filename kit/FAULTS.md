# Carried visual faults

Phase 1 heart test 01. Source `3e3ba70`, neutral pack manifest on `a7cc796`. Three independent readers received the files alone. Each first looked at the whole pairs at a 390-pixel-wide phone proxy, then at native crops; none could perceive normal-speed video playback. For motion they inspected the ordered strip and individually decoded frames. Do not equate frames with an in-motion severe verdict or convert any of these findings into a score.

| ID | Unit, view, time | Kind and visible evidence | Where first seen | State |
|---|---|---|---|---|
| H-001 | Heart; anterior wall below the outlets and lower front; frame 19 | Does not match the target: parallel comb-like bands cross a broad pink area. A sharply edged pale chain looks laid on top instead of being crossed by fine branches and membrane. | All three on the phone-width whole image (A-1 right/B-1 left). Normal-speed severity unconfirmed; priority repair. | Open |
| H-002 | Heart; crease and rims between the two tall outlets; frame 19 | Visible stepped edge and broken white/dark flecks along the upper groove. | All three on native close pair A-2 right/B-2 left, not first identified on the phone whole. Major. | Open |
| H-003 | Heart; lower-front vessel/fat crossings; frame 19 | Dark branches stop with squared ends, split into angular strips or disappear and reappear; point highlights repeat on soft pale knobs. | All three on native close pair A-3 right/B-3 left. Major. The 80-mm 4K diagnostic independently exposes the clipping. | Open |

Motion: the width narrows, a projecting fold descends, and the tip shifts sideways around frame 6 (0.20 s). The broad pose returns by roughly frame 12–15. All reviewers could locate the changing silhouette; none claimed to observe cadence, normal-speed smoothness or the loop seam.

The same native plates are in the private chat pack. Supporting machine receipts are kept in the repo, not the pictures. At the end of test 01 all three faults were open.

## Repair check 02

Before: `3e3ba70`; after: `9469c5d`. Separate observers received neutral image files only. The matched native field was 80 mm across, frame 18, 3840 × 2160 at 16 samples; the view and x/y anchor were held and the new surface depth was remeasured. These are findings at the specified locations and sizes, not an overall score or an opinion on other views.

| Fault | Updated state and evidence |
|---|---|
| H-001 · combed wall and bead chain | Fixed at the checked view. A fresh reader saw the repetitive bands and hard-edged pale beads disappear in the after, at phone width and native view. The lighter band remains spatially distinct; this does not prove lobular fat relief at macro scale. |
| H-002 · broken outlet groove | Fixed at the checked native upper crop. A separate reader no longer saw the repeated light/dark steps down the groove or under the right outlet lip. A few pale flecks remain, without forming the old chain. |
| H-003 · clipped raised branches and faceted bed | Open. The exact squared fragment and polygon-like flash are absent, but no replacement raised branch or lobular bed can be followed across that spot. Hiding a vessel is not proof of repairing its path. |
| H-004 · scored, speckling membrane | New, open. At frame 18 the paired native crops, especially the lower-left highlight, show crowded incised lines and hard, dash-like glints. One independent reader and the maker both described scored hide; do not infer motion shimmer from stills. |

The revised study still fails the full-size tissue check. Outline intersection-over-union by the same method is 0.81123 against the configured 0.85 target; it is a shape measurement, not a visual score. Machine and private-plate provenance: `kit/evidence/phase-1-macro-02.json` and `src/world/heart/diagnostics/9469c5d-assessment.md`.

## Manager's review of Study 02 · December 2, 08:42 MT

The [manager's review](https://www.perplexity.ai/computer/tasks/d2adc00e-9946-41b2-94c5-81eaf90e04bc) is his own judgment, not a score or a quotation from Brandon. He separately reported the following alongside the still-open H-003 and H-004:

| Fault | Location and evidence | State |
|---|---|---|
| H-005 · cut-tube outlets | Study 02, whole-heart view: “The openings still look like cut tubes.” This is a shape/material defect, not the previously repaired broken highlight between them. | Open; retain tissue depth and asymmetric lips, inspect against R4-F. |
| UI-001 · first channel reading clipped | Workspace study 03, 390 × 844 phone, FI-4 Findings, initial viewport: “the bottom row, Channel 1, is cut off.” Case values beyond the fold may scroll, but the first channel reading needs to be visibly complete, label and value together. | Open; route geometry and live-canvas presence alone did not catch it. |

## Heart repair check 03

Before `9469c5d`, after `e8dc96c`. Two new reviewers saw only neutrally named, registered native-pixel crops. They independently answered one question each. Both stills use an 80 mm field at frame 18; the two front-surface intersection depths differ. No judgment of normal-speed motion is inferred.

| Fault | Updated state and evidence |
|---|---|
| H-003 · clipped raised branches and faceted bed | Partial improvement, still open. In crop 4 a reviewer could follow a rounded red flank into a shadow and thin light rim, from about (439,223) down to (385,350). It becomes ambiguous at the notch near (375,365); a complete branching course and natural-looking fat bed are not verified. |
| H-004 · scored, speckling membrane | Fixed only in the inspected native tiles in its original form. The other reviewer could no longer see the old dense scratch grain and fields of tiny dashed glints. This is not a pass for the replacement material. |
| H-006 · repeating leaf-like fibres | New, open. Upper-right and lower-left native tiles: many pale curves return to the same point like the outlines of little leaves. The red field between these marks is too smooth. |
| H-007 · hard-edged fat cells and white ribbon | New, open. Lower-right tile: a polygonal network of sharp light/dark seams; lower-left tile: a broad near-white reflection ends abruptly against a smooth dark-maroon strip. Do not remove the bulk of fat or the newly visible trunk to fix this. |

H-005 is still open; the matched macro field does not show both outlet mouths. The current model is not approved tissue, and the 80 mm field still fails even if the front outline meets its separate threshold.

## Phone findings repair

The [manager's December 2, 09:39 MT note](https://www.perplexity.ai/computer/tasks/d2adc00e-9946-41b2-94c5-81eaf90e04bc) added two separate visible faults. Neither cancelled the existing first-channel fix, the guide's measured timing or the arithmetic; the 184-view sweep did not test these pixels. They remained open until the targeted native evidence below, without interrupting the heart repair.

| Fault | What went wrong | Required evidence before closing |
|---|---|---|
| UI-002 · Guide controls cover chart fields | On the phone, while the two lines are drawn in PL-2, the step bar covers start/end fields. The delivered guide chart shows an input under the bar; the original path and timing test never checked field access. | Current and changed native phone views at matched interaction states. Show the start/end labels and four inputs can be read, focused and tapped without being covered; test both regular and short phones, including their safe areas. |
| UI-003 · Text behind fixed header | Words from the page show through the phone top bar on the guide, plan and handoff. This was not a page-count, text-size or missing-ink failure. | Native before/after proof on all three surfaces with content scrolled behind the unchanged header, its own labels still legible, and both phone sizes. |

09:46 MT, original independently reproduced (unchanged product `49e8afa`, witness `bfb8a41`). The 390 × 844 fourth-point frame has exactly the same decoded pixels as the delivered guide chart. Both strokes are visible, but the scrollport ends at y=736, before the Start inputs at y=746–790; the dock occupies y=740–804. The dock won all nine sampled hits per Start input on both phones. The End pair was out of view. This is a framing failure, not proof that the dock paints inside the scrollport. On the two phone sizes all six plan, guide and handoff header pairs exposed real underlying glyphs; all six same-scroll repeat controls changed zero pixels. Eight original conditions failed without a runtime error, independent raw report SHA-256 `697cf4e77ab66672da005b510695c431555458f600982f0f48a711bbddfd4611`.

09:56 MT: **UI-002 and UI-003 fixed on the two tested emulated phones**, product `ca16c76`. Independent native before/after pixels, a different fresh reader for each visual fault, eight real tap/focus/edit interactions at the original offsets, and six matched page/header comparisons are in [the targeted acceptance](evidence/phase-1-phone-chrome.md). The broad screen sweep and complete guide were separately recaptured, not reused. This does not extend to an untested device, state or screen.

Dec 2, 10:09 AM MT, [manager](https://www.perplexity.ai/computer/tasks/d2adc00e-9946-41b2-94c5-81eaf90e04bc): “The four fields and the solid headers hold.” These two new items do not reopen the field inputs or the three tested headers. A route count, deep link or successful guide timer does not close either.

| Fault | Observed location | Acceptance boundary |
|---|---|---|
| UI-004 · Help under the fields is clipped — open on main and the combined candidate | At the guide's unaltered fourth point on PL-2, 390 × 844: “Tap the start and end on the chart, or enter both …” disappears below the visible scroll area behind the dock. Source-verified original PNG `3e41d46a…` on both builds. | Keep the two lines, four real fields, dock controls and complete helper readable together at their natural pose; verify actual text ink and hit testing on regular and short phones. A forced scroll, smaller type or removing help is not a fix. |
| UI-005 · Intake header and primary action — open on separate intake evidence | On the delivered, older `e4f7048` TW-4 phone capture with B / slice 142 selected, “Twin review” leaks through the top bar; only part of “Review next flagged item” is on screen. Main did not contain that intake. | Compare actual scroll-under pixels for TW-3 and TW-4 and the full action at the same B-review state, on the newly combined product at both phone sizes. Distinguish an already-opaque header from a code repair; check that a real tap advances the current outline without losing history. |

H-005 also remains open: on `6b590b3` both checked angles expose triangular teeth on the pulmonary rim. Neither that branch nor the clay-patch experiment `a6381aa` is in the product. The required result is fat and vessels seated in one wet tissue surface, not isolated forms attached on top.

10:25 MT clarification — not a main-build closure. UI-004: the complete helper is independently legible on `2309d29` at the unmodified guide pose on both named phones; eight fields edited, all native samples visible, no evidence of a physical-device pass. UI-005: the old `e4f7048` title leak does not reproduce on `e296b86` (titles moved, zero header differences); the old and combined 390 pictures differ only in the top 45 px. `2309d29` fixes the original primary but bisects Keep on the 375 and extends Hold 8.47 px outside the 390 safe area. Do not waive. `169e76d` introduces a two-choice dialog; separate touch/focus verification is pending. Main's gates remain unchanged.

10:39 MT · UI-006, severe/open. Manager, [planning thread](https://www.perplexity.ai/computer/tasks/5738f03b-2a53-4b0d-b8a9-8f3567f82960): “The recorded-plan phone picture cuts the last row. On the right panel, Working copy · Twin v3 · Plan v2 is cut in half by the bottom edge. The left panel shows that row in full. Do not treat that screen as clean. Fit the row, then keep going.” The original 390 × 844 phone PNG, SHA-256 `c0ed6b6fa5cdc6512fbac2eaa8e7ffe956ca14d3b6ad28a432a307cf44543dff`, shows the cut before assembly into Status 008. It is the recorded v2 receipt in an actual HO-3 download sitting; the prior sketch was refused in the same sitting. The image used a receipt-centered inspection pose. Do not assume natural initial or post-click scroll was identical, or infer the short-phone result. Require native before/after on 390 × 844 and 375 × 667 at ordinary submit and matched receipt framing, safe-area bounds and a working disclosure with all visible words. Keep the actual local receipt and earlier refusal. A cold address and a timed guide without a download do not cover this defect.

10:48 MT · UI-004 and UI-005 fixed on integrated `86c5a82` at the two measured phone sizes, not universally. Independent before/after readers distinguished the missing last sentence and missing action from the repaired native views. The lead replayed all 262 original PNGs, the two chart strokes, all four touch fields, both outline buttons together, both alternatives and Close inside the safe area, eight genuinely new touch/keyboard decisions, disallowed cold edits, and restoration of the actual slice and focus. See `kit/evidence/phase-1-intake-clearance.md`. Historical `2309d29` clipped alternatives; `169e76d` left focus on BODY after a real Keep. Both remain negative evidence.

UI-006 remains open on integrated `86c5a82`. A fresh manual visit reproduced the exact earlier 390 screenshot byte-for-byte; in its receipt-centered pose only 261 bright text pixels survived in the physical viewport, zero in its safe area. The 375 centered pose contained none at all. At untouched success neither phone showed the row. At the final natural scroll both could reach it, tap it and return from Notifications: a framing fault, not a missing or dead control. The separate `cf4a014` places this actual control below a scrollable receipt; check that exact bundle before closing.

11:04 MT · UI-006 fixed on the integrated `cf4a014` product, specifically for the observed 390 × 844 and 375 × 667 browser cases. Both ordinary post-download and matched centered views now show the receipt and the full 44 px row: 631/631 bright text pixels inside the safe area on both phones. Three hit samples landed on the disclosure; it opened and closed. The actual signed local file was unchanged, and the same receipt survived navigation without another download. The lead verified the original failures as well as the repair, the 42 manual screenshots and the 254 separate chart, header, route, fold and guide screenshots. [Exact inputs, reproduction and retained limits](evidence/phase-1-handoff-clearance.md). The short-phone checklist still needs a swipe; desktop still scrolls. No wider handoff, hardware or heart-quality verdict.

11:09 MT, UI-007 · open. The actual 375 × 667 post-download picture paints a blue-dark rectangular patch outside the Download pill. Lead checked the delivered file and separately the independently recorded 375 and 390 sources: respectively all 189, 189 and 188 deeply exterior corner pixels have a blue excess compared with the same panel one side away; none of those adjacent controls is blue. Both paths still give the original 44 px working disclosure. This is a button paint fault, not a row clipping or download fault. Preserve touch and keyboard feedback; a delayed frame with the transient already gone cannot by itself clear it.

11:09 MT, UI-008 · open. The color legend’s explanation ending “in this model plane.” is cut on both Status 009 panels: one closed, one with the alternative choices open. These are two poses at the SAME 375 × 667 size, not two devices. The lead matched all native RGB pixels of each delivered panel to the exact original in the older 86c5a82 decision visit. Current product still contains the explanation and a separate action-help paragraph ending “to block signing.” Keeping the underlying words in the DOM is not proof they are visible. Require the complete legend/offset note in the documented framing, honest modal occlusion and continued access to the full action help. Do not waive control size, slice clarity, scroll or accessible focus.

`node tools/replay-phone-paint-baseline.mjs` verifies the original corner measurements and exact full-panel provenance. It proves red controls, not either repair. These two new observations hold the screen check again; UI-004/005/006 keep their narrowly evidenced results, and the native tissue still fails independently.

UI-001 **fixed in the independently checked first views**, product `e787892`. On the prior build, both glyph lines crossed the visible safe boundary in the actual 390 × 844 and 375 × 667 browser viewports. On the repaired build, `Channel 1` and `34 × 9 mm` are fully visible together, 115.23 and 45.95 CSS pixels respectively above the emulated safe bottom. The text is still 15 px, all ten original findings are touch-reachable, and the Model limits control opens its screen. This verifies the first selected finding, not simultaneous display of all ten rows or general physical-device performance. Negative/positive receipts: `src/scenes/route-audit/UI-001-pre-fix.md` and `src/scenes/route-audit/UI-001-e787892.md`.
