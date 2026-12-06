import {describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,PerspectiveCamera,Vector3} from 'three';
import {READOUT_ARGUMENT_KEYS,anchorFacts,cameraAngles,drawnDetail,drawnHeartMeshes,envelopeFact,frameFacts,levelSquareBox,measureHeart,planeDepthAlongRay,pxPerMm,readScene,readoutOptions,viewDepth,type ReadoutSources} from './scene-readout';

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
  const source:ReadoutSources={asked:()=>({screen:dataset.screen,section:dataset.section,heartState:dataset.heartState,caseId:dataset.case}),renderedState:'study',canvas:{width:1600,height:800,getBoundingClientRect:()=>({left:100,top:50,width:800,height:400})},
    core:{camera,lastFrame:frame,info:()=>({samples,visitorTier:'balanced'}),setView:()=>({center:centre.toArray()})},
    heart:()=>({organ,pointAtTime,describe:()=>({restBpm:72})}),floor:()=>undefined,
    quality:()=>({pixelRatio:2,log,minFps:30,stepBelowFps:29.126}),frozen:()=>false,fps:30};
  return {source,camera,organ,tissue,centre,log,dataset,pointAtTime};
}
const near=(a:readonly number[]|null,b:readonly number[],digits=6)=>{expect(a).not.toBeNull();a!.forEach((v,i)=>expect(v).toBeCloseTo(b[i],digits));};

