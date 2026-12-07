import type * as Three from 'three';
import type {readAtlas} from './read-atlas';
import type {BeatConfig} from './beat';
import {historicalBeat,organBeatProfiles,type BeatProfile} from './beat-profile';
import {noiseVolume,tissue} from './tissue';
import type {readFields} from './read-fields';

type T3=typeof Three;
interface Config {seed:number;heart:{lengthMm:number;beat:BeatConfig}}
export const atlasLight={
  key:{position:[-111,86,52],color:0xffeee0,intensity:3.72},
  fill:{position:[42,15,105],color:0xe9edf6,intensity:.105},
  rim:{position:[60,30,-115],color:0xffead8,intensity:.93}
} as const;
export function studio(T:T3,amberStrips=false){
  const W=192,H=96,a=new Uint16Array(W*H*4);
  const lamps=[
    // Broad overhead diffusion for the wet front. The facing side of the
    // studio stays dark except for a slim return and a high rear strip.
    {dir:[-.72,.52,.46],w:.32,h:.21,power:9.2},
    {dir:[.76,.10,.62],w:.10,h:.34,power:.55},
    {dir:[.57,.35,-.75],w:.075,h:.40,power:5.3}
  ].map(l=>{const d=new T.Vector3(...l.dir).normalize(),u=new T.Vector3().crossVectors(new T.Vector3(0,1,0),d).normalize();return {...l,d,u,v:new T.Vector3().crossVectors(d,u)};});
  const v=new T.Vector3(),amberColor=[1,.083,.002] as const;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const lat=((y+.5)/H-.5)*Math.PI,lon=((x+.5)/W-.5)*2*Math.PI;
    v.set(Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon));
    let b=.012+.015*Math.max(0,v.y);
    for(const l of lamps){const f=v.dot(l.d);if(f<=0)continue;
      const e=Math.pow(Math.abs(v.dot(l.u)/(f*l.w)),4)+Math.pow(Math.abs(v.dot(l.v)/(f*l.h)),4);
      b+=l.power*Math.exp(-e*1.35);
    }
    // One tall rear-left amber strip, the rim source for B alone. Keep every
    // ordinary neutral source and its key intact; no second broad right wash.
    let amber=0;
    if(amberStrips&&v.z<0){
      const face=-.79*v.x-.613*v.z,u=.613*v.x-.79*v.z;
      if(face>0)amber=7.75*Math.exp(-Math.pow(u/(face*.064),4)-Math.pow((v.y-.04)/(face*.65),4));
    }
    const i=4*(y*W+x);for(let c=0;c<3;c++)a[i+c]=T.DataUtils.toHalfFloat(b*(1-c*.012)+amber*amberColor[c]);a[i+3]=T.DataUtils.toHalfFloat(1);
  }
  const t=new T.DataTexture(a,W,H,T.RGBAFormat,T.HalfFloatType);t.mapping=T.EquirectangularReflectionMapping;
  t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}

/** In-memory, synchronous and deterministic. No URLs, side effects outside scene,
 * camera ownership or clock reads. Rest-space coordinates are millimetres. */
export function makeAtlasWith(T:T3,scene:Three.Scene,cfg:Config,{heavy=false,profile=historicalBeat}:{heavy?:boolean;profile?:BeatProfile},fields:ReturnType<typeof readFields>,data:ReturnType<typeof readAtlas>){
  const {beatSignals,deformPoint}=profile;
  const root=new T.Group(),organ=new T.Group(),cavities=new T.Group(),vessels=new T.Group(),rig=new T.Group();
  organBeatProfiles.set(organ,profile);
  root.name='Atlas heart study';organ.name='Registered specimen';cavities.name='Four closed chamber volumes';
  cavities.visible=false;vessels.name='Isolated registered coronary constituents';vessels.visible=false;
  rig.name='R4-F study rig';root.add(organ,rig);organ.add(cavities,vessels);
  const env=studio(T),oldEnv=scene.environment;scene.environment=env;
  const mat=new Map<string,Three.MeshPhysicalMaterial>(),volume=noiseVolume(T,cfg.seed),sig=new T.Vector2();
  let visibleTriangles=0;
  function attach(a:(typeof data)[number]){
    if(!mat.has(a.layer))mat.set(a.layer,tissue(T,a.layer,volume,fields,sig,cfg.heart.beat,heavy,profile));
    const mesh=new T.Mesh(a.g,mat.get(a.layer)!);mesh.name=a.name;mesh.userData.layer=a.layer;
    const group=a.layer==='cavity'?cavities:['vein','artery'].includes(a.layer)?vessels:organ;
    mesh.userData.restSpace='heart-local millimetres';group.add(mesh);
    if(group===organ)visibleTriangles+=a.g.index!.count/3;
  }
  data.forEach(attach);
  for(const [name,v] of Object.entries(atlasLight)){
    const l=new T.DirectionalLight(v.color,v.intensity);l.name=name;l.position.fromArray(v.position);rig.add(l);
  }
  rig.add(new T.HemisphereLight(0xfff4ea,0x494044,.13));scene.add(root);
  let aspect=16/9,time=0,bpm=cfg.heart.beat.restBpm,pumping=cfg.heart.beat.referencePumpingStrength;
  let disposed=false;
  const resize=(r:number)=>{aspect=Number.isFinite(r)&&r>0?r:16/9;organ.scale.setScalar(cfg.heart.lengthMm/120*Math.min(1,aspect/.79));};
  const update=(s:number)=>{time=Number.isFinite(s)?s:0;const b=beatSignals(time,cfg.heart.beat,bpm,pumping);sig.set(b.vent,b.atrial);};
  resize(aspect);update(0);
  return {
    root,organ,cavities,vessels,update,resize,
    refine(full:typeof fields,hidden:typeof data){
      if(disposed){full.membrane.dispose();full.vascular.dispose();hidden.forEach(a=>a.g.dispose());return;}
      const old={...fields};Object.assign(fields,full);
      hidden.forEach(a=>{attach(a);data.push(a);});
      old.membrane.dispose();old.vascular.dispose();
    },
    setBeat(rate:number,strength=cfg.heart.beat.referencePumpingStrength){
      if(!Number.isFinite(rate)||!Number.isFinite(strength)||rate<=0||strength<0)throw Error('Invalid demo beat');
      bpm=rate;pumping=strength;update(time);
    },
    pointAtTime(p:Three.Vector3,s:number,out=p.clone()){return deformPoint(p,cfg.heart.beat,beatSignals(s,cfg.heart.beat,bpm,pumping),out);},
    describe(){return {id:'phase-1-atlas-heart',provenance:'BodyParts3D 4.0 PART-OF 99%, CC BY 4.0 adaptation',
      demo:true,heavy,aspect,heartLengthMm:cfg.heart.lengthMm,triangles:visibleTriangles,
      trianglesIncludingCavities:data.reduce((a,x)=>a+x.g.index!.count/3,0),chamberCount:cavities.children.length,
      restBpm:bpm,drawnLayers:['continuous epicardium with geometry-fitted tapered coronary crests','irregular adipose lobules and local fascial fans'],isolatableCoronaryMeshes:vessels.children.length,closedCavities:cavities.children.map(m=>m.name),
      standin:true,qualityQualification:'Unjudged Phase 1 work, without thickness or clinical validation'};},
    dispose(){if(disposed)return;disposed=true;scene.remove(root);if(scene.environment===env)scene.environment=oldEnv;
      data.forEach(a=>a.g.dispose());mat.forEach(m=>m.dispose());env.dispose();volume.dispose();fields.membrane.dispose();fields.vascular.dispose();}
  };
}
