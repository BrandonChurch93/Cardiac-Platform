"""Private Phase 1 animatic. One deterministic frame stream, no sound, no network."""
import argparse
import json
import math
import subprocess
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from grid import CONFIG as C, LABEL, PLATES, ROOT, sources, timeline

TIMING = timeline()
W,H = (C["formats"]["preview"][a] for a in ("width","height"))
FPS = TIMING["fps"]
assert (W,H) == (960,540), "Re-block picture matte before changing the preview size."
BG = (13,15,16)
WHITE = (239,240,235)
MUTED = (171,179,174)
AMBER = (239,187,115)
FIT = Image.Resampling.LANCZOS
MOVE = Image.Resampling.BICUBIC
DEMO = C["cases"]["wren"]
RATE = DEMO["patient"]["restingRate"]["value"]/60
BEAT = 60*FPS/TIMING["bpm"]
SRC = {}
BX,BY,BW,BH = 64,45,832,424

def ease(t):
    t=max(0,min(1,t)); return t*t*(3-2*t)

@lru_cache(None)
def font(size,bold=False):
    face = "Bold" if bold else "Regular"
    return ImageFont.truetype(f"/usr/share/fonts/truetype/lato/Lato-{face}.ttf",size)

def text(d,xy,string,size,color=WHITE,bold=False,anchor="la"):
    d.text(xy,string,font=font(size,bold),fill=color,anchor=anchor)

