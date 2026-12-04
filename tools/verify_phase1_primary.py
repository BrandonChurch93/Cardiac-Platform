"""Offline original-file reader for Meridian's 69b5a56 sweep. Never imports the capture.
Python 3 + Pillow. No network, subprocess, renderer, or product modification."""
import argparse, collections, hashlib, io, json, re, sys, zlib
from datetime import datetime
from pathlib import Path
from PIL import Image

REV='69b5a56272c89924fffd8173258a1b68617176f9'
DIST='f6944e81ea47320ed7a989d463f8fc329eebe201067b51235fcec27ec105712b'
PINS={'sweep.mjs':'bce1b92ad6707fd27563f26e3397714365933f38b67d7b3446e4ff8425d0b5d2',
      'schedule.json':'9c583bc9e75b6265a1d37da94bdce16e51fd98819f315d17acf4502d70094227',
      'DIST.sha256':'d76cd356c47467a6218de2c4d40cf364b80e1f71aa79be7f558affe48730deb0'}
CFG='bc7400fe2c978ec2efe559c54fb08d54b6501f6957bec0deea7441a6f3dafcda'
def sha(b):return hashlib.sha256(b).hexdigest()
def demand(condition,why):
    if not condition:raise ValueError(why)
def file(path,cap=24<<20):
    demand(path.resolve()==path and path.is_file() and path.stat().st_size<=cap,'missing/redirected/oversized: '+path.name)
    return path.read_bytes()
def checked_json(b):
    def pairs(xs):
        d=dict(xs);demand(len(xs)==len(d),'repeated JSON key');return d
    return json.loads(b,object_pairs_hook=pairs)
def pixel_check(b,wh):
    demand(b.startswith(b'\x89PNG\r\n\x1a\n'),'not PNG')
    offset=8;kinds=[]
    while offset<len(b):
        n=int.from_bytes(b[offset:offset+4],'big');k=b[offset+4:offset+8];end=offset+12+n
        demand(end<=len(b) and zlib.crc32(b[offset+4:end-4])==int.from_bytes(b[end-4:end],'big'),'truncated chunk / CRC mismatch')
        kinds.append(k);offset=end
        if k==b'IEND':demand(n==0 and offset==len(b),'invalid IEND or trailing bytes');break
    demand(kinds[:1]==[b'IHDR'] and kinds[-1:]==[b'IEND'] and b'IDAT' in kinds and b'acTL' not in kinds,'invalid still PNG')
    with Image.open(io.BytesIO(b)) as im:
        demand(im.format=='PNG' and list(im.size)==wh,'actual PNG dimensions mismatch')
        im.load();rgba=im.convert('RGBA')
    # Ignore hidden RGB in fully transparent pixels. Encoded duplicates and visual
    # duplicates after recompression/metadata changes are checked separately.
    rgb=Image.new('RGB',tuple(wh),'black');rgb.paste(rgba,mask=rgba.getchannel('A'))
    hist=rgb.histogram();count=wh[0]*wh[1];spans=[]
    for j in range(3):
        channel=hist[256*j:256*j+256];acc=0;lo=None;hi=0
        for i,k in enumerate(channel):
            acc+=k
            if lo is None and acc>count*.005:lo=i
            if acc>=count*.995:hi=i;break
        spans.append(hi-lo)
    demand(max(spans)>=8,'blank/near-flat: no visible 0.5–99.5 percentile channel span >=8')
    return sha(('%dx%d:'%tuple(wh)).encode()+rgb.tobytes()),spans
