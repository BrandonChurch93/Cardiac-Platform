import {describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,PerspectiveCamera,Vector3} from 'three';
import {anchorFacts,cameraAngles,drawnDetail,drawnHeartMeshes,envelopeFact,frameFacts,measureHeart,planeDepthAlongRay,readScene,viewDepth,type ReadoutSources} from './scene-readout';

/** A heart-shaped stand-in is not needed: a box with known corners gives an outline that can be worked out by hand. */
function world({azimuth=0,elevation=0,distance=400,fov=30,aspect=2,samples=1,frame=45,squeeze=.9}={}){
  const camera=new PerspectiveCamera(fov,aspect,10,3000),centre=new Vector3(0,5,0);
  const ring=distance*Math.cos(elevation);
  camera.position.set(ring*Math.sin(azimuth),distance*Math.sin(elevation),ring*Math.cos(azimuth)).add(centre);camera.lookAt(centre);
  camera.updateMatrixWorld(true);
  const organ=new Group(),mark=(m:Mesh,layer='muscle')=>{m.userData.restSpace='heart-local millimetres';m.userData.layer=layer;return m;};
  const tissue=mark(new Mesh(new BoxGeometry(60,100,40),new MeshBasicMaterial()));tissue.name='Tissue';
  const hidden=mark(new Mesh(new BoxGeometry(900,900,900),new MeshBasicMaterial()),'cavity');hidden.visible=false;
  const label=new Mesh(new BoxGeometry(900,900,900),new MeshBasicMaterial());label.name='Not tissue';
  const inside=new Group();inside.visible=false;inside.add(mark(new Mesh(new BoxGeometry(900,900,900),new MeshBasicMaterial()),'vein'));
  organ.add(tissue,hidden,label,inside);organ.scale.setScalar(.5);organ.updateMatrixWorld(true);
  // Squeezes along the long axis at odd frames' times only, so a wrong time is visible.
  const pointAtTime=(p:Vector3,seconds:number,out:Vector3)=>out.set(p.x,p.y*(Math.round(seconds*30)%2?squeeze:1),p.z);
  const dataset:Record<string,string|undefined>={screen:'FI-4',section:'',heartState:'H-rest',renderedState:'study'};
  const log=[{step:1,kind:'pixel-ratio' as const,from:1.5,to:1,atFrame:12}];
  const source:ReadoutSources={host:{dataset},canvas:{width:1600,height:800,getBoundingClientRect:()=>({left:100,top:50,width:800,height:400})},
    core:{camera,lastFrame:frame,info:()=>({samples,visitorTier:'balanced'}),setView:()=>({center:centre.toArray()})},
    heart:()=>({organ,pointAtTime,describe:()=>({restBpm:72})}),floor:()=>undefined,
    quality:()=>({pixelRatio:2,log,minFps:30,stepBelowFps:29.126}),frozen:()=>false,fps:30};
  return {source,camera,organ,tissue,centre,log,dataset,pointAtTime};
}
const near=(a:readonly number[]|null,b:readonly number[],digits=6)=>{expect(a).not.toBeNull();a!.forEach((v,i)=>expect(v).toBeCloseTo(b[i],digits));};