@lru_cache(None)
def board(k):
    with Image.open(SRC[k]) as original:
        im=original.convert("RGB")
    # Replace historical navigation entirely; keep image geometry undistorted.
    # The site sections have no application masthead.
    skip=0 if k in ("S2","S3") else .073
    im=im.crop((0,int(im.height*skip),im.width,im.height))
    im.thumbnail((BW,BH), FIT)
    mount=Image.new("RGB",(BW,BH),BG)
    mount.paste(im,((BW-im.width)//2,(BH-im.height)//2))
    return mount

@lru_cache(None)
def heart():
    with Image.open(SRC["R4-F"]) as f:
        pic=f.convert("RGB")
    binary=pic.convert("L").point(lambda x:255 if x>11 else 0)
    ImageDraw.floodfill(binary,(0,0),128)
    mask=binary.point(lambda x:0 if x==128 else 255).filter(ImageFilter.GaussianBlur(1))
    result=pic.convert("RGBA"); result.putalpha(mask)
    result=result.crop(mask.getbbox())
    return result

@lru_cache(None)
def isolated(height):
    base=heart()
    return base.resize((round(height*base.width/base.height),height),FIT)

def place_heart(im,cx,cy,height,f,beat=True):
    phase=2*math.pi*(f/FPS*RATE+.13)
    contraction=(.5+.5*math.sin(phase))**3 if beat else 0
    hh=round(height*(1-.017*contraction)); base=isolated(round(height/24)*24)
    ww=round(height*base.width/base.height*(1+.009*contraction))
    obj=base.resize((ww,hh),Image.Resampling.BILINEAR)
    im.paste(obj,(round(cx-ww/2),round(cy-hh/2)),obj)

@lru_cache(None)
def tissue():
    with Image.open(SRC["R4-F"]) as f:
        return f.convert("RGB")

def macro(u,f):
    # The aperture changes anisotropically; the wet/fat groove does not pulse as a ball.
    centers=[(.43,.455,.44),(.655,.66,.37),(.566,.763,.47)]
    n=min(2,int(3*u)); local=min(1,max(0,3*u-n))
    x,y,fraction=centers[n]; p=tissue()
    beat=(.5+.5*math.sin(2*math.pi*(f/FPS*RATE+.14)))**3
    cw=p.width*fraction*(1-.011*beat); ch=cw*H/W*(1+.014*beat)
    cx=p.width*(x+.035*(ease(local)-.5)); cy=p.height*(y-.025*(ease(local)-.5))
    im=p.transform((W,H),Image.Transform.EXTENT,(cx-cw/2,cy-ch/2,cx+cw/2,cy+ch/2),MOVE)
    if f<FPS*2:
        d=ImageDraw.Draw(im); d.rounded_rectangle((24,23,342,59),6,fill=(16,18,19))
        text(d,(36,41),LABEL,23,WHITE,True,"lm")
    return im

@lru_cache(None)
def empty_stage():
    # Reconstruct only the occupied center of the draft M2-4 plate from its own
    # side light. The stage reflection survives below the matte.
    im=board("LAND").copy()
    left,top,right,bottom=round(BW*.335),0,round(BW*.655),round(BH*.73)
    smear=im.crop((round(BW*.32),top,round(BW*.32)+1,bottom)).resize((right-left,bottom-top))
    mask=Image.new("L",im.size,0);draw=ImageDraw.Draw(mask)
    draw.rounded_rectangle((left,top-20,right,bottom),15,fill=255)
    mask=mask.filter(ImageFilter.GaussianBlur(2))
    plate=im.copy();plate.paste(smear,(left,top));return Image.composite(plate,im,mask)

def board_part(i,u,f,start,end):
    """Return media, source token, and human-readable edit cue. Cut only on key poses."""
    if i==3:
        a,b=board("S2"),board("S3")
        n=round(BH*ease((u-.22)/.55)); im=Image.new("RGB",a.size,BG)
        im.paste(a,(0,-n));im.paste(b,(0,BH-n))
        return im,"S2" if n<BH//2 else "S3","Scroll from the scan into the chamber"
    flight=start+round(.26*(end-start)/BEAT)*BEAT
    if i==5 and f>=flight:
        im=empty_stage().copy(); t=ease((f-flight)/(end-1-flight))
        h=BH*(.35+.40*t)
        x=BW*(.19+.31*t); y=BH*(.57-.29*math.sin(math.pi*t)-.2*t)
        place_heart(im,x,y,h,f,False)
        if f==end-1:
            ImageDraw.Draw(im).arc((BW*.34,BH*.667,BW*.665,BH*.793),0,180,fill=AMBER,width=2)
        return im,"LAND","Heart lands on the stage" if f==end-1 else "Carry the case heart onto the stage"
    stop=TIMING["landmarks"]["wave-stops"]
    if i==10:
        if f<start+(stop-start)//3: k,msg="DRAW","Place the first treatment point"
        elif f<stop: k,msg="TEST","Draw two lines; run the twin again"
        elif f<stop+C["film"]["minReadFrames"]+9: k,msg="STOP","Wave stopped at the treatment line"
        else: k,msg="SPLIT","Compare the loop with the steady trace"
        im=board(k).copy()
        if k in ("TEST","STOP"):
            # Board-coordinate markers travel towards the distal line; after contact
            # the light stays fixed. State/trace change uses the observed M3-4 drawing.
            travel=ease((f-(stop-3*BEAT))/(3*BEAT)); x=BW*(.47+.095*travel);y=BH*(.325+.055*travel)
            overlay=ImageDraw.Draw(im)
            overlay.ellipse((x-4,y-4,x+4,y+4),fill=(255,239,197))
            if k=="STOP": overlay.ellipse((x-8,y-8,x+8,y+8),outline=AMBER,width=1)
        return im,k,msg
    rows={
      4:[(0,"ENTER","Open the platform"),(.33,"CROSS","Follow the same heart into Cases"),(.66,"CASES","Cases settle into an arc")],
      5:[(0,"LIFT","Lift the selected heart from its card")],
      6:[(0,"FAN","Fan the scan slices"),(.31,"SLICE","Lock the chosen slice"),(.64,"TWIN","The slices resolve into the twin")],
      7:[(0,"SCAR","Reveal the pale scar"),(.22,"CHANNEL","Three channels cross the scar"),(.46,"K1","Read the wave inside the muscle")],
      8:[(0,"PLANE","Bring the cutting plane forward"),(.33,"SECTION","Inspect the open section"),(.69,"PEEL","Lift the outer layer")],
      9:[(0,"LOOP","Trigger the fault and watch it return")],
      11:[(0,"SAFETY",f"Nearest artery: {DEMO['safety']['nearestArtery']['value']} mm    /    Nerve: {DEMO['safety']['breathingNerve']['value']} mm")],
      12:[(0,"SHEET","Open the signed plan"),(.39,"FLY","Fold the plan and send it"),(.69,"ROOM","Plan received by the procedure room")],
    }
    _,k,msg=next(v for v in reversed(rows[i]) if f>=start+round(v[0]*(end-start)/BEAT)*BEAT)
    im=board(k).copy()
    if i==9:
        # Ellipse follows the illuminated circuit on the PL-1 rehearsal drawing.
        phase=2*math.pi*(f-start)/FPS*(DEMO["patient"]["badRhythmRate"]["value"]/60)
        a,b=.045*BW*math.cos(phase),.034*BH*math.sin(phase); angle=-.51
        x=.552*BW+a*math.cos(angle)-b*math.sin(angle)
        y=.478*BH+a*math.sin(angle)+b*math.cos(angle)
        ImageDraw.Draw(im).ellipse((x-3,y-3,x+3,y+3),fill=(255,240,203))
    return im,k,msg

def site_load(u,f):
    im=Image.new("RGB",(BW,BH),(7,8,8))
    d=ImageDraw.Draw(im); site=C["site"]["sections"][0]; t=ease((u-.12)/.40)
    a=(BW*.16,BH*.52); b=(BW*.80,BH*.52); reveal=ease(u/.22)
    pts=[(a[0],a[1]),(BW*.50,a[1]),(BW*.52,BH*.46),(BW*.535,BH*.59),
         (BW*.555,BH*.37),(BW*.575,BH*.52),(b[0],b[1])]
    if u<.48:
        line=Image.new("RGB",im.size,(7,8,8))
        ImageDraw.Draw(line).line(pts,fill=AMBER,width=2)
        lim=max(1,int(BW*reveal));im.paste(line.crop((0,0,lim,BH)),(0,0))
    if t:
        place_heart(im,BW*(.54+.15*t),BH*.50,BH*(.05+.85*t),f)
    if u>.38:
        x=48; y=BH*(.38+.10*(1-ease((u-.38)/.18)))
        # Line break is layout only: both strings come from the site config.
        heading=site["headline"].split(", ",1)
        text(d,(x,y),heading[0]+",",41,WHITE,True)
        text(d,(x,y+45),heading[1],41,WHITE,True)
    return im,"R4-F","The loading line resolves into the heart"

def frame(r,f):
    i=int(r["id"][2:]); a,b=r["first"],r["out"]; u=(f-a)/(b-a-1)
    if i==1:return macro(u,f)
    if i==13:
        im=Image.new("RGB",(W,H));place_heart(im,W*.5,H*.50,H*(.84-.18*ease(u)),f);return im
    plate,k,cue=site_load(u,f) if i==2 else board_part(i,u,f,a,b)
    im=Image.new("RGB",(W,H),BG); im.paste(plate,(BX,BY)); d=ImageDraw.Draw(im)
    text(d,(26,23),C["brand"]["name"],25,WHITE,True,"lm")
    text(d,(158,24),f"CASE STUDY     /     {r['name'].upper()}",15,MUTED,False,"lm")
    d.rounded_rectangle((792,4,937,41),18,outline=(125,135,125),width=1)
    text(d,(864,21),"Demo data",23,WHITE,True,"mm")
    d.line((25,474,935,474),fill=(62,67,65),width=1)
    label="DRAFT" if k in PLATES else k
    d.rounded_rectangle((26,487,110,521),6,outline=(165,129,83) if label=="DRAFT" else (104,120,112))
    text(d,(68,503),label,20,AMBER if label=="DRAFT" else MUTED,True,"mm")
    tag=(f"CASE  {r['moment']} / {len(C['cases']['moments'])}" if r["moment"] else "PICTURE STUDY")
    text(d,(126,487),f"{r['id']}    /    {tag}",12,MUTED,True)
    text(d,(126,502),cue,23,WHITE,True)
    d.line((25,535,25+910*(f+1)/TIMING["frames"],535),fill=AMBER,width=2)
    return im

def run(out):
    out=out.resolve()
    if out==ROOT or ROOT in out.parents: raise SystemExit("Private output must be outside the repository.")
    if out.exists() and any(out.iterdir()): raise SystemExit("Choose an empty private output directory.")
    SRC.update(sources());out.mkdir(parents=True,exist_ok=True)
    dest=out/f"Cardiac Platform - {LABEL} - {W}x{H}.mp4"
    args=["ffmpeg","-v","error","-nostdin","-n","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}",
          "-r",str(FPS),"-i","pipe:0","-map","0:v:0","-an","-map_metadata","-1","-c:v","libx264",
          "-threads","2","-preset","veryfast","-crf","20","-pix_fmt","yuv420p","-movflags","+faststart",str(dest)]
    with subprocess.Popen(args,stdin=subprocess.PIPE) as enc:
        for r in TIMING["shots"]:
            for f in range(r["first"],r["out"]): enc.stdin.write(frame(r,f).tobytes())
            print(f"{r['id']} through frame {r['out']-1}",flush=True)
        enc.stdin.close()
        if enc.wait(): raise SystemExit("Encoding failed")
    (out/"Grid timing.json").write_text(json.dumps(TIMING,indent=2)+"\n")
    print(dest)

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument("out",type=Path)
    run(parser.parse_args().out)
