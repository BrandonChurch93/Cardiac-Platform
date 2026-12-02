import {byCode,config,demo,resolveRoute,screenPath,sectionPath,sections} from '../app/routes';
import grid from '../../cut/DEFAULT-GRID.json';
import {blocking,type Cue} from './blocking';

type Vec3=[number,number,number];
const film=config.film;
const fps=film.fps;
const fpb=60*fps/film.defaultGrid.bpm;
const rows=grid.shots;
const byId=new Map(rows.map(r=>[r.id,r]));
const landmarks=Object.entries(grid.landmarks);
const tau=Math.PI/180;
const clip=(x:number)=>Math.max(0,Math.min(x,1));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
function requireValue(condition:unknown,message:string):asserts condition{
  if(!condition)throw Error('Film timeline: '+message);
}

// Refuse a stale provisional map rather than silently lengthening or changing a shot.
requireValue(fps===grid.fps && film.defaultGrid.bpm===grid.bpm &&
 film.defaultGrid.beatsPerBar===grid.beatsPerBar && Number.isInteger(fpb) &&
 fps*film.length.planningSeconds===grid.frames,'config and default grid differ');
requireValue(Object.keys(film.shots).join()===rows.map(r=>r.id).join(),'configured shot order changed');
let shares=0, previous=0;
for(const r of rows){
  const s=film.shots[r.id as keyof typeof film.shots];
  // Decimal shares in config are exact to six places. Avoid cumulative binary half-ties.
  shares+=Math.round(s.share*1e6);
  const end=Math.round(shares*grid.frames/(1e6*fpb))*fpb;
  requireValue(r.first===previous && r.out===end && r.name===s.name &&
    r.moment===('moment' in s?s.moment:null),'grid drift at '+r.id); previous=end;
}
requireValue(shares===1e6 && previous===grid.frames,'invalid duration');
for(const m of film.landmarks){
  const f=landmarks.find(([k])=>k===m.id)?.[1], r=byId.get(m.shot);
  requireValue(r && f!==undefined && f>=r.first && f<r.out,'landmark not in '+m.shot);
}

function routeFor(target:string){
  const site=target.startsWith('S-');
  if(site)requireValue(sections.some(s=>s.code===target),'unknown section '+target);
  else requireValue(byCode(target),'unknown screen '+target);
  const href=site?sectionPath(target):screenPath(target,byCode(target).case?demo:undefined);
  const [path,hash]=href.split('#'), resolved=resolveRoute(path,hash?'#'+hash:'');
  const node=resolved.kind==='site'?resolved.section:resolved.kind==='screen'?resolved.screen:null;
  requireValue(node?.code===target,'unregistered route '+href);
  return {kind:resolved.kind as 'site'|'screen',code:node.code,href,baseHeartState:node.heartState,
    caseId:resolved.kind==='screen'?(resolved.patient?.id??null):null};
}

const program=rows.map(r=>{
  const setup=blocking[r.id];requireValue(setup,'missing camera '+r.id);
  const firstFrame=(at:Cue['at'])=>at==='last'?r.out-1:at==='stop'?grid.landmarks['wave-stops']:r.first+at*fpb;
  const cues=setup.cues.map((c,i)=>{
    const first=firstFrame(c.at),out=i+1<setup.cues.length?firstFrame(setup.cues[i+1].at):r.out;
    requireValue(first>=r.first && first<out && out<=r.out && (i!==0||first===r.first),'bad cue spans '+r.id);
    const route=routeFor(c.target), requested=c.substate??route.baseHeartState;
    requireValue(config.heart.states.includes(requested),'unknown heart state '+requested);
    return {first,out,route,requested,action:c.action};
  });
  requireValue(setup.fov>=config.camera.fovDeg.min && setup.fov<=config.camera.fovDeg.max,'invalid FOV '+r.id);
  return {...r,setup,cues};
});

// Closed-form damped spring from the real S-hero token; no mutable integrator or history.
const spring=config.motion.tokens['S-hero'];
const w=Math.sqrt(spring.stiffness/spring.mass),d=spring.damping/(2*spring.mass),
      wd=Math.sqrt(w*w-d*d),duration=spring.aboutMs/1000;