describe('the read-only scene readout, version 1',()=>{
  it('has exactly the contract\'s keys, as a fresh plain object each time',()=>{
    const {source}=world(),a=readScene(source),b=readScene(source);
    expect(Object.keys(a)).toEqual(['version','frame','canvas','quality','heart','camera','floor','depthOrder','light','anchors','route']);
    expect(a.version).toBe(1);expect(a).toEqual(b);expect(a).not.toBe(b);expect(a.quality.log).not.toBe(b.quality.log);
    expect(Object.keys(a.frame)).toEqual(['index','beatPhase','beatScale','frozen','timeMs']);
    expect(Object.keys(a.canvas)).toEqual(['backing','cssBox','pixelRatio']);
    expect(Object.keys(a.quality)).toEqual(['tier','samples','fallbackStep','log','minFps','stepBelowFps','callbacksLeftOut']);
    expect(Object.keys(a.heart)).toEqual(['outline','centre','depth','envelope']);expect(a.anchors).toEqual([]);
    expect(Object.keys(a.camera)).toEqual(['fovDeg','azimuth','elevation','focusDepth']);
    expect(Object.keys(a.route)).toEqual(['screen','section','heartState','renderedState']);
    expect(Object.keys(a.floor)).toEqual(['enabled','planeDepthAtHeart','targetSize','drawn']);expect(Object.keys(a.depthOrder)).toEqual(['room','floor','heart']);
    expect(JSON.parse(JSON.stringify(a))).toEqual(a);
  });
  it('reports the canvas, the route and the fallback log as they are',()=>{
    const {source,log}=world(),r=readScene(source);
    expect(r.canvas).toEqual({backing:[1600,800],cssBox:[100,50,800,400],pixelRatio:2});
    expect(r.route).toEqual({screen:'FI-4',section:'',heartState:'H-rest',renderedState:'study'});
    expect(r.quality).toEqual({tier:'balanced',samples:1,fallbackStep:1,log:[{step:1,kind:'pixel-ratio',from:1.5,to:1,atFrame:12}],minFps:30,stepBelowFps:29.126,callbacksLeftOut:0});
    r.quality.log[0].to=99;r.quality.log.push(r.quality.log[0]);expect(log).toEqual([{step:1,kind:'pixel-ratio',from:1.5,to:1,atFrame:12}]);
  });
  it('gives the outline of the drawn tissue only, at the drawn frame\'s one time, in viewport px',()=>{
    // Straight on, 400 mm away, 30 degree field, canvas 800 x 400 at (100, 50). Box 60 x 100 x 40 at half scale.
    // Its near face (z = +10) is the widest on screen. At frame 45 the box is squeezed to 0.9 of its height.
    const {source}=world(),r=readScene(source),half=Math.tan(15*Math.PI/180),at=400-10;
    const x=15/(at*half*2)*400,top=(.9*25-5)/(at*half)*200,bottom=(-.9*25-5)/(at*half)*200;
    near(r.heart.outline,[500-x,250-top,500+x,250-bottom]);
    near(r.heart.centre,[500,250-(top+bottom)/2]);
    expect(r.frame.beatScale).toBeCloseTo(.9,12);expect(r.frame.index).toBe(45);
    expect(r.heart.depth).toBeCloseTo(400,9); // the box centre is 5 mm under the aim point, across the view axis, so no nearer and no farther
    const rest=readScene(world({frame:44}).source);
    expect(rest.frame.beatScale).toBe(1);expect(rest.heart.outline![3]-rest.heart.outline![1]).toBeGreaterThan(r.heart.outline![3]-r.heart.outline![1]);
  });
  it('reports the beat phase from the drawn frame and the live rate',()=>{
    expect(readScene(world({frame:45}).source).frame.beatPhase).toBeCloseTo(45/30*72/60%1,12);
    expect(readScene(world({frame:0}).source).frame.beatPhase).toBe(0);
  });
  it('reports the camera in degrees: azimuth positive to the viewer\'s right, elevation positive above',()=>{
    const r=readScene(world({azimuth:.4,elevation:.2}).source);
    expect(r.camera.fovDeg).toBe(30);expect(r.camera.azimuth).toBeCloseTo(.4*180/Math.PI,9);expect(r.camera.elevation).toBeCloseTo(.2*180/Math.PI,9);
    expect(r.camera.focusDepth).toBeCloseTo(400,9);
    const w=world({azimuth:.4});expect(cameraAngles(w.camera).position.x).toBeGreaterThan(0);
    expect(readScene(world({azimuth:-.4,elevation:-.2}).source).camera).toMatchObject({azimuth:expect.closeTo(-.4*180/Math.PI,9),elevation:expect.closeTo(-.2*180/Math.PI,9)});
  });
  it('follows the camera: the same heart from the side has another outline and the same depth',()=>{
    const front=readScene(world().source),side=readScene(world({azimuth:Math.PI/2}).source);
    const width=(o:number[]|null)=>o![2]-o![0];
    expect(width(side.heart.outline)).toBeLessThan(width(front.heart.outline));
    expect(side.heart.depth).toBeCloseTo(front.heart.depth!,9);
  });
  it('does not clip the outline to the canvas',()=>{
    const r=readScene(world({distance:60}).source);
    expect(r.heart.outline![1]).toBeLessThan(50);expect(r.heart.outline![3]).toBeGreaterThan(450);
  });
  it('counts only visible atlas tissue',()=>{
    const {organ,tissue}=world();
    expect(drawnHeartMeshes(organ)).toEqual([tissue]);
    tissue.visible=false;expect(drawnHeartMeshes(organ)).toEqual([]);
  });
  it('writes nothing: no matrix is updated, no dataset key is set, and repeated reads agree',()=>{
    const {source,camera,organ,tissue,dataset}=world();
    const spies=[vi.spyOn(camera,'updateMatrixWorld'),vi.spyOn(camera,'updateProjectionMatrix'),vi.spyOn(organ,'updateMatrixWorld'),vi.spyOn(tissue,'updateMatrixWorld')];
    Object.freeze(dataset);
    const before=[camera.matrixWorld.toArray(),camera.projectionMatrix.toArray(),tissue.matrixWorld.toArray(),camera.position.toArray()];
    const first=readScene(source);for(let i=0;i<20;i++)expect(readScene(source)).toEqual(first);
    for(const spy of spies)expect(spy).not.toHaveBeenCalled();
    expect([camera.matrixWorld.toArray(),camera.projectionMatrix.toArray(),tissue.matrixWorld.toArray(),camera.position.toArray()]).toEqual(before);
  });
  it('reads the matrices the last draw left, not the objects\' newer settings',()=>{
    const {source,camera}=world(),first=readScene(source);
    camera.position.x+=500; // set, never drawn
    expect(readScene(source)).toEqual(first);
  });
  it('tells the truth of a broken scene with nulls, not with numbers',()=>{
    const {source}=world();
    const noHeart=readScene({...source,heart:()=>undefined});
    expect(noHeart.heart).toEqual({outline:null,centre:null,depth:null,envelope:null});expect(noHeart.frame).toMatchObject({index:45,beatPhase:null,beatScale:null});
    expect(noHeart.camera.fovDeg).toBe(30);
    const hidden=world();hidden.tissue.visible=false;
    expect(readScene(hidden.source).heart).toEqual({outline:null,centre:null,depth:null,envelope:null});
    const bare=readScene({...source,core:{},canvas:{width:Number.NaN,height:0,getBoundingClientRect:()=>({left:Number.NaN,top:0,width:0,height:0})},
      host:{dataset:{}},quality:()=>({pixelRatio:null,log:[],minFps:null,stepBelowFps:null}),frozen:()=>true});
    expect(bare).toEqual({version:1,frame:{index:null,beatPhase:null,beatScale:null,frozen:true,timeMs:null},canvas:{backing:null,cssBox:null,pixelRatio:null},
      quality:{tier:null,samples:null,fallbackStep:0,log:[],minFps:null,stepBelowFps:null,callbacksLeftOut:0},heart:{outline:null,centre:null,depth:null,envelope:null},
      camera:{fovDeg:null,azimuth:null,elevation:null,focusDepth:null},floor:{enabled:false,planeDepthAtHeart:null,targetSize:null,drawn:[]},
      depthOrder:{room:null,floor:null,heart:null},light:null,anchors:[],
      route:{screen:null,section:null,heartState:null,renderedState:null}});
    const behind=world();behind.camera.position.set(0,0,-5000);behind.camera.lookAt(0,0,-9000);behind.camera.updateMatrixWorld(true);
    const r=readScene(behind.source);expect(r.heart.outline).toBeNull();expect(r.heart.depth).toBeLessThan(0);
  });
  it('gives no outline for a frame blended from more than one shutter sample',()=>{
    const r=readScene(world({samples:2}).source);
    expect(r.quality.samples).toBe(2);expect(r.heart).toEqual({outline:null,centre:null,depth:null,envelope:null});expect(r.frame.beatScale).toBeNull();
  });
  const floorOf=(over:Partial<{enabled:boolean;visible:boolean;planeY:number;target:number[];drawn:string[]}>={})=>
    ()=>({describe:()=>({enabled:true,visible:true,planeY:-30,target:[384,192],drawn:['Tissue'],...over})});
  it('reports the floor pass of the last drawn frame: its target, what it drew, and the plane\'s depth along the ray through the heart\'s lowest drawn point',()=>{
    const w=world(),r=readScene({...w.source,floor:floorOf()});
    // Eye (0,5,400), level. Lowest drawn vertex on screen: the near bottom corner (±15,-22.5,10), 27.5 under the eye and 390 away.
    // The plane is 35 under the eye, so the ray meets it at 390*35/27.5.
    expect(r.floor).toEqual({enabled:true,planeDepthAtHeart:expect.closeTo(390*35/27.5,9),targetSize:[384,192],drawn:['Tissue']});
    // Heart and floor are compared on that one ray: the corner itself is 390 away, nearer than the centre (400).
    expect(r.depthOrder).toEqual({room:null,floor:r.floor.planeDepthAtHeart,heart:expect.closeTo(390,9)});expect(r.heart.depth).toBeCloseTo(400,9);
    expect(r.depthOrder.floor!).toBeGreaterThan(r.depthOrder.heart!);
    // The point follows the drawn frame: at rest the corner is lower (y -25), so the ray is steeper and meets the plane sooner.
    expect(readScene({...world({frame:44}).source,floor:floorOf()}).floor.planeDepthAtHeart).toBeCloseTo(390*35/30,9);
    const above=readScene({...world({elevation:.3}).source,floor:floorOf()});
    expect(above.depthOrder.floor!).toBeGreaterThan(above.depthOrder.heart!);
  });
  it('does not pretend the heart stands above its floor when it does not',()=>{
    // A plane that cuts through the heart: the ray to the lowest drawn point meets it in front of the heart.
    const cut=readScene({...world().source,floor:floorOf({planeY:-10})});
    expect(cut.floor.planeDepthAtHeart).toBeCloseTo(390*15/27.5,9);expect(cut.depthOrder.floor!).toBeLessThan(cut.depthOrder.heart!);
    // A plane above the eye: a ray that runs down never meets it in front of the camera.
    const over=readScene({...world().source,floor:floorOf({planeY:50})});
    expect(over.floor).toEqual({enabled:true,planeDepthAtHeart:null,targetSize:[384,192],drawn:['Tissue']});expect(over.depthOrder.floor).toBeNull();
    // A camera under the floor sees the plane between itself and the heart.
    const below=readScene({...world({elevation:-.3}).source,floor:floorOf()});
    expect(below.depthOrder.floor!).toBeGreaterThan(0);expect(below.depthOrder.floor!).toBeLessThan(below.depthOrder.heart!);
  });
  it('finds where a ray from the camera meets a level plane, or says it does not',()=>{
    const {camera}=world();
    expect(planeDepthAlongRay(camera,new Vector3(0,-5,300),-45)).toBeCloseTo(500,9);
    expect(planeDepthAlongRay(camera,new Vector3(30,-5,300),-45)).toBeCloseTo(500,9);
    expect(planeDepthAlongRay(camera,new Vector3(0,5,300),-45)).toBeNull();expect(planeDepthAlongRay(camera,new Vector3(0,15,300),-45)).toBeNull();
    expect(planeDepthAlongRay(camera,new Vector3(0,-5,300),NaN)).toBeNull();
  });
  it('lists every object the pass drew, as the pass gives them, and copies the list',()=>{
    const drawn=['Tissue','Mesh#41','Label that must not be here'],r=readScene({...world().source,floor:floorOf({drawn})});
    expect(r.floor.drawn).toEqual(drawn);r.floor.drawn.push('x');expect(drawn).toHaveLength(3);
  });
  it('reports a floor that did not run for this frame as off, with no depth, no size and nothing drawn',()=>{
    const off={enabled:false,planeDepthAtHeart:null,targetSize:null,drawn:[]};
    expect(readScene({...world().source,floor:()=>undefined}).floor).toEqual(off);
    expect(readScene({...world().source,floor:floorOf({enabled:false,visible:false})}).floor).toEqual(off);
    // Enabled for the route, but its pass was skipped for this frame (its plane was not drawn).
    const skipped=readScene({...world().source,floor:floorOf({visible:false,drawn:[]})});
    expect(skipped.floor).toEqual(off);expect(skipped.depthOrder).toEqual({room:null,floor:null,heart:expect.closeTo(390,9)});
    const noHeart=readScene({...world().source,heart:()=>undefined,floor:floorOf()});
    expect(noHeart.floor).toEqual({enabled:true,planeDepthAtHeart:null,targetSize:[384,192],drawn:['Tissue']});
    expect(noHeart.depthOrder).toEqual({room:null,floor:null,heart:null});
  });
  it('measures depth along the view axis, not as distance',()=>{
    const {camera}=world();
    expect(viewDepth(new Vector3(300,5,0),camera)).toBeCloseTo(400,9);
    const m=measureHeart([],(p,_s,out)=>out.copy(p),0,camera);expect(m).toEqual({ndc:null,centre:null,depth:null,lowest:null,scale:null,vertices:0});
  });
});

