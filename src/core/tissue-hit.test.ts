import {describe,expect,it} from 'vitest';
import {BoxGeometry,Group,Mesh,PerspectiveCamera,Scene,SphereGeometry,Vector3} from 'three';
import {hitTissue,hitTriangle,tissueGrid,type Point} from './tissue-hit';
import {TISSUE_LIGHT,organTriangles,pointerLightScene} from './pointer-light-scene';

/** A ball of triangles, radius `r`, about `centre`. */
function ball(r=40,centre:Point=[0,0,0]){
  const g=new SphereGeometry(r,48,32);g.translate(centre[0],centre[1],centre[2]);
  return organTriangles(new Group(),[new Mesh(g)]);
}
/** Every triangle tested, with no grid: the answer the grid must give. */
function slow(triangles:Float32Array,origin:Point,direction:Point){
  let best=Infinity;
  for(let t=0;t<triangles.length/9;t++)best=Math.min(best,hitTriangle(triangles,t,origin,direction));
  return best;
}
const seeded=(seed:number)=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};

describe('where a ray meets the tissue',()=>{
  it('finds the near side of a ball, at the ball\'s radius from its middle',()=>{
    const grid=tissueGrid(ball(40))!,hit=hitTissue(grid,[0,0,300],[0,0,-1])!;
    expect(hit.along).toBeGreaterThan(259.9);expect(hit.along).toBeLessThan(260.2);
    expect(Math.hypot(...hit.point)).toBeGreaterThan(39.8);expect(hit.point[2]).toBeGreaterThan(0);
  });
  it('gives the same answer as testing every triangle, for 400 rays from all sides, hits and misses',()=>{
    const triangles=ball(40,[5,-3,8]),grid=tissueGrid(triangles)!,next=seeded(7);let hits=0,misses=0;
    for(let i=0;i<400;i++){
      const origin:Point=[(next()-.5)*400,(next()-.5)*400,(next()-.5)*400],aim:Point=[(next()-.5)*110,(next()-.5)*110,(next()-.5)*110];
      const direction:Point=[aim[0]-origin[0],aim[1]-origin[1],aim[2]-origin[2]];
      const want=slow(triangles,origin,direction),got=hitTissue(grid,origin,direction);
      if(want===Infinity){expect(got).toBeNull();misses++;}else{expect(got!.along).toBe(want);hits++;}
    }
    expect(hits).toBeGreaterThan(100);expect(misses).toBeGreaterThan(50);
  });
  it('misses when the ray points away, passes beside the shape, or starts beyond it',()=>{
    const grid=tissueGrid(ball(40))!;
    expect(hitTissue(grid,[0,0,300],[0,0,1])).toBeNull();
    expect(hitTissue(grid,[60,0,300],[0,0,-1])).toBeNull();
    expect(hitTissue(grid,[0,0,-300],[0,0,-1])).toBeNull();
  });
  it('answers a ray along an axis and a ray that starts inside the shape',()=>{
    const grid=tissueGrid(ball(40))!;
    expect(hitTissue(grid,[-300,0,0],[1,0,0])!.point[0]).toBeLessThan(-39.8);
    const inside=hitTissue(grid,[0,0,0],[0,1,0])!;
    expect(inside.along).toBeGreaterThan(39.8);expect(inside.along).toBeLessThan(40.1);
  });
  it('tests few triangles a ray: a triangle is looked at once, and only in the boxes the ray passes',()=>{
    const triangles=ball(40),grid=tissueGrid(triangles)!;
    hitTissue(grid,[0,0,300],[0,0,-1]);
    const looked=grid.seen.reduce((n,mark)=>n+(mark===grid.ray?1:0),0);
    expect(triangles.length/9).toBeGreaterThan(2500);expect(looked).toBeGreaterThan(0);expect(looked).toBeLessThan(120);
  });
  it('makes no grid of nothing, leaves out a triangle with a number that is not a number, and refuses a ray that is not one',()=>{
    expect(tissueGrid(new Float32Array(0))).toBeNull();
    const one=new Float32Array([0,0,0,10,0,0,0,10,0, NaN,0,5,10,0,5,0,10,5]),grid=tissueGrid(one)!;
    expect(hitTissue(grid,[2,2,20],[0,0,-1])!.along).toBe(20);
    expect(hitTissue(grid,[2,2,20],[0,0,0])).toBeNull();expect(hitTissue(grid,[NaN,2,20],[0,0,-1])).toBeNull();
  });
});

