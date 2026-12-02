// Compose only already-captured native pixels. Check each pasted area again
// after decoding the plate. No browser, new footage, resampling or repaint.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';
const out='out/work/delivery/p1-dock-11/status', root='out/work/phase-2-evidence/phone-paint/dock-6bb95bd';
const old='out/work/delivery/p1-clearance-09/status/Cardiac Platform - Handoff study 03 - Short phone after download - 375x667.png';
const manual=join(root,'pill/pill-6bb9-375-no-preference');
const sha=b=>createHash('sha256').update(b).digest('hex');
const text=(x,y,s,size=14,color='#f4efe7')=>`<text x="${x}" y="${y}" fill="${color}" font-family="DejaVu Sans,sans-serif" font-size="${size}">${s}</text>`;
const label='#c6a575', ink='#c5c6c1', bg='#1a1c1b';
mkdirSync(out,{recursive:true});
async function plate({name,W,H,top,boxes,copy}){
  const layers=[],expected=[];
  for(const [x,src,pin,crop] of boxes){
    const b=readFileSync(src);assert.equal(sha(b),pin);
    const m=await sharp(b).metadata();assert.deepEqual([m.format,m.width,m.height],['png',375,667]);
    const buf=crop?await sharp(b).extract(crop).png().toBuffer():b;
    layers.push({input:buf,left:x,top});
    expected.push([x,crop?.width??375,crop?.height??667,await sharp(buf).removeAlpha().raw().toBuffer()]);
  }
  const canvas=Buffer.from(`<svg width="${W}" height="${H}"><rect width="100%" height="100%" fill="${bg}"/>${copy}</svg>`);
  const path=join(out,`Cardiac Platform - ${name} - ${W}x${H}.png`);
  await sharp(canvas).composite(layers).png().toFile(path);
  for(const [left,width,height,bytes] of expected){
    const inside=await sharp(path).extract({left,top,width,height}).removeAlpha().raw().toBuffer();
    assert(inside.equals(bytes),'Plate changed native pixels');
  }
  console.log(sha(readFileSync(path)),path);
}
const crop={left:14,top:256,width:291,height:137};
await plate({name:'Handoff study 05 - The rounded download',W:943,H:285,top:91,
  boxes:[[16,old,'c7ced26d8db3288fcc7f4e5843d3571beb1e4f16a10c951c728a0cf9bcfc5199',crop],
    [326,join(manual,'pill-ordinary-immediate.png'),'2e43584147cfb3f5d58d851b9ab22a0097d0703e6e03e6cc25b44ca7fd1a7fa7',crop],
    [636,join(manual,'pill-keyboard-focus.png'),'0b3c88dec5fbc56a2f9b82200ee83c6edfe78894b18ffe1d6bbae5f50740f44d',crop]],
  copy:text(16,23,'PRIORBEAT   /   HANDOFF STUDY 05',12,label)+text(16,54,'The press stays inside the Download button.',24)+
    text(16,81,'Before · original touch frame',14)+text(326,81,'After · first touch frame',14)+text(636,81,'After · keyboard focus',14)+
    text(16,251,'The dark corners in the original disappear. The filled press and the gold keyboard ring remain distinct.',14)+
    text(16,273,'Same 375 × 667 browser viewport. Identical native crops; no delay added to either touch frame.',12,ink)});
await plate({name:'Intake study 04 - The complete outline note',W:798,H:815,top:91,
  boxes:[[16,join(root,'intake/375/note-matched-closed.png'),'6e0e715783d438805a097e08713cda8c84bc37c2383f36f7e7d7451344e03ad2'],
    [407,join(root,'intake/375/note-matched-open.png'),'dc73b1370539f308d350960ed52e47feb28accf66bdb5015a4f5a818132d6ffd']],
  copy:text(16,23,'PRIORBEAT   /   INTAKE STUDY 04',12,label)+text(16,54,'Both outlines and the full explanation stay in view.',23)+
    text(16,81,'Choices closed',14)+text(407,81,'Choices open',14)+
    text(16,783,'Both are the whole 375 × 667 screen at the original inspection position: section B, slice 142.',14)+
    text(16,804,'The note describes the offset in this invented model. These are native browser frames, not handset photos.',12,ink)});
