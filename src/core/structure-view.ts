import type * as Three from 'three';
import config from '../../config/showcase.json';
import {outside,section} from '../app/sliceMesh';
import {sectionBands,sectionMesh,sectionNormal} from './atlas-section';
import {createSectionSkin} from './atlas-section-skin';
import {askForPicture} from './drawn-time';
import {initial,measuringRim,publish,setting,station,STRUCTURE_SET,type Mode,type Settings} from './structure-measure';

type T3=typeof Three;
type Atlas={organ:Three.Group;cavities:Three.Group;pointAtTime(p:Three.Vector3,s:number,out?:Three.Vector3):Three.Vector3};
type Route={caseId?:string;section?:string;screen?:string;heartState?:string};
type Fixture={update(t:number):void;beforeSample(r:Three.WebGLRenderer,c:Three.PerspectiveCamera,f:string):void;dispose():void};
export function structureMode(r:Route):Mode|null{
  if(r.section)return null;
  const mode=r.screen==='FI-9'&&r.heartState==='slice'?'slice':r.screen==='FI-10'&&r.heartState==='measure'?'measure':null;
  return mode&&config.cases.list.some(c=>c.slug===r.caseId&&c.screens.includes(r.screen!))?mode:null;
}
type Part=Three.Mesh<Three.BufferGeometry,Three.Material>;
function part(x:Three.Object3D):x is Part{return !!(x as Part).isMesh&&!Array.isArray((x as Part).material);}

// Presentation grain in local mm, not a reconstruction of myocardial fibres.
// The elongated, broken marks are band-limited before they reach a phone pixel.
const grain=`
float sectionHash(vec2 q){vec3 p=fract(vec3(q.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float sectionNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(sectionHash(i),sectionHash(i+vec2(1,0)),f.x),mix(sectionHash(i+vec2(0,1)),sectionHash(i+1.),f.x),f.y);}
vec3 sectionGrain(vec2 p){
  float cloud=sectionNoise(p*.18+4.3),turn=sectionNoise(p*.095-1.6);
  vec2 q=vec2(p.x+.38*p.y,p.y-.38*p.x+2.7*turn+1.3*cloud);
  float bundle=sectionNoise(q*vec2(.23,1.22));
  float detail=sectionNoise(q*vec2(.60,4.7)+vec2(2.4,.74*bundle));
  float resolved=1.-smoothstep(.15,.80,max(fwidth(q.x)*.60,fwidth(q.y)*4.7));
  return vec3(cloud,bundle,mix(.5,detail,resolved));}
`;