describe('the pointer\'s lamp in the scene',()=>{
  const view=()=>{const camera=new PerspectiveCamera(30,1,1,1600);camera.position.set(0,0,400);camera.lookAt(0,0,0);camera.updateMatrixWorld();return camera;};
  const still=(p:Vector3,_s:number,out:Vector3)=>out.copy(p);
  function heart(scale=1){
    const scene=new Scene(),organ=new Group(),mesh=new Mesh(new BoxGeometry(60,60,60));
    organ.scale.setScalar(scale);organ.add(mesh);scene.add(organ);scene.updateMatrixWorld(true);
    return {scene,organ,meshes:[mesh]};
  }
  it('finds the point under the middle of the view in the heart\'s own space, whatever the heart\'s size in the room',()=>{
    const {scene,organ,meshes}=heart(1.5),lamp=pointerLightScene(scene),hit=lamp.hit(organ,meshes,view(),0,0)!;
    // The box's front face is 30 from its middle in its own space, 45 in the room.
    expect(hit[2]).toBeCloseTo(30,3);expect(Math.abs(hit[0])).toBeLessThan(1e-3);expect(Math.abs(hit[1])).toBeLessThan(1e-3);
    expect(lamp.hit(organ,meshes,view(),.99,.99)).toBeNull();
  });
  // Lead, 8:54 AM MT, 5 December 2026: "THE SORT off the press: YES, own commit, after (b): once between callbacks after the ready
  // mark and after each change of the drawn meshes." Here: the sort can be asked for by itself, and a hit after it sorts nothing.
  it('sorts the drawn triangles when asked, once for the same meshes; a hit after that sorts nothing and finds the same point',()=>{
    const {scene,organ,meshes}=heart(),lamp=pointerLightScene(scene);
    expect(lamp.sorted(meshes)).toBe(false);
    expect(lamp.sort(organ,meshes)).toBe(true);expect(lamp.sorted(meshes)).toBe(true);
    expect(lamp.sort(organ,meshes)).toBe(false);
    const hit=lamp.hit(organ,meshes,view(),0,0)!;expect(hit[2]).toBeCloseTo(30,3);
    expect(lamp.sort(organ,meshes)).toBe(false);
    // The same point as a lamp that was never asked to sort and sorted at its first hit.
    const plain=heart(),other=pointerLightScene(plain.scene);expect(other.hit(plain.organ,plain.meshes,view(),0,0)).toEqual(hit);
    expect(other.sorted(plain.meshes)).toBe(true);expect(other.sort(plain.organ,plain.meshes)).toBe(false);
  });
  it('is sorted for the meshes it was given and no others: a mesh more, or another in its place, is to be sorted again',()=>{
    const {scene,organ,meshes}=heart(),lamp=pointerLightScene(scene);lamp.sort(organ,meshes);
    const more=new Mesh(new BoxGeometry(20,20,20));more.position.set(0,0,60);organ.add(more);scene.updateMatrixWorld(true);
    expect(lamp.sorted([...meshes,more])).toBe(false);expect(lamp.sorted([more])).toBe(false);expect(lamp.sorted(meshes)).toBe(true);
    expect(lamp.sort(organ,[...meshes,more])).toBe(true);expect(lamp.sorted([...meshes,more])).toBe(true);expect(lamp.sorted(meshes)).toBe(false);
    // The new mesh stands in front of the old one's face: it is the one met now.
    expect(lamp.hit(organ,[...meshes,more],view(),0,0)![2]).toBeCloseTo(70,3);
    // Taken down, nothing is sorted.
    lamp.dispose();expect(lamp.sorted([...meshes,more])).toBe(false);
  });
  it('adds no lamp to the scene until it is first lit, and hides it from the renderer at level 0',()=>{
    const {scene,organ}=heart(),lamp=pointerLightScene(scene),before=scene.children.length;
    lamp.show(0,[0,0,30],organ,still,0,view());
    expect(scene.children.length).toBe(before);expect(lamp.lamp()).toBeNull();
    lamp.show(1,[0,0,30],organ,still,0,view());
    expect(scene.children.length).toBe(before+1);expect(lamp.lamp()!.visible).toBe(true);
    lamp.show(0,null,organ,still,0,view());
    expect(lamp.lamp()!.visible).toBe(false);expect(scene.children.length).toBe(before+1);
    lamp.dispose();expect(scene.children.length).toBe(before);
  });
  it('stands the lamp off the lit point toward the eye, and lays the stated level on that point',()=>{
    const {scene,organ}=heart(),lamp=pointerLightScene(scene);
    lamp.show(1,[0,0,30],organ,still,0,view());
    const l=lamp.lamp()!;
    expect(l.position.toArray()).toEqual([0,0,30+TISSUE_LIGHT.liftMm]);
    // Light on the point under the lamp: strength over the square of the distance.
    expect(l.intensity/TISSUE_LIGHT.liftMm**2).toBeCloseTo(TISSUE_LIGHT.level,12);
    expect(l.distance).toBe(TISSUE_LIGHT.reachMm);expect(l.decay).toBe(2);
    lamp.show(.5,[0,0,30],organ,still,0,view());
    expect(l.intensity/TISSUE_LIGHT.liftMm**2).toBeCloseTo(TISSUE_LIGHT.level/2,12);
  });
  it('follows the beat: the lit point is moved as the heart moves it',()=>{
    const {scene,organ}=heart(),lamp=pointerLightScene(scene);
    const beat=(p:Vector3,s:number,out:Vector3)=>out.copy(p).multiplyScalar(1-.1*s);
    lamp.show(1,[0,0,30],organ,beat,1,view());
    expect(lamp.lamp()!.position.z).toBeCloseTo(27+TISSUE_LIGHT.liftMm,9);
  });
});
