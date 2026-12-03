const {test}=process.env.VITEST_WORKER_ID?await import('vitest'):await import('node:test');
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {copyFileSync,cpSync,existsSync,mkdtempSync,readFileSync as read,realpathSync,rmSync,unlinkSync,writeFileSync as write} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {judgePacing,replayCurrentPacing} from './current-pacing-witness.mjs';
import {staticFingerprint} from './static-fingerprint.mjs';

const repo=realpathSync('.'),packet=resolve(process.env.CARDIAC_CURRENT_PACING_ROOT??'out/work/ordinary-current-pacing');
const privateOnly={skip:!process.env.CARDIAC_CURRENT_PACING_ROOT&&!existsSync(packet),timeout:90000};
const capture='3cfaebd6152eb6ca86e9bc46c5a6e6d857cba702';
const inputs=['src','config','public','package.json','package-lock.json','index.html','vite.config.ts','tools/validate.mjs','tools/route-files.mjs','tools/credits.mjs','tools/static-fingerprint.mjs'];
// The journal and negative packet tests remain useful after visitor changes.
// Only product-positive cases require the actual historical build. Check this
// precondition independently, never skip on an exception from the reader under test.
function historicalPrerequisite(){
  if(privateOnly.skip)return 'Original desktop pacing packet not installed';
  if(!existsSync('dist')||staticFingerprint('dist')!=='f6bdd7aaec473265e1e5080822cf360e52bfc20cd5e1d846ce554594878db3e8')
    return 'Historical 70-file desktop pacing distribution is not mounted';
  const git=(...args)=>spawnSync('git',args,{cwd:repo,encoding:'utf8'});
  const historical=git('merge-base','--is-ancestor',capture,'HEAD');
  if(historical.status!==0)return 'Historical desktop pacing lineage is not present';
  for(const spec of [['diff','--name-only',capture,'HEAD'],['diff','--cached','--name-only',capture],['diff','--name-only',capture],['ls-files','--others']]){
    const r=git(...spec,'--',...inputs);assert.equal(r.status,0,r.stderr);
    if(r.stdout)return 'Product inputs differ from the historical desktop pacing sitting';
  }
  return false;
}
const historicalOnly={skip:historicalPrerequisite(),timeout:90000};
function scratch(fn){const p=mkdtempSync(join(tmpdir(),'cpu-pacing-test-'));try{return fn(p);}finally{rmSync(p,{recursive:true,force:true});}}
function phase(root){
  const env={...process.env,CARDIAC_CURRENT_PACING_ROOT:root};delete env.NODE_TEST_CONTEXT;
  const r=spawnSync(process.execPath,['tools/gate.mjs','--phase=1'],{cwd:repo,env,encoding:'utf8',timeout:45000,maxBuffer:2<<20});
  assert.ifError(r.error);assert.equal(r.signal,null);assert(Number.isInteger(r.status));
  return r;
}

test('absent and synthetic summary-only packets cannot clear the desktop pacing subcheck',{timeout:60000},()=>scratch(p=>{
  assert.throws(()=>replayCurrentPacing(repo,join(p,'missing')),/ENOENT/);
  write(join(p,'summary.json'),JSON.stringify({status:'VERIFIED',workerStarts:3,baselineSites:26,beforeLoops:3,afterLoops:0}));
  assert.throws(()=>replayCurrentPacing(repo,p),/requires original ledger and six PNGs/);
  assert.match(phase(p).stdout,/^DESKTOP PACING HOLD .*requires original ledger and six PNGs/m);
}));

test('one actual six-original sitting: the only changed gate line is desktop pacing',historicalOnly,()=>scratch(p=>{
  const r=replayCurrentPacing(repo,packet);
  assert.deepEqual([r.workerStarts,r.originalPNGs,r.viewport,r.screenAggregate,r.clinicalOrAestheticApproval],[3,6,[1920,1080],'HOLD',false]);
  const ok=phase(packet),missing=phase(p);
  assert.match(ok.stdout,/^DESKTOP PACING VERIFIED .*Site 1 \(1 site, 3 loops\).*all 26 sites \(3 loops\).*0 loops, 2 lines, 46 mm, 14 points/m);
  assert.match(missing.stdout,/^DESKTOP PACING HOLD /m);
  const remaining=s=>s.split('\n').filter(l=>!l.startsWith('DESKTOP PACING '));
  assert.deepEqual(remaining(ok.stdout),remaining(missing.stdout));assert.equal(ok.stderr,missing.stderr);
  assert.equal(ok.status,missing.status); // Other evidence, not pacing, determines the phase.
}));

