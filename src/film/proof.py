"""Verify the encoded stream and extract private proof sheets; never render a new film."""
import argparse
import hashlib
import json
import math
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw
from grid import LABEL, ROOT
from render import W,H,WHITE,MUTED,AMBER,BG,FIT,BEAT,TIMING,font,text

def digest(filename):
    with filename.open("rb") as stream: return hashlib.file_digest(stream,"sha256").hexdigest()

def check(ok,why):
    if not ok: raise ValueError(why)

def sheet(dest,title,items,images,cols,cell):
    cw,ch=cell; pad=14; gap=9; header=61; footer=36; rows=math.ceil(len(items)/cols)
    im=Image.new("RGB",(2*pad+cols*cw+(cols-1)*gap,header+rows*(ch+footer)+pad),BG)
    draw=ImageDraw.Draw(im);text(draw,(pad,9),title,22,WHITE,True)
    text(draw,(pad,36),"CARDIAC PLATFORM    /    INTERNAL PICTURE EDIT    /    SILENT DEFAULT GRID",13,MUTED)
    for i,(frame,caption) in enumerate(items):
        x=pad+(i%cols)*(cw+gap); y=header+(i//cols)*(ch+footer)
        im.paste(images[frame].resize((cw,ch),FIT),(x,y))
        text(draw,(x,y+ch+5),caption,13,WHITE,True)
        text(draw,(x+cw,y+ch+5),f"f{frame:04d}",12,AMBER,False,"ra")
    im.save(dest,quality=92,optimize=True)

def verify(folder):
    folder=folder.resolve()
    check(folder!=ROOT and ROOT not in folder.parents,"Private proof must stay outside the repository.")
    files=list(folder.glob("*.mp4"));check(len(files)==1 and LABEL in files[0].name,"Invalid review filename.")
    movie=files[0];info=json.loads(subprocess.check_output([
        "ffprobe","-v","error","-count_frames","-show_streams","-show_format","-of","json",str(movie)]))
    streams=info["streams"];check(len(streams)==1 and streams[0]["codec_type"]=="video","Must be video only.")
    s=streams[0]
    check([s["width"],s["height"]]==[W,H] and s["codec_name"]=="h264","Wrong preview format.")
    check(s["avg_frame_rate"]==f"{TIMING['fps']}/1" and int(s["nb_read_frames"])==TIMING["frames"],
          "Wrong decoded fps or count.")
    check(float(s["duration"])==TIMING["frames"]/TIMING["fps"],"Wrong body length.")
    shots=TIMING["shots"];marks=TIMING["landmarks"]
    check([r["id"] for r in shots]==[f"F-{n:02}" for n in range(1,14)],"Shot order changed.")
    check(all(r["first"]%BEAT==0 for r in shots),"Shot starts must hit beats.")
    check(all(a["out"]==b["first"] for a,b in zip(shots,shots[1:])),"Gap or overlap.")
    samples=[]
    for r in shots:
        frac={"F-01":0,"F-03":.84,"F-05":1,"F-06":.49,"F-07":.72,"F-10":.86,"F-12":.91,"F-13":1}.get(r["id"],.55)
        n=r["first"]+round((r["out"]-r["first"]-1)*frac)
        samples.append((n,f"{r['id']}  /  {r['name'].capitalize()}"+(f"  /  Case {r['moment']}" if r["moment"] else "")))
    landing=marks["landing"];stop=marks["wave-stops"]
    events=[(0,"First frame / tissue, review label"),(30,"Same insert / one second later"),
            (landing-29,"Flight / approaching stage"),(landing,"Landing / end of F-05"),
            (stop-1,"Before contact / testing"),(stop,"Contact / wave stops"),
            (stop+35,"Stopped / reading hold"),(marks["last-frame"],"Last frame / heart alone")]
    ns=sorted({n for n,_ in samples+events})
    expression="+".join(f"eq(n\\,{n})" for n in ns)
    cmd=["ffmpeg","-v","error","-nostdin","-i",str(movie),"-vf","select="+expression,"-fps_mode","passthrough",
         "-an","-f","rawvideo","-pix_fmt","rgb24","pipe:1"]
    raw=subprocess.check_output(cmd);sz=W*H*3
    check(len(raw)==len(ns)*sz,"Did not decode all proof frames.")
    frames={n:Image.frombytes("RGB",(W,H),raw[i*sz:(i+1)*sz]) for i,n in enumerate(ns)}
    for n in ns: check(frames[n].convert("L").getextrema()[1]>100,f"Black proof frame: {n}.")
    check(frames[0].tobytes()!=frames[30].tobytes(),"Static hook.")
    sheet(folder/"Shot contact sheet.jpg","Thirteen shots · six case moments",samples,frames,3,(320,180))
    sheet(folder/"Landmark proof.jpg","Four landmarks · contact frames",events,frames,2,(416,234))
    receipt={"status":"Private Phase 1 preview only; not music-mapped, live product footage or a final film.",
             "mp4":movie.name,"sha256":digest(movie),"bytes":movie.stat().st_size,"videoCodec":s["codec_name"],
             "dimensions":[W,H],"decodedFrames":int(s["nb_read_frames"]),"fps":s["avg_frame_rate"],
             "seconds":float(s["duration"]),"audioStreams":0,"landmarkFrames":marks,
             "caseShots":[{"moment":r["moment"],"id":r["id"],"first":r["first"],"out":r["out"]}
                          for r in shots if r["moment"]],"proofFramesDecoded":ns}
    print(json.dumps(receipt,indent=2))
    (folder/"Encoded proof.json").write_text(json.dumps(receipt,indent=2)+"\n")

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("folder",type=Path);verify(p.parse_args().folder)
