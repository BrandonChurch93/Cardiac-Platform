"""Original-file and source-layout proof; never renders or mounts the product."""
import argparse
import hashlib
import json
import math
import re
import subprocess
from pathlib import Path
from bs4 import BeautifulSoup
from PIL import Image
import soupsieve

BASE = "2d4a6100673bc9eea2d843571e21b9d093f80c26"
ROOT = Path(__file__).resolve().parents[3]
CSS = "src/ui/session.module.css"
sha = lambda b: hashlib.sha256(b).hexdigest()


def git(*args):
    return subprocess.check_output(["git","-C",str(ROOT),*args],text=True)


def check(png, meta, rev):
    assert __debug__
    assert sha(meta.read_bytes())=="a8d0c00a5a57781b977eea3dad562bb7f60d9b022bfe79d9f4c4357d73220d3b"
    records={r["kind"]:r["v"] for r in map(json.loads,meta.read_text().splitlines())}
    q=records["qualification"]
    assert q["commit"]==BASE and q["dist"]=="dc6e15e1850c8b2696c7b36fdb182a3f6ba15eb1350f0c907619529c9b86d46d"
    assert sha(png.read_bytes())==records["original"]["sha"]=="9fa0031a422964bcd878441d30da000f46bb5dfc6da547ea0016a65d1efe4739"
    d=records["unadjusted-opening"]
    assert d==records["original"]["before"]==records["original"]["after"]
    assert d["screen"]=="PL-4" and d["plan"]=="v2" and d["viewport"]==[1920,1080,1] and d["scroll"]==[0,0]
    assert all(x[1:]==[0,0] for x in d["scrollers"])
    assert d["computed"] and d["planOption"]=="Plan v2 — recorded approved version"
    assert d["before"]["s"]=="Before · 3 loops from 26 sites in the completed no-cut calculation."
    assert d["after"]["s"]=="After · Calculated for plan v2"
    pairs=[tuple(s["s"] for s in pair) for pair in d["rows"]]
    assert pairs==[("Pacing","All sites"),("Sites tested","26"),("Loops found","0"),("Lines","2"),("Length","46 mm"),("Points","14")]
    stage=d["stage"]
    assert stage["canvas"]==[489.59375,-93.421875,1430.390625,964.96875] and stage["backing"]==[941,1058]
    assert stage["figure"]==[489.59375,57.765625,1430.390625,917.4375] and stage["scene"]=="split"
    img=Image.open(png).convert("RGB")
    assert img.size==(1920,1080)
    pix=img.load()
    def ink(x1,y1,x2,y2):
        return {(x,y) for y in range(y1,y2) for x in range(x1,x2) if max(pix[x,y])>=115}
    def mask(s):
        return set().union(*(ink(math.floor(r["r"][0]),math.floor(r["r"][1]),math.ceil(r["r"][2]),math.ceil(r["r"][3])) for r in s["runs"]))
    signals={f"computed/{i}/{j}":mask(s) for i,pair in enumerate(d["rows"]) for j,s in enumerate(pair)}
    for i,(l,t,r,b) in enumerate([(1475,501,1637,519),(1475,525,1637,542),(1654,501,1816,519),(1654,525,1816,542),
                                   (1475,558,1637,574),(1475,581,1637,605),(1654,558,1816,574),(1654,581,1816,605)]):
        signals["recorded/"+str(i)]=ink(l,t,r,b)
    signals["closing line 1"]=ink(1475,1006,1816,1033)
    signals["closing line 2"]=ink(1475,1034,1816,1060)
    signals["selector caption"]=ink(1475,410,1816,433)
    assert all(signals.values()) and len(signals)==23
    bounds=lambda s:(min(y for x,y in s),max(y for x,y in s))
    assert bounds(signals["computed/5/1"])==(979,992)
    assert [bounds(signals[k]) for k in ("closing line 1","closing line 2")]==[(1016,1031),(1040,1051)]
    # Distinguish clipped frame from intact glyphs. A straight card rim spans
    # the rail between corners; text, field edges, and individual dots do not.
    def full_rim(y):
        return all(68<=max(pix[x,y])<=145 for x in range(1454,1837))
    assert full_rim(268)
    assert not any(full_rim(y) for y in range(1052,1080))
    assert all(65<=max(pix[x,1079])<=145 for x in (1444,1846))
    control=[y for y in range(430,492) if all(max(pix[x,y])==70 for x in range(1484,1803))]
    assert control==[438,481] and control[1]-control[0]+1==44
    print("ORIGINAL frame top y268; sides x1444/1846 lit through y1079; no bottom rim below closing ink. Last 14 ink 979..992; closing lines 1016..1031, 1040..1051.")
    def agreement(observed):
        return all(observed[k]==s for k,s in signals.items())
    # Same nonempty cell, same right rail, even same broad text band; missing
    # a glyph still cannot be called unchanged ink. These are mask-unit tests,
    # not synthesized candidate screenshots.
    for k in ["computed/5/1","recorded/6","closing line 2"]:
        broken=dict(signals);edge=max(x for x,y in signals[k])
        broken[k]={(x,y) for x,y in signals[k] if x<edge-2}
        assert broken[k] and not agreement(broken)
    print("SENSITIVITY: intact text alone fails clipped-rim check; loss from 14, Recorded result, or the end of the closing sentence fails mask agreement.")

    def source(f):
        return git("show",rev+":"+f) if rev else (ROOT/f).read_text()
    base=git("show",BASE+":"+CSS);css=source(CSS)
    for f in ["src/ui/room.module.css","src/app/LocalStudy.tsx","src/app/SessionPanels.tsx","src/app/Workspace.tsx","config/showcase.json"]:
        assert source(f)==git("show",BASE+":"+f),f
    local=source("src/app/LocalStudy.tsx");panel=source("src/app/SessionPanels.tsx")
    assert "<section className={css.study}" in local and "{r?<div data-computed-study>" in local
    assert "Computed from the selected coordinates by the local demo worker." in local
    assert "<section className={room.pane+' '+css.panel}" in panel and 'data-guide-target="plan-version"' in panel
    assert "[\'Recorded result\',p.result.value]" in panel
    c=json.loads(source("config/showcase.json"))["cases"]["wren"]["plans"]["v2"]
    assert [c[k]["value"] for k in ("lines","length","points","result")]==[2,46,14,"0 loops"]
    room=source("src/ui/room.module.css")
    assert "padding:clamp(15px,1.6vw,30px)" in room and "border:1px solid rgba(217,200,170,.39)" in room
    assert "font:500 16px/1.45" in room and ".pane p{font-size:clamp(13px,.93vw,16px)" in room
    assert "min-height:min(56vh,820px)" in room and ".leftWing{max-height:58svh" in room
    assert 'position:absolute;inset:5.35svh 0 auto' in room
    assert re.search(r'dl>div\{[^}]*padding:5px 0\}',base)
    assert '] .panel:has([data-computed-study]) p{margin-block:8px 0}' in base
    # The only allowed CSS change is one scoped rule inside the pre-existing
    # completed-result desktop breakpoint. Everything else must be byte-identical.
    mark="@media(min-width:1800px){\n";head,tail=base.split(mark,1);start=head+mark
    assert css.startswith(start) and css.endswith(tail)
    addition=re.sub(r"/\*.*?\*/","",css[len(start):len(css)-len(tail)],flags=re.S).strip()
    oldpad=min(30,max(15,1920*.016));pad=oldpad
    if addition:
        m=re.fullmatch(r'([^{}]+?)\s*\{\s*padding-block:\s*([\d.]+)px;?\s*\}',addition);assert m,addition
        sel=m[1].strip()
        breakpoint=int(re.search(r'min-width:(\d+)px',mark)[1])
        def hits(code,computed=True,guided=False,width=1920):
            html='<div'+(' data-guided' if guided else '')+'><main data-screen="'+code+'"><section class="panel" id="card"><section class="study">'+('<div data-computed-study></div>' if computed else '')+'</section></section><section class="panel" id="decoy"><div data-computed-study></div></section><button id="outside">Choose</button></main></div>'
            return [] if width<breakpoint else [n["id"] for n in BeautifulSoup(html,"html.parser").select(sel,flags=getattr(soupsieve,"NOSTRICT",0))]
        assert hits("PL-4")==["card"] and hits("PL-4",False)==[] and hits("PL-4",guided=True)==[] and hits("PL-3")==[]
        assert all(not hits("PL-4",width=w) for w in [375,390,768,1024,1440,1799]) and hits("PL-4",width=1800)==["card"]
        pad=float(m[2])
    assert max([r[1]["r"][3] for r in d["rows"]])==998.421875
    assert all(r["on"] for pair in d["rows"] for s in pair for r in s["runs"])
    assert max(r["r"][3] for r in d["rows"][-1][1]["runs"])==998.90625
    lh=(d["before"]["r"][3]-d["before"]["r"][1])/2 # actual two-line paragraph box
    assert lh==23.1875
    # Last nonempty dl band ends after its value box + bottom pad. There is
    # no loop list in this zero-loops run. The two-line paragraph is the last
    # child, has zero end margin, then the outer panel pad and border close it.
    parent_edge=998.421875+5+8+2*lh+oldpad+1
    edge=parent_edge-2*(oldpad-pad)
    # The card (not the absolutely positioned stage or left rail) sets the
    # grid row height before and after, hence its top does not move on shrink.
    assert edge-268>max(min(.56*1080,820),.58*1080)
    print(f"SOURCE model pad {oldpad:g}->{pad:g}; edge {edge:.6f}; viewport clearance {1080-edge:.6f}; +one measured text line {1080-edge-lh:.6f}; +two lines {1080-edge-2*lh:.6f}.")
    print(f"Original selector outline {control[0]}..{control[1]} (44 raster rows); projected {control[0]-oldpad+pad:g}..{control[1]-oldpad+pad:g}. Final note ink projects to {1016-oldpad+pad:g}..{1031-oldpad+pad:g} / {1040-oldpad+pad:g}..{1051-oldpad+pad:g}.")
    assert 1080-edge>=lh+4,"whole card must clear one measured prose line plus 4 CSS px at the original opening"
    assert 1080-(parent_edge-(oldpad-pad))<lh+4 # half-fix: only one outside gutter
    assert 1080-(edge+2*lh)<0                 # unsupported extra wrapping still scrolls normally
    print("PASS file-only projection. No candidate pixels or card DOMRect were measured; normal page flow, selector, font, stage and canvas source unchanged.")


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("png",type=Path);p.add_argument("metadata",type=Path);p.add_argument("--rev")
    a=p.parse_args();check(a.png,a.metadata,a.rev)
