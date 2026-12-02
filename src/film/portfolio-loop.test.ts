import {describe,expect,it,vi} from 'vitest';
import {Color,Group,PerspectiveCamera,Vector3} from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import cfg from '../../config/showcase.json';
import {samples} from '../core/sampling';
import {readPinnedExterior} from '../engine/registration/read-atlas.mjs';
import {beatSignals,deformPoint} from '../world/heart/beat';
import {portfolioCard as card,portfolioLoopState,preparePortfolioLoopPose,samplePortfolioLoop,drawPortfolioLoopFrame} from './portfolio-loop';

const {frames:N}=card;
// Numerical camera follows SceneCore.setView/draw's master-aspect field-width
// convention using the actual Three perspective matrix. No WebGLRenderer.
const cameraAt=(f:number)=>{
  const {view:v,fovDeg}=samplePortfolioLoop(f),cam=new PerspectiveCamera(fovDeg,card.aspect,1,1600);
  const d=v.fieldWidthMm/(2*card.aspect*Math.tan(fovDeg*Math.PI/360));
  cam.position.setFromSphericalCoords(d,Math.PI/2-v.elevation,v.azimuth).add(new Vector3(...v.center));
  cam.lookAt(...v.center);cam.updateMatrixWorld();return cam;
};
const raw=readFileSync('src/world/heart/cardiac-atlas.glb');
const doc=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));
const skin=doc.meshes.filter((m:{extras:{layer:string}})=>!['cavity','artery','vein'].includes(m.extras.layer));
const {positions,indices}=readPinnedExterior();
const vertices=new Uint32Array(new Set<number>(indices));
const point=(i:number)=>new Vector3().fromArray(positions,i*3);
const scale=cfg.heart.lengthMm/120*Math.min(1,card.aspect/.79); // makeAtlasHeart.resize
const beatAt=(f:number)=>samplePortfolioLoop(f).beat;
const deformed=(p:Vector3,f:number)=>deformPoint(p,cfg.heart.beat,beatAt(f)).multiplyScalar(scale);
describe('portfolio loop source blockout (no pixels)',()=>{
  it('uses matching native shutter exposure and beat at the virtual seam',()=>{
    const fps=card.fps,shutter=cfg.capture.shutterDeg;
    const diagnostics=Object.entries(cfg.capture.tiers).map(([tier,{samples:k}])=>{
      // Retain the old failure as a negative control; the shared sampler's
      // ordinary film frame zero still clamps, and must not be changed here.
      const old=samples(0,k,fps,shutter),endpoint=samples(N,k,fps,shutter);
      const oldBad=old.filter((s,i)=>Math.abs(s.t+N/fps-endpoint[i].t)>1e-12).length;
      const taps=(f:number)=>samples(portfolioLoopState(f,'seam-probe').nativeDrawFrame,k,fps,shutter);
      let maxTimeError=0,maxSignalError=0;
      // Every production tap on every delivery frame, plus both guard frames.
      // Compare with a signed, unclamped analytical shutter around logical f.
      for(let f=-1;f<=N+1;f++)for(const [i,s] of taps(f).entries()){
        const logical=(f+((i+.5)/k-.5)*shutter/360)/fps;
        const actual=beatSignals(s.t,cfg.heart.beat),wanted=beatSignals(logical,cfg.heart.beat);
        maxTimeError=Math.max(maxTimeError,Math.abs(s.t-logical-N/fps));
        maxSignalError=Math.max(maxSignalError,Math.abs(actual.atrial-wanted.atrial),Math.abs(actual.vent-wanted.vent));
        if(s.x!==old[i].x||s.y!==old[i].y)throw Error('Native jitter/order changed: '+tier+'/'+f+'/'+i);
      }
      // Compare actual samplers and both shader signal channels across the join.
      for(const f of [-1,0,1]){
        const a=taps(f),b=taps(f+N);expect(a).toHaveLength(k);expect(b).toHaveLength(k);
        for(let i=0;i<k;i++){
          expect([a[i].x,a[i].y]).toEqual([b[i].x,b[i].y]);
          expect(Math.abs(b[i].t-a[i].t-N/fps)).toBeLessThan(1e-12);
          const x=beatSignals(a[i].t,cfg.heart.beat),y=beatSignals(b[i].t,cfg.heart.beat);
          expect(Math.max(Math.abs(x.vent-y.vent),Math.abs(x.atrial-y.atrial))).toBeLessThan(1e-12);
        }
      }
      expect(maxTimeError).toBeLessThan(1e-12);expect(maxSignalError).toBeLessThan(1e-12);
      return {tier,k,oldBad,maxTimeError,maxSignalError};
    });
    console.info(JSON.stringify(diagnostics));expect(diagnostics.map(d=>[d.k,d.oldBad])).toEqual([[1,0],[4,2],[16,8]]);
  });
  it('prepares the existing isolated atlas for a black, silent, text-free master; refuses route scenes and reframing',()=>{
    const root=new Group();root.name='Atlas heart study';
    const host={scene:{children:[root],background:null as Color|null},camera:new PerspectiveCamera(20,card.aspect),
      setView:vi.fn(),setBeat:vi.fn(),draw:vi.fn(),info:()=>({fixture:{id:'phase-1-atlas-heart'}})};
    const run=()=>preparePortfolioLoopPose(host,0);
    const first=run();expect(first).toEqual(portfolioLoopState(card.screenshotFrame));
    expect(first.card).toMatchObject({text:false,audio:false,interface:false,background:0});
    expect(host.setView).toHaveBeenCalledWith(first.view);expect(host.setBeat).toHaveBeenCalledWith(cfg.heart.beat.restBpm);
    expect(host.scene.background!.getHex()).toBe(0);
    for(let f=0;f<N;f++)expect(drawPortfolioLoopFrame(host,f).nativeDrawFrame).toBe(N+f);
    for(const f of [-1,N,N+1])expect(drawPortfolioLoopFrame(host,f,'seam-probe').deliverable).toBe(false);
    expect(host.draw.mock.calls.map(c=>c[0])).toEqual([...Array.from({length:N},(_,i)=>N+i),N-1,2*N,2*N+1]);
    host.scene.children.push(new Group());expect(run).toThrow(/isolated/);host.scene.children.pop();
    host.camera.aspect=1;expect(run).toThrow(/master/);
    for(const f of [-1,N,.5,NaN])expect(()=>portfolioLoopState(f)).toThrow();
    expect(sha(raw)).toBe('923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc');
    expect(skin.map((m:{name:string})=>m.name)).toEqual(['Fused epicardium and outflow walls']);
    expect(indices.length/3).toBe(149500);expect(vertices.length).toBe(74734);
  });
  it('closes position and neighboring motion without encoding a duplicate endpoint',()=>{
    const period=card.fps*60/card.bpm;expect(N/period).toBe(card.beats);
    const hi=vertices.reduce((a,b)=>positions[a*3+1]>positions[b*3+1]?a:b);
    const lo=vertices.reduce((a,b)=>positions[a*3+1]<positions[b*3+1]?a:b);
    const sample=(f:number)=>{const s=samplePortfolioLoop(f),cam=cameraAt(f);
      return [...cam.position.toArray(),s.beat.atrial,s.beat.vent,
        ...[lo,hi].flatMap(i=>deformed(point(i),f).project(cam).toArray())];};
    for(const step of [-1,-.5,0,.5,1]){
      const a=sample(step),b=sample(N+step);expect(Math.max(...a.map((v,i)=>Math.abs(v-b[i])))).toBeLessThan(1e-10);
    }
    const l=sample(N-1),o=sample(0),r=sample(1);
    expect(Math.abs(o[0]-l[0])).toBeGreaterThan(.1);expect(r[0]-o[0]).toBeCloseTo(o[0]-l[0],10);
    const velocity=(a:number,b:number)=>{const prev=sample(a);return sample(b).map((v,i)=>v-prev[i])};
    for(const [a,b] of [[-1,0],[0,1]]){
      const d=velocity(a,b),wrapped=velocity(N+a,N+b);
      expect(Math.max(...d.map((v,i)=>Math.abs(v-wrapped[i])))).toBeLessThan(1e-10);
      expect(Math.max(...d.slice(3,5).map(Math.abs))).toBeGreaterThan(.001);
      expect(Math.max(...d.slice(5).map(Math.abs))).toBeGreaterThan(.0001);
    }
    for(let i=0;i<card.beats;i++){
      const samples=[0,period/4,period/2].map(n=>beatAt(i*period+n));
      expect(samples[1].vent).toBeGreaterThan(.9);expect(samples[0].vent).toBeLessThan(.001);
      expect(samples[2].atrial).toBeLessThan(samples[0].atrial);
    }
    const ordered=Array.from({length:N},(_,i)=>JSON.stringify(portfolioLoopState(i)));
    for(let i=N-1;i>=0;i--)expect(JSON.stringify(portfolioLoopState(i))).toBe(ordered[i]);
  });
  it('projects every referenced exterior vertex at every encoded frame through one master camera',()=>{
    const p=new Vector3(),q=new Vector3(),worst=card.crops.map(c=>({crop:c.label,minInsetPx:Infinity,frame:-1,minHorizontalPx:Infinity}));
    let minFill=1,maxFill=0,minTipRight=Infinity;
    for(let f=0;f<N;f++){
      const cam=cameraAt(f),s=beatAt(f);let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity,tipX=0;
      for(const i of vertices){
        p.fromArray(positions,i*3);deformPoint(p,cfg.heart.beat,s,q).multiplyScalar(scale).project(cam);
        if(!(q.z>=-1&&q.z<=1))throw Error('Depth clip on frame '+f);
        left=Math.min(left,q.x);right=Math.max(right,q.x);top=Math.max(top,q.y);
        if(q.y<bottom){bottom=q.y;tipX=q.x}
      }
      minTipRight=Math.min(minTipRight,(tipX-(left+right)/2)*card.width/2);
      const fill=(top-bottom)/2;minFill=Math.min(minFill,fill);maxFill=Math.max(maxFill,fill);
      card.crops.forEach((c,j)=>{
        const horizontal=Math.min(left-c.xMin,c.xMax-right)*card.width/2;
        const margin=Math.min(horizontal,(bottom-c.yMin)*card.height/2,(c.yMax-top)*card.height/2);
        worst[j].minHorizontalPx=Math.min(worst[j].minHorizontalPx,horizontal);
        if(margin<worst[j].minInsetPx){worst[j].minInsetPx=margin;worst[j].frame=f}
      });
    }
    // Positive depth at every vertex means projected triangles are contained
    // when their vertices are. No bounding-box proxy or crop-specific refit.
    console.info(JSON.stringify({frames:N,vertices:vertices.length,worst,minFill,maxFill,minTipRight}));
    expect(worst.every(c=>c.minInsetPx>=1)).toBe(true);expect(minTipRight).toBeGreaterThan(0);
  },60000);
});
function sha(b:Uint8Array){return createHash('sha256').update(b).digest('hex')}
