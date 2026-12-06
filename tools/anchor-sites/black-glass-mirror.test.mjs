import {beforeAll,expect,it} from 'vitest';
import {Vector3,PerspectiveCamera,Raycaster,Mesh,BufferGeometry,BufferAttribute,MeshBasicMaterial} from 'three';
import {beatSignals,deformPoint} from '../../src/world/heart/beat';
import {config,readAtlasAll} from './model.mjs';
import {blackGlassMirror,fiveTapSource} from './black-glass-mirror.mjs';
import {requireBlackGlass} from './mirror-draw-receipt.mjs';
import {blackGlass} from '../../src/world/room/black-glass';
import {floorMirror,sceneView,floorHeight,judge} from './scar-truth-core.mjs';

// Separately measured candidates at 1920x1080: the legacy fixture stays in scar-truth.test.mjs.
const width=1920,height=1080,box=[490,-93,940,1058],targetSize=[569,640],clip=[490,58,1430,918];
const x=910,y=890,pixel=y*width+x;
const camera={fovDeg:30,azimuth:0,elevation:0},view=sceneView(camera,box);
let args,legacy,mask,nativeHit;
beforeAll(()=>{
  const mesh=readAtlasAll().exterior,planeY=floorHeight(mesh),cfg=config.heart.beat,signals=beatSignals(0,cfg);
  const move=p=>deformPoint(new Vector3(...p),cfg,signals).toArray();
  args={mesh,view,move,planeY,width,height,box,targetSize,clip};
  legacy=floorMirror(mesh,view,move,planeY,width,height,box,[341,384]);
  mask=blackGlassMirror(args);
  // Independent three.js ray against the beat-moved, full GLB (no CPU raster used for this witness).
  // Follow the centre tap's nearest actual mirror texel, not the high-resolution display pixel.
  const [tw,th]=targetSize,u=1-(x+.5-box[0])/box[2],v=(y+.5-box[1])/box[3];
  const eye=new Vector3(...view.eyeLocal),virtual=new PerspectiveCamera(30,box[2]/box[3],1,1600);
  virtual.position.set(eye.x,2*planeY-eye.y,eye.z);virtual.up.set(0,-1,0);virtual.lookAt(0,2*planeY,0);virtual.updateMatrixWorld();
  const ray=new Raycaster();ray.setFromCamera({x:2*(Math.floor(u*tw)+.5)/tw-1,y:1-2*(Math.floor(v*th)+.5)/th},virtual);
  const P=mesh.positions,moved=new Float32Array(P.length);
  for(let i=0;i<P.length;i+=3)moved.set(move(P.subarray(i,i+3)),i);
  const geom=new BufferGeometry(),material=new MeshBasicMaterial();
  geom.setAttribute('position',new BufferAttribute(moved,3));geom.setIndex(new BufferAttribute(mesh.indices,1));
  const object=new Mesh(geom,material),hit=ray.intersectObject(object,false)[0];nativeHit=hit&&{rise:hit.point.y-planeY,face:hit.faceIndex};
  geom.dispose();material.dispose();
},30000);

it('On FI-4, the reflected source is the native shell, including tissue above the legacy 11 mm band; only reflected shell texels reached by the five bilinear taps and inside the visible floor footprint count as mirror.',()=>{
  expect(nativeHit?.rise).toBeGreaterThan(11);expect(legacy.at(pixel)).toBe(0);
  expect(mask.at(pixel),'native shell at 910,890, 13.28 mm above the floor').toBeGreaterThan(0);
  expect(mask.raster.face[mask.sourceAt(pixel)]).toBe(nativeHit.face);
  const clipped=blackGlassMirror({...args,clip:[490,0,x,965]});
  expect(clipped.at(pixel)).toBe(0);expect(mask.at(400*width+960)).toBe(0);
  // The target still contains tissue here. Neither a full-target silhouette nor a canvas-sized
  // rectangle can accept it: this page point is on the camera side of the floor's physical front fade.
  const outside=920*width+1000,unclipped=blackGlassMirror({...args,clip:[0,0,width,height]});
  const tx=Math.floor((1-(1000.5-box[0])/box[2])*targetSize[0]),ty=Math.floor((920.5-box[1])/box[3]*targetSize[1]);
  expect(mask.raster.face[ty*targetSize[0]+tx]).toBeGreaterThanOrEqual(0);
  expect(unclipped.accepts(1000.5,920.5)).toBe(false);expect(unclipped.at(outside)).toBe(0);
});

