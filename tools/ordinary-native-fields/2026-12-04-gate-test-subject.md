# Gate tests read the kept receipts on their own subject

Dated December 4, 2026, Mountain Time. A note on the test harness only. See [current-read.md](current-read.md) for the selected-build reads.

## What was wrong

The kept 88 mm and 96 mm receipts in `kit/evidence/ordinary-native-fields/` record 19 input files at their own subject, `productPin` `3540e4b7593c8a0978b1c284ec14f7d5c9d24621`. Three tests in `gate.test.mjs` compared those 19 recorded inputs with whatever tree was checked out. Merge `0966398` (December 3, 5:41 PM) changed nine of them on main, so the three tests have failed on main since then. The gate itself was right to refuse: the receipts do not describe the current surface.

## What was done

- The three tests keep every assertion. They now read the 19 recorded inputs from the Git objects at `3540e4b`, not from the working tree. A clone that lacks that commit fails with a plain message. It does not skip.
- One new test states what is true at HEAD: with the working tree as the subject, the gate refuses with "Ordinary native evidence is from a different surface or capture setup", names a file that really differs, does not report the 80, 88 and 96 mm misses as belonging to the current surface, and returns no pass.
- `guardNativeCloseUp` in `tools/phase-one-check.mjs` takes one optional reader for those 19 files and hands it to the function that compares them. Left out, it reads the working tree exactly as before. The gate CLI leaves it out.

## What did not change

No evidence file, digest, pin or verdict rule changed. Nothing was captured or rendered. The close-up row of the Phase 1 gate reports the same hold as before.

The heart close-up has not passed at any tested width, on either surface: 80, 88 and 96 mm failed on the earlier ordinary heart (the 80 mm control at `e8dc96c`, the 88 and 96 mm receipts at `3540e4b`), and 96, 128 and 176 mm failed on the selected build `2c72b0e`. These tests do not resolve, replace or carry over any of those misses.
