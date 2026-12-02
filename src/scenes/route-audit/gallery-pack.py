"""Self-contained private archive, unique whole-file bytes once. No external dictionary or media in Git."""
import hashlib,json,sys,zipfile
from pathlib import Path
sha=lambda b:hashlib.sha256(b).hexdigest()
cmd,*a=sys.argv[1:]
if cmd=='pack':
    root,out=map(Path,a);rows={};objects={}
    for p in sorted(root.rglob('*')):
        if not p.is_file():continue
        assert not p.is_symlink();b=p.read_bytes();h=sha(b);rows[p.relative_to(root).as_posix()]=[h,len(b)];objects.setdefault(h,b)
    manifest=json.dumps(rows,sort_keys=True,indent=2).encode()+b'\n'
    with zipfile.ZipFile(out,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        z.writestr('manifest.json',manifest)
        for h,b in sorted(objects.items()):z.writestr('objects/'+h,b)
    print('paths',len(rows),'objects',len(objects),'manifest',sha(manifest),'archive',sha(out.read_bytes()))
elif cmd=='verify':
    archive=Path(a[0]);want=a[1];assert sha(archive.read_bytes())==want;out=Path(a[2]) if len(a)>2 else None
    if out:out.mkdir(exist_ok=False)
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None;m=z.read('manifest.json');rows=json.loads(m)
        for name,(h,n) in rows.items():
            assert not Path(name).is_absolute() and '..' not in Path(name).parts
            b=z.read('objects/'+h);assert len(b)==n and sha(b)==h,name
            if out:p=out/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
        print('verified',len(rows),'paths;',len(z.namelist())-1,'objects; manifest',sha(m))
else:raise ValueError(cmd)
