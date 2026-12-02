// Compare uncropped originals. Count label ink separately from CSS metrics
// and ring changes; never redraw, normalize, or overwrite the pictures.
import sharp from 'sharp';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dirs=process.argv.slice(2),[before,after]=dirs.map(d=>JSON.parse(readFileSync(join(d,'audit.json'))));assert(before.complete&&after.complete);
const result=[];
for(let n=0;n<after.rows.length;n++){
 const b=before.rows[n],a=after.rows[n],{width,height,name,top}=a;assert(b.name===name&&b.width===width);const row={width,name,top};
 for(const m of ['touch','key']){
  const [u,v]=await Promise.all(dirs.map(d=>sharp(join(d,String(width),name+'-'+m+'.png')).removeAlpha().raw().toBuffer()));
  let changed=0,y1=height,y2=-1,max=0;for(let i=0;i<v.length;i+=3){const delta=Math.max(...[0,1,2].map(k=>Math.abs(u[i+k]-v[i+k])));if(!delta)continue;changed++;max=Math.max(max,delta);const y=Math.floor(i/3/width);y1=Math.min(y1,y);y2=Math.max(y2,y)}
  row[m]={changed,max,y:changed?[y1,y2]:null};
  if(m==='touch'){
   row.labelInk=[[u,b],[v,a]].map(([buf,r])=>{const [x,y,w,h]=r.touch.label;let count=0,unsafe=0,first=height,last=-1;for(let j=Math.ceil(y);j<y+h;j++)for(let k=Math.ceil(x);k<x+w;k++){const i=(j*width+k)*3;if(buf[i]>180&&buf[i+1]>175&&buf[i+2]>165){count++;if(j<top)unsafe++;first=Math.min(first,j);last=Math.max(last,j)}}return{count,unsafe,rows:[first,last]}});
   assert(row.labelInk[1].count>150&&row.labelInk[1].unsafe===0);if(name==='active-chart')assert.deepEqual([b.controls,b.link],[a.controls,a.link]);
  }
 }
 result.push(row);
}
writeFileSync(join(dirs[1],'comparison.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