test('actual judge refuses a synthetic Run, missing worker, stale baseline or hidden comparison result',privateOnly,()=>{
  const rows=read(join(packet,'ledger.ndjson'),'utf8').trimEnd().split('\n').map(l=>JSON.parse(l));
  judgePacing(rows);
  for(const change of [
    t=>{t.find(r=>r.kind==='input').data.find(e=>e.tag==='BUTTON').trusted=false;},
    t=>{t.splice(t.findIndex(r=>r.kind==='worker'&&r.data.index===2),1);},
    t=>{t.find(r=>r.kind==='pl3-carried').data.rows[1][1]='1';},
    t=>{t.find(r=>r.kind==='frame'&&r.data.label==='05-before-and-after').data.s.before='Before · 3 loops from 1 site.';},
    t=>{t.find(r=>r.kind==='frame'&&r.data.label==='06-comparison-detail').data.s.visible[5]=false;},
  ]){const t=structuredClone(rows);change(t);assert.throws(()=>judgePacing(t));}
});

test('original-set replay rejects missing native detail, equal-length wrong pixels and modified raw input',privateOnly,()=>scratch(p=>{
  cpSync(packet,p,{recursive:true});const ledger=join(p,'ledger.ndjson'),detail='06-comparison-detail.png';
  unlinkSync(join(p,detail));assert.throws(()=>replayCurrentPacing(repo,p),/requires original ledger and six PNGs/);
  copyFileSync(join(packet,detail),join(p,detail));
  // Synthetic mismatch: ledger still says recorded v2; bytes depict the genuine
  // Site 1 state, padded to the registered length (same dimensions and format).
  const v2='04-all-sites-v2.png',b=Buffer.alloc(read(join(p,v2)).length);
  read(join(p,'02-site-1-no-cut.png')).copy(b);write(join(p,v2),b);
  assert.throws(()=>replayCurrentPacing(repo,p),/Image does not match enrolled pacing frame/);
  copyFileSync(join(packet,v2),join(p,v2));
  // Same-length, parseable, semantically irrelevant host timestamp alteration:
  // the accepted journal is exact bytes, not a reconstruction of its rows.
  const raw=read(ledger,'utf8'),changed=raw.replace(/("hostNs":"\d+)(\d)"/,(_,a,d)=>a+((+d+1)%10)+'"');
  assert.notEqual(changed,raw);write(ledger,changed);assert.throws(()=>replayCurrentPacing(repo,p),/Unreviewed raw pacing ledger/);
}));

test('authentic originals cannot verify drift in actual worker, served file set, or hidden worktree input',historicalOnly,()=>scratch(p=>{
  const chk=join(p,'checkout'),g=(...args)=>execFileSync('git',args,{stdio:'pipe',env:{...process.env,GIT_ALLOW_PROTOCOL:'file',GIT_NO_LAZY_FETCH:'1'}});
  g('clone','-q','--local','--shared','--no-checkout',repo,chk);
  // Detach the disposable no-checkout clone without materializing the full tree.
  g('-C',chk,'update-ref','--no-deref','HEAD',capture);
  g('-C',chk,'restore','--source=HEAD','--staged','--worktree','--',...inputs.filter(n=>n!=='public'));
  cpSync(join(repo,'dist'),join(chk,'dist'),{recursive:true});
  assert.equal(replayCurrentPacing(chk,packet).status,'VERIFIED');
  const worker='dist/assets/worker-C7rcLv4u.js';write(join(chk,worker),'// synthetic wrong worker');
  assert.throws(()=>replayCurrentPacing(chk,packet),/Wrong pacing distribution bytes/);
  copyFileSync(join(repo,worker),join(chk,worker));write(join(chk,'dist/unexpected.html'),'');
  assert.throws(()=>replayCurrentPacing(chk,packet),/Wrong pacing distribution size/);unlinkSync(join(chk,'dist/unexpected.html'));
  g('-C',chk,'update-index','--assume-unchanged','src/bootstrap.ts');write(join(chk,'src/bootstrap.ts'),'// synthetic wrong bootstrap');
  assert.throws(()=>replayCurrentPacing(chk,packet),/Pacing product input drift: src\/bootstrap.ts/);
}));
