import {describe,expect,it} from 'vitest';
import {BoxGeometry,Group,Mesh,PerspectiveCamera,Scene,Vector3,type Object3D} from 'three';
import {POINTER_RING,mmPerPx,shortShare} from './pointer-ring';
import {pointerRingScene} from './pointer-ring-scene';
import {POINTER_IMAGE} from './pointer-image';

/** THE RING in the scene, on real three objects and no renderer: where it is laid, how it lies and how large it is, read back
 * through the camera as the picture would show it. */
const HEIGHT=400,WIDTH=800;
const view=()=>{const camera=new PerspectiveCamera(30,WIDTH/HEIGHT,1,1600);camera.position.set(0,0,400);camera.lookAt(0,0,0);camera.updateMatrixWorld();return camera;};
const still=(p:Vector3,_s:number,out:Vector3)=>out.copy(p);
function heart(){
  const scene=new Scene(),organ=new Group(),mesh=new Mesh(new BoxGeometry(60,100,40));
  organ.add(mesh);scene.add(organ);scene.updateMatrixWorld(true);
  return {scene,organ};
}
/** A point of the ring's own shape (its units are CSS px), where the picture shows it: CSS px from the picture's middle, y down. */
function onScreen(ring:Object3D,camera:PerspectiveCamera,x:number,y:number):[number,number]{
  const p=ring.localToWorld(new Vector3(x,y,0)).project(camera);
  return [p.x*WIDTH/2,-p.y*HEIGHT/2];
}
/** The ring's long and short axes on the screen, CSS px, to the middle of its line: the farthest and the nearest of its round from its middle. */
function axes(ring:Object3D,camera:PerspectiveCamera){
  const [cx,cy]=onScreen(ring,camera,0,0);let long=0,short=Infinity;
  for(let i=0;i<360;i++){
    const a=i*Math.PI/180,[x,y]=onScreen(ring,camera,Math.cos(a)*POINTER_RING.radiusPx,Math.sin(a)*POINTER_RING.radiusPx),r=Math.hypot(x-cx,y-cy);
    long=Math.max(long,r);short=Math.min(short,r);
  }
  return {long,short,centre:[cx,cy] as [number,number]};
}
const FULL={level:1,turn:1},FACING={level:1,turn:0};

