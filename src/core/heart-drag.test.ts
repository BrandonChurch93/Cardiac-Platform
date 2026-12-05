import {describe,expect,it} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three';
import {ARC_LIMIT_DEG,dragTurnPerPx,eyeTurnPerPx,grabRadius,takeHold,type GrabRadius} from './heart-drag';
import {pxPerMm,viewDepth} from './view-scale';

/** An eye the way SceneCore stands it: `away` mm from the centre, turned `azimuth` round the upright line through it, lifted `elevation`. */
function eye(azimuth=0,elevation=0,away=400,center:readonly [number,number,number]=[0,0,0]){
  const camera=new PerspectiveCamera(30,2,10,3000),ring=away*Math.cos(elevation);
  camera.position.set(ring*Math.sin(azimuth)+center[0],away*Math.sin(elevation)+center[1],ring*Math.cos(azimuth)+center[2]);
  camera.lookAt(center[0],center[1],center[2]);camera.updateMatrixWorld(true);
  return camera;
}
/** Where a point of the scene is drawn, in CSS px across a canvas `width` wide. */
const acrossPx=(point:Vector3,camera:PerspectiveCamera,width:number)=>(point.clone().project(camera).x+1)/2*width;
const CANVAS={width:800,height:400};
const none=()=>null;
/** An outline thinner than any radius the tissue gives in these tests: the bound (below) is out of the way. */
const thin=()=>({minX:-.01,maxX:.01});

describe('the drag\'s rule',()=>{
  it('is one turn of a radian for each radius of hand, signed with the hand',()=>{
    for(const radius of [1,39.28,224,900]){expect(dragTurnPerPx(radius)).toBe(1/radius);expect(dragTurnPerPx(radius)).toBeGreaterThan(0);}
  });
  it('turns nothing for a radius that is no length',()=>{
    for(const radius of [0,-12,Number.NaN,Infinity,-Infinity])expect(dragTurnPerPx(radius)).toBe(0);
  });
  it('turns the eye the other way: the face goes with the hand as the eye\'s angle falls',()=>{
    for(const radius of [1,39.28,224])expect(eyeTurnPerPx(radius)).toBe(-dragTurnPerPx(radius));
    expect(eyeTurnPerPx(0)===0).toBe(true);
  });
});

