# Replaying the selected visitor's stand-in screens

This CPU-only reader checks the stand-in screen requirement in `kit/08-BUILD-ORDER.md` and the four-size still requirement in `kit/05-ARCHITECTURE.md`. Its command reports the evidence; it does not mark a phase complete. The Phase 1 gate calls it only on the registered selected product, including unchanged descendants. Missing private inputs give HOLD with a reason; the selected product cannot fall back to historical receipts. Other lineages keep their existing checks. No installation, drawing, independent witness or network is required.

The subject is 2c72b0e951bc6e79c3c9274ac654e6d35f2b19cd, distribution 6422a5a96269577727b887d99700b0de2517abbec6fe163adbed378c419a6d4b. Use a full product checkout at that revision or a descendant with unchanged mounted inputs; the sparse reader branch supplies the tools, not the product. Use Python 3 and Git. From the reader checkout:

```sh
PYTHONDONTWRITEBYTECODE=1 python3 tools/test_ordinary_standin_row.py
# D is your private directory of original input files (listed below).
python3 -B tools/ordinary_standin_row.py "$FULL_PRODUCT_REPO" "$SELECTED_DIST" "$D"
# From the registered private staged product, with its own real dist:
CARDIAC_SELECTED_SCREEN_ROOT="$D" node tools/gate.mjs --phase=1
```

Supply one copy of each original: four `status102-{size}-native.zip` files (or all numbered chunks), three `status102-ordinary-ways-{size}-raw.tgz`, three `status102-local-demo-handoff-{size}-raw.tgz`, the wide and phone `status102-chapters-{size}-raw.tgz`, and `ordinary-tablet-walk.tgz`. The input directory defaults to `out/work/ordinary-selected-screen-originals`. No private raw data is committed. Transport hashes are fixed in the reader. A forecast, optional disclosure capsule, later protected suite, receipt from another product or new picture cannot stand in for these inputs.

The stock four-size read preserves four original S-1 warnings and the raw stock flags (use ordinary_canonical_stills.py to replay the full unmodified actor report). The correction applies solely to the four pinned S-1 PNGs whose original pixels the lead reviewed: “Demo data. Invented for this showcase.” The literal button test misses the site's summary element. This does not certify the disclosure toggles: the separate wide checker stopped before its opening click; tablet and phone opened it but stopped on the close assertion. The actual chapter links are checked separately, including root entry into S-1 and the link out from S-8.

The report names requested state vs rendered study/F19 for each canonical cell and separately inventories actual URL/case/type variants. Navigation uses native before/after state and control pairs at wide, tablet and phone; each of 44 initial and four receipt-dependent addresses needs both an incoming and an outgoing address-changing control. The original four out-of-scope stops per size remain visible. The fictional 1,373-byte local download is checked only as evidence for those four routes. Clinical, protected, close-up, disclosure completion and any later handoff suites are not validated here.
