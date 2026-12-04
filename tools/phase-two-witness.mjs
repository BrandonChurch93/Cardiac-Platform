// Read back the current child process's outputs. No producer-receipt enrollment,
// historical digests, configurable success flags or replay from earlier runs.
// This file also holds what every child of the gate is started with: programs
// found by absolute path, an environment built from a fixed list, and the
// comparison of every tracked working file with HEAD.
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {accessSync,closeSync,constants,fstatSync,lstatSync,openSync,readdirSync,readFileSync,realpathSync,statSync} from 'node:fs';
import {basename,dirname,isAbsolute,join,resolve} from 'node:path';
export class NotRun extends Error {}
const hash=b=>createHash('sha256').update(b).digest('hex');
const shaPattern=/^[a-f0-9]{64}$/;
function png(bytes,sha,width,height){
  assert.match(sha,shaPattern);assert.equal(hash(bytes),sha,'Original PNG SHA-256 mismatch');
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(bytes.toString('ascii',12,16),'IHDR');
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[width,height]);
}
export function verifyObservation(name,r,pin,cfg,read){
  if(name==='determinism'){
    assert.deepEqual([r.commit,r.command,r.format,r.tier,r.fixture,r.load,r.ok,r.wallTimeHeld],
      [pin.source,name,'preview','draft','proof','normal',true,true]);
    const [a,b,c,d]=[r.previous,r.forward,r.repeat,r.fresh];
    assert.deepEqual([a.frame,b.frame,c.frame,d.frame],[19,42,19,42]);
    for(const v of [a,b,c,d]){assert.match(v.rgbaSha256,shaPattern);assert.match(v.pngSha256,shaPattern);
      assert.deepEqual([v.width,v.height],[cfg.formats.preview.width,cfg.formats.preview.height]);}
    for(const prop of ['rgbaSha256','pngSha256']){
      assert.equal(a[prop],c[prop]);assert.equal(b[prop],d[prop]);assert.notEqual(a[prop],b[prop]);
    }
    const file=read('independent-frame.png',32<<20);
    assert.equal(file.length,d.bytes);png(file,d.pngSha256,d.width,d.height);
    return 'proof fixture only (not film shots or blockout): receipt records fixed/forward/reverse/fresh and held clock; changed PNG matches receipt';
  }
  assert.equal(r.rev,pin.source);assert.equal(r.passed,true);assert.deepEqual(r.errors,[]);
  if(name==='screens'){
    assert(!r.provenance,'Derived or partial run is not the named standard check');assert.equal(r.bundleSha256,pin.dist);
    const targets=[...cfg.site.sections.map(s=>[s.code,cfg.routes.site+'#'+s.code.toLowerCase()]),...cfg.screens.map(s=>[s.code,cfg.routes.app+s.address])];
    const expected=Object.entries(cfg.layout.sizes).flatMap(([size,vp])=>targets.map(([code,path])=>({size,vp,code,path})));
    for(const n of [r.expected,r.captured,r.clean,r.attempted,r.rows.length])assert.equal(n,expected.length);
    for(const [i,t] of expected.entries()){
      const x=r.rows[i],name=t.size+'/'+t.code+'.png';
      assert.deepEqual([x.size,x.code,x.path,x.viewport,x.png,x.faults],[t.size,t.code,t.path,t.vp,name,[]]);
      png(read(name,48<<20),x.sha256,t.vp.width,t.vp.height);
    }
    return expected.length+' changed screen PNGs match the complete, clean audit';
  }
  assert.equal(name,'guided');assert(!r.failure);
  const g=cfg.guidedCase,route=code=>cfg.routes.app+cfg.screens.find(s=>s.code===code).address;
  assert.deepEqual(r.obs.routes.map(s=>[s.code,s.path]),g.steps.flatMap(s=>s.screens.map(c=>[c,route(c)])));
  assert.deepEqual(r.obs.captions,g.steps.map(s=>s.caption));
  assert(Math.abs(r.activeMs-g.seconds*1000)<=g.toleranceSeconds*1000);
  assert.deepEqual(r.viewport,cfg.layout.sizes.phone);assert.equal(r.workers.length,2);
  for(const a of [r.outside,r.downloads,r.downloadFiles,r.requestsOtherThanRead])assert.deepEqual(a,[]);
  assert.deepEqual(r.pictures.map(p=>p.file),['phone-guided-chart.png','phone-guided-before-after.png']);
  for(const p of r.pictures)png(read(p.file,24<<20),p.sha256,r.viewport.width,r.viewport.height);
  return 'timed route in changed audit; both changed guide PNGs match its hashes';
}
// Check each existing directory component even when a leaf doesn't exist yet.
function plainDirs(dir,seen){
  if(seen?.has(dir))return;
  if(dirname(dir)!==dir)plainDirs(dirname(dir),seen);
  const s=lstatSync(dir,{throwIfNoEntry:false});if(s)assert(s.isDirectory(),'Redirected or non-directory path: '+dir);
  seen?.add(dir);
}
const flags=constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK;

