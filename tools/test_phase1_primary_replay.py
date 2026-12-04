"""Adverse controls on disposable in-memory overlays of genuine 002/004 originals.
No screenshots, reference imagery, generated fixtures, or rewritten manifests are saved."""
import argparse, json, struct, zlib
from pathlib import Path
from unittest.mock import patch
import verify_phase1_primary as v
def controls(root,config,dist):
    a='002-PL-7-phone-entry';b='004-FI-11-phone-entry';orig=root/'originals'
    read=v.file
    def run(edits=None):
        overlay={} if edits is None else edits
        def get(p,*args):
            if p in overlay:
                val=overlay[p]
                if val is None:raise FileNotFoundError(p.name)
                return val
            return read(p,*args)
        with patch.object(v,'file',get):return v.audit(root,config,dist)
    def m(obj):return json.dumps(obj,separators=(',',':')).encode()
    def mutate(name,png=None,metadata=None):
        # Forged negative controls deliberately update BOTH original-event and
        # sidecar size/hash: rejection must come from decoded pixels or identity.
        side=orig/(name+'.json');doc=json.loads(read(side));edits={}
        if png is not None:
            doc.update(sha256=v.sha(png),bytes=len(png));edits[orig/(name+'.png')]=png
            events=[json.loads(l) for l in read(root/'manifest.ndjson').splitlines()]
            ev=next(e for e in events if e.get('out')==name);ev.update(bytes=len(png),sha256=v.sha(png))
            edits[root/'manifest.ndjson']=b'\n'.join(map(m,events))+b'\n'
        if metadata:metadata(doc)
        edits[side]=m(doc);return edits
    def errors(rep,name):return next(r['errors'] for r in rep['rows'] if r['tag']+'-entry'==name)
    normal=run();v.demand(not errors(normal,a) and not errors(normal,b),'the genuine 002 and 004 are required')
    donor=read(orig/(a+'.png'));wh=(390,844)
    def chunk(t,x):return struct.pack('>I',len(x))+t+x+struct.pack('>I',zlib.crc32(t+x))
    cases=[
        ('missing despite preserved receipt',{orig/(b+'.png'):None},'png'),
        ('byte clone with lying receipts',mutate(b,donor),'duplicate pngSha256'),
        ('repackaged pixel clone',mutate(b,donor[:-12]+chunk(b'tEXt',b'negative\0control')+donor[-12:]),'duplicate pixelSha256'),
        ('all-zero scanlines with matching byte receipts',mutate(b,b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',*wh,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(bytes((1+wh[0]*3)*wh[1])))+chunk(b'IEND',b'')),'blank/near-flat'),
        ('wrong actual dimensions',mutate(b,read(orig/'003-FI-11-wide-entry.png')),'actual PNG dimensions'),
        ('wrong observed route ID',mutate(b,metadata=lambda d:d['dom'].update(screen='PL-7')),'DOM route or code'),
        ('console error',mutate(b,metadata=lambda d:d.update(consoleErrors=['negative control'])),'consoleErrors'),
        ('page error',mutate(b,metadata=lambda d:d.update(pageerrors=['negative control'])),'pageerrors'),
        ('HTTP error',mutate(b,metadata=lambda d:d.update(httpErrors=[[404,'/missing']])),'httpErrors'),
        ('request failed',mutate(b,metadata=lambda d:d.update(requestfailed=['negative control'])),'requestfailed'),
        ('substituted served chunk',mutate(b,metadata=lambda d:d['served'][-1].update(sha='0'*64)),'unexpected HTTP asset'),
        ('PNG CRC/trailing data',mutate(b,read(orig/(b+'.png'))+b'!'),'trailing bytes')
    ]
    for label,edits,expected in cases:
        result=run(edits);v.demand(result['status']=='HOLD' and any(expected in x for x in errors(result,b)),label+' did not fail as expected')
        print('REJECTED:',label)
    print('Genuine starting coverage:',normal['verified'],'/ 184; adverse controls:',len(cases))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('root',type=Path);p.add_argument('--config',type=Path);p.add_argument('--dist',type=Path)
    a=p.parse_args();root=a.root.resolve();controls(root,(a.config or root/'build/config/showcase.json').resolve(),(a.dist or root/'build/dist').resolve())
