// Status 016. Place immutable native captures at original pixel density;
// all captions, rules and headings are in the margins. No browser/film draw.
import assert from 'node:assert/strict';
import {readFileSync as read,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const out='out/work/delivery/p2-atlas-16/report-media';
const root='out/work/phase-2-evidence/dialog-852b2f0',route=join(root,'route-full'),manual=join(root,'manual-full/raw');
const atlas='out/work/phase-2-evidence/case-atlas-694d4c6/owner/case-atlas-zxmoCY';
mkdirSync(out,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
function bytes(p,h){const b=read(p);assert.equal(sha(b),h,p);return b;}
const txt=(x,y,s,size=16,color='#d1d2c8',weight=400)=>`<text x="${x}" y="${y}" fill="${color}" font-family="DejaVu Sans, sans-serif" font-size="${size}" font-weight="${weight}">${s}</text>`;
const label=(x,y,s)=>txt(x,y,s,13,'#dcba7b',550);
const top=(series,title,deck)=>label(24,27,'CARDIAC PLATFORM  /  '+series)+txt(24,66,title,28,'#f3efe8',620)+txt(24,95,deck,16);
const ruler=(x,y)=>`<path d="M${x} ${y}h5m-2.5 0v20m-2.5 0h5" fill="none" stroke="#e1bb7e" stroke-width="1.5"/>`;
async function tile(p,h,left,top,rect){
  let pipeline=sharp(bytes(p,h));if(rect)pipeline=pipeline.extract(rect);
  return {input:await pipeline.png().toBuffer(),left,top};
}
async function plate(name,w,h,body,tiles){
  const file=join(out,`Cardiac Platform - ${name} - ${w}x${h}.png`);
  const svg=Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#1a1e1c"/>${body}</svg>`);
  await sharp(svg).composite(tiles).png().toFile(file);
  for(const t of tiles){const {width,height}=await sharp(t.input).metadata();
    assert((await sharp(file).extract({left:t.left,top:t.top,width,height}).removeAlpha().raw().toBuffer())
      .equals(await sharp(t.input).removeAlpha().raw().toBuffer()),'Displayed crop differs from the original');}
  console.log(sha(read(file)),file);
}
const a=JSON.parse(bytes(join(atlas,'audit.json'),'2708bc12c0d422362841eba96248b360534b3322ea907a7e00fb7e03890ca58c'));
const unavailable=JSON.parse(bytes(join(atlas,'unavailable.json'),'2d4cde1cf0b09655ebcd4fd9709acab8294dbb7833bce9d88b73593efe70d4ab'));
assert.equal(a.bundle,'3406b53110123774eae03918b522c1017af4f3e427f26c37e6dcfba18e1c3af0');assert(a.complete);
assert.deepEqual(a.errors,[]);assert.deepEqual(a.external,[]);assert.equal(unavailable.bundle,a.bundle);
assert.deepEqual([unavailable.webgl2,unavailable.slots,unavailable.images,unavailable.links],[false,8,0,8]);
assert.deepEqual(a.rows.map(r=>[r.width,r.height,r.paintedWarmPixels]),[[1280,720,1252],[390,844,884]]);
for(const r of a.rows){
  const file=join(atlas,r.width+'-directory.png'),img=bytes(file,r.image);
  const {data,info}=await sharp(img).removeAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height,info.channels],[r.width,r.height,3]);
  // Recount the actual first miniature in the full-screen native PNG, not
  // the large stage. This is a color predicate, not a medical segmentation.
  let count=0;const b=r.shotBox;
  for(let y=Math.ceil(b.y+4);y<b.y+b.height-4;y++)for(let x=Math.ceil(b.x+4);x<b.x+b.width-4;x++){
    const i=3*(y*r.width+x);if(data[i]>65&&data[i]>data[i+1]*1.18&&data[i+1]>data[i+2]*.94)count++;
  }
  assert.equal(count,r.paintedWarmPixels);assert.equal(r.raster.sha,'5b6920a87c9048f3c2293028e2cd3e7b4b60649ff880ee03d0b49a09a5908061');
  assert.equal(r.audit.contexts,1);assert.deepEqual(r.audit.blobs,[[192,192]]);
  assert.equal(r.routes.length,8);assert.equal(new Set(r.routes.map(t=>t.href)).size,8);
  assert.equal(r.routes.filter(t=>t.listed).length,4);assert(r.destination.same&&r.destination.focus==='H1');
}
const [wide,phone]=a.rows;
await plate('Case directory study 01 - Miniatures on desktop and phone',872,870,
  top('CASE DIRECTORY 01','The heart in the case cards','Private gallery candidate · native desktop and phone crops from the same existing atlas.')+
  label(24,129,'1280 × 720  /  UPCOMING CASES')+label(24,510,'390 × 844  /  PHONE')+
  txt(447,560,'Eight cards, one study',23,'#f3efe8',580)+
  txt(447,602,'The card used to show a geometric emblem.')+
  txt(447,630,'It now shows the same heart as the stage.')+
  txt(447,679,'The case, time and destination change.')+
  txt(447,707,'The anatomy does not. Four cases open a')+
  txt(447,735,'limited record rather than a full workflow.')+
  label(447,807,'CANDIDATE  /  NOT ON MAIN'),
  [await tile(join(atlas,'1280-directory.png'),wide.image,24,144,{left:42,top:367,width:824,height:330}),
    await tile(join(atlas,'390-directory.png'),phone.image,24,526,{left:0,top:444,width:390,height:320})]);
