// Registered full button + surroundings; compare native RGB to an unaltered
// same-document, same-scroll reference. No masking/recoloring of saved PNGs.
import {readFileSync,writeFileSync} from 'node:fs';import {join,basename} from 'node:path';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import sharp from 'sharp';
const [dir,supplied]=process.argv.slice(2),r=JSON.parse(readFileSync(join(dir,'receipt.json'))),decode=async b=>sharp(b).removeAlpha().raw().toBuffer({resolveWithObject:true}),sha=b=>createHash('sha256').update(b).digest('hex');
const ref=r.pill['ordinary-settled'],base=await decode(readFileSync(join(dir,ref.file))),states={...r.pill};if(supplied)states.suppliedStatus={...ref,file:basename(supplied),sha256:sha(readFileSync(supplied))};
const out={product:r.checkout,bundle:r.bundle,viewport:r.viewport,reducedMotion:r.reducedMotion,reference:ref.sha256,method:'Native RGB. Exact signed distances to measured horizontal capsule. Foreground, curved outline ring, outside-paint remnants and unaffected panel area compared across the complete registered component; direct same-row neighboring panel color separately matched.',states:{}};
for(const [name,s] of Object.entries(states)){
 const buf=readFileSync(name==='suppliedStatus'?supplied:join(dir,s.file));assert.equal(sha(buf),s.sha256);const {data,info}=await decode(buf);assert.deepEqual(info,base.info);
 const bb=s.rect;assert.deepEqual(bb,ref.rect);assert.deepEqual(s.scroll,ref.scroll);const read=(src,x,y)=>Array.from(src.subarray((y*info.width+x)*3,(y*info.width+x)*3+3));const width=info.width;
 const groups=Object.fromEntries(['pillInterior','focusRingBand','allUnpaintedCapsuleCorners','exteriorBeyondFocusRing','surroundingPanel','componentAndSurround'].map(k=>[k,{samples:0,changed8:0,changed20:0,maxDelta:0,sumDelta:0}]));
 const counts=[0,0,0,0],neighborMismatch={samples:0,changed8:0,absoluteMax:0},tap=[51,181,229],lin={dot:0,norm:0,ss:0,n:0},rows=[],rad=bb.h/2,l=bb.x,t=bb.y,rt=l+bb.w,b=t+bb.h,cy=t+rad,gather=(key,diff)=>{const a=groups[key];a.samples++;a.changed8+=diff>8;a.changed20+=diff>20;a.maxDelta=Math.max(a.maxDelta,diff);a.sumDelta+=diff};
 for(let y=Math.max(0,Math.floor(t-8));y<Math.min(info.height,Math.ceil(b+8));y++){let all=0,changed=0;
  for(let x=Math.max(0,Math.floor(l-8));x<Math.min(width,Math.ceil(rt+8));x++){const px=x+.5,py=y+.5,cx=Math.min(Math.max(px,l+rad),rt-rad),dist=Math.hypot(px-cx,py-cy)-rad;
   const insideRect=px>=l&&px<rt&&py>=t&&py<b,p=read(data,x,y),q=read(base.data,x,y),delta=Math.max(...p.map((v,i)=>Math.abs(v-q[i])));
   gather('componentAndSurround',delta);
   if(dist< -1.5)gather('pillInterior',delta);
   if(dist>=1.5&&dist<=6.5)gather('focusRingBand',delta);
   if(!insideRect&&dist>7)gather('surroundingPanel',delta);
   if(insideRect&&dist>1.5){all++;changed+=delta>8;gather('allUnpaintedCapsuleCorners',delta);if(dist>6.5)gather('exteriorBeyondFocusRing',delta);if(delta>8)counts[(py>cy?2:0)+(px>(l+rt)/2?1:0)]++;
    // Independent spatial control, not just comparison to another button state:
    // interpolate actual untouched panel RGB at either side of the button on each row.
    const xl=Math.floor(l)-6,xr=Math.ceil(rt)+6,a=read(data,xl,y),b=read(data,xr,y),mix=(x-xl)/(xr-xl);const e=Math.max(...p.map((v,i)=>Math.abs(v-(a[i]+mix*(b[i]-a[i])))));neighborMismatch.samples++;neighborMismatch.changed8+=e>8;neighborMismatch.absoluteMax=Math.max(neighborMismatch.absoluteMax,e);
    for(let i=0;i<3;i++){const u=tap[i]-q[i],v=p[i]-q[i];lin.dot+=u*v;lin.norm+=u*u;lin.ss+=v*v;lin.n++;}
   }
  }if(all)rows.push([y,all,changed]);
 }
 const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0),bars=[];
 for(const side of ['top','bottom']){let columns=0,columns3to1=0,strongestMin=Infinity,minStrongPixels=10;
 for(let x=Math.ceil(l+rad+6);x<Math.floor(rt-rad-6);x++){let strongest=1,strong=0;
  for(let n=1;n<=7;n++){const y=side==='top'?Math.floor(t)-n:Math.ceil(b)+n-1;if(y<0||y>=info.height)continue;const a=lum(read(data,x,y)),q=lum(read(base.data,x,y));const rat=(Math.max(a,q)+.05)/(Math.min(a,q)+.05);strong+=rat>=3;strongest=Math.max(strongest,rat)}
  columns++;columns3to1+=strong>0;minStrongPixels=Math.min(minStrongPixels,strong);strongestMin=Math.min(strongestMin,strongest)}
  bars.push({side,columns,columns3to1,minStrongPixels,strongestContrastAtWorstColumn:+strongestMin.toFixed(2)})}
 const alpha=lin.dot/lin.norm;for(const v of Object.values(groups)){v.meanMaxChannelDelta=+(v.sumDelta/v.samples).toFixed(3);delete v.sumDelta}
 out.states[name]={file:s.file,sha256:s.sha256,rect:bb,css:name==='suppliedStatus'?null:s.css,focused:name==='suppliedStatus'?null:s.focused,focusVisible:name==='suppliedStatus'?null:s.focusVisible,active:name==='suppliedStatus'?null:s.active,groups,changedByQuadrant:counts,neighborMismatch,outlineContrast:bars,sourceOverVsCyan:{alpha:+alpha.toFixed(5),channelRMSE:+Math.sqrt(Math.max(0,lin.ss-2*alpha*lin.dot+alpha*alpha*lin.norm)/lin.n).toFixed(4)},scanlines:rows};
}
for(const state of Object.values(out.states)){const jpgFree=await decode(readFileSync(supplied&&state.file===basename(supplied)?supplied:join(dir,state.file)));state.fullRgbSha256=sha(jpgFree.data)}
writeFileSync(join(dir,'pixel-receipt.json'),JSON.stringify(out,null,2)+'\n');for(const [key,v] of Object.entries(out.states))console.log(key,JSON.stringify({capsule:v.groups.allUnpaintedCapsuleCorners,interiorChanged:v.groups.pillInterior.changed8,ringChanged:v.groups.focusRingBand.changed8,panelChanged:v.groups.surroundingPanel.changed8,spatial:v.neighborMismatch,over:v.sourceOverVsCyan}));
