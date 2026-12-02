// Pair two private native captures. No resampling or text inside the originals.
// node tools/evidence-pair.mjs left.png right.png output.png title "left label" "right label"
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve,sep} from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const [left,right,file,title,labelA,labelB]=process.argv.slice(2);
assert(left&&right&&file&&title&&labelA&&labelB,'Provide two PNGs, a private output PNG, title, and two labels');
const output=resolve(file),privateRoot=resolve('out/work/delivery')+sep;
assert(output.startsWith(privateRoot)&&output.endsWith('.png'),'Use an ignored delivery copy');
assert(![resolve(left),resolve(right)].includes(output));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const inputs=[left,right].map(p=>readFileSync(p));
const [a,b]=await Promise.all(inputs.map(i=>sharp(i).metadata()));
assert(a.format==='png'&&b.format==='png'&&a.width===b.width&&a.height===b.height);
const m=16, y=68, w=a.width,h=a.height,width=2*w+3*m,height=y+h+42;
const labels=Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#181715"/><g font-family="DejaVu Sans,sans-serif"><text x="${m}" y="22" font-size="12" font-weight="bold" letter-spacing="1.5" fill="#d9b677">CARDIAC PLATFORM / BUILD STUDY</text><text x="${m}" y="51" font-size="22" fill="#f3efe6">${escape(title)}</text><g font-size="15" fill="#e0d9cc"><text x="${m}" y="${y+h+26}">${escape(labelA)}</text><text x="${w+2*m}" y="${y+h+26}">${escape(labelB)}</text></g></g></svg>`);
const positions=[m,w+2*m];
const result=await sharp(labels).composite(inputs.map((input,i)=>({input,left:positions[i],top:y}))).png().toBuffer();
const rgb=im=>im.removeAlpha().toColourspace('srgb').raw().toBuffer();
for(let i=0;i<2;i++)assert((await rgb(sharp(result).extract({left:positions[i],top:y,width:w,height:h}))).equals(await rgb(sharp(inputs[i]))),'Original pixels changed');
mkdirSync(dirname(output),{recursive:true});writeFileSync(output,result);
console.log(JSON.stringify({width,height,sourceSha256:inputs.map(digest),sha256:digest(result),nativeRgbExact:true}));
