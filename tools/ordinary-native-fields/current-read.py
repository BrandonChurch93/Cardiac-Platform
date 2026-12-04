"""Offline selected stand-in read. No capture, width setter, publication or phase advancement."""
import argparse
import io
import json
import math
import subprocess
import sys
import tarfile
from pathlib import Path

from PIL import Image
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from ordinary_canonical_stills import SUBJECT, DIST, product
from verify_phase1_primary import checked_json, demand, file, sha

BASE = '09c30ad09fd3073bf11f57b462fe835d6355eac5'
BODY = 'src/world/heart/cardiac-atlas.glb'
BODY_SHA = '923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc'
OLD = 'kit/evidence/ordinary-native-fields/'


def git(repo,*args):
    return subprocess.check_output(['git','--no-replace-objects','-C',str(repo),*args],stderr=subprocess.DEVNULL)


def data(root,name):
    return root[name] if isinstance(root,dict) else file(root/name,64<<20)


def record(root,name):
    return checked_json(data(root,name))


def schedule(frame,n,fps,shutter):
    def radical(i,base):
        scale,val=1.,0.
        while i:
            scale/=base
            val+=(i%base)*scale
            i//=base
        return val
    return [dict(x=radical(i+1,2)-.5,y=radical(i+1,3)-.5,
                 t=max(0,frame+((i+.5)/n-.5)*shutter/360)/fps) for i in range(n)]


def geometry(p,registered,width):
    v=registered['view']; w,h=v['width'],v['height']
    cx,cy,cz=v['center']
    demand(type(width) in (float,int) and math.isfinite(width) and width>0,'invalid actual field')
    d=width/(2*w/h*math.tan(math.radians(v['fovDeg']/2)))
    demand(p['fov']==v['fovDeg'] and len(p['camera'])==3 and
           all(abs(a-b)<1e-8 for a,b in zip(p['camera'],[cx,cy,cz+d])),'camera/field mismatch')
    rois=p['physicalSites']
    demand(len(rois)==4,'four registered regions required')
    for r,site in zip(rois,registered['physicalSites']):
        x,y,z=site['restMm']; scale=d/(cz+d-z)*w/width
        left=math.floor(w/2+(x-cx)*scale-224+.5); top=math.floor(h/2-(y-cy)*scale-224+.5)
        demand(r['trackFace']==site['face'] and r['role']==site['role'] and
               r['nativeCrop']==dict(left=left,top=top,width=448,height=448),'wrong 1:1 physical crop registration')
    return dict(view=dict(center=v['center'],azimuth=v['azimuth'],elevation=v['elevation'],fieldWidthMm=width),
                crops=rois,frame=v['frame'])


def preflight(repo,dist,p,pre,width):
    demand((p['subject'],p['dist'])==(SUBJECT,DIST),'wrong selected source/dist')
    git(repo,'merge-base','--is-ancestor',SUBJECT,'HEAD')
    cfg=product(repo,dist)
    demand(sha(git(repo,'show',SUBJECT+':config/showcase.json'))==sha(file(repo/'config/showcase.json')),
           'mounted capture config differs')
    demand(p['inventory']==sorted([x.relative_to(dist).as_posix(),x.stat().st_size,sha(file(x))]
                                  for x in dist.rglob('*') if x.is_file()),'different served inventory')
    registered=checked_json(git(repo,'show',BASE+':'+OLD+'native-fields-3540e4b.json'))
    geo=geometry(p,registered,width)
    demand(set(p['sourceHashes'])==set(registered['hashes'])|{'src/world/heart/atlas-scene.ts'},
           'capture source roster differs')
    for path,h in p['sourceHashes'].items():
        demand(h==sha(git(repo,'show',SUBJECT+':'+path)), 'capture source differs: '+path)
        demand(h==sha(file(repo/path)),'mounted capture input differs: '+path)
    demand(p['sourceHashes'][BODY]==BODY_SHA,'other heart')
    demand(p['query']=='/?mode=capture&format=final&tier=final&fixture=atlas&defer=1','different capture mode')
    demand(p['samplePlan']==schedule(geo['frame'],cfg['capture']['tiers']['final']['samples'],
                                     cfg['film']['fps'],cfg['capture']['shutterDeg']),
           'sample sequence (time or subpixel jitter) differs')
    demand(pre['draws']==pre['info']['gpuCalls']==0,'pre-draw is not at zero')
    settings(pre['info'],cfg)
    return cfg,geo


