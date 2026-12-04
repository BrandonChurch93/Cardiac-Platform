// Run this file from OUTSIDE a fresh full clone. It never builds over an installation.
// node measure-clean-host-build.mjs <fresh clone> <full commit> <new evidence directory>
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {closeSync,existsSync,mkdirSync,openSync,readFileSync,readdirSync,realpathSync,writeFileSync} from 'node:fs';
import {join,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const [where,subject,destination]=process.argv.slice(2);
assert(where&&/^[0-9a-f]{40}$/.test(subject)&&destination,'Expected fresh clone, full Git commit, new output directory');
const root=realpathSync(where),out=resolve(destination),sha=b=>createHash('sha256').update(b).digest('hex');
assert(!out.startsWith(root+sep)&&out!==root&&!existsSync(out),'Evidence must go in a new directory outside the clone');
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8',maxBuffer:64e6}).trim();
const npm=process.platform==='win32'?'npm.cmd':'npm';
assert.equal(git('rev-parse','--show-toplevel'),root);assert.equal(git('rev-parse','HEAD'),subject);
assert.equal(git('status','--porcelain=v1','--untracked-files=all'),'');
const indexed=git('ls-files','-t','-z').split('\0').filter(Boolean);
assert(indexed.length&&indexed.every(r=>r.startsWith('H ')),'Incomplete or sparse worktree');
for(const name of ['node_modules','dist'])assert(!existsSync(join(root,name)),'Not a fresh checkout: '+name);
const lock=sha(readFileSync(join(root,'package-lock.json')));
const caches=()=>Object.fromEntries(['dist','.vite','node_modules/.vite','node_modules/.vite-temp','node_modules/.cache/vite'].map(n=>[n,existsSync(join(root,n))]));
const initialCachePresence=caches();assert(Object.values(initialCachePresence).every(x=>!x));
mkdirSync(out,{mode:0o700});
function timed(stage,args) {
 const file=stage+'.log',fd=openSync(join(out,file),'wx',0o600);
 const began=new Date().toISOString(),start=process.hrtime.bigint();let res;
 try {res=spawnSync(npm,args,{cwd:root,env:{...process.env,NO_COLOR:'1',FORCE_COLOR:'0'},stdio:['ignore',fd,fd]});}
 finally {closeSync(fd);}
 const end=process.hrtime.bigint(),ended=new Date().toISOString();
 return {command:['npm',...args],startMonotonicNs:String(start),endMonotonicNs:String(end),elapsedNs:String(end-start),elapsedMs:Number(end-start)/1e6,wallStart:began,wallEnd:ended,
  exitCode:res.status,signal:res.signal,error:res.error?.message??null,rawCombinedStdoutStderr:file,rawLogSha256:sha(readFileSync(join(out,file)))};
}
const provisioning=timed('npm-ci',['ci']);
const receipt={schemaVersion:1,source:{selectedRevision:subject,head:subject,tree:git('rev-parse','HEAD^{tree}'),
 packageLockSha256:lock,trackedFileCount:indexed.length,allTrackedPathsPresent:true,fullTrackedCheckout:true,statusInitial:'',
 nodeModulesInitiallyAbsent:true,initialCachePresence},runnerSHA256:sha(readFileSync(fileURLToPath(import.meta.url))),
 environment:{platform:process.platform,arch:process.arch,node:process.version,npm:execFileSync(npm,['--version'],{encoding:'utf8'}).trim()},
 clock:'process.hrtime.bigint',dependencyInstall:provisioning};
const save=()=>writeFileSync(join(out,'clean-clone-receipt.json'),JSON.stringify(receipt,null,2)+'\n',{mode:0o600});
save();assert.equal(provisioning.exitCode,0,'Locked dependency installation failed; see npm-ci.log');
assert.equal(git('status','--porcelain=v1','--untracked-files=all'),'');assert(!existsSync(join(root,'dist')));
assert(!existsSync(join(root,'node_modules/.vite')),'Vite cache was not cold');
receipt.preBuild={gitStatus:'',packageLockSha256:lock,cachePresence:caches()};assert(Object.values(receipt.preBuild.cachePresence).every(x=>!x));
receipt.build=timed('npm-run-build',['run','build']);save();assert.equal(receipt.build.exitCode,0,'Stock build failed; see npm-run-build.log');
assert.equal(git('status','--porcelain=v1','--untracked-files=all'),'');assert.equal(sha(readFileSync(join(root,'package-lock.json'))),lock);
const dist=join(root,'dist'),rows=[];
function visit(dir){for(const e of readdirSync(dir,{withFileTypes:true})){const p=join(dir,e.name);
 if(e.isDirectory())visit(p);else{assert(e.isFile(),'Expected an ordinary output file');const b=readFileSync(p);rows.push([relative(dist,p).split(sep).join('/'),sha(b),b.length]);}}}
visit(dist);rows.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);assert(rows.length);
const largest=rows.reduce((a,b)=>a[2]>=b[2]?a:b);
const entries=rows.map(([p,d])=>[p,d]),value=sha(JSON.stringify(entries));writeFileSync(join(out,'dist-file-sha256.json'),JSON.stringify(entries)+'\n',{mode:0o600});
receipt.staticFingerprint={value,independentlyRecomputed:value,fileCount:rows.length,totalBytes:rows.reduce((a,x)=>a+x[2],0),largest:{relativePath:largest[0],bytes:largest[2]},completeManifest:'dist-file-sha256.json'};
receipt.postBuildGitStatus=git('status','--porcelain=v1','--untracked-files=all');
save();console.log(JSON.stringify({elapsedNs:receipt.build.elapsedNs,...receipt.staticFingerprint}));
