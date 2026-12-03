// CPU-only replay of one historical sitting. The ledger digest enrolls all
// six original PNG digests and byte lengths; nothing in the packet is executed.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {lstatSync,readFileSync,readdirSync,realpathSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {staticFingerprint} from './static-fingerprint.mjs';

const source='3cfaebd6152eb6ca86e9bc46c5a6e6d857cba702';
const dist='f6bdd7aaec473265e1e5080822cf360e52bfc20cd5e1d846ce554594878db3e8';
const ledger='24f23e8bb4b0af3e4a16437344142c05476a50b34cd0fa12f7716cfd99e18d65';
const names=['01-cold-no-cut','02-site-1-no-cut','03-all-sites-no-cut','04-all-sites-v2','05-before-and-after','06-comparison-detail'];
const stem='/app/case/c-0417/plan/',worker='/assets/worker-C7rcLv4u.js';
const paths=['start/','run/','result/'].map(s=>stem+s);
const codes=['PL-1','PL-3','PL-4'],titles=['Start the fault','Run it','Before and after'];
const keys=['Pacing','Sites tested','Loops found','Lines','Length','Points'];
const loops=['Loop 1 · 410 ms','Loop 2 · 365 ms','Loop 3 · 452 ms'];
const before='Before · 3 loops from 26 sites in the completed no-cut calculation.';
const sha=b=>createHash('sha256').update(b).digest('hex');
const same=assert.deepEqual;

// Replay the pre-enrolled pl-proof judge's input/worker/route/frame
// predicates. This sitting used the extra sixth frame to expose lower rows.
export function judgePacing(rows){
  const all=k=>rows.filter(r=>r.kind===k).map(r=>r.data);
  const one=k=>{const a=all(k);assert.equal(a.length,1,k);return a[0];};
  const t=one('transport');assert.match(t.base,/^http:\/\/127\.0\.0\.1:[1-9]\d*$/);
  same([t.pages,t.downloads],[1,0]);
  const urls=paths.map(p=>t.base+p);
  same(t.docs,urls.slice(0,1));same(t.nav,urls);
  same(t.workers,Array(3).fill(t.base+worker));
  same(all('worker').map(w=>[w.index,w.url]),t.workers.map((url,i)=>[i+1,url]));
  const targets=['choose-site-1','run-1','choose-all','run-2','go-run','choose-v2','run-3','go-result'];
  const tg=all('target');same(tg.map(x=>x.name),targets);
  assert(tg.every(x=>x.hit===true&&x.disabled===false&&x.x>=0&&x.y>=0&&x.x<1920&&x.y<1080));
  same(tg.filter(x=>x.href).map(x=>x.href),paths.slice(1));
  const input=one('input');assert(input.length<80&&input.every(e=>e.trusted===true),'Untrusted input');
  const actions=input.filter(e=>e.type==='change'||(e.type==='click'&&['A','BUTTON'].includes(e.tag)))
    .map(e=>[e.screen,e.tag,e.type==='change'?e.value:e.name]);
  same(actions,[['PL-1','SELECT','0'],['PL-1','BUTTON','Run local study'],['PL-1','SELECT','all'],
    ['PL-1','BUTTON','Run local study'],['PL-1','A','Run it'],['PL-3','SELECT','v2'],
    ['PL-3','BUTTON','Run local study'],['PL-3','A','Before and after']]);

  const frames=all('frame'),originals=all('original'),first=frames[0].s;
  same(frames.map(f=>f.label),names);same(originals.map(o=>o.label),names);
  assert(originals.every(o=>BigInt(o.end)>BigInt(o.start)));
  same([first.empty,first.plan,first.site,first.computed,first.rows,first.before],[true,'none','All sites',false,[],null]);
  function result(s,i){
    const v2=i>=3;
    same([s.plan,s.scope,s.computed,s.empty],[v2?'v2':'none',(v2?'Plan v2':'No-cut baseline')+' · invented wall coordinates, not a patient simulation.',true,false]);
    same(s.rows.map(x=>x[0]),keys);
    same(s.rows.map(x=>x[1]),[i===1?'Site 1':'All sites',i===1?'1':'26',v2?'0':'3',v2?'2':'0',v2?'46 mm':'0 mm',v2?'14':'0']);
    same(s.loops,v2?[]:loops);
  }
  for(const [i,{s}] of frames.entries()){
    const route=i<3?0:i===3?1:2;
    same([s.src,s.screen,s.h1],[paths[route],codes[route],titles[route]]);
    assert(s.sameDoc&&Number.isFinite(s.origin)&&s.origin===first.origin&&s.ready&&!s.busy&&!s.reduced);
    same(s.viewport,[1920,1080,1]);if(i)result(s,i);
    assert.equal(s.planOption,i<3?'No plan selected':'Plan v2 — recorded approved version');
    assert.equal(s.before,i>=4?before:null);
    if(i)same(s.visible,i===4?[true,true,true,false,false,false]:Array(6).fill(true));
  }
  assert(frames[4].s.beforeVisible&&frames[5].s.beforeVisible);
  const stale=one('after-all-before-run');assert.equal(stale.site,'All sites');result(stale,1);
  const carried=one('pl3-carried');assert.equal(carried.screen,'PL-3');result(carried,2);
  const empty=one('v2-before-run');same([empty.screen,empty.plan,empty.empty,empty.computed,empty.rows],['PL-3','v2',true,false,[]]);
  // Distinguish stale/carried data from a new calculation: exactly one actual
  // worker between each run and its new result, before comparison navigation.
  const order=rows.map(({kind,data})=>kind==='worker'?'W'+data.index:kind==='target'?data.name:
    ['original','frame'].includes(kind)?kind+':'+data.label:kind);
  const pose=i=>['original:'+names[i],'frame:'+names[i]];
  same(order,[...pose(0),targets[0],targets[1],'W1',...pose(1),targets[2],'after-all-before-run',targets[3],
    'W2',...pose(2),targets[4],'pl3-carried',targets[5],'v2-before-run',targets[6],'W3',
    ...pose(3),targets[7],...pose(4),...pose(5),'input','transport']);
}

