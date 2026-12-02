// Compare the unchanged, authentic viewport pixels before opening/after dismissing.
// This is a read-only derived check; it never renders or modifies an original.
import sharp from 'sharp';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {dirname,join} from 'node:path';
import {createHash} from 'node:crypto';
const f=process.argv[2],dir=dirname(f),bytes=read(f),r=JSON.parse(bytes),sha=x=>createHash('sha256').update(x).digest('hex'),rows=[];
for(const t of r.runs){const a='TW4-status007-canvas-center',b='TW4-B-closed-after-Escape',ga=t.poses[a],gb=t.poses[b],ca=ga.canvas;assert.deepEqual(ca,gb.canvas);assert.equal(ga.scroll,gb.scroll);
 const crop={left:Math.ceil(ca.l),top:Math.ceil(ca.t),width:Math.floor(ca.r)-Math.ceil(ca.l),height:Math.floor(ca.b)-Math.ceil(ca.t)};
 const views=await Promise.all([a,b].map(async name=>{const png=read(join(dir,String(t.w),name+'.png'));assert.equal(sha(png),t.shots.find(v=>v.name===name).sha);return sharp(png).extract(crop).removeAlpha().raw().toBuffer();}));let diff=0;for(let i=0;i<views[0].length;i+=3)if([0,1,2].some(j=>views[0][i+j]!==views[1][i+j]))diff++;
 rows.push({width:t.w,scroll:ga.scroll,crop,sampledPixels:crop.width*crop.height,changedPixels:diff,firstRgb:sha(views[0]),returnedRgb:sha(views[1]),sameAtlas:t.finalAtlas===true,passed:!diff&&t.finalAtlas===true});}
const passed=rows.length===2&&rows.every(row=>row.passed);console.log(JSON.stringify({rev:r.rev,bundle:r.bundle,originalReport:sha(bytes),rows,passed},null,2));if(!passed)process.exitCode=1;