def audit(root,config,dist,pin=None):
    root=root.resolve();original=root/'originals';out={'scope':'native primary coverage only','aggregate':'HOLD','errors':[]}
    for n,h in PINS.items():demand(sha(file(root/n))==h,n+' pin mismatch')
    cb=file(config);demand(sha(cb)==CFG,'config pin mismatch');cfg=checked_json(cb)
    files={}
    for line in file(root/'DIST.sha256').decode().splitlines():
        h,n=re.fullmatch(r'([a-f0-9]{64})  \./([^\n]+)',line).groups()
        b=file(dist/n);demand(sha(b)==h,n+' release hash');files['/'+n]=(h,len(b))
    demand(len(files)==87 and set(files)=={'/'+str(p.relative_to(dist)) for p in dist.rglob('*') if p.is_file()},'release member set')
    fp=sha(json.dumps(sorted((k[1:],v[0]) for k,v in files.items()),separators=(',',':')).encode());demand(fp==DIST,'ordered release fingerprint')
    sizes=cfg['layout']['sizes'];spec=[(s['code'],cfg['routes']['app']+s['address']) for s in cfg['screens']]+[(s['code'],cfg['routes']['site']+'#'+s['code'].lower()) for s in cfg['site']['sections']]
    demand(len(cfg['screens'])==38 and len(spec)==46 and list(sizes)==['wide','medium','tablet','phone'],'expected contract')
    expected={(c,t):dict(code=c,tier=t,url=u,**v) for t,v in sizes.items() for c,u in spec}
    jobs=checked_json(file(root/'schedule.json'));demand(len(jobs)==184 and {(j['code'],j['tier']) for j in jobs}==set(expected),'schedule cell set')
    raw=file(root/'manifest.ndjson');events=[checked_json(l) for l in raw.splitlines() if l.strip()]
    event=collections.defaultdict(list);out['manifestSha256']=sha(raw)
    for e in events:
        if e['kind']=='original':event[e['out']].append(e)
    guards=[e for e in events if e['kind']=='guard-acquired'];browsers=[e for e in events if e['kind']=='browser']
    demand(len(guards)==1 and (guards[0]['stamped'],guards[0]['dist'])==(REV,DIST),'wrong or missing guard')
    demand(len(browsers)==1 and browsers[0]['version']=='156.0.8078.48','wrong or missing browser')
    demand(events[:2]==[guards[0],browsers[0]],'guard/browser event order')
    times=[datetime.fromisoformat(e['time'].replace('Z','+00:00')) for e in events]
    demand(times==sorted(times),'non-monotone manifest chronology')
    global_faults=out['errors']
    for e in events:
        if e['kind'] in ('error','cell-error'):global_faults.append({'captureError':e})
    out['supplementErrors']=[e for e in events if e['kind']=='supplement-error']
    out['guardReleased']=len([e for e in events if e['kind']=='guard-released'])==1
    if out['guardReleased']:demand(events[-1]['kind']=='guard-released','release is not final event')
    rows=[];names=set();ledger=[];uniques={'pngSha256':collections.defaultdict(list),'pixelSha256':collections.defaultdict(list)}
    for i,job in enumerate(jobs,1):
        c,t=job['code'],job['tier'];j=expected[c,t];demand(j==job,'scheduled parameters differ')
        tag=f'{i:03d}-{c}-{t}';stem=tag+'-entry';names.add(stem);r=dict(tag=tag,code=c,tier=t,errors=[]);rows.append(r)
        try:
            p=file(original/(stem+'.png'));mbytes=file(original/(stem+'.json'),2<<20);m=checked_json(mbytes)
            r.update(pngSha256=sha(p),metaSha256=sha(mbytes),bytes=len(p))
            wh=[j['width'],j['height']];d=m['dom'];site=c.startswith('S-')
            demand(len(event[stem])==1,'missing or duplicate original manifest event')
            e=event[stem][0]
            when=lambda s:datetime.fromisoformat(s.replace('Z','+00:00'))
            demand(when(browsers[0]['time'])<=when(m['timeUTC'])<=when(e['time']),'sidecar time outside capture/event interval')
            demand((m['job'],m['tag'],m['kind'],m['stamp'],m['dist'],m['browser'])==(j,tag,'entry',REV,DIST,browsers[0]['version']),'metadata/job/commit/dist/browser mismatch')
            demand(m['sha256']==e['sha256']==r['pngSha256'] and m['bytes']==e['bytes']==len(p),'PNG bytes, hash or event mismatch')
            demand(m['nativePng']==wh==e['viewport']==d['viewport'] and d['dpr']==1,'declared viewport/DPR mismatch')
            demand(d['url']==j['url'] and d.get('section' if site else 'screen')==c and not d.get('screen' if site else 'section'),'observed DOM route or code mismatch')
            for k in ('consoleErrors','pageerrors','requestfailed','httpErrors'):demand(m[k]==[],k+': '+str(m[k])[:400])
            req=m['served'];entry=j['url'].split('#')[0]+'index.html'
            demand(req and req[0]['n']==entry and any(x['n'].endswith('.js') for x in req) and any(x['n'].endswith('.css') for x in req),'missing entry or runtime traffic')
            for x in req:demand(x['status']==200 and files.get(x['n'])==(x['sha'],x['bytes']),'unexpected HTTP asset/status/digest')
            r['pixelSha256'],r['channelSpans']=pixel_check(p,wh)
            for k,seen in uniques.items():seen[r[k]].append(r)
            ledger.append([stem,r['pngSha256'],r['metaSha256'],r['pixelSha256']])
        except (ValueError,TypeError,KeyError,OSError,IndexError) as err:r['errors'].append(str(err))
    extras={n for n in event if n.endswith('-entry')} - names
    extras.update(p.stem for p in original.glob('*-entry.*') if p.stem not in names or p.suffix not in ('.png','.json'))
    if extras:global_faults.append({'unexpectedPrimary':sorted(extras)})
    actual_order=[e['out'] for e in events if e['kind']=='original' and e['out'].endswith('-entry')]
    if actual_order!=sorted(actual_order):global_faults.append('primary manifest events not in scheduled ordinal order')
    for k,seen in uniques.items():
        for group in seen.values():
            if len(group)>1:
                for r in group:r['errors'].append('duplicate '+k+': '+','.join(x['tag'] for x in group))
    canonical=sorted(rows,key=lambda r:(list(sizes).index(r['tier']),list(dict(spec)).index(r['code'])))
    out['rows']=canonical;out['bySize']={t:sum(not r['errors'] for r in rows if r['tier']==t) for t in sizes}
    out['verified']=sum(out['bySize'].values());out['expected']=184
    out['evidenceDigest']=sha(json.dumps([REV,DIST,sha(raw),ledger],separators=(',',':')).encode())
    if pin and pin!=out['evidenceDigest']:global_faults.append('independent evidence pin mismatch')
    out['status']='VERIFIED_NATIVE_PRIMARY_ONLY' if out['verified']==184 and not global_faults and out['guardReleased'] else 'HOLD'
    return out
