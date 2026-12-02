// Read-only replay. No browser, renderer, screenshot creation, or rewritten originals.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,lstatSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const dir=resolve(process.argv[2]??'');
const mode=process.argv[3],firstCopy=mode==='--first-copy',safeDisclosure=mode==='--safe-disclosure',atlasRing=mode==='--atlas-ring',hasImmediate=firstCopy||safeDisclosure||atlasRing;
assert.equal(process.argv.length,hasImmediate?4:3,'Usage: node tools/verify-dock-intake.mjs PRIVATE_INTAKE_DIRECTORY [--first-copy|--safe-disclosure|--atlas-ring]');
const profile=atlasRing?JSON.parse(readFileSync('kit/evidence/phase-1-atlas-ring-inputs.json')):null;
const sha=b=>createHash('sha256').update(b).digest('hex');
const raw=readFileSync(join(dir,'audit.json')),audit=sha(raw);
assert.equal(audit,profile?.protected.intake??(safeDisclosure?'a63be4c65c1ae40cd50918f965d956062fcfeeac3d7579ae1eb2ea98d0e1a813':firstCopy?'04d0bace052064d5021d1602931fea5d03e7019a877fbba068fd7dd6c69b457c':'cec348acb7f60dbf446e2e977409d74f914a91fe9ac539b173242e5fd2020c27'),'Wrong original audit');
const r=JSON.parse(raw);
assert.equal(r.rev,profile?.source??(safeDisclosure?'852b2f0d20cc6a540f9bf254e2a53554dde844f4':firstCopy?'87ae0ac3ce50e75eca877d72ab8233b4231ef5c2':'6bb95bd6cd96046abea969e9e097a576d85ac525'));
assert.equal(r.bundle,profile?.freshCapture.bundleSha256??(safeDisclosure?'a96e0b79a5748429816c21452b241b004950d6b376cde9ce15f034b89fd8f8a5':firstCopy?'4b6387e141fbdd422a793ee9d799e6cd41f83535638068751f4e7460ebb4fa90':'9e3221a9aee88fc5558854161ca3383f567f92bebc189ec64e09b644251e9455'));
assert.equal(r.mode,'intake');assert(r.measured&&r.passed);
const EXPECT=['Close dialog','Keep proposed outline','Hold for recheck'];
const notes=['Amber: proposed outline · Mint: reconstructed edge. The proposal is deliberately offset by (0, 2) mm in this model plane.',
  '“Review next flagged item” applies the reconstructed edge and advances. Keep the proposal instead, or hold the item to block signing.'];
