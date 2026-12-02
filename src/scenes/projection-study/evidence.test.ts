import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Euler,Matrix4,Quaternion,Vector3} from 'three';
import {fixturePaths} from '../../engine/index.mjs';
import {registerExterior,registrationPin} from '../../engine/registration/surface.mjs';
import {fixture,pinnedGeometry,target,tiltedWorld} from './fixtures';
import {verifyExterior,type Failure} from './contract';
import cfg from '../../../config/showcase.json';

function yes<T extends {ok:true}>(r:T|Failure):T{
  if(!r.ok)throw Error(r.reason+': '+r.detail);return r;
}
const step=(n:number)=>Math.round(n*1e8)/1e8;
const diff=(a:readonly number[],b:readonly number[])=>Math.hypot(...a.map((v,i)=>v-b[i]));
const pin='5a4eab95d929e62b11229e75678a2994f954ee40';
const archivedSha='bbf93dccfe9b2e5d8992e6f235b063f869d3226dc94b0a9e3c2e7231ac7f5861';

it('reproduces compact offline observations on original indexed triangles, without a display',async()=>{
  const mesh=pinnedGeometry(),reg=await registerExterior(mesh),oracle=yes(await verifyExterior(mesh));
  // Only the canvas geometry and DPR are from spatial-layout's recorded wide
  // PL-2 sample. In particular NO camera or registered pose was in that trace.
  const wide={rect:{left:432.265625,top:267.78125,width:986.96875,height:699.84375},dpr:1};
  const poses=[fixture(wide),fixture({...wide,frame:6,drawId:7,pose:'patch-facing',patchNormal:reg.frame.norm,
    world:tiltedWorld(),strength:48,bpm:81})];
  const findings=fixture({frame:19,screen:'FI-4'}),fi=yes(oracle.sample(findings.stamp,findings.sample));
  const shots=poses.map((f,i)=>{
    const p=yes(oracle.sample(f.stamp,f.sample)),bounds=yes(p.silhouette(f.stamp));
    const endpoints=fixturePaths('v2').flatMap((line,l)=>line.map((uv,j)=>{
      const a=reg.toSurface(uv);if(!a.ok)throw Error(a.reason);
      const result=p.locate(f.stamp,target(f.stamp,{kind:'plan-vertex',version:'v2',line:l,vertex:j}));
      const ref={line:l,vertex:j,chartMm:uv,registeredFace:a.faceIndex};
      return result.ok?{...ref,status:'visible',firstHit:result.frontFace,world:result.world.map(step),
        raster:result.raster.map(step),clientCss:[result.css.x,result.css.y].map(step)}
        :{...ref,status:result.reason,detail:result.detail,firstHit:'frontFace' in result?result.frontFace:null};
    }));
    return {pose:i?'patch-facing control with deliberate nonidentity model':'home reconstruction, NOT a visitor observation',
      frame:p.metadata.stamp.frame,t:p.metadata.sampleTime,vent:p.metadata.vent,atrial:p.metadata.atrial,
      glRaster:f.sample.raster,cssContentBox:f.sample.contentBox,
      worldFromLocal:p.metadata.model,viewFromWorld:p.metadata.view,projection:p.metadata.projection,
      envelopeCss:[bounds.left,bounds.top,bounds.right,bounds.bottom],envelopeFaces:bounds.faces,
      partiallyClippedFaces:bounds.partial,endpoints};
  });
  const evidence={source:pin,scope:'offline-fixture only; no product view or anatomical landmark',
    geometry:registrationPin.glbSha256,originalIndexedTriangles:mesh.indices.length/3,vertices:mesh.positions.length/3,
    viewportInput:{source:'separate archived PL-2 wide CSS canvas at frame 19 and DPR 1; NOT a pose capture',
      traceSha256:'2fab6b41b4a985c158086ff6534e44a767902840c61499ec1276ef014a9a772f'},
    noTransportControls:{'FI-4':oracle.sample(findings.stamp,null),'PL-2':oracle.sample(poses[0].stamp,null)},
    findingExample:fi.locate(findings.stamp,target(findings.stamp,{kind:'finding',name:'Channel 1'})),shots};
  expect(shots[0].endpoints.every(x=>x.status==='occluded')).toBe(true);
  expect(shots[1].endpoints.some(x=>x.status==='visible')).toBe(true);
  const stable=JSON.stringify(evidence,(_k,v)=>typeof v==='number'?step(v):v,2)+'\n';
  await expect(stable).toMatchFileSnapshot('./measured.json');
});

it('reconstructs the previously published site-14/19/22 fixture face IDs without its private receipt',async()=>{
  const mesh=pinnedGeometry(),reg=await registerExterior(mesh),oracle=yes(await verifyExterior(mesh));
  const poses=[[14,0,0,54874],[19,6,20,19724],[22,8,32,43720]];
  for(const [id,frame,degrees,face] of poses){
    const f=pickingPose(frame,degrees,reg.frame.norm),p=yes(oracle.sample(f.stamp,f.sample));
    const a=yes(p.locate(f.stamp,target(f.stamp,{kind:'pacing-site',id})));
    expect([a.frontFace,a.face]).toEqual([face,face]);
  }
});

