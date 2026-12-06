import {describe,expect,it} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,PerspectiveCamera,Vector3} from 'three';
import {NORMAL_STEP_MM,SEEN_SLACK_MM,caseSites,sitesSeen,type AnchorSite} from './anchor-sites';
import {anchorFacts,drawnDetail,readScene,type ReadoutSources} from './scene-readout';

/** The anchor reader (lead, 10:55 PM MT, 4 December 2026). Every site here is made up, in this test's own config: the product's
 * config is not read and not touched. The heart is a box of 60 x 100 x 40 mm drawn at half size, so every number can be worked out by
 * hand: the eye is 400 mm in front of a point 5 mm up, the lens is 30 degrees high and twice as wide, the canvas is 800 x 400 CSS px
 * with its corner at 100, 50. */
const cases={
  list:[{slug:'c-1',data:'made'},{slug:'c-2',data:'bare'},{slug:'c-3',data:'card-only'},{slug:'c-4',data:'broken'},{slug:'c-5'}],
  made:{sites:{about:'made up',space:'heart-local millimetres at rest',list:[
    {id:'front',value:'cases.made.a',chart:[1,2],holdsWithinMm:5,face:7,bary:[.2,.3,.5],restMm:[30,50,20],normal:[0,0,1]},
    {id:'back',restMm:[-30,-50,-20],normal:[0,0,-1]},
    {id:'side',restMm:[30,0,0],normal:[2,0,0]}]}},
  bare:{patient:{}},
  broken:{sites:{list:[{id:'',restMm:[1,2,3],normal:[0,0,1]},{id:'no-point',normal:[0,0,1]},{id:'two',restMm:[1,2],normal:[0,0,1]},{id:'nan',restMm:[1,NaN,3],normal:[0,0,1]},
    {id:'text',restMm:['1','2','3'],normal:[0,0,1]},{id:'flat',restMm:[1,2,3],normal:[0,0,0]},{id:'no-normal',restMm:[1,2,3]},null,7,{id:'good',restMm:[1,2,3],normal:[0,1,0]},{id:'good',restMm:[4,5,6],normal:[0,1,0]}]}}};
const HALF=Math.tan(15*Math.PI/180);
function world({azimuth=0,frame=45,squeeze=.9,slug='c-1',deform=null as null|((p:Vector3,seconds:number,out:Vector3)=>Vector3)}={}){
  const camera=new PerspectiveCamera(30,2,10,3000),centre=new Vector3(0,5,0);
  camera.position.set(400*Math.sin(azimuth),0,400*Math.cos(azimuth)).add(centre);camera.lookAt(centre);camera.updateMatrixWorld(true);
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(60,100,40),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.scale.setScalar(.5);organ.updateMatrixWorld(true);
  // Squeezes along the long axis at odd frames' times only, so a wrong time is visible.
  const pointAtTime=deform??((p:Vector3,seconds:number,out:Vector3)=>out.set(p.x,p.y*(Math.round(seconds*30)%2?squeeze:1),p.z));
  const dataset:Record<string,string|undefined>={screen:'FI-4',section:'',case:slug};
  const source:ReadoutSources={asked:()=>({screen:dataset.screen,section:dataset.section,heartState:undefined,caseId:dataset.case}),canvas:{width:1600,height:800,getBoundingClientRect:()=>({left:100,top:50,width:800,height:400})},
    core:{camera,lastFrame:frame,info:()=>({samples:1,visitorTier:'balanced'}),setView:()=>({center:centre.toArray()})},
    heart:()=>({organ,pointAtTime,describe:()=>({restBpm:72})}),floor:()=>undefined,
    quality:()=>({pixelRatio:2,log:[],minFps:30,stepBelowFps:29.126}),frozen:()=>false,fps:30};
  return {source,camera,organ,tissue,pointAtTime,dataset};
}
/** Where a point of the room is drawn, by hand, for the eye at azimuth 0: CSS px of the page. */
const drawn=(x:number,y:number,z:number):[number,number]=>{const depth=400-z;return [100+(x/(HALF*2*depth)+1)/2*800,50+(1-(y-5)/(HALF*depth))/2*400];};
const near=(a:readonly number[]|null,b:readonly number[],digits=6)=>{expect(a).not.toBeNull();a!.forEach((v,i)=>expect(v).toBeCloseTo(b[i],digits));};

