// Offline reader, no screenshot generation or CSS inference.
import sharp from 'sharp';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {join} from 'node:path';import {createHash} from 'node:crypto';
const E=process.argv[2],read=q=>JSON.parse(readFileSync(join(E,q))),hash=b=>createHash('sha256').update(b).digest('hex'),bundle='a96e0b79a5748429816c21452b241b004950d6b376cde9ce15f034b89fd8f8a5',pin='852b2f0d20cc6a540f9bf254e2a53554dde844f4';
const sticky=read('sticky/audit.json'),dialog=read('dialog/audit.json'),rows=[];
for(const f of [sticky,dialog]){assert.equal(f.bundle,bundle);assert(f.complete);assert.deepEqual([f.external,f.errors],[[],[]])}
for(const r of sticky.rows){
 const summary={width:r.width,name:r.name,top:r.top,scroll:r.key.scroll,box:r.key.box,ring:r.painted,labels:[]};
 for(const mode of ['touch','key']){
  const st=r[mode],[x,y,w,h]=st.label,bytes=readFileSync(join(E,'sticky',String(r.width),r.name+'-'+mode+'.png'));assert.equal(hash(bytes),r[mode+'Image']);
  const {data,info}=await sharp(bytes).removeAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([info.width,info.height,info.channels],[r.width,r.height,3]);let count=0,unsafe=0,lo=r.height,hi=-1;
  for(let j=Math.ceil(y);j<y+h;j++)for(let i=Math.ceil(x);i<x+w;i++){const k=3*(j*r.width+i);if(data[k]>180&&data[k+1]>175&&data[k+2]>165){count++;if(j<r.top)unsafe++;lo=Math.min(lo,j);hi=Math.max(hi,j)}}
  assert(st.sameNode&&st.hits.length===5&&st.hits.every(Boolean));assert.equal(st.visible,mode==='key');assert(st.box[1]>=r.top&&st.box[3]>=44);assert(st.label[1]>=r.top&&st.label[1]+st.label[3]<=st.box[1]+st.box[3]);assert(count>150&&!unsafe);assert.deepEqual(st.box,r.pre.box);assert.equal(st.scroll,r.pre.scroll);summary.labels.push({mode,count,unsafe,inkRows:[lo,hi],sha256:hash(bytes)});
 }if(r.name.startsWith('scrolled'))assert.equal(r.key.scroll,260);if(r.name==='active-chart'){assert(r.controls.length===4&&r.controls.every(f=>f[3]>=44));assert(r.link.height>=44&&r.link.y+r.link.height<=r.height-34)}rows.push(summary);
}
assert.equal(rows.length,14);const desk=dialog.rows.filter(r=>r.width===1440);
for(const r of dialog.rows){assert(r.trusted&&r.after.sameNode);assert.deepEqual(r.before.scroll,r.after.scroll);for(const [file,h] of [['-open',r.openImage],['-dismissed',r.image]])assert.equal(hash(readFileSync(join(E,'dialog',String(r.width),r.pose+file+'.png'))),h)}
assert.equal(desk.length,5);assert.equal(dialog.navigation.length,3);for(const n of dialog.navigation)for(const v of [n.indexNav,n.pop])assert(v.after.tag==='H1'&&!v.after.sameNode&&!v.after.connected);
console.log(JSON.stringify({pin,bundle,rows,dialogVisits:dialog.rows.length,desktop:desk.map(x=>({pose:x.pose,next:x.next,after:x.after.box})),navigation:dialog.navigation.map(r=>r.width),passed:true},null,2));
