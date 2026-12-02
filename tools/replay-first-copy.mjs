// Replay two independent Chromium visits; never start a renderer. The old
// four-invalid case is a required negative, not evidence against the new pin.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {join,resolve} from 'node:path';
import sharp from 'sharp';
import {staticFingerprint} from './static-fingerprint.mjs';
const [product='.',privateRoot='out/work/phase-2-evidence/make-87ae0ac']=process.argv.slice(2);
const root=resolve(privateRoot),pin='87ae0ac3ce50e75eca877d72ab8233b4231ef5c2';
const bundle='4b6387e141fbdd422a793ee9d799e6cd41f83535638068751f4e7460ebb4fa90';
const sha=b=>createHash('sha256').update(b).digest('hex');
function bytes(path,hash){const b=read(join(root,path));assert.equal(sha(b),hash,path);return b;}
const report=(p,h)=>JSON.parse(bytes(p,h));
const route=report('route/entry-trace/audit.json','1155e419f4778e799c122e15d03cb5a8a4a80a9bc1a5099285bfd87cabbadf2b');
const neg=report('red/entry-trace/audit.json','a4a524146989f70ab408caeabc6da7a55bda0f6756edc14d4d0498d8192df5fa');
const contrast=report('route/first-copy-contrast.json','05aa6ddba265d776e401fef0c86554885b96571c64d9b26a5ed327ae0adf10e1');
const native=report('route/entry-pixels.json','fa28ff21a377e02db0df779e8f3a2bb18044729367e05d6ebb9b8ea35e405b49');
const geo=report('route/workspace/audit.json','b41fc18f993dc9672a3d5b472afa9280a4467e06e0f16c5fa5f2bc9f6c1ca2ae');
const controls=report('route/controls/audit.json','2b67ed0907bcfc66c5579e135c009556526e0ef68b677c24e05b80b693056b1f');
const owner=report('owner/green-ten-seconds.json','92e62e65d21a835cc2d36063f41434c178aa1269dad3b91560d7777e15d515e8');
const ownerPx=report('owner/green-ten-seconds-pixels.json','b025ba73e056bde8063561e65ea28c8c6c310e035568390dee423d667dbd8bab');
const first=report('owner/audit.json','5daa367c664baf4fbbd5785d02c1e7396835af869934cf58056c896b90791b62');
const firstPx=report('owner/helper-pixels.json','0f7c73dc74b8a77c643cd5e6ba66e2fd1cf466d4fe7352060cacd3b00c04af30');
assert.equal(staticFingerprint(join(resolve(product),'dist')),bundle);
assert.equal(execFileSync('git',['-C',product,'diff','--name-only',pin,'--','config/showcase.json','src/app','src/ui','src/copy','src/engine','src/site','src/world/heart'],{encoding:'utf8'}).trim(),'','Changed runtime inputs');
for(const r of [geo,owner,ownerPx,first,firstPx])assert.equal(r.bundle,bundle);
assert(owner.complete&&first.complete&&firstPx.passed&&ownerPx.passed&&contrast.passed);
assert.deepEqual(owner.errors,[]);assert.deepEqual(first.errors,[]);
const dim=async(b,w,h)=>{const a=await sharp(b).removeAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([a.info.width,a.info.height,a.info.channels],[w,h,3]);return a.data;};
const labels=['Start u','Start v','End u','End v'];
const strings=['first-available-paint',...([130,300,650,1200,2000,3000,4000,5000,6000,8000,10000].map(n=>`after-${n}ms`))];
const cells=x=>x.map(p=>[p.width,p.mode]).sort();assert.deepEqual(cells(route.runs),[[375,'enter'],[375,'touch'],[390,'enter'],[390,'touch']]);
for(const r of route.runs){
  const {width:w,height:h,mode}=r;assert.equal(h,w===375?667:844);
  const folder=`entry-trace/${w}-${mode}/`,raw=neg.runs.find(a=>a.width===w&&a.mode===mode);
  const g=geo.runs.find(a=>a.width===w),chars=g.ink.find(a=>a.label==='full helper').chars;
  assert.equal(chars.length,73);assert(chars.every(c=>c.hit&&c.covered===0&&c.samples>0));
  const proof=contrast.rows.find(c=>c.w===w&&c.mode===mode),mask=native.find(n=>n.width===w&&n.mode===mode).mask;
  assert(proof.passed);assert.deepEqual(proof.errors,[]);assert.equal(proof.newInvalid,0);assert.equal(proof.oldInvalid,4);
  assert.deepEqual(proof.frames.map(f=>f.label),strings.map(s=>s+'.png'));
  const decoded=async(rec,id,name)=>{const v=rec.photos.find(p=>p.file===name);return dim(bytes(id+'/'+folder+name,v.sha256),w,h);};
  const old=await decoded(raw,'red','after-10000ms.png'),end=await decoded(r,'route','after-10000ms.png');
  const control=controls.runs.find(c=>c.width===w),refFile=control.shots.find(s=>s.file==='before-deliberate-add.png');
  const clean=await dim(bytes(`route/controls/${w}/${refFile.file}`,refFile.sha256),w,h);
  const orange=(d,i)=>d[i]>160&&d[i+1]>32&&d[i+1]<150&&d[i+2]<50&&d[i]-d[i+1]>75;
  let oldOrange=0;for(let y=mask.t;y<mask.b;y++)for(let x=mask.l;x<mask.r;x++)oldOrange+=+orange(old,3*(y*w+x));
  assert.equal(oldOrange,492);assert(proof.frames.at(-1).start>=9990);
  const oldEvents=raw.states.find(s=>s.label==='after-10000ms').events.filter(e=>e.time>=raw.triggerTime-.01);
  assert.equal(oldEvents.filter(e=>e.kind==='invalid'&&e.trusted).length,4);
  assert(raw.states.find(s=>s.label==='first-available-paint').sameButton);
  for(const [j,label] of strings.entries()){
    const state=r.states.find(s=>s.label===label),e=state.events.filter(v=>v.time>=r.triggerTime-.01);
    assert(!state.sameButton);assert(!e.some(v=>['submit','invalid'].includes(v.kind)));
    assert.equal(e.filter(v=>v.kind==='click'&&v.trusted&&v.label==='Make an editable sketch').length,1);
    assert(mode==='touch'?state.focus.startsWith('<body>'):state.focus.startsWith('<input '));
    const name=label+'.png',obs=proof.frames[j],pic=await decoded(r,'route',name);
    assert.equal(obs.sha256,r.photos.find(p=>p.file===name).sha256);
    let warning=0,changed=0,samples=0;
    for(let y=mask.t;y<mask.b;y++)for(let x=mask.l;x<mask.r;x++){const i=3*(y*w+x);
      warning+=+orange(pic,i);changed+=+([0,1,2].some(k=>Math.abs(pic[i+k]-end[i+k])>8));}
    for(const c of chars){let hits=0;
      for(let y=Math.floor(c.y);y<Math.ceil(c.b);y++)for(let x=Math.floor(c.x);x<Math.ceil(c.r);x++){const i=3*(y*w+x);
        if(.213*clean[i]+.715*clean[i+1]+.072*clean[i+2]<100)continue;
        assert(pic[i]===clean[i]&&pic[i+1]===clean[i+1]&&pic[i+2]===clean[i+2],`${w}/${mode}/${label}: altered instruction glyph`);
        hits++;
      }assert(hits>0);samples+=hits;
    }
    assert.deepEqual([samples,warning,changed],[w===375?1375:1374,0,0]);assert.equal(samples,obs.exact);
  }
}
for(const r of controls.runs){
  assert.deepEqual(r.empty.map(e=>e.label.split('\n')[0]),labels);assert(r.empty.every(e=>e.trusted&&e.empty&&!e.range));
  assert.equal(r.range.length,1);assert(r.range[0].range&&r.range[0].trusted&&r.range[0].label.startsWith('Start u'));
  assert.equal(r.log.filter(e=>e.kind==='submit'&&e.trusted).length,1);
  assert.deepEqual(r.moved,['34,22 34,50','64,17 64,35','17,18 14,15']);
  for(const s of r.shots)await dim(bytes(`route/controls/${r.width}/${s.file}`,s.sha256),r.width,r.height);
  // This unmodified drill timed out after the valid move. It is not a Continue pass.
  assert.equal(r.errors.length,1);assert(r.errors[0].includes('Working plan version'));
}
for(const r of owner.runs){
  const {width:w,height:h,method:m}=r;
  const px=ownerPx.runs.find(s=>s.width===w&&s.method===m),init=first.runs.find(s=>s.width===w&&s.method===m),p=firstPx.runs.find(s=>s.width===w&&s.method===m);
  assert(r.tenAgeMs>=10000&&r.tenAgeMs<12000);assert.deepEqual(r.ten.events,[]);assert(!r.ten.oldBecameAdd&&!r.ten.originalStillConnected);
  assert(r.early.click.trusted&&r.early.click.type==='button'&&r.early.click.form===null);
  assert(m==='touch'?r.ten.active==='BODY':r.ten.active==='INPUT'&&r.ten.activeName==='Start u (mm)');
  assert(px.results.every(x=>x.ink=== (w===375?1544:1508)&&x.inkChanged===0&&x.other===0));
  assert(px.deliberateEmpty.inkChanged>900);assert.equal(r.valid.events.at(-1).name,'submit');
  assert.deepEqual(r.final,['34,22 34,50','64,17 64,35','11,7 18,14']);
  await dim(bytes(`owner/${w}-${m}-untouched-10s.png`,r.screens['untouched-10s']),w,h);
  await dim(bytes(`owner/${w}-${m}-first-compositor.png`,init.frames.find(f=>f.file===p.firstCompositor).sha256),w,h);
}
console.log('Verified old native 4-invalid control, 48 new first-to-10s pictures, all 73 helper characters in every picture, proper native empty/overflow warnings and successful Add/Apply on both phones. Separate owner run verified all four first compositor/10s image pairs. No renderer.');
