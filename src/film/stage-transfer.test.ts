import {describe,expect,it} from 'vitest';
import * as T from 'three';
import witness from '../../cut/F05-WITNESS.json';
import {config,demo,screenPath} from '../app/routes';
import {readPinnedExterior} from '../engine/registration/read-atlas.mjs';
import {deformPoint} from '../world/heart/beat';
import {SceneCore} from '../core/SceneCore';
import {namedStream} from '../core/sampling';
import {inside,verifyRegistration,type Rect} from './stage-layout';
import {transferFrames,transferProgress} from './stage-transfer';
import {createStageTransferStudy} from './stage-scene';
import {openPrivateFilm} from './private-entry';

const rect=([x,y,w,h]:number[])=>({x,y,w,h}),size=([w,h]:number[])=>({w,h});
function inputs(v:typeof witness.visits[number]){
  const shared={caseId:witness.caseId,viewport:size(v.view)};
  return {a:{...shared,card:rect(v.card),emblem:rect(v.emblem),interior:rect(v.interior)},
    b:{...shared,canvas:rect(v.canvas),buffer:size(v.buffer)}};
}
const original=readPinnedExterior(),ids=new Set<number>(original.indices);
const project=(p:T.Vector3,cam:T.Camera,r:Rect)=>{
  p.project(cam);return [r.x+(1+p.x)*r.w/2,r.y+(1-p.y)*r.h/2];
};
// Run SceneCore.draw's real neutral visitor view setup; recording calls only.
function neutral(buffer:{w:number;h:number}){
  const cam=new T.PerspectiveCamera(config.camera.fovDeg.max,buffer.w/buffer.h,1,1600);
  const host={fixture:{update(){}},sampleCount:()=>1,camera:cam,fieldWidthMm:null,...buffer,
    center:new T.Vector3(),viewElevation:0,azimuth:0,quad:{},accumulate:{uniforms:{weight:{value:0}}},
    renderer:{info:{reset(){}},clear(){},setRenderTarget(){},render(){}}};
  Reflect.apply(SceneCore.prototype.draw,host,[839]);cam.updateMatrixWorld();return cam;
}
describe('private Wren F-05 transfer; no renderer',()=>{
  it('uses the real selected destination, timeline and motion boundaries; never authorizes a picture',()=>{
    expect(demo.data).toBe('wren');expect(demo.id).toBe(witness.caseId);expect(screenPath(demo.opensOn,demo)).toBe(witness.href);
    expect(transferFrames).toEqual({first:675,release:720,contact:839});
    const s=openPrivateFilm(null as unknown as HTMLCanvasElement);
    for(let i=675;i<=839;i++){
      const r=s.dispatch({frame:i,purpose:'private-blockout',output:'atlas-frame'});
      expect(r.drawn).toBe(false);expect(r.reasons).toContain('card-to-atlas-flight');expect(r.reasons).toContain('stage-contact');
    }s.dispose();
    const boundaries=[720,720+119*150/1100,720+119*800/1100,839],h=.001;
    for(const [i,f] of boundaries.entries()){
      const u=transferProgress(f);
      if(i===0||i===3)expect(u-transferProgress(f-h)).toBeLessThan(1e-6);
      if(i!==3){
        const left=(u-transferProgress(f-h))/h,right=(transferProgress(f+h)-u)/h;
        expect(Math.abs(left-right)).toBeLessThan(1e-5);
        if(i!==0)expect(left).toBeGreaterThan(0);
      }
    }
    for(let i=720;i<839;i++)expect(transferProgress(i+1)).toBeGreaterThan(transferProgress(i));
  });
  it('rejects mismatched cases, viewports, clipped geometry and zero backing stores',()=>{
    const {a,b}=inputs(witness.visits[0]);
    for(const bad of [{...b,caseId:'wrong'},{...b,viewport:{w:900,h:900}},{...b,canvas:{...b.canvas,x:-20}},
      {...b,buffer:{w:0,h:0}}])expect(()=>verifyRegistration(a,bad)).toThrow();
    expect(()=>verifyRegistration({...a,interior:{...a.interior,w:400}},b)).toThrow();
  });
  for(const v of witness.visits)it('registers the actual mesh to independent '+v.view.join('×')+' bounds in any seek order',()=>{
    const {a,b}=inputs(v),study=createStageTransferStudy(a,b),stage=neutral(b.buffer),screen={x:0,y:0,...a.viewport};
    try{
      expect(inside(a.emblem,rect(v.gallery))).toBe(true);
      const mesh=study.scene.getObjectByName('Fused epicardium and outflow walls') as T.Mesh<T.BufferGeometry,T.MeshPhysicalMaterial>;
      const shader={uniforms:{} as Record<string,{value:T.Vector2}>,vertexShader:'',fragmentShader:''};
      Reflect.apply(mesh.material.onBeforeCompile,mesh.material,[shader]);const uniform=shader.uniforms.heartSignal.value;
      const scale=config.heart.lengthMm/120*Math.min(1,stage.aspect/.79),pt=new T.Vector3();
      const frames=Array.from({length:165},(_,i)=>675+i),snapshot=()=>[...study.camera.projectionMatrix.elements,uniform.x,uniform.y];
      let maxContact=0,maxRadius=0;
      const truth=frames.map(f=>{
        const row=study.seek(f);expect(row.vertexCount).toBe(74734);
        if([675,719,720,721,780,838,839].includes(f)){
          let l=Infinity,r=-Infinity,t=Infinity,bt=-Infinity,sl=Infinity,sr=-Infinity,st=Infinity,sb=-Infinity;
          for(const i of ids){
            pt.fromArray(original.positions,i*3);deformPoint(pt,config.heart.beat,{vent:uniform.x,atrial:uniform.y},pt).multiplyScalar(scale);
            const [sx,sy]=project(pt.clone(),stage,b.canvas),[x,y]=project(pt,study.camera,screen);
            l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);bt=Math.max(bt,y);
            sl=Math.min(sl,sx);sr=Math.max(sr,sx);st=Math.min(st,sy);sb=Math.max(sb,sy);
            if(f<=720)maxRadius=Math.max(maxRadius,Math.hypot(x-a.interior.x-a.interior.w/2,y-a.interior.y-a.interior.h/2));
            if(f===839)maxContact=Math.max(maxContact,Math.abs(sx-x),Math.abs(sy-y));
          }
          const mix=transferProgress(f),u=1-mix,stageDiag=Math.hypot(sr-sl,sb-st);
          expect((l+r)/2).toBeCloseTo(u*(a.interior.x+a.interior.w/2)+mix*(sl+sr)/2,8);
          expect((t+bt)/2).toBeCloseTo(u*(a.interior.y+a.interior.h/2)+mix*(st+sb)/2,8);
          expect(Math.hypot(r-l,bt-t)).toBeCloseTo(33**u*stageDiag**mix,8);
          if(f<=720){expect((l+r)/2).toBeCloseTo(a.interior.x+a.interior.w/2,9);
            expect((t+bt)/2).toBeCloseTo(a.interior.y+a.interior.h/2,9);}
          if(f===839){expect(inside({x:l,y:t,w:r-l,h:bt-t},b.canvas)).toBe(true);
            expect(row.pose).toEqual({phase:'contact',progress:1,scale:1,tx:0,ty:0});
            console.info(v.view.join('x'),'contact bounds',[l,t,r-l,bt-t]);}
          expect(inside({x:l,y:t,w:r-l,h:bt-t},screen)).toBe(true);
        }
        return snapshot();
      });
      const shuffled=[...frames],rng=namedStream(config.seed,'F-05');
      for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
      for(const f of [...frames.toReversed(),...shuffled]){study.seek(f);expect(snapshot()).toEqual(truth[f-675]);}
      expect(maxRadius).toBeLessThanOrEqual(16.5);expect(maxContact).toBeLessThan(1e-8);
      for(const f of [674,840,719.5,NaN])expect(()=>study.seek(f)).toThrow();
      console.info(v.view.join('x'),'release radius px',maxRadius,'max contact-coordinate error px',maxContact);
    }finally{study.dispose();}
  },60000);
});
