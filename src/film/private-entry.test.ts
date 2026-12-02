import {afterEach,expect,it,vi} from 'vitest';
import * as timeline from './timeline';
import {openPrivateFilm} from './private-entry';
import {makeFilmAtlas} from './atlas-fixture';

const log=vi.hoisted(()=>({calls:[] as unknown[],clock:'integrated-shutter-v1'}));
vi.mock('../core/SceneCore',()=>({SceneCore:class{
  constructor(...args:unknown[]){log.calls.push(args);}
  camera={aspect:16/9,fov:0,updateProjectionMatrix:()=>log.calls.push('lens')};
  info(){return {fixture:{id:'phase-1-atlas-heart',filmClock:log.clock}};}
  setFormat(v:string){log.calls.push(v);}setTier(v:string){log.calls.push(v);}
  setView(){log.calls.push('view');}draw(f:number){log.calls.push(['draw',f]);}dispose(){log.calls.push('dispose');}
}}));
const canvas={} as HTMLCanvasElement;
const picture=(frame:number)=>({frame,purpose:'private-blockout',output:'atlas-frame'} as const);
afterEach(()=>{vi.restoreAllMocks();log.calls.length=0;log.clock='integrated-shutter-v1';});
it('seeks all 2700 real frames for metadata and refuses all pictures without constructing a core',()=>{
  const session=openPrivateFilm(canvas);
  for(let f=2699;f>=0;--f){
    const ref=timeline.filmState(f);
    const info=session.dispatch({...picture(f),output:'metadata'});
    if(info.status!=='metadata'||info.drawn||info.state.frame!==f)throw Error('Incorrect metadata '+f);
    // Returned state is not an approval token and must not affect the next seek.
    info.state.delivery.missing.length=0;info.reasons.length=0;
    const out=session.dispatch(picture(f));
    if(out.status!=='blocked'||out.drawn||!ref.delivery.missing.every(r=>out.reasons.includes(r)))throw Error('Gate lost '+f);
  }
  session.dispose();expect(log.calls).toEqual([]);
});
it('rejects missing/default/invalid frame, purpose, output and override; cannot seek after close',()=>{
  const s=openPrivateFilm(canvas),r=picture(150);
  for(const q of [undefined,null,{}, {frame:150},{purpose:r.purpose,output:r.output},{frame:150,output:r.output},
    {frame:150,purpose:r.purpose},{...r,frame:-1},{...r,frame:2700},{...r,frame:.2},{...r,frame:NaN},
    {...r,purpose:'marketing'},{...r,purpose:'clinical'},{...r,output:'final'},{...r,output:'native'},
    {...r,fieldWidthMm:160},{...r,allowMissing:true},{...r,fixture:'atlas'}])
    expect(()=>Reflect.apply(s.dispatch,s,[q])).toThrow();
  s.dispose();expect(()=>s.dispatch(r)).toThrow(/Closed/);expect(log.calls).toEqual([]);
});
it('checks field, shot, tissue state, UI and missing-delivery holds independently of one another',()=>{
  const seek=timeline.filmState,session=openPrivateFilm(canvas);
  const clean=()=>{const s=seek(2699);s.delivery.missing=[];return s;};
  const probes:ReadonlyArray<readonly [(s:timeline.FilmState)=>void,string]>=[
    [s=>{s.shot='F-01';},'uncleared-field'],[s=>{s.delivery.macroGate='film.closeUp.minFieldMm is null';},'uncleared-field'],
    ...[null,-1,0,79,80,NaN,Infinity].map(w=>[(s:timeline.FilmState)=>{s.camera.fieldWidthMm=w;},'uncleared-field'] as const),
    [s=>{s.heart.overlayRequired=true;},'unavailable-tissue-state'],[s=>{s.heart.requestedState='run';},'unavailable-tissue-state'],
    [s=>{s.chrome='product';},'unavailable-product-composite'],[s=>{s.delivery.missing=['new-unimplemented-painter'];},'new-unimplemented-painter']
  ];
  for(const [mutate,reason] of probes){
    const state=clean();mutate(state);vi.spyOn(timeline,'filmState').mockReturnValue(state);
    expect(session.dispatch(picture(2699))).toMatchObject({drawn:false,reasons:[reason]});
  }
  expect(log.calls).toEqual([]);
});
it('dispatches only after a cleared pose, passes the exact requested frame and rechecks on an already-open core',()=>{
  // Test-only state substitution, never a request parameter or production override.
  const real=timeline.filmState;
  vi.spyOn(timeline,'filmState').mockImplementation(f=>{const s=real(f);if(f===2699)s.delivery.missing=[];return s;});
  const s=openPrivateFilm(canvas);expect(log.calls).toEqual([]);
  expect(s.dispatch(picture(2699)).drawn).toBe(true);
  expect(log.calls).toEqual([[canvas,makeFilmAtlas,true],'preview','review','lens','view',['draw',2699]]);
  expect(s.dispatch(picture(0)).drawn).toBe(false);expect(s.dispatch(picture(1740)).drawn).toBe(false);
  expect(log.calls).toHaveLength(6);
  log.clock='ordinary';expect(()=>s.dispatch(picture(2699))).toThrow(/integrated shutter/);expect(log.calls).toHaveLength(6);
  s.dispose();s.dispose();expect(log.calls.slice(6)).toEqual(['dispose']);
});
