"""Rebuild the local, renamed OFL Inter derivative. Usage: python derive.py /path/to/InterVariable.ttf"""
import hashlib
import sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.varLib.instancer import instantiateVariableFont

source = Path(sys.argv[1])
assert hashlib.sha256(source.read_bytes()).hexdigest() == "4989b125924991b90d05b2d16e0e388c48f7d5bb8b30539bbf9c755278d0ccaf"
font = TTFont(source, recalcTimestamp=False)
font = instantiateVariableFont(font, {"opsz": 14, "wght": 500}, inplace=True)
# Troika does not expose OpenType feature switches. Bake tnum into the cmap,
# so the CSS painter, GPU painter, and the shaping engine see identical digits.
gsub = font["GSUB"].table
feature = next(f.Feature for f in gsub.FeatureList.FeatureRecord if f.FeatureTag == "tnum")
mapping = {}
for index in feature.LookupListIndex:
    for subtable in gsub.LookupList.Lookup[index].SubTable:
        mapping.update(subtable.mapping)
for table in font["cmap"].tables:
    if table.isUnicode():
        for cp in range(48, 58):
            table.cmap[cp] = mapping.get(table.cmap[cp], table.cmap[cp])
opts = subset.Options()
opts.name_IDs = ["*"]
sub = subset.Subsetter(options=opts)
sub.populate(unicodes=[*range(32, 127), 0xD7])
sub.subset(font)
# Inter's static instance can retain overlapping contours. CSS nonzero fill
# masks this, but the SDF outline sampler leaves pinholes (e.g. t, 1, D, 4).
# Geometric union, not a weight change; test both painters with this same file.
removeOverlaps(font)
for entry in font["name"].names:
    replacement = {1:"Glass Lab",2:"Medium",3:"GlassLab-Medium-Phase1",
                   4:"Glass Lab Medium",6:"GlassLab-Medium",16:"Glass Lab",17:"Medium"}.get(entry.nameID)
    if replacement:
        entry.string = replacement.encode(entry.getEncoding())
assert len({font["hmtx"][font.getBestCmap()[n]][0] for n in range(48,58)}) == 1
font.save(Path(__file__).with_name("GlassLab-Medium.ttf"))
