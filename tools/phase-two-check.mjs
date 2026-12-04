import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,mkdtempSync,realpathSync} from 'node:fs';
import {resolve} from 'node:path';
import {committed,committedBytes,currentList,matchJudgedList} from './judged-list.mjs';
import {checkPrivateFilm,Unavailable} from './phase-two-blockout.mjs';
import {NotRun,prepareBuild,readBuild,prepareObservation,readObservation} from './phase-two-witness.mjs';
import {staticFingerprint} from './static-fingerprint.mjs';

const programs=Object.freeze({
  build:'node tools/validate.mjs && vite build && node tools/credits.mjs && node tools/route-files.mjs --emit',
  test:'vitest run',determinism:'node tools/capture.mjs determinism',
  enginecheck:'node --test src/engine/*.node-test.mjs && node src/engine/cli.mjs check',
  routes:'node tools/route-files.mjs',screens:'node src/scenes/route-audit/screens.mjs',
  layoutcheck:'node tools/layoutcheck/cli.mjs',guided:'node src/scenes/route-audit/guide-visitor.mjs'
});
const graphics=new Set(['determinism','screens','guided']);
const required=[...Object.keys(programs),'private whole-film blockout','every part registered','judged list written'];
const deployed='blockout plays from the deployed address';
const informational=['config-null judged values','whole-product fields not specified by kit'];
const git=(...args)=>execFileSync('git',['--no-replace-objects',...args],{encoding:'utf8'}).trim();
const digest=b=>createHash('sha256').update(b).digest('hex');
export function disposition(rows){
  const expected=[...required,deployed,...informational];
  if(rows.length!==expected.length||expected.some(n=>rows.filter(r=>r.name===n).length!==1))return false;
  return rows.every(r=>r.name===deployed?r.state==='WITHHELD':informational.includes(r.name)?r.state==='INFO':r.state==='VERIFIED');
}
export function publication(addenda,policy,log){
  // A later ruling must be reviewed, not silently overridden by an old WITHHELD.
  assert.deepEqual(addenda,['001-partner-check.md','002-partner-check-clarifications.md','README.md'],'New publication policy requires review');
  assert.match(policy,/18\. Until Brandon answers, do not publish a public address\./);
  assert.match(log,/Real Vercel deployment unmeasured; disconnected and no public address authorized\./);
  return 'Publication withheld under 002; actual deployment/playback NOT verified. Logged publication exception; not blocking after Phase 0.';
}
const liveRunner=(cmd,args)=>spawnSync(cmd,args,{encoding:'utf8',timeout:15*60*1000,maxBuffer:24<<20,
    env:{...process.env,GIT_NO_REPLACE_OBJECTS:'1',npm_config_ignore_scripts:'true',npm_config_update_notifier:'false',NO_COLOR:'1'}});
