// Native-pixel comparison plates only; do not capture a browser or modify originals.
import sharp from 'sharp';
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const out='out/work/delivery/p1-mobile-07/status',root='out/work/phone-chrome/originals';
mkdirSync(out,{recursive:true});
const source=(old,size,name)=>readFileSync(join(root,old?'chrome-49e8afa-baseline':'chrome-ca16c76-candidate',size,name+'.png'));
const text=(x,y,s,size=16,color='#e7e1d7')=>`<text x="${x}" y="${y}" fill="${color}" font-family="DejaVu Sans,sans-serif" font-size="${size}">${s}</text>`;
async function plate(file,width,height,labels,tiles){
  const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#181715"/>${labels.join('')}</svg>`);
  const buffer=await sharp(svg).composite(tiles).png().toBuffer();
  for(const {input,left,top} of tiles){
    const {width:w,height:h}=await sharp(input).metadata();
    const exact=im=>im.removeAlpha().toColourspace('srgb').raw().toBuffer();
    assert((await exact(sharp(buffer).extract({left,top,width:w,height:h}))).equals(await exact(sharp(input))),'Changed measurement pixels');
  }
  writeFileSync(join(out,file),buffer);
}
const brand=text(16,25,'CARDIAC PLATFORM  /  PHONE EVIDENCE',13,'#dcba7b');
await plate('Cardiac Platform - Phone repair 01 - Chart fields.png',1219,945,[
  brand,text(16,59,'Both lines stay in view. All four fields can now be edited.',25),
  text(16,85,'Before · 390 × 844'),text(422,85,'After · same frame and scroll'),text(828,85,'Short phone · four values typed'),
  text(828,805,'375 × 667 · original scroll position',16,'#dcba7b'),text(828,838,'Manual takeover; no submission.',16),
],[
  {input:source(true,'phone','guide-fourth-point-natural'),left:16,top:94},
  {input:source(false,'phone','guide-fourth-point-natural'),left:422,top:94},
  {input:source(false,'short','guide-typed-four-fields'),left:828,top:94},
]);
const labels=[brand,text(16,59,'The fixed header no longer shows the page underneath.',24),text(16,89,'Before · text shows through'),text(424,89,'After · same page and scroll position')],tiles=[];
for(const [i,[route,name]] of [['guide','Guided wall chart'],['plan','Plan'],['handoff','Handoff']].entries()){
  const y=128+i*139;labels.push(text(16,y-10,name,16,'#dcba7b'));
  for(const [old,x] of [[true,16],[false,424]])tiles.push({input:await sharp(source(old,'phone',route+'-header-A')).extract({left:0,top:0,width:390,height:92}).png().toBuffer(),left:x,top:y});
}
labels.push(text(16,535,'Unaltered 390 px-wide crops. The dark bar stays in place while the page scrolls.',15));
await plate('Cardiac Platform - Phone repair 02 - Fixed headers.png',830,556,labels,tiles);
