import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,openSync,closeSync,unlinkSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {signedJSON} from '../trust.mjs';
import {exactInputs} from './identity.mjs';
import {booked} from './booking.mjs';
import {subject,dist,profile,laneLock,browserExecutable} from '../platform.mjs';
export {subject,dist};
export const sha=b=>createHash('sha256').update(b).digest('hex'),local=p=>import(pathToFileURL(resolve(p)));
export const cfg=()=>JSON.parse(readFileSync('config/showcase.json')),floorSource='ac72bea2474069b6a1c27ce5a7460eb1f80b4089d457f34694695fd516e45605';
export async function preflight(){
 assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),subject);
 if(profile==='integrated')exactInputs();
 for(const p of ['tools/static-fingerprint.mjs','src/scenes/visitor-budget/telemetry.mjs','src/core/visitor.ts','src/core/visitor-runtime.ts','src/core/visitorFloor.ts','src/world/heart/index.ts','src/world/heart/atlas-scene.ts','tools/hosted-heart.mjs','config/showcase.json','src/world/room/heart-floor.ts']){
 assert.deepEqual(readFileSync(p),execFileSync('git',['show',subject+':'+p]));}
 assert.equal((await local('tools/static-fingerprint.mjs')).staticFingerprint(),dist);assert.equal(sha(readFileSync('src/world/room/heart-floor.ts')),floorSource);
 const s4=cfg().site.sections.find(s=>s.code==='S-4');assert.equal(s4.heartState,'wave');assert.equal(s4.opensOn,undefined);
 assert.deepEqual(cfg().perf.tiers.find(t=>t.id==='balanced').samples,1);
 execFileSync('sha256sum',['--check','MANIFEST.sha256'],{cwd:'references/approved'});return {subject,dist,mode:'NO DRAW',site:{screen:'',section:'S-4',heartState:'wave'}};
}
// No executable render path until an external slot authorization is supplied. The operator
// must obtain the lead-issued file, not manufacture one. Empty/expired/wrong-job authorizations reject.
export function acquire(scope){const [op,arg,token]=process.argv.slice(2);
 if(!op||op==='--preflight')return null;
 assert.equal(profile,'integrated','historical profile is replay/preflight only');browserExecutable();
 if(op==='--booked')return booked(scope,arg,token,laneLock());
 assert.equal(op,'--authorized');assert(arg&&token&&process.argv.length===5,'requires --authorized OUTPUT NEW_APPROVAL_FILE');
 const auth=signedJSON(token);assert(process.env.CARDIAC_QA_APPROVER_LABEL);assert.equal(auth.issuer,process.env.CARDIAC_QA_APPROVER_LABEL);assert.equal(auth.decision,'exclusive native slot released');
 assert.equal(auth.subject,subject);assert.equal(auth.dist,dist);assert.equal(auth.scope,scope);assert(auth.nonce?.length>=16);
 assert(Number.isFinite(Date.parse(auth.from))&&Number.isFinite(Date.parse(auth.until)));const now=Date.now();
 const maxMs={'ordinary-probe':240000,'ordinary-wide-floor':120000,'ordinary-gallery':60000}[scope];
 assert(maxMs&&Date.parse(auth.from)<=now&&now<Date.parse(auth.until)&&Date.parse(auth.until)-Date.parse(auth.from)<=maxMs);
 const lk=laneLock();const fd=openSync(lk,'wx');
 try{closeSync(openSync(arg,'wx'));closeSync(openSync(token+'.consumed','wx'));}catch(e){closeSync(fd);unlinkSync(lk);throw e;}
 const timer=setTimeout(()=>process.emit('SIGTERM'),Date.parse(auth.until)-now);
 process.once('SIGTERM',()=>{process.exitCode=2;process.exit(2)});process.once('exit',()=>{clearTimeout(timer);closeSync(fd);unlinkSync(lk)});
 return arg;
}
