// Private phone-readable 2x2 comparison. Reads copies; never rewrites the master.
// Args: pre-assembled comparison from the world witness; its native oblique; ignored output.
import assert from 'node:assert/strict';
import {resolve,sep} from 'node:path';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const [trip,oblique,out]=process.argv.slice(2);
assert(trip&&oblique&&out&&resolve(out).startsWith(resolve('out/work/delivery')+sep));
const a=readFileSync(trip),b=readFileSync(oblique);
assert.equal(createHash('sha256').update(b).digest('hex'),'2969a47fd0a9cd161ff195c0b337b14f366d703adce21912a12e5d51a14f7e25');
const w=536,h=368,gap=12,margin=16,band=32,top=48,width=2*margin+2*w+gap,height=top+2*(band+h)+gap+margin;
const meta=await sharp(a).metadata();assert.deepEqual([meta.width,meta.height],[1624,400]);
const labels=['Approved reference · detail only','Current model · front','Test only · front','Same test · oblique'];
const src=[...await Promise.all([0,544,1088].map(left=>sharp(a).extract({left,top:32,width:w,height:h}).png().toBuffer())),
  await sharp(b).extract({left:92,top:0,width:w,height:h}).png().toBuffer()];
const positions=src.map((_,i)=>({left:margin+(i%2)*(w+gap),top:top+Math.floor(i/2)*(band+h+gap)}));
const background=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#151514"/><g font-family="DejaVu Sans,sans-serif"><text x="${margin}" y="32" fill="#fff3e7" font-size="24">Heart study / outlet shape</text>${labels.map((s,i)=>`<text x="${positions[i].left}" y="${positions[i].top+22}" fill="#f3e7da" font-size="17">${s}</text>`).join('')}</g></svg>`);
const layer=src.map((input,i)=>({input,left:positions[i].left,top:positions[i].top+band}));
await sharp(background).composite(layer).png().toFile(out);
for(let i=0;i<layer.length;i++){
  const {left,top}=layer[i],rgb=p=>p.removeAlpha().toColourspace('srgb').raw().toBuffer();
  assert((await rgb(sharp(out).extract({left,top,width:w,height:h}))).equals(await rgb(sharp(src[i]))));
}
console.log(`Verified 4 unchanged RGB crops; ${width}×${height}. The reference was scaled by the world witness for visual comparison, not measurement.`);
