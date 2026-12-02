import {beforeAll,describe,expect,it} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {BufferAttribute,BufferGeometry,Matrix4,Mesh,MeshBasicMaterial,Raycaster,Vector2,Vector3} from 'three';
import cfg from '../../../config/showcase.json';
import {fixturePaths,pacingSites} from '../../engine/index.mjs';
import {registerExterior,registrationPin} from '../../engine/registration/surface.mjs';
import {deformPoint} from '../../world/heart/beat';
import {registrationHash,verifyExterior,type Failure,type Sample} from './contract';
import {envelope} from './geometry';
import {fixture,pinnedGeometry,target,tiltedWorld} from './fixtures';

function yes<T extends {ok:true}>(r:T|Failure):T{
  if(!r.ok)throw Error(r.reason+': '+r.detail);return r;
}
const geom=pinnedGeometry();
let verified:Extract<Awaited<ReturnType<typeof verifyExterior>>,{ok:true}>;
let reg:Awaited<ReturnType<typeof registerExterior>>;
beforeAll(async()=>{
  verified=yes(await verifyExterior(geom));
  reg=await registerExterior(geom);
});
const makePatch=(frame=6)=>fixture({frame,drawId:frame+1,pose:'patch-facing',patchNormal:reg.frame.norm,
  world:tiltedWorld(),bpm:81,strength:48});
const prepare=(f:ReturnType<typeof fixture>)=>yes(verified.sample(f.stamp,f.sample));
const end0={kind:'plan-vertex',version:'v2',line:0,vertex:0} as const;
const sameFailure=(r:{ok:boolean},reason:string)=>{
  expect(r).toMatchObject({ok:false,reason});expect(r).not.toHaveProperty('css');expect(r).not.toHaveProperty('left');
};

// Independent scalar transcription in shader term/order, not imported CPU
// deformPoint; GLSL mat2 columns (cos,-sin),(sin,cos). Double precision
// numerical oracle only, not a claim about driver floating-point rounding.
function shaderVertex(id:number,s:Sample){
  const [x,y,z]=[geom.positions[3*id],geom.positions[3*id+1],geom.positions[3*id+2]];
  const clamp=(a:number)=>Math.max(0,Math.min(1,a));
  const smooth=(a:number,b:number,q:number)=>{const u=clamp((q-a)/(b-a));return u*u*(3-2*u);};
  const [tip,base,short,septum,side]=s.mechanics,h=clamp((y+57)/76),u=smooth(7,38,y);
  const r=(tip*(1-h)+base*h)*s.vent*(1-.64*u),axis=12-20*h;
  const rr=1-.075*s.vent*Math.sin(3.14159265*h)-.034*s.atrial*u;
  const blend=smooth(-15,30,x),t=septum*(1-blend)+side*blend;
  return new Vector3(axis+((x-axis)*Math.cos(r)+z*Math.sin(r))*rr,
    y-h*(.42*76*short+.58*t)*s.vent*(1-.73*u)-2.4*s.atrial*u,
    (-(x-axis)*Math.sin(r)+z*Math.cos(r))*rr);
}

