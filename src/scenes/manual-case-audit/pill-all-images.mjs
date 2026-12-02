// Native whole-screen comparisons including the screenshots before submit,
// after receipt and after navigation. Never rewrite a supplied input.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';import{join}from'node:path';
import{createHash}from'node:crypto';import assert from'node:assert/strict';import sharp from'sharp';
const [old,first,next]=process.argv.slice(2),dirs=[old,first,next],files=d=>readdirSync(d).filter(p=>p.endsWith('.png')).sort(),names=files(next);
for(const dir of dirs)assert.deepEqual(files(dir),names);
const digest=b=>createHash('sha256').update(b).digest('hex'),out={builds:dirs.map(d=>JSON.parse(readFileSync(join(d,'receipt.json'))).checkout),images:{}};
for(const name of names){const b=await Promise.all(dirs.map(d=>sharp(readFileSync(join(d,name))).removeAlpha().raw().toBuffer({resolveWithObject:true})));
 assert.deepEqual(b[0].info,b[2].info);assert.deepEqual(b[1].info,b[2].info);
 const cmp=(a,c)=>{let diff=0,maxDelta=0,over8=0;const w=b[2].info.width,h=b[2].info.height,extent=[w,h,-1,-1];for(let i=0;i<a.length;i+=3){const delta=Math.max(Math.abs(a[i]-c[i]),Math.abs(a[i+1]-c[i+1]),Math.abs(a[i+2]-c[i+2]));if(delta){diff++;const x=(i/3)%w,y=Math.floor(i/(3*w));extent[0]=Math.min(extent[0],x);extent[1]=Math.min(extent[1],y);extent[2]=Math.max(extent[2],x);extent[3]=Math.max(extent[3],y)}if(delta>8)over8++;maxDelta=Math.max(delta,maxDelta)}return {differentPixels:diff,over8,maxDelta,extentInclusive:diff?extent:null}};
 out.images[name]={shape:b[2].info,original:digest(b[0].data),firstCandidate:digest(b[1].data),successor:digest(b[2].data),originalVsSuccessor:cmp(b[0].data,b[2].data),firstVsSuccessor:cmp(b[1].data,b[2].data)};
}writeFileSync(join(next,'cross-all-images.json'),JSON.stringify(out,null,2)+'\n');