describe('the sites a case names in config',()=>{
  it('are found by the case on the heart\'s element: its slug in cases.list, that entry\'s data word, that block\'s sites.list',()=>{
    const sites=caseSites(cases,'c-1');
    expect(sites).toEqual([{id:'front',restMm:[30,50,20],normal:[0,0,1]},{id:'back',restMm:[-30,-50,-20],normal:[0,0,-1]},{id:'side',restMm:[30,0,0],normal:[2,0,0]}]);
    // Only id, restMm and normal are read: the survey's proof (value, chart, holdsWithinMm, face, bary) stays in config.
    expect(Object.keys(sites[0])).toEqual(['id','restMm','normal']);
  });
  it('are none for a case without sites, a case without data, a case not in the list, no case, and a config that is not one',()=>{
    for(const slug of ['c-2','c-3','c-5','c-9','',undefined])expect(caseSites(cases,slug),String(slug)).toEqual([]);
    for(const bad of [null,undefined,7,'x',{},{list:7},{list:[{slug:'c-1',data:'made'}]},{list:[{slug:'c-1',data:'made'}],made:{sites:{list:{}}}}])expect(caseSites(bad,'c-1')).toEqual([]);
  });
  it('a site that is not whole is left out, not guessed: no id, no point, no normal, a normal of no length, the same id twice',()=>{
    expect(caseSites(cases,'c-4')).toEqual([{id:'good',restMm:[1,2,3],normal:[0,1,0]}]);
  });
  it('are the same list for the same config and case, and never the config\'s own arrays',()=>{
    const a=caseSites(cases,'c-1');
    expect(caseSites(cases,'c-1')).toBe(a);expect(a[0].restMm).not.toBe(cases.made.sites.list[0].restMm);
  });
});

