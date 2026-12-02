// Read the unmodified native PNG, registering screen RGB to actual SVG CTM.
// Four independent probes; count stroke-colored pixels at quarter/midpoints.
// This supplements exact public polyline points and real worker measurements.
import sharp from'sharp';import{createHash}from'node:crypto';import{join}from'node:path';import{readFileSync,writeFileSync}from'node:fs';import assert from'node:assert/strict';
const dir=process.argv[2],r=JSON.parse(readFileSync(join(dir,'receipt.json'))),ink=[244,208,170],segments={originalL1:[[42,42],[42,47]],editedL1:[[42,42],[49,42]],unintendedL3:[[42,47],[49,42]],unchangedL2:[[13,17],[21,17]]},samples={};
for(const [name,q] of Object.entries(r.images)){const b=readFileSync(join(dir,name+'.png'));assert.equal(createHash('sha256').update(b).digest('hex'),q.sha256);const {data,info}=await sharp(b).removeAlpha().raw().toBuffer({resolveWithObject:true}),[a,bx,c,d,e,f]=q.matrix,screen=(x,y)=>[a*x+c*y+e,bx*x+d*y+f];const probes={};
 for(const [key,[first,last]]of Object.entries(segments)){const points=[];for(const t of [.25,.5,.75]){const uv=first.map((v,i)=>v+(last[i]-v)*t),[x,y]=screen(...uv);let nearest=Infinity,at=null,rgb=null;for(let py=Math.floor(y)-2;py<=y+1;py++)for(let px=Math.floor(x)-2;px<=x+1;px++){if(Math.hypot(px+.5-x,py+.5-y)>1.30)continue;const i=(py*info.width+px)*3,actual=[...data.subarray(i,i+3)],delta=Math.max(...actual.map((n,j)=>Math.abs(n-ink[j])));if(delta<nearest){nearest=delta;at=[px,py];rgb=actual}}points.push({uv,at,rgb,maxChannelDistanceFromStroke:nearest})}probes[key]={inkNear:points.filter(x=>x.maxChannelDistanceFromStroke<=30).length,points}}
 samples[name]={sha256:q.sha256,probes};
}writeFileSync(join(dir,'stroke-receipt.json'),JSON.stringify(samples,null,2)+'\n');
