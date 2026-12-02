import {expect,it} from 'vitest';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {config} from '../app/routes';
import {makeAtlasHeart} from '../world/heart';
import {readPinnedExterior} from '../engine/registration/read-atlas.mjs';
import {deformPoint} from '../world/heart/beat';
import receipt from '../../cut/F05-WITNESS.json';
import {createStageTransferStudy} from './stage-scene';
import {createStageDepthStudy} from './stage-depth';

const original=readPinnedExterior(),ids=[...new Set<number>(original.indices)];
const rect=([x,y,w,h]:number[])=>({x,y,w,h}),size=([w,h]:number[])=>({w,h});
it('finds only registered atlas meshes in the visitor fixture; no support surface',()=>{
  const scene=new T.Scene(),atlas=makeAtlasHeart(T,scene,config);
  try{
    const raw=readFileSync('src/world/heart/cardiac-atlas.glb');
    const glb=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));
    const all:string[]=[],visible:string[]=[];
    scene.traverse(o=>{if(o instanceof T.Mesh)all.push(o.name);});
    scene.traverseVisible(o=>{if(o instanceof T.Mesh)visible.push(o.name);});
    expect(all.sort()).toEqual(glb.meshes.map((m:{name:string})=>m.name).sort());
    expect(visible).toEqual(['Fused epicardium and outflow walls']);
  }finally{atlas.dispose();}
});
for(const m of receipt.visits)it('proves finite-face contact and registration without drawing: '+m.view.join('x'),()=>{
  const {w,h}=size(m.view),shared={caseId:receipt.caseId,viewport:{w,h}};
  const a={...shared,card:rect(m.card),emblem:rect(m.emblem),interior:rect(m.interior)};
  const b={...shared,canvas:rect(m.canvas),buffer:size(m.buffer)};
  const physical=createStageDepthStudy(a,b),old=createStageTransferStudy(a,b);
  try{
    const shell=(s:T.Scene)=>s.getObjectByName('Fused epicardium and outflow walls') as T.Mesh<T.BufferGeometry,T.MeshPhysicalMaterial>;
    const moving=shell(physical.scene),neutral=shell(old.scene),shader={uniforms:{} as Record<string,{value:T.Vector2}>,vertexShader:'',fragmentShader:''};
    Reflect.apply(moving.material.onBeforeCompile,moving.material,[shader]);const uniform=shader.uniforms.heartSignal.value;
    const faces=physical.getSupport(),plane=faces[0].getPlane(new T.Plane()),temp=new T.Vector3(),p=new T.Vector3(),s=new T.Vector3(),v=new T.Vector3();
    expect(plane.normal.distanceTo(new T.Vector3(0,1,0))).toBeLessThan(1e-14);
    physical.getSupport()[0].a.setScalar(1e6);expect(physical.getSupport()).toEqual(faces);
    let before=Infinity,endErr=0,extentErr=0,parallax=0,old814=Infinity,actual814=0,release=0,releaseZ=0,peakGap=0,at838=0,maxClipZ=0;
    let contactId=-1,point:T.Vector3|undefined;
    const transcript:number[][]=[];
    const stamp=(r:ReturnType<typeof physical.seek>)=>[r.clearanceMm,...r.lowestMm,...physical.carrier.matrixWorld.elements,
      ...physical.camera.matrixWorld.elements,...physical.camera.projectionMatrix.elements];
    for(let frame=675;frame<=839;frame++){
      const r=physical.seek(frame);old.seek(frame);transcript.push(stamp(r));
      const pulse={vent:uniform.x,atrial:uniform.y};
      const bounds=new T.Box2(),priorBounds=new T.Box2(),px=new T.Vector2();
      let minimum=Infinity,nearestId=-1;
      for(const i of ids){
        p.fromArray(original.positions,i*3);deformPoint(p,config.heart.beat,pulse,p);
        v.copy(p).applyMatrix4(moving.matrixWorld);
        const dist=plane.distanceToPoint(v);
        if(dist<minimum){minimum=dist;nearestId=i;if(frame===839)point=v.clone();}
        s.copy(p).applyMatrix4(neutral.matrixWorld);
        if(frame===814)old814=Math.min(old814,plane.distanceToPoint(s));
        s.project(old.camera);v.project(physical.camera);
        maxClipZ=Math.max(maxClipZ,Math.abs(v.z));
        bounds.expandByPoint(px.set((1+v.x)*w/2,(1-v.y)*h/2));
        priorBounds.expandByPoint(px.set((1+s.x)*w/2,(1-s.y)*h/2));
        const delta=Math.max(Math.abs(s.x-v.x)*w/2,Math.abs(s.y-v.y)*h/2);
        if(frame<=720||frame===839)endErr=Math.max(endErr,delta);
        if(frame===780)parallax=Math.max(parallax,delta);
      }
      extentErr=Math.max(extentErr,bounds.min.distanceTo(priorBounds.min),bounds.max.distanceTo(priorBounds.max));
      expect(minimum).toBeCloseTo(r.clearanceMm,10);
      peakGap=Math.max(peakGap,minimum);
      if(frame<839)before=Math.min(before,minimum);else{
        expect(Math.abs(minimum)).toBeLessThan(1e-10);expect(r.overPrivateFace).toBe(true);
        expect(physical.carrier.matrixWorld.elements).toEqual(new T.Matrix4().elements);
        contactId=nearestId;
      }
      if(frame===720){release=minimum;releaseZ=physical.carrier.position.z;}
      if(frame===814)actual814=minimum;
      if(frame===838)at838=minimum;
    }
    // Signed vertex distances bound every point of each indexed flat triangle;
    // certify an actual indexed tissue vertex reaches a point on a FINITE triangle.
    expect(ids.length).toBe(74734);expect(original.indices.includes(contactId)).toBe(true);
    const onFace=Math.min(...faces.map(t=>t.closestPointToPoint(point!,temp).distanceTo(point!)));
    expect(onFace).toBeLessThan(1e-10);
    // The independently witnessed slot coincides with the canvas. Resolve
    // the current CSS border-box rule, not a fictional 3D ring or pixel read.
    const css=readFileSync('src/ui/room.module.css','utf8');
    const ring=css.match(/\.stageSlot::after\{([^}]+)\}/g);expect(ring).toHaveLength(1);
    const percentage=(prop:string)=>Number(ring![0].match(new RegExp(prop+':([.\\d]+)%'))![1])/100;
    expect(css).toContain('.product *:after{box-sizing:border-box}');
    const ringTop=b.canvas.y+b.canvas.h*(1-percentage('bottom')-percentage('height'));
    const terminalPxY=(1-point!.clone().project(physical.camera).y)*h/2;
    const aboveRingBoxPx=ringTop-terminalPxY;
    expect(aboveRingBoxPx).toBeGreaterThan(0);expect(maxClipZ).toBeLessThan(1);
    expect(plane.clone().translate(new T.Vector3(0,.25,0)).distanceToPoint(point!)).toBeCloseTo(-.25,10);
    expect(plane.clone().translate(new T.Vector3(0,-.25,0)).distanceToPoint(point!)).toBeCloseTo(.25,10);
    expect(before).toBeGreaterThan(1e-6);expect(releaseZ).toBeGreaterThan(0);
    expect(Math.abs(old814)).toBeLessThan(1e-9);expect(actual814).toBeGreaterThan(.1);
    expect(parallax).toBeGreaterThan(.01);expect(extentErr).toBeLessThan(1e-8);expect(endErr).toBeLessThan(1e-8);
    // 83 is coprime to 165: visit each previously tested frame exactly once.
    for(let i=0;i<165;i++){const j=(83*i+164)%165;expect(stamp(physical.seek(675+j))).toEqual(transcript[j]);}
    for(const n of [674,840,780.5,NaN])expect(()=>physical.seek(n)).toThrow();
    console.info(JSON.stringify({view:m.view,floorY:faces[0].a.y,releaseZ,releaseGap:release,peakGap,before,at838,
      contactId,point:point!.toArray(),onFace,old814,actual814,endErr,extentErr,parallax,ringTop,terminalPxY,aboveRingBoxPx}));
  }finally{old.dispose();physical.dispose();}
},90000);