describe('what the scene says of each site',()=>{
  it('one entry for each site, in config\'s order, with exactly the type\'s keys',()=>{
    const {source}=world(),anchors=anchorFacts(source,cases);
    expect(anchors.map(a=>a.id)).toEqual(['front','back','side']);
    for(const a of anchors)expect(Object.keys(a)).toEqual(['id','scenePoint','screen','depth','facing','rest','travel','visibleThroughBeat','placesThroughBeat']);
    expect(anchors[0].scenePoint).toEqual([30,50,20]);expect(anchors[0].scenePoint).not.toBe(caseSites(cases,'c-1')[0].restMm);
  });
  it('screen is where the site is drawn at the picture\'s time; rest where it would be with the heart at rest; depth in mm in front of the eye',()=>{
    // Frame 45 is odd: the box is squeezed to nine tenths along its long axis. At half size the corner 30, 50, 20 is at 15, 22.5, 10.
    const {source}=world({frame:45}),[front,back]=anchorFacts(source,cases);
    near(front.screen,drawn(15,22.5,10));near(front.rest,drawn(15,25,10));expect(front.depth).toBeCloseTo(390,9);
    near(back.screen,drawn(-15,-22.5,-10));near(back.rest,drawn(-15,-25,-10));expect(back.depth).toBeCloseTo(410,9);
    // An even frame: at rest, so screen and rest are the same place.
    const even=anchorFacts(world({frame:44}).source,cases)[0];
    near(even.screen,drawn(15,25,10));near(even.rest,drawn(15,25,10));
    // Between two frames the time is the picture's own: frame 45 and a half is still the squeezed shape here (it rounds to 46: at rest).
    const {source:half}=world({frame:45});half.core.lastWithin=.6;
    near(anchorFacts(half,cases)[0].screen,drawn(15,25,10));
  });
  it('travel is the greatest distance in CSS px between screen and rest over the frames of one beat, in the present view',()=>{
    const {source}=world({frame:44}),[front,back,side]=anchorFacts(source,cases);
    const far=(a:[number,number],b:[number,number])=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    expect(front.travel).toBeCloseTo(far(drawn(15,22.5,10),drawn(15,25,10)),6);
    expect(back.travel).toBeCloseTo(far(drawn(-15,-22.5,-10),drawn(-15,-25,-10)),6);
    // A site on the long axis' middle does not move with this beat.
    expect(side.travel).toBe(0);
    // It is the view's, not the frame's: the same at a squeezed frame.
    expect(anchorFacts(world({frame:45}).source,cases)[0].travel).toBeCloseTo(front.travel!,9);
    // A heart that does not move: 0.
    expect(anchorFacts(world({squeeze:1}).source,cases).map(a=>a.travel)).toEqual([0,0,0]);
  });
  it('facing is the site\'s normal toward the eye: true in front, false behind, and it changes as the eye goes round',()=>{
    const facing=(azimuth:number)=>Object.fromEntries(anchorFacts(world({azimuth}).source,cases).map(a=>[a.id,a.facing]));
    expect(facing(0)).toEqual({front:true,back:false,side:false});
    expect(facing(Math.PI)).toEqual({front:false,back:true,side:false});
    expect(facing(Math.PI/2)).toEqual({front:false,back:false,side:true});
    expect(facing(-Math.PI/2)).toEqual({front:false,back:false,side:false});
    // Just this side of edge on, and just past it. The front site is 15 mm to the side and 10 mm forward of the middle.
    const edge=Math.acos(10/400);
    expect(facing(edge-.05).front).toBe(true);expect(facing(edge+.05).front).toBe(false);
  });
  it('the normal moves with the tissue: a beat that turns the wall away turns the site away',()=>{
    // At odd frames the beat turns everything a half turn about the long axis; at even frames it leaves it.
    const turn=(p:Vector3,seconds:number,out:Vector3)=>Math.round(seconds*30)%2?out.set(-p.x,p.y,-p.z):out.copy(p);
    expect(anchorFacts(world({frame:44,deform:turn}).source,cases).map(a=>a.facing)).toEqual([true,false,false]);
    expect(anchorFacts(world({frame:45,deform:turn}).source,cases).map(a=>a.facing)).toEqual([false,true,false]);
    // A beat that squeezes hard toward a point folds nothing over: facing as at rest. The step the normal is felt with is named.
    expect(NORMAL_STEP_MM).toBeGreaterThan(0);
    const pinch=(p:Vector3,_s:number,out:Vector3)=>out.copy(p).multiplyScalar(.2);
    expect(anchorFacts(world({deform:pinch}).source,cases).map(a=>a.facing)).toEqual([true,false,false]);
  });
  // THROUGH THE BEAT (lead, 10:56 and 11:05 AM MT, 5 December 2026): "true only if `facing` now and at every one of the 25 frames
  // for this picture's camera; nothing of tissue in front".
  describe('visibleThroughBeat',()=>{
    const said=(w:ReturnType<typeof world>)=>anchorFacts(w.source,cases).map(a=>[a.facing,a.visibleThroughBeat]);
    /** Turns everything a half turn about the long axis where `away` says so, and leaves it elsewhere. */
    const turning=(away:(frames:number)=>boolean)=>(p:Vector3,seconds:number,out:Vector3)=>away(seconds*30)?out.set(-p.x,p.y,-p.z):out.copy(p);
    it('is facing itself where the beat turns no wall away, wherever the eye stands',()=>{
      for(const azimuth of [0,Math.PI,Math.PI/2,-Math.PI/2,Math.acos(10/400)-.05,Math.acos(10/400)+.05])
        for(const [facing,through] of said(world({azimuth})))expect(through).toBe(facing);
      expect(said(world()).map(a=>a[1])).toEqual([true,false,false]);
    });
    it('is false for a site that faces the eye now and is turned away at one frame of the 25, whichever frame the picture is of',()=>{
      // Frame 7 of each beat of 25, and no other.
      const once=turning(frames=>Math.round(frames)%25===7);
      // A picture of a frame that faces: the front site faces, and not through the beat. The back site faces at frame 7 only.
      expect(said(world({frame:44,deform:once}))).toEqual([[true,false],[false,false],[false,false]]);
      expect(said(world({frame:30,deform:once}))).toEqual([[true,false],[false,false],[false,false]]);
      // A picture of frame 7 itself (32 = 25 + 7): the back site faces now, and not through the beat.
      expect(said(world({frame:32,deform:once}))).toEqual([[false,false],[true,false],[false,false]]);
    });
    it('is false for a site that does not face the eye now, though it faces at every frame of the beat',()=>{
      // Turned away between frames only: a picture at a time that is no frame's.
      const between=turning(frames=>Math.abs(frames-Math.round(frames))>.25);
      expect(said(world({frame:44,deform:between}))).toEqual([[true,true],[false,false],[false,false]]);
      expect(said(world({frame:44.5,deform:between}))).toEqual([[false,false],[true,false],[false,false]]);
    });
    it('is of this picture\'s eye: the same beat and the same frame from the other side say the other site',()=>{
      expect(said(world({azimuth:Math.PI})).map(a=>a[1])).toEqual([false,true,false]);
      expect(said(world({azimuth:Math.PI/2})).map(a=>a[1])).toEqual([false,false,true]);
    });
    it('does not need a place on the page: with no canvas box, and behind the eye, it is still told',()=>{
      const {source}=world();source.canvas.getBoundingClientRect=()=>({left:NaN,top:0,width:0,height:0});
      expect(anchorFacts(source,cases).map(a=>a.visibleThroughBeat)).toEqual([true,false,false]);
      const behind=world();behind.camera.position.set(0,5,-200);behind.camera.lookAt(0,5,-600);behind.camera.updateMatrixWorld(true);
      expect(anchorFacts(behind.source,cases).map(a=>[a.facing,a.visibleThroughBeat])).toEqual([[false,false],[true,true],[false,false]]);
    });
    it('leaves every other key as it was',()=>{
      const once=turning(frames=>Math.round(frames)%25===7);
      for(const w of [world(),world({frame:44,deform:once}),world({azimuth:1})]){
        const now=anchorFacts(w.source,cases);
        // travel and rest by hand are held by the tests above; here: the walk for the new key changes no number of the old ones.
        const again=anchorFacts(w.source,cases);expect(again).toEqual(now);
        for(const a of now)expect(a.visibleThroughBeat&&!a.facing).toBe(false);
      }
    });
  });
  it('behind the eye there is no place on the screen: screen, rest and travel are null, depth is under 0, facing is still told',()=>{
    const {source,camera}=world();camera.position.set(0,5,-200);camera.lookAt(0,5,-600);camera.updateMatrixWorld(true);
    const [front]=anchorFacts(source,cases);
    expect(front.screen).toBeNull();expect(front.rest).toBeNull();expect(front.travel).toBeNull();expect(front.depth!).toBeLessThan(0);expect(front.facing).toBe(false);
  });
  it('a scene with no heart, no camera or no frame invents nothing: the sites are listed with nothing known of them',()=>{
    const blank=(change:(s:ReadoutSources)=>void)=>{const {source}=world();change(source);return anchorFacts(source,cases);};
    for(const anchors of [blank(s=>{s.heart=()=>undefined;}),blank(s=>{s.core.camera=undefined;}),blank(s=>{s.core.lastFrame=undefined;})]){
      expect(anchors.map(a=>a.id)).toEqual(['front','back','side']);
      for(const a of anchors)expect({screen:a.screen,depth:a.depth,facing:a.facing,rest:a.rest,travel:a.travel,visibleThroughBeat:a.visibleThroughBeat}).toEqual({screen:null,depth:null,facing:false,rest:null,travel:null,visibleThroughBeat:false});
    }
    // A canvas of no size: the place on the page is not known; depth and facing are.
    const flat=blank(s=>{s.canvas.getBoundingClientRect=()=>({left:NaN,top:0,width:0,height:0});})[0];
    expect(flat.screen).toBeNull();expect(flat.rest).toBeNull();expect(flat.travel).toBeNull();expect(flat.depth).toBeCloseTo(390,9);expect(flat.facing).toBe(true);expect(flat.visibleThroughBeat).toBe(true);
  });
  it('a case with no sites, and the product\'s own config as it stands, give an empty list as before',()=>{
    expect(anchorFacts(world({slug:'c-2'}).source,cases)).toEqual([]);
    const none=world();delete none.dataset.case;expect(anchorFacts(none.source,cases)).toEqual([]);
    // No second argument: the product's config. A made-up case is not in it.
    expect(anchorFacts(world({slug:'c-1'}).source)).toEqual([]);
  });
  it('the readout and the drawn event say the same of every site; the event leaves scenePoint out',()=>{
    const {source}=world(),sites:AnchorSite[]=caseSites(cases,'c-1');source.sites=()=>sites;
    const read=readScene(source),event=drawnDetail(source);
    expect(read.anchors).toHaveLength(3);expect(read.anchors).toEqual(anchorFacts(source,cases).map(a=>({...a,visible:null})));
    expect(event.anchors).toEqual(read.anchors.map(({id,screen,depth,facing,rest,travel,visibleThroughBeat,placesThroughBeat})=>({id,screen,depth,facing,rest,travel,visibleThroughBeat,placesThroughBeat})));
    for(const a of event.anchors){expect(Object.keys(a)).toEqual(['id','screen','depth','facing','rest','travel','visibleThroughBeat','placesThroughBeat']);expect(typeof a.visibleThroughBeat).toBe('boolean');}
    expect(event.anchors.map(a=>a.visibleThroughBeat)).toEqual([true,false,false]);
    expect(Object.keys(event)).toEqual(['version','frame','pictureMs','envelope','anchors','atHome']);
  });
});