// ---- Producer files: was this file written in this run? ----
// Hash and stat through one held read-only descriptor, opened without following
// a symlink; regular files only; the path must still name the same device and
// inode after the read. The snapshot keeps its descriptor open until close(), so
// an inode number cannot be reused for a new file while the old one is held.
function capture(root,name,max,allowAbsent){
  assert(typeof name==='string'&&!isAbsolute(name)&&!name.split(/[\\/]/).some(s=>!s||s==='.'||s==='..'),'Invalid producer path');
  const f=join(root,name);plainDirs(dirname(f));
  let fd;
  try{
    try{fd=openSync(f,flags);}catch(e){if(allowAbsent&&e.code==='ENOENT')return null;throw e;}
    const stat=fstatSync(fd,{bigint:true});
    assert(stat.isFile()&&stat.size<=BigInt(max)&&(allowAbsent||stat.size>0n),'Invalid producer file size/type: '+name);
    assert.equal(realpathSync(f),f,'Redirected producer file: '+name);
    const bytes=readFileSync(fd),after=fstatSync(fd,{bigint:true}),pathStat=lstatSync(f,{bigint:true});
    assert(stat.dev===pathStat.dev&&stat.ino===pathStat.ino&&stat.size===BigInt(bytes.length)&&
      stat.size===after.size&&stat.ctimeNs===after.ctimeNs&&stat.mtimeNs===after.mtimeNs,'Unstable producer file: '+name);
    return {fd,stat,bytes,digest:hash(bytes)};
  }catch(e){if(fd!==undefined)closeSync(fd);throw e;}
}
// Returns why a file counts as written in this run, or null when nothing shows
// it. A file's times are compared only with the same file's earlier snapshot,
// never with the process clock. ctime is not consulted: chmod, rename, a hard
// link or a metadata sync moves it without one byte being written.
export function writtenInRun(before,after){
  if(before===null)return 'created';
  const a=before.stat,b=after.stat;
  if(a.dev!==b.dev||a.ino!==b.ino)return 'replaced';
  if(before.digest!==after.digest)return 'bytes changed';
  if(b.mtimeNs>a.mtimeNs)return 'rewritten';
  return null;
}
export const notProven=n=>'Not provably written in this run: '+n+' (same file, same bytes, and its modification time is not later than before the command). A fresh clone or a fresh output directory settles it.';
export function captureOutputs(root,files){
  const prior=new Map();
  const close=()=>{for(const entry of prior.values())if(entry!==null)closeSync(entry.fd);prior.clear();};
  try{
    for(const [name,max] of files){
      assert(!prior.has(name),'Duplicate producer output: '+name);
      const snap=capture(root,name,max,true);if(snap)delete snap.bytes;
      prior.set(name,snap);
    }
    return {root,prior,close,how:{}};
  }catch(e){close();throw e;}
}
export function newOutputReader({root,prior,how={}}){
  return (n,max)=>{
    assert(prior.has(n),'No prelaunch snapshot for producer file: '+n);
    const after=capture(root,n,max,false);
    try{
      const why=writtenInRun(prior.get(n),after);
      assert(why,notProven(n));how[n]=why;
      return after.bytes;
    }finally{closeSync(after.fd);}
  };
}
const tally=how=>{const c={};for(const w of Object.values(how))c[w]=(c[w]??0)+1;return Object.entries(c).map(([w,n])=>n+' '+w).join(', ');};

