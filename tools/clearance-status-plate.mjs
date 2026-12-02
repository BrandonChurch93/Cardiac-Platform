// Six unscaled crops from three immutable phone builds, not a UI rendering.
import {readFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';
const dir='out/work/phase-2-evidence/intake-e296b86/clearance';
const out='out/work/delivery/p1-manual-08/status';
const rows=[
  ['zone-baseline/zone-e296-chart/390/fourth-point-natural-A.png','3e41d46a7db1f3dfdebbd1bba2ba60071d3ef8d188e1b3b5bbec8ae5d084c2fa',390,844,584,224,20,110],
  ['zone-2309/zone-2309-chart/390/fourth-point-natural-A.png','afc207fa93db316e6bab6c6b46b7c89b2e0d5bf36df77ea59dc08727b2622fc0',390,844,584,224,434,110],
  ['zone-baseline/zone-e296-intake/375/TW4-status007-canvas-center.png','a0c68d5458175b069fb47f0d16cf0b558334ad1f737e6bf1b3ff0bea1f901a95',375,667,388,279,20,432],
  ['zone-2309/zone-2309-intake/375/TW4-status007-canvas-center.png','c2320076c566e9504557a78d032b8a093777e09cbc804b2eaf7e7e0e9567ee3e',375,667,388,279,434,432],
  ['169e-owner/375-flag-B.png','cab3f656336ae6d03ff8d98b468ec740d7852f23de99de01bd979a581c53ecf8',375,667,349,292,20,815],
  ['169e-owner/375-B-alternatives.png','8c783b93a1810d66a15d55de3d3af171041b6f55a839cfa6f499546aa83db8c1',375,667,187,292,434,815],
];
const text=(x,y,t,size,color='#eae5da')=>`<text x="${x}" y="${y}" fill="${color}" font-family="DejaVu Sans,sans-serif" font-size="${size}">${t}</text>`;
const svg=Buffer.from(`<svg width="844" height="1182"><rect width="100%" height="100%" fill="#181715"/>
${text(20,25,'CARDIAC PLATFORM  /  PHONE STUDY 03',13,'#ddb47d')}
${text(20,56,'Two phone repairs, including the version we held.',27)}
${text(20,93,'390 px chart · before',17)}${text(434,93,'390 px chart · repair candidate',17)}
${text(20,358,'The guide clips the second line.',15)}${text(434,358,'Both lines clear the guide at the fourth point.',15)}
${text(20,414,'375 px intake · before',17)}${text(434,414,'375 px intake · repair candidate',17)}
${text(20,738,'The review button is below the viewport.',15)}${text(434,738,'Review fits, but “Keep” is still cut off.',15)}
${text(20,793,'375 px · next candidate, menu closed',17)}${text(434,793,'375 px · same candidate, menu open',17)}
${text(20,1132,'Review and Keep/hold share one row.',15)}${text(434,1132,'The two alternatives fit with their close control.',15)}
${text(20,1164,'Native pixels. First two rows: independent checks. Last row: builder’s captures, not a main-build pass.',14,'#bdb5a8')}</svg>`);
const tiles=[];
for(const [file,hash,w,h,top,height,left,y] of rows){
  const b=readFileSync(join(dir,file));assert.equal(createHash('sha256').update(b).digest('hex'),hash);
  const m=await sharp(b).metadata();assert.deepEqual([m.width,m.height],[w,h]);
  tiles.push({input:await sharp(b).extract({left:0,top,width:w,height}).png().toBuffer(),left,top:y});
}
const plate=await sharp(svg).composite(tiles).png().toBuffer(),rgb=p=>p.removeAlpha().toColourspace('srgb').raw().toBuffer();
for(const [i,t] of tiles.entries()){
  const [,,width,,,height,left,top]=rows[i];
  assert((await rgb(sharp(plate).extract({left,top,width,height}))).equals(await rgb(sharp(t.input))));
}
mkdirSync(out,{recursive:true});
await sharp(plate).toFile(join(out,'Cardiac Platform - Phone study 03 - Chart and intake before and after - 844x1182.png'));