describe('which sites are seen: the readout\'s anchors[].visible, worked only when the read asks for it',()=>{
  /** A thin bar of tissue across the eye's line to the front site as it stands with the heart at rest, nine tenths of the way
   * from the eye: the site in the room is (15, 25, 10), the eye (0, 5, 400), so the line is there at (13.5, 23, 49). */
  const bar=(organ:Group)=>{
    const wall=new Mesh(new BoxGeometry(10,2,2),new MeshBasicMaterial());wall.userData.restSpace='heart-local millimetres';wall.userData.layer='muscle';
    wall.position.set(27,46,98);organ.add(wall);organ.updateMatrixWorld(true);return wall;
  };
  const seen=(source:ReadoutSources)=>readScene(source,{visible:true}).anchors.map(a=>a.visible);
  const withSites=(w:ReturnType<typeof world>)=>{const sites=caseSites(cases,'c-1');w.source.sites=()=>sites;return w;};
  it('is null on an ordinary read, and the rest of each entry is the same whether it is asked or not',()=>{
    const {source}=withSites(world()),plain=readScene(source),asked=readScene(source,{visible:true});
    expect(plain.anchors.map(a=>a.visible)).toEqual([null,null,null]);
    for(const a of plain.anchors)expect(Object.keys(a)).toEqual(['id','scenePoint','screen','depth','facing','rest','travel','visibleThroughBeat','visible','placesThroughBeat']);
    expect(asked.anchors.map(a=>({...a,visible:null}))).toEqual(plain.anchors);
  });
  it('is true for a site that faces the eye with nothing before it, and false for one that faces away',()=>{
    // Front faces the eye; back faces away; side faces along x, away from an eye straight in front.
    expect(seen(withSites(world()).source)).toEqual([true,false,false]);
    // From the side the side site is seen, and the front one, which faces along z, is not.
    expect(seen(withSites(world({azimuth:Math.PI/2-.01})).source)).toEqual([false,false,true]);
  });
  it('is false for a site that faces the eye behind other tissue of the heart, and facing still says true',()=>{
    const w=withSites(world({frame:44}));bar(w.organ);
    const [front]=readScene(w.source,{visible:true}).anchors;
    expect(front.facing).toBe(true);expect(front.visible).toBe(false);
  });
  it('only drawn tissue of the heart hides: not tissue that is hidden, nor an object that is not tissue',()=>{
    const hidden=withSites(world({frame:44}));bar(hidden.organ).visible=false;expect(seen(hidden.source)[0]).toBe(true);
    const other=withSites(world({frame:44}));delete bar(other.organ).userData.layer;expect(seen(other.source)[0]).toBe(true);
  });
  it('is asked at the picture\'s own time: the beat that moves the site off the line behind the bar shows it',()=>{
    // At frame 45 the beat squeezes the heart along y: the site is drawn at (15, 22.5, 10), and the line to it passes under the bar.
    const w=withSites(world({frame:45}));bar(w.organ);expect(seen(w.source)[0]).toBe(true);
  });
  it('tissue less than SEEN_SLACK_MM nearer than the site does not hide it: the site\'s own surface is met at the site',()=>{
    // Sites on the eye's own axis (heart y 10 is room y 5), under the front face (heart z 20, room z 10) by .4 and by 1.5 room mm.
    const {camera,organ,tissue,pointAtTime}=world({frame:44}),view={organ,deform:pointAtTime,camera,seconds:44/30};
    const under=(mm:number)=>({scenePoint:[0,10,20-2*mm] as [number,number,number],facing:true});
    expect(SEEN_SLACK_MM).toBe(1);
    expect(sitesSeen([under(0),under(.4),under(1.5)],view,[tissue])).toEqual([true,true,false]);
    // A site that does not face the eye is not seen, whatever stands before it; no tissue at all hides nothing.
    expect(sitesSeen([{...under(0),facing:false}],view,[tissue])).toEqual([false]);expect(sitesSeen([under(1.5)],view,[])).toEqual([true]);
  });
  it('is null where there is no heart, no eye or no picture to ask it of',()=>{
    const {source}=withSites(world());
    expect(seen({...source,heart:()=>undefined})).toEqual([null,null,null]);expect(seen({...source,core:{}})).toEqual([null,null,null]);
  });
});
