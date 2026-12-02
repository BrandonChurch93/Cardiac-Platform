// Compose only the surround. Each phone is full-frame, unretouched original RGB.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,copyFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';
const [root='out/work/phase-2-evidence/make-87ae0ac',out='out/work/delivery/p2-make-14/report-media']=process.argv.slice(2);
const source=(p,h)=>{const a=read(join(root,p));assert.equal(createHash('sha256').update(a).digest('hex'),h);return a;};
mkdirSync(out,{recursive:true});
const panels=[
  [24,source('red/entry-trace/375-touch/after-10000ms.png','2831895f58d209bcde981da4a7144bba2ccc511141a77f6121823df9df02aae1')],
  [423,source('route/entry-trace/375-touch/after-10000ms.png','d2d7df5df6a4edf3b4baeea8b812ee970d7a82305def5ee3bde7e7ba1bc78a4e')]
];
const plate=join(out,'Cardiac Platform - Plan study 10 - Opening the sketch - 822x825.png');
const frame=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="822" height="825"><rect width="100%" height="100%" fill="#191d1b"/>
 <g font-family="DejaVu Sans,sans-serif"><text x="24" y="27" fill="#dbb784" font-size="13" letter-spacing="1.5">CARDIAC PLATFORM  /  PLAN STUDY 10</text>
 <text x="24" y="63" fill="#f3f0e8" font-size="27" font-weight="bold">One tap to make a sketch</text>
 <g fill="#c6cdc7" font-size="16"><text x="24" y="95">Before: an unrequested warning</text><text x="423" y="95">Now: the instructions remain visible</text>
 <text x="24" y="806">Ten seconds after the same tap. No coordinates entered and no Add pressed.</text></g></g></svg>`);
await sharp(frame).composite(panels.map(([left,input])=>({left,top:111,input}))).png().toFile(plate);
for(const [left,input] of panels){const crop=await sharp(plate).extract({left,top:111,width:375,height:667}).removeAlpha().raw().toBuffer();
  assert(crop.equals(await sharp(input).removeAlpha().raw().toBuffer()));}
for(const [p,h,name] of [
  ['route/controls/375/deliberate-empty.png','bd997f86b1c6a5b37f26f8544ac1a6afddbd13592a1450dfb7ad7569ea007478','11 - Deliberate empty submission - 375x667'],
  ['owner/390-keyboard-untouched-10s.png','09bba304a53d050cce504049027c3e689e7e5dc26573073751d2354494bd27c8','12 - Keyboard entry - 390x844'],
  ['route/controls/390/applied-move.png','323e596c504d6d0a357ac765e8b500472898c6a3407aae807e938a53c0ec0904','13 - The applied point move - 390x844']
]){source(p,h);copyFileSync(join(root,p),join(out,`Cardiac Platform - Plan study ${name}.png`));}
console.log('Four native studies prepared. Both before/after panels are pixel-identical to their source, and the other studies are original files.');
