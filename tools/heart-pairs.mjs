import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';

// Register by the observed warm-colour silhouette, not by the dimensions of
// the canvas. Never retouch tissue, change exposure, or write a reference.
export async function tissueBox(path){
  const {data,info:{width,height}}=await sharp(path).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});
  const rows=new Uint32Array(height),cols=new Uint32Array(width);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=3*(y*width+x),r=data[i],g=data[i+1],b=data[i+2];
    if(r>34&&r-g>10&&r-b>9){rows[y]++;cols[x]++;}
  }
  const range=(v,limit)=>{let lo=0,hi=v.length-1;while(lo<=hi&&v[lo]<limit)lo++;while(hi>=lo&&v[hi]<limit)hi--;assert(hi>lo,'No tissue silhouette detected');return [lo,hi];};
  const [left,right]=range(cols,Math.max(3,Math.floor(height/230))),[top,bottom]=range(rows,Math.max(3,Math.floor(width/350)));
  assert(bottom-top>height*.15&&right-left>width*.08,'Unreliable tissue bounds');
  return {left,top,width:right-left+1,height:bottom-top+1};
}
const black={r:9,g:9,b:8};
export async function pairedTissue(live,reference,dir,series,liveFirst){
  mkdirSync(dir,{recursive:true});
  const files=liveFirst?[live,reference]:[reference,live], boxes=await Promise.all(files.map(tissueBox));
  // Full frame always fits on a phone. The reference is reduced to the live
  // sample density first; it never gets an artificial resolution advantage.
  const h=Math.min(...boxes.map(b=>b.height));
  const crops=await Promise.all(files.map((file,i)=>sharp(file).extract(boxes[i]).resize({height:h}).png().toBuffer()));
  const widths=await Promise.all(crops.map(async b=>(await sharp(b).metadata()).width));
  const fullW=Math.max(...widths)+20, gutter=8;
  const pair=async(buffs,w,height,id)=>{
    const path=join(dir,`${series}-${id}.png`);
    await sharp({create:{width:w*2+gutter,height,channels:3,background:black}})
      .composite(buffs.map((input,i)=>({input,left:i*(w+gutter),top:0}))).png().toFile(path);return path;
  };
  const full=await Promise.all(crops.map((b,i)=>sharp(b).extend({top:10,bottom:10,left:Math.floor((fullW-widths[i])/2),right:Math.ceil((fullW-widths[i])/2),background:black}).png().toBuffer()));
  const paths=[await pair(full,fullW,h+20,'1')];
  // Upper attachment and lower anterior wall, at equal fractional tissue
  // coordinates and the SAME native output scale as each full plate.
  const side=Math.min(Math.round(h*.36),...widths);
  for(const [id,fx,fy] of [['2',.50,.25],['3',.57,.64]]){
    const parts=await Promise.all(crops.map((b,i)=>sharp(b).extract({
      left:Math.max(0,Math.min(widths[i]-side,Math.round(widths[i]*fx-side/2))),
      top:Math.max(0,Math.min(h-side,Math.round(h*fy-side/2))),width:side,height:side}).png().toBuffer()));
    paths.push(await pair(parts,side,side,id));
  }
  return {liveFirst,referenceBox:boxes[liveFirst?1:0],liveBox:boxes[liveFirst?0:1],matchedHeightPx:h,nativeCropWidthPx:side,paths};
}
