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
// Paired native resting screenshots on the exact same scrolled page. The
// two rulers are in the margins, never over the visitor pixels.
const safe='out/work/phase-2-evidence/dialog-852b2f0/owner';
const dirs=['demo-safe-baseline-cnI7SZ','demo-safe-fixed-CI8Wm0'];
const rows=dirs.map(d=>JSON.parse(read(join(safe,d,'audit.json'))).rows.find(
  r=>r.width===375&&r.name==='scrolled20'));
const pair=JSON.parse(read(join(safe,dirs[1],'comparison.json'))).find(r=>r.width===375&&r.name==='scrolled20');
assert.deepEqual(rows.map(r=>[r.top,r.touch.scroll,r.touch.box[1],r.touch.box[3]]),[[20,260,.5,44],[20,260,20.5,44]]);
assert.deepEqual(pair.labelInk.map(r=>[r.count,r.unsafe,...r.rows]),[[236,42,16,26],[236,0,36,46]]);
const scale=x=>`<path d="M${x},139h5m-2.5,0v20m-2.5,0h5" fill="none" stroke="#dcba7b" stroke-width="1.5"/>`;
await plate('Phone study 05 - The top safe area',822,505,
  label(24,26,'CARDIAC PLATFORM  /  PHONE STUDY 05')+title('Keeping Demo data below the top safe area')+
  text(24,93,'Same scroll position on a 375 × 667 phone. The gold brackets mark the top 20 pixels.')+
  label(24,124,'BEFORE  /  FOCUS REPAIR ALONE')+label(423,124,'AFTER  /  SAFE-AREA CANDIDATE')+
  scale(13)+scale(412)+
  text(24,421,'Before: 42 of 236 sampled label pixels sat inside the top inset. After: none did.')+
  text(24,449,'The target is still 44 pixels tall. The card and heart are not used to measure clearance.')+
  text(24,478,'Native Chromium phone emulation; the browser does not draw a physical notch.',14),
  await Promise.all(dirs.map((d,i)=>tile(join(safe,d,'375/scrolled20-touch.png'),
    ['4cbcc46edff08aa9cdaf406bc825f16fb3702fc1300fee7ab0db6527577ffd59',
     '91d444e25c98f27bde5b72236f172ae7401f6ac7a4701ba231228f1aa0a7f996'][i],
    i?423:24,139,{left:0,top:0,width:375,height:250}))));
