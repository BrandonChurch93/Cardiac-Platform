import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import * as T from 'three';
import cfg from '../../../config/showcase.json';
import {readAtlas} from './read-atlas';
import {visitorBeat} from './visitor-profile';
import {historicalBeat,type BeatProfile} from './beat-profile';
import {makeAtlasWith} from './atlas-scene';
import {createHeartFloor} from '../room/heart-floor';

const c=cfg.heart.beat,period=60/c.restBpm,atlas=readFileSync('src/world/heart/cardiac-atlas.glb');
function fixture(profile?:BeatProfile){
  const scene=new T.Scene(),data=readAtlas(T,atlas);
  const body=makeAtlasWith(T,scene,cfg,{profile},{membrane:new T.DataTexture(),vascular:new T.DataTexture()},data);
  const shell=body.organ.getObjectByName('Fused epicardium and outflow walls') as T.Mesh<T.BufferGeometry,T.MeshPhysicalMaterial>;
  return {scene,body,shell,data};
}
// Execute the actual bound vertex function's scalar operations and its
// column-major vec2 rotation. No separately typed copy of the deformation.
function evaluator(src:string){
  const raw=/vec3 heartDeform\(vec3 p\)\{([\s\S]*?)\n\}/.exec(src)![1];
  const js=raw.trim().replace(/\bfloat /g,'let ')
    .replace(/vec2 (\w+)=mat2\(([^;]*)\)\*vec2\(([^;]*)\)\*(\w+);/g,'let $1=rotate([$2],[$3],$4);')
    .replace(/return vec3\(([^;]*)\);/g,'return [$1];');
  const run=new Function('p','heartSignal','heartMechanics','heartSideMm','clamp','smoothstep','mix','sin','cos','rotate',js);
  const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(n,b)),sm=(a:number,b:number,n:number)=>{const u=clamp((n-a)/(b-a),0,1);return u*u*(3-2*u);};
  return (p:T.Vector3,sh:any)=>run(p,sh.heartSignal.value,sh.heartMechanics.value,sh.heartSideMm.value,clamp,sm,
    (a:number,b:number,v:number)=>a+(b-a)*v,Math.sin,Math.cos,([a,b,c,d]:number[],[x,y]:number[],w:number)=>({x:(a*x+c*y)*w,y:(b*x+d*y)*w}));
}
describe('isolated visitor mechanics on the real atlas',()=>{
  it('keeps the default historical and independently matches each bound program to the pin after arbitrary seeks',()=>{
    const keys=[];const reference=new T.Vector3(19,-22,35),answers=[];
    for(const profile of [undefined,visitorBeat]){
      const {body,shell}=fixture(profile);
      try{
        const shader:any={uniforms:{},vertexShader:'#include <beginnormal_vertex>\n#include <begin_vertex>',fragmentShader:''};
        shell.material.onBeforeCompile(shader,{} as T.WebGLRenderer);
        const selected=profile??historicalBeat,gl=evaluator(shader.vertexShader);
        expect(shader.vertexShader.startsWith(selected.beatGLSL)).toBe(true);
        keys.push(shell.material.customProgramCacheKey());
        const positions=shell.geometry.getAttribute('position'),p=new T.Vector3();let maxError=0;
        const pose=(k:number)=>{body.update(k*period/96);return body.pointAtTime(reference,k*period/96).toArray();};
        const first=pose(29);pose(17);pose(88);expect(pose(29)).toEqual(first);answers.push(first);
        for(let i=0;i<96;i++){
          const sec=i*period/96;body.update(sec);
          for(let j=0;j<positions.count;j+=337){p.fromBufferAttribute(positions,j);
            const gpu=gl(p,shader.uniforms),cpu=body.pointAtTime(p,sec);maxError=Math.max(maxError,cpu.distanceTo(new T.Vector3(...gpu)));}
        }expect(maxError).toBeLessThan(1e-6);
      }finally{body.dispose();}
    }expect(keys[1]).not.toBe(keys[0]);expect(answers[1]).not.toEqual(answers[0]);
  });
  it('squeezes, recoils, keeps both ventricles filling to the wrap, and transfers the late kick out of both atria',()=>{
    const {body,data}=fixture(visitorBeat);
    try{
      const cavities=['LV','RV','RA','LA'].map(name=>data.find(x=>x.name===name)!.g);
      const p=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3();
      const volumes=(frame:number)=>cavities.map(g=>{
        const attr=g.getAttribute('position'),index=g.getIndex()!,buf=new Float64Array(3*attr.count);
        for(let j=0;j<attr.count;j++){p.fromBufferAttribute(attr,j);body.pointAtTime(p,frame*period/96,p).toArray(buf,3*j);}
        let total=0;for(let j=0;j<index.count;j+=3){a.fromArray(buf,3*index.getX(j));b.fromArray(buf,3*index.getX(j+1));d.fromArray(buf,3*index.getX(j+2));total+=a.dot(b.cross(d));}
        return Math.abs(total)/6000;
      });
      const peak=volumes(29),end=volumes(0);let last=volumes(44);
      expect(peak[0]).toBeLessThan(.65*end[0]);expect(peak[1]).toBeLessThan(.75*end[1]);
      for(let f=45;f<=96;f++){const next=volumes(f);expect(next[0]).toBeGreaterThan(last[0]);expect(next[1]).toBeGreaterThan(last[1]);
        if(f>=79){expect(next[2]).toBeLessThan(last[2]);expect(next[3]).toBeLessThan(last[3]);}last=next;}
    }finally{body.dispose();}
  });
  it('the actual ordinary mirror index includes every face that could reach 11 mm, for the entire reference cycle',()=>{
    const {scene,body,shell}=fixture(visitorBeat),floor=createHeartFloor(scene,body.organ);
    try{
      const native=shell.geometry,index=native.getIndex()!,p=native.getAttribute('position'),camera=new T.PerspectiveCamera(35,1,1,1600);
      camera.position.set(0,0,320);camera.lookAt(0,0,0);
      let drawn:Uint32Array|undefined;
      const renderer:any={xr:{enabled:false},shadowMap:{autoUpdate:true},autoClear:true,
        getRenderTarget:()=>null,getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,getClearAlpha:()=>0,getClearColor:()=>{},setClearColor:()=>{},setRenderTarget:()=>{},clear:()=>{},
        render:()=>{drawn=Uint32Array.from(shell.geometry.getIndex()!.array);},renderLists:{get:()=>({opaque:[],transparent:[],transmissive:[]})}};
      floor.enabled=true;floor.sample(renderer,camera);expect(shell.geometry).toBe(native);
      const report=floor.describe(),band=report.bandCeiling,minima=new Float64Array(p.count),vtx=new T.Vector3(),out=new T.Vector3();
      // The visitor's Y is affine in v and in each separate sign interval of
      // atrial; X/Z rotation does not enter Y. The six corners give a rigorous
      // lower bound on every reachable intermediate phase, not just 96 frames.
      for(let v=0;v<p.count;v++){vtx.fromBufferAttribute(p,v);let low=Infinity;
        for(const vent of [0,1])for(const atrial of [-.65,0,1])low=Math.min(low,visitorBeat.deformPoint(vtx,c,{vent,atrial},out).y);
        minima[v]=low;
      }
      let j=0,omitted=0,margin=Infinity;const trace=drawn!;
      for(let i=0;i<index.count;i+=3){const a=index.getX(i),b=index.getX(i+1),d=index.getX(i+2);
        if(j<trace.length&&a===trace[j]&&b===trace[j+1]&&d===trace[j+2]){j+=3;continue;}
        omitted++;margin=Math.min(margin,minima[a]-band,minima[b]-band,minima[d]-band);}
      expect(j).toBe(trace.length);expect(omitted).toBeGreaterThan(100000);expect(margin).toBeGreaterThan(.30);
      console.info('visitor ordinary floor: kept=%d full=%d omitted=%d conservative continuum margin=%f mm',
        j/3,index.count/3,omitted,margin);
    }finally{floor.dispose();body.dispose();}
  });
});
