// Replay chip-only samples on already-saved native PNGs. Forward compositing; no image alterations.
import sharp from 'sharp';
import assert from 'node:assert/strict';
import {dirname,join} from 'node:path';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
const f=process.argv[2],raw=read(f),r=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex'),rows=[];
for(const t of r.runs)for(const n of t.notes){
 const [a,b]=await Promise.all(['closed','open'].map(async(s,i)=>{const name='note-'+n.pose+'-'+s,buf=read(join(dirname(f),String(t.w),name+'.png'));assert.equal(sha(buf),n.hashes[i]);return sharp(buf).removeAlpha().raw().toBuffer()}));
 const alpha=n.backdrop.match(/[.\d]+/g).map(Number),d=n.dialog,w=t.w,box=n.chip.box;let covered=0,count=0,exact=0,minContrast=Infinity,maxError=0;
 for(const line of n.ranges.closed.chip)for(const c of line.chars){if(!c.c.trim())continue;
  for(let y=Math.ceil(c.t);y<Math.floor(c.b);y++)for(let x=Math.ceil(c.l);x<Math.floor(c.r);x++){
   const i=(y*w+x)*3,fg=a.subarray(i,i+3),open=b.subarray(i,i+3);if(Math.max(...fg)<104)continue;count++;
   if(x>=d.l&&x<d.r&&y>=d.t&&y<d.b){covered++;continue;}
   const predicted=Array.from(fg,(v,k)=>v*(1-alpha[3])+alpha[k]*alpha[3]),err=Math.max(...predicted.map((v,k)=>Math.abs(open[k]-v)));maxError=Math.max(maxError,err);
   let bgLevel=Infinity;for(let dx=-14;dx<=14;dx++){if(x+dx<box.l||x+dx>=box.r)continue;bgLevel=Math.min(bgLevel,Math.max(...b.subarray(i+dx*3,i+dx*3+3)));}
   minContrast=Math.min(minContrast,Math.max(...open)-bgLevel);if(err<=1)exact++;
  }
 }
 rows.push({w,pose:n.pose,scroll:n.scroll,closed:n.hashes[0],open:n.hashes[1],count,covered,withinOneRGB:exact,maxError,minNativeLocalContrast:minContrast,pass:!covered&&count===exact&&minContrast>=8});
}
console.log(JSON.stringify({rev:r.rev,bundle:r.bundle,raw:sha(raw),rows},null,2));