describe('the ring in the scene',()=>{
  it('adds nothing to the scene until it is first shown, hides it from the renderer at level 0, and is taken away with the scene',()=>{
    const {scene,organ}=heart(),ring=pointerRingScene(scene),before=scene.children.length,camera=view();
    expect(ring.ring()).toBeNull();expect(ring.drawn(camera)).toBeNull();
    ring.show({level:0,turn:0},{view:[0,0],rest:null,normal:null},organ,still,0,camera,HEIGHT);
    expect(scene.children.length).toBe(before);expect(ring.ring()).toBeNull();
    ring.show(FACING,{view:[0,0],rest:null,normal:null},organ,still,0,camera,HEIGHT);
    expect(scene.children.length).toBe(before+1);expect(ring.ring()!.name).toBe('Pointer ring');expect(ring.ring()!.visible).toBe(true);
    ring.show({level:0,turn:0},{view:[0,0],rest:null,normal:null},organ,still,0,camera,HEIGHT);
    expect(ring.ring()!.visible).toBe(false);expect(ring.drawn(camera)).toBeNull();
    ring.dispose();expect(scene.children.length).toBe(before);expect(ring.ring()).toBeNull();
  });
  it('is drawn whole: after everything else, never hidden by the tissue it lies on, never written to the depth, never met by a ray',()=>{
    const {scene,organ}=heart(),ring=pointerRingScene(scene);
    ring.show(FULL,{view:[0,0],rest:[0,0,20],normal:[0,0,1]},organ,still,0,view(),HEIGHT);
    const mesh=ring.ring()!;
    expect(mesh.material.depthTest).toBe(false);expect(mesh.material.depthWrite).toBe(false);expect(mesh.material.transparent).toBe(true);
    expect(mesh.renderOrder).toBe(Number.MAX_SAFE_INTEGER);expect(mesh.frustumCulled).toBe(false);
    const hits:unknown[]=[];mesh.raycast(undefined as never,hits as never);expect(hits).toEqual([]);
  });
  it('off the tissue faces the eye about the pointer: round on the screen wherever it is, the image\'s ring to a hundredth of a px',()=>{
    const {scene,organ}=heart(),ring=pointerRingScene(scene),camera=view();
    for(const at of [[0,0],[.9,.8],[-.95,-.6],[.5,-.9]] as const){
      ring.show(FACING,{view:at,rest:null,normal:null},organ,still,0,camera,HEIGHT);
      const seen=axes(ring.ring()!,camera);
      expect(seen.centre[0]).toBeCloseTo(at[0]*WIDTH/2,6);expect(seen.centre[1]).toBeCloseTo(-at[1]*HEIGHT/2,6);
      expect(seen.long).toBeCloseTo(POINTER_IMAGE.ringRadiusPx,2);expect(seen.short).toBeCloseTo(POINTER_IMAGE.ringRadiusPx,2);
      expect(ring.drawn(camera)).toEqual({view:[expect.closeTo(at[0],9),expect.closeTo(at[1],9)],on:'canvas'});
    }
    // Its line is the image's line.
    const g=ring.ring()!.geometry.parameters;
    expect(g.outerRadius-g.innerRadius).toBeCloseTo(POINTER_IMAGE.ringPx,12);expect((g.outerRadius+g.innerRadius)/2).toBeCloseTo(POINTER_IMAGE.ringRadiusPx,12);
  });
  it('on the tissue lies in the surface\'s plane, centred on the point met, a hair toward the eye',()=>{
    const {scene,organ}=heart(),ring=pointerRingScene(scene),camera=view();
    // The box's front face, its normal straight at the eye: round.
    ring.show(FULL,{view:[0,0],rest:[10,20,20],normal:[0,0,1]},organ,still,0,camera,HEIGHT);
    const mesh=ring.ring()!,toEye=new Vector3(0,0,400).sub(new Vector3(10,20,20)).normalize();
    expect(mesh.position.distanceTo(new Vector3(10,20,20).addScaledVector(toEye,POINTER_RING.towardEyeMm))).toBeLessThan(1e-9);
    expect(mesh.getWorldDirection(new Vector3()).angleTo(new Vector3(0,0,1))).toBeLessThan(1e-9);
    expect(ring.drawn(camera)!.on).toBe('tissue');
    // A surface leaning 45 degrees from the eye: the ring's own normal is the surface's, and it is seen as an oval.
    const lean:[number,number,number]=[Math.SQRT1_2,0,Math.SQRT1_2];
    ring.show(FULL,{view:[0,0],rest:[0,0,20],normal:lean},organ,still,0,camera,HEIGHT);
    expect(mesh.getWorldDirection(new Vector3()).angleTo(new Vector3(...lean))).toBeLessThan(1e-9);
    const seen=axes(mesh,camera);
    expect(seen.long).toBeCloseTo(POINTER_IMAGE.ringRadiusPx,1);expect(seen.short/seen.long).toBeCloseTo(Math.SQRT1_2,1);
    // The centre on the screen is the point met, to a hundredth of a px (the hair toward the eye is along the line of sight).
    expect(seen.centre[0]).toBeCloseTo(0,2);expect(seen.centre[1]).toBeCloseTo(0,2);
  });
  it('never shows a short axis under the least share, however the surface leans, wherever it is in the picture',()=>{
    const {scene,organ}=heart(),ring=pointerRingScene(scene),camera=view();let least=Infinity;
    for(const rest of [[0,0,20],[28,45,20],[-29,-48,0],[30,10,-15]] as const)for(let i=0;i<=40;i++){
      const a=i/40*Math.PI,normal:[number,number,number]=[Math.sin(a),.2*Math.cos(3*a),Math.cos(a)];
      ring.show(FULL,{view:[0,0],rest,normal},organ,still,0,camera,HEIGHT);
      const mesh=ring.ring()!,sight=new Vector3(0,0,400).sub(mesh.position).normalize(),lie=mesh.getWorldDirection(new Vector3());
      least=Math.min(least,shortShare(lie.toArray(),sight.toArray()));
    }
    expect(least).toBeGreaterThan(POINTER_RING.leastShortShare-1e-9);expect(least).toBeLessThan(POINTER_RING.leastShortShare+1e-6);
  });
  it('turns from the eye to the surface with the turn: the picture\'s own plane at 0, the surface\'s at 1, between them on the way',()=>{
    const {scene,organ}=heart(),ring=pointerRingScene(scene),camera=view(),lean:[number,number,number]=[Math.SQRT1_2,0,Math.SQRT1_2];
    let before=-1;
    for(let i=0;i<=10;i++){
      ring.show({level:1,turn:i/10},{view:[0,0],rest:[0,0,20],normal:lean},organ,still,0,camera,HEIGHT);
      const angle=ring.ring()!.getWorldDirection(new Vector3()).angleTo(new Vector3(0,0,1));
      expect(angle).toBeGreaterThan(before);before=angle;
      expect(angle).toBeCloseTo(i/10*Math.PI/4,9);
    }
  });
  it('keeps the surface it lay on while it turns back to the eye off the tissue, and its place while it goes after the pointer has gone',()=>{
    const {scene,organ}=heart(),ring=pointerRingScene(scene),camera=view(),lean:[number,number,number]=[Math.SQRT1_2,0,Math.SQRT1_2];
    ring.show(FULL,{view:[0,0],rest:[0,0,20],normal:lean},organ,still,0,camera,HEIGHT);
    // Off the tissue, half turned back: half the surface's lean, about the pointer.
    ring.show({level:1,turn:.5},{view:[.5,.5],rest:null,normal:null},organ,still,0,camera,HEIGHT);
    expect(ring.ring()!.getWorldDirection(new Vector3()).angleTo(new Vector3(0,0,1))).toBeCloseTo(Math.PI/8,9);
    expect(ring.drawn(camera)).toEqual({view:[expect.closeTo(.5,9),expect.closeTo(.5,9)],on:'canvas'});
    // The pointer gone, the ring going: where it last was.
    ring.show({level:.5,turn:0},{view:null,rest:null,normal:null},organ,still,0,camera,HEIGHT);
    expect(ring.ring()!.visible).toBe(true);expect(ring.ring()!.material.opacity).toBe(.5);
    expect(ring.drawn(camera)!.view[0]).toBeCloseTo(.5,9);
    // Gone, and no pointer since: a ring asked for with no place to lay it is not drawn.
    ring.show({level:0,turn:0},{view:null,rest:null,normal:null},organ,still,0,camera,HEIGHT);
    ring.show(FACING,{view:null,rest:null,normal:null},organ,still,0,camera,HEIGHT);
    expect(ring.ring()!.visible).toBe(false);expect(ring.drawn(camera)).toBeNull();
  });
  it('goes with the beat: the point met is moved as the heart moves it, and the ring with it',()=>{
    const {scene,organ}=heart(),ring=pointerRingScene(scene),camera=view();
    const beat=(p:Vector3,s:number,out:Vector3)=>out.copy(p).multiplyScalar(1-.1*s);
    ring.show(FULL,{view:[0,0],rest:[0,0,20],normal:[0,0,1]},organ,beat,1,camera,HEIGHT);
    expect(ring.ring()!.position.z).toBeCloseTo(18+POINTER_RING.towardEyeMm,9);
  });
  it('is sized in CSS px: the same ring on the screen at any depth, any picture height and any size of the heart in the room',()=>{
    for(const [depth,height,scale] of [[20,400,1],[-20,400,1],[20,1080,1],[20,844,2.5]] as const){
      const {scene,organ}=heart();organ.scale.setScalar(scale);scene.updateMatrixWorld(true);
      const ring=pointerRingScene(scene),camera=view();
      ring.show(FULL,{view:[0,0],rest:[0,0,depth],normal:[0,0,1]},organ,still,0,camera,height);
      const edge=ring.ring()!.localToWorld(new Vector3(POINTER_RING.radiusPx,0,0)).project(camera);
      expect(edge.x*WIDTH/HEIGHT*height/2).toBeCloseTo(POINTER_IMAGE.ringRadiusPx,6);
      expect(ring.ring()!.scale.x).toBeCloseTo(mmPerPx(400-depth*scale-POINTER_RING.towardEyeMm,30,height),9);
    }
  });
  it('comes and goes by its level, and no further than whole',()=>{
    const {scene,organ}=heart(),ring=pointerRingScene(scene),camera=view();
    ring.show({level:.25,turn:0},{view:[0,0],rest:null,normal:null},organ,still,0,camera,HEIGHT);expect(ring.ring()!.material.opacity).toBe(.25);
    ring.show({level:3,turn:0},{view:[0,0],rest:null,normal:null},organ,still,0,camera,HEIGHT);expect(ring.ring()!.material.opacity).toBe(1);
    // No picture height: nothing to size it by, no ring.
    ring.show(FACING,{view:[0,0],rest:null,normal:null},organ,still,0,camera,0);expect(ring.ring()!.visible).toBe(false);
  });
});