function pickingPose(frame:number,degrees:number,norm:readonly number[]){
  // Exact fixed 720×536 raster and specimen transform from picking-study/lab.ts.
  // Use raster-local coordinates: archived JSON doesn't contain a DOMRect for
  // each event. No claim about that historical browser's client-space offset.
  return fixture({frame,drawId:frame+1,screen:'FI-4',rect:{left:0,top:0,width:720,height:536},dpr:1,
    pose:'patch-facing',patchNormal:norm,azimuth:degrees*Math.PI/180,
    world:new Matrix4().compose(new Vector3(1.7,-.9,.8),new Quaternion().setFromEuler(new Euler(0,0,.035)),new Vector3(1,1,1))});
}

type PickRow={label:string;hit:{frame:number;orbit:number;trusted:boolean;gpuCpuAgree:boolean;pixel:[number,number];
  status:string;chart:null|{uv:[number,number];face:number};gpu:null|{mesh:string;face:number;local:number[]};
  visibleWorld:number[]};expected?:{site:number;face:number;screen:{raster:number[]}}};
// Optional read of numerical JSON ONLY; never open/download a still, copy an
// original, spawn a browser, start a server or write the private receipt.
const archive=process.env.CARDIAC_PROJECTION_PICK_RECEIPT;
if(archive)it('agrees against archived independent depth/ID fixture samples, including reverse and branch negatives',async()=>{
  const bytes=readFileSync(archive);expect(createHash('sha256').update(bytes).digest('hex')).toBe(archivedSha);
  const data=JSON.parse(bytes.toString()) as {passed:boolean;glbSha256:string;results:{attempts:PickRow[]}[]};
  expect(data.passed).toBe(true);expect(data.glbSha256).toBe(registrationPin.glbSha256);
  const mesh=pinnedGeometry(),reg=await registerExterior(mesh),oracle=yes(await verifyExterior(mesh));
  let hits=0,reverse=0,branch=0,known=0,maxPixel=0,maxWorld=0,maxGpuLocal=0,maxSiteRaster=0;
  for(const group of data.results){
    for(const a of group.attempts){
      const h=a.hit;expect(h.trusted&&h.gpuCpuAgree).toBe(true);
      const f=pickingPose(h.frame,h.orbit,reg.frame.norm);
      if(a.label==='same-pixel-with-real-branch-covering'){
        expect(h.status).toBe('visible-unregistered-mesh');expect(h.chart).toBeNull();
        const r=oracle.sample(f.stamp,{...f.sample,visibleMeshes:[registrationPin.mesh,h.gpu!.mesh]});
        expect(r).toMatchObject({ok:false,reason:'wrong-surface'});branch++;continue;
      }
      if(a.label==='near-sheet-occludes-known-site-14'){
        const p=yes(oracle.sample(f.stamp,f.sample)),r=p.locate(f.stamp,target(f.stamp,{kind:'pacing-site',id:14}));
        expect(r).toMatchObject({ok:false,reason:'occluded',detail:'nearer-front-face'});reverse++;continue;
      }
      if(!h.chart)continue;
      const p=yes(oracle.sample(f.stamp,f.sample)),r=yes(p.locate(f.stamp,target(f.stamp,{kind:'fixture-chart-uv',uv:h.chart.uv})));
      expect(h.status).toBe('accepted');expect(r.frontFace).toBe(h.gpu!.face);expect(r.face).toBe(h.chart.face);
      maxPixel=Math.max(maxPixel,diff(r.raster,h.pixel.map(i=>i+.5)));
      maxWorld=Math.max(maxWorld,diff(r.world,h.visibleWorld));
      maxGpuLocal=Math.max(maxGpuLocal,diff(r.localMm,h.gpu!.local));hits++;
      if(a.expected){
        const site=yes(p.locate(f.stamp,target(f.stamp,{kind:'pacing-site',id:a.expected.site})));
        expect(site.face).toBe(a.expected.face);
        maxSiteRaster=Math.max(maxSiteRaster,diff(site.raster,a.expected.screen.raster));known++;
      }
    }
  }
  expect([hits,known,reverse,branch]).toEqual([11,7,2,2]);
  expect(maxPixel).toBeLessThan(1e-8);expect(maxWorld).toBeLessThan(1e-8);
  expect(maxGpuLocal).toBeLessThan(cfg.checks.beatMirrorMm);expect(maxSiteRaster).toBeLessThan(1e-8);
  console.log('Archived numerical comparison (not a new render):',JSON.stringify({receipt:archivedSha,
    acceptedFaceMatches:hits,knownSiteProjections:known,reverseOcclusions:reverse,unknownBranchRefusals:branch,
    maxPixelCentreErrorPx:maxPixel,maxWorldErrorMm:maxWorld,maxGpuLocalErrorMm:maxGpuLocal,maxKnownSiteRasterErrorPx:maxSiteRaster}));
});
