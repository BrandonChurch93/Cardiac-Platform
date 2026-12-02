// Compare the entire helper against its unobstructed pixels in an independent
// ordinary control state (valid Add). Screenshots themselves remain untouched.
import sharp from 'sharp';import assert from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';import {join} from 'node:path';
const dir=process.argv[2],r=JSON.parse(readFileSync(join(dir,'audit.json'))),out={bundle:r.bundle,runs:[]};assert(r.complete&&r.mode==='fixed');
for(const row of r.runs){
 const src=join(dir,row.width+'-'+row.method),raw=n=>sharp(join(src,n)).removeAlpha().raw().toBuffer(),ref=await raw('valid-add-reference.png');
 const [x,y,w,h]=row.early.help,[fx,fy,fw,fh]=row.early.firstBox;
 const cmp=async file=>{const b=await raw(file);let changed=0,ink=0,inkChanged=0,other=0,ring=0;
   for(let j=Math.ceil(y);j<Math.floor(y+h);j++)for(let i=Math.ceil(x);i<Math.floor(x+w);i++){
     const k=(j*row.width+i)*3,luma=ref[k]*.2126+ref[k+1]*.7152+ref[k+2]*.0722,glyph=luma>90,diff=[0,1,2].some(n=>ref[k+n]!==b[k+n]);if(glyph)ink++;
     if(!diff)continue;changed++;if(glyph)inkChanged++;
     if(row.method==='keyboard'&&!glyph&&j>=fy+fh&&j<fy+fh+5&&i>=fx-5&&i<fx+fw+5)ring++;else other++;
   }return{file,ink,changed,inkChanged,ring,other}};
 const frames=row.frames.filter(f=>f.timestamp>=row.early.click.time).sort((a,b)=>a.timestamp-b.timestamp);assert(frames.length>0);
 const results=[];for(const f of [...frames.map(f=>f.file),'first-return.png','two-frames.png','settled-300.png','settled-1100.png','untouched-10s.png']){
   const z=await cmp(f);assert(z.ink>600);assert.equal(z.inkChanged,0,f);assert.equal(z.other,0,f);results.push(z);
 }
 const negative=await cmp('explicit-empty.png');assert(negative.inkChanged>100);
 out.runs.push({width:row.width,height:row.height,method:row.method,firstCompositor:frames[0].file,firstCompositorAfterClickMs:frames[0].timestamp-row.early.click.time,results,deliberateEmpty:negative});
}
out.passed=true;writeFileSync(join(dir,'helper-pixels.json'),JSON.stringify(out,null,2));console.log(JSON.stringify(out.runs.map(r=>[r.width,r.method,r.results.length,r.results[0],r.deliberateEmpty.inkChanged])));