describe('the radius found at the grab',()=>{
  it('is how far in front of the turn\'s upright line the tissue was met, in px of the page at its depth',()=>{
    const camera=eye(),met=new Vector3(0,-25,20);
    const found=grabRadius({camera,center:[0,0,0],met,canvas:CANVAS,envelope:none,kept:none,outline:thin});
    expect(found.by).toBe('tissue');
    expect(found.px).toBeCloseTo(20*pxPerMm(camera,viewDepth(met,camera),CANVAS.height)!,9);
  });
  it('is read level, whatever the eye\'s lift, and from the eye\'s own side, wherever the eye has turned to and the centre stands',()=>{
    for(const [azimuth,elevation,center] of [[0,.4,[0,0,0]],[1.1,0,[0,0,0]],[-2.3,.25,[12,-7,30]]] as const){
      const camera=eye(azimuth,elevation,400,center),level=new Vector3(Math.sin(azimuth),0,Math.cos(azimuth));
      // 18 mm toward the eye, level; 31 mm up changes nothing of how far from the line it is. 9 mm to the side does: the point goes
      // round the line on a circle of its own, and that circle's radius is its level distance from the line.
      const met=new Vector3(...center).addScaledVector(level,18).add(new Vector3(0,31,0)).addScaledVector(new Vector3(level.z,0,-level.x),9);
      const found=grabRadius({camera,center,met,canvas:CANVAS,envelope:none,kept:none,outline:thin});
      expect(found.by).toBe('tissue');
      expect(found.px).toBeCloseTo(Math.hypot(18,9)*pxPerMm(camera,viewDepth(met,camera),CANVAS.height)!,9);
    }
  });
  it('makes the met point follow the hand, a px for a px',()=>{
    for(const [azimuth,elevation,ahead,up] of [[0,0,20,-25],[.7,.3,34,10],[-1.9,.12,8,40]] as const){
      const camera=eye(azimuth,elevation),level=new Vector3(Math.sin(azimuth),0,Math.cos(azimuth));
      const met=new Vector3(0,up,0).addScaledVector(level,ahead);
      const found=grabRadius({camera,center:[0,0,0],met,canvas:CANVAS,envelope:none,kept:none,outline:thin});
      for(const hand of [1,-1]){
        const turned=eye(azimuth+hand*eyeTurnPerPx(found.px),elevation);
        const moved=acrossPx(met,turned,CANVAS.width)-acrossPx(met,camera,CANVAS.width);
        expect(Math.sign(moved)).toBe(hand);
        // The first px of a drag: the point is under the hand to within a thousandth of a px.
        expect(Math.abs(moved-hand)).toBeLessThan(1e-3);
      }
    }
  });
  it('takes half the outline\'s width where no tissue was met, and says so',()=>{
    const outline=()=>({minX:-.5,maxX:.3});
    const found=grabRadius({camera:eye(),center:[0,0,0],met:null,canvas:CANVAS,envelope:none,kept:none,outline});
    expect(found).toEqual<GrabRadius>({px:(.3+.5)/2*CANVAS.width/2,by:'outline'});
  });
  it('takes the outline too where the tissue met lies on the upright line or behind it',()=>{
    const outline=()=>({minX:-.4,maxX:.4});
    for(const z of [0,-15]){
      const found=grabRadius({camera:eye(),center:[0,0,0],met:new Vector3(0,10,z),canvas:CANVAS,envelope:none,kept:none,outline});
      expect(found).toEqual<GrabRadius>({px:.8/2*CANVAS.width/2,by:'outline'});
    }
  });
  // Lead, 7:41 AM MT, 5 December 2026: "The radius is never less than the stand-in (half the outline's drawn width; with no outline,
  // half the canvas)"; "when the bound serves, the function's answer says so with the stand-in's own word ('outline' or 'canvas')".
  it('is never less than the stand-in: tissue met nearer the line than half the outline\'s width gives the outline\'s half, and says outline',()=>{
    const camera=eye(),outline=()=>({minX:-.3,maxX:.3}),standIn=.6/2*CANVAS.width/2;
    for(const ahead of [.5,3,20,50]){
      const met=new Vector3(0,10,ahead),tissue=ahead*pxPerMm(camera,viewDepth(met,camera),CANVAS.height)!;
      expect(tissue).toBeLessThan(standIn);
      expect(grabRadius({camera,center:[0,0,0],met,canvas:CANVAS,envelope:none,kept:none,outline}),String(ahead)).toEqual<GrabRadius>({px:standIn,by:'outline'});
    }
    // And tissue that stands farther out than the stand-in keeps its own radius and its own word.
    const far=new Vector3(0,10,90),own=90*pxPerMm(camera,viewDepth(far,camera),CANVAS.height)!;
    expect(own).toBeGreaterThan(standIn);
    expect(grabRadius({camera,center:[0,0,0],met:far,canvas:CANVAS,envelope:none,kept:none,outline})).toEqual<GrabRadius>({px:own,by:'tissue'});
  });
  it('with no outline the bound is half the canvas, and the answer says canvas',()=>{
    const camera=eye(),met=new Vector3(0,0,20);
    expect(20*pxPerMm(camera,viewDepth(met,camera),CANVAS.height)!).toBeLessThan(CANVAS.width/2);
    expect(grabRadius({camera,center:[0,0,0],met,canvas:CANVAS,envelope:none,kept:none,outline:none})).toEqual<GrabRadius>({px:CANVAS.width/2,by:'canvas'});
  });
  it('no radius it answers is less than the stand-in, whatever was met',()=>{
    const camera=eye(.4,.2),outline=()=>({minX:-.2,maxX:.25}),standIn=grabRadius({camera,center:[0,0,0],met:null,canvas:CANVAS,envelope:none,kept:none,outline}).px;
    for(let ahead=-40;ahead<=120;ahead+=4){
      const met=new Vector3(Math.sin(.4)*ahead,7,Math.cos(.4)*ahead),found=grabRadius({camera,center:[0,0,0],met,canvas:CANVAS,envelope:none,kept:none,outline});
      expect(found.px,String(ahead)).toBeGreaterThanOrEqual(standIn);
      expect(found.by==='tissue',String(ahead)).toBe(found.px>standIn);
    }
  });
  it('asks for the outline once at each grab, tissue or none',()=>{
    for(const met of [new Vector3(0,0,20),null]){
      let asked=0;
      grabRadius({camera:eye(),center:[0,0,0],met,canvas:CANVAS,envelope:none,kept:none,outline:()=>{asked++;return null;}});
      expect(asked).toBe(1);
    }
  });
  // Lead, 8:54 AM MT, 5 December 2026: "What serves at the press: the present view's box; else the last box the scene held, if the
  // layers are the same; else one measure, as today."; "`envelope` where the present view's box served, `envelope-kept` where the last
  // held one did, `outline` only for the one measure. The closed list is then tissue, envelope, envelope-kept, outline, canvas."
  describe('the stand-in, from what the scene already holds',()=>{
    /** A grab that met no tissue, so the stand-in is the answer; `asked` counts what was asked for. */
    const press=(boxes:{envelope?:{minX:number;maxX:number}|null;kept?:{minX:number;maxX:number}|null;outline?:{minX:number;maxX:number}|null},met:Vector3|null=null)=>{
      const asked={envelope:0,kept:0,outline:0};
      const found=grabRadius({camera:eye(),center:[0,0,0],met,canvas:CANVAS,
        envelope:()=>{asked.envelope++;return boxes.envelope??null;},kept:()=>{asked.kept++;return boxes.kept??null;},outline:()=>{asked.outline++;return boxes.outline??null;}});
      return {found,asked};
    };
    const half=(box:{minX:number;maxX:number})=>(box.maxX-box.minX)/2*CANVAS.width/2;
    const PRESENT={minX:-.42,maxX:.31},KEPT={minX:-.2,maxX:.37},MEASURED={minX:-.5,maxX:.3};
    it('the present view\'s box serves where the scene holds one: half its width, the word envelope, and no measure made',()=>{
      const {found,asked}=press({envelope:PRESENT,kept:KEPT,outline:MEASURED});
      expect(found).toEqual<GrabRadius>({px:half(PRESENT),by:'envelope'});
      expect(asked).toEqual({envelope:1,kept:0,outline:0});
    });
    it('with none for the present view the last box the scene held serves: the word envelope-kept, and no measure made',()=>{
      const {found,asked}=press({envelope:null,kept:KEPT,outline:MEASURED});
      expect(found).toEqual<GrabRadius>({px:half(KEPT),by:'envelope-kept'});
      expect(asked).toEqual({envelope:1,kept:1,outline:0});
    });
    it('with neither, one measure is made, as before: the word outline, asked for once',()=>{
      const {found,asked}=press({outline:MEASURED});
      expect(found).toEqual<GrabRadius>({px:half(MEASURED),by:'outline'});
      expect(asked).toEqual({envelope:1,kept:1,outline:1});
    });
    it('a box of no width is no box: the next in the order serves, down to the canvas',()=>{
      const flat={minX:.2,maxX:.2},wrong={minX:.3,maxX:Number.NaN};
      expect(press({envelope:flat,kept:KEPT,outline:MEASURED}).found).toEqual<GrabRadius>({px:half(KEPT),by:'envelope-kept'});
      expect(press({envelope:wrong,kept:flat,outline:MEASURED}).found).toEqual<GrabRadius>({px:half(MEASURED),by:'outline'});
      expect(press({envelope:flat,kept:wrong,outline:flat}).found).toEqual<GrabRadius>({px:CANVAS.width/2,by:'canvas'});
    });
    it('the bound is the box that served: tissue nearer the line than its half gives that half and its word; farther out, the tissue\'s own',()=>{
      const camera=eye(),near=new Vector3(0,10,20),far=new Vector3(0,10,90);
      const own=(met:Vector3)=>met.z*pxPerMm(camera,viewDepth(met,camera),CANVAS.height)!;
      for(const [boxes,word,box] of [[{envelope:PRESENT},'envelope',PRESENT],[{kept:KEPT},'envelope-kept',KEPT]] as const){
        expect(own(near)).toBeLessThan(half(box));expect(own(far)).toBeGreaterThan(half(box));
        expect(press(boxes,near).found).toEqual<GrabRadius>({px:half(box),by:word});
        const beyond=press(boxes,far);
        expect(beyond.found).toEqual<GrabRadius>({px:own(far),by:'tissue'});expect(beyond.asked.outline).toBe(0);
      }
    });
  });
  it('with no heart to measure takes half the canvas, and says so; a canvas with no width turns nothing',()=>{
    expect(grabRadius({camera:eye(),center:[0,0,0],met:null,canvas:CANVAS,envelope:none,kept:none,outline:none})).toEqual<GrabRadius>({px:CANVAS.width/2,by:'canvas'});
    expect(grabRadius({camera:eye(),center:[0,0,0],met:null,canvas:CANVAS,envelope:none,kept:none,outline:()=>({minX:.2,maxX:.2})})).toEqual<GrabRadius>({px:CANVAS.width/2,by:'canvas'});
    const flat=grabRadius({camera:eye(),center:[0,0,0],met:null,canvas:{width:0,height:0},envelope:none,kept:none,outline:none});
    expect(dragTurnPerPx(flat.px)).toBe(0);
  });
});

