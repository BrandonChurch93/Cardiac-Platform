import {describe,expect,it} from 'vitest';
import {BoxGeometry,Mesh,MeshBasicMaterial,PerspectiveCamera,SphereGeometry,Vector3,type BufferGeometry} from 'three';
import {beatTimes,envelopeKey,envelopeOfEveryVertex,heartEnvelope,shapeKey,type EnvelopeInput,type NdcBox} from './heart-envelope';
import {beatSignals,deformPoint} from '../world/heart/beat';
import config from '../../config/showcase.json';

function view({azimuth=.3,distance=400,aspect=1.6}={}){
  const camera=new PerspectiveCamera(30,aspect,10,3000);
  camera.position.set(distance*Math.sin(azimuth),20,distance*Math.cos(azimuth));camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
  return camera;
}
function body(){
  const a=new Mesh<BufferGeometry>(new SphereGeometry(45,96,64),new MeshBasicMaterial()),b=new Mesh<BufferGeometry>(new BoxGeometry(30,90,30,4,4,4),new MeshBasicMaterial());
  b.position.set(10,-20,5);b.scale.setScalar(1.1);a.updateMatrixWorld(true);b.updateMatrixWorld(true);
  return [a,b];
}
/** Swells and shifts through a beat of 25 frames at 30 a second; the first five frames are the same shape. */
const swell=(p:Vector3,seconds:number,out:Vector3)=>{
  const k=Math.max(0,Math.round(seconds*30)%25-4)/20,s=1-.2*Math.sin(Math.PI*k);
  return out.set(p.x*s+6*k,p.y*(2-s),p.z*s);
};
/** The outline at one time, worked out the plain way. */
function outline(meshes:readonly Mesh<BufferGeometry>[],deform:typeof swell,seconds:number,camera:PerspectiveCamera):NdcBox{
  const box={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity},p=new Vector3();
  for(const mesh of meshes){
    const position=mesh.geometry.getAttribute('position');
    for(let i=0;i<position.count;i++){
      deform(p.fromBufferAttribute(position,i),seconds,p).applyMatrix4(mesh.matrixWorld).project(camera);
      box.minX=Math.min(box.minX,p.x);box.maxX=Math.max(box.maxX,p.x);box.minY=Math.min(box.minY,p.y);box.maxY=Math.max(box.maxY,p.y);
    }
  }
  return box;
}
const union=(boxes:NdcBox[]):NdcBox=>({minX:Math.min(...boxes.map(b=>b.minX)),minY:Math.min(...boxes.map(b=>b.minY)),maxX:Math.max(...boxes.map(b=>b.maxX)),maxY:Math.max(...boxes.map(b=>b.maxY))});
const input=(camera=view(),meshes=body(),deform=swell,times=beatTimes(30,72).times):EnvelopeInput=>({key:envelopeKey(meshes,camera,deform,times),meshes,deform,times,camera});
const beat=(p:Vector3,seconds:number,out:Vector3)=>deformPoint(p,config.heart.beat,beatSignals(seconds,config.heart.beat),out);
const whole=(i:EnvelopeInput)=>{const e=heartEnvelope();expect(e.work(i,Infinity)).toBe(true);return e.read(i.key)!;};

describe('the frames of one beat',()=>{
  it('are every frame the scene draws when a beat is a whole number of frames: 25 at the configured rates',()=>{
    const {times,exact}=beatTimes(config.film.fps,config.heart.beat.restBpm);
    expect(exact).toBe(true);expect(times).toHaveLength(25);expect(times[0]).toBe(0);expect(times[24]).toBeCloseTo(24/30,12);
    // Frame 25 is frame 0 again: the beat's phase at frame n and at frame n+25 is the same.
    for(const n of [0,7,24])expect((n+25)/30*72/60%1).toBeCloseTo(n/30*72/60%1,9);
  });
  it('are 48 even steps, and not called exact, when a beat is not a whole number of frames',()=>{
    const {times,exact}=beatTimes(30,70);
    expect(exact).toBe(false);expect(times).toHaveLength(48);expect(times[47]).toBeCloseTo(47*60/70/48,12);
    expect(beatTimes(0,72)).toEqual({times:[0],exact:false});expect(beatTimes(30,Number.NaN)).toEqual({times:[0],exact:false});
  });
});

