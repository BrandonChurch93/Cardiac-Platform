import {expect,it} from 'vitest';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {duration,hash,pinned,under,validateLevelEnrollments,verifyCleanBuild} from './host-size-core.mjs';
const base=fileURLToPath(new URL('../kit/evidence/host-size/',import.meta.url));
const enroll=JSON.parse(readFileSync(join(base,'enrollments.json'))).distributions.find(x=>x.directory==='selected-2c72b0e');
const directory=join(base,enroll.directory),read=n=>JSON.parse(readFileSync(join(directory,n)));
const record=read('clean-clone-receipt.json'),f=record.staticFingerprint;
const dist={entries:read('dist-file-sha256.json'),dist:f.value,files:f.fileCount,total:f.totalBytes,largest:f.largest};
const lock=record.source.packageLockSha256;
it('is strictly under all four configured limits; equality is never a pass',()=>{
 for(const limit of [500_000_000,95_000_000,5_000_000,900]){
  expect(under(limit-1,limit)).toBe(true);expect(under(limit,limit)).toBe(false);expect(under(limit+1,limit)).toBe(false);
 }
 for(const v of [null,undefined,-1,NaN,Infinity])expect(()=>under(v,900)).toThrow();
});
it('recomputes the measured process duration and authenticates its original output manifest, runner and logs',()=>{
 const facts=verifyCleanBuild(directory,enroll,dist,lock);
 expect(facts.seconds).toBe(Number(BigInt(record.build.endMonotonicNs)-BigInt(record.build.startMonotonicNs))/1e9);
 expect(facts.ci).toBe(Number(BigInt(record.dependencyInstall.endMonotonicNs)-BigInt(record.dependencyInstall.startMonotonicNs))/1e9);
});
it('rejects a swapped commit, tree, lockfile, revised output, forged upstream digest and missing file',()=>{
 const bad='0'.repeat(64);
 for(const [e,d,l] of [[{...enroll,source:'0'.repeat(40)},dist,lock],[{...enroll,tree:'0'.repeat(40)},dist,lock],
  [enroll,{...dist,files:dist.files+1},lock],[enroll,{...dist,entries:dist.entries.slice(1)},lock],[enroll,dist,bad],
  [{...enroll,cleanFiles:{...enroll.cleanFiles,'npm-run-build.log':bad}},dist,lock]]) {
  expect(()=>verifyCleanBuild(directory,e,d,l)).toThrow();
 }
 expect(()=>pinned(directory,'not-a-real-receipt.json',bad)).toThrow();
});
it('does not accept a Vite-only timer, a rounded/forged interval, or an unsuccessful subprocess',()=>{
 for(const changes of [{command:['vite','build']},{elapsedMs:1},{elapsedNs:'1'},{endMonotonicNs:'0'},
  {startMonotonicNs:'-1'},{exitCode:1},{signal:'SIGTERM'},{error:'stopped'}])
  expect(()=>duration({...record.build,...changes},['npm','run','build'])).toThrow();
});
it('cannot reuse one visit for a newly offered level, invent a level, or silently count the probe levels',()=>{
 const budgets={low:{},balanced:{},high:{},ultra:{}},d=enroll.firstDownloads;
 expect(()=>validateLevelEnrollments(['balanced'],d,budgets)).not.toThrow();
 expect(()=>validateLevelEnrollments(['balanced','low'],d,budgets)).toThrow();
 expect(()=>validateLevelEnrollments(['balanced','low'],[...d,{...d[0],homepageLevel:'low'}],budgets)).toThrow();
 expect(()=>validateLevelEnrollments(['full'],[{...d[0],homepageLevel:'full'}],budgets)).toThrow();
});
it('an unenrolled directory still prints both disk measurements but never borrows the first download or build time',()=>{
 const d=mkdtempSync(join(tmpdir(),'cardiac-host-size-test-'));
 try{
  writeFileSync(join(d,'index.html'),'not the enrolled distribution');
  const run=spawnSync(process.execPath,[fileURLToPath(new URL('./hostcheck.mjs',import.meta.url)),'--dist',d],{encoding:'utf8'});
  expect(run.status).toBe(1);expect(run.stdout).toContain('PASS Whole build:');expect(run.stdout).toContain('PASS Largest site file:');
  expect(run.stdout).toContain('HOLD First download: UNKNOWN');expect(run.stdout).toContain('HOLD Clean build time: UNKNOWN');
  expect(run.stdout).toContain('2/4');expect(hash(readFileSync(join(d,'index.html')))).not.toBe(enroll.dist);
 }finally{rmSync(d,{recursive:true,force:true});}
});
