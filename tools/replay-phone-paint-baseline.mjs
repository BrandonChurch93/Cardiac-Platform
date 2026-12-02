// Reproduce the two Status 009 visual failures from native pixels. This is a
// negative control; passing this script means the ORIGINAL defects are present.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';
const delivery='out/work/delivery/p1-clearance-09/status',manual='out/work/phase-2-evidence/handoff-footer';
const intake='out/work/phase-2-evidence/intake-86c5a82/witness/targeted/zone-86c5-real-focus/375';
const sha=x=>createHash('sha256').update(x).digest('hex');
const delivered=join(delivery,'Cardiac Platform - Handoff study 03 - Short phone after download - 375x667.png');
export function outerCornerTint(rgb,width,box){
  // Only the deep corners inside the element's rectangular box, at least
  // two CSS pixels outside its capsule. Compare with the adjacent material
  // on the SAME scanline and same side. Not a general-purpose color grade.
  const radius=box.h/2,tint=i=>rgb[i+2]-rgb[i];
  let samples=0,tinted=0,blueSurround=0,peak=0;
  for(let y=Math.ceil(box.y);y<Math.floor(box.bottom);y++)for(let x=Math.ceil(box.x);x<Math.floor(box.right);x++){
    const cx=Math.max(box.x+radius,Math.min(x+.5,box.right-radius));
    if(Math.hypot(x+.5-cx,y+.5-box.y-radius)<radius+2)continue;
    const cxOutside=x+.5<box.x+radius?Math.floor(box.x)-4:Math.ceil(box.right)+3;
    const here=tint(3*(y*width+x)),beside=tint(3*(y*width+cxOutside)),delta=here-beside;
    samples++;if(delta>=25)tinted++;if(beside>=25)blueSurround++;peak=Math.max(peak,delta);
  }
  return {samples,tinted,blueSurround,peak};
}
const files=[
  [375,delivered,'c7ced26d8db3288fcc7f4e5843d3571beb1e4f16a10c951c728a0cf9bcfc5199',189,60],
  [375,join(manual,'footer-008-cf4a-controls-375/normal-success.png'),'cc05f4885151205807d2dec1da69971309d97a1ae47b87ac75d7e7be90c1a585',189,75],
  [390,join(manual,'footer-008-cf4a-controls-390/normal-success.png'),'6744b5f66dff77e01ed365caf2f1a1abe905fc6e83b9fb9d76698002ffd306a2',188,34]
];
for(const [width,path,digest,n,peak] of files){
  const bytes=read(path);assert.equal(sha(bytes),digest);
  const pose=JSON.parse(read(join(manual,`footer-008-cf4a-controls-${width}/receipt.json`))).poses['normal-success'];
  assert.equal(pose.controls.submit.text,'Download demo handoff');assert.equal(pose.controls.submit.box.h,44);
  const {data,info}=await sharp(bytes).removeAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height,info.channels],[width,width===375?667:844,3]);
  assert.deepEqual(outerCornerTint(data,width,pose.controls.submit.box),{samples:n,tinted:n,blueSurround:0,peak});
}
const paired=read(join(delivery,'Cardiac Platform - Intake study 02 - The two outline choices - 798x813.png'));
assert.equal(sha(paired),'16a79b68ede304ca4bb80521c22219bd25970e2d4ef04d822e1ac00f2f01a66b');
for(const [x,name,digest] of [[16,'TW4-status007-canvas-center','cab3f656336ae6d03ff8d98b468ec740d7852f23de99de01bd979a581c53ecf8'],[407,'TW4-B-alternatives-touch-open','a9d8a360d1d5a779d3da63e929e0c37fde9be7818514a0d4f7e8a4f6c3863a47']]){
  const bytes=read(join(intake,name+'.png'));assert.equal(sha(bytes),digest);
  const orig=await sharp(bytes).removeAlpha().raw().toBuffer(),panel=await sharp(paired).extract({left:x,top:92,width:375,height:667}).removeAlpha().raw().toBuffer();
  assert(orig.equals(panel),'Wrong historical pose or a cropped/repainted panel');
}
console.log('Retained red controls: all deep pill corners tinted at 375 and 390. Both complete Status 009 intake panels are native 375×667 originals, not editorial crops. The full note still requires a separate glyph-level positive witness.');