describe('the heart\'s envelope',()=>{
  it('holds the outline at every frame of the beat and is the union of them, to rounding',()=>{
    const i=input(),box=whole(i),each=i.times.map(t=>outline(i.meshes,swell,t,i.camera)),all=union(each);
    for(const o of each){
      expect(box.minX).toBeLessThanOrEqual(o.minX+1e-12);expect(box.minY).toBeLessThanOrEqual(o.minY+1e-12);
      expect(box.maxX).toBeGreaterThanOrEqual(o.maxX-1e-12);expect(box.maxY).toBeGreaterThanOrEqual(o.maxY-1e-12);
    }
    // 1e-9 of the canvas half-width: far under the 0.01 CSS px the readout's header allows, at any window size.
    for(const side of ['minX','minY','maxX','maxY'] as const)expect(Math.abs(box[side]-all[side])).toBeLessThan(1e-9);
    // The beat moves the outline, so the envelope is larger than any one frame's.
    expect(box.maxX-box.minX).toBeGreaterThan(each[0].maxX-each[0].minX+1e-3);
  });
  it('holds the outline of the product\'s own beat formula at every frame',()=>{
    const i=input(view(),body(),beat),box=whole(i);
    for(const t of i.times){
      const o=outline(i.meshes,beat,t,i.camera);
      expect(box.minX).toBeLessThanOrEqual(o.minX+1e-12);expect(box.maxX).toBeGreaterThanOrEqual(o.maxX-1e-12);
      expect(box.minY).toBeLessThanOrEqual(o.minY+1e-12);expect(box.maxY).toBeGreaterThanOrEqual(o.maxY-1e-12);
    }
  });
  it('gives the same box worked out in slices as worked out whole, and every slice moves on',()=>{
    const i=input(),e=heartEnvelope();let now=0,calls=0;
    // A clock that says every budget is spent at once: the smallest slices there can be.
    while(!e.work(i,1,()=>now+=10)){calls++;expect(e.read(i.key)).toBeNull();expect(e.done(i.key)).toBe(false);if(calls>100000)throw Error('no progress');}
    expect(calls).toBeGreaterThan(5);expect(e.done(i.key)).toBe(true);expect(e.read(i.key)).toEqual(whole(i));
  });
  // THE BOUND HOLDS (lead, 10:56 AM MT, 5 December 2026: "A named bound must hold. A clock read at every cell").
  it('looks at the clock at every cell: the smallest slice there can be is one cell, of the shape and of the view alike',()=>{
    const i=input(),e=heartEnvelope();let now=0,slices=1;
    while(!e.work(i,1,()=>now+=10))slices++;
    // Each cell is worked once for the shape and once for the view; a slice that worked more than one cell would leave fewer slices.
    expect(slices).toBeGreaterThanOrEqual(2*e.cost().cells);
    expect(e.read(i.key)).toEqual(whole(i));
  });
  it('a slice runs past its budget by one cell\'s work at most, on a clock that only the work moves',()=>{
    // The clock goes on by MS_A_VERTEX at every vertex moved and at nothing else.
    const MS_A_VERTEX=.001,BUDGET_MS=8;let now=0;
    const costly=(p:Vector3,seconds:number,out:Vector3)=>{now+=MS_A_VERTEX;return swell(p,seconds,out);};
    const meshes=body(),camera=view();
    // One cell's work at most: the longest of the smallest slices.
    let cell=0;
    {const i=input(camera,meshes,costly),e=heartEnvelope();
      for(;;){const from=now,done=e.work(i,0,()=>now);cell=Math.max(cell,now-from);if(done)break;}}
    expect(cell).toBeGreaterThan(0);expect(cell).toBeLessThan(BUDGET_MS);
    const i=input(camera,meshes,costly),e=heartEnvelope();let slices=0;
    for(;;){
      const from=now,done=e.work(i,BUDGET_MS,()=>now);slices++;
      expect(now-from).toBeLessThanOrEqual(BUDGET_MS+cell+1e-9);
      if(done)break;
    }
    expect(slices).toBeGreaterThan(1);expect(e.read(i.key)).toEqual(whole(input(camera,meshes)));
  });
  it('is not read for another view, and starts again when the view changes',()=>{
    const a=input(view({azimuth:.3})),b=input(view({azimuth:1.2}),a.meshes),e=heartEnvelope();
    expect(a.key).not.toBe(b.key);expect(e.read(a.key)).toBeNull();
    e.work(a,Infinity);expect(e.read(b.key)).toBeNull();expect(e.done(b.key)).toBe(false);
    let now=0;expect(e.work(b,1,()=>now+=10)).toBe(false);expect(e.read(a.key)).toBeNull();
    e.work(b,Infinity);expect(e.read(b.key)).toEqual(whole(b));expect(e.read(b.key)).not.toEqual(whole(a));
    // The same view asked for again costs nothing: the deform is not called.
    let deforms=0;const counted={...b,deform:(p:Vector3,s:number,o:Vector3)=>{deforms++;return swell(p,s,o);}};
    expect(e.work(counted,Infinity)).toBe(true);expect(deforms).toBe(0);
  });
  it('is the same box as every vertex at every frame, for five views, two beats and a turned mesh',()=>{
    for(const deform of [swell,beat])for(const camera of [view(),view({azimuth:1.2}),view({azimuth:-2.4,aspect:.46}),view({azimuth:3,distance:170}),view({azimuth:.7,distance:900,aspect:2.4})]){
      const meshes=body();meshes[1].rotation.set(.4,.2,-.3);meshes[1].updateMatrixWorld(true);
      const i=input(camera,meshes,deform),plain=envelopeOfEveryVertex(i)!,e=heartEnvelope();
      expect(e.work(i,Infinity)).toBe(true);
      // Not close: the same four numbers. A skipped vertex is proven inside, and the rest go through the same arithmetic.
      expect(e.read(i.key)).toEqual(plain);
      // And it holds the outline at each of the 25 frames, taken one at a time.
      for(const t of i.times){
        const o=outline(i.meshes,deform,t,camera);
        expect(plain.minX).toBeLessThanOrEqual(o.minX+1e-12);expect(plain.maxX).toBeGreaterThanOrEqual(o.maxX-1e-12);
        expect(plain.minY).toBeLessThanOrEqual(o.minY+1e-12);expect(plain.maxY).toBeGreaterThanOrEqual(o.maxY-1e-12);
      }
    }
  });
  it('works only the edge of the outline vertex by vertex, and a second view of the same shape not at all through the beat\'s whole',()=>{
    let deforms=0;const meshes=body(),count=meshes.reduce((n,m)=>n+m.geometry.getAttribute('position').count,0);
    const counted=(p:Vector3,s:number,o:Vector3)=>{deforms++;return swell(p,s,o);};
    const a=input(view(),meshes,counted),e=heartEnvelope();
    e.work(a,Infinity);
    // The shape costs every vertex at each of the 21 shapes of this beat (25 frames, the first five alike), once.
    const shape=deforms;expect(shape).toBeGreaterThanOrEqual(21*count);
    expect(e.cost().times).toBe(21);expect(e.cost().exact).toBeLessThan(.35*21*count);
    // Another view of the same shape: only cells at the edge.
    deforms=0;const b={...input(view({azimuth:2}),meshes,counted)};
    expect(e.shaped(b.key)).toBe(true);expect(e.done(b.key)).toBe(false);
    e.work(b,Infinity);
    expect(deforms).toBeLessThan(.35*21*count);expect(e.read(b.key)).toEqual(envelopeOfEveryVertex(b));
    // The same view again: nothing.
    deforms=0;expect(e.work(b,Infinity)).toBe(true);expect(deforms).toBe(0);
  });
  it('starts the shape again when the beat changes, though the view and the meshes do not',()=>{
    const meshes=body(),camera=view(),a=input(camera,meshes,swell),e=heartEnvelope();
    e.work(a,Infinity);
    const stronger=(p:Vector3,s:number,o:Vector3)=>swell(p,s,o).multiplyScalar(1.1),b=input(camera,meshes,stronger);
    expect(b.key).not.toBe(a.key);expect(e.shaped(b.key)).toBe(false);expect(e.read(b.key)).toBeNull();
    e.work(b,Infinity);expect(e.read(b.key)).toEqual(envelopeOfEveryVertex(b));expect(e.read(b.key)).not.toEqual(envelopeOfEveryVertex(a));
  });
  it('has a key that follows the view, the window\'s shape, the meshes, where they stand, and the beat',()=>{
    const meshes=body(),camera=view(),times=beatTimes(30,72).times,key=envelopeKey(meshes,camera,swell,times);
    expect(envelopeKey(meshes,camera,swell,times)).toBe(key);expect(envelopeKey(meshes,camera,beat,times)).not.toBe(key);
    expect(envelopeKey(meshes,camera,swell,beatTimes(30,70).times)).not.toBe(key);
    expect(envelopeKey(meshes,view({aspect:.5}),swell,times)).not.toBe(key);expect(envelopeKey(meshes,view({distance:300}),swell,times)).not.toBe(key);
    expect(envelopeKey(meshes.slice(0,1),camera,swell,times)).not.toBe(key);
    // The shape's part of the key is the same from every view and wherever the meshes stand.
    const shape=shapeKey(meshes,swell,times);expect(key.startsWith(shape+'@')).toBe(true);expect(envelopeKey(meshes,view({azimuth:2}),swell,times).startsWith(shape+'@')).toBe(true);
    meshes[1].position.x+=1;meshes[1].updateMatrixWorld(true);
    expect(envelopeKey(meshes,camera,swell,times)).not.toBe(key);expect(shapeKey(meshes,swell,times)).toBe(shape);
  });
  it('leaves out what is behind the camera, and is null when nothing is in front of it',()=>{
    const meshes=body(),camera=view({distance:20}),i=input(camera,meshes),box=whole(i);
    expect([box.minX,box.minY,box.maxX,box.maxY].every(Number.isFinite)).toBe(true);
    const away=view();away.position.set(0,0,-5000);away.lookAt(0,0,-9000);away.updateMatrixWorld(true);
    const none=input(away,meshes),e=heartEnvelope();
    expect(e.work(none,Infinity)).toBe(true);expect(e.done(none.key)).toBe(true);expect(e.read(none.key)).toBeNull();
    const empty={...i,key:'empty',meshes:[]};expect(e.work(empty,Infinity)).toBe(true);expect(e.read('empty')).toBeNull();
  });
  it('writes nothing to the camera or the meshes',()=>{
    const i=input(),before=JSON.stringify([i.camera.matrixWorld.elements,i.camera.projectionMatrix.elements,i.meshes.map(m=>[m.matrixWorld.elements,Array.from(m.geometry.getAttribute('position').array as Float32Array)])]);
    whole(i);
    expect(JSON.stringify([i.camera.matrixWorld.elements,i.camera.projectionMatrix.elements,i.meshes.map(m=>[m.matrixWorld.elements,Array.from(m.geometry.getAttribute('position').array as Float32Array)])])).toBe(before);
  });
});

