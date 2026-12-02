// Offline actual frame checks for legacy Plan 03/04/05 conditions.
import sharp from 'sharp';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const dir=process.argv[2],r=JSON.parse(readFileSync(join(dir,'audit.json'))),rows=[];
assert.equal(r.runnerCommit,'23e1077640b962b3f460c86d54514971fe33b4f8');assert.equal(r.bundle,'8393d63408d84561dfcdfacccf9e4587c34d8b0f58ef6d1373f2477793ffee5e');assert(r.passed);assert.deepEqual([r.errors,r.external],[[],[]]);
for(const [key,o] of Object.entries(r.images)){
 const width=+key.split('-')[0],height=width===375?667:844,b=readFileSync(join(dir,key+'.png'));assert.equal(createHash('sha256').update(b).digest('hex'),o.sha256);
 const {data,info}=await sharp(b).removeAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([info.width,info.height,info.channels],[width,height,3]);
 const within=([x,y,w,h])=>x>=0&&x+w<=width&&y>=o.header[1]+o.header[3]&&y+h<=height-34;
 assert(o.chip&&o.chartHit&&o.capsuleHit&&within(o.chart)&&within(o.capsule)&&o.capsule[3]===44&&o.scrollY===0&&o.controlsScroll===0);
 assert(o.targets.every(t=>t.hit&&t.box[2]>=44&&t.box[3]>=44&&within(t.box)));
 const row={key,sha256:o.sha256,scope:0,action:0,fields:o.fields.map(f=>f.box),paths:o.paths,header:o.header,capsule:o.capsule};
 const lum=k=>data[k]*.2126+data[k+1]*.7152+data[k+2]*.0722;
 for(const [type,txt,k] of [['note','Recorded lines and editable sketches use wall-chart coordinates. They are not drawn on the 3D heart.','scope'],['action','Test this sketch →','action']]){
   assert.equal(o[type].map(c=>c.s).join(''),txt);for(const c of o[type].filter(c=>c.s.trim())){
    assert(c.hit&&within(c.rect));const [x,y,w,h]=c.rect;let ink=0;
    for(let j=Math.ceil(y-.5);j<y+h-.5;j++)for(let i=Math.ceil(x-.5);i<x+w-.5;i++){
      const q=3*(j*width+i),bg=3*((Math.floor(y)-2)*width+i);if(lum(q)>=110&&lum(q)-lum(bg)>=55)ink++;
    }assert(ink>0,key+': no native ink '+c.s);row[k]++;
   }
 }
 if(o.fields.length){const first=o.fields[0];for(const f of o.fields){assert(f.hit&&f.box[1]===first.box[1]&&f.box[3]===44&&f.box[2]>=44);assert.deepEqual(f.rows.map(q=>[q[1],q[3]]),first.rows.map(q=>[q[1],q[3]]));}}
 rows.push(row);
}
assert.equal(rows.length,12);console.log(JSON.stringify({pin:r.runnerCommit,bundle:r.bundle,passed:true,rows},null,2));