describe('the parts the readout shares with the drawn-frame event',()=>{
  it('gives the time of a whole frame as index * 1000 / fps',()=>{
    expect(readScene(world({frame:45}).source).frame.timeMs).toBe(1500);expect(readScene(world({frame:0}).source).frame.timeMs).toBe(0);
    expect(readScene({...world({frame:7}).source,fps:24}).frame.timeMs).toBeCloseTo(7000/24,12);
    expect(readScene({...world().source,core:{}}).frame.timeMs).toBeNull();expect(readScene({...world().source,fps:0}).frame.timeMs).toBeNull();
  });
  it('puts the envelope it is given in viewport px, and works none out itself',()=>{
    const {source}=world();
    expect(readScene(source).heart.envelope).toBeNull();
    const r=readScene({...source,envelope:()=>({minX:-.5,minY:-.25,maxX:.5,maxY:1})});
    // The canvas is 800 by 400 CSS px at (100, 50); y is up in the scene and down on the page.
    expect(r.heart.envelope).toEqual([300,50,700,300]);
    expect(readScene({...source,envelope:()=>null}).heart.envelope).toBeNull();
    const broken={...source,envelope:()=>({minX:-.5,minY:-.25,maxX:.5,maxY:1}),canvas:{width:0,height:0,getBoundingClientRect:()=>({left:Number.NaN,top:0,width:0,height:0})}};
    expect(readScene(broken).heart.envelope).toBeNull();
  });
  it('makes the event\'s payload from the same three parts',()=>{
    const source={...world({frame:45}).source,envelope:()=>({minX:-.5,minY:-.25,maxX:.5,maxY:1}),frozen:()=>true},r=readScene(source);
    expect(drawnDetail(source)).toEqual({version:1,frame:{index:45,frozen:true,timeMs:1500},pictureMs:null,envelope:r.heart.envelope,anchors:[]});
    // The picture's own time is handed in by what drew the picture; it is no part of the readout.
    expect(drawnDetail(source,1234.5).pictureMs).toBe(1234.5);expect(drawnDetail(source,Number.NaN).pictureMs).toBeNull();expect(JSON.stringify(r)).not.toContain('pictureMs');
    expect(frameFacts(source)).toEqual({index:r.frame.index,frozen:r.frame.frozen,timeMs:r.frame.timeMs});
    expect(envelopeFact(source)).toEqual(r.heart.envelope);expect(anchorFacts(source)).toEqual(r.anchors);
  });
  it('reads no vertex to make the payload',()=>{
    const {source,tissue}=world(),spy=vi.spyOn(tissue.geometry,'getAttribute');
    drawnDetail({...source,envelope:()=>({minX:-.5,minY:-.25,maxX:.5,maxY:1})});
    expect(spy).not.toHaveBeenCalled();
  });
});