describe('the balls that hold the heart through the whole beat',()=>{
  it('are not given before the shape is worked out, nor for another shape; then every vertex at every time is inside one of its mesh\'s',()=>{
    const i=input(),e=heartEnvelope();let now=0;
    expect(e.whole(i.key)).toBeNull();expect(e.work(i,1,()=>now+=10)).toBe(false);expect(e.whole(i.key)).toBeNull();
    expect(e.work(i,Infinity)).toBe(true);
    const balls=e.whole(i.key)!;expect(balls).toHaveLength(i.meshes.length);
    const p=new Vector3();let worst=-Infinity;
    i.meshes.forEach((mesh,m)=>{
      const position=mesh.geometry.getAttribute('position'),b=balls[m];expect(b.length%4).toBe(0);expect(b.length).toBeGreaterThan(0);
      for(let v=0;v<position.count;v+=7)for(const seconds of i.times){
        swell(p.fromBufferAttribute(position,v),seconds,p);let near=Infinity;
        for(let k=0;k<b.length;k+=4)near=Math.min(near,Math.hypot(p.x-b[k],p.y-b[k+1],p.z-b[k+2])-b[k+3]);
        worst=Math.max(worst,near);
      }
    });
    expect(worst).toBeLessThanOrEqual(0);
    const other=input(view(),body(),beat);expect(e.whole(other.key)).toBeNull();
    // Another view of the same shape: the same balls.
    expect(e.whole(input(view({azimuth:1.2}),i.meshes).key)).toEqual(balls);
  });
});

