// One private tissue-measurement still. No film export, remote fetch, or on-disk master edits.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import * as T from 'three';
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
const out=resolve(process.argv[2]??'');
assert(out.startsWith('/tmp/')&&!existsSync(out),'Pass a new private /tmp/... directory');
const sha=x=>createHash('sha256').update(x).digest('hex');
const b=readFileSync('src/world/heart/cardiac-atlas.glb'),hash=sha(b);
const rev=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.equal(hash,JSON.parse(readFileSync('src/world/heart/atlas-members.json')).derivedGlbSHA256);
const cfg=JSON.parse(readFileSync('config/showcase.json'));for(const k of cfg.keys)assert.equal(sha(readFileSync(k.file)),k.sha256);
assert.equal(cfg.formats.final.width,3840);assert.equal(cfg.capture.tiers.final.samples,16);
const jet=b.readUInt32LE(12),doc=JSON.parse(b.subarray(20,20+jet)),bin=28+jet;
const shell=doc.meshes.find(m=>m.extras.layer==='muscle');assert.equal(shell.name,'Fused epicardium and outflow walls');
const attr=i=>{const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],n=a.type==='VEC3'?3:1;
  assert(!v.byteStride);const C=({5126:Float32Array,5125:Uint32Array,5123:Uint16Array})[a.componentType];
  return new T.BufferAttribute(new C(b.buffer,b.byteOffset+bin+v.byteOffset,a.count*n),n);};
const geom=new T.BufferGeometry(),pr=shell.primitives[0];geom.setAttribute('position',attr(pr.attributes.POSITION));geom.setIndex(attr(pr.indices));
const target=new T.Mesh(geom,new T.MeshBasicMaterial({side:T.FrontSide}));target.updateMatrixWorld(true);
const hit=new T.Raycaster(new T.Vector3(4,-5,1000),new T.Vector3(0,0,-1)).intersectObject(target)[0];
assert(hit);const anchor=hit.point.toArray(),frame=18,originalZ=44.78085495548055,priorZ=46.8074055650975;
const phases=[frame-.25,frame+.25].map(f=>f/cfg.film.fps*cfg.heart.beat.restBpm/60);
assert(phases[0]>.53&&phases[1]+cfg.heart.beat.upperLeadMs*cfg.heart.beat.restBpm/60000<1);
const server=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:0,open:false}}),origin='http://127.0.0.1:'+server.httpServer.address().port;
const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:cfg.formats.final,deviceScaleFactor:1}),errors=[];
 page.on('pageerror',m=>errors.push(String(m)));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text());});
 await page.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(origin+'/?mode=capture&format=final&tier=final&fixture=atlas&defer=1',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__cardiac?.ready!==undefined,undefined,{timeout:240000});
 const t=performance.now(),res=await page.evaluate(async({center,frame})=>{const a=window.__cardiac;await a.ready;const view=a.setView({center,fieldWidthMm:80,azimuth:0,elevation:0});a.render(frame);
   return {view,info:a.info(),caps:a.caps(),png:a.pixels()};},{center:anchor,frame});
 const secs=(performance.now()-t)/1000,bytes=Buffer.from(res.png,'base64');assert.equal(res.info.samples,16);assert.equal(res.info.width,3840);assert.equal(res.info.height,2160);
 assert.equal(res.info.fixture.id,'phase-1-atlas-heart');assert.equal(res.info.frame,18);assert.deepEqual(errors,[]);
 const boxes=[[880,848],[1696,856],[2372,456],[2132,1320]].map(([left,top])=>({left,top,width:448,height:448}));
 const tiles=await Promise.all(boxes.map(s=>sharp(bytes).extract(s).png().toBuffer()));const sheet=await sharp({create:{width:904,height:904,channels:3,background:'#191919'}}).composite(tiles.map((input,i)=>({input,left:i%2*456,top:(i>>1)*456}))).png().toBuffer();
 mkdirSync(out,{mode:0o700});writeFileSync(join(out,'still.png'),bytes);writeFileSync(join(out,'native-crops.png'),sheet);
 const receipt={revision:rev,glbSha256:hash,scope:'Private non-final still diagnostic; no score or accepted field width',originalAnchor:[4,-5,originalZ],priorAnchor:[4,-5,priorZ],newRayHit:anchor,newZMinusPreviousMm:anchor[2]-priorZ,newZMinusOriginalMm:anchor[2]-originalZ,triangle:hit.faceIndex,
  method:'Front side of sole visible indexed fused membrane on +Z ray during verified rest interval; four chambers and 61 isolatable vessel meshes excluded.',phases,mmPerPixelAtTarget:80/3840,view:res.view,info:res.info,
  browser:browser.version(),renderer:res.caps.renderer,seconds:secs,errors,boxes,nativeCropSheetSha256:sha(sheet),pngSha256:sha(bytes)};
 writeFileSync(join(out,'capture.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify({rev,anchor,secs,hash,sha:sha(sheet),out}));
}finally{await browser.close();await new Promise(r=>server.httpServer.close(r));}