it('uses the exact nonzero support of five bilinear reads, not a circle, square or axis-aligned blur allowance',()=>{
  const w=9,h=9,face=new Int32Array(w*h),source=(x,y,i,j)=>{face.fill(-1);face[j*w+i]=87;return fiveTapSource(x,y,w,h,face);};
  for(const [x,y] of [[4,4],[3,4],[5,4],[4,3],[4,5]])expect(source(4,4,x,y)).toBe(x===4&&y===4?4*w+4:-2);
  for(const [x,y] of [[3,3],[3,5],[5,3],[5,5],[6,4],[4,6]])expect(source(4,4,x,y)).toBe(-1);
  // An infinitesimal positive bilinear weight counts; an exactly zero one does not.
  expect(source(4,4,5,5)).toBe(-1);expect(source(4,4+.00001,5,5)).toBe(-2);
  expect(source(4.5,4,3,4)).toBe(-1);expect(source(4.4,4,3,4)).toBe(-2);
  expect(source(4,4.5,4,3)).toBe(-2);expect(source(4,4.75,4,3)).toBe(-1);
  expect(source(-.45,0,0,0)).toBe(0);expect(source(-.45,0,8,0)).toBe(-1);
  // Pin the independent rule to the compiled fragment input (changing that input requires rereading the model).
  expect(blackGlass).toContain('vec2 d=texel*vec2(.42,.70);');
  for(const term of ['heartMap,uv)','heartMap,uv+vec2(d.x,0.)','heartMap,uv-vec2(d.x,0.)',
    'heartMap,uv+vec2(0.,d.y)','heartMap,uv-vec2(0.,d.y)'])expect(blackGlass).toContain('texture2D('+term);
  for(const term of ['smoothstep(62.,91.,front)','smoothstep(82.,135.,abs(p.x))','smoothstep(60.,136.,-p.y)',
    'min(uv.x,1.-uv.x)','uv.y<0.||uv.y>1.','mirrorClip.w<=0.'])expect(blackGlass).toContain(term);
});

it('takes the two axes from the drawn target; refuses stale, wrong, filtered-wrong or cap-only sources',()=>{
  const source=count=>({readout:{floor:{enabled:true,targetSize:[569,640],drawn:[args.mesh.name]}},
    mirrorDraw:{look:'B',sequence:count,linear:true,freshSource:true,indexCount:args.mesh.indices.length,size:[569,640],sourceSize:[569,640],
      receiverSize:[1128,1270],outputSize:[940,1058]}});
  expect(()=>requireBlackGlass(source(1),source(2),args.mesh.indices.length)).not.toThrow();
  for(const bad of [{look:'rough'},{sequence:1},{linear:false},{freshSource:false},{indexCount:9000},{size:[341,384]},{sourceSize:[568,640]},{receiverSize:[1127,1270]}]){
    const off=source(2);Object.assign(off.mirrorDraw,bad);expect(()=>requireBlackGlass(source(1),off,args.mesh.indices.length)).toThrow();
  }
  const small=blackGlassMirror({...args,targetSize:[33,37]});
  expect([small.raster.width,small.raster.height]).toEqual([33,37]);
  let different=0;for(let yy=835;yy<900;yy+=3)for(let xx=760;xx<1210;xx+=3)
    if((mask.at(yy*width+xx)>0)!==(small.at(yy*width+xx)>0))different++;
  expect(different).toBeGreaterThan(0);
  expect(()=>blackGlassMirror({...args,targetSize:null})).toThrow();
});
it('A changed pixel outside that footprint fails; changes in the mirror alone do not prove a tissue mark.',()=>{
  const tissue=200*width+960,far=850*width+500,carry=k=>k===tissue?{face:0,ok:true,cell:[0,0]}:{face:-1};
  const adjudicate=changed=>judge({changed,unsteady:[],switched:true,carry,raster:{width,height},
    cells:{layer:'Scar',word:'scar',nx:1,ny:1,isOwn:()=>true,placedAt:()=>true,nameOf:()=>'scar'},mirror:{...mask,carry:()=>({face:-1})}});
  const good=adjudicate([tissue,pixel]);expect(good.count.mirror).toBe(1);expect(good.pass).toBe(true);
  const outside=adjudicate([tissue,far]);expect(outside.pass).toBe(false);expect(outside.count.offHeart).toBe(1);
  const only=adjudicate([pixel]);expect(only.pass).toBe(false);expect(only.fails.join(' ')).toContain('all 1 changed pixels are in the heart');
});