// Keep the living native material outside. Only the section face and the
// lumen backs exposed by peeling get a new finish. All coordinates in mm.
function make(T:T3,atlas:Atlas){
  const shell=atlas.organ.children.find(x=>x.name===outside&&part(x)) as Part|undefined;
  const walls=atlas.cavities.children.filter(part);
  if(!shell||walls.length!==4)return null; // No partial cut during the true-detail handoff.
  const scans=[shell,...walls].map(m=>{
    const xyz=m.geometry.getAttribute('position').array,index=m.geometry.index?.array;
    if(!(xyz instanceof Float32Array)||!(index instanceof Uint16Array||index instanceof Uint32Array))throw Error('Unsupported atlas section geometry');
    return sectionMesh(m.name,{xyz,index});
  });
  const binding=createSectionSkin(T),group=new T.Group(),retire:(()=>void)[]=[];
  const own=<M extends {dispose():void}>(m:M)=>{retire.push(()=>m.dispose());return m;};
  const nativeMaterial=shell.material,outer=binding.cutSkin(nativeMaterial,sectionNormal);own(outer.material);
  group.name='Structure / atlas section';
  const depth={value:0},normal=new T.Vector3(...sectionNormal);
  const wallBase=own(new T.MeshPhysicalMaterial({color:0x8c4b46,side:T.DoubleSide,roughness:.65,
    specularIntensity:.32,clearcoat:.12,clearcoatRoughness:.45,envMapIntensity:.45}));
  wallBase.onBeforeCompile=s=>{
    s.uniforms.wallDepth=depth;s.uniforms.wallNormal={value:normal};
    s.vertexShader='varying float wallAt;varying vec3 wallP;uniform vec3 wallNormal;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwallP=position;wallAt=dot(position,wallNormal);');
    s.fragmentShader=grain+'varying float wallAt;varying vec3 wallP;uniform float wallDepth;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 g=sectionGrain(vec2(wallP.x*.81+wallP.z*.61,wallP.y+.18*wallP.x));
      diffuseColor.rgb=mix(vec3(.092,.020,.023),vec3(.31,.094,.084),.38*g.x+.42*g.y+.20*g.z);
      float recess=mix(.88,.22,smoothstep(0.,20.,wallDepth-wallAt));`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      reflectedLight.directDiffuse*=recess;reflectedLight.indirectDiffuse*=recess;
      reflectedLight.directSpecular*=recess;reflectedLight.indirectSpecular*=recess;
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*.10*recess;`);
  };
  binding.followTissueBeat(wallBase,nativeMaterial);
  const inner=binding.cutSkin(wallBase,sectionNormal,true);own(inner.material);
  for(const w of walls)group.add(new T.Mesh(w.geometry,inner.material));
  const face=own(new T.MeshPhysicalMaterial({side:T.DoubleSide,color:0xbb7265,roughness:.68,
    specularIntensity:.37,clearcoat:.12,clearcoatRoughness:.48}));
  face.onBeforeCompile=s=>{
    s.vertexShader='attribute vec2 rimMm;varying vec2 faceMm,faceRim;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfaceMm=uv*19.;faceRim=rimMm;');
    s.fragmentShader=grain+'varying vec2 faceMm,faceRim;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 g=sectionGrain(faceMm);float warmth=.29*g.x+.49*g.y+.22*g.z;
      float ridge=min(faceRim.x,faceRim.y);
      diffuseColor.rgb=mix(vec3(.165,.039,.037),vec3(.46,.19,.139),warmth);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.216,.148),.58*(1.-smoothstep(.05,.29+min(fwidth(ridge),.4),ridge)));`)
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*.36;');
  };
  binding.followTissueBeat(face,nativeMaterial);
  let geometry=new T.BufferGeometry();const cap=new T.Mesh(geometry,face);group.add(cap);
  const rod=own(new T.CylinderGeometry(1,1,1,12));
  const ivory=own(new T.MeshBasicMaterial({color:0xe2ded1,toneMapped:false}));
  const ruler=new T.Group();ruler.name='Atlas caliper';group.add(ruler);
  const bars=Array.from({length:3},()=>{const m=new T.Mesh(rod,ivory);ruler.add(m);return m;});
  const a=new T.Vector3(),b=new T.Vector3(),aNow=new T.Vector3(),bNow=new T.Vector3(),along=new T.Vector3(),up=new T.Vector3(0,1,0);
  const off=new T.Vector3(),perp=new T.Vector3(),start=new T.Vector3(),end=new T.Vector3(),nNow=new T.Vector3(),side=new T.Vector3();
  function bar(mesh:Three.Mesh,p:Three.Vector3,q:Three.Vector3,r:number){along.subVectors(q,p);const len=along.length();
    mesh.visible=len>1e-5;if(!mesh.visible)return;mesh.position.addVectors(p,q).multiplyScalar(.5);
    mesh.scale.set(r,len,r);mesh.quaternion.setFromUnitVectors(up,along.multiplyScalar(1/len));}
  let idx=-1,aa=-1,bb=-1,rim:ReturnType<typeof measuringRim>=null,have=false,shown=false;
  atlas.organ.add(group);group.visible=false;
  // Keep the native mesh identity: the existing mirror and turn/zoom bounds
  // look for that mesh, not a second nearly-identical shell. Never mutate
  // or dispose its borrowed geometry, original material, or visibility bit.
  function show(yes:boolean){if(yes===shown)return;shell!.material=yes?outer.material:nativeMaterial;group.visible=shown=yes;}
  return {show,apply(mode:Mode,controls:Settings,time:number){
    const next=station(controls.depth);
    if(idx!==next){
      const slice=section(scans,next,160),bands=sectionBands(slice),g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(bands.pos,3));g.setAttribute('uv',new T.BufferAttribute(bands.uv,2));
      g.setAttribute('rimMm',new T.BufferAttribute(bands.rim,2));g.computeVertexNormals();g.computeBoundingSphere();
      cap.geometry=g;geometry.dispose();geometry=g;depth.value=slice.y;outer.setDepth(slice.y);inner.setDepth(slice.y);
      rim=measuringRim(slice);idx=next;aa=bb=-1;
    }
    if(aa!==controls.a||bb!==controls.b){
      const p=rim?.(controls.a,false),q=rim?.(controls.b,true);have=!!(p&&q);
      if(p&&q){a.fromArray(p);b.fromArray(q);}aa=controls.a;bb=controls.b;
    }
    ruler.visible=mode==='measure'&&have;
    if(!ruler.visible)return null;
    // Measure the exact posed anchors. Offset only the printed caliper a
    // fraction of a millimetre so the cut face does not flicker through it.
    atlas.pointAtTime(a,time,aNow);atlas.pointAtTime(b,time,bNow);
    atlas.pointAtTime(side.copy(a).add(normal),time,nNow);nNow.sub(aNow).normalize();
    const mm=aNow.distanceTo(bNow);off.copy(nNow).multiplyScalar(.38);aNow.add(off);bNow.add(off);
    bar(bars[0],aNow,bNow,.22);perp.crossVectors(nNow,along.subVectors(bNow,aNow)).normalize().multiplyScalar(1.65);
    bar(bars[1],start.copy(aNow).sub(perp),end.copy(aNow).add(perp),.25);
    bar(bars[2],start.copy(bNow).sub(perp),end.copy(bNow).add(perp),.25);
    return Math.round(mm*10)/10;
  },dispose(){show(false);group.removeFromParent();geometry.dispose();for(const f of retire.reverse())f();}};
}
export function withStructureView<F extends Fixture>(T:T3,host:HTMLElement,atlas:Atlas,fixture:F,route:()=>Route):F{
  let built:ReturnType<typeof make>=null,time=0,controls:Settings={...initial},caseKey:string|undefined;
  const change=(e:Event)=>{const a=route(),d=(e as CustomEvent).detail;if(!d||!structureMode(a)||d.caseId!==a.caseId||d.screen!==a.screen)return;
    controls=setting(controls,d.key,d.value);askForPicture(host);};
  // Restore before any newly entering view inspects the native material.
  const release=()=>built?.show(false);
  host.addEventListener(STRUCTURE_SET,change);host.addEventListener('priorbeat:scene',release);
  return {...fixture,update(s){time=s;fixture.update(s);},beforeSample(r,c,f){
    const a=route(),mode=structureMode(a);
    if(!mode){
      if(caseKey!==undefined){built?.dispose();built=null;caseKey=undefined;controls={...initial};delete host.dataset.structure;publish(host);}
    }else if(f!=='visitor'){built?.show(false);}
    else{
      if(caseKey!==a.caseId){built?.dispose();built=null;controls={...initial};caseKey=a.caseId;}
      built??=make(T,atlas);const mm=built?.apply(mode,controls,time)??null;built?.show(true);
      host.dataset.structure=built?mode:'preparing';publish(host,{...controls,mode,ready:!!built,mm});
    }
    fixture.beforeSample(r,c,f);
  },dispose(){host.removeEventListener(STRUCTURE_SET,change);host.removeEventListener('priorbeat:scene',release);built?.dispose();if(caseKey!==undefined){delete host.dataset.structure;publish(host);}fixture.dispose();}};
}
