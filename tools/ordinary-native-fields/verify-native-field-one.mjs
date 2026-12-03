// Offline CPU replay. Retain raw pixels privately outside Git.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const dir=process.argv[2];assert(dir);const m=JSON.parse(read(join(dir,'machine.json'))),f=read(join(dir,'native.png')),s=read(join(dir,'registered-1to1.png'));
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(f),m.image.sha256);assert.equal(sha(s),m.cropSheetSha256);assert.deepEqual(m.errors,[]);
assert.deepEqual([m.image.width,m.image.height,m.info.samples,m.info.frame,m.preDraw.gpuCalls],[3840,2160,16,18,0]);
assert.equal(m.actualDrawSubmissions.length,m.info.gpuCalls);
const plane=m.actualDrawSubmissions.filter(x=>x.name==='drawElements'&&x.args[1]===149500*3);
assert.equal(plane.length,16,'Sixteen submissions of the ordinary 149500-triangle shell required');
assert.equal(m.samplePlan.length,16);assert.equal(m.fixture.triangles,149500);assert.equal(m.fixture.heavy,false);
const raw=q=>q.ensureAlpha().raw().toBuffer(),rows=[];
for(let i=0;i<4;i++){const rect=m.crops[i].nativeCrop,actual=await raw(sharp(f).extract(rect)),tile=await raw(sharp(join(dir,'crop-'+(i+1)+'.png'))),
 sheet=await raw(sharp(s).extract({left:(i%2)*456,top:(i>>1)*456,width:448,height:448}));
 assert(actual.equals(tile)&&tile.equals(sheet));rows.push({index:i+1,sourceTopLeft:rect,rgbaSha256:sha(actual)});}
console.log(JSON.stringify({rawPngSha256:sha(f),sheetSha256:sha(s),widthMm:m.view.fieldWidthMm,engineCalls:m.info.gpuCalls,
 actualGlCalls:m.actualDrawSubmissions.length,actualOrdinaryShellDraws:plane.length,sampleTimesSec:m.samplePlan.map(k=>k.t),rows},null,2));