const name='Other outline decisions',description='B · Slice 142 · Exterior. Keep the proposal, or leave this outline unresolved for recheck. '+notes.join(' ');
const inside=(x,y,b)=>b&&x>=b.l&&x<b.r&&y>=b.t&&y<b.b;
const rgb=(b,w,x,y)=>{const i=3*(y*w+x);return [b[i],b[i+1],b[i+2]]};
const entries=p=>readdirSync(p).sort();
const regular=p=>assert(lstatSync(p).isFile(),'Not a regular original: '+p);
const manifest=new Set(['audit.json']);regular(join(dir,'audit.json'));
const summary=[];let trials=0,files=0;
const escapeReturns=[];
assert.deepEqual(r.runs.map(t=>[t.w,t.h]).sort((a,b)=>a[0]-b[0]),[[375,667],[390,844]]);
// Compare text glyphs against independently positioned native reference PNGs.
// Predict normal dimming, allowing local shadow estimated from an actual dark
// neighbor; demand surviving native contrast, not merely a DOM range or flag.
function glyphs(native,source,geom,ref,key,w,h,safe,modal,chip=false){
  const rows=geom[key],refs=ref[key];assert.equal(rows.length,refs.length);
  let total=0,accepted=0;
  for(let i=0;i<rows.length;i++){const a=rows[i],b=refs[i];assert.equal(a.text,b.text);assert.equal(a.chars.length,b.chars.length);
    let rowN=0,rowV=0;
    for(let j=0;j<a.chars.length;j++){const c=a.chars[j],q=b.chars[j];assert.equal(c.c,q.c);if(!c.c.trim())continue;
      assert(c.t>=safe.t&&c.b<=safe.b&&c.l>=safe.l&&c.r<=safe.r,'clipped text: '+a.text);
      const dx=Math.round(q.l-c.l),dy=Math.round(q.t-c.t);let n=0,v=0;
      for(let y=Math.ceil(c.t);y<Math.floor(c.b);y++)for(let x=Math.ceil(c.l);x<Math.floor(c.r);x++){
        const xx=x+dx,yy=y+dy;assert(xx>=0&&xx<w&&yy>=0&&yy<h);
        const fg=rgb(source,w,xx,yy);if(Math.max(...fg)<104)continue;
        assert(!inside(x,y,geom.dialog),'covered note or chip glyph');n++;
        const actual=rgb(native,w,x,y),pred=fg.map((v,k)=>modal ? .75*v+[8,8,7][k]*.25 : v);
        let ok=actual.every((v,k)=>Math.abs(v-pred[k])<=4);
        if(modal){const radius=chip?14:7;let at=null,low=Infinity;
          for(let d=-radius;d<=radius;d++){if(x+d<0||x+d>=w||xx+d<0||xx+d>=w||inside(x+d,y,geom.dialog)||(chip&&!inside(x+d,y,geom.chipBox)))continue;
            const l=Math.max(...rgb(source,w,xx+d,yy));if(l<low){at=d;low=l}}
          if(at===null||low>72)ok=false;else{
            const bg=rgb(source,w,xx+at,yy),nativeBg=Math.max(...rgb(native,w,x+at,y));
            const scale=Math.min(1.05,nativeBg/Math.max(1,...bg.map((v,k)=>.75*v+.25*[8,8,7][k])));
            ok=(ok||actual.every((v,k)=>Math.abs(v-scale*pred[k])<=6))&&Math.max(...actual)-nativeBg>=8;
          }
        }
        if(ok)v++;
      }
      assert(!n||v>=.8*n,'missing native character: '+c.c);rowN+=n;rowV+=v;
    }
    assert(rowN>0&&rowV>=.98*rowN,'missing native line: '+a.text);total+=rowN;accepted+=rowV;
  }return [accepted,total];
}
for(const t of r.runs){
 const {w,h}=t,base=join(dir,String(w));assert(lstatSync(base).isDirectory());
 assert.deepEqual(t.insets,[20,34]);assert.deepEqual(t.errors,[]);assert.deepEqual(t.faults,[]);assert(t.finalAtlas);
 const png=new Map(),buffers=new Map();const get=async k=>{if(!buffers.has(k)){
    assert(png.has(k),'missing native original '+k);const d=await sharp(png.get(k)).removeAlpha().raw().toBuffer({resolveWithObject:true});
    assert.deepEqual([d.info.width,d.info.height,d.info.channels],[w,h,3]);buffers.set(k,d.data);
 }return buffers.get(k)};
 for(const s of t.shots){assert.match(s.name,/^[A-Za-z0-9_-]+$/);assert(!png.has(s.name));
   const path=join(base,s.name+'.png');regular(path);const b=readFileSync(path);assert.equal(sha(b),s.sha,s.name);
   const info=await sharp(b).metadata();assert.deepEqual([info.format,info.width,info.height],['png',w,h],s.name);
   png.set(s.name,b);manifest.add(w+'/'+s.name+'.png');files++}
 assert.deepEqual(entries(base),[...png.keys()].map(k=>k+'.png').sort());
 assert.equal(png.size,w===375?(hasImmediate?35:34):26);
 const cold=t.cold;assert.deepEqual(cold.before,cold.after);for(const [state,ready] of [[cold.before,false],[cold.ready,true]]){
    assert.equal(state.ready,ready);assert.equal(state.remaining,'4');assert.equal(state.flag,'A');assert.deepEqual(state.rows,[]);
    assert.deepEqual(state.actual,EXPECT.map((label,i)=>[label,i>0&&!ready]));
 }
 for(const c of [t.ordinaryClosed,t.closed,...(w===375?[t.sentinelClosed]:[])]){
    assert.deepEqual(c.map(b=>b.label),['Review next flagged item','Keep/hold alternatives']);assert(c.every(b=>b.enabled&&b.full&&b.rect.r-b.rect.l>=44&&b.rect.b-b.rect.t>=44));
 }
 for(const [modal,state] of [[t.modalTouch,'touch'],[t.modalKeyboard,'keyboard']]){
   assert(modal.modal&&modal.full);assert.equal(modal.focus,EXPECT[0]);assert.deepEqual(modal.buttons.map(b=>b.label),EXPECT);
   assert(modal.buttons.every(b=>!b.disabled&&b.hits.length===9&&b.hits.every(Boolean)&&b.rect.b-b.rect.t>=44&&b.rect.r-b.rect.l>=44));
   const pic=await get('TW4-B-alternatives-'+state+'-open');
   const inks=modal.buttons.map(({rect})=>{let count=0;for(let y=Math.ceil(rect.t)+4;y<Math.floor(rect.b)-4;y++)
     for(let x=Math.ceil(rect.l)+4;x<Math.floor(rect.r)-4;x++)if(pic[3*(y*w+x)]>=115)count++;return count});
   assert.deepEqual(inks,[180,725,468]);assert.deepEqual(inks,modal.ink);
 }
 assert.deepEqual(t.keyFocus,EXPECT.slice(1));assert(t.resumeState.sameAtlas&&t.resumeState.slice==='142');
 const before='TW4-status007-canvas-center',after='TW4-B-closed-after-Escape',p=t.poses[before],q=t.poses[after];
 assert.deepEqual(p.canvas,q.canvas);assert.equal(p.scroll,q.scroll);
 const A=await get(before),Z=await get(after);let escapePixels=0;
 for(let y=Math.ceil(p.canvas.t);y<Math.floor(p.canvas.b);y++)for(let x=Math.ceil(p.canvas.l);x<Math.floor(p.canvas.r);x++){
   assert.deepEqual(rgb(A,w,x,y),rgb(Z,w,x,y),'matched Escape changed slice RGB');escapePixels++;
 }escapeReturns.push({w,scroll:p.scroll,identicalCanvasPixels:escapePixels});
 for(const [i,v] of t.trials.entries()){
    const id=i<2?'B':'C',action=i<2?'Proposed outline':'Held for recheck';
    assert.equal(v.i,i);assert.equal(v.id,id);assert.equal(v.mode,i%2?'keyboard':'touch');assert.equal(v.choice,EXPECT[i<2?1:2]);
    assert(v.changed&&v.beforeRow!==v.afterRow&&v.beforeRow.includes('Reconstructed edge')&&v.afterRow.split(' · ').at(-2).endsWith(action));
    const [oldHash,newHash]=i<2?['e9a97f15','d65934f5']:['4d640331','unresolved'];
    assert(v.beforeRow.endsWith('Reconstructed edge · '+oldHash));assert.equal(v.afterRow,v.beforeRow.slice(0,-(' · '+oldHash).length)+' → '+action+' · '+newHash);
    assert(v.samples.length>=4&&v.samples.every(s=>s.focused&&!s.disabled&&s.name==='Keep/hold alternatives')&&v.samples.at(-1).ready);
    trials++;
 }assert.equal(t.trials.length,4);
 assert(t.recovery.every(v=>v.samples.length>=4&&v.samples.every(s=>s.focused&&!s.disabled)&&v.samples.at(-1).ready));
 assert.deepEqual(t.notes.map(n=>n.pose).sort(),(w===375?['ordinary','matched','ordinary-717','collision-650']:['ordinary','matched']).sort());
 for(const n of t.notes){
    const k='note-'+n.pose+'-',states=['closed','open','reference','return'];
    assert.deepEqual(n.hashes,states.map(s=>sha(png.get(k+s))));
    const [closed,open,ref,back]=await Promise.all(states.map(s=>get(k+s)));
    const {closed:a,open:b,reference:g}=n.ranges,header=a.fixedHeader;
    const safe={l:0,t:Math.max(20,header.b),r:w,b:h-34},full={l:0,t:20,r:w,b:h-34};
    assert.deepEqual(n.safe,safe);assert.deepEqual(n.text,notes);assert.deepEqual(a.text,notes);assert.deepEqual(b.text,notes);
    assert.equal(b.backdrop,'rgba(8, 8, 7, 0.25)');assert.equal(n.ax.name,name);assert.equal(n.ax.description,description);
    assert.equal(b.description.map(q=>q.text).join(' '),description);assert.equal(n.ax.subtree[0].role,'dialog');
    assert.deepEqual(n.ax.subtree.filter(x=>x.role==='button'&&!x.ignored).map(x=>x.name),EXPECT);
    assert.equal(a.slice,'142');assert.equal(b.slice,'142');assert.equal(a.mode,'both');assert.equal(b.mode,'both');
    assert.equal(n.dismissScroll,n.scroll);assert(!a.dialog&&b.dialog.t>=safe.t&&b.dialog.b<=safe.b);
    const coveredControls=b.backgroundActions.filter(({rect:c})=>c.l<b.dialog.r&&c.r>b.dialog.l&&c.t<b.dialog.b&&c.b>b.dialog.t);
    assert.deepEqual(coveredControls,n.occludedActions);
    assert.deepEqual(coveredControls.map(x=>x.label),n.pose==='ordinary-717'?['Review next flagged item','Keep/hold alternatives']:[]);
    const delta=[b.canvas.l-a.canvas.l,b.canvas.t-a.canvas.t];assert.deepEqual(delta,n.coverage.delta);
    assert.deepEqual(delta,[0,n.scroll-n.openScroll]);assert.equal(a.canvas.r-a.canvas.l,250);assert.equal(a.canvas.b-a.canvas.t,250);
    if(n.pose==='matched')assert.equal(n.scroll,w===375?606:584);
    if(n.pose==='ordinary-717')assert.equal(n.scroll,717);
    if(n.pose==='matched')assert(a.canvas.t>=safe.t&&a.canvas.b<=safe.b);
    if(n.pose==='collision-650'){
      if(hasImmediate)assert.deepEqual(n.immediateTouchClose,{sha:sha(png.get(k+'immediate-touch-close')),closed:sha(png.get(k+'closed')),sameBytes:false,scroll:650});
      else assert(!n.immediateTouchClose,'Primary audit does not contain supplemental immediate Close evidence');
    }
    if(n.pose==='collision-650')assert.deepEqual([n.scroll,n.openScroll,n.dismissScroll],[650,611,650]);
    else if(atlasRing&&n.pose==='ordinary')assert.deepEqual([n.scroll,n.openScroll,n.dismissScroll],w===375?[631,611,631]:[633,633,633]);
    else if(safeDisclosure&&n.pose==='ordinary')assert.deepEqual([n.scroll,n.openScroll,n.dismissScroll],w===375?[636,611,636]:[767,767,767]);
    else assert.equal(n.scroll,n.openScroll);
    const counts=[0,0],recovered=[0,0];let pixels=0,unshiftedMatches=0;
    for(let y=Math.ceil(a.canvas.t);y<Math.floor(a.canvas.b);y++)for(let x=Math.ceil(a.canvas.l);x<Math.floor(a.canvas.r);x++){
      if(!inside(x,y,safe))continue;
      const v=rgb(closed,w,x,y);assert.deepEqual(rgb(back,w,x,y),v,'returned section RGB');pixels++;
      const color=v[0]>v[1]+12&&v[1]>v[2]+7?0:v[1]>v[0]+12&&v[1]>v[2]+3?1:-1;if(color<0)continue;
      counts[color]++;const xx=x+delta[0],yy=y+delta[1];assert(inside(xx,yy,safe)&&!inside(xx,yy,b.dialog),'contour newly occluded');
      const u=rgb(open,w,xx,yy),pred=v.map((z,i)=>.75*z+.25*[8,8,7][i]);
      if(u.every((z,i)=>Math.abs(z-pred[i])<=4))recovered[color]++;
      if(rgb(open,w,x,y).every((z,i)=>Math.abs(z-pred[i])<=4))unshiftedMatches++;
    }
    // At its naturally reached scroll=775, this successor's short ordinary
    // baseline samples three more amber and two fewer mint pixels. Keep the
    // actual baseline fixed for this pose; ALL must still return after opening.
    const natural775=firstCopy&&w===375&&n.pose==='ordinary';
    if(natural775)assert.deepEqual([n.scroll,n.openScroll,n.dismissScroll],[775,775,775]);
    assert.deepEqual(counts,[n.coverage.previous.amber,n.coverage.previous.mint]);assert.deepEqual(counts,natural775?[1706,1995]:[1703,1997]);
    assert.deepEqual(recovered,counts,'translated native RGB mismatch '+w+'/'+n.pose);
    if(n.pose==='collision-650')assert(unshiftedMatches<370,'Untranslated negative unexpectedly matches');
    const ink={};for(const key of ['legend','help']){
       ink[key]=[glyphs(closed,ref,a,g,key,w,h,safe,false),glyphs(open,ref,b,g,key,w,h,safe,true),glyphs(back,ref,a,g,key,w,h,safe,false)];
    }
    ink.chip=glyphs(open,closed,b,a,'chip',w,h,full,true,true);
    assert.deepEqual(ink.chip,[439,439]);
    summary.push({w,pose:n.pose,scroll:[n.scroll,n.openScroll,n.dismissScroll],contours:counts,matchedRgb:recovered,
      unshiftedMatches,coveredInertActions:coveredControls.map(c=>c.label),returnedPixels:pixels,ink});
 }
 const closes=t.hits.filter(v=>v.label==='Touch Close'||v.label==='Touch Close collision 650');
 assert.equal(closes.length,w===375?2:1);
 for(const v of closes){assert(v.act&&v.allNineHits&&v.nativeModal&&v.paint.modal&&v.paint.probes.length===9&&v.paint.probes.every(q=>q.owner));
    assert.equal(v.scroll,v.label.endsWith('650')?611:w===375?606:584);
    assert.deepEqual([v.x,v.y,v.rect.width,v.rect.height],[w===375?317.875:332.875,92,64.25,44]);
    assert.deepEqual(v.events.map(e=>[e.type,e.trusted]),[['pointerdown',true],['pointerup',true],['click',true]]);
    assert(v.events.every(e=>e.target==='button[Close dialog]'));assert(v.paint.ancestors.includes('dialog[Other outline decisions]'));
 }
}
assert.equal(trials,8);assert.equal(files,hasImmediate?61:60);assert.deepEqual(entries(dir),['375','390','audit.json']);
console.log(JSON.stringify({audit,revision:r.rev,bundle:r.bundle,originalFiles:manifest.size,pngs:files,changes:trials,poses:summary,escapeReturns,
  scope:hasImmediate?'Primary plus an immediate Close; the separately re-derived immediate rectangle is checked by the successor gate. No human legibility verdict inferred.':'Primary originals only. Return PNG follows a separate reference acquisition; no immediate-Close PNG or human legibility verdict inferred.'},null,2));