describe('pin, geometry, attachment and coordinate conventions',()=>{
  it('authenticates both actual accessors, rejects changed position/winding and missing data',async()=>{
    expect(geom.indices.length/3).toBe(149500);
    expect(geom.positions.length/3).toBe(74734);
    const h=createHash('sha256');for(const file of ['pin.json','surface.mjs'])h.update(readFileSync('src/engine/registration/'+file));
    expect(h.digest('hex')).toBe(registrationHash);
    const changed=geom.positions.slice();changed[7]+=1;
    sameFailure(await verifyExterior({...geom,positions:changed}),'wrong-surface');
    const ix=geom.indices.slice();[ix[0],ix[1]]=[ix[1],ix[0]];
    sameFailure(await verifyExterior({...geom,indices:ix}),'wrong-surface');
    sameFailure(await verifyExterior(null),'missing-input');
  });
  it('matches separate shader math + Three project + native BufferGeometry raycast on all indexed faces',()=>{
    const f=makePatch(6),p=prepare(f),a=reg.toSurface(fixturePaths('v2')[0][0]);
    if(!a.ok)throw Error(a.reason);
    const result=yes(p.locate(f.stamp,target(f.stamp,end0)));
    expect(result.face).toBe(a.faceIndex);expect(result.indices).toEqual(a.indices);
    const raw=new Float64Array(geom.positions.length);
    for(let i=0;i<raw.length;i+=3)shaderVertex(i/3,f.sample).toArray(raw,i);
    const vs=a.indices.map(id=>new Vector3().fromArray(raw,3*id));
    const local=vs.reduce((acc,v,i)=>acc.addScaledVector(v,a.bary[i]),new Vector3());
    const world=local.clone().applyMatrix4(f.world),ndc=world.clone().project(f.cam),box=f.sample.contentBox;
    expect(new Vector3(...result.localMm).distanceTo(local)).toBeLessThan(1e-7);
    expect(new Vector3(...result.world).distanceTo(world)).toBeLessThan(1e-7);
    expect(result.css.x).toBeCloseTo(box.left+box.width*(1+ndc.x)/2,6);
    expect(result.css.y).toBeCloseTo(box.top+box.height*(1-ndc.y)/2,6);
    expect(result.raster[0]/f.sample.raster[0]).toBeCloseTo((result.css.x-box.left)/box.width,12);
    expect(result.raster[1]/f.sample.raster[1]).toBeCloseTo((result.css.y-box.top)/box.height,12);
    const naive=deformPoint(new Vector3(...a.rest),cfg.heart.beat,f.sample);
    expect(naive.distanceTo(local)).toBeGreaterThan(1e-6);
    const g=new BufferGeometry().setAttribute('position',new BufferAttribute(raw,3)).setIndex(new BufferAttribute(geom.indices,1));
    const material=new MeshBasicMaterial(),mesh=new Mesh(g,material);mesh.matrixWorld.copy(f.world);
    const ray=new Raycaster();ray.setFromCamera(new Vector2(ndc.x,ndc.y),f.cam);
    const hits=ray.intersectObject(mesh,false);expect(hits[0].faceIndex).toBe(result.frontFace);
    expect(hits[0].point.distanceTo(world)).toBeLessThan(1e-7);
    g.dispose();material.dispose();
    // Independent full-vertex extrema oracle in an entirely unclipped,
    // closed exterior; the mesh actually attains all four reported bounds.
    const seen=new Set(geom.indices),limits=[Infinity,Infinity,-Infinity,-Infinity];
    for(const id of seen){
      const z=new Vector3().fromArray(raw,3*id).applyMatrix4(f.world).project(f.cam);
      assertInside(z);const x=box.left+box.width*(1+z.x)/2,y=box.top+box.height*(1-z.y)/2;
      limits[0]=Math.min(limits[0],x);limits[1]=Math.min(limits[1],y);
      limits[2]=Math.max(limits[2],x);limits[3]=Math.max(limits[3],y);
    }
    const b=yes(p.silhouette(f.stamp));expect(b.partial).toBe(0);
    [b.left,b.top,b.right,b.bottom].forEach((value,i)=>expect(value).toBeCloseTo(limits[i],6));
    expect(b.left).toBeGreaterThan(box.left);expect(b.right).toBeLessThan(box.left+box.width);
    function assertInside(v:Vector3){if(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))>=1)throw Error('Control was clipped');}
  });
  it('keeps barycentric attachment across beat/camera/scale and is deterministic',()=>{
    const first=makePatch(0),later=makePatch(6),a=prepare(first),b=prepare(later);
    const x=yes(a.locate(first.stamp,target(first.stamp,end0))),y=yes(b.locate(later.stamp,target(later.stamp,end0)));
    expect(y.indices).toEqual(x.indices);expect(y.bary).toEqual(x.bary);
    expect(Math.hypot(y.css.x-x.css.x,y.css.y-x.css.y)).toBeGreaterThan(.1);
    expect(prepare(later).locate(later.stamp,target(later.stamp,end0))).toEqual(y);
  });
  it('clips triangles against side and near/far planes (not an AABB of unclipped vertices)',()=>{
    const rect={left:10,top:15,width:100,height:120},m=new Matrix4(),idx=new Uint32Array([0,1,2]);
    // Analytic geometry-only edge controls; never used as heart envelopes.
    const b=envelope(new Float64Array([-2,-.5,0,.5,-.5,0,.5,.5,0]),idx,m,rect);
    expect(b).toEqual({left:10,top:45,right:85,bottom:105,faces:1,partial:1});
    // Both height extrema originally lie outside near/far. Intersections with
    // z/w = -1,+1 yield y/w = -.25,+.25 rather than the original +/-.5.
    const z=new Float64Array([-.5,-.5,-2,.5,-.5,-2,0,.5,2]);
    expect(envelope(z,idx,m,rect)).toEqual({left:41.25,top:60,right:78.75,bottom:90,faces:1,partial:1});
    expect(envelope(z,new Uint32Array([2,1,0]),m,rect)).toBeNull();
    expect(envelope(new Float64Array([3,4,0,4,4,0,3,5,0]),idx,m,rect)).toBeNull();
  });
});

