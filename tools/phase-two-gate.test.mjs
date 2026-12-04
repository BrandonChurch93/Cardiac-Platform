import {describe,it,expect} from 'vitest';
import {mkdirSync,readFileSync,mkdtempSync,renameSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {begin,end,judgedList,matchJudgedList} from './judged-list.mjs';
import {checkPhaseTwo,disposition,publication,validatePartRoster,verifyCpuOutput} from './phase-two-check.mjs';
import {films,checkFilmIdentities,checkFilmProbe,checkPrivateFilm,readFilmPayloads,Unavailable} from './phase-two-blockout.mjs';
import {captureOutputs,changedSince,prepareBuild,readBuild,prepareObservation,newOutputReader,verifyObservation,timeWindow} from './phase-two-witness.mjs';
import {staticFingerprint} from './static-fingerprint.mjs';

const json=p=>JSON.parse(readFileSync(p)),cfg=()=>json('config/showcase.json'),cut=()=>json('cut/DEFAULT-GRID.json');
const list=()=>judgedList(cfg(),cut()),ledger=b=>'## Judged list\n\nPhase 1 / heart test 01.\n\n'+b+'\n\n## Look lock\n\nnone\n';
const privateLedger=readFileSync('kit/PROGRESS.md','utf8');
describe('judged list is a reproducible Phase 2 record, not a judgment',()=>{
  it('resolves all 42 views, pixel sizes, shot containment, loop and nulls',()=>{
    const r=list();expect(r.rows).toHaveLength(42);expect(r.nulls).toEqual(['heart/whole: pose','heart/fat-close: pose','heart/wave-close: pose']);
    expect(r.unspecifiedCount).toBe(6);expect(r.rows.filter(x=>x.includes('screen: not in config'))).toHaveLength(5);
    for(const text of ['1666×2182','1672×941','390×844','landing @ 839; frames [779,899)','loop [0,250) × 2','wave-stops @ 2100','last-frame @ 2699'])expect(r.block).toContain(text);
    expect(r.block).toBe(list().block);expect(()=>matchJudgedList(ledger(r.block),r.block)).not.toThrow();
  });
  it('does not silently invent a landmark, pose, clip frame or reference size',()=>{
    const a=cfg(),c=cut();delete c.landmarks.landing;expect(()=>judgedList(a,c)).toThrow(/landmark/);
    c.landmarks.landing=840;expect(()=>judgedList(a,c)).toThrow(/out-of-shot/);
    const f=a.units.find(x=>x.id==='film');delete f.stills[0].landmark;expect(()=>judgedList(a,cut())).toThrow(/Missing film landmark/);
    const b=cfg();b.units[0].stills[0].size='keys[unknown]';expect(()=>judgedList(b,cut())).toThrow(/Unknown approved key/);
    const d=cfg();d.units[1].clip.frames=null;expect(()=>judgedList(d,cut())).toThrow(/frame count/);
  });
  it('changes when source addresses/frames change and rejects the previous ledger',()=>{
    const a=cfg();a.screens.find(s=>s.code==='FI-4').address='changed/';
    const c=cut();c.landmarks.landing=838;const next=judgedList(a,c).block;
    expect(next).toContain('/app/changed/');expect(next).toContain('frames [778,898)');
    expect(()=>matchJudgedList(ledger(list().block),next)).toThrow();
  });
  it('rejects Phase 1 only, moved, duplicated, reordered, extra, absent or altered rows',()=>{
    const {block,rows}=list();for(const bad of [
      ledger('Phase 1 / repair 03.'),'## Other\n'+block,ledger(block+'\n'+block),ledger(block.replace(rows[0],'')),
      ledger(block.replace(rows[1],rows[0])),ledger(block.replace(rows[1],rows[1]+'\n'+rows[1])),
      ledger(block.replace(rows[0]+'\n'+rows[1],rows[1]+'\n'+rows[0])),ledger(block.replace('1666×2182','1920×1080')),
      ledger(block.replace(end,''))+'## Later\n'+end,ledger(block)+'\n'+begin
    ])expect(()=>matchJudgedList(bad,block)).toThrow();
  });
  it('requires exact LF bytes in visible Markdown, not a quoted example or commented plan',()=>{
    const {block}=list(),ok=ledger(block);
    for(const bad of [ok.replaceAll('\n','\r\n'),ledger(block.replaceAll('\n','\r\n')),
      ledger(block.replace('\n|','\r\n|')),ledger('```markdown\n'+block+'\n```'),
      ledger(' ~~~~\n'+block+'\n ~~~~'),ledger('<!-- draft\n'+block+'\n-->'),
      '```\n'+ok+'\n```','<!-- hidden\n'+ok+'\n-->']){
      expect(()=>matchJudgedList(Buffer.from(bad),block)).toThrow();
    }
    expect(()=>matchJudgedList(Buffer.from(ledger('```\nexample\n```\n<!--closed-->\n'+block)),block)).not.toThrow();
  });
});
const good=()=>{
  const hash='1'.repeat(64),frames=Array.from({length:2700},(_,frame)=>({frame,h264PacketSHA256:hash}));
  const streams=[{codec_type:'video',codec_name:'h264',width:960,height:540,r_frame_rate:'30/1',avg_frame_rate:'30/1',time_base:'1/1000',nb_read_packets:'2700'}];
  return [{streams,format:{start_time:'0.000000',duration:'90.000000'},packets:frames.map(({frame})=>({stream_index:0,pts:Math.round(frame*100/3),dts:Math.round(frame*100/3),data_hash:'SHA256:'+hash}))},{frames}];
};
describe('committed identities versus private bytes',()=>{
  it('opens all three local files: a single same-size wrong hash is red even with matching names',()=>{
    const root=mkdtempSync(join(tmpdir(),'phase-two-byte-test-'));
    const ids=['a','b','c'].map(n=>[n,n,1,createHash('sha256').update(n).digest('hex')]);
    for(const [n] of ids)writeFileSync(join(root,n),n,{flag:'wx'});
    expect(readFilmPayloads(root,ids).map(b=>b.toString())).toEqual(['a','b','c']);
    writeFileSync(join(root,'b'),'x');expect(()=>readFilmPayloads(root,ids)).toThrow(/SHA-256 mismatch: b/);
  });
  it('requires all three committed associations and refuses a summary or an absent directory',()=>{
    expect(()=>checkFilmIdentities(privateLedger)).not.toThrow();
    expect(()=>checkFilmIdentities(films.map(f=>f[3]).join(' '))).toThrow();
    for(const f of films)expect(()=>checkFilmIdentities(privateLedger.replaceAll(f[3],'0'.repeat(64)))).toThrow();
    expect(()=>checkPrivateFilm(privateLedger)).toThrow(Unavailable);
    expect(()=>checkPrivateFilm(privateLedger,'.')).toThrow(/absolute/);
    expect(()=>checkPrivateFilm(privateLedger,'/nonexistent-cardiac-phase-two-originals')).toThrow(Unavailable);
  });
  it('accepts the measured clock envelope, not extra audio, wrong time, missing frame or wrong-order payload',()=>{
    const [p,m]=good();checkFilmProbe(p,m);p.packets[82].pts=p.packets[82].dts=2734;checkFilmProbe(p,m);
    for(const poison of [(p)=>p.streams.push({codec_type:'audio'}),(p)=>p.streams[0].nb_read_packets='2699',
      (p)=>p.format.duration='90.033000',(p)=>p.packets.pop(),(p)=>p.packets[9].pts++,
      (p)=>p.packets[9].pts=p.packets[9].dts=302,(p)=>p.packets[9].data_hash='SHA256:'+'f'.repeat(64),
      (_,m)=>m.frames[9].frame=8]){
      const z=good();poison(...z);expect(()=>checkFilmProbe(...z)).toThrow();
    }
  });
});
const names=['build','test','determinism','enginecheck','routes','screens','layoutcheck','guided',
  'private whole-film blockout','every part registered','judged list written','blockout plays from the deployed address',
  'config-null judged values','whole-product fields not specified by kit'];
const complete=()=>names.map((name,i)=>({name,state:i===11?'WITHHELD':i>11?'INFO':'VERIFIED'}));
describe('all named lines are enforced',()=>{
  it('a newly written guided audit cannot credit unchanged old guide screenshots',()=>{
    const root=mkdtempSync(join(tmpdir(),'phase-two-guide-test-'));
    for(const n of ['audit.json','phone-guided-chart.png','phone-guided-before-after.png'])writeFileSync(join(root,n),'before',{flag:'wx'});
    const q=prepareObservation('guided',root);
    try{
      writeFileSync(join(root,'audit.json'),'after');
      const read=newOutputReader(q);expect(read('audit.json',1024).toString()).toBe('after');
      for(const n of ['phone-guided-chart.png','phone-guided-before-after.png'])expect(()=>read(n,1024)).toThrow('Old unchanged producer output: '+n);
    }finally{q.close();}
  });
  it('pins old files across replacement, and checks every absent-then-created file separately',()=>{
    const root=mkdtempSync(join(tmpdir(),'phase-two-identity-')),prior=join(root,'pre'),next=join(root,'next');
    writeFileSync(prior,'same');writeFileSync(next,'same');
    const q=captureOutputs(root,[['pre',128],['absent',128]]);
    try{
      renameSync(next,prior);writeFileSync(join(root,'absent'),'new');
      const read=newOutputReader(q);expect(read('pre',128).toString()).toBe('same');expect(read('absent',128).toString()).toBe('new');
      expect(()=>read('other',128)).toThrow(/No prelaunch snapshot/);
    }finally{q.close();}
  });
  it('requires every build output to change, including non-index assets, and binds the full distribution',()=>{
    const root=mkdtempSync(join(tmpdir(),'phase-two-build-'));writeFileSync(join(root,'old.js'),'older');const q=prepareBuild(root);
    try{
      writeFileSync(join(root,'index.html'),'new');expect(()=>readBuild(q)).toThrow('Old unchanged producer output: old.js');
      writeFileSync(join(root,'old.js'),'different');expect(readBuild(q)).toBe(staticFingerprint(root));
    }finally{q.close();}
  });
  it('uses content changes when all stamps tie, and rejects same content with identical or backwards stamps',()=>{
    const stat={dev:3n,ino:7n,ctimeNs:1000000000n,mtimeNs:1000000000n},before={stat,digest:'a'};
    expect(changedSince(before,{stat:{...stat},digest:'b'})).toBe(true);
    expect(changedSince(before,{stat:{...stat},digest:'a'})).toBe(false);
    expect(changedSince(before,{stat:{...stat,mtimeNs:9n,ctimeNs:9n},digest:'a'})).toBe(false);
    for(const k of ['mtimeNs','ctimeNs'])expect(changedSince(before,{stat:{...stat,[k]:stat[k]+1n},digest:'a'})).toBe(true);
    expect(changedSince(before,{stat:{...stat,dev:4n},digest:'a'})).toBe(true);
  });
  it('refuses symlinks/nonregular files before and after the child and never credits another path',()=>{
    const root=mkdtempSync(join(tmpdir(),'phase-two-links-'));
    writeFileSync(join(root,'target'),'bytes');const q=captureOutputs(root,[['alias',1024],['directory',1024]]);
    try{
      symlinkSync(join(root,'target'),join(root,'alias'));mkdirSync(join(root,'directory'));
      for(const n of ['alias','directory']){
        expect(()=>newOutputReader(q)(n,1024)).toThrow();
        expect(()=>captureOutputs(root,[[n,1024]])).toThrow();
      }
    }finally{q.close();}
  });
  it('refuses duplicate/missing/reassigned parts, including shrinking config and register together',()=>{
    const orig=cfg(),register=()=>json('parts/PARTS.json');validatePartRoster(register(),orig,orig);
    for(const poison of [(r)=>r.parts.pop(),(r,c)=>{r.parts.pop();c.parts.pop();},
      (r)=>r.parts[1].id=r.parts[0].id,(r)=>r.parts[0].unit='x']){
      const r=register(),c=cfg();poison(r,c);expect(()=>validatePartRoster(r,c,orig)).toThrow();
    }
  });
  it('WITHHELD alone is not green and cannot excuse any other nonpass',()=>{
    expect(disposition(complete())).toBe(true);
    for(const name of names){const rows=complete();rows.find(r=>r.name===name).state='HOLD';expect(disposition(rows)).toBe(false);}
    for(const state of ['WITHHELD','UNAVAILABLE ON THIS MACHINE','SKIPPED','CONFIGURED','NOT RUN']){const rows=complete();rows[2].state=state;expect(disposition(rows)).toBe(false);}
    const fake=complete();fake[11].state='VERIFIED';expect(disposition(fake)).toBe(false);
    expect(disposition(complete().slice(1))).toBe(false);expect(disposition([...complete(),complete()[0]])).toBe(false);
  });
  it('requires a logged publication failure and no newer ruling',()=>{
    const names=['001-partner-check.md','002-partner-check-clarifications.md','README.md'];
    const rule=readFileSync('kit/addenda/'+names[1],'utf8'),record=readFileSync('kit/evidence/PHASE-0.md','utf8');
    expect(publication(names,rule,record)).toMatch(/NOT verified/);
    for(const args of [[names,rule,''],[names,'',record],[[...names,'003-new.md'],rule,record]])expect(()=>publication(...args)).toThrow();
  });
  it('does not interpret missing workload or config-only stdout as an executed CPU check',()=>{
    for(const cmd of ['build','test','enginecheck','routes','layoutcheck','screens'])expect(()=>verifyCpuOutput(cmd,'PASS (configured)')).toThrow();
    expect(()=>verifyCpuOutput('test','Test Files 0 passed\nTests 0 passed')).toThrow();
    expect(()=>verifyCpuOutput('test','Test Files 2 passed\nTests 7 passed')).not.toThrow();
  });
  it('does not accept stale current-run timestamps or a passed boolean alone',()=>{
    expect(()=>timeWindow('2026-12-01T10:01:00Z',Date.parse('2026-12-01T10:02:00Z'),Date.parse('2026-12-01T10:04:00Z'))).toThrow();
    expect(()=>timeWindow(undefined,1,2)).toThrow();
    for(const n of ['determinism','screens','guided'])expect(()=>verifyObservation(n,{passed:true},{},cfg(),()=>Buffer.alloc(0))).toThrow();
  });
  it('rejects duplicate forward pixels or poisoned PNG during determinism readback',()=>{
    const b=Buffer.alloc(32);Buffer.from('89504e470d0a1a0a','hex').copy(b);b.write('IHDR',12);b.writeUInt32BE(960,16);b.writeUInt32BE(540,20);
    const h=createHash('sha256').update(b).digest('hex'),src='a'.repeat(40);
    const f=(frame,x,png=x)=>({frame,pngSha256:png,rgbaSha256:x,width:960,height:540,bytes:b.length});
    const r={commit:src,command:'determinism',format:'preview',tier:'draft',fixture:'proof',load:'normal',ok:true,wallTimeHeld:true,
      previous:f(19,'a'.repeat(64)),repeat:f(19,'a'.repeat(64)),forward:f(42,'b'.repeat(64),h),fresh:f(42,'b'.repeat(64),h)};
    expect(()=>verifyObservation('determinism',r,{source:src},cfg(),()=>b)).not.toThrow();
    expect(()=>verifyObservation('determinism',r,{source:src},cfg(),()=>Buffer.alloc(32))).toThrow();
    r.fresh.rgbaSha256=r.previous.rgbaSha256;expect(()=>verifyObservation('determinism',r,{source:src},cfg(),()=>b)).toThrow();
  });
});

// These stub children are reachable only via module injection, never gate.mjs.
// No Chromium, recorder, subprocess, network or product modification in this matrix.
function fakeRun({change=()=>{},changeIO=()=>{}}={}){
  const calls=[],prints=[],l=list(),source='5'.repeat(40);
  const logs={build:'Config and 2 approved hashes verified. Wrote and verified 51 physical static entry files',
    test:'Test Files 1 passed\nTests 12 passed',enginecheck:'# tests 13\n# fail 0\n"fixture": "baseline"\n"fixture": "v2"',
    routes:'Verified 51 physical static entry files',layoutcheck:'Layout evidence: complete | source '+source+'\n1672 passed; 0 failed; 0 unproven;'};
  const dist='c'.repeat(64);
  const io={context:()=>({pkg:json('package.json'),cfg:cfg(),source,dir:'out/work/test-unique'}),prepare:(n,dir)=>({name:n,dir,dist}),
    prepareBuild:()=>({}),readBuild:()=>dist,fingerprint:()=>dist,
    read:(n,q)=>'same-invocation test readback '+q.dir,ledger:()=>ledger(l.block),
    list:()=>l,parts:()=>'checked source register',film:()=>'checked original bytes',publication:()=>'Publication withheld under 002'};
  changeIO(io);
  const runner=(cmd,args)=>{
    expect(cmd).toBe('npm');const n=args[0]==='test'?'test':args[1];calls.push({n,args});
    const result={pid:123,status:0,signal:null,stdout:logs[n]??'',stderr:''};change(n,result);
    return result;
  };
  const ok=checkPhaseTwo({runner,io,print:s=>prints.push(s)});return {ok,calls,prints};
}
describe('gate with injectable live-command runner',()=>{
  it('requires 8 actual invocations in kit order; exact proof fixture/output; WITHHELD stays non-green and nonblocking',()=>{
    const r=fakeRun();expect(r.ok).toBe(true);expect(r.calls.map(c=>c.n)).toEqual(names.slice(0,8));
    expect(r.calls[2].args).toEqual(['run','determinism','--','--fixture=proof','--out=out/work/test-unique/determinism']);
    expect(r.calls[5].args).toEqual(['run','screens','--','--out=out/work/test-unique/screens']);expect(r.calls[7].args).toEqual(['run','guided']);
    expect(r.prints.filter(s=>s.startsWith('WITHHELD:'))).toHaveLength(1);
    expect(r.prints.some(s=>s.startsWith('VERIFIED: blockout plays from the deployed address'))).toBe(false);
  });
  for(const name of names.slice(0,8))it('cannot pass when '+name+' exits non-zero, and still attempts the rest',()=>{
    const r=fakeRun({change:(n,p)=>{if(n===name)p.status=1;}});
    expect(r.ok).toBe(false);expect(r.calls).toHaveLength(8);expect(r.prints.some(s=>s.startsWith('HOLD: '+name+' —'))).toBe(true);
  });
  it('does not accept a missing child, browser, disk admission, timeout or old output',()=>{
    for(const v of [{pid:0,error:Error('spawn ENOENT')},{status:1,stderr:"browserType.launch: Executable doesn't exist"},
      {status:1,stderr:'Error: Below minimum free disk'}]){
      const r=fakeRun({change:(n,p)=>{if(n==='determinism')Object.assign(p,v);}});expect(r.ok).toBe(false);
      expect(r.prints.some(s=>s.startsWith('NOT RUN: determinism — npm run determinism -- --fixture=proof --out='))).toBe(true);
    }
    for(const v of [{signal:'SIGTERM',status:null},{error:Error('ETIMEDOUT')},{status:null}]){
      expect(fakeRun({change:(n,p)=>{if(n==='guided')Object.assign(p,v);}}).ok).toBe(false);
    }
    expect(fakeRun({changeIO:io=>{io.read=()=>{throw Error('receipt from prior run');};}}).ok).toBe(false);
  });
  it('a real untouched output remains old even if the injected live child returns zero',()=>{
    const root=mkdtempSync(join(tmpdir(),'phase-two-zero-stale-'));writeFileSync(join(root,'determinism.json'),'same');
    const r=fakeRun({changeIO:io=>{const prep=io.prepare,read=io.read;
      io.prepare=(n,d)=>n==='determinism'?{...captureOutputs(root,[['determinism.json',128]]),dist:io.fingerprint()}:prep(n,d);
      io.read=(n,q)=>n==='determinism'?newOutputReader(q)('determinism.json',128).toString():read(n,q);}});
    expect(r.ok).toBe(false);expect(r.prints.find(s=>s.startsWith('HOLD: determinism'))).toContain('Old unchanged producer output: determinism.json');
  });
  it('an absent original, wrong hash, or missing/altered/extra judged row is blocking despite eight green commands',()=>{
    for(const e of [new Unavailable('no bytes'),Error('wrong digest')]){
      const r=fakeRun({changeIO:io=>{io.film=()=>{throw e;};}});expect(r.ok).toBe(false);
      expect(r.prints.some(s=>s.startsWith((e instanceof Unavailable?'UNAVAILABLE ON THIS MACHINE':'HOLD')+': private whole-film blockout'))).toBe(true);
    }
    for(const alter of [s=>s.replace(list().rows[0],''),s=>s.replace('1666×2182','999×999'),s=>s.replace(end,list().rows[0]+'\n'+end)]){
      expect(fakeRun({changeIO:io=>{io.ledger=()=>alter(ledger(list().block));}}).ok).toBe(false);
    }
  });
});