requireValue(wd>0,'S-hero spring changed; recheck the analytical curve');
const response=(s:number)=>1-Math.exp(-d*s)*(Math.cos(wd*s)+d/wd*Math.sin(wd*s));
const settle=(u:number)=>u<=0?0:u>=1?1:clip(response(u*duration)/response(duration));
const row=(id:string)=>program.find(r=>r.id===id)!;
const fault=row('F-09').cues[1].first, stop=grid.landmarks['wave-stops'];
const restRate=config.cases.wren.patient.restingRate.value, fastRate=config.cases.wren.patient.badRhythmRate.value;
// Absolute beat phase includes pre-roll only as a pose at frame zero; no prompt frames.
// Unwrapped cycles at a fractional frame, shared with the film shutter. Allow
// the short post-body lookahead for the atrial lead; the final resting rate holds.
export function filmBeatCycles(f:number){
  if(!Number.isFinite(f)||f<0)throw RangeError('Invalid film beat frame');
  return .16+(Math.min(f,fault)*restRate+Math.max(0,Math.min(stop,f)-fault)*fastRate+
    Math.max(0,f-stop)*restRate)/(60*fps);
}
const phaseAt=(f:number)=>filmBeatCycles(f)%1;

/** Pure seek. Never draws, navigates, starts a clock, creates a GL context or emits sound. */
export function filmState(frame:number){
  if(!Number.isSafeInteger(frame)||frame<0||frame>=grid.frames)throw new RangeError('Outside the silent film body: '+frame);
  const r=program.find(r=>frame<r.out)!, s=r.setup;
  const ci=r.cues.findIndex(c=>frame<c.out), c=r.cues[ci];
  const u=(frame-r.first)/Math.max(1,r.out-r.first-1), t=settle(u);
  const targetMm:Vec3=[lerp(s.from[2],s.to[2],t),lerp(s.from[3],s.to[3],t),lerp(s.from[4],s.to[4],t)];
  const azimuth=lerp(s.from[0],s.to[0],t)*tau, elevation=lerp(s.from[1],s.to[1],t)*tau;
  const aspect=config.formats.preview.width/config.formats.preview.height;
  const macro=r.id==='F-01';
  const fieldWidthMm=macro?film.closeUp.minFieldMm:(lerp(s.from[5]!,s.to[5]!,t)*config.heart.lengthMm);
  const distance=fieldWidthMm===null?null:fieldWidthMm/(2*aspect*Math.tan(s.fov*tau/2));
  const ring=(distance??0)*Math.cos(elevation);
  const positionMm:Vec3|null=distance===null?null:[
    targetMm[0]+ring*Math.sin(azimuth),targetMm[1]+distance*Math.sin(elevation),targetMm[2]+ring*Math.cos(azimuth)];
  const clean=macro||r.id==='F-13', closed=r.id==='F-13';
  const past=(id:string,ix=0)=>!closed && frame>=row(id).cues[ix].first;
  return {
    frame,seconds:frame/fps,bodyFrames:grid.frames,clock:'silent-default-grid' as const,
    bar:1+Math.floor(frame/(fpb*grid.beatsPerBar)),beat:1+Math.floor(frame/fpb)%grid.beatsPerBar,
    frameInBeat:frame%fpb,shot:r.id,shotName:r.name,first:r.first,out:r.out,progress:u,
    hardCut:frame===r.first,caseMoment:r.moment,
    landmarks:landmarks.filter(([,f])=>f===frame).map(([id])=>id),
    cue:{index:ci,action:c.action,first:c.first,out:c.out,changed:frame===c.first,
      progress:(frame-c.first)/Math.max(1,c.out-c.first-1)},
    route:{...c.route,usage:clean?'hidden-underlay':'visible-intent'},chrome:clean?'hidden':'product',
    heart:{fixture:'phase-1-atlas-heart' as const,availableGeometry:'atlas-study' as const,
      requestedState:c.requested,availableBaseState:'rest' as const,beatRate:frame>=fault&&frame<stop?fastRate:restRate,
      phaseCycles:phaseAt(frame),overlayRequired:c.requested!=='rest'},
    // Editorial history only; not a solver result, device settings, or a clinical claim.
    caseHistory:{scarRevealed:past('F-07'),channelsRevealed:past('F-07',1),
      faultStarted:past('F-09',1),secondLinePlaced:past('F-10',1),runStarted:past('F-10',2),
      stopReached:!closed&&frame>=stop,safetyShown:past('F-11'),planReceived:past('F-12',2)},
    camera:{status:fieldWidthMm===null?'blocked-macro' as const:'blockout-pose' as const,
      fieldWidthMm,positionMm,targetMm,fovDeg:s.fov,azimuth,elevation,rollDeg:0,aspect},
    delivery:{productFootage:false as const,final:false as const,audio:null,prompt:null,
      missing:[...s.missing],macroGate:macro&&fieldWidthMm===null?'film.closeUp.minFieldMm is null':null}
  };
}
export type FilmState=ReturnType<typeof filmState>;
