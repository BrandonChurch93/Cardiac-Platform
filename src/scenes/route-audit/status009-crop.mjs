// Read-only provenance. Usage: node status009-crop.mjs <Status009-pair.png> <86c5-real-focus-dir>
import sharp from 'sharp';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const [pair,folder]=process.argv.slice(2),hash=b=>createHash('sha256').update(b).digest('hex');
const input=read(pair),raw=read(join(folder,'audit.json')),report=JSON.parse(raw);
assert.equal(hash(input),'16a79b68ede304ca4bb80521c22219bd25970e2d4ef04d822e1ac00f2f01a66b');
assert.equal(hash(raw),'24d401c7ddd6bc83a0d5bcb11f6b39be4713415ecbd0306a55c9dbfe5e252934');
const t=report.runs.find(t=>t.w===375),g=t.poses['TW4-status007-canvas-center'],rows=[];
for(const [left,name] of [[16,'TW4-status007-canvas-center'],[407,'TW4-B-alternatives-touch-open']]){
 const crop={left,top:92,width:375,height:667},buf=read(join(folder,'375',name+'.png'));
 assert.equal(hash(buf),t.shots.find(s=>s.name===name).sha);
 const [a,b]=await Promise.all([sharp(input).extract(crop),sharp(buf)].map(im=>im.removeAlpha().raw().toBuffer()));
 assert.equal(a.length,b.length);let changed=0;for(let i=0;i<a.length;i+=3)if([0,1,2].some(k=>a[i+k]!==b[i+k]))changed++;
 rows.push({name,crop,png:hash(buf),rgb:hash(b),cropRgb:hash(a),pixels:375*667,changed});assert.equal(changed,0);
}
console.log(JSON.stringify({input:hash(input),raw:hash(raw),rev:report.rev,bundle:report.bundle,scroll:g.scroll,safe:g.safe,canvas:g.canvas,rows},null,2));