// ---- The built distribution ----
const distCap=128<<20;
function distNames(root){
  plainDirs(root);if(!lstatSync(root,{throwIfNoEntry:false}))return [];
  function walk(rel){
    return readdirSync(join(root,rel),{withFileTypes:true}).flatMap(e=>{
      const path=join(rel,e.name);
      if(e.isDirectory())return walk(path);
      assert(e.isFile(),'Non-regular build output: '+path);return [path];
    });
  }
  return walk('').sort();
}
const fingerprintOf=pairs=>hash(JSON.stringify(pairs));
export function prepareBuild(dir='dist'){
  const root=resolve(dir);
  return captureOutputs(root,distNames(root).map(n=>[n,distCap]));
}
// Every file of the distribution, not only the entry point, must be written by
// this build. The fingerprint is the ordered list of names and content hashes.
export function readBuild(q){
  const names=distNames(q.root),read=newOutputReader(q);
  assert(names.includes('index.html'),'Missing built entry point');
  // The prelaunch walk covered the whole directory: new names were absent.
  for(const n of names)if(!q.prior.has(n))q.prior.set(n,null);
  const pairs=names.map(n=>[n,hash(read(n,distCap))]);
  return {fingerprint:fingerprintOf(pairs),index:pairs.find(([n])=>n==='index.html')[1],files:names.length,how:tally(q.how)};
}
// Same value as readBuild's fingerprint, read again through no-follow
// descriptors. Used before and after every check that uses the distribution.
export function distFingerprint(dir='dist'){
  const root=resolve(dir),names=distNames(root);
  assert(names.includes('index.html'),'Missing built entry point');
  return fingerprintOf(names.map(n=>{const c=capture(root,n,distCap,false);closeSync(c.fd);return [n,c.digest];}));
}

// ---- Browser checks ----
// The record carries its own clock reading. It is compared with the start and
// finish of the child that wrote it. This is a time inside the JSON, not a file time.
export function timeWindow(iso,start,finish){
  const t=typeof iso==='string'?Date.parse(iso):NaN;assert(Number.isFinite(t)&&t>=start&&t<=finish,'Receipt timestamp outside this invocation');
}
export function producerFiles(name,cfg){
  if(name==='guided')return [['audit.json',20<<20],['phone-guided-chart.png',24<<20],['phone-guided-before-after.png',24<<20]];
  if(name==='determinism')return [['determinism.json',20<<20],['independent-frame.png',32<<20]];
  assert.equal(name,'screens');
  return [['audit.json',20<<20],...Object.keys(cfg.layout.sizes).flatMap(size=>[...cfg.site.sections,...cfg.screens].map(s=>[size+'/'+s.code+'.png',48<<20]))];
}
export function prepareObservation(name,dir,cfg){
  return captureOutputs(resolve(dir),producerFiles(name,cfg));
}
export function readObservation(name,q,cfg,pin,start,finish){
  const read=newOutputReader(q);
  const r=JSON.parse(read(name==='determinism'?'determinism.json':'audit.json',20<<20));
  timeWindow(name==='determinism'?r.at:r.started,start,finish);
  if(name!=='determinism')timeWindow(name==='guided'?r.finished:r.at,start,finish);
  if(name==='determinism')assert.equal(r.distSha256,pin.index,'Wrong captured distribution entry');
  const detail=verifyObservation(name,r,pin,cfg,read);
  // verifyObservation read every file the record names; require the whole roster.
  for(const n of q.prior.keys())assert(Object.hasOwn(q.how,n),'Producer file not read back: '+n);
  return detail+' ('+tally(q.how)+')';
}

