import {describe,expect,it} from 'vitest';
import {BoxGeometry,Group,Mesh,PerspectiveCamera,Scene,SphereGeometry,Vector3} from 'three';
import {hitTissue,hitTriangle,tissueGrid,type Point} from './tissue-hit';
import {TISSUE_LIGHT,organNormalAt,organTriangles,pointerLightScene} from './pointer-light-scene';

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
  it('names the triangle it met: the one that gives the same distance when tried by itself',()=>{
    const triangles=ball(40,[5,-3,8]),grid=tissueGrid(triangles)!,next=seeded(11);let hits=0;
    for(let i=0;i<200;i++){
      const origin:Point=[(next()-.5)*400,(next()-.5)*400,(next()-.5)*400],direction:Point=[5-origin[0]+(next()-.5)*60,-3-origin[1]+(next()-.5)*60,8-origin[2]+(next()-.5)*60];
      const got=hitTissue(grid,origin,direction);
      if(!got)continue;
      hits++;expect(Number.isInteger(got.triangle)).toBe(true);expect(hitTriangle(triangles,got.triangle,origin,direction)).toBe(got.along);
    }
    expect(hits).toBeGreaterThan(100);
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

// Lead, 8:54 AM MT, 5 December 2026: "the plane comes from the surface's smoothed normal at the point met, not from the one
// triangle". 10:32 AM MT: "the mesh's own normals blended at the point met will do; the beat's change not followed: PROVISIONAL,
// look sample. Its test says there is no jump across an edge or at a vertex."
describe('the surface\'s smoothed normal at the point met',()=>{
  const view=()=>{const camera=new PerspectiveCamera(30,1,1,1600);camera.position.set(0,0,400);camera.lookAt(0,0,0);camera.updateMatrixWorld();return camera;};
  const degrees=(a:Point,b:Point)=>Math.acos(Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2]))*180/Math.PI;
  const unit=(p:readonly number[]):Point=>{const l=Math.hypot(p[0]!,p[1]!,p[2]!);return [p[0]!/l,p[1]!/l,p[2]!/l];};
  // A coarse ball: its flat faces stand 30 and 22.5 degrees apart, so one triangle's own normal jumps by many degrees at an edge.
  const SEGMENTS=12,RINGS=8,RADIUS=40;
  function coarse(){
    const scene=new Scene(),organ=new Group(),mesh=new Mesh(new SphereGeometry(RADIUS,SEGMENTS,RINGS));
    // Turned so that no edge of the ball lies along the walk, and stood off the organ's middle.
    organ.rotation.set(.3,.2,.1);organ.scale.setScalar(1.25);mesh.rotation.set(.4,.9,.2);mesh.position.set(3,-2,1);
    organ.add(mesh);scene.add(organ);scene.updateMatrixWorld(true);
    return {scene,organ,mesh,meshes:[mesh],centre:[3,-2,1] as Point};
  }
  it('does not jump across an edge: along a walk over many faces, each step turns it by a small part of what a face turns',()=>{
    const {scene,organ,meshes,centre}=coarse(),lamp=pointerLightScene(scene),camera=view();
    let before:Point|null=null,most=0,flatMost=0,flatBefore:Point|null=null,crossed=0,triangleBefore=-1,worst=0;
    const triangles=organTriangles(organ,meshes),grid=tissueGrid(triangles)!;
    const STEPS=800;
    for(let i=0;i<=STEPS;i++){
      const x=-.2+.4*i/STEPS,y=.07+.11*i/STEPS,rest=lamp.hit(organ,meshes,camera,x,y)!,normal=lamp.normal()!;
      expect(rest).not.toBeNull();expect(normal).not.toBeNull();expect(Math.hypot(...normal)).toBeCloseTo(1,9);
      // The true ball's normal at the point: straight out from its middle.
      worst=Math.max(worst,degrees(normal,unit([rest[0]-centre[0],rest[1]-centre[1],rest[2]-centre[2]])));
      // The same ray's triangle and that triangle's own flat normal, for the comparison.
      const eye=organ.worldToLocal(new Vector3(0,0,400)),through=organ.worldToLocal(new Vector3(x,y,.5).unproject(camera)).sub(eye);
      const met=hitTissue(grid,[eye.x,eye.y,eye.z],[through.x,through.y,through.z])!,c=triangles.subarray(met.triangle*9,met.triangle*9+9);
      const flat=unit(new Vector3(c[3]!-c[0]!,c[4]!-c[1]!,c[5]!-c[2]!).cross(new Vector3(c[6]!-c[0]!,c[7]!-c[1]!,c[8]!-c[2]!)).toArray());
      if(before){most=Math.max(most,degrees(before,normal));flatMost=Math.max(flatMost,degrees(flatBefore!,flat));if(met.triangle!==triangleBefore)crossed++;}
      before=normal;flatBefore=flat;triangleBefore=met.triangle;
    }
    // The walk crossed edges, and there the flat normal jumped by many degrees; the blended one never turned by a degree in a step.
    expect(crossed).toBeGreaterThan(4);expect(flatMost).toBeGreaterThan(15);expect(most).toBeLessThan(1);
    // And it stays near the true surface's normal, where a flat face is up to half a face's turn away.
    expect(worst).toBeLessThan(6);
  });
  it('does not jump at a vertex: the points all round a corner of the mesh have the corner\'s own normal, to a degree',()=>{
    const {organ,mesh,meshes}=coarse(),triangles=organTriangles(organ,meshes),position=mesh.geometry.attributes.position!,index=mesh.geometry.index!;
    // A corner on the ball's side, and every triangle that has it.
    const at=3*(SEGMENTS+1)+4,corner=new Vector3().fromBufferAttribute(position,at);
    organ.worldToLocal(mesh.localToWorld(corner));
    const own=unit(organ.worldToLocal(mesh.localToWorld(new Vector3())).multiplyScalar(-1).add(corner).toArray());
    let around=0;
    for(let t=0;t<index.count/3;t++){
      const ids=[index.getX(t*3),index.getX(t*3+1),index.getX(t*3+2)];
      if(!ids.includes(at))continue;
      around++;
      // A point of this triangle a hair from the corner, toward the triangle's middle.
      const c=triangles.subarray(t*9,t*9+9),mid=[(c[0]!+c[3]!+c[6]!)/3,(c[1]!+c[4]!+c[7]!)/3,(c[2]!+c[5]!+c[8]!)/3];
      const near:Point=[corner.x+(mid[0]!-corner.x)*.01,corner.y+(mid[1]!-corner.y)*.01,corner.z+(mid[2]!-corner.z)*.01];
      expect(degrees(organNormalAt(organ,meshes,triangles,t,near)!,own)).toBeLessThan(1);
      expect(degrees(organNormalAt(organ,meshes,triangles,t,[corner.x,corner.y,corner.z])!,own)).toBeLessThan(1e-3);
    }
    expect(around).toBeGreaterThanOrEqual(5);
  });
  it('is the normal of the shape as it stands in the heart: a ball drawn out along one axis has an egg\'s normals',()=>{
    const scene=new Scene(),organ=new Group(),mesh=new Mesh(new SphereGeometry(30,48,32));
    const drawn:Point=[1,1.5,.7];mesh.scale.set(...drawn);organ.add(mesh);scene.add(organ);scene.updateMatrixWorld(true);
    const lamp=pointerLightScene(scene),camera=view();let tried=0;
    for(const [x,y] of [[.05,.1],[-.1,.15],[.12,-.2],[-.08,-.12],[0,.25]] as const){
      const rest=lamp.hit(organ,[mesh],camera,x,y)!,normal=lamp.normal()!;
      // On x²/a²+y²/b²+z²/c²=1 the normal runs along (x/a², y/b², z/c²).
      expect(degrees(normal,unit([rest[0]/drawn[0]**2,rest[1]/drawn[1]**2,rest[2]/drawn[2]**2]))).toBeLessThan(2);tried++;
    }
    expect(tried).toBe(5);
  });
  it('counts the triangles as the sort counts them, through every drawn mesh, with or without an index',()=>{
    const scene=new Scene(),organ=new Group(),first=new Mesh(new BoxGeometry(10,10,10)),second=new Mesh(new SphereGeometry(30,24,16).toNonIndexed());
    first.position.set(0,80,0);organ.add(first,second);scene.add(organ);scene.updateMatrixWorld(true);
    const lamp=pointerLightScene(scene),rest=lamp.hit(organ,[first,second],view(),.05,.05)!;
    // The ray meets the ball, the second mesh: its normal runs straight out from the ball's middle.
    expect(degrees(lamp.normal()!,unit(rest))).toBeLessThan(2);
  });
  it('falls back to the triangle\'s own normal for a mesh with no normals, and is null with no triangle met',()=>{
    const scene=new Scene(),organ=new Group(),g=new BoxGeometry(60,60,60);g.deleteAttribute('normal');
    const mesh=new Mesh(g);organ.add(mesh);scene.add(organ);scene.updateMatrixWorld(true);
    const lamp=pointerLightScene(scene);
    expect(lamp.normal()).toBeNull();
    expect(lamp.hit(organ,[mesh],view(),0,0)).not.toBeNull();expect(degrees(lamp.normal()!,[0,0,1])).toBeLessThan(1e-6);
    expect(lamp.hit(organ,[mesh],view(),.99,.99)).toBeNull();expect(lamp.normal()).toBeNull();
    const triangles=organTriangles(organ,[mesh]);
    expect(organNormalAt(organ,[mesh],triangles,-1,[0,0,0])).toBeNull();expect(organNormalAt(organ,[mesh],triangles,triangles.length/9,[0,0,0])).toBeNull();
  });
});
