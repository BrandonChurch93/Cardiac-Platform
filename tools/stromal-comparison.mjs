// Build a private evidence plate from original pixels. Does not draw a new
// heart, compare anatomical coordinates, or mutate the approved reference.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const cfg=JSON.parse(readFileSync('config/showcase.json'));
const k=cfg.keys.find(k=>k.id==='R4-F'),ref=readFileSync(k.file);
const digest=b=>createHash('sha256').update(b).digest('hex');
assert.equal(digest(ref),k.sha256);
const base='out/work/phase-1-evidence/stromal-85b01a0';
const front=readFileSync(join(base,'front.png')),oblique=readFileSync(join(base,'oblique.png'));
assert.equal(digest(front),'bc707f33fb5121d822cf46b185527138286bc7c1c8ad7a15fdae5c53ddff3372');
assert.equal(digest(oblique),'2fe056b2bb7035fb5340beb81f0ff3489998988810181f021766b1e0948c982d');
const w=552,h=408,tiles=[...await Promise.all([[260,735],[750,1110]].map(([left,top])=>
  sharp(ref).extract({left,top,width:w,height:h}).png().toBuffer())),front,oblique];
const width=1152,height=1000,pos=[[16,84],[584,84],[16,543],[584,543]];
const text=(x,y,v,sz,color)=>`<text x="${x}" y="${y}" fill="${color}" font-family="DejaVu Sans,sans-serif" font-size="${sz}">${v}</text>`;
const label=['Approved R4-F · upper tissue','Approved R4-F · lower tissue',
  'Rejected test · front','Same test · oblique'];
const bg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#181715"/>
  ${text(16,23,'CARDIAC PLATFORM  /  MATERIAL STUDY 06',13,'#ddb47d')}
  ${text(16,52,'Why this surface stays out of the product',27,'#f3efe6')}
  ${label.map((v,i)=>text(pos[i][0],pos[i][1]-8,v,17,'#e1d8cc')).join('')}
  ${text(16,981,'Original pixels. The two rows are material comparisons, not matched anatomy or physical scale.',16,'#c7beb2')}</svg>`);
const composed=await sharp(bg).composite(tiles.map((input,i)=>({input,left:pos[i][0],top:pos[i][1]}))).png().toBuffer();
const rgb=p=>p.removeAlpha().toColourspace('srgb').raw().toBuffer();
for(let i=0;i<tiles.length;i++)assert((await rgb(sharp(composed).extract({left:pos[i][0],top:pos[i][1],width:w,height:h}))).equals(await rgb(sharp(tiles[i]))));
const out='out/work/delivery/p1-manual-08/status';mkdirSync(out,{recursive:true});
await sharp(composed).toFile(join(out,`Cardiac Platform - Heart study 06 - Tissue and the rejected surface - ${width}x${height}.png`));
console.log(`Verified 4 native tiles. Reference and diagnostic PNGs remain unchanged.`);
