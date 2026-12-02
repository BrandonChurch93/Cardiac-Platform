// Offline normalized-path comparison. Every reported new entry is verified against its own raw receipt.
import sharp from 'sharp';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {join} from 'node:path';import {createHash} from 'node:crypto';
const [E,B]=process.argv.slice(2),hash=b=>createHash('sha256').update(b).digest('hex'),read=f=>JSON.parse(readFileSync(f)),rows=[];
const pin='852b2f0d20cc6a540f9bf254e2a53554dde844f4',bundle='a96e0b79a5748429816c21452b241b004950d6b376cde9ce15f034b89fd8f8a5';
assert.equal(hash(readFileSync(join(B,'all-native.sha256'))),'d82ae6f3bb7e00c5bd2e448a4e3470a9136894716e63beadaa48b7fa02d4a733');
for(const [d,n] of [['fit-standard',184],['fit-fold',2]]){
 const a=read(join(E,d,'audit.json')),old=read(join(B,d,'audit.json'));
 assert(a.passed&&a.captured===n&&a.clean===n&&a.rows.length===n);assert.equal(a.bundleSha256,bundle);assert.equal(a.rev,pin);
 for(const r of a.rows){
   const prev=old.rows.find(p=>p.png===r.png);assert(prev&&r.path===prev.path&&r.code===prev.code);assert.deepEqual(r.viewport,prev.viewport);
   const b=readFileSync(join(E,d,r.png)),o=readFileSync(join(B,d,prev.png));assert.equal(hash(b),r.sha256);assert.equal(hash(o),prev.sha256);
   const {width:w,height:h}=r.viewport,row={path:join(d,r.png),code:r.code,viewport:[w,h],new:r.sha256,prior:prev.sha256,byteIdentical:b.equals(o),changed:0,over8:0,max:0,bounds:null};
   if(!row.byteIdentical){
    const [cur,base]=await Promise.all([b,o].map(z=>sharp(z).removeAlpha().raw().toBuffer()));assert.equal(cur.length,3*w*h);assert.equal(base.length,cur.length);
    let l=w,t=h,rt=-1,bt=-1;for(let i=0;i<cur.length;i+=3){const delta=Math.max(...[0,1,2].map(c=>Math.abs(cur[i+c]-base[i+c])));if(!delta)continue;const index=i/3,x=index%w,y=Math.floor(index/w);row.changed++;if(delta>8)row.over8++;row.max=Math.max(row.max,delta);l=Math.min(l,x);rt=Math.max(rt,x);t=Math.min(t,y);bt=Math.max(bt,y)}if(row.changed)row.bounds=[l,t,rt,bt];
   }
   if(r.code==='FI-4'&&(d==='fit-fold'||r.size==='phone'))assert.equal(row.new,row.prior,'prior immutable FI-4 lock '+row.path);
   rows.push(row);
 }
}
console.log(JSON.stringify({pin,bundle,rows},null,2));