describe('fail-closed route and frame transport',()=>{
  it('has real occlusion by nearer triangles at reconstructed default view; a valid UV is not by itself visible',()=>{
    const f=fixture(),p=prepare(f);
    for(let line=0;line<2;line++)for(let vertex=0;vertex<2;vertex++){
      const r=p.locate(f.stamp,target(f.stamp,{...end0,line,vertex}));
      sameFailure(r,'occluded');expect(r).toMatchObject({detail:'nearer-front-face'});
    }
    const b=yes(p.silhouette(f.stamp));expect(b.faces).toBeGreaterThan(0);
  });
  it('rejects unset/reused time, modified draw state, other scopes, wrong surfaces and unknown draw sets',()=>{
    const f=makePatch(),s=f.sample,p=prepare(f);
    sameFailure(verified.sample(f.stamp,null),'missing-input');
    sameFailure(verified.sample(f.stamp,{...s,stamp:{...s.stamp,drawId:s.stamp.drawId+1}}),'stale');
    sameFailure(verified.sample(f.stamp,{...s,count:2}),'unsupported-sample');
    sameFailure(verified.sample(f.stamp,{...s,t:s.t+.001}),'stale');
    sameFailure(verified.sample(f.stamp,{...s,vent:s.vent+.1}),'stale');
    sameFailure(verified.sample(f.stamp,{...s,model:new Matrix4().makeScale(-1,1,1).toArray()}),'unsupported-sample');
    sameFailure(verified.sample(f.stamp,{...s,projection:[NaN]}),'invalid-input');
    sameFailure(verified.sample(f.stamp,{...s,raster:[s.raster[0],s.raster[1]+1]}),'stale');
    sameFailure(verified.sample(f.stamp,{...s,visibleMeshes:[registrationPin.mesh,'Vein']}),'wrong-surface');
    sameFailure(verified.sample(f.stamp,{...s,visibleMeshes:[]}),'wrong-surface');
    sameFailure(p.locate(f.stamp,null),'missing-input');
    const t=target(f.stamp,end0);
    sameFailure(p.locate(f.stamp,{...t,mesh:'inner wall'}),'wrong-surface');
    sameFailure(p.locate(f.stamp,{...t,space:'3D scanner voxels'}),'wrong-surface');
    sameFailure(p.locate(f.stamp,{...t,surfaceHash:'mismatch'}),'wrong-surface');
    sameFailure(p.locate(f.stamp,{...t,registrationHash:'intrinsic-same-glb-different-chart'}),'wrong-surface');
    for(const stamp of [{...f.stamp,frame:f.stamp.frame+1},{...f.stamp,drawId:400},
      {...f.stamp,screen:'FI-4' as const},{...f.stamp,selectionRevision:99},{...f.stamp,selection:'v1'},
      {...f.stamp,layoutEpoch:999},{...f.stamp,canvasId:'remount'}]){
      sameFailure(p.silhouette(stamp),'stale');sameFailure(p.locate(f.stamp,{...t,stamp}),'stale');
    }
    sameFailure(p.silhouette({...f.stamp,caseId:'another-case'}),'wrong-surface');
    sameFailure(p.locate(f.stamp,target(f.stamp,{...end0,version:'v1'})),'stale');
    sameFailure(p.locate(f.stamp,target(f.stamp,{...end0,line:10})),'unregistered');
  });
  it('does not request unregistered FI-4 landmarks, bridge chart holes, or lift unknown sites',()=>{
    const f=fixture({screen:'FI-4',pose:'patch-facing',patchNormal:reg.frame.norm});
    const p=prepare(f);
    sameFailure(p.locate(f.stamp,target(f.stamp,{kind:'finding',name:'Channel 1'})),'unregistered');
    sameFailure(p.locate(f.stamp,target(f.stamp,{kind:'fixture-chart-uv',uv:[0,0]})),'unregistered');
    sameFailure(p.locate(f.stamp,target(f.stamp,{kind:'pacing-site',id:9000})),'unregistered');
    const registered=pacingSites().filter(s=>reg.toSurface([s.u,s.v]).ok).map(s=>s.id);
    expect(registered).toEqual([14,15,18,19,22,23]);
  });
  it('reports absent geometric coverage and behind-camera target without returning a box/dot',()=>{
    const f=fixture({world:new Matrix4().makeTranslation(0,0,900)}),p=prepare(f);
    sameFailure(p.silhouette(f.stamp),'outside-view');
    sameFailure(p.locate(f.stamp,target(f.stamp,end0)),'outside-view');
  });
  it('handles a tall fractional CSS canvas and rejects a registered target beyond its near plane',()=>{
    const rect={left:-41.375,top:117.125,width:173.25,height:514.5};
    const f=fixture({rect,dpr:1.25,pose:'patch-facing',patchNormal:reg.frame.norm,
      near:244,far:300}),p=prepare(f),b=yes(p.silhouette(f.stamp));
    expect(b.partial).toBeGreaterThan(0);
    expect(b.left).toBeGreaterThanOrEqual(rect.left-1e-8);
    expect(b.bottom).toBeLessThanOrEqual(rect.top+rect.height+1e-8);
    sameFailure(p.locate(f.stamp,target(f.stamp,end0)),'outside-view');
  });
  it('freezes copied matrices and stamps; reusing the producer arrays does not change results',()=>{
    const f=makePatch(),p=prepare(f),epoch={...f.stamp},a=p.silhouette(epoch),t=target(epoch,end0);
    const xy=yes(p.locate(epoch,t)).css;
    (f.sample.model as number[]).fill(0);(f.sample.view as number[]).fill(1);
    Object.assign(f.sample.contentBox,{left:-500});Object.assign(f.stamp,{drawId:100});
    expect(p.silhouette(epoch)).toEqual(a);expect(yes(p.locate(epoch,t)).css).toEqual(xy);
    expect(p.metadata.model.every(n=>n===0)).toBe(false);expect(Object.isFrozen(p.metadata.view)).toBe(true);
    expect(p.metadata.stamp.drawId).toBe(epoch.drawId);
  });
});
