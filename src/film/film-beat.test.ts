import {expect,it} from 'vitest';
import * as T from 'three';
import cfg from '../../config/showcase.json';
import {namedStream,samples} from '../core/sampling';
import {SceneCore} from '../core/SceneCore';
import {beatSignals} from '../world/heart/beat';
import {filmState} from './timeline';
import {filmBeatCycles} from './beat-clock';
import {makeFilmAtlas} from './atlas-fixture';

const fps=cfg.film.fps,start=1740,stop=2100,mechanics=cfg.heart.beat;
const rest=cfg.cases.wren.patient.restingRate.value,fast=cfg.cases.wren.patient.badRhythmRate.value;
// Independent piecewise oracle in wall seconds, including the first pose.
const cycles=(t:number)=>.16+t*rest/60+(fast-rest)/60*Math.max(0,Math.min(t,stop/fps)-start/fps);
// Evaluate each pulse independently at its wall-time endpoint; this oracle
// never calculates the adapter's remapped lead or reads its instance config.
const noLead={...mechanics,upperLeadMs:0};
const expected=(t:number)=>({
  vent:beatSignals(60*cycles(t)/rest,noLead,rest).vent,
  atrial:beatSignals(60*cycles(t+mechanics.upperLeadMs/1000)/rest,noLead,rest).atrial,
});
it('retains the historical local-rate failure at both changes as a negative control',()=>{
  const rows=[start,stop].map(f=>{
    const bpm=filmState(f).heart.beatRate,oldPhase=(f/fps*bpm/60)%1;
    const errors=samples(f,16,fps,cfg.capture.shutterDeg).map(({t})=>{
      const actual=beatSignals(t,mechanics,bpm),target=expected(t);
      return Math.max(Math.abs(actual.vent-target.vent),Math.abs(actual.atrial-target.atrial));
    });return {f,oldPhase,wanted:filmState(f).heart.phaseCycles,maxError:Math.max(...errors)};
  });
  expect(rows[0].oldPhase).toBeCloseTo(2/15,11);expect(rows[0].wanted).toBeCloseTo(.76,11);
  expect(rows[1].oldPhase).toBe(0);expect(rows[1].wanted).toBeCloseTo(.96,11);
  expect(rows[0].maxError).toBeGreaterThan(.97);expect(rows[1].maxError).toBeGreaterThan(.11);
});

it('uses the same unwrapped clock at all integer frames and on both sides of each cut',()=>{
  for(let f=0;f<2700;++f){
    expect(filmBeatCycles(f)).toBeCloseTo(cycles(f/fps),11);
    expect(filmBeatCycles(f)%1).toBe(filmState(f).heart.phaseCycles);
  }
  for(const [f,before,after] of [[start,rest,fast],[stop,fast,rest]]){
    const h=.001,c=filmBeatCycles(f);
    expect((c-filmBeatCycles(f-h))*60*fps/h).toBeCloseTo(before,6);
    expect((filmBeatCycles(f+h)-c)*60*fps/h).toBeCloseTo(after,6);
  }
});

it('measures the real atlas uniform at each SceneCore exposure without creating a renderer',()=>{
  const scene=new T.Scene(),atlas=makeFilmAtlas(T,scene,cfg,{heavy:true}),lead=mechanics.upperLeadMs;
  try{
    const mesh=scene.getObjectByName('Fused epicardium and outflow walls') as T.Mesh<T.BufferGeometry,T.MeshPhysicalMaterial>;
    // Populate the material's real signal binding only; no compilation or GPU.
    const shader={uniforms:{} as Record<string,{value:T.Vector2}>,vertexShader:'',fragmentShader:''};
    Reflect.apply(mesh.material.onBeforeCompile,mesh.material,[shader]);
    const signal=shader.uniforms.heartSignal.value;
    let k=1,observed:number[]=[];
    const host={fixture:atlas,scene,sampleCount:()=>k,camera:new T.PerspectiveCamera(),fieldWidthMm:null,
      w:16,h:9,center:new T.Vector3(),viewElevation:0,azimuth:0,quad:{},accumulate:{uniforms:{weight:{value:0}}},
      renderer:{info:{reset(){}},clear(){},setRenderTarget(){},render(target:unknown){
        if(target===scene)observed.push(signal.x,signal.y);
      }}};
    const draw=(f:number)=>{observed=[];Reflect.apply(SceneCore.prototype.draw,host,[f]);return observed;};
    const frames=Array.from({length:2700},(_,i)=>i),shuffle=[...frames],rng=namedStream(cfg.seed,'film-shutter-seeks');
    for(let i=shuffle.length-1;i>0;--i){const j=Math.floor(rng()*(i+1));[shuffle[i],shuffle[j]]=[shuffle[j],shuffle[i]];}
    let taps=0,maxError=0;
    for(const tier of Object.values(cfg.capture.tiers)){
      k=tier.samples;
      const truth=frames.map(f=>{
        const got=draw(f),exposures=samples(f,k,fps,cfg.capture.shutterDeg);
        if(got.length!==2*k)throw Error('Missing tissue sample');
        exposures.forEach(({t},i)=>{
          const b=expected(t);
          maxError=Math.max(maxError,Math.abs(b.vent-got[2*i]),Math.abs(b.atrial-got[2*i+1]));++taps;
        });return got;
      });
      for(const order of [[...frames].reverse(),shuffle])for(const f of order){
        const got=draw(f);
        if(got.length!==truth[f].length||!got.every((v,i)=>Object.is(v,truth[f][i])))throw Error('Seek mismatch '+f);
      }
    }
    expect(maxError).toBeLessThan(1e-10);expect(taps).toBe(56700);
    expect(mechanics.upperLeadMs).toBe(lead);
    console.info('film clock: chronological taps=%d, max uniform error=%d; reverse and shuffled identical',taps,maxError);
  }finally{atlas.dispose();}
});
