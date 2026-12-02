"""Content-addressed private evidence pack. No writes to inputs. Restore verifies every file.

pack BASE CURRENT OUTPUT [--previous EARLY.zip] [--only relative names ...]
verify BASE ARCHIVE [--previous EARLY.zip] [--restore NEW_DIR]
"""
import argparse, hashlib, json, zipfile
from pathlib import Path

def digest(buf): return hashlib.sha256(buf).hexdigest()
def prev_ids(paths):
    ids=[digest(Path(p).read_bytes()) for p in paths]
    return ids if len(ids)>1 else ids[0] if ids else None
def safe(root,name):
    root=root.resolve(); path=(root/name).resolve()
    if path==root or root not in path.parents: raise ValueError(name)
    return path
def index(root):
    out={}
    for p in sorted(root.rglob('*')):
        if p.is_file() and not p.is_symlink():
            out.setdefault(digest(p.read_bytes()),p.relative_to(root).as_posix())
    return out
def put(args):
    base,current,output=(Path(v).resolve() for v in (args.base,args.current,args.archive))
    b=index(base); prior=set()
    for previous in args.previous:
        with zipfile.ZipFile(previous) as z: prior.update(p[8:] for p in z.namelist() if p.startswith('objects/'))
    sel={p for name in args.only for p in ([safe(current,name)] if safe(current,name).is_file() else safe(current,name).rglob('*'))} if args.only else set(current.rglob('*'))
    made=set(); m={'version':1,'base':'copy-87ae0ac','baseManifest':'d82ae6f3bb7e00c5bd2e448a4e3470a9136894716e63beadaa48b7fa02d4a733','previous':prev_ids(args.previous),'entries':[]}
    assert digest((base/'all-native.sha256').read_bytes())==m['baseManifest']
    with zipfile.ZipFile(output,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=4) as z:
        for p in sorted(sel):
            if not p.is_file() or p.is_symlink(): continue
            name=p.relative_to(current).as_posix(); raw=p.read_bytes(); h=digest(raw)
            if h in b: how='base'; ref=b[h]
            elif h in prior: how='previous'; ref='objects/'+h
            else:
                how='self'; ref='objects/'+h
                if h not in made: z.writestr(ref,raw);made.add(h)
            m['entries'].append(dict(path=name,sha256=h,bytes=len(raw),store=how,ref=ref))
        z.writestr('manifest.json',json.dumps(m,indent=2)+'\n')
    print('packed',len(m['entries']),'logical files;',len(made),'unique new objects')
def verify(args):
    base=Path(args.base); prev=[zipfile.ZipFile(p) for p in args.previous]
    out=Path(args.restore) if args.restore else None
    if out: out.mkdir(exist_ok=False)
    with zipfile.ZipFile(args.archive) as z:
        assert z.testzip() is None
        m=json.loads(z.read('manifest.json')); assert digest((base/'all-native.sha256').read_bytes())==m['baseManifest']
        assert m['previous']==prev_ids(args.previous)
        seen=set(); counts={}; png={}
        for e in m['entries']:
            assert e['path'] not in seen; seen.add(e['path']); store=e['store']; ref=e['ref']
            if store=='base': raw=safe(base,ref).read_bytes()
            else:
                assert ref=='objects/'+e['sha256'] and store in ('self','previous')
                raw=(next(p for p in prev if ref in p.NameToInfo) if store=='previous' else z).read(ref)
            assert len(raw)==e['bytes'] and digest(raw)==e['sha256'],e
            if out:
                p=safe(out,e['path']);p.parent.mkdir(exist_ok=True,parents=True);p.write_bytes(raw)
            counts[store]=counts.get(store,0)+1
            if e['path'].endswith('.png'): png[store]=png.get(store,0)+1
        objects=[p for p in z.namelist() if p.startswith('objects/')]; assert len(objects)==len(set(objects))
        print(json.dumps(dict(files=len(seen),logicalByStore=counts,pngByStore=png,objectCount=len(objects),zipSha256=digest(Path(args.archive).read_bytes()))))
    for p in prev: p.close()
parser=argparse.ArgumentParser();cmd=parser.add_subparsers(dest='cmd',required=True)
p=cmd.add_parser('pack');p.add_argument('base');p.add_argument('current');p.add_argument('archive');p.add_argument('--previous',action='append',default=[]);p.add_argument('--only',nargs='+',default=[])
p=cmd.add_parser('verify');p.add_argument('base');p.add_argument('archive');p.add_argument('--previous',action='append',default=[]);p.add_argument('--restore')
a=parser.parse_args();(put if a.cmd=='pack' else verify)(a)