function completed(cmd,args,runner=liveRunner){
  const command=cmd+' '+args.join(' '),r=runner(cmd,args);
  if(!r||!Number.isInteger(r.pid)||r.pid<=0)throw new NotRun(command+' — child did not start: '+(r?.error?.message??'no process'));
  const output=((r.stdout??'')+'\n'+(r.stderr??'')).replace(/\x1b\[[0-9;]*m/g,'');
  if(r.error)throw Error(command+' — '+r.error.message);
  if(r.signal||r.status!==0){
    const lines=output.split('\n').map(s=>s.trim()).filter(Boolean);
    const unavailable=lines.find(s=>/Error: Below minimum free disk|executable (doesn.t exist|was not found)|Executable doesn't exist|Failed to launch chromium because executable/i.test(s));
    if(unavailable)throw new NotRun(command+' — producer exit '+r.status+': '+unavailable);
    const first=lines.find(s=>/Error:|INCOMPLETE|^FAIL\s|^❯ .*failed|^not ok\s|^× /.test(s));
    throw Error(command+' — '+(r.signal?'signal '+r.signal:'exit '+r.status)+': '+(first??lines.at(-1)??'no output'));
  }
  return output;
}
export function verifyCpuOutput(name,log){
  const marks={build:[/Config and \d+ approved hashes verified/,/Wrote and verified \d+ physical static entry files/],
    test:[/Test Files\s+[1-9]\d* passed/,/Tests\s+[1-9]\d* passed/],
    enginecheck:[/# tests [1-9]\d*/,/# fail 0/,/"fixture": "baseline"/,/"fixture": "v2"/],
    routes:[/Verified [1-9]\d* physical static entry files/],
    layoutcheck:[/Layout evidence: complete \| source [a-f0-9]{40}/,/0 failed; 0 unproven;/]};
  assert(marks[name],'Not an approved CPU check: '+name);
  for(const stamp of marks[name])assert.match(log,stamp,'No completed '+name+' workload in command output');
}
export function validatePartRoster(r,cfg,baseline){
  assert.equal(new Set(cfg.parts.map(p=>p.id)).size,cfg.parts.length,'Duplicate configured part');
  const roster=xs=>xs.map(p=>p.id+':'+p.unit).sort();
  assert.deepEqual(roster(r.parts),roster(cfg.parts),'Part roster mismatch');
  const units=new Set(cfg.units.map(u=>u.id));
  assert(cfg.parts.every(p=>units.has(p.unit)),'Unknown part unit');
  for(const id of roster(baseline.parts))assert(roster(r.parts).includes(id),'Baseline part missing or reassigned: '+id);
}
function parts(){
  const r=JSON.parse(committed('parts/PARTS.json')),cfg=JSON.parse(committed('config/showcase.json'));
  const baseline='f1bb547d2c83a203fd79dd62936315ee328b6aec';
  assert.equal(r.baseline.revision,baseline,'Unregistered parts baseline');
  validatePartRoster(r,cfg,JSON.parse(git('show',baseline+':config/showcase.json')));
  const log=completed(process.execPath,['tools/parts.mjs','--phase=2','--source-proof']);
  const first=log.split('\n')[0];assert(first.startsWith('Inventory: '+r.parts.length+' stand-ins across '+cfg.units.length+' units;'));
  return first+' Registration only, not a finished-parts claim.';
}
const liveIO={
  context(){
    assert(!git('status','--porcelain','--untracked-files=normal'),'Use a clean checkout: tracked edits and untracked source are not eligible');
    mkdirSync('out/work',{recursive:true});assert.equal(realpathSync('out/work'),resolve('out/work'),'Redirected private work directory');
    return {pkg:JSON.parse(committed('package.json')),cfg:JSON.parse(committed('config/showcase.json')),
      source:git('rev-parse','HEAD'),dir:mkdtempSync('out/work/gate-two-'),layout:process.env.CARDIAC_PHASE2_LAYOUT_AUDIT};
  },
  prepare:prepareObservation,read:readObservation,parts,list:currentList,ledger:()=>committedBytes('kit/PROGRESS.md'),
  prepareBuild,readBuild,fingerprint:()=>staticFingerprint('dist'),
  publication:()=>publication(git('ls-tree','--name-only','HEAD:kit/addenda').split('\n'),committed('kit/addenda/002-partner-check-clarifications.md'),committed('kit/evidence/PHASE-0.md')),
  film:()=>checkPrivateFilm(committed('kit/PROGRESS.md'),process.env.CARDIAC_PHASE2_BLOCKOUT_DIR)
};
// Injection is a module-level testing seam only. The CLI has no fake-runner
// flag, configuration selector or receipt-only alternative to the eight commands.
export function checkPhaseTwo({runner=liveRunner,io=liveIO,print=console.log}={}){
  const rows=[];const emit=(name,state,detail)=>{rows.push({name,state});print(state+': '+name+' — '+detail);};
  const perform=(name,fn,state='VERIFIED')=>{
    try{const detail=fn();assert(typeof detail==='string'&&detail.length>0,'Missing synchronous check result');emit(name,state,detail);}
    catch(e){emit(name,e instanceof Unavailable?'UNAVAILABLE ON THIS MACHINE':e instanceof NotRun?'NOT RUN':'HOLD',e.message);}
  };
  let preflight,ctx,buildStamp;try{ctx=io.context();}catch(e){preflight=e;}
  const clean=()=>{if(preflight)throw preflight;};
  for(const [name,script] of Object.entries(programs)){
    perform(name,()=>{
      clean();assert.equal(ctx.pkg.scripts[name],script,'Named command changed; review its implementation before running');
      const browser=graphics.has(name),args=name==='test'?['test']:['run',name];
      const dir=name==='guided'?'out/work/guide-visitor-'+ctx.source.slice(0,7)+'-native':ctx.dir+'/'+name;
      if(name==='determinism')args.push('--','--fixture=proof','--out='+dir);
      if(name==='screens')args.push('--','--out='+dir);
      if(name==='layoutcheck'&&ctx.layout)args.push('--','--native-stage',ctx.layout,'--dist','dist');
      const usesDist=browser||['routes','layoutcheck'].includes(name);
      const observation=browser?io.prepare(name,dir,ctx.cfg):name==='build'?io.prepareBuild():null;
      try{
        const beforeDist=usesDist&&buildStamp?(browser?observation.dist:io.fingerprint()):null,start=Date.now();
        const log=completed('npm',args,runner),finish=Date.now(),command='npm '+args.join(' ');
        // Run the named commands even after a failure, but never credit stale dist.
        if(usesDist){
          assert(rows.some(r=>r.name==='build'&&r.state==='VERIFIED'),command+' — current build did not pass');
          assert(beforeDist===buildStamp&&io.fingerprint()===buildStamp,command+' — distribution differs from this build');
        }
        let detail='';try{
          if(browser){detail=io.read(name,observation,ctx.cfg,ctx.source,start,finish);assert(typeof detail==='string'&&detail.length>0);}
          else{
            verifyCpuOutput(name,log);
            if(name==='build'){buildStamp=io.readBuild(observation);assert.match(buildStamp,/^[a-f0-9]{64}$/);detail='every current dist file changed; fingerprint '+buildStamp;}
          }
        }catch(e){throw Error(command+' — output validation failed: '+e.message);}
        return command+' exit 0; '+((finish-start)/1000).toFixed(3)+' s'+(detail?'; '+detail:'');
      }finally{observation?.close?.();}
    });
  }
  perform(deployed,io.publication,'WITHHELD');
  perform('private whole-film blockout',io.film);
  perform('every part registered',()=>{clean();return io.parts();});
  let list,error;try{list=io.list();}catch(e){error=e;}
  const resolved=()=>{if(error)throw error;return list;};
  perform(informational[0],()=>resolved().nulls.length+' explicit null value(s): '+list.nulls.join(', '),'INFO');
  perform(informational[1],()=>resolved().unspecifiedCount+' fields in two recordings: pixel size, capture rate and frame count, each.','INFO');
  perform('judged list written',()=>{const l=resolved();matchJudgedList(io.ledger(),l.block);return l.rows.length+' exact planned views; ledger SHA-256 '+digest(l.block)+'; not actual judgments';});
  const ok=disposition(rows);
  print((ok?'Phase 2 obligations satisfied with publication WITHHELD; no live playback claim.':'HOLD: Phase 2 did not pass.')+' Private blockout checked without recording or re-encoding; no public address started.');
  return ok;
}