function bindProduct(repo){
  const git=(...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8'});
  const inputs=['src','config','public','package.json','package-lock.json','index.html','vite.config.ts',
    'tools/validate.mjs','tools/route-files.mjs','tools/credits.mjs','tools/static-fingerprint.mjs'];
  assert.equal(git('merge-base',source,'HEAD').trim(),source,'Wrong pacing lineage');
  for(const spec of [['diff','--name-only',source,'HEAD'],['diff','--cached','--name-only',source],['ls-files','--others']])
    assert.equal(git(...spec,'--',...inputs),'','Pacing product input drift');
  // Read actual worktree bytes too, including skip-worktree/assume-unchanged
  // entries which git diff can otherwise silently omit.
  for(const entry of git('ls-tree','-rz',source,'--',...inputs).split('\0').filter(Boolean)){
    const [,id,name]=/^100(?:644|755) blob ([a-f0-9]{40})\t(.+)$/.exec(entry)??[];
    assert(name,'Invalid product entry');const p=join(repo,name);
    assert(realpathSync(p)===p&&lstatSync(p).isFile(),'Redirected product input: '+name);
    const b=readFileSync(p);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),id,'Pacing product input drift: '+name);
  }
  const mounted=join(repo,'dist');
  function count(d){assert(lstatSync(d).isDirectory(),'Redirected distribution');return readdirSync(d,{withFileTypes:true}).reduce((n,e)=>{
    if(e.isDirectory())return n+count(join(d,e.name));assert(e.isFile(),'Non-regular distribution entry');return n+1;
  },0);}
  assert.equal(count(mounted),70,'Wrong pacing distribution size');
  assert.equal(staticFingerprint(mounted),dist,'Wrong pacing distribution bytes');
}

export function replayCurrentPacing(repo='.',evidence=process.env.CARDIAC_CURRENT_PACING_ROOT??'out/work/ordinary-current-pacing'){
  repo=realpathSync(repo);const root=resolve(repo,evidence);
  assert(realpathSync(root)===root&&lstatSync(root).isDirectory(),'Redirected pacing packet');
  const files=['ledger.ndjson',...names.map(n=>n+'.png')].sort();
  same(readdirSync(root).sort(),files,'Pacing packet requires original ledger and six PNGs only');
  function bytes(name,size){
    const p=join(root,name),info=lstatSync(p);
    assert(info.isFile()&&info.size===size,'Wrong pacing file type or length: '+name);
    return readFileSync(p);
  }
  const raw=bytes('ledger.ndjson',11382);
  assert.equal(sha(raw),ledger,'Unreviewed raw pacing ledger');
  const rows=raw.toString('utf8').trimEnd().split('\n').map(l=>JSON.parse(l));judgePacing(rows);
  for(const {data:o} of rows.filter(r=>r.kind==='original')){
    const b=bytes(o.label+'.png',o.bytes);
    assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(b.toString('ascii',12,16),'IHDR');
    same([b.readUInt32BE(16),b.readUInt32BE(20)],[1920,1080]);
    assert.equal(sha(b),o.sha256,'Image does not match enrolled pacing frame: '+o.label);
  }
  bindProduct(repo);
  return {status:'VERIFIED',source,dist,viewport:[1920,1080],workerStarts:3,originalPNGs:6,
    screenAggregate:'HOLD',clinicalOrAestheticApproval:false};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{
    assert.equal(process.argv.length,4,'PRODUCT EVIDENCE required');
    console.log(JSON.stringify(replayCurrentPacing(process.argv[2],process.argv[3])));
  }catch(e){console.error(e.message.split('\n')[0]);process.exitCode=1;}
}
