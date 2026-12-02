// Compare the genuine public-control baseline or the isolated point editor.
// Only private originals are composed; the witness commits record the hashes.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const candidate=process.argv.includes('--candidate'),out='out/work/delivery/p2-loop-12/status';
const root='out/work/phase-2-evidence/'+(candidate?'point-61943f6':'point-194ee70');
const sha=b=>createHash('sha256').update(b).digest('hex');
const receipt=JSON.parse(readFileSync(root+'/receipt.json','utf8'));
assert.equal(receipt.pin,candidate?'61943f6fbc7a0291dbccb0312235d06e276afee9':'0f97ffccb4ab98cf0f2c32f4095acd51c831da0d');
const map=JSON.parse(readFileSync('out/work/phase-2-evidence/point-194ee70/stroke-receipt.json','utf8'));
const bg='#191d1b',ink='#f2efe7',sub='#c3c9c3',accent='#dbb784';
const t=(x,y,s,n=18,c=ink,more='')=>`<text x="${x}" y="${y}" font-family="DejaVu Sans,sans-serif" font-size="${n}" fill="${c}" ${more}>${s}</text>`;
const w=834,h=934,y=105,patch={left:178,top:345,width:51,height:42},tiles=[],buffers=[];
for(const [i,key] of ['before-edit',candidate?'after-native-move':'added-not-moved'].entries()){
  const x=i?435:24,b=readFileSync(`${root}/${key}.png`);
  const image=receipt.images[key];assert.equal(sha(b),image.sha256);
  assert.deepEqual(image.points,i===0?['42,42 42,47','13,17 21,17']:candidate?
    ['42,42 49,42','13,17 21,17']:['42,42 42,47','13,17 21,17','42,47 49,42']);
  const {data,info}=await sharp(b).removeAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height,info.channels],[375,667,3]);
  // Original/current/extra/control strokes, separately, in the coordinates
  // actually reported by this visit's SVG. DOM alone is not ink.
  const expected={originalL1:!candidate||!i?3:0,editedL1:candidate&&i?3:0,unintendedL3:!candidate&&i?3:0,unchangedL2:3};
  for(const [name,probe] of Object.entries(map['before-edit'].probes)){
    const [a,b,c,d,tx,ty]=image.matrix;
    const n=probe.points.filter(({uv:[u,v]})=>{
      const x=a*u+c*v+tx,y=b*u+d*v+ty;
      for(let py=Math.floor(y)-2;py<=Math.ceil(y)+1;py++)for(let px=Math.floor(x)-2;px<=Math.ceil(x)+1;px++){
        if(Math.hypot(px+.5-x,py+.5-y)>1.30)continue;
        const k=(py*375+px)*3;
        if([244,208,170].every((v,j)=>Math.abs(data[k+j]-v)<=30))return true;
      }
      return false;
    }).length;
    assert.equal(n,expected[name],key+'/'+name);
  }
  const zoom=await sharp(b).extract(patch).resize(patch.width*2,patch.height*2,{kernel:'nearest'}).png().toBuffer();
  tiles.push({input:b,left:x,top:y},{input:zoom,left:x,top:789});buffers.push({x,data});
}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${bg}"/>
${t(24,30,'CARDIAC PLATFORM   /   PLAN STUDY '+(candidate?'04':'03'),14,accent,'letter-spacing="1.4"')}
${t(24,63,candidate?'One endpoint moves. The other line stays.':'Tapping an endpoint added a line',29,ink,'font-weight="600"')}
${t(24,91,'Before · two chart lines',16,sub)}${t(435,91,candidate?'After drag and apply · still two lines':'After two taps · three chart lines',16,sub)}
${t(141,817,'The original line',17)}${t(141,843,'is vertical.',17,sub)}
${t(552,817,candidate?'The line turns.':'The original stays.',17)}${t(552,843,candidate?'No third line appears.':'A diagonal was added.',17,sub)}
${t(24,902,'Whole 375 × 667 phone views at native size. The detail insets are enlarged 2×.',16,sub)}
${t(24,925,candidate?'Separate point-editor branch · 13 mm to 15 mm in the fictional solver. Not a 3D heart edit.':'Current-build baseline for the flat, fictional wall chart. This is not a 3D heart edit.',15,sub)}</svg>`;
mkdirSync(out,{recursive:true});
const path=out+'/Cardiac Platform - '+(candidate?'Plan study 04 - Moving one point':'Plan study 03 - The extra line')+' - 834x934.png';
await sharp(Buffer.from(svg)).composite(tiles).png().toFile(path);
for(const {x,data} of buffers){
  const reread=await sharp(path).extract({left:x,top:y,width:375,height:667}).removeAlpha().raw().toBuffer();
  assert(data.equals(reread),'Native pixels changed during composition');
}
console.log(path);