// ---- Programs and environment for every child ----
// Nothing is looked up through the caller's PATH. node is the binary running
// the gate; npm is the npm-cli.js installed beside it; git, sh and ffprobe come
// from the fixed directories below.
export const systemPath=Object.freeze(['/usr/local/bin','/usr/bin','/bin']);
export const callerVariables=Object.freeze(['HOME']);
// git reads no user or system config in the gate or in any child. The
// repository's own .git/config is still read.
export const fixedVariables=Object.freeze({GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_SYSTEM:'/dev/null',GIT_CONFIG_NOSYSTEM:'1',
  GIT_NO_REPLACE_OBJECTS:'1',NO_COLOR:'1'});
// The kit's browser. No environment variable can select another one.
export const browserPath='/opt/pplx-chromium/chrome';
export function browserVersion(programs,env){
  if(!runnable(browserPath))return 'not found at '+browserPath+' (browser checks will not run)';
  const r=spawnSync(browserPath,['--version'],{encoding:'utf8',timeout:60000,env});
  return browserPath+' '+(r.status===0&&r.stdout.trim()?r.stdout.trim().split('\n')[0]:'gave no version line');
}
export const scriptShell='/bin/sh';
const shadowNames=['node','npm','npx','git','sh','python3','ffmpeg','ffprobe'];
const runnable=p=>{try{if(!statSync(p).isFile())return false;accessSync(p,constants.X_OK);return true;}catch{return false;}};
const onSystemPath=name=>systemPath.map(d=>join(d,name)).find(runnable)??null;
export function resolvePrograms(execPath=process.execPath){
  assert(isAbsolute(execPath),'node path is not absolute');
  const node=realpathSync(execPath),bin=dirname(node);
  let npm=null;
  for(const c of [join(dirname(execPath),'npm'),join(bin,'npm'),join(bin,'..','lib','node_modules','npm','bin','npm-cli.js')]){
    try{npm=realpathSync(c);break;}catch(e){if(e.code!=='ENOENT')throw e;}
  }
  if(!npm)throw new NotRun('npm not found beside '+node+'; the gate does not search PATH for it');
  assert(basename(npm)==='npm-cli.js'&&lstatSync(npm).isFile(),'npm beside node is not npm-cli.js: '+npm);
  const home=dirname(dirname(npm));
  assert(!lstatSync(join(home,'npmrc'),{throwIfNoEntry:false}),'This npm carries a built-in npmrc, which the gate cannot switch off: '+join(home,'npmrc'));
  assert(runnable(scriptShell),'No '+scriptShell);
  const git=onSystemPath('git');if(!git)throw new NotRun('git not found in '+systemPath.join(', '));
  return Object.freeze({node,npm,npmVersion:JSON.parse(readFileSync(join(home,'package.json'),'utf8')).version,
    git,ffprobe:onSystemPath('ffprobe'),path:[...new Set([bin,...systemPath])].join(':')});
}
// The complete environment of a child. Only the names in callerVariables are
// copied from the caller; npm then adds its own npm_* variables.
export function childEnv(programs,caller=process.env){
  const env={PATH:programs.path,...fixedVariables};
  for(const k of callerVariables)if(typeof caller[k]==='string'&&caller[k])env[k]=caller[k];
  return env;
}
// Command-line flags outrank npm's environment variables and every npmrc. The
// user and global config are pointed at two names inside this run's new
// directory, which the gate never writes.
export const npmFlags=runDir=>['--script-shell='+scriptShell,'--node-options=',
  '--userconfig='+join(resolve(runDir),'no-npm-user-config'),'--globalconfig='+join(resolve(runDir),'no-npm-global-config'),
  '--ignore-scripts','--no-update-notifier'];
