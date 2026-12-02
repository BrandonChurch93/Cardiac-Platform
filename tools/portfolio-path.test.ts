import {describe,expect,it,vi} from 'vitest';
import {mkdirSync,writeFileSync} from 'node:fs';
import * as T from 'three';
import cfg from '../config/showcase.json';
import {SceneCore} from '../src/core/SceneCore';
import {makeAtlasHeart} from '../src/world/heart';
import {deformPoint} from '../src/world/heart/beat';
import {readPinnedExterior} from '../src/engine/registration/read-atlas.mjs';
import {drawPortfolioLoopFrame,preparePortfolioLoopPose,portfolioCard as card} from '../src/film/portfolio-loop';

// Keep the real scene, loaded atlas, material signal, cameras, resize, shutter
// and draw ordering. Only the graphics device is replaced. No GL, no pixels.
vi.mock('three',async original=>({...await original<typeof import('three')>(),WebGLRenderer:class {
  info={reset(){},render:{calls:0,triangles:0},memory:{textures:0}};
  setPixelRatio(){} setClearColor(){} setSize(){} setRenderTarget(){} clear(){} render(){} dispose(){}
}}));
type Bounds={x0:number,x1:number,y0:number,y1:number};
const empty=():Bounds=>({x0:Infinity,x1:-Infinity,y0:Infinity,y1:-Infinity});
const unite=(a:Bounds,b:Bounds)=>{a.x0=Math.min(a.x0,b.x0);a.x1=Math.max(a.x1,b.x1);a.y0=Math.min(a.y0,b.y0);a.y1=Math.max(a.y1,b.y1)};
const receipt=process.env.CARD_PATH_RECEIPT==='1';
type Tier=keyof typeof cfg.capture.tiers;
describe('portfolio camera through the production draw path, with no graphics device',()=>{
  it('observes the real fixture, reproves the old shutter fault and checks every requested crop',()=>{
    const core=new SceneCore({} as HTMLCanvasElement,makeAtlasHeart);
    core.size(card.width,card.height,'portfolio-master');
    const visible:T.Mesh[]=[];
    core.scene.traverseVisible(o=>{if(o instanceof T.Mesh)visible.push(o)});
    expect(visible.map(o=>o.name)).toEqual(['Fused epicardium and outflow walls']);
    const body=visible[0],attr=body.geometry.getAttribute('position'),index=body.geometry.getIndex()!;
    const pin=readPinnedExterior(),bytes=(a:ArrayBufferView)=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
    expect(bytes(attr.array).equals(bytes(pin.positions))).toBe(true);
    expect(bytes(index.array).equals(bytes(pin.indices))).toBe(true);
    const verts=new Uint32Array(new Set(index.array)),point=new T.Vector3(),clip=new T.Matrix4();
    const shader={uniforms:{} as {heartSignal?:{value:T.Vector2}},vertexShader:'',fragmentShader:''};
    (body.material as T.Material).onBeforeCompile(shader as never,core.renderer);
    const signal=shader.uniforms.heartSignal!.value;
    let tap=()=>{};
    core.renderer.render=(scene,camera)=>{
      if(scene!==core.scene)return;
      expect(camera).toBe(core.camera);
      scene.updateMatrixWorld();camera.updateMatrixWorld(); // normally updated by the device
      clip.copy(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(body.matrixWorld);
      tap();
    };
    const {frames:N,width:W,height:H}=card;
    const tiers=Object.keys(cfg.capture.tiers) as Tier[];
    const red:Record<string,number>={},closure:Record<string,number>={};
    const trace=(f:number,old:boolean)=>{
      const out:number[][]=[];
      tap=()=>out.push([...clip.elements,signal.x,signal.y]);
      if(old){preparePortfolioLoopPose(core,f,'seam-probe');core.draw(f)}
      else drawPortfolioLoopFrame(core,f,'seam-probe');
      return out;
    };
    type Run={tier:Tier,frames:number,exposures:number,union:Bounds,edges:{crop:string,min:number,frame:number,side:string}[]};
    const runs:Run[]=[];
    try{
      for(const tier of tiers){
        core.setTier(tier);
        const k=cfg.capture.tiers[tier].samples;
        const before=trace(0,true),oldEnd=trace(N,true);
        red[tier]=before.filter((s,i)=>s.slice(-2).some((v,j)=>Math.abs(v-oldEnd[i][16+j])>1e-10)).length;
        let diff=0;
        for(const f of [-1,0,1]){
          const a=trace(f,false),b=trace(N+f,false);
          expect([a.length,b.length]).toEqual([k,k]);
          a.forEach((s,i)=>s.forEach((v,j)=>{diff=Math.max(diff,Math.abs(v-b[i][j]))}));
        }
        closure[tier]=diff;expect(diff).toBeLessThan(1e-10);
        // Full private receipt covers every logical frame at every capture tier.
        // The normal test suite exercises unchanged real frames near the join,
        // along with representative interior extrema, to stay inexpensive.
        const frames=receipt?Array.from({length:N},(_,i)=>i):[0,1,62,64,125,188,N-1];
        const run:Run={tier,frames:frames.length,exposures:0,union:empty(),
          edges:card.crops.map(c=>({crop:c.label,min:Infinity,frame:-1,side:''}))};
        for(const f of frames){
          const b=empty();let count=0;
          tap=()=>{
            count++;
            const s={vent:signal.x,atrial:signal.y},q=new T.Vector3();
            for(const i of verts){
              point.fromBufferAttribute(attr,i);deformPoint(point,cfg.heart.beat,s,q).applyMatrix4(clip);
              if(!(Number.isFinite(q.x)&&Number.isFinite(q.y)&&q.z>=-1&&q.z<=1))throw Error(`Clipped ${tier}/${f}/${i}`);
              const x=(q.x+1)*W/2,y=(1-q.y)*H/2;
              b.x0=Math.min(b.x0,x);b.x1=Math.max(b.x1,x);b.y0=Math.min(b.y0,y);b.y1=Math.max(b.y1,y);
            }
          };
          drawPortfolioLoopFrame(core,f);
          expect(count).toBe(k);run.exposures+=count;unite(run.union,b);
          card.crops.forEach((c,j)=>{
            const sides={left:b.x0-(c.xMin+1)*W/2,right:(c.xMax+1)*W/2-b.x1,top:b.y0,bottom:H-b.y1};
            for(const [side,v] of Object.entries(sides))if(v<run.edges[j].min)run.edges[j]={crop:c.label,min:v,frame:f,side};
          });
        }
        expect(run.edges.every(e=>e.min>1)).toBe(true);runs.push(run);
      }
      expect(red).toEqual({draft:0,review:2,final:8});
      expect((core.scene.background as T.Color).getHex()).toBe(0);
      const record={kind:'production camera / CPU beat mirror / no shaded pixels',width:W,height:H,
        frames:N,vertices:verts.length,originalAsymmetricTaps:red,maximumMatrixOrBeatSeamDelta:closure,runs};
      if(receipt){
        const dir='out/work/phase-2-evidence/portfolio-loop-dc8738f';mkdirSync(dir,{recursive:true});
        writeFileSync(dir+'/camera-crop.json',JSON.stringify(record,null,2)+'\n');
        console.info(JSON.stringify(record));
      }
    }finally{core.dispose()}
  },240000);
});
