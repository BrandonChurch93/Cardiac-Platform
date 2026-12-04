"""Read-only, selected-subject candidate. No collector, browser or historical fallback."""
import argparse
import json
import subprocess
import tarfile
from pathlib import Path
from urllib.parse import urlsplit

import ordinary_canonical_stills as still
from verify_phase1_primary import demand, sha

TIERS = ('wide', 'tablet', 'phone')
EXTRA = {'IN-1', 'IN-4', 'SY-3', 'SY-4'}
WARNING = 'Demo data chip is not visible'
# Reviewed original transports, wide / medium / tablet / phone, and original S-1 PNGs.
ZIPS = dict(zip(still.SIZES, (
    'ca75b4fc87013901c5eb95e8d798fd0f60fefc291b04e02bde86fda108cd6281',
    'dc0b0fac4045390e9cd77fa3ee2f022a75835604ac358935eb5d12c9b3eba674',
    'a7145b35670d183f108aef5e3e99cf474dd46801a3e0c612f99fa5319773cabf',
    'a3063667af7c1b913f2184cda0de687526c3e8d2993a26fac9210f96c02fdeed')))
PNG = dict(zip(still.SIZES, (
    '25c40fe88f7ec2fb29e4636131e37924d63e35859fbc1a707109305eb17b5f6a',
    '90e6c5bb860d55ab9028b86f4d879dc46256e11a5d8b01f7ae6d617893047970',
    '4b4f07a55724d12bd46a58f6f4bda9a11e6ff9a0f906af872f9bb98220f1798f',
    'f920547626bd394aa709b52c72f100ea703186dbbb8efd35eb7522136beafbee')))
PINS = {
    'ordinary-ways': ('72374e9874601c6a34c43eaa44bd39ab69b01e931bf2783d85f6f9051e216bf0',
                      '3c46221c292d5f3cad78b14a498cc07f5ac9b959690d68fc84314654aa536e53',
                      '47850450881e8fe97c779d76d862c7f19e63a3fd1bce30f8860b620bfb818f9c'),
    'local-demo-handoff': ('74e2b6d19ec1f9f22eb2870769874b834047eede41c7a2e62ee74d8c23f875f1',
                           'd6025a1d6890a6b824ef9caffe8181d93be7bfba2e9e76809d27a464909ae8a7',
                           '3ae32f5984a14b59883ee5bfa3ff6884658351395a681ca526efe1e5be4d4381'),
    'chapters': ('889e49ac26ea8f83a280165c9a77829ccf4e825e6cb3c56edce04186a09558a9',
                 '2c51f422760893c1c0e15cf66ba83d1a1cb4e9b16c139bb1ec2f0712a714a613',
                 '5d14b7e4aa271837a04684dcd8fc18a7761b3c29000bb96a722a60ba8f54cac1')}
MOUNT = ('src','config','parts','cut/DEFAULT-GRID.json','public','index.html','vite.config.*',
         'tsconfig*.json','.env*','.npmrc','package.json','package-lock.json','vercel.json',
         'tools/route-files.mjs','tools/validate.mjs','tools/credits.mjs')


def mounted(repo):
    def git(*args):
        return subprocess.check_output(['git','--no-replace-objects','-C',str(repo),*args])
    git('merge-base','--is-ancestor',still.SUBJECT,'HEAD')
    for opts in [(), ('--cached',)]:
        demand(not git('diff','--name-only',*opts,still.SUBJECT,'--',*MOUNT), 'mounted source differs')
    demand(not git('ls-files','--others','--exclude-standard','--',*MOUNT), 'unregistered mounted source')


def lookup(root, name):
    hits = list(root.rglob(name))
    demand(len(hits) == 1, 'need exactly one private input: ' + name)
    return hits[0]


def targets(cfg):
    base = still.spec(cfg)
    rows = {}
    for s in cfg['screens']:
        code = s['code']
        variants = [(s['address'],s.get('case',''))]
        if '{case}' in s['pattern']:
            variants.extend((s['pattern'].replace('{case}',c['slug']),c['slug'])
                            for c in cfg['cases']['list'] if code in c['screens'])
        for addr, case in variants:
            rows[cfg['routes']['app'] + addr] = dict(base[code],code=code,case=case)
    demand(len(rows)==48,'configured app address count differs')
    for code, s in base.items():
        if s['section']:
            rows['/' if code=='S-1' else s['path']] = dict(s,code=code)
    return rows


def state(s, vp, rows):
    u = urlsplit(s.get('path') or s['url'])
    p = u.path + ('#'+u.fragment if u.fragment else '')
    w, h = rows[p], s['heart']
    title = s.get('documentTitle',s['title'])
    heading = s.get('heading',s['title'])
    demand(s['viewport'][:2]==[vp['width'],vp['height']], 'native viewport mismatch: '+p)
    demand((s['code'],title,heading)==(w['code'],w['title'],w['heading']), 'native identity/title: '+p)
    demand(all(h[k]==w[k] for k in ('screen','section','case','heartState')) and
           h['renderedState']=='study' and h['heartReady']=='true', 'native stand-in mismatch: '+p)
    return p


