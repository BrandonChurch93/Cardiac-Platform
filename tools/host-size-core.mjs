import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync,lstatSync,readFileSync,readdirSync} from 'node:fs';
import {basename,join} from 'node:path';
import {distInventory} from './closed-server-size.mjs';
export const hash=b=>createHash('sha256').update(b).digest('hex');
const textOrder=(a,b)=>a<b?-1:a>b?1:0;
export function inventory(dir) {
 const {dist,map}=distInventory(dir),entries=[...map].map(([p,v])=>[p,v.sha256]);
 assert(entries.length,'Empty distribution');assert(map.has('index.html'),'No site entry');
 let total=0,largest={bytes:-1,relativePath:''};
 for(const [p,v] of map){total+=v.bytes;assert(Number.isSafeInteger(total));if(v.bytes>largest.bytes)largest={bytes:v.bytes,relativePath:p};}
 return {dist,entries,files:map.size,total,largest};
}
// The selected production recipe: prohibit silently carrying forward a size or tier
// measurement when actual input bytes change, including an untracked public asset.
const buildDirs=['src','config','cut','parts','public','references/approved'];
const rootFiles=['index.html','package.json','package-lock.json','vercel.json','vite.config.ts',
 'tools/validate.mjs','tools/credits.mjs','tools/route-files.mjs','tools/hosted-heart.mjs',
 'tools/first-site-document.mjs','tools/first-heart-assets.mjs','tools/pack-heart-fields.mjs'];
export function productionInputs(repo) {
 const paths=[];
 function add(rel){const p=join(repo,rel),s=lstatSync(p);
   if(s.isDirectory()){for(const n of readdirSync(p))add(rel+'/'+n);}
   else {assert(s.isFile(),'Non-regular production input: '+rel);paths.push(rel);}}
 for(const d of buildDirs)if(existsSync(join(repo,d)))add(d);
 for(const p of rootFiles)add(p);
 for(const n of readdirSync(repo)){
   if(/^\.env(?:$|\.)/.test(n)&&n!=='.env.example')throw Error('Local environment override: source scope needs review'); // do not read it
   if(/^(?:vite\.config\.|postcss\.config\.|tsconfig.*\.json$|\.npmrc$)/.test(n)&&!paths.includes(n))add(n);
 }
 return hash(JSON.stringify(paths.sort(textOrder).map(p=>[p,hash(readFileSync(join(repo,p)))])));
}
export function gitInventory(repo,revision) {
 assert(/^(?:[0-9a-f]{40}|HEAD)$/.test(revision));
 const rows=execFileSync('git',['-C',repo,'ls-tree','-rlz','--full-tree',revision],{maxBuffer:64e6})
   .toString('utf8').split('\0').filter(Boolean);
 let largest={bytes:-1,relativePath:''};
 for(const row of rows){const i=row.indexOf('\t'),size=/^[0-7]+ blob [0-9a-f]{40,64}\s+(\d+)$/.exec(row.slice(0,i));
   assert(i>=0&&size,'Unsupported tracked entry in clean checkout');const n=Number(size[1]);assert(Number.isSafeInteger(n));
   if(n>largest.bytes)largest={relativePath:row.slice(i+1),bytes:n};}
 assert(rows.length);return {files:rows.length,largest};
}
export function pinned(directory,filename,digest) {
 assert(filename===basename(filename)&&!['.','..'].includes(filename)&&/^[a-f0-9]{64}$/.test(digest),'Invalid evidence enrollment');
 const path=join(directory,filename);assert(lstatSync(path).isFile(),'Non-regular evidence: '+filename);
 const bytes=readFileSync(path);assert.equal(hash(bytes),digest,'Kept evidence differs: '+filename);return bytes;
}
export function duration(record,command) {
 assert.deepEqual(record.command,command);assert.equal(record.exitCode,0);assert.equal(record.signal,null);assert.equal(record.error,null);
 const fields=[record.startMonotonicNs,record.endMonotonicNs,record.elapsedNs];assert(fields.every(v=>typeof v==='string'&&/^\d{1,24}$/.test(v)));
 const [a,b,ns]=fields.map(BigInt);assert(b>a&&b-a===ns&&ns<=BigInt(Number.MAX_SAFE_INTEGER),'Invalid measured process interval');
 assert.equal(record.elapsedMs,Number(ns)/1e6);return Number(ns)/1e9;
}
export function under(value,limit){assert(Number.isFinite(value)&&value>=0&&Number.isFinite(limit)&&limit>0);return value<limit;}
export function validateLevelEnrollments(tiers,downloads,budgets){
 assert(Array.isArray(tiers)&&tiers.length&&new Set(tiers).size===tiers.length&&tiers.every(t=>Object.hasOwn(budgets,t)),'Invalid reachable homepage-level enrollment');
 assert.deepEqual(downloads.map(x=>x.homepageLevel).sort(),[...tiers].sort(),'No distinct measurement for every offered homepage level');
 assert.equal(new Set(downloads.map(x=>x.sha256)).size,tiers.length,'One visit cannot stand in for two offered homepage levels');
}
export function verifyCleanBuild(directory,enroll,dist,lockDigest) {
 const files=enroll.cleanFiles;
 const raw=f=>pinned(directory,f,files[f]),r=JSON.parse(raw('clean-clone-receipt.json')),s=r.source;
 if(files['witness.mjs'])raw('witness.mjs'); // retain and authenticate the timing recipe, not just a scalar
 assert.equal(r.schemaVersion,1);assert.equal(s.selectedRevision,enroll.source);assert.equal(s.head,enroll.source);
 assert.equal(s.tree,enroll.tree);assert.equal(s.packageLockSha256,lockDigest);assert.equal(r.preBuild.packageLockSha256,lockDigest);
 assert.equal(s.trackedFileCount,enroll.trackedFiles);assert.equal(s.allTrackedPathsPresent,true);assert.equal(s.fullTrackedCheckout,true);
 assert.equal(s.statusInitial,'');assert.equal(s.nodeModulesInitiallyAbsent,true);assert.equal(r.preBuild.gitStatus,'');assert.equal(r.postBuildGitStatus,'');
 for(const x of [s.initialCachePresence,r.preBuild.cachePresence]){
   assert(x&&['dist','.vite','node_modules/.vite','node_modules/.vite-temp','node_modules/.cache/vite'].every(k=>x[k]===false));
 }
 const ci=duration(r.dependencyInstall,['npm','ci']),seconds=duration(r.build,['npm','run','build']);
 assert(BigInt(r.dependencyInstall.endMonotonicNs)<=BigInt(r.build.startMonotonicNs));
 for(const [row,filename] of [[r.dependencyInstall,'npm-ci.log'],[r.build,'npm-run-build.log']]){
   assert.equal(row.rawCombinedStdoutStderr,filename);const log=raw(filename);assert(log.length&&hash(log)===row.rawLogSha256);
 }
 const f=r.staticFingerprint;assert.equal(f.completeManifest,'dist-file-sha256.json');
 assert.deepEqual(JSON.parse(raw(f.completeManifest)),dist.entries,'The clean checkout output does not match the checked distribution');
 assert.equal(f.value,dist.dist);assert.equal(f.independentlyRecomputed,dist.dist);assert.equal(f.fileCount,dist.files);
 assert.equal(f.totalBytes,dist.total);assert.deepEqual(f.largest,dist.largest);
 return {seconds,ci,node:r.environment.node,npm:r.environment.npm};
}
