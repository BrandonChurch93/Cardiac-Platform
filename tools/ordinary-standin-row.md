# Selected-subject stand-in candidate

This is an external, read-only candidate for the original §§70/74 and architecture §125 row. It does not update the dispatcher or either row. For the selected lineage do not fall back to old receipts if inputs are absent: exit 1 and a JSON reason mean HOLD. Leave other lineages on the historical dispatcher. Exit 0 means eligible for the lead's review, not a phase decision. No installation, drawing, independent witness or network is required.

The subject is 2c72b0e951bc6e79c3c9274ac654e6d35f2b19cd, distribution 6422a5a96269577727b887d99700b0de2517abbec6fe163adbed378c419a6d4b. Use a full product checkout at that revision or a descendant with unchanged mounted inputs; the sparse reader branch supplies the tools, not the product. Use Python 3 and Git. From the reader checkout:

```sh
PYTHONDONTWRITEBYTECODE=1 python3 tools/test_ordinary_standin_row.py
# Set A to the attachments directory; use a fresh, private staging directory.
D=$(mktemp -d)
for f in "$A"/{ce13cf2*,2273e9*,048d15*,41b068*}/status102-*-native.zip.* \
         "$A"/459344*/{ordinary-tablet-walk,status102-ordinary-ways-*-raw}.tgz \
         "$A"/227d65*/{status102-local-demo-handoff-*-raw,status102-chapters-wide-raw}.tgz \
         "$A"/b945e*/status102-chapters-phone-raw.tgz; do
  cp -l -- "$f" "$D/" || cp -- "$f" "$D/" || exit 1
done
PYTHONDONTWRITEBYTECODE=1 python3 tools/ordinary_standin_row.py "$FULL_PRODUCT_REPO" "$SELECTED_DIST" "$D" >candidate.json
```

The staging example uses Bash brace expansion. Alternatively supply an existing directory containing one copy of those nine native TGZs and four complete native ZIPs (or all numbered chunks); no private data is committed. Transport hashes are fixed in the reader, including the original tablet walk. No forecast, optional disclosure capsule, protected suite, receipt from another product, new native raster or witness is needed.

The stock four-size read preserves four original S-1 warnings and the raw stock flags (use ordinary_canonical_stills.py to replay the full unmodified actor report). The correction applies solely to the four pinned S-1 PNGs whose original pixels the lead reviewed: “Demo data. Invented for this showcase.” The literal button test misses the site's summary element. This does not certify the disclosure toggles: the separate wide checker stopped before its opening click; tablet and phone opened it but stopped on the close assertion. The actual chapter links are checked separately, including root entry into S-1 and the link out from S-8.

The report names requested state vs rendered study/F19 for each canonical cell and separately inventories actual URL/case/type variants. Navigation uses native before/after state and control pairs at wide, tablet and phone; each of 44 initial and four receipt-dependent addresses needs both an incoming and an outgoing address-changing control. The original four out-of-scope stops per size remain visible. The fictional 1,373-byte local download is checked only as evidence for those four routes. Clinical, protected, close-up, disclosure completion and any later handoff suites are not validated here.