describe('the read-only scene readout, version 2: the keys it has had since version 1',()=>{
  it('has exactly the contract\'s keys, as a fresh plain object each time',()=>{
    const {source}=world(),a=readScene(source),b=readScene(source);
    expect(Object.keys(a)).toEqual(['version','frame','canvas','quality','heart','camera','floor','depthOrder','light','anchors','route','scene','tissue','grab']);
    expect(a.version).toBe(2);expect(a).toEqual(b);expect(a).not.toBe(b);expect(a.quality.log).not.toBe(b.quality.log);
    expect(Object.keys(a.frame)).toEqual(['index','beatPhase','beatScale','frozen','timeMs','settled','atRest']);
    expect(Object.keys(a.canvas)).toEqual(['backing','cssBox','pixelRatio']);
    expect(Object.keys(a.quality)).toEqual(['tier','samples','fallbackStep','log','minFps','stepBelowFps','callbacksLeftOut','held']);
    expect(Object.keys(a.heart)).toEqual(['outline','centre','depth','envelope','depthNear','depthFar','sizeMm']);expect(a.anchors).toEqual([]);
    expect(Object.keys(a.camera)).toEqual(['fovDeg','azimuth','elevation','focusDepth','depthOfField']);
    expect(Object.keys(a.route)).toEqual(['screen','section','heartState','renderedState']);
    expect(Object.keys(a.floor)).toEqual(['enabled','planeDepthAtHeart','targetSize','drawn','screenBox']);expect(Object.keys(a.scene)).toEqual(['pxPerMmAtHeart','drawn']);expect(Object.keys(a.tissue)).toEqual(['layers','reason']);expect(Object.keys(a.depthOrder)).toEqual(['room','floor','heart']);
    expect(JSON.parse(JSON.stringify(a))).toEqual(a);
  });
  it('reports the canvas, the route and the fallback log as they are',()=>{
    const {source,log}=world(),r=readScene(source);
    expect(r.canvas).toEqual({backing:[1600,800],cssBox:[100,50,800,400],pixelRatio:2});
    expect(r.route).toEqual({screen:'FI-4',section:'',heartState:'H-rest',renderedState:'study'});
    expect(r.quality).toEqual({tier:'balanced',samples:1,fallbackStep:1,log:[{step:1,kind:'pixel-ratio',from:1.5,to:1,atFrame:12}],minFps:30,stepBelowFps:29.126,callbacksLeftOut:0,held:false});
    r.quality.log[0].to=99;r.quality.log.push(r.quality.log[0]);expect(log).toEqual([{step:1,kind:'pixel-ratio',from:1.5,to:1,atFrame:12}]);
  });
  // Lead, 8:06 AM MT, 5 December 2026: "The readout: YES to ONE new key under quality, `held`, true where the address named the
  // level, false otherwise."
  it('quality.held is true only where the scene says the address named the level; a scene that says nothing of it reads false',()=>{
    const {source}=world();
    expect(readScene(source).quality.held).toBe(false);
    expect(readScene({...source,quality:()=>({...source.quality(),held:true})}).quality.held).toBe(true);
    expect(readScene({...source,quality:()=>({...source.quality(),held:false})}).quality.held).toBe(false);
    expect(readScene({...source,quality:()=>({...source.quality(),held:'yes' as unknown as boolean})}).quality.held).toBe(false);
  });
  // Lead, 8:36 AM MT, 5 December 2026: "Top level `grab`, last key, as you propose: null until a hand has taken hold, then the pair
  // `grabRadius` returned for that grab, unaltered. ONE ADDITION: a count beside the pair (which grab of this page it was, counted
  // from 1)".
  // Lead, 1:44 PM and 2:38 PM MT, 5 December 2026: "two new `grab` keys allowed"; "`fromDeg` and `straight` stand".
  it('grab is null until the scene says a hand has taken hold, then the radius that served, its word, which grab it was, how far round the hand took hold and whether its turn is straight, unaltered',()=>{
    const {source}=world();
    expect(readScene(source).grab).toBe(null);expect(readScene({...source,grab:()=>null}).grab).toBe(null);
    for(const by of ['tissue','envelope','envelope-kept','outline','canvas'] as const)for(const straight of [false,true]){
      const said={px:116.21484375,by,count:3,fromDeg:-21.625,straight},read=readScene({...source,grab:()=>said}).grab;
      expect(read).toEqual({radiusPx:116.21484375,by,count:3,fromDeg:-21.625,straight,pointPx:null});expect(Object.keys(read!)).toEqual(['radiusPx','by','count','fromDeg','straight','pointPx']);
    }
    // The readout hands out its own copy: a reader that writes into it changes nothing in the scene.
    const kept={px:40,by:'outline' as const,count:1,fromDeg:0,straight:false},first=readScene({...source,grab:()=>kept}).grab!;first.radiusPx=1;first.straight=true;
    expect(kept).toEqual({px:40,by:'outline',count:1,fromDeg:0,straight:false});
    // What is no grab reads as no grab: no radius that is no length, no word but the five, no count but a whole number from 1, no
    // angle that is no number, no word for straight but true or false.
    const good={px:40,by:'tissue',count:1,fromDeg:12,straight:false};
    expect(readScene({...source,grab:()=>good as never}).grab).not.toBe(null);
    const bad=[{px:0},{px:-4},{px:Number.NaN},{px:Infinity},{by:'hand'},{by:'envelope kept'},{by:'kept'},{count:0},{count:1.5},{count:undefined},{px:undefined},
      {fromDeg:Number.NaN},{fromDeg:Infinity},{fromDeg:undefined},{fromDeg:'12'},{straight:undefined},{straight:0},{straight:'false'}];
    for(const wrong of bad)expect(readScene({...source,grab:()=>({...good,...wrong}) as never}).grab).toBe(null);
  });
  // Lead, 9:08 PM MT, 5 December 2026: "NAME: `grab.pointPx`, [x, y] or null. Its frame is the one heart.outline and
  // anchors[].screen use"; "The key is the point as it stood when the hand took hold, put through the live camera's own matrices and
  // the canvas's box"; "Null where no tissue was met (`by` is not `tissue`)"; "it is not the drawn tissue while the heart beats".
  describe('grab.pointPx, the point the hand met',()=>{
    /** A point of the room, mm: where the scene says the met tissue stood as the hand took hold. */
    const AT=[12,-7,10];
    const said=(more:Record<string,unknown>={})=>({px:40,by:'tissue' as const,count:1,fromDeg:0,straight:false,at:AT,...more});
    const point=(source:ReadoutSources,more?:Record<string,unknown>)=>readScene({...source,grab:()=>said(more) as never}).grab!.pointPx;
    /** Where `AT` is drawn for an eye `azimuth` round the heart's centre (0, 5, 0), level with it and 400 mm off, 30 degree field,
     * canvas 800 x 400 with its corner at (`left`, `top`): by hand, with none of the readout's code and no matrix. */
    const byHand=(azimuth=0,left=100,top=50)=>{
      const half=Math.tan(15*Math.PI/180),x=AT[0],y=AT[1]-5,z=AT[2],depth=400-(x*Math.sin(azimuth)+z*Math.cos(azimuth)),across=x*Math.cos(azimuth)-z*Math.sin(azimuth);
      return [left+400+across/(depth*half*2)*400,top+200-y/(depth*half)*200];
    };
    it('is where that point is drawn by the camera as it stands, in viewport px; a pair of the readout\'s own',()=>{
      const {source}=world(),given=said(),a=readScene({...source,grab:()=>given}).grab!,b=readScene({...source,grab:()=>given}).grab!;
      expect(Object.keys(a)).toEqual(['radiusPx','by','count','fromDeg','straight','pointPx']);
      near(a.pointPx,byHand());expect(a.pointPx).toHaveLength(2);expect(a).toEqual(b);expect(a.pointPx).not.toBe(b.pointPx);
      // A reader that writes into it changes nothing in the scene, nor in the next read.
      a.pointPx![0]=1;expect(given.at).toEqual([12,-7,10]);expect(given.at).toBe(AT);near(readScene({...source,grab:()=>given}).grab!.pointPx,byHand());
      // It is three's own projection of the point too, taken here and not by the readout.
      const ndc=new Vector3(...AT).project(world().camera);near(b.pointPx,[100+(ndc.x+1)/2*800,50+(1-ndc.y)/2*400]);
    });
    it('follows the camera: the same point, an eye that has gone round',()=>{
      for(const azimuth of [.3,-.7,1.2]){
        const turned=world({azimuth});near(point(turned.source),byHand(azimuth));expect(point(turned.source)![0]).not.toBeCloseTo(byHand()[0],3);
      }
      // One scene, its camera moved between two reads: the second read is the moved camera's. Nothing is kept from the first.
      const {source,camera,centre}=world();near(point(source),byHand());
      camera.position.set(400*Math.sin(.5),0,400*Math.cos(.5)).add(centre);camera.lookAt(centre);camera.updateMatrixWorld(true);
      near(point(source),byHand(.5));
      // An eye above the heart as well: three's own projection.
      const high=world({azimuth:.4,elevation:.3}),ndc=new Vector3(...AT).project(high.camera);near(point(high.source),[100+(ndc.x+1)/2*800,50+(1-ndc.y)/2*400]);
    });
    it('is null where the radius was not the met tissue\'s, where the scene gave no point, and where the point is no point',()=>{
      const {source}=world();
      for(const by of ['envelope','envelope-kept','outline','canvas'])expect(point(source,{by}),by).toBe(null);
      const none=[{at:undefined},{at:null},{at:[12,-7]},{at:[12,-7,10,1]},{at:[12,Number.NaN,10]},{at:[12,-7,Infinity]},{at:['12',-7,10]},{at:'12,-7,10'},{at:{0:12,1:-7,2:10}}];
      for(const wrong of none){
        // The grab stands: only the point is not known.
        const read=readScene({...source,grab:()=>said(wrong) as never}).grab;
        expect(read,JSON.stringify(wrong)).toEqual({radiusPx:40,by:'tissue',count:1,fromDeg:0,straight:false,pointPx:null});
      }
    });
    it('is null behind the eye, with no camera and with no canvas box',()=>{
      const {source}=world();
      // The eye stands at z = 400: a point at z = 500 is behind it.
      expect(point(source,{at:[12,-7,500]})).toBe(null);near(point(source,{at:[12,-7,399]}),[100+400+12/(Math.tan(15*Math.PI/180)*2)*400,50+200+12/Math.tan(15*Math.PI/180)*200],3);
      expect(point({...source,core:{}})).toBe(null);
      expect(point({...source,canvas:{width:0,height:0,getBoundingClientRect:()=>({left:Number.NaN,top:0,width:0,height:0})}})).toBe(null);
    });
    it('is not the drawn tissue while the heart beats: the beat moves heart.outline and leaves the point where it was',()=>{
      // Frame 45 is squeezed to 0.9 of its height, frame 46 is not (`world`).
      const squeezed=world({frame:45}),whole=world({frame:46});
      expect(readScene(squeezed.source).heart.outline![1]).not.toBeCloseTo(readScene(whole.source).heart.outline![1],3);
      near(point(squeezed.source),byHand());near(point(whole.source),byHand());
    });
    it('is in the viewport\'s frame, as heart.outline and anchors[].screen are: a page scrolled 300 px moves the three alike',()=>{
      const {source}=world(),site={id:'apex',restMm:[0,-50,20] as [number,number,number],normal:[0,0,1] as [number,number,number]};
      const on=(top:number)=>readScene({...source,sites:()=>[site],grab:()=>said(),
        canvas:{width:1600,height:800,getBoundingClientRect:()=>({left:100,top,width:800,height:400})}});
      const still=on(50),scrolled=on(50-300);
      near(still.grab!.pointPx,byHand());near(scrolled.grab!.pointPx,byHand(0,100,50-300));
      expect(still.anchors[0].screen).not.toBe(null);expect(still.heart.outline).not.toBe(null);
      near(scrolled.grab!.pointPx,[still.grab!.pointPx![0],still.grab!.pointPx![1]-300]);
      near(scrolled.anchors[0].screen,[still.anchors[0].screen![0],still.anchors[0].screen![1]-300]);
      near(scrolled.heart.outline,still.heart.outline!.map((v,i)=>i%2?v-300:v));
    });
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
    expect(noHeart.heart).toEqual({outline:null,centre:null,depth:null,envelope:null,depthNear:null,depthFar:null,sizeMm:null});expect(noHeart.frame).toMatchObject({index:45,beatPhase:null,beatScale:null});
    expect(noHeart.camera.fovDeg).toBe(30);
    const hidden=world();hidden.tissue.visible=false;
    expect(readScene(hidden.source).heart).toEqual({outline:null,centre:null,depth:null,envelope:null,depthNear:null,depthFar:null,sizeMm:null});
    const bare=readScene({...source,core:{},canvas:{width:Number.NaN,height:0,getBoundingClientRect:()=>({left:Number.NaN,top:0,width:0,height:0})},
      asked:undefined,renderedState:undefined,quality:()=>({pixelRatio:null,log:[],minFps:null,stepBelowFps:null}),frozen:()=>true});
    expect(bare).toEqual({version:2,frame:{index:null,beatPhase:null,beatScale:null,frozen:true,timeMs:null,settled:false,atRest:false},canvas:{backing:null,cssBox:null,pixelRatio:null},
      quality:{tier:null,samples:null,fallbackStep:0,log:[],minFps:null,stepBelowFps:null,callbacksLeftOut:0,held:false},heart:{outline:null,centre:null,depth:null,envelope:null,depthNear:null,depthFar:null,sizeMm:null},
      camera:{fovDeg:null,azimuth:null,elevation:null,focusDepth:null,depthOfField:null},floor:{enabled:false,planeDepthAtHeart:null,targetSize:null,drawn:[],screenBox:null},
      depthOrder:{room:null,floor:null,heart:null},light:null,anchors:[],
      route:{screen:null,section:null,heartState:null,renderedState:null},scene:{pxPerMmAtHeart:null,drawn:0},tissue:{layers:[],reason:null},grab:null});
    const behind=world();behind.camera.position.set(0,0,-5000);behind.camera.lookAt(0,0,-9000);behind.camera.updateMatrixWorld(true);
    const r=readScene(behind.source);expect(r.heart.outline).toBeNull();expect(r.heart.depth).toBeLessThan(0);
  });
  it('gives no outline for a frame blended from more than one shutter sample',()=>{
    const r=readScene(world({samples:2}).source);
    expect(r.quality.samples).toBe(2);expect(r.heart).toEqual({outline:null,centre:null,depth:null,envelope:null,depthNear:null,depthFar:null,sizeMm:null});expect(r.frame.beatScale).toBeNull();
  });
  const floorOf=(over:Partial<{enabled:boolean;visible:boolean;planeY:number;target:number[];drawn:string[]}>={})=>
    ()=>({describe:()=>({enabled:true,visible:true,planeY:-30,target:[384,192],drawn:['Tissue'],...over})});
  it('reports the floor pass of the last drawn frame: its target, what it drew, and the plane\'s depth along the ray through the heart\'s lowest drawn point',()=>{
    const w=world(),r=readScene({...w.source,floor:floorOf()});
    // Eye (0,5,400), level. Lowest drawn vertex on screen: the near bottom corner (±15,-22.5,10), 27.5 under the eye and 390 away.
    // The plane is 35 under the eye, so the ray meets it at 390*35/27.5.
    expect(r.floor).toEqual({enabled:true,planeDepthAtHeart:expect.closeTo(390*35/27.5,9),targetSize:[384,192],drawn:['Tissue'],screenBox:null});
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
    expect(over.floor).toEqual({enabled:true,planeDepthAtHeart:null,targetSize:[384,192],drawn:['Tissue'],screenBox:null});expect(over.depthOrder.floor).toBeNull();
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
    const off={enabled:false,planeDepthAtHeart:null,targetSize:null,drawn:[],screenBox:null};
    expect(readScene({...world().source,floor:()=>undefined}).floor).toEqual(off);
    expect(readScene({...world().source,floor:floorOf({enabled:false,visible:false})}).floor).toEqual(off);
    // Enabled for the route, but its pass was skipped for this frame (its plane was not drawn).
    const skipped=readScene({...world().source,floor:floorOf({visible:false,drawn:[]})});
    expect(skipped.floor).toEqual(off);expect(skipped.depthOrder).toEqual({room:null,floor:null,heart:expect.closeTo(390,9)});
    const noHeart=readScene({...world().source,heart:()=>undefined,floor:floorOf()});
    expect(noHeart.floor).toEqual({enabled:true,planeDepthAtHeart:null,targetSize:[384,192],drawn:['Tissue'],screenBox:null});
    expect(noHeart.depthOrder).toEqual({room:null,floor:null,heart:null});
  });
  it('measures depth along the view axis, not as distance',()=>{
    const {camera}=world();
    expect(viewDepth(new Vector3(300,5,0),camera)).toBeCloseTo(400,9);
    const m=measureHeart([],(p,_s,out)=>out.copy(p),0,camera);expect(m).toEqual({ndc:null,centre:null,depth:null,lowest:null,scale:null,vertices:0,near:null,far:null,sizeMm:null});
  });
});

