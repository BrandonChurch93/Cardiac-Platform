// Native status plates, assembled from already completed ordinary UI captures.
// No scene, route, film frame, overlay or missing medical image is rendered.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';
const out='out/work/delivery/p2-dialog-15/report-media',owner='out/work/phase-2-evidence/dialog-23e1077/owner';
const routes='out/work/phase-2-evidence/make-87ae0ac/route/fit-standard/wide';
mkdirSync(out,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
const text=(x,y,s,size=16,fill='#c1c7c1',weight=400)=>`<text x="${x}" y="${y}" fill="${fill}" font-family="DejaVu Sans,sans-serif" font-size="${size}" font-weight="${weight}">${s}</text>`;
const label=(x,y,s)=>text(x,y,s,13,'#dcba7b');
const title=s=>text(24,62,s,26,'#f3efe8',650);
async function tile(file,hash,x,y,rect){
  const b=read(file);assert.equal(sha(b),hash);
  let pipeline=sharp(b);if(rect)pipeline=pipeline.extract(rect);
  return {input:await pipeline.png().toBuffer(),left:x,top:y};
}
async function plate(name,w,h,body,tiles){
  const svg=Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#1a1e1c"/>${body}</svg>`);
  const file=join(out,`Cardiac Platform - ${name} - ${w}x${h}.png`);
  await sharp(svg).composite(tiles).png().toFile(file);
  for(const t of tiles){const {width,height}=await sharp(t.input).metadata();
    const ref=await sharp(t.input).removeAlpha().raw().toBuffer();
    const got=await sharp(file).extract({left:t.left,top:t.top,width,height}).removeAlpha().raw().toBuffer();
    assert(ref.equals(got),'Native screenshot pixels changed');}
  console.log(sha(read(file)),file);
}
const groups=['demo-return-baseline-QTLzgK','demo-return-fixed-PKvWLA'];
const runs=groups.map(s=>JSON.parse(read(join(owner,s,'audit.json'))));
const p=runs.map(r=>r.rows.find(v=>v.width===375&&v.pose==='chart-keyboard-close'));
assert.equal(p[0].after.tag,'BODY');assert(p[1].after.sameNode&&p[1].after.focusVisible);
await plate('Keyboard study 01 - Returning to the sketch',822,847,
  label(24,26,'CARDIAC PLATFORM  /  KEYBOARD STUDY 01')+title('Where the keyboard goes after Close')+
  text(24,95,'Before: focus returns to the page')+text(423,95,'Changed: focus returns to Demo data')+
  text(24,801,'Same short phone and same chart. Enter activated the real Close button.')+
  text(24,827,'Next Tab: Demo data on the left; Close wall chart on the right. No pixels were redrawn.'),
  await Promise.all(groups.map((s,i)=>tile(join(owner,s,'375','chart-keyboard-close-dismissed.png'),p[i].image,i?423:24,109))));
// On this wide ordinary visitor, the original directory card is distinct
// from IN-2's other live canvas. FI-1's visitor pose is NOT film frame 839.
const input=await tile(join(routes,'IN-2.png'),'543507ef424e91d7ac355208afa43306926aaa8f3e11904c77a3f32d2caba631',24,145,
  {left:63,top:428,width:344,height:250});
const stage=await tile(join(routes,'FI-1.png'),'25de69ba4923646001d57a4a6fd539a2d1a27be99657691e8c6c0c1139aa2bef',406,145,
  {left:731,top:375,width:410,height:481});
await plate('Film study 01 - The card and the stage',840,720,
  label(24,26,'CARDIAC PLATFORM  /  FILM STUDY 01')+title('What the flight starts and ends with')+
  text(24,91,'Demo data · invented case. Native crops from two 1920 × 1080 screens, not film frames.')+
  label(24,129,'IN-2  /  SOURCE CARD')+label(406,129,'FI-1  /  DESTINATION WORKSPACE')+
  text(24,445,'The 35 px emblem is a CSS symbol.')+text(24,470,'There is no miniature 3D heart')+text(24,495,'inside this card.')+
  text(24,547,'The proposed flight uses the actual')+text(24,572,'atlas model, not an enlarged symbol.')+
  text(24,662,'The geometry test aligns the model with the workspace camera. It does not show')+
  text(24,688,'a heart leaving the card, striking a floor, or a finished transition.'),
  [input,stage]);