const pl='f1a735963b77b6e51460a5bffec5740087735e670ca33266e1f7d5bf18897fbf',tw='8871699907c26999531fb78297d5822af76ce2665bc100c945e33f838fd88afa';
await plate('Phone study 06 - Two keyboard focus rings',822,611,
  top('PHONE STUDY 06','The same button, two different outlines','Both native views are 375 px wide. The gold brackets mark the top 20 px outside the image.')+
  label(24,129,'PL-2  /  TREATMENT LINES')+label(423,129,'TW-4  /  OUTLINE REVIEW')+
  ruler(14,145)+ruler(413,145)+
  txt(24,364,'The rounded focus cue starts at row 24.',16)+txt(24,391,'The label and whole target clear the inset.',15)+
  txt(423,364,'The square cue starts at row 16.',16)+txt(423,391,'Four pixels enter the inset; the text does not.',15)+
  label(24,435,'TW-4  /  SEPARATE REPAIR CANDIDATE')+ruler(14,454)+
  txt(423,482,'Same outline screen, same scroll position.',16)+
  txt(423,510,'The candidate moves the ring down to row 24.',15)+
  txt(423,538,'The target and the lettering stay in place.',15)+
  label(423,585,'NOT YET ON MAIN'),
  [await tile(join(route,'sticky/375/scrolled20-key.png'),pl,24,145,{left:0,top:0,width:375,height:185}),
    await tile(join(manual,'safe-outline-852/keyboard.png'),tw,423,145,{left:0,top:0,width:375,height:185}),
    await tile('out/work/phase-2-evidence/intake-ring-3a82540/raw/ui015-fixed-KtKjOu/375/20-key.png',
      '1e6a0d518ec851c394d9c91d1e42183bdb294adc5869986ba83b14d1589ca49b',24,454,{left:0,top:0,width:375,height:132})]);
const guide=join(route,'guide-visitor-852b2f0-native');
await plate('Guided case 02 - From sketch to comparison',852,1030,
  top('GUIDED CASE 02','From the sketch to the comparison','One naturally timed walkthrough. These are complete, unscaled phone screenshots.')+
  label(24,130,'PL-2  /  TWO DRAWN LINES')+label(438,130,'PL-4  /  BEFORE AND AFTER')+
  txt(24,1010,'The guide restored the original case and plan. It did not sign or download a handoff.',15),
  [await tile(join(guide,'phone-guided-chart.png'),'731a0e0966586aa2cbff7e17395a27454cb925c94d4be9ea1bd952b542935d2c',24,145),
    await tile(join(guide,'phone-guided-before-after.png'),'0867b782711a64c235b9c9048e598a5bedb368dad6185db904a2da23eb7ff5d6',438,145)]);
const signed=join(manual,'safe-signed-375-reduce');
await plate('Handoff study 06 - Refused sketch and signed receipt',822,862,
  top('HANDOFF STUDY 06','When a local handoff is allowed','One manual visit on a short phone. The working sketch and the recorded plan are different.')+
  label(24,130,'WORKING SKETCH  /  NOT SIGNED')+label(423,130,'RECORDED PLAN  /  CONFIRMED')+
  txt(24,841,'Four independent visits produced the same 2,335-byte demo file only after confirmation.',15),
  [await tile(join(signed,'sketch-refusal-centered.png'),'5201c57c546eab931b7ebd40f7f08d3854818245a19a5b2647e97cc66a8eaf87',24,145),
    await tile(join(signed,'normal-success.png'),'2f5c2fc76a5db0837705aa9da92976d75279be71f254236c40f6ee5cc33b6ae8',423,145)]);
