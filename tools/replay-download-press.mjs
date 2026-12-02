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
const json=file=>JSON.parse(read(file)),p=resolve(tree),bundle=staticFingerprint(join(p,'dist'));
const rev=JSON.parse(git('show',`${witness}:src/scenes/manual-case-audit/pill/${prefix}-375-no-preference.json`)).visitor.checkout;
assert.match(rev,/^[a-f0-9]{40}$/);assert.equal(git('-C',p,'diff','--name-only',rev,'--','src/app','src/ui','src/core','src/copy','src/engine','src/world/heart/*.ts','src/site','config/showcase.json').toString().trim(),'','Runtime sources changed');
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
  const cell=`${width}-${motion}`,buffers=[],rows=[];let publicCross;
  for(const [dir,shaRef,label,product,expectedBundle] of [
    [join(oldRoot,`pill-eb60-${cell}`),oldWitness,'old',old,oldBundle],
    [join(raw,`pill-${slug}-${cell}`),witness,prefix,rev,bundle]]){
    const saved=JSON.parse(git('show',`${shaRef}:src/scenes/manual-case-audit/pill/${label}-${cell}.json`));
    if(product===rev)publicCross=saved.cross;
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
    if(prefix==='dock'&&product===rev){
      for(const name of ['normal-success','status008-center','natural-bottom','returned-handoff']){
        const q=v.poses[name];assert.equal(q.row.text,'Working copy Twin v3 · Plan v2');assert(q.receipt.text.includes('Received by Room 2'));
        if(width===1920){
          // The mouse probe scrolls to the button. Its normal-success is not
          // the old footer visit's untouched first-success viewport.
          const was=rows[0].poses[name];assert(q.scrollPort.isDocument);
          assert.deepEqual([q.scrollY,q.row.box,q.receipt.box],[was.scrollY,was.row.box,was.receipt.box]);
          if(name==='returned-handoff')assert(q.scrollY===0&&!q.row.boxSafe&&!q.receipt.boxSafe);
          else assert(q.scrollY===q.scrollPort.max&&q.row.boxSafe&&q.receipt.boxSafe);
          continue;
        }
        assert(q.row.boxSafe&&q.row.box.h===44&&q.row.box.bottom===height-34&&q.rowCount===1);
        assert(q.row.hits.length===3&&q.row.hits.every(h=>h.safe&&h.hit));assert.deepEqual([q.safe.Top,q.safe.Bottom,q.scrollY],[20,34,0]);
        const data=await sharp(join(dir,name+'.png')).removeAlpha().raw().toBuffer();let total=0;
        for(const l of q.row.lines){let count=0;assert(l.inSafe);
          for(let yy=Math.floor(l.y);yy<Math.ceil(l.bottom);yy++)for(let xx=Math.floor(l.x);xx<Math.ceil(l.right);xx++){
            assert(xx>=0&&xx<width&&yy>=20&&yy<height-34);const j=(yy*width+xx)*3;
            if(.213*data[j]+.715*data[j+1]+.072*data[j+2]>=100)count++;
          }
          assert(count>0&&count===l.safeInk&&count===l.onscreenInk);total+=count;
        }assert.equal(total,631);
        if(name==='normal-success'||name==='status008-center'){assert(q.receipt.boxSafe);for(const ctl of ['submit','notifications','delivery'])assert(q.controls[ctl].boxSafe&&q.controls[ctl].hits.every(h=>h.safe&&h.hit));}
        if(name==='status008-center'&&width===375)assert(q.controls.checklist.hits.every(h=>!h.hit),'Short checklist still needs a scroll');
      }
    }
    assert.equal(v.pill['keyboard-focus'].focusVisible,true);assert.equal(v.pill['keyboard-space-down'].active,true);
    assert.equal(v.pill['ordinary-settled'].focusVisible,false);
    for(const r of px.states['keyboard-focus'].outlineContrast)assert(r.minStrongPixels>=2&&r.columns===r.columns3to1);
    buffers.push(b);rows.push(v);
  }
  assert.deepEqual(rows[0].routes,rows[1].routes);const a=buffers[0],b=buffers[1];
  let jitterTotal=0;
  for(const name of states){
    const q=rows[0].pill[name].rect;assert.deepEqual(rows[1].pill[name].rect,q);assert.equal(q.h,44);
    let remoteChanged=0,remoteMax=0;
    for(let i=0;i<a[name].length;i+=3){const j=i/3,x=j%width,y=Math.floor(j/width);
      const outside=x<q.x-8||x>q.x+q.w+8||y<q.y-8||y>q.y+q.h+8,d=delta(a[name],b[name],i);
      if(outside&&d){remoteChanged++;remoteMax=Math.max(remoteMax,d);
        // On wide only, the independently witnessed remote scene can differ by
        // one code value. Keep those differences, with an explicit bound; none
        // is allowed near the handoff panel. Do not mask the component's edges.
        assert(width===1920&&x<width/2&&d<=1,'Change outside the evidenced remote scene');}
      if(!outside&&(['ordinary-settled','release-cancelled','keyboard-focus'].includes(name)||(width===1920&&name==='ordinary-immediate')))assert.equal(d,0,'Rest, keyboard or released mouse state changed within control');}
    assert(remoteChanged<=500);assert.equal(publicCross.states[name].changedOutsideButtonPlus8px,remoteChanged);assert.equal(publicCross.states[name].maxDeltaOutsideButtonPlus8px,remoteMax);
    jitterTotal+=remoteChanged;
    n++;
  }
  const q=rows[1].pill['ordinary-immediate'].rect,was=metric(a['ordinary-immediate'],a['ordinary-settled'],width,q),
    now=metric(b['ordinary-immediate'],b['ordinary-settled'],width,q),held=metric(b['held-eight-paints'],b['ordinary-settled'],width,q);
  assert.equal(was.outsideChanged,width===1920?0:was.exterior);assert.equal(now.outsideChanged,0);assert.equal(held.outsideChanged,0);
  assert(held.insideChanged>3000);if(width!==1920)assert(now.insideChanged>3000);
  if(cell==='375-no-preference')assert.equal(sha(a['ordinary-immediate']),'c328f05b724d8c80a2e53e8b37adb41d5c45fda6a672a3a417bb1e23bc42ba37');
  console.log(cell,'deep exterior:',was.outsideChanged,'→',now.outsideChanged,`of ${now.exterior}; held interior: ${held.insideChanged}; one-code remote samples across eight comparisons: ${jitterTotal}.`);
}
console.log(`${n} registered pairs, ${images} source PNG checks, eight single-file visits. Candidate ${rev} / ${bundle}. Handoff control only; no screen gate, handset or heart approval.`);
