import * as T from 'three';
import './S-5-score.css';
import {config,patients} from '../../app/routes';
import {record} from '../../copy/record';
import type {Painter,Part,Studio,Triangles} from './contract';

const osei=patients.find(p=>p.data==='osei')!;
const score=record('FI-7',osei).rows[0];
export const pinWords={label:score.key,value:score.value,caption:'Illustrative location'};
const selected='FJ2631 '; // anterior interventricular trunk, a real indexed atlas artery
const pinFamily='Cardiac Platform UI';
// The browser module begins one local face request. Completion is merely
// observed on the next authorized picture; it never schedules a draw.
export async function loadedPinFace(fonts:Pick<FontFaceSet,'load'>|undefined){
  if(!fonts)return false;
  try{
    const groups=await Promise.all([400,600].map(w=>fonts.load(w+' 50px "'+pinFamily+'"',pinWords.label+' '+pinWords.value+' '+pinWords.caption)));
    return groups.every(group=>group.some(f=>f.family.replace(/["']/g,'')===pinFamily&&f.status==='loaded'));
  }catch{return false;}
}
let pinFaceReady=typeof document==='undefined'; // no browser font registry during server-side module evaluation
if(typeof document!=='undefined')void loadedPinFace(document.fonts).then(ok=>{pinFaceReady=ok});
const ramp=(x:number,a:number,b:number)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
export const revealAt=(p:number)=>({field:ramp(p,.07,.61),branch:ramp(p,.41,.76),pin:ramp(p,.64,.83)});
type Artery={id:string;data:Triangles};
// Small, outward coating of the registered meshes; do not make a substitute
// heart, or pretend that the narrowing came from a measured point on the atlas.
function surface(x:number,y:number,z:number,lift:number){
  const n=Math.hypot(x,.58*(y+6),z)||1;
  return [x+lift*x/n,y+lift*.58*(y+6)/n,z+lift*z/n] as const;
}
export function pinSite({xyz}:Triangles){
  // An authored station on the named trunk; take a real anterior vertex.
  let best=-Infinity,at=-1;for(let i=0;i<xyz.length;i+=3){const rank=xyz[i+2]-2.3*Math.abs(xyz[i+1]+15);
    if(rank>best){best=rank;at=i}}
  if(at<0)throw Error('Missing artery coordinates');
  return new T.Vector3(...surface(xyz[at],xyz[at+1],xyz[at+2],2.35));
}
function coat(studio:Studio,parts:Artery[],id:string,bright:boolean){
  const pos:number[]=[],idx:number[]=[];
  for(const {data:{xyz,index}} of parts){const base=pos.length/3;
    for(let i=0;i<xyz.length;i+=3)pos.push(...surface(xyz[i],xyz[i+1],xyz[i+2],bright?2.12:1.75));
    for(const i of index)idx.push(base+i);
  }
  const g=studio.own(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  // Keep the registered shells and their exact reveal. Let the room light,
  // rather than constant emission, describe their curved wet surface.
  // The hero is the atlas trunk itself. Keep the surrounding branches in the
  // tissue's warm-grey range, without giving every bifurcation a bright glint.
  const m=studio.own(new T.MeshPhysicalMaterial({color:bright?new T.Color(0xfff8ec).multiplyScalar(1.45):0x795e53,
    roughness:bright?.38:.66,metalness:0,specularIntensity:bright?.73:.26,ior:1.38,clearcoat:bright?.42:.12,clearcoatRoughness:bright?.23:.43,
    emissive:bright?0xffeddb:0x4c3a32,emissiveIntensity:bright?.09:.022}));
  const front={value:28};m.onBeforeCompile=s=>{
    s.vertexShader='varying float arteryStation;varying vec3 flowRest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\narteryStation=position.y;flowRest=position;');
    s.fragmentShader='varying float arteryStation;varying vec3 flowRest;uniform float flowFront;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\nif(arteryStation<flowFront)discard;')
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
float grainPhase=dot(flowRest,vec3(3.2,1.3,1.7))+.48*sin(dot(flowRest,vec3(.39,.61,.23)));
float flowGrain=sin(grainPhase)*(1.-smoothstep(.75,2.4,fwidth(grainPhase)));
roughnessFactor+=.072*flowGrain;`)
      .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoatRoughness=clamp(material.clearcoatRoughness+.048*flowGrain,.15,.4);');
    s.uniforms.flowFront=front;
  };
  studio.followTissueBeat(m,id);
  const mesh=new T.Mesh(g,m);mesh.name=bright?'Selected anterior artery':'Atlas arterial flow layer';studio.group.add(mesh);
  return (v:number)=>{mesh.visible=v>0;front.value=28-92*v};
}
// The replaceable layer implements one input. The branch and pin have their
// own passes: replacing this with the app crest later does not retime them.
const makeFlowLayer=(s:Studio,parts:Artery[],id:string)=>coat(s,parts,id,false);

function makePin(studio:Studio,at:T.Vector3,id:string){
  const stage=document.querySelector?.<HTMLCanvasElement>('#priorbeat-heart canvas');
  const label=stage?document.createElement('div'):null;
  let contextLost=false;
  if(label&&stage){
    label.className='pb-flow-score';label.setAttribute('aria-hidden','true');label.hidden=true;
    for(const [role,word] of Object.entries(pinWords)){const row=document.createElement('span');row.className='pb-flow-score-'+role;row.textContent=word;label.append(row);}
    stage.parentElement?.append(label);
    stage.addEventListener('webglcontextlost',()=>{contextLost=true;label.hidden=true;},{signal:studio.signal});
    stage.addEventListener('webglcontextrestored',()=>{contextLost=false;},{signal:studio.signal});
    studio.own({dispose:()=>label.remove()});
  }
  // The text is real page ink. Only the dot and its two-segment leader
  // remain in the scene, rooted at the same live artery vertex as the DOM.
  const g=studio.own(new T.PlaneGeometry(1,1)),xy=g.getAttribute('position');
  for(let i=0;i<xy.count;i++)xy.setXYZ(i,at.x,at.y,at.z);
  const viewport={value:new T.Vector2(1,1)},end={value:new T.Vector2()},elbow={value:new T.Vector2()},radius={value:4},facing={value:0};
  const m=studio.own(new T.MeshBasicMaterial({transparent:true,opacity:0,depthTest:false,depthWrite:false,toneMapped:false,side:T.DoubleSide}));
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{pinViewport:viewport,pinEnd:end,pinElbow:elbow,pinRadius:radius,pinFacing:facing});
    const shared='uniform vec2 pinViewport,pinEnd,pinElbow;uniform float pinRadius;varying vec2 pinPx;\n';
    s.vertexShader=shared+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      pinPx=mix(min(min(pinElbow,pinEnd),vec2(0.))-6.,max(max(pinElbow,pinEnd),vec2(0.))+6.,vec2(uv.x,1.-uv.y));
      gl_Position.xy+=vec2(pinPx.x,-pinPx.y)*2./pinViewport*gl_Position.w;`);
    s.fragmentShader=shared+`uniform float pinFacing;float pinSegment(vec2 p,vec2 a,vec2 b){vec2 ab=b-a;return length(p-a-ab*clamp(dot(p-a,ab)/max(dot(ab,ab),.001),0.,1.));}
    `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float d=min(pinSegment(pinPx,vec2(0.),pinElbow),pinSegment(pinPx,pinElbow,pinEnd));
      float lead=1.-smoothstep(.35,1.35,d);
      float point=1.-smoothstep(pinRadius-1.,pinRadius,length(pinPx));
      float ring=1.-smoothstep(pinRadius,pinRadius+1.1,length(pinPx));
      diffuseColor.rgb*=mix(vec3(.85,.82,.73),vec3(.055,.042,.034),ring*(1.-point));
      diffuseColor.a*=max(.84*lead,ring)*pinFacing;`);};
  studio.followTissueBeat(m,id);
  const mesh=new T.Mesh(g,m);mesh.name='Illustrative narrowing pin';mesh.frustumCulled=false;mesh.renderOrder=21;studio.group.add(mesh);
  const compact=typeof window==='undefined'?undefined:window.matchMedia('(width < '+config.layout.breakpoints.medium+'px)');
  const clamp=T.MathUtils.clamp;
  return (v:number)=>{
    const r=pinFaceReady&&v>0&&!contextLost?stage?.getBoundingClientRect():null,p=r?studio.projectStation?.(at,r):null;
    facing.value=p?.facing??0;const alpha=v*facing.value;mesh.visible=alpha>0;m.opacity=v;
    if(!label)return;
    label.hidden=!mesh.visible;if(!r||!p||label.hidden)return;
    const small=compact?.matches??false,W=r.width,H=r.height,w=label.offsetWidth,h=label.offsetHeight;
    const screenW=globalThis.innerWidth||W,screenH=globalThis.innerHeight||H;
    const left=Math.max(0,-r.left),right=Math.min(W,screenW-r.left),top=Math.max(0,-r.top),bottom=Math.min(H,screenH-r.top);
    const dir=right-p.x<w+(small?21:32)&&p.x-left>right-p.x?-1:1;
    const run=Math.min((small?.06:.19)*W,Math.max(8,(dir>0?right-p.x:p.x-left)-w-6));
    const x=clamp(p.x+(dir>0?run:-run-w),left+5,Math.max(left+5,right-w-5));
    const y=clamp(p.y-(small?.38:.085)*H-h*.5,top+5,Math.max(top+5,bottom-h-5));
    label.style.left=x+'px';label.style.top=y+'px';label.style.opacity=String(alpha);
    viewport.value.set(W,H);radius.value=small?3.4:4.2;
    end.value.set(small?x-p.x+.4*w:x-p.x+(dir>0?-3:w+3),small?y-p.y+h+3:y-p.y+h*.5);
    elbow.value.set(small?end.value.x:end.value.x-dir*13,small?end.value.y*.37:end.value.y);
  };
}
export const flowPainter:Painter={fullDetail:true,poster:.89,description:score.key+' '+score.value+'. '+pinWords.caption+' on an atlas artery in the recorded demo case.',
  enter(studio){
    if(studio.caseId!==osei.slug)throw Error('Score belongs to the Osei flow study');
    const arteries=studio.parts.filter((p:Part)=>p.layer==='artery').map(p=>({id:p.id,data:p.snapshot()}));
    const branch=arteries.find(p=>p.id.startsWith(selected));if(!branch)throw Error('Missing anterior atlas artery');
    const field=makeFlowLayer(studio,arteries,branch.id),highlight=coat(studio,[branch],branch.id,true),pin=makePin(studio,pinSite(branch.data),branch.id);
    return {update({progress}){const v=revealAt(progress);field(v.field);highlight(v.branch);pin(v.pin)}};
  }
};
export default flowPainter;
