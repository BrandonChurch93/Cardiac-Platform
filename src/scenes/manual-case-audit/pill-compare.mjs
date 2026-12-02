// Cross-build native RGB registration and same-sitting behavioral comparisons.
// Run only after pill-pixels on both private evidence directories.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';import sharp from 'sharp';
const [oldDir,newDir]=process.argv.slice(2),read=(d,n)=>JSON.parse(readFileSync(join(d,n))),sha=b=>createHash('sha256').update(b).digest('hex');
const [old,now]=[oldDir,newDir].map(d=>read(d,'receipt.json')),[op,np]=[oldDir,newDir].map(d=>read(d,'pixel-receipt.json'));
const pair={old:old.checkout,candidate:now.checkout,oldBundle:old.bundle,candidateBundle:now.bundle,viewport:now.viewport,motion:now.reducedMotion,states:{}};
for(const key of ['viewport','insets','reducedMotion','downloads','pillFileCount','violations'])assert.deepEqual(now[key],old[key],key);
if(process.env.EXTRA_RETURN_CHECKS){assert.deepEqual(now.routes.slice(0,old.routes.length),old.routes);for(const [k,v] of Object.entries(old.checks))assert.deepEqual(now.checks[k],v,k);assert.deepEqual(now.touch.slice(0,old.touch.length),old.touch);pair.addedReturnDrills={routes:now.routes.slice(old.routes.length),touch:now.touch.slice(old.touch.length),checks:Object.fromEntries(Object.entries(now.checks).filter(([k])=>!(k in old.checks)))}}
else{for(const k of ['routes','touch','checks'])assert.deepEqual(now[k],old[k],k)}
assert(!('failure' in old)&&!('failure' in now));assert.equal(old.downloads.length,1);assert.equal(now.downloads.length,1);
for(const [dir,r] of [[oldDir,old],[newDir,now]])assert.equal(sha(readFileSync(join(dir,r.downloads[0].name))),r.downloads[0].sha256);
pair.file=now.downloads[0];pair.route=now.routes.at(-1);pair.touch=now.touch;
for(const [name,state] of Object.entries(now.pill)){
 const before=old.pill[name];for(const k of ['scroll','winY','receipt','values','hit','disclosure'])assert.deepEqual(state[k],before[k],name+' '+k);
 const bb=before.rect,bb2=state.rect;
 const [a,b]=await Promise.all([[oldDir,before],[newDir,state]].map(async([d,s])=>{const png=readFileSync(join(d,s.file));assert.equal(sha(png),s.sha256);return sharp(png).removeAlpha().raw().toBuffer()}));
 const [w,h]=now.viewport;assert.equal(a.length,w*h*3);assert.equal(b.length,a.length);
 const hull=[Math.floor(Math.min(bb.x,bb2.x)-8),Math.floor(Math.min(bb.y,bb2.y)-8),Math.ceil(Math.max(bb.x+bb.w,bb2.x+bb2.w)+8),Math.ceil(Math.max(bb.y+bb.h,bb2.y+bb2.h)+8)];
 let diff=0,elsewhere=0,maxElsewhere=0;const extent=[w,h,-1,-1];for(let i=0;i<a.length;i+=3){const delta=Math.max(...[0,1,2].map(j=>Math.abs(a[i+j]-b[i+j])));if(!delta)continue;diff++;const x=(i/3)%w,y=Math.floor(i/(w*3));extent[0]=Math.min(extent[0],x);extent[1]=Math.min(extent[1],y);extent[2]=Math.max(extent[2],x);extent[3]=Math.max(extent[3],y);if(x<hull[0]||y<hull[1]||x>=hull[2]||y>=hull[3]){elsewhere++;maxElsewhere=Math.max(maxElsewhere,delta)}}
 pair.states[name]={oldRaw:sha(a),newRaw:sha(b),oldRect:bb,newRect:bb2,sameRect:JSON.stringify(bb)===JSON.stringify(bb2),fullScreenChangedPixels:diff,changedOutsideButtonPlus8px:elsewhere,maxDeltaOutsideButtonPlus8px:maxElsewhere,changedExtentInclusive:diff?extent:null,oldActive:before.active,newActive:state.active,oldFocusVisible:before.focusVisible,newFocusVisible:state.focusVisible,oldUnpaintedOver8:op.states[name].groups.allUnpaintedCapsuleCorners.changed8,newUnpaintedOver8:np.states[name].groups.allUnpaintedCapsuleCorners.changed8,newDirectPanelMismatchOver8:np.states[name].neighborMismatch.changed8};
}writeFileSync(join(newDir,'cross-receipt.json'),JSON.stringify(pair,null,2)+'\n');