describe('the read-only scene readout, version 2: what it adds',()=>{
  const T15=Math.tan(Math.PI/12);
  it('heart.depthNear and depthFar are the nearest and farthest drawn vertex along the view axis; heart.sizeMm is the box of the heart at rest in its own axes',()=>{
    // The box is 60 x 100 x 40 in its own mm, drawn at half size about the room's origin; the eye is 400 in front of it, level.
    const r=readScene(world().source);
    expect(r.heart.depthNear).toBeCloseTo(390,9);expect(r.heart.depthFar).toBeCloseTo(410,9);expect(r.heart.depth).toBeCloseTo(400,9);
    expect(r.heart.sizeMm).toEqual([60,100,40]);
    // The size is the heart's at rest: the same at a frame the beat squeezes and at one it does not. The depths follow the picture.
    expect(readScene(world({frame:44}).source).heart.sizeMm).toEqual([60,100,40]);
    const round=readScene(world({azimuth:Math.PI/2}).source);
    expect(round.heart.depthNear).toBeCloseTo(385,9);expect(round.heart.depthFar).toBeCloseTo(415,9);expect(round.heart.sizeMm).toEqual([60,100,40]);
    // Null where heart.depth is null.
    const blended=readScene(world({samples:2}).source);
    expect([blended.heart.depth,blended.heart.depthNear,blended.heart.depthFar,blended.heart.sizeMm,blended.scene.pxPerMmAtHeart]).toEqual([null,null,null,null,null]);
  });
  it('scene.pxPerMmAtHeart is CSS px to one mm across the view at heart.depth',()=>{
    // A lens 30 degrees high shows 2 * tan(15 deg) * 400 mm at 400 mm, on a canvas 400 CSS px high.
    expect(readScene(world().source).scene.pxPerMmAtHeart).toBeCloseTo(400/(2*T15*400),9);
    expect(readScene(world({distance:800}).source).scene.pxPerMmAtHeart).toBeCloseTo(400/(2*T15*800),9);
    const {camera}=world();expect(pxPerMm(camera,0,400)).toBeNull();expect(pxPerMm(camera,-5,400)).toBeNull();expect(pxPerMm(camera,400,Number.NaN)).toBeNull();
    expect(readScene({...world().source,canvas:{width:0,height:0,getBoundingClientRect:()=>({left:Number.NaN,top:0,width:0,height:0})}}).scene.pxPerMmAtHeart).toBeNull();
  });
  it('camera.depthOfField is null: the scene has no pass that blurs by depth',()=>{
    expect(readScene(world().source).camera.depthOfField).toBeNull();expect(readScene({...world().source,core:{}}).camera.depthOfField).toBeNull();
  });
  const plane=(over:Record<string,unknown>={})=>()=>({describe:()=>({enabled:true,visible:true,planeY:-30,target:[384,192],drawn:['Tissue'],planeCenter:[0,-30,0],widthMm:100,...over})});
  it('floor.screenBox is the floor\'s square as the eye sees it, in CSS px of the page',()=>{
    // A square 100 mm wide, 35 under the eye: its near side is 350 away, its far side 450. The canvas is 800 x 400 at (100, 50).
    const r=readScene({...world().source,floor:plane()});
    const x=(mm:number,depth:number)=>100+(mm/(2*T15*depth)+1)/2*800,y=(depth:number)=>50+(1+35/(T15*depth))/2*400;
    near(r.floor.screenBox,[x(-50,350),y(450),x(50,350),y(350)]);
  });
  it('floor.screenBox is cut to the canvas, and null where none of the square is in the view or the pass did not draw',()=>{
    // 3000 mm wide: it runs out of the view to the left, the right and under the eye; its far side is 1900 away.
    const wide=readScene({...world().source,floor:plane({widthMm:3000})});
    near(wide.floor.screenBox,[100,50+(1+35/(T15*1900))/2*400,900,450]);
    // Behind the eye and in front of it at once: only what is in front is counted.
    expect(wide.floor.screenBox!.every(Number.isFinite)).toBe(true);
    expect(readScene({...world().source,floor:plane({planeCenter:[0,500,0],planeY:500})}).floor.screenBox).toBeNull();
    expect(readScene({...world().source,floor:plane({visible:false})}).floor.screenBox).toBeNull();
    // A pass that does not say where its square is: null, not a guess.
    expect(readScene({...world().source,floor:plane({planeCenter:undefined})}).floor.screenBox).toBeNull();
    const {camera}=world();expect(levelSquareBox(camera,[0,-30,0],0,[100,50,800,400])).toBeNull();expect(levelSquareBox(camera,[0,Number.NaN,0],100,[100,50,800,400])).toBeNull();
  });
  it('frame.settled, frame.atRest, scene.drawn and tissue are the scene\'s own words, passed on; with no scene to say them they are false, 0 and empty',()=>{
    const {source}=world(),bare=readScene(source);
    expect([bare.frame.settled,bare.frame.atRest,bare.scene.drawn,bare.tissue]).toEqual([false,false,0,{layers:[],reason:null}]);
    const r=readScene({...source,settled:()=>true,atRest:()=>true,drawn:()=>41,tissue:()=>({layers:'scar channels',reason:null})});
    expect([r.frame.settled,r.frame.atRest,r.scene.drawn,r.tissue]).toEqual([true,true,41,{layers:['scar','channels'],reason:null}]);
    expect(readScene({...source,tissue:()=>({layers:'',reason:'no-wall'})}).tissue).toEqual({layers:[],reason:'no-wall'});
    // settled and atRest are booleans whatever the source says; drawn is a whole number.
    expect(readScene({...source,drawn:()=>2.5}).scene.drawn).toBe(0);expect(readScene({...source,drawn:()=>-1}).scene.drawn).toBe(0);
  });
  it('light is the pointer\'s light as it is applied, without its panel\'s box; null on a page that has none',()=>{
    expect(readScene(world().source).light).toBeNull();expect(readScene({...world().source,light:()=>null}).light).toBeNull();
    const applied={active:true,screen:[412,300] as [number,number],onTissue:false,nearestPanel:'reading',nearestPanelBox:[1,2,3,4],othersDim:.35};
    const r=readScene({...world().source,light:()=>applied});
    expect(r.light).toEqual({active:true,screen:[412,300],onTissue:false,nearestPanel:'reading',othersDim:.35,ring:null});expect(r.light!.screen).not.toBe(applied.screen);
    // light.ring (lead, 8:54 AM MT, 5 December 2026: "One key: `light.ring`, null when not drawn in the last picture, else
    // `{at:[x,y], on:'tissue'|'canvas'}`"): a copy of what the scene says, and nothing beside it.
    const ring={at:[410.5,298.25] as [number,number],on:'tissue' as const,more:1},ringed=readScene({...world().source,light:()=>({...applied,ring})}).light!;
    expect(ringed.ring).toEqual({at:[410.5,298.25],on:'tissue'});expect(ringed.ring!.at).not.toBe(ring.at);
    expect(Object.keys(ringed)).toEqual(['active','screen','onTissue','nearestPanel','othersDim','ring']);
    expect(readScene({...world().source,light:()=>({...applied,ring:null})}).light!.ring).toBeNull();
  });
  it('route is what the scene was asked and the scene\'s own word for what it draws: never the element',()=>{
    const {source}=world();
    expect(readScene({...source,asked:()=>({screen:'a',section:'b',heartState:'c',caseId:'d'}),renderedState:'e'}).route).toEqual({screen:'a',section:'b',heartState:'c',renderedState:'e'});
    expect('host' in source).toBe(false);
  });
  it('the read\'s argument is a closed list of keys: a key that is not on it throws',()=>{
    expect([...READOUT_ARGUMENT_KEYS]).toEqual(['visible']);
    expect(readoutOptions(undefined)).toEqual({visible:false});expect(readoutOptions(null)).toEqual({visible:false});expect(readoutOptions({})).toEqual({visible:false});
    expect(readoutOptions({visible:true})).toEqual({visible:true});expect(readoutOptions({visible:false})).toEqual({visible:false});expect(readoutOptions({visible:1})).toEqual({visible:false});
    expect(()=>readoutOptions({visible:true,nearestPanelBox:true})).toThrow(/"nearestPanelBox" is not a key/);
    expect(()=>readoutOptions({Visible:true})).toThrow(TypeError);
    for(const wrong of [true,7,'visible',[],['visible']])expect(()=>readoutOptions(wrong),String(wrong)).toThrow(TypeError);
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
    expect(drawnDetail(source)).toEqual({version:1,frame:{index:45,frozen:true,timeMs:1500},pictureMs:null,envelope:r.heart.envelope,anchors:[],atHome:false});
    // The picture's own time is handed in by what drew the picture; it is no part of the readout.
    expect(drawnDetail(source,1234.5).pictureMs).toBe(1234.5);expect(drawnDetail(source,Number.NaN).pictureMs).toBeNull();expect(JSON.stringify(r)).not.toContain('pictureMs');
    expect(frameFacts(source)).toEqual({index:r.frame.index,frozen:r.frame.frozen,timeMs:r.frame.timeMs});
    expect(envelopeFact(source)).toEqual(r.heart.envelope);expect(anchorFacts(source).map(a=>({...a,visible:null}))).toEqual(r.anchors);
  });
  /** THE VERSION'S RULE (lead, 4:09 AM MT, 5 December 2026): "the version rises when a key is taken away, renamed, or changes its
   * type, its meaning or its moment; a key added that changes no other key leaves it." And: "Add a test that pins the list of
   * version 1's keys, so the next removal or rename fails until the number rises."
   * The list below is version 1's, with each key's kind. It is never shortened and never changed: a key taken away, renamed or of
   * another kind fails here while the event says 1. An event that says another number has no list here and fails until its own is
   * written beside this one. A key that is added is not on the list and fails nothing. */
  const KEYS_OF:Record<number,Record<string,string>>={1:{
    version:'number',frame:'object','frame.index':'number|null','frame.frozen':'boolean','frame.timeMs':'number|null',
    pictureMs:'number|null',envelope:'array|null',anchors:'array',
    'anchors[].id':'string','anchors[].screen':'array|null','anchors[].depth':'number|null','anchors[].facing':'boolean','anchors[].rest':'array|null','anchors[].travel':'number|null'}};
  const kind=(value:unknown)=>value===null?'null':Array.isArray(value)?'array':typeof value;
  const holds=(detail:object)=>{
    const list=KEYS_OF[(detail as {version:number}).version];expect(list,'the list of keys of this version of the drawn event').toBeDefined();
    const at=(path:string)=>{const [head,key]=path.split('.');
      const under=head==='anchors[]'?(detail as {anchors:Record<string,unknown>[]}).anchors:key?[(detail as Record<string,Record<string,unknown>>)[head]]:[detail as Record<string,unknown>];
      return under.map(part=>({has:Object.hasOwn(part,key??head),kind:kind(part[key??head])}));};
    for(const [path,kinds] of Object.entries(list))for(const found of at(path)){expect(found.has,path).toBe(true);expect(kinds.split('|'),path).toContain(found.kind);}
  };
  it('version 1 of the event keeps every one of its keys, each of its own kind',()=>{
    const site={id:'a',restMm:[10,0,25] as [number,number,number],normal:[0,0,1] as [number,number,number]};
    const bare=world({frame:45}).source,full={...bare,envelope:()=>({minX:-.5,minY:-.25,maxX:.5,maxY:1}),frozen:()=>true,sites:()=>[site],atHome:()=>true};
    for(const source of [bare,full]){const detail=drawnDetail(source,12.5);expect(detail.version).toBe(1);holds(detail);}
    expect(drawnDetail(full).anchors).toHaveLength(1);
    // The check itself: a key taken away, renamed or of another kind is caught; one added is not; another number has no list.
    const good=drawnDetail(full,12.5),fails=(detail:object)=>expect(()=>holds(detail)).toThrow();
    const {pictureMs,...without}=good;fails(without);void pictureMs;
    fails({...without,pictureTime:12.5});fails({...good,pictureMs:'12.5'});fails({...good,frame:{index:45,frozen:true}});
    fails({...good,anchors:good.anchors.map(({id,...rest})=>({name:id,...rest}))});fails({...good,version:2});
    holds({...good,somethingNew:1});
  });
  it('atHome is the scene\'s own word, true or false and never left out; it is no part of the readout',()=>{
    const {source}=world({frame:45});
    expect(drawnDetail(source).atHome).toBe(false);expect(drawnDetail({...source,atHome:()=>true}).atHome).toBe(true);expect(drawnDetail({...source,atHome:()=>false}).atHome).toBe(false);
    expect(Object.keys(drawnDetail(source))).toEqual(['version','frame','pictureMs','envelope','anchors','atHome']);
    expect(JSON.stringify(readScene({...source,atHome:()=>true}))).not.toContain('atHome');
  });
  it('reads no vertex to make the payload',()=>{
    const {source,tissue}=world(),spy=vi.spyOn(tissue.geometry,'getAttribute');
    drawnDetail({...source,envelope:()=>({minX:-.5,minY:-.25,maxX:.5,maxY:1})});
    expect(spy).not.toHaveBeenCalled();
  });
});