def settings(info,cfg):
    f=info['fixture']
    demand(f['id']=='phase-1-atlas-heart' and f['triangles']==149500 and f['standin'] is True
           and f['heavy'] is False,'not the ordinary selected stand-in')
    demand((info['format'],info['tier'],info['width'],info['height'],info['samples'],info['fps'],info['seed'])
           ==('final','final',3840,2160,cfg['capture']['tiers']['final']['samples'],cfg['film']['fps'],cfg['seed']),
           'wrong final configuration')


def png(root,name,wh):
    buf=data(root,name)
    with Image.open(io.BytesIO(buf)) as im:
        demand(im.format=='PNG' and im.size==wh and not getattr(im,'is_animated',False),'wrong PNG format/size: '+name)
        im.load()
        return sha(buf),im.convert('RGBA')


def original(repo,root,geo,image_sha,sheet_sha):
    h,im=png(root,'native.png',(3840,2160))
    demand(h==image_sha,'original PNG differs from capture')
    hist=checked_json(git(repo,'show',BASE+':'+OLD+'2026-12-03-selected-field-readback.json'))['widths']
    rgba=sha(im.tobytes())
    matches=[x['widthMm'] for x in hist if h==x['nativePngSha256'] or rgba==x['decodedRgbaSha256']]
    sh,sheet=png(root,'registered-1to1.png',(904,904))
    demand(sh==sheet_sha,'crop sheet differs from capture')
    crop_ids=[]
    for i,roi in enumerate(geo['crops']):
        box=roi['nativeCrop']; x,y=box['left'],box['top']
        demand((box['width'],box['height'])==(448,448),'wrong crop scale')
        tile_id,tile=png(root,'crop-'+str(i+1)+'.png',(448,448))
        sx,sy=(i%2)*456,(i//2)*456
        pixels=tile.tobytes()
        demand(pixels==im.crop((x,y,x+448,y+448)).tobytes()==sheet.crop((sx,sy,sx+448,sy+448)).tobytes(),
               'registered 1:1 crop pixels differ: '+str(i+1))
        crop_ids.append(tile_id)
    demand(len(crop_ids)==4,'four registered 1:1 regions required')
    return dict(png=h,rgba=rgba,sheet=sh,crops=crop_ids,historicalMissPixelMatches=matches)


def decision(width,configured,ids,reading):
    demand(type(width) in (float,int) and math.isfinite(width) and width>0,'nonpositive/nonfinite field')
    if reading is None:
        return dict(status='HOLD',reason='no actual visual reading',fieldWidthMm=width)
    demand(reading['pngSha256']==ids['png'] and reading['sheetSha256']==ids['sheet']
           and reading['fieldWidthMm']==width,'visual reading is of different originals or width')
    demand(reading['native1to1'] is True,'not an original 4K/1:1 visual reading')
    visible=[reading[k] for k in ('blur','visibleRepeat','pixelSteps')]
    verdict=reading['visualResult']
    demand(verdict in ('pass','fail','inconclusive'),'no actual verdict')
    if verdict!='pass':
        return dict(status='HOLD',reason='actual visual result: '+verdict,observations=visible,fieldWidthMm=width)
    demand(all(x is False for x in visible),'positive conflicts with defects or unknown observations')
    demand(not ids['historicalMissPixelMatches'],'cannot relabel historical miss pixels as a positive')
    if configured!=width:
        return dict(status='HOLD',reason='visually passing tested field does not match configured field',
                    fieldWidthMm=width,configuredFieldMm=configured)
    return dict(status='eligible for native row only',fieldWidthMm=width,configuredFieldMm=configured)


def transport(folder,pin):
    t=record(folder,'transport.json')
    def named(row):
        n,length,h=row
        demand(Path(n).name==n and n not in ('.','..'),'invalid transport member')
        b=data(folder,n)
        demand(len(b)==length and sha(b)==h,'transport digest differs: '+n)
        return b
    _,length,h=t['archive']
    demand(h==pin,'wrong collection digest')
    bundle=b''.join(named(c) for c in t['chunks']) if t['chunks'] else named(t['archive'])
    demand(len(bundle)==length and sha(bundle)==pin,'wrong archive bytes')
    files={}
    with tarfile.open(fileobj=io.BytesIO(bundle),mode='r:gz') as arc:
        for e in arc:
            if e.name in ('one.mjs','closure.json') or e.name.startswith('raw/'):
                n=e.name.removeprefix('raw/')
                demand(e.isfile() and n not in files and Path(n).name==n and e.size<=64<<20,'bad native member')
                files[n]=arc.extractfile(e).read()
    files['registered-1to1.png']=named(t['sheet'])
    return files,t


def exposure(m,geo,p,pre,cfg):
    demand((m['subject'],m['dist'])==(SUBJECT,DIST) and m['preflight']==p and m['pre']==pre,
           'actual exposure is not the booked product/setup')
    settings(m['info'],cfg)
    demand(m['manualFrames']==1 and m['info']['frame']==m['frame']==geo['frame'] and not m['errors'],
           'not a completed single booked exposure')
    demand(m['view']==geo['view'],'actual width/camera differs from preregistered view')
    draws=m['actualDrawSubmissions']
    n=m['info']['samples']
    demand(len(draws)==m['info']['gpuCalls'] and all(x['phase']=='manual' for x in draws)
           and sum(x['name']=='drawElements' and x['args'][1]==149500*3 for x in draws)==n==len(p['samplePlan']),
           'ordinary sampled shell draws do not match schedule')
    roster={'/'+k:h for k,_,h in p['inventory']}
    demand(m['requests'] and all(x['method']=='GET' and roster.get(x['key'])==x['sha256']
           for x in m['requests']),'served capture resources differ')
    demand(len(m['crops'])==4 and all(all(c[k]==v for k,v in g.items())
           for c,g in zip(m['crops'],geo['crops'])),'capture crop registration differs')


def replay(repo,dist,folder,pin,read=None):
    raw,t=transport(folder,pin)
    p,pre,m=(record(raw,k+'.json') for k in ('preflight','predraw','machine'))
    cfg,geo=preflight(repo,dist,p,pre,m['view']['fieldWidthMm'])
    demand(sha(raw['one.mjs'])==p['producerSHA'],'different producer bytes')
    exposure(m,geo,p,pre,cfg)
    events=[checked_json(b) for b in raw['events.ndjson'].splitlines()]
    demand([e['kind'] for e in events]==['cpu-pass','manual-shutter-start','native-bytes','completed']
           and events[2]['sha256']==m['image']['sha256'] and record(raw,'closure.json')['closed'] is True,
           'incomplete native readback')
    ids=original(repo,raw,geo,m['image']['sha256'],t['sheet'][2])
    demand(ids['crops']==[x['sha256'] for x in m['crops']],'crop file digest mismatch')
    width=m['view']['fieldWidthMm']
    try:
        result=decision(width,cfg['film']['closeUp']['minFieldMm'],ids,read)
    except (ValueError,TypeError,KeyError) as e:
        result=dict(status='HOLD',reason=str(e),fieldWidthMm=width)
    return dict(subject=SUBJECT,dist=DIST,originals=ids,actualManualFrames=m['manualFrames'],
                scheduledSamples=len(p['samplePlan']),nativeShellDraws=m['info']['samples'],
                producerVisualResult=m['visualResult'],decision=result)


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    for k in ('repo','dist','folder'): ap.add_argument(k,type=Path)
    ap.add_argument('archive_sha256',help='expected SHA from the actual collection log')
    ap.add_argument('--read',type=Path,help='optional original 1:1 visual verdict, not a machine score')
    a=ap.parse_args()
    try:
        result=replay(a.repo.absolute(),a.dist.absolute(),a.folder.absolute(),a.archive_sha256,
                      checked_json(file(a.read.absolute())) if a.read else None)
    except (OSError,ValueError,TypeError,KeyError,IndexError,AttributeError,tarfile.TarError,subprocess.SubprocessError) as e:
        result={'decision':{'status':'HOLD','reason':str(e)}}
    print(json.dumps(result,indent=2))
    sys.exit(0 if result['decision']['status']=='eligible for native row only' else 1)
