// Four kit limits on a named distribution. Read-only: never deploy, open a browser, or rebuild dist.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {gitInventory,hash,inventory,pinned,productionInputs,under,validateLevelEnrollments,verifyCleanBuild} from './host-size-core.mjs';
import {readClosedServerSize} from './closed-server-size.mjs';
const repo=fileURLToPath(new URL('../',import.meta.url)),evidence=join(repo,'kit/evidence/host-size');
const cfg=JSON.parse(readFileSync(join(repo,'config/showcase.json'))),args=process.argv.slice(2);
let distDir=join(repo,'dist'),subject;
while(args.length){const k=args.shift(),v=args.shift();assert(v&&!v.startsWith('--'),'Expected a value for '+k);
 if(k==='--dist')distDir=resolve(v);else if(k==='--source'){assert(/^[a-f0-9]{40}$/.test(v));subject=v;}
 else throw Error('Unknown size option '+k+'. The archived --visit/--site-trace/--published-origin intake is tools/legacy-visit-diagnostics.mjs.');}
const mb=1_000_000,num=n=>n.toLocaleString('en-US'),lim={total:cfg.host.maxTotalMb*mb,file:cfg.repo.maxFileMb*mb,first:cfg.perf.firstPaintMb*mb,time:cfg.host.maxBuildMinutes*60};
const fmt=e=>String(e.message).split('\n')[0];let dist,enroll,dir,why,repoMax,failures=0;
try{dist=inventory(distDir);}catch(e){why=fmt(e);}
try{
 if(!dist)throw Error(why);const reg=JSON.parse(readFileSync(join(evidence,'enrollments.json')));
 const matches=reg.distributions.filter(e=>e.dist===dist.dist&&(!subject||e.source===subject));assert.equal(matches.length,1,'No unique measurement for this source/distribution');
 enroll=matches[0];assert.equal(productionInputs(repo),enroll.productionInputsSHA256,'Current production inputs differ; do not reuse the selected measurement');
 assert.equal(cfg.routes.site,'/');assert(/^[a-z0-9-]+$/.test(enroll.directory));dir=join(evidence,enroll.directory);
 assert(/^[a-f0-9]{40}$/.test(enroll.source)&&/^[a-f0-9]{40}$/.test(enroll.tree));
 // Shallow release checkouts need not fetch old administrative commits; the pinned
 // clean-clone proof and file-by-file product-input fingerprint still apply.
 const object=execFileSync('git',['-C',repo,'rev-parse','--is-shallow-repository'],{encoding:'utf8'}).trim();
 if(object!=='true'){
   assert.equal(execFileSync('git',['-C',repo,'rev-parse',enroll.source+'^{tree}'],{encoding:'utf8'}).trim(),enroll.tree);
   const tracked=gitInventory(repo,enroll.source);assert.equal(tracked.files,enroll.trackedFiles);assert.deepEqual(tracked.largest,enroll.largestTracked);
 }
 repoMax=enroll.largestTracked;
}catch(e){why=fmt(e);enroll=undefined;}
const line=(name,ok,msg,unresolved='HOLD')=>{console.log((ok?'PASS':unresolved)+' '+name+': '+msg);if(!ok)failures++;};
console.log('Kit hostcheck · '+(enroll?'source '+enroll.source:'source '+(subject??'not enrolled'))+' · dist '+(dist?.dist??'not measured'));
line('Whole build',!!dist&&under(dist.total,lim.total),dist?num(dist.total)+' B / < '+num(lim.total)+' B ('+dist.files+' files)':'UNKNOWN / < '+num(lim.total)+' B; '+why);
line('Largest site file',!!dist&&under(dist.largest.bytes,lim.file),dist?num(dist.largest.bytes)+' B / < '+num(lim.file)+' B · '+dist.largest.relativePath:'UNKNOWN / < '+num(lim.file)+' B; '+why);
if(repoMax)console.log('  Selected clean repository: largest tracked file '+num(repoMax.bytes)+' B · '+repoMax.relativePath+' (separate Git policy, not a fifth site-size line).');
try {
 assert(enroll,why??'Missing source evidence');const tiers=enroll.homepageLevels;
 validateLevelEnrollments(tiers,enroll.firstDownloads,cfg.perf.budgets);
 const values=enroll.firstDownloads.map(x=>{
   assert.equal(x.kind,'local-closed-server');const r=readClosedServerSize(pinned(dir,x.file,x.sha256),distDir,enroll.source,dist.dist);
   return {n:r.bytes,text:x.homepageLevel+' — ≤ '+num(r.bytes)+' B / < '+num(lim.first)+' B; '+r.kind+' for one cold visit ('+r.requests+' responses, '+r.sockets+' sockets). Source-selected level, not a browser tier stamp.'};
 });
 const ok=values.every(x=>under(x.n,lim.first)),review=values.some(x=>x.n>=lim.first&&x.n<=cfg.perf.firstPaintMb*1024**2);
 line('First download',ok,values.map(x=>x.text).join('; ')+(ok?'':review?' Decimal/binary margin: route to manager before any installation hold.':' Ceiling does not establish strict under; it is not proof of an over-limit download.'),review?'REVIEW':'HOLD');
}catch(e){line('First download',false,'UNKNOWN / < '+num(lim.first)+' B; '+fmt(e));}
try{
 assert(enroll,why??'Missing source evidence');const {seconds,ci,node,npm}=verifyCleanBuild(dir,enroll,dist,hash(readFileSync(join(repo,'package-lock.json'))));
 line('Clean build time',under(seconds,lim.time),seconds.toFixed(9)+' s / < '+num(lim.time)+' s; complete npm run build in a separate clean checkout, Node '+node+'/npm '+npm+'. Locked npm ci '+ci.toFixed(9)+' s separately.');
}catch(e){line('Clean build time',false,'UNKNOWN / < '+num(lim.time)+' s; '+fmt(e));}
console.log((failures?'RED':'GREEN')+' — '+(4-failures)+'/4 kit size lines. No visual, public-host, clinical, installation or phase approval.');
if(failures)process.exitCode=1;