export function startChild(programs,env,kind,args,{runDir,timeout,cwd}={}){
  assert(kind==='npm'||kind==='node','Unknown child kind');
  if(kind==='npm')for(const n of ['no-npm-user-config','no-npm-global-config'])
    assert(!lstatSync(join(resolve(runDir),n),{throwIfNoEntry:false}),'npm config stand-in exists: '+n);
  return spawnSync(programs.node,kind==='npm'?[programs.npm,...npmFlags(runDir),...args]:args,
    {encoding:'utf8',timeout,maxBuffer:24<<20,env,cwd});
}
// npm puts node_modules/.bin of the checkout and of every directory above it
// in front of PATH. None of them may carry a program the checks call by name,
// and no project npmrc may sit beside package.json.
export function refuseLocalOverrides(root){
  assert(!lstatSync(join(root,'.npmrc'),{throwIfNoEntry:false}),'A project .npmrc is present; remove it or use a fresh clone');
  for(const n of ['vite','vitest'])
    if(!lstatSync(join(root,'node_modules','.bin',n),{throwIfNoEntry:false}))throw new NotRun('node_modules/.bin/'+n+' is missing; run npm ci');
  for(let d=root;;d=dirname(d)){
    for(const n of shadowNames)assert(!lstatSync(join(d,'node_modules','.bin',n),{throwIfNoEntry:false}),
      'A local '+n+' would run instead of the resolved one: '+join(d,'node_modules','.bin',n));
    if(dirname(d)===d)break;
  }
}
let live;
export const kit=()=>live??=(()=>{const programs=resolvePrograms();return {programs,env:childEnv(programs)};})();
export const gitBytes=(args,cwd)=>execFileSync(kit().programs.git,['--no-replace-objects',...args],{cwd,env:kit().env,maxBuffer:64<<20});

// ---- Tracked files against HEAD ----
// git status trusts the index: a file marked assume-unchanged or skip-worktree
// and then edited shows nothing. So refuse those bits, refuse untracked files
// that only a private exclude list hides, and hash the working bytes of every
// tracked file against its blob in HEAD.
export function refuseIndexBits(root,git=gitBytes){
  for(const e of git(['ls-files','-v','-z'],root).toString('utf8').split('\0').filter(Boolean)){
    const tag=e[0],path=e.slice(2);
    assert(tag.toUpperCase()!=='S','skip-worktree bit set: '+path);
    assert(tag===tag.toUpperCase(),'assume-unchanged bit set: '+path);
    assert(tag==='H','Unexpected index state '+tag+': '+path);
  }
}
export function workingFilesEqualHead(root,git=gitBytes){
  const algorithm=git(['rev-parse','--show-object-format'],root).toString().trim()==='sha256'?'sha256':'sha1';
  const entries=git(['ls-tree','-r','-z','HEAD'],root).toString('utf8').split('\0').filter(Boolean),seen=new Set();
  for(const entry of entries){
    const tab=entry.indexOf('\t'),[mode,type,id]=entry.slice(0,tab).split(' '),path=entry.slice(tab+1),f=join(root,path);
    assert(type==='blob'&&(mode==='100644'||mode==='100755'),'Not a regular tracked file: '+path);
    plainDirs(dirname(f),seen);
    let fd;try{fd=openSync(f,flags);}catch(e){throw Error('Working file missing or not a regular file: '+path+' ('+e.code+')');}
    try{
      const stat=fstatSync(fd);assert(stat.isFile(),'Working file is not a regular file: '+path);
      assert.equal(Boolean(stat.mode&0o100),mode==='100755','Working file mode differs from HEAD: '+path);
      const b=readFileSync(fd);
      assert.equal(createHash(algorithm).update('blob '+b.length+'\0').update(b).digest('hex'),id,'Working file differs from HEAD: '+path);
    }finally{closeSync(fd);}
  }
  return entries.length;
}
export function checkoutEqualsHead(root=process.cwd(),git=gitBytes){
  const text=(...a)=>git(a,root).toString('utf8').replace(/\n$/,'');
  assert.equal(realpathSync(text('rev-parse','--show-toplevel')),realpathSync(root),'Run the gate from the top of the checkout');
  const head=text('rev-parse','HEAD');assert.match(head,/^[a-f0-9]{40,64}$/);
  refuseIndexBits(root,git);
  assert.equal(text('status','--porcelain','--untracked-files=all'),'','Use a clean checkout: tracked edits and untracked source are not eligible');
  assert.equal(text('ls-files','--others','--exclude-per-directory=.gitignore','-z'),'','Untracked files hidden by a private exclude list');
  const files=workingFilesEqualHead(root,git);
  assert.equal(text('rev-parse','HEAD'),head,'HEAD moved during the comparison');
  return {head,files};
}
