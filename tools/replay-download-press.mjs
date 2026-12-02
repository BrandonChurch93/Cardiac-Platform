// Lead's offline check: use real, native before/after screenshots, not new DOM
// renders. An immutable witness record and the rebuilt static bundle are both
// required. The source-over flash on the old phone is a mandatory red control.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {join,resolve} from 'node:path';
import sharp from 'sharp';
import {staticFingerprint} from './static-fingerprint.mjs';
const [raw,tree,slug,witness,prefix='candidate',oldRoot=raw]=process.argv.slice(2);
assert(raw&&tree&&/^[a-z0-9-]+$/.test(slug)&&/^[0-9a-f]{40}$/.test(witness)&&/^[a-z0-9-]+$/.test(prefix),
  'usage: node tools/replay-download-press.mjs EVIDENCE PRODUCT_CHECKOUT RUN_SLUG WITNESS_SHA [RECORD_PREFIX] [OLD_EVIDENCE]');
const git=(...args)=>execFileSync('git',args,{maxBuffer:10e6}),sha=b=>createHash('sha256').update(b).digest('hex');
const json=file=>JSON.parse(read(file)),p=resolve(tree),rev=git('-C',p,'rev-parse','HEAD').toString().trim(),bundle=staticFingerprint(join(p,'dist'));
const old='eb60c141bbb09ff1c910f90e297d3c4ec5df2020',oldBundle='d2a335c2fe7397cd1b6993fac8ec11e34a79dfebaafe88af9a0930c8b4393e6e';
const oldWitness='abac96c048709c87d013851b60bd737660ef2803',fileSha='ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442';
const states=['ordinary-immediate','ordinary-next-paints','ordinary-settled','held-immediate','held-eight-paints','release-cancelled','keyboard-focus','keyboard-space-down'];
const delta=(a,b,i)=>Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
function metric(a,b,width,rect){
  const {x,y,w,h}=rect,R=h/2;let exterior=0,outsideChanged=0,insideChanged=0;
  for(let row=Math.ceil(y);row<Math.floor(y+h);row++)for(let col=Math.ceil(x);col<Math.floor(x+w);col++){
    const px=col+.5,py=row+.5,cx=Math.max(x+R,Math.min(x+w-R,px));
    const d=Math.hypot(px-cx,py-y-R),v=delta(a,b,(row*width+col)*3);
    if(d>R+2){exterior++;if(v>8)outsideChanged++;}
    if(d<R-3&&v>8)insideChanged++;
  }
  assert(exterior>125);return {exterior,outsideChanged,insideChanged};
}
let n=0,images=0;
for(const [width,height,motion] of [[375,667,'no-preference'],[375,667,'reduce'],[390,844,'reduce'],[1920,1080,'reduce']]){
  const cell=`${width}-${motion}`,buffers=[],rows=[];
  for(const [dir,shaRef,label,product,expectedBundle] of [
    [join(oldRoot,`pill-eb60-${cell}`),oldWitness,'old',old,oldBundle],
    [join(raw,`pill-${slug}-${cell}`),witness,prefix,rev,bundle]]){
    const saved=JSON.parse(git('show',`${shaRef}:src/scenes/manual-case-audit/pill/${label}-${cell}.json`));
    const v=json(join(dir,'receipt.json')),px=json(join(dir,'pixel-receipt.json'));
    assert.deepEqual(px,saved.pixel);
    for(const name of states){
      // The immutable record puts CSS in pixel.states and the event/geometry
      // fields in visitor.states. Verify both, not the shape of the wrapper.
      const {css,...visitorState}=v.pill[name];assert.deepEqual(visitorState,saved.visitor.states[name]);
      assert.deepEqual(css,saved.pixel.states[name].css);
    }
    for(const k of ['checkout','appTree','bundle','insets','viewport','reducedMotion','routes','checks','downloads','pillFileCount','touch','violations'])assert.deepEqual(v[k],saved.visitor[k],k);
    assert.deepEqual(Object.keys(v.poses).sort(),[...saved.visitor.poses].sort());
    assert.equal(v.checkout,product);assert.equal(v.bundle,expectedBundle);assert.equal(v.reducedMotion,motion);assert.deepEqual(v.viewport,[width,height]);
    assert.deepEqual(v.violations,[]);assert.deepEqual(v.requests.filter(([type])=>type==='document'),[['document','/app/']]);
    assert(v.checks.atMax&&v.checks.receiptRestored&&v.touch[0].opened&&v.touch[1].closed);
    assert.equal(v.pillFileCount,1);assert.equal(v.downloads.length,1);const [f]=v.downloads;
    assert.equal(f.name,'priorbeat-c-0417-v2-demo-handoff.json');assert.equal(f.bytes,2335);assert.equal(f.sha256,fileSha);
    const file=read(join(dir,f.name));assert.equal(file.length,2335);assert.equal(sha(file),fileSha);
    const b={};
    for(const name of states){
      const m=v.pill[name],rec=px.states[name];assert.equal(m.file,`pill-${name}.png`);
      const png=read(join(dir,m.file));assert.equal(sha(png),m.sha256);assert.equal(rec.sha256,m.sha256);
      const {data,info}=await sharp(png).removeAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([info.width,info.height,info.channels],[width,height,3]);
      assert.equal(sha(data),rec.fullRgbSha256);b[name]=data;images++;
    }
    for(const [name,pose] of Object.entries(v.poses)){assert(/^[a-z0-9-]+$/.test(name));assert.equal(sha(read(join(dir,name+'.png'))),pose.screenshotSha256);images++;}
    assert.equal(v.pill['keyboard-focus'].focusVisible,true);assert.equal(v.pill['keyboard-space-down'].active,true);
    assert.equal(v.pill['ordinary-settled'].focusVisible,false);
    for(const r of px.states['keyboard-focus'].outlineContrast)assert(r.minStrongPixels>=2&&r.columns===r.columns3to1);
    buffers.push(b);rows.push(v);
  }
  assert.deepEqual(rows[0].routes,rows[1].routes);const a=buffers[0],b=buffers[1];
  for(const name of states){
    const q=rows[0].pill[name].rect;assert.deepEqual(rows[1].pill[name].rect,q);assert.equal(q.h,44);
    for(let i=0;i<a[name].length;i+=3){const j=i/3,x=j%width,y=Math.floor(j/width);
      if(x<q.x-8||x>q.x+q.w+8||y<q.y-8||y>q.y+q.h+8)assert.equal(delta(a[name],b[name],i),0,'Page moved or changed outside this control');}
    n++;
  }
  for(const k of ['ordinary-settled','release-cancelled','keyboard-focus'])assert(a[k].equals(b[k]),`${cell} ${k}: keyboard/rest changed`);
  const q=rows[1].pill['ordinary-immediate'].rect,was=metric(a['ordinary-immediate'],a['ordinary-settled'],width,q),
    now=metric(b['ordinary-immediate'],b['ordinary-settled'],width,q),held=metric(b['held-eight-paints'],b['ordinary-settled'],width,q);
  assert.equal(was.outsideChanged,width===1920?0:was.exterior);assert.equal(now.outsideChanged,0);assert.equal(held.outsideChanged,0);
  assert(held.insideChanged>3000);if(width!==1920)assert(now.insideChanged>3000);
  else assert(a['ordinary-immediate'].equals(b['ordinary-immediate']));
  if(cell==='375-no-preference')assert.equal(sha(a['ordinary-immediate']),'c328f05b724d8c80a2e53e8b37adb41d5c45fda6a672a3a417bb1e23bc42ba37');
  console.log(cell,'deep exterior:',was.outsideChanged,'→',now.outsideChanged,`of ${now.exterior}; held interior: ${held.insideChanged}.`);
}
console.log(`${n} registered pairs, ${images} source PNG checks, eight single-file visits. Candidate ${rev} / ${bundle}. Handoff control only; no screen gate, handset or heart approval.`);