def native(root, lane, tier, vp, rows):
    old = lane=='chapters' and tier=='tablet'
    name = 'ordinary-tablet-walk.tgz' if old else f'status102-{lane}-{tier}-raw.tgz'
    path = lookup(root,name)
    demand(sha(path.read_bytes())==PINS[lane][TIERS.index(tier)], 'native transport mismatch: '+name)
    edges = []
    with tarfile.open(path,'r:gz') as arc:
        def raw(member):
            return arc.extractfile(('walk' if old else tier)+'/'+member).read()
        r = json.loads(raw('result.json'))
        demand((r['subject'],r['dist'])==(still.SUBJECT,still.DIST) and not r['errors'],'native subject/errors')
        if not old:
            demand(r['tier']==tier and r['viewport']==vp,'native result viewport')
        ev = [json.loads(x) for x in raw('events.ndjson').splitlines()]
        pending = None
        last = '/' if lane=='chapters' else '/app/cases/'
        demand(urlsplit(ev[0]['url']).path==last,'wrong first entry')
        for e in ev:
            k = e['kind']
            if k in ('control','ordinary-tap','mouse.click','touchscreen.tap'):
                device = 'mouse.click' if tier=='wide' else 'touchscreen.tap'
                demand((k=='ordinary-tap' and old) or e.get('device',k)==device,'wrong input device')
                control = e.get('actual') or e.get('found') or e.get('link')
                demand(not pending and control['hit'] and control['box'] and not control.get('disabled'),
                       'missing ordinary control')
                before = state(e['before'],vp,rows)
                demand(before==last,'unaccounted route before control')
                pending = (before,e,control)
            elif k in ('picture','state','reached'):
                if k=='picture':
                    s = json.loads(raw(e['name']+'.json'))['state']
                else:
                    s = e.get('after') or e['state']
                after = state(s,vp,rows)
                if pending:
                    before, click, control = pending
                    if k=='reached':
                        demand(e['matched'] and e['actual']==control and e['from']==before and
                               e['expected']==click['expected'] and e['expected']['path']==after,
                               'unmatched ordinary arrival')
                    if k=='state':
                        label = e['label']
                        demand(click['label']==label or (lane=='chapters' and label=='Next chapter'
                               and click['label']==label+' '+s['code']), 'wrong control result')
                    if k=='picture': demand(click['next']==s['code'],'wrong chapter result')
                    if before!=after:
                        demand(control.get('href')==after,'wrong clicked address')
                        edges.append((before,after))
                    pending = None
                last = after
            elif k=='local-download':
                data = raw(e['name'])
                demand(len(data)==e['bytes']==1373 and sha(data)==e['sha256'],'fictional download mismatch')
        demand(not pending,'unclosed control')
        if lane=='local-demo-handoff':
            demand(sum(e['kind']=='local-download' for e in ev)==1 and r['finished'],'missing local download')
        if lane=='ordinary-ways':
            stops = r['notReached']
            demand({s['code'] for s in stops}==EXTRA,'unexpected ordinary stops')
        else:
            stops = []
        inc, out = {b for a,b in edges}, {a for a,b in edges}
        if lane=='chapters':
            chain = ['/']+['/#s-'+str(i) for i in range(2,9)]+['/app/cases/']
            demand(edges[:8]==list(zip(chain,chain[1:])),'incomplete chapter chain')
        else:
            need = {p for p,w in rows.items() if not w['section'] and ((w['code'] in EXTRA)==(lane=='local-demo-handoff'))}
            demand(need<=inc and need<=out,'missing entry or exit: '+str(sorted(need-(inc&out))))
        return dict(edges=edges,originalStops=stops)


def check_stills(r,cfg):
    demand((r['subject'],r['dist'])==(still.SUBJECT,still.DIST) and r['canonicalComplete'],'canonical subject/coverage')
    out = {}
    for size in still.SIZES:
        batch = r['batches'][size]
        demand(batch['archiveSha256']==ZIPS[size],'wrong canonical transport: '+size)
        out[size] = {}
        for code,w in still.spec(cfg).items():
            c = batch['cells'][code]
            demand(c['observed'] and not c['errors'] and (c['sampledFrame'],c['studyState'])==('19','study'),
                   'missing, mislabeled or wrong rendered stand-in: '+size+'/'+code)
            demand(c['actorFaults']==([WARNING] if code=='S-1' else []),'unexpected stock warning')
            if code=='S-1': demand(c['pngSha256']==PNG[size],'notice correction does not cover this original')
            out[size][code] = dict(requested=w['heartState'],rendered='study',frame='19',
                                   title=w['title'],actorFaults=c['actorFaults'],png=c['pngSha256'])
    return out


def run(repo,dist,root):
    mounted(repo)
    cfg = still.product(repo,dist)
    rows = targets(cfg)
    walks = {tier:{lane:native(root,lane,tier,cfg['layout']['sizes'][tier],rows) for lane in PINS}
             for tier in TIERS}
    batches = {}
    for s in still.SIZES:
        name = f'status102-{s}-native.zip'
        path = lookup(root,name+'.001') if not list(root.rglob(name)) else lookup(root,name)
        batches[s] = (path,ZIPS[s])
    stock = still.reconcile(repo,dist,batches)
    cells = check_stills(stock,cfg)
    return dict(subject=still.SUBJECT,dist=still.DIST,eligibleForLeadReview=True,
                walks=walks,addresses={p:{k:w[k] for k in ('code','case','heartState')} for p,w in rows.items()},
                cells=cells,stockFlags={s:{k:stock['batches'][s][k] for k in ('actorPassed','actorExpected','batchFaults')}
                                        for s in still.SIZES},seededRowsClean=stock['seededRowsClean'],
                correction='Only the four named S-1 originals: stock literal button lookup misses visible summary notice.',
                closeUp='not assessed',phaseOne='unchanged')


if __name__=='__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    for arg in ('repo','dist','originals'): ap.add_argument(arg,type=Path)
    a = ap.parse_args()
    try:
        print(json.dumps(run(a.repo,a.dist,a.originals)))
    except (OSError,ValueError,TypeError,KeyError,AttributeError,IndexError,tarfile.TarError,subprocess.SubprocessError) as exc:
        print(json.dumps(dict(eligibleForLeadReview=False,reason=str(exc),phaseOne='unchanged',closeUp='not assessed')))
        raise SystemExit(1)
