// Build a small private tar. Inputs are never changed. Identical containers
// refer by SHA and relative path to an earlier private archive (or this one).
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';import{join}from'node:path';
import{createHash}from'node:crypto';import{execFileSync}from'node:child_process';
const [root,next,...prior]=process.argv.slice(2),specs=['375-no-preference','375-reduce','390-reduce','1920-reduce'];
const seen=new Map(),index={},members=[],hash=b=>createHash('sha256').update(b).digest('hex');
for(const prefix of [...prior,next])for(const s of specs){const dir='pill-'+prefix+'-'+s;for(const f of readdirSync(join(root,dir)).sort()){
 const path=join(dir,f),b=readFileSync(join(root,path)),sha256=hash(b);
 if(prefix===next){if(!seen.has(sha256))members.push(path);index[path]={sha256,bytes:b.length,identicalFile:seen.get(sha256)||path}}
 if(!seen.has(sha256))seen.set(sha256,path);
}}
const manifest='pill-'+next+'-private-manifest.json',archive='native-handoff-pill-'+next+'-delta.tar.gz';writeFileSync(join(root,manifest),JSON.stringify({basedOn:prior,files:index},null,2)+'\n');
execFileSync('tar',['-czf',archive,manifest,...members],{cwd:root});console.log(JSON.stringify({archive,sha256:hash(readFileSync(join(root,archive))),unique:members.length,logical:Object.keys(index).length,bytes:readFileSync(join(root,archive)).length}));
