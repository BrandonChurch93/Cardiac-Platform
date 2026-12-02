// Two review plates from immutable PNGs. No browser, viewport adjustment or
// scaling. The left/right phone images retain every original pixel.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';
const out='out/work/delivery/p1-clearance-09/status',intake='out/work/phase-2-evidence/intake-86c5a82/witness/targeted/zone-86c5-real-focus/375',handoff='out/work/phase-2-evidence/handoff-footer';
mkdirSync(out,{recursive:true});
const label=(x,y,t,size,color='#f3efe7')=>`<text x="${x}" y="${y}" fill="${color}" font-family="DejaVu Sans,sans-serif" font-size="${size}">${t}</text>`;
async function pair({file,w,h,title,eyebrow,left,right,notes,inputs}){
  const W=2*w+48,H=h+146,x2=w+32,y=92;
  const canvas=Buffer.from(`<svg width="${W}" height="${H}"><rect width="100%" height="100%" fill="#181715"/>
  ${label(16,23,eyebrow,12,'#dfba80')}${label(16,53,title,23)}
  ${label(16,80,left,14)}${label(x2,80,right,14)}
  ${label(16,h+116,notes[0],13,'#e1d8ca')}${label(16,h+137,notes[1],13,'#c5bdb1')}</svg>`);
  const tiles=[];
  for(const [i,[src,hash]] of inputs.entries()){
    const b=readFileSync(src);assert.equal(createHash('sha256').update(b).digest('hex'),hash);
    const m=await sharp(b).metadata();assert.deepEqual([m.width,m.height],[w,h]);
    tiles.push({input:b,left:i?x2:16,top:y});
  }
  await sharp(canvas).composite(tiles).png().toFile(join(out,`${file} - ${W}x${H}.png`));
}
await pair({file:'Cardiac Platform - Intake study 02 - The two outline choices',w:375,h:667,
  eyebrow:'CARDIAC PLATFORM  /  INTAKE STUDY 02',title:'Two decisions, without losing the outline.',
  left:'Short phone · inspecting slice 142',right:'Same phone · Keep/hold open',
  notes:['On the 375 px phone, Review and Keep/hold fit together. Close and both choices fit in the dialog.',
    'Two native frames from the independent touch visit. Fictional section; no clinical finding.'],
  inputs:[[join(intake,'TW4-status007-canvas-center.png'),'cab3f656336ae6d03ff8d98b468ec740d7852f23de99de01bd979a581c53ecf8'],
    [join(intake,'TW4-B-alternatives-touch-open.png'),'a9d8a360d1d5a779d3da63e929e0c37fde9be7818514a0d4f7e8a4f6c3863a47']]});
await pair({file:'Cardiac Platform - Handoff study 02 - The recorded plan row',w:390,h:844,
  eyebrow:'CARDIAC PLATFORM  /  HANDOFF STUDY 02',title:'The row that disappeared after download.',
  left:'Before · the reported receipt view',right:'Repair candidate · matched receipt inspection',
  notes:['Left: the bottom edge cuts the working-copy row. Right: Twin v3 and Plan v2 fit together below the receipt.',
    'Native 390 px views · left: independent reproduction, right: builder’s matched capture. Local demo download only.'],
  inputs:[[join(handoff,'footer-008-86c5-390/status008-center.png'),'c0ed6b6fa5cdc6512fbac2eaa8e7ffe956ca14d3b6ad28a432a307cf44543dff'],
    [join(handoff,'owner-cf4/after-390-inspection.png'),'64853f2472afcc938ecafb53e62d35b55ccde57f1b9a045368d08d196687638d']]});
