// Explicit private fixture test: CARDIAC_CURRENT_SCREEN_ROOT must point to retained native evidence.
// Only scratch copies are modified. No browser, image generation, or product edits.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync as read,writeFileSync as write,copyFileSync,linkSync,symlinkSync,unlinkSync,rmSync,realpathSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';import {tmpdir} from 'node:os';
import {replayCurrentNative,guardScreenAggregate} from './current-screen-witness.mjs';
const product=realpathSync('.'),evidence=realpathSync(process.env.CARDIAC_CURRENT_SCREEN_ROOT),scratch=mkdtempSync(join(tmpdir(),'screen-negative-'));
const fresh=(name)=>{const dir=join(scratch,name);mkdirSync(dir);for(const s of ['standard','fold']){
 const sd=join(dir,s);mkdirSync(sd);const raw=join(evidence,s,'audit.json');copyFileSync(raw,join(sd,'audit.json'));
 for(const r of JSON.parse(read(raw)).rows){const p=join(sd,r.png);mkdirSync(dirname(p),{recursive:true});try{linkSync(join(evidence,s,r.png),p);}catch(e){if(e.code!=='EXDEV')throw e;copyFileSync(join(evidence,s,r.png),p);}}
 }return dir;};
const git=(cwd,...args)=>execFileSync('git',['-C',cwd,...args],{stdio:'pipe'});const run=dir=>replayCurrentNative(product,dir);
function sparseFixture(dir,revision){
 // These checks need the verifier, application inputs and ordinary receipts, not
 // hundreds of megabytes of historical draft art in every scratch checkout.
 git(product,'worktree','add','-q','--detach','--no-checkout',dir,revision);
 git(dir,'sparse-checkout','init','--cone');
 git(dir,'sparse-checkout','set','tools','src','config','kit','references/approved','parts','cut','review','out/kept');
 git(dir,'checkout','-q','--detach');
}
test('current native binding and aggregate refusal',async t=>{
 try{
  await t.test('independently reviewed reports: every original + three actual phone findings observations',()=>{
    const r=run(evidence);assert.deepEqual([r.folders.standard.native,r.folders.fold.native,r.phone.length,r.scope,r.aggregate],[184,2,3,'NATIVE COVERAGE ONLY','HOLD']);});
  await t.test('omitted protection flags/callable false-passer cannot return aggregate green',()=>{
    let readLegacy=false;assert.throws(()=>guardScreenAggregate(()=>{readLegacy=true;return 'VERIFIED';},product,evidence),/protected journeys not verified/);assert(!readLegacy);});
  await t.test('manifest only, no PNGs, cannot satisfy reader',()=>{const p=join(scratch,'only-reports');for(const s of ['standard','fold']){mkdirSync(join(p,s),{recursive:true});copyFileSync(join(evidence,s,'audit.json'),join(p,s,'audit.json'));}assert.throws(()=>run(p),/ENOENT/);});
  await t.test('tampered native pixels despite authentic raw and honest filename rejected',()=>{const p=fresh('png');const f=join(p,'standard','wide','S-1.png');unlinkSync(f);write(f,Buffer.from('corrupt private evidence'));assert.throws(()=>run(p),/Original SHA-256 mismatch/);});
  await t.test('even identical original outside evidence root is not accepted via symlink',()=>{const p=fresh('redirect');const f=join(p,'fold','phone','FI-4.png');unlinkSync(f);symlinkSync(join(evidence,'fold/phone/FI-4.png'),f);assert.throws(()=>run(p),/Redirected evidence path/);});
  await t.test('coherent relabel/forged row + declared PASS still rejected by independent raw anchor',()=>{const p=fresh('raw');const f=join(p,'standard','audit.json');const d=JSON.parse(read(f));d.rows[0]=d.rows[1];d.passed=true;write(f,JSON.stringify(d));assert.throws(()=>run(p),/Original SHA-256 mismatch/);});
  await t.test('swapped standard/focus reports rejected',()=>{const p=fresh('swap');copyFileSync(join(p,'standard/audit.json'),join(p,'fold/audit.json'));assert.throws(()=>run(p),/Original SHA-256 mismatch/);});
  await t.test('missing fold fails although standard and manifest are complete',()=>{const p=fresh('missing');unlinkSync(join(p,'fold','short-phone','FI-4.png'));assert.throws(()=>run(p),/ENOENT/);});
  await t.test('wrong static distribution or checker bytes rejected; actual Phase 1 refuses forged selector',()=>{
    const other=join(scratch,'checkout');sparseFixture(other,'HEAD');
    try {mkdirSync(join(other,'dist'));assert.throws(()=>replayCurrentNative(other,evidence),/Wrong live product distribution/);
      rmSync(join(other,'dist'),{recursive:true});symlinkSync(join(product,'dist'),join(other,'dist'));
      const chk=join(other,'src/scenes/route-audit/phone-fold.mjs'),original=read(chk);write(chk,Buffer.concat([original,Buffer.from('\n// verifier negative\n')]));assert.throws(()=>replayCurrentNative(other,evidence),/Capture checker drift/);write(chk,original);
      for(const f of ['current-screen-witness.mjs','phase-one-check.mjs'])copyFileSync(join(product,'tools',f),join(other,'tools',f));
      const log=join(other,'kit/evidence/phase-1-checks.json'),cfg=JSON.parse(read(log));cfg.activeScreenReceipt='kit/evidence/DOES-NOT-EXIST.json';write(log,JSON.stringify(cfg));
      const prog="import {checkPhaseOne} from './tools/phase-one-check.mjs'; if(checkPhaseOne())process.exit(19);";
      const call=spawnSync(process.execPath,['--input-type=module','-e',prog],{cwd:other,env:{...process.env,CARDIAC_CURRENT_SCREEN_ROOT:evidence},encoding:'utf8'});
      assert.equal(call.status,0);assert.match(call.stdout,/NATIVE COVERAGE VERIFIED \(screen subcheck only\): 184 standard \+ 2 FI-4/);assert.doesNotMatch(call.stdout,/VERIFIED: screen sweep|PASS: Phase 1/);
      assert.match(call.stderr,/HOLD: screen sweep: Current protected journeys not verified/);assert.doesNotMatch(call.stderr,/DOES-NOT-EXIST/);
    } finally {git(product,'worktree','remove','--force',other);}
  });
  await t.test('unaltered historical input still routes to legacy; dirty historical selector is refused',()=>{
    const old=join(scratch,'historical');sparseFixture(old,'3a82540702d48a56da9f19ab3f376d6b2c341589');
    try {assert.equal(guardScreenAggregate(()=>'OLD READER ONLY',old),'OLD READER ONLY');const p=join(old,'kit/evidence/phase-1-checks.json');write(p,'{}\n');assert.throws(()=>guardScreenAggregate(()=>'FALSE GREEN',old),/Historical profile files changed/);}
    finally{git(product,'worktree','remove','--force',old);}
  });
 }finally{rmSync(scratch,{recursive:true,force:true});}
});
