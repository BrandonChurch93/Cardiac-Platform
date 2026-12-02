# Status009 intake note: independent negative

Tested clean product checkout `eb60c141bbb09ff1c910f90e297d3c4ec5df2020` with both approved master checks passing before build. Its independent bundle SHA-256 was `d2a335c2fe7397cd1b6993fac8ec11e34a79dfebaafe88af9a0930c8b4393e6e`. Native portrait contexts were 375×667 and 390×844, DPR 1, 20px top/34px bottom safe insets. No guide chart or header result was accepted as evidence of intake-note visibility.

## Historical originals

The manager's Status009 composite was `16a79b68ede304ca4bb80521c22219bd25970e2d4ef04d822e1ac00f2f01a66b`. Both phone panels were unscaled crops: x16 and x407, y92, each 375×667. All 250,125 pixels matched each corresponding native image in the original 86c5 genuine-focus visit, raw report `24d401c7ddd6bc83a0d5bcb11f6b39be4713415ecbd0306a55c9dbfe5e252934`. The closed PNG was `cab3f656336ae6d03ff8d98b468ec740d7852f23de99de01bd979a581c53ecf8`; open PNG `a9d8a360d1d5a779d3da63e929e0c37fde9be7818514a0d4f7e8a4f6c3863a47`. Other similar open frames are not the panel submitted. Exact-matching native state: A held, B/142 selected with both outlines, scroll 606, canvas x62.5–312.5/y208.0625–458.0625, safe bottom 633. Reproduce without rendering: `node src/scenes/route-audit/status009-crop.mjs <original-pair.png> <86c5-real-focus-dir>`. Derived crop receipt `71b572d2a9a7f1a58e64117cb6ad4d4e8aa345507bc60732b4a89321d5d8c37d`.

## New negative measurements

The colored legend and “The proposal is deliberately offset by (0, 2) mm in this model plane.” are one passage. The following decision helper ends “hold the item to block signing.” Both passages, including their final words, were measured separately. We recorded native per-character ranges, an actual unobscured reference at another scroll offset, closed/open frames at the original offset, and a returned frame. Counts below are foreground glyph samples inside the safe viewport, not box-center hits. The open check excludes actual dialog bounds and tests stroke shape and surviving contrast on the original dim pixels, allowing the real dialog shadow; no backdrop was removed or brightened.

| View and scroll | Closed | Modal open |
|---|---|---|
| 375, Status009 matched, 606 | Legend/offset 0/928, 0/796, 0/278; help 0/871, 0/822, 0/479. All unsafe. | Same zero counts, including against the exact historical modal original. No note sample is hidden by the dialog: the note starts below the safe bottom. |
| 375, ordinary action pose, 627 | First legend line 914/928, subsequent lines 0. Decision help 0 on each line. | First line 912/928 (14 unsafe, two weak/different); remainder unsafe. |
| 390, canvas-centered, 584 | Legend/offset 929/929, 855/855, 219/219. Help 535/870, 0/908, 0/411. | Legend/offset 927/929, 855/855, 219/219 with no modal cover. Help 534/870, 0/908, 0/411. |
| 390, ordinary action pose, 767 | Both passages whole: 2,003/2,003 and 2,189/2,189. | Dialog physically covers all 929 first-line legend samples; remaining 855 and 219 are visible. Help remains visible (869/870, 908/908, 411/411). |

On the exact short pose, legend/offset line tops were y639.20, 658.05 and 676.89; help tops y709.73, 728.58 and 747.42. The page does paint some text within the bottom inset: “below safe bottom” must not be misreported as “outside the image.” The old modal ended y472.98; its centered rectangle covered the entire mesh at the matched pose on both phones. Closed native canvases showed both outline colors, B/142 and the grayscale surface; the same atlas survived dialog dismissal, with zero changed slice pixels out of 62,001 / 62,250. Ordinary gesture endpoints vary. A deeper gesture can expose the note closed without fixing the documented matched pose.

The fresh combined intake run used `--notes=true --cold=true --alternatives=true --focus-trials=4 --reset-decisions=true --proof-tap=true` and original historical inputs via `--note-archive`. Eight genuine changed-history decisions passed along with loading guards and focus recovery. Raw report `2258120f7b3f419c991355664041e59df6118c8d2f43c871c5e4e254fa94ec07`: measured true, passed false, no harness errors. Private archive `4708efe5ffa1b9cd12dfa741c8fef8cf353d79ab09b1cce41d2ba098199903df` includes all 52 native PNGs, checked against the raw hashes, and derived comparison receipts.

An earlier diagnostic (`5279b49128c8d4beffd376464c843219581873b4b0f326ad0785fa82442567a9`) omitted the required priming tap, so its later history assertion failed on both phones. It also used a stricter brightness comparison that did not account for modal shadow. Its originals and raw report are retained separately; it is neither the complete baseline nor a positive. No full suite was spent on this negative, no product edits were made and no gate was signed.
