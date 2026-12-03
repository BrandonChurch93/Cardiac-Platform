// This command has NO browser, WebGL, image-writing or capture entry point.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Vector3 as V,Triangle} from 'three';
import {data,config,glbSha,stats,Surface,samples} from '../../src/scenes/detail-study/envelope-mesh.mjs';
const pin='3540e4b7593c8a0978b1c284ec14f7d5c9d24621',old='e8dc96cb37d2b080af810800cc7ad5e7076f9dd4';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const hash=b=>createHash('sha256').update(b).digest('hex'),read=p=>readFileSync(p),json=p=>JSON.parse(read(p));
const inputs=['src/world/heart/index.ts','src/world/heart/tissue.ts','src/world/heart/beat.ts','src/world/heart/maps.ts',
 'src/world/heart/decode.ts','src/world/heart/unpack.ts','src/world/heart/cardiac-atlas.glb','src/world/heart/geometry.field',
 'src/world/heart/membrane.field','src/world/heart/vascular.field'];
const cameraInputs=['src/core/SceneCore.ts','src/core/sampling.ts','src/core/visitor.ts','src/main.ts','src/bootstrap.ts','index.html','vite.config.ts','package-lock.json','config/showcase.json'];
git('diff','--exit-code',old,'--',...inputs);
git('diff','--exit-code',pin,'--',...inputs,...cameraInputs);
const log=json('kit/evidence/phase-1-checks.json'),a=json(log.closeUpAssessment),native=json('src/world/heart/diagnostics/e8dc96c-native.json');
assert.equal(a.revision,old);assert.equal(a.visualResult,'fail');assert.equal(a.nativeFieldMm,80);
assert.equal(native.glbSha256,glbSha);assert.equal(native.info.fixture.triangles,stats.triangleCount);
assert.equal(native.pngSha256,'298ef7ba5bb3c705b094492895b78bc41f2ec7add77d17dedbe3f201c5477b9f');
assert.equal(native.nativeCropSheetSha256,'788aa7ad1267fba8123b0c22228c729d345ee5ef145a4ffeefcbc0e78b177f7f');
assert.equal(config.film.closeUp.minFieldMm,null);
const {width:W,height:H}=config.formats.final,aspect=W/H,fov=config.camera.fovDeg.max,n=config.capture.tiers.final.samples,frame=native.info.frame;
assert.deepEqual([W,H,frame,n,fov],[3840,2160,18,16,30]);
const ss=samples(frame,n,config.film.fps,config.capture.shutterDeg);
const phases=ss.map(s=>s.t*config.heart.beat.restBpm/60);
const rest=new Surface(.72),peak=new Surface(.265);
const anchor=rest.hit(new V(4,-5,300),new V(0,0,-1));const center=anchor.point;assert.equal(anchor.triangle,58230);assert(Math.abs(center.z-native.view.center[2])<1e-10);
assert(phases.every(t=>t>.53&&t+config.heart.beat.upperLeadMs*config.heart.beat.restBpm/60000<1));
const d=w=>w/(2*aspect*Math.tan(fov*Math.PI/360));
const origin=w=>center.clone().add(new V(0,0,d(w)));
const ray=(w,x,y)=>new V((x/W-.5)*w,(.5-y/H)*w/aspect,-d(w)).normalize();
const project=(w,p)=>{const o=origin(w),k=d(w)/(o.z-p.z);return [(p.x-center.x)*k*W/w+W/2,H/2-(p.y-center.y)*k*W/w];};
const oldBoxes=native.boxes;const roles=['high-angle muscle / angular glint','central mantle','returning leaf-like fibre groups','coronary flank, fat septa and lower notch'];
const len=data.readUInt32LE(12),doc=JSON.parse(data.subarray(20,20+len));
const body=doc.meshes.filter(m=>m.extras.layer==='muscle');assert.equal(body.length,1);
const prim=body[0].primitives[0], attr=(id,Type,n)=>{const a=doc.accessors[id],b=doc.bufferViews[a.bufferView];assert(!b.byteStride);return new Type(data.buffer,data.byteOffset+28+len+(b.byteOffset??0)+(a.byteOffset??0),a.count*n);};
const indices=attr(prim.indices,Uint32Array,1),crown=attr(prim.attributes._CROWN,Uint8Array,4);
// _CROWN.r/.g are the exact fitted artery/vein masks consumed by tissue.ts, not visible separate vessel meshes.
const cb=oldBoxes[3];let landmark=null;
for(let y=cb.top+4;y<cb.top+cb.height;y+=8)for(let x=cb.left+4;x<cb.left+cb.width;x+=8){
 const h=rest.hit(origin(80),ray(80,x,y));if(!h)continue;const ix=indices.subarray(h.triangle*3,h.triangle*3+3),b=Triangle.getBarycoord(h.point,...Array.from(ix,i=>rest.pts[i]),new V()).toArray();
 const mask=[0,1].map(ch=>b.reduce((v,k,j)=>v+k*crown[4*ix[j]+ch]/255,0));const strength=Math.max(...mask);
 if(!landmark||strength>landmark.strength)landmark={restMm:h.point.toArray(),face:h.triangle,pixelAt80:[x,y],strength,mask};
}
assert(landmark.strength>.5,'No verified fitted vessel crest in the comparison region.');
const sites=oldBoxes.map((b,i)=>{
 const orig=origin(80),hits=[];for(const [x,y] of [[.5,.5],[0,0],[1,0],[0,1],[1,1]]){
   const hit=rest.hit(orig,ray(80,b.left+x*b.width,b.top+y*b.height));assert(hit);hits.push({face:hit.triangle,p:hit.point});}
 return {role:roles[i],native80Box:b,hit:hits[0],corners:hits.slice(1)};
});
const coverage=(w,s,nx,ny,l=0,t=0,r=W,b=H)=>{
 const o=origin(w);let hit=0;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(s.hit(o,ray(w,l+(i+.5)*(r-l)/nx,t+(j+.5)*(b-t)/ny),true))hit++;
 return {hits:hit,total:nx*ny,pct:100*hit/(nx*ny)};
};
const widths=[80,88,96],fields=widths.map(w=>{
 const rois=sites.map(site=>{const [cx,cy]=project(w,site.hit.p),l=Math.round(cx-224),t=Math.round(cy-224);
  const c=site.corners.map(h=>project(w,h.p)),X=c.map(p=>p[0]),Y=c.map(p=>p[1]),box={left:l,top:t,width:448,height:448};
  const fourCornerInteriorMarginPx=Math.min(l,t,W-(l+448),H-(t+448));
  assert(fourCornerInteriorMarginPx>=128);
  return {role:site.role,trackFace:site.hit.face,matchedCenterPx:[cx,cy],nativeCrop:box,imageEdgeGuardPx:fourCornerInteriorMarginPx,
   originalPatchProjectedSizePx:[Math.max(...X)-Math.min(...X),Math.max(...Y)-Math.min(...Y)],
   nativeCropTissueAtF18:coverage(w,rest,17,17,l,t,l+448,t+448)};});
 return {fieldWidthMm:w,fieldHeightAtTargetMm:w/aspect,pixelsPerTargetMm:W/w,mmPerPixelAtTarget:w/W,
 cameraPositionMm:origin(w).toArray(),cameraToTargetMm:d(w),verifiedCrestPixel:project(w,new V(...landmark.restMm)),
 F18wholeFrame:coverage(w,rest,129,73),peakWholeFrame:coverage(w,peak,129,73),rois};
});
const record={schema:'cardiac/ordinary-native-field-preflight/v1',kind:'CPU-only identity and future sample plan. No frames were produced, no visual result or renderer slot.',
 mainPin:pin,historicalNativeSource:old,historicalNativePng:native.pngSha256,historicalNativeCrops:native.nativeCropSheetSha256,
 priorScope:{trueNative80:'ordinary atlas fixture only',other80s:'1200-square/15px-mm private color and tile trials are not 4K native evidence',
 privateFormalTry3:'separate 1155272-triangle full/detail rooted hybrid on carrier af81f842f6fb2d70f4f2076ebeb240d437f7c4aa908fc7ad4991b51df02faaf0; 1280x720, 4 shutter samples; not ordinary 149500-triangle fixture; not a native 80 mm run',
 priorEnvelope:'CPU projection on ordinary shell only; not a native pixel test; these candidates intentionally permit edge background, NOT a certification of a tissue-only F-01'},
 hashes:Object.fromEntries([...inputs,...cameraInputs].map(p=>[p,hash(read(p))])),approved:Object.fromEntries(config.keys.map(k=>[k.id,k.sha256])),
 historicalCoreDiff:git('diff','--name-only',old,pin,'--','src/core/SceneCore.ts','src/main.ts').split('\n'),surfaceInputsIdenticalToNative80:true,
 metrics:stats,view:{azimuth:0,elevation:0,fovDeg:fov,center:center.toArray(),face:anchor.triangle,frame,samples:n,width:W,height:H,shutterDegrees:config.capture.shutterDeg,actualSamplePhaseMinMax:[Math.min(...phases),Math.max(...phases)],seed:config.seed,heavy:false},
 physicalSites:sites.map(s=>({role:s.role,historicalBox:s.native80Box,restMm:s.hit.p.toArray(),face:s.hit.face})),
 verifiedPhysicalCrest:landmark,
 widthRule:'8 mm = 1/15 of the configured 120-mm specimen length and 384 native px at the original 80-mm field, just under the 448px historic patch width. Sixteen-mm maximum widening. Ordered adjacent sampled threshold, not a continuous minimum.',
 fields,configRecommendation:null,dispatchAuthorization:'NONE; one separate GO and exclusive free renderer required; the private upper-third study has priority.'};
console.log(JSON.stringify(record,null,2));
