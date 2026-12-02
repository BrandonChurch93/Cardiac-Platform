import {describe,it,expect} from 'vitest';
import {config,resolveRoute,demo} from '../app/routes';
import {filmState} from './timeline';
import {prepareAtlasPose} from './atlas-camera';

const N=config.film.length.planningSeconds*config.film.fps;
const body=Array.from({length:N},(_,f)=>filmState(f));
const routeCode=(f:number)=>filmState(f).route.code;
const frames=body.map(s=>s.frame);
const realCuts=[0,135,300,510,675,840,1080,1410,1680,1920,2220,2355,2535];
const bad=(test:(s:typeof body[number])=>boolean)=>body.filter(s=>!test(s)).map(s=>s.frame);
describe('silent product blocking; numeric planning data only',()=>{
  it('covers exactly 2700 frames, with no gaps, degenerate progress or boundary ambiguity',()=>{
    expect(N).toBe(2700); expect(body.filter(s=>s.hardCut).map(s=>s.frame)).toEqual(realCuts);
    expect(body.filter(s=>s.hardCut).map(s=>s.shot)).toEqual(Object.keys(config.film.shots));
    expect(bad(s=>s.first<=s.frame && s.frame<s.out && s.progress===(s.frame-s.first)/(s.out-1-s.first) &&
      s.cue.first<=s.frame && s.frame<s.cue.out && s.cue.progress>=0 && s.cue.progress<=1)).toEqual([]);
    for(let i=1;i<realCuts.length;i++){
      const f=realCuts[i];expect(body[f-1].progress).toBe(1);expect(body[f].progress).toBe(0);
      expect(body[f].hardCut).toBe(true);expect(body[f-1].shot).not.toBe(body[f].shot);
    }
    expect(body.at(-1)?.progress).toBe(1);expect(body.at(-1)?.bar).toBe(45);
    expect(body.at(-1)?.beat).toBe(4);expect(body.at(-1)?.frameInBeat).toBe(14);
  });
  it('round-trips the actual route and the named heart state for every frame, with no invented URLs',()=>{
    expect(bad(s=>{
      const [path,hash]=s.route.href.split('#');const r=resolveRoute(path,hash?'#'+hash:'');
      const target=r.kind==='site'?r.section:r.kind==='screen'?r.screen:null;
      return target?.code===s.route.code && target.heartState===s.route.baseHeartState &&
        config.heart.states.includes(s.heart.requestedState) && (!s.route.caseId||s.route.caseId===demo.id);
    })).toEqual([]);
    const guided=config.guidedCase.steps.flatMap(step=>step.screens);
    const sequence=body.filter(s=>s.caseMoment!==null).map(s=>s.route.code);
    expect(sequence.filter((v,i)=>!i||sequence[i-1]!==v)).toEqual(guided);
    expect(routeCode(838)).toBe('IN-2');expect(routeCode(839)).toBe('FI-1');
    expect(body.some(s=>s.route.code==='FI-9'&&s.heart.requestedState==='peel')).toBe(true);
  });
  it('places and orders all four landmarks and the six readable moments',()=>{
    const marks=body.flatMap(s=>s.landmarks.map(id=>[id,s.shot,s.frame]));
    expect(marks).toEqual([['first-frame','F-01',0],['landing','F-05',839],['wave-stops','F-10',2100],['last-frame','F-13',2699]]);
    expect(marks.map(m=>m[0])).toEqual(config.film.landmarks.map(m=>m.id));
    expect(body[839].out).toBe(840);expect(body[2100].beat).toBe(1);
    const holds=[['TW-4',1],['FI-4',2],['PL-1',3],['PL-3',4],['PL-5',5],['HO-3',6]];
    for(const [code,m] of holds){
      let n=0,longest=0;
      for(const s of body){
        const keyFrame=(m!==4||s.caseHistory.stopReached)&&(m!==6||s.caseHistory.planReceived);
        n=s.caseMoment===m && s.route.code===code&&keyFrame?n+1:0;longest=Math.max(longest,n);
      }
      expect(longest).toBeGreaterThanOrEqual(config.film.minReadFrames);
    }
    expect(body[2099].caseHistory.stopReached).toBe(false);expect(body[2100].caseHistory.stopReached).toBe(true);
    expect(body[2534].caseHistory.planReceived).toBe(true);expect(Object.values(body[2535].caseHistory)).not.toContain(true);
  });
  it('never certifies a macro field or advertises the blockout as a finished shot',()=>{
    expect(config.film.closeUp.minFieldMm).toBeNull();
    expect(bad(s=>s.delivery.productFootage===false && s.delivery.final===false &&
      s.delivery.missing.length>0 && s.delivery.audio===null && s.delivery.prompt===null &&
      s.heart.fixture==='phase-1-atlas-heart' && (s.shot!=='F-01' ||
        (s.camera.status==='blocked-macro' && s.camera.fieldWidthMm===null && s.camera.positionMm===null &&
         s.delivery.macroGate!==null)))).toEqual([]);
    expect(bad(s=>(s.chrome==='hidden')===(s.shot==='F-01'||s.shot==='F-13'))).toEqual([]);
  });
  it('emits finite atlas-space positions, target, FOV, roll and continuous beat phase',()=>{
    expect(bad(s=>{
      if(s.camera.fieldWidthMm===null)return s.shot==='F-01';
      const c=s.camera,vec=c.positionMm!.map((v,i)=>v-c.targetMm[i]);
      const width=2*Math.hypot(...vec)*Math.tan(c.fovDeg*Math.PI/360)*c.aspect;
      return Math.abs(width-c.fieldWidthMm!)<1e-8 && vec.every(Number.isFinite) &&
        c.fovDeg>=config.camera.fovDeg.min && c.fovDeg<=config.camera.fovDeg.max &&
        Math.abs(c.rollDeg)<=config.camera.maxRollDeg;
    })).toEqual([]);
    expect(bad(s=>s.heart.phaseCycles>=0&&s.heart.phaseCycles<1)).toEqual([]);
    for(let i=1;i<body.length;i++){
      const delta=(body[i].heart.phaseCycles-body[i-1].heart.phaseCycles+1)%1;
      if(Math.abs(delta-body[i-1].heart.beatRate/(60*config.film.fps))>1e-10)throw Error('Beat phase jump at '+i);
    }
  });
  it('returns byte-identical snapshots after shuffled/reverse seeks without shared mutable return state',()=>{
    const reference=body.map(v=>JSON.stringify(v)),order=frames.slice();let seed=0x14311;
    for(let i=N-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[order[i],order[j]]=[order[j],order[i]];}
    const changed=filmState(819);changed.delivery.missing.length=0;changed.route.href='not-a-route';changed.camera.targetMm[0]=999;
    for(const i of [...order,...frames.slice().reverse()])if(JSON.stringify(filmState(i))!==reference[i])throw Error('History-dependent seek '+i);
    for(const i of [-1,N,1.5,NaN,Infinity,-Infinity])expect(()=>filmState(i)).toThrow(RangeError);
  });
  it('prepares only the existing atlas, blocks the macro before mutation, and never invokes draw()',()=>{
    const writes:unknown[]=[];let fixture='phase-1-atlas-heart',filmClock:string|undefined;
    const host={camera:{fov:0,aspect:16/9,updateProjectionMatrix:()=>writes.push('projection')},
      info:()=>({fixture:{id:fixture,filmClock}}),setBeat:()=>{throw Error('Per-frame rate write');},
      setView:(v:unknown)=>writes.push(v),draw:()=>{throw Error('Unrequested render');}};
    expect(prepareAtlasPose(host,0).applied).toBe(false);expect(writes).toEqual([]);
    expect(()=>prepareAtlasPose(host,2100)).toThrow(/integrated shutter/);expect(writes).toEqual([]);
    filmClock='integrated-shutter-v1';
    const s=filmState(2100);expect(prepareAtlasPose(host,2100).reason).toBe('camera-and-integrated-shutter-only');
    expect(host.camera.fov).toBe(s.camera.fovDeg);
    expect(writes).toEqual(['projection',{center:s.camera.targetMm,fieldWidthMm:s.camera.fieldWidthMm,
      azimuth:s.camera.azimuth,elevation:s.camera.elevation}]);
    fixture='timing-target';expect(()=>prepareAtlasPose(host,150)).toThrow(/current atlas/);
    fixture='phase-1-atlas-heart';host.camera.aspect=1;expect(()=>prepareAtlasPose(host,150)).toThrow(/landscape aspect/);
    host.camera.aspect=NaN;expect(()=>prepareAtlasPose(host,150)).toThrow(/landscape aspect/);
    expect(writes).toHaveLength(2);
  });
});