def main():
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('root',type=Path);a.add_argument('--config',type=Path);a.add_argument('--dist',type=Path);a.add_argument('--pin');a.add_argument('--report',type=Path);x=a.parse_args();root=x.root.resolve()
    if x.report:
        dest=x.report.resolve()
        if x.report.is_symlink() or dest.suffix!='.json' or dest in {root/n for n in (*PINS,'manifest.ndjson','cursor.json')} or any(p in dest.parents for p in (root/'originals',root/'build',(x.dist or root/'build/dist').resolve())) or dest==(x.config or root/'build/config/showcase.json').resolve():
            a.error('report must be a separate JSON file, not input evidence or release content')
    try:r=audit(root,(x.config or root/'build/config/showcase.json').resolve(),(x.dist or root/'build/dist').resolve(),x.pin)
    except Exception as e:r={'status':'HOLD','scope':'native primary coverage only','aggregate':'HOLD','errors':[str(e)]}
    if x.report:x.report.write_text(json.dumps(r,indent=2)+'\n')
    print(json.dumps({k:v for k,v in r.items() if k not in ('rows','supplementErrors')},indent=2))
    return 0 if r['status']=='VERIFIED_NATIVE_PRIMARY_ONLY' else 1
if __name__=='__main__':sys.exit(main())