// kit/02-SUBJECT.md line 50: "A dragged heart follows the hand one to one and keeps its speed when let go, then coasts and settles."
// Lead, 1:44 PM MT, 5 December 2026: "Whole or not at all: the arc, the hand's own place and the eye's depth together."; "At the
// rim: (b). The number PROVISIONAL at 48 degrees".
describe('a long drag',()=>{
  /** `eye`, with the picture's middle moved `shiftPx` to the side, as SceneCore's view offset moves it. */
  const shifted=(azimuth:number,elevation:number,shiftPx:number,center:readonly [number,number,number]=[0,0,0])=>{
    const camera=eye(azimuth,elevation,400,center);
    if(shiftPx!==0){camera.setViewOffset(CANVAS.width,CANVAS.height,shiftPx,0,CANVAS.width,CANVAS.height);camera.updateProjectionMatrix();}
    return camera;
  };
  /** Where the hand is across the canvas, -1 at its left edge and 1 at its right, for a place in CSS px. */
  const across=(px:number)=>px/CANVAS.width*2-1;
  /** A point `ahead` mm in front of the turn's line toward the eye, `side` mm to the eye's right, `up` mm above the centre. */
  const point=(azimuth:number,center:readonly [number,number,number],ahead:number,side:number,up:number)=>{
    const level=new Vector3(Math.sin(azimuth),0,Math.cos(azimuth));
    return new Vector3(...center).addScaledVector(level,ahead).addScaledVector(new Vector3(level.z,0,-level.x),side).add(new Vector3(0,up,0));
  };
  const CASES=[[0,0,0,[0,0,0],40,0,-25],[.7,.3,0,[0,0,0],34,12,10],[-1.9,.12,90,[12,-7,30],30,-14,40],[2.6,-.2,-60,[0,0,0],45,20,-8]] as const;
  it('keeps the point met under the hand, wherever the hand took hold, to the thousandth of a px, all the way to the limit',()=>{
    let tried=0;
    for(const [azimuth,elevation,shiftPx,center,ahead,side,up] of CASES){
      const camera=shifted(azimuth,elevation,shiftPx,center),met=point(azimuth,center,ahead,side,up);
      const radius=grabRadius({camera,center,met,canvas:CANVAS,envelope:none,kept:none,outline:thin});
      expect(radius.by).toBe('tissue');
      const from=acrossPx(met,camera,CANVAS.width),hold=takeHold({camera,center,met,canvas:CANVAS,envelope:none,kept:none,outline:thin},radius,across(from));
      expect(hold.turn(across(from))).toBeCloseTo(0,12);expect(hold.fromDeg).toBeCloseTo(Math.atan2(side,ahead)*180/Math.PI,9);
      for(let px=-200;px<=200;px+=7){
        if(hold.straight(across(from+px)))continue;
        // The heart turns with the hand as the eye's angle falls: the eye that sees the turned heart.
        const turned=shifted(azimuth-hold.turn(across(from+px)),elevation,shiftPx,center);
        expect(Math.abs(acrossPx(met,turned,CANVAS.width)-(from+px)),JSON.stringify({azimuth,px})).toBeLessThan(1e-3);tried++;
      }
    }
    expect(tried).toBeGreaterThan(40);
  });
  it('past the limit goes on straight, at the rate it had at the limit, and never stalls, jumps or turns back',()=>{
    for(const [azimuth,elevation,shiftPx,center,ahead,side,up] of CASES){
      const camera=shifted(azimuth,elevation,shiftPx,center),met=point(azimuth,center,ahead,side,up),grab={camera,center,met,canvas:CANVAS,envelope:none,kept:none,outline:thin};
      const from=acrossPx(met,camera,CANVAS.width),hold=takeHold(grab,grabRadius(grab),across(from)),limit=ARC_LIMIT_DEG*Math.PI/180;
      // Where the met point stands at the limit, to either side, as the eye sees it.
      for(const way of [1,-1]){
        const edge=acrossPx(point(azimuth,center,Math.hypot(ahead,side)*Math.cos(limit),way*Math.hypot(ahead,side)*Math.sin(limit),up),camera,CANVAS.width);
        expect(hold.straight(across(edge-way*.5))).toBe(false);expect(hold.straight(across(edge+way*.5))).toBe(true);
        const at=hold.turn(across(edge)),inside=(at-hold.turn(across(edge-way*.01)))/.01,beyond=(hold.turn(across(edge+way*300))-at)/300;
        // The same radians for a px on both sides of the limit, and the same 300 px on as 3 px on.
        expect(beyond/inside).toBeCloseTo(1,3);
        expect((hold.turn(across(edge+way*3))-at)/3).toBeCloseTo(beyond,12);
      }
      let before=hold.turn(across(-3000));
      for(let px=-2990;px<=3000;px+=10){const now=hold.turn(across(px));expect(Number.isFinite(now)).toBe(true);expect(now).toBeGreaterThan(before);before=now;}
    }
  });
  it('a hand that takes hold past the limit turns straight from the start, and says the angle the tissue stood at',()=>{
    const camera=eye(),met=point(0,[0,0,0],40*Math.cos(1.2),40*Math.sin(1.2),0),grab={camera,center:[0,0,0] as const,met,canvas:CANVAS,envelope:none,kept:none,outline:thin};
    const from=acrossPx(met,camera,CANVAS.width),hold=takeHold(grab,grabRadius(grab),across(from));
    expect(hold.fromDeg).toBeCloseTo(1.2*180/Math.PI,9);expect(hold.straight(across(from))).toBe(true);expect(hold.turn(across(from))).toBe(0);
    expect(hold.turn(across(from+8))/8).toBeCloseTo(hold.turn(across(from+80))/80,12);expect(hold.turn(across(from+8))).toBeGreaterThan(0);
  });
  it('with no tissue under the hand turns by the stand-in\'s circle through the hand\'s place: a radian for each radius at the line',()=>{
    for(const [azimuth,elevation,shiftPx] of [[0,0,0],[.9,.25,0],[-.4,.1,70]] as const){
      const camera=shifted(azimuth,elevation,shiftPx),box={minX:-.3,maxX:.3},grab={camera,center:[0,0,0] as const,met:null,canvas:CANVAS,envelope:()=>box,kept:none,outline:none};
      const radius=grabRadius(grab),line=acrossPx(new Vector3(0,0,0),camera,CANVAS.width);
      expect(radius).toEqual<GrabRadius>({px:120,by:'envelope'});
      const atLine=takeHold(grab,radius,across(line));
      expect(atLine.fromDeg).toBeCloseTo(0,6);expect(atLine.straight(across(line))).toBe(false);
      expect(atLine.turn(across(line+.01))/.01*radius.px).toBeCloseTo(1,3);
      // Taken hold of to the side: the place on that circle that stands under the hand, as the eye sees it.
      const side=takeHold(grab,radius,across(line+60));
      expect(side.fromDeg).toBeGreaterThan(25);expect(side.fromDeg).toBeLessThan(35);expect(side.turn(across(line+60))).toBe(0);
      expect(side.turn(across(line))).toBeCloseTo(0-side.fromDeg*Math.PI/180,9);
      // Beside the heart altogether: straight from the start.
      const beside=takeHold(grab,radius,across(line+300));
      expect(beside.straight(across(line+300))).toBe(true);expect(beside.turn(across(line+310))).toBeGreaterThan(0);
    }
  });
  it('where the bound serves, the stand-in\'s circle is the one turned by, not the tissue\'s own small one',()=>{
    const camera=eye(),met=new Vector3(0,10,6),box={minX:-.3,maxX:.3},grab={camera,center:[0,0,0] as const,met,canvas:CANVAS,envelope:()=>box,kept:none,outline:none};
    const radius=grabRadius(grab);expect(radius).toEqual<GrabRadius>({px:120,by:'envelope'});
    const hold=takeHold(grab,radius,across(400));
    expect(hold.turn(across(400.01))/.01*120).toBeCloseTo(1,3);
  });
  it('with no eye to work from falls back on the straight rule: hand px over the radius',()=>{
    const above=new PerspectiveCamera(30,2,10,3000);above.position.set(0,400,0);above.lookAt(0,0,0);above.updateMatrixWorld(true);
    const grab={camera:above,center:[0,0,0] as const,met:null,canvas:CANVAS,envelope:none,kept:none,outline:none};
    const hold=takeHold(grab,{px:150,by:'canvas'},across(400));
    expect(hold.turn(across(460))).toBeCloseTo(60*dragTurnPerPx(150),12);expect(hold.fromDeg).toBe(0);expect(hold.straight(across(460))).toBe(true);
    const none0=takeHold(grab,{px:0,by:'canvas'},across(400));expect(none0.turn(across(460))).toBe(0);
  });
  it('a circle that passes behind the eye inside the limit is no circle to follow: the straight rule, all the way',()=>{
    // 400 mm from the line, the eye; the point met stands 100 mm in front of the line and 700 mm to the side: its circle, 48 degrees
    // round from face-on, lies 473 mm toward the eye, behind it.
    const camera=shifted(0,0,0),met=point(0,[0,0,0],100,700,0);
    expect(Math.hypot(100,700)*Math.cos(ARC_LIMIT_DEG*Math.PI/180)).toBeGreaterThan(400);
    const hold=takeHold({camera,center:[0,0,0],met,canvas:CANVAS,envelope:none,kept:none,outline:none},{px:900,by:'tissue'},across(700));
    for(const px of [-200,640,760,3000]){expect(hold.turn(across(px))).toBeCloseTo((px-700)*dragTurnPerPx(900),12);expect(hold.straight(across(px))).toBe(true);}
    expect(hold.fromDeg).toBe(0);
  });
});
