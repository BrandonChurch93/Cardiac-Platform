import type * as Three from 'three';
import type {readAtlas} from './read-atlas';
import {beatSignals,deformPoint,type BeatConfig} from './beat';
import {noiseVolume,tissue} from './tissue';
import type {readFields} from './read-fields';

type T3=typeof Three;
interface Config {seed:number;heart:{lengthMm:number;beat:BeatConfig}}
export const atlasLight={
  key:{position:[-74,111,87],color:0xfff8f2,intensity:2.4},
  fill:{position:[82,-10,86],color:0xe9edf6,intensity:.38},
  rim:{position:[55,57,-79],color:0xfff3e7,intensity:1.75}
} as const;
function studio(T:T3){
  const W=192,H=96,a=new Uint16Array(W*H*4);
  const lamps=[
    {dir:[-.56,.61,.56],w:.54,h:.40,power:4.7},
    {dir:[.65,-.03,.76],w:.32,h:.54,power:1.25},
    {dir:[.56,.36,-.75],w:.14,h:.59,power:6.4}
  ].map(l=>{const d=new T.Vector3(...l.dir).normalize(),u=new T.Vector3().crossVectors(new T.Vector3(0,1,0),d).normalize();return {...l,d,u,v:new T.Vector3().crossVectors(d,u)};});
  const v=new T.Vector3();
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const lat=((y+.5)/H-.5)*Math.PI,lon=((x+.5)/W-.5)*2*Math.PI;
    v.set(Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon));
    let b=.043+.034*Math.max(0,v.y);
    for(const l of lamps){const f=v.dot(l.d);if(f<=0)continue;
      const e=Math.pow(Math.abs(v.dot(l.u)/(f*l.w)),4)+Math.pow(Math.abs(v.dot(l.v)/(f*l.h)),4);
      b+=l.power*Math.exp(-e*1.35);
    }
    const i=4*(y*W+x);for(let c=0;c<3;c++)a[i+c]=T.DataUtils.toHalfFloat(b*(1-c*.012));a[i+3]=T.DataUtils.toHalfFloat(1);
  }
  const t=new T.DataTexture(a,W,H,T.RGBAFormat,T.HalfFloatType);t.mapping=T.EquirectangularReflectionMapping;
  t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}

/** In-memory, synchronous and deterministic. No URLs, side effects outside scene,
 * camera ownership or clock reads. Rest-space coordinates are millimetres. */
export function makeAtlasWith(T:T3,scene:Three.Scene,cfg:Config,{heavy=false}:{heavy?:boolean},fields:ReturnType<typeof readFields>,data:ReturnType<typeof readAtlas>){
  const root=new T.Group(),organ=new T.Group(),cavities=new T.Group(),vessels=new T.Group(),rig=new T.Group();
  root.name='Atlas heart study';organ.name='Registered specimen';cavities.name='Four closed chamber volumes';
  cavities.visible=false;vessels.name='Isolated registered coronary constituents';vessels.visible=false;
  rig.name='R4-F study rig';root.add(organ,rig);organ.add(cavities,vessels);
  const env=studio(T),oldEnv=scene.environment;scene.environment=env;
  const mat=new Map<string,Three.MeshPhysicalMaterial>(),volume=noiseVolume(T,cfg.seed),sig=new T.Vector2();
  let visibleTriangles=0,exterior:Three.Mesh|undefined;
  function attach(a:(typeof data)[number]){
    if(!mat.has(a.layer))mat.set(a.layer,tissue(T,a.layer,volume,fields,sig,cfg.heart.beat,heavy));
    const mesh=new T.Mesh(a.g,mat.get(a.layer)!);mesh.name=a.name;mesh.userData.layer=a.layer;
    if(a.layer==='muscle')exterior=mesh;
    const group=a.layer==='cavity'?cavities:['vein','artery'].includes(a.layer)?vessels:organ;
    mesh.userData.restSpace='heart-local millimetres';group.add(mesh);
    if(group===organ)visibleTriangles+=a.g.index!.count/3;
  }
  data.forEach(attach);
  for(const [name,v] of Object.entries(atlasLight)){
    const l=new T.DirectionalLight(v.color,v.intensity);l.name=name;l.position.fromArray(v.position);rig.add(l);
  }
  rig.add(new T.HemisphereLight(0xfff6ef,0x57474b,.30));scene.add(root);
  let aspect=16/9,time=0,bpm=cfg.heart.beat.restBpm,pumping=cfg.heart.beat.referencePumpingStrength;
  let disposed=false;
  const resize=(r:number)=>{aspect=Number.isFinite(r)&&r>0?r:16/9;organ.scale.setScalar(cfg.heart.lengthMm/120*Math.min(1,aspect/.79));};
  const update=(s:number)=>{time=Number.isFinite(s)?s:0;const b=beatSignals(time,cfg.heart.beat,bpm,pumping);sig.set(b.vent,b.atrial);};
  resize(aspect);update(0);
  return {
    root,organ,cavities,vessels,update,resize,
    // Called only for an observed world draw. This identifies the live
    // shader signal; the verifier separately authenticates the submitted buffers.
    presentationBeat(object:Three.Object3D){if(disposed||!exterior||object!==exterior||exterior.parent!==organ||exterior.material!==mat.get('muscle'))return null;
      const c=cfg.heart.beat;return {time,vent:sig.x,atrial:sig.y,bpm,strength:pumping,
        mechanics:[c.tipTurnDeg*Math.PI/180,c.baseTurnDeg*Math.PI/180,c.longAxisShortening,c.ringToTipMm.septum,c.ringToTipMm.sideWall]};},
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