/** Lead, 8:54 AM MT, 5 December 2026, of the hand's grab: "What serves at the press: the present view's box; else the last box the
 * scene held, if the layers are the same; else one measure, as today." `kept` is that second box. */
describe('the last box held',()=>{
  it('is none before any view is finished, and none while the first is being worked',()=>{
    const a=input(),e=heartEnvelope();let now=0;
    expect(e.kept(a.key)).toBeNull();
    expect(e.work(a,1,()=>now+=10)).toBe(false);expect(e.kept(a.key)).toBeNull();
  });
  it('is the finished view\'s own box, and stays that box while another view of the same meshes is worked',()=>{
    const a=input(view({azimuth:.3})),b=input(view({azimuth:1.2}),a.meshes),e=heartEnvelope();
    e.work(a,Infinity);const first=whole(a);expect(e.kept(a.key)).toEqual(first);
    let now=0;expect(e.work(b,1,()=>now+=10)).toBe(false);
    // The new view has no box yet; the last one held is still given, for either key: the meshes are the same.
    expect(e.read(b.key)).toBeNull();expect(e.read(a.key)).toBeNull();expect(e.kept(b.key)).toEqual(first);expect(e.kept(a.key)).toEqual(first);
    // And when the new view is finished, it is the last one held.
    e.work(b,Infinity);expect(e.kept(b.key)).toEqual(whole(b));expect(e.kept(b.key)).not.toEqual(first);
  });
  it('is not given for other meshes: a layer more, a layer fewer or another mesh in its place',()=>{
    const meshes=body(),camera=view(),a=input(camera,meshes),e=heartEnvelope();
    e.work(a,Infinity);expect(e.kept(a.key)).not.toBeNull();
    const more=[...meshes,new Mesh<BufferGeometry>(new BoxGeometry(8,8,8),new MeshBasicMaterial())];more[2].updateMatrixWorld(true);
    for(const other of [more,[meshes[0]],[meshes[0],more[2]]])expect(e.kept(input(camera,other).key)).toBeNull();
    // Nor after the work for the other meshes has begun, nor once they have their own.
    const b=input(camera,more);let now=0;expect(e.work(b,1,()=>now+=10)).toBe(false);expect(e.kept(b.key)).toBeNull();
    e.work(b,Infinity);expect(e.kept(b.key)).toEqual(whole(b));expect(e.kept(a.key)).toBeNull();
  });
  it('is given across a change of the beat alone: the layers are the same',()=>{
    const meshes=body(),camera=view(),a=input(camera,meshes,swell),e=heartEnvelope();
    e.work(a,Infinity);
    const stronger=(p:Vector3,s:number,o:Vector3)=>swell(p,s,o).multiplyScalar(1.1),b=input(camera,meshes,stronger);
    expect(e.read(b.key)).toBeNull();expect(e.kept(b.key)).toEqual(whole(a));
  });
  it('a view with nothing in front of the eye leaves the last box held as it was',()=>{
    const meshes=body(),a=input(view(),meshes),e=heartEnvelope();
    e.work(a,Infinity);const first=whole(a);
    const behind=new PerspectiveCamera(30,1.6,10,3000);behind.position.set(0,0,400);behind.lookAt(0,0,800);behind.updateMatrixWorld(true);
    const b=input(behind,meshes);e.work(b,Infinity);
    expect(e.done(b.key)).toBe(true);expect(e.read(b.key)).toBeNull();expect(e.kept(b.key)).toEqual(first);
  });
  it('is a copy: writing to what was given changes nothing kept',()=>{
    const a=input(),e=heartEnvelope();e.work(a,Infinity);
    const given=e.kept(a.key)!;given.minX=99;expect(e.kept(a.key)).toEqual(whole(a));
  });
});
