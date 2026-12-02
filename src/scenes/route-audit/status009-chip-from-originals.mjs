// Independent red from preserved 327bc26 native photos, no browser or redraw.
import sharp from 'sharp';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {dirname,join} from 'node:path';
import {createHash} from 'node:crypto';
const f=process.argv[2],raw=read(f),r=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex'),rows=[];
assert.equal(r.rev,'327bc26756fb76785f38867c2d385d8f27221d98');
for(const t of r.runs){
 const n=t.notes.find(n=>n.pose==='matched'),w=t.w,frames=[];
 for(const [i,name] of ['note-matched-closed','note-matched-open'].entries()){const bytes=read(join(dirname(f),String(w),name+'.png'));assert.equal(sha(bytes),n.hashes[i]);frames.push(await sharp(bytes).removeAlpha().raw().toBuffer());}
 const [a,b]=frames,d=n.dialog,lines=[];
 // Tight inner text region from the original fixed chip; excludes border and indicator.
 const roi={l:w-104,r:w-23,t:14,b:30};
 for(let y=roi.t;y<roi.b;y++){let glyph=0,covered=0,different=0;
  for(let x=roi.l;x<roi.r;x++){const i=(y*w+x)*3;if(Math.max(...a.subarray(i,i+3))<120)continue;glyph++;
   if(x>=d.l&&x<d.r&&y>=d.t&&y<d.b){covered++;if([0,1,2].some(c=>a[i+c]!==b[i+c]))different++;}}
  if(glyph)lines.push({y,glyph,covered,different});
 }
 const sum=k=>lines.reduce((s,v)=>s+v[k],0);assert(sum('covered')>0&&sum('covered')===sum('different'));
 rows.push({w,scroll:n.scroll,closed:n.hashes[0],open:n.hashes[1],roi,dialog:d,lines,glyph:sum('glyph'),covered:sum('covered'),coveredDifferent:sum('different')});
}
console.log(JSON.stringify({rev:r.rev,bundle:r.bundle,raw:sha(raw),rows},null,2));
