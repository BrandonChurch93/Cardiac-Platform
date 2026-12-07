import * as T from 'three';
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

function pinArt(c:HTMLCanvasElement,small:boolean){
  const rows=[
    [pinWords.label,small?'400 12px':'400 18px',small?12:19,'#dedbd2'],
    [pinWords.value,small?'600 43px':'600 96px',small?51:101,'#fcf9f0'],
    [pinWords.caption,small?'400 12px':'400 17px',small?69:129,'#dedbd2'],
  ] as const;
  const g=c.getContext('2d')!,face=(spec:string)=>spec+' "'+pinFamily+'"';
  const w=Math.ceil(Math.max(...rows.map(([text,spec])=>{g.font=face(spec);return g.measureText(text)?.width??100;})))+6,h=small?75:138;
  // Keep the GPU allocation fixed when a live page crosses the sheet breakpoint.
  c.width=512;c.height=384;g.scale(c.width/w,c.height/h);
  for(const [text,spec,baseline,color] of rows){g.font=face(spec);g.fillStyle=color;g.fillText(text,2,baseline);}
  return [w,h] as const;
}
function makePin(studio:Studio,at:T.Vector3,id:string){
  const c=document.createElement('canvas'),tex=studio.own(new T.CanvasTexture(c)),g=studio.own(new T.PlaneGeometry(1,1));
  tex.colorSpace=T.SRGBColorSpace;let drawnSmall:boolean|undefined;
  const sheets=typeof window==='undefined'?undefined:window.matchMedia('(width < '+config.layout.breakpoints.medium+'px)');
  // All corners borrow the same deformed atlas station. Lay out in CSS pixels
  // only AFTER projecting it; changing the heart slot must move the dot and leader together.
  const xy=g.getAttribute('position');for(let i=0;i<xy.count;i++)xy.setXYZ(i,at.x,at.y,at.z);
  const stage=document.querySelector?.<HTMLCanvasElement>('#priorbeat-heart canvas');
  const view={value:new T.Vector4(1,1,0,1)},vertical={value:new T.Vector2(0,1)},extent={value:new T.Vector2(1,1)},compact={value:0};
  const m=studio.own(new T.MeshBasicMaterial({map:tex,transparent:true,opacity:0,depthTest:false,depthWrite:false,toneMapped:false,side:T.DoubleSide}));
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{pinView:view,pinVertical:vertical,pinExtent:extent,pinCompact:compact});
    const shared='uniform vec4 pinView;uniform vec2 pinVertical,pinExtent;uniform float pinCompact;varying vec2 pinPx,pinText,pinSize,pinEnd;varying float pinFacing;\n';
    s.vertexShader=shared+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      pinFacing=smoothstep(.03,.24,dot(normalize(normalMatrix*vec3(position.x,(position.y+6.)*.58,position.z)),normalize(-mvPosition.xyz)));
      float typeScale=mix(clamp(pinView.y/1170.,.78,1.07),1.,pinCompact);
      pinSize=pinExtent*typeScale;
      float baseX=(gl_Position.x/gl_Position.w*.5+.5)*pinView.x;
      float leftRoom=baseX-pinView.z,rightRoom=pinView.w-baseX;
      float dir=rightRoom<pinSize.x+mix(32.,21.,pinCompact)&&leftRoom>rightRoom?-1.:1.;
      float run=min(.19*pinView.x,max(8.,(dir>0.?rightRoom:leftRoom)-pinSize.x-6.));
      float baseY=(.5-gl_Position.y/gl_Position.w*.5)*pinView.y;
      float top=clamp(-mix(.085,.38,pinCompact)*pinView.y-pinSize.y*.50,
                      pinVertical.x-baseY+5.,max(pinVertical.x-baseY+5.,pinVertical.y-baseY-pinSize.y-5.));
      pinText=vec2(dir>0.?run:-run-pinSize.x,top);
      pinEnd=mix(vec2(dir*(run-3.),top+pinSize.y*.5),vec2(pinText.x+pinSize.x*.40,top+pinSize.y+3.),pinCompact);
      pinPx=mix(min(pinText,vec2(-7.))-1.,max(pinText+pinSize,vec2(7.))+1.,vec2(uv.x,1.-uv.y));
      gl_Position.xy+=vec2(pinPx.x,-pinPx.y)*2./pinView.xy*gl_Position.w;`);
    s.fragmentShader=shared+`float pinSegment(vec2 p,vec2 a,vec2 b){vec2 ab=b-a;return length(p-a-ab*clamp(dot(p-a,ab)/max(dot(ab,ab),.001),0.,1.));}
    `+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 t=(pinPx-pinText)/pinSize;
      vec4 ink=texture2D(map,vec2(t.x,1.-t.y));
      if(any(lessThan(t,vec2(0.)))||any(greaterThan(t,vec2(1.))))ink.a=0.;
      vec2 elbow=mix(pinEnd-vec2(sign(pinEnd.x)*13.,0.),vec2(pinEnd.x,pinEnd.y*.37),pinCompact);
      float d=min(pinSegment(pinPx,vec2(0.),elbow),pinSegment(pinPx,elbow,pinEnd));
      float leader=1.-smoothstep(.35,1.35,d);
      float point=1.-smoothstep(mix(3.2,2.4,pinCompact),mix(4.2,3.4,pinCompact),length(pinPx));
      float ring=1.-smoothstep(mix(4.2,3.4,pinCompact),mix(5.3,4.4,pinCompact),length(pinPx));
      diffuseColor.rgb*=mix(mix(vec3(.85,.82,.73),vec3(.055,.042,.034),ring*(1.-point)),ink.rgb,ink.a);
      diffuseColor.a*=max(ink.a,max(.84*leader,ring))*pinFacing;`);};
  studio.followTissueBeat(m,id);const mesh=new T.Mesh(g,m);mesh.name='Illustrative narrowing pin';mesh.frustumCulled=false;mesh.renderOrder=21;studio.group.add(mesh);
  return (v:number)=>{const small=sheets?.matches??false;
    if(stage&&v>0){const r=stage.getBoundingClientRect();view.value.set(Math.max(1,r.width),Math.max(1,r.height),Math.max(0,-r.left),Math.min(r.width,window.innerWidth-r.left));
      vertical.value.set(Math.max(0,-r.top),Math.min(r.height,window.innerHeight-r.top));}
    if(pinFaceReady&&drawnSmall!==small){extent.value.set(...pinArt(c,small));compact.value=small?1:0;tex.needsUpdate=true;drawnSmall=small;}
    mesh.visible=drawnSmall!==undefined&&v>0;m.opacity=v;};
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
