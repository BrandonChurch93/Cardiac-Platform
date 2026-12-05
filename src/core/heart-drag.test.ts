import {describe,expect,it} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three';
import {dragTurnPerPx,eyeTurnPerPx,grabRadius,type GrabRadius} from './heart-drag';
import {pxPerMm,viewDepth} from './scene-readout';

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
    const found=grabRadius({camera,center:[0,0,0],met,canvas:CANVAS,outline:none});
    expect(found.by).toBe('tissue');
    expect(found.px).toBeCloseTo(20*pxPerMm(camera,viewDepth(met,camera),CANVAS.height)!,9);
  });
  it('is read level, whatever the eye\'s lift, and from the eye\'s own side, wherever the eye has turned to and the centre stands',()=>{
    for(const [azimuth,elevation,center] of [[0,.4,[0,0,0]],[1.1,0,[0,0,0]],[-2.3,.25,[12,-7,30]]] as const){
      const camera=eye(azimuth,elevation,400,center),level=new Vector3(Math.sin(azimuth),0,Math.cos(azimuth));
      // 18 mm toward the eye, level; 9 mm to the side and 31 mm up change nothing of how far in front it is.
      const met=new Vector3(...center).addScaledVector(level,18).add(new Vector3(0,31,0)).addScaledVector(new Vector3(level.z,0,-level.x),9);
      const found=grabRadius({camera,center,met,canvas:CANVAS,outline:none});
      expect(found.by).toBe('tissue');
      expect(found.px).toBeCloseTo(18*pxPerMm(camera,viewDepth(met,camera),CANVAS.height)!,9);
    }
  });
  it('makes the met point follow the hand, a px for a px',()=>{
    for(const [azimuth,elevation,ahead,up] of [[0,0,20,-25],[.7,.3,34,10],[-1.9,.12,8,40]] as const){
      const camera=eye(azimuth,elevation),level=new Vector3(Math.sin(azimuth),0,Math.cos(azimuth));
      const met=new Vector3(0,up,0).addScaledVector(level,ahead);
      const found=grabRadius({camera,center:[0,0,0],met,canvas:CANVAS,outline:none});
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
    const found=grabRadius({camera:eye(),center:[0,0,0],met:null,canvas:CANVAS,outline});
    expect(found).toEqual<GrabRadius>({px:(.3+.5)/2*CANVAS.width/2,by:'outline'});
  });
  it('takes the outline too where the tissue met lies on the upright line or behind it',()=>{
    const outline=()=>({minX:-.4,maxX:.4});
    for(const z of [0,-15]){
      const found=grabRadius({camera:eye(),center:[0,0,0],met:new Vector3(0,10,z),canvas:CANVAS,outline});
      expect(found).toEqual<GrabRadius>({px:.8/2*CANVAS.width/2,by:'outline'});
    }
  });
  it('asks for the outline only when it is needed',()=>{
    let asked=0;
    grabRadius({camera:eye(),center:[0,0,0],met:new Vector3(0,0,20),canvas:CANVAS,outline:()=>{asked++;return null;}});
    expect(asked).toBe(0);
  });
  it('with no heart to measure takes half the canvas, and says so; a canvas with no width turns nothing',()=>{
    expect(grabRadius({camera:eye(),center:[0,0,0],met:null,canvas:CANVAS,outline:none})).toEqual<GrabRadius>({px:CANVAS.width/2,by:'canvas'});
    expect(grabRadius({camera:eye(),center:[0,0,0],met:null,canvas:CANVAS,outline:()=>({minX:.2,maxX:.2})})).toEqual<GrabRadius>({px:CANVAS.width/2,by:'canvas'});
    const flat=grabRadius({camera:eye(),center:[0,0,0],met:null,canvas:{width:0,height:0},outline:none});
    expect(dragTurnPerPx(flat.px)).toBe(0);
  });
});
