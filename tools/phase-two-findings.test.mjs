// The three findings sent at 4:05 PM on December 4, 2026, each as the attack
// the checker measured. This file uses only what the gate files exported
// before the fix as well as after it, so the same file can be run against the
// earlier commit 213e41b, where it fails, and against the fix, where it passes.
import {describe,it,expect} from 'vitest';
import {chmodSync,linkSync,mkdirSync,mkdtempSync,readFileSync,renameSync,utimesSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {judgedList,matchJudgedList} from './judged-list.mjs';
import {checkPhaseTwo} from './phase-two-check.mjs';
import * as witness from './phase-two-witness.mjs';
// A stand-in for the gate's suite record (Job 6b), so that short stand-in outputs are read by the same rules.
const standInSuite=Object.freeze([Object.freeze({skipped:93,ran:1,script:'vitest run',config:Object.freeze({'vite.config.ts':'a'.repeat(64),'vitest.config.ts':'b'.repeat(64)}),reason:'a stand-in record for the tests of the gate'})]);

const json=p=>JSON.parse(readFileSync(p)),cfg=()=>json('config/showcase.json'),list=()=>judgedList(cfg(),json('cut/DEFAULT-GRID.json'));
const temp=label=>mkdtempSync(join(tmpdir(),'phase-two-finding-'+label+'-'));
const ledger=b=>'## Judged list\n\n'+b+'\n\nPhase 1 / heart test 01.\n\n## Look lock\n\nnone\n';

describe('finding 1: a child that prints the success phrases and exits 0 without running anything',()=>{
  it('no check is VERIFIED on printed words and an exit code alone',()=>{
    const l=list(),prints=[],run=temp('words');mkdirSync(join(run,'receipts'));let k=0;
    const head='5'.repeat(40);
    const words={build:'Config and 2 approved hashes verified. Wrote and verified 51 physical static entry files',
      test:' Test Files  2 passed (2)\n      Tests  12 passed (12)',enginecheck:'# tests 13\n# fail 0\n"fixture": "baseline"\n"fixture": "v2"',
      routes:'Verified 51 physical static entry files',
      layoutcheck:'Layout evidence: complete | source '+head+'\n1672 passed; 0 failed; 0 unproven; 0 whole-cell N/A. 0 unproven with partial observations; 0 without observations.'};
    // What the fake shell did: every script handed over, none run, the phrases printed, exit 0.
    const runner=(cmd,args)=>({pid:4242,status:0,signal:null,stdout:words[args[0]==='test'?'test':args[1]]??'',stderr:''});
    const io={programs:()=>['stand-in programs'],freeBytes:()=>Number.MAX_SAFE_INTEGER,testConfig:()=>standInSuite[0].config,context:()=>({pkg:json('package.json'),cfg:cfg(),source:head,dir:run}),recheck:()=>'stand-in',
      prepare:()=>({}),read:()=>{throw Error('no output file of this run');},prepareBuild:()=>({}),
      readBuild:()=>({fingerprint:'c'.repeat(64),index:'d'.repeat(64),files:1,how:'1 created'}),fingerprint:()=>'c'.repeat(64),
      // The real receipt reader, when this tree has one. Nothing ran, so nothing was written.
      prepareReceipts:(dir,n)=>witness.prepareReceipts(dir,n,String(++k).repeat(32)),readReceipts:(n,q)=>witness.readReceipts(q,process.cwd(),['anything']),
      ledger:()=>ledger(l.block),list:()=>l,parts:()=>'stand-in',film:()=>'stand-in',publication:()=>'stand-in'};
    checkPhaseTwo({runner,io,print:s=>prints.push(s),record:standInSuite});
    const state=n=>(prints.find(s=>s.includes(': '+n+' — '))??'missing').split(':')[0];
    expect(Object.fromEntries(['build','test','enginecheck','routes','layoutcheck'].map(n=>[n,state(n)])))
      .toEqual({build:'HOLD',test:'HOLD',enginecheck:'HOLD',routes:'HOLD',layoutcheck:'HOLD'});
  });
});

describe('finding 2: a file time is not evidence that a result is new',()=>{
  const T=1000,names=['audit.json','phone-guided-chart.png','phone-guided-before-after.png'];
  const moves={'chmod and back':f=>{chmodSync(f,0o600);chmodSync(f,0o644);},'utimes to the same modification time':f=>utimesSync(f,T,T),
    'an added hard link':f=>linkSync(f,f+'.second'),'rename away and back':f=>{renameSync(f,f+'.away');renameSync(f+'.away',f);},
    'modification time one second earlier':f=>utimesSync(f,T,T-1),'modification time one second later':f=>utimesSync(f,T,T+1),'untouched':()=>{}};
  for(const [label,move] of Object.entries(moves))it('the three guided files, same bytes, '+label+': refused',()=>{
    const root=temp('times');for(const n of names){writeFileSync(join(root,n),'kept '+n,{flag:'wx'});utimesSync(join(root,n),T,T);}
    const q=witness.prepareObservation('guided',root,cfg());
    try{
      for(const n of names)move(join(root,n));
      const read=witness.newOutputReader(q);
      for(const n of names)expect(()=>read(n,1024),n).toThrow();
    }finally{q.close?.();}
  });
});

describe('finding 3: the judged list is accepted only where it will display as the table',()=>{
  const {block}=list(),ok=ledger(block),wrap=(open,close)=>ledger(open+'\n\n'+block+'\n\n'+close);
  it('the plain ledger is accepted',()=>{expect(()=>matchJudgedList(Buffer.from(ok),block)).not.toThrow();});
  const cases={
    'wrapped in details':wrap('<details>','</details>'),'wrapped in a hidden div':wrap('<div hidden>','</div>'),
    'wrapped in script':wrap('<script type="text/plain">','</script>'),'wrapped in style':wrap('<style>','</style>'),
    'wrapped in template':wrap('<template>','</template>'),'wrapped in pre':wrap('<pre>','</pre>'),'wrapped in textarea':wrap('<textarea>','</textarea>'),
    'a fence hidden behind a literal comment opener':ledger('Write <!-- to open a comment.\n\n```\n-->\n\n'+block+'\n```'),
    'an underlined heading between the heading and the block':ledger('Other plans\n===========\n\n'+block),
    'an indented heading between the heading and the block':ledger('   ## Other plans\n\n'+block)
  };
  for(const [label,bad] of Object.entries(cases))it(label+': refused',()=>{expect(()=>matchJudgedList(Buffer.from(bad),block)).toThrow();});
});
