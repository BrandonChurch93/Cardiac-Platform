"""Lossless, JSON-only COPY-range / literal deltas against verified 87ae0ac records.
 pack DICTIONARY CURRENT OUT_JSON relative.json ... ; verify DICTIONARY OUT_JSON
The new raw files also exist in the private full delta; nothing here captures a page.
"""
import base64, difflib, hashlib, json, sys, zlib
from pathlib import Path
sha=lambda b:hashlib.sha256(b).hexdigest()
pin='23e1077640b962b3f460c86d54514971fe33b4f8'
bundle='8393d63408d84561dfcdfacccf9e4587c34d8b0f58ef6d1373f2477793ffee5e'
dictionary='d82ae6f3bb7e00c5bd2e448a4e3470a9136894716e63beadaa48b7fa02d4a733'
cmd,base,*args=sys.argv[1:]; base=Path(base)
assert sha((base/'all-native.sha256').read_bytes())==dictionary
def safe(root,name):
    p=(root/name).resolve();assert p.is_relative_to(root.resolve()) and p.suffix=='.json';return p
def oldname(k):return k.replace('guide-visitor-23e1077-native','guide-visitor-87ae0ac-native')
def unpack(row):
    old=safe(base,row['basePath']).read_bytes() if row['baseSha256'] else b''
    assert sha(old)==(row['baseSha256'] or sha(b''));lines=old.splitlines(keepends=True)
    data=b''.join(b''.join(lines[a:a+b]) if op=='copy' else zlib.decompress(base64.b64decode(a)) for op,a,b in row['operations'])
    assert len(data)==row['bytes'] and sha(data)==row['sha256'];json.loads(data);return data
if cmd=='pack':
    root,out,*paths=args; root=Path(root);out=Path(out);rows=[]
    for name in paths:
        now=safe(root,name).read_bytes();json.loads(now);p=safe(base,oldname(name));old=p.read_bytes() if p.exists() else b''
        a=old.splitlines(keepends=True);b=now.splitlines(keepends=True);ops=[];pos=0
        for m in difflib.SequenceMatcher(None,a,b,autojunk=True).get_matching_blocks():
            if m.b>pos:ops.append(['literal',base64.b64encode(zlib.compress(b''.join(b[pos:m.b]),9)).decode(),None])
            if m.size:ops.append(['copy',m.a,m.size])
            pos=m.b+m.size
        row=dict(path=name,sha256=sha(now),bytes=len(now),basePath=oldname(name),baseSha256=sha(old) if old else None,operations=ops)
        assert unpack(row)==now;rows.append(row)
    out.write_text(json.dumps(dict(pin=pin,bundle=bundle,dictionaryNativeLedger=dictionary,rows=rows),separators=(',',':'))+'\n')
elif cmd=='verify':
    d=json.loads(Path(args[0]).read_bytes());assert (d['pin'],d['bundle'],d['dictionaryNativeLedger'])==(pin,bundle,dictionary)
    for r in d['rows']:unpack(r);print(r['sha256'],r['path'])
else:raise ValueError(cmd)
