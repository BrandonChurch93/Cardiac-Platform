// Offline reconstruction of the targeted 852b2f0 evidence, not the broad
// screen sweep or the timed guide. A frozen product and actual PNGs/JSON
// are required. No browser, canvas or capture is invoked here.
import assert from 'node:assert/strict';
import {execFileSync as exec} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,mkdtempSync,readFileSync as read,rmSync,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import {staticFingerprint} from './static-fingerprint.mjs';
const product=resolve(process.argv[2]??'.');
const root=resolve(process.argv[3]??'out/work/phase-2-evidence/dialog-852b2f0');
const revision='852b2f0d20cc6a540f9bf254e2a53554dde844f4';
const bundle='a96e0b79a5748429816c21452b241b004950d6b376cde9ce15f034b89fd8f8a5';
const route='737a61e3115e7a430e1f8e10a994b316fe74d23f',manual='bde08cf91a568a25a5e64a03c8e4ca14f787643d';
const rgDir='src/scenes/route-audit',caseDir='src/scenes/manual-case-audit/dialog-return';
const sha=b=>createHash('sha256').update(b).digest('hex');
const object=(commit,path)=>exec('git',['show',`${commit}:${path}`]);
const confirm=(b,h,n)=>assert.equal(sha(b),h,n);
assert.equal(staticFingerprint(join(product,'dist')),bundle,'Wrong built visitor');
assert.equal(exec('git',['-C',product,'diff','--name-only',revision,'--','src/app','src/ui','src/copy','src/site','src/world/heart','src/engine/index.mjs','src/engine/wall.json'],{encoding:'utf8'}),'','Product inputs differ from the independently visited revision');
const base=resolve('out/work');
mkdirSync(base,{recursive:true});
const scratch=mkdtempSync(join(base,'safe-evidence-read-'));
try{
  const run=(commit,folder,script,dir)=>{
    const file=join(scratch,script);
    write(file,object(commit,`${folder}/${script}`));
    return exec(process.execPath,[file,dir],{maxBuffer:8<<20});
  };
  // These readers decode glyph, ring and chart pixels, confirm the real
  // click/Enter/Escape/Tab results, and compare the raw gesture records.
  for(const [script,dir,raw,expected] of [
    ['safe-chip-reader.mjs','route-smoke','sticky-reader.json','86745a0b0efdb6f1b765d258f4e1356008988a4d71fc0888fc4ce1f48bba616f'],
    ['dialog-first-reader.mjs','route-targets','first-reader.json','33d72078c46b5f18494fbb7fedb14efe25f9d0941e4be0edbb87a85e4e1f189e'],
    ['dialog-fit-reader.mjs','route-targets/fit-poses','../fit-reader.json','6f06eb40c84d9b243680b1927e84f35ee52849eaa3e558f7bf9ccdaebf5fbb1f']
  ]){
    const dirPath=join(root,dir),rebuilt=run(route,rgDir,script,dirPath);
    confirm(rebuilt,expected,script);
    assert(rebuilt.equals(read(join(dirPath,raw))),`Rebuilt bytes differ for ${raw}`);
    const r=JSON.parse(rebuilt);assert(r.passed);assert.equal(r.bundle,bundle);
    assert.equal(r.pin,revision);
  }
  // The independent manual reader derives new outputs in scratch only. Its
  // immutable Git objects, not a local edited receipt, are the comparators.
  const raw=join(root,'manual-full/raw');
  for(const [script,file,expected] of [
    ['bind-safe.mjs','safe-natives.json','c2dcd665f3bcbc7e7587191a9ef58209c3bb50b35d2b146880f845d5f4914bd9'],
    ['bind-safe-support.mjs','safe-support.json','82002f7c66c87e1d2142f43e2a4eab3eefa6f3d7bb14ccddd48fc4fd73fe789e']
  ]){
    run(manual,caseDir,script,raw);
    const b=read(join(scratch,file));confirm(b,expected,file);
    assert(b.equals(object(manual,`${caseDir}/${file}`)),`Independent result differs: ${file}`);
  }
  console.log('852b2f0 targeted checks: independent native sticky/focus, first-entry and chart-fit readers, matched 23e/852 manual checks and four real signed handoffs verified. The TW-4 outline observation remains separate. This does not certify the broad sweep, timed guide or Phase 1.');
}finally{rmSync(scratch,{recursive:true,force:true});}
