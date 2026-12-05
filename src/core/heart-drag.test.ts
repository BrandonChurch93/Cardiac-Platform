import {describe,expect,it} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three';
import {dragTurnPerPx,eyeTurnPerPx,grabRadius,type GrabRadius} from './heart-drag';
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
      // 18 mm toward the eye, level; 9 mm to the side and 31 mm up change nothing of how far in front it is.
      const met=new Vector3(...center).addScaledVector(level,18).add(new Vector3(0,31,0)).addScaledVector(new Vector3(level.z,0,-level.x),9);
      const found=grabRadius({camera,center,met,canvas:CANVAS,envelope:none,kept:none,outline:thin});
      expect(found.by).toBe('tissue');
      expect(found.px).toBeCloseTo(18*pxPerMm(camera,viewDepth(met,camera),CANVAS.height)!,9);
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
